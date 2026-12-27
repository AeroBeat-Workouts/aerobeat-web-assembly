// @ts-check
// Runs the native methods: a webcam playlist song change must not flash the camera or T-pose card.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const methods = source.slice(source.indexOf("  cameraPreviewForced() {"), source.indexOf("  syncCameraPresentation() {"));

function fixture() {
  const clock = { now: 1000 };
  const Native = vm.runInNewContext(`(class { ${methods} })`, { performance: { now: () => clock.now } });
  const gameplay = { session: { state: "paused_tracking", purpose: "play" }, safety: { ready: false, freshCalibrationRequired: true } };
  const tracking = { gameplayPaused: false, freshCalibrationRequired: false };
  const graph = { gameplay: { getSnapshot: () => gameplay }, input: { getSnapshot: () => ({ tracking }) } };
  const game = Object.assign(new Native(), { graph, hostedFlat: {}, sessionStartRequested: true, menuOpen: false, lastCameraIdentity: "cam", latestPoseTimestampMs: 900,
    webcamSongChange: { graph, cameraIdentity: "cam", waitingSinceMs: null } });
  return { game, gameplay, clock, tracking };
}

test("the next playlist song keeps the camera hidden while it waits for a new measurement", () => {
  const { game, gameplay, clock } = fixture();
  for (const state of ["calibrating", "paused_tracking"]) { gameplay.session.state = state; assert.equal(game.cameraPreviewForced(), false, state); clock.now += 1400; }
  gameplay.session.state = "countdown"; gameplay.safety = { ready: true, freshCalibrationRequired: false }; game.latestPoseTimestampMs = clock.now;
  assert.equal(game.cameraPreviewForced(), false);
  gameplay.session.state = "paused_tracking"; gameplay.safety = { ready: false, freshCalibrationRequired: true };
  assert.equal(game.cameraPreviewForced(), true, "losing the athlete in the countdown shows the camera at once");
});

test("loading time before the song starts is not counted as waiting", () => {
  const { game, clock } = fixture();
  game.sessionStartRequested = false;
  game.webcamSongChangeHeld(game.graph.gameplay.getSnapshot());
  clock.now += 60000; game.sessionStartRequested = true;
  assert.equal(game.cameraPreviewForced(), false);
});

test("camera help returns for an athlete out of view, a changed camera and a first song", () => {
  const away = fixture();
  assert.equal(away.game.cameraPreviewForced(), false);
  away.clock.now += 3000; assert.equal(away.game.cameraPreviewForced(), true);
  const swapped = fixture(); swapped.game.lastCameraIdentity = "other";
  assert.equal(swapped.game.cameraPreviewForced(), true);
  const first = fixture(); first.game.webcamSongChange = null;
  assert.equal(first.game.cameraPreviewForced(), true);
});

test("hosted webcam never shows legacy calibration during song changes, even after the hold expires", () => {
  const start = source.indexOf("    const promptable =", source.indexOf("  renderRuntimePresentation() {"));
  const cue = source.indexOf("function transientCue(");
  const checklist = source.indexOf("function renderPlayCalibrationChecklist(");
  class HTMLElement { hidden = false; }
  const render = vm.runInNewContext(`(function(gameplay, input) {
    const session = gameplay.session, publicFriendGame = false;
    ${source.slice(start, source.indexOf("    const signature =", start))}
    return cueMessage;
    ${source.slice(cue, source.indexOf("\n}", cue) + 2)}
    ${source.slice(checklist, source.indexOf("\n}", checklist) + 2)}
  })`, { HTMLElement, actionableRuntimeMessage: () => "" });
  const { game, gameplay, clock } = fixture();
  const card = new HTMLElement();
  game.shadowRoot = { querySelector: selector => selector.includes("play-calibration-checklist") ? card : null };
  game.capabilities = () => ({});
  game.radioCountIdle = () => false;
  const input = { calibration: { state: "holding", invalidationReason: "camera_changed" }, tracking: { freshCalibrationRequired: true } };
  gameplay.session.state = "calibrating";
  assert.equal(render.call(game, gameplay, input), "");
  clock.now += 3100;
  for (const radio of [true, false]) {
    game.radioSlot = radio;
    card.hidden = false;
    assert.equal(render.call(game, gameplay, input), "");
    assert.equal(card.hidden, true);
    assert.equal(game.webcamSongChange, null);
  }
  game.hostedFlat = null;
  game.hasAttribute = name => name === "data-integration-hosted";
  assert.equal(render.call(game, gameplay, input), "");
  gameplay.session.state = "paused_tracking";
  assert.equal(render.call(game, gameplay, input), "Tracking lost");
  assert.equal(card.hidden, true);
});

test("first hosted Play waits quietly only after restoring compatible webcam setup", () => {
  const start = source.indexOf('needsWebcamMeasurement = this.bodyCalibration?.source');
  const restore = vm.runInNewContext(`(function(graph) { let needsWebcamMeasurement;
    ${source.slice(start, source.indexOf('options.onProgress', start))}
    return needsWebcamMeasurement;
  })`);
  for (const compatible of [true, false]) {
    const { game, clock } = fixture();
    game.webcamSongChange = null;
    game.bodyCalibration = { source: 'webcam' };
    game.restoreBodyCalibrationForPlay = () => compatible;
    assert.equal(restore.call(game, game.graph), !compatible);
    assert.equal(game.cameraPreviewForced(), !compatible);
    clock.now += 3000;
    assert.equal(game.cameraPreviewForced(), true, 'missing tracking still gets recovery help');
  }
});

test("automatic playlist transitions request the hold independently of setup", () => {
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  // The next song and a station song that never went live (or had no hit in its warm-up).
  assert.equal(app.split("run.afterCompletedSong = true;").length, 3);
  assert.match(app, /run\.map = following; delete run\.songEnding; run\.afterCompletedSong = true;\s*void playSong\(run\);/);
  assert.match(app.slice(app.indexOf("function songEnded(")), /run\.map = next; run\.afterCompletedSong = true;\s*void playSong\(run\);/);
  assert.match(app, /afterCompletedSong = run\.afterCompletedSong === true; run\.afterCompletedSong = false;/);
});

test("a ready state left over from the last song does not end the hold", () => {
  const { game, gameplay, clock, tracking } = fixture(), lost = gameplay.safety;
  gameplay.session.state = "calibrating"; gameplay.safety = { ready: true, freshCalibrationRequired: false };
  assert.equal(game.cameraPreviewForced(), false);
  clock.now += 200; game.latestPoseTimestampMs = clock.now; // First new pose: input reports the gap before gameplay does.
  tracking.gameplayPaused = tracking.freshCalibrationRequired = true;
  assert.equal(game.cameraPreviewForced(), false);
  gameplay.session.state = "paused_tracking"; gameplay.safety = lost;
  assert.equal(game.cameraPreviewForced(), false);
});
