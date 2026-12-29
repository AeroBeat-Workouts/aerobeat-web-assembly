import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AeroApiError } from '@aerobeat/web-api';
import { createHistoryController } from '../src/integration/workout-history-v2.js';

// Date filters are local days: run as an athlete in New York.
process.env.TZ = 'America/New_York';

const query = path => Object.fromEntries(new URL(path, 'https://x').searchParams);
const item = (id, extra = {}) => ({ id, kind: 'playlist', at: '2026-12-28T15:00:00.000Z', playlist: 'daily-2026-12-28', title: null, mode: 'flow', input: 'vr',
  grade: 'A', accuracy: 91, feverKept: true, points: 21500, durationSec: 1450, calories: 210.4,
  songs: [{ song: 'beatsaver:fb', title: 'Pulse', artist: 'Host', score: 12000, grade: 'A', accuracy: 92, hits: 300, misses: 20 }], ...extra });

const tick = () => new Promise(resolve => setImmediate(resolve));
/** As the real auth.api.request: a non-OK reply other than 404 throws AeroApiError. */
const settle = async answer => {
  const { status, body } = await answer;
  if (status >= 400 && status !== 404) throw new AeroApiError(body?.code ?? 'internal', body?.message ?? `HTTP ${status}`, status, false);
  return { status, body };
};

function setup(reply, { now = '2026-12-28T20:00:00.000Z' } = {}) {
  const calls = [], said = [], opened = [];
  let refreshed = 0, removed = 0;
  const screen = { current: true };
  const controller = createHistoryController({
    request: (path, options) => { calls.push({ path, options }); return settle(reply(path, options, calls.length)); },
    isCurrent: () => screen.current, refresh: () => { refreshed++; }, say: text => said.push(text), timeZone: () => 'America/New_York',
    now: () => Date.parse(now), openPlaylist: id => opened.push(id), onRemoved: () => { removed++; },
    catalogPlaylist: id => id === 'daily-2026-12-28' ? { name: 'Daily Mix', maps: [{ songName: 'Pulse', seconds: 210 }] } : null,
  });
  return { controller, calls, said, opened, screen, get refreshed() { return refreshed; }, get removed() { return removed; } };
}

test('history rows: Playlist Complete facts, catalog title and hover, older song rows', async () => {
  const t = setup(() => ({ status: 200, body: { items: [item('run-1'), item('ev-2', { kind: 'song', playlist: null, songs: [{ song: 'beatsaver:aa', title: 'Old Song', score: 800 }], grade: null })], nextCursor: null } }));
  await t.controller.load();
  const model = t.controller.model();
  assert.equal(model.status, 'ready');
  const [run, song] = model.rows;
  assert.deepEqual({ title: run.title, date: run.dateLabel, time: run.timeLabel, kcal: run.caloriesLabel, points: run.pointsLabel, grade: run.grade, fever: run.feverKept, open: run.openable },
    { title: 'Daily Mix', date: 'Dec 28', time: '24:10', kcal: '210 kcal', points: '21,500', grade: 'A', fever: true, open: true });
  assert.deepEqual(run.songs.map(s => [s.title, s.grade, s.pointsLabel]), [['Pulse', 'A', '12,000']]);
  assert.deepEqual(run.hover, { summary: '1 song · 24:10', songs: [{ id: '0', title: 'Pulse', length: '4 min' }] });
  assert.deepEqual({ kind: song.kind, title: song.title, songs: song.songs, open: song.openable, grade: song.grade }, { kind: 'song', title: 'Old Song', songs: [], open: false, grade: null });
  t.controller.actions.openPlaylist('run-1');
  assert.deepEqual(t.opened, ['daily-2026-12-28'], 'Open reaches the playlist Preview route');
});

test('history pages with the cursor once and filters/search restart from page one', async () => {
  const t = setup(path => {
    const q = query(path);
    if (!q.cursor) return { status: 200, body: { items: [item('a')], nextCursor: 'c1' } };
    return { status: 200, body: { items: [item('a'), item('b')], nextCursor: null } };
  });
  await t.controller.load();
  assert.deepEqual(t.controller.model().paging, { canNext: true, loading: false, failed: false });
  t.controller.actions.loadMore(); t.controller.actions.loadMore();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(t.calls.length, 2, 'one request per page');
  assert.equal(query(t.calls[1].path).cursor, 'c1');
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['a', 'b'], 'next page appended without duplicates');
  assert.equal(t.controller.model().paging.canNext, false);
  t.controller.actions.selectFilter('mode', 'boxing');
  t.controller.actions.selectFilter('input', 'webcam');
  t.controller.actions.selectFilter('grade', 'A+');
  t.controller.actions.selectFilter('date', '7');
  t.controller.actions.type('pul', true);
  assert.equal(t.controller.model().query, 'pul'); assert.equal(t.controller.model().typing, true);
  t.controller.actions.search('pulse');
  await new Promise(resolve => setImmediate(resolve));
  // Last 7 days = today and the 6 days before (local), as the UTC day holding that local midnight; no `to`.
  assert.deepEqual(query(t.calls.at(-1).path), { q: 'pulse', mode: 'boxing', input: 'webcam', grade: 'A+', from: '2026-12-22', limit: '20' });
  const mode = t.controller.model().filters.mode;
  assert.equal(mode.value, 'Boxing'); assert.ok(mode.options.find(o => o.id === 'boxing').selected);
  assert.deepEqual(t.controller.model().filters.mode.options.map(o => o.label), ['Any mode', 'Flow', 'Boxing', 'Mix']);
});

test('unavailable, empty and error states', async () => {
  for (const [reply, status] of [[{ status: 404, body: {} }, 'unavailable'],
    [{ status: 400, body: { code: 'invalid_request', message: 'no route for GET /v1/me/history' } }, 'unavailable'],
    [{ status: 200, body: { items: [], nextCursor: null } }, 'empty'], [{ status: 503, body: { message: 'busy' } }, 'error']]) {
    const t = setup(() => reply);
    await t.controller.load();
    assert.equal(t.controller.model().status, status, JSON.stringify(reply));
    assert.equal(t.controller.model().paging, null);
  }
});

test('delete sends the browser zone, drops the row in place and refreshes Account progress', async () => {
  const t = setup((path, options) => options?.method === 'DELETE' ? { status: 200, body: { removed: 3, rating: null } }
    : { status: 200, body: { items: [item('run 1'), item('run 2')], nextCursor: 'c1' } });
  await t.controller.load();
  t.controller.actions.deleteRun('run 1');
  assert.equal(t.controller.model().disabled, true, 'busy while removing');
  await tick(); await tick();
  const del = t.calls.find(c => c.options?.method === 'DELETE');
  assert.equal(del.path, '/v1/me/history/run%201?tz=America%2FNew_York');
  assert.equal(t.removed, 1, 'Account progress refresh');
  assert.equal(t.calls.length, 2, 'no list reload: the row is removed in place');
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['run 2']);
  assert.deepEqual(t.controller.model().paging, { canNext: true, loading: false, failed: false }, 'the cursor is kept');
  assert.equal(t.controller.model().disabled, false);
  assert.deepEqual(t.said, ['Workout removed.']);
});

test('removing the last row reloads, so an empty list is honest', async () => {
  let gone = false;
  const t = setup((path, options) => {
    if (options?.method === 'DELETE') { gone = true; return { status: 200, body: { removed: 1, rating: null } }; }
    return { status: 200, body: { items: gone ? [] : [item('only')], nextCursor: null } };
  });
  await t.controller.load();
  t.controller.actions.deleteRun('only');
  await tick(); await tick(); await tick();
  assert.equal(t.controller.model().status, 'empty');
});

test('an evening ET workout stays in "Last 7 days"', async () => {
  // 9 PM ET on Dec 28 is 02:00 UTC on Dec 29; the server reads from/to as inclusive UTC days.
  const workout = item('evening', { at: '2026-12-29T02:00:00.000Z' }), older = item('older', { at: '2026-12-21T12:00:00.000Z' });
  const t = setup(path => {
    const q = query(path), from = q.from ? Date.parse(`${q.from}T00:00:00Z`) : -Infinity, to = q.to ? Date.parse(`${q.to}T00:00:00Z`) + 86_400_000 : Infinity;
    return { status: 200, body: { items: [workout, older].filter(i => Date.parse(i.at) >= from && Date.parse(i.at) < to), nextCursor: null } };
  }, { now: '2026-12-29T02:30:00.000Z' });
  t.controller.actions.selectFilter('date', '7');
  await tick();
  assert.equal('to' in query(t.calls.at(-1).path), false, 'no `to`: it is always today');
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['evening'], 'kept tonight, dropped the 8th day back');
  assert.equal(query(t.calls.at(-1).path).from, '2026-12-22');
});

test('leaving mid-load or mid-delete does not strand paging or delete', async () => {
  const waits = [];
  const t = setup((path, options) => new Promise(resolve => waits.push(() => resolve(options?.method === 'DELETE'
    ? { status: 200, body: { removed: 1, rating: null } }
    : { status: 200, body: { items: query(path).cursor ? [item('b')] : [item('a'), item('x')], nextCursor: query(path).cursor ? null : 'c1' } }))));
  const first = t.controller.load();
  t.screen.current = false; // Open a playlist Preview from history...
  waits.shift()(); await first;
  t.screen.current = true; // ...and come back.
  assert.equal(t.controller.model().paging.loading, false);
  t.controller.actions.loadMore();
  assert.equal(t.calls.length, 2, 'load more after returning');
  assert.equal(query(t.calls[1].path).cursor, 'c1');
  waits.shift()(); await tick(); await tick();
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['a', 'x', 'b']);
  t.controller.actions.deleteRun('x');
  t.screen.current = false;
  waits.shift()(); await tick(); await tick();
  t.screen.current = true;
  assert.equal(t.removed, 1, 'Account progress still refreshes');
  assert.equal(t.controller.model().disabled, false, 'delete is not left busy');
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['a', 'b']);
});

test('a stale page from an older search is ignored', async () => {
  const waits = [];
  const t = setup(path => new Promise(resolve => waits.push(() => resolve({ status: 200, body: { items: [item(query(path).q ? 'new' : 'old')], nextCursor: null } }))));
  const first = t.controller.load();
  t.controller.actions.search('pulse');
  waits[1](); await tick(); waits[0](); await first;
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['new']);
});

test('a failed next page keeps its cursor and offers Retry', async () => {
  let fail = true;
  const t = setup(path => !query(path).cursor ? { status: 200, body: { items: [item('a')], nextCursor: 'c1' } }
    : fail ? { status: 503, body: { message: 'busy' } } : { status: 200, body: { items: [item('b')], nextCursor: null } });
  await t.controller.load();
  t.controller.actions.loadMore(); await tick(); await tick();
  assert.deepEqual(t.controller.model().paging, { canNext: true, loading: false, failed: true });
  assert.equal(t.controller.model().status, 'ready');
  fail = false;
  t.controller.actions.loadMore(); await tick(); await tick();
  assert.equal(query(t.calls.at(-1).path).cursor, 'c1', 'Retry asks for the same page');
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['a', 'b']);
  assert.deepEqual(t.controller.model().paging, { canNext: false, loading: false, failed: false });
});

test('delete unavailable keeps the row and says so', async () => {
  const t = setup((path, options) => options?.method === 'DELETE' ? { status: 400, body: { code: 'invalid_request', message: 'no route for DELETE /v1/me/history/x' } }
    : { status: 200, body: { items: [item('x')], nextCursor: null } });
  await t.controller.load();
  t.controller.actions.deleteRun('x');
  await tick(); await tick();
  assert.equal(t.removed, 0);
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['x']);
  assert.deepEqual(t.said, ['Removing workouts is not available yet.']);
});
