// @ts-check
// Executes current production publishers with event/DOM boundaries, not browser acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const app = await readFile(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const native = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
function appFunction(name) {
  const start = app.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, `actual app ${name}`);
  const end = app.indexOf('\n}', start);
  assert.ok(end > start);
  return app.slice(start, end + 2);
}
const nativeHelpers = ['errorCode', 'errorMessage', 'ownDataValue'].map(name => {
  const line = native.match(new RegExp(`^function ${name}\\([^\\n]+`, 'm'));
  assert.ok(line, `actual native ${name}`);
  return line[0];
}).join('\n');
const nativeStart = native.indexOf('  handleError(error) {');
assert.ok(nativeStart >= 0);
const nativeErrorMethod = native.slice(nativeStart, native.indexOf('\n  leaseSnapshotForGameplay', nativeStart));

for (const mode of ['game', 'menu']) {
  test(`actual native error facts/events survive without raw athlete notes in ${mode}`, () => {
    const notices = [], events = [], snapshots = [], refreshes = [];
    const state = { mode };
    const dispatch = vm.runInNewContext(`${appFunction('onGameEvent')};onGameEvent`, {
      state, say: text => notices.push(text), refreshLibraryPlace: () => refreshes.push('library'),
      syncFlatGameplay: snapshot => snapshots.push(snapshot)
    });
    let renders = 0;
    const owner = vm.runInNewContext(`${nativeHelpers};({${nativeErrorMethod}})`);
    owner.lifecycle = 'connected';
    owner.emitGameEvent = (type, payload) => { events.push({ type, payload }); dispatch({ detail: { type, payload } }); };
    owner.renderPresenters = () => { renders++; };
    const failures = [
      { code: 'equipment_poses_invalid', message: 'Tracking needed for equipment' },
      { code: 'tracking_unavailable', message: 'Step back from the camera' },
      { code: 'assembly_error', message: 'Internal runtime diagnostic' }
    ];
    for (const failure of failures) {
      owner.handleError(failure);
      assert.equal(owner.lastError.code, failure.code);
      assert.equal(owner.lastError.message, failure.message);
      assert.equal(Object.isFrozen(owner.lastError), true);
      assert.equal(events.at(-1).payload, owner.lastError, 'same native error remains observable');
    }
    assert.equal(renders, failures.length, 'native error reconciliation is not disabled');
    assert.equal(events.length, failures.length);
    assert.deepEqual(notices, []);
    for (const type of ['library_changed', 'import_changed', 'content_changed']) dispatch({ detail: { type } });
    assert.equal(refreshes.length, 3);
    const snapshot = { session: { state: 'paused_tracking' }, safety: { freshCalibrationRequired: true } };
    dispatch({ detail: { type: 'session_changed', payload: { snapshot } } });
    assert.deepEqual(snapshots, mode === 'game' ? [snapshot] : [], 'real tracking/session delivery remains');
    assert.equal(snapshot.safety.freshCalibrationRequired, true);
  });
}

test('actual song end advances and retains score/events without redundant Next toast', () => {
  const first = { id: 'one', songName: 'First' }, second = { id: 'two', songName: 'Second' };
  const run = { purpose: 'play', xr: false, position: 0, map: first, queue: [first, second], songs: [], playlist: { id: 'daily' } };
  const notices = [], events = [], plays = [];
  let returns = 0;
  const state = {};
  const ended = vm.runInNewContext(`${appFunction('songEnded')};songEnded`, {
    state, game: { setAthleteApi() {} }, menu: { xr: { active: false } },
    say: text => notices.push(text), playSong: owner => plays.push(owner), backToMenu: () => { returns++; },
    CustomEvent, dispatchEvent: event => events.push(event)
  });
  ended(run, 'completed', { score: 17, hits: 3, misses: 1, maxCombo: 2 });
  assert.equal(run.position, 1); assert.equal(run.map, second); assert.equal(run.songs[0].score, 17);
  assert.equal(events[0].detail.next, 'two'); assert.deepEqual(plays, [run]);
  assert.equal(returns, 0); assert.deepEqual(notices, []);
  ended(run, 'completed', { score: 23 });
  assert.equal(run.songs.length, 2); assert.equal(returns, 1);
  assert.equal(events[1].detail.next, null); assert.deepEqual(notices, []);
});

test('actual note publication still exposes contextual non-game errors, not a blanket hide', () => {
  const note = { textContent: '' }, messages = [];
  const kit = { layout: {}, items: [{ key: 'v2-header-bg', alive: true }] };
  const say = vm.runInNewContext(`${appFunction('say')};say`, {
    note, sayTimer: 0, clearTimeout, setTimeout, clearNotice() {}, round5Host: { kit, active: true },
    showMenuToast(owner, text) { assert.equal(owner, kit); messages.push(text); },
  });
  say('Could not load playlists: offline', 0);
  say('Could not preview audio: unavailable', 0);
  assert.deepEqual(messages, ['Could not load playlists: offline', 'Could not preview audio: unavailable']);
  assert.equal(note.textContent, messages[1]);
});

test('actual action failure still has contextual feedback rather than a swallowed command', async () => {
  const map = {}, run = { map }, state = { run }, notices = [], sessions = [];
  const flatUi = { session: { session: { state: 'playing' } }, view: {}, busy: false };
  const command = vm.runInNewContext(`${appFunction('flatGameCommand')};flatGameCommand`, {
    state, flatUi, gameRunActive: () => true, round5Host: { update() {} },
    game: { async pause() { throw new Error('Audio pause failed'); } },
    message: error => error.message, say: text => notices.push(text), syncFlatGameplay: session => sessions.push(session)
  });
  await command('pause');
  assert.deepEqual(notices, ['Could not pause: Audio pause failed']);
  assert.equal(sessions[0], flatUi.session); assert.equal(flatUi.busy, false);
});
