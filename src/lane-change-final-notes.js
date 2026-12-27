// @ts-check
/**
 * a21gi: mark the final punch/flow beat of the old lane before each left/right turn cut with a
 * render-only `laneChangeFinal: {turn}`. Each turn looks only after the previous cut (and at most
 * 6 s before its cue), so overlapping cues never re-mark an earlier turn's notes. Chart, scoring
 * and hit windows are untouched; in Flow this marks both notes of the final pair.
 */
/**
 * Choose the marked note ids once from the whole chart. `notes` must be every punch/flow note of the
 * chart (not just the notes visible this frame), otherwise a turn whose real final note has not
 * spawned yet would mark whichever earlier note happens to be the latest visible one.
 * @param {readonly {id:string, kind:string, beatCenterMs:number}[]} notes
 * @param {{cues?: readonly {kind:string, startMs:number, endMs:number}[]}|null|undefined} timeline
 * @returns {ReadonlyMap<string,string>} note id -> turn
 */
export function laneChangeFinalMarks(notes, timeline) {
  const turns = (timeline?.cues ?? []).filter((cue) => cue.kind === "left" || cue.kind === "right");
  const marks = new Map();
  let previousCutMs = -Infinity;
  for (const cue of turns) {
    const fromMs = Math.max(previousCutMs, cue.startMs - 6000);
    previousCutMs = cue.endMs;
    let last = -Infinity;
    for (const t of notes) if ((t.kind === "punch" || t.kind === "flow") && t.beatCenterMs >= fromMs && t.beatCenterMs < cue.endMs && t.beatCenterMs > last) last = t.beatCenterMs;
    if (last === -Infinity) continue;
    for (const t of notes) if ((t.kind === "punch" || t.kind === "flow") && t.beatCenterMs === last) marks.set(t.id, cue.kind);
  }
  return marks;
}

/**
 * Apply precomputed marks to this frame's targets. Only punch/flow targets can carry a mark.
 * @template {{id:string, kind:string}} T
 * @param {readonly T[]} targets
 * @param {ReadonlyMap<string,string>} marks
 * @param {boolean} [oneHanded] the run's One-handed modifier is on
 * @returns {readonly (T | T & {laneChangeFinal:{turn:string, any?:true}})[]}
 */
export function applyLaneChangeFinals(targets, marks, oneHanded = false) {
  if (!marks.size) return targets;
  // bxmym: with One-handed, a Flow final with no direction (the content made it Any because its swing
  // pointed away from the turn) draws as the Any circle with the orbs. Two hands keep the ">>" look.
  return targets.map((t) => (t.kind === "punch" || t.kind === "flow") && marks.has(t.id) ? { ...t, laneChangeFinal: Object.freeze({ turn: /** @type {string} */ (marks.get(t.id)), ...(oneHanded && t.kind === "flow" && !(/** @type {{direction?:unknown}} */ (t).direction) ? { any: true } : {}) }) } : t);
}

/**
 * Convenience for a complete chart: mark finals among `targets` (which must be the whole chart).
 * @template {{id:string, kind:string, beatCenterMs:number}} T
 * @param {readonly T[]} targets
 * @param {{cues?: readonly {kind:string, startMs:number, endMs:number}[]}|null|undefined} timeline
 */
export function markLaneChangeFinals(targets, timeline) { return applyLaneChangeFinals(targets, laneChangeFinalMarks(targets, timeline)); }
