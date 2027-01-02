// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { liveEntryAudioPlays, liveFrameFields, liveGoPositionMs, livePartialJoinMs, scheduleLiveGo, seekLiveStation, trackLiveStation, followStation, resumeLiveStation, stationCountdownEarly, joinLateStation, radioSongPlay } from "../src/live-entry.js";
import { completedWorkout } from "../src/integration/workout-result.js";
import { leaderboardRun } from "../src/integration/leaderboard-run.js";
import { readFileSync } from "node:fs";

test("a suspended live start frees the audio queue for Retry and respects Cancel", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = source.indexOf("  async commitInitialAudioForAction("), end = source.indexOf("\n  /**", start);
  const abortable = source.slice(source.indexOf("function abortablePreparation("), source.indexOf("// One private, run-local"));
  const commit = new Function("document", "liveEntryAudioPlays", `${abortable}\nreturn ({ ${source.slice(start, end)} }).commitInitialAudioForAction;`)({ hidden: false }, liveEntryAudioPlays);
  const host = { isActionIntentOwner: () => true, audioSyncPending: false, audioSyncTail: Promise.resolve() };
  let attempts = 0;
  const audio = { play: () => ++attempts === 2 ? Promise.resolve() : new Promise(() => {}) };
  const graph = { audio, gameplay: { getSnapshot: () => ({ live: {}, session: { state: "calibrating" } }) } };
  const controller = new AbortController();
  const run = () => commit.call(host, { graph }, 1, 1, controller.signal);
  const first = run();
  assert.equal(host.audioSyncPending, true);
  t.mock.timers.tick(5000);
  await assert.rejects(first, { code: "audio_autoplay_blocked" });
  await host.audioSyncTail;
  assert.equal(host.audioSyncPending, false);
  await run();
  const cancelled = run();
  controller.abort();
  await assert.rejects(cancelled, { name: "AbortError" });
  await host.audioSyncTail;
  assert.equal(host.audioSyncPending, false);
  assert.equal(attempts, 3);
});

test("Resume never starts an expired live countdown before the frame cuts it", async () => {
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = source.indexOf("  syncAudioForGameplay() {"), end = source.indexOf("\n  async pauseAudioForGameplay(", start);
  const sync = new Function("document", "liveEntryAudioPlays", "audioClockAlignedWithGameplay",
    `return ({ ${source.slice(start, end)} }).syncAudioForGameplay;`)({ hidden: false }, liveEntryAudioPlays, () => true);
  for (const endMs of [-130284, 0, 1]) {
    const s = station({ state: "paused_manual", positionMs: 220284, endMs });
    await resumeLiveStation(s.audio, s.gameplay, s.slot);
    s.at.state = "countdown";
    let plays = 0;
    const audio = { ...s.audio, getStatus: () => ({ state: "paused" }), play: async () => { plays++; } };
    const host = { graph: { gameplay: s.gameplay, audio }, radioSlot: s.slot, isCurrent: () => true, audioSyncTail: Promise.resolve() };
    sync.call(host);
    await host.audioSyncTail;
    assert.equal(plays, endMs > 0 ? 1 : 0, `remaining: ${endMs} ms`);
    if (endMs <= 0) { s.run(); assert.deepEqual(s.calls.at(-1), ["stop"]); }
  }
});

test("a completed station releases its pending audio wait without dropping a newer one", async () => {
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = source.indexOf("  reconcileTerminalServices("), end = source.indexOf("\n  /**", start);
  const noop = () => {};
  const graph = { gameplay: { getSnapshot: () => ({ session: { state: "completed" } }), setLeaseSnapshot: noop },
    audio: { getStatus: () => ({ state: "paused" }) }, video: { pause: noop }, cv: { stop: noop } };
  for (const superseded of [false, true]) {
    const stale = new Promise(() => {}), newer = Promise.resolve();
    const host = { graph, radioSlot: {}, sessionGeneration: 2, audioSyncTail: stale, audioSyncPending: true,
      isCurrent: () => true, isSessionCurrent: () => true, resetTestEquipmentAuthoringState: noop, stopFrameLoop: noop,
      detachPrivateCameraPresentation: noop, videoElement: noop, syncContentPlayback: noop, syncCameraPresentation: noop,
      renderPresenters: noop, publish: noop, handleError: error => { throw error; } };
    const coordinator = { snapshot: noop, release: () => {
      assert.equal(host.audioSyncTail, stale);
      if (superseded) host.audioSyncTail = newer;
    } };
    const reconcile = new Function("aeroGameMediaLeaseCoordinator", `return ({ ${source.slice(start, end)} }).reconcileTerminalServices;`)(coordinator);
    await reconcile.call(host);
    assert.notEqual(host.audioSyncTail, stale);
    assert.equal(host.audioSyncPending, superseded);
    if (superseded) assert.equal(host.audioSyncTail, newer);
    await host.audioSyncTail;
  }
});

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

test("a regular resume warm-up draws translucent without a live snapshot, then keeps its excluded events translucent", () => {
  const warmup = (armed, excludedThroughMs, hazardExcludedThroughMs) => ({ warmup: { armed, excludedThroughMs, hazardExcludedThroughMs } });
  assert.deepEqual(liveFrameFields(warmup(true, null, null)), { livePreview: true });
  assert.deepEqual(liveFrameFields(warmup(false, 39_000, 45_500)), { livePreview: false, liveExcludedThroughMs: 39_000, liveHazardExcludedThroughMs: 45_500 });
  assert.equal(liveFrameFields({ live: { preview: false, excludedThroughMs: null }, ...warmup(true, null, null) }).livePreview, true, "a live resume too");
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

test("a station count waits until it can run straight through to the slot start", () => {
  const early = (untilStartMs, latencyMs) => stationCountdownEarly({ untilStartMs: () => untilStartMs }, latencyMs);
  assert.deepEqual([early(20_000), early(3251), early(3250), early(1000), early(-500)], [true, true, false, false, false]);
  assert.deepEqual([early(3601, 600), early(3600, 600)], [true, false], "the learned latency starts it sooner");
  assert.equal(stationCountdownEarly(null), false);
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
  assert.equal(stationCountdownEarly({ untilStartMs: () => 3700 }, state.latencyMs), true);
  assert.equal(stationCountdownEarly({ untilStartMs: () => 3650 }, state.latencyMs), false);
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

test("a whole song off the station after its go is re-seeked, at most twice, before the first judged note", async () => {
  // Station time minus audio clock is `lateMs`; the lead-in is 1 s.
  const song = ({ lateMs = 590, clockSeconds = 1.6, firstNoteMs = 20_000, whole = true, live = {}, seekDelayMs } = {}) => {
    const s = station({ state: "playing", live, clockSeconds });
    let offsetMs = lateMs;
    s.slot.untilStartMs = () => -(s.at.clockSeconds * 1000 + offsetMs);
    s.slot.positionMs = () => -s.slot.untilStartMs();
    s.gameplay.seekTo = (ms) => s.calls.push(["seekTo", Math.round(ms)]);
    s.audio.seek = async (seconds) => { s.calls.push(["seek", +seconds.toFixed(3)]); s.at.clockSeconds = seconds; };
    const state = { episode: null, whole, seekDelayMs };
    const frame = () => followStation(state, { slot: s.slot, gameplay: s.gameplay, audio: s.audio, firstNoteMs: () => firstNoteMs, busy: false, nowMs: 0 });
    const frames = (n = 5) => { for (let i = 1; i < n; i++) assert.equal(frame(), null); return frame(); };
    return { ...s, state, frame, frames, drift: (ms) => { offsetMs = ms; }, seeks: () => s.calls.filter(([name]) => name !== "live") };
  };
  const late = song({ clockSeconds: 1.2 });
  assert.equal(late.frames(8), null, "not before the audio is past the lead-in");
  late.at.clockSeconds = 1.6;
  // One wild reading does not move the median.
  for (const ms of [590, 590, 2500, 590]) { late.drift(ms); assert.equal(late.frame(), null); }
  late.drift(590);
  await late.frame();
  assert.deepEqual(late.seeks(), [["seek", 2.49]], "station plus the unmeasured 0.3 s restart delay");
  assert.equal(late.frames(8), null, "waits for the re-seeked audio to settle");
  late.at.clockSeconds += .6; late.drift(250);
  await late.frames();
  assert.equal(late.state.seekDelayMs, 550, "0.3 s used plus 0.25 s still behind");
  assert.deepEqual(late.seeks()[1], ["seek", 3.89]);
  late.at.clockSeconds += .6; late.drift(400);
  assert.equal(late.frames(), null, "no third try");
  assert.equal(late.frames(8), null);
  assert.deepEqual([late.state.latencyMs, late.state.measured, late.state.seekDelayMs], [800, true, 950]);
  const early = song({ lateMs: -400, clockSeconds: 2, seekDelayMs: 100 });
  await early.frames();
  assert.deepEqual(early.seeks(), [["seek", 1.7], ["seekTo", 1700]], "a backward move also moves gameplay");
  for (const options of [{ lateMs: 150 }, { firstNoteMs: 2900 }, { firstNoteMs: Infinity }, { whole: false }, { live: { joinedAtMs: 9000 } }]) {
    const s = song(options);
    assert.equal(s.frames(), null, JSON.stringify(options));
    assert.deepEqual(s.seeks(), []);
  }
  const paused = song();
  paused.frame(); paused.at.state = "paused_manual"; paused.frame(); paused.at.state = "playing";
  assert.equal(paused.frames(8), null, "only the first go is checked");
});

test("a join warm-up draws translucent and is partial from the current position", () => {
  assert.deepEqual(liveFrameFields({ live: { preview: false, excludedThroughMs: 5, warmup: true }, warmup: { armed: true, excludedThroughMs: 5, hazardExcludedThroughMs: null } }), { livePreview: true, liveExcludedThroughMs: 5 });
  assert.deepEqual(liveFrameFields({ live: { preview: false, excludedThroughMs: null, hazardExcludedThroughMs: 700 } }), { livePreview: false, liveHazardExcludedThroughMs: 700 });
  const warmup = { live: { joinedAtMs: null, warmup: true }, session: { timelinePositionMs: 90_000 }, judgements: [{ result: "ignored" }] };
  assert.equal(livePartialJoinMs(warmup), 90_000);
});

test("a never-hit late join posts nothing; a hit join posts the floored first-hit time", () => {
  // The element cannot be imported without its built packages: run its own method body.
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const start = source.indexOf("  finishLivePartialSong(reason) {"), end = source.indexOf("\n  /**", start);
  const finishLivePartialSong = new Function("livePartialJoinMs", "songActivity", "activityXrInput", `return ({ ${source.slice(start, end)} }).finishLivePartialSong;`)(livePartialJoinMs, () => ({}), mode => mode === "ar" ? "ar" : "vr");
  const radio = { song: "beatsaver:a", stationId: "s", slot: 0, stationDate: "2026-12-25" };
  const run = (live) => {
    const posts = [];
    const element = { radioSlot: radio, stationFollow: { whole: false }, adaptiveRun: null, sessionInputKind: "xr", songAward: null,
      graph: { gameplay: { getSnapshot: () => ({ live, session: { purpose: "play", state: "completed", timelinePositionMs: 180_000 }, scorePartitions: [] }) } },
      submitSongPlay: (event, joinedAtMs) => posts.push(radioSongPlay(event, radio, joinedAtMs)) };
    assert.equal(finishLivePartialSong.call(element, "completed"), true);
    return posts;
  };
  assert.deepEqual(run({ joinedAtMs: null, warmup: true }), []);
  const [post] = run({ joinedAtMs: 61_900 });
  assert.deepEqual([post.joinedAtSec, post.durationSec, post.partial], [61, 118, true]);
});
