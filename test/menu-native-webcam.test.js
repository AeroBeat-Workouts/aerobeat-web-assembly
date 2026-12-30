// @ts-check
// Source-only: actual native-menu adapter with a borrowed raw-pose CV boundary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { webcamDrawBudget } from '../src/integration/cv-render-budget.js';
import { createCameraMenuControls, CAMERA_MENU_CONTROLS_KEY, CAMERA_MENU_CONTROL_OPTIONS, CAMERA_MENU_CONTROLS_SETTING } from '../src/integration/camera-menu-controls.js';
import { bindNativeWebcamWrists, MENU_POSE_STALE_MS } from '../src/menu/native-webcam.js';
import { WEBCAM_CONTROL_MODES } from '../src/menu/hands.js';

function fixture(t) {
  let now = 1000, active = true, destroyed;
  t.mock.method(performance, 'now', () => now);
  const updates = new EventEmitter();
  updates.graphicsDevice = { canvas: { clientWidth: 1600, clientHeight: 1000 } };
  const writes = [], sampleTimes = [];
  const menu = { app: updates, hands: { setWrists: (value, timestampMs) => { writes.push(value); sampleTimes.push(timestampMs); } }, onDestroy: fn => { destroyed = fn; } };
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
  return { cv, game, menu, writes, sampleTimes, dispose, destroy: () => destroyed(),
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
  assert.equal(f.sampleTimes.at(-1), 1000);
  f.tick(1016); assert.equal(f.sampleTimes.at(-1), 1000, 'render repeats preserve the raw15fps measurement clock');
  f.cv.running = false;
  f.tick(1017);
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

const appSource = await readFile(new URL('../src/integration/app.js', import.meta.url), 'utf8');

test('actual Root bindRound5 uses the sole native CV only for its current visible flat webcam menu', t => {
  t.mock.method(performance, 'now', () => 1000);
  const updates = new EventEmitter(), writes = [], destroy = [];
  updates.graphicsDevice = { canvas: { clientWidth: 1600, clientHeight: 1000 } };
  const m = { app: updates, screen: { id: 'home' }, hidden: false, destroyed: false,
    setSelectorsVisible(visible) { this.selectorsVisible = visible; },
    hands: { setWrists: value => writes.push(value), setWebcamControlMode(mode) { this.mode = mode; } }, onDestroy: fn => destroy.push(fn),
    xr: { active: false, onChange: () => () => {} } };
  const raw = { timestampMs: 1000, landmarks: [
    { name: 'left_shoulder', x: .6, y: .4, confidence: 1 },
    { name: 'right_shoulder', x: .4, y: .4, confidence: 1 },
    { name: 'left_wrist', x: .6, y: .4, confidence: 1 }
  ] };
  const cv = Object.freeze({ running: true, getLatestPoseFrame: () => raw });
  const game = { graph: { cv }, videoElement: () => ({ videoWidth: 640, videoHeight: 480 }), setHostedXrHudVisible() {},
    setWebcamCalibrationCaptureEnabled(enabled) { assert.equal(enabled, false); } };
  const host = { active: false, dispose() {}, suspend() {} };
  let input = 'webcam';
  const context = vm.createContext({ premiumTip: null, menu: m, game, pc: {}, state: { mode: 'menu' }, vertical: { route: 'home' }, flatUi: {}, kitHost: null, camera: null,
    ONBOARDING_V2_ROUTES: [], calibrationProfile: { inputMode: () => input }, bindNativeWebcamWrists, cameraMenuControls: createCameraMenuControls({ storage: null }),
    createRound5Host: () => host, attachSharedMenuFraming: () => () => {}, createMenuKit() {},
    document: { getElementById: () => null }, paidWorkoutAccess: () => false, bindHostedSurroundings: () => ({}),
    webcamDrawBudget, compareDraws: false, setCvReadoutXr: null, parkMenuGameplayWorld() {},
    preparePreviewSong() {}, clearPreviewPreparation() {},
    pollCalibrationSetup() {}, pollPausedCalibration() {}, showRound5() {}, refreshSongPreparation() {}, syncFlatGameplay() {}, gameRunActive: () => false });
  const start = appSource.indexOf('function bindRound5(m) {'), end = appSource.indexOf('\nfunction gameRunActive(', start);
  assert.ok(start >= 0 && end > start);
  vm.runInContext(appSource.match(/^function syncWebcamInterruption\(\) \{[\s\S]*?^\}/m)[0], context);
  vm.runInContext(`${appSource.slice(start, end)}\nbindRound5(menu);`, context);
  const tick = () => updates.emit('update');
  const mapped = () => { tick(); assert.equal(writes.at(-1)?.[0]?.x, 1360); };
  const disabled = () => { tick(); assert.equal(writes.at(-1), null); };
  assert.equal(m.hands.mode, 'mouse-only'); tick(); assert.equal(writes.length, 0, 'no wrist ownership before opt-in');
  context.cameraMenuControls.set('two-hand-hold'); mapped();
  context.state.mode = 'game'; context.flatUi.phase = 'playing'; disabled(); assert.equal(m.selectorsVisible, false);
  context.flatUi.phase = 'paused'; mapped(); assert.equal(m.selectorsVisible, true);
  context.flatUi.calibration = {}; disabled(); context.flatUi.calibration = null;
  context.flatUi.phase = 'between'; disabled(); assert.equal(m.selectorsVisible, false);
  context.state.mode = 'menu'; mapped(); assert.equal(m.selectorsVisible, true);
  m.xr.active = true; disabled(); m.xr.active = false; mapped();
  m.hidden = true; disabled(); m.hidden = false; mapped();
  input = 'vr'; disabled(); input = 'webcam'; mapped();
  context.cameraMenuControls.set('mouse-only'); disabled();
  context.cameraMenuControls.set('two-hand-hold'); mapped();
  context.menu = {}; disabled(); context.menu = m; mapped();
  host.dispose(); assert.equal(writes.at(-1), null);
  const count = writes.length; tick(); assert.equal(writes.length, count);
  destroy.forEach(fn => fn()); assert.equal(updates.listenerCount('update'), 0);
  assert.equal(game.graph.cv, cv); assert.equal(cv.running, true);
  assert.equal(raw.landmarks[2].x, .6, 'menu coordinates never overwrite the raw gameplay input');
});

test('normal integration never mounts the standalone camera/CV factory', () => {
  assert.match(appSource, /import \{ bindNativeWebcamWrists \} from "\.\.\/menu\/native-webcam\.js"/);
  assert.doesNotMatch(appSource, /mountCameraButton\s*\(|from ["']\.\.\/menu\/webcam\.js["']/);
});

test('camera menu preference validates its closed enum, defaults and survives device-local reload', () => {
  assert.equal(CAMERA_MENU_CONTROL_OPTIONS[0].id, 'mouse-only');
  assert.equal(CAMERA_MENU_CONTROLS_SETTING.label, 'Experiments');
  assert.equal(CAMERA_MENU_CONTROL_OPTIONS[0].label, 'None');
  assert.deepEqual(CAMERA_MENU_CONTROL_OPTIONS.map(option => option.id), WEBCAM_CONTROL_MODES);
  const rows = new Map(), storage = { getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value) };
  for (const stored of [null, 'garbage', '"either"', '{}', '[]', '42', '"vr"']) {
    if (stored === null) rows.clear(); else rows.set(CAMERA_MENU_CONTROLS_KEY, stored);
    assert.equal(createCameraMenuControls({ storage }).value, 'mouse-only');
  }
  const controls = createCameraMenuControls({ storage });
  for (const { id } of CAMERA_MENU_CONTROL_OPTIONS) {
    assert.equal(controls.set(id), true);
    assert.equal(createCameraMenuControls({ storage }).value, id);
  }
  for (const id of [undefined, null, '', 'both', 'one-hand', {}, 'point-swipe ']) assert.equal(controls.set(id), false);
  assert.equal(controls.value, 'wrist-confirm-right');
  assert.deepEqual([...rows.keys()], [CAMERA_MENU_CONTROLS_KEY], 'no calibration/input/gameplay preference is touched');
});

test('unavailable preference storage does not disable the current-page menu mode', () => {
  const storage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const controls = createCameraMenuControls({ storage });
  assert.equal(controls.value, 'mouse-only');
  assert.equal(controls.set('point-swipe'), true); assert.equal(controls.value, 'point-swipe');
  assert.deepEqual(controls.model(), { title: 'Camera Menu Controls', subtitle: null, value: 'point-swipe', enabled: true,
    options: CAMERA_MENU_CONTROL_OPTIONS, error: null });
});

test('actual synchronous host action applies, persists and redraws only a valid menu control mode', () => {
  const rows = new Map(), controls = createCameraMenuControls({ storage: { getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value) } });
  const modes = [], updates = [];
  const context = vm.createContext({ cameraMenuControls: controls, menu: { hands: { setWebcamControlMode: mode => modes.push(mode) } },
    vertical: { route: 'camera-menu-controls' }, round5Host: { update: model => updates.push(model) } });
  const start = appSource.indexOf('function setCameraControls('), end = appSource.indexOf('\nfunction privacyMenuView(', start);
  assert.ok(start >= 0 && end > start);
  vm.runInContext(appSource.slice(start, end), context);
  vm.runInContext('setCameraControls("one-hand-hold", {}, "dwell")', context);
  assert.deepEqual(modes, ['one-hand-hold']); assert.equal(updates.at(-1).value, 'one-hand-hold');
  assert.equal(createCameraMenuControls({ storage: { getItem: key => rows.get(key) ?? null, setItem() {} } }).value, 'one-hand-hold');
  vm.runInContext('setCameraControls("invalid")', context); assert.equal(modes.length, 1); assert.equal(updates.length, 1);
  context.vertical.route = 'home'; vm.runInContext('setCameraControls("two-hand-hold")', context);
  assert.equal(modes.at(-1), 'two-hand-hold'); assert.equal(updates.length, 1);
});

test('actual Settings dispatch opens camera controls separately and synchronous native intent updates host preference', () => {
  const rows = new Map(), storage = { getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, value) };
  const controls = createCameraMenuControls({ storage }), modes = [], notices = []; let rendered;
  const render = (_kit, model, actions) => {
    rendered = { model, actions, updates: [] };
    const current = rendered; return { parts: [], update: next => current.updates.push(next) };
  };
  const host = { active: true, route: null, screen: null,
    show(route, factory) { this.route = route; this.screen = factory({}); }, update(model) { this.screen.update(model); } };
  let recalibrations = 0;
  const context = vm.createContext({ premiumTip: null, cameraMenuControls: controls, CAMERA_MENU_CONTROLS_SETTING, background: { hurry() {} },
    requestRecalibration() { recalibrations++; },
    game: { setWebcamCalibrationCaptureEnabled(enabled) { assert.equal(enabled, false); } }, clearPreviewPreparation() {}, preparePreviewSong() {},
    menu: { hidden: false, xr: { active: false }, hands: { setWebcamControlMode: mode => modes.push(mode) } },
    vertical: { route: 'home' }, state: { mode: 'menu', athleteTier: null }, calibrationUi: { complete: true, tracking: false },
    round5Host: host, overlays: null, kitHost: null, ONBOARDING_V2_ROUTES: [], auth: { athlete: null },
    primaryView: () => ({}), tierLabel: () => 'Guest', settingsIdentity: {}, buildIdentityText: () => 'source-only',
    historyRoutes: ['home', 'library', 'archive', 'for-you', 'preview', 'search'], currentProfileIcon: () => undefined,
    accountHandle: () => undefined, settingsFamilyAction: () => undefined, dataAccountId: () => null,
    renderSettingsV2: render, renderCameraMenuControlsV2: render, say: value => notices.push(value), message: error => error.message });
  for (const [startText, endText] of [['function paidWorkoutAccess(', '\nfunction requirePaidWorkout('],
    ['function menuIdentityView(', '\nfunction setCameraControls('], ['function setCameraControls(', '\nfunction privacyMenuView('],
    ['function showRound5(', '\nfunction signIn(']]) {
    const start = appSource.indexOf(startText), end = appSource.indexOf(endText, start);
    assert.ok(start >= 0 && end > start); vm.runInContext(appSource.slice(start, end), context);
  }
  vm.runInContext('showRound5("settings")', context);
  assert.deepEqual(notices, []);
  assert.equal(typeof rendered.actions['camera-menu-controls'], 'function');
  assert.equal(rendered.actions.input, undefined);
  assert.equal(rendered.model.groups, undefined);
  rendered.actions.calibrate();
  assert.equal(recalibrations, 1, 'header requests fresh measurement, not the input picker');
  rendered.actions['camera-menu-controls'](); assert.equal(host.route, 'camera-menu-controls');
  assert.equal(recalibrations, 1, 'opening controls does not recalibrate twice');
  assert.equal(rendered.model.title, 'Camera Menu Controls'); assert.equal(rendered.model.value, 'mouse-only');
  assert.equal(rendered.model.options, CAMERA_MENU_CONTROL_OPTIONS);
  const nativePart = {}, input = { type: 'native-test' }, camera = rendered;
  camera.actions.setCameraControls('point-swipe', nativePart, input);
  assert.equal(controls.value, 'point-swipe'); assert.deepEqual(modes, ['point-swipe']);
  assert.equal(camera.updates.at(-1).value, 'point-swipe', 'authoritative host redraw occurs synchronously before callback returns');
  assert.equal(createCameraMenuControls({ storage }).value, 'point-swipe');
  camera.actions.back(); assert.equal(host.route, 'settings'); assert.deepEqual(notices, []);
});

test('actual read-only actor port reports native frame and counters without exposing state setters', () => {
  const frame = Object.freeze({ sourceId: 'original-camera', timestampMs: 1234 });
  const nativeCv = Object.freeze({ running: true, submittedFrameCount: 10, poseFrameCount: 8 });
  const context = vm.createContext({ cameraMenuControls: createCameraMenuControls({ storage: null }), menu: { hands: { tracking: true } },
    game: { graph: { cv: Object.freeze({ getLatestPoseFrame: () => frame, getPerformanceSample: () => nativeCv }) } } });
  const start = appSource.indexOf('round5: { get route()'), end = appSource.indexOf('/** E2E-only override:', start);
  assert.ok(start >= 0 && end > start);
  const port = vm.runInContext(`({${appSource.slice(start, end)}}).round5`, context);
  const observation = port.webcamMenu;
  assert.equal(observation.mode, 'mouse-only'); assert.equal(observation.tracking, true);
  assert.equal(observation.sourceId, frame.sourceId); assert.equal(observation.timestampMs, frame.timestampMs);
  assert.equal(observation.nativeCv, nativeCv); assert.equal(Object.isFrozen(observation), true);
  assert.equal(Object.getOwnPropertyDescriptor(port, 'webcamMenu').set, undefined);
  assert.throws(() => { port.webcamMenu = {}; }, TypeError);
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
