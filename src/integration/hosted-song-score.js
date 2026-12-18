import { songScore } from './song-score.js';

// Gameplay keeps the starting package on the session. Only committed swaps
// appear in chartSwaps. A target on the seam belongs to the incoming chart.
function servedCounts(gameplay, packages, input, { mode, singletonKneeMs } = {}) {
  if (singletonKneeMs !== undefined && !singletonKneeMs?.every(Number.isFinite)) return null;
  const swaps = gameplay.chartSwaps ?? [];
  let packageId = gameplay.session.packageId, start = -Infinity;
  let forwardFlowTargets = 0, selectedTargets = 0;
  for (let index = 0; index <= swaps.length; index++) {
    const metadata = packages?.find(entry => (entry.packageId ?? entry.package?.packageId) === packageId)?.scoreMetadata;
    // Only base bundles carry a separate Boxing schedule. Selected Mix may end in Boxing.
    const counts = (mode === 'boxing' && metadata?.boxing ? metadata.boxing : metadata)?.[input];
    if (!counts) return null;
    const swap = swaps[index], end = swap ? swap.switchAtMs : Infinity;
    if (swap && (!Number.isFinite(end) || end <= start)) return null;
    const inSpan = time => time >= start && time < end;
    // Replace the included knee cues, not other targets at the same timestamps.
    if (singletonKneeMs) {
      if (!Array.isArray(counts.kneeMs) || !counts.kneeMs.every(Number.isFinite)) return null;
      selectedTargets += singletonKneeMs.filter(inSpan).length - counts.kneeMs.filter(inSpan).length;
    }
    if (!swaps.length) return { forwardFlowTargets: counts.forward, selectedTargets: counts.selected + selectedTargets };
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

export function hostedSongScore(gameplay, packages, input, modifiers, schedule) {
  const { scorePartitions } = gameplay;
  const raw = scorePartitions?.reduce((sum, part) => sum + Number(part?.score ?? 0), 0) ?? 0;
  const counts = servedCounts(gameplay, packages, input, schedule);
  const award = counts && songScore({
    ...counts, scorePartitions, speed: modifiers?.speed, ghostNotes: modifiers?.ghostNotes,
    removedObstacles: scorePartitions?.some(part => part?.modifierIds?.includes('no_obstacles')),
    removedFlowBombs: scorePartitions?.some(part => part?.rulesetId === 'flow_colliders_v1' && part.modifierIds?.includes('no_bombs')),
  });
  return { score: award ?? raw, songRankable: award != null };
}
