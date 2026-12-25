import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import * as pc from 'playcanvas';
import { playCountdown } from '../src/play-countdown.js';
import { arThemeWindowForLane } from '../src/ar-theme-window.js';
import { authoredXrLaneState } from '../src/authored-transition-timeline.js';
import { syncHazardHeadFeedback } from '../src/hazard-muffle.js';

// Run the native methods without registering the browser custom element.
const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
function method(name) {
  const start = source.indexOf(`\n  ${name}(`);
  const end = source.indexOf('\n  }\n', start);
  assert.ok(start >= 0 && end > start, name);
  return source.slice(start, end + 4);
}
const calibration = { shoulderHeightM: 1.5, armSpanM: 1.8, facingYawRad: 0, hitPlaneDistanceM: 0.6, cellMetres: 0.3, bodyCentreM: { x: 0, z: 0 } };
const Game = vm.runInNewContext(`(class Game {
  ${method('async enterVr')}
  ${method('renderGameplay')}
  ${method('getHostedArThemeWindow')}
})`, {
  arThemeWindowForLane, authoredXrLaneState, playCountdown, syncHazardHeadFeedback, performance, CustomEvent: class {},
  createXrCalibration: () => calibration, xrModeCalibration: body => body, xrRendererRig: () => ({}),
  rendererVisualScalesId: () => '', equipmentColliderAnchors: () => [], GAMEPLAY_CURSOR_GRID: {}
});

async function start(type) {
  const session = { purpose: 'play', state: 'playing' };
  const world = new pc.Mat4();
  const renderer = {
    startXrPresentation(options) { this.options = options; },
    gameplayRoot: { getWorldTransform: () => world },
    setGameplayCameraPose() {}, renderGameplayFrameWithCursorsAndEquipment: frame => frame
  };
  const game = Object.assign(new Game(), {
    graph: { renderer, gameplay: { getSnapshot: () => ({ session }) }, input: { getSnapshot: () => ({}) } },
    hostedVr: type ? { app: { xr: { type } } } : null, sessionInputKind: 'xr', playcanvas: pc,
    testAutomaticFeedbackEnabled: false, frameTimer: 0, cameraPoses: {}, desiredGameSetup: {},
    ensureOwnSurface() {}, equipmentModeForSession: () => 'flow', syncVrButton() {}, dispatchEvent() {},
    authoredTransitionsForContent: () => null, syncXrBoxingPresentationConfig() {},
    isCurrent: () => false, hostedPlayEnding: true, measureContainer() {}
  });
  await game.enterVr({ play: true, anySong: true });
  function render(frame = {}) {
    game.rendererFrame = () => frame;
    return game.renderGameplay(game.graph, []);
  }
  return { game, session, world, render, options: renderer.options };
}

test('hosted AR follows the submitted lane and native world transform, not the preview', async () => {
  const { game, world, render, options } = await start('immersive-ar');
  assert.equal(options.mode, 'ar');
  assert.equal(game.getHostedArThemeWindow(), null);
  const lane = { pivot: { x: 1, y: 0, z: 4 }, yawDegrees: 90 };
  const frame = { gameplayLaneFrame: lane, transitionDestinationLaneFrame: authoredXrLaneState(calibration, -90).lane };
  assert.equal(render(frame), frame);
  world.setFromEulerAngles(0, 90, 0);
  assert.deepEqual(game.getHostedArThemeWindow(), arThemeWindowForLane({ pc, worldTransform: world, lane }));
  options.onEnd();
  assert.equal(game.getHostedArThemeWindow(), null);
});

test('straight lane uses the calibrated body pivot and clears behind menus', async () => {
  const { game, session, render } = await start('immersive-ar');
  render();
  assert.equal(game.getHostedArThemeWindow().centerM.z, -1);
  session.state = 'paused_manual';
  render();
  assert.equal(game.getHostedArThemeWindow(), null);
});

test('hosted and standalone VR retain VR presentation without an AR window', async () => {
  for (const type of ['immersive-vr', null]) {
    const { game, render, options } = await start(type);
    assert.equal(options.mode, 'vr');
    render();
    assert.equal(game.getHostedArThemeWindow(), null);
  }
});
