// @ts-check

import { xrHalfShoulderWidthM } from "./xr-equipment-source.js";

/** C19 INITIAL DEVICE-TEST values, not measured defaults or overhead ROM. */
export const initialKneeHandSequenceTuning = Object.freeze({
  reachFraction: 0.85,
  // Approved .70-WU rings occupy the two middle slots, one cell apart.
  // The reach-disk checks below still qualify both actual hand positions.
  gripSeparationWU: 1,
  endpointSideFraction: 0.6,
  terminalDropFraction: 0.4,
  holdDurationMs: 300,
  contactToleranceMs: 100,
  freshnessMs: 150,
  maxSampleGapMs: 150,
  minimumConfidence: 0.6,
  acquisitionRadius: 0.22,
  pathRadius: 0.22,
  terminalRadius: 0.22,
  maxProgressStep: 0.3,
  backtrackTolerance: 0.1,
  terminalProgress: 0.93
});

const finite = value => typeof value === "number" && Number.isFinite(value);
const positive = value => finite(value) && value > 0;
const sideSign = hand => hand === "left" ? -1 : 1;
const toleranceKeys = ["holdDurationMs", "contactToleranceMs", "freshnessMs", "maxSampleGapMs", "minimumConfidence", "acquisitionRadius", "pathRadius", "terminalRadius", "maxProgressStep", "backtrackTolerance", "terminalProgress"];

/**
 * Pure runtime geometry for an already transformed canonical timed action.
 * The committed averaged T-pose gives projected 2D spans, not anatomical 3D
 * lengths, meters, or measured overhead range of motion. Shoulder centers are
 * estimated symmetrically around the calibrated nose's judge X. Device feedback
 * must tune this conservative reach estimate; it adds no calibration authority.
 * A straight segment lies inside each convex projected reach disk when both
 * endpoints do. Renderer and judge must consume these exact same trails.
 * Canonical hands/phases stay on the event, never duplicated in runtime config.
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
  return createReachDiskConfig(event, {
    centerX: 4 * model.normalizedNoseBaseline.x - 0.5,
    shoulderY: model.calibratedShoulderWorldY,
    halfWidth: metrics.shoulderWidthWorldUnits / 2,
    armSpans: metrics.shoulderToWristWorldUnits,
    activeHand: metrics.activeHand
  }, tuning);
}

/**
 * Actual committed XR controller T-pose envelope, not a webcam calibration model.
 * Caller supplies presentation.playCalibrationId and presentation.calibration
 * only after genuine T-pose commitment; no default/head-only calibration here.
 * Existing XR shoulders are policy estimates, not anatomical measurements or
 * measured overhead ROM. Judge Y=1 maps through the unchanged physical root to
 * this calibration's actual shoulderHeightM; no physical height is invented.
 */
export function createXrKneeHandSequenceRuntimeConfig(event, committed, tuning = initialKneeHandSequenceTuning) {
  const calibration = committed?.calibration;
  if (typeof committed?.calibrationId !== "string" || !committed.calibrationId || !calibration ||
      !positive(calibration.cellMetres) || !positive(calibration.armSpanM) || !positive(calibration.shoulderHeightM) ||
      !finite(calibration.facingYawRad) || !finite(calibration.hitPlaneDistanceM) || calibration.hitPlaneDistanceM < 0 ||
      !finite(calibration.bodyCentreM?.x) || !finite(calibration.bodyCentreM?.z)) return null;
  const span = (calibration.armSpanM / 2 - xrHalfShoulderWidthM) / calibration.cellMetres;
  if (!positive(span)) return null;
  // Populate only the actual selected-arm envelope; never synthesize an inactive pose.
  const activeHand = committed.activeHand;
  return createReachDiskConfig(event, {
    centerX: 1.5,
    shoulderY: 1,
    halfWidth: xrHalfShoulderWidthM / calibration.cellMetres,
    armSpans: { left: activeHand === "right" ? null : span, right: activeHand === "left" ? null : span },
    activeHand
  }, tuning);
}

/** Shared pure projected reach-disk construction; input authority stays at each entrypoint. */
function createReachDiskConfig(event, { centerX, shoulderY, halfWidth, armSpans, activeHand }, tuning) {
  const side = event?.type === "knee_drop_left" ? "left" : event?.type === "knee_drop_right" ? "right" : null;
  if (!side || event.endpointSide !== side || event.placement?.kind !== "calibrated_upper_reach" || event.placement.side !== side) return null;
  const hands = event.hands;
  if (!Array.isArray(hands) || hands.length < 1 || hands.length > 2 || new Set(hands).size !== hands.length || hands.some(hand => hand !== "left" && hand !== "right")) return null;
  // A singleton is authored explicitly; never silently weaken a both-hand cue.
  if (activeHand !== null && activeHand !== "left" && activeHand !== "right") return null;
  if (activeHand !== null && (hands.length !== 1 || hands[0] !== activeHand)) return null;
  if (!finite(centerX) || !finite(shoulderY) || !positive(halfWidth) || hands.some(hand => !positive(armSpans?.[hand]))) return null;
  if (!tuning || !positive(tuning.reachFraction) || tuning.reachFraction > 1 || !positive(tuning.gripSeparationWU) ||
      !positive(tuning.endpointSideFraction) || !positive(tuning.terminalDropFraction)) return null;
  const settings = Object.fromEntries(toleranceKeys.map(key => [key, tuning[key]]));
  if (toleranceKeys.some(key => !finite(settings[key])) ||
      ["holdDurationMs", "freshnessMs", "maxSampleGapMs", "acquisitionRadius", "pathRadius", "terminalRadius", "maxProgressStep", "terminalProgress"].some(key => settings[key] <= 0) ||
      settings.contactToleranceMs < 0 || settings.backtrackTolerance < 0 || settings.backtrackTolerance > 1 ||
      settings.minimumConfidence < 0 || settings.minimumConfidence > 1 || settings.maxProgressStep > 1 || settings.terminalProgress > 1) return null;
  const phases = event.phases;
  const times = [phases?.prepareStartMs, phases?.holdStartMs, phases?.descentStartMs, phases?.contactMs, phases?.recoveryEndMs];
  if (!times.every(finite) || times.some((time, i) => i > 0 && time <= times[i - 1]) ||
      settings.holdDurationMs > times[2] - times[1] || times[3] + settings.contactToleranceMs > times[4]) return null;

  const spans = hands.map(hand => armSpans[hand]);
  const radii = spans.map(span => span * tuning.reachFraction);
  const shoulders = hands.map(hand => centerX + sideSign(hand) * halfWidth);
  const offsets = hands.map(hand => hands.length === 2 ? sideSign(hand) * tuning.gripSeparationWU / 2 : 0);
  const grabCenterX = hands.length === 2 ? centerX : shoulders[0];
  const headrooms = hands.map((hand, i) => radii[i] ** 2 - (grabCenterX + offsets[i] - shoulders[i]) ** 2);
  if (headrooms.some(value => !positive(value))) return null;
  const rise = Math.sqrt(Math.min(...headrooms));
  // Limit torso drop before clamping side displacement into all required disks.
  const drop = Math.min(tuning.terminalDropFraction * Math.min(...spans), rise * 0.85);
  const horizontalRoom = radii.map(radius => Math.sqrt(Math.max(0, radius ** 2 - drop ** 2)));
  const minCenter = Math.max(...hands.map((hand, i) => shoulders[i] - horizontalRoom[i] - offsets[i]));
  const maxCenter = Math.min(...hands.map((hand, i) => shoulders[i] + horizontalRoom[i] - offsets[i]));
  if (!finite(centerX) || !positive(rise) || !positive(drop) || minCenter > maxCenter) return null;
  const desiredCenter = centerX + sideSign(side) * halfWidth * tuning.endpointSideFraction;
  const endCenter = Math.max(minCenter, Math.min(maxCenter, desiredCenter));
  // If even a clamped endpoint cannot occupy the authored side, do not invent it.
  if ((endCenter - centerX) * sideSign(side) <= 0) return null;
  const trails = {};
  for (const [i, hand] of hands.entries()) {
    const points = [
      { x: grabCenterX + offsets[i], y: shoulderY + rise },
      { x: endCenter + offsets[i], y: shoulderY - drop }
    ];
    if (points.some(point => !finite(point.x) || !finite(point.y) || Math.hypot(point.x - shoulders[i], point.y - shoulderY) > radii[i] + 1e-9) ||
        !positive(Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y))) return null;
    trails[hand] = Object.freeze(points.map(point => Object.freeze(point)));
  }
  return Object.freeze({ trails: Object.freeze(trails), ...settings });
}
