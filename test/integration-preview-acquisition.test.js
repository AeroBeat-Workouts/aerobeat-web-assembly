// @ts-check
// Source-only FINAL v1 synthetic Ogg fixtures, not playable audio/device proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApiContent } from '../src/integration/api-content.js';
import { serverFinalFixture } from './server-final-fixture.js';
import vm from 'node:vm';
import { createNextSongPreparation } from '../src/integration/next-song.js';
import { createRunRecipe, selectedApiRecipe } from '../src/integration/run-recipe.js';

function deferred() {
  let resolve;
  const promise = new Promise(yes => { resolve = yes; });
  return { promise, resolve };
}
const turn = () => new Promise(resolve => setImmediate(resolve));
const map = { id: 'preview-map', provider: 'beatsaver', mapId: 'preview-map', songName: 'Preview song' };
const recipe = (mode = 'flow', lane = 'off', knees = false) => ({ musicalVariants: { profile: 'selected-v1', mode, lane, knees } });
async function harness({ fetchResponse } = {}) {
  const { bundle, audio } = await serverFinalFixture('preview-exact-package');
  const http = [], imports = [], signedUrl = 'https://audio.example/preview-final.ogg?signature=unit-signed';
  const selection = { collectionId: 'preview-exact-collection', packageId: bundle.packages[0].packageId };
  const game = { graph: { vendor: {
    getMapById: () => assert.fail('no vendor metadata'),
    acquireVersion: () => assert.fail('no Preview or Workout ZIP'),
  } }, async prepareConvertedSong(received, bytes, identity, options) {
    assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio);
    imports.push({ received, bytes, identity, options }); return selection;
  } };
  const finalFor = selected => ({ state: 'done', chartKey: 'preview-exact-chart', packageSha256: 'preview-exact-digest', selectedMusicalProfile: selected });
  const content = createApiContent({ game, say() {}, signedIn: () => true, getToken: () => 'unit-preview-token', fetch: async (input, options = {}) => {
    const url = new URL(input), body = options.body ? JSON.parse(options.body) : null;
    http.push({ url, options, body });
    assert.equal(options.headers.authorization, url.href === signedUrl ? undefined : 'Bearer unit-preview-token');
    if (fetchResponse) {
      const response = fetchResponse(url, options, body, { bundle, audio, finalFor });
      if (response !== undefined) return response;
    }
    if (url.href === signedUrl) return new Response(audio, { headers: { 'content-length': String(audio.length) } });
    if (options.method === 'POST') return Response.json(finalFor(body.recipe.musicalVariants));
    if (url.pathname.endsWith('/package')) return Response.json(bundle);
    if (url.pathname.endsWith('/audio')) {
      assert.equal(url.searchParams.get('as'), 'url', 'never follow a direct API audio redirect');
      return Response.json({ url: signedUrl });
    }
    return Response.json(finalFor(JSON.parse(url.searchParams.get('musicalVariants'))));
  } });
  return { content, bundle, audio, selection, http, imports, signedUrl };
}
const prepare = (h, selected = recipe(), options = {}) => h.content.prepare(map, 'daily', { recipe: selected, background: false, ...options });

const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function appFunction(name) {
  const start = app.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, name);
  return app.slice(start, app.indexOf('\n}', start) + 2);
}
function previewApp(prepareResult = async () => ({ collectionId: 'normal-family', packageId: 'normal-package' })) {
  const calls = [], consumed = [], played = [];
  const playlist = { id: 'daily', maps: [map] };
  const c = vm.createContext({
    createNextSongPreparation, createRunRecipe, selectedApiRecipe,
    state: { mode: 'menu', run: null, athleteTier: 'admin' },
    vertical: { route: 'preview', playlist, difficulty: 'auto' },
    calibrationUi: { generation: 1, accountId: 'athlete', savedCommit: 'profile' },
    auth: { athlete: { athleteId: 'athlete' } }, menu: { xr: { active: true } },
    game: { graph: {}, connectedGeneration: 1, isConnected: true,
      refreshLibrary: async (...args) => consumed.push(args) },
    content: { playlistOfTheDay: playlist, sources: { playlistOfTheDay: 'api-daily' } },
    round5Host: { active: true }, starting: false,
    choices: { mode: 'mixed', lane: 'off', knees: false }, modifiers: { speed: 1, mirror: false, locked: false },
    previewChoices() { return c.choices; }, previewModifiers() { return c.modifiers; },
    paidWorkoutAccess: () => true, isThemePickerTier: () => false, admitWorkout: () => true,
    closeCalibrationForPlay: async () => true, applyPlaylistTheme: async () => {},
    apiContent: { isApiSong: () => true, playlistStarted() {}, prepare: async (song, via, options) => {
      calls.push({ song, via, options }); return prepareResult(options, calls.length);
    } },
    playSong: async run => { played.push(await vm.runInContext('nextSong.take(state.run, state.run.map, "daily")', c)); },
  });
  const binding = app.slice(app.indexOf('const nextSong = createNextSongPreparation('), app.indexOf('/** GET /v1/inbox'));
  vm.runInContext(binding + '\n' + ['clearPreviewPreparation', 'workoutPreparationSnapshot', 'matchingPreviewPreparation', 'preparePreviewSong', 'startRun'].map(appFunction).join('\n'), c);
  return { c, calls, consumed, played, preview: () => c.preparePreviewSong(),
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
  assert.ok(Object.isFrozen(owner.recipe)); assert.ok(Object.isFrozen(owner.settings.modifiers));
  assert.equal(h.c.state.run, null); assert.equal(h.consumed.length, 0); assert.equal(h.played.length, 0);
  h.preview(); assert.equal(h.c.vertical.previewPreparation, owner);
  const running = h.start(); await turn(); wait.resolve(); await running;
  assert.equal(h.c.state.run, owner); assert.equal(h.calls.length, 1);
  assert.deepEqual(h.played, ['normal-selection']); assert.equal(h.consumed.length, 1);
  assert.equal(h.consumed[0][1].autoSelect, false);
});

for (const phase of ['cached', 'inflight']) test(`ordinary Flow to Boxing reuses ${phase} full-family work while Workout captures Boxing`, async () => {
  const wait = deferred();
  const h = previewApp(async () => { if (phase === 'inflight') await wait.promise; return 'ordinary-full-family'; });
  h.c.choices = { mode: 'flow', lane: 'off', knees: false };
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const owner = h.c.vertical.previewPreparation, original = owner.recipe;
  assert.equal(h.calls[0].options.recipe, undefined);
  h.c.choices = { mode: 'boxing', lane: 'off', knees: false };
  if (phase === 'cached') { h.preview(); assert.equal(h.c.vertical.previewPreparation, owner); }
  const starting = h.start(); await turn(); wait.resolve(); await starting;
  assert.equal(h.calls.length, 1); assert.equal(h.c.state.run, owner);
  assert.equal(original.musicalVariants.mode, 'flow', 'previous frozen snapshot was not mutated');
  assert.equal(h.c.state.run.recipe.musicalVariants.mode, 'boxing');
  assert.ok(Object.isFrozen(h.c.state.run.recipe)); assert.equal(h.calls[0].options.signal.aborted, false);
  assert.deepEqual(h.played, ['ordinary-full-family']); assert.equal(h.consumed.length, 1);
});

for (const change of ['Back', 'playlist', 'recipe', 'settings', 'athlete', 'tier', 'auth', 'profile', 'connection', 'graph', 'host']) test(`actual App cancels Preview on ${change} and ignores its late result`, async () => {
  const wait = deferred(); const h = previewApp(async () => wait.promise);
  h.preview(); for (let i = 0; i < 8; i++) await turn();
  const old = h.c.vertical.previewPreparation, signal = h.calls[0].options.signal;
  if (change === 'Back') h.c.vertical.route = 'home';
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
  assert.equal(h.calls[1].options.recipe, h.c.state.run.recipe); assert.equal(h.consumed.length, 0);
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
  assert.doesNotMatch(apiSource, /vorbis-encoder|decodeAudio|encodeVorbis|acquireVersion/);
  assert.match(apiSource, /renderGeneratedSong\(\{\s*bundle,\s*audio\s*\}\)/);
  await turn(); assert.equal(h.http.length, 0); assert.equal(h.imports.length, 0);
});

test('Workout alone requests exact selected FINAL v1 assets without vendor or codec work', async () => {
  const h = await harness(), selected = recipe('mixed', '360', true), progress = [];
  const result = await prepare(h, selected, { onProgress: value => progress.push(value) });
  assert.deepEqual(result, { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.deepEqual(h.http[0].body, { provider: map.provider, mapId: map.mapId, via: 'daily', recipe: selected });
  for (const call of h.http.slice(1).filter(call => call.url.origin === h.http[0].url.origin)) assert.equal(call.url.searchParams.get('musicalVariants'), JSON.stringify(selected.musicalVariants));
  const audioLookup = h.http.filter(call => call.url.pathname.endsWith('/audio'));
  assert.equal(audioLookup.length, 1);
  assert.equal(audioLookup[0].url.searchParams.get('as'), 'url');
  const s3 = h.http.filter(call => call.url.href === h.signedUrl);
  assert.equal(s3.length, 1);
  assert.equal(s3[0].options.headers.authorization, undefined);
  assert.equal(s3[0].url.searchParams.has('musicalVariants'), false, 'selector belongs to authorized API lookup, not signed S3 query');
  assert.equal(h.imports.length, 1);
  assert.deepEqual(h.imports[0].identity, { sourceProvider: map.provider, sourceId: map.mapId, songName: h.imports[0].identity.songName });
  assert.ok(progress.some(value => value.phase === 'download' && value.loadedBytes === 128 && !('totalBytes' in value)));
  assert.ok(progress.every(value => Object.isFrozen(value) && !('percent' in value)));
});

for (const phase of ['picks', 'audio-url', 'audio-bytes']) test(`Workout cancellation during ${phase} ignores late responses without retry/import`, { timeout: 2000 }, async () => {
  const entered = deferred(), response = deferred();
  const h = await harness({ fetchResponse: (url, options) => {
    if ((phase === 'picks' && options.method === 'POST') || (phase === 'audio-url' && url.pathname.endsWith('/audio')) || (phase === 'audio-bytes' && url.origin === 'https://audio.example')) {
      entered.resolve(); return response.promise;
    }
  } });
  const controller = new AbortController(), reason = new DOMException('cancel workout', 'AbortError');
  const pending = prepare(h, recipe(), { signal: controller.signal });
  const rejected = assert.rejects(pending, error => error === reason);
  await entered.promise; controller.abort(reason); await rejected;
  assert.ok(h.http.every(call => call.options.signal === controller.signal));
  response.resolve(phase === 'audio-url' ? Response.json({ url: h.signedUrl }) : phase === 'audio-bytes' ? new Response(h.audio) : Response.json({ state: 'done', chartKey: 'late', packageSha256: 'late', selectedMusicalProfile: recipe().musicalVariants }));
  await turn(); assert.equal(h.imports.length, 0);
  assert.equal(h.http.length, phase === 'picks' ? 1 : phase === 'audio-url' ? 4 : 5);
});

for (const mutation of ['legacy', 'lead', 'gain']) test(`non-final ${mutation} metadata rejects before import despite independent audio overlap`, async () => {
  const h = await harness();
  if (mutation === 'legacy') h.bundle.audioManifest.source.serverDelivered = false;
  if (mutation === 'lead') h.bundle.audioManifest.edits.leadSeconds = 1;
  if (mutation === 'gain') h.bundle.audioManifest.edits.gainDb = -3;
  await assert.rejects(prepare(h), /server.final|final.audio|server.delivered|immutable/i);
  assert.equal(h.http.filter(call => call.url.pathname.endsWith('/audio')).length, 1, 'independent authorized audio lookup may overlap package validation');
  assert.equal(h.imports.length, 0, 'invalid package never reaches normal Content preparation');
});

test('selected denial never acquires audio/imports or retries ordinary generation', async () => {
  const h = await harness({ fetchResponse: (_url, options) => options.method === 'POST' ? Response.json({ message: 'selected denied' }, { status: 403 }) : undefined });
  await assert.rejects(prepare(h), /selected denied/);
  assert.equal(h.http.length, 1); assert.equal(h.imports.length, 0);
});

for (const target of ['url', 'bytes']) test(`server signed audio ${target} transport failure remains visible and permits explicit normal retry only`, async () => {
  let attempts = 0;
  const h = await harness({ fetchResponse: url => {
    if ((target === 'url' ? url.pathname.endsWith('/audio') : url.origin === 'https://audio.example') && ++attempts === 1) throw new TypeError('server audio network failure');
  } });
  await assert.rejects(prepare(h), /server audio network failure/);
  assert.equal(attempts, 1); assert.equal(h.imports.length, 0);
  assert.deepEqual(await prepare(h), { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.equal(attempts, 2); assert.equal(h.imports.length, 1);
});
