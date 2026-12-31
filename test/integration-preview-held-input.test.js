// @ts-check
// SOURCE ONLY: actual pinned public kit + Preview + native hands/runtime handlers.
// Only Canvas/GPU geometry is stubbed (as in menu-kit-core's nativeSetup).
// startRun is the observation boundary: no fabricated calibration, account, or gameplay proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { Vec3, Mat4, Quat, Entity } from 'playcanvas';
import { createKit, bindMenuTheme } from '@aerobeat/web-ui/menu-kit';
import * as primitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { renderPreviewV2 as currentPreview } from '../src/integration/preview-v2.js';
import { previewScreenModel, playlistCharts } from '../src/integration/preview-screen-model.js';
import { previewQueue } from '../src/integration/preview-order.js';
import { createGlobalScores } from '../src/integration/global-scores.js';
import { boardChoices, createSongBoards, songBoard } from '../src/integration/song-boards.js';
import { createRunRecipe, selectedApiRecipe } from '../src/integration/run-recipe.js';
import { leaderboardBoard } from '../src/integration/leaderboard-run.js';
import { createHands, HOLD_MS } from '../src/menu/hands.js';
import { defaultWorkoutModifiers } from '../src/workout-modifiers.js';
import { captureXrBodyMetrics, isXrBodyMetrics, restoreXrBodyMetrics } from '../src/xr-body-metrics.js';
import { xrTposeCalibration, xrModeCalibration, xrRendererRig } from '../src/xr-equipment-source.js';

const rootSource = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
// Same unchanged-method extraction boundary as workout-modifiers.test.js.
function rootMethod(name, imports = {}) {
  const start = [rootSource.indexOf(`\n  ${name}(`), rootSource.indexOf(`\n  async ${name}(`)].find(i => i >= 0) ?? -1;
  assert.ok(start >= 0, name);
  const end = rootSource.indexOf('\n  }\n', start) + 5;
  assert.ok(end > start, `${name} closes`);
  return Function(...Object.keys(imports), `return ({${rootSource.slice(start, end).trim()}}).${name}`)(...Object.values(imports));
}
import { readPlaylistThemeToggle, savePlaylistThemeToggle, isThemePickerTier } from '../src/integration/theme-picker.js';

// Optional RED check against a reviewed Git revision, without modifying shared product files.
// Only the bare public-package specifier is resolved for Node's data-URL module loader.
const baseline = process.env.AEROBEAT_PREVIEW_HELD_BASELINE;
const renderPreviewV2 = baseline ? (await import('data:text/javascript;base64,' + Buffer.from(
  execFileSync('git', ['show', `${baseline}:src/integration/preview-v2.js`], {
    cwd: fileURLToPath(new URL('..', import.meta.url)), encoding: 'utf8',
  }).replace("'@aerobeat/web-ui/menu-kit'", JSON.stringify(import.meta.resolve('@aerobeat/web-ui/menu-kit'))),
).toString('base64'))).renderPreviewV2 : currentPreview;

const runtimeSource = readFileSync(new URL('../src/menu/runtime.js', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const publicKitPath = realpathSync(fileURLToPath(import.meta.resolve('@aerobeat/web-ui/menu-kit')));
assert.ok(publicKitPath.includes('/.tmp/theme-snapshots/aerobeat-web-ui/'), 'exercise the pinned public kit, not assembly local kit');
bindMenuTheme(primitives);
class BoundingBox {
  copy(b) { this.min = b.min; this.max = b.max; return this; }
  add(b) { this.min.min(b.min); this.max.max(b.max); return this; }
  getMin() { return this.min; }
  getMax() { return this.max; }
}
class ShaderMaterial {
  parameters = new Map();
  setParameter(k, v) { this.parameters.set(k, { data: v }); }
  getParameter(k) { return this.parameters.get(k); }
  update() {}
  destroy() {}
}
function mesh() { return { refCount: 0, incRefCount() { this.refCount++; }, decRefCount() { this.refCount--; }, destroy() {} }; }
function drawingContext() {
  return new Proxy({ measureText: s => ({ width: String(s).length * 6, actualBoundingBoxLeft: 0,
    actualBoundingBoxRight: String(s).length * 6, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 4 }),
  createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, key) => key in o ? o[key] : () => {} });
}
function fixture(t, { loading = false, tier = 'admin', guest = false, mode = 'boxing', knees = false, sessionState = 'idle', ...flags } = {}) {
  let now = 0, native;
  const savedGlobals = Object.fromEntries(['document', 'innerWidth', 'innerHeight', 'Path2D'].map(k => [k, globalThis[k]]));
  globalThis.Path2D = class {};
  globalThis.document = { createElement: () => ({ getContext: () => drawingContext() }) };
  globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
  t.mock.method(performance, 'now', () => now);
  const app = new EventEmitter(), canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  app.graphicsDevice = { canvas }; app.root = new Entity('root');
  // Match AppBase's scene-root initialization; no GPU Application is constructed.
  app.root._enabledInHierarchy = true;
  app.root.findByName = () => ({ render: { meshInstances: [{ material: new ShaderMaterial() }] } });
  // Coherent synthetic projection: 1600x1000 authoring coordinates at 1.75m.
  // Actual Entity transforms now serve public tooltip and Premium envelopes too.
  const project = (p, out) => out.set(p.x / p.z * 1750, p.y / p.z * 1750, p.z);
  const hands = createHands({ Vec3, BoundingBox }, app, null, { project });
  hands.onState(s => { native = s; });
  const ctx = { time: 0, quad: mesh(), mesh, cameraRotation: new Quat(), pxAt: depth => depth / 1750,
    worldAt: (x, y, z = 1.75) => new Vec3(x * z / 1750, y * z / 1750, z), texture: () => ({ destroy() {} }),
    addRender(entity, _mesh, material) { entity.render = { meshInstances: [{ material }] }; } };
  const declarations = runtimeSource.slice(runtimeSource.indexOf('  let busyUntil ='), runtimeSource.indexOf('  function showAt('));
  const clockStart = runtimeSource.indexOf('    const now = performance.now() / 1000;', runtimeSource.indexOf('  app.on("update", () =>'));
  const clock = runtimeSource.slice(clockStart, runtimeSource.indexOf('    ctx.headPosition.copy', clockStart));
  const updateStart = runtimeSource.indexOf('    for (const x of extras)');
  const update = runtimeSource.slice(updateStart, runtimeSource.indexOf('    theme.update(world.context, dt, true);', updateStart));
  const rc = vm.createContext({ app, ctx, hands, objs: [], destroyed: false, changingTheme: false, lastClick: -1e9, performance });
  // Evaluate the unmodified public target methods and extra-target update lifecycle.
  const addStart = runtimeSource.indexOf('    addTarget(name, entity,');
  const removeStart = runtimeSource.indexOf('    removeTarget(name)', addStart);
  const removeEnd = runtimeSource.indexOf('\n    },', removeStart) + '\n    },'.length;
  const targetApi = runtimeSource.slice(addStart, removeEnd);
  assert.ok(addStart >= 0 && removeStart > addStart && removeEnd > removeStart);
  assert.ok(clock.includes('ctx.time +=') && update.includes('x.live = !moving'), 'use actual native lifecycle');
  vm.runInContext(`${declarations}\nlet last = performance.now() / 1000;\nglobalThis.api = {${targetApi}};\napp.on('update', () => { if (destroyed) return; ${clock}\nconst moving = busy();\n${update}\n});`, rc);
  const menu = { app, context: ctx, hands, xr: { active: false }, addTarget: rc.api.addTarget, removeTarget: rc.api.removeTarget };
  const captureClick = () => { rc.lastClick = now; };
  // Emulates runtime's window capture ordering before the genuine canvas click listener.
  // Model only the public kit's native painter-domain ownership; no GPU or readiness facts.
  app.scene = { layers: { layerList: [ctx.worldLayer = { id: 0 }],
    insert(layer, index) { this.layerList.splice(index, 0, layer); },
    remove(layer) { this.layerList = this.layerList.filter(item => item !== layer); } } };
  ctx.camera = new Entity('fixture-camera');
  ctx.camera.camera = { layers: [0], camera: {
    projectionMatrix: new Mat4().setOrtho(0, 1.6, 1, 0, -10, 10), viewMatrix: new Mat4(),
  }, worldToScreen: point => project(point, new Vec3()) };
  const pc = { Entity, Vec3, Mat4, ShaderMaterial, Layer: class { constructor(options) { Object.assign(this, options); this.id = 1; } destroy() {} } };
  const kit = createKit(menu, pc);
  const playlist = { id: 'returning-admin-existing-playlist', name: 'Existing playlist', maps: [{ id: 'existing-map', songName: 'Existing song' }] };
  const stored = new Map(), storage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) };
  assert.equal(savePlaylistThemeToggle(storage, { tier: 'admin', playlistId: playlist.id, on: false }), true);
  const choices = { mode, lane: 'off', knees };
  const game = {
    instanceId: 'returning-preview-source', workoutModifiers: defaultWorkoutModifiers,
    sessionStartRequested: false, menuStarting: false, pendingSessionAction: '', ...flags,
    graph: {
      gameplay: { getSnapshot: () => ({ session: { state: sessionState, packageId: 'prior-downloaded-song' } }) },
      content: { getSnapshot: () => ({ state: 'ready', packageId: 'prior-downloaded-song', selectedVariant: { variantId: 'cached-boxing', mode: 'boxing' } }) },
    },
    assertConnected() {}, isLifecycleIntentOwner: () => true,
    enqueueLifecycleIntent: (_name, work) => work({ graph: game.graph }),
  };
  game.getWorkoutModifiersSnapshot = rootMethod('getWorkoutModifiersSnapshot', { defaultWorkoutModifiers });
  // Reuse body-calibration-facade's actual Root/native XR path. Only host poses
  // are controlled; no status/freshness/calibration ID is assigned by the test.
  async function restoreNativeXr() {
    const orientation = { x: 0, y: 0, z: 0, w: 1 };
    const pose = (x, y, z) => ({ position: { x, y, z }, orientation });
    const head = pose(0, 1.7, 0), grips = { left: pose(-.8, 1.45, 0), right: pose(.8, 1.45, 0) };
    const profile = captureXrBodyMetrics({ head, grips, calibration: xrTposeCalibration(grips, head), committed: true, calibrationId: 'prior-measured-source-profile' });
    assert.ok(isXrBodyMetrics(profile));
    app.xr = { active: true, session: {}, views: { list: [{}] }, input: { inputSources: ['left', 'right'].map(handedness => ({
      handedness, grip: true, getLocalPosition: () => grips[handedness].position, getLocalRotation: () => orientation,
    })) } };
    menu.xr.active = true;
    const imports = { defaultWorkoutModifiers, captureXrBodyMetrics, isXrBodyMetrics, restoreXrBodyMetrics,
      xrTposeCalibration, xrModeCalibration, xrRendererRig, performance, document: globalThis.document,
      XR_LOSS_PAUSE_MS: 300, XR_TPOSE_HOLD_MS: 1000 };
    for (const name of ['requestBodyCalibration', 'cancelBodyTracking', 'cancelBodyCalibration', 'getBodyCalibrationSnapshot', 'captureBodyMetrics', 'runBodyCalibrationFrame']) game[name] = rootMethod(name, imports);
    await game.requestBodyCalibration({ source: 'xr', profile,
      host: { app, camera: { getLocalPosition: () => head.position, getLocalRotation: () => orientation } } });
    frame();
    const snapshot = game.getBodyCalibrationSnapshot();
    assert.equal(snapshot.status, 'restored'); assert.equal(snapshot.fresh, true); assert.equal(snapshot.tracking, true);
    assert.ok(snapshot.calibrationId, 'Root commits a new ID from current XR poses');
    t.after(() => game.cancelBodyCalibration());
    return snapshot;
  }
  const vertical = { route: 'preview', busy: loading, playlist, difficulty: 3, error: '', progress: { last: { score: 1234 } } };
  const starts = [], notes = [];
  const host = vm.createContext({ vertical, state: { mode: 'menu', athleteTier: tier, lastResult: { playlist } }, menu,
    auth: { athlete: guest ? null : { id: 'returning-athlete', tier, friends: { handle: 'returning_admin#1234' } } },
    pickerStorage: () => storage, readPlaylistThemeToggle, isThemePickerTier, tierLabel: value => value,
    currentProfileIcon: () => undefined, completionState: () => 'loading', playlistSaved: () => null, songSaved: () => undefined,
    boardChoices, songBoard, friendsCtl: null, songPosts: new Map(),
    createRunRecipe, selectedApiRecipe, apiContent: { signedIn: !guest },
    themeCatalog: { themes: [] }, registry: { current: () => ({ id: 'frutiger-aqua' }) }, round5ThemePreviews: {}, imageFor: () => null,
    previewChoices: () => choices, videoEnabled: () => false, previewQueue, previewScreenModel, playlistCharts, leaderboardBoard, game, BRAND_PROVIDER_LOGO_URL: 'provider.svg',
    getGameSetupSnapshot: () => ({ obstaclesEnabled: true }), say: value => notes.push(value),
    refreshRound5() {}, message: String,
    startRun: (...args) => { starts.push(args); return Promise.resolve(); } });
  const requestScores = async () => ({ status: 200, body: { rows: [] } });
  host.publicBoard = createGlobalScores(requestScores, host.refreshRound5);
  host.songBoards = createSongBoards(requestScores, host.refreshRound5);
  for (const [first, after] of [
    ['function accountHandle()', 'function menuIdentityView('],
    ['function largeMenuArtwork(', 'function pumpImages('],
    ['function checkBoardAccess(', 'const requestScores ='],
    ['function previewModeScoreLines(', 'function speculativeFirstSong('],
    ['function previewReadinessKey(', 'function syncPreviewPreparation('],
  ]) {
    const start = appSource.indexOf(first), end = appSource.indexOf(after, start);
    assert.ok(start >= 0 && end > start, first);
    vm.runInContext(appSource.slice(start, end), host);
  }
  const boardsStart = appSource.indexOf('const sessionBoards = new Map()');
  vm.runInContext(appSource.slice(boardsStart, appSource.indexOf('\nimport ', boardsStart)), host);
  const paidStart = appSource.indexOf('function paidWorkoutAccess()');
  const paidEnd = appSource.indexOf('async function selectMode(', paidStart);
  vm.runInContext(appSource.slice(paidStart, paidEnd), host);
  vm.runInContext(appSource.slice(paidEnd, appSource.indexOf('/** Preview owns only', paidEnd)), host);
  const playStart = appSource.indexOf('play: () => { const p = vertical.playlist');
  const playEnd = appSource.indexOf(',\n        options:', playStart);
  const actions = vm.runInContext(`({${appSource.slice(playStart, playEnd)}, selectMode})`, host);
  vm.runInContext(appSource.slice(appSource.indexOf('function playlistView(p)'), appSource.indexOf('function gameplayMode()')) + '\n' +
    appSource.slice(appSource.indexOf('function primaryView()'), appSource.indexOf('function getSearchController()')), host);
  let view = host.primaryView();
  assert.equal(view.useTheme, false, 'actual Preview view restores nondefault saved theme Off');
  const screen = renderPreviewV2(kit, view, actions);
  function projectParts() {
    for (const part of kit.items) {
      // Existing GPU stub uses the authored part rectangle, transformed in world units.
      const bounds = () => {
        const center = part.root.getPosition().clone(), scale = part.root.getLocalScale();
        const halfExtents = new Vec3(part.w * scale.x / 2, (part.h ?? part.w) * scale.y / 2, .0001);
        return { center, halfExtents, min: center.clone().sub(halfExtents), max: center.clone().add(halfExtents) };
      };
      for (const { instance } of part.renders) Object.defineProperty(instance, 'aabb', { configurable: true, get: bounds });
      part.root.findComponents = () => [{ enabled: true, entity: part.root, meshInstances: [{ aabb: bounds() }] }];
    }
  }
  const frame = (ms = 16) => { now += ms; projectParts(); app.emit('update', Math.min(.1, ms / 1000)); };
  const move = (x, y) => { const event = new Event('pointermove'); Object.assign(event, { clientX: x, clientY: y, pointerType: 'mouse' }); canvas.dispatchEvent(event); };
  const find = name => [...kit.items].find(p => p.name === name && !p.removing);
  const click = part => { captureClick(); const event = new Event('click'); Object.assign(event, { clientX: part.x, clientY: part.y, pointerType: 'mouse' }); canvas.dispatchEvent(event); };
  move(2200, 2000); screen.reveal({ delay: 0 });
  for (let i = 0; i < 20; i++) frame(100);
  const updateView = patch => {
    if ('loading' in patch) vertical.busy = patch.loading;
    if ('progress' in patch) vertical.progress = patch.progress;
    view = { ...host.primaryView(), ...patch }; screen.update(view);
    assert.equal(readPlaylistThemeToggle(storage, playlist.id), false, 'refresh retains genuinely saved Off');
    assert.equal(view.useTheme, false);
  };
  t.after(() => { screen.remove(); kit.dispose(); hands.destroy(); for (const [key, value] of Object.entries(savedGlobals)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; } });
  return { kit, screen, hands, game, restoreNativeXr, starts, notes, playlist, vertical, find, frame, move, click, updateView,
    requestPlay: () => actions.play(),
    get native() { return native; },
    enter() { const p = find('preview-workout-cta'); hands.setWrists([p, p]); frame(); },
    registration: p => hands.targets.find(target => target.name === p.id) };
}

for (const initialLoading of [true, false]) test(`stationary wrists start fresh hold after ${initialLoading ? 'initial loading' : 'ready → loading'} → ready`, t => {
  const f = fixture(t, { loading: initialLoading });
  const cta = f.find('preview-workout-cta');
  if (!initialLoading) {
    f.enter(); f.frame(100); // Start a real ready hold, then become loading without moving.
    f.updateView({ loading: true }); f.frame(1);
  } else f.enter();
  f.frame(HOLD_MS);
  assert.equal(f.starts.length, 0, 'disabled gesture must not start a workout');
  t.diagnostic(JSON.stringify({ partDisabled: cta.disabled, nativeDisabled: Boolean(f.registration(cta).disabled), consumed: f.native.consumed?.name ?? null }));
  f.updateView({ loading: false }); f.frame(1);
  f.frame(HOLD_MS - 1); assert.equal(f.starts.length, 0, 'must not reuse time spent disabled');
  f.frame(1);
  assert.equal(f.starts.length, 1, 'ready stationary wrists must start a fresh 520ms hold, not remain consumed by disabled CTA');
  assert.equal(f.starts[0][1], f.playlist, 'uses the same existing playlist, not a new selection');
});

test('returning admin ready physical hold and release-click reach actual host action', t => {
  const f = fixture(t); f.enter(); f.frame(HOLD_MS - 1); assert.equal(f.starts.length, 0);
  f.frame(1); assert.equal(f.starts.length, 1); f.frame(2 * HOLD_MS); assert.equal(f.starts.length, 1);
  f.click(f.find('preview-workout-cta')); assert.equal(f.starts.length, 2, 'real click stays parallel to consumed dwell');
});

test('actual removed screen cannot activate through old native hit cache', t => {
  const f = fixture(t); const cta = f.find('preview-workout-cta'); f.enter();
  f.screen.remove(); f.click(cta); f.frame(HOLD_MS); assert.equal(f.starts.length, 0);
});

test('loading suppresses physical click and hold callbacks', t => {
  const f = fixture(t, { loading: true }); f.enter(); f.click(f.find('preview-workout-cta')); f.frame(2 * HOLD_MS);
  assert.equal(f.starts.length, 0);
});

test('Premium notice leaves free Flow playable across an unrelated refresh', t => {
  const f = fixture(t, { tier: 'free', mode: 'flow' }); const cta = f.find('preview-workout-cta');
  const notices = [];
  f.kit.onPremiumNotice = message => notices.push(message);
  f.click(f.find('preview-mode-boxing')); f.frame();
  assert.deepEqual(notices, ['Part of AeroBeat Premium']);
  assert.equal(f.find('premium-tip'), undefined);
  assert.equal(f.starts.length, 0);
  assert.equal(cta.disabled, false); assert.equal(f.registration(cta).disabled, false);
  f.updateView({ progress: { last: { score: 5678 } } });
  assert.equal(f.find('preview-mode-boxing').locked, true);
  assert.equal(f.registration(cta).disabled, false);
  f.frame(); f.move(cta.x, cta.y); f.frame(); f.frame(HOLD_MS);
  assert.equal(f.starts.length, 0, 'mouse hover alone does not start a workout');
  f.click(cta); assert.equal(f.starts.length, 1);
});

test('free baseline Flow reaches the actual host action through ready held input', t => {
  const f = fixture(t, { tier: 'free', mode: 'flow' }); f.enter(); f.frame(HOLD_MS);
  assert.equal(f.starts.length, 1); assert.deepEqual(f.notes, []);
});

function assertPremiumRestriction(f, cta) {
  assert.equal(cta.disabled, false, 'Premium reason remains hoverable');
  assert.equal(Boolean(f.registration(cta).disabled), false);
  assert.equal(cta.selectionDisabled, true);
  assert.equal(cta.greyed, true);
  f.click(cta);
  assert.equal(f.starts.length, 0);
  assert.deepEqual(f.notes, [], 'selection must stop before Root');
}

for (const tier of ['free', 'paid', 'admin']) test(`actual ${tier} Boxing admission remains intact for native hold`, t => {
  const f = fixture(t, { tier }); f.enter(); f.frame(HOLD_MS);
  assert.equal(f.starts.length, tier === 'free' ? 0 : 1);
  if (tier === 'free') {
    const cta = f.find('preview-workout-cta');
    assertPremiumRestriction(f, cta);
    f.requestPlay();
    assert.equal(f.starts.length, 0); assert.match(f.notes.join(' '), /Premium/, 'actual Root independently rejects a direct intent');
  }
});

for (const [actor, options] of [['guest', { guest: true, tier: 'free', mode: 'flow', knees: false }], ['admin', { knees: false }]])
for (const gesture of ['hold', 'release-click']) test(`returning restored ${actor} ${gesture} admits cached Preview while unrequested session is calibrating`, async t => {
  const f = fixture(t, { sessionState: 'calibrating', ...options });
  await f.restoreNativeXr();
  assert.deepEqual([f.game.sessionStartRequested, f.game.menuStarting, Boolean(f.game.pendingSessionAction)], [false, false, false]);
  assert.equal(f.game.graph.content.getSnapshot().state, 'ready', 'prior downloaded content remains selected');
  const cta = f.find('preview-workout-cta');
  assert.equal(cta.disabled, false); assert.equal(Boolean(f.registration(cta).disabled), false);
  f.enter(); f.frame(HOLD_MS);
  assert.equal(f.native.consumed?.name, cta.id, 'actual hands dispatched and consumed the ready hold');
  assert.equal(f.starts.length, 0, 'webcam dwell cannot activate Workout while XR is active');
  f.hands.setWrists([{ x: 2200, y: 2000 }, { x: 2200, y: 2000 }]); f.frame();
  assert.equal(f.native.consumed, null, 'moving tracked wrists off the target clears consumed hold');
  f.hands.setWrists(null);
  const ray = { x: cta.x, y: cta.y, pressed: true };
  f.hands.setRay(ray, true);
  assert.equal(f.starts.length, 1, 'fresh XR press starts the restored workout');
  f.hands.setRay(ray); f.frame(HOLD_MS);
  assert.equal(f.starts.length, 1, 'held XR trigger cannot repeat');
  if (gesture === 'release-click') {
    f.hands.setRay(null); f.frame();
    f.click(cta);
  }
  const calibration = f.game.getBodyCalibrationSnapshot();
  assert.equal(calibration.status, 'restored'); assert.equal(calibration.fresh, true); assert.equal(calibration.tracking, true);
  t.diagnostic(JSON.stringify({ starts: f.starts.length, notes: f.notes, locked: f.game.getWorkoutModifiersSnapshot().locked, calibration: calibration.status, route: f.vertical.route }));
  assert.equal(f.starts.length, gesture === 'hold' ? 1 : 2,
    'ready native callback must reach startRun observation boundary, not false active-workout rejection');
  assert.deepEqual(f.notes, []); assert.equal(f.starts[0][1], f.playlist); assert.equal(f.starts[0][3], true);
});

for (const [actor, actorOptions] of [['guest', { guest: true, tier: 'free', mode: 'flow' }], ['admin', {}]])
for (const [label, options] of [
  ['requested calibration', { sessionState: 'calibrating', sessionStartRequested: true }],
  ...['countdown', 'playing', 'paused_manual', 'paused_tracking'].map(sessionState => [sessionState, { sessionState }]),
  ['menuStarting', { menuStarting: true }], ['pending action', { pendingSessionAction: 'start' }],
]) test(`native ${actor} CTA is disabled for ${label}; actual Root still rejects direct intent`, t => {
  const f = fixture(t, { ...actorOptions, ...options }), cta = f.find('preview-workout-cta');
  assert.equal(cta.disabled, true); assert.equal(f.registration(cta).disabled, true);
  f.enter(); f.frame(HOLD_MS); f.click(cta);
  assert.equal(f.starts.length, 0); assert.equal(f.game.getWorkoutModifiersSnapshot().locked, true);
  assert.deepEqual(f.notes, [], 'disabled physical input must not call Root');
  // Exercise the actual Root defense separately, not by re-enabling its native target.
  f.requestPlay(); f.requestPlay();
  assert.equal(f.starts.length, 0); assert.equal(f.notes.length, 2);
  assert.ok(f.notes.every(note => note === 'Finish or exit the current workout before starting another.'));
});

for (const options of [{ mode: 'boxing', knees: true }, { mode: 'flow', knees: true }])
test(`restored returning guest still requires Premium for ${options.mode}/knees:${options.knees}`, async t => {
  const f = fixture(t, { guest: true, tier: 'free', sessionState: 'calibrating', ...options });
  await f.restoreNativeXr();
  assert.equal(f.game.getWorkoutModifiersSnapshot().locked, false, 'configured content is not an active run');
  const cta = f.find('preview-workout-cta');
  f.enter(); f.frame(HOLD_MS);
  f.hands.setRay({ x: cta.x, y: cta.y, pressed: true }, true);
  f.hands.setRay(null); f.frame();
  assertPremiumRestriction(f, cta);
  f.requestPlay(); f.requestPlay();
  assert.equal(f.starts.length, 0);
  assert.equal(f.notes.length, 2); assert.ok(f.notes.every(note => /Premium/.test(note)));
});
