import test from 'node:test';
import assert from 'node:assert/strict';
import { AeroApiError } from '@aerobeat/web-api';
import { bookmarkStorageKey as key, bookmarkSyncedKey, createBookmarkSync } from '../src/integration/bookmark-sync.js';

const song = { provider: 'beatsaver', mapId: '29BE2', name: 'Im Here', songName: 'Im Here', mapper: 'Flower_Power', seconds: 101 };
function memory(entries = []) {
  const values = new Map(entries);
  return { values, get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
    getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: k => values.delete(k) };
}
/** answer(path, options) returns {status, body} or throws, like auth.api.request. */
function fixture(entries, answer, options = {}) {
  const store = memory(entries), calls = [], logs = [], who = { athlete: 'alice' };
  const sync = createBookmarkSync({ storage: () => store, owner: () => who.athlete, log: (...args) => logs.push(args.join(' ')), ...options,
    request: async (path, options) => { calls.push([path, options]); return answer(path, options); } });
  return { store, calls, logs, sync, who };
}
const local = [[key('alice', 'daily-old'), '1'], [key('alice', 'beatsaver:29be2'), JSON.stringify(song)],
  [key('bob', 'bob-list'), '1'], ['aerobeat.recent.v1:alice', '[]']];
const serverList = { items: [
  { id: 'beatsaver:aaa', kind: 'song', at: '2026-12-29T10:00:00Z', song: { provider: 'beatsaver', mapId: 'aaa', songName: 'From phone' } },
  { id: 'beatsaver:29be2', kind: 'song', at: '2026-12-28T10:00:00Z', song: { ...song, mapId: '29be2' } },
  { id: 'from-phone', kind: 'playlist', at: '2026-12-27T10:00:00Z' }] };
const aliceKeys = store => [...store.values.keys()].filter(k => k.includes('"alice"')).sort();
const notDeployed = () => { throw new AeroApiError('invalid_request', 'no route for POST /v1/me/bookmarks/merge', 400, false); };

test('the first load uploads every local bookmark once and replaces the cache with the account list', async () => {
  const h = fixture(local, () => ({ status: 200, body: serverList }));
  assert.equal(await h.sync.load('alice'), true);
  assert.deepEqual(h.calls, [['/v1/me/bookmarks/merge', { method: 'POST', body: { items: [{ id: 'daily-old' }, { id: 'beatsaver:29be2', song }] } }]]);
  assert.equal(h.store.getItem(bookmarkSyncedKey('alice')), '1');
  // The account's list: a playlist is '1', a song keeps its display facts; daily-old was not kept by the server.
  assert.deepEqual(aliceKeys(h.store), [key('alice', 'beatsaver:29be2'), key('alice', 'beatsaver:aaa'), key('alice', 'from-phone')].sort());
  assert.equal(h.store.getItem(key('alice', 'from-phone')), '1');
  assert.deepEqual(JSON.parse(h.store.getItem(key('alice', 'beatsaver:aaa'))), { provider: 'beatsaver', mapId: 'aaa', songName: 'From phone' });
  // Another athlete's bookmark and unrelated keys are untouched.
  assert.equal(h.store.getItem(key('bob', 'bob-list')), '1');
  assert.equal(h.store.getItem('aerobeat.recent.v1:alice'), '[]');
  assert.equal(await h.sync.load('alice'), false, 'once per page');
  assert.equal(h.calls.length, 1);
});

test('a later page load skips the upload and only reads the account list', async () => {
  const h = fixture([...local, [bookmarkSyncedKey('alice'), '1']], () => ({ status: 200, body: { items: [{ id: 'from-phone', kind: 'playlist', at: 'x' }] } }));
  assert.equal(await h.sync.load('alice'), true);
  assert.deepEqual(h.calls, [['/v1/me/bookmarks', undefined]]);
  assert.deepEqual(aliceKeys(h.store), [key('alice', 'from-phone')], 'bookmarks removed on another device leave this cache');
  assert.equal(h.store.getItem(key('bob', 'bob-list')), '1');
});

for (const [name, answer, logged] of [
  ['the route is not deployed (400 no route)', notDeployed, false],
  ['the route is not deployed (404)', () => ({ status: 404, body: null }), false],
  ['the network is down', () => { throw new TypeError('Failed to fetch'); }, false],
  ['the server fails (5xx)', () => { throw new AeroApiError('internal', 'HTTP 503', 503, true); }, false],
  ['the 500-bookmark cap is reached', () => { throw new AeroApiError('invalid_request', 'You can keep up to 500 bookmarks; this merge would make 501. Nothing was added.', 400, false); }, true],
  ['the answer is not a list', () => ({ status: 200, body: { items: 'nope' } }), false],
]) {
  test(`local bookmarks stay and the upload is retried next load when ${name}`, async () => {
    const h = fixture(local, answer);
    const before = new Map(h.store.values);
    assert.equal(await h.sync.load('alice'), false);
    assert.deepEqual(h.store.values, before);
    assert.equal(h.store.getItem(bookmarkSyncedKey('alice')), null);
    assert.equal(h.logs.length, logged ? 1 : 0);
    if (logged) assert.match(h.logs[0], /up to 500 bookmarks/);
    // Account rechecks load again while still signed in: no second upload (1qjn: 13 POSTs after one sign-in).
    for (let i = 0; i < 5; i++) assert.equal(await h.sync.load('alice'), false);
    assert.equal(h.calls.length, 1, 'one upload per sign-in');
    // The connection returns: one more try this sign-in, then none until the next sign-in (z9cy).
    h.sync.online();
    assert.equal(await h.sync.load('alice'), false);
    assert.equal(h.calls.length, 2, 'one retry on reconnect');
    h.sync.online();
    assert.equal(await h.sync.load('alice'), false);
    assert.equal(h.calls.length, 2, 'only once per sign-in');
    h.sync.signedOut();
    assert.equal(await h.sync.load('alice'), false, 'tried again after the next sign-in');
    assert.equal(h.calls.length, 3);
    assert.equal(h.calls[2][0], '/v1/me/bookmarks/merge');
  });
}

test('ewf6: reconnecting while a slow upload is still in flight starts no second upload and keeps the retry', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let settle;
  const h = fixture(local, () => new Promise((resolve, reject) => { settle = { resolve, reject }; }));
  const first = h.sync.load('alice');
  await new Promise(r => setImmediate(r));
  t.mock.timers.tick(16000); // The load gives up; the upload itself is still running.
  assert.equal(await first, false);
  h.sync.online();
  assert.equal(await h.sync.load('alice'), false);
  assert.equal(h.calls.length, 1, 'no second upload while the first is in flight');
  settle.reject(new TypeError('Failed to fetch'));
  await new Promise(r => setImmediate(r));
  h.sync.online(); // Now it really failed: the one retry runs.
  const retry = h.sync.load('alice');
  await new Promise(r => setImmediate(r));
  assert.equal(h.calls.length, 2, 'one retry, after the real failure');
  settle.resolve({ status: 200, body: serverList });
  assert.equal(await retry, true);
});

test('ewf6: reconnecting after a successful upload uploads nothing again', async () => {
  const h = fixture(local, () => ({ status: 200, body: serverList }));
  assert.equal(await h.sync.load('alice'), true);
  h.sync.online();
  assert.equal(await h.sync.load('alice'), false);
  assert.deepEqual(h.calls.map(([path]) => path), ['/v1/me/bookmarks/merge']);
});

test('a failed account read after the upload keeps the cache', async () => {
  const h = fixture([...local, [bookmarkSyncedKey('alice'), '1']], () => { throw new AeroApiError('internal', 'HTTP 500', 500, true); });
  const before = new Map(h.store.values);
  assert.equal(await h.sync.load('alice'), false);
  assert.deepEqual(h.store.values, before);
});

test('a Preview toggle writes the cache at once, then PUTs or DELETEs on the account', async () => {
  const h = fixture(local, () => ({ status: 200, body: {} }));
  const songKey = key('alice', 'beatsaver:aaa'), value = JSON.stringify({ provider: 'beatsaver', mapId: 'AAA', songName: 'New' });
  const on = h.sync.toggle(songKey, true, value);
  assert.equal(h.store.getItem(songKey), value, 'before the server answers');
  assert.equal(await on, true);
  const off = h.sync.toggle(key('alice', 'daily-old'), false);
  assert.equal(h.store.getItem(key('alice', 'daily-old')), null);
  assert.equal(await off, true);
  assert.deepEqual(h.calls, [
    ['/v1/me/bookmarks/beatsaver%3Aaaa', { method: 'PUT', body: { song: JSON.parse(value) } }],
    ['/v1/me/bookmarks/daily-old', { method: 'DELETE' }]]);
  assert.equal(h.store.getItem(key('bob', 'bob-list')), '1');
});

test('a refused or unreachable toggle restores the cache as it was', async () => {
  let fail = () => { throw new AeroApiError('invalid_request', 'You can keep up to 500 bookmarks. Remove one to add another.', 400, false); };
  const h = fixture(local, () => fail());
  assert.equal(await h.sync.toggle(key('alice', 'new-list'), true, '1'), false);
  assert.equal(h.store.getItem(key('alice', 'new-list')), null, 'the add is undone');
  fail = () => { throw new TypeError('Failed to fetch'); };
  const removed = h.sync.toggle(key('alice', 'beatsaver:29be2'), false);
  assert.equal(h.store.getItem(key('alice', 'beatsaver:29be2')), null);
  assert.equal(await removed, false);
  assert.deepEqual(JSON.parse(h.store.getItem(key('alice', 'beatsaver:29be2'))), song, 'the removal is undone with its facts');
});

test('before the account route is deployed a toggle stays on this device', async () => {
  const h = fixture(local, notDeployed);
  assert.equal(await h.sync.toggle(key('alice', 'new-list'), true, '1'), true);
  assert.equal(h.store.getItem(key('alice', 'new-list')), '1');
});

test('a toggle during the first upload is sent after it, so the merge cannot bring a removal back', async () => {
  const gates = [];
  const h = fixture(local, path => path === '/v1/me/bookmarks' ? { status: 200, body: { items: [] } } : new Promise(resolve => gates.push(() => resolve(
    path === '/v1/me/bookmarks/merge' ? { status: 200, body: serverList } : { status: 200, body: {} }))));
  const loading = h.sync.load('alice');
  const songKey = key('alice', 'beatsaver:29be2');
  const off = h.sync.toggle(songKey, false);
  assert.equal(h.store.getItem(songKey), null, 'removed from the cache at once');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.calls.map(([path]) => path), ['/v1/me/bookmarks/merge'], 'the DELETE waits for the upload');
  gates.shift()();
  assert.equal(await loading, false, 'a toggle is newer than the merged list');
  assert.equal(h.store.getItem(songKey), null, 'the merged list did not overwrite the removal');
  assert.equal(h.store.getItem(bookmarkSyncedKey('alice')), '1');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(h.calls.map(([path, o]) => [path, o?.method]), [['/v1/me/bookmarks/merge', 'POST'], ['/v1/me/bookmarks/beatsaver%3A29be2', 'DELETE']]);
  gates.shift()();
  assert.equal(await off, true);
  assert.equal(await h.sync.load('alice'), true, 'the next load reads the account list');
});

test('quick on-off toggles reach the account in order', async () => {
  const gates = [];
  const h = fixture(local, () => new Promise(resolve => gates.push(() => resolve({ status: 200, body: {} }))));
  const listKey = key('alice', 'daily-old');
  const off = h.sync.toggle(listKey, false), on = h.sync.toggle(listKey, true, '1');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(gates.length, 1, 'only the first toggle is in flight');
  gates.shift()(); await new Promise(resolve => setImmediate(resolve));
  gates.shift()();
  assert.deepEqual([await off, await on], [true, true]);
  assert.deepEqual(h.calls.map(([, o]) => o.method), ['DELETE', 'PUT']);
  assert.equal(h.store.getItem(listKey), '1');
});

test('quick toggles that all fail restore what the account last had and report one failure', async () => {
  const h = fixture(local, () => { throw new TypeError('Failed to fetch'); });
  const listKey = key('alice', 'new-list');
  const on = h.sync.toggle(listKey, true, '1'), off = h.sync.toggle(listKey, false), again = h.sync.toggle(listKey, true, '1');
  assert.deepEqual([await on, await off, await again], [true, true, false]);
  assert.equal(h.store.getItem(listKey), null);
});

test('an unknown account row is skipped, and a song keeps the preview this device read', async () => {
  const songKey = key('alice', 'beatsaver:29be2');
  const h = fixture([[songKey, JSON.stringify({ provider: 'beatsaver', mapId: '29be2', songName: 'Im Here', previewUrl: 'https://p', previewVersionHash: 'abc' })],
    [bookmarkSyncedKey('alice'), '1']], () => ({ status: 200, body: { items: [
      { id: 'beatsaver:29be2', kind: 'song', at: 'x', song: { provider: 'beatsaver', mapId: '29be2', songName: 'Im Here', previewUrl: 'https://p' } },
      { id: 'later', kind: 'collection', at: 'x' }, { id: 'kept', kind: 'playlist', at: 'x' }] } }));
  assert.equal(await h.sync.load('alice'), true);
  assert.deepEqual(aliceKeys(h.store), [songKey, key('alice', 'kept')].sort());
  assert.equal(JSON.parse(h.store.getItem(songKey)).previewVersionHash, 'abc');
});

test('a removal made during a slow upload is still sent after it, even when the load gives up first', async () => {
  let finish;
  const h = fixture(local, path => path === '/v1/me/bookmarks/merge'
    ? new Promise(resolve => { finish = () => resolve({ status: 200, body: serverList }); }) : { status: 200, body: {} });
  const realTimeout = globalThis.setTimeout;
  // The load's own limit (16 s) passes at once; the toggles' longer wait does not.
  globalThis.setTimeout = (fn, ms, ...rest) => realTimeout(fn, ms === 16000 ? 0 : ms, ...rest);
  try {
    const loading = h.sync.load('alice');
    const songKey = key('alice', 'beatsaver:29be2');
    const off = h.sync.toggle(songKey, false);
    assert.equal(await loading, false, 'the load gave up');
    await new Promise(resolve => realTimeout(resolve, 5));
    assert.deepEqual(h.calls.map(([path]) => path), ['/v1/me/bookmarks/merge'], 'the DELETE still waits for the upload');
    finish();
    assert.equal(await off, true);
    assert.deepEqual(h.calls.map(([, o]) => o?.method), ['POST', 'DELETE']);
    assert.equal(h.store.getItem(songKey), null);
    assert.equal(h.store.getItem(bookmarkSyncedKey('alice')), '1', 'the late upload still counts');
  } finally { globalThis.setTimeout = realTimeout; }
});

test('a toggle still queued when the athlete signs out is never sent with the next sign-in', async () => {
  let finish;
  const h = fixture(local, path => path === '/v1/me/bookmarks/merge'
    ? new Promise(resolve => { finish = () => resolve({ status: 200, body: serverList }); }) : { status: 200, body: {} });
  void h.sync.load('alice');
  const listKey = key('alice', 'new-list');
  const on = h.sync.toggle(listKey, true, '1');
  await new Promise(resolve => setImmediate(resolve));
  h.who.athlete = 'bob';
  finish();
  assert.equal(await on, false);
  assert.deepEqual(h.calls.map(([path]) => path), ['/v1/me/bookmarks/merge']);
  assert.equal(h.store.getItem(listKey), null, "alice's unsent change is undone");
});

test('storage failing while a toggle is sent does not jam later toggles', async () => {
  let fail = false;
  const h = fixture(local, () => { throw new TypeError('Failed to fetch'); });
  const getItem = h.store.getItem;
  h.store.getItem = k => { if (fail) throw new Error('storage disabled'); return getItem(k); };
  const listKey = key('alice', 'new-list');
  const first = h.sync.toggle(listKey, true, '1');
  fail = true;
  assert.equal(await first, false);
  fail = false;
  assert.equal(await h.sync.toggle(listKey, true, '1'), false, 'sent and answered, not stuck');
  assert.equal(h.calls.length, 2);
});
