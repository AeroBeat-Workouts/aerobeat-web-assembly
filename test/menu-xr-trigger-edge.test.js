// @ts-check
// Production native adapter -> actual runtime onPress -> production hands.
// Source regression only: no headset, real controller, or installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pc from 'playcanvas';
import { createXr } from '../src/menu/xr.js';
import { createHands, WRIST_DIAMETER } from '../src/menu/hands.js';
import { createVerbs } from '../src/menu/verbs.js';

test('native stick uses the hovered panel axis once, including at a boundary', t => {
  const { api, input, source, frame, press, release, selected } = fixture(t);
  const axes = [0, 0, .15, 0];
  Object.assign(source, { gamepad: { axes } });
  const travel = [];
  const inner = { axis: 'x', rayToDesign: ray => ({ x: ray.origin.x, y: ray.direction.z }),
    contains: (x, y) => x === 0 && y === -1, scrollBy(delta) { travel.push(delta); return false; } };
  api.setScrollRegions(() => [inner, { ...inner, axis: 'y', scrollBy: () => assert.fail('chained') }]);
  frame(); axes[3] = 1; frame();
  axes[2] = .5; frame(); axes[2] = -1; frame();
  press();
  assert.deepEqual(selected, ['ray']);
  frame();
  api.runAfterSelect(() => assert.equal(selected.length, 1));
  input.fire('select', source);
  release();
  assert.equal(selected.length, 1);
  assert.deepEqual(travel, [11.52, -11.52]);
});

test('grip tap never selects; grip drag captures past bounds and reverses without clicking', t => {
  const { api, frame, grip, drop, selected, translate } = fixture(t);
  const travel = [];
  const region = { axis: 'y', rayToDesign: ({ origin }) => ({ x: 0, y: origin.x }),
    contains: (_, y) => Math.abs(y) < 6, ...dragMethods(travel) };
  api.setScrollRegions(() => [region, { ...region, beginDrag: () => assert.fail('chained') }]);
  api.onSqueeze(() => assert.fail('captured grip reached the world'));
  frame(); grip(); translate(5); frame(); drop();
  assert.deepEqual(travel, []);
  assert.deepEqual(selected, []);
  translate(0); frame(); grip(); translate(6); frame(); translate(10); frame(); translate(0); frame();
  drop();
  assert.deepEqual(travel, ['begin', -6, -4, 10, 'end']);
  assert.deepEqual(selected, []);
});

test('trigger activates immediately without dragging; off-region grip reaches the world', t => {
  const f = fixture(t), travel = [], world = [];
  const region = { axis: 'x', rayToDesign: ray => ray.origin, contains: x => x === 0, ...dragMethods(travel) };
  f.api.setScrollRegions(() => [region]);
  f.api.onSqueeze((o, d, source) => world.push([o.x, source]));
  f.frame(); f.press();
  assert.deepEqual(f.selected, ['ray']);
  f.translate(12); f.frame(); f.input.fire('select', f.source); f.release();
  f.grip();
  assert.deepEqual(world, [[12, f.source]]);
  f.translate(0); f.frame(); f.drop();
  assert.deepEqual(travel, []);
  assert.deepEqual(f.selected, ['ray']);
});

function dragMethods(log) {
  return {
    beginDrag(time) { assert.ok(Number.isFinite(time)); log.push('begin'); return true; },
    dragBy(delta) { log.push(delta); return false; }, // Clamped travel still owns capture.
    endDrag() { log.push('end'); return true; },
    cancelDrag() { log.push('cancel'); },
  };
}

test('second controller cannot steal or click a captured region', t => {
  const f = fixture(t), log = [];
  const other = { ...f.source, handedness: 'left' };
  f.input.inputSources.push(other);
  const region = { axis: 'x', contains: () => true, rayToDesign: ray => ray.origin, ...dragMethods(log) };
  f.api.setScrollRegions(() => [region]);
  f.api.onSqueeze(() => assert.fail('locked region leaked a grip to the world'));
  f.frame(); f.grip(); f.grip(other);
  f.translate(10); f.frame(); f.drop(other);
  f.translate(20); f.frame(); f.drop();
  assert.deepEqual(log, ['begin', -10, -10, 'end']);
  assert.deepEqual(f.selected, []);
});

for (const [reason, interrupt] of Object.entries({
  route: f => { f.live.length = 0; f.frame(); },
  provider: f => f.api.setScrollRegions(null),
  source: f => f.input.fire('remove', f.source),
  pose: f => { f.setPose(false); f.frame(); },
  squeezeend: f => f.cancelGrip(),
  poll: f => { f.source.squeezing = false; f.frame(); },
  replacement: f => f.grip(),
  session: f => f.xr.fire('end'),
  disposal: f => { f.xr.active = false; f.api.destroy(); },
})) test(`active controller drag cancels once on ${reason}`, t => {
  const f = fixture(t), log = [];
  const live = [{ axis: 'x', contains: () => true, rayToDesign: ray => ray.origin, ...dragMethods(log) }];
  f.api.setScrollRegions(() => live);
  f.frame(); f.grip(); f.translate(12); f.frame();
  interrupt({ ...f, live });
  assert.deepEqual(log, ['begin', -12, 'cancel']);
  f.cancelGrip(); f.input.fire('squeeze', f.source);
  assert.deepEqual(log, ['begin', -12, 'cancel']);
  assert.deepEqual(f.selected, []);
});

test('XR panel pose, cursor projection and tip hit agree through both turns and return to menu', () => {
  const runtime = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const part = (start, end) => runtime.slice(runtime.indexOf(start), runtime.indexOf(end, runtime.indexOf(start)));
  const make = new Function('pc', 'hands', 'WRIST_DIAMETER', `
    const DW=1600, DH=1000, TAN=.5, FOCAL=1000, PITCH=-6, CAM_POS=new pc.Vec3(0,1.6,0);
    const cam={getRotation:()=>new pc.Quat().setFromEulerAngles(PITCH,0,0)}, changingTheme=false, busy=()=>false;
    ${part('  const CAM_ROT =', '  const worldLayer =')}
    ${part('  function setPanelYaw(', '  if (hudYaw)')}
    ${part('  const targetDepths =', '  xr = createXr(')}
    return {setPanelYaw, worldAt, rayAt, rayToDesign};`);
  let center;
  const panel = make(pc, { targets: [{ name: 'pause', entity: { getPosition: () => center } }],
    targetsOnScreen: () => ({ pause: { left: 190, right: 410, top: 280, bottom: 320 } }) }, WRIST_DIAMETER);
  const depth = -20 / panel.rayAt(300, 300).z;
  const tip = new pc.Vec3(.2, 1.3, -.6);
  const forward = panel.worldAt(300, 300, depth);
  for (const yaw of [0, 15, 90, 180, -135, -90, 0]) {
    panel.setPanelYaw(yaw);
    assert.equal(-20 / panel.rayAt(300, 300).z, depth);
    center = panel.worldAt(300, 300, depth);
    const angle = yaw * Math.PI / 180;
    const expected = new pc.Vec3(forward.x * Math.cos(angle) + forward.z * Math.sin(angle),
      forward.y, forward.z * Math.cos(angle) - forward.x * Math.sin(angle));
    assert.ok(center.distance(expected) < 1e-5, `world position at ${yaw} degrees`);
    const hit = panel.rayToDesign(tip, center.clone().sub(tip).normalize());
    assert.ok(hit.overControl && hit.point.distance(center) < 1e-5);
    assert.ok(Math.abs(hit.x - 300) < 1e-5 && Math.abs(hit.y - 300) < 1e-5);
  }
});

test('a headset recentre is reported once per reset, only from the current space', t => {
  let recentres = 0;
  const f = fixture(t, false, undefined, () => { recentres++; });
  const space = f.xr._referenceSpace, reset = () => new Event('reset');
  f.frame(); f.frame();
  space.dispatchEvent(reset());
  assert.equal(recentres, 1);
  const next = f.xr._referenceSpace = new EventTarget();
  f.frame();
  space.dispatchEvent(reset());
  assert.equal(recentres, 1);
  next.dispatchEvent(reset());
  assert.equal(recentres, 2);
});

test('equipment origin determines hover, line and trigger hit without moving the world ray', t => {
  let tip = 1;
  const f = fixture(t, false, () => ({ x: tip, y: 0, z: 0 }));
  f.frame();
  assert.equal(f.states.at(-1).hover, 'current-target');
  assert.deepEqual(f.lines, [[1, 1]]);
  assert.equal(f.api.ray(f.source).o.x, 0);
  f.press();
  assert.deepEqual(f.selected, ['ray']);
  f.release(); f.frame();
  tip = 0;
  f.frame();
  assert.equal(f.states.at(-1).hover, undefined);
  assert.deepEqual(f.lines.at(-1), [0, 0], 'the menu beam follows the tip off target');
  f.press();
  assert.deepEqual(f.selected, ['ray']);
});

test('tracked menu beam survives empty space and off-panel aim; only targets hover', t => {
  const f = fixture(t);
  f.setEmpty(true); f.frame();
  assert.equal(f.lines.length, 1);
  assert.equal(f.api.hit, null);
  assert.equal(f.states.at(-1).hover, undefined);
  f.setVisible(false); f.frame();
  assert.equal(f.lines.length, 2);
  assert.equal(f.api.hit, null);
  f.setVisible(true); f.setEmpty(false); f.frame();
  assert.equal(f.lines.length, 3);
  assert.equal(f.states.at(-1).hover, 'current-target');
  f.setPose(false); f.frame();
  assert.equal(f.lines.length, 3, 'lost tracking must not draw a stale beam');
});

test('hosted play hides the beam even on a Pause target; paused menus restore it', t => {
  const f = fixture(t);
  f.frame();
  f.state.mode = 'game'; f.flatUi.phase = 'playing'; f.frame();
  assert.equal(f.lines.length, 1);
  assert.equal(f.states.at(-1).hover, 'current-target');
  f.press(); f.release();
  assert.deepEqual(f.selected, ['ray']);
  f.setEmpty(true); f.frame();
  assert.equal(f.lines.length, 1);
  f.flatUi.phase = 'paused'; f.frame();
  assert.equal(f.lines.length, 2);
});

function fixture(t, withDraw = false, equipmentRayOrigin = undefined, onRecentre = undefined) {
  const canvas = Object.assign(new EventTarget(), { width: 640, height: 480,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }) });
  const device = new pc.NullGraphicsDevice(canvas);
  const source = { inputSource: { targetRaySpace: {} }, targetRayMode: 'tracked-pointer', handedness: 'right', selecting: false, squeezing: false };
  const input = Object.assign(new pc.EventHandler(), { inputSources: [source] });
  const session = new EventTarget();
  const xr = Object.assign(new pc.EventHandler(), { supported: true, active: true, type: pc.XRTYPE_VR,
    input, session, _referenceSpace: new EventTarget(), views: { list: [] },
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
  let visible = true, pose = true, empty = false, poseX = 0;
  // Even an empty menu region has a nearer design-plane projection.
  const lines = [];
  const screen = { id: 'home' }, state = { mode: 'menu' }, flatUi = { phase: null };
  const runtime = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
  const host = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const option = host.match(/^\s*showXrBeam: (.*),$/m);
  assert.ok(option);
  const showXrBeam = new Function('state', 'flatUi', `return ${option[1]};`)(state, flatUi);
  const drawStart = runtime.indexOf('    drawRay(origin,');
  assert.ok(drawStart >= 0);
  const drawEnd = runtime.indexOf('    prepare:', drawStart);
  const camera = { gammaCorrection: 0 }, warmed = [];
  const drawRay = new Function('screen', 'showXrBeam', 'createXrBeam', 'pc', 'app', 'camera', `
    'use strict';
    const selectorsVisible = true, beams = [], ctx = {}, theme = { id: 'new-years' }; let beamCount = 0;
    // This scroll-grip fixture never starts a world stroke.
    const squeezeIds = new Map(), verbs = { drawing: () => false };
    ${runtime.slice(runtime.indexOf('  const goldRay ='), runtime.indexOf('  xr = createXr('))}
    return ({${runtime.slice(drawStart, drawEnd)}}).drawRay;`)(screen, showXrBeam,
    () => ({ show: (_, start, end, ink) => ink.a ? lines.push([start.x, end.x]) : warmed.push(camera.gammaCorrection) }), pc, app, camera);
  const rayToDesign = o => {
    const miss = empty || (equipmentRayOrigin && o.x !== 1);
    return visible ? { x: miss ? 400 : 100, y: miss ? 300 : 100, overControl: !miss,
      point: new pc.Vec3(o.x, 0, -1), depth: 1 } : null;
  };
  const api = createXr({ pc, app, hands, rayToDesign, drawRay, equipmentRayOrigin, onRecentre,
    cam: { camera: {}, getPosition: () => new pc.Vec3() },
    rig: { getWorldTransform: () => new pc.Mat4() }, onStart() {}, onEnd() {} });
  const start = runtime.indexOf('  xr.onPress((o, d, source) => {');
  const end = runtime.indexOf('  // A squeeze', start);
  assert.ok(start >= 0 && end > start);
  const events = [], vrPresses = new Map();
  const verbs = createVerbs({ pc, paused: () => screen.id === 'hidden' });
  if (withDraw) verbs.addDrawSurface({ enabled: true, getPosition: () => new pc.Vec3(0, 0, -4) },
    { plane: { normal: [0, 0, 1] }, extent: [5, 1.6], onStroke: e => events.push(e) });
  // Extend the existing production-source fixture through real verb arbitration and held updates.
  const bandStart = runtime.indexOf('  const inRect =');
  const bandEnd = runtime.indexOf(';', runtime.indexOf('  const inBand =', bandStart)) + 1;
  const inBand = new Function('hands', 'WRIST_DIAMETER', `${runtime.slice(bandStart, bandEnd)}\nreturn inBand;`)(hands, WRIST_DIAMETER);
  const pointerStart = runtime.indexOf('  function rayPointer(');
  const rayPointer = new Function('hands', 'rayToDesign', 'inBand', `${runtime.slice(pointerStart, start)}\nreturn rayPointer;`)(hands, rayToDesign, inBand);
  new Function('xr', 'hands', 'rayToDesign', 'verbs', 'screen', 'destroyed', 'changingTheme',
    'vrPresses', 'rayPointer', 'inBand', runtime.slice(start, end))(
    api, hands, rayToDesign, verbs, screen, false, false, vrPresses, rayPointer, inBand);
  const heldStart = runtime.indexOf('  function updateVrStrokes() {');
  const heldEnd = runtime.indexOf('\n\n  // ---', heldStart);
  const moveHeld = new Function('xr', 'verbs', 'vrPresses', 'rayPointer', `${runtime.slice(heldStart, heldEnd)}\nreturn updateVrStrokes;`)(api, verbs, vrPresses, rayPointer);
  xr.fire('start');
  const frame = () => {
    xr.fire('update', { session, getPose: () => pose ? { transform: {
      position: { x: poseX, y: 0, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } } : null });
    api.update(.016); app.fire('update', 0.016); moveHeld();
  };
  const press = () => { source.selecting = true; input.fire('selectstart', source); };
  const release = () => { source.selecting = false; input.fire('selectend', source); };
  const grip = (src = source) => { src.squeezing = true; input.fire('squeezestart', src); };
  const cancelGrip = (src = source) => { src.squeezing = false; input.fire('squeezeend', src); };
  const drop = (src = source) => { input.fire('squeeze', src); cancelGrip(src); };
  t.after(() => { verbs.destroy(); api.destroy(); hands.destroy(); device.destroy(); });
  return { camera, warmed, api, xr, input, source, target, selected, arms, states, screen, state, flatUi, frame, press, release, lines,
    grip, drop, cancelGrip, events, verbs, setEmpty(value) { empty = value; }, translate(x) { poseX = x; },
    setVisible(value) { visible = value; }, setPose(value) { pose = value; } };
}

test('native finite drawing behind an empty design plane starts, follows a hold and releases', t => {
  const f = fixture(t, true); f.frame();
  assert.equal(f.states.at(-1).hover, 'current-target');
  // Change aim before the next hover frame: stale target hover must not swallow the new press.
  f.setEmpty(true); f.press();
  assert.equal(f.events[0]?.phase, 'start');
  assert.equal(f.events[0].point.z, -4, 'the finite draw plane is behind the empty projection');
  assert.deepEqual(f.selected, []);
  f.translate(0.25); f.frame();
  assert.equal(f.api.hit, null, 'no detached XR cursor on an empty fallback plane');
  assert.equal(f.events.at(-1).phase, 'move');
  assert.equal(f.events.at(-1).point.x, 0.25);
  f.release(); f.frame();
  assert.equal(f.events.at(-1).phase, 'end');
  f.press(); assert.equal(f.events.filter(e => e.phase === 'start').length, 2);
});

test('native drawing entering the actual menu band ends without selecting or rearming while held', t => {
  const f = fixture(t, true); f.setEmpty(true); f.frame(); f.press();
  assert.equal(f.events[0]?.phase, 'start');
  f.setEmpty(false); f.frame();
  assert.equal(f.events.at(-1).phase, 'end');
  f.setEmpty(true); f.frame();
  assert.equal(f.events.filter(e => e.phase === 'start').length, 1);
  assert.deepEqual(f.selected, []);
  f.release(); f.frame(); f.press();
  assert.equal(f.events.filter(e => e.phase === 'start').length, 2);
});

test('empty design projection does not consume a genuine open-sky launch', t => {
  const f = fixture(t); const launches = [];
  f.verbs.addSkyLaunch({ minElevationDeg: 0, onLaunch: e => launches.push(e) });
  f.frame(); f.setEmpty(true); f.press();
  assert.equal(launches.length, 1); assert.deepEqual(f.selected, []);
  for (let i = 0; i < 10; i++) f.frame();
  assert.equal(launches.length, 1, 'held input is not a new launch');
});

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

test('the hidden VR ray warms its gameplay shader once, invisibly, before the next menu', t => {
  const f = fixture(t); f.frame();
  f.lines.length = 0; f.state.mode = 'game'; f.flatUi.phase = 'playing'; f.camera.gammaCorrection = 1;
  for (let i = 0; i < 3; i++) f.frame();
  assert.deepEqual(f.warmed, [1]);
  assert.equal(f.lines.length, 0, 'nothing visible during play');
});
