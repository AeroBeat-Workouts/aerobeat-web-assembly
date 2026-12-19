/**
 * Final points for one gameplay snapshot, or null when the award is unknown.
 * Counts cover the same scheduled spans and served levels, not hits. Removal
 * flags describe hazards actually removed from active sections, not switches.
 */
export function songScore({
  scorePartitions, forwardFlowTargets, selectedTargets,
  speed = 1, ghostNotes = false, removedObstacles = false, removedFlowBombs = false,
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

  let percent = speed === 0.75 ? 70 : speed === 1.25 ? 108 : 100;
  if (ghostNotes) percent += 11;
  if (removedObstacles) percent -= 5;
  if (removedFlowBombs && hasFlow) percent -= 10;
  return Math.round(points * forwardFlowTargets * percent / (selectedTargets * 100));
}
