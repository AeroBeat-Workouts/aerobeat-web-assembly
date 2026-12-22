import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as flush } from 'node:timers/promises';
import { createGlobalScores, leaderboardPreference, publicSharing } from '../src/integration/global-scores.js';

const playlist = { id: 'a/b', source: 'aerobeat-api' };
const selection = { mode: 'flow', difficulty: 'auto,3', provider: 'aerobeat' };

test('Guest reads once per selection after finish settles; obsolete replies cannot redraw', async () => {
  const calls = [], finish = Promise.withResolvers(), stale = Promise.withResolvers();
  let draws = 0;
  const scores = createGlobalScores(path => {
    calls.push(path);
    return calls.length === 1 ? stale.promise : { status: 200, body: { rows: [] } };
  }, () => draws++);
  const first = scores.select(playlist, selection, finish.promise);
  assert.equal(first.loading, true);
  assert.equal(scores.select(playlist, selection), first);
  await flush();
  assert.deepEqual(calls, []);
  finish.resolve();
  await flush();
  assert.deepEqual(calls, ['/v1/leaderboards/a%2Fb?mode=flow&difficulty=auto%2C3&provider=aerobeat']);
  const next = scores.select(playlist, { ...selection, mode: 'boxing' });
  await flush();
  stale.resolve({ status: 200, body: { rows: [{ handle: 'old' }] } });
  await flush();
  assert.deepEqual(next.rows, []);
  assert.equal(next.loading, false);
  assert.equal(draws, 1);
});

test('unavailable is distinct from empty and local music has no board', async () => {
  let attempts = 0;
  const refreshed = Promise.withResolvers();
  const scores = createGlobalScores(async () => { attempts++; throw Error('offline'); }, refreshed.resolve);
  const failed = scores.select(playlist, selection);
  await refreshed.promise;
  assert.equal(attempts, 2);
  assert.equal(failed.loading, false);
  assert.equal(failed.rows, undefined);
  assert.equal(scores.select({ ...playlist, source: 'my-music' }, selection), null);
});

test('standalone Search skips Global but a one-song playlist with BeatSaver charts still loads', async () => {
  const calls = [];
  const scores = createGlobalScores(async path => {
    calls.push(path);
    return { status: 200, body: { rows: [] } };
  }, () => {});
  const expert = { mode: 'flow', difficulty: '4', provider: 'beatsaver' };
  const search = { id: 'beatsaver:570@hash', source: 'beatsaver-search', maps: [{ id: '570' }] };
  const board = scores.select(search, expert);
  await flush();
  assert.deepEqual(calls, []);
  assert.equal(board, null);
  scores.select({ ...playlist, maps: search.maps }, expert);
  await flush();
  assert.deepEqual(calls, ['/v1/leaderboards/a%2Fb?mode=flow&difficulty=4&provider=beatsaver']);
});

test('only server-confirmed adult consent enables public sharing', async () => {
  for (const value of [undefined, { eligible: false, enabled: true }, { error: true }]) {
    assert.equal(leaderboardPreference(value).disabled, true);
    assert.equal(leaderboardPreference(value).on, false);
  }
  const calls = [];
  const request = async (path, options) => {
    calls.push([path, options]);
    return { status: 200, body: { eligible: true, enabled: options.body?.enabled ?? false } };
  };
  assert.equal(leaderboardPreference(await publicSharing(request)).on, false);
  assert.equal(leaderboardPreference(await publicSharing(request, true)).on, true);
  assert.equal(leaderboardPreference(await publicSharing(request, false)).on, false);
  assert.deepEqual(calls[1], ['/v1/me/leaderboard', { method: 'PUT', body: { enabled: true } }]);
  assert.equal(leaderboardPreference(await publicSharing(async () => ({ status: 403 }), true)).on, false);
});
