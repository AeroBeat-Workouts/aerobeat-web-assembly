// @ts-check
// Capture Data (m5ix.17): a recorded camera-free VR Play run replays to identical judgements through a
// fresh coordinator, and a changed controller pose is reported as a divergence.
import assert from "node:assert/strict";
import test from "node:test";
import { createAeroGameplaySessionCoordinator, defaultFlowColliderSettings } from "@aerobeat/web-gameplay";
import { createXrCalibration, xrEquipmentFrame, xrIdentityEquipmentProjector, xrModeCalibration, xrSaberGripPose } from "../src/xr-equipment-source.js";
import { createXrCaptureRecorder, tapGameplayCoordinator } from "../src/xr-capture.js";
import { parseXrCapture, replayXrCapture, xrCaptureFramePoses } from "../src/xr-capture-replay.js";

const HASH = "a".repeat(64), CONFIG = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) });
const LEASE = Object.freeze({ schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: "i-1", generation: 1, state: "owned", resources: Object.freeze(["audio"]) });
const variant = { variantId: "v", chartId: "c", mode: "flow", rulesetId: "flow_colliders_v1", recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } };
const dirs = ["down", "up", "left", "right"];
const events = Array.from({ length: 24 }, (_, i) => ({ schema: "aerobeat/resolved_content_event", version: 3, variantId: "v", chartId: "c", eventId: `n${i}`, sourceEventIds: [`s${i}`], centerTimestampMs: 1500 + i * 250, type: "note", hand: i % 2 ? "right" : "left", placement: [4, 5, 6, 7, 1, 2][i % 6], direction: dirs[i % 4] }));

/** A short VR Play run: calibrating inputs, then 90 Hz controller swings, recorded like the element does.
 *  `saberGrip` (default: the live pose) stands in for an older build's held-saber pose. */
async function recordRun(/** @type {import("../src/xr-equipment-source.js").XrSaberGripPose|undefined} */ saberGrip = undefined) {
  const g = tapGameplayCoordinator(createAeroGameplaySessionCoordinator({ sessionId: "s-1", instanceId: "i-1", reprojectEquipmentPose: xrIdentityEquipmentProjector }));
  g.configureContent({ packageId: "p", selectedVariant: variant, resolvedEvents: events, profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "p", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, flowColliderSettings: defaultFlowColliderSettings });
  g.setLeaseSnapshot(LEASE);
  const recorder = createXrCaptureRecorder({ coordinator: g, header: { build: { version: "test" }, map: { packageId: "p", beatSaverMapId: "1dcf4", difficulty: "Easy", variantId: "v", chartId: "c", rulesetId: "flow_colliders_v1" }, purpose: "play", inputKind: "xr", coordinator: { sessionId: "s-1", instanceId: "i-1" } } });
  g.requestStart(1, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
  const body = createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.6 }), cal = xrModeCalibration(body, "flow");
  let wall = 10, seq = 0;
  const step = (songMs, playing, calibrated) => {
    wall += 1000 / 90;
    const t = songMs / 1000, y = 1.4 + 0.5 * Math.sin(t * 9), x = 0.4 * Math.cos(t * 5);
    const grips = { left: { position: { x: -0.3 + x, y, z: -0.6 }, orientation: { x: Math.sin(0.4), y: 0, z: 0, w: Math.cos(0.4) } }, right: { position: { x: 0.3 - x, y: 2.8 - y, z: -0.6 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } };
    const head = { position: { x: 0, y: 1.65, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } };
    const clock = { contextTimeSeconds: wall / 1000, positionSeconds: songMs / 1000, durationSeconds: 9, progress: songMs / 9000, playing };
    const options = { mode: /** @type {const} */ ("flow"), grips, head, depth: true, controllers: { left: true, right: true }, ...(saberGrip ? { saberGrip } : {}), calibration: cal, identity: { frameSequence: ++seq, timestampMs: wall, sourceIdentity: "xr-play-source:1", calibrationId: calibrated ? "xr-play-calibration:1:1" : "xr-play-uncalibrated" }, configIdentity: CONFIG };
    const frame = xrEquipmentFrame(options);
    recorder.recordXrFrame(options, frame, { grips, hands: { left: null, right: null } }, clock, body);
    // Before the T-pose the element sends a fresh synthetic "calibration required" input every frame.
    const input = calibrated ? frame?.input : Object.freeze({ sourceIdentity: "xr-play-source:1", calibration: Object.freeze({ calibrationId: null, readiness: "calibration_required" }), tracking: Object.freeze({ gameplayPaused: false, freshCalibrationRequired: true }), countdownFrozen: false, latestEvidence: null, straightQualifications: Object.freeze([]) });
    g.setBoxingHeightTuning({ shoulderWorldY: 1, offsets: { straight: 0, hook: 0, uppercut: 0, guard: 0, knee: 0 } });
    g.advance({ timestampMs: wall, clock, input, ...(calibrated && frame ? { equipmentPoses: frame.equipmentPoses } : {}), lease: LEASE });
  };
  for (let i = 0; i < 10; i++) step(0, false, false);
  for (let i = 0; i < 400 && g.getSnapshot().session.state !== "playing"; i++) {
    step(0, false, true);
    // As the element does: the implicit start once calibration is ready.
    if (g.getSnapshot().session.state === "calibrating" && g.getSnapshot().safety.ready) g.requestStart(wall);
  }
  assert.equal(g.getSnapshot().session.state, "playing", JSON.stringify(g.getSnapshot().session));
  for (let ms = 0; ms < 8500; ms += 1000 / 90) step(ms, true, true);
  g.pause(wall + 1); g.resume(wall + 2);
  g.stop(wall + 3);
  recorder.finish();
  return { recorder, judgements: g.getJudgements() };
}

test("a recorded VR Play run replays to identical judgements through a fresh coordinator", async () => {
  const { recorder, judgements } = await recordRun();
  assert.ok(judgements.length >= 10, `judged ${judgements.length}`);
  assert.ok(judgements.some((j) => j.result === "hit") && judgements.some((j) => j.result === "miss"), "the synthetic run should both hit and miss");
  const blob = await recorder.toBlob();
  const capture = await parseXrCapture(new Uint8Array(await blob.arrayBuffer()));
  assert.equal(capture.header.map.beatSaverMapId, "1dcf4");
  assert.equal(capture.header.final.judgements.length, judgements.length);
  // Repeated calibrating inputs and Boxing tunings are stored once, not per frame.
  assert.ok(capture.header.objects.length < 12, `objects ${capture.header.objects.length}`);
  assert.ok(capture.header.calls.filter((c) => c.name === "setBoxingHeightTuning").length <= 1);
  const poses = xrCaptureFramePoses(capture, 20);
  assert.equal(poses.sources.left, "controller");
  assert.ok(Math.abs(poses.head.position.y - 1.65) < 1e-12);
  const report = replayXrCapture(capture);
  assert.deepEqual(report.problems, []);
  assert.equal(report.firstDivergence, null);
  assert.ok(report.identical, JSON.stringify(report.checks));
  assert.ok(report.events.every((e) => e.identical));
});

test("captures record the held saber pose; older captures (saberGripTiltDeg 0, 45 or absent) replay with their recorded pitch-only pose (fpq)", async () => {
  const live = await parseXrCapture(new Uint8Array(await (await recordRun()).recorder.toBlob().then((b) => b.arrayBuffer())));
  assert.deepEqual(live.header.saberGrip, xrSaberGripPose);
  assert.equal("saberGripTiltDeg" in live.header, false);
  for (const [tiltDeg, legacy] of /** @type {const} */ ([[0, { saberGripTiltDeg: 0 }], [45, { saberGripTiltDeg: 45 }], [0, {}]])) {
    // Record with the old pitch-only pose, then rewrite the header as that older build wrote it.
    const { recorder, judgements } = await recordRun({ pitchDeg: tiltDeg, yawDeg: 0, rollDeg: 0, offsetCm: 0 });
    const capture = await parseXrCapture(new Uint8Array(await (await recorder.toBlob()).arrayBuffer()));
    delete capture.header.saberGrip; Object.assign(capture.header, legacy);
    assert.equal(capture.header.final.judgements.length, judgements.length);
    const report = replayXrCapture(capture);
    assert.deepEqual(report.problems, []);
    assert.ok(report.identical, `${JSON.stringify(legacy)} ${JSON.stringify(report.checks)}`);
    // The live pose replayed against the same capture judges differently, so the header is what decides.
    if (tiltDeg === 45) { capture.header.saberGrip = xrSaberGripPose; assert.equal(replayXrCapture(capture).identical, false, "the tuned pose is not the 45 deg pose"); }
  }
});

test("a changed controller pose is reported as a divergence", async () => {
  const { recorder } = await recordRun();
  const bytes = new Uint8Array(await new Response((await recorder.toBlob()).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const capture = await parseXrCapture(bytes);
  // Shift every left grip 0.5 m to the side in the raw table.
  const headerBytes = new DataView(bytes.buffer).getUint32(8, true);
  let offset = 12 + headerBytes; offset += (8 - (offset % 8)) % 8;
  const columns = capture.header.tables.xr.columns, width = columns.length, rows = capture.header.tables.xr.rows;
  const table = new Float64Array(bytes.buffer, offset, rows * width), px = columns.indexOf("gripL.px");
  for (let r = 0; r < rows; r++) table[r * width + px] += 0.5;
  const report = replayXrCapture(await parseXrCapture(bytes));
  assert.equal(report.identical, false);
  assert.ok(report.firstDivergence !== null || report.events.some((e) => !e.identical));
});

test("capture upload: gated on GET /v1/me capture, idle queue, create/PUT/complete, opt-out via PUT /v1/me/prefs", async () => {
  const { createCaptureSink } = await import("../src/capture-upload.js");
  /** @type {Map<number, any>} */ const saved = new Map(); let n = 0;
  const queue = { add: async (c) => { saved.set(n++, c); }, list: async () => [...saved].map(([id, v]) => ({ id, ...v })), remove: async (id) => { saved.delete(id); }, clear: async () => { saved.clear(); } };
  const calls = []; let failPut = true, capture = true; const store = new Map();
  const fetchImpl = /** @type {typeof fetch} */ (async (url, init) => {
    calls.push(`${init?.method ?? "GET"} ${url}${init?.body && typeof init.body === "string" && init.body !== "{}" ? ` ${init.body}` : ""}`);
    if (String(url).endsWith("/v1/me")) return new Response(JSON.stringify({ capture }), { status: 200 });
    if (String(url).endsWith("/v1/me/prefs")) { capture = !JSON.parse(String(init?.body)).captureOptOut; return new Response("{}", { status: 200 }); }
    if (String(url).endsWith("/v1/captures") && JSON.parse(String(init?.body)).bytes !== 100) return new Response("{}", { status: 400 });
    if (String(url).endsWith("/v1/captures")) return capture ? new Response(JSON.stringify({ captureId: "c1", uploadUrl: "https://s3.example/put", expiresIn: 3600, maxBytes: 10485760 }), { status: 201 }) : new Response("{}", { status: 403 });
    if (String(url).startsWith("https://s3")) return new Response(null, { status: failPut ? 500 : 200 });
    return new Response(JSON.stringify({ ok: true }), { status: 201 });
  });
  let busy = false;
  const sink = createCaptureSink({ isBusy: () => busy, queue, fetchImpl, storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, v); } }, schedule: (fn) => fn() });
  const meta = { input: "vr", purpose: "play", map: { beatSaverMapId: "1dcf4", difficulty: "Easy", mode: "boxing" }, durationSec: 60 };
  const produce = async () => ({ blob: new Blob([new Uint8Array(100)]), meta });
  sink.enqueueWhenIdle(produce); await new Promise((r) => setTimeout(r, 0));
  assert.equal(saved.size, 0, "signed out: nothing is queued");
  assert.equal(await sink.setAccount({ apiBase: "https://api.example/", getAccessToken: () => "tok" }), true, "capture:true -> eligible");
  busy = true; sink.enqueueWhenIdle(produce); await new Promise((r) => setTimeout(r, 0));
  assert.equal(saved.size, 0, "nothing is serialized while a run is in motion");
  busy = false; sink.enqueueWhenIdle(produce); await new Promise((r) => setTimeout(r, 20));
  assert.equal(saved.size, 1, "a failed PUT stays queued");
  failPut = false; await sink.flush();
  assert.equal(saved.size, 0, "uploaded and removed");
  assert.ok(calls.includes("PUT https://s3.example/put"));
  assert.ok(calls.includes('POST https://api.example/v1/captures {"bytes":100}'), "create carries the exact gzip size");
  assert.ok(calls.some((c) => c.startsWith("POST https://api.example/v1/captures/c1/complete") && c.includes('"map":"beatsaver:1dcf4"') && c.includes('"input":"vr"')));
  await sink.settings.setOptedOut(true);
  assert.equal(sink.settings.optedOut, true); assert.equal(store.get("aerobeat.captureOptOut"), "true");
  assert.ok(calls.includes('PUT https://api.example/v1/me/prefs {"captureOptOut":true}'));
  assert.equal(sink.eligible, false);
  await sink.settings.setOptedOut(false);
  assert.equal(sink.eligible, true);
  assert.equal(await sink.setAccount({ apiBase: "https://api.example", getAccessToken: () => "tok" }), true);
  capture = false;
  assert.equal(await sink.setAccount({ apiBase: "https://api.example", getAccessToken: () => "tok" }), false, "capture:false (opted out on another device) -> not eligible");
  assert.equal(sink.settings.optedOut, true);
});

test("the capture tap records Mix mode and heading plans as replay preamble (x9mdl)", async () => {
  const { XR_CAPTURE_TAP } = await import("../src/xr-capture.js");
  const calls = [];
  const fake = { configureContent: (...a) => calls.push(["c", ...a]), configureAuthoredModePlan: (...a) => calls.push(["m", ...a]), configureAuthoredHeadingPlan: (...a) => calls.push(["h", ...a]), getSnapshot: () => ({}) };
  const g = tapGameplayCoordinator(fake);
  g.configureContent({ packageId: "old" });
  g.configureAuthoredModePlan({ plan: "mix" });
  g.configureAuthoredHeadingPlan({ turns: [90] });
  const pre = g[XR_CAPTURE_TAP].preamble();
  assert.deepEqual(pre.content.map((entry) => entry.name), ["configureAuthoredModePlan", "configureAuthoredHeadingPlan"], "a Mix run starts from its mode plan, then its heading plan");
  assert.equal(calls.length, 3, "the tap forwards every call unchanged");
});
