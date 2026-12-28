import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { completedWorkout, hazardHits, scoreModifiers, workoutBoard } from '../src/integration/workout-result.js';

const maps = [{ songName: 'Short', artist: 'A', seconds: 60 }, { songName: 'Long', artist: 'B', seconds: 120 }];
const run = { purpose: 'play', queue: maps, playlist: { name: 'Two', maps },
  songs: maps.map((map, index) => ({ map, index, end: 'completed', score: 10, timelinePositionMs: 1200,
    maxCombo: index + 2, hits: index ? 80 : 10, misses: index ? 20 : 0 })) };
const perfectRun = { ...run, songs: run.songs.map(s => ({ ...s, hits: 100, misses: 0, bombs: 0, walls: 0 })) };

test('letters rise through the bands without rounding up and top out at A+', () => {
  assert.equal([0,59.99,60,69.99,70,79.99,80,89.99,90,94.99,95,99.99,100].map(p => workoutGrade(p)).join(''), 'EEDDCCBBAAA+A+A+');
  assert.equal(workoutGrade(100, true), 'S');
  assert.equal(workoutGrade(99.9, true), 'A+');
});
test('perfect run earns S', () => {
  const workout = completedWorkout(perfectRun, workoutGrade);
  assert.deepEqual([workout.grade, workout.perfect, workout.accuracy], ['S', true, 100]);
});
test('one bomb hit at 100% hits tops out at A+; a wall does too', () => {
  for (const hazard of [{ bombs: 1 }, { walls: 1 }]) {
    const workout = completedWorkout({ ...perfectRun, songs: perfectRun.songs.map((s, i) => i ? { ...s, ...hazard } : s) }, workoutGrade);
    assert.deepEqual([workout.grade, workout.perfect, workout.accuracy], ['A+', false, 100]);
    assert.equal(workout.bombs + workout.walls, 1);
  }
});
test('Fever on for at least half the playlist gives the award, whatever the letter', () => {
  const fever = (hits, intervals) => completedWorkout({ ...run, songs: run.songs.map((s, i) => ({ ...s, hits, misses: 100 - hits, feverIntervals: intervals[i] })) }, workoutGrade);
  const low = fever(65, [[[0, .5]], [[.2, .7]]]);
  assert.deepEqual([low.grade, low.feverAward], ['D', true]);
  const perfect = completedWorkout({ ...perfectRun, songs: perfectRun.songs.map(s => ({ ...s, feverIntervals: [[0, 1]] })) }, workoutGrade);
  assert.deepEqual([perfect.grade, perfect.feverAward], ['S', true]);
});
test('Fever under half the playlist gives no award; share is weighted by played time', () => {
  const run2 = { ...run, songs: run.songs.map((s, i) => ({ ...s, timelinePositionMs: i ? 3000 : 1000, feverIntervals: i ? [[0, .4]] : [[0, 1]] })) };
  const workout = completedWorkout(run2, workoutGrade);
  assert.ok(Math.abs(workout.feverShare - .55) < 1e-9);
  assert.equal(workout.feverAward, true);
  const under = completedWorkout({ ...run2, songs: run2.songs.map((s, i) => ({ ...s, feverIntervals: i ? [[0, .3]] : [[0, 1]] })) }, workoutGrade);
  assert.ok(Math.abs(under.feverShare - .475) < 1e-9);
  assert.equal(under.feverAward, false);
});
test('each song counts once even with different target counts; only actual targets count', () => {
  const workout = completedWorkout(run, workoutGrade);
  assert.deepEqual(workout.songs.map(s => [s.score, s.accuracy, s.grade, s.partial]), [[10, 100, 'S', false], [10, 80, 'B', false]]);
  assert.deepEqual([workout.accuracy, workout.grade, workout.score, workout.maxCombo, workout.calories], [90, 'A', 20, 3, null]);
  assert.deepEqual(workout.songs.map(s => [s.title, s.artist, s.seconds]), [['Short', 'A', 60], ['Long', 'B', 120]]);
});
test('partly played songs stay listed with their partial score; S needs every song finished', () => {
  const stopped = { ...perfectRun, songs: perfectRun.songs.map((s, i) => i ? { ...s, end: 'stopped', timelinePositionMs: 30000 } : s) };
  const workout = completedWorkout(stopped, workoutGrade);
  assert.deepEqual(workout.songs.map(s => s.partial), [false, true]);
  assert.equal(workout.songs[1].playedSeconds, 30);
  assert.deepEqual([workout.grade, workout.complete], ['A+', false]);
  const shorter = completedWorkout({ ...perfectRun, songs: perfectRun.songs.slice(0, 1) }, workoutGrade);
  assert.deepEqual([shorter.grade, shorter.songs.length], ['A+', 1]);
});
test('no Playlist Complete for test or library plays or runs with nothing judged', () => {
  for (const changes of [{ purpose: 'visual_test' }, { playlist: { ...run.playlist, source: 'library' } },
    { songs: [] }, { songs: run.songs.map(s => ({ ...s, hits: 0, misses: 0 })) }]) {
    assert.equal(completedWorkout({ ...run, ...changes }, workoutGrade), null);
  }
});
test('hazard hits count bomb and wall contacts once per event', () => {
  assert.deepEqual(hazardHits({
    hazardOutcomes: [{ eventId: 'b1', kind: 'bomb', result: 'contact' }, { eventId: 'b2', kind: 'bomb', result: 'avoided' },
      { eventId: 'w1', kind: 'wall', result: 'contact' }],
    obstacleOutcomes: [{ eventId: 'w1', result: 'contact' }, { eventId: 'w2', result: 'contact' }, { eventId: 'w3', result: 'avoided' }],
  }), { bombs: 1, walls: 2 });
  assert.deepEqual(hazardHits({}), { bombs: 0, walls: 0 });
});
test('modifiers list each applied factor and the combined total', () => {
  const { modifiers, multiplier } = scoreModifiers([{ scoreModifiers: { speed: 1.25, ghostNotes: true, removedObstacles: true, removedFlowBombs: false } }, {}]);
  assert.deepEqual(modifiers.map(m => [m.name, m.multiplier]), [['Faster song', 1.08], ['Ghost notes', .11 + 1], ['No walls', .95]]);
  assert.equal(multiplier, 1.14);
  assert.deepEqual(scoreModifiers([{}]), { modifiers: [], multiplier: 1 });
  // Early Spawn scales the combined total, so the listed total matches the awarded points.
  const early = scoreModifiers([{ scoreModifiers: { speed: 1.25, ghostNotes: true, earlySpawn: true, removedObstacles: false, removedFlowBombs: false } }]);
  assert.deepEqual(early.modifiers.map(m => [m.name, m.multiplier]), [['Faster song', 1.08], ['Ghost notes', .11 + 1], ['Early Spawn', .9]]);
  assert.equal(early.multiplier, (108 + 11) * 90 / 100 / 100);
});
test('Early Spawn results omit Off and show the applied tier once per playlist', () => {
  const result = earlySpawn => scoreModifiers([1, 2].map(() => ({ scoreModifiers: { earlySpawn, speed: 1.25 } })));
  assert.deepEqual(result('off'), result(false));
  assert.deepEqual(result('off').modifiers.map(m => m.name), ['Faster song']);
  assert.equal(result('off').multiplier, 1.08);
  assert.deepEqual(result('half').modifiers.map(m => [m.name, m.multiplier]), [['Faster song', 1.08], ['Early Spawn', .95]]);
  assert.equal(result('half').multiplier, 1.026);
  assert.deepEqual(result('full'), result(true));
});
test('playlist board keeps the grade earned with that score, not the highest letter', () => {
  const first = workoutBoard(null, completedWorkout(run, workoutGrade));
  const next = workoutBoard(first, { score: 12, grade: 'S' });
  assert.equal(next.best.detail, 'Workout A'); assert.equal(next.last.detail, 'Workout S');
  assert.equal(next.best.value, '20'); assert.equal(next.last.value, '12');
});
