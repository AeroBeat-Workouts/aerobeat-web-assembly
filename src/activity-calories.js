/**
 * Rough active kcal, not a physiological measurement. Assume the signed-in
 * athlete's saved weight (weightKg, 25–300 kg), else a standard 70 kg athlete,
 * at 5 MET (metabolic equivalents) for 60 successful moves/minute.
 * Subtract 1 resting MET; kcal/min = net MET × 3.5 × kg / 200. Scale by
 * judged hits alone: pauses, tracking gaps, misses and idle time add nothing.
 * Mouse and replay use visual_test, never physical Play. Use raw hits before
 * summary defaults so missing data isn't reported as a measured zero.
 * The weight only scales the estimate; it is never part of the result.
 */
export function songActivity(session, input, partition, weightKg) {
  if (session?.purpose !== 'play' || (input !== 'xr' && input !== 'camera')) return {};
  const hits = partition?.hits;
  // A new score partition starts at zero even without tracking. Require at
  // least one physical hit; small measured amounts can still round to 0 kcal.
  if (!Number.isSafeInteger(hits) || hits <= 0) return {};
  const activeKcalPerMinute = (5 - 1) * 3.5 * estimateWeightKg(weightKg) / 200;
  return { caloriesEstimate: hits / 60 * activeKcalPerMinute };
}

/** The weight used for estimates: a finite 25–300 kg value, else 70 kg. @param {unknown} weightKg */
export function estimateWeightKg(weightKg) {
  return typeof weightKg === 'number' && Number.isFinite(weightKg) && weightKg >= WEIGHT_MIN_KG && weightKg <= WEIGHT_MAX_KG ? weightKg : 70;
}

// The signed-in athlete's own private weight (bfbg.31). The server stores kg plus
// the athlete's preferred unit; it is read only from /v1/me and never shared.
export const KG_PER_LB = 0.45359237;
export const WEIGHT_MIN_KG = 25;
export const WEIGHT_MAX_KG = 300;
/** Shown exactly; the server records the same text (version 2026-12-28). */
export const WEIGHT_CONSENT_TEXT = "I agree AeroBeat may store my weight privately to improve calorie estimates.";

/** @typedef {{kg: number, unit: "kg" | "lb"}} Weight */

/** A valid saved weight from a /v1/me or PUT /v1/me/weight body, else null. @param {unknown} value @returns {Weight | null} */
export function ownWeight(value) {
  const w = /** @type {any} */ (value);
  return w && Number.isFinite(w.kg) && w.kg >= WEIGHT_MIN_KG && w.kg <= WEIGHT_MAX_KG && (w.unit === "kg" || w.unit === "lb")
    ? { kg: w.kg, unit: w.unit } : null;
}

/** The weight in its own unit: kg with at most 1 decimal, lb whole. @param {Weight} weight */
export function weightInUnit(weight) {
  return weight.unit === "lb" ? Math.round(weight.kg / KG_PER_LB) : Math.round(weight.kg * 10) / 10;
}

/** "72 kg", "72.5 kg" or "159 lb". @param {Weight} weight */
export function formatWeight(weight) {
  return `${weightInUnit(weight)} ${weight.unit}`;
}

/** The Account row value: the saved weight or "Not set". @param {Weight | null | undefined} weight */
export function weightRowValue(weight) {
  const w = ownWeight(weight);
  return `${w ? formatWeight(w) : "Not set"} ›`;
}

/** Keep only digits and one decimal point from typed text. @param {string} text */
export function weightDraftText(text) {
  const [whole, ...rest] = String(text ?? "").replace(/[^\d.]/g, "").split(".");
  return (rest.length ? `${whole}.${rest.join("")}` : whole).slice(0, 6);
}

/** A typed weight as a positive number, else null. @param {string} draft */
export function parseWeightDraft(draft) {
  const text = weightDraftText(draft);
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** Whether a value in the given unit is within the accepted 25–300 kg. @param {number} value @param {"kg" | "lb"} unit */
export function weightInRange(value, unit) {
  if (!Number.isFinite(value)) return false;
  const kg = Math.round((unit === "lb" ? value * KG_PER_LB : value) * 10) / 10;
  return kg >= WEIGHT_MIN_KG && kg <= WEIGHT_MAX_KG;
}

/** Convert a typed draft when the athlete switches unit; unparsable text is kept. @param {string} draft @param {"kg" | "lb"} to */
export function convertWeightDraft(draft, to) {
  const value = parseWeightDraft(draft);
  if (value === null) return draft;
  return String(to === "lb" ? Math.round(value / KG_PER_LB) : Math.round(value * KG_PER_LB * 10) / 10);
}

// Device-local, per signed-in athlete. Keep fractions until display so short
// songs accumulate. Storage failures must not interrupt the workout.
const key = id => `aerobeat.activeKcal.v1:${id}`;
function readCalories(storage, id) {
  if (!id) return undefined;
  try {
    const raw = storage?.getItem(key(id));
    const value = Number(raw);
    if (raw?.trim() && Number.isFinite(value) && value >= 0) return value;
  } catch { /* unavailable */ }
  return undefined;
}

export function calorieTotal(storage, id) {
  const value = readCalories(storage, id);
  return value === undefined ? undefined : Math.round(value);
}

export function addCalories(storage, id, estimate) {
  if (!id || !Number.isFinite(estimate) || estimate < 0) return;
  const total = (readCalories(storage, id) ?? 0) + estimate;
  try { storage?.setItem(key(id), String(total)); } catch { /* unavailable */ }
}

export function clearCalories(storage, id) {
  if (!id) return;
  try { storage?.removeItem(key(id)); } catch { /* unavailable */ }
}

/** Shown while the weight endpoint is not deployed (404) or unreachable. */
export const WEIGHT_UNAVAILABLE_TEXT = "Weight saving is coming soon.";

/**
 * Whether a weight write failed because the service is not there yet: a 404
 * response, or a thrown error with no HTTP status (network failure). Real
 * server answers such as 400 invalid_request stay ordinary errors.
 * @param {{status?: unknown} | null | undefined} result @param {unknown} [error]
 */
export function weightServiceUnavailable(result, error) {
  if (error !== undefined) return !Number.isInteger(/** @type {any} */ (error)?.status) || /** @type {any} */ (error).status === 404;
  return result?.status === 404;
}
