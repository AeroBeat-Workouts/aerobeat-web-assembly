import { songScore } from './song-score.js';

// Gameplay keeps the starting package on the session. Only committed swaps
// appear in chartSwaps. A target on the seam belongs to the incoming chart.
function servedCounts(gameplay, packages, input) {
  const swaps = gameplay.chartSwaps ?? [];
  let packageId = gameplay.session.packageId, start = -Infinity;
  let forwardFlowTargets = 0, selectedTargets = 0;
  for (let index = 0; index <= swaps.length; index++) {
    const counts = packages?.find(entry => entry.packageId === packageId)?.scoreMetadata?.[input];
    if (!counts) return null;
    if (!swaps.length) return { forwardFlowTargets: counts.forward, selectedTargets: counts.selected };
    const swap = swaps[index], end = swap ? swap.switchAtMs : Infinity;
    if (swap && (!Number.isFinite(end) || end <= start)) return null;
    const inSpan = time => time >= start && time < end;
    for (const key of ['forward', 'selected']) {
      const times = counts[`${key}Ms`];
      if (!Array.isArray(times) || times.length !== counts[key] || !times.every(Number.isFinite)) return null;
      const count = times.filter(inSpan).length;
      if (key === 'forward') forwardFlowTargets += count;
      else selectedTargets += count;
    }
    start = end;
    packageId = swap?.toPackageId;
  }
  return { forwardFlowTargets, selectedTargets };
}

export function hostedSongScore(gameplay, packages, input, modifiers) {
  const { scorePartitions } = gameplay;
  const raw = scorePartitions?.reduce((sum, part) => sum + Number(part?.score ?? 0), 0) ?? 0;
  const counts = servedCounts(gameplay, packages, input);
  const award = counts && songScore({
    ...counts, scorePartitions, speed: modifiers?.speed, ghostNotes: modifiers?.ghostNotes,
    removedObstacles: scorePartitions?.some(part => part?.modifierIds?.includes('no_obstacles')),
    removedFlowBombs: scorePartitions?.some(part => part?.rulesetId === 'flow_colliders_v1' && part.modifierIds?.includes('no_bombs')),
  });
  return { score: award ?? raw, songRankable: award != null };
}
