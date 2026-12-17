import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { completedWorkout, workoutBoard } from '../src/integration/workout-result.js';

const maps = [{ songName: 'Short' }, { songName: 'Long' }];
const run = { purpose: 'play', queue: maps, playlist: { name: 'Two', maps },
  songs: maps.map((map, index) => ({ map, index, end: 'completed', score: 10, timelinePositionMs: 1200,
    maxCombo: index + 2, hits: index ? 80 : 10, misses: index ? 20 : 0 })) };

test('earned letters rise through the thresholds without rounding up', () => {
  assert.equal([0,59.99,60,69.99,70,79.99,80,89.99,90,94.99,95,96.99,97,100].map(p => workoutGrade(p, true)).join(''), 'EEDDCCBBAAA+A+SS');
  assert.equal(workoutGrade(100, false), 'A+');
});
test('cumulative half-song Fever lights any grade and unlocks S only at 97%', () => {
  const result = (hits, end) => completedWorkout({ ...run, songs: run.songs.map(s => ({ ...s, hits,
    misses: 100 - hits, feverIntervals: s.index ? [[.1,.3],[.6,end]] : [[.5,1]] })) }, workoutGrade);
  assert.equal(result(97,.9).grade, 'S');
  assert.equal(result(98,.899).grade, 'A+');
  assert.equal(result(85,.9).allFever, true);
  assert.equal(result(85,.9).grade, 'B');
  assert.deepEqual(result(97,.899).songs.map(s => s.keptFever), [true,false]);
});
test('each song counts once even with different target counts; only actual targets count', () => {
  const workout = completedWorkout(run, workoutGrade);
  assert.deepEqual(workout.songs.map(s => [s.score,s.accuracy,s.keptFever]), [[10,100,false],[10,80,false]]);
  assert.ok(workout.songs.every(s => !('grade' in s)));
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
