import test from 'node:test';
import assert from 'node:assert/strict';
import { answerWithin, unreachable } from '../src/integration/request-limit.js';
import { createSearchController } from '../src/integration/search-controller.js';
import { searchScreenModel } from '../src/integration/search-v2.js';
import { createCompletionHistory } from '../src/integration/completion-history.js';
import { createStations } from '../src/integration/stations.js';

const down = async () => { throw new TypeError('Failed to fetch'); };
const page = (...ids) => ({ maps: ids.map(mapId => ({ mapId, songName: mapId, versions: [] })), pages: 1, total: ids.length });

test('a request with no answer fails; refusals are answers, outages are not', async () => {
  await assert.rejects(answerWithin(new Promise(() => {}), 5), /No answer/);
  assert.equal(await answerWithin(Promise.resolve(7), 5), 7);
  assert.deepEqual([undefined, 429, 500, 503, 400, 401, 403, 404, 200].map(status => unreachable({ status })),
    [true, true, true, true, false, false, false, false, false]);
});

test('Search says it failed, retries the same words and tags, and clears both flags', async () => {
  let answer = down; const calls = [], seen = [];
  const search = createSearchController({ vendor: { searchMaps: (q) => { calls.push(q); return answer(); } }, onChange: s => seen.push([s.failed, s.retrying, s.loading]) });
  await search.setTags(['rock']); await search.search('sun');
  assert.deepEqual([search.snapshot.failed, search.snapshot.retrying], [true, false]);
  seen.length = 0;
  await search.retry();
  assert.deepEqual(seen, [[false, true, true], [true, false, false]]);
  answer = async () => page('ab12');
  await search.retry();
  assert.deepEqual([calls.at(-1).text, calls.at(-1).tags, search.snapshot.results.length], ['sun', ['rock'], 1]);
  assert.deepEqual([search.snapshot.failed, search.snapshot.retrying], [false, false]);
  const count = calls.length; await search.retry(); assert.equal(calls.length, count, 'nothing to retry');
  answer = async () => page(); await search.search('none');
  assert.equal(search.snapshot.failed, false, 'an empty answer is not a failure');
  answer = down; await search.search('moon'); answer = async () => page();
  const typed = search.search('stars');
  assert.deepEqual([search.snapshot.failed, search.snapshot.retrying], [false, false], 'new words are an ordinary load');
  await typed;
});

test('Search shows no failure while other results are on screen', () => {
  const view = { failed: true, results: [], query: 'a', tags: [] };
  assert.equal(searchScreenModel(view, () => null, '', false, {}).failed, true);
  assert.equal(searchScreenModel({ ...view, playlists: [{ mapId: 'playlist:a', songName: 'A', playlist: { id: 'a', maps: [] } }] }, () => null, '', false, {}).failed, false);
});

test('Recent keeps a failure briefly, but Retry asks again at once', async () => {
  let answer = down, calls = 0;
  const history = createCompletionHistory({ storage: () => ({ getItem: () => null }), refresh() {}, wait: async () => {}, request: () => { calls++; return answer(); } });
  history.ensure('a');
  await assert.rejects(history.recent()); const failed = calls;
  history.ensure('a'); await assert.rejects(history.recent()); assert.equal(calls, failed);
  answer = async () => ({ status: 200, body: { plays: [] } });
  assert.deepEqual(await history.recent({ retry: true }), []);
});

test('Recent passes on a refusal, and an account applied twice waits for its new read', async () => {
  const refused = createCompletionHistory({ storage: () => ({ getItem: () => null }), refresh() {}, wait: async () => {}, request: async () => { throw Object.assign(new Error('no'), { status: 403 }); } });
  refused.ensure('a');
  await assert.rejects(refused.recent(), error => error.status === 403 && !unreachable(error));
  const plays = [{ kind: 'song_play', song: 'beatsaver:ab12' }];
  const history = createCompletionHistory({ storage: () => ({ getItem: () => null }), refresh() {}, wait: async () => {}, request: async () => ({ status: 200, body: { plays } }) });
  history.ensure('a'); const read = history.recent(); history.reset('a');
  assert.deepEqual(await read, plays);
});

test('stations report an outage, not an empty or refused list, and recover', async () => {
  const at = Date.UTC(2026, 11, 28, 5); let list = down;
  const stations = createStations({ api: { serverTime: async () => at, listStations: () => list(), stationSchedule: down }, fixtureEnabled: false, pause: async () => {} });
  await stations.load(); assert.deepEqual([stations.failed, stations.list()], [true, []]);
  list = async () => ({ stations: [] }); await stations.load(); assert.equal(stations.failed, false);
  list = async () => { throw Object.assign(new Error('no'), { status: 403 }); }; await stations.load(); assert.equal(stations.failed, false);
  list = async () => ({ dayStartMs: at, stations: [{ id: 's', name: 'S', currentSlot: null }] });
  await stations.load(); assert.deepEqual([stations.failed, stations.list().length], [false, 1]);
});
