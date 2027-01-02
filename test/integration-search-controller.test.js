// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AeroBeatSaverVendorService } from '@aerobeat/web-vendor-beatsaver';
import { createSearchController } from '../src/integration/search-controller.js';

const HASH_A = 'a'.repeat(40);
const HASH_B = 'b'.repeat(40);
function map(id = 'ab12') {
  return { id, name: 'Provider title', metadata: { songName: 'Real DTO song', songAuthorName: 'Artist', levelAuthorName: 'Mapper', bpm: 120, duration: 180 },
    versions: [HASH_A, HASH_B].map((hash) => ({ hash: hash.toUpperCase(), key: id, downloadURL: `https://cdn.beatsaver.com/${hash}.zip`, coverURL: `https://cdn.beatsaver.com/${hash}.jpg`, diffs: [{ characteristic: 'Standard', difficulty: 'Expert', notes: 123 }] })) };
}
function collection(docs = [map()], page = 0, pages = 3, total = 41) { return { docs, info: { page, pages, total } }; }
function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve: (value) => resolve(value) };
}
function harness(responder) {
  const calls = [];
  const changes = [];
  const selections = [];
  const vendor = new AeroBeatSaverVendorService({ maxRetries: 0, fetch: async (url, init) => {
    calls.push({ url: new URL(String(url)), init });
    return responder(calls.at(-1), calls.length);
  } });
  const controller = createSearchController({ vendor, onChange: (value) => changes.push(value), onSelect: (value) => selections.push(value) });
  return { vendor, controller, calls, changes, selections };
}
const json = (value) => Response.json(value);

test('Guest readiness matches exact latest hashes, batches new rows and ignores mismatches', async () => {
  const { vendor } = harness((_, n) => json(n === 3 ? map('beef') : collection(n === 1 ? [map('198f3'), map('ab12')] : [map('198f3'), map('beef')], n - 1)));
  const requests = [];
  const controller = createSearchController({ vendor, request: async (path, options) => {
    requests.push({ path, options });
    return { status: 200, body: { maps: options.body.maps.map((m, i) => ({ ...m, sourceVersionHash: i ? HASH_B : HASH_A, ready: m.mapId !== 'beef', beatsaverDifficulties: m.mapId === '198f3' ? [] : [4, 4, '5', 1] })) } };
  } });
  await controller.searchInput('Spider Dance');
  await controller.loadMore();
  assert.deepEqual(requests, [['198f3', 'ab12'], ['beef']].map(ids => ({ path: '/v1/charts/readiness', options: {
    method: 'POST', auth: false, body: { maps: ids.map(mapId => ({ mapId, sourceVersionHash: HASH_A })) } } })));
  assert.deepEqual(controller.snapshot.results.map(m => m.aerobeatReady), [true, undefined, false]);
  assert.deepEqual(controller.snapshot.results.map(m => m.beatsaverDifficulties), [[], undefined, [1, 4]]);
  await controller.highlight('beef');
  assert.deepEqual(controller.select().map.beatsaverDifficulties, [1, 4]);
});

const played = { provider: 'beatsaver', mapId: 'AB12', versionHash: HASH_A.toUpperCase() };
const coverVariants = { png: 'https://example.org/a.png', ktx256: 'https://example.org/a.ktx2' };
const refreshed = { status: 200, body: { maps: [{ mapId: 'ab12', sourceVersionHash: HASH_A,
  ready: true, beatsaverDifficulties: [4], coverVariants }] } };

test('completion refreshes only the played version and retains Search and selection', async () => {
  const { vendor, calls } = harness((_, n) => json(n === 1 ? collection([map(), map('beef')]) : map()));
  const pending = deferred(), requests = [];
  const controller = createSearchController({ vendor, request: async (_, options) => {
    requests.push(options.body.maps);
    return requests.length === 1 ? { status: 503 } : pending.promise;
  } });
  await controller.searchInput('Spider Dance');
  await controller.highlight('AB12');
  const before = controller.snapshot;
  await controller.refreshPlayed({ ...played, versionHash: HASH_B });
  await controller.refreshPlayed({ ...played, provider: 'other' });
  assert.equal(controller.snapshot, before);
  const refresh = controller.refreshPlayed(played);
  assert.equal(controller.snapshot.results[0].completed, true);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1], [{ mapId: 'ab12', sourceVersionHash: HASH_A }]);
  pending.resolve(refreshed);
  await refresh;
  const { results, selected, ...rest } = controller.snapshot;
  assert.deepEqual({ ...rest, results: before.results, selected: before.selected }, before);
  assert.equal(results[1], before.results[1]);
  for (const record of [results[0], selected]) {
    assert.equal(record.completed, true);
    assert.deepEqual(record.coverVariants, coverVariants);
    assert.deepEqual(record.beatsaverDifficulties, [4]);
    assert.equal(record.aerobeatReady, true);
  }
  assert.equal(calls.length, 2);
});

test('paging keeps a completion received while waiting for the next page', async () => {
  const page = deferred();
  const { vendor } = harness((_, n) => n === 1 ? json(collection()) : page.promise);
  const controller = createSearchController({ vendor });
  await controller.start();
  const loading = controller.loadMore();
  await controller.refreshPlayed(played);
  assert.equal(controller.snapshot.loading, true);
  page.resolve(json(collection([map('beef')], 1)));
  await loading;
  assert.equal(controller.snapshot.results.length, 2);
  assert.equal(controller.snapshot.results[0].completed, true);
});

test('failed readiness keeps completion; stale refresh cannot publish after replay, search or disposal', async () => {
  for (const change of ['replay', 'search', 'dispose']) {
    const { vendor } = harness(() => json(collection()));
    const pending = deferred();
    let count = 0;
    const controller = createSearchController({ vendor, request: async () => {
      if (++count === 2) return pending.promise;
      throw new Error('offline');
    } });
    await controller.start();
    const refresh = controller.refreshPlayed(played);
    if (change === 'replay') await controller.refreshPlayed(played);
    if (change === 'search') await controller.search('new');
    if (change === 'dispose') controller.dispose();
    const current = controller.snapshot;
    pending.resolve(refreshed);
    await refresh;
    assert.equal(controller.snapshot, current);
    assert.equal(current.results[0].completed, change === 'search' ? undefined : true);
    assert.equal(current.results[0].coverVariants, undefined);
  }
});

test('readiness outage keeps search results and does not claim missing charts', async () => {
  const { vendor } = harness(() => json(collection()));
  const controller = createSearchController({ vendor, request: async () => { throw new Error('unavailable'); } });
  await controller.start();
  assert.equal(controller.snapshot.error, '');
  assert.equal(controller.snapshot.results.length, 1);
  assert.equal(Object.hasOwn(controller.snapshot.results[0], 'aerobeatReady'), false);
});

test('Popular starts once, scrolling appends unique maps and a new query resets order', async () => {
  const h = harness((_, n) => json(collection(n === 2 ? [map(), map('beef')] : [map()], n === 2 ? 1 : 0)));
  await h.controller.start(); await h.controller.start();
  assert.equal(h.calls[0].url.searchParams.get('order'), 'Rating');
  await Promise.all([h.controller.loadMore(), h.controller.loadMore()]);
  assert.equal(h.calls.length, 2);
  assert.deepEqual(h.controller.snapshot.results.map(m => m.mapId), ['AB12', 'BEEF']);
  await h.controller.searchInput('queen');
  assert.equal(h.controller.snapshot.order, 'Relevance');
  assert.equal(h.controller.snapshot.page, 0);
  assert.equal(h.controller.snapshot.results.length, 1);
});

test('initial state is idle and has no fetch or selection side effects', () => {
  const h = harness(() => { throw new Error('unexpected fetch'); });
  assert.deepEqual(h.controller.snapshot, { query: '', tags: [], order: 'Relevance', page: 0, pages: 0, total: null, results: [], selected: null, versionHash: null, loading: false, error: '', failed: false, retrying: false, canNext: false, canPrevious: false });
  assert.equal(h.controller.select(), null);
  assert.equal(h.calls.length, 0);
  assert.equal(h.changes.length, 0);
  assert.equal(h.selections.length, 0);
});

test('actual public SDK builds credential-free query, normalizes data, pages and resets order', async () => {
  const h = harness(({ url }) => json(collection([map()], Number(url.pathname.split('/').at(-1)))));
  let normalized;
  const search = h.vendor.searchMaps.bind(h.vendor);
  h.vendor.searchMaps = async (...args) => { normalized = await search(...args); return normalized; };
  const pending = h.controller.search('  hello & music  ');
  assert.equal(h.controller.snapshot.loading, true);
  await pending;
  const first = h.calls[0];
  assert.equal(first.url.origin, 'https://api.beatsaver.com');
  assert.equal(first.url.pathname, '/search/text/0');
  assert.deepEqual(Object.fromEntries(first.url.searchParams), { q: 'hello & music', pageSize: '20', order: 'Relevance' });
  assert.equal(first.init.method, 'GET');
  assert.equal(first.init.credentials, 'omit');
  assert.equal(first.init.headers.Accept, 'application/json');
  assert.equal(h.controller.snapshot.results, normalized.maps);
  const result = h.controller.snapshot.results[0];
  assert.equal(result.mapId, 'AB12');
  assert.equal(result.providerId, 'beatsaver');
  assert.equal(result.songName, 'Real DTO song');
  assert.equal(result.versions[0].hash, HASH_A);
  assert.equal(result.versions[0].difficulties[0].notes, 123);
  assert.equal(h.controller.snapshot.total, 41);
  assert.equal(h.controller.snapshot.pages, 3);
  assert.equal(h.controller.snapshot.canNext, true);
  await h.controller.setPage(1);
  assert.equal(h.calls[1].url.pathname, '/search/text/1');
  assert.equal(h.controller.snapshot.page, 1);
  assert.equal(h.controller.snapshot.canPrevious, true);
  await h.controller.setPage(999);
  assert.equal(h.calls[2].url.pathname, '/search/text/2');
  assert.equal(h.controller.snapshot.canNext, false);
  await h.controller.setOrder('Rating');
  assert.equal(h.calls[3].url.pathname, '/search/text/0');
  assert.equal(h.calls[3].url.searchParams.get('order'), 'Rating');
  await h.controller.setOrder('Popularity');
  assert.equal(h.calls.length, 4);
  assert.equal(h.selections.length, 0);
  assert.equal(h.changes.at(-1), h.controller.snapshot);
});

test('actual observed provider info without page preserves the requested SDK page',async()=>{
  // One approved public read returned info:{total:349,pages:18,duration:.002}, without page.
  const h=harness(()=>json({docs:[map()],info:{total:349,pages:18,duration:.002}}));
  await h.controller.search('Daft Punk');await h.controller.setPage(1);
  assert.equal(h.calls[1].url.pathname,'/search/text/1');assert.equal(h.controller.snapshot.page,1);
  assert.equal(h.controller.snapshot.pages,18);assert.equal(h.controller.snapshot.total,349);
  assert.equal(h.controller.snapshot.canPrevious,true);assert.equal(h.controller.snapshot.canNext,true);
});

test('real provider tags reset paging and persist through search, order and page requests', async () => {
  const h = harness(() => json(collection([{ ...map(), tags: ['electronic', 'dance'] }])));
  await h.controller.search('music');
  await h.controller.setPage(2);
  const tags = [' electronic ', '', 'dance'];
  await h.controller.setTags(tags);
  tags.push('not adopted');
  assert.deepEqual(h.controller.snapshot.tags, ['electronic', 'dance']);
  assert.equal(h.controller.snapshot.page, 0);
  assert.deepEqual(h.controller.snapshot.results[0].tags, ['electronic', 'dance']);
  await h.controller.setPage(1);
  await h.controller.setOrder('Latest');
  await h.controller.search('new query');
  for (const call of h.calls.slice(2)) {
    assert.equal(call.url.searchParams.get('tags'), 'electronic,dance');
    assert.equal(call.url.searchParams.has('genre'), false);
  }
  assert.equal(h.calls[2].url.pathname, '/search/text/0');
  assert.equal(h.calls[3].url.pathname, '/search/text/1');
  assert.equal(h.controller.snapshot.total, 41); // Provider total, not a local tag-filter count.
  await h.controller.setTags([]);
  assert.deepEqual(h.controller.snapshot.tags, []);
  assert.equal(h.calls.at(-1).url.searchParams.has('tags'), false);
  assert.equal(h.selections.length, 0);
});

test('detail and version choices preserve SDK identity; only explicit Select hands off', async () => {
  const h = harness(({ url }) => json(url.pathname.startsWith('/search/') ? collection() : map()));
  let detail;
  const get = h.vendor.getMapById.bind(h.vendor);
  h.vendor.getMapById = async (...args) => { detail = await get(...args); return detail; };
  await h.controller.search('song');
  await h.controller.highlight(h.controller.snapshot.results[0].mapId);
  assert.equal(h.calls[1].url.pathname, '/maps/id/AB12');
  assert.equal(h.controller.snapshot.selected, detail);
  assert.equal(h.controller.snapshot.versionHash, HASH_A);
  h.controller.selectVersion(HASH_B.toUpperCase());
  assert.equal(h.controller.snapshot.versionHash, HASH_B);
  assert.equal(h.selections.length, 0);
  const selection = h.controller.select();
  assert.deepEqual(Object.keys(selection), ['provider', 'mapId', 'versionHash', 'map', 'version']);
  assert.equal(selection.provider, 'beatsaver');
  assert.equal(selection.mapId, 'AB12');
  assert.equal(selection.map, detail);
  assert.equal(selection.version, detail.versions[1]);
  assert.equal(h.selections[0], selection);
  assert.equal(h.calls.length, 2); // No acquire, recipe, generator or Play request.
  h.controller.selectVersion('missing');
  assert.match(h.controller.snapshot.error, /unavailable/);
  assert.equal(h.controller.select(), null);
  h.controller.selectVersion(HASH_A);
  assert.equal(h.controller.snapshot.error, '');
  await h.controller.search('different');
  assert.equal(h.controller.snapshot.selected, null);
  assert.equal(h.controller.snapshot.versionHash, null);
});

test('empty results and negative/nonfinite pages do not invent navigation', async () => {
  const h = harness(() => json(collection([], 0, 0, 0)));
  await h.controller.search('');
  assert.equal(h.controller.snapshot.total, 0);
  assert.equal(h.controller.snapshot.canNext, false);
  assert.equal(h.controller.snapshot.canPrevious, false);
  await h.controller.setPage(-1);
  await h.controller.setPage(Infinity);
  await h.controller.setPage(1);
  assert.equal(h.calls.length, 1);
  assert.equal(h.controller.select(), null);
});

test('provider errors clear loading and allow a subsequent search', async () => {
  const h = harness((_, count) => count === 1 ? new Response('', { status: 503 }) : json(collection()));
  await h.controller.search('failed');
  assert.match(h.controller.snapshot.error, /503/);
  assert.equal(h.controller.snapshot.loading, false);
  assert.equal(h.controller.snapshot.total, null);
  await h.controller.search('retry');
  assert.equal(h.controller.snapshot.error, '');
  assert.equal(h.controller.snapshot.results.length, 1);
});

test('superseded search aborts transport and cannot overwrite newer results', async () => {
  const oldBody = deferred();
  const bodyStarted = deferred();
  const h = harness((_, count) => count === 1 ? { ok: true, status: 200, url: '', json() { bodyStarted.resolve(); return oldBody.promise; } } : json(collection([map('cd34')])));
  const old = h.controller.search('old');
  await bodyStarted.promise;
  await h.controller.search('new');
  assert.equal(h.calls[0].init.signal.aborted, true);
  const current = h.controller.snapshot;
  oldBody.resolve(collection([map('ef56')]));
  await old;
  assert.equal(h.controller.snapshot, current);
  assert.equal(current.results[0].mapId, 'CD34');
  assert.equal(current.query, 'new');
});

test('superseded detail and search reset cannot restore old highlighted selection', async () => {
  const oldBody = deferred();
  const bodyStarted = deferred();
  const h = harness(({ url }) => url.pathname === '/maps/id/ab12' ? { ok: true, status: 200, url: '', json() { bodyStarted.resolve(); return oldBody.promise; } } : json(url.pathname.startsWith('/search/') ? collection() : map('cd34')));
  const old = h.controller.highlight('ab12');
  await bodyStarted.promise;
  await h.controller.highlight('cd34');
  assert.equal(h.calls[0].init.signal.aborted, true);
  oldBody.resolve(map());
  await old;
  assert.equal(h.controller.snapshot.selected.mapId, 'CD34');
  await h.controller.search('reset');
  assert.equal(h.controller.snapshot.selected, null);
  assert.equal(h.selections.length, 0);
});

test('detail error is visible and cannot select an earlier map', async () => {
  const h = harness((_, count) => count === 1 ? json(map()) : new Response('', { status: 404 }));
  await h.controller.highlight('ab12');
  await h.controller.highlight('missing');
  assert.equal(h.controller.snapshot.selected, null);
  assert.match(h.controller.snapshot.error, /404/);
  assert.equal(h.controller.snapshot.loading, false);
  assert.equal(h.controller.select(), null);
});

test('dispose aborts outstanding fetch, stops callbacks and makes all actions inert', async () => {
  const pendingFetch = deferred();
  const h = harness(() => pendingFetch.promise);
  const pending = h.controller.search('pending');
  const notifications = h.changes.length;
  h.controller.dispose();
  assert.equal(h.calls[0].init.signal.aborted, true);
  await pending;
  pendingFetch.resolve(json(collection()));
  await h.controller.search('ignored');
  await h.controller.highlight('ab12');
  await h.controller.setOrder('Latest');
  await h.controller.setPage(1);
  h.controller.selectVersion(HASH_A);
  assert.equal(h.controller.select(), null);
  h.controller.dispose();
  assert.equal(h.controller.snapshot.loading, false);
  assert.equal(h.calls.length, 1);
  assert.equal(h.changes.length, notifications);
  assert.equal(h.selections.length, 0);
});

test('t8lvo: a returning Search restores the last query, tags and settled results without a new request', async () => {
  const h = harness(() => json(collection([map(), map('beef')])));
  await h.controller.searchInput('queen'); await h.controller.setTags(['rock']);
  const memory = h.controller.snapshot; h.controller.dispose();
  const calls = [];
  const vendor = new AeroBeatSaverVendorService({ maxRetries: 0, fetch: async (url) => { calls.push(new URL(String(url))); return json(collection([map('cafe')])); } });
  const back = createSearchController({ vendor, initial: memory });
  await back.start();
  assert.equal(calls.length, 0);
  assert.equal(back.snapshot.query, 'queen');
  assert.deepEqual(back.snapshot.tags, ['rock']);
  assert.deepEqual(back.snapshot.results.map(m => m.mapId), ['AB12', 'BEEF']);
  // An interrupted search runs again with the same query and filters.
  const pending = createSearchController({ vendor, initial: { ...memory, loading: true, results: [] } });
  await pending.start();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get('q'), 'queen');
  assert.deepEqual(pending.snapshot.results.map(m => m.mapId), ['CAFE']);
});

test('a late response for an earlier query never puts its rows on the newer search', async () => {
  const late = deferred(), beta = deferred(), started = deferred();
  const h = harness((_, n) => n === 2 ? { ok: true, status: 200, url: '', json() { started.resolve(); return late.promise; } }
    : n === 3 ? beta.promise.then(json) : json(collection([map('ab12')])));
  const ids = () => h.controller.snapshot.results.map(m => m.mapId);
  await h.controller.search('alpha');
  const old = h.controller.search('alpha');
  assert.deepEqual(ids(), ['AB12'], 'the repeat shows the cached rows at once');
  await started.promise;
  const current = h.controller.search('beta');
  late.resolve(collection([map('ab12')]));
  await old;
  assert.deepEqual(ids(), []);
  beta.resolve(collection([map('cd34')]));
  await current;
  await h.controller.search('alpha');
  for (const change of h.changes.filter(s => s.query === 'beta'))
    assert.ok(change.results.every(m => m.mapId === 'CD34'));
});

test('a failed request after a placeholder clears the placeholder', async () => {
  const h = harness((_, n) => n === 2 ? new Response('', { status: 503 }) : json(collection()));
  await h.controller.search('alpha');
  const again = h.controller.search('alpha');
  assert.equal(h.controller.snapshot.results.length, 1);
  await again;
  assert.match(h.controller.snapshot.error, /503/);
  assert.deepEqual(h.controller.snapshot.results, []);
  assert.deepEqual([h.controller.snapshot.pages, h.controller.snapshot.total], [0, null]);
});

test('with placeholders off, as on a phone, a repeat query loads empty like the first one', async () => {
  let phone = false;
  const vendor = new AeroBeatSaverVendorService({ maxRetries: 0, fetch: async () => json(collection()) });
  const controller = createSearchController({ vendor, placeholders: () => !phone });
  for (const [narrow, rows] of [[false, 1], [true, 0]]) {
    await controller.search('alpha');
    phone = narrow;
    const again = controller.search('alpha');
    assert.equal(controller.snapshot.results.length, rows);
    await again;
    assert.equal(controller.snapshot.results.length, 1);
  }
  assert.match(readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8'),
    /placeholders: \(\) => !round5Host\?\.kit\?\.metrics\.phonePortrait/);
});
