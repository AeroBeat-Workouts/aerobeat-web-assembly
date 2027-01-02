import { createAuthoredBeatToTimelineMs } from '@aerobeat/web-contracts/authored-timing';
import { boxingWalls } from './package-summary.js';
import { normalizeEarlySpawn } from '../workout-modifiers.js';
import { songScore } from './song-score.js';

// Only base bundles carry a separate Boxing schedule. Selected Mix may end in Boxing.
// p6dfq: a stored BeatSaver original scores against the matching AeroBeat chart's forward count
// (same served level and input), so one board ranks both chart sources. Never its own forward.
function packageScoreCounts(entry, input, mode, charts) {
  const metadata = entry?.scoreMetadata;
  const counts = (mode === 'boxing' && metadata?.boxing ? metadata.boxing : metadata)?.[input];
  if (charts !== 'beatsaver' || !counts) return counts;
  return Number.isSafeInteger(counts.aerobeatForward) && counts.aerobeatForward > 0 ? { ...counts, forward: counts.aerobeatForward } : null;
}

// A starting-package estimate only: adaptive swaps can change the final ratio.
// The caller must bind the entry to the exact song, level, provider and mode.
export function startingSongScoreFactor(entry, input, mode) {
  if (!['xr', 'camera'].includes(input) || !['flow', 'boxing', 'mixed'].includes(mode)) return null;
  const counts = packageScoreCounts(entry, input, mode);
  if (!Number.isSafeInteger(counts?.forward) || counts.forward <= 0 ||
      !Number.isSafeInteger(counts?.selected) || counts.selected <= 0) return null;
  return counts.forward / counts.selected;
}

// Modifier IDs survive even if the original chart contained nothing to remove.
function countRemovals(removed, pkg, partitions, inSpan, mix) {
  if (!pkg?.charts) return;
  let timeline;
  for (const part of partitions ?? []) {
    const flow = part.rulesetId === 'flow_colliders_v1';
    const walls = !removed.removedObstacles && part.modifierIds?.includes('no_obstacles');
    const bombs = !removed.removedFlowBombs && flow && part.modifierIds?.includes('no_bombs');
    if (!walls && !bombs) continue;
    const chart = pkg.charts.find(c => flow ? c.mode === 'flow' : c.prototype?.rulesetId === part.rulesetId);
    for (const beat of chart?.beats ?? []) {
      const bomb = beat.type === 'bomb';
      if (bomb ? !bombs : !walls || !(flow ? beat.type === 'obstacle' : boxingWalls.includes(beat.type))) continue;
      timeline ??= createAuthoredBeatToTimelineMs(pkg.song.timing);
      const ms = timeline(beat.start);
      if (!inSpan(ms)) continue;
      if (mix && (mix.transitions.findLast(c => c.cutTimeMs <= ms)?.state.mode ?? mix.initialState.mode) !== chart.mode) continue;
      if (bomb) removed.removedFlowBombs = true;
      else removed.removedObstacles = true;
    }
  }
}

// Gameplay keeps the starting package on the session. Only committed swaps
// appear in chartSwaps. A target on the seam belongs to the incoming chart.
function servedCounts(gameplay, packages, input, { mode, singletonKneeMs, annotations, charts } = {}) {
  const removed = {};
  const plan = mode === 'mixed' && annotations?.plans?.find(p => p.variant === 'mixed');
  const mix = plan && { ...plan, transitions: plan.transitions.filter(c => c.cutTimeMs < annotations.durationMs - 10_000) };
  if (singletonKneeMs !== undefined && !singletonKneeMs?.every(Number.isFinite)) return null;
  const swaps = gameplay.chartSwaps ?? [];
  // Originals are fixed Flow charts: an adaptive swap has no AeroBeat forward reference.
  if (charts === 'beatsaver' && swaps.length) return null;
  let packageId = gameplay.session.packageId, start = -Infinity;
  let forwardFlowTargets = 0, selectedTargets = 0;
  for (let index = 0; index <= swaps.length; index++) {
    const entry = packages?.find(row => (row.packageId ?? row.package?.packageId) === packageId);
    const counts = packageScoreCounts(entry, input, mode, charts);
    if (!counts) return null;
    const swap = swaps[index], end = swap ? swap.switchAtMs : Infinity;
    if (swap && (!Number.isFinite(end) || end <= start)) return null;
    const inSpan = time => time >= start && time < end;
    // Replace the included knee cues, not other targets at the same timestamps.
    if (singletonKneeMs) {
      if (!Array.isArray(counts.kneeMs) || !counts.kneeMs.every(Number.isFinite)) return null;
      selectedTargets += singletonKneeMs.filter(inSpan).length - counts.kneeMs.filter(inSpan).length;
    }
    countRemovals(removed, entry.package, gameplay.scorePartitions, inSpan, mix);
    if (!swaps.length) return { ...removed, forwardFlowTargets: counts.forward, selectedTargets: counts.selected + selectedTargets };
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
  return { ...removed, forwardFlowTargets, selectedTargets };
}

/** Score modifiers a ranked award applied, for Playlist Complete; null when unranked. */
export function appliedScoreModifiers(gameplay, packages, input, modifiers, schedule) {
  const counts = servedCounts(gameplay, packages, input, schedule);
  return counts && songScore({ ...counts, scorePartitions: gameplay.scorePartitions }) != null ? {
    speed: modifiers?.speed ?? 1, ghostNotes: modifiers?.ghostNotes === true, earlySpawn: normalizeEarlySpawn(modifiers?.earlySpawn),
    removedObstacles: counts.removedObstacles === true, removedFlowBombs: counts.removedFlowBombs === true } : null;
}

export function hostedSongScore(gameplay, packages, input, modifiers, schedule) {
  const { scorePartitions } = gameplay;
  const raw = scorePartitions?.reduce((sum, part) => sum + Number(part?.score ?? 0), 0) ?? 0;
  const counts = servedCounts(gameplay, packages, input, schedule);
  const award = counts && songScore({
    ...counts, scorePartitions, speed: modifiers?.speed, ghostNotes: modifiers?.ghostNotes,
    earlySpawn: modifiers?.earlySpawn,
  });
  return { score: award ?? raw, songRankable: award != null, countsValid: award != null };
}
