import { workoutGrade } from '@aerobeat/web-ui/screens';

// The Demo simulates hits and Fever, not chart judgements. Keep its running score
// and split it by song duration, rounding cumulative totals so no points are lost.
export function completedResults({ playlist, score, skipped, rewound }, quit) {
  if (quit || skipped || rewound) return null;
  const seconds = playlist.songs.reduce((sum, song) => sum + song.sec, 0);
  let elapsed = 0, assigned = 0, hits = 0;
  const songs = playlist.songs.map(({ title, sec }, i) => {
    elapsed += sec;
    const total = Math.round(score * elapsed / seconds);
    const points = total - assigned;
    assigned = total;
    // 100 simulated targets per song. Alternate above/below the 50% Fever threshold.
    const accuracy = i % 2 ? 88 : 94;
    hits += accuracy;
    const keptFever = i % 2 === 0;
    return { title, score: points, accuracy, keptFever,
      feverIntervals: keptFever ? [[.1, .45], [.6, .9]] : [[.2, .5]] };
  });
  const accuracy = hits / songs.length, allFever = songs.every(song => song.keptFever);
  return { playlistId: playlist.id, stats: [], home: { available: true }, playAgain: { available: false },
    workout: { complete: true, name: playlist.name, seconds, score, songs, accuracy, allFever, grade: workoutGrade(accuracy, allFever),
      hits, misses: songs.length * 100 - hits, maxCombo: 35, calories: Math.round(seconds / 60 * 8.5) } };
}
