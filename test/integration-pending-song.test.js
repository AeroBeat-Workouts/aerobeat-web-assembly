// @ts-check
// Source-only regressions. Synthetic original Ogg is NOT browser/native Play proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createNextSongPreparation, songPreparationWait } from '../src/integration/next-song.js';
import { createSongPreparation, preparationFailureDetails, SONG_PREPARATION_TIMEOUT_MS } from '../src/integration/song-preparation.js';
import { createApiClient, prepareApiSong } from '../src/integration/api-content.js';
import { sourceAudioFixture, providerZipResponse, sourceDownloadUrl } from './source-audio-fixture.js';

const turn = () => new Promise(resolve => setImmediate(resolve));
const settle = async () => { for (let i = 0; i < 12; i++) await turn(); };
const map = Object.freeze({ id: '5E', provider: 'beatsaver', mapId: '5E', versionHash: 'a'.repeat(40), songName: 'Source-only pending' });
const job = Object.freeze({ location: '/v1/requests/source-only?opaque=retained', provider: 'beatsaver', mapId: '5E', selector: null, state: 'leased', observedAt: 1234 });

async function service() {
  const { bundle, archive } = await sourceAudioFixture('unit-pending-package', '5e');
  const calls = [], imports = [];
  let state = 'queued';
  const api = createApiClient({ signedIn: () => true, getToken: async () => 'unit-token', fetch: async (input, init = {}) => {
    const url = new URL(input), method = init.method ?? 'GET';
    calls.push({ path: url.pathname + url.search, method, headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null });
    const provider = providerZipResponse(input, init, archive);
    if (provider) return provider;
    assert.ok(!url.pathname.endsWith('/audio'), 'BeatSaver pending resume must never request an API audio proxy');
    if (url.pathname === '/v1/picks') return Response.json({ state, jobId: 'source-only' }, { status: 202, headers: { location: job.location } });
    if (url.pathname === '/v1/requests/source-only') return Response.json(state === 'done' ? { state, chartKey: 'actual-final-key', packageSha256: 'actual-final-sha' } : { state, message: state === 'failed' ? 'producer failed' : undefined });
    if (url.pathname.endsWith('/package')) return state === 'done' ? Response.json(bundle) : Response.json({}, { status: 404 });
    assert.fail(`unexpected request ${url.pathname}`);
  } });
  const prepare = (source, via, options) => prepareApiSong(api, source, { ...options, importPackages: null,
    pick: () => assert.fail('known job re-entry must never invoke the legacy pick'),
    importConverted: async (received, bytes) => { imports.push({ received, bytes }); return { collectionId: 'prepared', packageId: bundle.packages[0].packageId }; }
  }, () => {}, via);
  // Synthetic transport responses only: no actual API/model request occurs.
  return { api, prepare, calls, imports, setState: value => { state = value; } };
}

test('leaving a queued cold job stops polling; cancel/re-entry GETs exact Location without another POST, then imports only verified original audio/package', async t => {
  const s = await service();
  // Disable the historical signed-in callback ONLY for the first source-only cold request.
  const prepare = (source, via, options) => prepareApiSong(s.api, source, { ...options, importPackages: null,
    importConverted: async (bundle, audio) => { s.imports.push({ bundle, audio }); return { collectionId: 'prepared', packageId: bundle.packages[0].packageId }; }
  }, () => {}, via);
  const owner = createNextSongPreparation(prepare, undefined, run => run.key);
  const run = { key: 'same-actor/source/version/recipe/config' }, seen = [];
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const op = createSongPreparation({ onProgress: p => seen.push(p) });
  const first = op.run(options => owner.take(run, map, 'playlist', options));
  const rejection = assert.rejects(first, { name: 'TimeoutError' });
  await settle();
  assert.equal(s.calls.filter(c => c.method === 'POST').length, 1);
  assert.equal(seen.at(-1).job.state, 'queued');
  assert.equal(seen.at(-1).job.location, job.location);
  // Queued time does not consume the load budget (ly76e); the athlete leaves explicitly.
  t.mock.timers.tick(SONG_PREPARATION_TIMEOUT_MS); await settle();
  assert.equal(op.signal.aborted, false, 'a queued job is not timed out into a detached state');
  op.cancel(new DOMException('left queue', 'TimeoutError'));
  await rejection; await settle();
  assert.equal(s.imports.length, 0);
  const stoppedAt = s.calls.length;
  t.mock.timers.tick(600000); await settle();
  assert.equal(s.calls.length, stoppedAt, 'no detached/background polling after leaving');
  owner.clear(); // Local Cancel/Return, not a destructive server operation.
  const controller = new AbortController();
  const second = owner.take({ ...run }, { ...map }, 'playlist', { signal: controller.signal });
  const cancelled = assert.rejects(second, { name: 'AbortError' });
  await settle(); controller.abort(); await cancelled;
  assert.equal(s.calls.at(-1).path, job.location);
  assert.equal(s.calls.filter(c => c.method === 'POST').length, 1);
  t.mock.timers.reset();
  s.setState('done');
  const result = await owner.take({ ...run }, { ...map }, 'playlist');
  assert.equal(result.collectionId, 'prepared');
  assert.equal(s.imports.length, 1);
  assert.equal(s.calls.filter(c => c.method === 'POST').length, 1, 'eventual DONE resumes known job, never requeues');
  assert.ok(s.calls.some(c => c.path === '/v1/maps/beatsaver/5E/package'));
  assert.ok(!s.calls.some(c => c.path.includes('/audio')), 'no server audio proxy after DONE');
  const source = new URL(sourceDownloadUrl);
  const sourceCall = s.calls.find(c => c.path === source.pathname + source.search);
  assert.ok(sourceCall, 'DONE acquires the exact provider ZIP through normal source validation');
  assert.equal(sourceCall.headers.has('authorization'), false);
  const beforeNativeRetry = s.calls.length;
  await owner.take({ ...run }, { ...map }, 'playlist');
  assert.equal(s.calls[beforeNativeRetry].path, job.location, 'a Retry after final family preparation/native failure still observes its known DONE job first');
  assert.equal(s.calls.filter(c => c.method === 'POST').length, 1);
});

test('known backend failure remains a failure; mismatched source/selector cannot resume or POST', async () => {
  const s = await service(); s.setState('failed');
  await assert.rejects(s.prepare(map, 'playlist', { resumeJob: job }), /producer failed/);
  assert.equal(s.imports.length, 0);
  assert.equal(s.calls.length, 1);
  for (const wrong of [{ ...job, mapId: '5e' }, { ...job, selector: '{}' }]) {
    await assert.rejects(s.prepare(map, 'playlist', { resumeJob: wrong }), /identity mismatch/);
  }
  assert.equal(s.calls.length, 1);
});

test('selected profile re-entry is GET-only and retains exact returned selector Location on backend failure', async () => {
  const s = await service(); s.setState('failed');
  const musicalVariants = { profile: 'selected-v1', mode: 'mixed', lane: '90', knees: true };
  const selector = JSON.stringify(musicalVariants), location = `${job.location}&musicalVariants=${encodeURIComponent(selector)}`;
  await assert.rejects(s.prepare(map, 'playlist', { recipe: { musicalVariants }, resumeJob: { ...job, selector, location } }), /producer failed/);
  assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].method, 'GET');
  assert.equal(s.calls[0].path, location);
  assert.equal(s.imports.length, 0);
});

test('single retained descriptor is bound to actor/config identity; stale callbacks cannot overwrite its actual job', async () => {
  const attempts = [];
  let actor = 'A';
  const owner = createNextSongPreparation(async (_map, _via, options) => {
    attempts.push(options); options.onProgress({ phase: 'job', job });
    return new Promise(() => {});
  }, undefined, run => JSON.stringify([actor, run.recipe]));
  const first = owner.take({ recipe: 'original' }, map, 'playlist');
  const rejected = assert.rejects(first, { name: 'AbortError' });
  await settle(); owner.clear(); await rejected;
  const second = owner.take({ recipe: 'original' }, { ...map }, 'playlist');
  const rejected2 = assert.rejects(second, { name: 'AbortError' });
  await settle(); assert.equal(attempts[1].resumeJob.location, job.location);
  attempts[0].onProgress({ phase: 'job', job: { ...job, location: '/stale' } });
  actor = 'B'; attempts[1].onProgress({ phase: 'job', job }); await rejected2;
  owner.clear();
  const third = owner.take({ recipe: 'original' }, map, 'playlist');
  const rejected3 = assert.rejects(third, { name: 'AbortError' });
  await settle(); assert.equal(attempts[2].resumeJob, undefined, 'new actor cannot observe prior actor job');
  owner.clear(); await rejected3;
});

const appSource = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function hook(name) {
  const start = appSource.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  const rest = appSource.slice(start), end = rest.indexOf('\n') + 1;
  const next = rest.slice(end).search(/^(?:async )?function \w+\(/m);
  return next < 0 ? rest : rest.slice(0, end + next);
}
for (const kind of ['failed', 'native-timeout']) test(`actual app preparation presents ${kind} without fabricated ready`, async () => {
  const run = { map, recipe: { musicalVariants: { mode: 'flow', knees: false } }, songs: [], position: 0, playlist: {}, settings: null };
  const state = { run, mode: 'game' }, views = [], errors = [];
  const context = vm.createContext({ setTimeout, clearTimeout, state, flatUi: {}, game: {}, nextSong: { clear() { run.cleared = true; }, async take(_run, _map, _via, options) {
    options.onProgress({ phase: 'job', job: { ...job, state: kind === 'failed' ? 'failed' : kind === 'native-timeout' ? 'done' : 'leased' } });
    if (kind === 'failed') throw new Error('actual backend failed');
    return new Promise(() => {});
  } }, createSongPreparation: options => createSongPreparation({ ...options, timeoutMs: 5 }), preparationFailureDetails,
  gameplayMode: () => 'flow', syncDifficulty() {}, getGameSetupSnapshot: () => ({ kneeStrikesEnabled: false, obstaclesEnabled: true }),
  content: {}, stopMenuCamera() {}, showHosted() {}, gameRunActive: () => true,
  flatGameView: () => ({ playlist: { songs: [] } }), showFlatGameplay: (_route, view) => views.push(view),
  console: { error: (...args) => errors.push(args) }, say() {}, mountFlatGameplay: () => assert.fail('pending/error cannot mount playing') });
  Object.assign(context, { vertical: {}, calibrationUi: {} });
  vm.runInContext(`${hook('workoutSongKey')}\n${hook('refreshSongPreparation')}\n${hook('playSong')}\nglobalThis.play = playSong;`, context);
  await context.play(run);
  assert.equal(run.cleared, true);
  assert.equal(run.hostedStarted, false);
  assert.equal(run.preparation.status, kind === 'pending' ? 'pending' : 'error');
  assert.equal(views.at(-1).conversionPending, kind === 'pending');
  assert.equal(views.at(-1).canRetry, true);
  assert.equal(errors.length, kind === 'pending' ? 0 : 1);
});

test('app shows the In Queue panel immediately on a queued pick, keeps it when leased, then proceeds when done (ly76e)', async () => {
  const run = { map, recipe: { musicalVariants: { mode: 'flow', knees: false } }, songs: [], position: 0, playlist: {}, settings: null };
  const state = { run, mode: 'game' }, views = [];
  let progress, finish;
  const context = vm.createContext({ setTimeout, clearTimeout, performance, state, flatUi: {}, game: {}, nextSong: { clear() {}, async take(_run, _map, _via, options) {
    progress = options.onProgress;
    options.onProgress({ phase: 'job', state: 'queued', job: { ...job, state: 'queued', queuePosition: 4, etaSecondsMin: 300, etaSecondsMax: 600 } });
    return new Promise(resolve => { finish = resolve; });
  } }, createSongPreparation, preparationFailureDetails,
  gameplayMode: () => 'flow', syncDifficulty() {}, getGameSetupSnapshot: () => ({ kneeStrikesEnabled: false, obstaclesEnabled: true }),
  content: {}, stopMenuCamera() {}, showHosted() {}, gameRunActive: () => true,
  flatGameView: () => ({ playlist: { songs: [] } }), showFlatGameplay: (_route, view) => views.push(view),
  console, say() {}, mountFlatGameplay() { run.mounted = true; }, scheduleNextSong() {}, downloadRemainingSongs: async () => {},
  playLibrarySong: async () => {} });
  Object.assign(context, { vertical: {}, calibrationUi: {} });
  vm.runInContext(`${hook('workoutSongKey')}\n${hook('refreshSongPreparation')}\n${hook('playSong')}\nglobalThis.play = playSong; globalThis.refresh = refreshSongPreparation;`, context);
  const played = context.play(run);
  await settle(); context.refresh();
  const queued = views.at(-1);
  assert.equal(queued.notConverted, true); assert.equal(queued.queueState, 'queued');
  assert.equal(queued.queuePosition, 4); assert.equal(queued.etaSecondsMin, 300); assert.equal(queued.etaSecondsMax, 600);
  assert.equal(queued.canSkip, true); assert.equal(queued.canCancel, true); assert.equal(run.preparation.status, 'loading');
  progress({ phase: 'job', state: 'leased', job: { ...job, state: 'leased' } }); context.refresh();
  assert.equal(views.at(-1).queueState, 'leased'); assert.equal(views.at(-1).queuePosition, undefined);
  progress({ phase: 'job', state: 'leased', job: { ...job, state: 'leased', etaSecondsMin: 120, etaSecondsMax: 300, etaOverdue: true } }); context.refresh();
  assert.equal(views.at(-1).etaOverdue, true); assert.equal(views.at(-1).etaSecondsMin, 120);
  progress({ phase: 'job', state: 'leased', job: { ...job, state: 'leased' } }); context.refresh();
  assert.equal(views.at(-1).etaOverdue, undefined); assert.equal(views.at(-1).etaSecondsMin, undefined);
  progress({ phase: 'job', state: 'done', job: { ...job, state: 'done' } }); context.refresh();
  assert.equal(views.at(-1).notConverted, false);
  finish({ collectionId: 'c', packageId: 'p' }); await played;
  assert.equal(run.mounted, true); assert.equal(run.preparation, null);
});

test('o68eh: a foreground song joining its queued background download shows the queue and pauses the loading budget', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let downloaded;
  const downloading = new Promise(resolve => { downloaded = resolve; }), run = { recipe: {} };
  const context = vm.createContext({ selectedApiRecipe: () => null, songPreparationWait, apiContent: { isApiSong: () => true, prepare: async () => ({ collectionId: 'c' }) },
    workoutSongKey: () => 'key', menu: null });
  vm.runInContext(`${hook('prepareWorkoutSong')}\nglobalThis.prepare = prepareWorkoutSong;`, context);
  const request = run.pendingDownload = { map, key: 'key', job: { ...job, state: 'queued' }, promise: downloading };
  const states = [], operation = createSongPreparation({ onProgress: progress => states.push(progress.job?.state) });
  const result = operation.run(options => context.prepare(map, 'playlist', options, run));
  await settle();
  t.mock.timers.tick(SONG_PREPARATION_TIMEOUT_MS * 5); await settle();
  assert.equal(operation.signal.aborted, false);
  request.observe({ phase: 'job', state: 'leased', job: { ...job, state: 'leased' } });
  t.mock.timers.tick(SONG_PREPARATION_TIMEOUT_MS); await settle();
  assert.equal(operation.signal.aborted, false); assert.deepEqual(states, ['queued', 'leased']);
  downloaded();
  assert.equal((await result).collectionId, 'c');
});

test('o68eh: a background job failing under a joined foreground is not handed over; the foreground prepares fresh', async t => {
  let posts = 0, failed = false;
  const api = createApiClient({ signedIn: () => true, getToken: () => 'unit', fetch: async (input, options = {}) => {
    const path = new URL(input).pathname;
    if (options.method === 'POST') return Response.json({ state: 'queued' }, { status: 202, headers: { location: `/v1/requests/job-${++posts}` } });
    if (path === '/v1/requests/job-1') return Response.json({ state: failed ? 'failed' : 'leased' });
    if (path.startsWith('/v1/requests/')) return Response.json({ state: 'queued' });
    return Response.json({ code: 'provider_not_found' }, { status: 404 });
  } });
  const source = (song, via, options) => prepareApiSong(api, song, { ...options, importPackages: null, importConverted: async () => ({}) }, () => {}, via);
  const run = { recipe: {}, purpose: 'play', position: 0, map: {}, queue: [{}, map] };
  const context = vm.createContext({ state: { run }, run, selectedApiRecipe: () => null, songPreparationWait, workoutSongKey: () => 'key', menu: null,
    nextSong: { holds: () => false }, apiContent: { isApiSong: () => true, download: source, prepare: source }, preparationFailureDetails: error => error.message,
    console: { warn() {} }, AbortController });
  vm.runInContext(`${hook('prepareWorkoutSong')}\n${hook('downloadRemainingSongs').split('\n}\n')[0]}\n}\nglobalThis.prepare = prepareWorkoutSong; globalThis.downloadAll = downloadRemainingSongs;`, context);
  const downloading = context.downloadAll(run, 'playlist');
  await new Promise(resolve => setTimeout(resolve, 1200));
  assert.equal(posts, 1); assert.equal(run.pendingDownload.job.state, 'leased');
  const seen = [], owner = createNextSongPreparation((song, via, options) => context.prepare(song, via, options, run));
  const controller = new AbortController();
  t.after(() => controller.abort()); // A failed assertion must not leave the job polling.
  const foreground = owner.take(run, map, 'playlist', { signal: controller.signal, onProgress: progress => { if (progress.job) seen.push([progress.job.location, progress.job.state]); } });
  const cancelled = assert.rejects(foreground, { name: 'AbortError' });
  await settle(); failed = true;
  await downloading; await new Promise(resolve => setTimeout(resolve, 100));
  assert.ok(!seen.some(([, state]) => state === 'failed'), 'the failed background job never reaches the foreground');
  assert.deepEqual(seen.at(-1), ['/v1/requests/job-2', 'queued'], 'the foreground submits again and waits on the new job');
  assert.equal(posts, 2, 'one background POST, one foreground POST');
  controller.abort(); await cancelled;
});

// 39rhe: one new pick per real Retry press, only after a server-confirmed failed job.
const limitText = 'This song could not be prepared after several tries. Try again later.';
async function retryGame({ retryable, limited = false } = {}) {
  const { bundle, archive } = await sourceAudioFixture('unit-retry-package', '5e');
  const calls = [], views = [];
  let posts = 0, latest = '';
  const api = createApiClient({ signedIn: () => true, getToken: async () => 'unit-token', fetch: async (input, init = {}) => {
    const url = new URL(input), method = init.method ?? 'GET';
    calls.push(`${method} ${url.pathname}`);
    const provider = providerZipResponse(input, init, archive);
    if (provider) return provider;
    if (url.pathname === '/v1/picks') {
      if (++posts > 1 && limited) return Response.json({ code: 'restart_limited', message: limitText, retryable: true, details: { jobId: 'unit' } }, { status: 429 });
      latest = `/v1/requests/job-${posts}`;
      return Response.json({ state: 'queued' }, { status: 202, headers: { location: latest } });
    }
    if (url.pathname.startsWith('/v1/requests/')) {
      if (url.pathname === '/v1/requests/job-1') return Response.json({ state: 'failed', error: 'worker failed', code: 'conversion_failed', retryable });
      return Response.json({ state: 'done', chartKey: 'k', packageSha256: 's' });
    }
    if (url.pathname.endsWith('/package')) return latest === '/v1/requests/job-2' ? Response.json(bundle) : Response.json({}, { status: 404 });
    assert.fail(`unexpected request ${url.pathname}`);
  } });
  const owner = createNextSongPreparation((song, via, options) => prepareApiSong(api, song, { ...options, importPackages: null,
    importConverted: async () => ({ collectionId: 'prepared', packageId: bundle.packages[0].packageId }) }, () => {}, via), undefined, run => run.key);
  const run = { map, key: 'unit-run', recipe: { musicalVariants: { mode: 'flow', knees: false } }, songs: [], position: 0, queue: [map], playlist: {}, settings: null };
  const state = { run, mode: 'game' };
  const context = vm.createContext({ setTimeout, clearTimeout, state, flatUi: {}, game: {}, nextSong: owner, createSongPreparation, preparationFailureDetails,
    gameplayMode: () => 'flow', syncDifficulty() {}, getGameSetupSnapshot: () => ({ kneeStrikesEnabled: false, obstaclesEnabled: true }),
    content: {}, stopMenuCamera() {}, showHosted() {}, gameRunActive: () => true, auth: { signedIn: true },
    flatGameView: () => ({ playlist: { songs: [] } }), showFlatGameplay: (_route, view) => views.push(view), console: { error() {} }, say() {},
    mountFlatGameplay() {}, playLibrarySong: async () => {}, scheduleNextSong() {}, downloadRemainingSongs: async () => {} });
  Object.assign(context, { vertical: {}, calibrationUi: {} });
  vm.runInContext(`${hook('workoutSongKey')}\n${hook('refreshSongPreparation')}\n${hook('retrySongPreparation')}\n${hook('playSong')}\nglobalThis.play = playSong; globalThis.retry = retrySongPreparation;`, context);
  await context.play(run);
  const press = async () => { context.retry(); for (let i = 0; i < 100 && run.preparation?.status === 'loading'; i++) await new Promise(resolve => setTimeout(resolve, 20)); await settle(); };
  return { run, views, calls, press, posts: () => posts };
}

for (const retryable of [undefined, null, true]) test(`39rhe: a failed job (retryable ${retryable}) keeps Retry; one press sends one pick and follows its new Location`, async () => {
  const f = await retryGame({ retryable });
  assert.equal(f.run.preparation.status, 'error');
  assert.equal(f.posts(), 1);
  assert.equal(f.views.at(-1).canRetry, true); assert.equal(f.views.at(-1).retryHidden, false);
  assert.equal(f.views.at(-1).error, "Couldn't load the next song.");
  const before = f.calls.length;
  await f.press();
  assert.equal(f.posts(), 2);
  const after = f.calls.slice(before);
  assert.ok(after.includes('GET /v1/requests/job-2'));
  assert.ok(!after.includes('GET /v1/requests/job-1'), 'the old Location is replaced');
  assert.equal(f.run.preparation, null); assert.equal(f.run.hostedStarted, true);
});

test('39rhe: retryable false hides Retry and sends no further pick', async () => {
  const f = await retryGame({ retryable: false });
  assert.equal(f.run.preparation.status, 'error');
  assert.equal(f.views.at(-1).retryHidden, true); assert.equal(f.views.at(-1).canRetry, false);
  assert.equal(f.posts(), 1);
});

test('39rhe: restart_limited shows the server message, keeps Retry and never posts by itself', async () => {
  const f = await retryGame({ limited: true });
  await f.press();
  assert.equal(f.posts(), 2);
  const view = f.views.at(-1);
  assert.equal(view.error, limitText); assert.equal(view.serverMessage, limitText); assert.equal(view.status, limitText);
  assert.equal(view.canRetry, true); assert.equal(view.retryHidden, false);
  const quiet = f.calls.length;
  await new Promise(resolve => setTimeout(resolve, 1500));
  assert.equal(f.calls.length, quiet, 'no poll or retry loop');
  await f.press();
  assert.equal(f.posts(), 3, 'one more pick only for one more press');
});

test('39rhe: a lookahead only rereads a failed job; the real song start sends one pick', async () => {
  const seen = [];
  const owner = createNextSongPreparation(async (_map, _via, options) => {
    seen.push({ background: options.background, location: options.resumeJob?.location });
    options.onProgress({ phase: 'job', job: { ...job, state: 'failed' } });
    throw new Error('failed');
  }, undefined, run => run.key);
  const run = { key: 'k' };
  await owner.start(run, map, 'playlist'); owner.clear();
  await owner.start(run, map, 'playlist');
  assert.equal(seen[1].location, job.location, 'background keeps the failed job');
  await assert.rejects(owner.take(run, map, 'playlist'), /failed/);
  assert.deepEqual(seen.at(-1), { background: false, location: undefined });
});

test('39rhe: a lookahead job failing while the song start waits is reread, not requested again', async () => {
  const seen = [];
  let fail;
  const owner = createNextSongPreparation(async (_map, _via, options) => {
    seen.push(options.resumeJob?.state);
    if (options.background) { options.onProgress({ phase: 'job', job }); await new Promise((_, reject) => { fail = () => {
      options.onProgress({ phase: 'job', job: { ...job, state: 'failed' } }); reject(new Error('failed')); }; }); }
    throw new Error('failed');
  }, undefined, run => run.key);
  const run = { key: 'k' };
  void owner.start(run, map, 'playlist'); await settle();
  const taken = assert.rejects(owner.take(run, map, 'playlist'), /failed/);
  await settle(); fail(); await taken;
  assert.deepEqual(seen, [undefined, 'failed']);
});
