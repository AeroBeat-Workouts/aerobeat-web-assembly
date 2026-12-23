// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { liveEntryAudioPlays, liveFrameFields, liveGoPositionMs, livePartialJoinMs, scheduleLiveGo, seekLiveStation, trackLiveStation } from "../src/live-entry.js";
import { completedWorkout } from "../src/integration/workout-result.js";
import { leaderboardRun } from "../src/integration/leaderboard-run.js";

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

test("manual resume seeks to the station position before the live countdown", async () => {
  const seeks = [];
  const audio = { seek: async (seconds) => seeks.push(seconds), getClockSnapshot: () => ({ durationSeconds: 180 }) };
  const run = (state, live = {}) => ({ live, session: { state } });
  const playing = (positionSeconds) => ({ positionSeconds, playing: true });
  let anchor = trackLiveStation(null, run("playing"), playing(40), 1000);
  // Paused, hidden or stalled frames keep the position and time of the pause.
  anchor = trackLiveStation(anchor, run("paused_manual"), playing(40.2), 5000);
  anchor = trackLiveStation(anchor, run("playing"), { positionSeconds: 41, playing: false }, 6000);
  assert.deepEqual(anchor, { positionSeconds: 40, atMs: 1000 });
  await seekLiveStation(audio, run("paused_manual"), anchor, 13_500);
  await seekLiveStation(audio, run("paused_manual"), anchor, 500_000);
  assert.deepEqual(seeks, [52.5, 179.95], "a station past the end stops just short of it");
  await seekLiveStation(audio, run("paused_tracking"), anchor, 13_500);
  await seekLiveStation(audio, { session: { state: "paused_manual" } }, anchor, 13_500);
  assert.equal(seeks.length, 2, "only a live manual resume seeks");
  assert.equal(trackLiveStation(anchor, { session: { state: "playing" } }, playing(1), 1), null);
});

test("a run joined after the song start is partial", () => {
  const snapshot = (live, judgements = []) => ({ live, session: { timelinePositionMs: 90_000 }, judgements });
  assert.equal(livePartialJoinMs(snapshot(undefined)), null);
  assert.equal(livePartialJoinMs(snapshot({ joinedAtMs: 33_000 })), 33_000);
  assert.equal(livePartialJoinMs(snapshot({ joinedAtMs: null })), 90_000, "never went live");
  assert.equal(livePartialJoinMs(snapshot({ joinedAtMs: null }, [{}])), null, "judged from the ordinary start");
  assert.equal(livePartialJoinMs(snapshot({ joinedAtMs: 0 })), null);
});

test("a partial live join gets no S or perfect and no leaderboard post; its played time counts", () => {
  const map = { songId: "a", songName: "A", seconds: 180 };
  const playlist = { name: "Radio", source: "aerobeat-api", maps: [map] };
  const song = { map, index: 0, end: "completed", score: 100, hits: 10, misses: 0, maxCombo: 10, timelinePositionMs: 180_000 };
  const run = { purpose: "play", playlist, queue: [map], recipe: { musicalVariants: { mode: "flow" } }, settings: { difficulty: 2, charts: "aerobeat" }, songs: [song] };
  run.settings.songEdits = new Map();
  const grade = (accuracy, perfect) => perfect ? "S" : "A+";
  const joined = { ...run, songs: [{ ...song, joinedAtMs: 120_000 }] };
  assert.equal(completedWorkout(run, grade).grade, "S");
  const partial = completedWorkout(joined, grade);
  assert.deepEqual([partial.grade, partial.perfect, partial.complete, partial.songs[0].grade, partial.songs[0].partial], ["A+", false, false, "A+", true]);
  assert.deepEqual([partial.seconds, partial.songs[0].playedSeconds], [60, 60]);
  assert.equal(leaderboardRun(joined), undefined);
});
