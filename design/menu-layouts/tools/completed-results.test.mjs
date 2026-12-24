import test from 'node:test';
import assert from 'node:assert/strict';
import { completedResults } from '../src/completed-results.js';

const run = { score: 9203, playlist: { id: 'demo', name: 'Morning',
  songs: [100, 150, 160, 200, 130].map((sec, i) => ({ title: `Track ${i}`, sec })) } };

test('completed Demo supplies the whole playlist, one Home and no duplicate stats', () => {
  const { workout, stats, home, playAgain } = completedResults(run, false);
  assert.equal(home.available, true);
  assert.equal(playAgain.available, false);
  assert.deepEqual(stats, []);
  assert.equal(workout.complete, true);
  assert.equal(workout.name, 'Morning');
  assert.equal(workout.seconds, 740);
  assert.deepEqual(workout.songs.map(s => s.title), run.playlist.songs.map(s => s.title));
  assert.equal(workout.songs.reduce((sum, song) => sum + song.score, 0), run.score);
  assert.equal(workout.accuracy, 91.6);
  assert.equal(workout.grade, 'A');
  assert.equal(workout.allFever, false);
  for (const song of workout.songs) {
    const share = song.feverIntervals.reduce((sum, [start, end]) => sum + end - start, 0);
    assert.equal(song.keptFever, share >= .5);
  }
});

test('quit, skipped and rewound runs stay on partial Results', () => {
  assert.equal(completedResults(run, true), null);
  assert.equal(completedResults({ ...run, skipped: true }, false), null);
  assert.equal(completedResults({ ...run, rewound: true }, false), null);
});
