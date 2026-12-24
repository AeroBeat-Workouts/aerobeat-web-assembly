// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { liveEntryAudioPlays, liveFrameFields, liveGoPositionMs, livePartialJoinMs, scheduleLiveGo, seekLiveStation, trackLiveStation, followStation, resumeLiveStation, stationCountdownHold, joinLateStation, radioSongPlay } from "../src/live-entry.js";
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
  assert.equal(livePartialJoinMs(snapshot({ joinedAtMs: null }, [{}]), 20_000), 20_000, "a whole song paused and never live again");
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

test("a whole song's countdown holds so it ends on the slot start", () => {
  const hold = (untilStartMs, value, extra = {}) => stationCountdownHold({ untilStartMs: () => untilStartMs }, { reason: "initial_start", value, ...extra });
  assert.deepEqual([hold(3500, 3), hold(2200, 3), hold(1500, 2), hold(300, 1), hold(250, 1), hold(-500, 3)], [true, false, false, true, false, false]);
  assert.equal(hold(3500, 3, { gameplayTimeFrozen: false }), false, "live countdowns are never held");
  assert.equal(stationCountdownHold(null, { reason: "initial_start", value: 1 }), false);
});

/** Fake gameplay, audio and station slot for followStation and resume. */
function station({ state = "countdown", live = { goPositionMs: 4000 }, positionMs = 10_000, clockSeconds = 8.5, endMs = 60_000 } = {}) {
  const calls = [], at = { state, live, positionMs, clockSeconds, endMs };
  const gameplay = { getSnapshot: () => ({ session: { state: at.state }, live: at.live }), goLive: (ms) => calls.push(["go", ms]),
    stop: () => calls.push(["stop"]), setLiveEntry: (on) => { calls.push(["live", on]); at.live = {}; } };
  const audio = { getClockSnapshot: () => ({ positionSeconds: at.clockSeconds, playing: true, durationSeconds: 180 }),
    seek: async (seconds) => { calls.push(["seek", seconds]); at.clockSeconds = seconds - .2; },
    getSource: () => ({ durationSeconds: 60, playbackTransform: { leadSeconds: 1 } }) };
  const slot = { positionMs: () => at.positionMs, untilStartMs: () => -at.positionMs, untilEndMs: () => at.endMs };
  const follow = { episode: null };
  return { at, calls, audio, gameplay, slot, run: () => followStation(follow, { slot, gameplay, audio, beatsMs: [], busy: false, nowMs: 0 }) };
}

test("a live countdown re-seeks to the station, allows for seek latency, then schedules go", () => {
  const s = station();
  s.run(); s.run(); s.run(); s.run();
  assert.deepEqual(s.calls.map(([name, value]) => [name, Math.round(value * 10) / 10]), [["seek", 10], ["seek", 10.2], ["go", 13000]]);
});

test("a second re-seek that overshoots is corrected once more before go", () => {
  const s = station();
  const lag = [.4, .05, .05];
  s.audio.seek = async (seconds) => { s.calls.push(["seek", seconds]); s.at.clockSeconds = seconds - lag.shift(); };
  s.at.clockSeconds = 8.5;
  s.run(); s.run(); s.run(); s.run();
  assert.deepEqual(s.calls.map(([name, value]) => [name, Math.round(value * 100) / 100]), [["seek", 10], ["seek", 10.4], ["seek", 10.05], ["go", 13000]]);
});

test("a playing whole song arms live re-entry and ends once its slot and its audio have ended", () => {
  const s = station({ state: "playing", live: null });
  s.run(); s.run();
  s.at.endMs = 0; s.at.clockSeconds = 60.5; s.run();
  assert.deepEqual(s.calls, [["live", true]], "audio still playing past the slot end is not cut");
  s.at.clockSeconds = 61; s.run();
  assert.deepEqual(s.calls, [["live", true], ["stop"]]);
});

test("the media element decides when the audio ended; audio still playing past the margin is cut", (t) => {
  const lines = [];
  t.mock.method(console, "debug", (line) => lines.push(line));
  const run = (media, endMs) => {
    const s = station({ state: "playing", live: { joinedAtMs: 1 }, endMs, clockSeconds: 70 });
    followStation({ episode: null }, { slot: s.slot, gameplay: s.gameplay, audio: s.audio, media, busy: false, nowMs: 0 });
    return s.calls.map(([name]) => name);
  };
  const playing = { currentTime: 58, duration: 60, ended: false };
  assert.deepEqual(run(playing, -3999), [], "lead-in plus margin past the slot: still playing");
  assert.deepEqual(run(playing, -4000), ["stop"]);
  assert.deepEqual(run({ currentTime: 60, duration: 60, ended: true }, 0), ["stop"]);
  assert.match(lines[0], /^radio audio cut: media.currentTime=58 media.duration=60/);
  assert.match(lines[1], /^radio audio end: media.currentTime=60 media.duration=60/);
});

test("resume rejoins the station only when the slot has run on", async () => {
  const early = station({ state: "paused_manual", live: null, positionMs: 0, clockSeconds: 0 });
  assert.equal(await resumeLiveStation(early.audio, early.gameplay, early.slot), true);
  assert.deepEqual(early.calls, []);
  const late = station({ state: "paused_manual", live: null });
  await resumeLiveStation(late.audio, late.gameplay, late.slot);
  assert.deepEqual(late.calls, [["live", true], ["seek", 10]]);
  assert.equal(await resumeLiveStation(late.audio, late.gameplay, null), false);
});

test("a late whole-song start makes the next countdown end that much sooner", () => {
  const s = station({ state: "playing", live: null, positionMs: 5900, clockSeconds: 5.5 });
  const state = { episode: null };
  followStation(state, { slot: s.slot, gameplay: s.gameplay, audio: s.audio, busy: false, nowMs: 0 });
  assert.equal(state.latencyMs, 650);
  assert.equal(stationCountdownHold({ untilStartMs: () => 400 }, { reason: "initial_start", value: 1 }, state.latencyMs), false);
});

test("a whole song whose count cannot end on the slot start joins live; one in time stays whole", () => {
  const join = (untilStartMs, state = "idle", live) => {
    const calls = [];
    const gameplay = { getSnapshot: () => ({ session: { state }, live }), setLiveEntry: (on) => calls.push(on) };
    return [joinLateStation({ untilStartMs: () => untilStartMs }, gameplay, 100), calls.length];
  };
  assert.deepEqual(join(2850), [false, 0], "at most 250 ms late: whole");
  assert.deepEqual(join(2849), [true, 1]);
  assert.deepEqual(join(400, "calibrating"), [true, 1]);
  assert.deepEqual(join(400, "countdown"), [false, 0], "live entry is locked during a count");
  assert.deepEqual(join(400, "idle", {}), [false, 0], "already live");
});

test("audio past the slot is cut at 4 s even with a longer lead-in", () => {
  const s = station({ state: "playing", live: { joinedAtMs: 1 }, endMs: -4000, clockSeconds: 50 });
  s.audio.getSource = () => ({ durationSeconds: 60, playbackTransform: { leadSeconds: 2 } });
  followStation({ episode: null }, { slot: s.slot, gameplay: s.gameplay, audio: s.audio, busy: false, nowMs: 0 });
  assert.deepEqual(s.calls, [["stop"]]);
});

test("a join at or past the slot end is not a play", () => {
  const radio = { stationId: "s", slot: 1, stationDate: "2026-12-23", song: "beatsaver:1", untilStartMs: () => -110_000, untilEndMs: () => -3000 };
  assert.equal(radioSongPlay({ completed: false }, radio, 107_400), null);
  assert.equal(radioSongPlay({ completed: false }, radio, 105_900).joinedAtSec, 105);
  // A 100.25 s slot: sub-second tails stay, and the posted second is under the slot length.
  const tail = { ...radio, untilStartMs: () => -100_000, untilEndMs: () => 250 };
  assert.deepEqual([99_100, 100_100].map((ms) => radioSongPlay({ completed: false }, tail, ms).joinedAtSec), [99, 100]);
  assert.equal(radioSongPlay({ completed: false }, tail, 100_250), null);
  assert.deepEqual([radioSongPlay({ completed: false }, radio, null).joinedAtSec, radioSongPlay({ completed: false }, radio, null).partial], [0, true]);
});

test("a live count that begins before the slot aligns only once the station has started", () => {
  const s = station({ positionMs: -1000, clockSeconds: 1.5 });
  s.slot.positionMs = () => Math.max(0, s.at.positionMs);
  s.run();
  assert.deepEqual(s.calls, []);
  s.at.positionMs = 500; s.at.clockSeconds = 3; s.run();
  assert.deepEqual(s.calls, [["seek", .5]]);
});

test("a live count on a finished slot ends the song at once", () => {
  const s = station({ endMs: 0, clockSeconds: 40 });
  s.run();
  assert.deepEqual(s.calls, [["stop"]]);
});

test("a whole song late after its go is re-seeked once, only before the first judged note", async () => {
  // Station time minus audio clock is `lateMs`; the lead-in is 1 s.
  const song = ({ lateMs = 590, clockSeconds = .6, firstNoteMs = 4000, whole = true, live = {} } = {}) => {
    const s = station({ state: "playing", live, positionMs: clockSeconds * 1000 + lateMs, clockSeconds });
    s.gameplay.seekTo = (ms) => s.calls.push(["seekTo", Math.round(ms)]);
    const state = { episode: null, whole };
    const frame = (nowMs) => followStation(state, { slot: s.slot, gameplay: s.gameplay, audio: s.audio, firstNoteMs: () => firstNoteMs, busy: false, nowMs });
    return { ...s, state, frame, seeks: () => s.calls.filter(([name]) => name !== "live") };
  };
  const late = song();
  assert.equal(late.frame(1000), null);
  assert.equal(late.frame(1500), null, "not before the check time");
  await late.frame(1600);
  assert.deepEqual(late.seeks(), [["seek", 1.19]]);
  assert.equal(late.frame(2400), null, "one correction only");
  assert.deepEqual([late.state.latencyMs, late.state.measured], [800, true]);
  const early = song({ lateMs: -400, clockSeconds: 2 });
  early.frame(0); await early.frame(600);
  assert.deepEqual(early.seeks(), [["seek", 1.6], ["seekTo", 1400]], "a backward move also moves gameplay");
  for (const options of [{ lateMs: 150 }, { clockSeconds: 3.6 }, { lateMs: 1000, clockSeconds: 3 }, { whole: false }, { live: { joinedAtMs: 9000 } }]) {
    const s = song(options); s.frame(0);
    assert.equal(s.frame(600), null, JSON.stringify(options));
  }
  const paused = song();
  paused.frame(0); paused.at.state = "paused_manual"; paused.frame(300); paused.at.state = "playing";
  assert.equal(paused.frame(900), null, "only the first go is checked");
});
