// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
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

async function xrBlob() {
  const coordinator = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ sessionId: "session-ghost", instanceId: "unit" }));
  const recorder = createXrCaptureRecorder({ coordinator, header: { build: { version: "test" }, map: { packageId: "song" }, purpose: "play", inputKind: "xr", coordinator: { sessionId: "session-ghost", instanceId: "unit" } } });
  const q = { x: 0, y: 0, z: 0, w: 1 }, calibration = xrModeCalibration(createXrCalibration(), "flow");
  for (let i = 0; i < 2; i++) {
    const options = { mode: "flow", grips: { left: { position: { x: -.3 + i * .2, y: 1.4, z: -.5 }, orientation: q }, right: { position: { x: .3 + i * .2, y: 1.4, z: -.5 }, orientation: q } }, head: { position: { x: i * .2, y: 1.7, z: 0 }, orientation: q }, calibration, identity: { frameSequence: i + 1, timestampMs: i * 20, sourceIdentity: "xr", calibrationId: "cal" }, configIdentity: { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "a".repeat(64) } };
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

test("ready XR source renders asynchronously; pause repeats and seek/reset/off clear stale frames", async () => {
  const f = fixture(); f.records.set("xr", { blob: await xrBlob() }); f.session.setMode("personal_best");
  await f.session.prepare("xr", "xr"); assert.equal(f.session.status, "Personal best ready");
  assert.equal(f.session.render(1000), null, "render cannot wait on the first async sample");
  await turn(); const first = f.session.render(1000); assert.ok(first); assert.equal(first.mode, "flow");
  await turn(); assert.deepEqual(f.session.render(1000), first, "paused song clock does not advance the ghost");
  assert.equal(f.session.render(3000), null, "seek cannot draw the old clock position");
  await turn(); assert.equal(f.session.render(3000), null);
  await turn(); assert.equal(f.session.render(1000), null, "backward seek initially hides stale endpoint");
  await turn(); assert.deepEqual(f.session.render(1000), first);
  f.session.reset(); await turn(); assert.equal(f.session.render(1000), null);
  await f.session.prepare("xr", "xr"); f.session.render(1000); f.session.setMode("off"); await turn();
  assert.equal(f.session.render(1000), null); assert.equal(f.session.status, "Ghost off");
  f.session.dispose(); await turn();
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
