const FEVER_SHARE_REQUIRED = .50;

// Grade only complete plays. The game has already applied difficulty changes
// to the hit/miss counts; neither points nor the multiplier is a hit count.
export function completedWorkout(run, grade) {
  const { playlist, songs, queue } = run;
  if (run.purpose !== 'play' || playlist.source === 'library' || !songs.length ||
      songs.length !== queue.length || songs.length !== playlist.maps.length ||
      !songs.every((s, i) => s.end === 'completed' && s.index === i &&
        Number.isFinite(s.timelinePositionMs) && s.timelinePositionMs >= 0 && s.hits + s.misses > 0)) return null;
  const rows = songs.map(s => {
    const accuracy = 100 * s.hits / (s.hits + s.misses);
    const feverIntervals = s.feverIntervals ?? [];
    const share = feverIntervals.reduce((sum, [start, end]) => sum + (end - start), 0);
    return { title: s.map.songName, score: s.score, accuracy, feverIntervals,
      keptFever: share + Number.EPSILON >= FEVER_SHARE_REQUIRED };
  });
  const sum = key => songs.reduce((total, s) => total + s[key], 0);
  const accuracy = rows.reduce((total, s) => total + s.accuracy, 0) / rows.length;
  const allFever = rows.every(row => row.keptFever);
  return { name: playlist.name, songs: rows, grade: grade(accuracy, allFever), accuracy, allFever,
    score: sum('score'), seconds: sum('timelinePositionMs') / 1000,
    maxCombo: Math.max(...songs.map(s => s.maxCombo)), hits: sum('hits'), misses: sum('misses'),
    calories: songs.every(s => Number.isFinite(s.caloriesEstimate)) ? Math.round(sum('caloriesEstimate')) : null };
}

// Last and best in this game session. A score and its grade stay together.
export function workoutBoard(previous, { grade, score }) {
  const last = { value: score.toLocaleString('en-US'), detail: `Workout ${grade}` };
  const best = previous && previous.score > score ? previous.best : last;
  return { kind: 'scores', score: Math.max(previous?.score ?? 0, score),
    last: { ...last, label: 'Last this session' }, best: { ...best, label: 'Best this session' } };
}
