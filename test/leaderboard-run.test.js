import test from 'node:test';
import assert from 'node:assert/strict';
import { leaderboardBoard, leaderboardRun } from '../src/integration/leaderboard-run.js';
import { workoutPlaylist } from '../src/integration/playlist-scores.js';

function singleRun(source, map) {
  const playlist = workoutPlaylist({ source, id: 'preview', maps: [map] });
  return { ...run(), playlist, queue: [map], songs: [{ map, index: 0, score: 123, end: 'completed', difficulty: 3 }] };
}

test('completed non-catalog singles submit public song IDs while chart provider stays independent', () => {
  for (const [source, map, id] of [
    ['beatsaver-search', { provider: 'beatsaver', mapId: 'a1' }, 'a1'],
    ['library', { provider: 'upload', mapId: 'a'.repeat(64), songId: 'public-42' }, 'public-42'],
    ['future-search', { provider: 'future', mapId: 'Track42' }, 'Track42'],
  ]) {
    const r = singleRun(source, map);
    assert.deepEqual(leaderboardRun(r), {
      mode: 'mixed', difficulty: 'auto', provider: 'aerobeat', songs: [{ id, points: 123, difficulty: 3 }],
    });
    r.songs[0].end = 'stopped';
    assert.equal(leaderboardRun(r), undefined);
  }
});

test('private upload hashes and partial catalog queues cannot submit as singles', () => {
  const hash = 'a'.repeat(64);
  for (const songId of [undefined, hash, `upload:${hash}`]) {
    assert.equal(leaderboardRun(singleRun('my-music', { provider: 'upload', mapId: hash, songId })), undefined);
  }
  const r = run();
  r.queue.pop();
  r.songs.pop();
  assert.equal(leaderboardRun(r), undefined);
});

// BeatSaver songs whose stored levels are unknown offer every level (gpbbp).
const choices = { mode: 'mixed', difficulty: 'auto', charts: 'aerobeat', maps: [{ provider: 'beatsaver' }, { provider: 'beatsaver' }] };
function run() {
  const maps = [{ id: 'display', mapId: 'a1' }, { id: 'f2' }];
  const queue = [...maps].reverse();
  return {
    purpose: 'play', playlist: { source: 'aerobeat-api', maps }, queue,
    settings: { difficulty: 'auto', charts: 'aerobeat' }, recipe: { musicalVariants: { mode: 'mixed' } },
    songs: queue.map((map, index) => ({ index, map, score: index * 100, end: 'completed', difficulty: index + 2 }))
  };
}

test('Preview and gameplay use explicit board axes, including Mixed, Auto and fixed levels', () => {
  for (const mode of ['flow', 'boxing', 'mixed']) for (const charts of ['aerobeat', 'beatsaver']) {
    for (const difficulty of ['auto', 1, 2, 3, 4, 5, '3']) {
      // gpbbp: BeatSaver has no Automatic or Level 1 chart, so those play and board as AeroBeat.
      const provider = charts === 'beatsaver' && ['auto', 1, '3'].includes(difficulty) ? 'aerobeat' : charts;
      assert.deepEqual(leaderboardBoard({ ...choices, mode, difficulty, charts }), { mode, difficulty: String(difficulty), provider });
    }
  }
  for (const patch of [{ mode: undefined }, { mode: 'other' }, { charts: undefined }, { charts: 'youtube' },
    { difficulty: undefined }, { difficulty: 'automatic' }, { difficulty: 0 }, { difficulty: 6 }, { difficulty: [1] }]) {
    assert.equal(leaderboardBoard({ ...choices, ...patch }), undefined);
  }
});

test('edits serialize in playlist order even when shuffled; equal dimensions collapse independently', () => {
  const r = run(), maps = r.playlist.maps, songEdits = r.settings.songEdits = new Map();
  songEdits.set(maps[1], { difficulty: 4, charts: 'beatsaver' });
  songEdits.set(maps[0], { skipped: false });
  const board = { mode: 'mixed', difficulty: 'auto,4', provider: 'aerobeat,beatsaver' };
  assert.deepEqual(leaderboardBoard({ ...choices, maps, songEdits }), board);
  assert.deepEqual(leaderboardRun(r), { ...board, songs: [{ id: 'a1', points: 100, difficulty: 3 }, { id: 'f2', points: 0 }] });
  songEdits.set(maps[0], { difficulty: 4 });
  assert.equal(leaderboardRun(r).difficulty, '4');
  songEdits.set(maps[0], { skipped: true });
  assert.equal(leaderboardRun(r), undefined);
  songEdits.clear();
  assert.deepEqual(leaderboardRun(r), { ...leaderboardBoard(choices), songs: [{ id: 'a1', points: 100, difficulty: 3 }, { id: 'f2', points: 0, difficulty: 2 }] });
});

test('every song records the chosen mode; there is no per-song Flow dimension', () => {
  const r = run(), maps = r.playlist.maps;
  r.flowSongs = new Set([maps[1]]);
  assert.equal(leaderboardRun(r).mode, r.recipe.musicalVariants.mode);
  assert.equal(leaderboardBoard({ ...choices, mode: 'mixed,flow' }), undefined);
});

test('Auto needs a resolved chart for each Auto song, not for fixed selections', () => {
  const r = run();
  for (const difficulty of [undefined, null, 'auto', 0, 6]) {
    r.songs[0].difficulty = difficulty;
    assert.equal(leaderboardRun(r), undefined);
  }
  r.settings.difficulty = 3;
  assert.deepEqual(leaderboardRun(r).songs, [{ id: 'a1', points: 100 }, { id: 'f2', points: 0 }]);
});

test('incomplete, navigated, duplicate and unknown songs never contribute', () => {
  for (const change of [r => r.songs.pop(), r => r.songs[0].end = 'stopped', r => r.navigated = true,
    r => r.purpose = 'visual_test', r => r.queue[1].mapId = 'f2', r => delete r.queue[0].id,
    r => delete r.settings.charts, r => delete r.recipe, r => r.missingScore = true]) {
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
  assert.equal(leaderboardRun(r).songs[1].points, 1e9 - 100);
});

test('gpbbp: a carried BeatSaver choice boards and posts as the AeroBeat chart that plays', () => {
  const hard = { id: 'h', mapId: 'h', provider: 'beatsaver', beatsaverDifficulties: [3] };
  const expert = { id: 'x', mapId: 'x', provider: 'beatsaver', beatsaverDifficulties: [4] };
  // No counted song stores Expert: the whole playlist plays AeroBeat Expert.
  assert.equal(leaderboardBoard({ mode: 'flow', difficulty: 4, charts: 'beatsaver', maps: [hard] }).provider, 'aerobeat');
  // A song that stores it keeps the BeatSaver board.
  assert.equal(leaderboardBoard({ mode: 'flow', difficulty: 4, charts: 'beatsaver', maps: [hard, expert] }).provider, 'beatsaver');
  // Unknown levels stay BeatSaver while they load.
  assert.equal(leaderboardBoard({ mode: 'flow', difficulty: 4, charts: 'beatsaver', maps: [{ ...hard, beatsaverDifficulties: undefined }] }).provider, 'beatsaver');
  // A song edit keeps its own provider.
  assert.equal(leaderboardBoard({ mode: 'flow', difficulty: 4, charts: 'beatsaver', maps: [hard, expert],
    songEdits: new Map([[expert, { difficulty: 3, charts: 'beatsaver' }]]) }).provider, 'beatsaver');
  // The posted score uses the same board.
  const r = run();
  r.playlist.maps.forEach(map => { map.provider = 'beatsaver'; map.beatsaverDifficulties = [3]; });
  r.settings = { ...r.settings, difficulty: 4, charts: 'beatsaver' };
  r.recipe = { musicalVariants: { mode: 'flow' } };
  const post = leaderboardRun(r);
  assert.ok(post, 'the run posts');
  assert.equal(post.provider, 'aerobeat');
});
