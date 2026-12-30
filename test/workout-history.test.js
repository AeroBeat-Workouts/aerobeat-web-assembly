import { test } from 'node:test';
import assert from 'node:assert/strict';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { completedWorkout } from '../src/integration/workout-result.js';
import { deleteHistory, historyPath, readHistory, runSummary } from '../src/integration/workout-history.js';
import { xrInput } from '../src/athlete-adaptive.js';

import { AeroApiError } from '@aerobeat/web-api';

/** Fake auth.api.request, behaving as the real client: a non-OK reply other than 404 throws AeroApiError. */
function fake(reply) {
  const calls = [];
  const request = async (path, options) => {
    calls.push({ path, options });
    const { status, body } = reply(path, options);
    if (status >= 400 && status !== 404) throw new AeroApiError(body?.code ?? 'internal', body?.message ?? `HTTP ${status}`, status, !!body?.retryable);
    return { status, body };
  };
  return { calls, request };
}
const query = path => Object.fromEntries(new URL(path, 'https://x').searchParams);
const noRoute = method => ({ status: 400, body: { code: 'invalid_request', message: `no route for ${method} /v1/me/history`, retryable: false } });

test('historyPath sends only set filters; limit defaults to 20 and is capped at 50', () => {
  assert.equal(historyPath(), '/v1/me/history?limit=20');
  assert.equal(historyPath({ limit: 200 }), '/v1/me/history?limit=50');
  assert.equal(historyPath({ limit: 0 }), '/v1/me/history?limit=20');
  assert.equal(historyPath({ limit: 7.5 }), '/v1/me/history?limit=20');
  assert.deepEqual(query(historyPath({ cursor: 'abc', limit: 5, q: ' pulse ', from: '2026-12-01', to: '2026-12-28', mode: 'flow', input: 'vr', grade: 'A+' })),
    { cursor: 'abc', q: 'pulse', from: '2026-12-01', to: '2026-12-28', mode: 'flow', input: 'vr', grade: 'A+', limit: '5' });
  assert.deepEqual(query(historyPath({ q: '', mode: '  ', input: null, grade: undefined })), { limit: '20' });
});

test('readHistory pages with the cursor and keeps unknown fields null', async () => {
  const pages = { '': { items: [{ id: 'run-1', kind: 'playlist', at: '2026-12-28T10:00:00.000Z', title: 'Daily', grade: 'A', points: 10,
    songs: [{ song: 'beatsaver:fb', title: 'Pulse', score: 10 }] }], nextCursor: 'c1' },
  c1: { items: [{ id: 'song-2', kind: 'song', extra: 'ignored' }], nextCursor: null } };
  const { calls, request } = fake(path => ({ status: 200, body: pages[query(path).cursor ?? ''] }));
  const first = await readHistory(request, { mode: 'boxing', q: 'pulse' });
  assert.equal(first.status, 'ready');
  assert.equal(first.nextCursor, 'c1');
  assert.deepEqual(first.items[0], { id: 'run-1', kind: 'playlist', at: '2026-12-28T10:00:00.000Z', playlist: null, title: 'Daily', mode: null, input: null,
    grade: 'A', accuracy: null, feverKept: null, points: 10, durationSec: null, calories: null,
    songs: [{ song: 'beatsaver:fb', title: 'Pulse', artist: null, score: 10, grade: null, accuracy: null, hits: null, misses: null }] });
  assert.deepEqual(query(calls[0].path), { mode: 'boxing', q: 'pulse', limit: '20' });
  const second = await readHistory(request, { mode: 'boxing', q: 'pulse' }, first.nextCursor);
  assert.deepEqual(query(calls[1].path), { cursor: 'c1', mode: 'boxing', q: 'pulse', limit: '20' });
  assert.equal(second.nextCursor, null);
  assert.deepEqual(second.items[0].songs, []);
  assert.equal('extra' in second.items[0], false);
  assert.equal(calls[0].options, undefined, 'a plain GET');
});

test('readHistory: missing route is unavailable; a bad filter, 5xx, network or bad body is an error', async () => {
  const read = reply => readHistory(fake(() => reply).request);
  assert.deepEqual(await read({ status: 404, body: null }), { status: 'unavailable' });
  assert.deepEqual(await read({ status: 404, body: { code: 'provider_not_found', message: 'nope' } }), { status: 'unavailable' });
  assert.deepEqual(await read(noRoute('GET')), { status: 'unavailable' });
  assert.deepEqual(await read({ status: 400, body: { code: 'invalid_request', message: 'from must be a YYYY-MM-DD date' } }),
    { status: 'error', message: 'from must be a YYYY-MM-DD date' });
  assert.deepEqual(await read({ status: 500, body: {} }), { status: 'error', message: 'HTTP 500' });
  assert.deepEqual(await read({ status: 401, body: { code: 'unauthenticated', message: 'not signed in' } }), { status: 'error', message: 'not signed in' });
  assert.equal((await read({ status: 200, body: { items: 'x' } })).status, 'error');
  assert.equal((await read({ status: 200, body: null })).status, 'error');
  const offline = await readHistory(async () => { throw new TypeError('Failed to fetch'); });
  assert.deepEqual(offline, { status: 'error', message: 'Failed to fetch' });
  // Items without an id cannot be removed or keyed; they are dropped.
  assert.deepEqual((await read({ status: 200, body: { items: [null, { kind: 'song' }, { id: 'ok' }] } })).items.map(i => i.id), ['ok']);
});

test('deleteHistory encodes the id, passes tz only when set, and tells gone from unavailable', async () => {
  const { calls, request } = fake(() => ({ status: 200, body: { removed: 3, rating: { score: 4 } } }));
  assert.deepEqual(await deleteHistory(request, '2026-12-28T10:00:00.000Z#ab/c', 'America/New_York'), { status: 'removed', removed: 3, rating: { score: 4 } });
  assert.equal(calls[0].path, '/v1/me/history/2026-12-28T10%3A00%3A00.000Z%23ab%2Fc?tz=America%2FNew_York');
  assert.deepEqual(calls[0].options, { method: 'DELETE' });
  await deleteHistory(request, 'run-1', '');
  await deleteHistory(request, 'run-1');
  assert.deepEqual(calls.slice(1).map(c => c.path), ['/v1/me/history/run-1', '/v1/me/history/run-1']);
  const del = reply => deleteHistory(fake(() => reply).request, 'run-1', 'UTC');
  assert.deepEqual(await del({ status: 404, body: { code: 'provider_not_found', message: 'no such workout' } }), { status: 'missing' });
  assert.deepEqual(await del({ status: 404, body: null }), { status: 'unavailable' });
  assert.deepEqual(await del(noRoute('DELETE')), { status: 'unavailable' });
  assert.deepEqual(await del({ status: 400, body: { code: 'invalid_request', message: 'invalid history ID' } }), { status: 'error', message: 'invalid history ID' });
  assert.deepEqual(await del({ status: 503, body: null }), { status: 'error', message: 'HTTP 503' });
  assert.deepEqual(await deleteHistory(async () => { throw new Error('offline'); }, 'run-1'), { status: 'error', message: 'offline' });
  assert.equal((await deleteHistory(request, '')).status, 'error');
});

const maps = [{ id: 'FB', songName: 'Pulse', artist: 'A', seconds: 60 }, { provider: 'aerobeat', mapId: 'gen-1', songName: 'Glow', seconds: 120 },
  { songName: 'No key', seconds: 30 }];
const songs = maps.map((map, index) => ({ map, index, end: 'completed', score: 100 + index, timelinePositionMs: 30000, maxCombo: 3,
  hits: 9, misses: 1, feverIntervals: [[0, .6]], caloriesEstimate: 2 }));
const run = { purpose: 'play', playlist: { name: 'Daily Mix', maps }, songs };

test('completedWorkout rows carry the activity song key', () => {
  const workout = completedWorkout(run, workoutGrade);
  assert.deepEqual(workout.songs.map(s => s.song), ['beatsaver:fb', 'aerobeat:gen-1', null]);
});

test('runSummary sends the Results numbers and leaves unknowns out', () => {
  const workout = completedWorkout(run, workoutGrade);
  const summary = runSummary(workout, { input: 'webcam', mode: 'flow' });
  assert.deepEqual(summary, { title: 'Daily Mix', mode: 'flow', input: 'webcam', grade: workout.grade, accuracy: 90, feverKept: true,
    points: 303, durationSec: 90, calories: 6, songs: [
      { song: 'beatsaver:fb', title: 'Pulse', artist: 'A', score: 100, grade: workout.songs[0].grade, accuracy: 90, hits: 9, misses: 1 },
      { song: 'aerobeat:gen-1', title: 'Glow', score: 101, grade: workout.songs[1].grade, accuracy: 90, hits: 9, misses: 1 },
    ] });
  // Unknown mode/input, unmeasured Fever and unknown calories are not sent.
  const unmeasured = completedWorkout({ ...run, songs: songs.map(({ feverIntervals, caloriesEstimate, ...s }) => s) }, workoutGrade);
  const bare = runSummary(unmeasured, { input: 'xr', mode: 'dance' });
  for (const key of ['mode', 'input', 'feverKept', 'calories']) assert.equal(key in bare, false, key);
  assert.equal(runSummary({ ...workout, score: NaN, accuracy: Infinity, name: '' }).points, undefined);
  assert.equal(runSummary(null), null);
});

test('kp69: runSummary sends input ar and an AR session records ar (vr while the switch is off)', () => {
  assert.equal(runSummary(completedWorkout(run, workoutGrade), { input: xrInput('ar', true) }).input, 'ar');
  assert.deepEqual([xrInput('ar', true), xrInput('vr', true), xrInput(null, true), xrInput(undefined, true)], ['ar', 'vr', 'vr', 'vr']);
  assert.equal(xrInput('ar', false), 'vr', 'RECORD_AR_INPUT=false records AR runs as VR');
});

test('runSummary keeps at most 64 songs', () => {
  const many = Array.from({ length: 70 }, (_, i) => ({ id: `${i.toString(16)}a`, songName: `S${i}`, seconds: 10 }));
  const workout = completedWorkout({ purpose: 'play', playlist: { name: 'Long', maps: many },
    songs: many.map((map, index) => ({ map, index, end: 'completed', score: 1, timelinePositionMs: 1000, maxCombo: 1, hits: 1, misses: 0 })) }, workoutGrade);
  const summary = runSummary(workout, {});
  assert.equal(summary.songs.length, 64);
  assert.equal(summary.songs[63].song, `beatsaver:${(63).toString(16)}a`);
});
