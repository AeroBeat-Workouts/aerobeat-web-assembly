// @ts-check
// Browser-local persistence only. Native services retain validation, restore,
// framing, tracking and readiness authority. Authentication never owns these metrics.
// Keep the historical key and envelope so existing valid measurements survive.
export const GUEST_CALIBRATION_KEY = "aerobeat.calibration.guest.v1";
export const DEVICE_INPUT_KEY = "aerobeat.inputMode.v1";
export const CALIBRATION_HAND_KEY = "aerobeat.calibration.hand.v1";

/** @typedef {{getItem:(key:string)=>string|null,setItem:(key:string,value:string)=>void,removeItem:(key:string)=>void}} CalibrationStorage */
/** @typedef {{version:1,units:"projected_world",shoulderWidthWorldUnits:number,shoulderToWristWorldUnits:{left:number|null,right:number|null},padding:{left:number,right:number,top:number,bottom:number}}} WebcamMetrics */
/** @typedef {{version:1,units:"metres",armSpanM:number,shoulderHeightM:number,eyeToShoulderM:number,spanMeasurement:"both"|"left-derived"|"right-derived"}} XrMetrics */
/** @typedef {{schemaVersion:1,profiles:{webcam?:WebcamMetrics,xr?:XrMetrics}}} CalibrationMetrics */
/** Actual native isBodyMetricsProfile/isXrBodyMetrics, supplied after normal intake.
 * @typedef {{webcam:(value:unknown)=>boolean,xr:(value:unknown)=>boolean}} NativeValidators
 */

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function record(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
/** @param {Record<string,unknown>} value @param {string[]} allowed */
function onlyKeys(value, allowed) { return Reflect.ownKeys(value).every((key) => typeof key === "string" && allowed.includes(key)); }
/** @template T @param {T} value @returns {T} */
function freeze(value) {
  if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}

/** Validate only the storage envelope; source-specific validation stays native.
 * No defaults, unit conversion, camera bounds, poses or restored state are added.
 * @param {unknown} value @param {NativeValidators} native @returns {CalibrationMetrics|null}
 */
export function calibrationMetrics(value, native) {
  try {
    if (!record(value) || !onlyKeys(value, ["schemaVersion", "profiles"]) || !Object.hasOwn(value, "schemaVersion") || !Object.hasOwn(value, "profiles") || value.schemaVersion !== 1 || !record(value.profiles)) return null;
    const p = value.profiles;
    if (!onlyKeys(p, ["webcam", "xr"]) || !Reflect.ownKeys(p).length) return null;
    if (Object.hasOwn(p, "webcam") && !native.webcam(p.webcam)) return null;
    if (Object.hasOwn(p, "xr") && !native.xr(p.xr)) return null;
    const json = JSON.stringify(value);
    if (new TextEncoder().encode(json).byteLength > 8192) return null;
    return freeze(JSON.parse(json));
  } catch { return null; }
}
/** @param {CalibrationStorage|null} storage @param {string} key */
function readStored(storage, key) { try { return JSON.parse(storage?.getItem(key) ?? "null"); } catch { return null; } }
/** @param {CalibrationMetrics|null} before @param {CalibrationMetrics} patch */
function measuredPatch(before, patch) {
  const profiles = { ...patch.profiles };
  const oldW = before?.profiles.webcam, newW = profiles.webcam;
  // Never replace a broader measured profile with its chosen-hand projection.
  // Do not combine spans from independent calibration geometries either.
  if (oldW && newW && Object.values(oldW.shoulderToWristWorldUnits).every(span => span !== null) &&
      Object.values(newW.shoulderToWristWorldUnits).includes(null)) delete profiles.webcam;
  if (before?.profiles.xr?.spanMeasurement === "both" && profiles.xr && profiles.xr.spanMeasurement !== "both") delete profiles.xr;
  return profiles;
}

/**
 * Native validators are mandatory. A stored profile is NOT live readiness.
 * Measurements belong to this browser, separately for webcam and XR, regardless
 * of sign-in identity. This store has no account load, save or promotion path.
 * @param {{storage:CalibrationStorage|null,native:NativeValidators}} options
 */
export function createCalibrationProfile({ storage, native }) {
  const currentMetrics = () => calibrationMetrics(readStored(storage, GUEST_CALIBRATION_KEY), native);
  const inputMode = () => {
    const mode = readStored(storage, DEVICE_INPUT_KEY);
    return mode === "webcam" || mode === "vr" ? mode : null;
  };
  return {
    inputMode,
    activeHand() {
      const hand = readStored(storage, CALIBRATION_HAND_KEY);
      return hand === "left" || hand === "right" ? hand : null;
    },
    /** @param {"left"|"right"|null} hand */
    setActiveHand(hand) {
      if (hand !== null && hand !== "left" && hand !== "right") throw new TypeError("calibration_hand_invalid");
      if (!storage) throw new Error("calibration_storage_unavailable");
      storage.setItem(CALIBRATION_HAND_KEY, JSON.stringify(hand));
    },
    /** @param {"webcam"|"vr"} mode */
    setInputMode(mode) {
      if (mode !== "webcam" && mode !== "vr") throw new TypeError("calibration_input_mode_invalid");
      if (!storage) throw new Error("calibration_storage_unavailable");
      storage.setItem(DEVICE_INPUT_KEY, JSON.stringify(mode));
    },
    metrics: currentMetrics,
    /** Setup decision only; native restore still checks compatibility and live framing.
     * @param {{activeHand?:"left"|"right"|null}} [options]
     */
    setup({ activeHand = null } = {}) {
      const metrics = currentMetrics(), mode = inputMode();
      const w = metrics?.profiles.webcam;
      const compatible = mode === "vr" ? Boolean(metrics?.profiles.xr) : mode === "webcam" && Boolean(w && (activeHand ? w.shoulderToWristWorldUnits[activeHand] !== null : w.shoulderToWristWorldUnits.left !== null && w.shoulderToWristWorldUnits.right !== null));
      return Object.freeze({ inputMode: mode, metrics, needsCalibration: !compatible });
    },
    /** Remove only this mode's saved measurement, not the device input choice.
     * @param {"webcam"|"xr"} mode
     */
    clearMode(mode) {
      if (mode !== "webcam" && mode !== "xr") throw new TypeError("calibration_profile_mode_invalid");
      if (!storage) throw new Error("calibration_storage_unavailable");
      const profiles = { ...currentMetrics()?.profiles };
      delete profiles[mode];
      if (Object.keys(profiles).length) storage.setItem(GUEST_CALIBRATION_KEY, JSON.stringify({ schemaVersion: 1, profiles }));
      else storage.removeItem(GUEST_CALIBRATION_KEY);
    },
    /** Only genuine native measured_t_pose commits may persist. captureBodyMetrics
     * can also expose restored/chosen-hand projections: caller MUST pass the actual
     * native model's calibrationMethod, never infer provenance from non-null capture.
     * @param {unknown} measured @param {{calibrationMethod:string}} source
     */
    async saveMeasured(measured, source) {
      const metrics = calibrationMetrics(measured, native);
      if (source?.calibrationMethod !== "measured_t_pose") throw new Error("calibration_not_measured_t_pose");
      if (!metrics) throw new TypeError("calibration_metrics_invalid");
      const before = currentMetrics();
      const supplied = measuredPatch(before, metrics);
      if (!Object.keys(supplied).length) return before;
      if (!storage) throw new Error("calibration_storage_unavailable");
      const merged = freeze(/** @type {CalibrationMetrics} */ ({ schemaVersion: 1, profiles: { ...before?.profiles, ...supplied } }));
      storage.setItem(GUEST_CALIBRATION_KEY, JSON.stringify(merged));
      return merged;
    },
    exportLocal() { return Object.freeze({ bodyMetrics: currentMetrics() }); },
    deleteLocal() {
      if (!storage) throw new Error("calibration_storage_unavailable");
      storage.removeItem(GUEST_CALIBRATION_KEY); storage.removeItem(DEVICE_INPUT_KEY); storage.removeItem(CALIBRATION_HAND_KEY);
    }
  };
}
