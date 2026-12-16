/**
 * Rough active kcal, not a physiological measurement. Assume a standard 70 kg
 * athlete at 5 MET (metabolic equivalents) for 60 successful moves/minute.
 * Subtract 1 resting MET; kcal/min = net MET × 3.5 × kg / 200. Scale by
 * judged hits alone: pauses, tracking gaps, misses and idle time add nothing.
 * Mouse and replay use visual_test, never physical Play. Use raw hits before
 * summary defaults so missing data isn't reported as a measured zero.
 */
export function songActivity(session, input, partition) {
  if (session?.purpose !== 'play' || (input !== 'xr' && input !== 'camera')) return {};
  const hits = partition?.hits;
  // A new score partition starts at zero even without tracking. Require at
  // least one physical hit; small measured amounts can still round to 0 kcal.
  if (!Number.isSafeInteger(hits) || hits <= 0) return {};
  const activeKcalPerMinute = (5 - 1) * 3.5 * 70 / 200;
  return { caloriesEstimate: hits / 60 * activeKcalPerMinute };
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
