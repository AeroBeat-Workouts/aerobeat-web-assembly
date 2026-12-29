import { normalizeEarlySpawn } from '../workout-modifiers.js';
import { songScorePercent } from './song-score.js';

const FEVER_SHARE_REQUIRED = .50;
const share = intervals => (intervals ?? []).reduce((sum, [start, end]) => sum + (end - start), 0);

// Score modifiers the hosted score actually applied (see hosted-song-score.js).
// Each row shows its own factor; the total is the combined factor used for points.
const MODIFIERS = [
  [m => m.speed === 1.25, 'Faster song', 'Played at 1.25× speed', { speed: 1.25 }],
  [m => m.speed === 0.75, 'Slower song', 'Played at 0.75× speed', { speed: 0.75 }],
  [m => m.ghostNotes, 'Ghost notes', 'Notes fade out before you hit them', { ghostNotes: true }],
  [m => normalizeEarlySpawn(m.earlySpawn) === 'half', 'Early Spawn', 'Notes appeared farther away (Half)', { earlySpawn: 'half' }],
  [m => normalizeEarlySpawn(m.earlySpawn) === 'full', 'Early Spawn', 'Notes appeared farther away (Full)', { earlySpawn: 'full' }],
  [m => m.removedObstacles, 'No walls', 'Walls were removed', { removedObstacles: true }],
  [m => m.removedFlowBombs, 'No bombs', 'Bombs were removed', { removedFlowBombs: true, hasFlow: true }],
];
export function scoreModifiers(songs) {
  const applied = songs.map(s => s.scoreModifiers).filter(Boolean);
  if (!applied.length) return { modifiers: [], multiplier: 1 };
  const active = MODIFIERS.filter(([test]) => applied.some(test));
  const modifiers = active.map(([, name, note, flags]) =>
    ({ name, note, multiplier: songScorePercent(flags) / 100 }));
  // Use the same flags as the rows, preserving Faster precedence if both speeds appear.
  const flags = active.reduceRight((total, [, , , row]) => ({ ...total, ...row }), {});
  return { modifiers, multiplier: songScorePercent(flags) / 100 };
}

export function hostedSongStats(snapshot, fever) {
  let hits = 0, misses = 0;
  for (const part of Array.isArray(snapshot.scorePartitions) ? snapshot.scorePartitions : []) {
    hits += Number(part?.hits ?? 0);
    misses += Number(part?.misses ?? 0);
  }
  return { hits, misses, ...fever?.finish(snapshot), ...hazardHits(snapshot) };
}

// Results and the song board must grade the same judged targets, including both Mix partitions.
export function songAwards({ hits, misses, bombs = 0, walls = 0, feverIntervals, end }, grade) {
  const accuracy = 100 * hits / (hits + misses);
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) return;
  return { accuracy, grade: grade(accuracy, end === 'completed' && misses === 0 && bombs + walls === 0),
    ...(Array.isArray(feverIntervals) ? { feverKept: share(feverIntervals) + Number.EPSILON >= FEVER_SHARE_REQUIRED } : {}) };
}

// "provider:mapId" as activity posts it (api-content.js activityBody), or null when unknown.
const songKey = map => {
  const provider = map.provider ?? (map.id ? 'beatsaver' : ''), mapId = map.mapId ?? map.id;
  return provider && mapId ? `${provider}:${provider === 'beatsaver' ? String(mapId).toLowerCase() : mapId}` : null;
};

// Playlist Complete. Every played song with judged targets is listed, including a
// partly played one. The game has already applied difficulty changes to the
// hit/miss counts; neither points nor the multiplier is a hit count.
// S needs a perfect run: every song finished, 100% accuracy, no misses and no
// bomb or wall hits. A radio song joined live (joinedAtMs > 0) is partial, and
// only the time after joining counts. The Fever award is separate: Fever on for at least half of
// the played playlist time, whatever the letter.
export function completedWorkout(run, grade) {
  const { playlist, songs } = run;
  if (run.purpose !== 'play' || playlist.source === 'library' || !songs.length) return null;
  const playedMs = s => Math.max(0, s.timelinePositionMs - (s.joinedAtMs ?? 0));
  const played = songs.filter(s => Number.isFinite(s.timelinePositionMs) && s.timelinePositionMs >= 0 &&
    Number.isFinite(s.hits) && Number.isFinite(s.misses) && s.hits >= 0 && s.misses >= 0 && s.hits + s.misses > 0);
  if (!played.length) return null;
  const rows = played.map(s => {
    const { accuracy, grade: letter, feverKept } = songAwards(s.joinedAtMs > 0 ? { ...s, end: 'partial' } : s, grade);
    const feverIntervals = s.feverIntervals ?? null;
    const feverShare = feverIntervals === null ? null : share(feverIntervals);
    const seconds = Number.isFinite(s.map.seconds) ? s.map.seconds : null;
    const bombs = s.bombs ?? 0, walls = s.walls ?? 0, partial = s.end !== 'completed' || s.joinedAtMs > 0;
    return { song: songKey(s.map), title: s.map.songName, artist: s.map.artist || null, seconds, playedSeconds: playedMs(s) / 1000,
      partial, score: s.score, accuracy, hits: s.hits, misses: s.misses, maxCombo: s.maxCombo, bombs, walls,
      grade: letter, feverShare, feverIntervals,
      keptFever: feverKept === true, ...(s.map.cover ? { coverUrl: s.map.cover, coverVariants: s.map.coverVariants } : {}) };
  });
  const sum = key => rows.reduce((total, s) => total + s[key], 0);
  const accuracy = sum('accuracy') / rows.length;
  const time = played.reduce((t, s) => t + playedMs(s), 0);
  const feverShare = rows.some(row => row.feverShare === null) ? null
    : time > 0 ? played.reduce((t, s, i) => t + rows[i].feverShare * playedMs(s), 0) / time
    : sum('feverShare') / rows.length;
  const complete = songs.length === playlist.maps.length && songs.every((s, i) => s.end === 'completed' && !(s.joinedAtMs > 0) && s.index === i);
  const bombs = sum('bombs'), walls = sum('walls'), misses = sum('misses');
  const perfect = complete && played.length === songs.length && misses === 0 && bombs + walls === 0 && accuracy >= 100;
  return { name: playlist.name, songs: rows, grade: grade(accuracy, perfect), accuracy, perfect, complete,
    feverShare, feverAward: feverShare !== null && feverShare + Number.EPSILON >= FEVER_SHARE_REQUIRED,
    score: sum('score'), seconds: time / 1000, maxCombo: Math.max(...rows.map(s => s.maxCombo)),
    hits: sum('hits'), misses, bombs, walls, ...scoreModifiers(played),
    calories: played.every(s => Number.isFinite(s.caloriesEstimate)) ? Math.round(played.reduce((t, s) => t + s.caloriesEstimate, 0)) : null };
}

// Contact hazards in one gameplay snapshot. Flow walls can appear in both lists
// under the same event, so count each event once.
export function hazardHits(snapshot) {
  const seen = new Set();
  let bombs = 0, walls = 0;
  const once = entry => {
    const id = entry?.eventId;
    if (id == null || id === '') return true;
    if (seen.has(id)) return false;
    seen.add(id); return true;
  };
  for (const entry of Array.isArray(snapshot?.hazardOutcomes) ? snapshot.hazardOutcomes : []) {
    if (entry?.result !== 'contact' || !once(entry)) continue;
    if (entry.kind === 'bomb') bombs += 1; else if (entry.kind === 'wall') walls += 1;
  }
  for (const entry of Array.isArray(snapshot?.obstacleOutcomes) ? snapshot.obstacleOutcomes : []) {
    if (entry?.result === 'contact' && once(entry)) walls += 1;
  }
  return { bombs, walls };
}

// Last and best in this game session. A score and its grade stay together.
export function workoutBoard(previous, { grade, score }) {
  const last = { value: score.toLocaleString('en-US'), detail: `Workout ${grade}` };
  const best = previous && previous.score > score ? previous.best : last;
  return { kind: 'scores', score: Math.max(previous?.score ?? 0, score),
    last: { ...last, label: 'Last this session' }, best: { ...best, label: 'Best this session' } };
}
