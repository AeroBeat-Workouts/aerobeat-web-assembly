// @ts-check
/**
 * a21gi: mark the final punch/flow beat of the old lane before each left/right turn cut with a
 * render-only `laneChangeFinal: {turn}`. Each turn looks only after the previous cut (and at most
 * 6 s before its cue), so overlapping cues never re-mark an earlier turn's notes. Chart, scoring
 * and hit windows are untouched; in Flow this marks both notes of the final pair.
 */
/**
 * @template {{id:string, kind:string, beatCenterMs:number}} T
 * @param {readonly T[]} targets
 * @param {{cues?: readonly {kind:string, startMs:number, endMs:number}[]}|null|undefined} timeline
 * @returns {readonly (T | T & {laneChangeFinal:{turn:string}})[]}
 */
export function markLaneChangeFinals(targets, timeline) {
  const turns = (timeline?.cues ?? []).filter((cue) => cue.kind === "left" || cue.kind === "right");
  if (!turns.length) return targets;
  const marks = new Map();
  let previousCutMs = -Infinity;
  for (const cue of turns) {
    const fromMs = Math.max(previousCutMs, cue.startMs - 6000);
    previousCutMs = cue.endMs;
    let last = -Infinity;
    for (const t of targets) if ((t.kind === "punch" || t.kind === "flow") && t.beatCenterMs >= fromMs && t.beatCenterMs < cue.endMs && t.beatCenterMs > last) last = t.beatCenterMs;
    if (last === -Infinity) continue;
    for (const t of targets) if ((t.kind === "punch" || t.kind === "flow") && t.beatCenterMs === last) marks.set(t.id, cue.kind);
  }
  return marks.size ? targets.map((t) => marks.has(t.id) ? { ...t, laneChangeFinal: Object.freeze({ turn: marks.get(t.id) }) } : t) : targets;
}
