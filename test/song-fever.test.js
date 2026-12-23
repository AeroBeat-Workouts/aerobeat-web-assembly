import test from 'node:test';
import assert from 'node:assert/strict';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { completedWorkout } from '../src/integration/workout-result.js';
import { createSongFever } from '../src/song-fever.js';
import { convertedCharts } from './converted-fever-charts.js';

function frame(timelinePositionMs, combo, state = 'playing') {
  return { session: { state, timelinePositionMs }, scorePartitions: [{ combo }] };
}
const event = (centerTimestampMs, type = 'note') => ({ authoredBeat: { type }, centerTimestampMs });
const chart = [event(500, 'bomb'), event(12000), event(2000), event(14000, 'obstacle')];

test('converted Flow, Boxing and Mixed carry regained and partial Fever into time-weighted results', async t => {
  const charts = await convertedCharts(t);
  const maps = ['Flow', 'Boxing', 'Mixed'].map(songName => ({ songName }));
  const songs = charts.map((events, index) => {
    const song = createSongFever(events);
    song.observe(frame(10000, 7));
    song.observe(frame(11000, 8));
    if (index === 0) {
      song.observe(frame(16000, 0));
      song.observe(frame(31000, 8));
    }
    const timelinePositionMs = [44000, 60000, 31000][index], end = index === 2 ? 'stopped' : 'completed';
    return { map: maps[index], index, timelinePositionMs, end, hits: 18, misses: index === 0 ? 1 : 0, score: 100, maxCombo: 12,
      ...song.finish(frame(timelinePositionMs, 12, end)) };
  });
  const workout = completedWorkout({ purpose: 'play', playlist: { name: 'Three', maps }, songs }, workoutGrade);
  assert.deepEqual(workout.songs.map(s => s.feverIntervals), [[[.25, .375], [.75, 1]], [[.25, 1]], [[.25, .75]]]);
  assert.deepEqual(workout.songs.map(s => [s.feverShare, s.keptFever, s.partial]),
    [[.375, false, false], [.75, true, false], [.5, true, true]]);
  assert.equal(workout.feverShare, (44 * .375 + 60 * .75 + 31 * .5) / 135);
  assert.equal(workout.feverAward, true);
});

test('two stretches total exactly half the chart despite intro, hazards and audio tail', () => {
  const song = createSongFever(chart);
  song.observe(frame(3000, 7));
  song.observe(frame(4500, 8));
  song.observe(frame(7000, 0));
  song.observe(frame(9500, 8));
  const result = song.finish(frame(18000, 10, 'completed'));
  assert.deepEqual(result, { feverIntervals: [[.25, .5], [.75, 1]] });
  assert.equal(result.feverIntervals.reduce((sum, [a, b]) => sum + (b - a), 0), .5);
});

test('boxing centers bound both ends; paused frames do not break Fever', () => {
  const song = createSongFever([event(1000, 'squat'), event(2000, 'straight_left'),
    event(6000, 'hook_right'), { type: 'knee_drop_left', centerTimestampMs: 12000 }, event(15000, 'weave_right')]);
  song.observe(frame(1900, 8));
  song.observe(frame(3000, 0, 'paused_manual'));
  song.observe(frame(3000, 9));
  song.observe(frame(12100, 0));
  assert.deepEqual(song.finish(frame(18000, 10, 'completed')), { feverIntervals: [[0, 1]] });
});

test('early stop does not rescale or credit unplayed time', () => {
  const song = createSongFever(chart);
  song.observe(frame(4000, 8));
  assert.deepEqual(song.finish(frame(6000, 9, 'stopped')), { feverIntervals: [[.2, .4]] });
});

test('valid chart with no Fever or only final-note activation has a measured zero', () => {
  for (const combo of [7, 8]) {
    const song = createSongFever(chart);
    song.observe(frame(12000, combo));
    assert.deepEqual(song.finish(frame(18000, combo, 'completed')), { feverIntervals: [] });
  }
});

test('missing and degenerate note windows have no Fever measurement', () => {
  for (const events of [undefined, [], [event(1000, 'bomb')], [event(12000)], [event(12000), event(12000)]]) {
    const song = createSongFever(events);
    song.observe(frame(12000, 8));
    assert.deepEqual(song.finish(frame(18000, 9, 'completed')), { feverIntervals: null });
  }
});

test('shareSoFar reports the Fever share so far, including an open run, for the radio feverSec', () => {
  const song = createSongFever(chart);
  assert.equal(createSongFever([]).shareSoFar(5000), null);
  song.observe(frame(2000, 8));
  song.observe(frame(4500, 0));
  song.observe(frame(9500, 8));
  assert.equal(song.shareSoFar(12000), .5);
});
