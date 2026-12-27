// @ts-check
import { createResolvedEquipmentPose, equipmentEulerDegreesToQuaternion, multiplyEquipmentQuaternions } from "@aerobeat/web-contracts";
import { squareRadialSaberTarget } from "./saber-zone-direction.js";
import { slideWebcamSaberAnchor, webcamHeldSaberOrientation, webcamSaberWrist } from "./gameplay-equipment-records.js";

/**
 * Reapply the production position-dependent equipment projection at a reconstructed
 * judge-plane anchor. Boxing rotation is action-driven rather than a position field;
 * its already-resolved animated orientation remains the interpolation authority.
 * @param {ReturnType<typeof createResolvedEquipmentPose>} pose
 * @param {ReturnType<import("./equipment-config.js").validateEquipmentConfig>} config
 * @param {{left: {x:number,y:number}|null,right:{x:number,y:number}|null}} pivots Normalized input-grid shoulders, or screen centre for Test.
 */
export function reprojectSplineEquipmentPose(pose, config, pivots) {
  if (pose.mode !== "flow") return pose;
  const wrist = webcamSaberWrist(pose);
  return placeAtWrist(pose, wrist, flowSplineOrientation(pose.role, wrist, config, pivots));
}

/**
 * The anchor is the slid hilt end (bwbkg): recover the reconstructed wrist under the interpolated
 * orientation, apply the field there, and slide the hilt end back out along the new blade, exactly as
 * gameplayEquipmentRecords places a measured pose. Scoring sweeps that real capsule.
 * @param {ReturnType<typeof createResolvedEquipmentPose>} pose @param {{x:number,y:number,z:number}} wrist @param {ReturnType<typeof createResolvedEquipmentPose>["orientation"]} orientation
 */
function placeAtWrist(pose, wrist, orientation) {
  return slideWebcamSaberAnchor(createResolvedEquipmentPose({ ...pose, orientation }), wrist);
}

/**
 * Cache this pre-pose-normalization value, not a prior pose's orientation:
 * normalizing the prior output again can introduce a one-ULP drift.
 * @param {string} role @param {{x:number,y:number}} wrist Judge-plane wrist (not the slid anchor).
 * @param {ReturnType<import("./equipment-config.js").validateEquipmentConfig>} config
 * @param {{left: {x:number,y:number}|null,right:{x:number,y:number}|null}} pivots
 */
function flowSplineOrientation(role, wrist, config, pivots) {
  const hand = role === "left_wrist" ? "left" : "right";
  const center = pivots[hand] ?? { x: .5, y: .5 };
  const base = equipmentEulerDegreesToQuaternion(config.flow.perHand[hand].rotationEulerDeg);
  const target = squareRadialSaberTarget((wrist.x + .5) / 4, (wrist.y + .5) / 3,
    config.flow.saber.zones, config.flow.saber.blendRadius, { x: center.x, y: 1 - center.y }, base);
  return webcamHeldSaberOrientation(hand, multiplyEquipmentQuaternions(base, target.orientation));
}

/**
 * Reuse only the position-field orientation during one synchronous scoring
 * advance. Callers must discard this projector afterward. Z, scale, input
 * rotation and identity remain owned by each individual validated pose.
 * @param {ReturnType<import("./equipment-config.js").validateEquipmentConfig>} config
 * @param {{left: {x:number,y:number}|null,right:{x:number,y:number}|null}} pivots
 */
export function createFrameSplineEquipmentProjector(config, pivots) {
  const centers = {
    left: pivots.left === null ? null : { ...pivots.left },
    right: pivots.right === null ? null : { ...pivots.right }
  };
  /** @type {Map<number, Map<number, ReturnType<typeof createResolvedEquipmentPose>["orientation"]>>} */
  const left = new Map();
  /** @type {typeof left} */
  const right = new Map();
  /** @param {ReturnType<typeof createResolvedEquipmentPose>} pose */
  return (pose) => {
    if (pose.mode !== "flow") return pose;
    const cache = pose.role === "left_wrist" ? left : right;
    const wrist = webcamSaberWrist(pose);
    let row = cache.get(wrist.x);
    if (!row) { row = new Map(); cache.set(wrist.x, row); }
    let orientation = row.get(wrist.y);
    if (!orientation) {
      orientation = flowSplineOrientation(pose.role, wrist, config, centers);
      row.set(wrist.y, orientation);
    }
    return placeAtWrist(pose, wrist, orientation);
  };
}
