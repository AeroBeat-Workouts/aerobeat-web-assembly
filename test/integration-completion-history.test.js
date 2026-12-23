import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompletionHistory, completionKey } from '../src/integration/completion-history.js';
import { saveGuestScore } from '../src/integration/playlist-scores.js';

const track = { mapId: 'AB12', id: 'beatsaver:ab12@version' };
const song = { kind: 'song_play', song: 'beatsaver:ab12' };
const list = { kind: 'playlist_play', playlist: 'daily' };
const ok = (...plays) => ({ status: 200, body: { plays } });
function fixture(...responses) {
  const calls = [], waits = [], store = new Map();
  const storage = () => ({ getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) });
  const history = createCompletionHistory({ storage, refresh() {}, wait: ms => waits.push(ms),
    request(path) { calls.push(path); return responses.shift()(); } });
  return { ...history, storage, calls, waits };
}

test('one signed read shares Recent, normalizes song keys and isolates upload and playlist IDs', async () => {
  const h = fixture(() => ok(song, list, { kind: 'song_play', song: 'upload:upload-first' }));
  h.ensure('a'); h.ensure('a');
  assert.equal(h.state('song', track), 'loading');
  assert.equal((await h.recent()).length, 3);
  h.ensure('a');
  assert.deepEqual(h.calls, ['/v1/library/recent?partial=1']);
  assert.equal(h.state('song', track), 'completed');
  assert.equal(h.state('song', { provider: 'upload', songId: 'upload-first', mapId: 'f'.repeat(64) }), 'completed');
  assert.equal(h.state('song', { provider: 'upload', mapId: 'ab12' }), 'not-completed');
  assert.equal(h.state('playlist', { id: 'daily' }), 'completed');
  assert.equal(h.state('playlist', { id: 'ab12' }), 'not-completed');
});

test('1w7ww: a partly played song or playlist is in Recent but is not completed', async () => {
  const plays = [{ ...song, partial: true }, { ...list, partial: true }, { kind: 'song_play', song: 'beatsaver:cd34' }];
  const h = fixture(() => ok(...plays));
  h.ensure('a');
  assert.deepEqual(await h.recent(), plays, 'server order is kept');
  assert.equal(h.state('song', track), 'not-completed');
  assert.equal(h.state('playlist', { id: 'daily' }), 'not-completed');
  assert.equal(h.state('song', { mapId: 'cd34' }), 'completed');
});

test('AeroBeat and BeatSaver completions use independent provider and stable map IDs', async () => {
  const h = fixture(() => ok(song, { kind: 'song_play', song: 'aerobeat:morning' }));
  h.ensure('a'); await h.recent();
  assert.equal(h.state('song', { provider: 'aerobeat', mapId: 'morning' }), 'completed');
  assert.equal(h.state('song', { provider: 'beatsaver', mapId: 'AB12' }), 'completed');
  assert.equal(h.state('song', { provider: 'aerobeat', mapId: 'ab12' }), 'not-completed');
});

test('wait for both writes, recheck stale read and count the finished track but not a partial playlist', async () => {
  const h = fixture(() => ok(), () => ok(song));
  const a = Promise.withResolvers(), b = Promise.withResolvers();
  h.afterWorkout('a', [a.promise, b.promise], [completionKey('song', track)]);
  a.resolve(201); await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.calls.length, 0);
  b.resolve(201); await h.recent();
  assert.equal(h.calls.length, 2);
  assert.equal(h.state('song', track), 'completed');
  assert.equal(h.state('playlist', { id: 'daily' }), 'not-completed');
});

test('rate limiting backs off; permanent failure is not an empty history or a workout confirmation', async () => {
  const h = fixture(() => { throw { status: 429, retryable: true }; }, () => ok(song),
    () => { throw { status: 429, retryable: false }; });
  h.ensure('a'); await h.recent();
  assert.equal(h.waits.length, 1);
  h.afterWorkout('a', [Promise.resolve(201)], ['playlist:daily']);
  await assert.rejects(h.recent(), /unavailable/);
  assert.equal(h.calls.length, 3);
  assert.equal(h.state('song', track), 'completed');
  assert.equal(h.state('playlist', { id: 'daily' }), 'failed');
});

test('switching accounts drops late reads and never borrows zero-point device finishes', async () => {
  const late = Promise.withResolvers();
  const h = fixture(() => late.promise, () => ok());
  saveGuestScore(h.storage(), 'song:ab12', 0);
  h.ensure('a'); const stale = h.recent(); await Promise.resolve();
  h.ensure('b'); await h.recent(); late.resolve(ok(song));
  await assert.rejects(stale, /unavailable/);
  assert.equal(h.state('song', track), 'not-completed');
  h.ensure(null);
  assert.equal(h.state('song', track), 'completed');
});
