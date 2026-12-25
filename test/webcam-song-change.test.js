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
  const graph = { gameplay: { getSnapshot: () => gameplay } };
  const game = Object.assign(new Native(), { graph, hostedFlat: {}, sessionStartRequested: true, menuOpen: false, lastCameraIdentity: "cam",
    webcamSongChange: { graph, cameraIdentity: "cam", waitingSinceMs: null } });
  return { game, gameplay, clock };
}

test("the next playlist song keeps the camera hidden while it waits for a new measurement", () => {
  const { game, gameplay, clock } = fixture();
  for (const state of ["calibrating", "paused_tracking"]) { gameplay.session.state = state; assert.equal(game.cameraPreviewForced(), false, state); clock.now += 1400; }
  gameplay.session.state = "countdown"; gameplay.safety = { ready: true, freshCalibrationRequired: false };
  assert.equal(game.cameraPreviewForced(), false);
  gameplay.session.state = "playing"; assert.equal(game.cameraPreviewForced(), false);
  gameplay.session.state = "paused_tracking"; gameplay.safety = { ready: false, freshCalibrationRequired: true };
  assert.equal(game.cameraPreviewForced(), true, "losing the athlete mid-song still shows the camera");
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
