// @ts-check
/**
 * The one set of knee-strike settings, read by the game and by the tuning page.
 * Null means "same as ordinary notes" or "as the converted chart says". Values
 * copied from the tuning page replace these defaults; nothing else changes.
 */
export const kneeDifficulties = Object.freeze(["Easy", "Normal", "Hard", "Expert", "ExpertPlus"]);
/** Every converted chart keeps ordinary notes clear from this long before the knee hit. */
export const chartPrepMs = 3600;

export const defaultKneeStrikeTuning = freeze({
  /** Per level: prepMs starts the knee window, ringLeadMs is when rings reach the athlete, both before the knee hit. */
  timing: { Easy: null, Normal: null, Hard: null, Expert: null, ExpertPlus: null },
  /** Hands may leave the rings this long before the knee hit. */
  slamMs: null,
  /** guideStartMs: how long before the hit the guide dots leave the rings and slam down to the knee (never before the slam starts, so values longer than the slam wait for it); guideCurve: 1 = steady, above 1 = linger high, then a late fast drop. */
  look: { spawnDistanceWorldUnits: null, flyInHeightWorldUnits: null, flyInMs: null, speedScale: 1, sizeScale: 1, guideStartMs: 1500, guideCurve: 1.5 },
  /** VR controller rumble while a caught ring stays near its guide dots: strength 0..1 (0 = off), pulse length,
   * gap between pulses, and range (how near counts; null = the strike's Closeness). Separate from the dot look. */
  rumble: { strength: 0.25, pulseMs: 60, gapMs: 50, range: null },
  judge: {
    holdDurationMs: 50, contactToleranceMs: 100, freshnessMs: 150, maxSampleGapMs: 150, minimumConfidence: 0.6,
    acquisitionRadius: 0.22, pathRadius: 0.22, terminalRadius: 0.22, maxProgressStep: 0.3, backtrackTolerance: 0.1,
    terminalProgress: 0.93, handSpreadAtKnee: 0.2
  }
});
/** @typedef {{prepareStartMs:number,holdStartMs:number,descentStartMs:number,contactMs:number,recoveryEndMs:number}} KneePhases */
/** @typedef {{timing:Readonly<Record<string,Readonly<{prepMs:number,ringLeadMs:number}>|null>>,slamMs:number|null,look:typeof defaultKneeStrikeTuning.look,rumble?:typeof defaultKneeStrikeTuning.rumble,judge:typeof defaultKneeStrikeTuning.judge}} KneeStrikeTuning */

/**
 * Move the ring arrival and slam start for drawing and judging together. The knee
 * hit stays on the music. Unset values return the chart's own phases unchanged.
 * @param {Readonly<KneePhases>} phases @param {string|null|undefined} difficulty @param {KneeStrikeTuning} tuning @returns {Readonly<KneePhases>}
 */
export function kneePhasesFor(phases, difficulty, tuning = defaultKneeStrikeTuning) {
  const timing = tuning.timing[difficulty ?? ""] ?? null;
  if (timing === null && tuning.slamMs === null) return phases;
  const contactMs = phases.contactMs, slamMs = tuning.slamMs ?? contactMs - phases.descentStartMs;
  const next = {
    prepareStartMs: timing ? contactMs - timing.prepMs : phases.prepareStartMs,
    holdStartMs: timing ? contactMs - timing.ringLeadMs : phases.holdStartMs,
    descentStartMs: contactMs - slamMs, contactMs, recoveryEndMs: phases.recoveryEndMs
  };
  const times = Object.values(next);
  if (!times.every(Number.isFinite) || next.prepareStartMs < 0 || times.some((time, i) => i > 0 && time <= times[i - 1])) throw new RangeError("Knee timing must run prep, rings, slam, hit in that order");
  return Object.freeze(next);
}

/** Spawn and fly-in for knees, from the song's own note values unless a setting replaces them.
 * @param {number} contactMs @param {{spawnDistanceWorldUnits:number|null,flyInMs:number}} song @param {KneeStrikeTuning["look"]} look @param {number} worldUnitsPerMs */
export function kneeSpawnTiming(contactMs, song, look, worldUnitsPerMs) {
  const distance = look.spawnDistanceWorldUnits ?? song.spawnDistanceWorldUnits;
  if (distance === null) return {};
  const normalSpawnMs = Math.max(0, contactMs - distance / (worldUnitsPerMs * look.speedScale));
  return { normalSpawnMs, skyPreludeStartMs: Math.max(0, normalSpawnMs - (song.flyInMs === 0 ? 0 : look.flyInMs ?? song.flyInMs)) };
}

/** @template T @param {T} value @returns {Readonly<T>} */
function freeze(value) { if (value && typeof value === "object") { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }
