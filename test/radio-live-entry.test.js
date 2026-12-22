import test from "node:test";
import assert from "node:assert/strict";
import { liveEntryAudioPlays, liveFrameFields, liveGoPositionMs, scheduleLiveGo } from "../src/live-entry.js";

test("go is the first beat at least three seconds ahead", () => {
  assert.equal(liveGoPositionMs([0, 500, 33000, 33500, 34000], 30200), 33500);
  assert.equal(liveGoPositionMs([], 30200), 33200);
  assert.equal(liveGoPositionMs(undefined, 0), 3000);
});

test("go is scheduled once, only for a live countdown", () => {
  const calls = [];
  const gameplay = (state, live) => ({ getSnapshot: () => ({ session: { state }, live }), goLive: (ms) => calls.push(ms) });
  scheduleLiveGo(gameplay("playing", { goPositionMs: null }), { positionSeconds: 0.01 }, []);
  scheduleLiveGo(gameplay("countdown", undefined), { positionSeconds: 0.01 }, []);
  scheduleLiveGo(gameplay("countdown", { goPositionMs: 9000 }), { positionSeconds: 0.01 }, []);
  scheduleLiveGo(gameplay("countdown", { goPositionMs: null }), { positionSeconds: 1 }, [4200]);
  assert.deepEqual(calls, [4200]);
});

test("ordinary runs add no frame fields; live runs pass preview and exclusion", () => {
  assert.deepEqual(liveFrameFields({}), {});
  assert.deepEqual(liveFrameFields({ live: { preview: true, excludedThroughMs: null } }), { livePreview: true });
  assert.deepEqual(liveFrameFields({ live: { preview: false, excludedThroughMs: 5 } }), { livePreview: false, liveExcludedThroughMs: 5 });
});

test("live audio keeps playing through calibration and countdown, not manual pause", () => {
  for (const state of ["calibrating", "countdown", "playing", "paused_tracking"]) assert.equal(liveEntryAudioPlays(state), true, state);
  for (const state of ["paused_manual", "completed", "stopped", "idle"]) assert.equal(liveEntryAudioPlays(state), false, state);
});
