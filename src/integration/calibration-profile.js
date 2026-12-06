// @ts-check
// 014 persistence only: native services retain closed profile validation, restore,
// framing, tracking and readiness authority. No production HTTP/auth binding here.
export const GUEST_CALIBRATION_KEY = "aerobeat.calibration.guest.v1";
export const DEVICE_INPUT_KEY = "aerobeat.inputMode.v1";

/** @typedef {{getItem:(key:string)=>string|null,setItem:(key:string,value:string)=>void,removeItem:(key:string)=>void}} CalibrationStorage */
/** @typedef {{version:1,units:"projected_world",shoulderWidthWorldUnits:number,shoulderToWristWorldUnits:{left:number|null,right:number|null},padding:{left:number,right:number,top:number,bottom:number}}} WebcamMetrics */
/** @typedef {{version:1,units:"metres",armSpanM:number,shoulderHeightM:number,eyeToShoulderM:number,spanMeasurement:"both"|"left-derived"|"right-derived"}} XrMetrics */
/** @typedef {{schemaVersion:1,profiles:{webcam?:WebcamMetrics,xr?:XrMetrics}}} CalibrationMetrics */
/** Actual native isBodyMetricsProfile/isXrBodyMetrics, supplied after normal intake.
 * @typedef {{webcam:(value:unknown)=>boolean,xr:(value:unknown)=>boolean}} NativeValidators
 */
/** save sends supplied mode profiles only; returns the backend's merged bodyMetrics.
 * @typedef {{load:()=>Promise<unknown>,save:(metrics:CalibrationMetrics)=>Promise<unknown>}} CalibrationProfileAdapter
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
  if (oldW && newW && ["left", "right"].some((hand) => oldW.shoulderToWristWorldUnits[hand] !== null && newW.shoulderToWristWorldUnits[hand] === null)) delete profiles.webcam;
  if (before?.profiles.xr?.spanMeasurement === "both" && profiles.xr && profiles.xr.spanMeasurement !== "both") delete profiles.xr;
  return profiles;
}

/**
 * Native validators are mandatory; account/native capture/restore adapters stay
 * unbound until normal supplier/backend handoff. A stored profile is NOT readiness.
 * Under13 is guest-only. Guest profiles are never auto-promoted on sign-in.
 * Local export/delete are device operations, not account API substitutes.
 * @param {{storage:CalibrationStorage|null,native:NativeValidators}} options
 */
export function createCalibrationProfile({ storage, native }) {
  /** @type {CalibrationProfileAdapter|null} */ let profile = null;
  /** @type {CalibrationMetrics|null} */ let accountMetrics = null;
  let generation = 0, signedIn = false, accountLoaded = false;
  let saveTail = Promise.resolve();
  const guestMetrics = () => calibrationMetrics(readStored(storage, GUEST_CALIBRATION_KEY), native);
  const currentMetrics = () => signedIn ? accountMetrics : guestMetrics();
  const inputMode = () => {
    const mode = readStored(storage, DEVICE_INPUT_KEY);
    return mode === "webcam" || mode === "vr" ? mode : null;
  };
  return {
    inputMode,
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
    /** Adapter load maps genuine GET /v1/me prefs.bodyMetrics (null if absent).
     * @param {{signedIn:boolean,under13?:boolean,profile?:CalibrationProfileAdapter|null}} account
     */
    async setAccount(account) {
      const owner = ++generation;
      signedIn = account.signedIn === true && account.under13 !== true;
      profile = signedIn ? account.profile ?? null : null;
      accountMetrics = null;
      accountLoaded = false;
      saveTail = Promise.resolve();
      if (!signedIn) return guestMetrics();
      if (!profile) throw new Error("calibration_profile_unavailable");
      const loading = profile.load();
      saveTail = loading.then(() => {}, () => {});
      const loaded = calibrationMetrics(await loading, native);
      if (owner !== generation) return null;
      accountMetrics = loaded;
      accountLoaded = true;
      return loaded;
    },
    /** Only genuine native measured_t_pose commits may persist. captureBodyMetrics
     * can also expose restored/chosen-hand projections: caller MUST pass the actual
     * native model's calibrationMethod, never infer provenance from non-null capture.
     * @param {unknown} measured @param {{calibrationMethod:string}} source
     */
    saveMeasured(measured, source) {
      const metrics = calibrationMetrics(measured, native);
      if (source?.calibrationMethod !== "measured_t_pose") return Promise.reject(new Error("calibration_not_measured_t_pose"));
      if (!metrics) return Promise.reject(new TypeError("calibration_metrics_invalid"));
      const owner = generation, target = profile, remote = signedIn;
      const operation = saveTail.then(async () => {
        if (owner !== generation) return null;
        if (remote && target && !accountLoaded) throw new Error("calibration_profile_not_loaded");
        const supplied = measuredPatch(currentMetrics(), metrics);
        if (!Object.keys(supplied).length) return currentMetrics();
        const patch = /** @type {CalibrationMetrics} */ ({ schemaVersion: 1, profiles: supplied });
        if (remote) {
          if (!target) throw new Error("calibration_profile_unavailable");
          const merged = calibrationMetrics(await target.save(patch), native);
          if (!merged) throw new Error("calibration_profile_response_invalid");
          if (owner !== generation) return null;
          accountMetrics = merged;
          return merged;
        }
        if (!storage) throw new Error("calibration_storage_unavailable");
        const merged = freeze(/** @type {CalibrationMetrics} */ ({ schemaVersion: 1, profiles: { ...guestMetrics()?.profiles, ...supplied } }));
        storage.setItem(GUEST_CALIBRATION_KEY, JSON.stringify(merged));
        return merged;
      });
      saveTail = operation.then(() => {}, () => {});
      return operation;
    },
    exportLocal() { return Object.freeze({ bodyMetrics: guestMetrics() }); },
    deleteLocal() {
      ++generation; accountMetrics = null; signedIn = false; profile = null;
      if (!storage) throw new Error("calibration_storage_unavailable");
      storage.removeItem(GUEST_CALIBRATION_KEY); storage.removeItem(DEVICE_INPUT_KEY);
    }
  };
}
