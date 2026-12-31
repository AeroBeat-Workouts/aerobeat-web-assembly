import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecovery } from '../src/glove-tuning/recovery.js';

const note = (family, beatCenterMs) => ({ kind: family === 'guard' ? 'guard' : 'punch', family, beatCenterMs });
function right() {
  const recover = createRecovery();
  return (t, next, x, y) => recover('right', next, t, t, x == null ? null : { t, x, y }, 1, () => 100);
}

test('right hook follows through across the body, retracts to Idle, uppercut, Idle, straight', () => {
  const tick = right(), hook = note('hook', 100), upper = note('uppercut', 1500), straight = note('straight', 2000);
  assert.equal(tick(0, hook, 2.4, 1).key, 'hookR');
  tick(100, hook, 1, 1.4);
  assert.equal(tick(250, null, .4, 1.6).key, 'hookR');
  assert.equal(tick(1000, upper, .4, 1.6).key, 'hookR');
  const partial = tick(1050, upper, 1.3, 1.1);
  assert.equal(partial.key, 'idleR');
  assert.ok(partial.limit > 0 && partial.limit < 1);
  const moving = tick(1150, upper, 2.4, .55);
  assert.ok(moving.limit > partial.limit && moving.limit < 1);
  assert.deepEqual(tick(1170, upper, 2.4, .55), { key: 'idleR', limit: 1 });
  assert.equal(tick(1200, upper, 2.4, .55).key, 'uppercut');
  tick(1500, upper, 2.4, 2);
  assert.equal(tick(1550, straight, 2.4, 1.5).key, 'idleR');
  tick(1650, straight, 2.4, .55);
  assert.equal(tick(1670, straight, 2.4, .55).limit, 1);
  assert.equal(tick(1700, straight, 2.4, .55).key, 'straight');
});

test('only tight notes skip Idle and a missing wrist falls back after tracking loss', () => {
  const tick = right();
  tick(100, note('hook', 100), 1, 1);
  assert.equal(tick(110, note('straight', 260), 1, 1).key, 'straight');
  assert.equal(tick(270, null).key, 'straight');
  assert.equal(tick(380, null).key, 'idleR');
});

test('the available gap must fit both selected Idle turns', () => {
  const duration = (from, to) => to === 'idleR' ? 160 : 80;
  for (const gap of [239, 240]) {
    const recover = createRecovery();
    recover('right', note('guard', 100), 100, 100, null, 1, duration);
    const result = recover('right', note('hook', 110 + gap), 110, 110, null, 1, duration);
    assert.equal(result.key, gap === 240 ? 'idleR' : 'hookR');
  }
});

test('guard releases even with extended wrists; hands and sessions stay independent', () => {
  const recover = createRecovery();
  const sample = { t: 100, x: 1.5, y: 2 };
  assert.equal(recover('left', note('guard', 100), 100, 100, sample, 1, () => 100).key, 'guard');
  assert.equal(recover('left', null, 101, 101, sample, 1, () => 100).key, 'idleL');
  assert.equal(recover('right', note('hook', 200), 130, 130, sample, 1, () => 100).key, 'hookR');
  assert.equal(recover('right', null, 140, 140, sample, 2, () => 100).key, 'idleR');
});
