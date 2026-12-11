// @ts-check
// Production native adapter -> actual runtime onPress -> production hands.
// Source regression only: no headset, real controller, or installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pc from 'playcanvas';
import { createXr } from '../src/menu/xr.js';
import { createHands } from '../src/menu/hands.js';

function fixture(t) {
  const canvas = Object.assign(new EventTarget(), { width: 640, height: 480,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }) });
  const device = new pc.NullGraphicsDevice(canvas);
  const source = { inputSource: { targetRaySpace: {} }, targetRayMode: 'tracked-pointer', handedness: 'right', selecting: false };
  const input = Object.assign(new pc.EventHandler(), { inputSources: [source] });
  const session = new EventTarget();
  const xr = Object.assign(new pc.EventHandler(), { supported: true, active: true, type: pc.XRTYPE_VR,
    input, session, _referenceSpace: {}, views: { list: [] },
    xrBridge: { presentationLayer: { framebufferWidth: 2048, framebufferHeight: 1024 } },
    isAvailable: () => true, end(callback) { xr.fire('end'); callback?.(); } });
  const app = Object.assign(new pc.EventHandler(), { xr, graphicsDevice: device, drawLine() {},
    render() { app.fire('postrender'); } });
  const hands = createHands(pc, app, null, { project: (p, out) => out.copy(p) });
  const selected = [], arms = [], states = [];
  hands.onState(state => states.push({ hover: state.hover[0]?.name, pressed: state.ray?.pressed }));
  const bounds = new pc.BoundingBox(new pc.Vec3(100, 100, 1), new pc.Vec3(70, 40, 0.1));
  const target = hands.register('current-target', { enabled: true,
    findComponents: () => [{ enabled: true, entity: { enabled: true }, meshInstances: [{ aabb: bounds }] }] },
  { onSelect: origin => selected.push(origin), onArm: progress => arms.push(progress) });
  let visible = true, pose = true;
  const rayToDesign = () => visible ? { x: 100, y: 100, point: new pc.Vec3(0, 0, -1), depth: 1 } : null;
  const api = createXr({ pc, app, hands, rayToDesign,
    cam: { camera: {}, getPosition: () => new pc.Vec3() },
    rig: { getWorldTransform: () => new pc.Mat4() }, onStart() {}, onEnd() {} });
  const screen = { id: 'home' };
  const runtime = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const start = runtime.indexOf('  xr.onPress((o, d, source) => {');
  const end = runtime.indexOf('  // A squeeze', start);
  assert.ok(start >= 0 && end > start);
  // Execute the actual bounded registration, not a replacement selection callback.
  new Function('xr', 'hands', 'rayToDesign', 'verbs', 'screen', 'destroyed', 'changingTheme',
    'vrPresses', 'rayPointer', runtime.slice(start, end))(
    api, hands, rayToDesign, { nearestOnRay: () => null }, screen, false, false, new Map(), () => null);
  xr.fire('start');
  const frame = () => {
    xr.fire('update', { session, getPose: () => pose ? { transform: {
      position: { x: 0, y: 0, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } } : null });
    api.update(); app.fire('update', 0.016);
  };
  const press = () => { source.selecting = true; input.fire('selectstart', source); };
  const release = () => { source.selecting = false; input.fire('selectend', source); };
  t.after(() => { api.destroy(); hands.destroy(); device.destroy(); });
  return { api, xr, input, source, target, selected, arms, states, screen, frame, press, release,
    setVisible(value) { visible = value; }, setPose(value) { pose = value; } };
}

test('native brief press selects synchronously; release/repress between frames is not lost or doubled', t => {
  const f = fixture(t); f.frame();
  f.press(); assert.deepEqual(f.selected, ['ray']);
  f.release(); f.press(); assert.equal(f.selected.length, 2, 'no intermediate render tick required');
  for (let i = 0; i < 188; i++) f.frame();
  assert.equal(f.selected.length, 2, 'three seconds held never repeats');
  assert.ok(f.arms.every(progress => progress === 0));
});

test('geometric miss preserves genuine held state and never rearms on target reacquisition', t => {
  const f = fixture(t); f.setVisible(false); f.frame(); f.press(); f.frame();
  assert.equal(f.states.at(-1).pressed, true, 'miss is not a physical release');
  assert.equal(f.states.at(-1).hover, undefined);
  f.setVisible(true); f.frame(); assert.deepEqual(f.selected, [], 'offscreen press is consumed, not deferred');
  f.release(); f.press(); assert.deepEqual(f.selected, ['ray']);
  f.setVisible(false); f.frame(); f.setVisible(true); f.frame();
  assert.deepEqual(f.selected, ['ray'], 'held exit/reentry cannot trigger again');
});

test('pose loss clears stale hover and a real press while tracking is absent is never deferred', t => {
  const f = fixture(t); f.frame();
  f.setPose(false); f.frame(); f.press(); f.frame();
  assert.equal(f.states.at(-1).hover, undefined);
  assert.equal(f.states.at(-1).pressed, true, 'tracking loss does not invent release');
  f.setPose(true); f.frame(); assert.deepEqual(f.selected, []);
  f.release(); f.press(); assert.deepEqual(f.selected, ['ray']);
});

test('removed source and late events cannot activate; readding a held source is not a fresh press', t => {
  const f = fixture(t); f.frame(); f.press();
  f.input.inputSources.splice(0); f.input.fire('remove', f.source); f.frame();
  f.input.fire('selectstart', f.source); assert.equal(f.selected.length, 1);
  f.input.inputSources.push(f.source); f.frame(); assert.equal(f.selected.length, 1);
  f.release(); f.press(); assert.equal(f.selected.length, 2);
  f.xr.fire('end'); f.press(); assert.equal(f.selected.length, 2, 'ended presentation rejects late native input');
});

test('disabled and hidden-screen presses cannot become later activations while held', t => {
  const f = fixture(t); f.frame(); f.target.disabled = true; f.press();
  f.target.disabled = false; f.frame(); assert.deepEqual(f.selected, []);
  f.release(); f.screen.id = 'hidden'; f.press(); f.screen.id = 'home'; f.frame();
  assert.deepEqual(f.selected, []);
  f.release(); f.press(); assert.deepEqual(f.selected, ['ray']);
});
