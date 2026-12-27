// @ts-check
// uo78l: webcam athletes hold their fists as if gripping a Quest 3 controller, so the webcam Flow saber
// takes the same held-controller turn about its implied grip as the VR saber does about the real grip.
import test from "node:test";
import assert from "node:assert/strict";
import { equipmentEulerDegreesToQuaternion, multiplyEquipmentQuaternions, resolveSaberCapsule } from "@aerobeat/web-contracts";
import { createXrCalibration, xrEquipmentFrame } from "../src/xr-equipment-source.js";
import { gameplayEquipmentRecords } from "../src/gameplay-equipment-records.js";
import { equipmentConfigDefaults } from "../src/equipment-config-defaults.js";
import { squareRadialSaberTarget } from "../src/saber-zone-direction.js";
import { reprojectSplineEquipmentPose } from "../src/spline-equipment-projection.js";

const identity = Object.freeze({ schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "a".repeat(64) });
const calibration = createXrCalibration();
const inverse = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const rotate = (q, v) => { const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x); return { x: v.x + q.w * tx + (q.y * tz - q.z * ty), y: v.y + q.w * ty + (q.z * tx - q.x * tz), z: v.z + q.w * tz + (q.x * ty - q.y * tx) }; };
const sameRotation = (a, b, label) => assert.ok(Math.abs(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w) - 1) < 1e-9, `${label}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
/** VR grip-from-saber offset (blade along grip -Z), read from a VR tracked-hand frame so no constant is copied. */
function vrSaber(hand, gripOrientation, controller) {
  const grip = { position: { x: 0, y: calibration.shoulderHeightM, z: -calibration.hitPlaneDistanceM }, orientation: gripOrientation };
  const frame = xrEquipmentFrame({ mode: "flow", grips: { left: grip, right: grip }, calibration, identity: { frameSequence: 1, timestampMs: 0, sourceIdentity: "uo78l", calibrationId: "c" }, configIdentity: identity, controllers: { left: controller, right: controller } });
  return frame.equipmentPoses.find((pose) => pose.role === `${hand}_wrist`).orientation;
}
const gripOffset = vrSaber("left", { x: 0, y: 0, z: 0, w: 1 }, false); // tracked hand: grip * SABER_GRIP_OFFSET

for (const hand of /** @type {const} */ (["left", "right"])) {
  test(`${hand} webcam saber matches the VR held-controller saber about the same implied grip`, () => {
    const base = equipmentEulerDegreesToQuaternion(equipmentConfigDefaults.flow.perHand[hand].rotationEulerDeg);
    const shoulder = { x: hand === "left" ? 0.4 : 0.6, y: 0.4 };
    for (const wrist of [{ x: 0.5, y: 0.4 }, { x: 0.1, y: 0.4 }, { x: 0.9, y: 0.4 }, { x: 0.45, y: 0.05 }, { x: 0.55, y: 0.9 }, { x: 0.1, y: 0.1 }, { x: 0.8, y: 0.75 }, { x: 0.3, y: 0.55 }]) {
      const target = squareRadialSaberTarget(wrist.x, 1 - wrist.y, equipmentConfigDefaults.flow.saber.zones, equipmentConfigDefaults.flow.saber.blendRadius, { x: shoulder.x, y: 1 - shoulder.y }, base);
      const field = multiplyEquipmentQuaternions(base, target.orientation);
      // The field is the implied controller: its grip is the field with the VR blade offset removed.
      const impliedGrip = multiplyEquipmentQuaternions(field, inverse(gripOffset));
      const input = { tracking: { allRequiredAnchorsVisible: true }, anchors: [{ anchor: `${hand}_wrist`, valid: true, confidence: 1, ...wrist }] };
      const [pose] = gameplayEquipmentRecords(false, { state: "playing" }, input, "flow", null, { left: target, right: target }, equipmentConfigDefaults, identity);
      sameRotation(pose.orientation, vrSaber(hand, impliedGrip, true), `${hand} at ${JSON.stringify(wrist)}`);
      // Spline reprojection (the scored sweep) composes the same orientation as the visible pose.
      const projected = reprojectSplineEquipmentPose(pose, equipmentConfigDefaults, { left: shoulder, right: shoulder });
      sameRotation(projected.orientation, pose.orientation, `${hand} reprojection`);
      // The held turn only rolls the saber about its blade: the blade (collider axis) still follows the field.
      const axis = resolveSaberCapsule(pose).axis, fieldAxis = rotate(field, { x: 1, y: 0, z: 0 });
      for (const key of ["x", "y", "z"]) assert.ok(Math.abs(axis[key] - fieldAxis[key]) < 1e-9, `${hand} blade axis unchanged`);
      // The hilt end stays on the measured wrist (the judge requires the anchor to match it).
      assert.deepEqual(pose.anchor, { x: wrist.x * 4 - 0.5, y: 2.5 - wrist.y * 3, z: 0 });
    }
  });
}
