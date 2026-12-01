// @ts-check
// Capture Data (m5ix.17): a recorded camera-free VR Play run replays to identical judgements through a
// fresh coordinator, and a changed controller pose is reported as a divergence.
import assert from "node:assert/strict";
import test from "node:test";
import { createAeroGameplaySessionCoordinator, defaultFlowColliderSettings } from "@aerobeat/web-gameplay";
import { createXrCalibration, xrEquipmentFrame, xrIdentityEquipmentProjector, xrModeCalibration } from "../src/xr-equipment-source.js";
import { createXrCaptureRecorder, tapGameplayCoordinator } from "../src/xr-capture.js";
import { parseXrCapture, replayXrCapture, xrCaptureFramePoses } from "../src/xr-capture-replay.js";

const HASH = "a".repeat(64), CONFIG = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) });
const LEASE = Object.freeze({ schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: "i-1", generation: 1, state: "owned", resources: Object.freeze(["audio"]) });
const variant = { variantId: "v", chartId: "c", mode: "flow", rulesetId: "flow_colliders_v1", recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } };
const dirs = ["down", "up", "left", "right"];
const events = Array.from({ length: 24 }, (_, i) => ({ schema: "aerobeat/resolved_content_event", version: 3, variantId: "v", chartId: "c", eventId: `n${i}`, sourceEventIds: [`s${i}`], centerTimestampMs: 1500 + i * 250, type: "note", hand: i % 2 ? "right" : "left", placement: [4, 5, 6, 7, 1, 2][i % 6], direction: dirs[i % 4] }));

/** A short VR Play run: calibrating inputs, then 90 Hz controller swings, recorded like the element does. */
async function recordRun() {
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
    const options = { mode: /** @type {const} */ ("flow"), grips, head, depth: true, calibration: cal, identity: { frameSequence: ++seq, timestampMs: wall, sourceIdentity: "xr-play-source:1", calibrationId: calibrated ? "xr-play-calibration:1:1" : "xr-play-uncalibrated" }, configIdentity: CONFIG };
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

test("account sink: create, presigned PUT, complete; failures stay pending for retry", async () => {
  const { createAccountCaptureSink } = await import("../src/xr-capture.js");
  /** @type {Map<string, {blob:Blob,meta:unknown}>} */ const saved = new Map(); let n = 0;
  const pending = { upload: async (c) => { const id = `p${n++}`; saved.set(id, c); return { id }; }, list: async () => [...saved].map(([id, v]) => ({ id, ...v })), remove: async (id) => { saved.delete(id); } };
  const calls = []; let failPut = true;
  const fetchImpl = /** @type {typeof fetch} */ (async (url, init) => { calls.push(`${init?.method ?? "GET"} ${url}`); if (String(url).endsWith("/v1/captures")) return new Response(JSON.stringify({ captureId: "c1", uploadUrl: "https://s3.example/put", expiresIn: 900 }), { status: 201 }); if (String(url).startsWith("https://s3")) return new Response(null, { status: failPut ? 500 : 200 }); return new Response(JSON.stringify({ ok: true }), { status: 200 }); });
  const sink = createAccountCaptureSink({ apiBase: "https://api.example/", getAccessToken: () => "tok", fetchImpl, pending });
  const meta = { inputKind: "xr", purpose: "play", map: { beatSaverMapId: "1dcf4", difficulty: "Easy", mode: "boxing" }, durationSec: 60 };
  await assert.rejects(sink.upload({ blob: new Blob([new Uint8Array(100)]), meta }), /capture_put_failed:500/);
  assert.equal(saved.size, 1, "a failed upload stays pending");
  failPut = false;
  assert.equal(await sink.retryPending(), 1);
  assert.equal(saved.size, 0);
  assert.deepEqual(calls.slice(-3), ["POST https://api.example/v1/captures", "PUT https://s3.example/put", "POST https://api.example/v1/captures/c1/complete"]);
});
