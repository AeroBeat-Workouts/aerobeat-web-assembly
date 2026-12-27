import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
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
