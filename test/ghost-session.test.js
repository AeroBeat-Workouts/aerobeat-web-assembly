// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { parseXrCapture } from "../src/xr-capture-replay.js";
import { createXrGhostSource } from "../src/ghost-playback.js";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { createGhostSession } from "../src/ghost-session.js";
import { createXrCaptureRecorder, tapGameplayCoordinator } from "../src/xr-capture.js";
import { createXrCalibration, xrModeCalibration, xrEquipmentFrame } from "../src/xr-equipment-source.js";

const turn = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }
function fixture(overrides = {}, options = {}) {
  const events = [], statuses = [], records = new Map();
  const store = {
    async get(key) { events.push(["get", key]); return records.get(key) ?? null; },
    async consider(record) { events.push(["consider", record.key]); records.set(record.key, record); return { stored: true }; },
    async clear() { events.push(["clear"]); records.clear(); },
    close() { events.push(["close"]); },
    ...overrides
  };
  const session = createGhostSession({ store, onStatus: value => statuses.push(value), ...options });
  return { session, store, events, statuses, records };
}
const request = overrides => ({ key: "song/chart/flow/camera", score: 10, inputKind: "camera", metadata: { songIdentity: "song", mode: "flow", savedAt: 123 }, exportBlob: async () => new Blob(["numeric"]), ...overrides });

async function xrBlob(count = 2, offset = 0) {
  const coordinator = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ sessionId: "session-ghost", instanceId: "unit" }));
  const recorder = createXrCaptureRecorder({ coordinator, header: { build: { version: "test" }, map: { packageId: "song" }, purpose: "play", inputKind: "xr", coordinator: { sessionId: "session-ghost", instanceId: "unit" } } });
  const q = { x: 0, y: 0, z: 0, w: 1 }, calibration = xrModeCalibration(createXrCalibration(), "flow");
  for (let i = 0; i < count; i++) {
    const options = { mode: "flow", grips: { left: { position: { x: -.3 + i * .2, y: 1.4, z: -.5 }, orientation: q }, right: { position: { x: .3 + i * .2, y: 1.4, z: -.5 }, orientation: q } }, head: { position: { x: offset + i * .2, y: 1.7, z: 0 }, orientation: q }, calibration, identity: { frameSequence: i + 1, timestampMs: i * 20, sourceIdentity: "xr", calibrationId: "cal" }, configIdentity: { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "a".repeat(64) } };
    recorder.recordXrFrame(options, xrEquipmentFrame(options), { grips: options.grips }, { positionSeconds: 1 + i * .1, playing: true }, null);
  }
  recorder.finish(); return recorder.toBlob();
}

test("off is the default; only local personal-best mode can load or retain", async () => {
  const f = fixture();
  assert.equal(f.session.mode, "off"); assert.equal(f.session.status, "Ghost off");
  await f.session.prepare("key", "camera"); await f.session.retain(request());
  assert.equal(f.session.render(1000), null); assert.deepEqual(f.events, []);
  for (const value of ["friend", "leaderboard", "pro", "", null]) assert.throws(() => f.session.setMode(value), /ghost_source_unavailable/);
  assert.equal(f.session.mode, "off");
  f.session.setMode("personal_best");
  await f.session.prepare(null, "camera"); await f.session.retain(request({ key: null }));
  assert.deepEqual(f.events, []);
  f.session.setMode("off"); f.session.dispose(); await turn();
  assert.deepEqual(f.events, [["close"]]);
});

test("missing, unreadable and unavailable records produce explicit nonfatal status", async () => {
  const f = fixture(); f.session.setMode("personal_best");
  await f.session.prepare("missing", "camera"); assert.equal(f.session.status, "No matching personal best yet");
  f.records.set("bad", { blob: new Blob(["not a recording"]) });
  await assert.doesNotReject(f.session.prepare("bad", "xr"));
  assert.equal(f.session.status, "Personal best unavailable on this device"); assert.equal(f.session.render(1000), null);
  f.store.get = async () => { throw Object.assign(Error("quota"), { code: "quota" }); };
  await assert.doesNotReject(f.session.prepare("key", "camera"));
  assert.equal(f.session.status, "Personal best unavailable on this device");
  f.session.dispose(); await turn();
});

test("new prepare/reset/off/dispose invalidate late loads rather than reviving obsolete ghosts", async () => {
  for (const cancel of ["reset", "off", "dispose", "prepare"]) {
    const blocked = deferred(); let reads = 0;
    const f = fixture({ get: async key => key === "old" ? blocked.promise : null }); f.session.setMode("personal_best");
    const loading = f.session.prepare("old", "xr");
    if (cancel === "off") f.session.setMode("off");
    else if (cancel === "prepare") await f.session.prepare("new", "xr");
    else f.session[cancel]();
    const expectedStatus = f.session.status;
    blocked.resolve({ blob: { get slice() { reads++; throw Error("obsolete file must not be decoded"); } } });
    await loading; await turn();
    assert.equal(reads, 0, cancel); assert.equal(f.session.render(1000), null, cancel); assert.equal(f.session.status, expectedStatus, cancel);
    if (cancel !== "dispose") f.session.dispose();
    await turn();
    assert.deepEqual(f.events, [["close"]]);
  }
});

test("retention skips equal/lower bests and forwards numeric Blob plus caller metadata", async () => {
  const f = fixture(); f.session.setMode("personal_best");
  f.records.set("song/chart/flow/camera", { score: 10 });
  let exports = 0;
  for (const score of [9, 10]) await f.session.retain(request({ score, exportBlob: async () => { exports++; throw Error("must not export a lower score"); } }));
  assert.equal(exports, 0);
  const blob = new Blob(["captured numeric rows"]), metadata = { songIdentity: { hash: "song" }, mode: "flow", savedAt: 456 };
  await f.session.retain(request({ score: 11, metadata, exportBlob: async () => { exports++; return blob; } }));
  const stored = f.records.get("song/chart/flow/camera");
  assert.equal(exports, 1); assert.equal(stored.blob, blob); assert.equal(stored.score, 11);
  assert.deepEqual(stored.metadata, { ...metadata, inputKind: "camera", completed: true });
  assert.deepEqual(metadata, { songIdentity: { hash: "song" }, mode: "flow", savedAt: 456 });
  assert.equal(f.session.status, "Personal best ghost saved on this device");
  f.session.dispose(); await turn();
});

test("save tail serializes exports and clear waits for the complete write", async () => {
  const exportGate = deferred(), f = fixture(); f.session.setMode("personal_best");
  const first = f.session.retain(request({ key: "first", exportBlob: async () => { f.events.push(["export", "first"]); return exportGate.promise; } }));
  const second = f.session.retain(request({ key: "second", exportBlob: async () => { f.events.push(["export", "second"]); return new Blob(["second"]); } }));
  assert.equal(f.session.saveTail, second);
  const clearing = f.session.clear();
  await turn(); assert.deepEqual(f.events, [["get", "first"], ["export", "first"]]);
  exportGate.resolve(new Blob(["first"])); await first; await second; await clearing;
  assert.deepEqual(f.events, [["get", "first"], ["export", "first"], ["consider", "first"], ["get", "second"], ["export", "second"], ["consider", "second"], ["clear"]]);
  assert.equal(f.records.size, 0); assert.equal(f.session.status, "Personal best ghosts cleared");
  f.session.dispose(); await turn(); assert.deepEqual(f.events.at(-1), ["close"]);
});

test("dispose hides a source immediately but does not close storage ahead of an accepted save", async () => {
  const gate = deferred(), f = fixture(); f.session.setMode("personal_best");
  const saving = f.session.retain(request({ exportBlob: async () => { f.events.push(["export"]); return gate.promise; } }));
  await turn(); f.session.dispose();
  assert.equal(f.session.render(1000), null); assert.ok(!f.events.some(event => event[0] === "close"));
  gate.resolve(new Blob(["still valid"])); await saving; await turn();
  assert.deepEqual(f.events, [["get", "song/chart/flow/camera"], ["export"], ["consider", "song/chart/flow/camera"], ["close"]]);
});

test("failed exports and quota writes remain nonfatal and do not poison later saves", async () => {
  const f = fixture(); f.session.setMode("personal_best");
  await assert.doesNotReject(f.session.retain(request({ exportBlob: async () => { throw Error("temporary export gone"); } })));
  assert.equal(f.session.status, "Personal best not saved: storage unavailable");
  const consider = f.store.consider; f.store.consider = async () => ({ stored: false, reason: "quota" });
  await f.session.retain(request()); assert.equal(f.session.status, "Personal best not saved: quota");
  f.store.consider = consider;
  await f.session.retain(request()); assert.equal(f.session.status, "Personal best ghost saved on this device");
  f.session.dispose(); await turn();
});

test("decoded XR renders the exact current sample immediately after large jumps and paused seeks", async () => {
  const blob = await xrBlob(12), original = new Uint8Array(await blob.arrayBuffer());
  const expected = createXrGhostSource(await parseXrCapture(original));
  const f = fixture(); f.records.set("xr", { blob }); f.session.setMode("personal_best");
  await f.session.prepare("xr", "xr"); assert.equal(f.session.status, "Personal best ready");
  const first = f.session.render(1000); assert.ok(first); assert.equal(first.mode, "flow");
  for (const songMs of [1245.333333, 1480, 1850, 1350, 1350, 2050, 3000, 1000]) {
    const direct = expected.sample(songMs);
    assert.equal(direct instanceof Promise, false, "loaded numeric source never queues a memory-only sample");
    assert.deepEqual(f.session.render(songMs), direct, `first render at ${songMs}, without a microtask turn`);
  }
  assert.notDeepEqual(f.session.render(1850), first, "large jump must not hold the previous pose");
  const paused = f.session.render(1350); await turn(); assert.deepEqual(f.session.render(1350), paused);
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), original, "source bytes remain unchanged");
  f.session.reset(); assert.equal(f.session.render(1350), null);
  f.records.set("other", { blob: await xrBlob(12, .7) });
  const loading = f.session.prepare("other", "xr");
  assert.equal(f.session.render(1350), null, "a new generation cannot retain the old source during load");
  await loading; assert.notDeepEqual(f.session.render(1350), paused);
  f.session.setMode("off"); assert.equal(f.session.render(1350), null);
  f.session.dispose(); await turn();
});

test("camera source is not ready until selected-row loading ends; off/reset invalidate late source selection", async () => {
  const gates = [], disposed = [];
  const create = runInNewContext(`(${createGhostSession.toString()})`, {
    Promise,
    parsePlayMovementFile: async () => ({ async dispose() { disposed.push(true); } }),
    prepareWebcamGhostSource: async () => { const gate = deferred(); gates.push(gate); return gate.promise; }
  });
  const session = create({ store: { get: async () => ({ blob: {} }), close() {} } });
  session.setMode("personal_best"); const first = session.prepare("camera", "camera"); await turn();
  assert.equal(session.status, "Loading personal best…"); assert.equal(session.render(224), null);
  session.setMode("off"); assert.equal(disposed.length, 1, "reset owns disposal even during row loading");
  gates[0].resolve({ sample: songMs => ({ songMs, generation: 1 }) }); await first;
  assert.equal(session.status, "Ghost off"); assert.equal(session.render(224), null);
  session.setMode("personal_best"); const second = session.prepare("other", "camera"); await turn();
  gates[1].resolve({ sample: songMs => ({ songMs, generation: 2 }) }); await second;
  assert.equal(session.status, "Personal best ready");
  for (const ms of [224, 426.667, 864, 4181.333, 1504, 1504]) assert.deepEqual(session.render(ms), { songMs: ms, generation: 2 });
  const replacement = session.prepare("replacement", "camera"); await turn();
  assert.equal(session.render(1504), null); session.reset();
  gates[2].resolve({ sample: songMs => ({ songMs, generation: 3 }) }); await replacement;
  assert.equal(session.render(1504), null); assert.equal(disposed.length, 3);
  session.dispose(); await turn();
});

test("genuinely asynchronous pending samples retain 150ms rejection and generation isolation", async () => {
  // Exercise the production closure with a controlled asynchronous source only;
  // no runtime loader option or test hook is added to the product API.
  const gates = [], sampleTimes = [];
  const create = runInNewContext(`(${createGhostSession.toString()})`, {
    Promise, parseGhostXr: async () => ({}),
    createXrGhostSource: () => ({ sample(songMs) { const gate = deferred(); gates.push(gate); sampleTimes.push(songMs); return gate.promise; } })
  });
  const session = create({ store: { get: async () => ({ blob: {} }), close() {} } });
  session.setMode("personal_best"); await session.prepare("old", "xr");
  assert.equal(session.render(1000), null); assert.equal(session.render(1300), null);
  assert.deepEqual(sampleTimes, [1000], "a pending source cannot queue overlapping reads");
  const first = { mode: "flow", opacity: .65, head: { x: 1 } };
  gates[0].resolve(first); await turn();
  assert.equal(session.render(1150), first, "original inclusive 150ms bound remains");
  assert.equal(session.render(1150.001), null, "an actually stale async cache stays hidden");
  gates[1].resolve({ ...first, head: { x: 2 } }); await turn();
  assert.equal(session.render(1600), null, "forward seek cannot display a prior async pose");
  session.reset(); await session.prepare("new", "xr");
  gates[2].resolve({ ...first, head: { x: 99 } }); await turn();
  assert.equal(session.render(1600), null, "a late prior-generation sample cannot leak");
  gates[3].resolve({ ...first, head: { x: 3 } }); await turn();
  assert.equal(session.render(1000), null, "backward seek rejects the now-stale forward sample");
  session.setMode("off"); gates[4].resolve(first); await turn();
  assert.equal(session.render(1000), null); session.dispose(); await turn();
});

test("authorized friend loader reuses numeric playback without reading or retaining a local best", async () => {
  const calls = [], blob = await xrBlob();
  const f = fixture({}, { loadFriend: async (key, inputKind) => { calls.push([key, inputKind]); return { blob }; } });
  f.session.setMode("friend"); assert.deepEqual(calls, [], "choosing a mode must not download motion");
  await f.session.prepare("matching-xr", "xr");
  assert.deepEqual(calls, [["matching-xr", "xr"]]); assert.equal(f.session.status, "Friend ghost ready");
  f.session.render(1000); await turn(); assert.equal(f.session.render(1000)?.mode, "flow");
  await f.session.retain(request({ exportBlob: async () => { throw Error("friend playback must not save a local best"); } }));
  assert.deepEqual(f.events, []);
  f.session.setMode("off"); assert.equal(f.session.render(1000), null);
  f.session.dispose(); await turn(); assert.deepEqual(f.events, [["close"]]);
});

test("friend unavailability and late authorization replies never block Play or revive an off ghost", async () => {
  const gate = deferred(); let reads = 0;
  const f = fixture({}, { loadFriend: async key => key === "late" ? gate.promise : null });
  f.session.setMode("friend"); await f.session.prepare("missing", "xr");
  assert.equal(f.session.status, "No matching friend ghost selected");
  const loading = f.session.prepare("late", "xr"); f.session.setMode("off");
  gate.resolve({ blob: { get slice() { reads++; throw Error("obsolete download must not be parsed"); } } });
  await loading; assert.equal(reads, 0); assert.equal(f.session.status, "Ghost off");
  assert.equal(f.session.render(1000), null); assert.deepEqual(f.events, []);
  f.session.dispose(); await turn();
});
