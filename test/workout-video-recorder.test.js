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
  constructor(stream, { mimeType }) {
    super(); this.stream = stream; this.mimeType = mimeType; this.state = "inactive";
    this.starts = 0; this.stops = 0; this.throwStop = false; this.silentStop = false;
  }
  start(timeslice) { this.starts++; this.timeslice = timeslice; this.state = "recording"; }
  pause() { this.state = "paused"; }
  resume() { this.state = "recording"; }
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
    this.dispatchEvent(new Event("stop"));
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
  assert.equal(f.recorder.timeslice, 1000);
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
