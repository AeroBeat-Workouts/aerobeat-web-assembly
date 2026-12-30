// @ts-check

import { createXrCalibration, xrCalibrationFromHead, xrEyesAheadOfShouldersM, xrModeCalibration, xrTposeCalibration } from "./xr-equipment-source.js";

/**
 * Portable native body geometry, not a tracking/readiness snapshot. Standing
 * shoulder height retains the native calibration's eye-height ratio; this is
 * calibrated geometry, not an independent anatomical shoulder measurement.
 * @typedef {Readonly<{version:1, units:"metres", armSpanM:number, shoulderHeightM:number, eyeToShoulderM:number, spanMeasurement:"both"|"left-derived"|"right-derived"}>} XrBodyMetrics
 */
/** @typedef {import("./xr-equipment-source.js").XrGripPose} XrPose */
/** @typedef {import("./xr-equipment-source.js").XrCalibration} XrCalibration */
/** @typedef {"left"|"right"|null} ActiveHand */

const PROFILE_KEYS = Object.freeze(["version", "units", "armSpanM", "shoulderHeightM", "eyeToShoulderM", "spanMeasurement"]);
/** @param {unknown} value @returns {value is number} */
const positive = (value) => typeof value === "number" && Number.isFinite(value) && value > 0;
/** @param {unknown} value */
const activeHandValid = (value) => value === undefined || value === null || value === "left" || value === "right";

/** Closed version-1 validator. No default dimensions or unknown fields. @param {unknown} value @returns {value is XrBodyMetrics} */
export function isXrBodyMetrics(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = /** @type {Record<string, unknown>} */ (value);
  const keys = Reflect.ownKeys(record);
  return keys.length === PROFILE_KEYS.length && PROFILE_KEYS.every((key) => Object.hasOwn(record, key))
    && record.version === 1 && record.units === "metres"
    && positive(record.armSpanM) && positive(record.shoulderHeightM) && positive(record.eyeToShoulderM)
    && Number.isFinite(record.shoulderHeightM + record.eyeToShoulderM)
    && (record.spanMeasurement === "both" || record.spanMeasurement === "left-derived" || record.spanMeasurement === "right-derived");
}

/** A real finite pose with a usable rotation, never a zero quaternion. @param {unknown} value @returns {value is XrPose} */
function isPose(value) {
  const pose = /** @type {XrPose|null|undefined} */ (value);
  if (!pose?.position || !pose.orientation) return false;
  const { position: p, orientation: q } = pose;
  return [p.x, p.y, p.z, q.x, q.y, q.z, q.w].every((v) => typeof v === "number" && Number.isFinite(v))
    && positive(Math.hypot(q.x, q.y, q.z, q.w));
}

/** @param {Readonly<{left?:unknown,right?:unknown}>|undefined} grips @param {ActiveHand|undefined} activeHand */
function requiredPosesPresent(grips, activeHand) {
  return activeHand ? isPose(grips?.[activeHand]) : isPose(grips?.left) && isPose(grips?.right);
}

/**
 * Call only at the explicit T-pose commit, with that commit's actual head and
 * grips. Rechecking native T-pose geometry prevents a retained/default body
 * from being captured against a later unrelated head height. The caller owns
 * the commit decision and nonempty calibration ID; neither is persisted.
 * Returns null on failure and does not change any supplied state.
 * @param {Readonly<{committed:boolean,calibrationId:string,calibration:Readonly<XrCalibration>,head:unknown,grips:Readonly<{left?:unknown,right?:unknown}>,activeHand?:ActiveHand,seated?:boolean}>} options
 * @returns {XrBodyMetrics|null}
 */
export function captureXrBodyMetrics(options) {
  if (!options || options.committed !== true || typeof options.calibrationId !== "string" || !options.calibrationId.trim()
    || !activeHandValid(options.activeHand) || !isPose(options.head) || !requiredPosesPresent(options.grips, options.activeHand)) return null;
  const { calibration, head, activeHand } = options;
  if (!calibration || !positive(calibration.armSpanM) || !positive(calibration.shoulderHeightM)) return null;
  let measured;
  try {
    measured = xrTposeCalibration({ left: options.grips.left, right: options.grips.right }, head, { activeHand, seated: options.seated });
  } catch {
    return null;
  }
  if (!measured || measured.armSpanM !== calibration.armSpanM || measured.shoulderHeightM !== calibration.shoulderHeightM || measured.facingYawRad !== calibration.facingYawRad
    || measured.bodyCentreM.x !== calibration.bodyCentreM?.x || measured.bodyCentreM.z !== calibration.bodyCentreM?.z) return null;
  const profile = Object.freeze({ version: /** @type {const} */ (1), units: /** @type {const} */ ("metres"), armSpanM: calibration.armSpanM,
    shoulderHeightM: calibration.shoulderHeightM, eyeToShoulderM: head.position.y - calibration.shoulderHeightM,
    spanMeasurement: activeHand ? /** @type {"left-derived"|"right-derived"} */ (`${activeHand}-derived`) : /** @type {const} */ ("both") });
  return isXrBodyMetrics(profile) ? profile : null;
}

/**
 * Explicit saved-body restore: no T-pose required. Current head supplies yaw
 * and placement; saved native eye offset supplies the NEW local shoulder
 * height, including a seated/new-floor placement. Required actual controllers
 * follow the caller's CURRENT global activeHand, never the measurement tag.
 *
 * The returned geometry has no calibration ID, readiness, evidence, temporal
 * history or score. The caller must issue fresh commit authority and continue
 * the existing live tracking/freshness checks before producing native frames.
 * This function receives the caller's current frame; it cannot establish pose
 * freshness from bare numeric poses and must not be used with cached poses.
 * @param {unknown} profile
 * @param {Readonly<{head:unknown,grips:Readonly<{left?:unknown,right?:unknown}>,activeHand?:ActiveHand}>} options
 * @returns {Readonly<{calibration:Readonly<XrCalibration>,modeCalibrations:Readonly<{flow:Readonly<XrCalibration>,boxing:Readonly<XrCalibration>}>}>|null}
 */
export function restoreXrBodyMetrics(profile, options) {
  if (!isXrBodyMetrics(profile) || !options || !activeHandValid(options.activeHand)
    || !isPose(options.head) || !requiredPosesPresent(options.grips, options.activeHand)) return null;
  const head = options.head;
  const shoulderHeightM = head.position.y - profile.eyeToShoulderM;
  if (!positive(shoulderHeightM)) return null;
  // Reuse the native head-yaw helper. None of its provisional anthropometric
  // dimensions/default span/clamp escape: overwrite every body dimension below.
  try {
    const placement = xrCalibrationFromHead(head, { armSpanM: profile.armSpanM });
    const yaw = placement.facingYawRad;
    const calibration = createXrCalibration({ armSpanM: profile.armSpanM, shoulderHeightM, facingYawRad: yaw,
      bodyCentreM: { x: head.position.x + Math.sin(yaw) * xrEyesAheadOfShouldersM, z: head.position.z + Math.cos(yaw) * xrEyesAheadOfShouldersM },
      cellMetres: profile.armSpanM / 4, hitPlaneDistanceM: 0 });
    return Object.freeze({ calibration, modeCalibrations: Object.freeze({ flow: xrModeCalibration(calibration, "flow"), boxing: xrModeCalibration(calibration, "boxing") }) });
  } catch {
    return null;
  }
}

/**
 * The same athlete, placed where they stand now (after a headset pause or recentre). Measured
 * proportions when known, else the head estimate with the current arm span. The athlete faces the
 * CURRENT lane, so a song already turned by `headingDegrees` keeps its base facing.
 * @param {unknown} profile @param {Readonly<XrCalibration>} body
 * @param {Readonly<{head:XrPose,grips:Readonly<{left?:unknown,right?:unknown}>,activeHand?:ActiveHand,headingDegrees?:number}>} options
 * @returns {Readonly<XrCalibration>}
 */
export function placeXrBody(profile, body, { head, grips, activeHand, headingDegrees = 0 }) {
  const placed = restoreXrBodyMetrics(profile, { head, grips, activeHand })?.calibration ?? xrCalibrationFromHead(head, { armSpanM: body.armSpanM });
  return headingDegrees ? createXrCalibration({ ...placed, facingYawRad: placed.facingYawRad + headingDegrees * Math.PI / 180 }) : placed;
}
