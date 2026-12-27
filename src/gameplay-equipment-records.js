// @ts-check

import {
  createResolvedEquipmentPose,
  equipmentEulerDegreesToQuaternion,
  gloveObbGeometry,
  multiplyEquipmentQuaternions,
  saberCapsuleGeometry
} from "@aerobeat/web-contracts";
import { validateEquipmentConfig } from "./equipment-config.js";
import { equipmentConfigDefaults } from "./equipment-config-defaults.js";
import { xrHeldSaberLocalTurn, xrHeldSaberRootAlongBlade } from "./xr-equipment-source.js";

const IDENTITY_QUATERNION = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
/**
 * Webcam athletes hold their fists as if gripping a Quest 3 controller (uo78l), so the field's
 * orientation is the implied controller grip and the saber takes VR's held-controller turn about it.
 * @param {"left"|"right"} hand @param {Readonly<{x:number,y:number,z:number,w:number}>} fieldOrientation perHand base * field target
 */
export function webcamHeldSaberOrientation(hand, fieldOrientation) {
  return multiplyEquipmentQuaternions(fieldOrientation, xrHeldSaberLocalTurn(hand));
}

/**
 * Webcam Flow grip slide (bwbkg), in saber-local units: the hilt end (pose anchor) sits this far along the
 * blade from the measured wrist, so the hilt centre is in the fist and the saber is slid VR's offsetCm toward
 * the tip. Pass it to the gameplay coordinator as `flowSaberGripSlide`; it multiplies pose.scale there.
 */
export const webcamFlowSaberGripSlide = xrHeldSaberRootAlongBlade() * saberCapsuleGeometry.end.x;
/** Blade axis (local +X under the orientation), the closed form the gameplay judge uses. @param {Readonly<{x:number,y:number,z:number,w:number}>} q */
const bladeAxis = (q) => ({ x: 1 - 2 * (q.y * q.y + q.z * q.z), y: 2 * (q.x * q.y + q.w * q.z), z: 2 * (q.x * q.z - q.w * q.y) });
/**
 * Move a webcam Flow pose's anchor from its measured wrist to the slid hilt end (bwbkg).
 * @param {ReturnType<typeof createResolvedEquipmentPose>} pose Anchor at the wrist.
 * @param {Readonly<{x:number,y:number,z:number}>} wrist
 */
export function slideWebcamSaberAnchor(pose, wrist = pose.anchor) {
  const axis = bladeAxis(pose.orientation), k = webcamFlowSaberGripSlide * pose.scale;
  return createResolvedEquipmentPose({ ...pose, anchor: { x: wrist.x + k * axis.x, y: wrist.y + k * axis.y, z: wrist.z + k * axis.z } });
}
/** The measured wrist of a slid webcam Flow pose (inverse of slideWebcamSaberAnchor). @param {ReturnType<typeof createResolvedEquipmentPose>} pose */
export function webcamSaberWrist(pose) {
  const axis = bladeAxis(pose.orientation), k = webcamFlowSaberGripSlide * pose.scale;
  return { x: pose.anchor.x - k * axis.x, y: pose.anchor.y - k * axis.y, z: pose.anchor.z - k * axis.z };
}

/**
 * Resolve the only per-frame equipment pose records. Their anchors remain in
 * judge WU and the exact frozen objects are shared by gameplay and renderer.
 *
 * @param {boolean} menuOpen
 * @param {unknown} session
 * @param {unknown} input
 * @param {"flow" | "boxing"} mode
 * @param {Readonly<{left: Readonly<{x:number,y:number,z:number,w:number}>, right: Readonly<{x:number,y:number,z:number,w:number}>}> | null} [boxingStateOrientations]
 * @param {Readonly<{left: Readonly<{orientation:Readonly<{x:number,y:number,z:number,w:number}>}>,right: Readonly<{orientation:Readonly<{x:number,y:number,z:number,w:number}>}>}> | null} [flowQuaternionTargets]
 * @param {unknown} [equipmentConfig]
 * @param {unknown} [configIdentity]
 */
export function gameplayEquipmentRecords(menuOpen, session, input, mode, boxingStateOrientations = null, flowQuaternionTargets = null, equipmentConfig = equipmentConfigDefaults, configIdentity = null) {
  if ((mode !== "flow" && mode !== "boxing") || configIdentity === null) return Object.freeze([]);
  const state = String(session?.state ?? "");
  const pausedVisualTest = state === "paused_manual" && session?.purpose === "visual_test";
  if (menuOpen || (!pausedVisualTest && state !== "countdown" && state !== "playing")) return Object.freeze([]);
  const tracking = input?.tracking;
  if (!tracking || tracking.gameplayPaused === true || tracking.freshCalibrationRequired === true || input?.countdownFrozen === true) return Object.freeze([]);
  // Before hysteresis latches, input already publishes the last valid frame
  // as frozen evidence. Its held anchors must stay visible and hit-bearing
  // through that provisional window just as they do after the F4 latch.
  const anchorsFrozen = tracking.anchorsFrozen === true || input?.latestEvidence?.provenance === "frozen";
  if (!anchorsFrozen && (tracking.allRequiredAnchorsVisible !== true || input?.retainedGeometryDimmed === true)) return Object.freeze([]);
  const config = validateEquipmentConfig(equipmentConfig);
  const degraded = new Set(Array.isArray(tracking.degradedAnchors) ? tracking.degradedAnchors : []);
  const measuredAnchors = Array.isArray(input?.latestEvidence?.anchors) ? input.latestEvidence.anchors : input?.anchors;
  const byRole = new Map((Array.isArray(measuredAnchors) ? measuredAnchors : []).map((anchor) => [anchor?.anchor, anchor]));
  const nowMs = Number(session?.timestampMs);
  return Object.freeze(["left_wrist", "right_wrist"].flatMap((role) => {
    const anchor = byRole.get(role);
    if (anchor?.valid !== true || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y) || !Number.isFinite(anchor.confidence) || anchor.confidence < 0.5) return [];
    const hand = role === "left_wrist" ? "left" : "right";
    const base = config[mode].perHand[hand];
    let orientation;
    if (mode === "flow") {
      const target = flowQuaternionTargets?.[hand]?.orientation;
      if (!target || ![target.x,target.y,target.z,target.w].every(Number.isFinite)) return [];
      orientation = webcamHeldSaberOrientation(hand, multiplyEquipmentQuaternions(equipmentEulerDegreesToQuaternion(base.rotationEulerDeg), target));
    } else {
      const animated = boxingStateOrientations?.[hand] ?? IDENTITY_QUATERNION;
      orientation = multiplyEquipmentQuaternions(equipmentEulerDegreesToQuaternion(base.rotationEulerDeg), animated);
    }
    const pose = createResolvedEquipmentPose({
      role,
      mode,
      anchor: { x: Number(anchor.x) * 4 - 0.5, y: 2.5 - Number(anchor.y) * 3, z: 0 },
      scale: base.scale,
      orientation,
      geometryIdentity: mode === "flow" ? saberCapsuleGeometry.identity : gloveObbGeometry.identity,
      configIdentity
    });
    // Flow: the hilt centre sits in the fist and the saber slides VR's offsetCm toward the tip (bwbkg).
    const placed = mode === "flow" ? slideWebcamSaberAnchor(pose) : pose;
    // Dimming is presentation-only and cannot alter the shared hit-bearing pose.
    if (anchorsFrozen && degraded.has(role)) return [placed];
    return [placed];
  }));
}
