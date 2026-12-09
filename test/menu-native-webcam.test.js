// @ts-check
// Source-only: actual native-menu adapter with a borrowed raw-pose CV boundary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { bindNativeWebcamWrists, MENU_POSE_STALE_MS } from '../src/menu/native-webcam.js';

function fixture(t) {
  let now = 1000, active = true, destroyed;
  t.mock.method(performance, 'now', () => now);
  const updates = new EventEmitter();
  updates.graphicsDevice = { canvas: { clientWidth: 1600, clientHeight: 1000 } };
  const writes = [];
  const menu = { app: updates, hands: { setWrists: value => writes.push(value) }, onDestroy: fn => { destroyed = fn; } };
  let frame = { timestampMs: now, landmarks: [
    { name: 'left_shoulder', x: .6, y: .4, confidence: 1 },
    { name: 'right_shoulder', x: .4, y: .4, confidence: 1 },
    { name: 'left_wrist', x: .6, y: .4, confidence: 1 }
  ] };
  // No start/prepare/create/processPoseSample methods exist. The adapter must only borrow frames.
  const cv = { running: true, getLatestPoseFrame: () => frame };
  const game = { graph: { cv }, videoElement: () => ({ videoWidth: 640, videoHeight: 480 }) };
  const dispose = bindNativeWebcamWrists(menu, game, () => active);
  t.after(dispose);
  return { cv, game, menu, writes, dispose, destroy: () => destroyed(),
    enable: value => { active = value; }, frame: value => { frame = value; },
    tick: value => { now = value; updates.emit('update'); } };
}

test('borrows only the existing CV raw frame without a calibration or second-CV path', t => {
  const f = fixture(t);
  f.tick(1000);
  const [left, right] = f.writes.at(-1);
  assert.equal(left.x, 1360);
  assert.ok(Math.abs(left.y - 1000 * .6 / 1.3) < 1e-9);
  assert.equal(right, null);
  assert.equal(f.menu.app.listenerCount('update'), 1);
  f.cv.running = false;
  f.tick(1001);
  assert.deepEqual(f.writes.at(-1), [null, null]);
});

test('repeated frames expire by original measurement time; future/null poses do not hold', t => {
  const f = fixture(t);
  f.tick(1000 + MENU_POSE_STALE_MS);
  assert.ok(f.writes.at(-1)[0]);
  f.tick(1001 + MENU_POSE_STALE_MS);
  assert.deepEqual(f.writes.at(-1), [null, null]);
  f.frame({ timestampMs: 5000, landmarks: [] }); f.tick(2000);
  assert.deepEqual(f.writes.at(-1), [null, null]);
  f.frame(null); f.tick(2001);
  assert.deepEqual(f.writes.at(-1), [null, null]);
});

test('releases ownership outside webcam menu and disposes listeners without stopping CV', t => {
  const f = fixture(t);
  f.tick(1000); f.enable(false); f.tick(1001);
  assert.equal(f.writes.at(-1), null);
  const count = f.writes.length;
  f.tick(1002); assert.equal(f.writes.length, count);
  f.enable(true); f.tick(1003); assert.ok(f.writes.at(-1)[0]);
  f.destroy(); f.dispose();
  assert.equal(f.menu.app.listenerCount('update'), 0);
  assert.equal(f.writes.at(-1), null);
  assert.equal(f.cv.running, true);
  f.tick(1004); assert.equal(f.writes.at(-1), null);
});

test('source replacement reads the current native graph instead of retaining the prior producer', t => {
  const f = fixture(t);
  f.tick(1000);
  const nextFrame = { timestampMs: 1001, sourceId: 'replacement-camera', mirrored: true, landmarks: [
    { name: 'left_shoulder', x: .6, y: .4, confidence: 1 },
    { name: 'right_shoulder', x: .4, y: .4, confidence: 1 },
    { name: 'left_wrist', x: .6, y: .4, confidence: 1 }
  ] };
  f.game.graph = { cv: { running: true, getLatestPoseFrame: () => nextFrame } };
  f.tick(1001);
  assert.deepEqual(f.writes.at(-1), [null, null], 'source replacement cancels any old pending hold');
  f.tick(1002); assert.ok(f.writes.at(-1)[0], 'the new current source maps normally after release');
});
