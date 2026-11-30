// @ts-check
// Deterministic VR judge cost: camera-free XR Play (input "xr") on a dense Flow chart (default
// 8 notes/s), both controllers swinging, 90 Hz frames through the real gameplay coordinator.
// Prints per-advance p50/p95/p99 ms (node, unthrottled). Budget check: --budget-p95-ms=N.
import { createAeroGameplaySessionCoordinator, defaultFlowColliderSettings } from "@aerobeat/web-gameplay";
import { createXrCalibration, xrEquipmentFrame } from "../src/xr-equipment-source.js";
const arg = (n, d) => { const h = process.argv.find((a) => a.startsWith(`--${n}=`)); return h ? Number(h.split("=")[1]) : d; };
const nps = arg("nps", 8), seconds = arg("seconds", 20), budget = arg("budget-p95-ms", NaN);
const HASH = "a".repeat(64), CONFIG = { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) };
const LEASE = { schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: "perf", generation: 1, state: "owned", resources: ["audio"] };
const variant = { variantId: "perf", chartId: "perf-chart", mode: "flow", rulesetId: "flow_colliders_v1", recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } };
const dirs = ["down", "up", "left", "right"], events = [];
for (let i = 0; i < nps * seconds; i++) events.push({ schema: "aerobeat/resolved_content_event", version: 3, variantId: "perf", chartId: "perf-chart", eventId: `n${i}`, sourceEventIds: [`s${i}`], centerTimestampMs: 2000 + i * 1000 / nps, type: "note", hand: i % 2 ? "right" : "left", placement: [4, 5, 6, 7, 1, 2, 9, 10][i % 8], direction: dirs[i % 4] });
const g = createAeroGameplaySessionCoordinator({ sessionId: "perf", instanceId: "perf", countdownStepMs: 1 });
g.configureContent({ packageId: "perf", selectedVariant: variant, resolvedEvents: events, profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "p", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, flowColliderSettings: defaultFlowColliderSettings });
g.setLeaseSnapshot(LEASE);
const cal = createXrCalibration();
g.requestStart(1, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
let wall = 10, seq = 0; const step = (songMs, playing) => { wall += 1000 / 90; const t = songMs / 1000, y = 1.4 + 0.35 * Math.sin(t * 6), x = 0.3 * Math.cos(t * 3);
  const f = xrEquipmentFrame({ mode: "flow", grips: { left: { position: { x: -0.2 + x, y, z: -0.45 }, orientation: { x: Math.sin(0.5), y: 0, z: 0, w: Math.cos(0.5) } }, right: { position: { x: 0.2 - x, y: 2.8 - y, z: -0.45 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } }, depth: true, calibration: cal, configIdentity: CONFIG, identity: { frameSequence: ++seq, timestampMs: wall, sourceIdentity: "perf", calibrationId: "perf-cal" } });
  const t0 = performance.now(); g.advance({ timestampMs: wall, clock: { contextTimeSeconds: wall / 1000, positionSeconds: songMs / 1000, playing }, input: f.input, equipmentPoses: f.equipmentPoses, lease: LEASE }); return performance.now() - t0; };
step(0, false); g.requestStart(wall + 1); wall += 1; for (let i = 0; i < 30 && g.getSnapshot().session.state !== "playing"; i++) step(0, false);
const times = []; for (let ms = 0; ms < seconds * 1000; ms += 1000 / 90) times.push(step(ms, true));
times.sort((a, b) => a - b); const q = (p) => +times[Math.floor(p * (times.length - 1))].toFixed(3);
const out = { frames: times.length, nps, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +times.at(-1).toFixed(3), judgements: g.getJudgements().length, state: g.getSnapshot().session.state };
console.log(JSON.stringify(out));
if (Number.isFinite(budget)) { console.log(`${out.p95 <= budget ? "PASS" : "FAIL"} advance p95 ${out.p95} ms <= ${budget} ms`); if (out.p95 > budget) process.exit(1); }
