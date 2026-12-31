// @ts-check
// VR slice 0: synthetic XR controller swings (90 Hz, stamped at frame time)
// drive the UNCHANGED gameplay coordinator through the Visual Test purpose.
import test from "node:test";
import assert from "node:assert/strict";
import { createAeroGameplaySessionCoordinator, defaultBoxingColliderSettings, defaultFlowColliderSettings } from "@aerobeat/web-gameplay";
import { equipmentEulerDegreesToQuaternion, isBuiltGameplayInput, isGameplayEvidenceSnapshot, multiplyEquipmentQuaternions, resolveSaberCapsule } from "@aerobeat/web-contracts";
import { createXrCalibration, defaultXrCalibration, xrCalibrationFromHead, xrEquipmentFrame, xrIdentityEquipmentProjector, xrPointToJudge, xrRenderEquipmentPoses, xrMergeHandInput, xrModeCalibration, xrRendererRig, xrOrientationToJudge, xrSaberGripPose, xrSaberScale, xrSaberTipFromGripM, xrTposeCalibration } from "../src/xr-equipment-source.js";
import { createXrKneeHandSequenceRuntimeConfig } from "../src/knee-hand-sequence-runtime.js";
import { activeWorkoutHand, workoutEquipmentPosesMatch } from "../src/workout-modifiers.js";

const HASH = "a".repeat(64);
const CONFIG_IDENTITY = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) });
const INSTANCE = "xr-slice-0";
const AUDIO_ONLY_LEASE = Object.freeze({ schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: INSTANCE, generation: 1, state: "owned", resources: ["audio"] });
const FRAME_MS = 1000 / 90;
const WALL_OFFSET_MS = 12_345; // XR frame callback time differs from song time.
const calibration = createXrCalibration(); // defaults: shoulder 1.4 m, span 1.6 m => 0.4 m per WU
const cell = calibration.cellMetres;

/** Axis-angle quaternion about +X (pitch up from the grip's -Z forward). */
const pitch = (degrees) => { const half = degrees * Math.PI / 360; return Object.freeze({ x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) }); };
const IDENTITY = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
/** Reference-space metres for a judge-space XY point (facing -Z, body centre at origin). */
const metres = (jx, jy, forwardM) => Object.freeze({ x: (jx - 1.5) * cell, y: calibration.shoulderHeightM + (jy - 1) * cell, z: -forwardM });
const lerp = (a, b, p) => a + (b - a) * Math.max(0, Math.min(1, p));

function variant(mode) {
  return { variantId: `xr-${mode}`, chartId: `xr-${mode}-chart`, mode, rulesetId: mode === "flow" ? "flow_colliders_v1" : "boxing_collider_vr_v1", recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: HASH }, provenance: { kind: "imported" } };
}

/**
 * Run one Visual Test session where `grips(songMs)` returns both controller
 * grip poses. Every XR frame is one advance at 90 Hz.
 */
function play(mode, event, grips) {
  const coordinator = createAeroGameplaySessionCoordinator({ sessionId: `xr-${mode}-${event.eventId}`, instanceId: INSTANCE, countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
  const selectedVariant = variant(mode);
  coordinator.configureContent({ packageId: "xr-fixture", selectedVariant, resolvedEvents: [{ schema: "aerobeat/resolved_content_event", version: 3, variantId: selectedVariant.variantId, chartId: selectedVariant.chartId, sourceEventIds: [`source-${event.eventId}`], ...event }], profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "profile", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, ...(mode === "flow" ? { flowColliderSettings: defaultFlowColliderSettings } : { boxingColliderSettings: defaultBoxingColliderSettings }) }, { purpose: "visual_test" });
  assert.equal(coordinator.requestStart(WALL_OFFSET_MS, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "visual_test" }).accepted, true);
  const interaction = Object.freeze({ schema: "aerobeat/visual_test_interaction", version: 1, mode: "production_judgement", epoch: 1, activationTimelineMs: 500 });
  let frameSequence = 0;
  for (let songMs = 500; songMs <= 2100; songMs += FRAME_MS) {
    const frameTimeMs = WALL_OFFSET_MS + songMs;
    const frame = xrEquipmentFrame({ mode, grips: grips(songMs), calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: ++frameSequence, timestampMs: frameTimeMs, sourceIdentity: "xr-controllers:1", calibrationId: "xr-calibration:1" } });
    assert.ok(frame, "both grips present");
    coordinator.advance({ timestampMs: frameTimeMs, clock: { contextTimeSeconds: frameTimeMs / 1000, positionSeconds: songMs / 1000, playing: true }, input: frame.input, equipmentPoses: frame.equipmentPoses, interaction, lease: AUDIO_ONLY_LEASE });
  }
  const judgements = coordinator.getJudgements().map((entry) => ({ eventId: entry.eventId, result: entry.result, diagnostics: [...entry.diagnostics] }));
  coordinator.destroy();
  return judgements;
}

/** Flow: left saber swings down through column `jx`, wrist rotating from 110 deg to 30 deg pitch; right hand rests low. */
const flowSwing = (jx) => (songMs) => {
  const p = (songMs - 880) / 200;
  return { left: { position: metres(jx, lerp(2.25, -0.75, p), 0.45), orientation: pitch(lerp(110, 30, p)) }, right: { position: metres(3.4, -0.4, 0.2), orientation: pitch(-60) } };
};
/** Boxing: left glove punches from a low guard to judge (jx, 1) and retracts; right stays in guard. */
const boxingPunch = (jx) => (songMs) => {
  const out = songMs < 990 ? (songMs - 900) / 90 : songMs < 1060 ? 1 : 1 - (songMs - 1060) / 90;
  return { left: { position: metres(lerp(1.9, jx, out), lerp(0.2, 1, out), lerp(0.2, 0.6, out)), orientation: IDENTITY }, right: { position: metres(1.6, 0.2, 0.2), orientation: IDENTITY } };
};
const FLOW_NOTE = Object.freeze({ eventId: "flow-down", centerTimestampMs: 1000, type: "note", hand: "left", placement: 5, direction: "down" });
const PUNCH = Object.freeze({ eventId: "straight-left", centerTimestampMs: 1000, type: "straight_left", spatialTarget: Object.freeze({ targetCell: 5, acceptedSubcells: Object.freeze([]), sourceCell: -1 }) });

/** Quaternions equal up to sign and float normalization error. @param {{x:number,y:number,z:number,w:number}} a @param {{x:number,y:number,z:number,w:number}} b @param {string} message */
const assertQuatClose = (a, b, message) => { const d = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w); assert.ok(Math.abs(1 - d) < 1e-12, `${message} ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); };
test("calibration maps local-floor metres into judge WU", () => {
  assert.equal(cell, defaultXrCalibration.armSpanM / 4);
  const tLeft = xrPointToJudge(calibration, { x: -0.8, y: 1.4, z: -0.45 });
  const tRight = xrPointToJudge(calibration, { x: 0.8, y: 1.4, z: -0.45 });
  assert.deepEqual([tLeft.x, tLeft.y, tLeft.z, tRight.x, tRight.y], [-0.5, 1, 0, 3.5, 1], "T-pose wrists span the grid edges at shoulder row, on the hit plane");
  // Facing +X (yaw -90 deg) with the body at (2, 3): a point 0.4 m to the athlete's right is one column right.
  const turned = createXrCalibration({ facingYawRad: -Math.PI / 2, bodyCentreM: { x: 2, z: 3 } });
  const right = xrPointToJudge(turned, { x: 2.45, y: 1.4, z: 3.4 });
  assert.ok(Math.abs(right.x - 2.5) < 1e-9 && Math.abs(right.y - 1) < 1e-9 && Math.abs(right.z) < 1e-9);
  assert.throws(() => createXrCalibration({ armSpanM: 0 }), /xr_calibration_invalid/u);
});

test("source emits strict evidence and real controller orientation", () => {
  const frame = xrEquipmentFrame({ mode: "flow", grips: { left: { position: metres(1, 1, 0.45), orientation: pitch(60) }, right: { position: metres(2, 1, 0.45), orientation: IDENTITY } }, calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 1, timestampMs: 10, sourceIdentity: "xr:1", calibrationId: "cal:1" } });
  assert.ok(frame);
  assert.equal(isGameplayEvidenceSnapshot(frame.input.latestEvidence), true);
  assert.deepEqual(Object.keys(frame.input), ["sourceIdentity", "calibration", "tracking", "countdownFrozen", "latestEvidence", "straightQualifications"]);
  const [left, right] = frame.equipmentPoses;
  // The saber root sits just behind the grip along the blade (hilt in the hand): pitched 60 deg up, it is slightly below row 1.
  assert.ok(Math.abs(left.anchor.x - 1) < 1e-9 && left.anchor.y < 1 && left.anchor.y > 0.6 && left.anchor.z === 0, JSON.stringify(left.anchor));
  // Blade follows the grip's forward axis: pitched 60 deg up => (0, sin60, -cos60); flat forward => (0, 0, -1).
  const leftAxis = resolveSaberCapsule(left).axis; const rightAxis = resolveSaberCapsule(right).axis;
  assert.ok(Math.abs(leftAxis.x) < 1e-9 && Math.abs(leftAxis.y - Math.sin(Math.PI / 3)) < 1e-9 && Math.abs(leftAxis.z + 0.5) < 1e-9, JSON.stringify(leftAxis));
  assert.ok(Math.abs(rightAxis.y) < 1e-9 && Math.abs(rightAxis.z + 1) < 1e-9, "forward-held saber points down the track (no wrist-vs-shoulder angle field)");
  assert.equal(xrEquipmentFrame({ mode: "flow", grips: { left: null, right: { position: metres(2, 1, 0), orientation: IDENTITY } }, calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 2, timestampMs: 11, sourceIdentity: "xr:1", calibrationId: "cal:1" } }), null, "a lost controller yields no frame");
});

test("Flow: downward controller swing through the note is a real hit", () => {
  assert.deepEqual(play("flow", FLOW_NOTE, flowSwing(1)), [{ eventId: "flow-down", result: "hit", diagnostics: [] }]);
});

test("Flow: the same swing in the wrong column misses", () => {
  assert.deepEqual(play("flow", FLOW_NOTE, flowSwing(3)), [{ eventId: "flow-down", result: "miss", diagnostics: ["wrong_collider"] }]);
});

test("Flow: an upward swing through a down note misses on direction", () => {
  const upward = (songMs) => flowSwing(1)(1880 - songMs);
  const [judgement] = play("flow", FLOW_NOTE, upward);
  assert.equal(judgement.result, "miss");
  assert.deepEqual(judgement.diagnostics, ["wrong_direction"]);
});

test("Boxing: glove punch to the target is a real hit", () => {
  assert.deepEqual(play("boxing", PUNCH, boxingPunch(1)), [{ eventId: "straight-left", result: "hit", diagnostics: [] }]);
});

test("Boxing: a punch to the wrong lane misses", () => {
  const [judgement] = play("boxing", PUNCH, boxingPunch(3.2));
  assert.equal(judgement.result, "miss");
});

// VR slice 1: the renderer rig places reference-space metres exactly where the judge puts them.
const rigPoint = (rig, p) => { const r = rig.yawDegrees * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), x = p.x * rig.scale, y = p.y * rig.scale, z = p.z * rig.scale; return { x: rig.position.x + c * x + s * z, y: rig.position.y + y, z: rig.position.z - s * x + c * z }; };
test("renderer rig maps reference metres onto presentation space = judge - (1.5, 0, 0)", () => {
  for (const cal of [calibration, createXrCalibration({ facingYawRad: 0.7, bodyCentreM: { x: 0.4, z: -1.2 }, shoulderHeightM: 1.5, armSpanM: 1.8, hitPlaneDistanceM: 0.3 })]) {
    const rig = xrRendererRig(cal);
    assert.ok(Math.abs(rig.scale - 1 / cal.cellMetres) < 1e-12);
    assert.equal(rig.hitPlaneDistanceM, cal.hitPlaneDistanceM, "rig carries the hit-plane distance for the floor join");
    for (const p of [{ x: 0, y: 0, z: 0 }, { x: 0.3, y: 1.6, z: -0.5 }, { x: -1.1, y: 0.9, z: 2 }]) {
      const judge = xrPointToJudge(cal, p), world = rigPoint(rig, p);
      assert.ok(Math.abs(world.x - (judge.x - 1.5)) < 1e-9 && Math.abs(world.y - judge.y) < 1e-9 && Math.abs(world.z - judge.z) < 1e-9, JSON.stringify({ judge, world }));
    }
  }
});
test("head recentre: shoulders 25 cm below the eyes, facing the head yaw", () => {
  const half = 0.5 * Math.PI / 4; // head turned 45 deg left
  const cal = xrCalibrationFromHead({ position: { x: 0.2, y: 1.7, z: -0.3 }, orientation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } });
  assert.ok(Math.abs(cal.shoulderHeightM - 1.45) < 1e-12 && Math.abs(cal.facingYawRad - Math.PI / 4) < 1e-9 && cal.bodyCentreM.x === 0.2 && cal.bodyCentreM.z === -0.3);
  const ahead = xrPointToJudge(cal, { x: 0.2 - Math.sin(Math.PI / 4) * cal.hitPlaneDistanceM, y: 1.45, z: -0.3 - Math.cos(Math.PI / 4) * cal.hitPlaneDistanceM });
  assert.ok(Math.abs(ahead.x - 1.5) < 1e-9 && Math.abs(ahead.y - 1) < 1e-9 && Math.abs(ahead.z) < 1e-9, JSON.stringify(ahead));
});
test("render poses keep the measured depth; scored poses stay at Z = 0", () => {
  const frame = xrEquipmentFrame({ mode: "boxing", grips: { left: { position: metres(1, 1, 0.9), orientation: IDENTITY }, right: { position: metres(2, 1, 0.2), orientation: IDENTITY } }, calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 1, timestampMs: 10, sourceIdentity: "xr:1", calibrationId: "cal:1" } });
  const render = xrRenderEquipmentPoses(frame);
  assert.deepEqual(frame.equipmentPoses.map((pose) => pose.anchor.z), [0, 0]);
  assert.deepEqual(render.map((pose) => pose.anchor.z), [frame.judgeDepth.left, frame.judgeDepth.right]);
  assert.ok(render[0].anchor.z !== render[1].anchor.z);
});
test("controller T-pose: span, shoulder height, facing and centre; non-T-poses rejected", () => {
  const head = { position: { x: 0.1, y: 1.65, z: 0.2 } };
  const noHead = xrTposeCalibration({ left: { position: { x: -0.7, y: 1.4, z: 0.2 }, orientation: IDENTITY }, right: { position: { x: 0.9, y: 1.42, z: 0.2 }, orientation: IDENTITY } }, null);
  assert.ok(noHead && Math.abs(noHead.armSpanM - 1.6) < 1e-9 && Math.abs(noHead.shoulderHeightM - 1.41) < 1e-9 && Math.abs(noHead.facingYawRad) < 1e-9 && Math.abs(noHead.bodyCentreM.x - 0.1) < 1e-9, "without a headset the controllers give the body");
  // With the headset: shoulders from the eye height (0.818/0.936 of it), the body just behind the eyes, reach from each shoulder.
  const cal = xrTposeCalibration({ left: { position: { x: -0.7, y: 1.4, z: 0.2 }, orientation: IDENTITY }, right: { position: { x: 0.9, y: 1.42, z: 0.2 }, orientation: IDENTITY } }, head);
  assert.ok(cal && Math.abs(cal.shoulderHeightM - 1.65 * 0.818 / 0.936) < 1e-9 && Math.abs(cal.facingYawRad) < 1e-9 && Math.abs(cal.bodyCentreM.x - 0.1) < 1e-9 && Math.abs(cal.bodyCentreM.z - 0.28) < 1e-9, JSON.stringify(cal));
  assert.ok(Math.abs(cal.armSpanM - 1.6) < 0.03, `span from the shoulders ${cal.armSpanM}`);
  const turned = xrTposeCalibration({ left: { position: { x: 0, y: 1.4, z: 0.8 }, orientation: IDENTITY }, right: { position: { x: 0, y: 1.4, z: -0.8 }, orientation: IDENTITY } }, null);
  assert.ok(turned && Math.abs(turned.facingYawRad - Math.PI / 2) < 1e-9, "left-to-right along -Z means facing -X (turned 90 deg left)");
  assert.equal(xrTposeCalibration({ left: { position: { x: -0.3, y: 1.4, z: 0 }, orientation: IDENTITY }, right: { position: { x: 0.3, y: 1.4, z: 0 }, orientation: IDENTITY } }, head), null, "hands together");
  assert.equal(xrTposeCalibration({ left: { position: { x: -0.8, y: 1.0, z: 0 }, orientation: IDENTITY }, right: { position: { x: 0.8, y: 1.4, z: 0 }, orientation: IDENTITY } }, head), null, "not level");
  assert.equal(xrTposeCalibration({ left: null, right: { position: { x: 0.8, y: 1.4, z: 0 }, orientation: IDENTITY } }, head), null);
});
test("headset becomes the nose anchor for obstacles", () => {
  const frame = xrEquipmentFrame({ mode: "flow", grips: { left: { position: metres(1, 1, 0.45), orientation: IDENTITY }, right: { position: metres(2, 1, 0.45), orientation: IDENTITY } }, head: { position: metres(1.5, 1.625, 0) }, calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 1, timestampMs: 10, sourceIdentity: "xr:1", calibrationId: "cal:1" } });
  const nose = frame.input.latestEvidence.anchors.find((anchor) => anchor.anchor === "nose");
  assert.equal(isGameplayEvidenceSnapshot(frame.input.latestEvidence), true);
  assert.ok(nose && Math.abs(nose.x - 0.5) < 1e-9 && Math.abs(nose.y - (2.5 - 1.625) / 3) < 1e-9, JSON.stringify(nose));
});

// VR slice 4: camera-free XR Play scores the real 3D saber/glove at measured depth.
function playXr(mode, event, grips) {
  const coordinator = createAeroGameplaySessionCoordinator({ sessionId: `xr-play-${mode}-${event.eventId}`, instanceId: INSTANCE, countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
  const selectedVariant = variant(mode);
  coordinator.configureContent({ packageId: "xr-fixture", selectedVariant, resolvedEvents: [{ schema: "aerobeat/resolved_content_event", version: 3, variantId: selectedVariant.variantId, chartId: selectedVariant.chartId, sourceEventIds: [`source-${event.eventId}`], ...event }], profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "profile", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, ...(mode === "flow" ? { flowColliderSettings: defaultFlowColliderSettings } : { boxingColliderSettings: defaultBoxingColliderSettings }) });
  coordinator.setLeaseSnapshot(AUDIO_ONLY_LEASE);
  coordinator.requestStart(WALL_OFFSET_MS, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
  let frameSequence = 0; let wallMs = WALL_OFFSET_MS + 10;
  const step = (songMs, playing) => {
    wallMs += FRAME_MS; const frameTimeMs = wallMs;
    const frame = xrEquipmentFrame({ mode, grips: grips(songMs), depth: true, calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: ++frameSequence, timestampMs: frameTimeMs, sourceIdentity: "xr-play:1", calibrationId: "xr-play-calibration:1" } });
    coordinator.advance({ timestampMs: frameTimeMs, clock: { contextTimeSeconds: frameTimeMs / 1000, positionSeconds: songMs / 1000, playing }, input: frame.input, equipmentPoses: frame.equipmentPoses, lease: AUDIO_ONLY_LEASE });
    return coordinator.getSnapshot().session.state;
  };
  step(0, false);
  assert.equal(coordinator.getSnapshot().session.state, "calibrating");
  coordinator.requestStart(wallMs + 1); wallMs += 1;
  for (let i = 0; i < 20 && coordinator.getSnapshot().session.state !== "playing"; i += 1) step(0, false);
  assert.equal(coordinator.getSnapshot().session.state, "playing", "XR Play reaches playing after its countdown");
  for (let songMs = 500; songMs <= 2100; songMs += FRAME_MS) step(songMs, true);
  const result = { judgements: coordinator.getJudgements().map((entry) => ({ eventId: entry.eventId, result: entry.result })), offsets: coordinator.getJudgements().map((entry) => entry.timingOffsetMs), partitions: coordinator.getSnapshot().scorePartitions.map((p) => p.partitionId) };
  coordinator.destroy();
  return result;
}
/** Left saber swings down through column 1 at `forwardM` in front of the body (blade pitched down the swing). */
const flowSwingAt = (forwardM) => (songMs) => { const p = (songMs - 880) / 240; return { left: { position: metres(1, lerp(2.2, -0.2, p), forwardM), orientation: pitch(lerp(110, 30, p)) }, right: { position: metres(3.4, -0.4, 0.2), orientation: pitch(-60) } }; };
/** Left glove punches straight at column 1 / row 1, reaching `reachM` in front of the body at the beat. */
const punchTo = (reachM) => (songMs) => { const out = songMs < 990 ? (songMs - 900) / 90 : songMs < 1060 ? 1 : 1 - (songMs - 1060) / 90; return { left: { position: metres(lerp(1.4, 1, out), lerp(-0.4, 1, out), lerp(0.15, reachM, out)), orientation: IDENTITY }, right: { position: metres(1.6, 0.2, 0.2), orientation: IDENTITY } }; };

test("VR Play (input xr): a saber swing at the hit plane scores in 3D, into an XR partition", () => {
  const { judgements, partitions } = playXr("flow", FLOW_NOTE, flowSwingAt(0.45));
  assert.deepEqual(judgements, [{ eventId: "flow-down", result: "hit" }]);
  assert.ok(partitions.length === 1 && partitions[0].endsWith("|input:xr"), partitions.join());
});
// 5ovqk: Beat Saber's note box reaches 0.75 m toward the athlete and the blade is 1 m, so a swing just
// behind the body can still reach a note. Out of reach is now beyond the note: the swing 1.7 m past it.
test("VR Play: the same swing 1.7 m beyond the hit plane misses (depth counts, unlike the flattened webcam test)", () => {
  assert.deepEqual(playXr("flow", FLOW_NOTE, flowSwingAt(2.6)).judgements.map((entry) => entry.result), ["miss"]);
});
/** Left glove simply held in the lane at `forwardM` (no punch). */
const heldAt = (forwardM) => () => ({ left: { position: metres(1, 1, forwardM), orientation: IDENTITY }, right: { position: metres(1.6, -0.4, 0.2), orientation: IDENTITY } });
test("VR Play: a real straight punch scores on time; a hand held in the target does not (real punch check)", () => {
  const reached = playXr("boxing", PUNCH, punchTo(0.6)), held = playXr("boxing", PUNCH, heldAt(0.45));
  assert.deepEqual(reached.judgements.map((entry) => entry.result), ["hit"]);
  assert.ok(Math.abs(reached.offsets[0]) < 120, `reaching punch is on time: ${reached.offsets[0]} ms`);
  assert.deepEqual(held.judgements.map((entry) => entry.result), ["miss"], "a glove parked in the target is not a punch");
});
/** Real 3D arcs: hooks sweep in from the side at shoulder height; uppercuts rise from below. */
const arc = (from, to) => (songMs) => { const p = songMs < 900 ? 0 : songMs > 1060 ? 1 : (songMs - 900) / 160, e = p * p * (3 - 2 * p); return { left: { position: { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, z: from.z + (to.z - from.z) * e }, orientation: IDENTITY }, right: { position: metres(1.6, -0.4, 0.2), orientation: IDENTITY } }; };
const HOOK = Object.freeze({ eventId: "hook-left", centerTimestampMs: 1000, type: "hook_left", spatialTarget: Object.freeze({ targetCell: 5, acceptedSubcells: Object.freeze([]), sourceCell: -1, entryDirection: "right" }) });
const UPPERCUT = Object.freeze({ eventId: "uppercut-left", centerTimestampMs: 1000, type: "uppercut_left", spatialTarget: Object.freeze({ targetCell: 5, acceptedSubcells: Object.freeze([]), sourceCell: -1 }) });
test("VR Play: a hook sweeping in from the side scores; the same glove jabbed straight does not", () => {
  assert.deepEqual(playXr("boxing", HOOK, arc(metres(-0.6, 1, 0.15), metres(1.4, 1, 0.5))).judgements.map((entry) => entry.result), ["hit"]);
  assert.deepEqual(playXr("boxing", HOOK, arc(metres(1, 1, -0.2), metres(1, 1, 0.6))).judgements.map((entry) => entry.result), ["miss"], "a straight jab is not a hook");
});
// 0.1.1 (m5ix.23, ShadowBoxr): the left hook's target is on the left hand's own side (inner column 1) and the
// judge checks only the swing direction: inward (toward the midline) at >= 0.4 of glove speed, forward motion allowed.
test("VR Play: own-side hook is direction-only: an inward-and-forward swing scores without starting outside; an outward swing does not", () => {
  assert.equal(HOOK.spatialTarget.targetCell % 4, 1, "left hook target is in the left hand's inner column");
  assert.deepEqual(playXr("boxing", HOOK, arc(metres(0.6, 1, 0.1), metres(1.5, 1, 0.6))).judgements.map((entry) => entry.result), ["hit"], "inward + forward (about 50 degrees off sideways) from inside the lane");
  assert.deepEqual(playXr("boxing", HOOK, arc(metres(1.5, 1, 0.15), metres(0.2, 1, 0.5))).judgements.map((entry) => entry.result), ["miss"], "an outward swing is not a left hook");
  assert.deepEqual(playXr("boxing", HOOK, heldAt(0.45)).judgements.map((entry) => entry.result), ["miss"], "a glove parked in the hook target is not a punch");
});
test("VR Play: an uppercut rising from below scores; a downward chop does not", () => {
  assert.deepEqual(playXr("boxing", UPPERCUT, arc(metres(1, -0.6, 0.2), metres(1, 1.5, 0.45))).judgements.map((entry) => entry.result), ["hit"]);
  assert.deepEqual(playXr("boxing", UPPERCUT, arc(metres(1, 2.6, 0.2), metres(1, 0.5, 0.45))).judgements.map((entry) => entry.result), ["miss"]);
});

test("hand input: controllers win, tracked hands fill in, missing stays missing", () => {
  const grip = { position: { x: 0.2, y: 1.3, z: -0.4 }, orientation: IDENTITY }, hand = { position: { x: -0.2, y: 1.3, z: -0.4 }, orientation: IDENTITY };
  assert.deepEqual(xrMergeHandInput({ left: null, right: grip }, { left: hand, right: hand }), { left: hand, right: grip, sources: { left: "hand", right: "controller" } });
  assert.deepEqual(xrMergeHandInput({ left: null, right: null }, { left: null, right: hand }).sources, { left: null, right: "hand" });
  assert.deepEqual(xrMergeHandInput({ left: null, right: null }, null), { left: null, right: null, sources: { left: null, right: null } });
});

test("VR saber: tip 1 m from the grip, hilt centred in the hand, collider = model length", () => {
  const frame = xrEquipmentFrame({ mode: "flow", grips: { left: { position: metres(1, 1, 0.45), orientation: IDENTITY }, right: { position: metres(2, 1, 0.45), orientation: IDENTITY } }, depth: true, calibration, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 1, timestampMs: 10, sourceIdentity: "xr:1", calibrationId: "cal:1" } });
  const capsule = resolveSaberCapsule(frame.equipmentPoses[0]);
  const gripJudge = xrPointToJudge(calibration, metres(1, 1, 0.45));
  const tipFromGripM = Math.hypot(capsule.end.x - gripJudge.x, capsule.end.y - gripJudge.y, capsule.end.z - gripJudge.z) * cell;
  assert.ok(Math.abs(tipFromGripM - xrSaberTipFromGripM) < 1e-6, `tip ${tipFromGripM} m from the grip`);
  const rootBehindM = Math.hypot(capsule.start.x - gripJudge.x, capsule.start.y - gripJudge.y, capsule.start.z - gripJudge.z) * cell;
  assert.ok(rootBehindM > 0.1 && rootBehindM < 0.16 && capsule.start.z > gripJudge.z, `hilt root ${rootBehindM} m behind the grip`);
  assert.equal(frame.equipmentPoses[0].scale, xrSaberScale(calibration));
});

test("VR geometry per mode: Flow on Beat Saber lanes, Boxing at calibrated punch reach", async () => {
  const { xrModeCalibration, xrFlowLaneMetres, xrFlowHitDistanceM } = await import("../src/xr-equipment-source.js");
  const body = createXrCalibration({ armSpanM: 1.7, shoulderHeightM: 1.45 });
  const flow = xrModeCalibration(body, "flow"), boxing = xrModeCalibration(body, "boxing");
  assert.equal(flow.cellMetres, xrFlowLaneMetres); assert.equal(flow.hitPlaneDistanceM, xrFlowHitDistanceM);
  assert.equal(flow.shoulderHeightM, 1.45, "rows stay tied to the athlete's shoulders");
  assert.ok(Math.abs(xrPointToJudge(flow, { x: -0.9, y: 1.45, z: -0.9 }).x - 0) < 1e-9 && Math.abs(xrPointToJudge(flow, { x: 0.9, y: 1.45, z: -0.9 }).x - 3) < 1e-9, "outer lanes 1.8 m apart, like Beat Saber");
  assert.equal(boxing.cellMetres, 1.7 / 4);
  assert.ok(Math.abs(boxing.hitPlaneDistanceM - 0.875 * (0.85 - 0.18)) < 1e-9, `punch lands at 87.5% of arm reach: ${boxing.hitPlaneDistanceM}`);
  assert.deepEqual(xrModeCalibration(flow, "boxing"), boxing, "switching mode keeps the body measurements");
});

// m5ix.16 (Quest 2 playtest: Boxing notes too high, hooks and uppercuts never connected). Realistic punch
// kinematics (scripts/vr-boxing-kinematics.js: Drillis & Contini body proportions, minimum-jerk strokes,
// published peak glove speeds) at 72 Hz through the real T-pose calibration, XR source and coordinator.
test("VR Boxing: realistic straights, hooks and uppercuts hit at two athlete heights; a held glove does not", async () => {
  const { runPunch } = await import("../scripts/vr-boxing-harness.mjs");
  for (const heightM of [1.6, 1.9]) {
    for (const family of /** @type {const} */ (["straight", "hook", "uppercut"])) for (const hand of /** @type {const} */ (["left", "right"])) for (const speed of [2.5, 6]) for (const errorMs of [-60, 0, 60]) {
      for (const style of family === "straight" ? [{}] : [{ hookOutDeg: 30, uppercutEndDeg: 75 }, { hookOutDeg: 55, uppercutEndDeg: 50 }]) {
        const run = runPunch({ heightM, family, hand, row: 0, speed, errorMs, style, sloppy: { forwardDeg: 20, raiseM: 0.08 } });
        assert.equal(run.verdict, "hit", JSON.stringify({ heightM, family, hand, speed, errorMs, style }));
      }
    }
    assert.equal(runPunch({ heightM, family: "straight", hand: "left", row: 0, speed: 4, errorMs: 0, held: true }).verdict, "miss", "a glove parked in the target is not a punch");
  }
});
test("VR Boxing T-pose with a headset: targets at the athlete's shoulders even when the T-pose is held high and forward", async () => {
  const { athlete, headPose, tposeGrips } = await import("../scripts/vr-boxing-kinematics.js");
  const { xrModeCalibration } = await import("../src/xr-equipment-source.js");
  for (const heightM of [1.6, 1.9]) {
    const a = athlete(heightM), clean = xrTposeCalibration(tposeGrips(a), headPose(a)), sloppy = xrTposeCalibration(tposeGrips(a, { forwardDeg: 20, raiseM: 0.08 }), headPose(a));
    assert.ok(clean && sloppy);
    for (const cal of [clean, sloppy]) {
      assert.ok(Math.abs(cal.shoulderHeightM - a.shoulderM) < 0.01, `shoulders ${cal.shoulderHeightM} vs ${a.shoulderM}`);
      assert.ok(Math.abs(cal.bodyCentreM.z) < 0.01, `body centre on the shoulder line: ${cal.bodyCentreM.z}`);
      const boxing = xrModeCalibration(cal, "boxing");
      assert.ok(boxing.hitPlaneDistanceM > 0.75 * a.reachM && boxing.hitPlaneDistanceM < 0.95 * a.reachM, `targets within reach: ${boxing.hitPlaneDistanceM} of ${a.reachM}`);
    }
  }
});

// m5ix.26 (Derrick's Quest 2 playtest, Dec 2: VR Boxing targets too high). Targets move from the shoulder
// joint (judge Y = 1) to the upper chest (xrBoxingTargetWorldY). The judge (setBoxingHeightTuning) and the
// renderer (heightWorldY) read the same <aero-game>.boxingHeightTuning() value. Both are measured in metres
// above the local-floor: drawn through the real renderer scene model under the real VR rig, judged by
// bisecting where level jabs stop hitting in the real coordinator (the target's vertical hit band is
// symmetric about its centre).
/** One level jab at `heightM` (metres) through the lane of `cell` (column 1) in camera-free XR Play; true when it hits. */
function levelJabHits(cal, tuningY, heightM, cell = 5) {
  const g = createAeroGameplaySessionCoordinator({ sessionId: "jab", instanceId: INSTANCE, countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
  const selectedVariant = { ...variant("boxing"), rulesetId: "boxing_collider_vr_v1" };
  g.configureContent({ packageId: "xr-fixture", selectedVariant, resolvedEvents: [{ schema: "aerobeat/resolved_content_event", version: 3, variantId: selectedVariant.variantId, chartId: selectedVariant.chartId, sourceEventIds: ["s"], eventId: "jab", centerTimestampMs: 1000, type: "straight_left", spatialTarget: { targetCell: cell, acceptedSubcells: [], sourceCell: -1 } }], profileIdentity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "profile", profileVersion: "1", contentHash: HASH, class: "between_run_ruleset", regenerationRequired: false }, boxingColliderSettings: defaultBoxingColliderSettings });
  g.setLeaseSnapshot(AUDIO_ONLY_LEASE);
  g.requestStart(WALL_OFFSET_MS, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
  g.setBoxingHeightTuning({ shoulderWorldY: tuningY, offsets: { straight: 0, hook: 0, uppercut: 0, guard: 0, knee: 0 } });
  const x = (1 - 1.5) * cal.cellMetres;
  // 4 m/s straight forward at a constant height, from 0.25 m short of the hit plane to 0.15 m past it, crossing it on the beat.
  const grips = (songMs) => ({ left: { position: { x, y: heightM, z: -(cal.hitPlaneDistanceM + 4 * (songMs - 1000) / 1000) }, orientation: IDENTITY }, right: { position: { x: 0.25, y: cal.shoulderHeightM - 0.5, z: -0.1 }, orientation: IDENTITY } });
  const reach = (songMs) => { const t = Math.max(-62.5, Math.min(37.5, songMs - 1000)); return grips(1000 + t); };
  let seq = 0, wall = WALL_OFFSET_MS + 10;
  const step = (songMs, playing) => { wall += 1000 / 72; const frame = xrEquipmentFrame({ mode: "boxing", grips: reach(songMs), depth: true, calibration: cal, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: ++seq, timestampMs: wall, sourceIdentity: "jab:1", calibrationId: "jab-cal:1" } }); g.advance({ timestampMs: wall, clock: { contextTimeSeconds: wall / 1000, positionSeconds: songMs / 1000, playing }, input: frame.input, equipmentPoses: frame.equipmentPoses, lease: AUDIO_ONLY_LEASE }); };
  step(0, false); g.requestStart(wall + 1); wall += 1;
  for (let i = 0; i < 20 && g.getSnapshot().session.state !== "playing"; i += 1) step(0, false);
  for (let songMs = 500; songMs <= 2200; songMs += 1000 / 72) step(songMs, true);
  const hit = g.getJudgements()[0]?.result === "hit";
  g.destroy();
  return hit;
}
/** Judged target centre (m): midpoint of the bisected top and bottom edges of the level-jab hit band. */
function judgedTargetHeightM(cal, tuningY, guessM, cell = 5) {
  const edge = (outward) => { let inside = guessM, outside = guessM + outward * 0.8; for (let i = 0; i < 9; i += 1) { const mid = (inside + outside) / 2; if (levelJabHits(cal, tuningY, mid, cell)) inside = mid; else outside = mid; } return (inside + outside) / 2; };
  assert.ok(levelJabHits(cal, tuningY, guessM, cell), `a level jab at the target height hits (cell ${cell})`);
  const top = edge(1), bottom = edge(-1);
  assert.ok(top - bottom > 0.2 && top - bottom < 1.2, `hit band ${bottom.toFixed(3)}..${top.toFixed(3)} m`);
  return { centreM: (top + bottom) / 2, top, bottom };
}
test("VR Boxing target height: upper chest; drawn = judged in metres for every punch row", async () => {
  const { athlete, headPose, tposeGrips } = await import("../scripts/vr-boxing-kinematics.js");
  const { xrModeCalibration, xrBoxingTargetWorldY, xrBoxingTargetHeightOfShoulder } = await import("../src/xr-equipment-source.js");
  const { buildGameplaySceneModel, defaultRendererThemeTokens, defaultRendererTuning } = await import("@aerobeat/web-renderer");
  /** Metres above the floor of a presentation Y under the rig (presentation = rig.position + rig.scale * metres). */
  const floorM = (rig, y) => (y - rig.position.y) / rig.scale;
  // Target height before -> after (m) for standing eye heights 1.50-1.78 m (Drillis & Contini athletes).
  const expected = { "1.5": [1.311, 1.232], "1.6": [1.398, 1.314], "1.64": [1.433, 1.347], "1.7": [1.486, 1.397], "1.78": [1.556, 1.463] };
  for (const [eyeText, [beforeM, afterM]] of Object.entries(expected)) {
    const eye = Number(eyeText), a = athlete(eye / 0.936);
    const cal = xrModeCalibration(xrTposeCalibration(tposeGrips(a), headPose(a)), "boxing"), rig = xrRendererRig(cal);
    assert.ok(Math.abs(cal.shoulderHeightM - beforeM) < 0.002, `eye ${eye}: old target (shoulder joint) ${cal.shoulderHeightM}`);
    const anchorY = xrBoxingTargetWorldY(cal), anchorM = floorM(rig, anchorY);
    assert.ok(Math.abs(anchorM - afterM) < 0.002 && Math.abs(anchorM - cal.shoulderHeightM * xrBoxingTargetHeightOfShoulder) < 1e-9, `eye ${eye}: new target ${anchorM}`);
    assert.ok(anchorM < a.shoulderM - 0.07 && anchorM > a.chestM + 0.07, `eye ${eye}: upper chest, between shoulders ${a.shoulderM} and chest ${a.chestM}`);
    // Drawn: every punch family in every row (cells 1/2, 5/6, 9/10) at the beat, with the VR heightWorldY.
    const targets = [];
    for (const family of ["straight", "hook", "uppercut"]) for (const cell of [1, 2, 5, 6, 9, 10]) { const hand = cell % 4 < 2 ? "left" : "right"; targets.push({ id: `${family}-${cell}`, kind: "punch", hand, family, cell, cells: [], lane: hand, beatCenterMs: 10000, direction: null, judgement: "pending", heightWorldY: anchorY }); }
    const icons = buildGameplaySceneModel({ presentation: "boxing_collider", nowMs: 10000, targets }, defaultRendererThemeTokens, defaultRendererTuning).objects.filter((object) => object.kind === "icon");
    assert.equal(icons.length, targets.length);
    for (const icon of icons) assert.ok(Math.abs(floorM(rig, icon.position.y) - afterM) < 0.002, `eye ${eye} ${icon.targetId}: drawn at ${floorM(rig, icon.position.y)} m`);
    // Judged: the real coordinator's hit band, for the two extreme eye heights (bisection is slow).
    // Every converter row (cells 1, 5, 9 = rows 0, 1, 2) is judged at the same height in VR: the tuning replaces
    // the reach rows (row 0 would otherwise be shoulder + topRowReachWU, row 2 shoulder - bottomRowReachWU).
    if (eye === 1.5 || eye === 1.78) for (const cell of [1, 5, 9]) {
      const judged = judgedTargetHeightM(cal, anchorY, afterM, cell);
      console.log(`# eye ${eye} row ${Math.floor(cell / 4)}: drawn ${afterM} m; judged hit band ${judged.bottom.toFixed(3)}..${judged.top.toFixed(3)} m, centre ${judged.centreM.toFixed(4)} m`);
      assert.ok(Math.abs(judged.centreM - afterM) < 0.01, `eye ${eye} row ${Math.floor(cell / 4)}: judged centre ${judged.centreM.toFixed(3)} m vs drawn ${afterM}`);
    }
  }
});
test("VR Boxing approach bounce: zero-bounce config keeps a target at its judged height before the beat; the authored config still bounces", async () => {
  const { buildGameplaySceneModel, defaultRendererThemeTokens, defaultRendererTuning, defaultTestPresentationConfig: c, createTestPresentationConfig } = await import("@aerobeat/web-renderer");
  const vr = createTestPresentationConfig(c.bounceLeadBeats, 0, c.bounceApexFraction, c.bounceRiseEasing, c.bounceFallEasing, c.normalSpawnDistanceWorldUnits, c.skyMode, c.skyPreludeHeightWorldUnits, c.skyPreludeDurationMs, c.skyPreludeEasing, c.boxingLaneSeparationWorldUnits);
  const beat = 20000, beatMs = 500, anchorY = 0.775;
  const target = { id: "p", kind: "punch", hand: "left", family: "straight", cell: 1, cells: [], lane: "left", beatCenterMs: beat, direction: null, judgement: "pending", heightWorldY: anchorY, bounceStartMs: beat - c.bounceLeadBeats * beatMs, normalSpawnMs: beat - c.normalSpawnDistanceWorldUnits / 0.006, skyPreludeStartMs: beat - c.normalSpawnDistanceWorldUnits / 0.006 - c.skyPreludeDurationMs };
  const drawnY = (config, nowMs) => buildGameplaySceneModel({ presentation: "boxing_collider", nowMs, targets: [target] }, defaultRendererThemeTokens, defaultRendererTuning, config).objects.find((o) => o.kind === "icon").position.y;
  for (const before of [600, 300, 150]) {
    assert.ok(Math.abs(drawnY(vr, beat - before) - anchorY) < 1e-9, `VR: ${before} ms before the beat, drawn at the judged height`);
    assert.ok(drawnY(c, beat - before) - anchorY > 0.1, `authored (flat) config still bounces ${before} ms before the beat`);
  }
  assert.ok(Math.abs(drawnY(c, beat) - anchorY) < 1e-9 && Math.abs(drawnY(vr, beat) - anchorY) < 1e-9, "both at the judged height on the beat");
});

// Source-only XR reference-space fixtures, not physical controller acceptance.
for (const activeHand of /** @type {const} */ (["left", "right"])) {
  test(`global Onehand ${activeHand} calibrates and emits only the actually supplied required controller`, () => {
    const head = { position: { x: 0, y: 1.7, z: 0 } };
    const grip = { position: { x: activeHand === "left" ? -0.8 : 0.8, y: 1.4, z: 0 }, orientation: IDENTITY };
    const grips = { left: null, right: null, [activeHand]: grip };
    assert.equal(xrTposeCalibration(grips, head), null, "both wrists remain required without explicit global Onehand");
    const committed = xrTposeCalibration(grips, head, { activeHand });
    assert.ok(committed);
    assert.equal(committed.shoulderHeightM, grip.position.y);
    assert.equal(committed.armSpanM, 1.6, "grid extent is derived from the actual selected arm");
    assert.equal(xrTposeCalibration(grips, null, { activeHand }), null, "no headset fallback calibration");
    const options = { mode: /** @type {const} */ ("boxing"), grips, calibration: committed, head, depth: true, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 1, timestampMs: 20, sourceIdentity: "xr-onehand:1", calibrationId: `committed-${activeHand}` } };
    assert.equal(xrEquipmentFrame(options), null, "a singleton action cannot itself weaken global wrist requirements");
    const frame = xrEquipmentFrame({ ...options, activeHand });
    assert.ok(frame);
    assert.equal(isGameplayEvidenceSnapshot(frame.input.latestEvidence), true);
    assert.equal(frame.input.latestEvidence.provenance, "measured");
    assert.deepEqual(frame.equipmentPoses.map((pose) => pose.role), [`${activeHand}_wrist`]);
    assert.deepEqual(frame.input.latestEvidence.anchors.filter((anchor) => anchor.anchor.endsWith("_wrist")).map((anchor) => anchor.anchor), [`${activeHand}_wrist`]);
    const rendered = xrRenderEquipmentPoses(frame);
    assert.equal(rendered.length, 1, "no inactive controller pose is invented");
    assert.equal(rendered[0].anchor.z, frame.judgeDepth[activeHand]);
    const other = activeHand === "left" ? "right" : "left";
    const lost = { left: null, right: null, [other]: grip };
    assert.equal(xrTposeCalibration(lost, head, { activeHand }), null);
    assert.equal(xrEquipmentFrame({ ...options, grips: lost, activeHand }), null, "the other real controller cannot replace the required controller");
    assert.throws(() => Reflect.apply(xrEquipmentFrame, null, [{ ...options, activeHand: "both" }]), /xr_active_hand_invalid/u);
  });
}

test("Seated T-pose uses measured shoulder height without weakening ordinary both-controller requirements", () => {
  const head = { position: { x: 0, y: 1.7, z: 0 } };
  const grips = { left: { position: { x: -0.8, y: 1.15, z: 0 }, orientation: IDENTITY }, right: { position: { x: 0.8, y: 1.15, z: 0 }, orientation: IDENTITY } };
  const seated = xrTposeCalibration(grips, head, { seated: true });
  const standing = xrTposeCalibration(grips, head);
  assert.ok(seated && standing);
  assert.equal(seated.shoulderHeightM, 1.15);
  assert.equal(standing.shoulderHeightM, 1.7 * (0.818 / 0.936), "ordinary standing calibration remains unchanged");
  assert.equal(xrTposeCalibration({ ...grips, right: null }, head, { seated: true }), null);
  const invalid = { ...grips, right: { ...grips.right, position: { ...grips.right.position, y: 0.5 } } };
  assert.equal(xrTposeCalibration(invalid, head, { seated: true }), null, "Seated does not relax the existing T-pose validity checks");
});

// Joined production-module source regression: real XR conversion and canonical
// factory feed the normal coordinator. Reference-space samples are fixtures,
// not a device claim, and there is no alternate judge or injected score.
for (const [mode, chosen, seated] of /** @type {const} */ ([["flow", null, false], ["boxing", null, true], ["boxing", "left", false], ["flow", "right", true]])) {
  test(`XR canonical frame-to-factory-to-native-score: ${mode}, ${chosen ?? "both"}, seated=${seated}`, () => {
    for (const lateMs of [0, 10]) {
      const modifierIds = ["knee_drop_upper_body_v1", ...(chosen ? [`one_handed_${chosen}`] : []), ...(seated ? ["seated"] : [])].sort();
      const selectedVariant = { ...variant(mode), modifierIds, scoreIdentityHash: { schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: "c".repeat(64) } };
      const activeHand = activeWorkoutHand(selectedVariant.modifierIds);
      const hands = activeHand ? [activeHand] : ["left", "right"];
      const head = { position: { x: 0, y: 1.7, z: 0 } };
      const tposeGrips = { left: null, right: null, ...Object.fromEntries(hands.map(hand => [hand, { position: { x: hand === "left" ? -0.8 : 0.8, y: seated ? 1.15 : 1.4, z: 0 }, orientation: IDENTITY }])) };
      const body = xrTposeCalibration(tposeGrips, head, { activeHand, seated });
      assert.ok(body);
      const measured = xrModeCalibration(body, mode), calibrationId = `xr-source-fixture-${mode}-${chosen ?? "both"}`;
      const action = { schema: "aerobeat/resolved_content_event", version: 3, eventId: "xr-canonical-drop", variantId: selectedVariant.variantId, chartId: selectedVariant.chartId, sourceEventIds: ["source-drop"], authoredBeat: null, type: "knee_drop_left", endpointSide: "left", placement: { kind: "calibrated_upper_reach", side: "left" }, hands, centerTimestampMs: 5000, phases: { prepareStartMs: 1800, holdStartMs: 3800, descentStartMs: 4400, contactMs: 5000, recoveryEndMs: 5800 } };
      const runtime = createXrKneeHandSequenceRuntimeConfig(action, { calibrationId, calibration: measured, activeHand });
      assert.ok(runtime, "only geometry derived from the actual supplied T-pose is bound");
      const coordinator = createAeroGameplaySessionCoordinator({ sessionId: "xr-canonical-source", instanceId: INSTANCE, countdownStepMs: 1, reprojectEquipmentPose: xrIdentityEquipmentProjector });
      try {
        coordinator.configureContent({ packageId: "xr-canonical-source-fixture", selectedVariant, resolvedEvents: [{ ...action, kneeHandSequence: runtime }] });
        coordinator.setLeaseSnapshot(AUDIO_ONLY_LEASE);
        let frameSequence = 0;
        const advance = (songMs, timestampMs, playing) => {
          const progress = Math.max(0, Math.min(1, (songMs - 4400) / (600 + lateMs)));
          const grips = { left: null, right: null, ...Object.fromEntries(hands.map(hand => {
            const trail = runtime.trails[hand], start = trail[0], end = trail.at(-1);
            assert.ok(end);
            const x = start.x + (end.x - start.x) * progress, y = start.y + (end.y - start.y) * progress;
            return [hand, { position: { x: measured.bodyCentreM.x + (x - 1.5) * measured.cellMetres, y: measured.shoulderHeightM + (y - 1) * measured.cellMetres, z: measured.bodyCentreM.z - measured.hitPlaneDistanceM }, orientation: IDENTITY }];
          })) };
          const frame = xrEquipmentFrame({ mode, grips, head, activeHand, depth: true, calibration: measured, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: ++frameSequence, timestampMs, sourceIdentity: "xr-source-fixture:1", calibrationId } });
          assert.ok(frame);
          assert.equal(workoutEquipmentPosesMatch(frame.equipmentPoses, selectedVariant.modifierIds), true);
          assert.equal(frame.equipmentPoses.length, hands.length, "no inactive hand is synthesized");
          coordinator.advance({ timestampMs, clock: { positionSeconds: songMs / 1000, contextTimeSeconds: timestampMs / 1000, playing }, input: frame.input, equipmentPoses: frame.equipmentPoses, lease: AUDIO_ONLY_LEASE });
        };
        advance(0, WALL_OFFSET_MS, false);
        assert.equal(coordinator.requestStart(WALL_OFFSET_MS, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" }).accepted, true);
        for (const offset of [1, 2, 3]) advance(0, WALL_OFFSET_MS + offset, false);
        assert.equal(coordinator.getSnapshot().session.state, "playing");
        for (let songMs = 1800; songMs <= 4950; songMs += 50) advance(songMs, WALL_OFFSET_MS + songMs + 10, true);
        advance(5000 + lateMs, WALL_OFFSET_MS + 5010 + lateMs, true);
        const judgement = coordinator.getJudgements()[0], partition = coordinator.getScorePartitions()[0];
        assert.ok(judgement && partition, "normal coordinator emits a scored canonical judgement");
        assert.equal(judgement.result, "hit");
        assert.equal(judgement.timingOffsetMs, lateMs);
        assert.equal(judgement.tier, mode === "flow" || lateMs === 0 ? "great" : "good");
        assert.equal(partition.score, mode === "flow" || lateMs === 0 ? 100 : 50);
        assert.equal(partition.hits, 1);
        assert.deepEqual(partition.modifierIds, modifierIds);
        advance(5040 + lateMs, WALL_OFFSET_MS + 5050 + lateMs, true);
        assert.equal(coordinator.getJudgements().length, 1);
        assert.deepEqual(coordinator.getScorePartitions()[0], partition, "score is recorded exactly once");
      } finally { coordinator.destroy(); }
    }
  });
}

test("VR glove collider matches the visible glove fist and sits on a held controller's grip (5ovqk)", async () => {
  const { xrGloveScale, xrGloveFistRadiusM } = await import("../src/xr-equipment-source.js");
  const { resolveGloveColliderParts } = await import("@aerobeat/web-contracts");
  const calibration = xrModeCalibration(createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.6 }), "boxing");
  for (const metres of [0.45, 0.495]) {
    const scale = xrGloveScale(calibration, metres);
    assert.ok(Math.abs(0.34 * scale * calibration.cellMetres - xrGloveFistRadiusM * metres / 0.495) < 1e-12, `collider radius equals the visible fist at ${metres} m per model unit`);
  }
  const { xrGloveMetresPerModelUnit } = await import("@aerobeat/web-renderer");
  assert.equal(xrGloveMetresPerModelUnit(), 0.45, "the approved 1.5x glove is 0.45 m per model unit (223)");
  assert.ok(Math.abs(0.34 * xrGloveScale(calibration, 0.45) * calibration.cellMetres - 0.0925 * 0.45 / 0.495) < 1e-12, "the 1.5x glove collider radius is ~0.0841 m");
  const grip = { position: { x: 0.3, y: 1.4, z: -0.5 }, orientation: { x: 0, y: 0, z: 0, w: 1 } };
  const base = { mode: "boxing", grips: { left: grip, right: grip }, calibration, identity: { frameSequence: 1, timestampMs: 1, sourceIdentity: "s", calibrationId: "c" }, configIdentity: { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "c".repeat(64) }, depth: true };
  const held = xrEquipmentFrame({ ...base, controllers: { left: true, right: true } }), hand = xrEquipmentFrame(base);
  assert.ok(Math.abs(held.judgeDepth.left - hand.judgeDepth.left - 0.06 / calibration.cellMetres) < 1e-9, "a held controller's glove is centred on the grip; a tracked hand keeps the knuckle offset");
  assert.ok(resolveGloveColliderParts(held.equipmentPoses[0], {}).length >= 1);
});

test("VR saber on a held Touch controller: Derrick's tuned pose (roll -180, +6 cm), hilt centred 6 cm up the blade, collider = visual; old pitch-only poses unchanged (fpq)", async () => {
  const { gripOrientation } = await import("../scripts/vr-boxing-kinematics.js");
  const flow = xrModeCalibration(calibration, "flow");
  // A neutral vertical fist reaching forward: thumb up, forearm level and forward. The kinematics model holds the
  // Touch handle 30 deg forward of the arm, so grip -Z (the handle, toward the thumb) rises 60 deg above level.
  const fist = gripOrientation({ right: 0, up: 1, forward: 0 }, { right: 0, up: 0, forward: 1 });
  const at = { left: { x: -0.25, y: 1.3, z: -0.5 }, right: { x: 0.25, y: 1.3, z: -0.5 } };
  const base = { mode: "flow", grips: { left: { position: at.left, orientation: fist }, right: { position: at.right, orientation: fist } }, depth: true, calibration: flow, configIdentity: CONFIG_IDENTITY, identity: { frameSequence: 1, timestampMs: 10, sourceIdentity: "xr:1", calibrationId: "cal:1" } };
  const both = { left: true, right: true };
  const pitchOnly = (/** @type {number} */ pitchDeg) => ({ pitchDeg, yawDeg: 0, rollDeg: 0, offsetCm: 0 });
  const held = xrEquipmentFrame({ ...base, controllers: both }), hand = xrEquipmentFrame(base), straight = xrEquipmentFrame({ ...base, controllers: both, saberGrip: pitchOnly(0) }), tilted = xrEquipmentFrame({ ...base, controllers: both, saberGrip: pitchOnly(45) });
  const elevation = (/** @type {{x:number,y:number,z:number}} */ v) => Math.asin(v.y / Math.hypot(v.x, v.y, v.z)) * 180 / Math.PI;
  const handleDeg = elevation({ x: 0, y: 0.87, z: -0.5 });
  // Derrick's Dec 25 Quest 3 tuning (the 45 deg tilt was rejected).
  assert.deepEqual(xrSaberGripPose, { pitchDeg: 0, yawDeg: 0, rollDeg: -180, offsetCm: 6 });
  assert.ok(Object.isFrozen(xrSaberGripPose));
  assert.deepEqual(xrEquipmentFrame({ ...base, controllers: both, saberGrip: xrSaberGripPose }), held, "the live default is xrSaberGripPose");
  const renderPoses = xrRenderEquipmentPoses(held);
  for (const [index, side] of /** @type {const} */ ([[0, "left"], [1, "right"]])) {
    // The tuning page's formula (d1f1c79d saberGripRotation): judge grip x euler(-pitch, yaw*m, roll*m) x SABER_GRIP_OFFSET, m = -1 on the right.
    const mirror = side === "right" ? -1 : 1, { pitchDeg, yawDeg, rollDeg, offsetCm } = xrSaberGripPose;
    const expected = multiplyEquipmentQuaternions(xrOrientationToJudge(flow, fist), multiplyEquipmentQuaternions(equipmentEulerDegreesToQuaternion({ x: -pitchDeg, y: yawDeg * mirror, z: rollDeg * mirror }), equipmentEulerDegreesToQuaternion({ x: 0, y: 90, z: 0 })));
    assertQuatClose(held.equipmentPoses[index].orientation, expected, `${side} tuned orientation`);
    // Roll about the handle leaves the blade straight up the handle, as at 0.
    const capsule = resolveSaberCapsule(held.equipmentPoses[index]), along = capsule.axis, old = resolveSaberCapsule(straight.equipmentPoses[index]);
    assert.ok(Math.abs(elevation(along) - handleDeg) < 1e-6 && Math.abs(along.x) < 1e-9 && along.z < 0, `${side} blade ${JSON.stringify(along)}`);
    // The hilt centre (first 0.18 of the 0.75-unit model and collider) sits 6 cm up the blade from the grip, the
    // fist centroid, where the straight pose had it; the tip is 1.06 m from the grip.
    const grip = xrPointToJudge(flow, at[side]), hiltHalf = 0.09 * held.equipmentPoses[index].scale;
    const hiltOf = (/** @type {typeof capsule} */ c) => ({ x: c.start.x + c.axis.x * hiltHalf, y: c.start.y + c.axis.y * hiltHalf, z: c.start.z + c.axis.z * hiltHalf });
    const hilt = hiltOf(capsule), oldHilt = hiltOf(old), shift = offsetCm / 100 / flow.cellMetres;
    assert.ok(Math.hypot(oldHilt.x - grip.x, oldHilt.y - grip.y, oldHilt.z - grip.z) * flow.cellMetres < 1e-9, `${side} straight hilt on the grip`);
    assert.ok(Math.hypot(hilt.x - oldHilt.x - along.x * shift, hilt.y - oldHilt.y - along.y * shift, hilt.z - oldHilt.z - along.z * shift) * flow.cellMetres < 1e-9, `${side} hilt centre ${JSON.stringify(hilt)} 6 cm up the blade from ${JSON.stringify(oldHilt)}`);
    assert.ok(Math.abs(Math.hypot(capsule.end.x - grip.x, capsule.end.y - grip.y, capsule.end.z - grip.z) * flow.cellMetres - (xrSaberTipFromGripM + 0.06)) < 1e-9, "tip 1.06 m from the grip");
    // What you see is what hits: the renderer draws the same anchor (at its measured depth) and orientation.
    assertQuatClose(renderPoses[index].orientation, held.equipmentPoses[index].orientation, `${side} render orientation`);
    for (const k of /** @type {const} */ (["x", "y"])) assert.ok(Math.abs(renderPoses[index].anchor[k] - held.equipmentPoses[index].anchor[k]) < 1e-12, `${side} render anchor ${k}`);
    assert.ok(Math.abs(renderPoses[index].anchor.z - held.judgeDepth[side]) < 1e-12, `${side} render anchor at the measured depth`);
    // Old captures' pitch-only poses: at 45 the blade leans toward the arm with the hilt on the grip.
    const t = resolveSaberCapsule(tilted.equipmentPoses[index]), th = hiltOf(t);
    assert.ok(Math.abs(elevation(t.axis) - (handleDeg - 45)) < 1e-6 && Math.abs(t.axis.x) < 1e-9 && t.axis.z < 0, `${side} 45 deg blade ${JSON.stringify(t.axis)}`);
    assert.ok(Math.hypot(th.x - grip.x, th.y - grip.y, th.z - grip.z) * flow.cellMetres < 1e-9, `${side} 45 deg hilt on the grip`);
  }
  // Pitch 0 (pre-tuning captures) is exactly the tracked-hand pose; tracked hands ignore the held pose.
  assert.deepEqual(straight.equipmentPoses, hand.equipmentPoses);
  assert.deepEqual(straight.judgeDepth, hand.judgeDepth);
  assert.deepEqual(xrEquipmentFrame({ ...base, saberGrip: pitchOnly(45) }), hand, "tracked hands ignore saberGrip");
  for (const index of [0, 1]) assert.ok(Math.abs(elevation(resolveSaberCapsule(hand.equipmentPoses[index]).axis) - handleDeg) < 1e-6, "tracked hands keep the blade along the fingers");
  // Boxing ignores the saber pose, held or tracked.
  for (const controllers of [both, undefined]) assert.deepEqual(xrEquipmentFrame({ ...base, mode: "boxing", controllers, saberGrip: pitchOnly(45) }), xrEquipmentFrame({ ...base, mode: "boxing", controllers }));
  assert.throws(() => xrEquipmentFrame({ ...base, controllers: both, saberGrip: { ...xrSaberGripPose, offsetCm: Number.NaN } }), /xr_saber_grip_invalid/);
  assert.throws(() => xrEquipmentFrame({ ...base, controllers: both, saberGrip: /** @type {any} */ ({ pitchDeg: 0 }) }), /xr_saber_grip_invalid/);
});

test("the VR input snapshot is marked as built here and is safe to use without a copy", () => {
  const grip = (x) => ({ position: metres(x, 1, 0.5), orientation: IDENTITY });
  const frame = xrEquipmentFrame({ mode: "flow", grips: { left: grip(-0.5), right: grip(2.5) }, head: { position: metres(-0.5, 2.5, 0) }, calibration, identity: { frameSequence: 1, timestampMs: 10, sourceIdentity: "xr", calibrationId: "cal" }, configIdentity: CONFIG_IDENTITY, depth: true });
  assert.ok(frame); assert.equal(isBuiltGameplayInput(frame.input), true);
  const walk = (value) => { if (typeof value === "number") assert.ok(Number.isFinite(value) && !Object.is(value, -0)); else if (value && typeof value === "object") { assert.ok(Object.isFrozen(value)); Object.values(value).forEach(walk); } else assert.notEqual(value, undefined); };
  walk(frame.input);
});
