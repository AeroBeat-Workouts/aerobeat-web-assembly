// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createWorkoutRecordingController, isRecordablePlaylist, normalizeWorkoutRecordingResponse } from "../src/workout-recording-controller.js";
import { createWorkoutVideoRecorder } from "../src/workout-video-recorder.js";

const playlist = { purpose: "play", playlistId: "workout", fullPlaylist: true, queue: ["song-a", "song-b"] };
const tick = () => new Promise((resolve) => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise((yes) => { resolve = yes; }); return { promise, resolve }; }
class Track extends EventTarget {
  constructor() { super(); this.readyState = "live"; this.stops = 0; }
  stop() { this.readyState = "ended"; this.stops++; }
}
class Stream {
  constructor(tracks = [new Track()]) { this.tracks = tracks; }
  getTracks() { return this.tracks; }
  getVideoTracks() { return this.tracks; }
}
class Media extends EventTarget {
  static isTypeSupported(type) { return type === "video/webm"; }
  constructor(stream, { mimeType }) { super(); this.stream = stream; this.mimeType = mimeType; this.state = "inactive"; this.starts = 0; this.stops = 0; }
  native(type, time = this.now()) { const event = new Event(type); Object.defineProperty(event, 'timeStamp', { value: time }); this.dispatchEvent(event); }
  start() { this.starts++; this.state = "recording"; this.native('start'); }
  pause() { this.state = "paused"; if (!this.deferTransitions) this.native('pause'); }
  resume() { this.state = "recording"; if (!this.deferTransitions) this.native('resume'); }
  chunk(text) { const e = new Event("dataavailable"); Object.defineProperty(e, "data", { value: new Blob([text]) }); this.dispatchEvent(e); }
  stop() { this.stops++; this.state = "inactive"; this.chunk("tail"); if (!this.deferStop) this.native('stop'); }
}
function fixture(config = {}) {
  let clock = 1000, account = { id: "athlete", signedIn: true, pro: true };
  let media, recorder, permissions = 0, commandVersion = 1;
  const calls = [], states = [], timers = new Map(), stream = new Stream();
  const latencies = { createSession: 30, registerDevice: 20, heartbeat: 10, start: 20, end: 20 };
  let timerId = 0;
  const response = (extra = {}) => ({ sessionId: "session-a", deviceId: "camera-a", state: "ready",
    version: commandVersion, serverTimeMs: clock + 10000,
    cameras: [{ deviceId: "camera-a", role: "front", ready: true }], ...extra });
  const command = (name, extra = {}) => {
    const sent = clock; clock += latencies[name] ?? 0;
    return response({ serverTimeMs: sent + (clock - sent) / 2 + 10000, ...extra });
  };
  const api = {
    createSession: async (...args) => { calls.push(["createSession", ...args]); return command("createSession"); },
    registerDevice: async (...args) => { calls.push(["registerDevice", ...args]); return command("registerDevice"); },
    heartbeat: async (...args) => { calls.push(["heartbeat", ...args]); return command("heartbeat"); },
    start: async (...args) => { calls.push(["start", ...args]); return command("start", { state: "scheduled", version: ++commandVersion, startAtMs: clock + 10000 + 100 }); },
    end: async (...args) => { calls.push(["end", ...args]); return command("end", { state: "ended", version: ++commandVersion }); },
    declareChunk: async (...args) => { calls.push(["declareChunk", ...args]); return { uploadUrl: "https://storage.invalid/signed", objectRef: `part-${args[2].index}` }; },
    uploadChunk: async (...args) => { calls.push(["uploadChunk", ...args]); },
    finalize: async (...args) => { calls.push(["finalize", ...args]); }
  };
  const controller = createWorkoutRecordingController({
    api, getAccount: () => account, onState: (snapshot) => { states.push(snapshot); }, now: () => clock,
    requestId: () => "synthetic-request",
    setTimer: (callback, delay) => { const id = ++timerId; timers.set(id, { callback, due: clock + delay }); return id; },
    clearTimer: (id) => timers.delete(id),
    createRecorder: (options) => {
      class InjectedMedia extends Media { constructor(...args) { super(...args); this.now = () => clock; media = this; } }
      recorder = createWorkoutVideoRecorder({ ...options, now: () => clock, MediaRecorderClass: InjectedMedia,
        finalize: (metadata) => options.finalize(config.finalizeMetadata ? config.finalizeMetadata(metadata) : metadata),
        getUserMedia: async () => { permissions++; return stream; }, createVideoStream: (tracks) => new Stream(tracks) });
      return recorder;
    },
    ...config
  });
  const flushTimers = () => {
    for (const [id, timer] of [...timers]) if (timer.due <= clock) { timers.delete(id); timer.callback(); }
  };
  return { controller, api, calls, states, stream, timers, response, command, latencies,
    get media() { return media; }, get recorder() { return recorder; }, get permissions() { return permissions; },
    get clock() { return clock; }, advance(ms) { clock += ms; flushTimers(); }, flushTimers,
    account(value) { account = value; } };
}
async function recording(f) {
  assert.equal(await f.controller.enableCamera({ userGesture: true, cameraMode: "play-front" }), true);
  assert.equal(await f.controller.startPlaylist(playlist), true);
  f.advance(200);
  assert.equal(f.media.starts, 1);
}

// Exact synchronous coordinator publication shape; objects are retained across array copies/chart swaps.
const scoredJudgement = (timestampMs, extra = {}) => Object.freeze({ schema: 'aerobeat/gameplay_judgement', version: 2,
  sessionPurpose: 'play', eventId: 'event-1', result: 'hit', shadow: false, tier: 'great',
  committedTimelinePositionMs: 999999, beatCenterTimestampMs: 999999, evidenceTimestampMs: timestampMs, ...extra });
const gameplayPublication = (timestampMs, judgements = [], extra = {}) => ({ schema: 'aerobeat/gameplay_coordinator_snapshot', version: 2,
  generation: 1, session: { schema: 'aerobeat/gameplay_session_snapshot', version: 2, sessionId: 'gameplay-service',
    state: 'playing', purpose: 'play', timestampMs, timelinePositionMs: 999999, chartId: 'chart-a' }, judgements, ...extra });

test('local capture stop drains available chunks and preserves winning player clock, pause and scores until real End', async (t) => {
  const f = fixture(); t.after(() => f.controller.dispose()); await recording(f);
  const capture = f.controller.snapshot, clock = capture.startClock;
  const tail = deferred(); let uploads = 0;
  f.api.uploadChunk = async (...args) => { f.calls.push(['uploadChunk', ...args]); if (++uploads === 2) await tail.promise; };
  f.api.heartbeat = async (...args) => { f.calls.push(['heartbeat', ...args]); return f.response({
    version: f.controller.snapshot.version + 1, state: args[2].paused ? 'paused' : 'recording', startAtMs: capture.scheduledStartMs }); };
  await f.controller.poll(); // Acknowledge server start before publishing a manual pause, as the existing contract requires.
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const firstCommit = f.clock, first = scoredJudgement(null);
  f.controller.observeGameplay(gameplayPublication(firstCommit, [first]));
  f.media.chunk('available'); await tick();
  f.advance(1000); await f.controller.setPaused(true); f.advance(3000);
  const stoppedAt = f.clock;
  assert.equal(f.controller.endCapture(), true); assert.equal(f.controller.endCapture(), true); await tick();
  assert.equal(f.media.stops, 1); assert.equal(f.media.state, 'inactive');
  assert.equal(f.controller.snapshot.recordingStoppedLocally, true);
  assert.equal(f.calls.some(([name]) => name === 'end' || name === 'finalize'), false);
  const uploadSignal = f.calls.filter(([name]) => name === 'uploadChunk').at(-1)[3].signal;
  assert.equal(uploadSignal.aborted, false);
  assert.equal(await f.controller.enableCamera({ userGesture: true }), false);
  assert.equal(await f.controller.startPlaylist(playlist), false);
  f.advance(2000); assert.equal(await f.controller.setPaused(false), true); await f.controller.poll();
  const secondCommit = f.clock;
  f.controller.observeGameplay(gameplayPublication(secondCommit, [first, scoredJudgement(null, { tier: 'almost' })]));
  assert.equal(f.controller.snapshot.state, 'saving'); assert.equal(f.controller.snapshot.error, null);
  assert.equal(f.media.starts, 1); assert.equal(f.media.stops, 1);
  assert.deepEqual(f.controller.snapshot.startClock, clock, 'later lower RTT and local capture stop cannot move the hit origin');
  assert.equal(f.calls.filter(([name]) => name === 'heartbeat').at(-1)[3].paused, false, 'winning player still controls paired-camera pause');
  const ending = f.controller.endPlaylist({ reason: 'complete' }); await tick();
  assert.equal(f.calls.filter(([name]) => name === 'end').length, 1);
  assert.equal(f.calls.some(([name]) => name === 'finalize'), false, 'global End cannot skip final upload drain');
  f.advance(1000); tail.resolve(); assert.equal(await ending, true); await tick();
  const finals = f.calls.filter(([name]) => name === 'finalize'); assert.equal(finals.length, 1);
  const body = finals[0][3];
  assert.deepEqual(body.chunks.map((chunk) => [chunk.index, chunk.objectRef, chunk.byteSize]), [[0, 'part-0', 9], [1, 'part-1', 4]]);
  assert.equal(body.partial, true); assert.equal(body.reason, 'early_end');
  assert.equal(body.actualStartMs, capture.actualStartMs); assert.equal(body.actualEndMs, stoppedAt + capture.offsetMs);
  assert.equal(body.elapsedMs, 4000); assert.equal(body.clockOffsetMs, capture.offsetMs); assert.equal(body.clockUncertaintyMs, capture.uncertaintyMs);
  assert.deepEqual(body.pauses, [{ startMs: capture.actualStartMs + 1000, endMs: body.actualEndMs }]);
  assert.deepEqual(f.calls.find(([name]) => name === 'end')[2].scoredHitTimesMs,
    [firstCommit - clock.hitStartLocalMs, secondCommit - clock.hitStartLocalMs]);
  assert.equal(f.controller.snapshot.state, 'saved');
});

for (const cameraMode of ['front-only', 'side-only']) {
  test(`local ${cameraMode} capture stop ignores later encoder commands but polls through remote End`, async (t) => {
    const f = fixture(); t.after(() => f.controller.dispose());
    assert.equal(await f.controller.enableCamera({ userGesture: true, cameraMode }), true);
    const startAtMs = f.clock + 10100; let remoteState = 'recording';
    f.api.heartbeat = async (...args) => { f.calls.push(['heartbeat', ...args]); return f.response({
      state: remoteState, version: f.controller.snapshot.version + 1, startAtMs }); };
    await f.controller.poll(); f.advance(200); f.advance(1000);
    const capture = f.controller.snapshot;
    assert.equal(f.controller.endCapture(), true); await tick();
    for (const state of ['paused', 'recording', 'ready', 'recording']) { remoteState = state; await f.controller.poll(); }
    assert.equal(f.controller.snapshot.state, 'saving'); assert.equal(f.controller.snapshot.error, null);
    assert.equal(f.media.starts, 1); assert.equal(f.media.stops, 1);
    assert.equal(f.controller.snapshot.actualStartMs, capture.actualStartMs);
    assert.equal(f.controller.snapshot.scheduledStartMs, capture.scheduledStartMs);
    assert.equal(f.calls.some(([name]) => name === 'start' || name === 'end' || name === 'finalize'), false);
    assert.equal(f.controller.snapshot.participantKind, 'camera');
    remoteState = 'ended'; await f.controller.poll(); await f.recorder.done;
    const finals = f.calls.filter(([name]) => name === 'finalize'); assert.equal(finals.length, 1);
    assert.equal(finals[0][3].partial, true); assert.equal(finals[0][3].reason, 'early_end');
    assert.equal(finals[0][3].chunks.length, 1); assert.equal(f.controller.snapshot.state, 'saved');
  });
}

test('full dispose still cancels transport after a local capture-only stop', async () => {
  const f = fixture(); await recording(f); const upload = deferred();
  f.api.uploadChunk = async (...args) => { f.calls.push(['uploadChunk', ...args]); await upload.promise; };
  assert.equal(f.controller.endCapture(), true); await tick();
  const signal = f.calls.find(([name]) => name === 'uploadChunk')[3].signal;
  assert.equal(signal.aborted, false); f.controller.dispose(); assert.equal(signal.aborted, true);
  upload.resolve(); await f.recorder.done; await tick();
  assert.equal(f.controller.snapshot.state, 'disposed');
  assert.equal(f.calls.some(([name]) => name === 'end' || name === 'finalize'), false);
});

test('raw API command startAtMs/stopAtMs epochs reach the sole adapter and native capture without handler aliases', async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  const epoch = 1796324400000;
  // Shape read directly from API command(s, extra), not a guessed top-level startAt.
  // Synthetic IDs/local-test limits; this is NOT a production capacity profile.
  const rawStart = { sessionId: f.controller.snapshot.sessionId, recordingId: f.controller.snapshot.sessionId, state: 'scheduled', version: 2,
    serverTimeMs: epoch + f.clock, startAtMs: epoch + f.clock + 3000,
    limits: { maxChunkBytes: 8388608, maxSessionBytes: 134217728, maxChunks: 2048,
      maxDurationMs: 3600000, heartbeatMs: 15000, uploadWindowMs: 86400000, startDelayMs: 3000, finalizationGraceMs: 600000 },
    replacesId: null, reservedSlot: 'session1', cameras: [{ deviceId: f.controller.snapshot.deviceId, role: 'front', ready: true }] };
  assert.equal(Object.hasOwn(rawStart, 'startAt'), false);
  const normalized = normalizeWorkoutRecordingResponse(rawStart);
  assert.equal(normalized.startAtMs, rawStart.startAtMs); assert.equal(normalized.maxDurationMs, 3600000);
  f.api.start = async (...args) => { f.calls.push(['start', ...args]); return rawStart; };
  assert.equal(await f.controller.startPlaylist(playlist), true);
  assert.equal(f.controller.snapshot.scheduledStartMs, rawStart.startAtMs);
  f.advance(2999); assert.equal(f.media.starts, 0);
  f.advance(1); assert.equal(f.media.starts, 1); assert.equal(f.controller.snapshot.actualStartMs, rawStart.startAtMs);
  f.advance(500);
  const rawEnd = { ...rawStart, state: 'ended', version: 3, serverTimeMs: epoch + f.clock,
    stopAtMs: epoch + f.clock - 50, reason: 'early_end' };
  assert.equal(normalizeWorkoutRecordingResponse(rawEnd).state, 'ended');
  assert.equal(normalizeWorkoutRecordingResponse(rawEnd).startAtMs, rawStart.startAtMs);
  f.api.heartbeat = async () => rawEnd; await f.controller.poll(); await tick();
  const final = f.calls.find((call) => call[0] === 'finalize')[3];
  assert.equal(final.scheduledStartMs, rawStart.startAtMs); assert.equal(final.actualStartMs, rawStart.startAtMs);
  assert.equal(final.actualEndMs, epoch + f.clock); assert.equal(final.elapsedMs, 500);
  assert.notEqual(final.actualEndMs, rawEnd.stopAtMs, 'server session marker must NOT backdate this view native stop');
  assert.equal(f.calls.some((call) => call[0] === 'end'), false, 'already ended raw command needs no duplicate end');
  assert.equal(f.controller.snapshot.state, 'saved'); f.controller.dispose();
});

test('startClock copies the player freeze and survives lower RTT polls and returned-object mutation', async () => {
  const f = fixture();
  assert.equal(f.controller.snapshot.startClock, null);
  assert.equal(await f.controller.startPlaylist(playlist), true);
  const accepted = f.controller.snapshot;
  const expected = { hitStartLocalMs: accepted.scheduledStartMs - accepted.offsetMs,
    scheduledStartMs: accepted.scheduledStartMs, offsetMs: accepted.offsetMs, uncertaintyMs: accepted.uncertaintyMs };
  assert.deepEqual(accepted.startClock, expected);
  assert.notEqual(f.controller.snapshot.startClock, accepted.startClock);
  for (const key of Object.keys(accepted.startClock)) accepted.startClock[key] = -1;
  assert.deepEqual(f.controller.snapshot.startClock, expected);
  f.api.heartbeat = async () => f.response({ state: 'scheduled', version: 10,
    startAtMs: expected.scheduledStartMs, serverTimeMs: f.clock + 20000 });
  await f.controller.poll();
  assert.equal(f.controller.snapshot.offsetMs, 20000);
  assert.equal(f.controller.snapshot.uncertaintyMs, 0);
  assert.notEqual(expected.uncertaintyMs, 0, 'later poll really improved RTT');
  assert.deepEqual(f.controller.snapshot.startClock, expected);
  f.states.at(-1).startClock.hitStartLocalMs = -1;
  assert.deepEqual(f.controller.snapshot.startClock, expected, 'onState also receives a copy');
  f.advance(200);
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const hit = scoredJudgement(f.clock);
  f.controller.observeGameplay(gameplayPublication(f.clock, [hit]));
  const elapsed = f.clock - expected.hitStartLocalMs;
  await f.controller.endPlaylist();
  const body = f.calls.find((call) => call[0] === 'end')[2];
  assert.deepEqual(body.scoredHitTimesMs, [elapsed]);
  assert.equal(body.elapsedMs, elapsed);
  assert.deepEqual(f.controller.snapshot.startClock, expected);
  f.controller.dispose();
});

for (const cameraMode of ['front-only', 'side-only']) {
  test(`${cameraMode} remote capture never invents a player startClock`, async () => {
    const f = fixture();
    assert.equal(await f.controller.enableCamera({ userGesture: true, cameraMode }), true);
    assert.equal(f.controller.snapshot.startClock, null);
    f.api.heartbeat = async () => f.response({ state: 'scheduled', version: 10, startAtMs: f.clock + 10100 });
    await f.controller.poll(); f.advance(200);
    assert.equal(f.media.starts, 1);
    assert.equal(f.controller.snapshot.startClock, null);
    assert.equal(await f.controller.startPlaylist(playlist), false);
    assert.equal(f.controller.snapshot.startClock, null);
    f.controller.dispose();
  });
}

test('private hit metadata uses one scoring-commit clock, exact sorted dedup, and no camera offset subtraction', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  f.controller.observeGameplay(gameplayPublication(f.clock)); // Immediate subscription baseline.
  f.advance(25);
  const firstCommit = f.clock, first = scoredJudgement(f.clock - 100);
  f.controller.observeGameplay(gameplayPublication(firstCommit, [first]));
  f.advance(25);
  const secondCommit = f.clock;
  const second = scoredJudgement(null, { eventId: 'event-2', tier: 'good' });
  f.controller.observeGameplay(gameplayPublication(secondCommit, [first, second,
    scoredJudgement(0, { eventId: 'event-3' })])); // Same-frame scores dedup exact timestamp.
  assert.equal(Object.hasOwn(f.controller.snapshot, 'scoredHitTimesMs'), false);
  f.advance(100);
  const elapsed = f.clock - anchor;
  await f.controller.endPlaylist();
  const body = f.calls.find((call) => call[0] === 'end')[2];
  assert.deepEqual(body.scoredHitTimesMs, [firstCommit - anchor, secondCommit - anchor]);
  assert.equal(body.elapsedMs, elapsed);
  assert.ok(body.scoredHitTimesMs[0] > 0, 'session start, not later camera actualStart, is the origin');
  assert.equal(Object.hasOwn(f.calls.find((call) => call[0] === 'finalize')[3], 'scoredHitTimesMs'), false);
  f.controller.dispose();
});

test('actual score-counter predicate includes Almost with null evidence and excludes non-scoring misses, ignored, shadows, Visual Test', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const almost = scoredJudgement(null, { result: 'miss', tier: 'almost', diagnostics: ['near_timing'] });
  f.controller.observeGameplay(gameplayPublication(f.clock, [almost,
    scoredJudgement(f.clock, { result: 'miss', tier: 'miss' }),
    scoredJudgement(f.clock, { result: 'ignored', tier: 'ignored' }),
    scoredJudgement(f.clock, { shadow: true }), scoredJudgement(f.clock, { sessionPurpose: 'visual_test' })
  ]));
  const commitTime = f.clock - anchor;
  assert.equal(almost.evidenceTimestampMs, null, 'no fabricated physical sample');
  f.advance(100);
  const visual = gameplayPublication(f.clock, [scoredJudgement(f.clock)]);
  visual.session.purpose = 'visual_test'; f.controller.observeGameplay(visual);
  await f.controller.endPlaylist();
  assert.deepEqual(f.calls.find((call) => call[0] === 'end')[2].scoredHitTimesMs, [commitTime]);
  f.controller.dispose();
});

test('pause duration remains in session wall time; later better RTT cannot move hit or end clock anchor', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const first = scoredJudgement(f.clock);
  f.controller.observeGameplay(gameplayPublication(f.clock, [first]));
  f.api.heartbeat = async () => f.response({ state: 'paused', version: 10, serverTimeMs: f.clock + 20000 });
  await f.controller.setPaused(true); // zero RTT improves estimate by 10 seconds; metadata must not jump.
  assert.equal(f.controller.snapshot.offsetMs, 20000);
  f.advance(2000);
  f.api.heartbeat = async () => f.response({ state: 'recording', version: 11, serverTimeMs: f.clock + 20000 });
  await f.controller.setPaused(false);
  const second = scoredJudgement(f.clock, { eventId: 'event-2' });
  f.controller.observeGameplay(gameplayPublication(f.clock, [first, second]));
  const elapsed = f.clock - anchor;
  await f.controller.endPlaylist();
  const body = f.calls.find((call) => call[0] === 'end')[2];
  assert.deepEqual(body.scoredHitTimesMs, [first.evidenceTimestampMs - anchor, second.evidenceTimestampMs - anchor]);
  assert.equal(body.elapsedMs, elapsed);
  assert.equal(body.scoredHitTimesMs[1] - body.scoredHitTimesMs[0], 2000);
  f.controller.dispose();
});

test('accepted shared clock also keeps camera start and lateness guard stable before native start', async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true }); await f.controller.startPlaylist(playlist);
  const accepted = f.controller.snapshot, untilStart = accepted.scheduledStartMs - accepted.offsetMs - f.clock;
  f.api.heartbeat = async () => f.response({ state: 'scheduled', version: 3,
    startAtMs: accepted.scheduledStartMs, serverTimeMs: f.clock + 20000 });
  await f.controller.poll(); assert.equal(f.controller.snapshot.offsetMs, 20000);
  f.advance(untilStart - 1); assert.equal(f.media.starts, 0);
  f.advance(1); assert.equal(f.media.starts, 1); assert.equal(f.controller.snapshot.actualStartMs, accepted.scheduledStartMs);
  f.advance(100); assert.equal(await f.controller.endPlaylist(), true);
  const final = f.calls.find((call) => call[0] === 'finalize')[3];
  assert.equal(final.clockOffsetMs, accepted.offsetMs); assert.equal(final.actualEndMs - final.actualStartMs, 100);
  f.controller.dispose();
});

test('finalize maps actual native events into one frozen server epoch, not player markers or upload time', async () => {
  const f = fixture(); await recording(f);
  const localStart = f.clock, actualStart = f.controller.snapshot.actualStartMs;
  const scheduledLocal = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  const initialUncertainty = f.controller.snapshot.uncertaintyMs;
  f.controller.observeGameplay(gameplayPublication(f.clock));
  f.media.deferTransitions = true;
  const heartbeat = (state, version) => {
    f.api.heartbeat = async (...args) => { f.calls.push(['heartbeat', ...args]);
      return f.response({ state, version, serverTimeMs: f.clock + 20000 }); };
  };
  const pauseRequested = f.clock;
  heartbeat('paused', 3); await f.controller.poll();
  assert.equal(f.controller.snapshot.offsetMs, 20000, 'later lower RTT estimate really changed');
  f.advance(100); const nativePause = pauseRequested + 40; f.media.native('pause', nativePause);
  const hitFrame = nativePause + 10;
  f.controller.observeGameplay(gameplayPublication(hitFrame, [scoredJudgement(null, { result: 'miss', tier: 'almost' })]));
  f.advance(100); const resumeRequested = f.clock;
  heartbeat('recording', 4); await f.controller.poll();
  f.advance(100); const nativeResume = resumeRequested + 70; f.media.native('resume', nativeResume);
  f.advance(50); const secondRequest = f.clock;
  heartbeat('paused', 5); await f.controller.poll();
  f.advance(20); const secondNativePause = secondRequest + 10; f.media.native('pause', secondNativePause);
  let releaseUpload;
  f.api.uploadChunk = async (...args) => { f.calls.push(['uploadChunk', ...args]); await new Promise((resolve) => { releaseUpload = resolve; }); };
  f.media.deferStop = true;
  const stopRequested = f.clock, ending = f.controller.endPlaylist();
  assert.equal(f.media.stops, 1);
  f.advance(100); const nativeStop = stopRequested + 25; f.media.native('stop', nativeStop); await tick();
  assert.equal(f.calls.some((call) => call[0] === 'finalize'), false);
  f.advance(5000); releaseUpload(); assert.equal(await ending, true);
  const final = f.calls.find((call) => call[0] === 'finalize')[3];
  assert.equal(final.actualStartMs, actualStart);
  assert.equal(final.clockOffsetMs, 10000); assert.equal(final.clockUncertaintyMs, initialUncertainty);
  assert.equal(final.actualEndMs, nativeStop + 10000); assert.equal(final.elapsedMs, nativeStop - localStart);
  assert.deepEqual(final.pauses, [
    { startMs: nativePause + 10000, endMs: nativeResume + 10000 },
    { startMs: secondNativePause + 10000, endMs: final.actualEndMs }
  ]);
  assert.equal(Object.hasOwn(final, 'startedAtMs'), false, 'internal monotonic origin is NOT a new HTTP field');
  const end = f.calls.find((call) => call[0] === 'end')[2];
  assert.equal(end.elapsedMs, stopRequested - scheduledLocal);
  assert.deepEqual(end.scoredHitTimesMs, [hitFrame - scheduledLocal], 'score commits remain wall time even inside actual encoder pause');
  f.controller.dispose();
});

test('finalize distinguishes continuous and unsupported native pause [] from legacy unknown absence', async () => {
  for (const mode of ['continuous', 'unsupported', 'request-only', 'legacy']) {
    const f = fixture(mode === 'legacy' ? { finalizeMetadata: ({ pauses, ...metadata }) => metadata } : {});
    await recording(f);
    if (mode === 'unsupported') { f.media.pause = undefined; f.media.resume = undefined; }
    if (mode === 'request-only') f.media.deferTransitions = true;
    if (mode !== 'continuous') {
      f.advance(100); f.api.heartbeat = async () => f.response({ state: 'paused', version: 3 });
      await f.controller.poll();
      assert.equal(f.controller.snapshot.pauseSupported, mode !== 'unsupported');
      if (mode === 'unsupported') assert.equal(f.controller.snapshot.recordingState, 'recording');
      f.advance(100); f.api.heartbeat = async () => f.response({ state: 'recording', version: 4 });
      await f.controller.poll(); assert.equal(f.controller.snapshot.state, 'recording');
    }
    f.advance(100); assert.equal(await f.controller.endPlaylist(), true);
    const final = f.calls.find((call) => call[0] === 'finalize')[3];
    if (mode === 'legacy') assert.equal(Object.hasOwn(final, 'pauses'), false);
    else assert.deepEqual(final.pauses, [], mode);
    assert.equal(f.controller.snapshot.state, 'saved'); f.controller.dispose();
  }
});

test('retained judgement identities survive chart generation changes, new run with reused event ID is a new score', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const first = scoredJudgement(f.clock);
  f.controller.observeGameplay(gameplayPublication(f.clock, [first]));
  f.advance(100);
  const second = scoredJudgement(f.clock, { eventId: 'event-2' });
  f.controller.observeGameplay(gameplayPublication(f.clock, [first, second], { generation: 2 }));
  f.controller.observeGameplay(gameplayPublication(f.clock, [first, second], { generation: 2 }));
  f.advance(100);
  const replay = scoredJudgement(f.clock); // configure/start clears array, but coordinator sessionId and authored ID repeat.
  f.controller.observeGameplay(gameplayPublication(f.clock, [replay], { generation: 3 }));
  f.advance(100);
  const otherService = gameplayPublication(f.clock);
  otherService.session.sessionId = 'next-coordinator'; f.controller.observeGameplay(otherService);
  f.advance(100);
  otherService.session.timestampMs = f.clock; otherService.judgements = [scoredJudgement(f.clock)];
  f.controller.observeGameplay(otherService);
  const lastHitMs = f.clock;
  await f.controller.endPlaylist();
  assert.deepEqual(f.calls.find((call) => call[0] === 'end')[2].scoredHitTimesMs,
    [first.evidenceTimestampMs, second.evidenceTimestampMs, replay.evidenceTimestampMs, lastHitMs].map((time) => time - anchor));
  f.controller.dispose();
});

test('end distinguishes unavailable hit stream from known no scores and keeps prestart metadata absent', async () => {
  for (const mode of ['unavailable', 'no-scores', 'history-baseline', 'prestart']) {
    const f = fixture(); await f.controller.startPlaylist(playlist);
    const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
    if (mode !== 'prestart') f.advance(200);
    if (mode === 'no-scores') f.controller.observeGameplay(gameplayPublication(f.clock));
    if (mode === 'history-baseline') f.controller.observeGameplay(gameplayPublication(f.clock, [scoredJudgement(null)]));
    if (mode === 'prestart') f.controller.observeGameplay(gameplayPublication(anchor - 1, [scoredJudgement(anchor - 1)]));
    await f.controller.endPlaylist();
    const body = f.calls.find((call) => call[0] === 'end')[2];
    assert.equal(Object.hasOwn(body, 'scoredHitTimesMs'), mode === 'no-scores');
    if (mode === 'no-scores') assert.deepEqual(body.scoredHitTimesMs, []);
    assert.equal(Object.hasOwn(body, 'elapsedMs'), mode !== 'prestart');
    f.controller.dispose();
  }
});

test('late first subscription baselines unknown historical scores, then timestamps only new synchronous commits', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  const historical = scoredJudgement(null, { result: 'miss', tier: 'almost' });
  f.controller.observeGameplay(gameplayPublication(f.clock, [historical]));
  f.advance(200);
  const commitTime = f.clock;
  const fresh = scoredJudgement(null, { result: 'miss', tier: 'almost', eventId: 'new-actual-score' });
  f.controller.observeGameplay(gameplayPublication(commitTime, [historical, fresh]));
  f.advance(100);
  f.controller.observeGameplay(gameplayPublication(f.clock, [historical, fresh], { generation: 2 }));
  const replacement = gameplayPublication(f.clock, [scoredJudgement(null)]);
  replacement.session.sessionId = 'replacement-source'; f.controller.observeGameplay(replacement);
  // Unknown replacement history must neither invent a timestamp nor erase an already timed commit.
  await f.controller.endPlaylist();
  assert.deepEqual(f.calls.find((call) => call[0] === 'end')[2].scoredHitTimesMs, [commitTime - anchor]);
  f.controller.dispose();
});

test('prestart baseline cannot import retained earlier scores into a later commit frame', async () => {
  const f = fixture(); await f.controller.startPlaylist(playlist);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  const old = scoredJudgement(anchor - 10);
  f.controller.observeGameplay(gameplayPublication(anchor - 10, [old]));
  f.advance(200);
  const fresh = scoredJudgement(null, { result: 'miss', tier: 'almost', eventId: 'new-event' });
  const commitTime = f.clock;
  f.controller.observeGameplay(gameplayPublication(commitTime, [old, fresh]));
  await f.controller.endPlaylist();
  assert.deepEqual(f.calls.find((call) => call[0] === 'end')[2].scoredHitTimesMs, [commitTime - anchor]);
  f.controller.dispose();
});

test('failed winning capture retains prior scored hits for one end only without finalize or new hits', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const first = scoredJudgement(f.clock); f.controller.observeGameplay(gameplayPublication(f.clock, [first]));
  f.media.dispatchEvent(new Event('error')); await tick();
  f.advance(500);
  f.controller.observeGameplay(gameplayPublication(f.clock, [scoredJudgement(f.clock)]));
  const ending = f.controller.endPlaylist({ partial: true });
  assert.equal(f.controller.endPlaylist(), ending); assert.equal(await ending, true);
  const ends = f.calls.filter((call) => call[0] === 'end'); assert.equal(ends.length, 1);
  assert.equal(ends[0][2].reason, 'camera_failure');
  assert.deepEqual(ends[0][2].scoredHitTimesMs, [first.evidenceTimestampMs - anchor]);
  assert.equal(f.calls.some((call) => call[0] === 'finalize'), false);
  f.controller.dispose();
});

test('stale account or disposed source cannot publish private end hit metadata', async () => {
  for (const ending of ['account', 'dispose']) {
    const f = fixture(); await recording(f);
    f.controller.observeGameplay(gameplayPublication(f.clock, [scoredJudgement(f.clock)]));
    if (ending === 'account') f.account({ id: 'other', signedIn: true, pro: true }); else f.controller.dispose();
    f.controller.observeGameplay(gameplayPublication(f.clock, [scoredJudgement(f.clock)]));
    await f.controller.endPlaylist();
    assert.equal(f.calls.some((call) => call[0] === 'end'), false); f.controller.dispose();
  }
});

test('scheduled duration bound consumes actual API limit and never exceeds approved 59:30 stop', async () => {
  for (const advertised of [500, 7200000]) {
    const f = fixture();
    f.api.start = async () => f.command('start', { state: 'scheduled', version: 2,
      startAtMs: f.clock + 10000 + 100, limits: { maxDurationMs: advertised } });
    await recording(f);
    const durationTimer = [...f.timers.values()].find((timer) => timer.due > f.clock);
    const scheduledLocal = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
    assert.equal(durationTimer.due - scheduledLocal, Math.min(advertised, 3570000));
    f.controller.dispose();
  }
});

test('winning camera stops at shared 59:30 deadline before end RTT and finalizes only after authoritative end', async () => {
  const f = fixture(); await recording(f);
  const anchor = f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs;
  f.controller.observeGameplay(gameplayPublication(f.clock));
  const hitCommit = f.clock;
  f.controller.observeGameplay(gameplayPublication(hitCommit, [scoredJudgement(null, { result: 'miss', tier: 'almost' })]));
  let releaseEnd;
  f.api.end = (...args) => { f.calls.push(['end', ...args]); return new Promise((resolve) => { releaseEnd = resolve; }); };
  f.advance(f.controller.snapshot.recordingLimitRemainingMs - 1);
  assert.equal(f.media.stops, 0); f.advance(1);
  assert.equal(f.media.stops, 1, 'local native stop cannot await remote end RTT');
  assert.equal(f.controller.snapshot.state, 'saving'); assert.equal(f.controller.snapshot.recordingLimitReached, true);
  await tick();
  assert.equal(f.calls.some((call) => call[0] === 'finalize'), false, 'server requires ended session before finalize');
  await f.controller.poll();
  const heartbeat = f.calls.filter((call) => call[0] === 'heartbeat').at(-1)[3];
  assert.equal(heartbeat.ready, false); assert.equal(Object.hasOwn(heartbeat, 'paused'), false);
  const end = f.calls.find((call) => call[0] === 'end')[2];
  assert.equal(end.reason, 'early_end'); assert.equal(end.elapsedMs, 3570000);
  assert.deepEqual(end.scoredHitTimesMs, [hitCommit - anchor]);
  releaseEnd(f.response({ state: 'ended', version: 10 })); await tick();
  assert.equal(await f.controller.endPlaylist(), true); assert.equal(f.controller.snapshot.state, 'saved');
  assert.equal(f.calls.filter((call) => call[0] === 'end').length, 1);
  const final = f.calls.find((call) => call[0] === 'finalize')[3];
  assert.equal(final.actualEndMs - f.controller.snapshot.scheduledStartMs, 3570000);
  assert.equal(final.reason, 'duration_limit'); assert.equal(final.partial, true);
  f.controller.dispose();
});

test('camera-less winning player sends one metadata end at 59:30 with no camera permission', async () => {
  const f = fixture(); await f.controller.startPlaylist(playlist);
  f.controller.observeGameplay(gameplayPublication(f.clock)); // Prestart baseline.
  f.advance(f.controller.snapshot.recordingLimitRemainingMs - 1);
  assert.equal(f.calls.some((call) => call[0] === 'end'), false);
  f.advance(1); await tick();
  assert.equal(f.controller.snapshot.state, 'ended'); assert.equal(f.controller.snapshot.recordingLimitReached, true);
  assert.equal(f.permissions, 0); assert.equal(f.media, undefined);
  const ends = f.calls.filter((call) => call[0] === 'end'); assert.equal(ends.length, 1);
  assert.equal(ends[0][2].elapsedMs, 3570000); assert.equal(ends[0][2].reason, 'early_end');
  assert.equal(await f.controller.endPlaylist(), true); assert.equal(f.calls.filter((call) => call[0] === 'end').length, 1);
  f.controller.dispose();
});

test('paired camera stops independently at shared cap, keeps saving lease, never issues player end', async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  const scheduled = f.clock + 10000 + 100;
  f.api.heartbeat = async (...args) => { f.calls.push(['heartbeat', ...args]); return f.response({ state: 'scheduled', version: 2, startAtMs: scheduled }); };
  await f.controller.poll(); f.advance(100);
  assert.equal(f.media.starts, 1);
  f.advance(f.controller.snapshot.recordingLimitRemainingMs);
  assert.equal(f.media.stops, 1); await tick();
  assert.equal(f.calls.some((call) => call[0] === 'end'), false);
  assert.equal(f.calls.some((call) => call[0] === 'finalize'), false);
  assert.equal(f.controller.snapshot.state, 'saving');
  f.api.heartbeat = async (...args) => { f.calls.push(['heartbeat', ...args]); return f.response({ state: 'ended', version: 3 }); };
  await f.controller.poll(); await tick();
  assert.equal(f.calls.filter((call) => call[0] === 'finalize').length, 1);
  assert.equal(f.calls.some((call) => call[0] === 'end'), false);
  assert.equal(f.controller.snapshot.state, 'saved'); assert.equal(f.media.starts, 1); assert.equal(f.media.stops, 1);
  f.controller.dispose();
});

test('paired cap cannot retain an unconfirmed session beyond approved 60:00 plus15s window', async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  const scheduled = f.clock + 10000 + 100;
  f.api.heartbeat = async () => f.response({ state: 'scheduled', version: 2, startAtMs: scheduled });
  await f.controller.poll(); f.advance(100);
  f.advance(f.controller.snapshot.recordingLimitRemainingMs); await tick();
  assert.equal(f.controller.snapshot.state, 'saving');
  f.advance(45000); await tick();
  assert.equal(f.controller.snapshot.state, 'failed'); assert.equal(f.media.stops, 1);
  assert.equal(f.calls.some((call) => call[0] === 'end' || call[0] === 'finalize'), false);
  assert.equal(f.stream.tracks[0].stops, 1); f.controller.dispose();
});

test('cap preserves failed winning end duty but never stale account or disposed authority', async () => {
  for (const mode of ['failed', 'account', 'disposed']) {
    const f = fixture(); await recording(f);
    const untilCap = f.controller.snapshot.recordingLimitRemainingMs;
    if (mode === 'failed') { f.media.dispatchEvent(new Event('error')); await tick(); }
    else if (mode === 'account') f.account({ id: 'other-athlete', signedIn: true, pro: true });
    else f.controller.dispose();
    const before = f.controller.snapshot;
    f.advance(untilCap); await tick();
    const ends = f.calls.filter((call) => call[0] === 'end');
    assert.equal(ends.length, mode === 'failed' ? 1 : 0);
    if (mode === 'failed') {
      assert.equal(ends[0][2].reason, 'camera_failure'); assert.equal(ends[0][2].elapsedMs, 3570000);
      assert.deepEqual(f.controller.snapshot, before);
      assert.equal(await f.controller.endPlaylist(), true); assert.equal(f.calls.filter((call) => call[0] === 'end').length, 1);
    }
    assert.equal(f.calls.some((call) => call[0] === 'finalize'), false);
    assert.equal(f.media.starts, 1); f.controller.dispose();
  }
});

test("full playlist filter excludes visual tests and single-song play before API or permission", async () => {
  const f = fixture();
  for (const input of [{ ...playlist, purpose: "visual_test" }, { ...playlist, fullPlaylist: false },
    { ...playlist, queue: [] }, { ...playlist, playlistId: null }, undefined]) {
    assert.equal(isRecordablePlaylist(input), false);
    assert.equal(await f.controller.startPlaylist(input), false);
  }
  assert.equal(isRecordablePlaylist({ ...playlist, queue: ["only-song-in-full-playlist"] }), true);
  assert.equal(await f.controller.enableCamera({ userGesture: false }), false);
  assert.equal(f.permissions, 0); assert.equal(f.calls.length, 0);
  f.controller.dispose();
});

test("actual signed-in Pro guard blocks camera/API; no inferred URL entitlement", async () => {
  for (const account of [null, { id: "a", signedIn: false, pro: true }, { id: "a", signedIn: true, pro: false }]) {
    const f = fixture(); f.account(account);
    assert.equal(await f.controller.enableCamera({ userGesture: true }), false);
    assert.equal(await f.controller.startPlaylist(playlist), false);
    assert.equal(f.calls.length, 0); assert.equal(f.permissions, 0);
    assert.equal(f.controller.snapshot.error, "account_required");
    f.controller.dispose();
  }
});

test("optional owner-selected comparison context travels only on the existing start request", async () => {
  for (const comparisonContext of [undefined, { setupId: 'owned-prior-setup', mode: 'vr' }]) {
    const f = fixture();
    assert.equal(await f.controller.startPlaylist({ ...playlist, ...(comparisonContext ? { comparisonContext } : {}) }), true);
    const call = f.calls.find((item) => item[0] === 'start');
    assert.equal(Object.hasOwn(call[2], 'comparisonContext'), Boolean(comparisonContext));
    if (comparisonContext) assert.deepEqual(call[2].comparisonContext, comparisonContext);
    assert.equal(call[2].deviceId, 'camera-a');
    f.controller.dispose();
  }
});

test("permission precedes registration; same borrowed webcam survives sign-out", async () => {
  const external = new Stream(); const f = fixture();
  await f.controller.enableCamera({ userGesture: true, stream: external, cameraMode: "side-only" });
  assert.equal(f.permissions, 0);
  assert.equal(f.calls[1][2].role, "side");
  assert.equal(f.media.starts, 0);
  f.controller.signOut();
  assert.equal(external.tracks[0].stops, 0);
  assert.equal(f.controller.snapshot.state, "disposed");
  const owned = fixture(); await owned.controller.enableCamera({ userGesture: true }); owned.controller.signOut();
  assert.equal(owned.stream.tracks[0].stops, 1);
});

test("camera permission denial never registers a session/device", async () => {
  const f = fixture({ createRecorder: () => ({ state: "idle", done: new Promise(() => {}),
    arm: async () => { throw new Error("denied"); }, dispose() {} }) });
  assert.equal(await f.controller.enableCamera({ userGesture: true }), false);
  assert.equal(f.calls.length, 0);
  assert.equal(f.controller.snapshot.error, "camera_enable_failed");
  f.controller.dispose();
});

test("lowest RTT midpoint determines offset and scheduled start uses monotonic clock", async () => {
  const f = fixture();
  await f.controller.enableCamera({ userGesture: true });
  assert.equal(f.controller.snapshot.offsetMs, 10000);
  assert.equal(f.controller.snapshot.uncertaintyMs, 10);
  await f.controller.poll();
  assert.equal(f.controller.snapshot.uncertaintyMs, 5);
  f.latencies.heartbeat = 200;
  await f.controller.poll();
  assert.equal(f.controller.snapshot.uncertaintyMs, 5);
  await f.controller.startPlaylist(playlist);
  const remaining = f.controller.snapshot.scheduledStartMs - (f.clock + 10000);
  f.advance(remaining - 1); assert.equal(f.media.starts, 0);
  f.advance(1); assert.equal(f.media.starts, 1);
  assert.equal(f.controller.snapshot.actualStartMs, f.controller.snapshot.scheduledStartMs);
  await f.controller.endPlaylist(); f.controller.dispose();
});

test("duplicate/old commands do not restart; pause/resume and whole-playlist early end run once", async () => {
  const f = fixture(); await recording(f);
  const version = f.controller.snapshot.version;
  f.api.heartbeat = async () => f.response({ state: "scheduled", version, startAtMs: f.clock + 20000 });
  await f.controller.poll(); f.advance(1000);
  assert.equal(f.media.starts, 1);
  f.api.heartbeat = async () => f.response({ state: "paused", version: version + 1 });
  await f.controller.poll(); assert.equal(f.media.state, "paused");
  f.advance(200);
  f.api.heartbeat = async () => f.response({ state: "recording", version: version + 2 });
  await f.controller.poll(); assert.equal(f.media.state, "recording");
  // Song changes are not input to this module and cannot stop continuous footage.
  f.media.chunk("song-a"); f.media.chunk("gap-and-song-b");
  const first = f.controller.endPlaylist({ partial: true, reason: "early_end" });
  assert.equal(f.controller.endPlaylist({ partial: false }), first);
  assert.equal(await first, true);
  assert.equal(f.media.stops, 1);
  assert.equal(f.calls.filter((call) => call[0] === "end").length, 1);
  const final = f.calls.find((call) => call[0] === "finalize")[3];
  assert.equal(final.partial, true); assert.equal(final.reason, "early_end");
  assert.equal(final.pauses.length, 1);
  assert.equal(final.chunks.length, 3);
  assert.equal(f.controller.snapshot.state, "saved");
  assert.equal(await f.controller.startPlaylist(playlist), false);
  f.controller.dispose();
});

test("declaration -> no-auth PUT transport -> ordered manifest, final fragment drains first", async () => {
  const gate = deferred(); const f = fixture(); await recording(f);
  let puts = 0;
  f.api.uploadChunk = async (url, blob, options) => {
    f.calls.push(["put-begin", await blob.text(), options]); puts++;
    if (puts === 1) await gate.promise;
    f.calls.push(["put-done"]);
  };
  f.media.chunk("first"); await tick();
  const ending = f.controller.endPlaylist(); await tick();
  assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
  gate.resolve(); await ending;
  const transport = f.calls.filter((call) => ["declareChunk", "put-begin", "put-done", "finalize"].includes(call[0]));
  assert.deepEqual(transport.map((call) => call[0]), ["declareChunk", "put-begin", "put-done", "declareChunk", "put-begin", "put-done", "finalize"]);
  assert.equal(transport[1][2].signal instanceof AbortSignal, true);
  assert.deepEqual(Object.keys(transport[1][2]).sort(), ["contentType", "signal"]);
  assert.deepEqual(transport.at(-1)[3].chunks.map((chunk) => chunk.objectRef), ["part-0", "part-1"]);
  f.controller.dispose();
});

test("saving camera refreshes lease while held tail drains without paused or command resurrection", async () => {
  const f = fixture(); await recording(f);
  await f.controller.poll(); // Genuine start acknowledgment.
  await f.controller.setPaused(true);
  const tail = deferred();
  f.api.uploadChunk = async (...args) => { f.calls.push(["held-put", ...args]); await tail.promise; };
  const ending = f.controller.endPlaylist({ partial: true }); await tick();
  assert.equal(f.controller.snapshot.state, "saving");
  f.api.heartbeat = async (...args) => {
    f.calls.push(["drain-heartbeat", ...args]);
    return f.response({ state: "scheduled", version: 99, startAtMs: f.clock + 10000 });
  };
  for (let i = 0; i < 3; i++) {
    f.advance(1000); await f.controller.poll();
    assert.equal(f.controller.snapshot.state, "saving");
    assert.equal(f.media.starts, 1);
    assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
  }
  const beats = f.calls.filter((call) => call[0] === "drain-heartbeat");
  assert.equal(beats.length, 3);
  for (const call of beats) {
    assert.equal(call[1], "session-a"); assert.equal(call[2], "camera-a");
    assert.equal(call[3].ready, false); // Actual backend refreshes seenAt regardless of ready.
    assert.equal(call[3].recordingState, "stopping");
    assert.equal(Object.hasOwn(call[3], "paused"), false);
  }
  tail.resolve(); assert.equal(await ending, true);
  assert.equal(f.controller.snapshot.state, "saved");
  assert.equal(f.calls.filter((call) => call[0] === "finalize").length, 1);
  assert.equal(f.calls.filter((call) => call[0] === "end").length, 1);
  assert.equal(f.media.stops, 1);
  await f.controller.poll();
  assert.equal(f.calls.filter((call) => call[0] === "drain-heartbeat").length, 3);
  f.controller.dispose();
});

test("saving polls reject stale identity, dispose and heartbeat failure without finalizing or restarting", async () => {
  for (const guard of ["account", "dispose", "heartbeat"]) {
    const f = fixture(); await recording(f);
    const tail = deferred(), response = deferred();
    f.api.uploadChunk = async () => tail.promise;
    const ending = f.controller.endPlaylist(); await tick();
    let beats = 0;
    f.api.heartbeat = async () => { beats++; if (guard === "heartbeat") throw new Error("network"); return response.promise; };
    const polling = f.controller.poll();
    if (guard === "account") f.account({ id: "other", signedIn: true, pro: true });
    if (guard === "dispose") f.controller.dispose();
    response.resolve(f.response({ state: "recording", version: 100, startAtMs: f.clock + 10000 }));
    await polling;
    // A second poll detects changed account before any further authenticated call.
    await f.controller.poll();
    tail.resolve(); await ending; await tick();
    assert.equal(beats, 1);
    assert.equal(f.controller.snapshot.state, guard === "dispose" ? "disposed" : "failed");
    assert.equal(f.media.starts, 1);
    assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
    f.controller.dispose();
  }
});

test("poll requests coalesce and post-signout responses cannot change state or start", async () => {
  const gate = deferred(); const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  let calls = 0, signal;
  f.api.heartbeat = async (id, device, body, options) => { calls++; signal = options.signal; return gate.promise; };
  const first = f.controller.poll(); const second = f.controller.poll();
  assert.equal(first, second); assert.equal(calls, 1);
  f.controller.signOut(); assert.equal(signal.aborted, true);
  gate.resolve(f.response({ state: "scheduled", version: 100, startAtMs: f.clock + 10000 }));
  await first; f.advance(1000);
  assert.equal(f.media.starts, 0); assert.equal(f.controller.snapshot.state, "disposed");
  assert.equal(f.timers.size, 0);
});

test("end latches before a pending start reply; no delayed start after end", async () => {
  const gate = deferred(); const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  f.api.start = async () => gate.promise;
  const starting = f.controller.startPlaylist(playlist);
  await tick();
  await f.controller.endPlaylist({ partial: true });
  gate.resolve(f.response({ state: "scheduled", version: 100, startAtMs: f.clock + 10000 }));
  assert.equal(await starting, false); f.advance(10000);
  assert.equal(f.media.starts, 0); assert.equal(f.media.stops, 0);
  assert.equal(f.controller.snapshot.partial, true);
  assert.equal(f.controller.snapshot.state, "ended"); f.controller.dispose();
});

test("remote ended command stops once and later polls cannot resurrect camera", async () => {
  const f = fixture(); await recording(f);
  f.api.heartbeat = async () => f.response({ state: "ended", version: 30, reason: "early_end" });
  await f.controller.poll(); await f.recorder.done;
  assert.equal(f.media.stops, 1); assert.equal(f.controller.snapshot.partial, true);
  f.api.heartbeat = async () => f.response({ state: "recording", version: 31, startAtMs: f.clock + 10000 });
  await f.controller.poll(); f.advance(10000);
  assert.equal(f.media.starts, 1); f.controller.dispose();
});

test("foreign-session and excessively late starts fail closed without throwing into game", async () => {
  for (const foreign of [true, false]) {
    const f = fixture(); await f.controller.enableCamera({ userGesture: true });
    f.api.heartbeat = async () => f.response({ sessionId: foreign ? "other" : "session-a",
      state: "recording", version: 20, startAtMs: f.clock + 10000 - 10000 });
    await f.controller.poll(); f.flushTimers();
    assert.equal(f.media.starts, 0); assert.equal(f.controller.snapshot.state, "failed");
    assert.equal(f.stream.tracks[0].stops, 1); f.controller.dispose();
  }
});

test("bounded manifest fails explicitly while duration stops through ordinary end", async () => {
  const f = fixture({ maxChunks: 1 }); await recording(f);
  f.media.chunk("first"); await tick();
  f.media.chunk("second"); await tick();
  assert.equal(f.controller.snapshot.state, "failed");
  assert.equal(f.calls.filter((call) => call[0] === "declareChunk").length, 1);
  assert.equal(f.calls.filter((call) => call[0] === "finalize").length, 0);
  f.controller.dispose();
  const duration = fixture({ maxDurationMs: 500 }); await recording(duration);
  duration.advance(duration.controller.snapshot.recordingLimitRemainingMs);
  assert.equal(duration.media.stops, 1);
  assert.equal(duration.controller.snapshot.recordingLimitReached, true);
  await tick();
  assert.equal(duration.controller.snapshot.error, null);
  assert.equal(duration.controller.snapshot.state, 'saved');
  assert.equal(duration.stream.tracks[0].stops, 1); duration.controller.dispose();
});

test("upload failure and account switch release capture without gameplay rejection", async () => {
  const f = fixture(); await recording(f);
  f.api.uploadChunk = async () => { throw new Error("network"); };
  f.media.chunk("bytes"); await tick();
  assert.equal(f.controller.snapshot.state, "failed");
  assert.equal(f.stream.tracks[0].stops, 1); f.controller.dispose();
  const switched = fixture(); await recording(switched);
  switched.account({ id: "other", signedIn: true, pro: true });
  await switched.controller.poll();
  assert.equal(switched.controller.snapshot.error, "account_required");
  assert.equal(switched.stream.tracks[0].stops, 1); switched.controller.dispose();
});

test("winning player still ends paired capture exactly once after local recorder, upload or heartbeat failure", async () => {
  for (const failure of ["encoder", "upload", "heartbeat"]) {
    const f = fixture(); await recording(f);
    if (failure === "encoder") f.media.dispatchEvent(new Event("error"));
    else if (failure === "upload") {
      f.api.uploadChunk = async () => { throw new Error("network"); };
      f.media.chunk("failed-upload");
    } else {
      f.api.heartbeat = async () => { throw new Error("network"); };
      await f.controller.poll();
    }
    await tick();
    assert.equal(f.controller.snapshot.state, "failed");
    const failed = f.controller.snapshot;
    const starts = f.media.starts;
    const elapsedMs = f.clock - (failed.scheduledStartMs - failed.offsetMs);
    const first = f.controller.endPlaylist({ partial: true });
    assert.equal(f.controller.endPlaylist(), first);
    assert.equal(await first, true);
    const ends = f.calls.filter((call) => call[0] === "end");
    assert.equal(ends.length, 1);
    assert.deepEqual(ends[0][2], { requestId: "synthetic-request", deviceId: "camera-a", reason: "camera_failure", elapsedMs });
    assert.equal(ends[0][1], "session-a");
    assert.equal(ends[0][3].signal instanceof AbortSignal, true);
    assert.deepEqual(f.controller.snapshot, failed);
    assert.equal(await f.controller.startPlaylist(playlist), false);
    await f.controller.poll(); f.advance(1000);
    assert.equal(f.media.starts, starts);
    assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
    f.controller.dispose();
  }
});

test("failed capture cannot end as a camera-only, switched account, signed-out or disposed participant", async () => {
  for (const guard of ["camera-only", "account", "signout", "dispose"]) {
    const f = fixture();
    if (guard === "camera-only") await f.controller.enableCamera({ userGesture: true });
    else await recording(f);
    f.media.dispatchEvent(new Event("error")); await tick();
    assert.equal(f.controller.snapshot.state, "failed");
    if (guard === "account") f.account({ id: "other", signedIn: true, pro: true });
    if (guard === "signout") f.controller.signOut();
    if (guard === "dispose") f.controller.dispose();
    const count = f.calls.length;
    assert.equal(await f.controller.endPlaylist({ partial: true }), false);
    assert.equal(f.calls.length, count);
    assert.equal(f.calls.some((call) => call[0] === "end" || call[0] === "finalize"), false);
    f.controller.dispose();
  }
});

test("failed player end retains original failure on rejected or stale response without retry", async () => {
  for (const result of ["reject", "account", "dispose"]) {
    const f = fixture(); await recording(f);
    f.media.dispatchEvent(new Event("error")); await tick();
    const error = f.controller.snapshot.error;
    const gate = deferred();
    f.api.end = async (...args) => { f.calls.push(["end", ...args]);
      if (result === "reject") throw new Error("network");
      return gate.promise;
    };
    const ending = f.controller.endPlaylist({ partial: true });
    if (result === "account") f.account({ id: "other", signedIn: true, pro: true });
    if (result === "dispose") f.controller.dispose();
    gate.resolve(f.response({ state: "ended", version: 99 }));
    assert.equal(await ending, false);
    assert.equal(await f.controller.endPlaylist({ partial: true }), false);
    assert.equal(f.calls.filter((call) => call[0] === "end").length, 1);
    assert.equal(f.controller.snapshot.error, error);
    assert.equal(f.controller.snapshot.state, result === "dispose" ? "disposed" : "failed");
    assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
    f.controller.dispose();
  }
});

test("player-only headset starts via server claim without opening any camera", async () => {
  const f = fixture();
  assert.equal(await f.controller.startPlaylist(playlist), true);
  assert.equal(f.calls.find((call) => call[0] === "registerDevice")[2].role, "player");
  assert.equal(f.permissions, 0);
  assert.equal(await f.controller.endPlaylist(), true);
  assert.equal(f.controller.snapshot.state, "ended"); f.controller.dispose();
});

test("newer ready command invalidates a pending scheduled callback", async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  await f.controller.startPlaylist(playlist);
  f.api.heartbeat = async () => f.response({ state: "ready", version: 40 });
  await f.controller.poll(); f.advance(1000);
  assert.equal(f.media.starts, 0);
  assert.equal(f.controller.snapshot.recordingLimitRemainingMs, null);
  f.advance(3570000); assert.equal(f.calls.some((call) => call[0] === 'end'), false);
  const { signOut } = f.controller; signOut();
  assert.equal(f.controller.snapshot.state, "disposed");
});

test("server rejects no-ready-camera start without opening a headset camera", async () => {
  const f = fixture();
  f.api.start = async () => { throw new Error("camera_required"); };
  assert.equal(await f.controller.startPlaylist(playlist), false);
  assert.equal(f.permissions, 0);
  assert.equal(f.controller.snapshot.error, "playlist_start_failed");
  f.controller.dispose();
});

test("only a successful local player start publishes true and false manual pause", async () => {
  const f = fixture();
  assert.equal(await f.controller.setPaused(true), false);
  assert.equal(f.calls.length, 0);
  assert.equal(await f.controller.startPlaylist(playlist), true);
  f.advance(200);
  await f.controller.poll(); // Genuine server-time acknowledgment precedes publication.
  assert.equal(Object.hasOwn(f.calls.at(-1)[3], "paused"), false);
  await f.controller.poll();
  assert.equal(f.calls.at(-1)[3].paused, false);
  assert.equal(await f.controller.setPaused(true), true);
  assert.equal(f.calls.at(-1)[3].paused, true);
  assert.equal(await f.controller.setPaused(false), true);
  assert.equal(f.calls.at(-1)[3].paused, false);
  assert.equal(await f.controller.setPaused("true"), false);
  assert.equal(f.permissions, 0);
  f.controller.dispose();
});

test("strict server accepts delayed pause intent only after genuine unchanged-version start acknowledgment", async () => {
  let optimisticMs = 0;
  const f = fixture({ now: () => f.clock + optimisticMs });
  await f.controller.enableCamera({ userGesture: true });
  assert.equal(await f.controller.startPlaylist(playlist), true);
  const startAtMs = f.controller.snapshot.scheduledStartMs;
  let serverTimeMs = startAtMs - 1;
  let version = f.controller.snapshot.version;
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    const body = args[2];
    if (Object.hasOwn(body, "paused") && serverTimeMs < startAtMs) throw new Error("HTTP409: before_start");
    return f.response({ serverTimeMs, startAtMs,
      state: Object.hasOwn(body, "paused") ? (body.paused ? "paused" : "recording") : "scheduled",
      version: Object.hasOwn(body, "paused") ? ++version : version });
  };
  await f.controller.poll(); // The immediate false intent must also be omitted.
  optimisticMs = 500; // Estimated serverNow is now ahead of the actual deadline.
  assert.equal(await f.controller.setPaused(true), true);
  f.advance(200); // Native scheduled recorder start remains independent of publishing.
  assert.equal(f.media.state, "recording");
  await f.controller.poll();
  for (const call of f.calls.filter((call) => call[0] === "heartbeat")) {
    assert.equal(Object.hasOwn(call[3], "paused"), false);
  }
  serverTimeMs = startAtMs;
  await f.controller.poll(); // Same version still advances observed genuine server time.
  assert.equal(f.controller.snapshot.version, version);
  assert.equal(Object.hasOwn(f.calls.at(-1)[3], "paused"), false);
  assert.equal(f.media.state, "recording");
  await f.controller.poll(); // Normal next poll delivers the retained true intent.
  assert.equal(f.calls.at(-1)[3].paused, true);
  assert.equal(f.media.state, "paused");
  assert.equal(await f.controller.setPaused(false), true);
  assert.equal(f.calls.at(-1)[3].paused, false);
  assert.equal(f.media.state, "recording");
  assert.equal(f.controller.snapshot.error, null);
  assert.equal(await f.controller.endPlaylist(), true);
  const count = f.calls.length;
  await f.controller.poll();
  assert.equal(f.calls.length, count); // No paused publication after end.
  f.controller.dispose();
});

test("remote camera-only participant never broadcasts manual pause", async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true, cameraMode: "side-only" });
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    return f.response({ state: "paused", version: 10, startAtMs: f.clock + 10000 });
  };
  await f.controller.poll(); f.flushTimers();
  assert.equal(f.controller.snapshot.state, "paused");
  assert.equal(await f.controller.setPaused(true), false);
  assert.equal(await f.controller.setPaused(false), false);
  await f.controller.poll();
  for (const call of f.calls.filter((call) => call[0] === "heartbeat")) assert.equal(Object.hasOwn(call[3], "paused"), false);
  f.controller.dispose();
});

test("failed local start cannot acquire pause publishing authority", async () => {
  const f = fixture();
  f.api.start = async () => { throw new Error("not_controller"); };
  assert.equal(await f.controller.startPlaylist(playlist), false);
  const count = f.calls.length;
  assert.equal(await f.controller.setPaused(true), false);
  assert.equal(f.calls.length, count);
  f.controller.dispose();
});

test("changed pause while a poll is inflight is sent after that poll", async () => {
  const f = fixture(); await f.controller.startPlaylist(playlist);
  f.advance(200); await f.controller.poll();
  f.calls.length = 0; // Measure only the focused inflight intent exchange.
  const gate = deferred(); let count = 0;
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    return ++count === 1 ? gate.promise : f.response({ state: "paused", version: 4 });
  };
  const polling = f.controller.poll();
  const changed = f.controller.setPaused(true);
  assert.equal(count, 1);
  gate.resolve(f.response({ state: "recording", version: 3 }));
  await polling; assert.equal(await changed, true);
  assert.deepEqual(f.calls.filter((call) => call[0] === "heartbeat").map((call) => call[3].paused), [false, true]);
  f.controller.dispose();
});

test("changed resume during a pending pause sends latest false intent afterward", async () => {
  const f = fixture(); await f.controller.startPlaylist(playlist);
  f.advance(200); await f.controller.poll();
  f.calls.length = 0; // Measure only the focused inflight intent exchange.
  const gate = deferred(); let count = 0;
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    return ++count === 1 ? gate.promise : f.response({ state: "recording", version: 4 });
  };
  const pause = f.controller.setPaused(true);
  const resume = f.controller.setPaused(false);
  gate.resolve(f.response({ state: "paused", version: 3 }));
  await Promise.all([pause, resume]);
  assert.deepEqual(f.calls.filter((call) => call[0] === "heartbeat").map((call) => call[3].paused), [true, false]);
  f.controller.dispose();
});

test("terminal, disposed and changed accounts cannot publish or flush queued pause", async () => {
  for (const end of ["terminal", "dispose", "account"]) {
    const f = fixture(); await f.controller.startPlaylist(playlist);
    f.advance(200); await f.controller.poll();
    const gate = deferred(); let heartbeats = 0;
    f.api.heartbeat = async () => { heartbeats++; return gate.promise; };
    const polling = f.controller.poll();
    const changed = f.controller.setPaused(true);
    if (end === "terminal") await f.controller.endPlaylist();
    else if (end === "dispose") f.controller.dispose();
    else f.account({ id: "other", signedIn: true, pro: true });
    const count = f.calls.length;
    const states = f.states.length;
    assert.equal(await f.controller.setPaused(false), false);
    assert.equal(f.calls.length, count);
    assert.equal(f.states.length, states);
    gate.resolve(f.response({ state: "recording", version: 9 }));
    await polling; assert.equal(await changed, false);
    assert.equal(heartbeats, 1);
    f.controller.dispose();
  }
});

test("manual intent waits for authoritative replies and preserves recorder pause manifest", async () => {
  const f = fixture(); await recording(f);
  await f.controller.poll(); // Acknowledge start without pausing the recorder.
  let commandVersion = f.controller.snapshot.version;
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    return f.response({ state: "recording", version: ++commandVersion });
  };
  await f.controller.setPaused(true);
  assert.equal(f.media.state, "recording"); // No optimistic local pause.
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    return f.response({ state: args[2].paused ? "paused" : "recording", version: ++commandVersion });
  };
  await f.controller.poll();
  assert.equal(f.media.state, "paused");
  const startMs = f.clock + 10000;
  f.advance(250);
  await f.controller.setPaused(false);
  assert.equal(f.media.state, "recording");
  await f.controller.endPlaylist();
  const final = f.calls.find((call) => call[0] === "finalize")[3];
  assert.deepEqual(final.pauses, [{ startMs, endMs: startMs + 250 }]);
  f.controller.dispose();
});

test("scheduled start remains server-authoritative when manual pause is requested", async () => {
  const f = fixture(); await f.controller.enableCamera({ userGesture: true });
  await f.controller.startPlaylist(playlist);
  const startAtMs = f.controller.snapshot.scheduledStartMs;
  f.api.heartbeat = async (...args) => {
    f.calls.push(["heartbeat", ...args]);
    return f.response({ state: "scheduled", version: 3, startAtMs });
  };
  await f.controller.setPaused(true);
  assert.equal(f.controller.snapshot.state, "scheduled");
  assert.equal(f.media.state, "inactive");
  f.advance(200);
  assert.equal(f.media.state, "recording");
  f.controller.dispose();
});

test("start and end use the actual registered camera or player device ID", async () => {
  for (const camera of [true, false]) {
    const f = fixture();
    const registeredId = camera ? "registered-front-7" : "registered-player-9";
    f.api.registerDevice = async (...args) => {
      f.calls.push(["registerDevice", ...args]);
      return f.command("registerDevice", { deviceId: registeredId });
    };
    if (camera) await f.controller.enableCamera({ userGesture: true });
    assert.equal(await f.controller.startPlaylist(playlist), true);
    assert.deepEqual(f.calls.find((call) => call[0] === "start")[2], {
      requestId: "synthetic-request", deviceId: registeredId, playlistId: "workout",
      fullPlaylist: true, queue: ["song-a", "song-b"]
    });
    await f.controller.endPlaylist();
    assert.deepEqual(f.calls.find((call) => call[0] === "end")[2], {
      requestId: "synthetic-request", deviceId: registeredId, reason: "complete"
    });
    f.controller.dispose();
  }
});

test("end body has canonical reason without partial while finalize retains details", async () => {
  for (const [input, canonical] of [
    [{}, "complete"],
    [{ partial: true }, "early_end"],
    [{ partial: true, reason: "camera_failure" }, "camera_failure"],
    [{ partial: true, reason: "camera_disconnected" }, "camera_failure"],
    [{ partial: false, reason: "upload_backpressure" }, "camera_failure"]
  ]) {
    const f = fixture(); await recording(f);
    const elapsedMs = f.clock - (f.controller.snapshot.scheduledStartMs - f.controller.snapshot.offsetMs);
    await f.controller.endPlaylist(input);
    const end = f.calls.find((call) => call[0] === "end")[2];
    assert.deepEqual(end, { requestId: "synthetic-request", deviceId: "camera-a", reason: canonical, elapsedMs });
    const final = f.calls.find((call) => call[0] === "finalize")[3];
    assert.equal(final.partial, Boolean(input.partial));
    assert.equal(final.reason, input.reason ?? (input.partial ? "early_end" : "complete"));
    assert.equal(final.chunks.length, 1); // Final encoder fragment still drains.
    f.controller.dispose();
  }
});

test("ending before registration finishes never fabricates a controlling device", async () => {
  const f = fixture(); const registration = deferred();
  f.api.registerDevice = async () => registration.promise;
  const starting = f.controller.startPlaylist(playlist);
  await tick();
  assert.equal(await f.controller.endPlaylist({ partial: true }), true);
  assert.equal(f.calls.some((call) => call[0] === "end"), false);
  registration.resolve(f.response({ deviceId: "late-player" }));
  assert.equal(await starting, false);
  assert.equal(f.calls.some((call) => call[0] === "start"), false);
  assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
  f.controller.dispose();
});

test("dedicated camera kind is fixed before arm resolves and cannot upgrade through later options or start body", async () => {
  for (const cameraMode of ["front-only", "side-only"]) {
    const f = fixture();
    const armed = f.controller.enableCamera({ userGesture: true, cameraMode });
    assert.equal(f.controller.snapshot.participantKind, "camera");
    assert.equal(await f.controller.startPlaylist({ ...playlist, kind: "player" }), false);
    assert.equal(await f.controller.enableCamera({ userGesture: true, cameraMode: "play-front" }), false);
    assert.equal(await armed, true);
    assert.equal(await f.controller.startPlaylist({ ...playlist, kind: "player", cameraMode: "play-front" }), false);
    const registered = f.calls.filter((call) => call[0] === "registerDevice");
    assert.equal(registered.length, 1); assert.equal(registered[0][2].kind, "camera");
    assert.equal(registered[0][2].role, cameraMode === "side-only" ? "side" : "front");
    assert.equal(f.calls.some((call) => call[0] === "start"), false);
    assert.equal(f.controller.snapshot.participantKind, "camera");
    f.controller.dispose();
  }
});

test("unknown camera modes and legacy role options never request permission or register a fallback player", async () => {
  const f = fixture();
  for (const option of [{ cameraMode: "front" }, { cameraMode: "camera" }, { cameraMode: null }, { role: "front" }, { role: "side" }]) {
    assert.equal(await f.controller.enableCamera({ userGesture: true, ...option }), false);
  }
  assert.equal(f.permissions, 0); assert.equal(f.calls.length, 0);
  assert.equal(f.controller.snapshot.participantKind, null);
  f.controller.dispose();
});

test("single response boundary rejects malformed commands and more than two cameras", () => {
  const f = fixture();
  assert.throws(() => normalizeWorkoutRecordingResponse(f.response({ version: -1 })), /invalid_command/);
  assert.throws(() => normalizeWorkoutRecordingResponse(f.response({ cameras: Array(3).fill({ deviceId: "x", role: "front", ready: true }) })), /invalid_cameras/);
  f.controller.dispose();
});
