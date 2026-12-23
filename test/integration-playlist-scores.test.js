import test from 'node:test';
import assert from 'node:assert/strict';
import { fullPlaylistRun, guestProgress, saveGuestScore, workoutPlaylist } from '../src/integration/playlist-scores.js';

test('standalone workouts use provider and public song identity without changing Preview or its prepared map', () => {
  for (const [source, map, id] of [
    ['beatsaver-search', { provider: 'beatsaver', mapId: 'a1' }, 'beatsaver:a1'],
    ['my-music', { provider: 'upload', mapId: 'a'.repeat(64), songId: 'public-42' }, 'upload:public-42'],
    ['future-search', { provider: 'future', mapId: 'Track42' }, 'future:Track42'],
  ]) {
    const preview = { source, id: 'preview', maps: [map] };
    const workout = workoutPlaylist(preview);
    assert.equal(workout.id, id);
    assert.equal(workout.singleSong, true);
    assert.equal(workout.maps[0], map);
    assert.equal(preview.id, 'preview');
    assert.equal(preview.singleSong, undefined);
  }
});

test('catalog singles, multi-map selections and private hashes are not promoted to standalone workouts', () => {
  const map = { provider: 'beatsaver', mapId: 'a1' };
  const hash = 'b'.repeat(64);
  for (const playlist of [
    { source: 'aerobeat-api', id: 'catalog', maps: [map] },
    { source: 'beatsaver-search', maps: [map, { ...map, mapId: 'a2' }] },
    { source: 'library', maps: [{ provider: 'upload', mapId: hash }] },
    { source: 'my-music', maps: [{ provider: 'upload', mapId: hash, songId: `upload:${hash}` }] },
    { source: 'future-search', maps: [{ provider: 'future', mapId: hash }] },
  ]) {
    assert.equal(workoutPlaylist(playlist), playlist);
    assert.equal(playlist.singleSong, undefined);
  }
});

test('only an entire completed playlist earns a score, including reordered play', () => {
  const maps = [{ id: 'a' }, { id: 'b' }];
  const queue = [...maps].reverse();
  const songs = queue.map((map, index) => ({ map, index, end: 'completed' }));
  const run = { playlist: { maps }, queue, songs };
  assert.equal(fullPlaylistRun(run), true);
  assert.equal(fullPlaylistRun({ ...run, queue: [queue[0]], songs: [songs[0]] }), false);
  assert.equal(fullPlaylistRun({ ...run, songs: [songs[1]] }), false);
  assert.equal(fullPlaylistRun({ ...run, songs: [songs[0], songs[0], songs[1]] }), false);
  assert.equal(fullPlaylistRun({ ...run, songs: [songs[0], { ...songs[1], end: 'stopped' }] }), false);
  assert.equal(fullPlaylistRun({ ...run, navigated: true }), false);
});

test('Guest best and latest are separate, nonnegative and scoped to this playlist', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  saveGuestScore(storage, 'zero', 0);
  assert.equal(guestProgress(storage, 'zero').mine.points, 0);
  for (const value of [-1, NaN]) saveGuestScore(storage, 'one', value);
  assert.equal(guestProgress(storage, 'one'), undefined);
  saveGuestScore(storage, 'one', 421);
  saveGuestScore(storage, 'one', 312);
  const saved = guestProgress(storage, 'one');
  assert.equal(saved.mine.points, 421);
  assert.equal(saved.last.points, 312);
  assert.equal(saved.completions, 2);
  assert.equal(guestProgress(storage, 'two'), undefined);
  saveGuestScore(storage, 'one', 555);
  assert.equal(guestProgress(storage, 'one').mine.points, 555);
});

test('Guest awards stay with their own finish and never backfill a legacy best', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const legacy = saveGuestScore(storage, 'one', 421).mine;
  saveGuestScore(storage, 'one', 312, { grade: 'A', accuracy: 91.25, feverKept: true });
  const saved = guestProgress(storage, 'one');
  assert.deepEqual(saved.mine, legacy);
  assert.equal(saved.last.feverKept, true);
  const awards = { grade: 'A+', accuracy: 100, feverKept: false };
  saveGuestScore(storage, 'one', 555, awards);
  saveGuestScore(storage, 'one', 500, { grade: 'B', accuracy: 82 });
  const { mine, last } = guestProgress(storage, 'one');
  assert.deepEqual(mine, { points: 555, when: mine.when, ...awards });
  assert.equal('feverKept' in last, false);
});

test('corrupt or disabled device storage does not prevent returning to the menu', () => {
  const fail = () => { throw new Error('unavailable'); };
  assert.equal(guestProgress({ getItem: () => 'broken' }, 'one'), undefined);
  assert.doesNotThrow(() => saveGuestScore({ getItem: fail, setItem: fail }, 'one', 42));
});
