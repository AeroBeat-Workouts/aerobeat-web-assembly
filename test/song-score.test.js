import assert from 'node:assert/strict';
import test from 'node:test';
import { songScore } from '../src/integration/song-score.js';

const flow = { rulesetId: 'flow_colliders_v1', score: 80_000 };
const boxing = { rulesetId: 'boxing_collider_vr_v1', score: 20_000 };
const song = { scorePartitions: [flow], forwardFlowTargets: 316, selectedTargets: 316 };

test('forward Flow is unchanged and more scheduled targets can reduce points', () => {
  assert.equal(songScore(song), 80_000);
  assert.equal(songScore({ ...song, selectedTargets: 323 }), 78_266);
});

test('Primo Victoria Mix sums both partitions and applies the scheduled ratio once', () => {
  assert.equal(songScore({ ...song, scorePartitions: [boxing, flow], selectedTargets: 248 }), 127_419);
});

test('round only after combining partitions, target ratio and modifiers', () => {
  assert.equal(songScore({ ...song, selectedTargets: 248, speed: 1.25, ghostNotes: true,
    scorePartitions: [{ ...flow, score: 1 }, { ...boxing, score: 1 }] }), 3);
});

test('effective speed and Ghost Notes add their percentages', () => {
  assert.equal(songScore({ ...song, speed: 0.75 }), 56_000);
  assert.equal(songScore({ ...song, speed: 1.25, ghostNotes: true }), 95_200);
});

test('charge actual removals once in Mix and never charge Boxing for bombs', () => {
  const mix = { ...song, scorePartitions: [flow, boxing] };
  assert.equal(songScore({ ...mix, noObstacles: true, noBombs: true, seated: true, mirror: true }), 100_000);
  assert.equal(songScore({ ...mix, removedObstacles: true, removedFlowBombs: true }), 85_000);
  assert.equal(songScore({ ...song, scorePartitions: [boxing], removedObstacles: true, removedFlowBombs: true }), 19_000);
});

test('missing or invalid scheduled counts cannot rank, even with points', () => {
  for (const key of ['forwardFlowTargets', 'selectedTargets']) {
    for (const value of [undefined, null, 0, -1, NaN, 1.5]) {
      assert.equal(songScore({ ...song, [key]: value }), null);
    }
  }
});

test('zero points are distinct from missing scores or incomplete partitions', () => {
  assert.equal(songScore({ ...song, scorePartitions: [{ ...flow, score: 0 }] }), 0);
  for (const scorePartitions of [undefined, [], [flow, { ...boxing, score: null }]]) {
    assert.equal(songScore({ ...song, scorePartitions }), null);
  }
});
