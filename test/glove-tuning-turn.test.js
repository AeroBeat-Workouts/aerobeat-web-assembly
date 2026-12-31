import test from 'node:test';
import assert from 'node:assert/strict';
import { equipmentEulerDegreesToQuaternion as rotation, multiplyEquipmentQuaternions as multiply } from '@aerobeat/web-contracts';
import { defaultGloveValues } from '../src/glove-tuning/settings-file.js';
import { compilePoses, createTurnTracker, planTurn, safeArc } from '../src/glove-tuning/turn.js';

const angles = (x, y, z = 0) => rotation({ x, y, z });
const identity = angles(0, 0);
function verify(base, turn, a, b) {
  assert.deepEqual(turn(0), a);
  assert.deepEqual(turn(1), b);
  let previous = a;
  for (let i = 0; i <= 200; i++) {
    const q = turn(i / 200);
    const {x,y,z,w} = multiply(base, q);
    assert.ok(2*(y*z - x*w) < Math.SQRT1_2, 'cuff faces sky');
    assert.ok(1 - 2*(x*x + y*y) > -Math.SQRT1_2, 'cuff faces note');
    assert.ok(Math.abs(previous.x*q.x + previous.y*q.y + previous.z*q.z + previous.w*q.w) > .999, 'abrupt rotation');
    previous = q;
  }
}
for (const hand of ['left', 'right']) {
  const values = defaultGloveValues(), base = rotation(values.base[hand]);
  const keys = [hand === 'left' ? 'idleL' : 'idleR', 'guard', 'straight', hand === 'left' ? 'hookL' : 'hookR', 'uppercut'];
  for (const from of keys) for (const to of keys) if (from !== to) {
    test(`${hand}: ${from} to ${to} and interrupted return`, () => {
      const a = rotation(values.states[from]), b = rotation(values.states[to]);
      const turn = planTurn(base, a, b);
      verify(base, turn, a, b);
      const midway = turn(.42);
      verify(base, planTurn(base, midway, a), midway, a);
    });
  }
}
test('the tracker applies the selected direction only, then falls back to global timing', () => {
  const values = defaultGloveValues(), poses = compilePoses(values), track = createTurnTracker();
  values.pairs['right:hookR:uppercut'] = { type: 'linear', durationMs: 400 };
  const tick = (key, at) => track('right', poses, key, at, values, 1);
  const { base, targets } = poses.right;
  tick('hookR', 0);
  tick('uppercut', 100);
  assert.deepEqual(tick('uppercut', 300), planTurn(base, targets.hookR, targets.uppercut)(.5));
  assert.deepEqual(tick('uppercut', 500), targets.uppercut);
  tick('hookR', 600);
  assert.deepEqual(tick('hookR', 700), targets.hookR);
});
test('safe endpoints with an unsafe short arc take a continuous detour', () => {
  const a = angles(0, 120), b = angles(0, -120);
  assert.equal(safeArc(a, b), false);
  verify(identity, planTurn(identity, a, b), a, b);
});
test('reject a bad endpoint on either side, including base rotation', () => {
  assert.throws(() => planTurn(identity, angles(0, 180), identity), /note/);
  assert.throws(() => planTurn(identity, identity, angles(-90, 0)), /sky/);
  assert.throws(() => planTurn(angles(-90, 0), identity, identity), /sky/);
});
