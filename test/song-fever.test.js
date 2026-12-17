import test from 'node:test';
import assert from 'node:assert/strict';
import { createSongFever } from '../src/song-fever.js';

function frame(timelinePositionMs, combo, state = 'playing') {
  return { session: { state, timelinePositionMs }, scorePartitions: [{ combo }] };
}
const event = (centerTimestampMs, type = 'note') => ({ type, centerTimestampMs });
const chart = [event(500, 'bomb'), event(12000), event(2000), event(14000, 'obstacle')];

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
    event(6000, 'hook_right'), event(12000, 'knee_drop_left'), event(15000, 'weave_right')]);
  song.observe(frame(1900, 8));
  song.observe(frame(3000, 0, 'paused_manual'));
  song.observe(frame(3000, 9));
  song.observe(frame(12100, 0));
  assert.deepEqual(song.finish(frame(18000, 0, 'completed')), { feverIntervals: [[0, 1]] });
});

test('early stop does not rescale or credit unplayed time', () => {
  const song = createSongFever(chart);
  song.observe(frame(4000, 8));
  assert.deepEqual(song.finish(frame(6000, 9, 'stopped')), { feverIntervals: [[.2, .4]] });
});

test('final-note activation, empty charts and zero spans add no time', () => {
  for (const events of [chart, [], [event(12000), event(12000)]]) {
    const song = createSongFever(events);
    song.observe(frame(12000, 8));
    assert.deepEqual(song.finish(frame(18000, 9, 'completed')), { feverIntervals: [] });
  }
});
