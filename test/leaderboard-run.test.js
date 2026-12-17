import test from 'node:test';
import assert from 'node:assert/strict';
import { leaderboardBoard, leaderboardRun } from '../src/integration/leaderboard-run.js';

const choices = { mode: 'mixed', difficulty: 'auto', charts: 'aerobeat' };
function run() {
  const maps = ['A1', 'F2'].map(mapId => ({ provider: 'beatsaver', mapId, id: mapId }));
  const queue = [...maps].reverse();
  return {
    purpose: 'play', playlist: { source: 'aerobeat-api', maps }, queue,
    settings: { difficulty: 'auto', charts: 'aerobeat' }, recipe: { musicalVariants: { mode: 'mixed' } },
    songs: queue.map((map, index) => ({ index, map, score: index * 100, end: 'completed' }))
  };
}

test('Preview and gameplay use explicit board axes, including Mixed, Auto and fixed levels', () => {
  for (const mode of ['flow', 'boxing', 'mixed']) for (const charts of ['aerobeat', 'beatsaver']) {
    for (const difficulty of ['auto', 1, 2, 3, 4, 5, '3']) {
      assert.deepEqual(leaderboardBoard({ mode, difficulty, charts }), { mode, difficulty: String(difficulty), provider: charts });
    }
  }
  for (const patch of [{ mode: undefined }, { mode: 'other' }, { charts: undefined }, { charts: 'youtube' },
    { difficulty: undefined }, { difficulty: 'automatic' }, { difficulty: 0 }, { difficulty: 6 }, { difficulty: [1] }]) {
    assert.equal(leaderboardBoard({ ...choices, ...patch }), undefined);
  }
});

test('per-song differences and skips cannot claim a uniform board; reset and equal edits can', () => {
  const r = run(), songEdits = r.settings.songEdits = new Map();
  for (const edit of [{ difficulty: 1 }, { charts: 'beatsaver' }, { skipped: true }]) {
    songEdits.set(r.queue[0], edit);
    assert.equal(leaderboardBoard({ ...choices, songEdits }), undefined);
    assert.equal(leaderboardRun(r), undefined);
  }
  songEdits.set(r.queue[0], { skipped: false, difficulty: 'auto', charts: 'aerobeat' });
  assert.deepEqual(leaderboardRun(r), { ...leaderboardBoard(choices), songs: [{ id: 'beatsaver:f2', points: 0 }, { id: 'beatsaver:a1', points: 100 }] });
});

test('incomplete, navigated, duplicate and unknown songs never contribute', () => {
  for (const change of [r => r.songs.pop(), r => r.songs[0].end = 'stopped', r => r.navigated = true,
    r => r.purpose = 'visual_test', r => r.queue[1].mapId = 'f2', r => delete r.queue[0].provider,
    r => delete r.queue[0].mapId, r => delete r.settings.charts, r => delete r.recipe, r => r.missingScore = true]) {
    const r = run(); change(r);
    assert.equal(leaderboardRun(r), undefined);
  }
});

test('song points must be known nonnegative integers and total must fit activity limits', () => {
  const r = run();
  for (const score of [null, undefined, NaN, Infinity, -1, '10', 0.2, 1e9]) {
    r.songs[0].score = score;
    assert.equal(leaderboardRun(r), undefined);
  }
  r.songs[0].score = 1e9 - 100;
  assert.equal(leaderboardRun(r).songs[0].points, 1e9 - 100);
});
