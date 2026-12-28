import assert from 'node:assert/strict';
import test from 'node:test';
import { SONG_SCORE_PERCENTAGES, songScorePercent, songScore } from '../src/integration/song-score.js';

const flow = { rulesetId: 'flow_colliders_v1', score: 80_000 };
const boxing = { rulesetId: 'boxing_collider_vr_v1', score: 20_000 };
const song = { scorePartitions: [flow], forwardFlowTargets: 316, selectedTargets: 316 };

test('score percentages are frozen scorer-owned additive percentage points', () => {
  assert.deepEqual(SONG_SCORE_PERCENTAGES, {
    normal: 100, slow: 70, fast: 108, ghostNotes: 11,
    removedObstacles: -5, removedFlowBombs: -10,
  });
  assert.equal(Object.isFrozen(SONG_SCORE_PERCENTAGES), true);
  assert.throws(() => { SONG_SCORE_PERCENTAGES.normal = 99; }, TypeError);
});

test('percentage helper defaults, exact speed selection and Flow-only bomb removal', () => {
  assert.equal(songScorePercent(), 100);
  assert.equal(songScorePercent({}), 100);
  for (const speed of [undefined, null, 0, 0.9, 1, 2, '0.75', '1.25', NaN, Infinity]) {
    assert.equal(songScorePercent({ speed }), 100);
  }
  assert.equal(songScorePercent({ speed: 0.75 }), 70);
  assert.equal(songScorePercent({ speed: 1.25 }), 108);
  assert.equal(songScorePercent({ removedFlowBombs: true }), 100);
  assert.equal(songScorePercent({ removedFlowBombs: true, hasFlow: true }), 90);
  assert.equal(songScorePercent({ speed: 1.25, ghostNotes: true,
    removedObstacles: true, removedFlowBombs: true, hasFlow: true }), 104);
});

test('all speed and modifier combinations preserve the prior percentage and final-points expression', () => {
  for (const speed of [0.75, 1, 1.25]) {
    for (const ghostNotes of [false, true]) {
      for (const removedObstacles of [false, true]) {
        for (const removedFlowBombs of [false, true]) {
          for (const scorePartitions of [[flow], [boxing], [boxing, flow]]) {
            const hasFlow = scorePartitions.some(partition => partition.rulesetId === 'flow_colliders_v1');
            // Keep the original expression independent of the exported table/helper.
            let percent = speed === 0.75 ? 70 : speed === 1.25 ? 108 : 100;
            if (ghostNotes) percent += 11;
            if (removedObstacles) percent -= 5;
            if (removedFlowBombs && hasFlow) percent -= 10;
            const modifiers = { speed, ghostNotes, removedObstacles, removedFlowBombs };
            assert.equal(songScorePercent({ ...modifiers, hasFlow }), percent);
            for (const selectedTargets of [248, 316, 323]) {
              for (const scores of [scorePartitions, scorePartitions.map(partition => ({ ...partition, score: 1 })),
                scorePartitions.map(partition => ({ ...partition, score: 0 }))]) {
                const points = scores.reduce((total, partition) => total + partition.score, 0);
                assert.equal(songScore({ ...song, ...modifiers, selectedTargets, scorePartitions: scores }),
                  Math.round(points * song.forwardFlowTargets * percent / (selectedTargets * 100)),
                  JSON.stringify({ ...modifiers, selectedTargets, scorePartitions: scores }));
              }
            }
          }
        }
      }
    }
  }
});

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

test('Early Spawn scales the combined award before rounding', () => {
  const combined = { ...song, speed: 1.25, ghostNotes: true };
  assert.equal(songScore({ ...combined, earlySpawn: 'off' }), 95_200);
  assert.equal(songScore({ ...combined, earlySpawn: 'half' }), 90_440);
  assert.equal(songScore({ ...combined, earlySpawn: 'full' }), 85_680);
  assert.equal(songScore({ ...song, earlySpawn: false }), 80_000);
  assert.equal(songScore({ ...song, earlySpawn: true }), 72_000);
  assert.equal(songScore({ ...song, earlySpawn: true, speed: 0.75 }), 50_400);
  // 7 × 0.70 × 0.90 = 4.41; rounding 4.9 first would give 5.
  assert.equal(songScore({ ...song, earlySpawn: true, speed: 0.75, scorePartitions: [{ ...flow, score: 7 }] }), 4);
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
