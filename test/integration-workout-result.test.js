import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { completedWorkout, workoutBoard } from '../src/integration/workout-result.js';

const maps = [{ songName: 'Short' }, { songName: 'Long' }];
const run = { purpose: 'play', queue: maps, playlist: { name: 'Two', maps },
  songs: maps.map((map, index) => ({ map, index, end: 'completed', score: 10, timelinePositionMs: 1200,
    maxCombo: index + 2, hits: index ? 80 : 10, misses: index ? 20 : 0 })) };

test('earned letters rise through the thresholds without rounding up', () => {
  assert.equal([0,59.99,60,69.99,70,79.99,80,89.99,90,96.99,97,100].map(workoutGrade).join(''), 'EEDDCCBBAASS');
});
test('each song counts once even with different target counts; only actual targets count', () => {
  const workout = completedWorkout(run, workoutGrade);
  assert.deepEqual(workout.songs.map(s => s.grade), ['S', 'B']);
  assert.deepEqual([workout.accuracy, workout.grade, workout.score, workout.maxCombo, workout.calories], [90, 'A', 20, 3, null]);
});
test('no completion grade for stops, incomplete lists, unjudged or test plays', () => {
  for (const changes of [{purpose:'visual_test'}, {songs:run.songs.slice(1)},
    {songs:run.songs.map(s=>({...s,end:'stopped'}))}, {songs:run.songs.map(s=>({...s,hits:0,misses:0}))}]) {
    assert.equal(completedWorkout({...run,...changes},workoutGrade), null);
  }
});
test('playlist board keeps the grade earned with that score, not the highest letter', () => {
  const first = workoutBoard(null, completedWorkout(run, workoutGrade));
  const next = workoutBoard(first, {score:12,grade:'S'});
  assert.equal(next.best.detail,'Workout A'); assert.equal(next.last.detail,'Workout S');
  assert.equal(next.best.value,'20'); assert.equal(next.last.value,'12');
});
