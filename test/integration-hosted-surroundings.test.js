// @ts-check
// Source-only host binding checks. These do not establish real WebXR/Quest output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventHandler } from 'playcanvas';
import { bindHostedSurroundings } from '../src/integration/hosted-surroundings.js';

function fixture({ mode = 'ar', entitled = true } = {}) {
  const state = { mode, entitled, inGame: false, playing: false, window: null, changes: [], calls: [], windows: [], phases: [] };
  const app = new EventHandler(), xr = new EventHandler(), destroys = [], clicks = new Set();
  Object.assign(xr, {
    isAvailable: wanted => wanted === 'ar',
    runAfterSelect: action => action(),
    enter(wanted) { state.calls.push(['enter', wanted]); if (state.refused) return Promise.reject(new Error('permission denied')); state.mode = wanted; xr.fire('change'); },
    exit() { state.calls.push(['end']); state.mode = null; xr.fire('change'); },
    onChange(fn) { xr.on('change', fn); return () => xr.off('change', fn); },
  });
  Object.defineProperties(xr, { mode: { get: () => state.mode }, active: { get: () => state.mode !== null } });
  const themeLayers = [{ name: 'Sky' }, { name: 'AR theme' }];
  const environment = { phase: null, layerIndex: 4, themeLayers, setPhase(phase) { this.phase = phase; state.phases.push(phase); } };
  const menu = { app, xr, arEnvironment: environment, context: { camera: {} }, onDestroy(fn) { destroys.push(fn); } };
  const game = { getHostedArThemeWindow: () => state.window,
    beginHostedXrSwitch() { state.calls.push(['prepare']); return false; },
    async resumeHostedXrSwitch() { state.calls.push(['complete']); },
  };
  const button = { addEventListener(type, fn, capture) { assert.equal(type, 'click'); assert.equal(capture, true); clicks.add(fn); },
    removeEventListener(type, fn, capture) { assert.equal(type, 'click'); assert.equal(capture, true); clicks.delete(fn); } };
  const owner = bindHostedSurroundings({ menu, game, entitled: () => state.entitled,
    isInGame: () => state.inGame, isPlaying: () => state.playing,
    changed: view => state.changes.push(view), vrButton: button,
    createAperture(options) {
      assert.equal(options.app, app); assert.equal(options.camera, menu.context.camera); assert.equal(options.layerIndex, 4);
      assert.equal(options.themeLayers, themeLayers, 'portal visibility covers the masked theme layers');
      return { setWindow(window) { state.windows.push(window); }, destroy() { state.calls.push(['destroy-aperture']); } };
    } });
  return { state, menu, game, owner, clicks, frame: () => app.fire('prerender'), destroy: () => destroys.forEach(fn => fn()) };
}

test('AR menus stay theme-free until an actual playing lane window exists', () => {
  const f = fixture(); f.frame();
  assert.equal(f.menu.arEnvironment.phase, 'menu'); assert.equal(f.state.windows.at(-1), null);
  f.state.playing = true; f.frame();
  assert.equal(f.menu.arEnvironment.phase, 'menu', 'no unmasked full-theme frame while lane data is absent');
  const window = { centerM: { x: 0, y: 1.4, z: -3 }, radiusM: 2.5 };
  f.state.window = window; f.frame();
  assert.equal(f.menu.arEnvironment.phase, 'gameplay'); assert.equal(f.state.windows.at(-1), window);
  f.state.playing = false; f.frame();
  assert.equal(f.menu.arEnvironment.phase, 'menu'); assert.equal(f.state.windows.at(-1), null);
  f.destroy();
});

test('switching waits for trigger release before ending the current session', async () => {
  for (const mode of ['vr', 'ar']) {
    const f = fixture({ mode }); let release;
    f.menu.xr.runAfterSelect = action => { release = action; };
    if (mode === 'vr') f.owner.toggle(); else f.owner.enterVr();
    assert.deepEqual(f.state.calls, []);
    await release();
    assert.deepEqual(f.state.calls, [['end'], ['enter', mode === 'vr' ? 'ar' : 'vr']]);
    f.destroy();
  }
});

test('ordinary VR does not enable environment routing or an aperture', () => {
  const f = fixture({ mode: 'vr' }); f.state.playing = true; f.state.window = {}; f.frame();
  assert.equal(f.menu.arEnvironment.phase, null); assert.equal(f.state.windows.at(-1), null);
  assert.equal(f.owner.view().active, false); assert.deepEqual(f.state.calls, []); f.destroy();
});

test('native state changes notify once, not every render frame', () => {
  const f = fixture(); f.frame(); f.frame(); f.frame();
  assert.equal(f.state.changes.length, 1); assert.equal(f.state.changes[0].active, true);
  f.state.mode = null; f.menu.xr.fire('change');
  assert.equal(f.state.changes.length, 2); assert.equal(f.state.changes[1].active, false); f.destroy();
});

test('loss of live Pro entitlement ends AR, including an unpaused run, without silently requesting VR', async () => {
  for (const inGame of [false, true]) {
    const f = fixture(); f.state.inGame = inGame; f.state.entitled = false; f.frame();
    await Promise.resolve(); await Promise.resolve();
    assert.deepEqual(f.state.calls, [['end']]); assert.equal(f.state.mode, null);
    assert.equal(f.owner.view().locked, true); assert.equal(f.owner.view().active, false);
    await f.owner.enterVr(); assert.deepEqual(f.state.calls, [['end'], ['enter', 'vr']]); f.destroy();
  }
});

test('a new explicit VR button action handles refused AR without chaining sessions', async () => {
  const f = fixture({ mode: null }); f.state.refused = true;
  await f.owner.toggle(); assert.deepEqual(f.state.calls, [['enter', 'ar']]);
  f.state.refused = false;
  const event = { stopped: false, prevented: false, stopImmediatePropagation() { this.stopped = true; }, preventDefault() { this.prevented = true; } };
  [...f.clicks][0](event);
  assert.equal(event.stopped, true); assert.equal(event.prevented, true);
  assert.deepEqual(f.state.calls, [['enter', 'ar'], ['enter', 'vr']]);
  await Promise.resolve(); await Promise.resolve(); f.destroy();
});

test('an active run must be paused before changing native session mode', async () => {
  const f = fixture({ mode: 'vr' }); f.state.inGame = true;
  await f.owner.toggle();
  assert.deepEqual(f.state.calls, [['prepare']]); assert.equal(f.state.mode, 'vr');
  assert.match(f.owner.view().status, /Pause the workout/); f.destroy();
});

test('menu teardown releases listeners/aperture and restores ordinary environment state', () => {
  const f = fixture(); f.state.playing = true; f.state.window = {}; f.frame(); f.destroy();
  const count = f.state.windows.length, changes = f.state.changes.length;
  f.frame(); f.menu.xr.fire('change'); f.destroy();
  assert.equal(f.state.windows.length, count); assert.equal(f.state.changes.length, changes);
  assert.equal(f.menu.arEnvironment.phase, null); assert.equal(f.clicks.size, 0);
  assert.equal(f.state.calls.filter(([name]) => name === 'destroy-aperture').length, 1);
});

test('a refused automatic switch logs one invisible [xr-switch] record with its reason and timing', async () => {
  const f = fixture({ mode: 'ar' }); let release;
  f.menu.xr.runAfterSelect = action => { release = action; };
  delete globalThis.__aerobeatXrSwitch;
  const warnings = [], warn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try {
    f.state.refused = true;
    f.owner.enterVr();
    assert.equal(globalThis.__aerobeatXrSwitch, undefined, 'nothing is recorded before trigger release');
    await release();
    assert.deepEqual(f.state.calls, [['end'], ['enter', 'vr']]);
    assert.equal(warnings.length, 1); assert.equal(warnings[0][0], '[xr-switch]');
    const entry = JSON.parse(warnings[0][1]);
    assert.equal(entry.from, 'ar'); assert.equal(entry.to, 'vr'); assert.equal(entry.ok, false);
    assert.deepEqual(entry.error, { name: 'Error', message: 'permission denied' });
    assert.equal(typeof entry.releaseToRequestMs, 'number'); assert.equal(typeof entry.endMs, 'number');
    assert.deepEqual(globalThis.__aerobeatXrSwitch, entry);
    assert.equal(f.owner.view().pendingMode, 'vr', 'the existing fallback still offers the gesture');
    // A successful switch updates the record without warning.
    f.state.refused = false; f.state.mode = 'ar';
    f.owner.enterVr(); await release();
    assert.equal(warnings.length, 1); assert.equal(globalThis.__aerobeatXrSwitch.ok, true);
  } finally { console.warn = warn; delete globalThis.__aerobeatXrSwitch; f.destroy(); }
});

test('a press that never requests a session does not lend its timing to a later entry', async () => {
  const f = fixture({ mode: 'vr' }); f.state.inGame = true;
  delete globalThis.__aerobeatXrSwitch;
  await f.owner.toggle();
  assert.match(f.owner.view().status, /Pause the workout/);
  f.state.inGame = false; f.state.mode = null;
  await f.owner.toggle();
  assert.equal(globalThis.__aerobeatXrSwitch.releaseToRequestMs, null, 'flat entry has no stale release timing');
  assert.equal(globalThis.__aerobeatXrSwitch.endMs, null);
  delete globalThis.__aerobeatXrSwitch; f.destroy();
});
