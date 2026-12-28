// @ts-check
// Source-only provider ZIP and private FINAL v1 fixtures, not playable audio/device proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApiContent } from '../src/integration/api-content.js';
import { serverFinalFixture } from './server-final-fixture.js';
import { sourceAudioFixture, providerZipResponse, sha256 } from './source-audio-fixture.js';
import vm from 'node:vm';
import { createNextSongPreparation, songPreparationWait } from '../src/integration/next-song.js';
import { preparationFailureDetails } from '../src/integration/song-preparation.js';
import { createRunRecipe, selectedApiRecipe } from '../src/integration/run-recipe.js';
import { previewQueue } from '../src/integration/preview-order.js';
import { songChartChoice } from '../src/integration/preview-screen-model.js';
import { workoutPlaylist } from '../src/integration/playlist-scores.js';

function deferred() {
  let resolve;
  const promise = new Promise(yes => { resolve = yes; });
  return { promise, resolve };
}
const turn = () => new Promise(resolve => setImmediate(resolve));
const map = { id: '2144', provider: 'beatsaver', mapId: '2144', songName: 'Preview song' };
const recipe = (mode = 'flow', lane = 'off', knees = false) => ({ musicalVariants: { profile: 'selected-v1', mode, lane, knees } });
async function harness({ fetchResponse, provider = 'beatsaver' } = {}) {
  const { bundle, audio, archive, sourceDownloadUrl } = provider === 'beatsaver'
    ? await sourceAudioFixture('preview-exact-package', map.mapId)
    : { ...await serverFinalFixture('preview-exact-package'), archive: null, sourceDownloadUrl: null };
  if (provider !== 'beatsaver') bundle.audioManifest.source.provider = provider;
  const http = [], imports = [], signedUrl = 'https://audio.example/preview-final.ogg?signature=unit-signed';
  const selection = { collectionId: 'preview-exact-collection', packageId: bundle.packages[0].packageId };
  const game = { graph: { vendor: {
    getMapById: () => assert.fail('no vendor metadata'),
    acquireVersion: () => assert.fail('no Preview or Workout ZIP'),
  } }, async prepareConvertedSong(received, bytes, identity, options) {
    assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio);
    imports.push({ received, bytes, identity, options }); return selection;
  } };
  const finalFor = selected => ({ state: 'done', chartKey: 'preview-exact-chart', packageSha256: sha256(new TextEncoder().encode(JSON.stringify(bundle))), selectedMusicalProfile: selected });
  const content = createApiContent({ game, say() {}, signedIn: () => true, getToken: () => 'unit-preview-token', fetch: async (input, options = {}) => {
    const url = new URL(input), body = options.body ? JSON.parse(options.body) : null;
    http.push({ url, options, body });
    // Baseline BeatSaver packages are CDN-cacheable and never carry the athlete bearer;
    // selected (musicalVariants) package reads keep it for the service's tier check.
    const external = url.href === signedUrl || url.href === sourceDownloadUrl ||
      (provider === 'beatsaver' && url.pathname.endsWith('/package') && !url.searchParams.has('musicalVariants'));
    assert.equal(new Headers(options.headers).get('authorization'), external ? null : 'Bearer unit-preview-token');
    if (provider === 'beatsaver') assert.ok(!url.pathname.endsWith('/audio'), 'BeatSaver never uses the API audio proxy');
    if (fetchResponse) {
      const response = fetchResponse(url, options, body, { bundle, audio, finalFor });
      if (response !== undefined) return response;
    }
    if (archive) {
      const response = providerZipResponse(input, options, archive);
      if (response) return response;
    }
    if (url.href === signedUrl || (provider === 'youtube' && url.pathname.endsWith('/audio'))) return new Response(audio, { headers: { 'content-length': String(audio.length) } });
    if (options.method === 'POST') return Response.json(finalFor(body.recipe.musicalVariants));
    if (url.pathname.endsWith('/package')) return Response.json(bundle);
    if (url.pathname.endsWith('/audio')) {
      assert.equal(url.searchParams.get('as'), 'url', 'never follow a direct API audio redirect');
      return Response.json({ url: signedUrl });
    }
    return Response.json(finalFor(JSON.parse(url.searchParams.get('musicalVariants'))));
  } });
  return { content, bundle, audio, archive, sourceDownloadUrl, provider, selection, http, imports, signedUrl };
}
const prepare = (h, selected = recipe(), options = {}) => h.content.prepare({ ...map, provider: h.provider }, 'daily', { recipe: selected, background: false, ...options });

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
test('Workout download waits for native lookahead before importing and never repeats the pick', async t => {
  const h = await harness();
  // The background download stores encoded bytes only: no whole-package parse.
  const parse = JSON.parse, parsed = [];
  t.mock.method(JSON, 'parse', (text, ...rest) => { parsed.push(String(text).length); return parse(text, ...rest); });
  const load = await h.content.download(map, 'daily', { recipe: recipe(), signal: new AbortController().signal });
  const packageLength = JSON.stringify(h.bundle).length;
  assert.equal(parsed.includes(packageLength), false, 'download never parses the chart family');
  assert.ok(h.http.some(call => call.url.href === h.sourceDownloadUrl), 'source ZIP is fetched during the download');
  t.mock.restoreAll();
  assert.equal(h.imports.length, 0);
  assert.equal(h.http.filter(call => call.options.method === 'POST').length, 1);
  const count = h.http.length;
  await assert.rejects(load({ signal: AbortSignal.abort() }), { name: 'AbortError' });
  assert.equal(h.imports.length, 0);
  const selected = await load({ signal: new AbortController().signal, background: true, prewarmAudio: true, onProgress() {} });
  assert.deepEqual(selected, { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.equal(h.imports[0].options.encodedFamilyJson, JSON.stringify(h.bundle));
  assert.equal(h.imports[0].options.deferRefresh, true);
  assert.equal(h.http.length, count);
});

function appFunction(name) {
  const start = app.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, name);
  return app.slice(start, app.indexOf('\n}', start) + 2);
}
test('Workout retries only the missing background download and primes the exact staged song on advance', async () => {
  const h = previewApp();
  await h.start();
  const run = h.c.state.run, second = { ...map, mapId: 'second' }, third = { ...map, mapId: 'third' };
  run.queue = [map, second, third];
  const downloads = [], imports = [];
  h.c.apiContent.download = async (song, via, options) => {
    downloads.push(song.mapId);
    if (song === third && !options.resumeJob) {
      options.onProgress({ job: { location: 'job-3' } });
      throw new Error('pending');
    }
    return async next => { imports.push([song.mapId, next.prewarmAudio]); return song.mapId; };
  };
  // A background failure is logged, never thrown; run.downloaded stays unset.
  await h.c.downloadRemainingSongs(run, 'daily');
  assert.equal(run.downloaded, undefined);
  assert.equal(h.warnings.length, 1);
  await h.c.downloadRemainingSongs(run, 'daily');
  assert.equal(run.downloaded, true);
  assert.deepEqual(downloads, ['second', 'third', 'third']);
  assert.deepEqual(imports, []);
  const owner = vm.runInContext('nextSong', h.c);
  await owner.start(run, second, 'daily');
  assert.equal(await owner.take(run, second, 'daily'), 'second');
  assert.deepEqual(imports, [['second', true]]);
});

test('Workout stages each later enabled video once, falls back to artwork and stops quietly on cancellation', async () => {
  const h = previewApp();
  await h.start();
  const run = h.c.state.run, calls = [];
  const current = 'https://example.test/current.mp4', video = 'https://example.test/one.mp4', missing = 'https://example.test/missing.mp4';
  run.map = { video: current, library: true };
  run.queue = [run.map, ...[video, video, missing].map(video => ({ video, library: true }))];
  run.video = true;
  h.c.workoutVideo = async (url, signal) => {
    calls.push(url);
    assert.equal(signal, run.downloadController.signal);
    if (url === missing) throw new Error('unavailable');
    return new Blob(['encoded video']);
  };
  await h.c.downloadRemainingSongs(run, 'daily');
  assert.deepEqual(calls, [video, missing], 'the playing song keeps its streamed source');
  assert.equal(await run.videoFiles.get(video).text(), 'encoded video');
  assert.equal(run.videoFiles.get(missing), null);
  assert.equal(run.downloaded, true);
  run.downloaded = false;
  run.videoFiles.clear();
  h.c.workoutVideo = async (url, signal) => { run.downloadController.abort(); throw signal.reason; };
  await h.c.downloadRemainingSongs(run, 'daily');
  assert.equal(run.videoFiles.size, 0);
  assert.equal(run.downloaded, false);
  // A replaced run aborts quietly: no write into the old run, no warning.
  h.c.workoutVideo = async () => { h.c.state.run = { replaced: true }; return new Blob(['late']); };
  await h.c.downloadRemainingSongs(run, 'daily');
  assert.equal(run.videoFiles.size, 0);
  assert.equal(run.downloaded, false);
  assert.equal(h.warnings.length, 0);
});

test('song 2 lookahead joins the in-flight background download, and a failed download falls back to normal preparation', async () => {
  for (const outcome of ['staged', 'failed']) {
    const h = previewApp(async () => 'normal-selection');
    await h.start();
    const run = h.c.state.run, second = { ...map, mapId: 'second' };
    run.queue = [map, second];
    const fetched = deferred(), downloads = [], imports = [];
    h.c.apiContent.download = async song => {
      downloads.push(song.mapId);
      await fetched.promise;
      if (outcome === 'failed') throw new Error('network down');
      return async next => { imports.push(next.prewarmAudio); return 'staged-selection'; };
    };
    const background = h.c.downloadRemainingSongs(run, 'daily');
    await turn();
    const owner = vm.runInContext('nextSong', h.c), before = h.calls.length;
    // Song 1 ends before song 2 is downloaded: the foreground take waits, never fails.
    let settled = false;
    const taking = owner.take(run, second, 'daily').then(value => { settled = true; return value; });
    for (let i = 0; i < 8; i++) await turn();
    assert.equal(settled, false, `${outcome}: advance waits for the in-flight download`);
    assert.deepEqual(downloads, ['second'], `${outcome}: no second fetch while the download is in flight`);
    fetched.resolve();
    const selection = await taking;
    await background;
    if (outcome === 'staged') {
      assert.equal(selection, 'staged-selection');
      assert.deepEqual(imports, [false]);
      assert.equal(h.calls.length, before, 'staged song needs no second preparation');
      assert.equal(run.downloaded, true);
    } else {
      assert.equal(selection, 'normal-selection');
      assert.equal(h.calls.length, before + 1, 'normal preparation after a failed download');
      assert.equal(run.downloaded, undefined);
      assert.equal(h.warnings.length, 1);
    }
  }
});

function previewApp(prepareResult = async () => ({ collectionId: 'normal-family', packageId: 'normal-package' })) {
  const calls = [], consumed = [], played = [], warnings = [];
  const playlist = { id: 'daily', maps: [map] };
  const c = vm.createContext({
    createNextSongPreparation, songPreparationWait, preparationFailureDetails, AbortController, DOMException, console: { warn: (...args) => warnings.push(args) },
    workoutPlaylist, songChartChoice,
    createRunRecipe, selectedApiRecipe, previewQueue, videoEnabled: () => false, boardKey: value => value?.id ?? null, dataAccountId: () => 'athlete', crypto: globalThis.crypto,
    state: { mode: 'menu', run: null, athleteTier: 'admin' },
    vertical: { route: 'preview', playlist, difficulty: 'auto' },
    calibrationUi: { generation: 1, accountId: 'athlete', savedCommit: 'profile' },
    auth: { athlete: { athleteId: 'athlete' } }, menu: { xr: { active: true } },
    game: { graph: {}, connectedGeneration: 1, isConnected: true,
      refreshLibrary: async (...args) => consumed.push(args) },
    content: { playlistOfTheDay: playlist, sources: { playlistOfTheDay: 'api-daily' } },
    round5Host: { active: true }, starting: false, offlineOpening: { store() {}, pause() {} }, refreshScores() {},
    choices: { mode: 'mixed', lane: 'off', knees: false }, modifiers: { speed: 1, mirror: false, locked: false },
    snapshots: 0, previewChoices() { c.snapshots++; return c.choices; }, previewModifiers() { return c.modifiers; },
    paidWorkoutAccess: () => true, isThemePickerTier: () => false, admitWorkout: () => true,
    closeCalibrationForPlay: async () => true, applyPlaylistTheme: async () => {},
    apiContent: { isApiSong: () => true, playlistStarted() {}, prepare: async (song, via, options) => {
      calls.push({ song, via, options }); return prepareResult(options, calls.length);
    } },
    playSong: async run => { played.push(await vm.runInContext('nextSong.take(state.run, state.run.map, "daily")', c)); },
  });
  const binding = app.slice(app.indexOf('const nextSong = createNextSongPreparation('), app.indexOf('/** GET /v1/inbox'));
  vm.runInContext(binding + '\n' + ['clearPreviewPreparation', 'cachePreviewVariants', 'workoutPreparationSnapshot', 'matchingPreviewPreparation', 'speculativeFirstSong', 'previewPreparationKey', 'preparePreviewSong', 'syncPreviewPreparation', 'startRun'].map(appFunction).join('\n'), c);
  return { c, calls, consumed, played, warnings, playlist, preview: () => c.preparePreviewSong(),
    tick: () => c.preparePreviewSong(true),
    start: () => c.startRun('play', playlist, map, true, playlist.maps),
    clear: () => c.clearPreviewPreparation() };
}

for (const phase of ['cached', 'inflight']) test(`actual App promotes ${phase} Preview owner into Workout and consumes one normal selection`, async () => {
  const wait = deferred();
  const h = previewApp(async () => { if (phase === 'inflight') await wait.promise; return 'normal-selection'; });
  h.preview(); const owner = h.c.vertical.previewPreparation;
  for (let i = 0; i < 8; i++) await turn();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].via, 'daily'); assert.equal(h.calls[0].song, map);
  assert.deepEqual(h.calls[0].options.recipe.musicalVariants, owner.recipe.musicalVariants);
  assert.equal(h.calls[0].options.background, true); assert.equal(h.calls[0].options.deferRefresh, true);
  assert.equal(h.calls[0].options.prewarmAudio, true);
  assert.equal(h.calls[0].options.prewarmPrograms, true, 'Home/Preview warm the renderer programs before song 1');
  assert.ok(Object.isFrozen(owner.recipe)); assert.ok(Object.isFrozen(owner.settings.modifiers));
  assert.equal(h.c.state.run, null); assert.equal(h.consumed.length, 0); assert.equal(h.played.length, 0);
  h.preview(); assert.equal(h.c.vertical.previewPreparation, owner);
  const running = h.start(); await turn(); wait.resolve(); await running;
  assert.equal(h.c.state.run, owner); assert.equal(h.calls.length, 1);
  assert.deepEqual(h.played, ['normal-selection']); assert.equal(h.consumed.length, 1);
  assert.equal(h.consumed[0][1].autoSelect, false);
});

test('run-owned next-song lookahead decodes audio but never warms renderer programs mid-song', async () => {
  const h = previewApp(async () => 'next-selection');
  const run = { purpose: 'play', recipe: createRunRecipe({ mode: 'flow', lane: 'off', knees: false }), settings: Object.freeze({ difficulty: 'auto' }) };
  vm.runInContext('nextSong', h.c).start(run, map, 'playlist');
  for (let i = 0; i < 8; i++) await turn();
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].options.background, true); assert.equal(h.calls[0].options.readOnly, false);
  assert.equal(h.calls[0].options.prewarmAudio, true, 'off-thread decode keeps advance instant');
  assert.equal('prewarmPrograms' in h.calls[0].options, false, 'no shader/GPU warm while a song plays');
});

// aerobeat-web-assembly-js4ie: only an open Preview starts or replaces song-1 prep.
function homeApp(prepareResult) {
  const h = previewApp(prepareResult);
  Object.assign(h.c.vertical, { route: 'home', playlist: null });
  h.c.choices = { mode: 'flow', lane: 'off', knees: false };
  // What selectPlaylist() sets when a Preview opens.
  h.openPreview = (playlist = h.playlist) => {
    Object.assign(h.c.vertical, { route: 'preview', playlist, charts: h.c.vertical.charts ?? 'aerobeat', previewOrder: undefined, songEdits: undefined });
    h.preview();
  };
  return h;
}

test('Home starts no song-1 prep, even with the Daily published', async () => {
  const h = homeApp(async () => 'home-selection');
  h.preview(); for (let i = 0; i < 90; i++) h.tick();
  for (let i = 0; i < 8; i++) await turn();
  assert.equal(h.c.vertical.previewPreparation ?? null, null, 'Home owns no preparation');
  assert.equal(h.calls.length, 0, 'Home sends no prepare request');
});

for (const away of ['home', 'settings', 'library']) test(`Preview A → ${away} keeps A's prep and returning to A reuses it`, async () => {
  const h = homeApp(async () => 'a-selection');
  h.openPreview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation;
  assert.ok(owner, 'opening Preview A starts prep'); assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].via, 'daily', 'the Daily opened in Preview keeps via daily');
  h.c.vertical.route = away; h.preview(); for (let i = 0; i < 10; i++) h.tick();
  // Even an inadmissible change away from Preview neither clears nor starts.
  h.c.vertical.difficulty = 4; h.preview(); h.tick();
  assert.equal(h.c.vertical.previewPreparation, owner, `${away} leaves the owner untouched`);
  assert.equal(h.calls[0].options.signal.aborted, false, `${away} does not abort A`);
  h.c.vertical.difficulty = 'auto';
  h.openPreview(); h.tick();
  assert.equal(h.c.vertical.previewPreparation, owner, 'returning to A reuses the same owner');
  assert.equal(h.calls.length, 1, 'no second start');
  const running = h.start(); await running;
  assert.equal(h.c.state.run, owner); assert.equal(h.calls.length, 1, 'Workout reuses A');
  assert.deepEqual(h.played, ['a-selection']);
});

test('Preview B after A aborts A and starts B', async () => {
  const wait = deferred(); const h = homeApp(async () => wait.promise);
  h.openPreview(); for (let i = 0; i < 8; i++) await turn();
  const signal = h.calls[0].options.signal;
  h.c.vertical.route = 'home'; h.preview();
  assert.equal(signal.aborted, false);
  const other = { id: 'other', maps: [{ ...map, id: 'other-song' }] };
  h.openPreview(other); for (let i = 0; i < 8; i++) await turn();
  assert.equal(signal.aborted, true, 'one speculative song at a time');
  assert.equal(h.calls.length, 2); assert.equal(h.calls[1].song.id, 'other-song');
  assert.equal(h.calls[1].via, 'playlist'); assert.equal(h.c.vertical.previewPreparation.playlist, other);
  wait.resolve('late');
});

test('Workout with settings changed after leaving Preview re-prepares via the fresh snapshot', async () => {
  const h = homeApp(async () => 'selection');
  h.openPreview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation;
  h.c.vertical.route = 'settings'; h.c.vertical.difficulty = 4; h.preview(); h.tick();
  assert.equal(h.c.vertical.previewPreparation, owner, 'Settings leaves the now-stale owner');
  h.c.vertical.route = 'preview';
  await h.start();
  assert.notEqual(h.c.state.run, owner); assert.equal(h.calls.length, 2);
  assert.equal(h.calls[0].options.signal.aborted, true, 'Workout cleared the stale owner');
  assert.equal(h.calls[1].options.background, false); assert.equal(h.c.state.run.settings.difficulty, 4);
});

test('Preview frame ticks skip unchanged state and restart only on a real change', async () => {
  const h = homeApp(async () => 'preview-selection');
  h.openPreview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation, built = h.c.snapshots;
  for (let i = 0; i < 90; i++) h.tick();
  assert.equal(h.c.snapshots, built, 'no snapshot work on unchanged frames');
  assert.equal(h.c.vertical.previewPreparation, owner); assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].options.signal.aborted, false);
  h.c.vertical.difficulty = 4; h.tick();
  assert.equal(h.c.snapshots, built + 1, 'a keyed change recomputes on the next frame');
  assert.notEqual(h.c.vertical.previewPreparation, owner); assert.equal(h.calls[0].options.signal.aborted, true);
  const replaced = h.c.vertical.previewPreparation, rebuilt = h.c.snapshots;
  h.preview(); assert.equal(h.c.snapshots, rebuilt + 1, 'non-tick callers always recompute');
  assert.equal(h.c.vertical.previewPreparation, replaced, 'and reuse a matching owner');
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  assert.match(app, /if \(route\.startsWith\("setup"\)\) clearPreviewPreparation\(\);/, 'only Setup releases it on navigation');
});

test('Preview prep is cleared and not started for inadmissible choices', async () => {
  for (const block of ['mouse', 'disconnected', 'inactive-host', 'lane-without-xr', 'unpaid-recipe']) {
    const g = homeApp(async () => new Promise(() => {}));
    g.openPreview(); for (let i = 0; i < 8; i++) await turn();
    const signal = g.calls[0].options.signal;
    if (block === 'mouse') g.c.vertical.input = 'mouse';
    if (block === 'disconnected') g.c.game.isConnected = false;
    if (block === 'inactive-host') g.c.round5Host.active = false;
    if (block === 'lane-without-xr') { g.c.menu.xr.active = false; g.c.choices = { mode: 'flow', lane: '90', knees: false }; }
    if (block === 'unpaid-recipe') { g.c.paidWorkoutAccess = () => false; g.c.choices = { mode: 'boxing', lane: 'off', knees: false }; }
    g.preview(); for (let i = 0; i < 8; i++) await turn();
    assert.equal(g.c.vertical.previewPreparation ?? null, null, block); assert.equal(signal.aborted, true, block);
    assert.equal(g.calls.length, 1, `${block}: no new start`);
  }
});

for (const phase of ['cached', 'inflight']) test(`ordinary Flow to Boxing replaces ${phase} preparation while Workout captures Boxing`, async () => {
  const wait = deferred();
  const h = previewApp(async ({ recipe }) => {
    if (!recipe && phase === 'inflight') await wait.promise;
    return recipe ? 'selected-boxing' : 'ordinary-flow';
  });
  h.c.choices = { mode: 'flow', lane: 'off', knees: false };
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation, original = owner.recipe;
  assert.equal(h.calls[0].options.recipe, undefined);
  assert.equal(vm.runInContext('nextSong', h.c).ready(owner, map), phase === 'cached');
  h.c.choices = { mode: 'boxing', lane: 'off', knees: false };
  if (phase === 'cached') h.preview();
  const previewAtStart = h.c.vertical.previewPreparation;
  const starting = h.start(); await turn(); wait.resolve(); await starting;
  assert.equal(h.calls.length, 2); assert.notEqual(h.c.state.run, owner);
  assert.equal(owner.recipe, original);
  assert.equal(original.musicalVariants.mode, 'flow', 'previous frozen snapshot was not mutated');
  assert.deepEqual(h.c.state.run.recipe, recipe('boxing'));
  assert.ok(Object.isFrozen(h.c.state.run.recipe)); assert.equal(h.calls[0].options.signal.aborted, true);
  assert.equal(h.calls[1].options.recipe, h.c.state.run.recipe, 'Boxing requires the selected stance package');
  assert.equal(h.calls[1].options.background, phase === 'cached');
  assert.equal(h.calls[1].options.signal.aborted, false);
  assert.deepEqual(h.played, ['selected-boxing']);
  if (phase === 'cached') {
    assert.equal(h.c.state.run, previewAtStart, 'Workout promotes the replacement Preview owner');
    assert.equal(h.consumed.length, 1);
    assert.equal(h.consumed[0][1].preparedSelection, 'selected-boxing');
  } else assert.equal(h.consumed.length, 0, 'replacement foreground prepare owns refresh');
});

for (const change of ['playlist', 'recipe', 'settings', 'athlete', 'tier', 'auth', 'profile', 'connection', 'graph', 'host']) test(`actual App cancels Preview on ${change} and ignores its late result`, async () => {
  const wait = deferred(); const h = previewApp(async () => wait.promise);
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const old = h.c.vertical.previewPreparation, signal = h.calls[0].options.signal;
  if (change === 'playlist') h.c.vertical.playlist = { ...h.c.vertical.playlist };
  if (change === 'recipe') h.c.choices = { ...h.c.choices, knees: true };
  if (change === 'settings') h.c.vertical.difficulty = 3;
  if (change === 'athlete') h.c.auth.athlete = { athleteId: 'other' };
  if (change === 'tier') h.c.state.athleteTier = 'paid';
  if (change === 'auth') h.c.vertical.previewAuthGeneration = 1;
  if (change === 'profile') h.c.calibrationUi.generation++;
  if (change === 'connection') h.c.game.connectedGeneration++;
  if (change === 'graph') h.c.game.graph = {};
  if (change === 'host') h.c.menu = { xr: { active: true } };
  h.preview(); assert.equal(signal.aborted, true); assert.notEqual(h.c.vertical.previewPreparation, old);
  wait.resolve('obsolete'); await turn(); h.clear();
  assert.equal(h.c.state.run, null); assert.equal(h.played.length, 0); assert.equal(h.consumed.length, 0);
});

for (const change of ['recipe', 'settings', 'profile', 'connection']) test(`actual App starts fresh when ${change} no longer matches at Workout`, async () => {
  const h = previewApp(); h.preview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation;
  if (change === 'recipe') h.c.choices = { ...h.c.choices, lane: '360' };
  if (change === 'settings') h.c.vertical.difficulty = 4;
  if (change === 'profile') h.c.calibrationUi.savedCommit = 'new-profile';
  if (change === 'connection') h.c.game.connectedGeneration++;
  await h.start();
  assert.notEqual(h.c.state.run, owner); assert.equal(h.calls.length, 2);
  assert.equal(h.calls[0].options.signal.aborted, true); assert.equal(h.calls[1].options.background, false);
  assert.equal(h.calls[1].options.recipe, selectedApiRecipe(h.c.state.run.recipe)); assert.equal(h.consumed.length, 0);
});

test('actual App failed Preview retries once in foreground without audio prewarm or stale recipe', async () => {
  const h = previewApp(async options => { if (options.background) throw new Error('background failed'); return 'retry-selection'; });
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation;
  await h.start();
  assert.equal(h.c.state.run, owner); assert.equal(h.calls.length, 2);
  assert.equal(h.calls[1].options.background, false); assert.equal(h.calls[1].options.deferRefresh, false);
  assert.equal('prewarmAudio' in h.calls[1].options, false);
  assert.equal(h.calls[1].options.recipe, h.calls[0].options.recipe);
  assert.equal(h.consumed.length, 0, 'foreground normal prepare owns refresh');
  assert.deepEqual(h.played, ['retry-selection']);
});

test('Preview reuses normal preparation without separate warming ports', async () => {
  const h = await harness();
  assert.equal('prefetchAudio' in h.content, false);
  assert.equal('clearPreviewAudio' in h.content, false);
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /\b(?:prefetchAudio|clearPreviewAudio)\b/);
  const apiSource = readFileSync(new URL('../src/integration/api-content.js', import.meta.url), 'utf8');
  assert.doesNotMatch(apiSource, /prefetchAudio|clearPreviewAudio|acquireVersion/);
  assert.match(apiSource, /beatSaverAudio\(api, song, ports, bundle\.audioManifest\)/);
  assert.match(apiSource, /acquireBeatSaverSourceAudio\(/);
  assert.match(apiSource, /prepareGeneratedSong\(\{\s*bundle,\s*audio\s*\}\)/);
  assert.doesNotMatch(apiSource, /renderGeneratedSong\(|applyGeneratedAudioEdits\(|encodeVorbis\(/);
  await turn(); assert.equal(h.http.length, 0); assert.equal(h.imports.length, 0);
});

test('Workout alone requests exact selected source assets through the injected credential-free provider', async () => {
  const h = await harness(), selected = recipe('mixed', '360', true), progress = [];
  const result = await prepare(h, selected, { onProgress: value => progress.push(value) });
  assert.deepEqual(result, { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.deepEqual(h.http[0].body, { provider: map.provider, mapId: map.mapId, via: 'daily', recipe: selected });
  for (const call of h.http.slice(1).filter(call => call.url.origin === h.http[0].url.origin)) assert.equal(call.url.searchParams.get('musicalVariants'), JSON.stringify(selected.musicalVariants));
  const audioLookup = h.http.filter(call => call.url.pathname.endsWith('/audio'));
  assert.equal(audioLookup.length, 0);
  const provider = h.http.filter(call => call.url.href === h.sourceDownloadUrl);
  assert.equal(provider.length, 1);
  assert.equal(new Headers(provider[0].options.headers).get('authorization'), null);
  assert.equal(provider[0].url.searchParams.has('musicalVariants'), false, 'selector belongs to API lookup, not provider ZIP');
  assert.equal(h.http.some(call => call.url.href === h.signedUrl), false);
  assert.equal(h.imports.length, 1);
  assert.deepEqual(h.imports[0].identity, { sourceProvider: map.provider, sourceId: map.mapId, songName: h.imports[0].identity.songName });
  assert.ok(progress.some(value => value.phase === 'download' && value.loadedBytes === h.archive.length));
  assert.ok(progress.every(value => Object.isFrozen(value) && !('percent' in value)));
});

test('Workout transfers the full ZIP off the render thread and terminates a cancelled extraction', { timeout: 3000 }, async () => {
  const h = await harness(), posted = deferred(), controller = new AbortController();
  const previous = globalThis.Worker;
  let terminated = false;
  globalThis.Worker = class {
    constructor(url) { assert.ok(url.pathname.endsWith('/beatsaver-source-worker.js')); }
    postMessage(message, transfer) {
      const copy = structuredClone(message, { transfer });
      posted.resolve({ copy, detached: message.archive.byteLength === 0 });
    }
    terminate() { terminated = true; }
  };
  try {
    const pending = prepare(h, recipe(), { signal: controller.signal });
    const { copy, detached } = await posted.promise;
    assert.equal(detached, true);
    assert.deepEqual(copy.archive, h.archive);
    assert.equal(copy.manifest.source.mapId, map.mapId);
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    await turn();
    assert.equal(terminated, true);
    assert.equal(h.imports.length, 0);
  } finally {
    if (previous === undefined) delete globalThis.Worker;
    else globalThis.Worker = previous;
  }
});

for (const phase of ['picks', 'metadata', 'package', 'provider-zip']) test(`Workout cancellation during ${phase} ignores late responses without retry/import`, { timeout: 2000 }, async () => {
  const entered = deferred(), response = deferred();
  const h = await harness({ fetchResponse: (url, options) => {
    if ((phase === 'picks' && options.method === 'POST') ||
        (phase === 'metadata' && options.method !== 'POST' && /\/maps\/beatsaver\/2144$/.test(url.pathname)) ||
        (phase === 'package' && url.pathname.endsWith('/package')) ||
        (phase === 'provider-zip' && url.origin === 'https://cdn.beatsaver.com')) {
      entered.resolve(); return response.promise;
    }
  } });
  const controller = new AbortController(), reason = new DOMException('cancel workout', 'AbortError');
  const pending = prepare(h, recipe(), { signal: controller.signal });
  const rejected = assert.rejects(pending, error => error === reason);
  await entered.promise;
  if (phase === 'metadata' || phase === 'package') {
    await turn();
    assert.equal(h.http.some(call => call.url.href === h.sourceDownloadUrl), false, 'both package and matching metadata must finish before provider acquisition');
  }
  controller.abort(reason); await rejected;
  for (const call of h.http) {
    if (call.url.href === h.sourceDownloadUrl) {
      assert.ok(call.options.signal instanceof AbortSignal);
      assert.equal(call.options.signal.aborted, true, 'vendor combined timeout signal follows Workout cancellation');
      assert.equal(call.options.signal.reason, reason);
    } else assert.equal(call.options.signal, controller.signal);
  }
  const count = h.http.length;
  assert.equal(count, phase === 'picks' ? 1 : phase === 'provider-zip' ? 4 : 3);
  if (phase !== 'provider-zip') assert.equal(h.http.some(call => call.url.href === h.sourceDownloadUrl), false);
  response.resolve(phase === 'provider-zip' ? new Response(h.archive) : phase === 'package' ? Response.json(h.bundle) : Response.json({ state: 'done', chartKey: 'preview-exact-chart', packageSha256: sha256(new TextEncoder().encode(JSON.stringify(h.bundle))), selectedMusicalProfile: recipe().musicalVariants }));
  await turn(); assert.equal(h.imports.length, 0); assert.equal(h.http.length, count);
});

for (const mutation of ['missing', 'map', 'archive', 'version', 'entry', 'audio']) test(`invalid source ${mutation} rejects before normal Content import`, async () => {
  const h = await harness();
  if (mutation === 'missing') delete h.bundle.audioManifest.source.sourceDownloadUrl;
  if (mutation === 'map') h.bundle.audioManifest.source.mapId = 'ffff';
  if (mutation === 'archive') h.bundle.audioManifest.source.archiveSha256 = '0'.repeat(64);
  if (mutation === 'version') h.bundle.audioManifest.source.sourceVersionHash = '0'.repeat(40);
  if (mutation === 'entry') h.bundle.audioManifest.source.entry = 'decoy.ogg';
  if (mutation === 'audio') h.bundle.audioManifest.verify.sha256 = '0'.repeat(64);
  await assert.rejects(prepare(h), /source|SHA256|Published|entry/i);
  assert.equal(h.http.filter(call => call.url.pathname.endsWith('/audio')).length, 0);
  assert.equal(h.http.filter(call => call.url.href === h.sourceDownloadUrl).length, ['missing', 'map'].includes(mutation) ? 0 : 1);
  assert.equal(h.imports.length, 0, 'invalid package never reaches normal Content preparation');
});

for (const provider of ['upload', 'youtube']) for (const mutation of ['legacy', 'lead', 'gain']) test(`private ${provider} non-final ${mutation} metadata rejects despite independent audio overlap`, async () => {
  const h = await harness({ provider });
  if (mutation === 'legacy') h.bundle.audioManifest.source.serverDelivered = false;
  if (mutation === 'lead') h.bundle.audioManifest.edits.leadSeconds = 1;
  if (mutation === 'gain') h.bundle.audioManifest.edits.gainDb = -3;
  await assert.rejects(prepare(h), /server.final|final.audio|server.delivered|immutable/i);
  assert.equal(h.http.filter(call => call.url.pathname.endsWith('/audio')).length, 1);
  assert.equal(h.imports.length, 0);
});

test('selected denial never acquires audio/imports or retries ordinary generation', async () => {
  const h = await harness({ fetchResponse: (_url, options) => options.method === 'POST' ? Response.json({ message: 'selected denied' }, { status: 403 }) : undefined });
  await assert.rejects(prepare(h), /selected denied/);
  assert.equal(h.http.length, 1); assert.equal(h.imports.length, 0);
});

for (const provider of ['upload', 'youtube']) test(`private ${provider} retains unchanged final audio import`, async () => {
  const h = await harness({ provider });
  assert.deepEqual(await prepare(h), { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.equal(h.imports.length, 1);
  assert.equal(h.http.filter(call => call.url.pathname.endsWith('/audio')).length, 1);
  assert.equal(h.http.some(call => call.url.hostname.endsWith('beatsaver.com')), false);
  assert.equal(h.http.filter(call => call.url.href === h.signedUrl).length, provider === 'upload' ? 1 : 0);
});

test('source ZIP transport failure remains visible and permits explicit normal retry only', async () => {
  let attempts = 0;
  const h = await harness({ fetchResponse: url => {
    if (url.hostname === 'cdn.beatsaver.com' && ++attempts === 1) return new Response(null, { status: 403 });
  } });
  await assert.rejects(prepare(h), /403|forbidden/i);
  assert.equal(attempts, 1); assert.equal(h.imports.length, 0);
  assert.deepEqual(await prepare(h), { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.equal(attempts, 2); assert.equal(h.imports.length, 1);
});

for (const target of ['url', 'bytes']) test(`server signed audio ${target} transport failure remains visible and permits explicit normal retry only`, async () => {
  let attempts = 0;
  const h = await harness({ provider: 'upload', fetchResponse: url => {
    if ((target === 'url' ? url.pathname.endsWith('/audio') : url.origin === 'https://audio.example') && ++attempts === 1) throw new TypeError('server audio network failure');
  } });
  await assert.rejects(prepare(h), /server audio network failure/);
  assert.equal(attempts, 1); assert.equal(h.imports.length, 0);
  assert.deepEqual(await prepare(h), { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.equal(attempts, 2); assert.equal(h.imports.length, 1);
});

// aerobeat-web-assembly-p9e00: after song 1's selected prep, Preview queues the
// other variants' raw package downloads; modifier-only changes keep the owner.
function variantApp({ xr = true, paid = true, choices = { mode: 'mixed', lane: 'off', knees: false } } = {}) {
  const h = previewApp(async () => 'selected-selection');
  h.c.menu.xr.active = xr; h.c.choices = choices;
  h.c.paidWorkoutAccess = () => paid;
  h.queued = [];
  h.c.apiContent.cacheVariants = async (song, variants, signal) => { h.queued.push({ song, variants, signal }); };
  return h;
}
const label = ({ mode, lane, knees }) => `${mode}/${lane}/${knees}`;

test('Preview queues the 5 non-lane variants after the selected prep, lane variants only in VR', async () => {
  for (const xr of [false, true]) {
    const h = variantApp({ xr, choices: xr ? { mode: 'mixed', lane: '360', knees: false } : { mode: 'mixed', lane: 'off', knees: false } });
    h.preview();
    assert.equal(h.queued.length, 0, 'nothing is queued before the selected variant settles');
    for (let i = 0; i < 8; i++) await turn();
    assert.equal(h.calls.length, 1, 'exactly one selected preparation (one import)');
    assert.equal(h.queued.length, 1);
    const order = Array.from(h.queued[0].variants, label); // Outer-realm array for deepEqual.
    const offVariants = xr
      ? ['mixed/off/false', 'mixed/off/true', 'flow/off/true', 'boxing/off/false', 'boxing/off/true']
      : ['mixed/off/true', 'flow/off/true', 'boxing/off/false', 'boxing/off/true'];
    // Selected mode first, then the others; the ordinary family (Flow/Off/no knees) has no selected variant.
    assert.deepEqual(order.slice(0, offVariants.length), offVariants, 'non-lane variants first, in order');
    assert.equal(order.includes('flow/off/false'), false);
    assert.equal(order.includes(xr ? 'mixed/360/false' : 'mixed/off/false'), false, 'never the selected variant again');
    assert.equal(order.slice(offVariants.length).every(value => !value.includes('/off/')), true);
    assert.equal(order.length, xr ? 16 : 4, xr ? '5 non-lane + 11 other lane variants' : 'no lane variants outside VR');
    assert.deepEqual(order.slice(5, 7), xr ? ['mixed/90/false', 'mixed/90/true'] : []);
  }
});

test('a new Preview aborts the variant queue; Workout start stops it too', async () => {
  const h = variantApp();
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const first = h.queued[0].signal;
  assert.equal(first.aborted, false);
  h.c.vertical.playlist = { id: 'other', maps: [{ ...map, id: 'other-song' }] };
  h.preview();
  assert.equal(first.aborted, true, 'a new Preview owner cancels the queue');
  for (let i = 0; i < 8; i++) await turn();
  const second = h.queued[1].signal;
  await h.c.startRun('play', h.c.vertical.playlist, h.c.vertical.playlist.maps[0], true, h.c.vertical.playlist.maps);
  assert.equal(second.aborted, true, 'Workout stops background variant downloads');
});

test('Free tier queues no background variant downloads', async () => {
  const h = variantApp({ paid: false, choices: { mode: 'flow', lane: 'off', knees: false } });
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  assert.equal(h.calls.length, 1); assert.equal(h.queued.length, 0);
});

test('a modifier-only change keeps the warmed owner and Workout applies the current modifiers', async () => {
  const h = variantApp();
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation, signal = h.calls[0].options.signal;
  h.c.modifiers = { speed: 1.25, mirror: true, noObstacles: true, locked: false };
  h.preview(); for (let i = 0; i < 90; i++) h.tick();
  assert.equal(h.c.vertical.previewPreparation, owner, 'same owner'); assert.equal(signal.aborted, false);
  assert.equal(h.calls.length, 1, 'no new start');
  assert.equal(h.queued.length, 1, 'no second variant queue');
  await h.start();
  assert.equal(h.c.state.run, owner); assert.equal(h.calls.length, 1, 'Workout reuses the warmed prep');
  assert.deepEqual({ ...h.c.state.run.settings.modifiers }, { speed: 1.25, mirror: true, noObstacles: true }, 'fresh modifiers reach Workout');
  assert.deepEqual(h.played, ['selected-selection']);
  // A package-relevant change still replaces the owner.
  const again = variantApp(); again.preview(); for (let i = 0; i < 8; i++) await turn();
  const before = again.c.vertical.previewPreparation;
  again.c.choices = { mode: 'boxing', lane: 'off', knees: false }; again.preview();
  assert.notEqual(again.c.vertical.previewPreparation, before);
});

test('saved mode, lane, knees and modifiers restore for paid; Free falls back to Flow without an upsell', () => {
  const stored = new Map(), notes = [];
  const storage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, String(value)) };
  const make = tier => {
    const c = vm.createContext({ state: { mode: 'menu', athleteTier: tier, beatEffects: true }, vertical: { busy: false, error: '' },
      menu: { xr: { active: true } }, game: { getWorkoutModifiersSnapshot: () => ({ speed: 1, mirror: false, noObstacles: false, noBombs: false, ghostNotes: false, noHop: false, oneHanded: null, seated: false, locked: false }), lastGameplayRulesetId: 'flow_colliders_v1' },
      pickerStorage: () => storage, getGameSetupSnapshot: () => ({ obstaclesEnabled: true, kneeStrikesEnabled: false }), setGameSetupSnapshot() {},
      refreshRound5() {}, say: text => notes.push(text), videos: { set() {} }, auth: {}, JSON });
    vm.runInContext(['gameplayMode', 'paidWorkoutAccess', 'requirePaidWorkout', 'previewChoices', 'resetIncompatibleSongCharts', 'previewModifiers', 'selectMode', 'selectPreviewLane', 'selectPreviewKnees', 'selectPreviewModifier',
      'previewChoicesKey', 'readPreviewChoices', 'restorePreviewChoices', 'savePreviewChoices'].map(appFunction).join('\n'), c);
    c.vertical.restoredPreview = c.readPreviewChoices();
    return c;
  };
  const paid = make('paid');
  paid.selectMode('mixed'); paid.selectPreviewLane('360'); paid.selectPreviewKnees(true);
  paid.selectPreviewModifier('speed', 1.25); paid.selectPreviewModifier('noObstacles', true); paid.selectPreviewModifier('seated', true);
  assert.equal(paid.previewModifiers().seated, false, 'retired handler cannot select Seated');
  assert.notEqual(JSON.parse(stored.get('aerobeat.previewChoices.v1')).modifiers.seated, true, 'new saves never enable Seated');
  // A legacy saved choice migrates on reload without erasing other preferences.
  const legacy = JSON.parse(stored.get('aerobeat.previewChoices.v1'));
  legacy.modifiers.seated = true; legacy.modifiers.oneHanded = 'right';
  for (const [saved, choice] of [[false, 'off'], [true, 'full']]) {
    legacy.modifiers.earlySpawn = saved;
    stored.set('aerobeat.previewChoices.v1', JSON.stringify(legacy));
    const migrated = make('free'); migrated.restorePreviewChoices();
    assert.equal(migrated.previewModifiers().earlySpawn, choice);
  }
  stored.set('aerobeat.previewChoices.v1', JSON.stringify(legacy));
  const reloaded = make('paid'); reloaded.restorePreviewChoices();
  assert.deepEqual({ ...reloaded.previewChoices() }, { mode: 'mixed', lane: '360', knees: true });
  const modifiers = reloaded.previewModifiers();
  assert.equal(modifiers.speed, 1.25); assert.equal(modifiers.noObstacles, true); assert.equal(modifiers.seated, false);
  assert.equal(modifiers.oneHanded, 'right', 'legacy Seated does not erase the chosen hand');
  reloaded.menu.xr.active = false;
  assert.equal(reloaded.previewChoices().lane, 'off', 'a VR-only lane never applies in a flat session');
  // Free with saved Mixed: Flow, no lanes/knees/paid modifiers, and no upsell.
  const free = make('free'); free.restorePreviewChoices();
  assert.deepEqual({ ...free.previewChoices() }, { mode: 'flow', lane: 'off', knees: false });
  assert.equal(free.previewModifiers().speed, 1); assert.equal(free.previewModifiers().noObstacles, true, 'free comfort choice restores');
  assert.equal(free.previewModifiers().seated, false, 'legacy Seated falls back to standard for Free too');
  assert.equal(free.previewModifiers().oneHanded, 'right', 'the remaining free accessibility choice restores');
  for (const key of ['noObstacles', 'noBombs', 'earlySpawn']) {
    for (const selected of key === 'earlySpawn' ? ['full', 'off', 'half'] : [true, false, true]) {
      free.selectPreviewModifier(key, selected);
      assert.equal(JSON.parse(stored.get('aerobeat.previewChoices.v1')).modifiers[key], selected, `${key} updates an existing saved record`);
      assert.notEqual(JSON.parse(stored.get('aerobeat.previewChoices.v1')).modifiers.seated, true, 'saving another choice clears legacy Seated');
      const reload = make('free'); reload.restorePreviewChoices();
      assert.equal(reload.previewModifiers()[key], selected, `${key} restores for Free`);
    }
  }
  assert.deepEqual(notes, [], 'no upsell');
  // A free choice keeps the saved paid choices for a later paid session.
  free.selectPreviewModifier('seated', false);
  const later = make('admin'); later.restorePreviewChoices();
  assert.equal(later.previewChoices().mode, 'mixed'); assert.equal(later.previewModifiers().seated, false);
  // Invalid saved values are ignored.
  stored.set('aerobeat.previewChoices.v1', JSON.stringify({ mode: 'turbo', lane: '45', knees: 'yes', modifiers: { speed: 3, mirror: 'on', oneHanded: 'both' } }));
  const bad = make('paid'); bad.restorePreviewChoices();
  assert.deepEqual({ ...bad.previewChoices() }, { mode: 'flow', lane: 'off', knees: false });
  assert.equal(bad.previewModifiers().speed, 1);
  stored.set('aerobeat.previewChoices.v1', '{not json');
  assert.equal(make('paid').vertical.restoredPreview, null);
  const apply = app.slice(app.indexOf('async function applyAthlete('), app.indexOf('async function applyAthlete(') + 1500);
  assert.match(apply, /state\.athleteTier = auth\.tier;[\s\S]*\s*restorePreviewChoices\(\);/, 'applyAthlete restores once the tier is known');
});

test('saved paid choices survive a Free or Guest tier on the same page and apply again when paid', () => {
  const stored = new Map();
  const storage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, String(value)) };
  const c = vm.createContext({ state: { mode: 'menu', athleteTier: 'paid', beatEffects: true }, vertical: { busy: false, error: '' },
    menu: { xr: { active: true } }, game: { getWorkoutModifiersSnapshot: () => ({ speed: 1, mirror: false, noObstacles: false, noBombs: false, ghostNotes: false, noHop: false, oneHanded: null, seated: false, locked: false }), lastGameplayRulesetId: 'flow_colliders_v1' },
    pickerStorage: () => storage, getGameSetupSnapshot: () => ({ obstaclesEnabled: true, kneeStrikesEnabled: false }), setGameSetupSnapshot() {},
    refreshRound5() {}, say() {}, videos: { set() {} }, auth: {}, JSON });
  vm.runInContext(['gameplayMode', 'paidWorkoutAccess', 'requirePaidWorkout', 'previewChoices', 'resetIncompatibleSongCharts', 'previewModifiers', 'selectMode', 'selectPreviewLane', 'selectPreviewKnees', 'selectPreviewModifier',
    'previewChoicesKey', 'readPreviewChoices', 'restorePreviewChoices', 'savePreviewChoices'].map(appFunction).join('\n'), c);
  // The tier steps applyAthlete runs.
  const tier = name => { c.state.athleteTier = name; if (!c.paidWorkoutAccess()) { c.previewChoices(); c.previewModifiers(); } c.restorePreviewChoices(); };
  c.selectMode('boxing'); c.selectPreviewLane('360'); c.selectPreviewKnees(true); c.selectPreviewModifier('speed', 1.25);
  const paidChoices = { mode: 'boxing', lane: '360', knees: true };
  // Paid -> free -> paid on one page.
  tier('free');
  assert.deepEqual({ ...c.previewChoices() }, { mode: 'flow', lane: 'off', knees: false });
  assert.equal(c.previewModifiers().speed, 1);
  tier('paid');
  assert.deepEqual({ ...c.previewChoices() }, paidChoices, 'saved paid choices apply again');
  assert.equal(c.previewModifiers().speed, 1.25);
  // Guest page load -> paid sign-in.
  c.vertical = { busy: false, error: '', restoredPreview: c.readPreviewChoices() };
  tier('guest');
  assert.deepEqual({ ...c.previewChoices() }, { mode: 'flow', lane: 'off', knees: false });
  tier('paid');
  assert.deepEqual({ ...c.previewChoices() }, paidChoices, 'the forced Guest lane Off does not shadow the saved lane');
  // A paid choice after the switch still wins and is saved.
  c.selectPreviewLane('90'); tier('free'); tier('admin');
  assert.equal(c.previewChoices().lane, '90');
});
