import test from 'node:test';
import assert from 'node:assert/strict';
import { EventHandler, Entity, XrInputSource } from 'playcanvas';
import { attachReviewNativeXrInput } from '../scripts/review-native-xr-input.mjs';
import { xrTposeCalibration } from '../src/xr-equipment-source.js';

const options = { reviewBuild: true, inputLabel: 'SCRIPTED' };
function fixture() {
  globalThis.location = { hostname: 'localhost', pathname: '/integration.html' };
  const camera = new Entity('native camera'); camera.setLocalPosition(0, 1.6, 0);
  const xr = new EventHandler(); xr.session = {}; xr.active = true; xr.camera = camera;
  xr.input = new EventHandler();
  xr.input.inputSources = ['left', 'right'].map(handedness => new XrInputSource(xr, {
    handedness, targetRayMode: 'tracked-pointer', targetRaySpace: {}, hand: new Map(), profiles: ['oculus-hand']
  }));
  const integration = { menu: { app: { xr }, context: { camera }, xr: { active: true } } };
  const tick = () => xr.fire('update', { session: xr.session });
  return { xr, camera, integration, tick };
}

test('explicit review-only opt in; production page is rejected', () => {
  const f = fixture();
  assert.throws(() => attachReviewNativeXrInput(f.integration), /Explicit/);
  globalThis.location = { hostname: 'www.aerobeat-workouts.com', pathname: '/' };
  assert.throws(() => attachReviewNativeXrInput(f.integration, options), /Explicit/);
});

test('real PC wrappers retain native source/update/head; calibration consumes scripted grips', () => {
  const f = fixture(), sources = f.xr.input.inputSources;
  const before = sources.map(s => Object.getOwnPropertyDescriptors(s));
  const native = sources.map(s => s.inputSource), update = sources[0].update;
  const helper = attachReviewNativeXrInput(f.integration, options);
  helper.tPose();
  const pose = s => ({ position: s.getLocalPosition(), orientation: s.getLocalRotation() });
  assert.ok(xrTposeCalibration({ left: pose(sources[0]), right: pose(sources[1]) }, { position: f.camera.getLocalPosition() }));
  assert.equal(f.camera.getLocalPosition().y, 1.6);
  assert.equal(sources[0].update, update);
  // Node's PC XrHand has no browser XRHand joint catalog; do not mistake
  // that unsupported fixture for a real native hand-frame execution.
  const controller = new XrInputSource(f.xr, { handedness: 'left', targetRaySpace: {} });
  let poseCalls = 0;
  controller.update({ getPose() { poseCalls++; return null; } });
  assert.equal(poseCalls, 1, 'ordinary controller update uses native getPose');
  sources.forEach((s, i) => assert.equal(s.inputSource, native[i]));
  assert.throws(() => helper.aim('continue'), /Missing seam/);
  assert.throws(() => attachReviewNativeXrInput(f.integration, options), /Already/);
  helper.detach(); helper.detach();
  sources.forEach((s, i) => assert.deepEqual(Object.getOwnPropertyDescriptors(s), before[i]));
  assert.equal(f.xr.session, helper.session);
  const second = attachReviewNativeXrInput(f.integration, options);
  f.xr.fire('end');
  assert.equal(second.snapshot().attached, false);
  sources.forEach((s, i) => assert.deepEqual(Object.getOwnPropertyDescriptors(s), before[i]));
});

test('PC events/buttons run only on actual supplied XR update; real frame identity retained', async () => {
  const f = fixture(), source = f.xr.input.inputSources[1], events = [];
  for (const name of ['squeezestart', 'squeeze', 'squeezeend', 'selectstart', 'select', 'selectend']) {
    f.xr.input.on(name, (s, event) => events.push({ name, s, event }));
  }
  const h = attachReviewNativeXrInput(f.integration, options), frame = { session: f.xr.session };
  h.button('right', 'squeeze', true);
  assert.equal(source.squeezing, false); assert.equal(events.length, 0);
  f.xr.fire('update', frame);
  assert.equal(source.gamepad.buttons[1].pressed, true);
  assert.equal(events[0].event.frame, frame); assert.equal(events[0].s, source);
  assert.equal(events[0].event.inputLabel, 'SCRIPTED'); assert.equal(events[0].event.isTrusted, false);
  const waiting = h.waitFrames(2); f.tick(); f.tick(); await waiting;
  h.button('right', 'squeeze', false); f.tick();
  h.button('right', 'select', true); f.tick(); h.button('right', 'select', false); f.tick();
  assert.deepEqual(events.map(e => e.name), ['squeezestart', 'squeeze', 'squeezeend', 'selectstart', 'select', 'selectend']);
  h.detach();
});

test('detach on source removal/session end rejects wait and restores accessors', async () => {
  const f = fixture(), source = f.xr.input.inputSources[0];
  const h = attachReviewNativeXrInput(f.integration, options);
  const waiting = h.waitFrames(1);
  f.xr.input.fire('remove', source);
  await assert.rejects(waiting, /detached/);
  assert.equal(source.hand !== null, true); assert.equal(source.grip, false);
  assert.throws(() => h.pose('left', { x: 0, y: 1, z: 0 }), /no longer/);
});
