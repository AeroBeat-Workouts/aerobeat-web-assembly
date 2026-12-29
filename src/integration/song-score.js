import { normalizeEarlySpawn } from '../workout-modifiers.js';

const earlySpawnPercent = { off: 100, half: 95, full: 90 };

export const SONG_SCORE_PERCENTAGES = Object.freeze({
  normal: 100,
  slow: 70,
  fast: 108,
  ghostNotes: 11,
  removedObstacles: -5,
  removedFlowBombs: -10,
});

/** Add modifier percentage points; removed Flow bombs only affect Flow sections. */
export function songScorePercent({
  speed = 1, ghostNotes = false, earlySpawn = 'off', removedObstacles = false, removedFlowBombs = false,
  hasFlow = false,
} = {}) {
  let percent = speed === 0.75 ? SONG_SCORE_PERCENTAGES.slow
    : speed === 1.25 ? SONG_SCORE_PERCENTAGES.fast : SONG_SCORE_PERCENTAGES.normal;
  if (ghostNotes) percent += SONG_SCORE_PERCENTAGES.ghostNotes;
  if (removedObstacles) percent += SONG_SCORE_PERCENTAGES.removedObstacles;
  if (removedFlowBombs && hasFlow) percent += SONG_SCORE_PERCENTAGES.removedFlowBombs;
  // Early Spawn scales the combined modifier total, not the base score.
  return percent * earlySpawnPercent[normalizeEarlySpawn(earlySpawn)] / 100;
}

/**
 * Final points for one gameplay snapshot, or null when the award is unknown.
 * Counts cover the same scheduled spans and served levels, not hits. Removal
 * flags describe hazards actually removed from active sections, not switches.
 */
export function songScore({
  scorePartitions, forwardFlowTargets, selectedTargets,
  speed = 1, ghostNotes = false, earlySpawn = 'off', removedObstacles = false, removedFlowBombs = false,
}) {
  if (!Number.isSafeInteger(forwardFlowTargets) || forwardFlowTargets <= 0 ||
      !Number.isSafeInteger(selectedTargets) || selectedTargets <= 0 ||
      !Array.isArray(scorePartitions) || !scorePartitions.length) return null;

  let points = 0;
  let hasFlow = false;
  for (const partition of scorePartitions) {
    if (!Number.isSafeInteger(partition?.score) || partition.score < 0) return null;
    points += partition.score;
    if (partition.rulesetId === 'flow_colliders_v1') hasFlow = true;
  }

  const percent = songScorePercent({ speed, ghostNotes, earlySpawn, removedObstacles, removedFlowBombs, hasFlow });
  return Math.round(points * forwardFlowTargets * percent / (selectedTargets * 100));
}
