import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHistoryController } from '../src/integration/workout-history-v2.js';

const query = path => Object.fromEntries(new URL(path, 'https://x').searchParams);
const item = (id, extra = {}) => ({ id, kind: 'playlist', at: '2026-12-28T15:00:00.000Z', playlist: 'daily-2026-12-28', title: null, mode: 'flow', input: 'vr',
  grade: 'A', accuracy: 91, feverKept: true, points: 21500, durationSec: 1450, calories: 210.4,
  songs: [{ song: 'beatsaver:fb', title: 'Pulse', artist: 'Host', score: 12000, grade: 'A', accuracy: 92, hits: 300, misses: 20 }], ...extra });

function setup(reply) {
  const calls = [], said = [], opened = [];
  let refreshed = 0, removed = 0;
  const controller = createHistoryController({
    request: async (path, options) => { calls.push({ path, options }); return reply(path, options, calls.length); },
    isCurrent: () => true, refresh: () => { refreshed++; }, say: text => said.push(text), timeZone: () => 'America/New_York',
    now: () => Date.parse('2026-12-28T20:00:00.000Z'), openPlaylist: id => opened.push(id), onRemoved: () => { removed++; },
    catalogPlaylist: id => id === 'daily-2026-12-28' ? { name: 'Daily Mix', maps: [{ songName: 'Pulse', seconds: 210 }] } : null,
  });
  return { controller, calls, said, opened, get refreshed() { return refreshed; }, get removed() { return removed; } };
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
  assert.deepEqual(t.controller.model().paging, { canNext: true, loading: false });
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
  assert.deepEqual(query(t.calls.at(-1).path), { q: 'pulse', mode: 'boxing', input: 'webcam', grade: 'A+', from: '2026-12-21', to: '2026-12-28', limit: '20' });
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
    assert.equal(t.controller.model().status, status);
    assert.equal(t.controller.model().paging, null);
  }
});

test('delete sends the browser zone, refreshes the list and Account progress', async () => {
  let gone = false;
  const t = setup((path, options) => {
    if (options?.method === 'DELETE') { gone = true; return { status: 200, body: { removed: 3, rating: null } }; }
    return { status: 200, body: { items: gone ? [] : [item('run 1')], nextCursor: null } };
  });
  await t.controller.load();
  t.controller.actions.deleteRun('run 1');
  assert.equal(t.controller.model().disabled, true, 'busy while removing');
  await new Promise(resolve => setImmediate(resolve)); await new Promise(resolve => setImmediate(resolve));
  const del = t.calls.find(c => c.options?.method === 'DELETE');
  assert.equal(del.path, '/v1/me/history/run%201?tz=America%2FNew_York');
  assert.equal(t.removed, 1, 'Account progress refresh');
  assert.equal(t.controller.model().status, 'empty');
  assert.deepEqual(t.said, ['Workout removed.']);
});

test('delete unavailable keeps the row and says so', async () => {
  const t = setup((path, options) => options?.method === 'DELETE' ? { status: 400, body: { code: 'invalid_request', message: 'no route for DELETE /v1/me/history/x' } }
    : { status: 200, body: { items: [item('x')], nextCursor: null } });
  await t.controller.load();
  t.controller.actions.deleteRun('x');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(t.removed, 0);
  assert.deepEqual(t.controller.model().rows.map(r => r.id), ['x']);
  assert.deepEqual(t.said, ['Removing workouts is not available yet.']);
});
