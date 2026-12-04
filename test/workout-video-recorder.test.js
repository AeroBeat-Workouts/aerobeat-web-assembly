// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { createWorkoutVideoRecorder, CAMERA_PERMISSION_GUIDANCE } from "../src/workout-video-recorder.js";

class Track extends EventTarget {
  constructor(kind = "video") { super(); this.kind = kind; this.readyState = "live"; this.stops = 0; }
  stop() { this.stops++; this.readyState = "ended"; }
  end() { this.readyState = "ended"; this.dispatchEvent(new Event("ended")); }
}
class Stream {
  constructor(tracks = [new Track()]) { this.tracks = tracks; }
  getTracks() { return this.tracks; }
  getVideoTracks() { return this.tracks.filter((track) => track.kind === "video"); }
}
class Recorder extends EventTarget {
  static isTypeSupported(type) { return type === "video/webm"; }
  constructor(stream, { mimeType, videoBitsPerSecond }) {
    super(); this.stream = stream; this.mimeType = mimeType; this.options = { mimeType, videoBitsPerSecond }; this.state = "inactive";
    this.starts = 0; this.stops = 0; this.throwStop = false; this.silentStop = false;
  }
  start(timeslice) { this.starts++; this.timeslice = timeslice; this.state = "recording"; }
  pause() { this.state = "paused"; }
  resume() { this.state = "recording"; }
  // Native notification is independent of the synchronous request/state change.
  // Default NaN deliberately falls back to the fixture's injected clock rather
  // than accidentally mixing Node's performance clock with that synthetic clock.
  event(type, timeStamp = NaN) {
    const event = new Event(type);
    Object.defineProperty(event, "timeStamp", { value: timeStamp });
    this.dispatchEvent(event);
  }
  chunk(text) {
    const event = new Event("dataavailable");
    Object.defineProperty(event, "data", { value: new Blob([text]) });
    this.dispatchEvent(event);
  }
  stop() {
    this.stops++;
    if (this.throwStop) throw new Error("encoder failure");
    this.state = "inactive";
    if (this.silentStop) return;
    this.chunk("tail");
    this.event("stop");
  }
}
const tick = () => new Promise((resolve) => setImmediate(resolve));
function deferred() {
  let resolve;
  const promise = new Promise((yes) => { resolve = yes; });
  return { promise, resolve };
}
function fixture(overrides = {}) {
  const stream = new Stream();
  const calls = [];
  let recorder;
  let clock = 100;
  let acquisitions = 0;
  class InjectedRecorder extends Recorder {
    constructor(...args) { super(...args); recorder = this; }
  }
  const controller = createWorkoutVideoRecorder({
    MediaRecorderClass: InjectedRecorder,
    getUserMedia: async (constraints) => { acquisitions++; calls.push(constraints); return stream; },
    createVideoStream: (tracks) => new Stream(tracks),
    now: () => clock,
    upload: async (chunk) => { calls.push(["upload", chunk.index, await chunk.blob.text(), chunk.elapsedMs]); },
    finalize: async (result) => { calls.push(["finalize", result]); },
    ...overrides
  });
  return { controller, stream, calls, get recorder() { return recorder; },
    get acquisitions() { return acquisitions; }, setClock(value) { clock = value; } };
}

test('normal serial upload latency stays sustainable without relaxing pending-fragment limits', async () => {
  for (const timesliceMs of [1000, 2000, undefined]) {
    let clock = 0, pending = null, finalizations = 0;
    const f = fixture({ timesliceMs, now: () => clock,
      upload: () => new Promise((resolve) => { pending = { at: clock + 1300, resolve }; }),
      finalize: async () => { finalizations++; }
    });
    await f.controller.arm({ userGesture: true }); f.controller.start();
    const advance = async (until) => {
      for (; clock <= until; clock += 100) {
        if (pending && pending.at <= clock) { const { resolve } = pending; pending = null; resolve(); }
        await tick();
        if (clock > 0 && clock % f.recorder.timeslice === 0 && f.controller.state === 'recording') {
          f.recorder.chunk('video'); await tick();
        }
      }
    };
    await advance(60000);
    if (timesliceMs === 1000) {
      assert.equal((await f.controller.done).reason, 'upload_backpressure', 'one-second production outruns 1.3-second serial transport');
      assert.equal(finalizations, 0, 'the existing eight-fragment bound is not weakened');
    } else {
      assert.equal(f.controller.state, 'recording', `${timesliceMs ?? 'default'} cadence must keep up for a minute`);
      const stopped = f.controller.stop('early_end');
      await advance(65000);
      assert.equal((await stopped).status, 'complete');
      assert.equal(finalizations, 1, 'the actual ordered queue drains and finalizes once');
    }
  }
});

test('native encoder receives explicit 2.5Mbps default or positive override without changing codec, video-only stream or slices', async () => {
  for (const videoBitsPerSecond of [undefined, 4_000_000]) {
    const f = fixture({ videoBitsPerSecond }); await f.controller.arm({ userGesture: true });
    assert.deepEqual(f.recorder.options, { mimeType: 'video/webm', videoBitsPerSecond: videoBitsPerSecond ?? 2_500_000 });
    assert.equal(f.recorder.stream.getTracks().every((track) => track.kind === 'video'), true);
    assert.equal(f.controller.start(), true); assert.equal(f.recorder.timeslice, 2000);
    await f.controller.dispose();
  }
});

test('requested video bitrate must be a positive finite number before camera arming', () => {
  for (const videoBitsPerSecond of [0, -1, NaN, Infinity, -Infinity, null, '2500000']) {
    assert.throws(() => fixture({ videoBitsPerSecond }), /Invalid video recorder options/u);
  }
});

test("explicit consent arms silently; playlist start/stop is idempotent", async () => {
  const f = fixture();
  assert.equal(f.controller.start(), false);
  assert.equal(f.acquisitions, 0);
  await assert.rejects(f.controller.arm({ userGesture: false }), /gesture/);
  await f.controller.arm({ userGesture: true, deviceId: "chosen-camera" });
  assert.deepEqual(f.calls[0], { audio: false, video: { deviceId: { exact: "chosen-camera" } } });
  assert.equal(f.controller.state, "armed");
  assert.equal(f.recorder.starts, 0);
  assert.equal(f.controller.mimeType, "video/webm");
  assert.equal(f.controller.start(), true);
  assert.equal(f.controller.start(), true);
  assert.equal(f.recorder.starts, 1);
  assert.equal(f.recorder.timeslice, 2000);
  f.setClock(1100);
  const stopped = f.controller.stop("early_end");
  assert.equal(f.controller.stop(), stopped);
  const result = await stopped;
  assert.equal(result.status, "complete");
  assert.equal(result.reason, "early_end");
  assert.equal(result.elapsedMs, 1000);
  assert.equal(f.recorder.stops, 1);
  assert.equal(f.stream.tracks[0].stops, 1);
  assert.equal(f.controller.start(), false);
  assert.match(CAMERA_PERMISSION_GUIDANCE, /cannot force Always allow/);
});

test("chunks upload in order, final fragment drains before exactly one finalize", async () => {
  const gate = deferred();
  const order = [];
  const f = fixture({ upload: async ({ index, blob }) => {
    order.push(`begin${index}:${await blob.text()}`);
    if (index === 0) await gate.promise;
    order.push(`end${index}`);
  }, finalize: async () => { order.push("finalize"); } });
  await f.controller.arm({ userGesture: true });
  f.controller.start();
  f.recorder.chunk("first");
  f.recorder.chunk("second");
  const stopped = f.controller.stop();
  f.recorder.dispatchEvent(new Event("stop"));
  await tick();
  assert.deepEqual(order, ["begin0:first"]);
  assert.equal(f.stream.tracks[0].stops, 1, "camera released while transport drains");
  gate.resolve();
  assert.equal((await stopped).status, "complete");
  assert.deepEqual(order, ["begin0:first", "end0", "begin1:second", "end1", "begin2:tail", "end2", "finalize"]);
});

test("pause/resume follow playlist; chunk timestamps never move backward", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true });
  f.controller.start();
  f.setClock(200); f.recorder.chunk("a");
  assert.equal(f.controller.pause(), true);
  assert.equal(f.controller.pause(), true);
  f.setClock(150); f.recorder.chunk("b");
  assert.equal(f.controller.resume(), true);
  f.setClock(300);
  await f.controller.stop();
  assert.deepEqual(f.calls.filter((call) => call[0] === "upload").map((call) => call[3]), [100, 100, 200]);
  const unsupported = fixture();
  await unsupported.controller.arm({ userGesture: true });
  unsupported.recorder.pause = undefined;
  unsupported.controller.start();
  assert.equal(unsupported.controller.pause(), false);
  await unsupported.controller.dispose();
});

const finalized = (f) => f.calls.find((call) => call[0] === "finalize")[1];

test("only native transitions define pauses, relative to the unchanged start request", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true });
  f.controller.start(); // origin 100
  f.setClock(150); f.controller.pause();
  f.setClock(220); f.recorder.event("pause");
  f.setClock(250); f.recorder.event("start"); // late notification must not shift origin
  f.setClock(300); f.controller.resume();
  f.setClock(400); f.recorder.event("resume");
  f.setClock(500); await f.controller.stop();
  assert.deepEqual(finalized(f).pauses, [{ startMs: 120, endMs: 300 }]);
  assert.equal(finalized(f).startedAtMs, 100, "internal monotonic start request, not native start or server epoch");
  assert.equal(finalized(f).elapsedMs, 400);
});

for (const mode of ["continuous", "unsupported", "requested-only"]) {
  test(`${mode} recording finalizes with known empty native pause list`, async () => {
    const f = fixture();
    await f.controller.arm({ userGesture: true }); f.controller.start();
    if (mode === "unsupported") f.recorder.pause = undefined;
    if (mode !== "continuous") {
      assert.equal(f.controller.pause(), mode !== "unsupported");
      if (mode === "requested-only") f.controller.resume();
    }
    f.setClock(500); await f.controller.stop();
    assert.deepEqual(finalized(f).pauses, []);
  });
}

test("compatible native timestamps exclude dispatch and final upload delay", async () => {
  const gate = deferred(); let result;
  const f = fixture({ upload: async () => gate.promise, finalize: async (value) => { result = value; } });
  await f.controller.arm({ userGesture: true }); f.controller.start();
  f.recorder.chunk("held"); await tick();
  f.setClock(200); f.controller.pause();
  f.setClock(500); f.recorder.event("pause", 250);
  f.setClock(600); f.controller.resume();
  f.setClock(900); f.recorder.event("resume", 650);
  f.setClock(1000); f.controller.pause();
  f.setClock(1400); f.recorder.event("pause", 1050);
  f.recorder.silentStop = true;
  const done = f.controller.stop(); // request at 1400, not native end
  f.setClock(1800); f.recorder.chunk("tail"); f.recorder.event("stop", 1500);
  // Later events while waiting on uploads cannot reopen or extend the snapshot.
  f.setClock(9000); f.recorder.event("resume"); f.recorder.event("pause"); f.recorder.event("stop");
  assert.equal(result, undefined);
  gate.resolve(); await done;
  assert.deepEqual(result.pauses, [{ startMs: 150, endMs: 550 }, { startMs: 950, endMs: 1400 }]);
  assert.equal(result.elapsedMs, 1400);
  assert.equal(result.startedAtMs, 100, "upload drain cannot move the shared origin");
});

test("native stop closes a pause even when requested state has already resumed", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true }); f.controller.start();
  f.setClock(200); f.controller.pause(); f.recorder.event("pause");
  f.setClock(300); f.controller.resume(); // no native resume acknowledgement
  f.setClock(450); await f.controller.stop();
  assert.deepEqual(finalized(f).pauses, [{ startMs: 100, endMs: 350 }]);
});

test("queued native pause after stop request is retained until native stop", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true }); f.controller.start();
  f.setClock(200); f.controller.pause();
  f.recorder.silentStop = true;
  f.setClock(300); const done = f.controller.stop();
  f.setClock(500); f.recorder.event("pause", 250);
  f.recorder.chunk("tail"); f.recorder.event("stop", 350);
  await done;
  assert.deepEqual(finalized(f).pauses, [{ startMs: 150, endMs: 250 }]);
  assert.equal(finalized(f).elapsedMs, 250);
});

test("fallback clocks, repeated events and backward timestamps keep positive ordered intervals", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true });
  f.recorder.event("pause", 100); // armed is not capturing
  f.controller.start();
  f.setClock(200); f.recorder.event("resume"); // unmatched
  f.recorder.event("pause", 1_700_000_000_000); // incompatible epoch: use now
  f.setClock(250); f.recorder.event("pause"); // duplicate cannot shift start
  f.setClock(300); f.recorder.event("resume", 180); // backward -> zero length, omit
  f.setClock(400); f.recorder.event("pause", Infinity); // fallback now
  f.setClock(450); f.recorder.event("resume", 500); // future -> fallback now
  f.setClock(500); f.recorder.event("resume"); // duplicate
  f.recorder.event("pause", 50); // predates capture: fallback now
  f.setClock(600); f.recorder.event("resume", NaN);
  f.setClock(650); f.recorder.event("pause", 620);
  f.setClock(700); f.recorder.event("resume", 620); // zero, omit
  f.setClock(800); await f.controller.stop();
  assert.deepEqual(finalized(f).pauses, [{ startMs: 300, endMs: 350 }, { startMs: 400, endMs: 500 }]);
});

test("repeated native pause cycles remain sorted and nonoverlapping", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true }); f.controller.start();
  for (const [start, end] of [[200, 300], [400, 550], [600, 700]]) {
    f.setClock(start); f.controller.pause(); f.recorder.event("pause");
    f.recorder.event("pause");
    f.setClock(end); f.controller.resume(); f.recorder.event("resume");
    f.recorder.event("resume");
  }
  f.setClock(800); await f.controller.stop();
  assert.deepEqual(finalized(f).pauses, [
    { startMs: 100, endMs: 200 }, { startMs: 300, endMs: 450 }, { startMs: 500, endMs: 600 }
  ]);
});

test("disposed capture ignores queued native transitions and never finalizes", async () => {
  const f = fixture();
  await f.controller.arm({ userGesture: true }); f.controller.start();
  const recorder = f.recorder;
  f.setClock(200); recorder.event("pause");
  await f.controller.dispose();
  f.setClock(500); recorder.event("resume"); recorder.event("pause"); recorder.event("stop");
  await tick();
  assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
});

for (const bounds of [{ maxPendingBytes: 3 }, { maxPendingChunks: 1 }]) {
  test(`backpressure terminates capture with bounded pending chunks: ${JSON.stringify(bounds)}`, async () => {
    const gate = deferred();
    let uploads = 0; let finalized = false;
    const f = fixture({ ...bounds, upload: async () => { uploads++; await gate.promise; }, finalize: async () => { finalized = true; } });
    await f.controller.arm({ userGesture: true }); f.controller.start();
    f.recorder.chunk("abc"); await tick();
    f.recorder.chunk("d");
    assert.equal((await f.controller.done).reason, "upload_backpressure");
    assert.equal(f.stream.tracks[0].stops, 1);
    gate.resolve(); await tick();
    assert.equal(uploads, 1);
    assert.equal(finalized, false);
  });
}

test("quota/upload rejection explicitly fails without finalizing or throwing into gameplay", async () => {
  const f = fixture({ upload: async () => { throw new DOMException("quota", "QuotaExceededError"); } });
  await f.controller.arm({ userGesture: true }); f.controller.start(); f.recorder.chunk("x");
  assert.equal((await f.controller.done).reason, "upload_failed");
  assert.equal(f.stream.tracks[0].stops, 1);
  assert.equal(f.calls.some((call) => call[0] === "finalize"), false);
});

for (const mode of ["throw", "timeout", "error", "unexpected_stop"]) {
  test(`encoder ${mode} fails explicitly and settles stop`, async () => {
    const f = fixture({ stopTimeoutMs: 5 });
    await f.controller.arm({ userGesture: true }); f.controller.start();
    if (mode === "throw") f.recorder.throwStop = true;
    if (mode === "timeout") f.recorder.silentStop = true;
    if (mode === "error") f.recorder.dispatchEvent(new Event("error"));
    else if (mode === "unexpected_stop") f.recorder.stop();
    else f.controller.stop();
    const result = await f.controller.done;
    assert.equal(result.status, "failed");
    assert.equal(result.reason, { throw: "encoder_stop_failed", timeout: "encoder_stop_timeout", error: "encoder_error", unexpected_stop: "encoder_stopped" }[mode]);
    assert.equal(f.stream.tracks[0].stops, 1);
  });
}

test("borrowed stream keeps every track alive and audio never enters encoder", async () => {
  const f = fixture();
  const external = new Stream([new Track(), new Track("audio")]);
  await f.controller.arm({ userGesture: true, stream: external }); f.controller.start();
  assert.equal(f.acquisitions, 0);
  assert.deepEqual(f.recorder.stream.getTracks(), [external.tracks[0]]);
  await f.controller.stop();
  assert.deepEqual(external.tracks.map((track) => track.stops), [0, 0]);
});

test("device loss ends capture even while armed; borrowed tracks remain owned by caller", async () => {
  for (const started of [false, true]) {
    const f = fixture(); const stream = new Stream();
    await f.controller.arm({ userGesture: true, stream });
    if (started) f.controller.start();
    stream.tracks[0].end();
    assert.equal((await f.controller.done).reason, "device_lost");
    assert.equal(stream.tracks[0].stops, 0);
    assert.equal(f.controller.start(), false);
  }
});

test("dispose rejects stale recorder/upload callbacks and aborts transport", async () => {
  const gate = deferred(); let signal; let finalized = 0;
  const f = fixture({ upload: async (chunk) => { signal = chunk.signal; await gate.promise; }, finalize: async () => { finalized++; } });
  await f.controller.arm({ userGesture: true }); f.controller.start();
  const recorder = f.recorder;
  recorder.chunk("first"); await tick();
  f.controller.stop();
  await f.controller.dispose();
  assert.equal(signal.aborted, true);
  recorder.chunk("stale"); recorder.dispatchEvent(new Event("stop"));
  gate.resolve(); await tick();
  assert.equal(finalized, 0);
  assert.equal((await f.controller.done).reason, "disposed");
});

test("late permission completion after teardown stops only newly acquired tracks", async () => {
  const gate = deferred(); const stream = new Stream();
  const f = fixture({ getUserMedia: () => gate.promise });
  const arming = f.controller.arm({ userGesture: true });
  await f.controller.dispose(); gate.resolve(stream); await arming;
  assert.equal(stream.tracks[0].stops, 1);
  assert.equal(f.recorder, undefined);
  assert.equal(f.controller.state, "cancelled");
});

test("permission denial/unsupported MIME/start failure/finalize failure settle explicitly", async () => {
  const denied = fixture({ getUserMedia: async () => { throw new Error("denied"); } });
  await assert.rejects(denied.controller.arm({ userGesture: true }), /denied/);
  assert.equal((await denied.controller.done).reason, "camera_arm_failed");
  class Unsupported extends Recorder { static isTypeSupported() { return false; } }
  const unsupported = fixture({ MediaRecorderClass: Unsupported });
  await assert.rejects(unsupported.controller.arm({ userGesture: true }), /supported/);
  assert.equal(unsupported.acquisitions, 0);
  const failedStart = fixture();
  await failedStart.controller.arm({ userGesture: true });
  failedStart.recorder.start = () => { throw new Error("start"); };
  assert.equal(failedStart.controller.start(), false);
  assert.equal((await failedStart.controller.done).reason, "encoder_start_failed");
  const failedFinalize = fixture({ finalize: async () => { throw new Error("server quota"); } });
  await failedFinalize.controller.arm({ userGesture: true }); failedFinalize.controller.start();
  assert.equal((await failedFinalize.controller.stop()).reason, "finalize_failed");
});
