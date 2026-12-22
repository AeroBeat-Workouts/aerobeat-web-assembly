// @ts-check

import { xrHalfShoulderWidthM } from "./xr-equipment-source.js";
import { defaultKneeStrikeTuning } from "./knee-strike-tuning.js";

/** Judge tolerances live with the other knee settings, shared with the tuning page. */
export const initialKneeHandSequenceTuning = defaultKneeStrikeTuning.judge;

const finite = value => typeof value === "number" && Number.isFinite(value);
const positive = value => finite(value) && value > 0;
const toleranceKeys = ["holdDurationMs", "contactToleranceMs", "freshnessMs", "maxSampleGapMs", "minimumConfidence", "acquisitionRadius", "pathRadius", "terminalRadius", "maxProgressStep", "backtrackTolerance", "terminalProgress"];

/**
 * Pure shared renderer/judge trails for an already transformed timed action.
 * Rings sit on the canonical inner top cells, left (1,2) and right (2,2).
 * Derrick Dec22: both hands slam down on the ONE shown knee, left (1,0) or
 * right (2,0), a hand-width apart because two hands cannot share one point.
 * Genuine committed calibration and required-arm qualification still gate use;
 * calibration measurements no longer relocate or clamp these authored lanes.
 * Canonical hands/phases remain on the event, never duplicated in config.
 */
export function createKneeHandSequenceRuntimeConfig(event, calibrationModel, tuning = initialKneeHandSequenceTuning) {
  const model = calibrationModel;
  if (!model || model.schema !== "aerobeat/calibration_model" || model.version !== 1 ||
      typeof model.calibrationId !== "string" || !model.calibrationId ||
      !["calibrated", "cooldown"].includes(model.calibrationState) || model.readiness !== "countdown" ||
      model.freshCalibrationRequired !== false || model.retainedGeometryDimmed !== false || model.invalidationReason !== null) return null;
  const metrics = model.calibratedArmMetrics;
  if (!metrics || !positive(metrics.shoulderWidthWorldUnits) || !finite(model.calibratedShoulderWorldY) ||
      !finite(model.normalizedNoseBaseline?.x) || !finite(model.normalizedNoseBaseline?.y)) return null;
  return createCanonicalLaneConfig(event, metrics.shoulderToWristWorldUnits, metrics.activeHand, tuning);
}

/**
 * Actual committed XR controller T-pose, not a webcam/default/head-only model.
 * Keep the existing calibration authority and actual selected-arm qualification.
 * Existing XR mapping/physical root supplies scale, shoulder height and hit plane;
 * this helper neither fabricates an inactive arm nor alters that calibrated root.
 */
export function createXrKneeHandSequenceRuntimeConfig(event, committed, tuning = initialKneeHandSequenceTuning) {
  const calibration = committed?.calibration;
  if (typeof committed?.calibrationId !== "string" || !committed.calibrationId || !calibration ||
      !positive(calibration.cellMetres) || !positive(calibration.armSpanM) || !positive(calibration.shoulderHeightM) ||
      !finite(calibration.facingYawRad) || !finite(calibration.hitPlaneDistanceM) || calibration.hitPlaneDistanceM < 0 ||
      !finite(calibration.bodyCentreM?.x) || !finite(calibration.bodyCentreM?.z)) return null;
  const span = (calibration.armSpanM / 2 - xrHalfShoulderWidthM) / calibration.cellMetres;
  if (!positive(span)) return null;
  const activeHand = committed.activeHand;
  const armSpans = { left: activeHand === "right" ? null : span, right: activeHand === "left" ? null : span };
  return createCanonicalLaneConfig(event, armSpans, activeHand, tuning);
}

/** Shared canonical placement; input authority remains at the two entrypoints. */
function createCanonicalLaneConfig(event, armSpans, activeHand, tuning) {
  const side = event?.type === "knee_drop_left" ? "left" : event?.type === "knee_drop_right" ? "right" : null;
  // Retain canonical event metadata validation, not its superseded placement math.
  if (!side || event.endpointSide !== side || event.placement?.kind !== "calibrated_upper_reach" || event.placement.side !== side) return null;
  const hands = event.hands;
  if (!Array.isArray(hands) || hands.length < 1 || hands.length > 2 || new Set(hands).size !== hands.length || hands.some(hand => hand !== "left" && hand !== "right")) return null;
  if (activeHand !== null && activeHand !== "left" && activeHand !== "right") return null;
  if (activeHand !== null && (hands.length !== 1 || hands[0] !== activeHand)) return null;
  if (hands.some(hand => !positive(armSpans?.[hand])) || !tuning) return null;
  const settings = Object.fromEntries(toleranceKeys.map(key => [key, tuning[key]]));
  if (toleranceKeys.some(key => !finite(settings[key])) ||
      ["holdDurationMs", "freshnessMs", "maxSampleGapMs", "acquisitionRadius", "pathRadius", "terminalRadius", "maxProgressStep", "terminalProgress"].some(key => settings[key] <= 0) ||
      settings.contactToleranceMs < 0 || settings.backtrackTolerance < 0 || settings.backtrackTolerance > 1 ||
      !finite(tuning.handSpreadAtKnee) || tuning.handSpreadAtKnee < 0 || tuning.handSpreadAtKnee > 1 ||
      settings.minimumConfidence < 0 || settings.minimumConfidence > 1 || settings.maxProgressStep > 1 || settings.terminalProgress > 1) return null;
  const phases = event.phases;
  const times = [phases?.prepareStartMs, phases?.holdStartMs, phases?.descentStartMs, phases?.contactMs, phases?.recoveryEndMs];
  if (!times.every(finite) || times.some((time, i) => i > 0 && time <= times[i - 1]) ||
      settings.holdDurationMs > times[2] - times[1] || times[3] + settings.contactToleranceMs > times[4]) return null;
  const trails = {};
  for (const hand of hands) {
    const x = hand === "left" ? 1 : 2, spread = hands.length === 1 ? 0 : tuning.handSpreadAtKnee * (hand === "left" ? -1 : 1);
    trails[hand] = Object.freeze([Object.freeze({ x, y: 2 }), Object.freeze({ x: (side === "left" ? 1 : 2) + spread, y: 0 })]);
  }
  return Object.freeze({ trails: Object.freeze(trails), ...settings });
}
