import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

import { createGlobalScores } from '../src/integration/global-scores.js';
import { createSongBoards } from '../src/integration/song-boards.js';

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
test('2244: preloaded denials stay silent until the matching audience is visible', async () => {
  const deny = async () => ({ status: 403 });
  const global = createGlobalScores(deny, () => {}).select({ id: 'list' }, {});
  const song = createSongBoards(deny, () => {}).select('song', {}, true);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(song.personalForbidden, undefined);
  const vertical = { route: 'preview', boardAudience: 'personal' }, checks = [];
  const check = runInNewContext(`(${app.match(/function checkBoardAccess[\s\S]*?\n}/)[0]})`, {
    vertical, round5Host: { active: true }, starting: false, recoverSocialHandle: current => checks.push(current),
  });
  check(global, null); check(song, song);
  assert.equal(checks.length, 0);
  vertical.boardAudience = 'global';
  check(global, null); check(global, null);
  assert.equal(checks.length, 1);
  assert.equal(checks[0](), true);
  check(song, song);
  assert.equal(checks[0](), false);
  assert.equal(checks[1](), true);
  vertical.boardAudience = 'friends'; vertical.deniedBoard = null;
  check(song, song);
  assert.equal(checks[1](), false);
  assert.equal(checks[2](), true);
  vertical.boardAudience = 'personal'; check(song, song);
  assert.equal(checks[2](), false);
});

const recover = app.match(/async function recoverSocialHandle[\s\S]*?\n}/)[0];

async function attempt({ athlete = { athleteId: 'a' }, body = { athleteId: 'a' }, status = 200, leave, swap, offline } = {}) {
  const auth = { athlete };
  let current = true;
  const calls = [];
  const run = runInNewContext(`(${recover})`, {
    auth, setup: {}, showHandlePlace: () => calls.push('setup'),
    async readNow(path) {
      calls.push(path);
      if (leave) current = false;
      if (swap) auth.athlete = { athleteId: 'b' };
      if (offline) throw new Error('Offline');
      return { status, body };
    },
  });
  await run(() => current);
  return calls;
}

test('2244: confirmed missing handle opens existing setup for the current athlete', async () => {
  for (const friends of [undefined, {}, { handle: '' }]) {
    assert.deepEqual(await attempt({ body: { athleteId: 'a', friends } }), ['/v1/me', 'setup']);
  }
});

test('2244: Guest and pending age setup never start a recovery read', async () => {
  assert.deepEqual(await attempt({ athlete: null }), []);
  assert.deepEqual(await attempt({ athlete: { athleteId: 'a', ageRequired: true } }), []);
});

test('2244: ignore existing handles, failed reads, stale routes and changed identities', async () => {
  for (const input of [{ body: { athleteId: 'a', friends: { handle: 'Sky' } } },
    { body: { athleteId: 'a', ageRequired: true } }, { body: { athleteId: 'b' } },
    { offline: true }, { status: 403 }, { leave: true }, { swap: true }]) {
    assert.deepEqual(await attempt(input), ['/v1/me']);
  }
});

test('6xrhs: Handle opens again after VR setup replaced it, but never restarts while it is showing', async () => {
  const show = app.match(/async function showHandlePlace[\s\S]*?\n}/)[0];
  const setup = { ageOpen: false, handleOpen: false }, vertical = { route: 'setup-vr' }, opened = [];
  const showHandlePlace = runInNewContext(`(${show})`, {
    setup, vertical, auth: { athlete: { athleteId: 'a' } }, overlays: null, handleSuggestions: () => ['one', 'two', 'three'],
    showRound5: (route, view, actions) => { vertical.route = route; opened.push({ view, actions }); },
  });
  await showHandlePlace();
  opened[0].actions.change('Sky');
  await showHandlePlace();
  assert.equal(opened.length, 2, 'a second request keeps the open page and its draft');
  assert.equal(opened.at(-1).view.draft, 'Sky');
  vertical.route = 'setup-vr';
  await showHandlePlace();
  assert.equal(vertical.route, 'handle');
  assert.equal(opened.length, 3);
});
