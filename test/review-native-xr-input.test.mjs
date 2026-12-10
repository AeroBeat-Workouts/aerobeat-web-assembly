import test from 'node:test';
import assert from 'node:assert/strict';
import { EventHandler, Entity, XrInputSource, Vec3, Quat } from 'playcanvas';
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
  assert.throws(() => helper.ray('right', { x: 0, y: 1, z: 0 }), /Missing seam/);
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

test('offset-space adapter uses unchanged native source identity and restores native descriptor', () => {
  const f = fixture(), source = f.xr.input.inputSources[1], native = source.inputSource;
  const before = Object.getOwnPropertyDescriptors(native), originalTransform = globalThis.XRRigidTransform;
  // Explicit source fixture only: actual native getPose is Parent-owned validation.
  globalThis.XRRigidTransform = class { constructor(position, orientation) { this.position = position; this.orientation = orientation; } };
  const offsets = [];
  const base = { getOffsetReferenceSpace(transform) { const space = { transform }; offsets.push(space); return space; } };
  f.xr._referenceSpace = base;
  const rig = new Entity('rig'); rig.setPosition(3, 0, 2); rig.setEulerAngles(0, 30, 0); rig.addChild(f.camera);
  const hit = new Entity('target'); rig.addChild(hit); hit.setLocalPosition(0.5, 1.5, -2);
  f.integration.menu.rig = rig; f.integration.menu.targets = [{ name: 'continue', hit }];
  const h = attachReviewNativeXrInput(f.integration, options);
  try {
    assert.equal(h.capabilities.nativeMenuAim, true);
    assert.deepEqual(h.aim('continue'), { inputLabel: 'SCRIPTED', rayData: 'fixture-offset-reference-space', nativeOffsetSpace: true, physicalControllerTruth: false });
    assert.equal(h.snapshot().sources[1].rayData, 'SCRIPTED fixture-offset-reference-space');
    assert.equal(h.snapshot().physicalControllerTruth, false);
    assert.equal(source.inputSource, native); assert.equal(source._xrInputSource, native);
    assert.equal(source.inputSource.targetRaySpace, offsets[0]); assert.equal(f.xr._referenceSpace, base);
    const t = offsets[0].transform, d = new Quat(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w).transformVector(new Vec3(0,0,-1));
    const expected = hit.getLocalPosition().clone().sub(new Vec3(t.position.x,t.position.y,t.position.z)).normalize();
    assert.ok(d.distance(expected) < 1e-6, 'aim transforms actual world target into native rig-local ray');
    h.ray('right', { x: 0, y: 1, z: 0 });
    assert.equal(native.targetRaySpace, offsets[1]); assert.equal(offsets.length, 2);
  } finally { h.detach(); globalThis.XRRigidTransform = originalTransform; }
  assert.deepEqual(Object.getOwnPropertyDescriptors(native), before);
});

test('aim resolves ready native kit root with empty legacy targets and retains every readiness guard', () => {
  const f = fixture(), rig = new Entity('rig'), root = new Entity('native kit part');
  rig.addChild(f.camera); rig.addChild(root); root.setLocalPosition(0.5, 1.5, -2);
  const part = { key: 'setup-continue', alive: true, removing: false, hidden: false, show: 1, want: 1,
    target: { live: true }, disabled: false, onSelect() {}, root };
  f.integration.menu.targets = []; f.integration.menu.rig = rig; f.integration.menu.moving = false;
  f.integration.round5 = { kit: { items: new Set([part]) } };
  const h = attachReviewNativeXrInput(f.integration, options);
  let aimed = null;
  h.ray = (hand, origin, orientation) => { aimed = { hand, origin, orientation }; return 'SCRIPTED source fixture'; };
  try {
    assert.equal(h.aim('setup-continue'), 'SCRIPTED source fixture');
    const direction = aimed.orientation.transformVector(new Vec3(0,0,-1));
    assert.ok(direction.distance(root.getLocalPosition().clone().sub(aimed.origin).normalize()) < 1e-6);
    for (const [key, blocked] of [['alive', false], ['removing', true], ['hidden', true], ['show', 0.98], ['want', 0], ['disabled', true]]) {
      const old = part[key]; part[key] = blocked;
      assert.throws(() => h.aim('setup-continue'), /No ready native kit target/, key);
      part[key] = old;
    }
    part.target.live = false; assert.throws(() => h.aim('setup-continue'), /No ready/); part.target.live = true;
    f.integration.menu.moving = true; assert.throws(() => h.aim('setup-continue'), /No ready/); f.integration.menu.moving = false;
    assert.throws(() => h.aim('nonexistent'), /No ready/);
  } finally { h.detach(); }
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
