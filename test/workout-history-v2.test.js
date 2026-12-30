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

function setup(reply, { now = '2026-12-28T20:00:00.000Z', known = [{ id: 'daily-2026-12-28', name: 'Daily Mix', maps: [{ id: 'fb', songName: 'Pulse', seconds: 210 }] }], coverImage = () => null } = {}) {
  const calls = [], said = [], opened = [];
  let refreshed = 0, removed = 0;
  const screen = { current: true };
  const controller = createHistoryController({
    request: (path, options) => { calls.push({ path, options }); return settle(reply(path, options, calls.length)); },
    isCurrent: () => screen.current, refresh: () => { refreshed++; }, say: text => said.push(text), timeZone: () => 'America/New_York',
    now: () => Date.parse(now), openPlaylist: id => opened.push(id), onRemoved: () => { removed++; },
    known: () => known, coverImage,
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
  assert.deepEqual({ kind: song.kind, title: song.title, songs: song.songs, open: song.openable, grade: song.grade }, { kind: 'song', title: 'Old Song', songs: [], open: true, grade: null });
  t.controller.actions.openPlaylist('run-1');
  assert.deepEqual(t.opened, ['daily-2026-12-28'], 'Open reaches the playlist Preview route');
  t.controller.actions.openPlaylist('ev-2');
  assert.deepEqual(t.opened, ['daily-2026-12-28', 'beatsaver:aa'], 'a song row opens its song alone');
});

test('jc61: song rows open their song; an upload opens only when My Music knows it', async () => {
  const known = [{ id: 'my-music-songs', source: 'my-music', maps: [{ provider: 'upload', mapId: 'pkg-1', songId: 'upload-mine', songName: 'Mine' }] }];
  const songRow = (id, song, playlist = null) => item(id, { kind: 'song', playlist, songs: song ? [{ song, title: 'S', score: 1 }] : [] });
  const t = setup(() => ({ status: 200, body: { items: [
    songRow('bs', 'beatsaver:AF9'), songRow('key', null, 'beatsaver:af9'), songRow('up', 'upload:upload-mine'),
    songRow('gone', 'upload:upload-gone'), songRow('none', null), songRow('title', 're:member'),
  ], nextCursor: null } }), { known });
  await t.controller.load();
  assert.deepEqual(t.controller.model().rows.map(r => [r.id, r.openable]),
    [['bs', true], ['key', true], ['up', true], ['gone', false], ['none', false], ['title', false]]);
  for (const id of ['bs', 'key', 'up', 'gone', 'none']) t.controller.actions.openPlaylist(id);
  assert.deepEqual(t.opened, ['beatsaver:af9', 'beatsaver:af9', 'upload:upload-mine']);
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

test('kp69: the Input filter offers AR and sends input=ar', async () => {
  const t = setup(() => ({ status: 200, body: { items: [item('a', { input: 'ar', mode: 'boxing' })], nextCursor: null } }));
  await t.controller.load();
  const input = t.controller.model().filters.input;
  assert.deepEqual(input.options.map(o => [o.id, o.label]), [['', 'Any input'], ['vr', 'VR'], ['ar', 'AR'], ['webcam', 'Webcam'], ['mouse', 'Mouse'], ['touch', 'Touch']]);
  t.controller.actions.selectFilter('input', 'ar');
  await tick();
  assert.equal(query(t.calls.at(-1).path).input, 'ar');
  assert.equal(t.controller.model().filters.input.value, 'AR');
  const [row] = t.controller.model().rows;
  assert.deepEqual([row.modeLabel, row.inputLabel], ['Boxing', 'AR'], 'the row names its mode and input');
});

test('7ok0: old rows take names and covers from what the page knows, never a raw song key', async () => {
  const covers = [];
  const known = [
    { id: 'loading', name: 'Loading…', source: 'loading', maps: [{ id: '', songName: 'Loading…' }] },
    { id: 'archived-1', name: 'Old Daily', cover: 'https://img/old.png', maps: [{ id: '1A2B', songName: 'First', artist: 'Band', cover: 'https://img/first.png' }, { id: 'cc', songName: 'Second' }] },
    { id: 'beatsaver:dd', name: 'Saved Song', maps: [{ provider: 'beatsaver', mapId: 'dd', songName: 'Saved Song', artist: 'Solo', coverVariants: { png: 'https://img/dd.png', ktx256: 'k' } }] },
  ];
  const old = { title: null, mode: null, input: null, grade: null, accuracy: null, feverKept: null, points: null, durationSec: null, calories: null };
  const t = setup(() => ({ status: 200, body: { items: [
    item('p1', { ...old, playlist: 'archived-1', songs: [{ song: 'beatsaver:1a2b', score: 10 }, { song: 'beatsaver:cc', score: 20 }] }),
    item('s1', { ...old, kind: 'song', playlist: null, songs: [{ song: 'beatsaver:dd', score: 5 }] }),
    item('s2', { ...old, kind: 'song', playlist: null, songs: [{ song: 'beatsaver:ee', score: 5 }] }),
    item('p2', { ...old, playlist: 'gone-1', songs: [{ song: 'beatsaver:ff' }, { song: 'upload:zz' }] }),
    item('p3', { ...old, playlist: 'single-1', songs: [{ song: 'beatsaver:dd' }] }),
    item('p4', { ...old, title: 'beatsaver:ab12', playlist: 'gone-2', songs: [{ song: 'beatsaver:ab12', title: '' }] }),
  ], nextCursor: null } }), { known, coverImage: (url, variants) => { covers.push([url, variants]); return { url, variants }; } });
  await t.controller.load();
  const [p1, s1, s2, p2, p3, p4] = t.controller.model().rows;
  assert.equal(p1.title, 'Old Daily');
  assert.deepEqual(p1.songs.map(s => [s.title, s.artist]), [['First', 'Band'], ['Second', null]], 'song key case does not matter');
  assert.deepEqual(p1.cover, { url: 'https://img/old.png', variants: undefined }, 'playlist cover');
  assert.deepEqual(p1.hover.songs.map(s => s.title), ['First', 'Second']);
  assert.equal(s1.title, 'Saved Song');
  assert.deepEqual(s1.cover, { url: null, variants: known[2].maps[0].coverVariants }, 'a bookmarked song lends its cover variants');
  assert.equal(s2.title, 'Unknown song'); assert.equal(s2.cover, null);
  assert.equal(p2.title, 'Unknown playlist');
  assert.deepEqual(p2.songs.map(s => s.title), ['Unknown song', 'Unknown song']);
  assert.equal(p3.title, 'Saved Song', 'a one-song playlist run takes its song name');
  assert.deepEqual([p4.title, p4.songs[0].title], ['Unknown playlist', 'Unknown song'], 'a stored raw key or empty title is not a name');
  for (const row of [p1, s1, s2, p2, p3, p4]) {
    assert.ok(!/^[a-z]+:/.test(row.title), `${row.id}: no raw key title`);
    for (const s of row.songs) assert.ok(!/^[a-z]+:/.test(s.title), `${row.id}: no raw key song`);
    assert.deepEqual([row.modeLabel, row.inputLabel, row.timeLabel, row.caloriesLabel], [null, null, null, null], 'unknown facts stay out');
  }
  assert.ok(covers.every(([url, variants]) => url || variants), 'no cover lookup without art');
});

test('iqcm/s95j: a real title with a colon shows; raw keys in a catalog hover never do', async () => {
  const known = [{ id: 'cat-1', name: 'Mixed', maps: [{ id: 'aa', songName: 'beatsaver:aa' }, { id: 'bb', songName: 're:member' }, { id: 'cc', name: '' }] }];
  const old = { mode: null, input: null, grade: null, accuracy: null, feverKept: null, points: null, durationSec: null, calories: null };
  const t = setup(() => ({ status: 200, body: { items: [
    item('p1', { ...old, title: 're:member', playlist: 'gone', songs: [{ song: 'beatsaver:aa', title: 'Note:Two' }] }),
    item('p2', { ...old, title: null, playlist: 'cat-1', songs: [{ song: 'beatsaver:aa' }] }),
    item('p3', { ...old, title: 'UPLOAD:x1', playlist: 'gone-3', songs: [{ song: 'upload:x1', title: 'aerobeat:daily-1' }] }),
  ], nextCursor: null } }), { known });
  await t.controller.load();
  const [p1, p2, p3] = t.controller.model().rows;
  assert.deepEqual([p1.title, p1.songs[0].title], ['re:member', 'Note:Two'], 'iqcm: lowercase word:word titles are real names');
  assert.deepEqual(p2.hover.songs.map(s => s.title), ['Unknown song', 're:member', 'Unknown song'], 's95j: hover names skip raw keys and blanks');
  assert.deepEqual([p3.title, p3.songs[0].title], ['Unknown playlist', 'Unknown song'], 'provider keys in any case stay hidden');
});

test('yb9x: a playlist the page learns after the list loaded names its rows on the next paint', async () => {
  const known = [];
  const old = { title: null, mode: null, input: null, grade: null, accuracy: null, feverKept: null, points: null, durationSec: null, calories: null };
  const t = setup(() => ({ status: 200, body: { items: [item('p1', { ...old, playlist: 'late-1', songs: [{ song: 'beatsaver:aa' }] })], nextCursor: null } }), { known });
  await t.controller.load();
  assert.equal(t.controller.model().rows[0].title, 'Unknown playlist');
  known.push({ id: 'late-1', name: 'Late Daily', maps: [{ id: 'aa', songName: 'Late Song' }] });
  assert.equal(t.controller.model().rows[0].title, 'Unknown playlist', 'no rebuild per paint');
  t.controller.knownChanged();
  assert.deepEqual([t.controller.model().rows[0].title, t.controller.model().rows[0].songs[0].title], ['Late Daily', 'Late Song']);
});

test('7ok0: a playlist the page does not know shows the cover the server names; a known cover wins', async () => {
  const known = [{ id: 'mine', name: 'Mine', cover: 'https://img/local.png', maps: [] }];
  const old = { mode: null, input: null, grade: null, accuracy: null, feverKept: null, points: null, durationSec: null, calories: null };
  const t = setup(() => ({ status: 200, body: { items: [
    item('p1', { ...old, title: 'Old Daily', cover: 'https://img/server.png', playlist: 'daily-old', songs: [] }),
    item('p2', { ...old, title: 'Mine', cover: 'https://img/server2.png', playlist: 'mine', songs: [] }),
    item('p3', { ...old, title: 'Removed', cover: null, playlist: 'gone', songs: [] }),
    item('s1', { ...old, kind: 'song', title: 'Song', cover: 'https://img/server3.png', playlist: null, songs: [{ song: 'beatsaver:aa' }] }),
  ], nextCursor: null } }), { known, coverImage: (url, variants) => ({ url, variants }) });
  await t.controller.load();
  const [p1, p2, p3, s1] = t.controller.model().rows;
  assert.deepEqual(p1.cover, { url: 'https://img/server.png', variants: undefined });
  assert.deepEqual(p2.cover, { url: 'https://img/local.png', variants: undefined }, 'known cover first');
  assert.equal(p3.cover, null, 'a removed playlist has no cover');
  assert.equal(s1.cover, null, 'song rows take covers only from known songs');
});

test('7ok0: the known list is read once per page, not on each keystroke', async () => {
  let reads = 0;
  const c = createHistoryController({ request: () => Promise.resolve({ status: 200, body: { items: [item('a')], nextCursor: null } }), isCurrent: () => true, refresh: () => {},
    known: () => { reads++; return []; } });
  await c.load(); c.model();
  const after = reads;
  for (const ch of 'pulse') { c.actions.type(ch, true); c.model(); }
  assert.equal(reads, after, 'typing reuses the index');
  c.actions.retry(); await tick(); c.model();
  assert.equal(reads, after + 1, 'a new page reads it again');
});
