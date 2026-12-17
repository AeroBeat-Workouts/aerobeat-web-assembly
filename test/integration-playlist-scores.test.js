import test from 'node:test';
import assert from 'node:assert/strict';
import { fullPlaylistRun, guestProgress, saveGuestScore } from '../src/integration/playlist-scores.js';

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

test('Guest best and latest are separate, positive and scoped to this playlist', () => {
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  for (const value of [0, -1, NaN]) saveGuestScore(storage, 'one', value);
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

test('corrupt or disabled device storage does not prevent returning to the menu', () => {
  const fail = () => { throw new Error('unavailable'); };
  assert.equal(guestProgress({ getItem: () => 'broken' }, 'one'), undefined);
  assert.doesNotThrow(() => saveGuestScore({ getItem: fail, setItem: fail }, 'one', 42));
});
