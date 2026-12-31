import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecovery } from '../src/glove-tuning/recovery.js';

const hook = { family: 'hook', beatCenterMs: 1000 };
const ease = () => 200;
const wrist = (t, x = 1.6) => ({ t, x, y: .55 });
const idle = { key: 'idleL', limit: 1 };
const strike = { key: 'hookL', limit: 1 };

function afterHook() {
  const recover = createRecovery();
  assert.deepEqual(recover('left', hook, 1000, 5000, wrist(5000), 1, ease), strike);
  return recover;
}

test('Idle is hand-specific; generation and time resets discard a held strike', () => {
  const recover = afterHook();
  assert.deepEqual(recover('right', null, 1001, 5001, null, 1, ease), { key: 'idleR', limit: 1 });
  assert.deepEqual(recover('left', null, 1001, 5001, null, 2, ease), idle);
  assert.deepEqual(afterHook()('left', null, 999, 5001, null, 1, ease), idle);
  assert.deepEqual(afterHook()('left', null, 1001, 4999, null, 1, ease), idle);
});

test('two 200 ms turns fit at 400 ms, not 399; reserve the final 200 ms for the incoming pose', () => {
  const next = { family: 'uppercut', beatCenterMs: 1500 };
  const incoming = { key: 'uppercut', limit: 1 };
  const recover = afterHook();
  assert.deepEqual(recover('left', next, 1100, 5100, wrist(5100, .6), 1, ease), { key: 'idleL', limit: .55 });
  assert.deepEqual(recover('left', next, 1300, 5300, wrist(5300, .6), 1, ease), incoming);
  assert.deepEqual(afterHook()('left', next, 1101, 5101, wrist(5101, .6), 1, ease), incoming);
});

test('fresh extended wrist holds; rapid retraction limits Idle until the wrist settles', () => {
  const recover = afterHook();
  const at = (t, x) => recover('left', null, t - 4000, t, wrist(t, x), 1, ease);
  assert.deepEqual(at(5400, 1.6), strike);
  const partial = at(5500, 1.31);
  assert.equal(partial.key, 'idleL');
  assert.ok(Math.abs(partial.limit - .275) < 1e-9);
  assert.deepEqual(at(5550, 1.5), partial);
  assert.deepEqual(at(5600, .6), { key: 'idleL', limit: .55 });
  assert.deepEqual(at(5700, .61), idle);
});

test('missing or stale wrists fall back after 250 ms on the sample clock, not song time', () => {
  for (const sample of [null, wrist(4700)]) {
    const recover = afterHook();
    assert.deepEqual(recover('left', null, 1001, 5249, sample, 1, ease), strike);
    assert.deepEqual(recover('left', null, 1001, 5250, sample, 1, ease), idle);
  }
});

test('guard holds through its beat then releases without wrist retraction', () => {
  const recover = createRecovery();
  const guard = { kind: 'guard', beatCenterMs: 1000 };
  for (const now of [900, 1000]) {
    assert.deepEqual(recover('left', guard, now, now, wrist(now), 1, ease), { key: 'guard', limit: 1 });
  }
  assert.deepEqual(recover('left', null, 1001, 1001, wrist(1001), 1, ease), idle);
});
