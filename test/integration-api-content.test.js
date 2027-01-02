// @ts-check
// Source-only integration of real API acquisition, vendor ZIP validation and SDK import.
// Synthetic Ogg is intentionally not playable; actual codec proof lives in its own suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unzipSync, zipSync } from 'fflate';
import { createHash } from 'node:crypto';
import { AeroBeatSaverVendorService } from '@aerobeat/web-vendor-beatsaver';
import { serverFinalFixture } from './server-final-fixture.js';
import { sourceAudioFixture, providerZipResponse, sourceDownloadUrl, sha256 } from './source-audio-fixture.js';
import { persistPackages } from '../src/integration/library-import.js';
import vm from 'node:vm';
import { createNextSongPreparation, songPreparationWait } from '../src/integration/next-song.js';
import { songChartChoice } from '../src/integration/preview-screen-model.js';
import { selectedApiRecipe } from '../src/integration/run-recipe.js';
import { createSongPreparation, preparationFailureDetails } from '../src/integration/song-preparation.js';
import { effectiveAthleteDifficulty, initialPreparedDifficulty } from '../src/athlete-adaptive.js';
import { prepareConvertedSongInMemory } from '../src/integration/package-import-worker.js';
import { activityBody, apiSongPreparationKey, buildSongPackages, createApiClient, createApiContent, fetchPremiumPlaylists, loadMenuContentFromApi, prepareApiSong, priorDailies, recordActivity, toMenuPlaylist } from '../src/integration/api-content.js';

const daily = JSON.parse(readFileSync(new URL('./fixtures/api-daily-playlist.json', import.meta.url), 'utf8'));
const map = toMenuPlaylist(daily).maps[1];

test('only valid HTTPS song videos follow their individual playlist entries', () => {
  const url = 'https://media.example.org/cut.mp4?version=2';
  const values = [url, undefined, null, 'http://example.org/cut', '/cut', 'https://bad:port/cut', {}];
  const playlist = toMenuPlaylist({ songs: values.map(video => ({ ...daily.songs[0], video })) });
  assert.deepEqual(playlist.maps.map(song => song.video), values.map(value => value === url ? url : undefined));
});

test('Library keeps the public HTTPS opener without replacing song artwork', () => {
  const cover = 'https://cdn.beatsaver.com/opener.jpg';
  const playlist = toMenuPlaylist({ ...daily, cover });
  assert.equal(playlist.cover, cover);
  assert.equal(playlist.maps[0].cover, null);
  for (const value of [undefined, null, '', 'http://example.org/opener.jpg']) {
    assert.equal(toMenuPlaylist({ ...daily, cover: value }).cover, null);
  }
});
const upload = { ...map, id: 'upload:unit', provider: 'upload', mapId: 'unit' };
const youtube = { ...map, id: 'youtube:unit', provider: 'youtube', mapId: 'unit' };
const signedAudioUrl = 'https://aerobeat-charts.example/unit-final.ogg?signature=test';
const selectedRecipe = (lane = '90', mode = 'flow', knees = true) => ({ musicalVariants: { profile: 'selected-v1', mode, lane, knees } });
// Metadata echoes the digest of the actual synthetic response, not an invented hash.
const finalIdentity = (recipe, bundle) => ({ state: 'done', chartKey: `exact-chart-${recipe.musicalVariants.mode}-${recipe.musicalVariants.lane}-${recipe.musicalVariants.knees}`, packageSha256: sha256(new TextEncoder().encode(JSON.stringify(bundle))), selectedMusicalProfile: recipe.musicalVariants });
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };
const turn = () => new Promise(resolve => setImmediate(resolve));
const noFallback = () => assert.fail('no device conversion or ordinary fallback');
test('stored BeatSaver preparation isolates levels and fetches only the exact package and original ZIP', async () => {
  const keys = new Set([apiSongPreparationKey(map)]);
  for (const [level, difficulty] of [[1, 'Easy'], [2, 'Normal'], [3, 'Hard'], [4, 'Expert'], [5, 'ExpertPlus']]) {
    const fixture = await sourceAudioFixture();
    const { bundle, audio } = fixture;
    const source = { provider: 'beatsaver', sourceId: map.mapId, difficulty, sourceVersionHash: bundle.audioManifest.source.sourceVersionHash };
    Object.assign(bundle, { chartOrigin: 'beatsaver', chartFallback: false, packages: [{ difficulty, package: { source } }] });
    const { fetch, calls } = sourceTransport(fixture);
    const game = { prepareConvertedSong(actual, bytes) {
      assert.deepEqual(actual, bundle);
      assert.deepEqual(bytes, audio);
      return { packageId: difficulty };
    } };
    const content = createApiContent({ game, fetch, signedIn: () => true, getToken: () => 'unit-token', pick: noFallback, say: noFallback });
    keys.add(content.preparationKey(map, null, level));
    const result = await content.prepare(map, 'playlist', { beatsaverDifficulty: level });
    assert.equal(result.packageId, difficulty);
    assert.deepEqual(calls.map(c => c.method), ['GET', 'GET']);
    assert.equal(calls[0].url.pathname + calls[0].url.search, `/v1/maps/beatsaver/${map.mapId}/package?charts=beatsaver&difficulty=${level}`);
    assert.equal(calls[1].url.href, sourceDownloadUrl);
  }
  assert.equal(keys.size, 6);
});

test('stored BeatSaver never picks, generates, accepts fallback or consumes a cached ordinary response', async () => {
  const fixture = await sourceAudioFixture();
  const ports = { beatsaverDifficulty: 4, pick: noFallback, importConverted: noFallback, importPackages: null };
  const { api, calls } = sourceTransport(fixture);
  for (const beatsaverDifficulty of [null, 0, 6, 2.5, '4']) {
    await assert.rejects(prepareApiSong(api, map, { ...ports, beatsaverDifficulty }, noFallback), /Invalid stored/);
  }
  await assert.rejects(prepareApiSong(api, upload, ports, noFallback), /Invalid stored/);
  await assert.rejects(prepareApiSong(api, map, { ...ports, recipe: selectedRecipe() }, noFallback), /Invalid stored/);
  assert.equal(calls.length, 0);
  const source = { provider: 'beatsaver', sourceId: map.mapId, difficulty: 'Expert', sourceVersionHash: fixture.bundle.audioManifest.source.sourceVersionHash };
  const entry = { difficulty: 'Expert', package: { source } };
  const exact = { ...fixture.bundle, chartOrigin: 'beatsaver', chartFallback: false, packages: [entry] };
  for (const body of [null, fixture.bundle, { ...exact, chartFallback: true }, { ...exact, packages: [entry, entry] },
    { ...exact, packages: [{ ...entry, difficulty: 'Hard' }] }, { ...exact, packages: [{ ...entry, package: { source: { ...source, sourceId: 'wrong' } } }] }]) {
    const transport = sourceTransport(fixture, { override: () => body ? Response.json(body) : Response.json({ message: 'missing' }, { status: 404 }) });
    await assert.rejects(prepareApiSong(transport.api, map, ports, noFallback), /missing|Stored BeatSaver/);
    assert.deepEqual(transport.calls.map(c => c.method), ['GET']);
  }
  const result = await buildSongPackages(api, map, { ...ports, packageResponse: { status: 200, body: exact } });
  assert.equal(result.ok, false);
  assert.equal(calls.length, 1);
});

for (const recipe of [selectedRecipe('360', 'mixed', false), null]) test(`signed-in BeatSaver ${recipe ? 'selected package GET and its retry keep' : 'baseline package GET and its retry omit'} the bearer`, async () => {
  const fixture = await sourceAudioFixture();
  let packageReads = 0;
  const transport = sourceTransport(fixture, { recipe, override: async (input) => {
    if (new URL(input).pathname.endsWith('/package') && ++packageReads === 1) return Response.json({ retryable: true }, { status: 503 });
  } });
  await prepareApiSong(transport.api, map, { recipe, importPackages: null, decode: noFallback, encodeVorbis: noFallback,
    importConverted: async bundle => ({ collectionId: 'source-family', packageId: bundle.packages[0].packageId }) }, noFallback);
  const api = transport.calls.filter(call => call.url.hostname !== new URL(sourceDownloadUrl).hostname);
  const packages = api.filter(call => call.url.pathname.endsWith('/package'));
  assert.equal(packages.length, 2, 'first read and transient retry');
  // The service answers 403 forbidden_tier to a selected read without a bearer.
  assert.deepEqual(packages.map(call => call.auth), recipe ? ['Bearer unit-token', 'Bearer unit-token'] : [null, null]);
  const others = api.filter(call => !call.url.pathname.endsWith('/package'));
  if (recipe) {
    assert.ok(others.some(call => call.method === 'POST'), 'pick submitted');
    assert.ok(others.some(call => call.method === 'GET'), 'metadata read');
  }
  assert.ok(others.every(call => call.auth === 'Bearer unit-token'), 'every other API call keeps the bearer');
});

test('selected BeatSaver reuses exact package text only behind fresh authorization and matching digest', async t => {
  const entries = new Map(), previous = globalThis.caches;
  t.after(() => { if (previous === undefined) delete globalThis.caches; else globalThis.caches = previous; });
  globalThis.caches = { open: async () => ({
    match: async key => entries.get(key)?.clone(), put: async (key, value) => entries.set(key, value),
    keys: async () => [...entries.keys()].map(url => ({ url }))
  }) };
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe('360', 'mixed', false);
  let denied = false;
  const run = async digest => {
    const transport = sourceTransport(fixture, { recipe, override: async (input, options) => {
      if (denied && !options.method && new URL(input).pathname.endsWith('/' + map.mapId)) return Response.json({}, { status: 403 });
    } });
    transport.final.packageSha256 = digest;
    await prepareApiSong(transport.api, map, { recipe, importConverted: async (bundle, audio, source, options) => {
      assert.equal(options.encodedFamilyJson, JSON.stringify(fixture.bundle));
      return { collectionId: 'selected', packageId: bundle.packages[0].packageId };
    } }, noFallback);
    assert.equal(transport.calls.filter(c => c.method === 'POST').length, 1);
    return transport.calls.filter(c => c.url.pathname.endsWith('/package')).length;
  };
  assert.equal(await run('first'), 1);
  assert.equal(await run('first'), 0);
  denied = true;
  await assert.rejects(run('first'));
  denied = false;
  assert.equal(await run('changed'), 1);
});

test('stored BeatSaver package omits the bearer; private packages keep it', async () => {
  const fixture = await sourceAudioFixture(), transport = sourceTransport(fixture, { override: async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith('/package')) {
      assert.equal(url.searchParams.get('charts'), 'beatsaver');
      return Response.json(fixture.bundle);
    }
  } });
  // The ordinary fixture body fails the stored-chart check after the read; only the request matters here.
  await assert.rejects(prepareApiSong(transport.api, map, { beatsaverDifficulty: 4, importPackages: null, decode: noFallback, encodeVorbis: noFallback,
    importConverted: noFallback }, noFallback), /Stored BeatSaver/);
  assert.deepEqual(transport.calls.filter(call => call.url.pathname.endsWith('/package')).map(call => call.auth), [null]);
  // Private providers' packages are owner-scoped and keep the bearer.
  const privateCalls = [], priv = await privateFixture();
  await prepareApiSong(createApiClient({ getToken: () => 'private-token', fetch: async (input, options = {}) => {
    const url = new URL(input); privateCalls.push([url.pathname, new Headers(options.headers).get('authorization')]);
    if (String(input) === signedAudioUrl) return new Response(priv.audio);
    return Response.json(url.pathname.endsWith('/package') ? priv.bundle : { url: signedAudioUrl });
  } }), upload, { importPackages: null, decode: noFallback, encodeVorbis: noFallback,
    importConverted: async () => ({ collectionId: 'private', packageId: 'private' }) }, noFallback);
  assert.deepEqual(privateCalls.find(([path]) => path.endsWith('/package')), [`/v1/maps/upload/${upload.mapId}/package`, 'Bearer private-token']);
});

async function privateFixture(provider = 'upload') {
  const fixture = await serverFinalFixture();
  fixture.bundle.audioManifest.source.provider = provider;
  fixture.bundle.audioManifest.source.mapId = 'unit';
  return fixture;
}

/** Inject only provider transport bytes: no replacement of production vendor/hash/SDK validation. */
function sourceTransport(fixture, { recipe = null, override, token = 'unit-token', signal } = {}) {
  const calls = [];
  const final = recipe && finalIdentity(recipe, fixture.bundle);
  const fetch = async (input, options = {}) => {
    const url = new URL(input), auth = new Headers(options.headers).get('authorization');
    calls.push({ url, auth, method: options.method ?? 'GET', body: options.body });
    if (signal && String(input) !== sourceDownloadUrl) assert.equal(options.signal, signal);
    if (signal && String(input) === sourceDownloadUrl) assert.equal(options.signal?.aborted, signal.aborted, 'vendor composes cancellation with its normal transport timeout');
    assert.ok(!url.pathname.endsWith('/audio'), 'BeatSaver never requests an AeroBeat audio proxy or signed audio URL');
    // Baseline BeatSaver packages are shared/CDN-cacheable: no athlete bearer.
    // Selected (Premium) variant packages are tier-gated and keep it.
    if (String(input) === sourceDownloadUrl || (!recipe && url.pathname.endsWith('/package'))) assert.equal(auth, null);
    else assert.equal(auth, token ? `Bearer ${token}` : null);
    const response = await override?.(input, options, calls);
    if (response) return response;
    const provider = providerZipResponse(input, options, fixture.archive);
    if (provider) return provider;
    if (options.method === 'POST') {
      assert.deepEqual(JSON.parse(options.body), { provider: map.provider, mapId: map.mapId, via: 'playlist', recipe });
      return Response.json(final);
    }
    assert.equal(url.searchParams.get('musicalVariants'), recipe ? JSON.stringify(recipe.musicalVariants) : null);
    return Response.json(url.pathname.endsWith('/package') ? fixture.bundle : final);
  };
  return { calls, final, fetch, api: createApiClient({ fetch, getToken: () => token, signedIn: () => !!token }) };
}

for (const recipe of [null, selectedRecipe('360', 'mixed', false)]) test(`BeatSaver ${recipe ? 'selected' : 'ordinary'} acquires exact verified source ZIP through injected credential-free fetch`, async () => {
  const fixture = await sourceAudioFixture(), controller = new AbortController(), events = [];
  // Nonzero authoritative edits must reach native preparation without a codec call.
  fixture.bundle.audioManifest.edits = { leadSeconds: 0.5, gainDb: 3.2 };
  const transport = sourceTransport(fixture, { recipe, signal: controller.signal });
  let imports = 0;
  const result = await prepareApiSong(transport.api, map, { recipe, signal: controller.signal, importPackages: null,
    onProgress: event => events.push(event), decode: noFallback, encodeVorbis: noFallback,
    importConverted: async (bundle, audio) => {
      imports++; assert.deepEqual(bundle, fixture.bundle); assert.deepEqual(audio, fixture.audio);
      assert.deepEqual(bundle.audioManifest.edits, { leadSeconds: 0.5, gainDb: 3.2 });
      assert.equal(sha256(audio), bundle.audioManifest.verify.sha256, 'original digest, never a rendered replacement');
      return { collectionId: 'source-family', packageId: bundle.packages[0].packageId };
    }
  }, noFallback);
  assert.equal(imports, 1); assert.equal(result.packageId, fixture.bundle.packages[0].packageId);
  assert.equal(transport.calls.filter(call => String(call.url) === sourceDownloadUrl).length, 1);
  assert.equal(transport.calls.filter(call => call.url.pathname.endsWith('/package')).length, 1);
  assert.ok(events.every(event => Object.isFrozen(event) && !('percent' in event)));
  assert.ok(events.some(event => event.loadedBytes === fixture.archive.length), 'real ZIP download bytes, not invented final-audio length');
  if (recipe) assert.equal(result.chartKey, transport.final.chartKey);
});

for (const entry of ['Audio/Song.egg', 'Song.egg']) test(`Info-declared ${entry.includes('/') ? 'full entry' : 'legacy basename'} resolves original audio, not the decoy Ogg`, async () => {
  const fixture = await sourceAudioFixture(); fixture.bundle.audioManifest.source.entry = entry;
  fixture.bundle.audioManifest.edits = { leadSeconds: 0.375, gainDb: -2.75 };
  const { api } = sourceTransport(fixture);
  const built = await buildSongPackages(api, map, { importPackages: null, decode: noFallback, encodeVorbis: noFallback });
  assert.equal(built.ok, true);
  const batches = [];
  await persistPackages({ putCollection: async batch => { batches.push(batch); } }, built.packages, { sourceProvider: 'beatsaver', sourceId: map.mapId });
  assert.equal(batches[0].assets[0].contentHash, `sha256:${sha256(fixture.audio)}`);
});

for (const failure of ['missing-archive', 'wrong-archive', 'missing-audio', 'wrong-audio', 'missing-entry', 'wrong-entry', 'wrong-basename', 'missing-version', 'wrong-version', 'missing-url', 'proxy-url', 'server-delivered', 'missing-server-delivered']) test(`BeatSaver rejects ${failure} before import without audio proxy/fallback`, async () => {
  const fixture = await sourceAudioFixture(), source = fixture.bundle.audioManifest.source;
  if (failure === 'missing-archive') delete source.archiveSha256;
  if (failure === 'wrong-archive') source.archiveSha256 = '0'.repeat(64);
  if (failure === 'missing-audio') delete fixture.bundle.audioManifest.verify.sha256;
  if (failure === 'wrong-audio') fixture.bundle.audioManifest.verify.sha256 = '0'.repeat(64);
  if (failure === 'missing-entry') delete source.entry;
  if (failure === 'wrong-entry') source.entry = 'decoy.ogg';
  if (failure === 'wrong-basename') source.entry = 'other/Song.egg';
  if (failure === 'missing-version') delete source.sourceVersionHash;
  if (failure === 'wrong-version') source.sourceVersionHash = '0'.repeat(40);
  if (failure === 'missing-url') delete source.sourceDownloadUrl;
  if (failure === 'proxy-url') source.sourceDownloadUrl = 'https://api.aerobeat-workouts.com/v1/maps/beatsaver/2144/audio';
  if (failure === 'server-delivered') source.serverDelivered = true;
  if (failure === 'missing-server-delivered') delete source.serverDelivered;
  const { api, calls } = sourceTransport(fixture);
  await assert.rejects(prepareApiSong(api, map, { importPackages: null, importConverted: noFallback, decode: noFallback, encodeVorbis: noFallback }, noFallback), /archive|SHA256|sha256|entry|version|source|BeatSaver|serverDelivered|verify/i);
  assert.ok(calls.every(call => !call.url.pathname.endsWith('/audio')));
});

test('generated playback accepts Lawless-only audio while ordinary chart import stays strict (21910)', async () => {
  const fixture = await sourceAudioFixture();
  const entries = unzipSync(fixture.archive);
  const info = JSON.parse(new TextDecoder().decode(entries['Info.dat']));
  info._version = '2.0.0';
  const [set] = info._difficultyBeatmapSets;
  set._beatmapCharacteristicName = 'Lawless';
  set._difficultyBeatmaps[0]._beatmapFilename = 'ExpertLawless.dat';
  entries['ExpertLawless.dat'] = entries['Maps/Expert.dat'];
  delete entries['Maps/Expert.dat'];
  entries['Info.dat'] = new TextEncoder().encode(JSON.stringify(info));
  fixture.archive = zipSync(entries, { level: 0 });
  const source = fixture.bundle.audioManifest.source;
  source.archiveSha256 = sha256(fixture.archive);
  source.sourceVersionHash = createHash('sha1').update(entries['Info.dat']).update(entries['ExpertLawless.dat']).digest('hex');
  await assert.rejects(new AeroBeatSaverVendorService().importLocalArchive(fixture.archive), /no supported Standard difficulties/);
  const { api, calls } = sourceTransport(fixture);
  const built = await buildSongPackages(api, map, { importPackages: null, decode: noFallback, encodeVorbis: noFallback });
  assert.equal(built.ok, true);
  assert.equal(calls.filter(call => String(call.url) === sourceDownloadUrl).length, 1);
});

for (const failure of ['malformed-zip', 'missing-info-audio', 'changed-info-audio']) test(`actual provider ${failure} is rejected after archive digest verification`, async () => {
  const fixture = await sourceAudioFixture();
  if (failure === 'malformed-zip') fixture.archive = Uint8Array.of(80, 75, 3, 4);
  else {
    const entries = unzipSync(fixture.archive);
    if (failure === 'missing-info-audio') delete entries['Audio/Song.egg'];
    else entries['Audio/Song.egg'][100] ^= 1;
    fixture.archive = zipSync(entries, { level: 0 });
  }
  // Correct archive digest ensures this reaches actual vendor import/audio verification.
  fixture.bundle.audioManifest.source.archiveSha256 = sha256(fixture.archive);
  const { api, calls } = sourceTransport(fixture);
  await assert.rejects(prepareApiSong(api, map, { importPackages: null, importConverted: noFallback, decode: noFallback }, noFallback), error => error.code !== 'ERR_ASSERTION');
  assert.equal(calls.filter(call => String(call.url) === sourceDownloadUrl).length, 1);
});

for (const status of [401, 403, 410]) test(`provider ZIP ${status} remains fatal, with no sign-in, bearer, retry generation or API audio fallback`, async () => {
  const fixture = await sourceAudioFixture();
  const { api, calls } = sourceTransport(fixture, { override: input => String(input) === sourceDownloadUrl ? new Response(null, { status }) : null });
  await assert.rejects(prepareApiSong(api, map, { importPackages: null, importConverted: noFallback }, noFallback), error => error.code !== 'ERR_ASSERTION' && error.signInRequired !== true);
  assert.equal(calls.filter(call => String(call.url) === sourceDownloadUrl).length, 1);
  assert.ok(calls.every(call => call.method === 'GET'));
});

for (const phase of ['archive', 'import']) test(`cancelled source ${phase} rejects promptly and cannot publish a late success`, { timeout: 3000 }, async () => {
  const fixture = await sourceAudioFixture(), controller = new AbortController(), reason = new Error(`${phase} deadline`);
  const entered = deferred(), late = deferred(); let imports = 0;
  const { api } = sourceTransport(fixture, { signal: controller.signal, override: async input => {
    if (phase === 'archive' && String(input) === sourceDownloadUrl) { entered.resolve(); await late.promise; return new Response(fixture.archive); }
  } });
  const pending = prepareApiSong(api, map, { signal: controller.signal, importPackages: null,
    importConverted: async () => { imports++; entered.resolve(); return late.promise; }
  }, noFallback);
  await entered.promise; controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  late.resolve({ collectionId: 'late', packageId: 'late' }); await turn();
  assert.equal(imports, phase === 'archive' ? 0 : 1);
});

for (const outcome of ['recover', 'exhaust', 'cancel']) test(`retryable package 503: ${outcome}`, async () => {
  const fixture = await sourceAudioFixture(), controller = new AbortController();
  const reads = []; let imports = 0;
  const { api, calls } = sourceTransport(fixture, { token: null, override: input => {
    if (!new URL(input).pathname.endsWith('/package')) return;
    reads.push(String(input));
    if (outcome === 'recover' && reads.length === 2) return;
    if (outcome === 'cancel') setTimeout(() => controller.abort(), 20);
    return Response.json({ retryable: true, message: 'availability timeout' }, { status: 503 });
  } });
  const pending = prepareApiSong(api, map, { signal: controller.signal, importPackages: null,
    importConverted: async () => { imports++; return { collectionId: 'c', packageId: 'p' }; } }, noFallback);
  if (outcome === 'recover') assert.equal((await pending).packageId, 'p');
  else await assert.rejects(pending, outcome === 'cancel' ? { name: 'AbortError' } : /availability timeout/);
  assert.equal(reads.length, outcome === 'cancel' ? 1 : 2);
  assert.equal(new Set(reads).size, 1);
  assert.equal(imports, Number(outcome === 'recover'));
  assert.ok(calls.every(call => call.method === 'GET'));
});

for (const status of [401, 403, 410, 422, 500, 503]) test(`package denial ${status} never acquires speculative BeatSaver audio`, async () => {
  const fixture = await sourceAudioFixture();
  const { api, calls } = sourceTransport(fixture, { override: () => Response.json({ code: `code_${status}` }, { status }) });
  await assert.rejects(prepareApiSong(api, map, { importPackages: noFallback }, noFallback), {
    message: new RegExp(`code_${status}`), signInRequired: status === 401,
  });
  assert.equal(calls.length, 1); assert.equal(calls[0].method, 'GET');
});

test('missing import capability rejects before any provider/API request; legacy signed-in picks remain nonfatal', async () => {
  const picks = [], api = createApiClient({ fetch: async (_input, options) => { picks.push(JSON.parse(options.body)); throw new Error('nonfatal quota'); }, getToken: () => 'unit', signedIn: () => true });
  await assert.rejects(prepareApiSong(api, map, { importPackages: null, pick: noFallback }, noFallback, 'daily'), /cannot import API charts/);
  await turn();
  assert.deepEqual(picks, [{ provider: map.provider, mapId: map.mapId, via: 'daily' }]);
  await assert.rejects(prepareApiSong(createApiClient({ fetch: noFallback }), map, { importPackages: null, pick: noFallback }, noFallback), /cannot import API charts/);
});

test('signed-in ordinary cache miss reuses initial pick response and exact Location without a second POST', async () => {
  const fixture = await sourceAudioFixture(); let reads = 0, posts = 0;
  const location = '/v1/requests/first-submission';
  const { api, calls } = sourceTransport(fixture, { override: (input, options) => {
    const path = new URL(input).pathname;
    if (path.endsWith('/package') && ++reads === 1) return Response.json({ code: 'provider_not_found' }, { status: 404 });
    if (options.method === 'POST') { posts++; return Response.json({ state: 'queued' }, { status: 202, headers: { location: posts === 1 ? location : '/v1/requests/duplicate-submission' } }); }
    if (path.startsWith('/v1/requests/')) return Response.json({ state: 'done', chartKey: 'final-key', packageSha256: sha256(new TextEncoder().encode(JSON.stringify(fixture.bundle))) });
  } });
  const result = await prepareApiSong(api, map, { pick: (song, via, signal) => api.submitPick({ ...song, via }, signal), importPackages: null,
    importConverted: async () => ({ collectionId: 'c', packageId: 'p' }) }, () => {});
  assert.equal(posts, 1, 'initial signed-in pick must not be repeated on package404');
  assert.deepEqual(calls.filter(call => call.url.pathname.startsWith('/v1/requests/')).map(call => call.url.pathname), [location]);
  assert.equal(result.chartKey, 'final-key');
});

test('signed-in cached ordinary pick cannot enqueue replacement generation or invoke header-dropping callback', async () => {
  const fixture = await sourceAudioFixture(); let posts = 0;
  const { api, calls } = sourceTransport(fixture, { override: (_input, options) => {
    if (options.method === 'POST') { posts++; return Response.json({ state: 'done', chartKey: 'cached', packageSha256: 'cached-digest' }); }
  } });
  await prepareApiSong(api, map, { pick: noFallback, importPackages: null, importConverted: async () => ({ collectionId: 'c', packageId: 'p' }) }, noFallback);
  assert.equal(posts, 1, 'existing cached pick activity only; no cache-miss submission');
  assert.ok(calls.every(call => !call.url.pathname.startsWith('/v1/requests/')));
});

for (const failure of ['network', 'denied', 'missing-location']) test(`signed-in ordinary initial ${failure} never resubmits on404`, async () => {
  let posts = 0;
  const api = createApiClient({ signedIn: () => true, fetch: async (_input, options = {}) => {
    if (options.method !== 'POST') return Response.json({ code: 'provider_not_found' }, { status: 404 });
    posts++;
    if (failure === 'network') throw new Error('initial network failure');
    return Response.json(failure === 'denied' ? { code: 'initial denied' } : { state: 'queued' }, { status: failure === 'denied' ? 403 : 202 });
  } });
  await assert.rejects(prepareApiSong(api, map, { pick: noFallback, importPackages: noFallback }, () => {}), failure === 'network' ? /initial network failure/ : failure === 'denied' ? /initial denied/ : /Location unavailable/);
  assert.equal(posts, 1);
});

test('signed-in ordinary120s caller deadline detaches and resume GETs the first Location only', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const fixture = await sourceAudioFixture(), controller = new AbortController();
  const location = '/v1/requests/first-detached-job'; let posts = 0, ready = false, job;
  const reason = new DOMException('120s deadline', 'AbortError');
  const { api, calls } = sourceTransport(fixture, { override: (input, options) => {
    const path = new URL(input).pathname;
    if (options.method === 'POST') { posts++; return Response.json({ state: 'queued' }, { status: 202, headers: { location } }); }
    if (path === location) return Response.json(ready ? { state: 'done', chartKey: 'resumed-key', packageSha256: 'service-digest' } : { state: 'leased' });
    if (!ready && path.endsWith('/package')) return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  const ports = { pick: noFallback, importPackages: null, importConverted: async () => ({ collectionId: 'c', packageId: 'p' }) };
  try {
    const pending = prepareApiSong(api, map, { ...ports, signal: controller.signal, onProgress: event => { if (event.job) job = event.job; } }, () => {});
    const checked = assert.rejects(pending, error => error === reason);
    setTimeout(() => controller.abort(reason), 120000);
    for (let i = 0; i < 120; i++) { await turn(); t.mock.timers.tick(1000); }
    await checked;
    assert.equal(job.location, location); assert.equal(job.selector, null); assert.equal(posts, 1);
    const before = calls.length; ready = true;
    const result = await prepareApiSong(api, map, { ...ports, resumeJob: job }, noFallback);
    assert.equal(result.chartKey, 'resumed-key'); assert.equal(posts, 1);
    assert.equal(calls[before].url.pathname, location); assert.equal(calls[before].method, 'GET');
    assert.ok(calls.filter(call => call.url.pathname.startsWith('/v1/requests/')).every(call => call.url.pathname === location && call.method === 'GET'));
  } finally { t.mock.timers.reset(); }
});

for (const cached of [true, false]) test(`speculative Preview ordinary ${cached ? 'cached warm import' : 'cache miss'} is GET-only`, async () => {
  const fixture = await sourceAudioFixture(); let posts = 0, imports = 0;
  const { api, calls } = sourceTransport(fixture, { override: (_input, options) => {
    if (options.method === 'POST') { posts++; return Response.json({ code: 'Preview must not submit' }, { status: 403 }); }
    if (!cached) return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  const pending = prepareApiSong(api, map, { readOnly: true, pick: noFallback, importPackages: null,
    importConverted: async () => { imports++; return { collectionId: 'warm', packageId: 'warm' }; } }, () => {});
  if (cached) assert.equal((await pending).collectionId, 'warm');
  else await assert.rejects(pending, /provider_not_found/);
  assert.equal(posts, 0); assert.equal(imports, cached ? 1 : 0);
  assert.ok(calls.every(call => call.method === 'GET'));
});

test('speculative selected Preview never submits generation', async () => {
  let posts = 0;
  const api = createApiClient({ signedIn: () => true, fetch: async (_input, options = {}) => {
    if (options.method === 'POST') posts++;
    return Response.json({ code: 'not cached' }, { status: 404 });
  } });
  await assert.rejects(prepareApiSong(api, map, { readOnly: true, recipe: selectedRecipe(), pick: noFallback, importPackages: noFallback }, () => {}));
  assert.equal(posts, 0);
});

// vr-start: a VR athlete's Preview defaults to Mixed/360. Without this, Start
// rebuilt song 1 from scratch inside VR (pick, package, ZIP, import, family).
test('speculative selected Preview warms an already generated chart GET-only', async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe('360', 'mixed', false); let imports = 0;
  const transport = sourceTransport(fixture, { recipe, override: (input, options) => {
    if (options.method === 'POST') assert.fail('Preview must not submit');
    const url = new URL(input);
    if (url.pathname === `/v1/maps/beatsaver/${map.mapId}`) return Response.json({ cache: 'hit', ...finalIdentity(recipe, fixture.bundle) });
  } });
  const result = await prepareApiSong(transport.api, map, { readOnly: true, recipe, pick: noFallback, importPackages: null, decode: noFallback, encodeVorbis: noFallback,
    importConverted: async (bundle, audio) => { imports++; assert.deepEqual(bundle, fixture.bundle); assert.deepEqual(audio, fixture.audio); return { collectionId: 'warm', packageId: bundle.packages[0].packageId }; } }, noFallback);
  assert.equal(imports, 1); assert.equal(result.chartKey, transport.final.chartKey);
  assert.ok(transport.calls.every(call => call.method === 'GET'));
});

for (const outcome of ['miss', 'denied', 'guest', 'profile']) test(`speculative selected Preview ${outcome} waits for Workout without POST or import`, async () => {
  const recipe = selectedRecipe('360', 'mixed', false); const calls = [];
  const api = createApiClient({ signedIn: () => outcome !== 'guest', getToken: () => 'unit-token', fetch: async (input, options = {}) => {
    calls.push({ url: new URL(input), method: options.method ?? 'GET' });
    if (outcome === 'miss') return Response.json({ cache: 'miss' }, { status: 404 });
    if (outcome === 'denied') return Response.json({ code: 'forbidden_tier' }, { status: 403 });
    return Response.json({ cache: 'hit', chartKey: 'k', packageSha256: 'd', selectedMusicalProfile: { ...recipe.musicalVariants, lane: '90' } });
  } });
  await assert.rejects(prepareApiSong(api, map, { readOnly: true, recipe, pick: noFallback, importPackages: noFallback, importConverted: noFallback }, () => {}),
    outcome === 'profile' ? /profile mismatch/ : /waits for Workout/);
  assert.ok(calls.every(call => call.method === 'GET' && !call.url.pathname.endsWith('/package')));
  assert.equal(calls.length, outcome === 'guest' ? 0 : 1);
});

for (const cached of [true, false]) test(`actual app Preview caller refresh/difficulty is GET-only, then ${cached ? 'reuses warm family' : 'Workout submits once'}`, async () => {
  const fixture = await sourceAudioFixture(); let posts = 0, imports = 0, ready = cached;
  const location = '/v1/requests/actual-workout-only';
  const transport = sourceTransport(fixture, { override: (input, options) => {
    const path = new URL(input).pathname;
    if (options.method === 'POST') { posts++; return Response.json({ state: 'queued' }, { status: 202, headers: { location } }); }
    if (path === location) { ready = true; return Response.json({ state: 'done', chartKey: 'workout-key', packageSha256: 'service-digest' }); }
    if (!ready && path.endsWith('/package')) return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  const content = createApiContent({ fetch: transport.fetch, getToken: () => 'unit-token', signedIn: () => true, pick: noFallback, say() {},
    game: { prepareConvertedSong: async () => { imports++; return { collectionId: 'warm', packageId: 'warm' }; } } });
  // Execute the real app callback, not a duplicate forwarding implementation.
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const start = app.indexOf('async function prepareWorkoutSong(');
  const callback = app.slice(start, app.indexOf('\n}', start) + 2);
  const prepare = new Function('songChartChoice', 'apiContent', 'selectedApiRecipe', 'menu', `return (${callback});`)(songChartChoice, content, () => null, null);
  let completed = deferred();
  const owner = createNextSongPreparation(async (...args) => { try { return await prepare(...args); } finally { completed.resolve(); } });
  let preview;
  for (const difficulty of [1, 4]) {
    owner.clear(); completed = deferred(); preview = { recipe: {}, settings: { difficulty } };
    owner.start(preview, map, 'playlist'); await completed.promise; await turn();
    assert.equal(posts, 0, 'neither Preview entry nor difficulty refresh may submit');
  }
  const beforeImports = imports;
  preview.purpose = 'play'; // Same promotion as startRun, after real Workout admission.
  const result = await owner.take(preview, map, 'playlist');
  assert.equal(result.collectionId, 'warm'); assert.equal(posts, cached ? 0 : 1);
  assert.equal(imports, cached ? beforeImports : 1, 'cached warm family stays reusable without repeated preparation');
  assert.deepEqual(transport.calls.filter(call => call.url.pathname.startsWith('/v1/requests/')).map(call => [call.method, call.url.pathname]), cached ? [] : [['GET', location]]);
  owner.clear();
});

test('ordinary guest cache miss polls actual Location then acquires one verified provider ZIP', async () => {
  const fixture = await sourceAudioFixture(); let packageReads = 0, picks = 0, polls = 0;
  const notes = [], events = [];
  const { api, calls } = sourceTransport(fixture, { token: null, override: (input, options) => {
    const path = new URL(input).pathname;
    if (path.endsWith('/package') && ++packageReads === 1) return Response.json({ code: 'provider_not_found' }, { status: 404 });
    if (options.method === 'POST') { picks++; assert.deepEqual(JSON.parse(options.body), { provider: map.provider, mapId: map.mapId, via: 'daily' }); return Response.json({ state: 'queued', jobId: 'not-location' }, { status: 202, headers: { location: '/v1/requests/actual-job' } }); }
    if (path.startsWith('/v1/requests/')) { polls++; assert.equal(path, '/v1/requests/actual-job'); return Response.json({ state: 'done', chartKey: 'final-key', packageSha256: 'service-digest' }); }
  } });
  const result = await prepareApiSong(api, map, { importPackages: null, onProgress: value => events.push(value), importConverted: async () => ({ collectionId: 'c', packageId: 'p' }) }, note => notes.push(note), 'daily');
  assert.equal(result.chartKey, 'final-key'); assert.equal(packageReads, 2); assert.equal(picks, 1); assert.equal(polls, 1);
  assert.equal(calls.filter(call => String(call.url) === sourceDownloadUrl).length, 1);
  assert.deepEqual(notes, [], 'normal preparation reports its existing progress without an extra athlete phase toast');
  assert.ok(events.some(event => event.phase === 'job' && event.state === 'queued'));
});

for (const failure of ['denied', 'failed', 'missing-location', 'missing-identity', 'still-missing']) test(`ordinary server ${failure} never invokes local conversion`, async () => {
  const api = createApiClient({ fetch: async (_input, options = {}) => {
    if (options.method !== 'POST') return Response.json({ code: 'provider_not_found' }, { status: 404 });
    if (failure === 'denied') return Response.json({ code: 'unauthenticated' }, { status: 401 });
    if (failure === 'failed') return Response.json({ state: 'failed', error: { message: 'unit generation failed' } });
    if (failure === 'missing-location') return Response.json({ state: 'queued' }, { status: 202 });
    return Response.json({ state: 'done', chartKey: 'key', ...(failure === 'missing-identity' ? {} : { packageSha256: 'digest' }) });
  } });
  await assert.rejects(prepareApiSong(api, map, { importPackages: noFallback }, () => {}), failure === 'denied' ? { message: /unauthenticated/, signInRequired: true } : failure === 'failed' ? /unit generation failed/ : failure === 'missing-location' ? /Location unavailable/ : failure === 'missing-identity' ? /identity unavailable/ : /provider_not_found/);
});

test('ordinary queued cancellation issues only package plus required pick, not speculative signing', async () => {
  const controller = new AbortController(), calls = [], reason = new DOMException('unit stop', 'AbortError');
  const api = createApiClient({ fetch: async (input, options = {}) => {
    calls.push(new URL(input).pathname);
    return options.method === 'POST' ? Response.json({ state: 'queued' }, { status: 202, headers: { location: '/v1/requests/unit-job' } }) : Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  await assert.rejects(prepareApiSong(api, map, { signal: controller.signal, importPackages: noFallback, onProgress: event => { if (event.phase === 'job') controller.abort(reason); } }, () => {}), error => error === reason);
  assert.deepEqual(calls, ['/v1/maps/beatsaver/2144/package', '/v1/picks']);
});

// o68eh: a queued or leased job is healthy however long it takes.
/** Fake clock: poll delays, the loading budget and performance.now() move together. */
function fakeClock(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clock = { now: 0, async run(seconds) { for (let i = 0; i < seconds; i++) { await turn(); clock.now += 1000; t.mock.timers.tick(1000); } await turn(); } };
  t.mock.method(performance, 'now', () => clock.now);
  return clock;
}
const jobLocation = '/v1/requests/unit-job';
/** A signed-in cache miss whose job answers come from `poll(seconds)`. */
function jobApi(clock, poll) {
  const calls = [];
  const api = createApiClient({ signedIn: () => true, getToken: () => 'unit', fetch: async (input, options = {}) => {
    const path = new URL(input).pathname, method = options.method ?? 'GET';
    if (path === jobLocation) calls.push({ method, at: clock.now / 1000 });
    else calls.push({ method, path });
    if (method === 'POST') return Response.json({ state: 'queued' }, { status: 202, headers: { location: jobLocation } });
    if (path === jobLocation) return poll(clock.now / 1000);
    return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  return { api, calls, posts: () => calls.filter(call => call.method === 'POST').length, polls: () => calls.filter(call => call.at !== undefined) };
}

test('a 10-minute queued then leased job completes with one POST at a 1s then 5s cadence', async t => {
  const clock = fakeClock(t), fixture = await sourceAudioFixture();
  let posts = 0, done = false; const polls = [], states = [];
  const { api } = sourceTransport(fixture, { override: (input, options) => {
    const path = new URL(input).pathname;
    if (options.method === 'POST') { posts++; return Response.json({ state: 'queued', queuePosition: 2 }, { status: 202, headers: { location: jobLocation } }); }
    if (path === jobLocation) {
      polls.push(clock.now / 1000); done = clock.now >= 600000;
      return Response.json(done ? { state: 'done', chartKey: 'ten-minute-key', packageSha256: 'service-digest' } : { state: clock.now < 300000 ? 'queued' : 'leased' });
    }
    if (!done && path.endsWith('/package')) return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  const operation = createSongPreparation({ onProgress: progress => { if (progress.job && states.at(-1) !== progress.job.state) states.push(progress.job.state); } });
  const pending = operation.run(options => prepareApiSong(api, map, { ...options, pick: noFallback, importPackages: null,
    importConverted: async () => ({ collectionId: 'c', packageId: 'p' }) }, () => {}));
  pending.catch(() => {});
  await clock.run(600);
  t.mock.timers.reset();
  assert.equal((await pending).chartKey, 'ten-minute-key');
  assert.equal(posts, 1); assert.deepEqual(states, ['queued', 'leased', 'done']);
  assert.deepEqual(polls, [...Array.from({ length: 180 }, (_, i) => i + 1), ...Array.from({ length: 84 }, (_, i) => 185 + i * 5)]);
});

test('abort during a 5s poll delay stops at once and never polls again', async t => {
  const clock = fakeClock(t), controller = new AbortController(), reason = new DOMException('unit skip', 'AbortError');
  const { api, polls } = jobApi(clock, () => Response.json({ state: 'leased' }));
  let failure;
  prepareApiSong(api, map, { pick: noFallback, signal: controller.signal, importPackages: noFallback }, () => {}).catch(error => { failure = error; });
  await clock.run(187);
  assert.equal(failure, undefined);
  const count = polls().length;
  controller.abort(reason); await turn();
  assert.equal(failure, reason, 'no timer has to elapse');
  await clock.run(60);
  assert.equal(polls().length, count);
});

const transient = [() => { throw new TypeError('unit network failure'); }, () => Response.json({ code: 'rate_limited' }, { status: 429 }),
  () => Response.json({ code: 'bad_gateway' }, { status: 502 }), () => new Response('{"state":', { status: 200 }),
  () => Response.json({ code: 'unit unavailable' }, { status: 503 })];

test('four consecutive transient poll errors are tolerated and a good response resets the count', async t => {
  const clock = fakeClock(t), states = [];
  // 4 errors, one good poll, 4 errors, then done.
  const script = [...transient.slice(0, 4), () => Response.json({ state: 'leased' }), ...transient.slice(1), () => Response.json({ state: 'done', chartKey: 'k', packageSha256: 'd' })];
  let index = 0;
  const { api, polls, posts } = jobApi(clock, () => script[index++]());
  let failure;
  prepareApiSong(api, map, { pick: noFallback, importPackages: noFallback, onProgress: event => { if (event.job) states.push(event.job.state); } }, () => {}).catch(error => { failure = error; });
  await clock.run(20);
  assert.equal(polls().length, 10); assert.equal(posts(), 1);
  assert.deepEqual(states, ['queued', 'leased', 'done'], 'errors keep the last known job');
  assert.match(failure.message, /provider_not_found/, 'DONE was reached: only the stubbed package read failed');
});

for (const [name, fail, expected] of [['network', transient[0], /unit network failure/], ['429', transient[1], /rate_limited/], ['5xx', transient[4], /unit unavailable/]]) {
  test(`five consecutive ${name} poll errors end the wait`, async t => {
    const clock = fakeClock(t), { api, polls, posts } = jobApi(clock, fail);
    let failure;
    prepareApiSong(api, map, { pick: noFallback, importPackages: noFallback }, () => {}).catch(error => { failure = error; });
    await clock.run(4); assert.equal(failure, undefined);
    await clock.run(10);
    assert.match(failure.message, expected); assert.equal(polls().length, 5); assert.equal(posts(), 1);
  });
}

for (const status of [404, 401, 403]) test(`a ${status} poll fails at once`, async t => {
  const clock = fakeClock(t), { api, polls } = jobApi(clock, () => Response.json({ code: `code_${status}` }, { status }));
  let failure;
  prepareApiSong(api, map, { pick: noFallback, importPackages: noFallback }, () => {}).catch(error => { failure = error; });
  await clock.run(10);
  assert.match(failure.message, new RegExp(`code_${status}`)); assert.equal(failure.signInRequired, status === 401); assert.equal(polls().length, 1);
});

test('Retry after repeated request errors rejoins the same job with GET only', async t => {
  const clock = fakeClock(t);
  let healthy = false;
  const { api, calls, posts } = jobApi(clock, () => healthy
    ? Response.json({ state: 'done', chartKey: 'k', packageSha256: 'd' })
    : Response.json({ code: 'unit unavailable' }, { status: 503 }));
  const owner = createNextSongPreparation((source, via, options) => prepareApiSong(api, source, { ...options, pick: noFallback, importPackages: noFallback }, () => {}, via));
  const run = {};
  let failure;
  owner.take(run, map, 'playlist').catch(error => { failure = error; });
  await clock.run(8);
  assert.match(failure.message, /unit unavailable/); assert.equal(posts(), 1);
  const before = calls.length;
  healthy = true; owner.clear(); // What Retry does before preparing again.
  await assert.rejects(owner.take(run, map, 'playlist'), /provider_not_found/);
  assert.equal(posts(), 1, 'never a second POST');
  assert.equal(calls.slice(before).find(call => call.at !== undefined).method, 'GET');
});

const hang = () => new Promise(() => {});

test('one hung poll times out after 30s and the next poll succeeds', async t => {
  const clock = fakeClock(t);
  let index = 0;
  const { api, polls, posts } = jobApi(clock, () => index++ ? Response.json({ state: 'done', chartKey: 'k', packageSha256: 'd' }) : hang());
  let failure;
  prepareApiSong(api, map, { pick: noFallback, importPackages: noFallback }, () => {}).catch(error => { failure = error; });
  await clock.run(30); assert.equal(polls().length, 1); assert.equal(failure, undefined);
  await clock.run(3);
  assert.deepEqual(polls().map(call => call.at), [1, 32]); assert.equal(posts(), 1);
  assert.match(failure.message, /provider_not_found/, 'DONE was reached: only the stubbed package read failed');
});

test('five hung polls end the wait with a TimeoutError; checking again rejoins the job with GET only', async t => {
  const clock = fakeClock(t);
  let healthy = false, failure;
  const { api, calls, polls, posts } = jobApi(clock, () => healthy ? Response.json({ state: 'done', chartKey: 'k', packageSha256: 'd' }) : hang());
  const owner = createNextSongPreparation((source, via, options) => prepareApiSong(api, source, { ...options, pick: noFallback, importPackages: noFallback }, () => {}, via));
  const run = {};
  owner.take(run, map, 'playlist').catch(error => { failure = error; });
  await clock.run(154); assert.equal(failure, undefined);
  await clock.run(10);
  assert.equal(failure.name, 'TimeoutError'); assert.equal(polls().length, 5); assert.equal(posts(), 1);
  const before = calls.length;
  healthy = true; owner.clear(); // What Check does before preparing again.
  await assert.rejects(owner.take(run, map, 'playlist'), /provider_not_found/);
  assert.equal(posts(), 1, 'never a second POST');
  assert.equal(calls.slice(before).find(call => call.at !== undefined).method, 'GET');
});

test('abort during a hung poll passes straight through', async t => {
  const clock = fakeClock(t), controller = new AbortController(), reason = new DOMException('unit skip', 'AbortError');
  const { api, polls } = jobApi(clock, hang);
  let failure;
  prepareApiSong(api, map, { pick: noFallback, signal: controller.signal, importPackages: noFallback }, () => {}).catch(error => { failure = error; });
  await clock.run(10); assert.equal(polls().length, 1);
  controller.abort(reason); await turn();
  assert.equal(failure, reason);
  await clock.run(60); assert.equal(polls().length, 1);
});

test('queue facts keep only real boolean etaOverdue and drop times the next poll nulls', async t => {
  const clock = fakeClock(t), jobs = [];
  const script = [{ state: 'queued', etaOverdue: true, etaSeconds: 60 }, { state: 'leased', etaOverdue: 'yes', etaSeconds: null, etaSecondsMin: null },
    { state: 'leased', etaOverdue: false }, { state: 'failed' }];
  let index = 0;
  const { api } = jobApi(clock, () => Response.json(script[index++]));
  prepareApiSong(api, map, { pick: noFallback, importPackages: noFallback, onProgress: event => { if (event.job) jobs.push(event.job); } }, () => {}).catch(() => {});
  await clock.run(6);
  assert.deepEqual(jobs.slice(1).map(job => [job.etaOverdue, job.etaSeconds, job.etaSecondsMin]), [[true, 60, undefined], [undefined, undefined, undefined], [false, undefined, undefined], [undefined, undefined, undefined]]);
  assert.ok(!('etaOverdue' in jobs[2]));
});

for (const packageFirst of [true, false]) test(`selected metadata/package overlap, but provider source waits for both (${packageFirst ? 'package' : 'metadata'} first)`, { timeout: 5000 }, async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe('360', 'mixed', false), final = finalIdentity(recipe, fixture.bundle);
  const pick = deferred(), poll = deferred(), pollEntered = deferred(), metadata = deferred(), pkg = deferred(), both = deferred();
  const selector = JSON.stringify(recipe.musicalVariants), location = `/v1/requests/exact-job?musicalVariants=${encodeURIComponent(selector)}`;
  let reads = 0, imports = 0;
  const { api, calls } = sourceTransport(fixture, { recipe, override: (input, options) => {
    const url = new URL(input);
    if (String(input) === sourceDownloadUrl) return null;
    if (options.method === 'POST') return pick.promise;
    if (url.pathname.includes('/requests/')) { assert.equal(url.pathname + url.search, location); pollEntered.resolve(); return poll.promise; }
    assert.equal(url.searchParams.get('musicalVariants'), selector);
    if (++reads === 2) both.resolve(); return url.pathname.endsWith('/package') ? pkg.promise : metadata.promise;
  } });
  const selection = { collectionId: 'selected', packageId: fixture.bundle.packages[0].packageId };
  const ports = { recipe, importPackages: null, importConverted: async (bundle, bytes) => { imports++; assert.deepEqual(bytes, fixture.audio); return selection; } };
  if (!packageFirst) { delete ports.importConverted; ports.importPackages = async (packages, source) => { imports++; return persistPackages({ putCollection: async () => {} }, packages, source); }; }
  const pending = prepareApiSong(api, map, ports, noFallback);
  await turn(); assert.equal(calls.length, 1);
  pick.resolve(Response.json({ state: 'queued', selectedMusicalProfile: recipe.musicalVariants }, { status: 202, headers: { location } }));
  await pollEntered.promise; assert.equal(calls.length, 2);
  poll.resolve(Response.json(final)); await both.promise;
  assert.equal(calls.length, 4, 'no source URL before metadata/package validation');
  (packageFirst ? pkg : metadata).resolve(Response.json(packageFirst ? fixture.bundle : final));
  await turn(); assert.equal(calls.length, 4); assert.equal(imports, 0);
  (packageFirst ? metadata : pkg).resolve(Response.json(packageFirst ? final : fixture.bundle));
  const result = await pending; assert.equal(result.packageId, selection.packageId); assert.equal(result.chartKey, final.chartKey);
  assert.equal(imports, 1); assert.equal(calls.length, 5); assert.equal(String(calls[4].url), sourceDownloadUrl);
});

for (const failure of ['chart', 'digest', 'profile', 'metadata-denied', 'package-denied', 'cancel']) test(`selected overlapping ${failure} never downloads provider source`, async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe(), final = finalIdentity(recipe, fixture.bundle), controller = new AbortController();
  const metadata = deferred(), pkg = deferred(), both = deferred(); let reads = 0;
  const { api, calls } = sourceTransport(fixture, { recipe, signal: controller.signal, override: (input, options) => {
    if (options.method === 'POST') return Response.json(final);
    if (++reads === 2) both.resolve(); return new URL(input).pathname.endsWith('/package') ? pkg.promise : metadata.promise;
  } });
  const pending = prepareApiSong(api, map, { recipe, signal: controller.signal, importPackages: noFallback, importConverted: noFallback, decode: noFallback }, noFallback);
  const reason = new DOMException('cancelled', 'AbortError');
  const checked = assert.rejects(pending, failure === 'cancel' ? error => error === reason : failure.endsWith('denied') ? /unit denied/ : failure === 'profile' ? /profile mismatch/ : /identity mismatch/);
  await both.promise;
  pkg.resolve(failure === 'package-denied' ? Response.json({ message: 'unit denied' }, { status: 403 }) : Response.json(fixture.bundle));
  if (failure === 'cancel') controller.abort(reason);
  else metadata.resolve(failure === 'metadata-denied' ? Response.json({ message: 'unit denied' }, { status: 403 }) : Response.json({ ...final, ...(failure === 'chart' ? { chartKey: 'other' } : failure === 'digest' ? { packageSha256: 'other' } : failure === 'profile' ? { selectedMusicalProfile: { ...recipe.musicalVariants, knees: false } } : {}) }));
  await checked; metadata.resolve(Response.json(final)); await turn();
  assert.equal(calls.length, 3); assert.equal(reads, 2);
});

test('selected identities remain distinct while original source audio can be shared', async () => {
  const results = [], keys = [], batches = [];
  for (const recipe of [selectedRecipe('90', 'flow', true), selectedRecipe('360', 'boxing', false)]) {
    const fixture = await sourceAudioFixture(`selected-${recipe.musicalVariants.lane}`), { api } = sourceTransport(fixture, { recipe });
    keys.push(apiSongPreparationKey(map, recipe));
    results.push(await prepareApiSong(api, map, { recipe, importPackages: (packages, source) => persistPackages({ putCollection: async batch => { batches.push(batch); } }, packages, source) }, noFallback));
  }
  assert.notEqual(keys[0], keys[1]); assert.notEqual(results[0].collectionId, results[1].collectionId); assert.notEqual(results[0].packageId, results[1].packageId);
  assert.equal(batches[0].assets[0].contentHash, batches[1].assets[0].contentHash);
  for (const recipe of [selectedRecipe('90', 'boxing', true), selectedRecipe('90', 'flow', false), selectedRecipe('off', 'flow', true)]) assert.notEqual(apiSongPreparationKey(map, recipe), keys[0]);
  assert.equal(apiSongPreparationKey(map, { musicalVariants: { profile: 'selected-v1', mode: 'flow', lane: '90' } }), keys[0]);
  assert.throws(() => apiSongPreparationKey(map, selectedRecipe('ninety')), /invalid selected-v1/);
});

for (const failure of ['pick', 'job', 'empty', 'package', 'export']) test(`selected ${failure} remains fatal without ordinary fallback`, async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe(), final = finalIdentity(recipe, fixture.bundle); let imports = 0;
  if (failure === 'empty') fixture.bundle.packages = [];
  const { api } = sourceTransport(fixture, { recipe, override: (input, options) => {
    const path = new URL(input).pathname;
    if (options.method === 'POST' && failure === 'pick') return Response.json({ message: 'selection denied' }, { status: 403 });
    if (options.method === 'POST' && failure === 'job') return Response.json({ state: 'queued' }, { status: 202, headers: { location: `/v1/requests/job?musicalVariants=${encodeURIComponent(JSON.stringify(recipe.musicalVariants))}` } });
    if (path.includes('/requests/')) return Response.json({ state: 'failed', error: 'unit generation fault' });
    if (path.endsWith('/package') && failure === 'package') return Response.json({ message: 'unit generation fault' }, { status: 422 });
  } });
  await assert.rejects(prepareApiSong(api, map, { recipe, importPackages: null, importConverted: async () => { imports++; throw new Error('unit export refused'); } }, noFallback), error => {
    assert.match(error.message, failure === 'pick' ? /selection denied/ : failure === 'job' || failure === 'package' ? /unit generation fault/ : failure === 'empty' ? /family unavailable/ : /unit export refused/);
    // Still fatal; the marker is informational only and never triggers a substitution.
    assert.equal(error.variantUnavailable === true, failure === 'job' || failure === 'empty', 'denials, 422 and export faults are never marked not ready');
    return true;
  });
  assert.equal(imports, failure === 'export' ? 1 : 0);
});

for (const [name, status, body, marked] of [['404 miss', 404, { cache: 'miss' }, true], ['403 tier denial', 403, { code: 'forbidden_tier', retryable: false }, false],
  ['401 sign-in', 401, { code: 'unauthenticated' }, false], ['500 transient', 500, { message: 'unit fault' }, false], ['429 rate limit', 429, { message: 'slow down' }, false]]) test(`la63h: selected pick ${name} ${marked ? 'is' : 'is never'} marked not ready`, async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe('off', 'mixed', true);
  const { api } = sourceTransport(fixture, { recipe, override: (_input, options) => options.method === 'POST' ? Response.json(body, { status }) : undefined });
  await assert.rejects(prepareApiSong(api, map, { recipe, importPackages: noFallback, importConverted: noFallback }, noFallback), error => error.variantUnavailable === (marked || undefined));
});

test('la63h: selected package 404 is marked not ready; the same 404 without a recipe is not', async () => {
  for (const recipe of [selectedRecipe('off', 'mixed', true), null]) {
    const fixture = await sourceAudioFixture();
    const { api } = sourceTransport(fixture, { recipe, override: input => new URL(input).pathname.endsWith('/package') ? Response.json({ code: 'provider_not_found' }, { status: 404 }) : recipe ? undefined : Response.json({ code: 'unit_denied' }, { status: 403 }) });
    await assert.rejects(prepareApiSong(api, map, { recipe, importPackages: noFallback, importConverted: noFallback, decode: noFallback }, noFallback), error => (error.variantUnavailable === true) === Boolean(recipe));
  }
});

test('Preview readiness is GET-only: only ready hits with an explicitly unavailable setting are limited', async () => {
  const cases = [
    [selectedRecipe('off', 'mixed', true), 404, { cache: 'miss', modeSwitchesAvailable: false }, false],
    [selectedRecipe('off', 'mixed', true), 200, { cache: 'miss', kneeStrikesAvailable: false }, null],
    [selectedRecipe('off', 'mixed', true), 200, { cache: 'hit' }, true],
    [selectedRecipe('90', 'flow', false), 200, { cache: 'hit', laneChangesAvailable: false }, 'limited'],
    [selectedRecipe('off', 'flow', false), 200, { cache: 'hit', laneChangesAvailable: false }, 'limited'],
    [selectedRecipe('off', 'boxing', true), 200, { cache: 'hit', kneeStrikesAvailable: false }, 'limited'],
    [selectedRecipe('off', 'mixed', true), 200, { cache: 'hit', modeSwitchesAvailable: false }, 'limited'],
    [selectedRecipe('90', 'mixed', true), 200, { cache: 'hit', laneChangesAvailable: null, kneeStrikesAvailable: 0, modeSwitchesAvailable: 'false' }, true],
    [selectedRecipe('90', 'flow', false), 200, { cache: 'hit', laneChangesAvailable: true }, true],
    [selectedRecipe('off', 'flow', true), 403, { code: 'forbidden_tier' }, null],
    [selectedRecipe('off', 'flow', true), 503, { code: 'compute_unavailable', retryable: true }, null]];
  for (const [recipe, status, body, expected] of cases) {
    const calls = [];
    const content = createApiContent({ say() {}, signedIn: () => true, getToken: () => 'unit-token', pick: noFallback, fetch: async (input, options = {}) => {
      calls.push([options.method ?? 'GET', new URL(input).pathname]); return Response.json(body, { status }); } });
    assert.equal(await content.variantReady(map, recipe, new AbortController().signal), expected, `${status} ${JSON.stringify(body)}`);
    assert.deepEqual(calls, [['GET', `/v1/maps/${map.provider}/${map.mapId}`]]);
  }
  const guest = createApiContent({ say() {}, signedIn: () => false, pick: noFallback, fetch: noFallback });
  assert.equal(await guest.variantReady(map, selectedRecipe('off', 'mixed', true), new AbortController().signal), null);
});

function workoutPreparation(prepare) {
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const start = app.indexOf('async function prepareWorkoutSong(');
  const callback = app.slice(start, app.indexOf('\n}', start) + 2);
  const requests = [], warnings = [];
  const apiContent = { isApiSong: song => typeof song.provider === 'string', prepare: async (song, via, options) => { requests.push(options); return prepare(options); } };
  const fn = new Function('songChartChoice', 'apiContent', 'selectedApiRecipe', 'menu', 'preparationFailureDetails', 'console', `return (${callback});`)(songChartChoice, apiContent, selectedApiRecipe, null, preparationFailureDetails, { warn: (...args) => warnings.push(args) });
  return { fn, requests, warnings };
}
const mixedRun = (queue) => ({ purpose: 'play', queue, recipe: Object.freeze({ musicalVariants: Object.freeze({ profile: 'selected-v1', mode: 'mixed', lane: 'off', knees: true }) }) });

test('1zyr: only an exact BeatSaver match skips the captured Mixed recipe', async () => {
  const exact = { ...map, provider: 'beatsaver', beatsaverDifficulties: [3] };
  const missing = { ...exact, beatsaverDifficulties: [2, 4] };
  const run = { ...mixedRun([exact, missing]), settings: Object.freeze({ difficulty: 3, charts: 'beatsaver' }) };
  const original = run.recipe;
  const f = workoutPreparation(() => ({ collectionId: 'prepared', packageId: 'chart' }));
  for (const background of [true, false]) {
    const options = { signal: new AbortController().signal, background };
    await f.fn(exact, 'playlist', options, run);
    assert.equal(f.requests.at(-1).beatsaverDifficulty, 3);
    assert.equal(f.requests.at(-1).recipe, undefined);
    await f.fn(missing, 'playlist', options, run);
    assert.equal(f.requests.at(-1).difficulty, 3);
    assert.equal(f.requests.at(-1).beatsaverDifficulty, undefined);
    assert.equal(f.requests.at(-1).recipe, original);
    await assert.rejects(f.fn({ ...exact, beatsaverDifficulties: undefined }, 'playlist', options, run), /difficulty information/);
  }
  assert.equal(f.requests.length, 4);
});

test('a playlist song whose selected variant is not ready surfaces the error; no Flow substitution', async () => {
  const song = { ...map }, other = { ...map, mapId: 'other' }, run = mixedRun([song, other]);
  const unavailable = Object.assign(new Error('selected workout package family unavailable'), { variantUnavailable: true });
  const f = workoutPreparation(options => { if (options.recipe) throw unavailable; return { collectionId: 'flow-baseline', packageId: 'flow-package' }; });
  for (const background of [false, true]) {
    await assert.rejects(f.fn(song, 'playlist', { signal: new AbortController().signal, background, selectedPick: { done: null } }, run), caught => caught === unavailable);
  }
  assert.equal(f.requests.length, 2); assert.ok(f.requests.every(options => options.recipe === run.recipe), 'never retried without musicalVariants');
  assert.equal(run.flowSongs, undefined); assert.deepEqual(f.warnings, []);
});

for (const [name, error, queue] of [['403 tier denial', Object.assign(new Error('Boxing and workout modifiers are part of AeroBeat Premium.'), { signInRequired: false }), 2],
  ['transient 503', new Error('Server busy'), 2], ['single-song run', Object.assign(new Error('not ready'), { variantUnavailable: true }), 1]]) test(`${name} surfaces unchanged and never falls back to Flow`, async () => {
  const song = { ...map }, run = mixedRun(queue === 2 ? [song, { ...map, mapId: 'other' }] : [song]);
  const f = workoutPreparation(() => { throw error; });
  await assert.rejects(f.fn(song, 'playlist', { signal: new AbortController().signal, background: false }, run), caught => caught === error);
  assert.equal(f.requests.length, 1); assert.equal(run.flowSongs, undefined);
});

for (const failure of ['missing-post-profile', 'wrong-post-profile', 'extra-profile-key', 'wrong-metadata-profile', 'missing-poll-profile', 'missing-location', 'bare-location']) test(`selected ${failure} cannot become bare polling or ordinary acquisition`, async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe(), final = finalIdentity(recipe, fixture.bundle); let calls = 0;
  const api = createApiClient({ getToken: () => 'unit', fetch: async (input, options = {}) => {
    calls++;
    if (options.method === 'POST') {
      if (failure === 'bare-location') return Response.json({ state: 'queued' }, { status: 202, headers: { location: '/v1/requests/shared' } });
      if (failure === 'missing-location') return Response.json({ state: 'queued' }, { status: 202 });
      if (failure === 'missing-poll-profile') return Response.json({ state: 'queued' }, { status: 202, headers: { location: `/v1/requests/shared?musicalVariants=${encodeURIComponent(JSON.stringify(recipe.musicalVariants))}` } });
      if (failure === 'missing-post-profile') return Response.json({ ...final, selectedMusicalProfile: undefined });
      if (failure === 'wrong-post-profile') return Response.json({ ...final, selectedMusicalProfile: { ...recipe.musicalVariants, lane: 'off' } });
      if (failure === 'extra-profile-key') return Response.json({ ...final, selectedMusicalProfile: { ...recipe.musicalVariants, extra: true } });
      return Response.json(final);
    }
    return Response.json({ ...final, selectedMusicalProfile: failure === 'missing-poll-profile' ? undefined : { ...recipe.musicalVariants, knees: false } });
  } });
  await assert.rejects(prepareApiSong(api, map, { recipe, importPackages: noFallback }, noFallback), failure === 'missing-location' ? /Location unavailable/ : failure === 'bare-location' ? /Location profile mismatch/ : /profile mismatch or unavailable/);
  assert.equal(calls, failure === 'wrong-metadata-profile' ? 3 : failure === 'missing-poll-profile' ? 2 : 1);
});

test('selected guests cannot submit requests', async () => {
  await assert.rejects(prepareApiSong(createApiClient({ fetch: noFallback }), map, { recipe: selectedRecipe(), importPackages: noFallback }, noFallback), /Sign in/);
});

for (const [lane, background] of [['off', false], ['off', true], ['90', false], ['360', true]]) test(`unavailable lane changes retain exact source and selected identity (${lane}, ${background ? 'prefetch' : 'foreground'})`, async () => {
  const fixture = await sourceAudioFixture(), recipe = selectedRecipe(lane, 'mixed', true), controller = new AbortController();
  const before = structuredClone(fixture.bundle), seen = [];
  const transport = sourceTransport(fixture, { recipe, signal: controller.signal, override: input => {
    if (new URL(input).pathname === '/v1/maps/beatsaver/2144') return Response.json({ ...finalIdentity(recipe, fixture.bundle), laneChangesAvailable: false });
  } });
  const content = createApiContent({ fetch: transport.fetch, getToken: () => 'unit-token', signedIn: () => true, say: noFallback,
    game: { async prepareConvertedSong(bundle, bytes, source, options) {
      const family = await prepareConvertedSongInMemory(bundle, bytes, source, options); seen.push({ family, options });
      return { collectionId: family.collectionId, packageId: family.packageId };
    }, importAuthoredPackages: noFallback, refreshLibrary: noFallback }
  });
  assert.equal(content.preparationKey(map, recipe), apiSongPreparationKey(map, recipe));
  const result = await content.prepare(map, 'playlist', { recipe, signal: controller.signal, background });
  assert.equal(seen.length, 1); assert.equal(seen[0].options.signal, controller.signal); assert.equal(seen[0].options.deferRefresh, background);
  assert.deepEqual(seen[0].family.song, fixture.audio); assert.deepEqual(fixture.bundle, before);
  assert.equal(result.packageId, fixture.bundle.packages[0].packageId); assert.equal(result.chartKey, transport.final.chartKey);
});

// Private providers retain the old server-final fixture and transport contract.
for (const song of [upload, youtube]) test(`${song.provider} retains server-final audio, without BeatSaver vendor transport`, async () => {
  const fixture = await privateFixture(song.provider), calls = [], events = [];
  const fetch = async (input, options = {}) => {
    const url = new URL(input), auth = new Headers(options.headers).get('authorization'); calls.push([String(input), auth]);
    assert.ok(!url.hostname.endsWith('beatsaver.com'));
    if (String(input) === signedAudioUrl) { assert.equal(auth, null); return new Response(fixture.audio); }
    assert.equal(auth, 'Bearer private-token');
    if (url.pathname.endsWith('/package')) return Response.json(fixture.bundle);
    assert.ok(url.pathname.endsWith('/audio'));
    if (song.provider === 'upload') { assert.equal(url.searchParams.get('as'), 'url'); return Response.json({ url: signedAudioUrl }); }
    assert.equal(url.searchParams.get('as'), null); return new Response(fixture.audio);
  };
  const result = await prepareApiSong(createApiClient({ fetch, getToken: () => 'private-token' }), song, { importPackages: null, onProgress: event => events.push(event), decode: noFallback, encodeVorbis: noFallback,
    importConverted: async (bundle, bytes) => { assert.deepEqual(bundle, fixture.bundle); assert.deepEqual(bytes, fixture.audio); return { collectionId: 'private', packageId: 'private' }; }
  }, noFallback);
  assert.equal(result.packageId, 'private'); assert.equal(calls.length, song.provider === 'upload' ? 3 : 2);
  assert.ok(events.some(event => event.loadedBytes === fixture.audio.length));
});

for (const denied of [false, true]) test(`private YouTube legacy pick ${denied ? 'failure' : 'success'} preserves package/audio overlap and publication wait`, { timeout: 3000 }, async () => {
  const fixture = await privateFixture('youtube'), pkg = deferred(), pick = deferred(), bytes = deferred(); let picks = 0, imports = 0;
  const api = createApiClient({ signedIn: () => true, getToken: () => 'unit', fetch: async (input, options) => {
    assert.notEqual(options.method, 'POST'); const path = new URL(input).pathname;
    if (path.endsWith('/package')) return pkg.promise;
    assert.ok(path.endsWith('/audio')); bytes.resolve(); return new Response(fixture.audio);
  } });
  const pending = prepareApiSong(api, youtube, { pick: async () => { picks++; await pick.promise; if (denied) throw new Error('nonfatal pick denied'); }, importPackages: null,
    importConverted: async () => { imports++; return { collectionId: 'private', packageId: 'private' }; }
  }, noFallback);
  await bytes.promise; assert.equal(picks, 1); assert.equal(imports, 0);
  pkg.resolve(Response.json(fixture.bundle)); await turn(); assert.equal(imports, 0);
  pick.resolve(); assert.equal((await pending).packageId, 'private'); assert.equal(imports, 1); assert.equal(picks, 1);
});

test('private upload unavailable S3 audio remains fatal and does not generate or use vendor fallback', async () => {
  const fixture = await privateFixture(), calls = [];
  const api = createApiClient({ getToken: () => 'private-token', fetch: async (input, options) => {
    calls.push([String(input), new Headers(options.headers).get('authorization')]);
    if (String(input) === signedAudioUrl) return new Response(null, { status: 404 });
    return Response.json(new URL(input).pathname.endsWith('/package') ? fixture.bundle : { url: signedAudioUrl });
  } });
  assert.deepEqual(await buildSongPackages(api, upload, { importPackages: null }), { ok: false, status: 404, reason: 'audio_unavailable' });
  assert.deepEqual(calls.map(call => call[1]), ['Bearer private-token', 'Bearer private-token', null]);
});

test('private Preview forwards exact native JSON text and cancellation options to normal encoded SDK path', async () => {
  const fixture = await privateFixture(), text = ` \n${JSON.stringify(fixture.bundle)}\n `, controller = new AbortController(), seen = [];
  const selection = { collectionId: 'encoded', packageId: fixture.bundle.packages[0].packageId };
  const content = createApiContent({ say() {}, signedIn: () => false, fetch: async input => {
    if (String(input) === signedAudioUrl) return new Response(fixture.audio);
    if (new URL(input).pathname.endsWith('/audio')) return Response.json({ url: signedAudioUrl });
    return new Response(text);
  }, game: { async prepareConvertedSong(bundle, bytes, source, options) { seen.push({ bundle, bytes, options }); return selection; } } });
  assert.equal(await content.prepare(upload, 'daily', { signal: controller.signal, prewarmAudio: true }), selection);
  assert.deepEqual(seen[0].bundle, fixture.bundle); assert.deepEqual(seen[0].bytes, fixture.audio);
  assert.equal(seen[0].options.encodedFamilyJson, text); assert.equal(seen[0].options.signal, controller.signal); assert.equal(seen[0].options.prewarmAudio, true);
});

for (const method of ['getJson', 'getBytes', 'submitPick']) test(`API ${method} body waits honor whole-operation cancellation`, { timeout: 1000 }, async () => {
  const controller = new AbortController(), reason = new Error('deadline'), entered = deferred(); let actualSignal;
  const api = createApiClient({ fetch: async (_input, init) => { actualSignal = init.signal; entered.resolve(); return { ok: true, status: 200, headers: new Headers(), json: () => new Promise(() => {}), arrayBuffer: () => new Promise(() => {}) }; } });
  const work = method === 'submitPick' ? api.submitPick({}, controller.signal) : api[method]('/unit', { signal: controller.signal });
  await entered.promise; controller.abort(reason); await assert.rejects(work, error => error === reason); assert.equal(actualSignal, controller.signal);
});

test('retained response text remains cancellable without a second JSON parser', async () => {
  const entered = deferred(), controller = new AbortController(), reason = new Error('text deadline');
  const api = createApiClient({ fetch: async () => ({ status: 200, text() { entered.resolve(); return new Promise(() => {}); }, json: noFallback }) });
  const work = api.getJson('/package', { signal: controller.signal, retainJsonText: true });
  await entered.promise; controller.abort(reason); await assert.rejects(work, error => error === reason);
});

function fakeFetch(routes) {
  const calls = [];
  const impl = async (input, init = {}) => {
    const url = String(input), auth = new Headers(init.headers).get('authorization');
    calls.push({ url, method: init.method ?? 'GET', auth, body: init.body ? JSON.parse(String(init.body)) : null });
    if (url.startsWith('https://api.beatsaver.com/maps/ids/')) {
      const ids = url.slice('https://api.beatsaver.com/maps/ids/'.length).split(',');
      return Response.json(Object.fromEntries(ids.map(id => [id, { id, name: `Map ${id}`, metadata: { songName: `Song ${id}`, songAuthorName: 'Artist', levelAuthorName: 'Mapper' }, versions: [{ state: 'Published', coverURL: `https://cdn.beatsaver.com/${id}.jpg` }] }])));
    }
    const key = Object.keys(routes).find(key => url.includes(key)), route = routes[key];
    if (typeof route === 'function') return route();
    return Response.json(route?.body ?? { code: 'provider_not_found' }, { status: route?.status ?? 404 });
  };
  return { impl, calls };
}

test('Home shows the newest nine playable dates before today without truncating Archive', () => {
  const day = n => toMenuPlaylist({ ...daily, id: String(n), date: `2026-12-${String(n).padStart(2, '0')}` });
  const recommended = [1, 3, 9, 11, 2, 12, 8, 13, 6, 7, 5, 4, 10].map(day);
  recommended[2].maps = [];
  const original = recommended.map(p => p.id);
  assert.deepEqual(priorDailies({ playlistOfTheDay: day(12), recommended }).map(p => p.id),
    ['11', '10', '8', '7', '6', '5', '4', '3', '2']);
  assert.deepEqual(recommended.map(p => p.id), original);
});

test('Home uses real daily/archive identity, service order and only returned member covers', async () => {
  const removed = { id: 'removed', title: 'Removed', songs: [], removed: { reason: 'copyright', at: '2026-12-01' }, replacement: { id: 'older', title: 'Older' } };
  const older = { id: 'older', title: 'Older', date: '2026-11-01', themeId: 'aqua', songs: [{ provider: 'beatsaver', mapId: 'b2', title: 'Service title', bpm: 99, seconds: 123 }, { provider: 'upload', mapId: 'real-upload', title: 'Private' }] };
  const newer = { id: 'newer', title: 'Newer', date: '2026-12-01', songs: [{ provider: 'beatsaver', mapId: 'b1' }] };
  const { impl, calls } = fakeFetch({ '/v1/playlists/daily': { status: 200, body: { ...daily, swapped: true } }, '/v1/playlists': { status: 200, body: { playlists: [daily, older, removed, { id: 'empty', songs: [] }, newer] } } });
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl });
  assert.deepEqual(content.sources, { playlistOfTheDay: 'api-daily', recommended: 'api-archive' });
  assert.equal(content.playlistOfTheDay.id, daily.id); assert.equal(content.playlistOfTheDay.name, 'December Kickoff');
  assert.equal(content.playlistOfTheDay.source, 'aerobeat-api'); assert.equal(content.playlistOfTheDay.swapped, true);
  assert.deepEqual(content.playlistOfTheDay.maps.map(map => map.id), ['13760', '2144', '8553', 'fb']);
  assert.equal(content.playlistOfTheDay.maps[0].cover, 'https://cdn.beatsaver.com/13760.jpg');
  assert.equal(content.playlistOfTheDay.maps[1].provider, 'beatsaver'); assert.equal(content.playlistOfTheDay.maps[1].bpm, 128);
  assert.deepEqual(content.recommended.map(row => row.id), ['older', 'removed', 'newer'], 'no client date sorting or fixed recommendations');
  assert.equal(content.recommended[0].themeId, 'aqua');
  assert.deepEqual(content.recommended[0].maps.map(map => [map.id, map.songName, map.cover]), [['b2', 'Service title', 'https://cdn.beatsaver.com/b2.jpg'], ['upload:real-upload', 'Private', null]]);
  assert.equal(content.recommended[1].removed.replacement.id, 'older'); assert.deepEqual(content.recommended[1].maps, []);
  assert.deepEqual(calls.map(call => new URL(call.url).pathname), ['/v1/playlists/daily', '/v1/playlists', '/maps/ids/13760,2144,8553,fb', '/maps/ids/b2,b1']);
  assert.ok(calls.every(call => call.auth === null));
});

for (const failure of [{ status: 404 }, () => { throw new TypeError('offline'); }, { status: 200, body: { ...daily, songs: [] } }]) test('missing or empty daily stays nonplayable without catalog requests', async () => {
  const notes = [], { impl, calls } = fakeFetch({ '/v1/playlists/daily': failure });
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl, onNote: note => notes.push(note) });
  assert.equal(content.sources.playlistOfTheDay, 'empty');
  assert.deepEqual(content.playlistOfTheDay, { id: '', name: 'Daily playlist unavailable', owner: 'AeroBeat', source: 'empty', cover: null, maps: [] });
  assert.deepEqual(content.recommended, []); assert.match(notes[0], /unavailable/i);
  assert.deepEqual(calls.map(call => new URL(call.url).pathname), ['/v1/playlists/daily', '/v1/playlists']);
});

for (const archive of [{ status: 403 }, () => { throw new TypeError('archive offline'); }, { status: 200, body: { playlists: [] } }]) test('unavailable archive cannot discard a real daily', async () => {
  const { impl } = fakeFetch({ '/v1/playlists/daily': { status: 200, body: daily }, '/v1/playlists': archive });
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl });
  assert.equal(content.playlistOfTheDay.id, daily.id); assert.deepEqual(content.recommended, []);
});

test('Home groups eleven archive cards into three sequential lookups and isolates missing artwork', async () => {
  const ids = Array.from({ length: 44 }, (_, i) => (256 + i).toString(16));
  const playlists = Array.from({ length: 11 }, (_, i) => ({ id: `day-${i}`, title: `Day ${i}`,
    songs: ids.slice(i * 4, i * 4 + 4).map(mapId => ({ provider: 'beatsaver', mapId })) }));
  playlists[10].songs.push(playlists[0].songs[0]);
  const { impl } = fakeFetch({ '/v1/playlists/daily': { status: 404 }, '/v1/playlists': { status: 200, body: { playlists } } });
  const batches = []; let active = 0, peak = 0;
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: async (url, init) => {
    peak = Math.max(peak, ++active);
    const batch = new URL(url).pathname.split('/').at(-1).split(','); batches.push(batch);
    try {
      if (batch[0] === ids[20]) return new Response(null, { status: 404 });
      return await impl(url, init);
    } finally { active--; }
  } });
  assert.equal(peak, 1);
  assert.deepEqual(batches, [ids.slice(0, 20), ids.slice(20, 40), ids.slice(40)]);
  assert.deepEqual(content.recommended.map(p => p.maps.map(m => m.id)), playlists.map(p => p.songs.map(s => s.mapId)));
  assert.equal(content.recommended[5].maps[0].cover, null);
  assert.equal(content.recommended[10].maps[0].cover, `https://cdn.beatsaver.com/${ids[40]}.jpg`);
  assert.equal(content.recommended[10].maps[4].cover, `https://cdn.beatsaver.com/${ids[0]}.jpg`);
});

test('Home retries throttled archive metadata without sending athlete credentials', async () => {
  const { impl } = fakeFetch({ '/v1/playlists/daily': { status: 404 }, '/v1/playlists': { status: 200, body: { playlists: [daily] } } });
  const requests = [];
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: async (url, init) => {
    requests.push([String(url), init.credentials, init.referrerPolicy, new Headers(init.headers).get('authorization')]);
    if (requests.length === 1) return new Response(null, { status: 429, headers: { 'Retry-After': '0' } });
    return impl(url, init);
  } });
  const expected = ['https://api.beatsaver.com/maps/ids/13760,2144,8553,fb', 'omit', 'no-referrer', null];
  assert.deepEqual(requests, [expected, expected]);
  assert.equal(content.recommended[0].maps[0].cover, 'https://cdn.beatsaver.com/13760.jpg');
});

test('BeatSaver metadata failure loses artwork, not real service songs', async () => {
  const { impl } = fakeFetch({ '/v1/playlists/daily': { status: 200, body: daily } });
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: async () => { throw new Error('provider offline'); } });
  assert.deepEqual(content.playlistOfTheDay.maps.map(map => map.id), daily.songs.map(song => song.mapId));
  assert.ok(content.playlistOfTheDay.maps.every(map => map.cover === null));
});

test('review by ID uses authenticated playlist, admin draft fallback and guest denial note', async () => {
  const direct = fakeFetch({ '/v1/playlists/rev-1': { status: 200, body: { ...daily, id: 'rev-1', title: 'Review me' } } });
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: direct.impl, getToken: () => 'tok' }), fetch: direct.impl, reviewId: 'rev-1' });
  assert.equal(content.playlistOfTheDay.name, 'Review me'); assert.equal(direct.calls.find(call => call.url.endsWith('/rev-1')).auth, 'Bearer tok');
  const draft = fakeFetch({ '/v1/admin/playlists': { status: 200, body: { playlists: [{ ...daily, id: 'draft-9', title: 'Draft', status: 'draft' }] } } });
  assert.equal((await loadMenuContentFromApi({ api: createApiClient({ fetch: draft.impl, getToken: () => 'tok' }), fetch: draft.impl, reviewId: 'draft-9' })).playlistOfTheDay.name, 'Draft');
  const notes = [], denied = fakeFetch({ '/v1/playlists/old': { status: 403, body: { message: 'Premium denied' } } });
  await loadMenuContentFromApi({ api: createApiClient({ fetch: denied.impl }), fetch: denied.impl, reviewId: 'old', onNote: note => notes.push(note) });
  assert.match(notes[0], /Premium/); assert.ok(!denied.calls.some(call => call.url.includes('/admin/')));
  const removed = { id: 'removed-review', title: 'Removed review', songs: [], removed: { reason: 'copyright', at: '2026-12-01' }, replacement: { id: daily.id, title: daily.title } };
  const removedFetch = fakeFetch({ '/v1/playlists/removed-review': { status: 200, body: removed } });
  const removal = await loadMenuContentFromApi({ api: createApiClient({ fetch: removedFetch.impl }), fetch: removedFetch.impl, reviewId: removed.id });
  assert.equal(removal.playlistOfTheDay.id, removed.id); assert.equal(removal.sources.playlistOfTheDay, 'api-review');
  assert.deepEqual(removal.removedReview.maps, []); assert.equal(removal.removedReview.removed.replacement.id, daily.id);
  assert.ok(removedFetch.calls.every(call => new URL(call.url).hostname !== 'api.beatsaver.com'));
});

test('mixed playlists retain provider identities and skip malformed songs', () => {
  const playlist = toMenuPlaylist({ id: 'x', title: 'Mixed', songs: [{ provider: 'youtube', mapId: 'abc', title: 'YT', bpm: 113, seconds: 212 }, { provider: 'beatsaver' }] });
  assert.deepEqual(playlist.maps.map(map => [map.id, map.provider, map.songName]), [['youtube:abc', 'youtube', 'YT']]);
});

test('se9i: a playlist song without a title shows Unknown song, not its map id', () => {
  const playlist = toMenuPlaylist({ id: 'x', title: 'Bare', songs: [{ provider: 'youtube', mapId: 'abc' }, { provider: 'beatsaver', mapId: 'b9' }] });
  assert.deepEqual(playlist.maps.map(map => [map.id, map.name, map.songName]), [['youtube:abc', 'Unknown song', 'Unknown song'], ['b9', 'Unknown song', 'Unknown song']]);
});

test('warm replay intercepts only one matching playlist start and complete finish, without writes', async () => {
  const { playlistActivityGuard } = await import('../scripts/playlist-activity-guard.mjs');
  const playlist = toMenuPlaylist(daily), guard = playlistActivityGuard(playlist.id), aborted = [];
  const start = activityBody({ kind: 'playlist_play', playlist });
  const finish = activityBody({ kind: 'playlist_play', playlist, finished: { partial: false, points: 12, durationSec: 30 } });
  const intercept = (body, path = 'activity') => guard.intercept({
    request: () => ({ method: () => 'POST', url: () => `https://api.aerobeat-workouts.com/v1/${path}`, postDataJSON: () => body }),
    abort: reason => aborted.push(reason)
  });
  assert.equal(await intercept(finish), false);
  assert.equal(await intercept(start, 'picks'), false);
  assert.equal(await intercept({ ...start, playlist: 'other' }), false);
  assert.equal(await intercept({ ...start, kind: 'song_play' }), false);
  assert.equal(await intercept(start), true);
  assert.throws(() => guard.assertComplete(), /1 of 2/);
  assert.equal(await intercept(start), false);
  assert.equal(await intercept({ ...finish, partial: true }), false);
  assert.equal(await intercept(finish), true);
  assert.equal(await intercept(finish), false);
  guard.assertComplete();
  assert.equal(guard.count, 2);
  assert.deepEqual(aborted, ['blockedbyclient', 'blockedbyclient']);
});

test('activity bodies retain completed/partial score identity; guests send nothing and signed-in failures are ignored', async () => {
  const playlist = toMenuPlaylist(daily);
  assert.deepEqual(activityBody({ kind: 'playlist_play', playlist }), { kind: 'playlist_play', playlist: daily.id });
  assert.deepEqual(activityBody({ kind: 'playlist_play', playlist, finished: { partial: false, completionId: 'run-42', points: 48200, durationSec: 1201.4 } }), { kind: 'playlist_play', playlist: daily.id, completed: true, partial: false, context: 'workout', completionId: 'run-42', score: { points: 48200 }, durationSec: 1201 });
  assert.equal(activityBody({ kind: 'playlist_play', playlist, finished: { partial: true, points: 9, durationSec: null } }).partial, true);
  const run = { title: 'Daily', grade: 'A', songs: [{ song: 'beatsaver:fb', score: 10 }] };
  assert.deepEqual(activityBody({ kind: 'playlist_play', playlist, finished: { partial: false, completionId: 'run-42', points: 48200, durationSec: 1201.4, run } }).run, run);
  // jc61: a run ended early or with skipped songs still carries its Results summary, but stays out of workouts and boards.
  const leaderboard = { mode: 'flow', difficulty: '3', provider: 'aerobeat', songs: [{ id: 'fb', points: 9 }] };
  for (const finished of [{ partial: true, completionId: 'run-42', points: 9, durationSec: null, run, leaderboard }, { partial: true, points: 9, durationSec: null, run },
    { partial: false, points: 9, durationSec: null, run }, { partial: false, completionId: 'bad id', points: 9, durationSec: null, run, leaderboard }]) {
    const body = activityBody({ kind: 'playlist_play', playlist, finished });
    assert.deepEqual(body.run, run, 'every finished run names its summary');
    assert.equal('completionId' in body || 'context' in body || 'leaderboard' in body, false, 'only a full workout is a workout');
  }
  assert.equal('run' in activityBody({ kind: 'playlist_play', playlist, finished: { partial: false, completionId: 'run-42', points: 9, durationSec: null } }), false);
  // enm7/jc61: a partial finish names its run so the server can grade that run's history row; a full finish and a bad id do not.
  assert.equal(activityBody({ kind: 'playlist_play', playlist, finished: { partial: true, runId: 'run-42', points: 9, durationSec: null, run } }).runId, 'run-42');
  for (const finished of [{ partial: false, completionId: 'run-42', runId: 'run-42', points: 9, durationSec: null }, { partial: true, runId: 'bad id', points: 9, durationSec: null }, { partial: true, runId: 42, points: 9, durationSec: null }])
    assert.equal('runId' in activityBody({ kind: 'playlist_play', playlist, finished }), false);
  assert.deepEqual(activityBody({ kind: 'song_play', playlist, map: playlist.maps[3], end: 'completed', score: 4200, maxCombo: 31, durationSec: 270.6, xr: true }), { kind: 'song_play', song: 'beatsaver:fb', playlist: daily.id, completed: true, input: 'vr', durationSec: 271, score: { points: 4200, combo: 31 } });
  // kp69: a song played in an AR session records input "ar".
  assert.equal(activityBody({ kind: 'song_play', playlist, map: playlist.maps[3], end: 'completed', score: 1, maxCombo: 1, durationSec: 1, xr: true, xrMode: 'ar' }).input, 'ar');
  const guest = fakeFetch({}); recordActivity(createApiClient({ fetch: guest.impl }), { kind: 'playlist_play', playlist }); assert.equal(guest.calls.length, 0);
  const signed = fakeFetch({ '/v1/activity': () => { throw new TypeError('offline'); } });
  recordActivity(createApiClient({ fetch: signed.impl, getToken: () => 'tok' }), { kind: 'playlist_play', playlist }); await turn();
  assert.equal(signed.calls[0].method, 'POST'); assert.equal(signed.calls[0].auth, 'Bearer tok'); assert.deepEqual(signed.calls[0].body, { kind: 'playlist_play', playlist: daily.id });
});

test('playlistFinished sends Results fields alongside points only on a full playlist', async () => {
  const playlist = toMenuPlaylist(daily);
  const transport = fakeFetch({ '/v1/activity': { status: 201, body: {} } });
  const api = createApiContent({ game: {}, say() {}, fetch: transport.impl, signedIn: () => true, getToken: async () => 'token' });
  const awards = { grade: 'A+', accuracy: 100, feverKept: false };
  const finish = { partial: false, completionId: 'finish-42', points: 35, durationSec: 10, awards };
  await api.playlistFinished(playlist, finish);
  await api.playlistFinished(playlist, { ...finish, partial: true });
  await api.playlistFinished({ ...playlist, singleSong: true }, finish);
  assert.deepEqual(transport.calls.map(call => call.body.score), [{ points: 35, ...awards }, { points: 35 }, { points: 35 }]);
});

test('playlistFinished posts leaderboard only on complete signed-in activity', async () => {
  const playlist = toMenuPlaylist({ id: 'unit', songs: [{ provider: 'beatsaver', mapId: 'F2' }] });
  const leaderboard = { mode: 'mixed', difficulty: 'auto', provider: 'aerobeat', songs: [{ id: 'F2', points: 35, difficulty: '3' }] };
  const completionId = 'finish-42';
  const finish = { partial: false, points: 35, durationSec: 10.4, leaderboard, completionId };
  const transport = fakeFetch({ '/v1/activity': { status: 200, body: {} } });
  const options = { game: {}, say() {}, fetch: transport.impl };
  await createApiContent(options).playlistFinished(playlist, finish);
  assert.equal(transport.calls.length, 0);
  const api = createApiContent({ ...options, signedIn: () => true, getToken: async () => 'token' });
  await api.playlistFinished(playlist, finish);
  await api.playlistFinished(playlist, { ...finish, partial: true });
  const base = { kind: 'playlist_play', playlist: 'unit', completed: true, score: { points: 35 }, durationSec: 10 };
  await api.playlistFinished(playlist, finish);
  await api.playlistFinished(playlist, { ...finish, points: 36 });
  await api.playlistFinished(playlist, { ...finish, completionId: undefined });
  const workout = { ...base, partial: false, context: 'workout', completionId };
  const ranked = { ...workout, leaderboard };
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (const { url, method, body } of transport.calls) {
    const request = new URL(url);
    assert.equal(method, 'POST');
    assert.equal(request.pathname, '/v1/activity');
    assert.deepEqual([...request.searchParams], body.context === 'workout' ? [['tz', tz]] : []);
  }
  assert.deepEqual(transport.calls.map(call => call.body), [ranked, { ...base, partial: true }, ranked,
    { ...workout, score: { points: 36 } }, { ...base, partial: false }]);
});

test('premium archive sorts newest first; private For You is not requested for guests; errors stay empty', async () => {
  const p = (id, date) => ({ ...daily, id, title: id, date });
  const routes = { '/v1/playlists': { status: 200, body: { playlists: [p('old', '2026-11-01'), p('new', '2026-11-30'), { ...p('empty', '2026-12-01'), songs: [] }] } }, '/v1/playlists/mine': { status: 200, body: { playlists: [{ slot: 'recommended', title: 'Recommended', playlist: p('rec', '2026-11-15') }, { slot: 'popular', title: 'Popular', playlist: null }] } } };
  const got = await fetchPremiumPlaylists(async path => routes[path]);
  assert.deepEqual(got.archive.map(row => row.id), ['new', 'old']); assert.deepEqual(got.forYou.map(row => [row.slot, row.title, row.playlist.id]), [['recommended', 'Recommended', 'rec']]);
  assert.deepEqual(await fetchPremiumPlaylists(async () => { throw new Error('denied'); }), { archive: [], forYou: [] });
  const paths = []; const guest = await fetchPremiumPlaylists(async path => { paths.push(path); return routes[path]; }, { signedIn: false });
  assert.deepEqual(paths, ['/v1/playlists']); assert.deepEqual(guest.archive.map(row => row.id), ['new', 'old']); assert.deepEqual(guest.forYou, []);
});

// aerobeat-web-assembly-8bunx: the real app background download and its fallback
// preparation share one pick/job identity per song. A provider ZIP failure after
// a successful selection must not make the fallback POST /v1/picks again.
for (const kind of ['selected-done', 'selected-job', 'ordinary-job']) test(`fallback after a failed background ZIP reuses the ${kind} pick without a second POST`, async () => {
  const fixture = await sourceAudioFixture(), recipe = kind === 'ordinary-job' ? null : selectedRecipe('90', 'mixed', true);
  const selector = recipe && JSON.stringify(recipe.musicalVariants);
  const location = `/v1/requests/unit-job${selector ? `?musicalVariants=${encodeURIComponent(selector)}` : ''}`;
  const final = recipe ? finalIdentity(recipe, fixture.bundle) : { state: 'done', chartKey: 'ordinary-key', packageSha256: 'service-digest' };
  let posts = 0, zips = 0, packages = 0;
  const transport = sourceTransport(fixture, { recipe, override: (input, options) => {
    const url = new URL(input);
    if (String(input) === sourceDownloadUrl) return ++zips === 1 ? new Response('unit ZIP outage', { status: 404 }) : null;
    if (options.method === 'POST') {
      posts++;
      return kind === 'selected-done' ? Response.json(final) : Response.json({ state: 'queued', ...(recipe && { selectedMusicalProfile: recipe.musicalVariants }) }, { status: 202, headers: { location } });
    }
    if (url.pathname === '/v1/requests/unit-job') return Response.json(final);
    if (!recipe && url.pathname.endsWith('/package') && ++packages === 1) return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  const imported = { collectionId: 'fallback', packageId: fixture.bundle.packages[0].packageId };
  const content = createApiContent({ fetch: transport.fetch, getToken: () => 'unit-token', signedIn: () => true, say() {}, pick: noFallback,
    game: { prepareConvertedSong: async () => imported } });
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const source = app.slice(app.indexOf('function workoutSongKey('), app.indexOf('const inbox = createInbox('));
  const current = { id: 'current' }, run = { purpose: 'play', position: 0, map: current, queue: [current, map],
    recipe: recipe ?? { musicalVariants: { profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false } } };
  const state = { run, athleteTier: 'paid' }, warnings = [];
  const { prepareWorkoutSong, downloadRemainingSongs } = vm.runInNewContext(`${source}; ({ prepareWorkoutSong, downloadRemainingSongs })`, {
    apiContent: content, songChartChoice, selectedApiRecipe, effectiveAthleteDifficulty, initialPreparedDifficulty, songPreparationWait, preparationFailureDetails,
    AbortController, DOMException, JSON, Map, menu: null, state, vertical: { previewAuthGeneration: 1 }, calibrationUi: { generation: 1 },
    game: { connectedGeneration: 1 }, nextSong: { holds: () => false }, workoutVideo: async () => null,
    console: { warn: (...args) => warnings.push(args) } });
  await downloadRemainingSongs(run, 'playlist');
  assert.equal(zips, 1, 'the background download reached the provider ZIP');
  assert.equal(run.downloads.has(map), false, 'the failed download staged nothing');
  assert.equal(warnings.length, 1, 'the ZIP failure is logged, not fatal');
  assert.equal(posts, 1, 'the selection succeeded once before the ZIP failed');
  const selection = await prepareWorkoutSong(map, 'playlist', { signal: new AbortController().signal, background: false, onProgress() {} }, run);
  assert.equal(selection.packageId, imported.packageId);
  assert.equal(selection.chartKey, final.chartKey);
  assert.equal(zips, 2, 'the fallback fetched the provider ZIP again');
  assert.equal(posts, 1, 'the fallback reuses the same pick/job: no second POST /v1/picks');
  // One-shot reuse: an athlete Retry of this song prepares fresh, never a stale identity.
  assert.equal(run.downloadRequests.has(map), false);
  if (kind === 'selected-done') {
    await prepareWorkoutSong(map, 'playlist', { signal: new AbortController().signal, background: false, onProgress() {} }, run);
    assert.equal(posts, 2, 'Retry submits its own pick');
  }
});

// aerobeat-web-assembly-p9e00: Preview stores other already generated variants'
// raw package bytes GET-only; a later choice reads them instead of the network.
function variantCache(t) {
  const entries = new Map(), previous = globalThis.caches;
  t.after(() => { if (previous === undefined) delete globalThis.caches; else globalThis.caches = previous; });
  globalThis.caches = { open: async name => { assert.equal(name, 'aerobeat-workout-v1'); return {
    match: async key => entries.get(String(key))?.clone(), keys: async () => [...entries.keys()].map(url => ({ url })),
    put: async (key, value) => { entries.delete(String(key)); entries.set(String(key), new Response(await value.arrayBuffer(), { headers: value.headers })); },
    delete: async key => entries.delete(String(key)) }; } };
  return entries;
}
function variantTransport(fixture, { miss = [], signedIn = true, metadata = {} } = {}) {
  const calls = [];
  const fetch = async (input, options = {}) => {
    const url = new URL(input), selector = url.searchParams.get('musicalVariants');
    calls.push({ url, method: options.method ?? 'GET', auth: new Headers(options.headers).get('authorization') });
    const provider = providerZipResponse(input, options, fixture.archive);
    if (provider) return provider;
    if (options.method === 'POST') assert.fail('Preview variants never POST');
    const variants = JSON.parse(selector ?? 'null');
    if (variants && miss.includes(`${variants.mode}/${variants.lane}/${variants.knees}`)) {
      return miss.indexOf(`${variants.mode}/${variants.lane}/${variants.knees}`) % 2 ? Response.json({ code: 'forbidden_tier' }, { status: 403 }) : Response.json({ cache: 'miss' }, { status: 404 });
    }
    if (url.pathname.endsWith('/package')) return Response.json(fixture.bundle);
    return Response.json({ cache: 'hit', ...finalIdentity({ musicalVariants: variants }, fixture.bundle), ...metadata });
  };
  let imports = 0;
  const content = createApiContent({ fetch, getToken: () => signedIn ? 'unit-token' : null, signedIn: () => signedIn, say() {}, pick: noFallback,
    game: { prepareConvertedSong: async bundle => { imports++; return { collectionId: 'variant', packageId: bundle.packages[0].packageId }; } } });
  return { calls, content, imports: () => imports };
}
const variant = (mode, lane, knees) => ({ mode, lane, knees });

test('background cache keeps the requested selector when lane changes are unavailable', async t => {
  const entries = variantCache(t), fixture = await sourceAudioFixture();
  const h = variantTransport(fixture, { metadata: { laneChangesAvailable: false } });
  assert.equal(await h.content.cacheVariants(map, [variant('mixed', '90', true)], new AbortController().signal), 1);
  assert.equal(entries.size, 1);
  const key = new URL([...entries.keys()][0]);
  assert.deepEqual(JSON.parse(key.searchParams.get('musicalVariants')), selectedRecipe('90', 'mixed', true).musicalVariants);
});

test('background variants are GET-only, never imported, and a miss or denial is skipped silently', async t => {
  const entries = variantCache(t), fixture = await sourceAudioFixture();
  const h = variantTransport(fixture, { miss: ['boxing/off/false', 'boxing/off/true'] });
  const list = [variant('mixed', 'off', true), variant('boxing', 'off', false), variant('boxing', 'off', true), variant('flow', 'off', true)];
  assert.equal(await h.content.cacheVariants(map, list, new AbortController().signal), 2);
  assert.ok(h.calls.every(call => call.method === 'GET'));
  assert.equal(h.imports(), 0, 'no background import');
  assert.equal(h.calls.some(call => call.url.href === sourceDownloadUrl), false, 'shared audio is never fetched again');
  assert.ok(h.calls.every(call => call.auth === 'Bearer unit-token'), 'selected variant reads keep the bearer');
  assert.deepEqual(h.calls.filter(call => call.url.pathname.endsWith('/package')).map(call => JSON.parse(call.url.searchParams.get('musicalVariants')).mode), ['mixed', 'flow']);
  const keys = [...entries.keys()];
  assert.equal(keys.length, 2);
  assert.ok(keys.every(key => key.startsWith('https://aerobeat.invalid/selected/') && key.includes('musicalVariants=')), 'each key includes its selector');
  // A second pass finds both entries: only metadata GETs, no package bytes again.
  const before = h.calls.length;
  assert.equal(await h.content.cacheVariants(map, [list[0], list[3]], new AbortController().signal), 2);
  assert.equal(h.calls.slice(before).some(call => call.url.pathname.endsWith('/package')), false);
});

test('background variants are compressed by the page worker, or here when it has no answer (66iaw)', async t => {
  const key = Symbol.for('aerobeat.web-assembly.package-gzip'), asked = [];
  t.after(() => { delete globalThis[key]; });
  for (const answers of [true, false]) {
    const entries = variantCache(t), fixture = await sourceAudioFixture(), h = variantTransport(fixture);
    globalThis[key] = async body => { asked.push(body); return answers ? new Response(body.stream().pipeThrough(new CompressionStream('gzip'))).blob() : undefined; };
    assert.equal(await h.content.cacheVariants(map, [variant('boxing', 'off', true)], new AbortController().signal), 1);
    const [stored] = entries.values();
    assert.equal(stored.headers.get('x-aerobeat-encoding'), 'gzip');
    assert.deepEqual(await new Response(stored.body.pipeThrough(new DecompressionStream('gzip'))).json(), fixture.bundle);
  }
  assert.equal(asked.length, 2);
  assert.ok(asked.every(body => body instanceof Blob));
});

test('Guest gets no background variant GETs', async t => {
  variantCache(t);
  const h = variantTransport(await sourceAudioFixture(), { signedIn: false });
  assert.equal(await h.content.cacheVariants(map, [variant('mixed', 'off', true)], new AbortController().signal), 0);
  assert.equal(h.calls.length, 0);
});

test('aborting the variant queue keeps completed entries and fetches nothing more', async t => {
  const entries = variantCache(t), fixture = await sourceAudioFixture(), controller = new AbortController();
  const h = variantTransport(fixture);
  let packages = 0;
  const open = globalThis.caches.open;
  globalThis.caches.open = async name => { const cache = await open(name); return { ...cache, put: async (key, value) => { await cache.put(key, value); if (++packages === 1) controller.abort(); } }; };
  assert.equal(await h.content.cacheVariants(map, [variant('mixed', 'off', true), variant('boxing', 'off', true), variant('flow', 'off', true)], controller.signal), 0);
  assert.equal(entries.size, 1, 'the completed download stays');
  assert.equal(h.calls.filter(call => call.url.pathname.endsWith('/package')).length, 1, 'no download after abort');
});

test('a choice whose variant is cached imports it once with no network package GET', async t => {
  variantCache(t);
  const fixture = await sourceAudioFixture(), h = variantTransport(fixture);
  await h.content.cacheVariants(map, [variant('boxing', 'off', true)], new AbortController().signal);
  const before = h.calls.length;
  const result = await h.content.prepare(map, 'playlist', { recipe: selectedRecipe('off', 'boxing', true), readOnly: true, signal: new AbortController().signal, background: true });
  const later = h.calls.slice(before);
  assert.equal(h.imports(), 1, 'exactly one import: the chosen variant');
  assert.equal(result.packageId, fixture.bundle.packages[0].packageId);
  assert.equal(later.some(call => call.url.pathname.endsWith('/package')), false, 'package bytes come from the cache');
  assert.ok(later.every(call => call.method === 'GET'));
  // A variant from another profile is a different key: Mixed still reads the network.
  await h.content.prepare(map, 'playlist', { recipe: selectedRecipe('off', 'mixed', true), readOnly: true, signal: new AbortController().signal, background: true });
  assert.equal(h.calls.slice(before).filter(call => call.url.pathname.endsWith('/package')).length, 1);
});

test('variant package cache evicts whole oldest songs at the cap and never audio', async t => {
  const entries = variantCache(t), fixture = await sourceAudioFixture();
  const audioKey = 'https://aerobeat.invalid/beatsaver-audio/old/hash';
  entries.set(audioKey, new Response('audio'));
  for (const song of ['old1', 'old2', 'old3', 'old4']) for (let i = 0; i < 16; i++) {
    entries.set(`https://aerobeat.invalid/selected/d${i}/v1/maps/beatsaver/${song}/package?musicalVariants=${i}`, new Response('{}'));
  }
  const h = variantTransport(fixture);
  assert.equal(await h.content.cacheVariants(map, [variant('mixed', 'off', true), variant('boxing', 'off', true)], new AbortController().signal), 2);
  const charts = [...entries.keys()].filter(key => key.includes('/selected/'));
  assert.ok(charts.length <= 64, `${charts.length} entries`);
  assert.equal(charts.some(key => key.includes('/old1/')), false, 'all of the oldest song goes together');
  assert.equal(charts.filter(key => key.includes('/old2/')).length, 16, 'newer songs stay whole');
  assert.equal(charts.filter(key => key.includes(`/${map.mapId}/`)).length, 2, 'the current song stays');
  assert.ok(entries.has(audioKey), 'audio is never evicted by the chart cap');
});

test('a cancel after the variant write commits still trims the cache to the cap', async t => {
  const entries = variantCache(t), fixture = await sourceAudioFixture(), controller = new AbortController();
  for (const song of ['old1', 'old2', 'old3', 'old4']) for (let i = 0; i < 16; i++) {
    entries.set(`https://aerobeat.invalid/selected/d${i}/v1/maps/beatsaver/${song}/package?musicalVariants=${i}`, new Response('{}'));
  }
  const h = variantTransport(fixture);
  const open = globalThis.caches.open;
  globalThis.caches.open = async name => { const cache = await open(name); return { ...cache, put: async (key, value) => { await cache.put(key, value); controller.abort(); } }; };
  await h.content.cacheVariants(map, [variant('mixed', 'off', true)], controller.signal);
  for (let i = 0; i < 20; i++) await new Promise(resolve => setTimeout(resolve, 0));
  const charts = [...entries.keys()].filter(key => key.includes('/selected/'));
  assert.equal(charts.length, 49, 'the oldest whole song goes even though the caller cancelled');
  assert.equal(charts.some(key => key.includes('/old1/')), false);
  assert.equal(charts.filter(key => key.includes(`/${map.mapId}/`)).length, 1, 'the committed entry stays');
});

test('new digests for the protected song replace its old entries and still count toward the cap', async t => {
  const entries = variantCache(t), fixture = await sourceAudioFixture();
  const h = variantTransport(fixture);
  await h.content.cacheVariants(map, [variant('mixed', 'off', true)], new AbortController().signal);
  const [written] = [...entries.keys()];
  const prefix = 'https://aerobeat.invalid/selected/', path = written.slice(written.indexOf('/', prefix.length));
  entries.clear();
  // Digest churn on the same package path: each old digest is a stale copy.
  for (let i = 0; i < 70; i++) entries.set(`${prefix}churn${i}${path}`, new Response('{}'));
  await h.content.cacheVariants(map, [variant('mixed', 'off', true)], new AbortController().signal);
  assert.deepEqual([...entries.keys()], [written], 'only the current digest remains for that path');
  // Many other variants of the protected song alone still respect the cap.
  entries.clear();
  for (let i = 0; i < 70; i++) entries.set(`${prefix}d${i}/v1/maps/beatsaver/${map.mapId}/package?musicalVariants=${i}`, new Response('{}'));
  await h.content.cacheVariants(map, [variant('boxing', 'off', true)], new AbortController().signal);
  const charts = [...entries.keys()].filter(key => key.startsWith(prefix));
  assert.equal(charts.length, 64);
  assert.ok(charts.at(-1).includes('boxing'), 'the entry just written stays');
  assert.equal(entries.has(`${prefix}d0/v1/maps/beatsaver/${map.mapId}/package?musicalVariants=0`), false, 'its oldest entries go first');
});

// aerobeat-web-assembly-wky7j: a background (download/lookahead) preparation of an
// ordinary signed-in BeatSaver song GETs its package first. A miss POSTs once
// through the normal job path; a hit defers its activity pick until the song plays.
function pickTransport(fixture, { miss: initialMiss = false, gate } = {}) {
  const order = []; let packages = 0, miss = initialMiss;
  const transport = sourceTransport(fixture, { override: async (input, options) => {
    const path = new URL(input).pathname;
    if (options.method === 'POST') {
      order.push('POST');
      assert.deepEqual(JSON.parse(options.body), { provider: map.provider, mapId: map.mapId, via: 'daily' });
      return miss ? Response.json({ state: 'queued' }, { status: 202, headers: { location: '/v1/requests/wky7j' } })
        : Response.json({ state: 'done', chartKey: 'cached', packageSha256: 'cached-digest' });
    }
    if (path === '/v1/requests/wky7j') { order.push('JOB'); return Response.json({ state: 'done', chartKey: 'miss-key', packageSha256: 'service-digest' }); }
    if (path.endsWith('/package')) {
      order.push('GET');
      if (gate) await gate;
      if (miss && ++packages === 1) return Response.json({ code: 'provider_not_found' }, { status: 404 });
    }
  } });
  const content = createApiContent({ fetch: transport.fetch, getToken: () => 'unit-token', signedIn: () => true, say() {}, pick: noFallback,
    game: { prepareConvertedSong: async () => ({ collectionId: 'c', packageId: 'p' }) } });
  return { ...transport, content, order, posts: () => order.filter(step => step === 'POST').length, missNext() { miss = true; packages = 0; } };
}

for (const via of ['lookahead', 'download']) test(`background ${via} cache hit sends no pick while preparing; the deferred pick sends once`, async () => {
  const h = pickTransport(await sourceAudioFixture()), owed = [];
  const options = { signal: new AbortController().signal, background: true, deferPick: send => owed.push(send) };
  if (via === 'lookahead') await h.content.prepare(map, 'daily', options);
  else await (await h.content.download(map, 'daily', options))({ ...options, checkpoint: async () => {}, onProgress() {} });
  await turn();
  assert.equal(h.posts(), 0, 'no POST /v1/picks during background preparation of a cached song');
  assert.equal(owed.length, 1, 'the cached song owes exactly one activity pick');
  owed[0](); await turn();
  assert.equal(h.posts(), 1, 'the deferred pick sends the one activity pick');
});

for (const via of ['lookahead', 'download']) test(`background ${via} cache miss POSTs exactly once, after the package GET`, async () => {
  const h = pickTransport(await sourceAudioFixture(), { miss: true }), owed = [];
  const options = { signal: new AbortController().signal, background: true, deferPick: send => owed.push(send) };
  if (via === 'lookahead') assert.equal((await h.content.prepare(map, 'daily', options)).chartKey, 'miss-key');
  else await (await h.content.download(map, 'daily', options))({ ...options, checkpoint: async () => {}, onProgress() {} });
  assert.deepEqual(h.order, ['GET', 'POST', 'JOB', 'GET']);
  assert.equal(owed.length, 0, 'the conversion request is the song\'s pick: nothing more is owed');
});

test('foreground ordinary preparation keeps its pick in parallel with the package GET', async () => {
  const gate = deferred(), h = pickTransport(await sourceAudioFixture(), { gate: gate.promise }), owed = [];
  const work = h.content.prepare(map, 'daily', { signal: new AbortController().signal, background: false, deferPick: send => owed.push(send) });
  for (let i = 0; i < 20 && h.order.length < 2; i++) await turn();
  assert.deepEqual([...h.order].sort(), ['GET', 'POST'], 'the pick is sent while the package GET is still in flight');
  gate.resolve(); await work;
  assert.equal(h.posts(), 1); assert.equal(owed.length, 0, 'foreground never defers');
});

test('the run sends a deferred cached pick once, when the song is taken for play', async () => {
  const h = pickTransport(await sourceAudioFixture());
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const play = app.slice(app.indexOf('async function playSong('), app.indexOf('async function playDownloaded('));
  const take = 'const selection = await nextSong.take(run, map, via, options);\n      check();\n';
  assert.ok(play.includes(take), 'the owed pick is sent right after the song is taken for play');
  const sendStart = play.indexOf(take) + take.length, send = play.slice(sendStart, play.indexOf('await coversReady;', sendStart));
  assert.match(send, /owedPicks/);
  const source = app.slice(app.indexOf('function workoutSongKey('), app.indexOf('const inbox = createInbox('));
  const load = run => vm.runInNewContext(`${source}; ({ prepareWorkoutSong, downloadRemainingSongs, played: (run, map) => { ${send} } })`, {
    apiContent: h.content, songChartChoice, selectedApiRecipe, effectiveAthleteDifficulty, initialPreparedDifficulty, songPreparationWait, preparationFailureDetails,
    AbortController, DOMException, JSON, Map, menu: null, state: { run, athleteTier: 'paid' }, vertical: { previewAuthGeneration: 1 }, calibrationUi: { generation: 1 },
    game: { connectedGeneration: 1 }, nextSong: { holds: () => false }, workoutVideo: async () => null, console });
  const make = () => {
    const current = { id: 'current' }, next = { ...map };
    return { next, run: { purpose: 'play', position: 0, map: current, queue: [current, next], recipe: { musicalVariants: { profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false } } } };
  };
  const live = background => ({ signal: new AbortController().signal, onProgress() {}, checkpoint: async () => {}, background });
  // 1. Run background download stages the cached song; its lookahead loads it; then it plays.
  {
    const { run, next } = make(), app = load(run);
    await app.downloadRemainingSongs(run, 'daily'); await turn();
    assert.ok(run.downloads.has(next)); assert.equal(h.posts(), 0, 'background download of a cached song sends no pick');
    await app.prepareWorkoutSong(next, 'daily', live(true), run); await turn();
    assert.equal(h.posts(), 0, 'its lookahead sends no pick either');
    app.played(run, next); app.played(run, next); await turn();
    assert.equal(h.posts(), 1, 'exactly one pick when the song plays');
  }
  // 2. Lookahead only (nothing staged), then the song plays.
  {
    const { run, next } = make(), app = load(run), before = h.posts();
    await app.prepareWorkoutSong(next, 'daily', live(true), run); await turn();
    assert.equal(h.posts(), before);
    app.played(run, next); app.played(run, next); await turn();
    assert.equal(h.posts(), before + 1);
  }
  // 3. An aborted lookahead's pick is not owed; the foreground preparation sends its own once.
  {
    const { run, next } = make(), app = load(run), before = h.posts(), controller = new AbortController();
    await app.prepareWorkoutSong(next, 'daily', { ...live(true), signal: controller.signal }, run); controller.abort();
    await app.prepareWorkoutSong(next, 'daily', live(false), run); await turn();
    assert.equal(h.posts(), before + 1, 'foreground sends its own pick in parallel, as before');
    app.played(run, next); await turn();
    assert.equal(h.posts(), before + 1, 'nothing more is owed');
  }
  // 4. A staged cached song whose run key then changes, and whose fresh lookahead misses:
  //    the conversion POST is the song's only pick; the stale owed pick is dropped.
  {
    const { run, next } = make(), app = load(run);
    await app.downloadRemainingSongs(run, 'daily'); await turn();
    const before = h.posts(); assert.equal(run.owedPicks.size, 1);
    run.downloads.get(next).key = 'stale';
    h.missNext();
    await app.prepareWorkoutSong(next, 'daily', live(true), run); await turn();
    assert.equal(h.posts(), before + 1, 'the miss POSTs once');
    app.played(run, next); await turn();
    assert.equal(h.posts(), before + 1, 'no stale owed pick is sent at play');
  }
});

test('a package read by the page worker still reaches the import as its whole original text', async t => {
  const key = Symbol.for('aerobeat.web-assembly.song-package'), { bundleSummary } = await import('../src/integration/package-summary.js');
  t.after(() => { delete globalThis[key]; });
  const fixture = await sourceAudioFixture(), selection = { collectionId: 'c', packageId: fixture.bundle.packages[0].packageId };
  for (const answers of [true, false]) {
    let asked = 0, seen;
    globalThis[key] = async text => { asked++; return answers ? bundleSummary(JSON.parse(text)) : undefined; };
    const { api } = sourceTransport(fixture);
    await prepareApiSong(api, map, { pick: async () => {}, importPackages: null, importConverted: async (bundle, _song, _source, options) => { seen = { bundle, options }; return selection; } }, () => {});
    assert.equal(asked, 1);
    assert.deepEqual(JSON.parse(seen.options.encodedFamilyJson), fixture.bundle);
    assert.deepEqual(seen.bundle, answers ? bundleSummary(fixture.bundle) : fixture.bundle);
  }
});
