// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import * as pc from 'playcanvas';
import { arThemeWindowForLane } from '../src/ar-theme-window.js';
const near = (actual, expected) => expected.forEach((v, i) => assert.ok(Math.abs([actual.x, actual.y, actual.z][i] - v) < 1e-5, `${actual} != ${expected}`));
const lane = yawDegrees => ({ pivot: { x: 0, y: 0, z: 1.5 }, yawDegrees });

test('baseline lane uses a vertical world-metre window, not a ground disk', () => {
  const result = arThemeWindowForLane({ pc, worldTransform: new pc.Mat4(), lane: lane(0) });
  near(result.centerM, [0, 1.4, -1.5]); near(result.right, [1, 0, 0]); near(result.up, [0, 1, 0]);
  for (const vector of [result.centerM, result.right, result.up]) {
    assert.equal(Object.getPrototypeOf(vector), Object.prototype, 'aperture requires a plain record');
    assert.deepEqual(Object.keys(vector).sort(), ['x', 'y', 'z']);
  }
  assert.equal(result.radiusM, 2.5); assert.equal(result.featherM, 0.5);
});

test('native gameplayRoot already contains the pivoted lane yaw; never turn twice', () => {
  // Actual renderer.applyGameplayLaneFrame: translate p - R*p, then rotate.
  const worldTransform = new pc.Mat4().setTRS(new pc.Vec3(1.5, 0, 1.5),
    new pc.Quat().setFromEulerAngles(0, -90, 0), new pc.Vec3(1, 1, 1));
  const result = arThemeWindowForLane({ pc, worldTransform, lane: lane(-90) });
  near(result.centerM, [3, 1.4, 1.5]); near(result.right, [0, 0, 1]); near(result.up, [0, 1, 0]);
});

test('native lane-root yaw and parent rig scale/yaw are consumed exactly once', () => {
  const worldTransform = new pc.Mat4().setTRS(new pc.Vec3(10, 0.2, 20),
    new pc.Quat().setFromEulerAngles(0, 90, 0), new pc.Vec3(0.6, 0.6, 0.6));
  worldTransform.mul(new pc.Mat4().setTRS(new pc.Vec3(1.5, 0, 1.5),
    new pc.Quat().setFromEulerAngles(0, -90, 0), new pc.Vec3(1, 1, 1)));
  const before = worldTransform.clone(), frame = lane(-90);
  const result = arThemeWindowForLane({ pc, worldTransform, lane: frame });
  near(result.centerM, [10.9, 1.6, 17]); near(result.right, [1, 0, 0]); near(result.up, [0, 1, 0]);
  assert.ok(worldTransform.equals(before)); assert.deepEqual(frame, lane(-90));
});

test('absent native lane data supplies no window, allowing menu-only transparent composition', () => {
  assert.equal(arThemeWindowForLane({ pc, worldTransform: new pc.Mat4(), lane: null }), null);
});
