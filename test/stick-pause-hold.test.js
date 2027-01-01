import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createStickPauseHold } from '../src/stick-pause-hold.js';

const controller = () => ({ gamepad: { mapping: 'xr-standard', buttons: [{pressed:true}, {}, {}, {pressed:true}] } });
test('stick click must stay down on one controller for one continuous second, then release', () => {
  const hold = createStickPauseHold(), left = controller(), right = controller();
  const step = (t, input = left, enabled = true) => hold.advance([input], enabled, t);
  assert.equal(step(0), false);
  step(200); assert.equal(hold.progress, .2);
  left.gamepad.buttons[3].pressed = false;
  step(300); assert.equal(hold.progress, 0);
  step(400, right); step(600, right);
  left.gamepad.buttons[3].pressed = true;
  step(700); assert.equal(hold.progress, 0);
  step(900); step(1300); assert.equal(hold.progress, 0);
  for (let i = 1; i < 5; i++) assert.equal(step(1300 + i * 200), false);
  assert.equal(step(2300), true);
  step(2400, left, false);
  for (let i = 1; i <= 7; i++) assert.equal(step(2400 + i * 200), false);
  hold.advance([], true, 3900);
  for (let i = 0; i <= 5; i++) assert.equal(step(4000 + i * 200, right), i === 5);
});

test('the frame whose stick hold pauses the song is not fed to gameplay afterwards, and play continues after resume', async () => {
  const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const start = source.indexOf('\n  runDisplayFrame('), end = source.indexOf('\n  /**', start + 1);
  assert.ok(start >= 0 && end > start);
  const noop = () => {}, calls = [], session = { purpose: 'play', state: 'playing', timestampMs: 1 };
  let now = 1000;
  const display = Function('performance', 'document', 'createStickPauseHold', 'currentDpr', 'authoredFrameSongMs', 'createFrameSplineEquipmentProjector', 'workoutEquipmentPosesMatch', 'muffleNewBombContacts', 'cameraPerformanceFormat',
    `return ({${source.slice(start, end).trim()}}).runDisplayFrame`)({ now: () => now }, { hidden: false }, createStickPauseHold, () => 1, () => 0, noop, () => false, noop, noop);
  const stick = controller(), graph = {
    input: {}, hazardMuffle: {}, cv: { getStatus: () => ({}) }, video: { describeSurface: () => ({}) },
    audio: { getClockSnapshot: () => ({ playing: true }), getStatus: () => ({ state: 'playing' }) },
    gameplay: { getSnapshot: () => ({ session: { ...session }, judgements: [] }),
      advance: ({ timestampMs }) => { assert.ok(timestampMs >= session.timestampMs, 'Gameplay timestamps must not roll back'); session.timestampMs = timestampMs; calls.push('advance'); } } };
  const game = { graph, sessionInputKind: 'xr', hostedVr: { app: { xr: { active: true, session: { visibilityState: 'visible', inputSources: [stick] } } } },
    container: { devicePixelRatio: 1 }, privatePerformance: { record: noop }, xrPlayFrame: () => null,
    // pause() stamps the pause with a clock read after this frame's own time.
    async pause() { session.state = 'paused_manual'; session.timestampMs = now + 1; calls.push('pause'); },
    renderGameplay: () => calls.push(`render ${session.state}`), handleError(error) { throw error; }, authoredSessionAt: value => value, resolveEquipmentPoses: () => [], equipmentModeForSession: () => null };
  for (const name of ['syncKneeCalibrationRequirement', 'adaptiveFrame', 'bindPreparedKneeContent', 'rendererFrame', 'leaseSnapshotForGameplay', 'playMovementFrameContext', 'observeEnvironmentLoad', 'syncCameraPresentation', 'syncAudioForGameplay', 'syncContentPlayback', 'syncAbDownloadButton', 'holdCountdownForHostedWarm', 'renderRuntimePresentation', 'syncAthleteDevOverlay', 'videoElement', 'syncDebugCameraControlState', 'renderVisualTestTransport']) game[name] ??= noop;
  stick.gamepad.buttons[3].pressed = false; display.call(game);
  stick.gamepad.buttons[3].pressed = true;
  while (!calls.includes('pause') && now < 5000) { calls.length = 0; now += 100; display.call(game); }
  assert.deepEqual(calls, ['pause', 'render paused_manual']);
  stick.gamepad.buttons[3].pressed = false; session.state = 'playing'; now += 100; calls.length = 0; display.call(game);
  assert.deepEqual(calls, ['advance', 'render playing']);
});
