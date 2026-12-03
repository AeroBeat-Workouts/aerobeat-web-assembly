// @ts-check
// VR Boxing data harness (node, no browser; judges the VR chart ruleset boxing_collider_vr_v1, m5ix.25): realistic punches (scripts/vr-boxing-kinematics.js) at
// 72 Hz through the REAL xrTposeCalibration + xrModeCalibration + xrEquipmentFrame and the REAL gameplay
// coordinator in camera-free XR Play (input "xr"), with the assembly's real Boxing collider settings.
// For every punch it reports the verdict and, for misses, which gate rejects it (no geometric contact,
// direction, speed), using the same exported collision/pose functions the coordinator uses.
//   node scripts/vr-boxing-harness.mjs [--heights=1.6,1.75,1.9] [--speeds=2.5,4,6] [--errors=-60,0,60] [--tpose=forwardDeg,raiseM] [--hz=72] [--calibration=old] [--json]
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { pushPoseHistory, resolvePoseAt, resolvePoseAnchorAt, resolvedGloveObbContactsBoxingTarget } from "@aerobeat/web-gameplay/equipment-pose-collision.js";
import { resolveGloveColliderParts } from "@aerobeat/web-contracts";
// --calibration=old compares against a saved copy of the previous calibration (.tmp/xr-equipment-source.orig.js, from git).
const { xrBoxingTargetWorldY, xrEquipmentFrame, xrIdentityEquipmentProjector, xrModeCalibration, xrTposeCalibration } = await import(process.argv.includes("--calibration=old") ? "../.tmp/xr-equipment-source.orig.js" : "../src/xr-equipment-source.js");
import { gameplayBoxingColliderSettings } from "../src/gameplay-visual-runtime.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { athlete, bodyToGrip, guardPoint, headPose, punchMotion, tposeGrips } from "./vr-boxing-kinematics.js";

const arg = (name, fallback) => { const hit = process.argv.find((a) => a.startsWith(`--${name}=`)); return hit ? hit.split("=")[1].split(",").map(Number) : fallback; };
const HEIGHTS = arg("heights", [1.6, 1.75, 1.9]), SPEEDS = arg("speeds", [2.5, 4, 6]), ERRORS = arg("errors", [-60, 0, 60]);
const [FORWARD_DEG, RAISE_M] = arg("tpose", [0, 0]);
const STYLES = [{ hookOutDeg: 30, uppercutEndDeg: 75 }, { hookOutDeg: 55, uppercutEndDeg: 50 }]; // long and tight variants // sloppy T-pose: arms forward (deg), hands raised (m)
const JSON_OUT = process.argv.includes("--json");
const HASH = "a".repeat(64), CONFIG = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) });
const LEASE = Object.freeze({ schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: "harness", generation: 1, state: "owned", resources: ["audio"] });
const FRAME_MS = 1000 / (arg("hz", [72])[0]), BEAT_MS = 2000; // Quest 2: 72 Hz (--hz=15 approximates the headless emulator)
const SETTINGS = gameplayBoxingColliderSettings(defaultAeroGameSetupSnapshot);
const VOLUME = { scale: SETTINGS.colliderScale, depthForward: SETTINGS.colliderDepthForward, depthBackward: SETTINGS.colliderDepthBackward, depthBackwardAthleteFacing: SETTINGS.colliderDepthBackwardAthleteFacing };
/** Converter columns (aerobeat-web-content-authoring converter spatialTarget): every family on the punching hand's own side (0.1.1: hooks too, inner column). */
const COLUMN = { straight: { left: 1, right: 2 }, hook: { left: 1, right: 2 }, uppercut: { left: 1, right: 2 } };
const ROWS = { straight: [0], hook: [0, 1, 2], uppercut: [0, 1] };

function variant() { return { variantId: "h", chartId: "h-chart", mode: "boxing", rulesetId: "boxing_collider_vr_v1", recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } }; }

/**
 * Run one punch through the real coordinator. Returns the verdict, the pose histories it built and
 * the target the judge used (read back from the same rules: x = column, y = height tuning).
 */
export function runPunch({ heightM, family, hand, row, speed, errorMs, held = false, tuning = null, sloppy = {}, style = {} }) {
  const a = athlete(heightM);
  const body = xrTposeCalibration(tposeGrips(a, sloppy), headPose(a));
  if (!body) throw new Error("T-pose rejected");
  const cal = xrModeCalibration(body, "boxing");
  const column = COLUMN[family][hand], cell = row * 4 + column;
  // The product's VR target anchor (<aero-game>.boxingHeightTuning: xrBoxingTargetWorldY), unless a test overrides it.
  const anchorY = tuning?.y ?? (typeof xrBoxingTargetWorldY === "function" ? xrBoxingTargetWorldY(cal) : 1);
  // Where the judge's target really is, in the athlete's body frame (the calibration may be off).
  const fwd = { x: -Math.sin(cal.facingYawRad), z: -Math.cos(cal.facingYawRad) }, rgt = { x: Math.cos(cal.facingYawRad), z: -Math.sin(cal.facingYawRad) };
  const lateral = (column - 1.5) * cal.cellMetres;
  const targetWorld = { x: cal.bodyCentreM.x + rgt.x * lateral + fwd.x * cal.hitPlaneDistanceM, z: cal.bodyCentreM.z + rgt.z * lateral + fwd.z * cal.hitPlaneDistanceM };
  const targetBody = { right: targetWorld.x, up: cal.shoulderHeightM + (anchorY - 1) * cal.cellMetres, forward: -targetWorld.z };
  const motion = punchMotion(a, family, hand, targetBody, targetBody.forward, speed, style);
  const other = hand === "left" ? "right" : "left";
  const grips = (songMs) => {
    const own = held ? { p: { right: targetBody.right, up: targetBody.up, forward: targetBody.forward - 0.06 }, thumb: { right: 0, up: 1, forward: 0 } } : motion.at(songMs - BEAT_MS - errorMs);
    const rest = { p: guardPoint(a, other), thumb: { right: 0, up: 1, forward: 0 } };
    return { [hand]: bodyToGrip(a, hand, own), [other]: bodyToGrip(a, other, rest) };
  };
  const event = { schema: "aerobeat/resolved_content_event", version: 3, variantId: "h", chartId: "h-chart", eventId: `${family}-${hand}`, sourceEventIds: ["s"], centerTimestampMs: BEAT_MS, type: `${family}_${hand}`, spatialTarget: { targetCell: cell, acceptedSubcells: [], sourceCell: -1, ...(family === "hook" ? { entryDirection: hand === "left" ? "right" : "left" } : family === "uppercut" ? { entryDirection: "up" } : {}) } };
  const g = createAeroGameplaySessionCoordinator({ sessionId: "h", instanceId: "harness", countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
  g.configureContent({ packageId: "h", selectedVariant: variant(), resolvedEvents: [event], profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "p", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, boxingColliderSettings: SETTINGS });
  g.setLeaseSnapshot(LEASE);
  g.requestStart(1, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
  if (typeof g.setBoxingHeightTuning === "function") g.setBoxingHeightTuning({ shoulderWorldY: anchorY, offsets: { straight: 0, hook: 0, uppercut: 0, guard: 0, knee: 0, ...(tuning?.offsets ?? {}) } });
  let wall = 10, seq = 0; /** @type {Record<string, ReadonlyArray<any>>} */ const hist = { left: Object.freeze([]), right: Object.freeze([]) };
  const step = (songMs, playing) => {
    wall += FRAME_MS;
    const frame = xrEquipmentFrame({ mode: "boxing", grips: grips(songMs), head: headPose(a), depth: true, calibration: cal, configIdentity: CONFIG, identity: { frameSequence: ++seq, timestampMs: wall, sourceIdentity: "h:1", calibrationId: "h-cal:1" } });
    if (!frame) throw new Error("no frame");
    g.advance({ timestampMs: wall, clock: { contextTimeSeconds: wall / 1000, positionSeconds: songMs / 1000, playing }, input: frame.input, equipmentPoses: frame.equipmentPoses, lease: LEASE });
    if (playing) { hist.left = pushPoseHistory(hist.left, frame.equipmentPoses[0], songMs, 2000); hist.right = pushPoseHistory(hist.right, frame.equipmentPoses[1], songMs, 2000); }
  };
  step(0, false); g.requestStart(wall + 1); wall += 1;
  for (let i = 0; i < 30 && g.getSnapshot().session.state !== "playing"; i += 1) step(0, false);
  if (g.getSnapshot().session.state !== "playing") throw new Error(`state ${g.getSnapshot().session.state}`);
  for (let songMs = 1000; songMs <= BEAT_MS + 1300; songMs += FRAME_MS) step(songMs, true);
  const j = g.getJudgements()[0];
  g.destroy();
  const target = { centerTimestampMs: BEAT_MS, x: column, y: anchorY, halfSize: 0.65, halfDepth: 0.35 };
  return { a, cal, cell, column, motion, verdict: j?.result ?? "none", offsetMs: j?.timingOffsetMs ?? null, history: hist[hand], target, targetBody };
}

/** Velocity (WU/s) over +/-40 ms around t, exactly as the coordinator's xrPunchQualifies. */
function velocityAt(history, t) {
  const from = Math.max(history[0].t, t - 40), to = Math.min(history[history.length - 1].t, t + 40), A = resolvePoseAnchorAt(history, from), B = resolvePoseAnchorAt(history, to), dt = (to - from) / 1000;
  return { vx: (B.x - A.x) / dt, vy: (B.y - A.y) / dt, vz: (B.z - A.z) / dt };
}
function share(family, hand, v) { const speed = Math.hypot(v.vx, v.vy, v.vz), along = family === "straight" ? -v.vz : family === "uppercut" ? v.vy : hand === "left" ? v.vx : -v.vx; return { speed, share: speed ? along / speed : 0 }; }

/** Per-gate diagnosis on the judge's own geometry: contact times, the first contact's speed/direction, any qualifying contact. */
export function diagnose(run, family, hand) {
  const { history, target, cal } = run;
  const contacts = [];
  for (let t = BEAT_MS - 180; t <= BEAT_MS + 1000; t += 2) { const pose = resolvePoseAt(history, t); if (resolvedGloveObbContactsBoxingTarget(target, pose, t, 1000, VOLUME)) contacts.push(t); }
  // Closest approach between the glove cylinder and the note (WU) when no contact.
  let closest = Infinity, closestT = null;
  if (!contacts.length) for (let t = BEAT_MS - 180; t <= BEAT_MS + 400; t += 4) {
    const pose = resolvePoseAt(history, t), z = (t - BEAT_MS) * 0.006, [c] = resolveGloveColliderParts(pose, VOLUME);
    const zIn = z >= Math.min(c.start.z, c.end.z) - c.radius && z <= Math.max(c.start.z, c.end.z) + c.radius ? 0 : Math.min(Math.abs(z - c.start.z), Math.abs(z - c.end.z));
    const dx = Math.max(0, Math.abs(c.start.x - target.x) - target.halfSize - c.radius), dy = Math.max(0, Math.abs(c.start.y - target.y) - target.halfSize - c.radius), d = Math.hypot(dx, dy, zIn);
    if (d < closest) { closest = d; closestT = t; }
  }
  const at = (t) => { const v = velocityAt(history, t), s = share(family, hand, v); return { t: t - BEAT_MS, speedWu: +s.speed.toFixed(2), speedMs: +(s.speed * cal.cellMetres).toFixed(2), share: +s.share.toFixed(2), qualifies: s.speed >= 3 && s.share >= (family === "hook" ? 0.4 : 0.45) }; };
  const first = contacts.length ? at(contacts[0]) : null;
  const anyQualifying = contacts.map(at).find((c) => c.qualifies) ?? null;
  // Where the glove is when it passes the target height/lane (body metres), for geometry reporting.
  let peak = { speed: 0, t: 0 }; for (let t = BEAT_MS - 400; t <= BEAT_MS + 200; t += 2) { const v = velocityAt(history, t), s = Math.hypot(v.vx, v.vy, v.vz); if (s > peak.speed) peak = { speed: s, t }; }
  const peakAnchor = resolvePoseAnchorAt(history, peak.t);
  const gate = run.verdict === "hit" ? "hit" : !contacts.length ? "no_contact" : !anyQualifying ? (first && first.speedWu < 3 ? "speed" : "direction") : "first_contact_rejected";
  return { gate, contacts: contacts.length ? [contacts[0] - BEAT_MS, contacts[contacts.length - 1] - BEAT_MS] : null, first, anyQualifying, closestWu: Number.isFinite(closest) ? +closest.toFixed(3) : null, closestAtMs: closestT === null ? null : closestT - BEAT_MS, peak: { t: peak.t - BEAT_MS, ms: +(peak.speed * cal.cellMetres).toFixed(2), judgeZ: +peakAnchor.z.toFixed(2), forwardM: +(-cal.bodyCentreM.z + cal.hitPlaneDistanceM - peakAnchor.z * cal.cellMetres).toFixed(3), heightM: +(cal.shoulderHeightM + (peakAnchor.y - 1) * cal.cellMetres).toFixed(3) } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rows = [];
  for (const heightM of HEIGHTS) {
    const a = athlete(heightM), sloppy = { forwardDeg: FORWARD_DEG, raiseM: RAISE_M }, body = xrTposeCalibration(tposeGrips(a, sloppy), headPose(a)), cal = xrModeCalibration(body, "boxing"), aimForwardM = -cal.bodyCentreM.z + cal.hitPlaneDistanceM;
    console.log(`\n== athlete ${heightM} m: eyes ${a.eyesM.toFixed(2)}, chin ${a.chinM.toFixed(2)}, shoulders ${a.shoulderM.toFixed(2)}, chest ${a.chestM.toFixed(2)}; T-pose (arms ${FORWARD_DEG} deg forward, raised ${RAISE_M} m) grip span ${body.armSpanM.toFixed(2)}, centre ${(-cal.bodyCentreM.z).toFixed(2)} m ahead of the shoulders -> calibrated shoulder ${cal.shoulderHeightM.toFixed(2)} m, cell ${cal.cellMetres.toFixed(3)} m, hit plane ${aimForwardM.toFixed(3)} m ahead of the shoulder line (reach ${a.reachM.toFixed(2)} m); targets at ${(cal.shoulderHeightM + (xrBoxingTargetWorldY(cal) - 1) * cal.cellMetres).toFixed(3)} m (shoulders ${cal.shoulderHeightM.toFixed(3)}, chin ${a.chinM.toFixed(3)}, chest ${a.chestM.toFixed(3)}), lanes x = +/-${(0.5 * cal.cellMetres).toFixed(2)} m`);
    for (const family of /** @type {const} */ (["straight", "hook", "uppercut"])) for (const hand of /** @type {const} */ (["left", "right"])) for (const row of ROWS[family].slice(0, 1)) for (const speed of SPEEDS) for (const errorMs of ERRORS) for (const [si, style] of STYLES.entries()) {
      if (family === "straight" && si > 0) continue;
      const run = runPunch({ heightM, family, hand, row, speed, errorMs, sloppy, style });
      const d = diagnose(run, family, hand);
      rows.push({ heightM, family, hand, cell: run.cell, speed, errorMs, style: si, verdict: run.verdict, ...d, strokeMs: Math.round(run.motion.strokeMs), aimMissM: +run.motion.aimDistanceM.toFixed(3) });
    }
    const held = runPunch({ heightM, family: "straight", hand: "left", row: 0, speed: 4, errorMs: 0, held: true, sloppy });
    rows.push({ heightM, family: "held", hand: "left", cell: held.cell, verdict: held.verdict, ...diagnose(held, "straight", "left") });
  }
  if (JSON_OUT) console.log(JSON.stringify(rows, null, 1));
  else for (const r of rows) console.log(`${r.heightM} ${String(r.family).padEnd(8)} s${r.style ?? "-"} ${r.hand.padEnd(5)} cell ${r.cell} ${r.speed ?? "-"} m/s err ${r.errorMs ?? 0} ms -> ${r.verdict.padEnd(4)} gate ${r.gate.padEnd(22)} contact ${JSON.stringify(r.contacts)} first ${JSON.stringify(r.first)} anyQ ${r.anyQualifying ? r.anyQualifying.t : "-"} closest ${r.closestWu ?? "-"}@${r.closestAtMs ?? "-"} peak ${JSON.stringify(r.peak)} aimMiss ${r.aimMissM ?? "-"}`);
  const summary = {}; for (const r of rows) { const k = `${r.heightM} ${r.family}${r.family === "straight" || r.family === "held" ? "" : r.style ? " tight" : " long"}`; summary[k] ??= { n: 0, hit: 0, gates: {} }; summary[k].n += 1; if (r.verdict === "hit") summary[k].hit += 1; summary[k].gates[r.gate] = (summary[k].gates[r.gate] ?? 0) + 1; }
  console.log("\nSUMMARY"); for (const [k, v] of Object.entries(summary)) console.log(`${k.padEnd(14)} ${v.hit}/${v.n} hit  ${JSON.stringify(v.gates)}`);
}
