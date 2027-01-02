// @ts-check
// Source regressions; real hosted playback/performance belongs to e2e-hosted-scene.mjs.
import test from "node:test";
import { hostedSongScore } from '../src/integration/hosted-song-score.js';
import { songBoard } from '../src/integration/song-boards.js';
import { completionKey, createCompletionHistory } from '../src/integration/completion-history.js';
import { rememberRecent } from '../src/integration/device-recent.js';
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { collectionBatch } from "../src/integration/library-import.js";
import { backgroundSongTask, createNextSongPreparation, NEXT_SONG_LOOKAHEAD_DELAY_MS, songPreparationWait } from "../src/integration/next-song.js";
import { songChartChoice } from '../src/integration/preview-screen-model.js';
import { createRunRecipe, selectedApiRecipe, applyRunAuthoredSelection } from '../src/integration/run-recipe.js';
import { createSongPreparation, preparationFailureDetails } from '../src/integration/song-preparation.js';
import { playCountdown } from '../src/play-countdown.js';
import { defaultWorkoutModifiers } from '../src/workout-modifiers.js';
import { difficultyLevels, createAdaptiveSongRun, recordAdaptiveSong, createGuestAthleteRatingStore, effectiveAthleteDifficulty, emptyAthleteRatingState, initialPreparedDifficulty, planAdaptiveSong } from "../src/athlete-adaptive.js";
import { storedKneeAnalysis } from "../src/import-knee-analysis.js";
import { canonicalJson, exportConvertedPackages, prefixedSha256, validateAuthoredPackage, validateGeneratedAudioManifest, verifyGeneratedAudio, generatedAudioManifestEntry } from "@aerobeat/web-content-authoring";
import { unzipSync, zipSync } from 'fflate';
import { computeBeatSaverMapHash, inspectBeatSaverArchive } from '@aerobeat/web-vendor-beatsaver';
import { createApiClient, prepareApiSong } from '../src/integration/api-content.js';
import { decode, encodeVorbis } from '../src/integration/generated-audio-codecs.js';
import { prepareConvertedSongInMemory, prepareEncodedSongInMemory } from '../src/integration/package-import-worker.js';
import { sourceAudioFixture, providerZipResponse, sha256 } from './source-audio-fixture.js';
import { serverFinalFixture } from "./server-final-fixture.js";
import { createAeroContentRuntime } from "@aerobeat/web-content";
import * as gameplaySelection from "../src/gameplay-mode-selection.js";
import { DEFAULT_THEME_ID, readAthleteThemeId, resolveTheme } from '../src/integration/theme-picker.js';
import { themeEquippable } from '../src/integration/theme-locks.js';
const themeCatalog = JSON.parse(readFileSync(new URL('../src/integration/theme-catalog.json', import.meta.url), 'utf8'));

const tick = () => new Promise((resolve) => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((r, j) => { resolve = r; reject = j; }); return { promise, resolve, reject }; }

test('a ready XR handoff defers progress but not pose, recovery or a stalled start', () => {
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const preparation = { dirty: true, status: 'loading', handoffUntil: 1000, needsPose: false };
  const run = { preparation, position: 1, songs: [] }, views = [];
  let now = 0;
  const refresh = vm.runInNewContext(app.slice(app.indexOf('function refreshSongPreparation('), app.indexOf('function retrySongPreparation(')) + 'refreshSongPreparation', {
    state: { run }, gameRunActive: () => true, performance: { now: () => now },
    flatGameView: () => ({ playlist: { songs: [] } }), showFlatGameplay: (_, view) => views.push(view)
  });
  refresh();
  assert.equal(views.length, 0);
  assert.equal(preparation.dirty, true);
  preparation.needsPose = true;
  refresh();
  assert.equal(views.pop().needsPose, true);
  Object.assign(preparation, { dirty: true, needsPose: false, status: 'error' });
  refresh();
  assert.equal(views.pop().canRetry, true);
  Object.assign(preparation, { dirty: true, status: 'loading' });
  now = 1000;
  refresh();
  assert.equal(views.pop().canCancel, true);
});

for (const scenario of ['ready', 'pending', 'changed key', 'restart']) {
  test(`manual Next keeps only matching background work: ${scenario}`, async () => {
    const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
    const queue = [{ id: 'first' }, { id: 'second' }];
    const run = { xr: true, recipe: {}, queue, map: queue[0], position: 0 };
    const entered = deferred(), work = deferred();
    let key = 1, prepared = 0, consumed = 0, played = 0;
    const nextSong = createNextSongPreparation(async map => {
      prepared++;
      entered.resolve();
      await work.promise;
      return { packageId: map.id };
    }, async () => { consumed++; }, () => key);
    const started = nextSong.start(run, queue[1], 'daily');
    await entered.promise;
    if (scenario !== 'pending') { work.resolve(); await started; }
    if (scenario === 'changed key') key++;
    const navigate = vm.runInNewContext(
      app.slice(app.indexOf('async function navigateWorkoutSong('), app.indexOf('// Progress callbacks')) +
      app.slice(app.indexOf('async function stopHostedForNavigation('), app.indexOf('async function skipPreparingSong(')) +
      'navigateWorkoutSong', {
        state: { run }, nextSong, gameRunActive: () => true,
        flatUi: { session: { session: { state: 'paused_manual' } } },
        game: { hostedAdvance: true, endHostedPlay: async () => {} },
        async playSong(current) {
          played++;
          assert.equal(current.map, queue[scenario === 'restart' ? 0 : 1]);
          assert.equal(nextSong.ready(current, current.map), scenario === 'ready');
          const selection = nextSong.take(current, current.map, 'daily');
          work.resolve();
          assert.equal((await selection).packageId, current.map.id);
        }
      });
    await navigate(scenario === 'restart' ? 'restart' : 'nextSong');
    const reused = scenario === 'ready' || scenario === 'pending';
    assert.equal(played, 1);
    assert.equal(prepared, reused ? 1 : 2);
    assert.equal(consumed, reused ? 1 : 0);
  });
}

test('only a settled matching lookahead can bypass the XR loading card', async () => {
  const run = {}, map = {}, work = deferred();
  let key = 1;
  const next = createNextSongPreparation(async () => work.promise, undefined, () => key);
  const started = next.start(run, map, 'daily');
  assert.equal(next.ready(run, map), false);
  work.resolve({ packageId: 'next' });
  await started;
  assert.equal(next.ready(run, map), true);
  assert.equal(next.ready({}, map), false);
  assert.equal(next.ready(run, {}), false);
  key++;
  assert.equal(next.ready(run, map), false);
  next.clear();
  assert.equal(next.ready(run, map), false);
  const failed = createNextSongPreparation(async () => { throw Error('unavailable'); });
  await failed.start(run, map, 'daily');
  assert.equal(failed.ready(run, map), false);
});

for (const interruption of ['clear', 'failure', 'actor change', 'new run']) test(`selected immediate DONE survives only same-run lookahead interruption: ${interruption}`, { timeout: 2000 }, async () => {
  const entered = deferred(), run = {}, map = { provider: 'beatsaver', mapId: '4980', songName: 'Test' };
  const recipe = { musicalVariants: { profile: 'selected-v1', mode: 'mixed', lane: '360', knees: false } };
  const done = { state: 'done', selectedMusicalProfile: recipe.musicalVariants, chartKey: 'a'.repeat(64), packageSha256: 'b'.repeat(64) };
  let picks = 0, reads = 0, actor = 1;
  const api = createApiClient({ getToken: () => `test-${actor}`, fetch: async (url, init) => {
    if (init.method === 'POST') { picks++; return Response.json(done); }
    if (String(url).includes('/package?')) return Response.json({});
    if (++reads === 1) {
      entered.resolve();
      if (interruption !== 'failure') await new Promise(resolve => init.signal.addEventListener('abort', resolve, { once: true }));
      throw Error('interrupted');
    }
    return Response.json({ ...done, packageSha256: 'c'.repeat(64) });
  } });
  const next = createNextSongPreparation((song, via, options) => prepareApiSong(api, song, { ...options, recipe, importPackages: null }, () => {}, via), undefined, () => actor);
  const warm = next.start(run, map, 'daily');
  await entered.promise;
  if (interruption !== 'failure') next.clear();
  await warm;
  if (interruption === 'actor change') actor++;
  await assert.rejects(next.take(interruption === 'new run' ? {} : run, map, 'daily'), /final identity mismatch/);
  assert.equal(reads, 2);
  assert.equal(picks, ['actor change', 'new run'].includes(interruption) ? 2 : 1);
});

test('cold foreground is an owned abortable slot; clear rejects without waiting for a late provider', { timeout: 1000 }, async () => {
  const entered = deferred(), late = deferred(); let signal, consumes = 0;
  const next = createNextSongPreparation(async (_map, _via, options) => { signal = options.signal; entered.resolve(); return late.promise; }, async () => { consumes++; });
  const pending = next.take({}, {}, 'daily'); await entered.promise;
  next.clear();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(signal.aborted, true);
  late.resolve('stale'); await tick(); assert.equal(consumes, 0);
});

test('background metadata consume receives the live preparation signal and cancellation reason', { timeout: 1000 }, async () => {
  const entered = deferred(), pending = deferred(), controller = new AbortController(), reason = new Error('cancel metadata read');
  const run = {}, map = {}, selection = {}, signals = [];
  const next = createNextSongPreparation(async () => selection, async (value, options) => {
    assert.equal(value, selection); signals.push(options.signal); entered.resolve(); await pending.promise;
  });
  next.start(run, map, 'daily');
  const taking = next.take(run, map, 'daily', { signal: controller.signal });
  await entered.promise; assert.equal(signals[0].aborted, false);
  controller.abort(reason);
  await assert.rejects(taking, error => error === reason);
  assert.equal(signals[0].aborted, true); assert.equal(signals[0].reason, reason);
  pending.resolve(); await tick();
});

test('external whole-operation abort reaches foreground signal/checkpoint with exact reason, no retry', { timeout: 1000 }, async () => {
  const controller = new AbortController(), entered = deferred(), reason = new Error('whole preparation deadline'); let options, calls = 0;
  const next = createNextSongPreparation(async (_map, _via, value) => { calls++; options = value; entered.resolve(); return new Promise(() => {}); });
  const pending = next.take({}, {}, 'playlist', { signal: controller.signal }); await entered.promise;
  controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  assert.equal(options.signal.reason, reason);
  assert.throws(() => options.checkpoint(), error => error === reason);
  assert.equal(calls, 1);
});

test('prefetch replays copied actual progress then streams observations; stale callbacks are ignored', async () => {
  const entered = deferred(), pending = deferred(), run = {}, map = {}; let report;
  const next = createNextSongPreparation(async (_map, _via, options) => {
    report = options.onProgress;
    const actual = { phase: 'download', loadedBytes: 3, totalBytes: 10 };
    report(actual); actual.loadedBytes = 999; entered.resolve(); return pending.promise;
  });
  next.start(run, map, 'daily'); await entered.promise;
  const observations = [];
  const take = next.take(run, map, 'daily', { onProgress: progress => observations.push(progress) });
  assert.deepEqual(observations, [{ phase: 'download', loadedBytes: 3, totalBytes: 10 }]);
  assert.ok(Object.isFrozen(observations[0]));
  report({ phase: 'import' }); assert.deepEqual(observations[1], { phase: 'import' });
  next.clear(); await assert.rejects(take, { name: 'AbortError' });
  report({ phase: 'late' }); pending.resolve('old'); await tick(); assert.equal(observations.length, 2);
});

test('already aborted take cancels matching prefetch; explicit background cancellation never retries', async () => {
  const entered = deferred(), run = {}, map = {}, controller = new AbortController(); let signal, calls = 0;
  const next = createNextSongPreparation(async (_map, _via, options) => { calls++; signal = options.signal; entered.resolve(); return new Promise(() => {}); });
  next.start(run, map, 'daily'); await entered.promise; controller.abort();
  await assert.rejects(next.take(run, map, 'daily', { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(signal.aborted, true); assert.equal(calls, 1);
  const explicit = createNextSongPreparation(async () => { calls++; throw new DOMException('cancelled by provider', 'AbortError'); });
  explicit.start(run, map, 'daily');
  await assert.rejects(explicit.take(run, map, 'daily'), { name: 'AbortError' });
  assert.equal(calls, 2);
});

test('replacement aborts foreground by exact map object, including equal provider ids', async () => {
  const entered = deferred(), old = deferred(), run = {}, first = { id: 'same' }, second = { id: 'same' }; let signal;
  const next = createNextSongPreparation(async (map, _via, options) => { if (map === first) { signal = options.signal; entered.resolve(); return old.promise; } return 'new'; });
  const stale = next.take(run, first, 'daily'); await entered.promise;
  assert.equal(await next.take(run, second, 'daily'), 'new');
  await assert.rejects(stale, { name: 'AbortError' }); assert.equal(signal.aborted, true);
  old.resolve('old');
});

test('Mixed lookahead starts after readiness, but native warming waits for the next playing position', { timeout: 2000 }, async () => {
  const run = {}, second = { id: 'second' }, third = { id: 'third' }, fourth = { id: 'fourth' };
  const ready = deferred(), staged = deferred(), last = deferred();
  const started = [], warmed = [], consumed = [];
  const next = createNextSongPreparation(async (map, _via, options) => {
    started.push(map);
    if (map === second) await ready.promise;
    if (map === third) staged.resolve();
    if (map === fourth) last.resolve(options.signal);
    await options.waitForTurn?.();
    warmed.push(map);
    return map;
  }, async value => { consumed.push(value); });
  next.start(run, second, 'playlist', third);
  await backgroundSongTask(new AbortController().signal);
  assert.ok(!started.includes(third));
  ready.resolve(); await staged.promise;
  assert.deepEqual(warmed, [second]);
  assert.equal(await next.take(run, second, 'playlist'), second);
  assert.deepEqual(warmed, [second]);
  next.start(run, third, 'playlist', fourth);
  const signal = await last.promise;
  assert.deepEqual(started, [second, third, fourth]);
  assert.deepEqual(warmed, [second, third]);
  assert.equal(await next.take(run, third, 'playlist'), third);
  next.clear(); assert.ok(signal.aborted);
  assert.deepEqual(consumed, [second, third]);
});

test('Mixed lookahead drops staged work when the selection key changes before promotion', { timeout: 2000 }, async () => {
  const run = { lane: '90' }, second = { id: 'second' }, third = { id: 'third' };
  const staged = deferred(), warmed = [];
  const next = createNextSongPreparation(async (map, _via, options) => {
    const lane = run.lane;
    if (options.waitForTurn) {
      staged.resolve(options.signal);
      await options.waitForTurn();
    }
    warmed.push([map.id, lane]);
    return lane;
  }, undefined, (owner, map) => `${owner.lane}:${map.id}`);
  next.start(run, second, 'playlist', third);
  const stale = await staged.promise;
  assert.equal(await next.take(run, second, 'playlist'), '90');
  run.lane = '360';
  next.start(run, third, 'playlist');
  assert.ok(stale.aborted);
  assert.equal(await next.take(run, third, 'playlist'), '360');
  assert.deepEqual(warmed, [['second', '90'], ['third', '360']]);
});

test('concurrent take joins one correct prefetch consumption', async () => {
  const run = {}, map = {}; let consumes = 0, calls = 0;
  const next = createNextSongPreparation(async () => { calls++; return 'ready'; }, async () => { consumes++; });
  next.start(run, map, 'daily');
  assert.deepEqual(await Promise.all([next.take(run, map, 'daily'), next.take(run, map, 'daily')]), ['ready', 'ready']);
  assert.equal(calls, 1); assert.equal(consumes, 1);
});

test("one next song prepares before advance, in a real host task, without changing the current run", async () => {
  const current = { packageId: "current", chart: [1, 2], calibration: "tpose", audio: "current", score: 5, adaptation: "current" };
  const run = { position: 0, map: { id: "song1" }, queue: [{ id: "song1" }, { id: "song2" }, { id: "song3" }], current };
  const before = structuredClone(run), calls = [], prepared = deferred();
  const next = createNextSongPreparation(async (map, via, options) => {
    calls.push([map, via]);
    assert.equal(options.signal.aborted, false);
    prepared.resolve();
    return { collectionId: "song2", packageId: "difficulty-hash" };
  });
  next.start(run, run.queue[1], "daily");
  next.start(run, run.queue[1], "daily");
  assert.equal(calls.length, 0, "not a synchronous/microtask preload on the frame callback");
  await prepared.promise;
  assert.deepEqual(run, before, "preparation cannot change song, chart, score, audio or adaptation");
  assert.deepEqual(calls, [[run.queue[1], "daily"]], "only one next song, not the whole queue");
  assert.deepEqual(await next.take(run, run.queue[1], "daily"), { collectionId: "song2", packageId: "difficulty-hash" });
  assert.equal(calls.length, 1, "cached advance does not acquire/render/import twice");
});

test("short-song advance waits for the same preparation, not a second import", async () => {
  const pending = deferred(), entered = deferred(), run = {}, map = {}, calls = [];
  const next = createNextSongPreparation(async () => { calls.push(1); entered.resolve(); return pending.promise; });
  next.start(run, map, "playlist");
  await entered.promise;
  let completed = false;
  const advance = next.take(run, map, "playlist").then((r) => { completed = true; return r; });
  await tick();
  assert.equal(completed, false);
  pending.resolve("ready");
  assert.equal(await advance, "ready");
  assert.equal(calls.length, 1);
});

test("stop, skip and replacement isolate late preparation even for the same song ID", async () => {
  const pending = deferred(), entered = deferred(), run = {}, map = { id: "same" };
  const next = createNextSongPreparation(async (_map, _via, options) => {
    if (!options.background) return "foreground";
    entered.resolve(); await pending.promise;
    return "old result";
  });
  next.start(run, map, "daily"); await entered.promise;
  const stale = next.take(run, map, "daily");
  next.clear(); pending.resolve();
  await assert.rejects(stale, { name: "AbortError" });
  assert.equal(await next.take({}, { id: "same" }, "daily"), "foreground");
});

test("background failure retries the unchanged foreground fallback; unavailable packages remain null", async () => {
  const entered = deferred(), run = {}, map = {}, calls = [];
  const next = createNextSongPreparation(async (_map, via, options) => {
    calls.push([via, options.background]);
    if (options.background) { entered.resolve(); throw new Error("background unavailable"); }
    return null;
  });
  next.start(run, map, "daily"); await entered.promise;
  assert.equal(await next.take(run, map, "daily"), null);
  assert.deepEqual(calls, [["daily", true], ["daily", false]]);
});

test("cooperative yield is a real MessageChannel host task and remains abortable", async () => {
  const controller = new AbortController();
  let completed = false;
  const pending = backgroundSongTask(controller.signal).then(() => { completed = true; });
  await Promise.resolve();
  assert.equal(completed, false, "host yield is not Promise.resolve/microtask yielding");
  await pending;
  controller.abort();
  assert.throws(() => backgroundSongTask(controller.signal), { name: "AbortError" });
  const cancelled = new AbortController(), inFlight = backgroundSongTask(cancelled.signal);
  cancelled.abort();
  await assert.rejects(inFlight, { name: "AbortError" });
});

test("actual next preparation progresses DURING N even when idle scheduler withholds every task", { timeout: 2000 }, async (t) => {
  const previousScheduler = Object.getOwnPropertyDescriptor(globalThis, "scheduler");
  let idleCalls = 0;
  Object.defineProperty(globalThis, "scheduler", { configurable: true, value: { postTask() { idleCalls++; return new Promise(() => {}); } } });
  t.after(() => {
    if (previousScheduler) Object.defineProperty(globalThis, "scheduler", previousScheduler); else delete globalThis.scheduler;
  });
  let calls = 0, consumes = 0;
  const run = { phase: "playing", currentPackage: "N", rating: 2 }, before = structuredClone(run), map = {}, ready = deferred();
  const next = createNextSongPreparation(async (_map, _via, options) => {
    calls++;
    await options.checkpoint();
    await options.checkpoint();
    await backgroundSongTask(options.signal); // The vendor's direct yield shares this path too.
    ready.resolve(); return "ready";
  }, async () => { consumes++; });
  next.start(run, map, "daily"); next.start(run, map, "daily");
  assert.equal(calls, 0, "preparation is not synchronous work on the frame callback");
  await ready.promise; // Must finish BEFORE take, not only after a priority promotion at advance.
  assert.deepEqual(run, before, "current N and final-rating inputs stay untouched");
  assert.equal(consumes, 0, "no foreground refresh/select while N plays");
  assert.equal(idleCalls, 0, "no idle-only scheduling branch can starve the pipeline");
  assert.equal(await next.take(run, map, "daily"), "ready");
  assert.equal(calls, 1, "same cached/in-flight work, no duplicate acquisition");
  assert.equal(consumes, 1);
});

import * as activity from '../src/activity-calories.js';
import { GUEST, offlineCoverUrls, rememberOffline, saveOfflineCover } from '../src/integration/offline-workouts.js';
import { fullPlaylistRun, workoutPlaylist, saveGuestScore } from '../src/integration/playlist-scores.js';
import { leaderboardRun } from '../src/integration/leaderboard-run.js';
import { completedWorkout, workoutBoard } from '../src/integration/workout-result.js';
import { workoutGrade } from '@aerobeat/web-ui/screens';
import { runSummary } from '../src/integration/workout-history.js';
import { xrInput } from '../src/athlete-adaptive.js';

// Join the ACTUAL producer and hosted-start methods to the ACTUAL update callback.
// Do not fabricate fields on run: doing so hid the nonexistent advance flag regression.
function producedHostRun({ auth = { athlete: null }, posted, xr = false, hostedAdvance = true, active = true, purpose = 'play', single = false, standalone, unavailable = [], playlistTheme = null,
  choices = { mode: 'flow', lane: 'off', knees: true }, calibrationGate = Promise.resolve(), downloaded = false, extraMap = false, previewModifiers,
  requestRecent = async () => ({ status: 200, body: { plays: [] } }),
  download = async song => async () => ({ collectionId: song.id, packageId: song.id }) } = {}) {
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  // Execute the actual producer, preparation, native-entry ordering, recovery and
  // visibility guards. Only SDK/DOM boundaries are spies, not copied algorithms.
  const source = app.slice(app.indexOf('function workoutSongKey('), app.indexOf('const inbox = createInbox(')) +
    app.slice(app.indexOf('function paidWorkoutAccess('), app.indexOf('async function selectMode(')) +
    app.slice(app.indexOf('function clearPreviewPreparation('), app.indexOf('function preparePreviewSong(')) +
    app.slice(app.indexOf('async function startRun('), app.indexOf('// Game → menu'));
  const calibrationStart = app.indexOf('async function closeCalibrationForPlay(');
  const closeCalibration = app.slice(calibrationStart, app.indexOf('\n}\n', calibrationStart) + 3);
  const recovery = app.slice(app.indexOf('function gameRunActive('), app.indexOf('function showFlatGameplay('));
  const sync = app.slice(app.indexOf('function syncBetween('), app.indexOf('function leaveRound5('));
  const back = app.slice(app.indexOf('function backToMenu('), app.indexOf('async function showResults('));
  const endHandler = app.slice(app.indexOf('game.addEventListener("aerobeat-hosted-play-end"'), app.indexOf('// Leaving VR during'));
  // 1xlab: the actual Home theme restore, against a world switcher spy (no renderer).
  const homeTheme = app.slice(app.indexOf('function resolveHomeTheme('), app.indexOf('async function applyAthlete('));
  let world = 'frutiger-aqua'; const switches = [], results = [];
  const ending = app.slice(app.indexOf('function nextStationSong('), app.indexOf('// Flat and VR: hosted teardown'));
  const maps = [{ id: 'current', songName: 'Current' }, { id: 'next', songName: 'Next' }, { id: 'not-next', songName: 'Later' }, ...(extraMap ? [{ id: 'fourth', songName: 'Fourth' }] : [])];
  if (standalone) maps.splice(0, maps.length, standalone);
  const playlist = { name: 'Unit playlist', maps }, state = { mode: 'menu', run: null, athleteTier: 'paid', beatEffects: true }, calls = [], views = [], mounts = [], hostCalls = [], takes = [], authored = [], setups = [], ended = [], finishes = [];
  const snapshot = { session: { state: 'playing', purpose } }, startingHost = deferred(), entered = deferred(), hosting = { promise: startingHost.promise };
  const flatUi = {}, listeners = {}, cleanup = { promise: Promise.resolve() }, endCalls = [], updates = [], notes = [];
  let clears = 0, engineModifiers = { ...defaultWorkoutModifiers, locked: false };
  const modifierCalls = [];
  // Capture only the next-song lookahead timer so tests control when playback is "10 s in".
  const lookaheads = new Map();
  const timers = { setTimeout: (fn, ms) => { if (ms !== NEXT_SONG_LOOKAHEAD_DELAY_MS) return setTimeout(fn, ms); const id = { lookahead: ms }; lookaheads.set(id, fn); return id; },
    clearTimeout: id => { if (!lookaheads.delete(id)) clearTimeout(id); } };
  const fireLookahead = () => { const pending = [...lookaheads.values()]; lookaheads.clear(); pending.forEach(fn => fn()); return pending.length; };
  const host = async (host, selection, options) => { hostCalls.push({ host, selection, options }); entered.resolve(); await hosting.promise; };
  const menu = { xr: { active: xr && active }, app: {}, context: { camera: {} }, rig: {}, hidden: false, setHidden(value) { this.hidden = value; } };
  const game = { setWebcamCalibrationCaptureEnabled(enabled){assert.equal(enabled,false,'ordinary workout transitions never enable body measurement');}, hostedAdvance, graph: { gameplay: { getSnapshot: () => snapshot } }, playInHosted: host, playInHostedVr: host,
    setSongLeaderboard(board) { vertical.nativeBoard = board; },
    setAthleteDifficulty() {}, getWorkoutModifiersSnapshot: () => ({ ...engineModifiers }),
    // SDK spy: records what Start applies and how many native entries preceded it.
    setWorkoutModifiers: async modifiers => { modifierCalls.push({ modifiers: { ...modifiers }, hostCallsBefore: hostCalls.length }); engineModifiers = { ...modifiers, locked: false }; },
    cancelBodyCalibration: async () => calibrationGate, setAuthoredTransitionSelection: async value => { authored.push(value); return value; },
    endHostedPlay: async reason => { endCalls.push(reason); await cleanup.promise; },
    addEventListener: (name, callback) => { listeners[name] = callback; } };
  const identity = app.slice(app.indexOf('function dataAccountId()'), app.indexOf('function updateAccountDataView('));
  const week = app.slice(app.indexOf('async function refreshHomeWeek('), app.indexOf('function primaryView('));
  const artwork = app.slice(app.indexOf('function menuArtwork('), app.indexOf('function imageFor('));
  const vertical = { difficulty: 'auto', ...(previewModifiers ? { previewModifiers } : {}) };
  const completion = createCompletionHistory({ storage: () => null, refresh() {}, wait() {},
    request: requestRecent });
  const api = vm.runInNewContext(`let starting = false; const offlineOpening = { store() {}, pause() {} }; ${artwork}; ${week}; ${identity}; ${closeCalibration}; ${source}; ${recovery}; ${sync}; ${ending}; ${back}; ${endHandler}; ${homeTheme};
    ({startRun, playDownloaded, playSong, navigateWorkoutSong, retrySongPreparation, skipPreparingSong, stopHostedForNavigation, exitActiveWorkout, endWorkout, backToMenu, refreshSongPreparation, flatGameView, syncBetween, syncFlatGameplay});`, {
    ...timers, songChartChoice, playCountdown, NEXT_SONG_LOOKAHEAD_DELAY_MS, songPreparationWait, AbortController, workoutVideo: async () => null, console: { warn() {}, error() {} }, createRunRecipe, selectedApiRecipe, applyRunAuthoredSelection, createSongPreparation, preparationFailureDetails, DOMException,
    rememberRecent, fullPlaylistRun, workoutPlaylist, saveGuestScore, leaderboardRun, songBoard, songPosts: new Map(), completedWorkout, workoutBoard, workoutGrade, runSummary, xrInput, sessionBoards: new Map(),
    boardKey: playlist => playlist.id, publicBoard: { reset() {} }, songBoards: { reset() {} }, feverEnvelope() {},
    completionKey, completion,
    GUEST, offlineCoverUrls, rememberOffline, saveOfflineCover,
    ...activity, auth, vertical, isApiPlaylist: p => p.source === 'aerobeat-api', crypto: globalThis.crypto, videoEnabled: () => false, refreshRound5: () => updates.push(vertical.homeWeek), isThemePickerTier: () => false, readPlaylistThemeToggle: () => true, pickerStorage: () => null,
    calibrationUi: { busy: false, complete: true }, calibrationProfile: { inputMode: () => xr ? 'vr' : 'webcam' },
    state, game, Date, content: { playlistOfTheDay: playlist, sources: { playlistOfTheDay: 'api-daily' } }, menu,
    previewChoices: () => choices, gameplayMode: () => 'flow', getGameSetupSnapshot: () => ({ kneeStrikesEnabled: choices.knees }), setGameSetupSnapshot: setup => setups.push(setup),
    getAudioMixSnapshot: () => ({ musicVolume: 1, sfxVolume: 1 }), imageFor: value => value ?? null,
    applyPlaylistTheme: async () => { if (playlistTheme) world = playlistTheme; }, stopMenuCamera() {}, showHosted() {}, say: note => notes.push(note), message: error => error.message,
    resolveTheme, readAthleteThemeId, themeEquippable, currentThemeAwards: () => null, themeCatalog, DEFAULT_THEME_ID,
    registry: { current: () => ({ id: world }), get: id => ({ id }) }, switcher: { show: async id => { switches.push(id); world = id; } },
    syncDifficulty() {}, flatUi, leaveRound5() {}, kitHost: null, mountFlatGameplay: run => mounts.push(run),
    showFlatGameplay: (phase, view) => { flatUi.phase = phase; flatUi.view = view; views.push({ phase, view }); },
    refreshLibraryPlace() {}, showRound5: route => { vertical.route = route; }, showResults: () => { results.push(state.lastResult); vertical.route = 'results'; }, dispatchEvent() {}, CustomEvent: class {}, backButton: { click() {} },
    round5Host: { update: view => updates.push(view) },
    apiContent: { isApiSong: () => true, download,
      clearPreviewAudio() {}, playlistStarted() {}, playlistFinished: (...args) => { finishes.push(args); return posted; }, songEnded: event => ended.push(event) },
    nextSong: { ready: () => false, holds: () => false, clear() { clears++; }, take: async (...args) => { takes.push(args); if (unavailable.includes(args[1].id)) throw new Error('No selected package'); return { collectionId: 'current', packageId: 'current' }; }, start: (...args) => calls.push(args) }
  });
  const data = { collectionId: 'library', packageId: 'downloaded', title: 'Downloaded' };
  const started = downloaded ? api.playDownloaded(data, xr, purpose) : single ? api.startRun(purpose, playlist, maps[0], xr) : api.startRun(purpose, playlist, maps[0], xr, maps);
  return { ...api, game, vertical, state, snapshot, calls, maps, playlist, started, startingHost, entered, hosting, hostCalls, takes, authored, setups, views, mounts, choices, modifierCalls, flatUi, listeners, ended, finishes, menu, cleanup, endCalls, updates, notes, clears: () => clears, lookaheads, fireLookahead,
    completion, switches, results, world: () => world };
}

// 1xlab: a playlist's theme (Winter) gives way to the athlete's own (Aqua here) on every
// way out of the playlist, not only Preview's Home.
test('1xlab: cancelling the first load ("Preparing your workout") returns Home in the athlete theme', async (t) => {
  const f = producedHostRun({ playlistTheme: 'winter-holidays' }); t.after(() => f.state.run?.preparation?.operation.cancel());
  await f.entered.promise;
  assert.equal(f.world(), 'winter-holidays'); assert.ok(f.state.run.preparation, 'still loading');
  await f.exitActiveWorkout(); await f.started; await tick();
  assert.equal(f.state.mode, 'menu'); assert.equal(f.vertical.route, 'home'); assert.equal(f.results.length, 0);
  assert.deepEqual(f.switches, ['frutiger-aqua']); assert.equal(f.world(), 'frutiger-aqua');
});

test('1xlab: leaving the run while it is still starting restores the athlete theme once it settles', async (t) => {
  const f = producedHostRun({ playlistTheme: 'winter-holidays', xr: true }); t.after(() => f.state.run?.preparation?.operation.cancel());
  await f.entered.promise;
  f.backToMenu(); // the path Exit VR takes during loading (listener not loaded here): Home while startRun still holds `starting`
  assert.deepEqual(f.switches, [], 'never swaps worlds under a starting run');
  await f.started; await tick();
  assert.equal(f.vertical.route, 'home'); assert.deepEqual(f.switches, ['frutiger-aqua']);
});

test('1xlab: cancelling from Up Next keeps Playlist Complete in the playlist theme until Home', async (t) => {
  const f = producedHostRun({ playlistTheme: 'winter-holidays' }); t.after(() => f.state.run?.preparation?.operation.cancel());
  await f.entered.promise; f.startingHost.resolve(); await f.started;
  const run = f.state.run, second = deferred(); f.hosting.promise = second.promise;
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 10 } } }); await tick();
  assert.equal(run.position, 1); assert.ok(run.preparation, 'Up Next: song 2 is loading');
  await f.exitActiveWorkout(); await tick();
  assert.equal(f.state.mode, 'menu'); assert.equal(f.results.length, 1, 'Playlist Complete shows the played song');
  assert.equal(f.vertical.route, 'results'); assert.deepEqual(f.switches, [], 'Playlist Complete stays in the playlist world');
  second.resolve();
});

test('1xlab: a completed playlist reaches Playlist Complete in the playlist theme (Home restores; see round5-host)', async () => {
  const f = producedHostRun({ playlistTheme: 'winter-holidays', single: true });
  await f.entered.promise; f.startingHost.resolve(); await f.started;
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 10 } } }); await tick();
  assert.equal(f.state.mode, 'menu'); assert.equal(f.results.length, 1); assert.equal(f.results[0].end, 'completed');
  assert.deepEqual(f.switches, []); assert.equal(f.world(), 'winter-holidays');
});

test('Start reaches native Play without waiting on the remaining downloads, which then run in the background', async () => {
  const fetched = deferred(), downloads = [];
  const f = producedHostRun({ download: async song => { downloads.push(song.id); await fetched.promise; return async () => song.id; } });
  await f.entered.promise;
  assert.deepEqual(downloads, [], 'no download before native Play');
  assert.equal(f.hostCalls.length, 1);
  f.startingHost.resolve(); await f.started;
  const run = f.state.run;
  assert.equal(f.mounts[0], run, 'song 1 plays with songs 2..N still downloading');
  assert.equal(run.hostedStarted, true);
  assert.deepEqual(downloads, ['next'], 'downloads start once song 1 has started, one at a time');
  assert.equal(run.pendingDownload.map, f.maps[1], 'song 2 lookahead can join this in-flight download');
  assert.equal(run.downloaded, undefined);
  fetched.resolve();
  for (let i = 0; i < 8 && !run.downloaded; i++) await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(downloads, ['next', 'not-next']);
  assert.deepEqual([...run.downloads.keys()], [f.maps[1], f.maps[2]]);
  assert.equal(run.downloaded, true);
  assert.ok(f.views.every(({ view }) => !/Downloading song/.test(JSON.stringify(view ?? {}))), 'no foreground download card over gameplay');
});

test('Start applies the run\'s differing workout modifiers before native host entry, and skips the SDK call when they already match', async () => {
  const same = producedHostRun();
  await same.entered.promise; same.startingHost.resolve(); await same.started;
  assert.deepEqual(same.modifierCalls, [], 'matching modifiers need no engine round trip');
  const f = producedHostRun({ previewModifiers: { mirror: true } });
  await f.entered.promise;
  assert.equal(f.modifierCalls.length, 1);
  assert.equal(f.modifierCalls[0].hostCallsBefore, 0, 'modifiers apply before native host entry');
  assert.equal(f.modifierCalls[0].modifiers.mirror, true);
  assert.equal(f.modifierCalls[0].modifiers.beatEffects, true);
  assert.equal('locked' in f.modifierCalls[0].modifiers, false, 'the engine lock flag is not a requested modifier');
  assert.equal(f.hostCalls.length, 1);
  f.startingHost.resolve(); await f.started;
  assert.equal(f.mounts[0], f.state.run, 'song 1 still plays');
});

test('late playable selection reserves the remaining deadline for native startup, not optional lookahead', async t => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const f = producedHostRun({ xr: true, hostedAdvance: true });
  await f.entered.promise;
  now = 119000;
  f.startingHost.resolve();
  await f.started;
  assert.equal(f.calls.length, 0);
  assert.equal(f.mounts[0], f.state.run);
});

test('actual playlist and downloaded producers freeze choices before calibration await and share one native-start signal', { timeout: 2000 }, async (t) => {
  for (const downloaded of [false, true]) {
    const calibration = deferred(), choices = { mode: 'mixed', lane: '360', knees: false };
    const f = producedHostRun({ downloaded, choices, xr: true, calibrationGate: calibration.promise });
    t.after(() => f.state.run?.preparation?.operation.cancel());
    assert.equal(f.state.run, null, 'producer is still waiting for real calibration ownership release');
    Object.assign(choices, { mode: 'flow', lane: 'off', knees: true });
    calibration.resolve(); await f.entered.promise;
    const run = f.state.run;
    assert.deepEqual(run.recipe, { musicalVariants: { profile: 'selected-v1', mode: 'mixed', lane: '360', knees: false } });
    assert.ok(Object.isFrozen(run.recipe) && Object.isFrozen(run.recipe.musicalVariants));
    assert.deepEqual(f.authored, [{ packageId: 'current', mode: 'mixed', direction: 'full-circle' }]);
    assert.equal(f.setups[0].kneeStrikesEnabled, false);
    assert.equal(f.takes[0][0], run);
    assert.equal(f.takes[0][1], run.map);
    assert.equal(f.takes[0][3].signal, run.preparation.operation.signal);
    assert.equal(f.hostCalls[0].options.signal, f.takes[0][3].signal, 'same whole deadline reaches normal hosted startup');
    assert.equal(f.hostCalls[0].options.purpose, 'play');
    assert.equal(f.hostCalls[0].options.awaitReady, true, 'normal startup waits for actual SDK readiness');
    assert.equal(f.hostCalls[0].host.app, f.menu.app);
    assert.equal(f.hostCalls[0].host.camera, f.menu.context.camera);
    assert.equal(f.hostCalls[0].host.parent, f.menu.rig);
    f.startingHost.resolve(); await f.started;
    assert.equal(f.mounts[0], run);
  }
});

test('a single from any provider shares its native completion with Recent and Home', async () => {
  for (const provider of ['beatsaver', 'aerobeat', 'future']) {
    const paths = [], posted = deferred(), song = deferred(), recent = deferred();
    const requestRecent = path => { paths.push(path); return recent.promise; };
    const auth = { athlete: { athleteId: 'a' }, api: { async request(path) { paths.push(path); return {}; } } };
    const standalone = { provider, mapId: 'face1', id: 'face1', songName: 'Spider Dance' };
    const f = producedHostRun({ standalone, auth, posted: posted.promise, requestRecent });
    f.startingHost.resolve(); await f.started;
    const key = `${provider}:face1`;
    const refreshed = [];
    f.vertical.searchController = { refreshPlayed: map => refreshed.push(map) };
    assert.equal(f.vertical.nativeBoard.song, key);
    assert.equal(f.vertical.nativeBoard.playlist, key);
    assert.equal(f.vertical.nativeBoard.id, 'face1');
    f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 42, timelinePositionMs: 90000,
      songPost: { id: 'face1', pending: song.promise } } } });
    assert.equal(f.finishes.length, 1);
    const [[playlist, finish]] = f.finishes;
    assert.equal(playlist.id, key);
    assert.equal(finish.completionId, f.vertical.nativeBoard.completionId);
    assert.equal(finish.partial, false);
    assert.equal(finish.durationSec, 90);
    assert.equal(f.vertical.lastWorkout.playlist, playlist);
    const unconfirmed = provider === 'future' ? 'not-completed' : 'loading';
    assert.equal(f.completion.state('song', standalone), unconfirmed);
    await tick();
    assert.deepEqual(refreshed, []);
    assert.equal(paths.length, 0);
    posted.resolve(201); await tick();
    assert.deepEqual(refreshed, []);
    assert.equal(paths.length, 0);
    song.resolve(201); await tick();
    assert.deepEqual(refreshed, [standalone]);
    assert.deepEqual(paths.sort(), ['/v1/library/recent?partial=1', `/v1/me?tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`]);
    assert.equal(f.completion.state('song', standalone), unconfirmed);
    const plays = [{ kind: 'song_play', song: key }];
    recent.resolve({ status: 200, body: { plays } });
    assert.deepEqual(await f.completion.recent(), plays);
    assert.equal(f.completion.state('song', standalone), provider === 'future' ? 'not-completed' : 'completed');
  }
});

for (const xr of [false, true]) for (const command of ['restart', 'nextSong']) {
  test(`mid-playlist ${command} records only completed songs (xr=${xr})`, async () => {
    const f = producedHostRun({ xr, extraMap: true, auth: { athlete: { athleteId: 'a' } },
      choices: { mode: 'mixed', lane: 'off', knees: false } });
    f.startingHost.resolve(); await f.started;
    const finishSong = async () => {
      const summary = { hits: 7, misses: 1, score: 42, timelinePositionMs: 90000 };
      f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary } });
      await tick();
    };
    await finishSong();
    f.flatUi.session = { session: { state: 'paused_manual' } };
    await f.navigateWorkoutSong(command);
    const skipped = command === 'nextSong';
    assert.equal(f.hostCalls.length, 3);
    assert.equal(f.state.run.position, skipped ? 2 : 1);
    for (const map of f.maps.slice(f.state.run.position)) await finishSong();
    assert.equal(f.finishes.length, 1);
    const finish = f.finishes[0][1];
    assert.equal(finish.partial, skipped);
    assert.equal(finish.points, 42 * (skipped ? 3 : 4));
    assert.equal(f.results[0].workout.complete, !skipped);
  });
}

test('full playlist persists the exact Results grade, percent and known Fever award', async () => {
  for (const feverIntervals of [undefined, [], [[0, .75]]]) {
    const f = producedHostRun({ auth: { athlete: { athleteId: 'a' } } });
    f.startingHost.resolve(); await f.started;
    for (const map of f.maps) {
      const summary = { hits: 7, misses: 1, score: 42, timelinePositionMs: 90000,
        feverIntervals: map === f.maps[0] ? feverIntervals : feverIntervals ?? [[0, 1]] };
      f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary } });
      await tick();
    }
    const { awards } = f.finishes[0][1];
    const result = f.results[0].workout;
    assert.equal(awards.grade, result.grade);
    assert.equal(awards.accuracy, 87.5);
    assert.equal(awards.accuracy, result.accuracy);
    if (!feverIntervals) assert.equal('feverKept' in awards, false);
    else {
      assert.equal(awards.feverKept, result.feverAward);
      assert.equal(awards.feverKept, feverIntervals.length > 0);
    }
  }
});

// l8wf: an XR run started before presenting keeps the setup mode on the run; the session the songs
// actually played in (the game's sessionXrMode) decides the Workout history input.
for (const [session, input] of [['ar', 'ar'], ['vr', 'vr'], [undefined, 'vr']]) test(`an XR workout played in ${session ?? 'no recorded'} session records input ${input}`, async () => {
  const f = producedHostRun({ xr: true, auth: { athlete: { athleteId: 'a' } } });
  f.startingHost.resolve(); await f.started;
  assert.equal(f.state.run.xrMode ?? 'vr', 'vr');
  f.game.sessionXrMode = session;
  for (const map of f.maps) {
    f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { hits: 7, score: 42, timelinePositionMs: 90000 } } });
    await tick();
  }
  assert.equal(f.finishes.length, 1);
  assert.equal(f.finishes[0][1].run.input, input);
});

test('a finished workout refreshes Home only after acceptance and only for its athlete', async () => {
  for (const switched of [false, true]) {
    const posted = deferred(), response = deferred(), paths = [];
    const auth = { athlete: { athleteId: 'a' }, api: { request(path) { paths.push(path); return response.promise; } } };
    const f = producedHostRun({ auth, posted: posted.promise });
    f.startingHost.resolve(); await f.started;
    const id = f.state.run.completionId;
    assert.match(id, /^[a-f0-9-]{36}$/);
    for (const map of f.maps) {
      assert.equal(f.state.run.map, map);
      f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { hits: 7, score: 42, timelinePositionMs: 90000 } } });
      await tick();
    }
    assert.equal(f.finishes.length, 1);
    assert.equal(f.finishes[0][1].partial, false);
    assert.equal(f.finishes[0][1].completionId, id);
    assert.equal(paths.length, 0);
    f.vertical.route = 'home';
    posted.resolve(201); await tick();
    assert.deepEqual(paths, [`/v1/me?tz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)}`]);
    if (switched) auth.athlete = null;
    const progress = { completedDays: 1, days: [true,false,false,false,false,false,false] };
    response.resolve({ body: { athleteId: 'a', progress } }); await tick();
    assert.equal(f.vertical.homeWeek?.progress, switched ? undefined : progress);
    assert.equal(f.updates.at(-1)?.progress, switched ? undefined : progress);
  }
});

for (const xr of [false, true]) for (const signedIn of [false, true]) test(`unavailable middle and last songs preserve partial workout totals (xr=${xr}, signedIn=${signedIn})`, async () => {
  const auth = signedIn ? { athlete: { athleteId: 'a' }, api: { request: async () => ({}) } } : { athlete: null };
  const f = producedHostRun({ auth, xr, extraMap: true, unavailable: ['next', 'fourth'] });
  f.startingHost.resolve(); await f.started;
  const complete = () => f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { hits: 7, score: 42, timelinePositionMs: 90000 } } });
  complete(); await tick();
  assert.equal(f.state.run.position, 1);
  assert.equal(f.state.run.preparation.status, 'error');
  assert.equal(f.hostCalls.length, 1);
  await f.skipPreparingSong(); await tick();
  assert.equal(f.state.run.position, 2);
  assert.equal(f.state.run.map.id, 'not-next');
  assert.equal(f.hostCalls.length, 2);
  complete(); await tick();
  assert.equal(f.state.run.position, 3);
  assert.equal(f.state.run.preparation.status, 'error');
  await f.skipPreparingSong(); await tick();
  assert.equal(f.state.run, null);
  assert.equal(f.finishes.length, 1);
  assert.equal(f.finishes[0][1].partial, true);
  assert.equal('awards' in f.finishes[0][1], false);
  assert.equal(f.finishes[0][1].points, 84);
  assert.equal(f.finishes[0][1].durationSec, 180);
  // jc61: the history row keeps the Results summary of a run with skipped songs; it is still no workout or board entry.
  assert.equal(f.finishes[0][1].run?.points, 84);
  assert.equal('completionId' in f.finishes[0][1] || 'leaderboard' in f.finishes[0][1], false);
  // enm7/jc61: the partial finish names its run so the server can grade that run's history row.
  // A guest run has no run id; a signed-in run's partial finish carries it.
  if (signedIn) assert.match(f.finishes[0][1].runId, /^[a-f0-9-]{36}$/);
  else assert.equal('runId' in f.finishes[0][1], false);
  assert.equal(f.state.lastResult.songs.length, 2);
  assert.equal(f.state.lastResult.songs.reduce((n,s) => n+s.timelinePositionMs, 0), 180000);
});

test('actual startup failure retains Between recovery and ignores outgoing native completion; Retry uses same recipe', { timeout: 2000 }, async (t) => {
  const f = producedHostRun(); t.after(() => f.state.run?.preparation?.operation.cancel());
  await f.entered.promise;
  const run = f.state.run, recipe = run.recipe, failure = new Error('private native transport detail');
  f.startingHost.reject(failure); await f.started;
  assert.equal(run.preparation.status, 'error');
  assert.equal(f.hostCalls[0].options.signal.reason, failure);
  const view = f.views.at(-1);
  assert.equal(view.phase, 'between');
  assert.equal(view.view.preparing, true); assert.equal(view.view.canRetry, true);
  assert.equal(view.view.canSkip, true); assert.equal(view.view.canCancel, true);
  assert.equal(view.view.busy, false); assert.equal(view.view.error.includes('private'), false);
  f.syncFlatGameplay({ session: { state: 'completed' } });
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 999 } } });
  assert.equal(f.flatUi.phase, 'between'); assert.equal(f.ended.length, 0);
  assert.equal(run.songs.length, 0); assert.equal(f.mounts.length, 0);
  f.hosting.promise = Promise.resolve();
  f.retrySongPreparation(); await tick();
  assert.equal(run.recipe, recipe); assert.equal(run.preparation, null);
  assert.equal(run.hostedStarted, true); assert.deepEqual(f.mounts, [run]);
  assert.equal(f.hostCalls.length, 2); assert.equal(run.songs.length, 0);
});

test('actual Skip advances unplayed song without a completion; preparation Exit cancels without inventing a result', { timeout: 2000 }, async (t) => {
  const f = producedHostRun(); t.after(() => f.state.run?.preparation?.operation.cancel());
  await f.entered.promise; const run = f.state.run;
  f.startingHost.reject(new Error('unit failed startup')); await f.started;
  const second = deferred(); f.hosting.promise = second.promise;
  const skipCleanup = deferred(); f.cleanup.promise = skipCleanup.promise;
  const skipping = f.skipPreparingSong(); await tick();
  assert.equal(run.exiting, true); assert.equal(run.position, 0); assert.equal(run.map, f.maps[0]);
  assert.equal(f.hostCalls.length, 1, 'next Play cannot race pending native cleanup');
  assert.equal(f.state.mode, 'game'); assert.equal(f.finishes.length, 0);
  skipCleanup.resolve(); await skipping; await tick();
  assert.equal(run.position, 1); assert.equal(run.map, f.maps[1]);
  assert.equal(run.songs.length, 0); assert.equal(f.ended.length, 0);
  assert.equal(f.finishes.length, 0); assert.equal(f.hostCalls.length, 2);
  const signal = f.hostCalls[1].options.signal;
  const exitCleanup = deferred(); f.cleanup.promise = exitCleanup.promise;
  f.endWorkout(); await tick();
  assert.equal(signal.aborted, true); assert.equal(run.exiting, true);
  assert.equal(f.state.mode, 'game'); assert.equal(f.state.run, run, 'preparing Exit must not expose menus early');
  assert.equal(f.finishes.length, 0);
  exitCleanup.resolve(); await tick();
  assert.equal(f.state.mode, 'menu'); assert.equal(f.state.run, null);
  assert.equal(run.songs.length, 0); assert.equal(f.ended.length, 0);
  assert.equal(f.finishes[0][1].partial, true); assert.equal(f.finishes[0][1].points, 0);
  second.resolve(); await tick(); assert.equal(f.mounts.length, 0);
});

test('actual cancelled hosted startup and late progress cannot mount or finish a new preparing owner', { timeout: 2000 }, async (t) => {
  const f = producedHostRun(); t.after(() => f.state.run?.preparation?.operation.cancel());
  await f.entered.promise; const old = f.state.run, oldOptions = f.hostCalls[0].options;
  f.backToMenu(); await f.started;
  assert.equal(oldOptions.signal.aborted, true); assert.equal(f.mounts.length, 0);
  const second = deferred(); f.hosting.promise = second.promise;
  const nextStarted = f.startRun('play', f.playlist, f.maps[0], false, f.maps);
  await tick(); const incoming = f.state.run, preparation = incoming.preparation;
  assert.notEqual(incoming, old); assert.equal(f.hostCalls.length, 2);
  oldOptions.onProgress({ phase: 'late old native startup', loadedBytes: 999 });
  f.startingHost.resolve(); await tick();
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 999 } } });
  assert.equal(f.state.run, incoming); assert.equal(incoming.preparation, preparation);
  assert.notEqual(preparation.phase, 'late old native startup');
  assert.equal(f.mounts.length, 0); assert.equal(f.ended.length, 0); assert.equal(incoming.songs.length, 0);
  second.resolve(); await nextStarted;
  assert.deepEqual(f.mounts, [incoming]); assert.equal(incoming.hostedStarted, true);
});

for (const xr of [false, true]) test(`actual ${xr ? 'XR' : 'flat'} active Exit captures score before delayed cleanup and records the real queue index`, async () => {
  const f = producedHostRun({ xr }); await f.entered.promise;
  f.startingHost.reject(new Error('first startup failed')); await f.started;
  const second = deferred(); f.hosting.promise = second.promise;
  await f.skipPreparingSong(); await tick();
  const run = f.state.run;
  second.resolve(); await tick();
  assert.equal(run.position, 1); assert.equal(run.preparation, null);
  assert.equal(f.hostCalls[1].options.awaitReady, true); assert.equal(run.songs.length, 0);
  const partition = Object.freeze({ score: 137, hits: 9, misses: 2, maxCombo: 6 });
  f.snapshot.scorePartitions = [partition];
  const cleanup = deferred(); f.cleanup.promise = cleanup.promise;
  const exiting = f.exitActiveWorkout();
  assert.equal(run.exiting, true); assert.deepEqual(f.endCalls, ['host', 'host']);
  assert.equal(f.state.mode, 'game'); assert.equal(f.state.run, run);
  assert.equal(run.position, 1); assert.equal(run.songs.length, 0);
  assert.equal(f.finishes.length, 0); assert.equal(f.ended.length, 0);
  assert.equal(f.updates.at(-1).busy, true); assert.equal(f.updates.at(-1).canCancel, false);
  const viewCount = f.views.length;
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 9999 } } });
  f.syncFlatGameplay({ session: { state: 'completed' } });
  assert.equal(run.songs.length, 0, 'cleanup end must not record a completed song');
  assert.equal(f.views.length, viewCount); assert.equal(f.state.mode, 'game');
  f.snapshot.scorePartitions = [{ score: 0, hits: 0 }];
  const summary = { ...partition, timelinePositionMs: 31000, feverIntervals: [[.25, .75]] };
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'host', summary } });
  assert.equal(run.songs.length, 0, 'host summary waits for successful cleanup');
  cleanup.resolve(); await exiting;
  assert.equal(run.songs[0].timelinePositionMs, 31000);
  assert.deepEqual(run.songs[0].feverIntervals, summary.feverIntervals);
  assert.equal(f.state.mode, 'menu'); assert.equal(f.state.run, null);
  assert.equal(run.position, 1, 'Exit never rewrites position to queue.length');
  assert.equal(run.songs.length, 1); assert.equal(run.songs[0].index, 1);
  assert.equal(run.songs[0].map, f.maps[1]); assert.equal(run.songs[0].end, 'stopped');
  assert.equal(run.songs[0].score, 137); assert.equal(run.songs[0].hits, 9);
  assert.equal(run.songs[0].misses, 2); assert.equal(run.songs[0].maxCombo, 6);
  assert.equal(f.state.lastResult.index, 1); assert.equal(f.ended.length, 1);
  assert.equal(f.finishes.length, 1); assert.equal(f.finishes[0][1].partial, true); assert.equal(f.finishes[0][1].points, 137);
});

test('actual preparation cleanup failure keeps recovery controls and permits another Skip', async () => {
  const f = producedHostRun(); await f.entered.promise;
  const run = f.state.run, cleanup = deferred(); f.cleanup.promise = cleanup.promise;
  const skipping = f.skipPreparingSong();
  assert.equal(run.exiting, true); assert.equal(f.updates.at(-1).canSkip, false);
  const count = f.views.length;
  f.takes[0][3].onProgress({ phase: 'rendering', loadedBytes: 999 });
  f.refreshSongPreparation();
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 9999 } } });
  assert.equal(f.views.length, count); assert.equal(run.songs.length, 0);
  cleanup.reject(new Error('native cleanup failed')); await skipping; await f.started;
  assert.equal(f.state.mode, 'game'); assert.equal(f.state.run, run);
  assert.equal(run.position, 0); assert.equal(run.map, f.maps[0]); assert.equal(run.exiting, false);
  assert.equal(f.flatUi.busy, false); assert.equal(run.preparation.status, 'error');
  assert.equal(f.views.at(-1).view.canRetry, true); assert.equal(f.views.at(-1).view.canSkip, true);
  assert.equal(f.views.at(-1).view.canCancel, true); assert.equal(f.views.at(-1).view.busy, false);
  assert.equal(f.hostCalls.length, 1); assert.equal(f.finishes.length, 0); assert.equal(f.ended.length, 0);
  assert.ok(f.notes.some(note => /Could not exit/.test(note)));
  const second = deferred(); f.hosting.promise = second.promise; f.cleanup.promise = Promise.resolve();
  await f.skipPreparingSong(); await tick();
  assert.equal(run.position, 1); assert.equal(f.hostCalls.length, 2); assert.equal(run.songs.length, 0);
  second.resolve(); await tick(); assert.equal(f.mounts.length, 1);
});

test('actual sparse skipped queue retains true completedIndices and Between outgoing index', async () => {
  const f = producedHostRun({ extraMap: true }); await f.entered.promise;
  f.startingHost.resolve(); await f.started;
  const second = deferred(); f.hosting.promise = second.promise;
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 10 } } });
  await tick(); const run = f.state.run;
  assert.equal(run.position, 1); assert.equal(run.songs.length, 1);
  const third = deferred(); f.hosting.promise = third.promise;
  await f.skipPreparingSong(); await tick();
  assert.equal(run.position, 2); assert.equal(run.songs.length, 1);
  third.resolve(); await tick(); second.resolve(); await tick();
  assert.equal(f.mounts.length, 2, 'skipped late native startup cannot mount');
  const fourth = deferred(); f.hosting.promise = fourth.promise;
  f.listeners['aerobeat-hosted-play-end']({ detail: { reason: 'completed', summary: { score: 30 } } });
  await tick();
  assert.equal(run.position, 3); assert.equal(run.songs.length, 2);
  assert.deepEqual(Array.from(f.flatGameView().completedIndices), [0, 2]);
  assert.equal(f.views.at(-1).view.lastSong.title, 'Later', 'preparation summary uses recorded queue index');
  fourth.resolve(); await tick();
  f.syncFlatGameplay({ session: { state: 'countdown' }, countdown: { state: 'active', value: 3 } });
  const view = f.views.at(-1).view;
  assert.equal(view.outgoingSummary, run.songs[1]); assert.equal(view.outgoingSummary.index, 2);
  assert.equal(view.lastSong.title, 'Later'); assert.equal(view.nextSong.title, 'Fourth');
  assert.deepEqual(Array.from(view.completedIndices), [0, 2]);
  assert.equal(view.score, 30); assert.equal(view.remainingSec, 3); assert.equal(f.ended.length, 2);
});

test('actual delayed old Exit cleanup cannot dismiss a newer real producer run', async () => {
  const f = producedHostRun(); await f.entered.promise;
  f.startingHost.resolve(); await f.started;
  const oldRun = f.state.run, cleanup = deferred(); f.cleanup.promise = cleanup.promise;
  const exiting = f.exitActiveWorkout(); assert.equal(oldRun.exiting, true);
  f.backToMenu();
  const incoming = deferred(); f.hosting.promise = incoming.promise;
  const started = f.startRun('play', f.playlist, f.maps[0], false, f.maps); await tick();
  const newRun = f.state.run; assert.notEqual(newRun, oldRun);
  const finishCount = f.finishes.length;
  cleanup.resolve(); await exiting;
  assert.equal(f.state.mode, 'game'); assert.equal(f.state.run, newRun);
  assert.equal(oldRun.songs.length, 0); assert.equal(newRun.songs.length, 0);
  assert.equal(f.finishes.length, finishCount); assert.equal(f.ended.length, 0);
  incoming.resolve(); await started;
  assert.equal(f.mounts.length, 2); assert.equal(f.mounts[1], newRun);
});

test("actual playlist starts song 1 without awaiting next-song prep, then prepares next once after the lookahead delay", async () => {
  for (const xr of [false, true]) {
    const f = producedHostRun({ xr });
    await f.entered.promise;
    const run = f.state.run;
    assert.equal(f.calls.length, 0, "do not replace the current song's warm token");
    assert.equal(f.hostCalls[0].options.beforeStart, undefined, "native start has no pre-start hook to await");
    f.startingHost.resolve(); await f.started;
    assert.equal(run.hostedStarted, true);
    assert.equal(f.mounts[0], run, "song 1 is mounted before any next-song work");
    assert.equal(f.calls.length, 0, "next-song prep never runs before playback");
    assert.equal(f.lookaheads.size, 1, "one lookahead armed after playback starts");
    assert.equal(f.fireLookahead(), 1);
    assert.deepEqual(f.calls, [[run, f.maps[1], "daily"]]);
    assert.equal(f.clears(), 1);
    f.state.mode = "menu"; f.state.run = null;
    f.fireLookahead();
    assert.equal(f.calls.length, 1, "retired run cannot trigger more preparation");
  }
});

test("returning to menu cancels an armed lookahead", async () => {
  const f = producedHostRun();
  f.startingHost.resolve(); await f.started;
  assert.equal(f.lookaheads.size, 1);
  f.backToMenu();
  assert.equal(f.lookaheads.size, 0);
  assert.equal(f.calls.length, 0);
});

test('Mixed prepares the next entry during playback, never before the countdown', async () => {
  const f = producedHostRun({ xr: true, choices: { mode: 'mixed', lane: '90', knees: false }, extraMap: true });
  await f.entered.promise;
  assert.equal(f.calls.length, 0);
  f.startingHost.resolve(); await f.started;
  assert.equal(f.calls.length, 0);
  f.fireLookahead();
  assert.deepEqual(f.calls, [[f.state.run, f.maps[1], 'daily']]);
});

test('a failed hosted launch arms no lookahead', async () => {
  const f = producedHostRun({ xr: true, choices: { mode: 'mixed', lane: '90', knees: false } });
  await f.entered.promise;
  f.snapshot.session.state = 'countdown';
  const before = f.clears();
  f.startingHost.reject(new Error('host unavailable')); await f.started;
  assert.equal(f.clears(), before + 1, 'drop any staged successor after take');
  assert.equal(f.state.run.preparation.status, 'error');
  assert.equal(f.lookaheads.size, 0);
  assert.equal(f.calls.length, 0);
});

test('the lookahead cannot start new work while Exit is pending or after return', async () => {
  const f = producedHostRun({ xr: true, choices: { mode: 'mixed', lane: '90', knees: false } });
  f.startingHost.resolve(); await f.started;
  const cleanup = deferred(); f.cleanup.promise = cleanup.promise;
  const exiting = f.exitActiveWorkout();
  assert.equal(f.state.run.exiting, true);
  f.fireLookahead();
  cleanup.resolve(); await exiting;
  f.fireLookahead();
  assert.equal(f.calls.length, 0, 'an exiting or returned run never prefetches');
});

test("produced runs use real flat/XR advance eligibility, excluding Test and single song", async () => {
  for (const [options, expected] of [
    [{ hostedAdvance: false, active: false }, 1],
    [{ xr: true, hostedAdvance: false, active: true }, 0],
    [{ xr: true, hostedAdvance: true, active: false }, 0],
    [{ xr: true, hostedAdvance: true, active: true }, 1],
    [{ purpose: "visual_test" }, 0],
    [{ single: true }, 0]
  ]) {
    const f = producedHostRun(options);
    f.startingHost.resolve(); await f.started;
    f.fireLookahead();
    assert.equal(f.calls.length, expected, JSON.stringify(options));
  }
});

test("library consume happens only on advance and late refresh cannot return a stale selection", async () => {
  const run = {}, map = {}, entered = deferred(), refresh = deferred();
  let consumes = 0;
  const next = createNextSongPreparation(async () => "cached", async () => { consumes++; entered.resolve(); await refresh.promise; });
  next.start(run, map, "daily");
  await tick();
  assert.equal(consumes, 0);
  const result = next.take(run, map, "daily"); await entered.promise;
  next.clear(); refresh.resolve();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(consumes, 1);
});

test("host wiring prepares after playback starts rather than before Start, and clears on return", () => {
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.doesNotMatch(app, /m\.app\.on\("update", prepareNextSong\)/);
  assert.doesNotMatch(app + index, /beforeStart/, "native start never awaits next-song prep");
  const prepare = app.slice(app.indexOf("function prepareNextSong("), app.indexOf("async function playSong(run)"));
  assert.match(prepare, /run\.queue\[run\.position \+ 1\]/);
  assert.match(prepare, /nextSong\.start\(run, next, via\)/);
  assert.doesNotMatch(prepare, /requestLibrarySelection|playInHosted|prepareAdaptiveSong|startSession/);
  assert.match(app, /mountFlatGameplay\(run\);\n\s*scheduleNextSong\(run\);/);
  const back = app.slice(app.indexOf('function backToMenu()'), app.indexOf('async function showResults('));
  assert.match(back, /nextSong\.clear\(\)/);
  assert.match(back, /clearTimeout\(run\?\.nextSongTimer\)/);
  assert.match(back, /run\?\.preparation\?\.operation\.cancel\(\)/);
  assert.match(app, /const selection = await nextSong\.take\(run, map, via, options\);/);
  assert.match(app, /scheduleNextSong\(run\);\n\s*\/\/ Never before Play[^\n]*\n\s*void downloadRemainingSongs\(run, via\);/);
  assert.match(app, /game\.refreshLibrary\(undefined, \{ autoSelect: false, preparedSelection: selection, signal \}\)/);
});

// Execute the actual game methods without the HTMLElement/browser bootstrap. The SDK's own
// family validation is tested by its owner; spies here protect assembly ordering and fallback.
function familyConsumer(audio = null, preparedSong = null, sourceProvider = "beatsaver", bindings = {}) {
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
  const methods = [
    between('  async [Symbol.for("aerobeat.web-assembly.internal-next-package-family")]', '  /** Lane settings'),
    between('  boxingReprocessSettings()', '  /**\n   * Athlete score'),
    between('  async performSelectContent(', '  /** After content'),
    between('  /** Use the next song\'s prepared audio when', '  /** @param {ReturnType<ReturnType<typeof import("@aerobeat/web-content").createAeroContentRuntime>'),
    between('  async reprocessSelectedBoxing(', '  async performSelectContent('),
    between('  async selectLibraryPackage(', '  async clearStaleLibrarySelection('),
    between('  async prepareAdaptiveSong(', '  /** Before a run'),
    between('  finishAdaptiveSong(reason) {', '  postAthletePlay(result, finished, reason) {'),
    between('  async refreshLibrary(', '  async exportLibraryPackage('),
    between('  syncContentPlayback()', '  synchronizePausedClock('),
    between('  async prepareConvertedSong(', '  /** @param {unknown} source */'),
    between('  teardown(finalState)', '  assertConnected()')
  ].join('\n');
  const flow = "flow", events = [], stored = new Map(), rebound = [];
  const entries = ["Easy", "Normal", "Hard", "Expert", "ExpertPlus"].map((difficultyId) => ({ packageId: `next-${difficultyId}`, packageKey: `key-${difficultyId}`, difficultyId }));
  const song = preparedSong ?? Object.freeze({ name: "Prepared song", audio: Object.freeze({ filePath: "song.ogg", contentHash: "sha256:" + "a".repeat(64) }) });
  for (const entry of entries) stored.set(entry.packageId, { handle: { namespace: "test", key: entry.packageKey, packageId: entry.packageId, packageHash: { value: `stored-${entry.packageId}` } }, package: { packageId: entry.packageId, song }, assetPaths: ["song.ogg"] });
  let snapshot = { song, packageId: "current", packageHash: { value: "current" }, selectedVariant: { variantId: "flow", mode: "flow", rulesetId: flow }, variants: [{ variantId: "flow", rulesetId: flow }] };
  let token = null, stale = false, renders = 0, authoringSnapshot = Object.freeze({ state: "idle" });
  let persistenceIdentity = Object.freeze({});
  const persistenceTokens = new WeakMap(), freshnessEvents = [];
  const freshness = {
    async capture() { freshnessEvents.push("capture"); const value = Object.freeze({}); persistenceTokens.set(value, persistenceIdentity); return value; },
    async isCurrent(value) { freshnessEvents.push("current"); return persistenceTokens.get(value) === persistenceIdentity; }
  };
  const reads = { packages: 0, collections: 0, storage: 0, targeted: [], sources: [] };
  const selection = Object.freeze({ collectionId: "next", packageId: entries[0].packageId });
  const family = {
    clear() { token = null; events.push("clear"); },
    async prepare(inputs, options) { events.push(["prepare", inputs, options]); token = {}; return token; },
    async activate(value, id) {
      events.push(["activate", id]);
      if (stale || value !== token) throw Object.assign(new Error("stale"), { code: "operation_aborted" });
      snapshot = { ...snapshot, packageId: id, packageHash: { value: `warm-${id}` } };
    },
    activateSiblings(value) { assert.equal(value, token); events.push("siblings"); }
  };
  const graph = {
    ...(audio ? { audio } : {}),
    content: {
      getSnapshot: () => snapshot,
      readAsset: path => { if (path === generatedAudioManifestEntry) throw Object.assign(new Error('No source manifest in this legacy fixture'), { code: 'asset_not_found' }); return new Uint8Array([1, 2]); },
      [Symbol.for("aerobeat.web-content.internal-next-package-family")]: family,
      async loadPersistenceHandle(handle) { events.push(["normal-load", handle.packageId]); snapshot = { ...snapshot, packageId: handle.packageId }; },
      async replaceBoxingPackage() { events.push("replace"); },
      async loadSiblingPackages() { events.push("normal-siblings"); }
    },
    authoring: {
      [Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness")]: freshness,
      getSnapshot: () => authoringSnapshot,
      async listPackages() { reads.packages += 1; return Object.freeze([...stored.values()].map((value) => Object.freeze({ key: value.handle.key, packageId: value.handle.packageId }))); },
      async listCollections() { reads.collections += 1; return Object.freeze([Object.freeze({ collectionId: "current", packages: Object.freeze([]) }), Object.freeze({ collectionId: "next", packages: Object.freeze(entries) })]); },
      async getCollection(id) { reads.targeted.push(id); return id === 'next' ? Object.freeze({ collectionId: 'next', songName: 'Incoming song', packages: Object.freeze(entries) }) : null; },
      async estimateStorage() { reads.storage += 1; return Object.freeze({ usageBytes: 10, quotaBytes: 100 }); },
      async getCollectionReimportSource(id) { reads.sources.push(id); return Object.freeze({ collectionId: id, sourceId: id, sourceProvider: id === "next" ? sourceProvider : "beatsaver", sourceVersionHash: "a".repeat(40) }); },
      async loadPackage(handle) { events.push(["load", handle.packageId]); const loaded = stored.get(handle.packageId); if (!loaded) throw new Error("deleted"); return loaded; },
      async reprocessBoxing(handle, settings) { events.push(["reprocess", handle.packageId, settings]); return { package: { packageId: handle.packageId, song, warm: true }, packageHash: { value: `warm-${handle.packageId}` } }; },
      async readAsset(handle, path) { events.push(["asset", handle.packageId, path]); return new Uint8Array([1, 2]); }
    }
  };
  const projections = between('function productLibraryPackages(', 'function currentDpr(');
  const scalars = source.split('\n').filter((line) => line.startsWith('function boundedString(') || line.startsWith('function dataValue(') || line.startsWith('function packageFromEnvelope(')).join('\n');
  const { Consumer } = vm.runInNewContext(`${scalars}\n${projections}\n${between('const preparedNextFamilies =', 'export class AeroGame')}\nclass Consumer {${methods}}; ({Consumer});`, { AbortController, setTimeout, clearTimeout,
    Symbol, WeakMap, JSON, DOMException, AbortSignal, performance, Date, difficultyLevels, initialPreparedDifficulty, planAdaptiveSong, recordAdaptiveSong, storedKneeAnalysis,
    Uint8Array, abortablePreparation: songPreparationWait,
    canonicalJson: value => canonicalJson(structuredClone(value)), prefixedSha256, validateGeneratedAudioManifest, verifyGeneratedAudio, generatedAudioManifestEntry, TextDecoder, TextEncoder,
    // Existing unit seam executes the production worker body; browser transport is
    // separately covered by package-import-client tests, not claimed as installed.
    // 51lp1: Root hands the import worker response TEXT and receives encoded JSON.
    prepareRenderedSourceFamily: async (jsonText, song, source, options) => {
      assert.equal(typeof jsonText, 'string', 'Root posts text, not a parsed bundle, to the import worker');
      const family = await prepareEncodedSongInMemory(jsonText, song, source, options);
      rebound.push({ jsonText, family }); return family;
    },
    songPrepMeasure: () => {},
    contentSource: (value) => value, playableContent: () => true,
    rulesetIds: [flow], conversionRecipeIds: [], boxingGameplayRulesetIds: [], flowGameplayRulesetIds: [flow], gameplayRulesetIds: { flow },
    stringList: (value) => value, isBoxingColliderRulesetId: () => false, flowReimportReason: () => false, reimportReason: () => null,
    librarySelectionTarget: (collections, collectionId, id) => ({ collectionId, ...entries.find((entry) => entry.packageId === id) }),
    activateLibraryCollection: (collections) => collections, publicLibrarySongs: () => [],
    ...bindings
  });
  const game = new Consumer();
  Object.assign(game, {
    graph, activeAbort: new AbortController(), connectedGeneration: 1, librarySelectionGeneration: 1,
    desiredGameSetup: { guardSpacing: 1, sameHandPunchMinGapMs: 0, uppercutOppositeLane: false, anyOppositeLane: false },
    libraryView: { selectedCollectionId: "next", collections: [{ collectionId: "current", difficulties: [] }, { collectionId: "next", sourceProvider, difficulties: entries }] },
    athleteRatingStore: createGuestAthleteRatingStore(null),
    assertConnected() {}, isCurrent: (generation, current) => generation === game.connectedGeneration && current === game.graph, isLifecycleIntentOwner: (owner) => owner.graph === graph,
    getSnapshot: () => snapshot, contentLoadOptions: () => ({}),
    ...(audio ? { selectedScoringClockMinimum: () => 240 } : { async loadSelectedAudio() { events.push("audio"); } }), synchronizeConverterProvenance() { events.push("provenance"); },
    configureGameplayFromContent() { events.push("configure"); }, syncContentPlayback() {}, publish() {}, renderPresenters() { renders += 1; }
  });
  const warm = (controller = new AbortController(), checkpoint = async () => {}) => game[Symbol.for("aerobeat.web-assembly.internal-next-package-family")](selection, { signal: controller.signal, checkpoint });
  return { game, graph, events, stored, entries, selection, reads, rebound, freshness, freshnessEvents, invalidatePersistence: () => { persistenceIdentity = Object.freeze({}); }, renders: () => renders, mutateAuthoring: () => { authoringSnapshot = Object.freeze({ state: "completed" }); }, owner: { graph }, warm, stale: () => { stale = true; } };
}

for (const provider of ['aerobeat-api-beatsaver', 'aerobeat-api-upload', '', 'unknown-provider']) {
  test(`${provider}: prefetch validates original server packages without local regeneration`, async () => {
    const f = familyConsumer(null, null, provider);
    await f.warm();
    assert.equal(f.events.filter(e => e[0] === 'reprocess').length, 0);
    const inputs = f.events.find(e => e[0] === 'prepare')[1];
    assert.equal(inputs.length, 5);
    assert.ok(inputs.every(input => !input.package.warm));
    assert.equal(inputs[0].assets.length, 1);
    await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: f.selection });
    assert.equal(f.game.libraryView.collections.find(c => c.collectionId === 'next').sourceProvider, provider);
  });

  test(`${provider}: selection, adaptive siblings and setup never regenerate locally`, async () => {
    const f = familyConsumer(null, null, provider);
    await f.game.selectLibraryPackage({ collectionId: 'next', ...f.entries[0] }, 1, f.owner);
    assert.ok(f.events.some(e => e[0] === 'normal-load'), 'normal strict content loading remains');
    assert.ok(f.events.includes('configure'));
    await f.game.prepareAdaptiveSong(f.owner, 'xr');
    assert.ok(f.events.includes('normal-siblings'), 'normal sibling validation remains');
    assert.equal(f.events.filter(e => e[0] === 'reprocess').length, 0);
    const content = f.graph.content.getSnapshot();
    content.state = 'ready';
    f.game.libraryView.selectedPackageId = content.packageId;
    await f.game.reprocessSelectedBoxing({}, f.owner);
    assert.equal(f.events.filter(e => e[0] === 'reprocess').length, 0);
  });
}

// Source-only forwarding check using the existing unit port. The approved real
// SDK has no warm/freshness capability; real persistence/native annotation
// validation is exercised separately by integration-package-import-worker.test.js.
test('source-only prepared family forwards loaded annotations without inheriting absent annotations', async () => {
  const f = familyConsumer(null, null, 'aerobeat-api-beatsaver');
  const loaded = f.stored.get(f.selection.packageId);
  // Opaque port values protect forwarding, not annotation-schema acceptance.
  const a = Object.freeze({ fixture: 'annotation A' });
  const b = Object.freeze({ fixture: 'annotation B' });
  for (const annotations of [a, undefined, b]) {
    if (annotations === undefined) delete loaded.musicalVariants;
    else loaded.musicalVariants = annotations;
    f.events.length = 0;
    await f.warm();
    const prepared = f.events.find(event => event[0] === 'prepare');
    assert.ok(prepared, 'actual Root method must reach family.prepare');
    const inputs = prepared[1];
    assert.equal(inputs[0].handle, loaded.handle);
    assert.equal(inputs[0].musicalVariants, annotations);
    assert.equal(Object.hasOwn(inputs[0], 'musicalVariants'), annotations !== undefined);
    assert.ok(inputs.slice(1).every(input => !Object.hasOwn(input, 'musicalVariants')), 'ordinary siblings stay annotation-free');
    assert.equal(loaded.musicalVariants, annotations, 'forwarding does not mutate the loaded record');
  }
});

test('source-only adaptive sibling projection preserves optional annotations and package hashes', async () => {
  const f = familyConsumer(null, null, 'aerobeat-api-beatsaver');
  f.stored.get(f.entries[0].packageId).musicalVariants = Object.freeze({ fixture: 'selected annotations' });
  f.stored.get(f.entries[2].packageId).musicalVariants = Object.freeze({ fixture: 'sibling annotations' });
  let siblings;
  f.graph.content.loadSiblingPackages = async packages => { siblings = packages; };
  await f.game.selectLibraryPackage({ collectionId: 'next', ...f.entries[0] }, 1, f.owner);
  await f.game.prepareAdaptiveSong(f.owner, 'xr');
  assert.ok(siblings, 'actual adaptive method must call the existing native loadSiblingPackages port');
  assert.equal(siblings.length, f.entries.length);
  for (const wrapper of siblings) {
    const loaded = f.stored.get(wrapper.package.packageId);
    assert.equal(wrapper.package, loaded.package);
    assert.equal(wrapper.packageHash, loaded.handle.packageHash, 'annotation forwarding does not change authored hash identity');
    assert.equal(wrapper.musicalVariants, loaded.musicalVariants, 'exact optional loaded annotation object reaches the sibling port');
    assert.equal(Object.hasOwn(wrapper, 'musicalVariants'), Object.hasOwn(loaded, 'musicalVariants'));
  }
  assert.equal(f.events.filter(event => event[0] === 'reprocess').length, 0);
});

test('server-origin policy does not swallow invalid or missing persisted content', async () => {
  const f = familyConsumer(null, null, 'aerobeat-api-beatsaver');
  f.graph.authoring.loadPackage = async () => { throw new Error('package hash mismatch'); };
  await assert.rejects(f.game.selectLibraryPackage({ collectionId: 'next', ...f.entries[0] }, 1, f.owner), /package hash mismatch/);
  await assert.rejects(f.warm(), /package hash mismatch/);
});

for (const [mode, direction, ratingKey] of [['mixed', 'full-circle', 'flow-vr'], ['boxing', null, 'boxing-vr']]) test(`${mode} Auto binds the late earned sibling without enabling live chart swaps`, async () => {
  const { boxingGameplayRulesetIds, isBoxingColliderRulesetId, preferredBoxingColliderVariant } = await import('../src/gameplay-mode-selection.js');
  const f = familyConsumer(null, null, 'aerobeat-api-beatsaver', { boxingGameplayRulesetIds, isBoxingColliderRulesetId, preferredBoxingColliderVariant });
  if (mode === 'boxing') {
    f.game.lastGameplayRulesetId = 'boxing_collider_v1';
    const snapshot = f.graph.content.getSnapshot();
    snapshot.selectedVariant = { variantId: 'boxing', mode, rulesetId: 'boxing_collider_v1', recipeId: null };
    snapshot.variants.push(snapshot.selectedVariant);
  }
  await f.warm();
  const first = f.entries[0];
  f.game.authoredTransitionSelection = Object.freeze({ packageId: first.packageId, mode, direction });
  await f.game.selectLibraryPackage({ collectionId: 'next', ...first }, 1, f.owner, true);
  const now = Date.now();
  const store = f.game.athleteRatingStore;
  store.save({ ...emptyAthleteRatingState(), ratings: { [ratingKey]: { R: 2.99, sigma: 0.6, sections: 10 } }, mostRecentKey: ratingKey, sessionStartedAtMs: now - 600000, lastPlayedAtMs: now, songsThisSession: 2 });
  const plan = await f.game.prepareAdaptiveSong(f.owner, 'xr', effectiveAthleteDifficulty('auto'));
  assert.equal(plan.start.difficultyId, 'Easy');
  const judgements = Array.from({ length: 128 }, (_, i) => ({ beatCenterTimestampMs: i * 1000, tier: 'great' }));
  const run = createAdaptiveSongRun(plan, { content: f.graph.content, siblings: new Map(), timing: { bpm: 120, offsetMs: 0 },
    gameplay: { getSnapshot: () => ({ session: { state: 'playing', timelinePositionMs: 128000 }, judgements }) } });
  run.frame();
  let finished;
  f.game.adaptiveRun = run;
  f.game.postAthletePlay = (_, posted) => { finished = posted; };
  const result = f.game.finishAdaptiveSong('completed');
  assert.ok(plan.controller.getLevel() > 2);
  assert.deepEqual(run.snapshot().swaps, []);
  assert.equal(finished.summary.avgStars, 2);
  assert.equal(finished.sections.length, 8);
  assert.ok(finished.sections.every(section => section.stars === 2));
  assert.equal(result.ratingKey, ratingKey);
  assert.ok(result.rating.after > result.rating.before);
  await f.game.prepareAdaptiveSong(f.owner, 'xr', effectiveAthleteDifficulty('auto'));
  const selected = f.graph.content.getSnapshot().packageId;
  assert.notEqual(selected, first.packageId);
  assert.deepEqual({ ...f.game.authoredTransitionSelection }, { packageId: selected, mode, direction });
  assert.equal(f.game.adaptivePrepared.packageBound, true);
  assert.ok(!f.events.includes('siblings'));
});

test('sparse Mixed/360 Auto pools presented notes across turns and ignores unplayed targets', async () => {
  const { createAuthoredTransitionTimeline, authoredTransitionStateAt } = await import('../src/authored-transition-timeline.js');
  const timeline = createAuthoredTransitionTimeline({ schema: 'aerobeat.musical-variants', schemaVersion: 4, plannerVersion: '4.0.0', durationMs: 128000,
    plans: [
      { variant: 'mixed', initialState: { mode: 'flow' }, transitions: Array.from({ length: 7 }, (_, i) => ({ id: `mode${i}`, cueTimeMs: (i + 1) * 16000 - 2400, cutTimeMs: (i + 1) * 16000, state: { mode: i % 2 ? 'flow' : 'boxing' } })) },
      { variant: 'lane-turns', initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: [{ id: 'turn', cueTimeMs: 23400, cutTimeMs: 24000, state: { clockPosition: 1, headingDegrees: 30 } }] }
    ] }, { mode: 'mixed', direction: 'lane-turns' });
  for (const boxingTier of ['great', 'miss']) {
    const f = familyConsumer();
    await f.warm();
    const first = f.entries[0];
    f.game.authoredTransitionSelection = { packageId: first.packageId, mode: 'mixed', direction: 'full-circle' };
    await f.game.selectLibraryPackage({ collectionId: 'next', ...first }, 1, f.owner, true);
    const plan = await f.game.prepareAdaptiveSong(f.owner, 'xr', effectiveAthleteDifficulty('auto'));
    const session = { state: 'playing', timelinePositionMs: 0 }, judgements = [];
    const run = createAdaptiveSongRun(plan, { content: f.graph.content, siblings: new Map(), timing: { bpm: 120, offsetMs: 0 },
      gameplay: { getSnapshot: () => ({ session, judgements }) } });
    for (let start = 0; start < timeline.durationMs; start += 16000) {
      for (const offset of [1000, 5000, 11000]) {
        const beatCenterTimestampMs = start + offset;
        const { mode } = authoredTransitionStateAt(timeline, beatCenterTimestampMs);
        judgements.push({ beatCenterTimestampMs, tier: mode === 'boxing' ? boxingTier : 'great' },
          { beatCenterTimestampMs, tier: 'miss', shadow: true }, { beatCenterTimestampMs, tier: 'ignored' });
      }
      session.timelinePositionMs = start + 16000;
      run.frame();
    }
    const sections = plan.controller.getSnapshot().sections;
    assert.deepEqual(sections.map(s => [s.notes, s.s, s.counted]), Array(4).fill([6, boxingTier === 'great' ? 1 : 0.5, true]));
    assert.equal(plan.controller.getLevel() > 2, boxingTier === 'great');
  }
});

test('fresh Mixed Auto earns Normal by song two without crediting an unplayed chart', async () => {
  const f = familyConsumer();
  await f.warm();
  const first = f.entries[0];
  f.game.authoredTransitionSelection = { packageId: first.packageId, mode: 'mixed', direction: 'full-circle' };
  await f.game.selectLibraryPackage({ collectionId: 'next', ...first }, 1, f.owner, true);
  f.game.postAthletePlay = () => {};
  const starts = [];
  for (let song = 0; song < 4; song++) {
    const plan = await f.game.prepareAdaptiveSong(f.owner, 'xr', effectiveAthleteDifficulty('auto'));
    starts.push(plan.start.difficultyId);
    assert.equal(f.graph.content.getSnapshot().packageId, plan.start.packageId);
    const judgements = Array.from({ length: 180 }, (_, i) => ({ beatCenterTimestampMs: i * 1000, tier: 'great' }));
    const run = createAdaptiveSongRun(plan, { content: f.graph.content, siblings: new Map(), timing: { bpm: 120, offsetMs: 0 },
      gameplay: { getSnapshot: () => ({ session: { state: 'playing', timelinePositionMs: 180000 }, judgements }) } });
    run.frame();
    f.game.adaptiveRun = run;
    const result = f.game.finishAdaptiveSong('completed');
    assert.deepEqual(run.snapshot().swaps, []);
    assert.equal(result.avgStars, 2 + f.entries.findIndex(entry => entry.packageId === plan.start.packageId));
    if (!song) assert.ok(result.rating.after < 3);
  }
  assert.deepEqual(starts.slice(0, 2), ['Easy', 'Normal']);
});

test("actual assembly warms without changing current content; late rating chooses a cached sibling through normal selection", async () => {
  const f = familyConsumer(), before = f.graph.content.getSnapshot();
  const ratingBefore = f.game.athleteRatingStore.load();
  await f.warm();
  assert.equal(f.graph.content.getSnapshot(), before);
  assert.deepEqual(f.game.athleteRatingStore.load(), ratingBefore, "no early adaptive planning/rating writes");
  assert.equal(f.events.filter((e) => e[0] === "reprocess").length, 5);
  const inputs = f.events.find((e) => e[0] === "prepare")[1];
  assert.equal(inputs[0].assets.length, 1);
  assert.ok(inputs.slice(1).every((input) => !input.assets), "shared assets read once");
  assert.ok(!f.events.includes("audio") && !f.events.includes("configure"));
  f.events.length = 0;
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.deepEqual(f.events.map((e) => Array.isArray(e) ? e[0] : e), ["activate", "audio", "provenance", "configure"]);
  // The previous result can change the rating after warming. Use the real existing planner now.
  const now = Date.now();
  f.game.athleteRatingStore.save({ ...emptyAthleteRatingState(), ratings: { "flow-vr": { R: 5.8, sigma: 0.1, sections: 50 } }, mostRecentKey: "flow-vr", sessionStartedAtMs: now - 600000, lastPlayedAtMs: now, songsThisSession: 2 });
  f.events.length = 0;
  const plan = await f.game.prepareAdaptiveSong(f.owner, "xr");
  assert.ok(plan.start.packageId !== f.entries[0].packageId, "final rating selects a different sibling");
  assert.deepEqual(f.events.filter((e) => Array.isArray(e) && e[0] === "load").map((e) => e[1]), [], "official identity permits already verified selection without re-materializing any sibling");
  assert.ok(f.events.includes("siblings"));
  assert.ok(!f.events.includes("normal-siblings"));
  assert.equal(f.events.filter((e) => Array.isArray(e) && e[0] === "reprocess").length, 0);
});

test("actual family wiring stages final encoded audio without loading N, then consumes once after official identity check", async () => {
  const calls = [], token = Object.freeze({});
  let available = false;
  const seam = {
    clear() { available = false; },
    async prepare(source, options) {
      calls.push(["prepare", source]); available = true;
      assert.equal(options.signal.aborted, false);
      assert.deepEqual([...new Uint8Array(source.arrayBuffer)], [1, 2]);
      assert.equal(source.expectedHash.value, "a".repeat(64));
      return token;
    },
    async consume(value, source, options) {
      calls.push(["consume", source, options]);
      assert.equal(value, token); assert.equal(available, true); available = false;
      return Object.freeze({}); // Consumer treats the producer's operation result as opaque.
    }
  };
  const audio = { [Symbol.for("aerobeat.web-audio.internal-next-source")]: seam, async load(source) { calls.push(["load", source]); } };
  const f = familyConsumer(audio), current = f.graph.content.getSnapshot(), rating = f.game.athleteRatingStore.load();
  await f.warm();
  assert.deepEqual(calls.map((call) => call[0]), ["prepare"], "warm must never call active audio.load");
  assert.equal(f.graph.content.getSnapshot(), current); assert.deepEqual(f.game.athleteRatingStore.load(), rating);
  assert.ok(!f.events.includes("configure"));
  f.events.length = 0;
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.deepEqual(calls.map((call) => call[0]), ["prepare", "consume"]);
  assert.ok(!f.events.some((event) => event[0] === "load"), "unchanged official identity reuses the already verified persisted result");
  assert.ok(f.freshnessEvents.filter((event) => event === "current").length >= 2, "official identity checked postwarm and at selection consume");
  assert.equal(calls[1][1].id, `${f.entries[0].packageId}:audio`);
  assert.equal(calls[1][2].minimumDurationSeconds, 240, "clock minimum is chosen at activation, not warming");
  await f.game.loadSelectedAudio();
  assert.deepEqual(calls.map((call) => call[0]), ["prepare", "consume", "load"], "consumer cannot replay the opaque token");
});

test("actual consumer methods use the real audio producer contract, including ready adaptive sibling reselection", async () => {
  // Default exercises the installed dependency/fallback; the producer source override lets its
  // isolated approved revision run the exact same consumer test before parent composition.
  const { createAeroWebAudioService } = await import(process.env.AEROBEAT_AUDIO_TEST_MODULE ?? "@aerobeat/web-audio");
  let decodes = 0;
  const nodes = [], context = {
    currentTime: 0, state: "running", destination: {},
    async resume() { context.state = "running"; }, async suspend() { context.state = "suspended"; },
    async decodeAudioData() { decodes++; return { duration: 234 }; },
    createBuffer() { return { duration: 1 / 44100 }; },
    createBufferSource() {
      const node = { buffer: null, playbackRate: { value: 1 }, onended: null, connect() {}, disconnect() {}, start() {}, stop() {} };
      nodes.push(node); return node;
    }
  };
  const audio = createAeroWebAudioService({ audioContext: context, hashBytes: async () => "a".repeat(64) });
  const hasPreparation = Boolean(audio[Symbol.for("aerobeat.web-audio.internal-next-source")]);
  await audio.load({ id: "N:audio", label: "N", kind: "array-buffer", arrayBuffer: new Uint8Array([9, 9]).buffer });
  await audio.play();
  assert.equal(audio.getStatus().state, "playing", "fixture must actually start N through the real service");
  const status = audio.getStatus(), source = audio.getSource(), clock = audio.getClockSnapshot(), node = nodes[0];
  const f = familyConsumer(audio), current = f.graph.content.getSnapshot(), rating = f.game.athleteRatingStore.load();
  await f.warm();
  assert.deepEqual(audio.getStatus(), status); assert.deepEqual(audio.getSource(), source);
  assert.deepEqual(audio.getClockSnapshot(), clock); assert.equal(nodes.length, 1); assert.equal(nodes[0], node);
  assert.equal(f.graph.content.getSnapshot(), current); assert.deepEqual(f.game.athleteRatingStore.load(), rating);
  assert.equal(decodes, hasPreparation ? 2 : 1);
  await audio.stop(); // Normal outgoing transport finalization, not part of preparation.
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.equal(decodes, 2); assert.equal(audio.getStatus().durationSeconds, 240);
  const now = Date.now();
  f.game.athleteRatingStore.save({ ...emptyAthleteRatingState(), ratings: { "flow-vr": { R: 5.8, sigma: 0.1, sections: 50 } }, mostRecentKey: "flow-vr", sessionStartedAtMs: now - 600000, lastPlayedAtMs: now, songsThisSession: 2 });
  const plan = await f.game.prepareAdaptiveSong(f.owner, "xr");
  assert.notEqual(plan.start.packageId, f.entries[0].packageId);
  assert.equal(audio.getSource().id, `${plan.start.packageId}:audio`);
  assert.equal(decodes, hasPreparation ? 2 : 3, "real private buffer survives ready sibling relabel without replaying its token");
  await audio.destroy();
});

test('real SDK collection summaries omit provenance: persisted API identity prevents all four regeneration routes', async () => {
  const sdk = await import('@aerobeat/web-content-authoring');
  const store = sdk.createMemoryPersistenceAdapter();
  let conversions = 0, reprocessCalls = 0;
  const authoring = sdk.createAeroWebContentAuthoringService({ persistence: store,
    worker: { kind: 'regeneration-spy', async convert() { conversions++; throw new Error('unexpected on-device conversion'); }, destroy() {} }
  });
  const bundle = JSON.parse(readFileSync(new URL('../design/integration-research/b2b-shadowboxr.json', import.meta.url), 'utf8'));
  const song = new Uint8Array(128);
  song.set([0x4f, 0x67, 0x67, 0x53]); song.set(new TextEncoder().encode('vorbis'), 30);
  const hash = createHash('sha256').update(song).digest('hex');
  bundle.audioManifest.verify = { kind: 'sha256', sha256: hash }; bundle.audioContentHash = `sha256:${hash}`;
  const difficulties = ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'];
  const original = bundle.packages[0];
  bundle.packages = difficulties.map(difficulty => { const row = structuredClone(original); row.difficulty = difficulty;
    row.packageId = `next-${difficulty}`; row.package.packageId = row.packageId; return row; });
  const exported = await sdk.exportConvertedPackages({ bundle, song });
  const batch = await collectionBatch(exported, { sourceProvider: 'beatsaver', sourceId: '32ca9', songName: 'SDK provenance regression' }, { schemaVersion: store.schemaVersion });
  batch.collection.collectionId = 'next';
  batch.packages.forEach((row, i) => { row.key = `key-${difficulties[i]}`; });
  batch.collection.packageKeys = batch.packages.map(row => row.key);
  batch.collection.packages.forEach((entry, i) => { entry.packageKey = batch.packages[i].key; });
  await store.putCollection(batch);
  const f = familyConsumer(null, batch.packages[0].package.song);
  const key = Symbol.for('aerobeat.web-content-authoring.internal-persistence-freshness');
  // The content-family port is controlled; package/summary/provenance reads below use the real SDK.
  f.graph.authoring = { ...authoring, [key]: authoring[key] ?? f.freshness,
    loadPackage: handle => authoring.loadPackage(structuredClone(handle)),
    reprocessBoxing: (...args) => { reprocessCalls++; return authoring.reprocessBoxing(...args.map(value => structuredClone(value))); }
  };
  try {
    assert.equal((await authoring.listCollections())[0].sourceProvider, undefined, 'real summary reproduces the deployed omission');
    assert.equal((await authoring.getCollectionReimportSource('next')).sourceProvider, 'aerobeat-api-beatsaver');
    await f.game.refreshLibrary(1, { autoSelect: false });
    assert.equal(f.game.libraryView.collections[0].sourceProvider, 'aerobeat-api-beatsaver');
    f.game.libraryView = { ...f.game.libraryView, selectedCollectionId: 'next', selectedPackageId: f.entries[0].packageId };
    await f.game.selectLibraryPackage({ collectionId: 'next', ...f.entries[0] }, 1, f.owner);
    await f.game.prepareAdaptiveSong(f.owner, 'xr');
    assert.ok(f.events.includes('normal-siblings'));
    const content = f.graph.content.getSnapshot(); content.state = 'ready';
    f.game.libraryView = { ...f.game.libraryView, selectedPackageId: content.packageId };
    await f.game.reprocessSelectedBoxing({}, f.owner);
    await f.warm();
    assert.ok(f.events.some(event => event[0] === 'prepare'), 'warm path really entered, not unsupported early return');
    assert.equal(reprocessCalls, 0, 'selection/setup/adaptive/warm never invoke local authoring');
    assert.equal(conversions, 0, 'zero actual conversion-worker calls');
  } finally { authoring.destroy(); store.destroy(); }
});

test('actual Root incoming refresh and selection through real SDK never list unrelated persisted packages or collections', async () => {
  const sdk = await import(process.env.AEROBEAT_AUTHORING_TEST_MODULE ?? '@aerobeat/web-content-authoring');
  const store = sdk.createMemoryPersistenceAdapter();
  const bundle = JSON.parse(readFileSync(new URL('../design/integration-research/b2b-shadowboxr.json', import.meta.url), 'utf8'));
  const song = new Uint8Array(128);
  song.set([0x4f, 0x67, 0x67, 0x53]); song.set(new TextEncoder().encode('vorbis'), 30);
  const hash = createHash('sha256').update(song).digest('hex');
  bundle.audioManifest.verify = { kind: 'sha256', sha256: hash }; bundle.audioContentHash = `sha256:${hash}`;
  const batch = await collectionBatch(await sdk.exportConvertedPackages({ bundle, song }), { sourceProvider: 'beatsaver', sourceId: '32ca9', songName: 'Targeted SDK regression' }, { schemaVersion: store.schemaVersion });
  await store.putCollection(batch);
  const reads = [];
  const authoring = sdk.createAeroWebContentAuthoringService({ persistence: { ...store,
    async list() { assert.fail('targeted SDK read must not list all packages'); },
    async listCollections() { assert.fail('targeted SDK read must not list all collections'); }
  } });
  try {
    const incoming = batch.collection.packages[0];
    const selection = Object.freeze({ collectionId: batch.collection.collectionId, packageId: incoming.packageId });
    const f = familyConsumer(null, batch.packages[0].package.song), loaded = [];
    // Reuse the actual Root methods and controlled content/render ports above. Authoring,
    // collection membership, selected-package validation and persistence are the real SDK.
    f.graph.authoring = { ...authoring,
      async getCollection(id) { reads.push(id); return authoring.getCollection(id); },
      async loadPackage(handle) { const result = await authoring.loadPackage(structuredClone(handle)); loaded.push(result); return result; }
    };
    const before = f.game.libraryView;
    await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection });
    assert.notEqual(f.game.libraryView, before);
    assert.equal(f.game.libraryView.selectedPackageId, null, 'metadata handoff must not auto-select');
    const collectionView = f.game.libraryView.collections.find(row => row.collectionId === selection.collectionId);
    assert.equal(collectionView.songName, batch.collection.songName);
    const target = collectionView.difficulties.find(row => row.packageId === selection.packageId);
    assert.equal(target.packageKey, incoming.packageKey);
    assert.equal(loaded.length, 0, 'incoming metadata read does not load playable packages');
    await f.game.selectLibraryPackage({ collectionId: selection.collectionId, ...target }, 1, f.owner);
    assert.equal(loaded.length, 1, 'normal Root selection strictly loads only the actual incoming package');
    assert.equal(loaded[0].handle.packageId, selection.packageId);
    assert.equal(loaded[0].handle.key, incoming.packageKey);
    assert.ok(f.events.some(event => event[0] === 'normal-load' && event[1] === selection.packageId), 'selection crosses the normal content-loading port with the actual incoming package');
    const collection = await f.graph.authoring.getCollection(selection.collectionId);
    assert.equal(collection.collectionId, selection.collectionId);
    assert.deepEqual(collection.packages.map(row => row.packageId), batch.collection.packages.map(row => row.packageId));
    assert.ok(Object.isFrozen(collection));
    assert.ok(reads.length >= 2);
    assert.ok(reads.every(id => id === selection.collectionId), 'only incoming collection records were requested');
    assert.equal(await f.graph.authoring.getCollection('missing'), null);
    assert.equal(reads.at(-1), 'missing');
  } finally { authoring.destroy(); store.destroy(); }
});

test("actual authoring persistence and audio producers cover all late-rated siblings and strict deleted selection", async () => {
  // These are the real source/dependency factories and real validated stored records, not a
  // second freshness implementation. WebAudio/content-family rendering remain controlled ports;
  // this is source integration, not IndexedDB/browser/timing/visual acceptance.
  const authoringModule = await import(process.env.AEROBEAT_AUTHORING_TEST_MODULE ?? "@aerobeat/web-content-authoring");
  const { createAeroWebAudioService } = await import(process.env.AEROBEAT_AUDIO_TEST_MODULE ?? "@aerobeat/web-audio");
  const store = authoringModule.createMemoryPersistenceAdapter();
  const authoring = authoringModule.createAeroWebContentAuthoringService({ persistence: store });
  const freshnessKey = Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness");
  const freshness = authoring[freshnessKey], beforeImport = await freshness?.capture();
  if (process.env.AEROBEAT_AUTHORING_TEST_MODULE) assert.ok(freshness && beforeImport, "explicit producer revision must supply actual freshness, not pass through fallback");
  const bundle = JSON.parse(readFileSync(new URL("../design/integration-research/b2b-shadowboxr.json", import.meta.url), "utf8"));
  const song = new Uint8Array(128);
  song.set([0x4f, 0x67, 0x67, 0x53]); song.set(new TextEncoder().encode("vorbis"), 30);
  const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
  bundle.audioManifest.verify = { kind: "sha256", sha256: hash(song) };
  bundle.audioContentHash = `sha256:${hash(song)}`;
  const difficulties = ["Easy", "Normal", "Hard", "Expert", "ExpertPlus"];
  const original = bundle.packages[0];
  bundle.packages = difficulties.map((difficulty) => {
    const value = structuredClone(original);
    value.difficulty = difficulty; value.packageId = `next-${difficulty}`; value.package.packageId = value.packageId;
    return value;
  });
  const exported = await authoringModule.exportConvertedPackages({ bundle, song });
  const batch = await collectionBatch(exported, { sourceProvider: "beatsaver", sourceId: "32ca9", songName: "Producer contract regression" }, { schemaVersion: store.schemaVersion });
  // Keep the existing consumer fixture's library keys. Package bytes/hashes/assets themselves
  // are produced by the actual exporter and reverified by the actual persisted-read path.
  batch.collection.collectionId = "next";
  batch.packages.forEach((row, index) => { row.key = `key-${difficulties[index]}`; });
  batch.collection.packageKeys = batch.packages.map((row) => row.key);
  batch.collection.packages.forEach((entry, index) => { entry.packageKey = batch.packages[index].key; });
  await store.putCollection(batch); // The real official family-import write precedes capture/warm.
  if (freshness) assert.equal(await freshness.isCurrent(beforeImport), false, "official import invalidates the prior real token");
  let decodes = 0;
  const context = { currentTime: 0, state: "running", destination: {},
    async resume() { context.state = "running"; }, async suspend() { context.state = "suspended"; },
    async decodeAudioData() { decodes++; return { duration: 234 }; }, createBuffer() { return { duration: 1 / 44100 }; },
    createBufferSource() { return { buffer: null, playbackRate: { value: 1 }, onended: null, connect() {}, disconnect() {}, start() {}, stop() {} }; }
  };
  const audio = createAeroWebAudioService({ audioContext: context, hashBytes: async (bytes) => hash(new Uint8Array(bytes)) });
  const hasAudio = Boolean(audio[Symbol.for("aerobeat.web-audio.internal-next-source")]);
  if (process.env.AEROBEAT_AUDIO_TEST_MODULE) assert.ok(hasAudio, "explicit audio revision must supply actual preparation");
  const f = familyConsumer(audio, batch.packages[0].package.song), calls = [], tokens = [];
  // Extracted methods run in a VM realm; rehome only their plain input objects before the real
  // producer's strict plain-record check. A browser game and its services share the same realm.
  const port = { ...authoring,
    async loadPackage(handle) { calls.push(["load", handle.packageId]); return authoring.loadPackage(structuredClone(handle)); },
    async reprocessBoxing(handle, settings) { return authoring.reprocessBoxing(structuredClone(handle), structuredClone(settings)); }
  };
  if (freshness) port[freshnessKey] = {
    async capture() { calls.push(["capture"]); const token = await freshness.capture(); tokens.push(token); return token; },
    async isCurrent(token) { calls.push(["current"]); return freshness.isCurrent(token); }
  };
  f.graph.authoring = port;
  f.graph.content.readAsset = path => { if (path === generatedAudioManifestEntry) throw Object.assign(new Error('No manifest in this legacy persisted fixture'), { code: 'asset_not_found' }); return Uint8Array.from(song); };
  try {
    await audio.load({ id: "N:audio", label: "N", kind: "array-buffer", arrayBuffer: new Uint8Array([9, 9]).buffer });
    await audio.play(); assert.equal(audio.getStatus().state, "playing");
    const currentSource = audio.getSource(), currentClock = audio.getClockSnapshot(), currentStatus = audio.getStatus();
    await f.warm();
    assert.deepEqual(audio.getSource(), currentSource); assert.deepEqual(audio.getClockSnapshot(), currentClock); assert.deepEqual(audio.getStatus(), currentStatus);
    assert.equal(calls.filter(([kind]) => kind === "load").length, freshness ? 5 : 0);
    if (freshness) {
      assert.equal(calls[0][0], "capture", "capture precedes every actual validated persisted variant read");
      assert.equal(calls.at(-1)[0], "current", "postwarm uses the real token's currentness");
      const otherIssuer = authoringModule.createAeroWebContentAuthoringService({ persistence: store });
      try { assert.equal(await otherIssuer[freshnessKey].isCurrent(tokens[0]), false, "tokens are scoped to the issuing real service"); } finally { otherIssuer.destroy(); }
      await authoring.deletePackage("missing-key");
      await assert.rejects(store.put({ ...batch.packages[0], key: "" }));
      assert.equal(await freshness.isCurrent(tokens[0]), true, "failed/no-op official writes preserve a real prepared token");
    }
    await audio.stop();
    await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
    const loadsAfterWarm = calls.filter(([kind]) => kind === "load").length;
    const now = Date.now(), selected = [];
    for (let index = 0; index < f.entries.length; index++) {
      f.game.athleteRatingStore.save({ ...emptyAthleteRatingState(), ratings: { "flow-vr": { R: 2.25 + index, sigma: 0.1, sections: 50 } }, mostRecentKey: "flow-vr", sessionStartedAtMs: now - 600000, lastPlayedAtMs: now, songsThisSession: 2 });
      const plan = await f.game.prepareAdaptiveSong(f.owner, "xr");
      assert.equal(plan.start.packageId, f.entries[index].packageId);
      assert.equal(audio.getSource().id, `${plan.start.packageId}:audio`); selected.push(plan.start.packageId);
    }
    assert.deepEqual(selected, f.entries.map((entry) => entry.packageId));
    if (freshness) assert.equal(calls.filter(([kind]) => kind === "load").length, loadsAfterWarm, "all late-rated variants reuse the actual verified results while real official identity matches");
    if (freshness && hasAudio) assert.equal(decodes, 2, "N plus one final-byte N+1 decode across all five ready sibling selections");
    assert.equal(audio.getStatus().durationSeconds, 240);
    const deleted = f.entries[2], beforeDelete = audio.getSource();
    await authoring.deletePackage({ key: deleted.packageKey, packageId: deleted.packageId });
    if (freshness) assert.equal(await freshness.isCurrent(tokens[0]), false);
    const beforeStrict = calls.filter(([kind]) => kind === "load").length;
    await assert.rejects(f.game.selectLibraryPackage({ collectionId: "next", ...deleted }, f.game.librarySelectionGeneration, f.owner), { code: "package_not_found" });
    assert.equal(calls.filter(([kind]) => kind === "load").length, beforeStrict + 1, "actual official deletion forces the ordinary strict persisted load");
    assert.deepEqual(audio.getSource(), beforeDelete, "rejected deleted package cannot consume/relabel the current audio");
  } finally { await audio.destroy(); authoring.destroy(); store.destroy(); }
});

test("actual audio wiring falls back normally for failed warm or rejected producer token", async () => {
  for (const failWarm of [true, false]) {
    const calls = [], seam = {
      clear() {},
      async prepare() { calls.push("prepare"); if (failWarm) throw new Error("decode unavailable"); return Object.freeze({}); },
      async consume() { calls.push("consume"); return null; }
    };
    const f = familyConsumer({ [Symbol.for("aerobeat.web-audio.internal-next-source")]: seam, async load() { calls.push("load"); } });
    await f.warm();
    await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
    assert.deepEqual(calls, failWarm ? ["prepare", "load"] : ["prepare", "consume", "load"]);
    assert.ok(f.events.some((event) => event[0] === "activate"), "audio warm failure must not discard validated content family");
  }
});

test("deleted persisted selection and cancelled family never consume a staged audio token", async () => {
  for (const cancel of [false, true]) {
    const calls = [], seam = { clear() { calls.push("clear"); }, async prepare() { return Object.freeze({}); }, async consume() { calls.push("consume"); return Object.freeze({}); } };
    const f = familyConsumer({ [Symbol.for("aerobeat.web-audio.internal-next-source")]: seam, async load() { calls.push("load"); } });
    const abort = new AbortController(); await f.warm(abort); calls.length = 0;
    if (cancel) abort.abort(); else { f.invalidatePersistence(); f.stored.delete(f.entries[0].packageId); }
    const selection = f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
    if (cancel) { await selection; assert.deepEqual(calls, ["clear", "load"]); }
    else { await assert.rejects(selection, /deleted/); assert.deepEqual(calls, ["clear"]); }
  }
});

test("actual Workout warm, metadata consume and selection never read the complete library", async () => {
  const f = familyConsumer();
  for (const method of ['listPackages', 'listCollections']) f.graph.authoring[method] = async () => { throw new Error(`Workout must not call ${method}`); };
  const retained = Object.freeze({ collectionId: 'retained', songName: 'Retained song', difficulties: Object.freeze([{ packageId: 'retained-package', packageKey: 'retained-key', difficultyId: 'Easy' }]) });
  f.game.libraryView = Object.freeze({ ...f.game.libraryView, collections: Object.freeze([retained]), packages: Object.freeze([{ key: 'retained-key', packageId: 'retained-package' }]), reusableCollectionIds: Object.freeze(['retained']), usedBytes: 77, quotaBytes: 100, selectedCollectionId: 'retained', selectedPackageId: 'retained-package' });
  const before = f.game.libraryView, content = f.graph.content.getSnapshot();
  const rating = f.game.athleteRatingStore.load();
  await f.warm();
  assert.equal(f.game.libraryView, before, 'warming cannot publish incoming metadata during N');
  assert.equal(f.graph.content.getSnapshot(), content);
  assert.deepEqual(f.game.athleteRatingStore.load(), rating);
  assert.equal(f.renders(), 0);
  assert.deepEqual(f.reads, { packages: 0, collections: 0, storage: 0, targeted: ['next'], sources: ['next'] });
  assert.deepEqual(f.events.filter(event => event[0] === 'load').map(event => event[1]), f.entries.map(entry => entry.packageId), 'only the incoming family is loaded');
  f.events.length = 0;
  await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection });
  assert.deepEqual(f.reads, { packages: 0, collections: 0, storage: 0, targeted: ['next'], sources: ['next'] }, 'consume reuses checked incoming metadata');
  assert.notEqual(f.game.libraryView, before);
  assert.equal(f.game.libraryView.collections.find(row => row.collectionId === 'retained'), retained);
  assert.equal(f.game.libraryView.collections.find(row => row.collectionId === 'next').difficulties.length, 5);
  assert.ok(f.game.libraryView.packages.some(row => row.packageId === 'retained-package'));
  assert.equal(f.game.libraryView.usedBytes, 77, 'incoming refresh does not invent a new all-library storage estimate');
  assert.equal(f.game.libraryView.selectedCollectionId, null);
  assert.equal(f.game.libraryView.selectedPackageId, null);
  assert.ok(Object.isFrozen(f.game.libraryView));
  assert.equal(f.renders(), 1);
  assert.deepEqual(f.events, [], 'applying metadata does not select/start/decode/adapt');
  assert.equal(f.graph.content.getSnapshot(), content);
  await f.game.selectLibraryPackage({ collectionId: 'next', ...f.entries[0] }, 1, f.owner);
  assert.ok(f.events.some(event => event[0] === 'activate'));
  await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection });
  assert.equal(f.reads.packages, 0);
  assert.equal(f.reads.collections, 0);
  assert.deepEqual(f.reads.targeted, ['next', 'next'], 'a consumed metadata read is not replayed or replaced by a scan');
});

test("actual incoming refresh falls back to a targeted read for absent, aborted, changed or foreign preparation", async () => {
  for (const invalidate of [
    (f, abort) => abort.abort(),
    (f) => { f.game.libraryView = { ...f.game.libraryView }; },
    (f) => { f.game.librarySelectionGeneration += 1; },
    (f) => { f.game.connectedGeneration += 1; },
    (f) => f.mutateAuthoring(),
    (f) => { f.game.desiredGameSetup.guardSpacing += 1; },
    (f) => ({ ...f.selection })
  ]) {
    const f = familyConsumer(), abort = new AbortController(); await f.warm(abort);
    const selection = invalidate(f, abort) ?? f.selection;
    await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection });
    assert.equal(f.reads.packages, 0);
    assert.equal(f.reads.collections, 0);
    assert.equal(f.reads.storage, 0);
    assert.deepEqual(f.reads.targeted, ['next', 'next']);
    assert.deepEqual(f.reads.sources, ['next', 'next']);
    assert.equal(f.game.libraryView.selectedPackageId, null);
  }
  const f = familyConsumer();
  await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection });
  assert.deepEqual(f.reads, { packages: 0, collections: 0, storage: 0, targeted: ['next'], sources: ['next'] }, 'cold incoming refresh reads only the selected family');
});

test("actual refresh stops after deferred freshness when its graph is destroyed or replaced", async () => {
  for (const reconnect of [false, true]) {
    const f = familyConsumer();
    await f.warm();
    const pending = deferred(), entered = deferred();
    f.freshness.isCurrent = async () => { entered.resolve(); return pending.promise; };
    f.game.isCurrent = (generation, graph) => generation === f.game.connectedGeneration && graph === f.game.graph;
    const work = f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection });
    await entered.promise;
    f.game.connectedGeneration += 1;
    f.game.graph = reconnect ? { authoring: {} } : null;
    let destroyedReads = 0;
    for (const method of ["getSnapshot", "listPackages", "listCollections", "estimateStorage", "getCollectionReimportSource"]) {
      f.graph.authoring[method] = () => { destroyedReads += 1; throw new Error("Authoring service is destroyed"); };
    }
    const before = f.game.libraryView, renders = f.renders();
    pending.resolve(true);
    await work;
    assert.equal(destroyedReads, 0, reconnect ? "reconnect cannot read the replaced graph" : "teardown cannot read the destroyed graph");
    assert.equal(f.game.libraryView, before);
    assert.equal(f.renders(), renders);
  }
});

test("actual no-family connection refresh stops after immediate detach or reconnect", async () => {
  for (const reconnect of [false, true]) {
    const f = familyConsumer();
    f.game.isCurrent = (generation, graph) => generation === f.game.connectedGeneration && graph === f.game.graph;
    const work = f.game.refreshLibrary();
    f.game.connectedGeneration += 1;
    f.game.graph = reconnect ? { authoring: {} } : null;
    await work;
    assert.deepEqual(f.reads, { packages: 0, collections: 0, storage: 0, targeted: [], sources: [] });
    assert.equal(f.renders(), 0);
  }
});

test('explicit Library refresh retains full reads and propagates corrupted library failures', async () => {
  const f = familyConsumer();
  await f.game.refreshLibrary(undefined, { autoSelect: false });
  assert.equal(f.reads.packages, 1); assert.equal(f.reads.collections, 1); assert.equal(f.reads.storage, 1);
  assert.deepEqual(f.reads.targeted, []);
  for (const method of ['listPackages', 'listCollections']) {
    const broken = familyConsumer(), before = broken.game.libraryView, corruption = new Error(`corrupt ${method}`);
    broken.graph.authoring[method] = async () => { throw corruption; };
    await assert.rejects(broken.game.refreshLibrary(undefined, { autoSelect: false }), error => error === corruption);
    assert.equal(broken.game.libraryView, before); assert.equal(broken.renders(), 0);
  }
});

test('cold incoming refresh propagates selected collection corruption without fallback', async () => {
  const f = familyConsumer(), before = f.game.libraryView, corruption = new Error('selected collection hash mismatch');
  f.graph.authoring.getCollection = async () => { throw corruption; };
  await assert.rejects(f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection }), error => error === corruption);
  assert.equal(f.game.libraryView, before); assert.equal(f.renders(), 0);
  assert.equal(f.reads.packages, 0); assert.equal(f.reads.collections, 0);
});

test('cold incoming refresh rejects missing, unknown and wrong collection/package pairs without a scan', async () => {
  for (const selection of [null, {}, { collectionId: 'unknown', packageId: 'next-Easy' }, { collectionId: 'next', packageId: 'foreign' }]) {
    const f = familyConsumer(), before = f.game.libraryView;
    for (const method of ['listPackages', 'listCollections']) f.graph.authoring[method] = async () => { assert.fail(`invalid incoming pair must not call ${method}`); };
    await assert.rejects(f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection }));
    assert.equal(f.game.libraryView, before);
    assert.equal(f.renders(), 0);
  }
  const wrong = familyConsumer(), before = wrong.game.libraryView;
  wrong.graph.authoring.getCollection = async () => ({ collectionId: 'foreign', packages: wrong.entries });
  await assert.rejects(wrong.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: wrong.selection }));
  assert.equal(wrong.game.libraryView, before);
});

for (const boundary of ['collection', 'source']) test(`cold incoming ${boundary} read cannot publish after cancellation, selection, library or connection replacement`, async () => {
  for (const invalidate of [
    (f, controller) => controller.abort(),
    f => { f.game.librarySelectionGeneration++; },
    f => { f.game.libraryView = Object.freeze({ ...f.game.libraryView }); },
    f => { f.game.connectedGeneration++; },
    f => { f.game.graph = null; },
    f => f.mutateAuthoring()
  ]) {
    const f = familyConsumer(), entered = deferred(), pending = deferred(), controller = new AbortController();
    const method = boundary === 'collection' ? 'getCollection' : 'getCollectionReimportSource', original = f.graph.authoring[method];
    f.graph.authoring[method] = async (...args) => { const value = await original(...args); entered.resolve(); await pending.promise; return value; };
    const work = f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection, signal: controller.signal });
    // Stale operations may reject or return without publishing; attach before invalidation.
    const outcome = work.then(() => null, error => error);
    await entered.promise; invalidate(f, controller);
    const before = f.game.libraryView, renders = f.renders();
    pending.resolve(); await outcome;
    assert.equal(f.game.libraryView, before);
    assert.equal(f.renders(), renders);
    assert.equal(f.reads.packages, 0); assert.equal(f.reads.collections, 0);
  }
});

test("ordinary refresh keeps foreground auto-selection and captures autoSelect before its async reads", async () => {
  const f = familyConsumer();
  f.game.requestLibrarySelection = async (...ids) => { f.events.push(["request-library", ...ids]); };
  await f.game.refreshLibrary();
  assert.equal(f.game.libraryView.selectedCollectionId, "next");
  assert.deepEqual(f.events.at(-1), ["request-library", "next", f.entries[0].packageId]);
  const other = familyConsumer(), pending = deferred(), list = other.graph.authoring.listPackages;
  other.graph.authoring.listPackages = async () => { await pending.promise; return list(); };
  const preferences = { autoSelect: false }, work = other.game.refreshLibrary(undefined, preferences);
  preferences.autoSelect = true; pending.resolve(); await work;
  assert.equal(other.game.libraryView.selectedCollectionId, null);
  assert.equal(other.game.libraryView.selectedPackageId, null);
});

test("failed or mutating during-N reads never publish and retain a targeted foreground retry", async () => {
  const f = familyConsumer(), before = f.game.libraryView;
  const getCollection = f.graph.authoring.getCollection;
  f.graph.authoring.getCollection = async () => { throw new Error('read unavailable'); };
  await assert.rejects(f.warm(), /read unavailable/);
  assert.equal(f.game.libraryView, before);
  assert.equal(f.renders(), 0);
  f.graph.authoring.getCollection = getCollection;
  await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: f.selection });
  assert.equal(f.reads.packages, 0);
  assert.deepEqual(f.reads.targeted, ['next']);
  const other = familyConsumer(), source = other.graph.authoring.getCollectionReimportSource;
  other.graph.authoring.getCollectionReimportSource = async (id) => { other.mutateAuthoring(); return source(id); };
  await assert.rejects(other.warm(), { name: 'AbortError' });
  assert.equal(other.renders(), 0);
  other.graph.authoring.getCollectionReimportSource = source;
  await other.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: other.selection });
  assert.equal(other.reads.packages, 0);
  assert.equal(other.reads.collections, 0);
  assert.deepEqual(other.reads.targeted, ['next', 'next']);
});

test("actual selection falls back for changed settings/stale tokens and still rejects deleted persisted packages", async () => {
  for (const invalidate of [(f) => { f.game.desiredGameSetup.guardSpacing = 2; }, (f) => f.stale(), (f) => f.mutateAuthoring()]) {
    const f = familyConsumer(); await f.warm(); f.events.length = 0; invalidate(f);
    await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
    assert.ok(f.events.some((e) => e[0] === "normal-load"));
    assert.ok(f.events.some((e) => e[0] === "reprocess"));
    assert.ok(f.events.includes("audio") && f.events.includes("configure"));
  }
  const f = familyConsumer(); await f.warm(); f.invalidatePersistence(); f.stored.delete(f.entries[0].packageId); f.events.length = 0;
  await assert.rejects(f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner), /deleted/);
  assert.ok(!f.events.some((e) => e[0] === "activate"));
});

test("aborting an old preparation cannot clear the newer family", async () => {
  const f = familyConsumer(), old = new AbortController(), current = new AbortController();
  await f.warm(old); await f.warm(current); f.events.length = 0;
  old.abort();
  assert.deepEqual(f.events, []);
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.ok(f.events.some((e) => e[0] === "activate"));
  current.abort();
  assert.equal(f.events.at(-1), "clear");

  const pending = deferred(), entered = deferred(), abandoned = new AbortController();
  const oldWork = f.warm(abandoned, async () => { entered.resolve(); await pending.promise; });
  await entered.promise;
  await f.warm(); f.events.length = 0;
  abandoned.abort(); pending.resolve();
  await assert.rejects(oldWork, { name: "AbortError" });
  assert.deepEqual(f.events, [], "old catch/abort cannot clear replacement");
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.ok(f.events.some((e) => e[0] === "activate"));
});

test("official persistence identity is captured before warm reads and a write during warming prevents reuse", async () => {
  const f = familyConsumer(), load = f.graph.authoring.loadPackage;
  f.graph.authoring.loadPackage = async (handle) => {
    assert.equal(f.freshnessEvents[0], "capture"); return load(handle);
  };
  const source = f.graph.authoring.getCollectionReimportSource;
  f.graph.authoring.getCollectionReimportSource = async (id) => { const value = await source(id); f.invalidatePersistence(); return value; };
  await assert.rejects(f.warm(), { name: "AbortError" });
  f.events.length = 0;
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.ok(f.events.some((event) => event[0] === "load"));
  assert.ok(!f.events.some((event) => event[0] === "activate"));
});

test("unsupported, changed and failing official identity use strict selection with existing deletion validation", async () => {
  for (const invalidate of [
    (f) => { f.invalidatePersistence(); },
    (f) => { f.freshness.isCurrent = async () => { throw new Error("metadata unavailable"); }; },
    (f) => { delete f.graph.authoring[Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness")]; }
  ]) {
    const f = familyConsumer(); await f.warm(); invalidate(f); f.events.length = 0;
    await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
    assert.ok(f.events.some((event) => event[0] === "load"));
    assert.ok(f.events.some((event) => event[0] === "normal-load"));
  }
  for (const unsupported of [undefined, { async capture() { return null; } }]) {
    const f = familyConsumer();
    f.graph.authoring[Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness")] = unsupported;
    await f.warm();
    assert.equal(f.reads.collections, 0, "unsupported freshness never publishes a prepared snapshot");
    f.stored.delete(f.entries[0].packageId);
    await assert.rejects(f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner), /deleted/);
  }
});

test("official write between cached selection check and activation revalidates strictly", async () => {
  const f = familyConsumer(); await f.warm(); f.events.length = 0;
  const isCurrent = f.freshness.isCurrent; let checks = 0;
  f.freshness.isCurrent = async (token) => { if (++checks === 2) f.invalidatePersistence(); return isCurrent(token); };
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.equal(f.events.filter((event) => event[0] === "load").length, 1);
  assert.ok(f.events.some((event) => event[0] === "normal-load"));
  assert.ok(!f.events.some((event) => event[0] === "activate"));
});

test("actual API preparation uses the native memory family port without persisted warming or duplicate work", async () => {
  const source = readFileSync(new URL("../src/integration/api-content.js", import.meta.url), "utf8");
  const prepare = source.slice(source.indexOf("async (map, via, background) =>"), source.indexOf("\n    /** @param {CatalogPlaylist} playlist */", source.indexOf("async (map, via, background) =>"))).trim().replace(/,$/, "");
  const selection = { collectionId: "next", packageId: "next-Easy" }, controller = new AbortController(), events = [];
  const checkpoint = source.slice(source.indexOf('async function songCheckpoint('), source.indexOf('\n/** Report only'));
  const run = vm.runInNewContext(`${checkpoint}\n(${prepare})`, {
    Symbol, songPreparationWait, api: {}, ports: {}, say() {},
    prepareApiSong: async (_api, _map, ports) => { events.push("pick/final"); return ports.importConverted({}, new Uint8Array(), {}); },
    game: { async prepareConvertedSong(_bundle, _song, _source, options) {
      assert.equal(options.signal, controller.signal); assert.equal(options.deferRefresh, true);
      events.push("native-memory"); return selection;
    }, async [Symbol.for("aerobeat.web-assembly.internal-next-package-family")]() { assert.fail("API memory family must not warm a persisted fallback"); } }
  });
  assert.equal(await run({}, "daily", { signal: controller.signal, checkpoint: async () => {} }), selection);
  assert.deepEqual(events, ["pick/final", "native-memory"]);
});

// Actual Root methods + public SDK; only audio hardware and worker/storage are boundaries.
async function memoryConsumer(t, schemaVersion = null, difficulties = ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus']) {
  const { bundle, audio: song } = await serverFinalFixture('memory-Expert');
  const original = bundle.packages[0];
  bundle.packages = await Promise.all(difficulties.map(async difficulty => {
    const row = structuredClone(original); row.difficulty = difficulty;
    row.packageId = row.package.packageId = `memory-${difficulty}`;
    row.package.source.difficulty = difficulty;
    row.scoreMetadata = { camera: { forward: 3, selected: 2 } };
    row.packageHash = (await validateAuthoredPackage(row.package)).packageHash;
    return row;
  }));
  if (schemaVersion) {
    const policy = { recoveryMs: 500, maximumShiftMs: 2000, minimumSpacingMs: 8000, beatStep: 0.25 };
    bundle.musicalVariants = { schema: 'aerobeat.musical-variants', schemaVersion, plannerVersion: `${schemaVersion}.0.0`,
      durationMs: bundle.audioManifest.sourceDurationSeconds * 1000,
      policy: schemaVersion === 3 ? { ...policy, cueLeadMs: 500 } : policy,
      lateJudgementMs: 1000, activityIntervalsMs: [], stanceActions: [],
      chartBindings: bundle.packages.map(entry => ({ packageId: entry.packageId, packageHash: entry.packageHash, chartIds: entry.package.charts.map(chart => chart.chartId).sort() })).sort((a, b) => a.packageId.localeCompare(b.packageId)),
      plans: schemaVersion === 3 ? [{ variant: 'mixed', initialState: { mode: 'flow' }, transitions: [] }]
        : [{ variant: 'lane-turns', initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: [] }] };
  }
  const originalBundle = structuredClone(bundle);
  const loads = [], caches = [], emissions = [], cacheResult = deferred();
  const root = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const audioSource = root.slice(root.indexOf('async function songAudioSource('), root.indexOf('\nfunction matchingNextFamily('));
  const songAudioSource = vm.runInNewContext(`${audioSource};songAudioSource`, { validateGeneratedAudioManifest, verifyGeneratedAudio, generatedAudioManifestEntry, TextDecoder });
  const f = familyConsumer({ async load(source, options) { options.signal?.throwIfAborted(); loads.push({ source, options }); } }, null, 'aerobeat-api-beatsaver', {
    ...gameplaySelection, songAudioSource,
    importConvertedSong: async (game, received, bytes, source, options) => {
      caches.push({ game, bundle: received, bytes, source, options });
      // Simulate the real worker's transfer at this single storage boundary.
      structuredClone(bytes, { transfer: [bytes.buffer] });
      return cacheResult.promise;
    }
  });
  const content = createAeroContentRuntime(); t.after(() => content.destroy());
  const contentSignals = [], siblingInputs = [], preparations = [], encodedPreparations = [], preparedLoads = [], releases = [];
  f.graph.content = { ...content,
    setPlaybackState(value) { return content.setPlaybackState({ ...value }); },
    // VM-created wrappers/options cross a realm here. Normalize only the harness
    // realm; the browser's actual Root and SDK share one. Keep originals for alias
    // assertions before the real normal SDK captures and validates its snapshot.
    async preparePackageFamily(wrappers, options) { preparations.push(wrappers); return content.preparePackageFamily(structuredClone(wrappers), { ...options }); },
    async prepareEncodedPackageFamily(text, options) { encodedPreparations.push({ text, options }); return content.prepareEncodedPackageFamily(text, { ...options, assets: structuredClone(options.assets) }); },
    async loadPreparedPackage(handle, id, options) { contentSignals.push(options.signal); preparedLoads.push({ handle, id, options }); return content.loadPreparedPackage(handle, id, { ...options }); },
    releasePreparedPackageFamily(handle) { releases.push(handle); return content.releasePreparedPackageFamily(handle); },
    async loadPackage() { assert.fail('owned memory selection must use the SDK handle, not revalidate the wrapper'); },
    async loadSiblingPackages(inputs) { siblingInputs.push(inputs); return content.loadSiblingPackages(inputs); }
  };
  f.game.getSnapshot = () => content.getSnapshot();
  f.game.emitGameEvent = (...args) => emissions.push(args);
  f.game.performSelectVariant = async (id, modifiers) => { f.events.push(['variant', id]); return content.selectVariant(id, { modifierIds: modifiers }); };
  f.game.libraryView = { packages: [], collections: [], songs: [], reusableCollectionIds: [], selectedCollectionId: null, selectedPackageId: null };
  const selection = await f.game.prepareConvertedSong(bundle, song, { sourceProvider: 'beatsaver', sourceId: '32ca9', songName: 'Memory native regression' }, { deferRefresh: true });
  const family = f.game.memorySongFamilies.get(selection.collectionId);
  const noStorage = () => assert.fail('memory activation must not read or write authoring');
  const originalAuthoring = f.graph.authoring;
  f.graph.authoring = new Proxy({}, { get: () => noStorage });
  const select = async (packageId = selection.packageId) => {
    f.game.desiredLibrarySelection = { collectionId: selection.collectionId, packageId };
    f.game.libraryView = { ...f.game.libraryView, selectedCollectionId: selection.collectionId, selectedPackageId: packageId };
    return f.game.selectLibraryPackage({ collectionId: selection.collectionId, packageId }, 1, f.owner);
  };
  return { ...f, bundle, originalBundle, song, family, selection, select, loads, caches, emissions, cacheResult, contentSignals, siblingInputs, preparations, encodedPreparations, preparedLoads, releases, originalAuthoring };
}

test('Root manual initial difficulty selects exact public Content IDs/hashes and matching warm song', async t => {
  const f = await memoryConsumer(t);
  for (const [index, packet] of f.bundle.packages.entries()) {
    const selected = await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { difficulty: index + 1, deferRefresh: true });
    assert.equal(selected.packageId, packet.packageId);
    await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: selected });
    f.game.desiredLibrarySelection = selected;
    f.game.libraryView = { ...f.game.libraryView, selectedCollectionId: selected.collectionId, selectedPackageId: selected.packageId };
    await f.game.selectLibraryPackage(selected, 1, f.owner);
    const actual = f.graph.content.getSnapshot();
    assert.equal(actual.packageId, packet.packageId);
    assert.equal(actual.packageHash.value, packet.packageHash.slice(7));
    assert.deepEqual(f.graph.content.readAsset(f.bundle.songFilename), f.song);
  }
  const inputs = [];
  f.graph.audio[Symbol.for('aerobeat.web-audio.internal-next-source')] = {
    async prepare(input) { inputs.push(input); return {}; }, clear() {}
  };
  const selected = await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, {
    difficulty: 5, deferRefresh: true, prewarmAudio: true
  });
  assert.equal(selected.packageId, 'memory-ExpertPlus');
  assert.equal(inputs[0].id, 'memory-ExpertPlus:audio');
  assert.equal(inputs[0].expectedHash.value, f.bundle.packages.at(-1).package.song.audio.contentHash.slice(7));
  assert.deepEqual(new Uint8Array(inputs[0].arrayBuffer), f.song, 'warming preserves the received audio bytes');
  assert.equal(f.caches.length, 0);
  await assert.rejects(f.game.prepareConvertedSong({ ...f.bundle,
    packages: f.bundle.packages.filter(entry => entry.difficulty !== 'ExpertPlus') },
    f.song, f.family.source, { difficulty: 5, deferRefresh: true }), /fixed_difficulty_unavailable:ExpertPlus/);
});

test('captured manual difficulty crosses actual host/API DTO into the exact public Content package', async t => {
  const f = await memoryConsumer(t);
  const host = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const api = readFileSync(new URL('../src/integration/api-content.js', import.meta.url), 'utf8');
  const callbackStart = host.indexOf('async function prepareWorkoutSong(');
  const callback = host.slice(callbackStart, host.indexOf('\n}', callbackStart) + 2);
  const apiStart = api.indexOf('async (map, via, background) =>');
  const apiPrepare = api.slice(apiStart, api.indexOf('\n    /** @param {CatalogPlaylist} playlist */', apiStart)).trim().replace(/,$/, '');
  const checkpoint = api.slice(api.indexOf('async function songCheckpoint('), api.indexOf('\n/** Report only'));
  const captureStart = host.indexOf('function workoutPreparationSnapshot(');
  const captureBody = host.slice(captureStart, host.indexOf('\nfunction matchingPreviewPreparation(', captureStart));
  const vertical = { difficulty: 5, previewAuthGeneration: 1 };
  const capture = vm.runInNewContext(`${captureBody};workoutPreparationSnapshot`, {
    vertical, game: f.game, auth: { athlete: null }, state: { athleteTier: 'paid' }, menu: {},
    calibrationUi: { generation: 1, savedCommit: null }, createRunRecipe,
    previewModifiers: () => ({ locked: false, speed: 1, noObstacles: false }),
    isThemePickerTier: () => false
  });
  let expected;
  const prepare = vm.runInNewContext(`${checkpoint}\n(${apiPrepare})`, {
    Symbol, songPreparationWait, api: {}, ports: {}, say() {},
    prepareApiSong: async (_api, _map, ports) => ports.importConverted(f.bundle, f.song, f.family.source),
    game: { prepareConvertedSong(bundle, song, source, options) {
      assert.equal(options.difficulty, expected, 'actual captured difficulty reaches native preparation');
      return f.game.prepareConvertedSong(bundle, song, source, options);
    } }
  });
  const request = vm.runInNewContext(`(${callback})`, { songChartChoice, selectedApiRecipe, effectiveAthleteDifficulty, initialPreparedDifficulty,
    apiContent: { isApiSong: () => true, prepare }, game: f.game, menu: null });
  const cases = [1, 2, 3, 4, 5].map(difficulty => ({ difficulty, mode: 'mixed', lane: 'off' }));
  cases.push({ difficulty: 5, mode: 'flow', lane: 'off' }, { difficulty: 5, mode: 'boxing', lane: 'off' },
    { difficulty: 5, mode: 'flow', lane: '90' }, { difficulty: 5, mode: 'boxing', lane: '360' });
  for (const { difficulty, mode, lane } of cases) {
    expected = vertical.difficulty = difficulty;
    const owner = capture({ id: 'actual-difficulty-dto' }, { mode, lane, knees: false });
    vertical.difficulty = 'auto';
    const selected = await request({ provider: 'beatsaver', mapId: '32ca9' }, 'daily', {
      signal: new AbortController().signal, background: true, checkpoint: async () => {}
    }, owner);
    const id = `memory-${['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'][difficulty - 1]}`;
    assert.equal(selected.packageId, id);
    assert.equal(owner.settings.difficulty, difficulty, 'later Preview state cannot change the run');
    await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: selected });
    await f.select(selected.packageId);
    const received = f.graph.content.getSnapshot(), packet = f.bundle.packages.find(entry => entry.packageId === id);
    assert.equal(received.packageId, id, 'real public Content loads the exact prepared chart');
    assert.equal(received.packageHash.value, packet.packageHash.slice(7), 'actual receiving hash matches the chosen packet, not a UI label');
    assert.equal(packet.package.source.difficulty, ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'][difficulty - 1]);
    assert.deepEqual(f.graph.content.readAsset(f.bundle.songFilename), f.song, 'native package retains the same received server audio bytes');
    assert.deepEqual(f.bundle, f.originalBundle, 'selection never rewrites/reorders the original family');
    assert.equal(f.caches.length, 0, 'preparation still cannot cache before native playing');
  }
  const cached = { collectionId: f.family.collectionId, packageId: 'memory-Easy' };
  const cachedOwner = capture({ id: 'cached-difficulty-dto' }, { mode: 'mixed', lane: 'off', knees: false });
  // The earlier loop intentionally left mutable Preview on Auto; use a real new capture.
  vertical.difficulty = 5;
  const fixedCachedOwner = capture({ id: 'cached-fixed-difficulty' }, { mode: 'mixed', lane: 'off', knees: false });
  assert.equal((await request({ library: cached }, 'playlist', {}, fixedCachedOwner)).packageId, 'memory-ExpertPlus');
  assert.equal(await request({ library: cached }, 'playlist', {}, cachedOwner), cached, 'Auto retains the existing cached selection');
  await assert.rejects(f.game.prepareConvertedSong({ ...f.bundle,
    packages: f.bundle.packages.filter(entry => entry.difficulty !== 'ExpertPlus') },
    f.song, f.family.source, { difficulty: 5, deferRefresh: true }), /fixed_difficulty_unavailable:ExpertPlus/);
});

test('Root original next preparation consumes public Audio token and fresh native descriptor control', async t => {
  // Optional module override verifies the candidate supplier without changing repo pins.
  const { createAeroWebAudioService } = await import(process.env.AEROBEAT_AUDIO_TEST_MODULE ?? '@aerobeat/web-audio');
  const f = await memoryConsumer(t), media = []; let decodes = 0, consumes = 0;
  const context = {
    state: 'running', currentTime: 0, destination: {},
    async resume() { this.state = 'running'; }, async suspend() { this.state = 'suspended'; },
    async decodeAudioData() { decodes++; return { duration: 234, sampleRate: 48000, numberOfChannels: 2, length: 11232000 }; },
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; },
    createMediaElementSource() { return { connect() {}, disconnect() {} }; },
    createBuffer() { return { duration: 1 / 48000 }; },
    createBufferSource() { return { playbackRate: { value: 1 }, connect() {}, disconnect() {}, start() {}, stop() {} }; }
  };
  const audio = createAeroWebAudioService({ audioContext: context,
    hashBytes: async bytes => sha256(new Uint8Array(bytes)),
    mediaElementFactory() {
      const events = new Map(), item = { src: '', preload: '', currentTime: 0, playbackRate: 1, preservesPitch: true,
        paused: true, ended: false, seeking: false, readyState: 4, error: null,
        async play() { this.paused = false; for (const listener of events.get('playing') ?? []) listener(); },
        pause() { this.paused = true; }, load() {}, removeAttribute() {},
        addEventListener(name, listener) { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(listener); },
        removeEventListener(name, listener) { events.get(name)?.delete(listener); } };
      media.push(item); return item;
    }
  });
  t.after(() => audio.destroy());
  const port = Symbol.for('aerobeat.web-audio.internal-next-source'), native = audio[port];
  f.graph.audio = { ...audio, [port]: { ...native, consumeVerified(...args) { consumes++; return native.consumeVerified(...args); } } };
  const actualPacket = process.env.AEROBEAT_NEXT_SOURCE_BUNDLE;
  const { bundle, audio: bytes } = actualPacket
    ? { bundle: JSON.parse(readFileSync(actualPacket, 'utf8')), audio: new Uint8Array(readFileSync(process.env.AEROBEAT_NEXT_SOURCE_AUDIO)) }
    : await sourceAudioFixture('native-next-control', 'aaaa');
  if (!actualPacket) bundle.audioManifest.edits = { leadSeconds: 1.3, gainDb: 0 };
  const before = structuredClone(bundle);
  const selection = await f.game.prepareConvertedSong(bundle, bytes, { sourceProvider: 'beatsaver', sourceId: bundle.audioManifest.source.mapId, songName: 'Next control' }, { deferRefresh: true, prewarmAudio: true });
  f.game.desiredLibrarySelection = selection;
  f.game.libraryView = { ...f.game.libraryView, selectedCollectionId: selection.collectionId, selectedPackageId: selection.packageId };
  await f.game.selectLibraryPackage(selection, 1, f.owner);
  assert.equal(consumes, 1, 'actual Root loadSelectedAudio uses its prepared token');
  assert.equal(decodes, 1, 'owned consume does not decode twice');
  assert.equal(audio.getStatus().state, 'ready');
  assert.deepEqual(audio.getSource().playbackTransform, bundle.audioManifest.edits);
  assert.equal(media.length, 1, 'real native source adapter constructed');
  await audio.seek(1.3); await audio.play();
  assert.equal(audio.getClockSnapshot().playing, true, 'prepared native source starts after metadata/seek/play');
  const descriptor = { id: 'fresh-control', kind: 'array-buffer', label: 'Fresh original', arrayBuffer: bytes.slice().buffer,
    contentType: 'application/octet-stream', expectedHash: { algorithm: 'SHA-256', value: sha256(bytes) }, playbackTransform: bundle.audioManifest.edits };
  await audio.stop();
  await audio.load(descriptor);
  assert.equal(audio.getStatus().state, 'ready');
  assert.equal(audio.getStatus().errorCode, undefined);
  assert.deepEqual(audio.getSource().playbackTransform, bundle.audioManifest.edits);
  await audio.seek(1.3); await audio.play();
  assert.equal(audio.getClockSnapshot().playing, true, 'fresh native source starts through the same public transport');
  assert.deepEqual(bundle, before, 'source packet remains immutable');
  // Native element and decoder are deterministic doubles; NOT actual Next transport acceptance.
});

for (const annotations of [null, 3]) test(`real source edits reach actual Root native consumer (${annotations ? 'bound family' : 'ordinary'})`, async (t) => {
  const f = await memoryConsumer(t, annotations), controller = new AbortController();
  t.after(() => controller.abort());
  const nativeAudio = await controlledMemoryAudio(t, f);
  const transport = await sourceAudioFixture('real-source', 'aaaa');
  const pcm = { sampleRate: 32000, channels: [Float32Array.from({ length: 6400 }, (_, frame) => 0.65 * Math.sin(2 * Math.PI * 440 * frame / 32000))] };
  const originalAudio = await encodeVorbis(pcm, { quality: 6 });
  const archiveEntries = unzipSync(transport.archive);
  archiveEntries[transport.bundle.audioManifest.source.entry] = originalAudio;
  const archive = zipSync(archiveEntries, { level: 0 });
  const bundle = structuredClone(f.bundle);
  bundle.audioManifest = structuredClone(transport.bundle.audioManifest);
  Object.assign(bundle.audioManifest.source, { archiveSha256: sha256(archive),
    sourceVersionHash: await computeBeatSaverMapHash(await inspectBeatSaverArchive(archive)) });
  bundle.audioManifest.verify.sha256 = sha256(originalAudio);
  bundle.audioManifest.edits = { leadSeconds: 0.0259, gainDb: 6.016 };
  const before = structuredClone(bundle), calls = []; let decodes = 0, encodes = 0;
  // 51lp1: source audio must not reuse the ORIGINAL response text/hashes, and must
  // not walk or clone package objects on the playing thread either. The import
  // worker receives the response text and Content receives its rebound encoded family.
  const encodedBefore = f.encodedPreparations.length, reboundBefore = f.rebound.length;
  f.graph.content.preparePackageFamily = () => assert.fail('source audio must not walk rebound package wrappers on the main thread');
  const api = createApiClient({ signedIn: () => true, getToken: async () => 'unit-api-token', fetch: async (input, options) => {
    calls.push(String(input));
    const provider = providerZipResponse(input, options, archive);
    if (provider) return provider;
    assert.ok(!new URL(input).pathname.endsWith('/audio'), 'no AeroBeat BeatSaver audio proxy');
    return Response.json(bundle);
  } });
  const selection = await prepareApiSong(api, { provider: 'beatsaver', mapId: 'aaaa', title: 'Original encoded source fixture' }, {
    importPackages: null, signal: controller.signal,
    decode: () => { decodes++; assert.fail('no client PCM decode'); },
    encodeVorbis: () => { encodes++; assert.fail('no client reencode'); },
    importConverted: (received, bytes, source, options) => f.game.prepareConvertedSong(received, bytes, source, { ...options, deferRefresh: true, prewarmAudio: true })
  });
  assert.equal(decodes, 0); assert.equal(encodes, 0);
  const actualHash = `sha256:${sha256(originalAudio)}`;
  assert.equal(actualHash, `sha256:${bundle.audioManifest.verify.sha256}`);
  assert.equal(nativeAudio.prepared.at(-1).expectedHash.value, sha256(originalAudio));
  assert.deepEqual(structuredClone(nativeAudio.prepared.at(-1).playbackTransform), bundle.audioManifest.edits);
  assert.deepEqual(nativeAudio.decoded.at(-1), [...originalAudio], 'normal Audio decodes original verified bytes exactly once');
  const family = f.game.memorySongFamilies.get(selection.collectionId);
  assert.equal(family.entries.length, bundle.packages.length);
  assert.equal(f.rebound.length, reboundBefore + 1, 'one import worker pass');
  const { jsonText: workerText, family: reboundFamily } = f.rebound.at(-1);
  assert.deepEqual(JSON.parse(workerText), bundle, 'import worker receives the actual response text');
  assert.equal(f.encodedPreparations.length, encodedBefore + 1, 'Content uses the encoded path once');
  const { text: contentText, options: contentOptions } = f.encodedPreparations.at(-1);
  assert.equal(contentText, reboundFamily.familyJson, 'Content receives the worker-rebound family, not the original response text');
  assert.equal(contentOptions.assets, reboundFamily.assets);
  const encoded = JSON.parse(contentText);
  for (let i = 0; i < family.entries.length; i++) {
    const wrapper = { ...encoded.packages[i], assets: reboundFamily.assets, ...(encoded.musicalVariants ? { musicalVariants: encoded.musicalVariants } : {}) };
    assert.equal(family.entries[i].wrapper.packageHash, wrapper.packageHash, 'host summary carries the same rebound hash');
    assert.deepEqual(family.entries[i].wrapper.package.song, wrapper.package.song);
    assert.equal(wrapper.package.song.audio.contentHash, actualHash);
    assert.equal(wrapper.assets[0].hash, actualHash);
    assert.deepEqual(wrapper.assets[0].bytes, originalAudio);
    assert.deepEqual(JSON.parse(new TextDecoder().decode(wrapper.assets.find(asset => asset.path === generatedAudioManifestEntry).bytes)), bundle.audioManifest);
    assert.equal((await validateAuthoredPackage(wrapper.package)).packageHash, wrapper.packageHash);
    assert.notEqual(wrapper.packageHash, bundle.packages[i].packageHash, 'legacy native final-audio hash is replaced and rehashed');
    const expectedPackage = structuredClone(bundle.packages[i].package);
    expectedPackage.song.audio = wrapper.package.song.audio;
    assert.deepEqual(wrapper.package, expectedPackage, 'audio reference is the only native change; no chart/analysis realignment');
    if (annotations) assert.equal(wrapper.musicalVariants.chartBindings.find(binding => binding.packageId === wrapper.package.packageId).packageHash, wrapper.packageHash);
  }
  const { createMemoryPersistenceAdapter, createAeroWebContentAuthoringService } = await import('@aerobeat/web-content-authoring');
  const { materializeConvertedSong } = await import('../src/integration/package-import-worker.js');
  const store = createMemoryPersistenceAdapter(), authoring = createAeroWebContentAuthoringService({ persistence: store });
  t.after(() => authoring.destroy());
  const cached = await materializeConvertedSong(bundle, originalAudio, family.source, store);
  const collection = await authoring.getCollection(cached.collectionId);
  assert.equal(collection.packages.length, 5);
  const cachedContent = createAeroContentRuntime(); t.after(() => cachedContent.destroy());
  f.graph.content = cachedContent;
  for (const entry of collection.packages) {
    const loaded = await authoring.loadPackage({ key: entry.packageKey, packageId: entry.packageId });
    const manifest = JSON.parse(new TextDecoder().decode(await authoring.readAsset(loaded.handle, generatedAudioManifestEntry)));
    assert.deepEqual(manifest, bundle.audioManifest);
    assert.deepEqual(await authoring.readAsset(loaded.handle, bundle.songFilename), originalAudio);
    const assets = await Promise.all(loaded.assetPaths.map(async path => {
      const bytes = await authoring.readAsset(loaded.handle, path);
      return { path, bytes, hash: await prefixedSha256(bytes), kind: path === bundle.songFilename ? 'audio' : 'other' };
    }));
    const originalWrapper = family.entries.find(item => item.packageId === entry.packageId).wrapper;
    await f.graph.content.loadPackage({ package: loaded.package, packageHash: originalWrapper.packageHash, assets, ...(loaded.musicalVariants ? { musicalVariants: loaded.musicalVariants } : {}) });
    await f.game.loadSelectedAudio();
    assert.deepEqual(nativeAudio.audio.getSource().playbackTransform, bundle.audioManifest.edits, 'actual Root normal loading restores cached source transform for every difficulty');
    assert.deepEqual(nativeAudio.decoded.at(-1), [...originalAudio]);
    assert.deepEqual(nativeAudio.audio.getSource().decodedFacts, { sampleRate: 44100, numberOfChannels: 2, length: 234 * 44100 }, 'Audio forwards only this controlled decoder result, not container-derived padding');
  }
  assert.deepEqual(bundle, before, 'original server packet and original bindings remain untouched');
  assert.equal(calls.filter(url => url === transport.sourceDownloadUrl).length, 1);
  if (!annotations) {
    const corrupt = structuredClone(bundle); corrupt.packages[0].packageHash = 'a'.repeat(64);
    await assert.rejects(f.game.prepareConvertedSong(corrupt, originalAudio, { sourceProvider: 'beatsaver', sourceId: 'aaaa', songName: 'Corrupt original hash' }, { deferRefresh: true }), /Original.*hash/i,
      'ordinary source rebinding must not conceal an invalid original native package hash');
  }
  // Worker message transport and real audio hardware are not exercised by this source-only test.
});

async function controlledMemoryAudio(t, f, decodeGate = null) {
  const { createAeroWebAudioService } = await import('@aerobeat/web-audio');
  const decoded = [], nodes = [], decoding = deferred(), context = {
    currentTime: 0, state: 'running', destination: {},
    async resume() { context.state = 'running'; }, async suspend() { context.state = 'suspended'; },
    async decodeAudioData(bytes) {
      decoded.push([...new Uint8Array(bytes)]);
      if (decoded.length > 1) { decoding.resolve(); if (decodeGate) await decodeGate.promise; }
      return { duration: 234, sampleRate: 44100, numberOfChannels: 2, length: 234 * 44100 };
    },
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; },
    createBuffer() { return { duration: 1 / 44100 }; },
    createBufferSource() { const node = { buffer: null, playbackRate: { value: 1 }, onended: null, connect() {}, disconnect() {}, start() {}, stop() {} }; nodes.push(node); return node; }
  };
  const audio = createAeroWebAudioService({ audioContext: context, hashBytes: async bytes => createHash('sha256').update(new Uint8Array(bytes)).digest('hex') });
  t.after(() => audio.destroy());
  const native = audio[Symbol.for('aerobeat.web-audio.internal-next-source')], prepared = [], consumed = [];
  f.graph.audio = { ...audio, [Symbol.for('aerobeat.web-audio.internal-next-source')]: { ...native,
    prepare(input, options) { prepared.push(input); return native.prepare(input, { ...options }); },
    consumeVerified(token, input, options) { consumed.push(input); return native.consumeVerified(token, input, { ...options }); }
  } };
  await audio.load({ id: 'outgoing:audio', label: 'Outgoing', kind: 'array-buffer', arrayBuffer: new Uint8Array([9, 9]).buffer });
  await audio.play();
  const before = { status: audio.getStatus(), source: audio.getSource(), clock: audio.getClockSnapshot(), content: f.graph.content.getSnapshot(), library: f.game.libraryView };
  const unchanged = () => {
    assert.deepEqual(audio.getStatus(), before.status); assert.deepEqual(audio.getSource(), before.source); assert.deepEqual(audio.getClockSnapshot(), before.clock);
    assert.equal(nodes.length, 1); assert.equal(f.graph.content.getSnapshot(), before.content); assert.equal(f.game.libraryView, before.library);
    assert.ok(!f.events.includes('configure')); assert.equal(f.caches.length, 0); assert.equal(f.preparedLoads.length, 0);
  };
  return { audio, decoded, nodes, decoding, unchanged, prepared, consumed };
}

test('Preview encoded native family uses original response text and joins one renderer warmup before publication', { timeout: 3000 }, async t => {
  const f = await memoryConsumer(t, 3);
  const audio = await controlledMemoryAudio(t, f), controller = new AbortController();
  t.after(() => controller.abort());
  const jsonText = ` \n${JSON.stringify(f.originalBundle)}\n `;
  const warm = deferred(), contentReady = deferred(), calls = [];
  t.after(() => warm.resolve(false));
  let contentSignal;
  const originalPrepare = f.graph.content.prepareEncodedPackageFamily;
  f.graph.renderer = { prepareGameplayPrograms(options) { calls.push(options); return warm.promise; } };
  f.graph.content.preparePackageFamily = () => assert.fail('encoded API families must not walk the old caller graph');
  f.graph.content.prepareEncodedPackageFamily = async (text, options) => {
    assert.equal(text, jsonText); contentSignal = options.signal;
    const handle = await originalPrepare(text, { ...options, assets: structuredClone(options.assets) });
    contentReady.resolve(); return handle;
  };
  const previous = f.game.memorySongFamilies.get(f.selection.collectionId);
  const work = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, {
    signal: controller.signal, deferRefresh: true, prewarmAudio: true, prewarmPrograms: true, encodedFamilyJson: jsonText
  });
  void work.catch(() => {});
  await Promise.all([contentReady.promise, audio.decoding.promise]);
  assert.equal(calls.length, 1, 'one request for this owner, not a per-frame warmup');
  assert.equal(calls[0].signal, contentSignal, 'renderer and Content share the caller+connection lifetime');
  assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), previous, 'no publication before actual program readiness');
  audio.unchanged();
  warm.resolve(true);
  const selection = await work;
  assert.equal(selection.collectionId, f.selection.collectionId);
  assert.notEqual(f.game.memorySongFamilies.get(selection.collectionId), previous);
  assert.equal(audio.decoded.length, 2, 'one outgoing baseline and one final-byte decode');
  assert.equal(calls.length, 1);
  controller.abort(); assert.equal(calls[0].signal.aborted, true);
});

test('run-owned lookahead decodes audio without warming programs mid-song', { timeout: 3000 }, async t => {
  const f = await memoryConsumer(t), audio = await controlledMemoryAudio(t, f), controller = new AbortController();
  t.after(() => controller.abort());
  f.graph.renderer = { prepareGameplayPrograms: () => assert.fail('the playing graph already warmed its programs') };
  const selection = await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true, prewarmAudio: true });
  assert.equal(selection.collectionId, f.selection.collectionId);
  assert.equal(audio.decoded.length, 2, 'the next song still decodes off-thread ahead of advance');
});

// The renderer's hosted lifecycle, as in renderer-facade attachHosted/parkHosted:
// a parked world in the SAME app is unparked as it was; any other attach builds a
// fresh hosted world whose pool programs must link again (prewarmGameplayPools).
function hostedRendererModel(ownApp) {
  const r = { app: ownApp, hosted: null, worlds: 0, warmedWorld: null, links: [] };
  return Object.assign(r, {
    describe: () => ({ hosted: { active: Boolean(r.hosted && !r.hosted.parked), parked: Boolean(r.hosted?.parked) } }),
    attachHosted(host) {
      if (r.hosted?.parked && r.app === host.app) { r.hosted.parked = false; return; }
      r.app = host.app; r.hosted = { parked: false, world: ++r.worlds };
      // A fresh world's pools are new entities: its own prewarmGameplayPools links them now.
      r.links.push({ world: r.hosted.world }); r.warmedWorld = r.hosted.world;
    },
    parkHosted() { if (r.hosted) r.hosted.parked = true; },
    async prepareGameplayPrograms() { r.warmedWorld = r.hosted?.world ?? 'own-canvas'; return true; }
  });
}

test('Home/Preview warm the hosted world Start will unpark, so song 1 links no programs (51lp1)', { timeout: 15000 }, async t => {
  for (const withHost of [true, false]) {
    const f = await memoryConsumer(t), controller = new AbortController();
    t.after(() => controller.abort());
    const menuApp = { name: 'menu' }, host = { app: menuApp, camera: { camera: {} }, parent: {} };
    const renderer = hostedRendererModel({ name: 'element canvas' });
    f.graph.renderer = renderer;
    await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true,
      prewarmPrograms: true, ...(withHost && { programHost: host }) });
    const linksBeforeStart = renderer.links.length;
    // Hosted Start (playInHosted / playInHostedVr) attaches the same menu host.
    renderer.attachHosted(host);
    if (withHost) {
      assert.equal(renderer.worlds, 1, 'one hosted world, built and parked before Start');
      assert.equal(renderer.warmedWorld, renderer.hosted.world, 'the warmed world is the one Start shows');
      assert.equal(renderer.links.length, linksBeforeStart, 'Start unparks; nothing links during song 1');
    } else {
      // Counterfactual: warming the element's own canvas does not cover the hosted world.
      assert.equal(renderer.links.length, linksBeforeStart + 1, 'without the host, Start builds an unwarmed world');
    }
  }
});

test('menu-idle hosted parking never touches a renderer that a run or calibration owns', { timeout: 3000 }, async t => {
  const f = await memoryConsumer(t);
  const host = { app: { name: 'menu' }, camera: { camera: {} }, parent: {} };
  for (const busy of ['hostedFlat', 'hostedVr', 'xrPresentation', 'frameLoop', 'bodyCalibration']) {
    const renderer = hostedRendererModel({ name: 'element canvas' });
    f.graph.renderer = renderer;
    f.game[busy] = busy === 'bodyCalibration' ? { running: true } : {};
    f.game.parkRendererInHost(f.graph, host);
    assert.equal(renderer.worlds, 0, busy);
    f.game[busy] = null;
  }
  const renderer = hostedRendererModel({ name: 'element canvas' });
  f.graph.renderer = renderer;
  f.game.parkRendererInHost(f.graph, host); f.game.parkRendererInHost(f.graph, host);
  assert.equal(renderer.worlds, 1, 'an already parked world in the same app is reused');
  assert.equal(renderer.hosted.parked, true);
});

// Spark-D 3bbc8f77: webcam setup leaves its measured owner running on Home and
// Preview until Start restores it for Play. That owner drew nothing, yet it made
// parking a no-op, so song 1 still built and linked a fresh hosted world.
test('the measured Home webcam owner does not stop Home/Preview warming the hosted world (51lp1)', { timeout: 15000 }, async t => {
  const f = await memoryConsumer(t), controller = new AbortController();
  t.after(() => controller.abort());
  const host = { app: { name: 'menu' }, camera: { camera: {} }, parent: {} };
  const renderer = hostedRendererModel({ name: 'element canvas' });
  f.graph.renderer = renderer;
  f.game.bodyCalibration = { source: 'webcam', status: 'measured', running: true, graph: f.graph };
  await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true,
    prewarmPrograms: true, programHost: host });
  const linksBeforeStart = renderer.links.length;
  renderer.attachHosted(host);
  assert.equal(renderer.worlds, 1, 'the hosted world was built and parked on Home');
  assert.equal(renderer.warmedWorld, renderer.hosted.world, 'the warmed world is the one Start shows');
  assert.equal(renderer.links.length, linksBeforeStart, 'Start unparks; nothing links during song 1');
  // Calibration that does use the host stays protected: XR and a paused run's owner.
  for (const calibration of [{ source: 'xr', running: true }, { source: 'webcam', running: true, pausedOwner: {} }]) {
    const busy = hostedRendererModel({ name: 'element canvas' });
    f.graph.renderer = busy; f.game.bodyCalibration = calibration;
    f.game.parkRendererInHost(f.graph, host);
    assert.equal(busy.worlds, 0, JSON.stringify(calibration));
  }
  f.game.bodyCalibration = null;
});

test('a refused hosted park still joins the own-canvas program warm before publication (cj4my)', { timeout: 15000 }, async t => {
  const f = await memoryConsumer(t), controller = new AbortController();
  t.after(() => controller.abort());
  const host = { app: { name: 'menu' }, camera: { camera: {} }, parent: {} };
  const renderer = hostedRendererModel({ name: 'element canvas' });
  renderer.prepareGameplayPrograms = async () => false;
  f.graph.renderer = renderer;
  f.game.bodyCalibration = { source: 'xr', running: true, graph: f.graph };
  await assert.rejects(f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true,
    prewarmPrograms: true, programHost: host }), /Gameplay programs could not be prepared/,
    'without a parked world the own-canvas warm is joined, so its failure refuses publication');
  assert.equal(renderer.worlds, 0, 'XR calibration refused the park');
  f.game.bodyCalibration = null;
});

for (const outcome of ['false', 'abort']) test(`Preview program warmup ${outcome} refuses publication and releases prepared family`, { timeout: 3000 }, async t => {
  const f = await memoryConsumer(t), controller = new AbortController(), warm = deferred(), entered = deferred();
  t.after(() => controller.abort());
  const previous = f.game.memorySongFamilies.get(f.selection.collectionId), released = f.releases.length;
  f.graph.renderer = { prepareGameplayPrograms() { entered.resolve(); return warm.promise; } };
  const work = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true, prewarmAudio: true, prewarmPrograms: true });
  await entered.promise;
  if (outcome === 'abort') controller.abort(); else warm.resolve(false);
  await assert.rejects(work);
  assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), previous);
  assert.equal(f.caches.length, 0);
  if (outcome === 'false') assert.equal(f.releases.length, released + 1);
});

test('Mixed lookahead cannot displace native audio or publish a family before promotion', { timeout: 15000 }, async t => {
  const f = await memoryConsumer(t), audio = await controlledMemoryAudio(t, f);
  const run = {}, second = {}, third = {}, staged = deferred();
  const next = createNextSongPreparation(async (map, _via, options) => {
    const waitForTurn = options.waitForTurn;
    return f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, {
      ...options, deferRefresh: true, prewarmAudio: true,
      waitForTurn: waitForTurn && (() => { staged.resolve(); return waitForTurn(); })
    });
  });
  t.after(() => next.clear());
  next.start(run, second, 'daily', third);
  await staged.promise;
  const owner = f.game.preparedAudioFamily;
  assert.ok(owner?.audioToken);
  assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), owner);
  assert.equal(audio.decoded.length, 2);
  await next.take(run, second, 'daily');
  assert.equal(f.game.preparedAudioFamily, owner);
  next.start(run, third, 'daily');
  await next.take(run, third, 'daily');
  assert.notEqual(f.game.preparedAudioFamily, owner);
  assert.equal(audio.decoded.length, 3);
});

test('Preview native decode overlaps pending full normal family; Workout joins inflight preparation and consumes once', { timeout: 3000 }, async t => {
  const f = await memoryConsumer(t), decodeGate = deferred(), fullFamily = deferred(), entered = deferred();
  const a = await controlledMemoryAudio(t, f, decodeGate), prepare = f.graph.content.preparePackageFamily;
  t.after(() => { decodeGate.resolve(); fullFamily.resolve(); });
  let validated = false;
  f.graph.content.preparePackageFamily = async (...args) => { entered.resolve(); await fullFamily.promise; const handle = await prepare(...args); validated = true; return handle; };
  const run = {}, map = {}; let prepares = 0, consumes = 0;
  const next = createNextSongPreparation(async (_map, _via, options) => {
    prepares++;
    return f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { ...options, deferRefresh: true, prewarmAudio: true });
  }, async (selection, options) => { consumes++; await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: selection, signal: options.signal }); });
  t.after(() => next.clear());
  next.start(run, map, 'daily');
  await entered.promise; await a.decoding.promise;
  assert.equal(validated, false, 'native decode starts before complete chart/family validation');
  assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), f.family, 'no incoming publication while validation is pending');
  assert.deepEqual(a.decoded[1], [...f.song]); a.unchanged();
  let taken = false;
  const taking = next.take(run, map, 'daily').then(value => { taken = true; return value; });
  await tick(); assert.equal(taken, false); assert.equal(prepares, 1); assert.equal(consumes, 0); a.unchanged();
  fullFamily.resolve(); await tick();
  assert.equal(taken, false, 'full Content completion alone cannot publish/consume an unfinished native preparation');
  a.unchanged(); decodeGate.resolve();
  const selection = await taking, family = f.game.memorySongFamilies.get(selection.collectionId);
  assert.ok(family.audioToken); assert.equal(prepares, 1); assert.equal(consumes, 1);
  assert.equal(f.preparations.length, 2, 'one new normal validation for the incoming family');
  assert.equal(a.decoded.length, 2, 'outgoing plus exactly one final-song decode');
  assert.equal(a.audio.getStatus().state, 'playing', 'Preview/take does not stop the outgoing transport');
  await a.audio.stop(); // Only normal Workout activation retires the outgoing transport.
  await f.select();
  assert.equal(f.game.activeMemorySongFamily, family); assert.equal(family.audioToken, null);
  assert.equal(a.decoded.length, 2, 'Workout consumes the owned native token without another decode');
  assert.equal(f.preparations.length, 2, 'Workout consumes the normal family handle without another validation');
  assert.equal(a.audio.getSource().id, `${selection.packageId}:audio`); assert.equal(f.caches.length, 0);
  assert.equal(a.prepared.length, 1); assert.equal(a.consumed.length, 1);
  assert.equal(a.prepared[0].id, a.consumed[0].id);
  assert.equal(a.prepared[0].label, a.consumed[0].label, 'Preview and normal validated Workout retain the same source label');
  assert.equal(a.consumed[0].label, f.bundle.packages[0].package.song.name ?? 'AeroBeat song');
  assert.deepEqual(a.prepared[0].expectedHash, a.consumed[0].expectedHash);
  assert.equal(a.prepared[0].expectedHash.value, f.bundle.audioManifest.verify.sha256);
  assert.equal(a.consumed[0].arrayBuffer, undefined, 'the verified song file is not copied, hashed or compared again');
  assert.equal(a.audio.getStatus().durationSeconds, 240, 'ordinary native clock minimum is applied only at consume');
  await f.game.loadSelectedAudio();
  assert.equal(a.decoded.length, 2, 'normal ready-source reuse survives a second selection without replaying a token');
});

test('Preview native invalid audio refuses malformed/missing/wrong manifest SHA, corrupt bytes and bad identity before decode', { timeout: 5000 }, async t => {
  const f = await memoryConsumer(t), a = await controlledMemoryAudio(t, f);
  const defects = {
    'missing manifest SHA': bundle => { delete bundle.audioManifest.verify.sha256; },
    'malformed manifest SHA': bundle => { bundle.audioManifest.verify.sha256 = 'not-a-sha'; },
    'empty manifest SHA': bundle => { bundle.audioManifest.verify.sha256 = ''; },
    'wrong manifest SHA': bundle => { bundle.audioManifest.verify.sha256 = '0'.repeat(64); },
    'empty native label': bundle => { bundle.packages[0].package.song.name = ''; },
    'empty package identity': bundle => { bundle.packages[0].packageId = bundle.packages[0].package.packageId = ''; },
    'corrupted audio bytes': () => {}
  };
  for (const [label, mutate] of Object.entries(defects)) {
    const bundle = structuredClone(f.bundle), bytes = f.song.slice(); mutate(bundle);
    if (label === 'corrupted audio bytes') bytes[bytes.length - 1] ^= 1;
    const before = structuredClone(bundle);
    await assert.rejects(f.game.prepareConvertedSong(bundle, bytes, f.family.source, { deferRefresh: true, prewarmAudio: true }), undefined, label);
    await tick();
    assert.equal(a.decoded.length, 1, `${label}: ZERO incoming native decodes`);
    assert.equal(f.game.preparedAudioFamily ?? null, null, `${label}: failed native preparation clears its owned slot`);
    assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), f.family);
    assert.deepEqual(bundle, before, `${label}: no repair`); a.unchanged();
  }
});

test('Preview native valid audio may decode while invalid chart/family is pending but never activates or publishes', { timeout: 3000 }, async t => {
  const f = await memoryConsumer(t), a = await controlledMemoryAudio(t, f), gate = deferred(), entered = deferred();
  t.after(() => gate.resolve());
  const prepare = f.graph.content.preparePackageFamily;
  f.graph.content.preparePackageFamily = async (...args) => { entered.resolve(); await gate.promise; return prepare(...args); };
  const bundle = structuredClone(f.bundle); bundle.packages[1].package.song.name = 'invalid chart-family hash';
  const work = f.game.prepareConvertedSong(bundle, f.song, f.family.source, { deferRefresh: true, prewarmAudio: true });
  const refused = assert.rejects(work);
  await entered.promise; await a.decoding.promise; await tick();
  assert.equal(a.decoded.length, 2); a.unchanged();
  gate.resolve(); await refused;
  assert.equal(f.game.preparedAudioFamily, null);
  assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), f.family);
  assert.equal(f.releases.length, 0, 'normal SDK rejects before issuing a usable family handle');
  a.unchanged();
});

for (const invalidation of ['cancel', 'stale', 'newer-owner']) test(`Preview native full-family pending ${invalidation} releases opaque handle without clearing a newer slot`, { timeout: invalidation === 'newer-owner' ? 15000 : 3000 }, async t => {
  const f = await memoryConsumer(t), a = await controlledMemoryAudio(t, f), controller = new AbortController(), gate = deferred(), entered = deferred();
  t.after(() => gate.resolve());
  const prepare = f.graph.content.preparePackageFamily; let oldHandle, calls = 0;
  f.graph.content.preparePackageFamily = async (...args) => {
    const handle = await prepare(...args);
    if (++calls === 1) { oldHandle = handle; entered.resolve(); await gate.promise; }
    return handle;
  };
  const work = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true, prewarmAudio: true });
  const refused = assert.rejects(work, { name: 'AbortError' });
  await entered.promise; await a.decoding.promise; await tick(); a.unchanged();
  assert.deepEqual(Object.keys(oldHandle), [], 'real Content handle remains opaque');
  const oldFamily = f.game.preparedAudioFamily;
  let newer;
  if (invalidation === 'newer-owner') {
    const selection = await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { deferRefresh: true, prewarmAudio: true });
    newer = f.game.memorySongFamilies.get(selection.collectionId);
    assert.notEqual(newer, oldFamily); assert.ok(newer.audioToken);
  }
  if (invalidation === 'stale') f.game.connectedGeneration++; else controller.abort();
  gate.resolve(); await refused; await tick();
  assert.equal(oldFamily.contentHandle, null); assert.equal(oldFamily.audioToken, null);
  assert.ok(f.releases.includes(oldHandle), 'late normal SDK handle is released through its existing release API');
  assert.equal(f.game.preparedAudioFamily, newer ?? null);
  assert.notEqual(f.game.memorySongFamilies.get(f.selection.collectionId), oldFamily);
  assert.equal(f.caches.length, 0); assert.ok(!f.events.includes('configure'));
  await assert.rejects(f.graph.content.loadPreparedPackage(oldHandle, f.selection.packageId, {}), { code: invalidation === 'stale' ? 'prepared_family_invalid' : 'operation_aborted' });
  if (newer) {
    await a.audio.stop(); await f.select();
    assert.equal(f.game.activeMemorySongFamily, newer);
    assert.equal(a.decoded.length, 3, 'newer native token survives old rejection and consumes without another decode');
  } else {
    assert.equal(a.decoded.length, 2);
    assert.equal(a.audio.getStatus().state, 'playing', 'cancellation/staleness does not stop outgoing audio');
  }
});

for (const phase of ['pending', 'ready', 'newer-owner']) test(`Preview native preparation cancellation ${phase} releases only its own opaque family/slot`, async t => {
  const f = await memoryConsumer(t), controller = new AbortController(), entered = deferred(), gate = deferred(), contentReady = deferred();
  const prepareContent = f.graph.content.preparePackageFamily;
  f.graph.content.preparePackageFamily = async (...args) => { const handle = await prepareContent(...args); contentReady.resolve(); return handle; };
  let clears = 0;
  const token = Object.freeze({});
  f.graph.audio = { [Symbol.for('aerobeat.web-audio.internal-next-source')]: {
    async prepare(_source, options) { entered.resolve(); await gate.promise; options.signal.throwIfAborted(); return token; },
    clear() { clears++; }, consume() { assert.fail('cancelled Preview must not activate audio'); }
  }, load() { assert.fail('Preview must never load active audio'); } };
  const pending = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true, prewarmAudio: true });
  const reason = new DOMException('Preview left', 'AbortError');
  const rejected = phase === 'pending' ? assert.rejects(pending, error => error === reason) : null;
  await entered.promise;
  // This existing case isolates native-pending cancellation AFTER full Content;
  // cancellation during concurrent Content is covered separately above.
  await contentReady.promise; await tick();
  const family = f.game.preparedAudioFamily;
  if (phase !== 'pending') { gate.resolve(); await pending; }
  const before = f.releases.length;
  const newer = { graph: f.graph, audioToken: Object.freeze({}) };
  if (phase === 'newer-owner') f.game.preparedAudioFamily = newer;
  controller.abort(reason);
  if (rejected) await rejected;
  gate.resolve(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(family.contentHandle, null); assert.equal(f.releases.length, before + 1);
  assert.equal(clears, phase === 'newer-owner' ? 0 : 1, 'old Preview cleanup cannot clear a newer N+1 owner');
  assert.equal(f.game.preparedAudioFamily, phase === 'newer-owner' ? newer : null);
  assert.notEqual(f.game.memorySongFamilies.get(family.collectionId), family);
  assert.equal(f.caches.length, 0); assert.ok(!f.events.includes('configure'));
});

test('Root final v1 derives the shared asset SHA from declared manifest without top-level audioContentHash', async t => {
  const f = await memoryConsumer(t);
  assert.equal(Object.hasOwn(f.bundle, 'audioContentHash'), false, 'existing v1 contract has no such field');
  const declaredHash = `sha256:${f.bundle.audioManifest.verify.sha256}`, wrappers = f.preparations[0];
  assert.equal(f.preparations.length, 1);
  for (let i = 0; i < wrappers.length; i++) {
    assert.equal(wrappers[i].assets[0], wrappers[0].assets[0]);
    assert.equal(wrappers[i].assets[0].hash, declaredHash);
    assert.equal(wrappers[i].package.song.audio.contentHash, declaredHash);
    assert.equal(wrappers[i].packageHash, f.bundle.packages[i].packageHash);
  }
  assert.deepEqual(f.bundle, f.originalBundle);
  await f.select();
  assert.equal(f.graph.content.getSnapshot().packageId, f.selection.packageId);
});

test('Root final converted envelope retains nonempty flat songFilename guard before SDK intake', async t => {
  const f = await memoryConsumer(t), preparations = f.preparations.length;
  for (const songFilename of [undefined, null, 42, '', 'nested/song.ogg', 'nested\\\\song.ogg', '/song.ogg']) {
    const bundle = structuredClone(f.bundle); bundle.songFilename = songFilename;
    const before = structuredClone(bundle);
    await assert.rejects(f.game.prepareConvertedSong(bundle, f.song, f.family.source, { deferRefresh: true }), /Invalid bundle songFilename/);
    assert.equal(f.preparations.length, preparations, 'bundle-specific flat-name guard cannot be replaced by general SDK asset paths');
    assert.deepEqual(bundle, before);
    assert.equal(f.game.memorySongFamilies.size, 1);
  }
});

for (const version of [null, 4]) test(`Root final intake accepts a valid nonempty ${version ? 2 : 1}-package family without an exact-five gate`, async t => {
  const difficulties = version ? ['Easy', 'Hard'] : ['Expert'];
  const f = await memoryConsumer(t, version, difficulties);
  assert.equal(f.preparations.length, 1);
  assert.equal(f.family.entries.length, difficulties.length);
  assert.deepEqual(Array.from(f.family.collection.difficulties, row => row.difficultyId), difficulties);
  assert.deepEqual(f.bundle, f.originalBundle);
  await f.select();
  assert.equal(f.graph.content.getSnapshot().packageId, f.selection.packageId);
});

test('Root final intake retains normal SDK audio_declaration_missing without repairing the package', async t => {
  const f = await memoryConsumer(t), bundle = structuredClone(f.bundle);
  delete bundle.packages[0].package.song.audio;
  const validation = await validateAuthoredPackage(bundle.packages[0].package);
  assert.equal(validation.valid, true, 'producer fixture is canonically valid but lacks the required final audio binding');
  bundle.packages[0].packageHash = validation.packageHash;
  const before = structuredClone(bundle), preparations = f.preparations.length;
  await assert.rejects(f.game.prepareConvertedSong(bundle, f.song, f.family.source, { deferRefresh: true }), { code: 'audio_declaration_missing' });
  assert.equal(f.preparations.length, preparations + 1, 'normal SDK owns audio declaration validation');
  assert.deepEqual(bundle, before, 'neither package audio nor its declared hash is repaired');
  assert.equal(f.game.memorySongFamilies.size, 1);
  assert.equal(f.caches.length, 0);
});

for (const version of [3, 4]) test(`Root final v${version} preserves whole immutable family/sidecar and normal future cache identity`, async t => {
  const f = await memoryConsumer(t, version);
  assert.deepEqual(f.bundle, f.originalBundle, 'no audio/hash/annotation repair or mutation');
  assert.equal(f.preparations.length, 1, 'one normal SDK family preparation');
  const wrappers = f.preparations[0];
  for (let i = 0; i < wrappers.length; i++) {
    assert.equal(wrappers[i].package, f.bundle.packages[i].package);
    assert.equal(wrappers[i].packageHash, f.bundle.packages[i].packageHash);
    assert.equal(wrappers[i].assets[0], wrappers[0].assets[0]);
    assert.equal(wrappers[i].assets[0].bytes, f.song);
    assert.equal(wrappers[i].musicalVariants, f.bundle.musicalVariants);
  }
  const cached = await collectionBatch(await exportConvertedPackages({ bundle: f.bundle, song: f.song }), f.family.source, { schemaVersion: 9 });
  assert.equal(f.selection.collectionId, cached.collection.collectionId, 'same normal source+validated-package-hash collection identity');
  assert.deepEqual(Array.from(f.family.collection.difficulties, row => row.packageId), f.bundle.packages.map(row => row.packageId));
  await f.select();
  assert.deepEqual(JSON.parse(JSON.stringify(f.graph.content.getMusicalVariants())), f.bundle.musicalVariants, 'actual SDK receiving boundary');
  assert.equal(f.caches.length, 0, 'no cache/export/IDB path is a Start prerequisite');
});

test('Root final intake rejects legacy/missing bindings and normal SDK tampering without repair or publication', async t => {
  const f = await memoryConsumer(t, 4), current = f.game.memorySongFamilies.get(f.selection.collectionId);
  const defects = {
    'legacy original': bundle => { bundle.audioManifest.source.serverDelivered = false; },
    'legacy edits': bundle => { bundle.audioManifest.edits.leadSeconds = 0.15; },
    'missing audio binding': bundle => { delete bundle.packages[1].package.song.audio; },
    'wrong audio binding': bundle => { bundle.packages[1].package.song.audio.contentHash = `sha256:${'0'.repeat(64)}`; },
    'wrong DTO identity': bundle => { bundle.packages[1].packageId = 'not-the-server-package'; },
    'tampered package': bundle => { bundle.packages[1].package.song.name = 'tampered'; },
    'missing package hash': bundle => { delete bundle.packages[1].packageHash; },
    'empty package hash': bundle => { bundle.packages[1].packageHash = ''; },
    'wrong package hash': bundle => { bundle.packages[1].packageHash = `sha256:${'0'.repeat(64)}`; },
    'stale sidecar binding': bundle => { bundle.musicalVariants.chartBindings[1].packageHash = `sha256:${'0'.repeat(64)}`; },
    'malformed sidecar': bundle => { bundle.musicalVariants.extra = true; },
    'foreign sidecar binding': bundle => { bundle.musicalVariants.chartBindings[0].packageId = 'foreign-server-package'; bundle.musicalVariants.chartBindings.sort((a, b) => a.packageId.localeCompare(b.packageId)); },
    'duplicate sidecar binding': bundle => { bundle.musicalVariants.chartBindings[1] = structuredClone(bundle.musicalVariants.chartBindings[0]); },
    'extra sidecar binding': bundle => { bundle.musicalVariants.chartBindings.push({ ...bundle.musicalVariants.chartBindings[0], packageId: 'foreign-server-package' }); bundle.musicalVariants.chartBindings.sort((a, b) => a.packageId.localeCompare(b.packageId)); },
    'duplicate package': bundle => { bundle.packages[1] = structuredClone(bundle.packages[0]); }
  };
  for (const [label, mutate] of Object.entries(defects)) {
    const bundle = structuredClone(f.bundle); mutate(bundle); const before = structuredClone(bundle), preparations = f.preparations.length;
    await assert.rejects(f.game.prepareConvertedSong(bundle, f.song, f.family.source, { deferRefresh: true }), undefined, label);
    if (['wrong DTO identity', 'missing package hash', 'empty package hash', 'foreign sidecar binding', 'duplicate sidecar binding', 'extra sidecar binding', 'duplicate package'].includes(label)) assert.equal(f.preparations.length, preparations, `${label}: cheap bundle guard before SDK`);
    assert.deepEqual(bundle, before, `${label}: no repair/mutation`);
    assert.equal(f.game.memorySongFamilies.size, 1, `${label}: no partial family publication`);
    assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), current);
  }
  const damaged = f.song.slice(); damaged[damaged.length - 1] ^= 1;
  await assert.rejects(f.game.prepareConvertedSong(f.bundle, damaged, f.family.source, { deferRefresh: true }));
  for (const accessor of [false, true]) {
    const bundle = structuredClone(f.bundle);
    Object.defineProperty(bundle, 'musicalVariants', accessor
      ? { enumerable: true, get() { assert.fail('sidecar accessor must not execute'); } }
      : { enumerable: false, value: bundle.musicalVariants });
    await assert.rejects(f.game.prepareConvertedSong(bundle, f.song, f.family.source, { deferRefresh: true }), /own data field/);
  }
  assert.equal(f.caches.length, 0);
});

test('Root final intake cancels an unresolved checkpoint before normal SDK capture without publishing', async t => {
  const f = await memoryConsumer(t), entered = deferred(), controller = new AbortController(), reason = new Error('final intake cancelled');
  const pending = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true,
    checkpoint: () => { entered.resolve(); return new Promise(() => {}); } });
  await entered.promise; controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  assert.equal(f.preparations.length, 1, 'cancelled incoming family never reaches SDK capture');
  assert.equal(f.game.memorySongFamilies.size, 1);
  assert.equal(f.song.byteLength, 128, 'caller audio never detached');
});

test('Root final intake cancels while it pauses between Audio and Content', async t => {
  const f = await memoryConsumer(t), entered = deferred(), controller = new AbortController(), reason = new Error('cancelled in the second pause');
  let pauses = 0, prepared = 0;
  f.graph.audio = { ...f.graph.audio, [Symbol.for('aerobeat.web-audio.internal-next-source')]: { prepare: async () => { prepared++; return {}; }, consume() {}, clear() {} } };
  const pending = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true, prewarmAudio: true,
    checkpoint: () => { if (++pauses < 2) return Promise.resolve(); entered.resolve(); return new Promise(() => {}); } });
  await Promise.race([entered.promise, pending]); controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  assert.equal(prepared, 1, 'Audio had started');
  assert.equal(f.preparations.length, 1, 'cancelled incoming family never reaches SDK capture');
  assert.equal(f.game.memorySongFamilies.size, 1);
});

test('Root final intake rejects a replaced graph after checkpoint before SDK validation or publication', async t => {
  const f = await memoryConsumer(t), entered = deferred(), late = deferred();
  const pending = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { deferRefresh: true,
    checkpoint: () => { entered.resolve(); return late.promise; } });
  await entered.promise; f.game.connectedGeneration++; late.resolve();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(f.preparations.length, 1, 'stale graph never starts another SDK capture');
  assert.equal(f.game.memorySongFamilies.size, 1);
  assert.equal(f.releases.length, 0, 'existing family ownership unchanged');
});

test('Root memory refresh/select runs public native content/audio/provenance/configure without authoring handles', async t => {
  const f = await memoryConsumer(t);
  await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: f.selection });
  assert.equal(f.family.published, true);
  assert.equal(f.game.libraryView.collections[0].collectionId, f.selection.collectionId);
  assert.ok(f.game.libraryView.collections[0].difficulties.every(entry => !Object.hasOwn(entry, 'packageKey')));
  await f.select();
  assert.equal(f.graph.content.getSnapshot().state, 'ready');
  assert.equal(f.graph.content.getSnapshot().packageId, f.selection.packageId);
  assert.equal(f.game.activeMemorySongFamily, f.family);
  assert.equal(f.contentSignals[0], f.family.signal);
  assert.equal(f.loads[0].options.signal, f.family.signal);
  assert.equal(f.loads[0].source.id, `${f.selection.packageId}:audio`);
  assert.deepEqual(new Uint8Array(f.loads[0].source.arrayBuffer), f.song);
  assert.ok(f.events.includes('provenance')); assert.ok(f.events.includes('configure'));
  assert.equal(f.caches.length, 0, 'selection is not Start');
  f.game.lastGameplayRulesetId = gameplaySelection.gameplayRulesetIds.boxingCollider;
  await f.select(f.family.entries[1].packageId);
  assert.equal(f.graph.content.getSnapshot().selectedVariant.mode, 'boxing');
  assert.ok(f.events.some(event => event[0] === 'variant'), 'retained native Boxing selection goes through selectVariant');
});

test('consumed exact run/map prefetch binds foreground cancellation through public content and native audio before configure', async t => {
  const f = await memoryConsumer(t), run = {}, map = {}, foreground = new AbortController();
  let prefetchSignal;
  const next = createNextSongPreparation(async (receivedMap, via, options, receivedRun) => {
    assert.equal(receivedMap, map); assert.equal(receivedRun, run); assert.equal(via, 'daily');
    prefetchSignal = options.signal;
    return f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: options.signal, deferRefresh: true });
  }, (selection, options) => f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: selection, signal: options.signal }));
  next.start(run, map, 'daily');
  const wanted = await next.take(run, map, 'daily', { signal: foreground.signal });
  const family = f.game.memorySongFamilies.get(wanted.collectionId), oldSignal = family.signal;
  f.game.bindMemorySongPreparation({ ...wanted, packageId: 'another-map-package' }, new AbortController().signal);
  assert.equal(family.signal, oldSignal, 'a different package must not bind this family');
  f.game.bindMemorySongPreparation({ ...wanted, collectionId: 'another-collection' }, new AbortController().signal);
  assert.equal(family.signal, oldSignal);
  f.game.bindMemorySongPreparation(wanted, foreground.signal);
  assert.notEqual(family.signal, oldSignal);
  const entered = deferred(), release = deferred(); let audioSignal;
  f.graph.audio.load = async (_source, options) => { audioSignal = options.signal; entered.resolve(); await release.promise; options.signal.throwIfAborted(); };
  f.events.length = 0;
  const selecting = f.select(); await entered.promise;
  assert.equal(f.contentSignals[0], family.signal); assert.equal(audioSignal, family.signal);
  const reason = new DOMException('native map preparation deadline', 'AbortError'); foreground.abort(reason);
  assert.equal(prefetchSignal.aborted, false, 'take already removed its foreground listener: Root binding is essential');
  assert.equal(family.signal.aborted, true); assert.equal(audioSignal.reason, reason);
  release.resolve(); await assert.rejects(selecting, error => error === reason);
  assert.ok(!f.events.includes('configure'), 'aborted decode cannot configure gameplay');
  assert.equal(f.caches.length, 0);
});

test('both native hosted Start paths bind memory deadline before requesting library selection', () => {
  const root = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  for (const [start, end] of [['  async playInVr(', '  async settlePlayableSelection('], ['  async playInHosted(host,', '  /** The PlayCanvas module']]) {
    const body = root.slice(root.indexOf(start), root.indexOf(end, root.indexOf(start)));
    const binding = body.indexOf('this.bindMemorySongPreparation?.(wanted, signal)');
    const selecting = body.indexOf('this.requestLibrarySelection(');
    assert.ok(binding >= 0 && selecting > binding, `${start}: bind exact native preparation before selection`);
  }
});

test('Root preparation retains only the active memory family and one incoming family', async t => {
  const f = await memoryConsumer(t); await f.select();
  for (const suffix of ['second', 'third']) {
    const bundle = structuredClone(f.bundle);
    for (const entry of bundle.packages) {
      entry.packageId = entry.package.packageId += `-${suffix}`;
      entry.packageHash = (await validateAuthoredPackage(entry.package)).packageHash;
    }
    await f.game.prepareConvertedSong(bundle, f.song, { sourceProvider: 'beatsaver', sourceId: suffix, songName: suffix }, { deferRefresh: true });
    assert.equal(f.game.memorySongFamilies.size, 2);
    assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), f.family);
  }
  assert.ok(![...f.game.memorySongFamilies.values()].some(family => family.source.sourceId === 'second'));
});

test('Root generic library refresh retains published memory family and current selection', async t => {
  const f = await memoryConsumer(t);
  await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: f.selection });
  await f.select();
  f.graph.authoring = { ...f.originalAuthoring, async listPackages() { return []; }, async listCollections() { return []; } };
  await f.game.refreshLibrary();
  assert.equal(f.game.libraryView.selectedCollectionId, f.selection.collectionId);
  assert.equal(f.game.libraryView.selectedPackageId, f.selection.packageId);
  assert.equal(f.game.libraryView.collections.length, 1);
  assert.equal(f.game.memorySongFamilies.get(f.selection.collectionId), f.family);
  assert.equal(f.loads.length, 1, 'refresh must not reload current audio');
});

test('Root memory selection requires the actual SDK handle and never trusts sourceId or wrapper hashes', async t => {
  const f = await memoryConsumer(t);
  const handle = f.family.contentHandle;
  assert.deepEqual(Object.keys(handle), []);
  f.family.contentHandle = Object.freeze({});
  await assert.rejects(f.select(), { code: 'prepared_family_invalid' });
  assert.equal(f.loads.length, 0);
  f.family.contentHandle = handle;
  f.game.contentLoadOptions = () => ({ hostTheme: null, hostBackground: null });
  await f.select();
  f.graph.content.setPlaybackState({ state: 'running', positionMs: 20 });
  await f.select(f.family.entries[1].packageId);
  assert.equal(f.preparations.length, 1);
  assert.equal(f.preparedLoads.at(-1).handle, handle);
  assert.equal(f.preparedLoads.at(-1).options.hostTheme, null);
  assert.equal(f.preparedLoads.at(-1).options.hostBackground, null);
  assert.equal(f.graph.content.getSnapshot().playback.positionMs, 0);
});

test('Root releases evicted SDK families but not the playing or pending-selection owner', async t => {
  const f = await memoryConsumer(t); await f.select();
  const active = f.family.contentHandle;
  const prepare = async suffix => {
    const bundle = structuredClone(f.bundle);
    for (const entry of bundle.packages) {
      entry.packageId = entry.package.packageId += `-${suffix}`;
      entry.packageHash = (await validateAuthoredPackage(entry.package)).packageHash;
    }
    return f.game.prepareConvertedSong(bundle, f.song, { ...f.family.source, sourceId: suffix }, { deferRefresh: true });
  };
  const first = await prepare('incoming-one'), family = f.game.memorySongFamilies.get(first.collectionId), incoming = family.contentHandle;
  f.game.pendingMemorySongFamily = family;
  await prepare('incoming-two');
  assert.equal(f.game.memorySongFamilies.size, 2);
  assert.equal(f.releases.includes(active), false);
  assert.equal(f.releases.includes(incoming), false, 'in-flight selection still owns the handle even if removed from the map');
  f.game.pendingMemorySongFamily = null;
  f.game.releaseMemorySongFamily(family);
  assert.equal(f.releases.includes(incoming), true);
  await assert.rejects(f.graph.content.loadPreparedPackage(incoming, family.packageId, {}), { code: 'prepared_family_invalid' });
  assert.equal(f.graph.content.getSnapshot().packageId, f.selection.packageId);
});

test('Root abort after genuine SDK preparation releases the late handle without publishing a family', async t => {
  const f = await memoryConsumer(t), entered = deferred(), late = deferred(), controller = new AbortController();
  const prepare = f.graph.content.preparePackageFamily;
  f.graph.content.preparePackageFamily = async (...args) => {
    const handle = await prepare(...args); entered.resolve(handle); await late.promise; return handle;
  };
  const pending = f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true });
  const rejected = assert.rejects(pending, { name: 'AbortError' });
  const handle = await entered.promise;
  controller.abort(); late.resolve(); await rejected;
  assert.equal(f.game.memorySongFamilies.size, 1);
  assert.equal(f.game.memorySongFamilies.get(f.family.collectionId), f.family);
  assert.equal(f.releases.includes(handle), true);
  assert.equal(f.preparedLoads.length, 0);
});

test('actual Root teardown releases cache-deleted active and mapped SDK family handles', async t => {
  const f = await memoryConsumer(t);
  await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: f.selection }); await f.select();
  const active = f.family.contentHandle;
  f.game.memorySongFamilies.delete(f.family.collectionId);
  f.game.releaseMemorySongFamily(f.family);
  assert.equal(f.releases.length, 0, 'map/cache deletion cannot release the active handle');
  await f.game.prepareAdaptiveSong(f.owner, 'xr');
  assert.equal(f.siblingInputs[0], active, 'active handle remains usable after map deletion');
  f.game.rootXrGate = { releaseAll() {} }; f.game.cancelBodyTracking = async () => {};
  f.game.lifecycle = 'disconnected';
  f.game.teardown('destroyed');
  assert.equal(f.releases.filter(value => value === active).length, 1);
  assert.equal(f.game.activeMemorySongFamily, null);
  assert.equal(f.family.contentHandle, null);
  await assert.rejects(f.graph.content.loadPreparedPackage(active, f.selection.packageId, {}), { code: 'prepared_family_invalid' });
});

test('Root adaptive memory siblings use actual public SDK without authoring/IDB', async t => {
  const f = await memoryConsumer(t);
  await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: f.selection }); await f.select();
  const plan = await f.game.prepareAdaptiveSong(f.owner, 'xr');
  assert.ok(plan, f.game.adaptiveNote);
  assert.equal(f.siblingInputs.length, 1);
  assert.equal(f.siblingInputs[0], f.family.contentHandle);
  assert.equal(f.preparations.length, 1);
  assert.equal(f.preparations[0].length, 5);
  assert.deepEqual(f.preparations[0].map(wrapper => wrapper.package.packageId), f.family.entries.map(entry => entry.packageId));
  assert.equal(f.family.song, f.song, 'final audio is neither transferred out nor recopied through an authoring worker');
  assert.ok(f.preparations[0].every(wrapper => wrapper.assets[0] === f.preparations[0][0].assets[0]), 'all wrappers share one immutable-final asset descriptor');
  assert.ok(f.preparations[0].every(wrapper => wrapper.assets[0].bytes === f.song), 'all native siblings share the one final audio view');
  for (let i = 0; i < f.bundle.packages.length; i++) {
    assert.equal(f.preparations[0][i].package, f.bundle.packages[i].package, 'same untouched server package');
    assert.equal(f.preparations[0][i].packageHash, f.bundle.packages[i].packageHash, 'no package hash repair/rebinding');
  }
  await f.game.prepareAdaptiveSong(f.owner, 'xr');
  assert.equal(f.preparations.length, 1, 'repeat sibling holding must not prepare again');
  assert.ok(f.graph.content.getSnapshot().siblingCharts);
});

for (const excluded of ['calibrating', 'countdown', 'visual_test', 'wrong-package', 'wrong-collection', 'aborted', 'stale-owner']) test(`native memory cache refuses ${excluded}`, async t => {
  const f = await memoryConsumer(t); await f.select(); f.game.sessionStartRequested = true;
  const session = { purpose: 'play', state: 'playing', packageId: f.selection.packageId, timelinePositionMs: 0 };
  f.graph.gameplay = { getSnapshot: () => ({ session, judgedEventIds: [], activeEventIds: [] }) };
  delete f.game.syncContentPlayback; // Run the real Root playback notification/cache hook.
  if (excluded === 'calibrating' || excluded === 'countdown') session.state = excluded;
  if (excluded === 'visual_test') session.purpose = 'visual_test';
  if (excluded === 'wrong-package') session.packageId = 'wrong';
  if (excluded === 'wrong-collection') f.game.desiredLibrarySelection.collectionId = 'wrong';
  if (excluded === 'aborted') f.game.activeAbort.abort();
  if (excluded === 'stale-owner') f.game.connectedGeneration++;
  assert.equal(f.game.syncContentPlayback(), undefined);
  await tick(); assert.equal(f.caches.length, 0); assert.equal(f.family.cacheState, 'pending');
});

for (const outcome of ['success', 'failure']) test(`actual playing caches once without gating or detaching native audio (${outcome})`, async t => {
  const f = await memoryConsumer(t);
  await f.game.refreshLibrary(1, { autoSelect: false, preparedSelection: f.selection });
  await f.select(); f.game.sessionStartRequested = true;
  const before = f.song.slice(), session = { purpose: 'play', state: 'playing', packageId: f.selection.packageId, timelinePositionMs: 0 };
  f.graph.gameplay = { getSnapshot: () => ({ session, judgedEventIds: [], activeEventIds: [] }) };
  delete f.game.syncContentPlayback;
  assert.equal(f.game.syncContentPlayback(), undefined, 'no storage promise gates playback');
  f.game.syncContentPlayback(); await tick();
  assert.equal(f.caches.length, 1); assert.equal(f.family.cacheState, 'writing');
  assert.notEqual(f.caches[0].bytes, f.song); assert.equal(f.caches[0].bytes.byteLength, 0, 'only worker copy was transferred');
  assert.deepEqual(f.song, before);
  assert.deepEqual(f.graph.content.readAsset(f.bundle.songFilename), before);
  assert.equal(f.caches[0].options.deferRefresh, true);
  if (outcome === 'success') {
    // The worker returns its validated summary with the selection, not via a host read.
    f.cacheResult.resolve({ ...f.selection, collection: {
      collectionId: f.family.collectionId, songName: f.family.collection.songName,
      packages: f.family.entries.map(entry => ({ packageId: entry.packageId,
        packageKey: `${entry.packageId}@${entry.wrapper.packageHash.slice(7, 19)}`,
        difficultyId: entry.difficultyId, difficultyLabel: entry.label }))
    } });
  } else f.cacheResult.reject(new Error('synthetic storage failure'));
  await f.family.cachePromise;
  assert.equal(f.family.cacheState, outcome === 'success' ? 'stored' : 'failed');
  assert.equal(f.game.libraryView.selectedCollectionId, f.selection.collectionId);
  assert.equal(f.game.libraryView.selectedPackageId, f.selection.packageId);
  if (outcome === 'success') {
    assert.equal(f.game.memorySongFamilies.has(f.family.collectionId), false);
    assert.ok(f.game.libraryView.collections[0].difficulties.every(entry => entry.packageKey));
  } else assert.equal(f.game.memorySongFamilies.get(f.family.collectionId), f.family);
  // Storage summaries omit scoring timelines. Finishing this play still needs the active API family.
  assert.deepEqual(hostedSongScore({ session, scorePartitions: [{ score: 100 }] },
    f.game.activeMemorySongFamily?.bundle.packages, 'camera'), { score: 150, songRankable: true, countsValid: true });
  assert.equal(f.events.filter(event => event === 'configure').length, 1, 'cache never reconfigures gameplay');
  f.game.syncContentPlayback(); await tick(); assert.equal(f.caches.length, 1);
  assert.equal(f.loads.length, 1); assert.equal(f.graph.content.getSnapshot().packageId, f.selection.packageId);
});


test('Home/Preview hosted warm never holds the prepared song; Start joins it in the background (cj4my)', { timeout: 15000 }, async t => {
  const f = await memoryConsumer(t), controller = new AbortController(), warm = deferred();
  t.after(() => { controller.abort(); warm.resolve(true); });
  const host = { app: { name: 'menu' }, camera: { camera: {} }, parent: {} };
  const renderer = hostedRendererModel({ name: 'element canvas' });
  let calls = 0;
  renderer.prepareGameplayPrograms = () => { calls++; return warm.promise; };
  f.graph.renderer = renderer;
  const selection = await f.game.prepareConvertedSong(f.bundle, f.song, f.family.source, { signal: controller.signal, deferRefresh: true,
    prewarmPrograms: true, programHost: host });
  assert.ok(selection, 'the song is ready while program links are still pending');
  assert.equal(calls, 0, '51lp1: the parked world warms its own pools; no second redraw pass runs into song 1');
  assert.equal(renderer.worlds, 1, 'on the parked hosted world Start will unpark');
});

// 51lp1 Spark-D 1087d220: with a 3 s Home/Preview dwell the parked world's pool warm
// was still linking at Start and finished 8-10 links into song 1. Hosted Start now
// joins that same warm on the initial count's "1", never before the countdown begins,
// and at most HOSTED_WARM_JOIN_MAX_MS, so a stuck warm cannot hold Start forever.
test('hosted Start joins the still-running parked-world program warm before song 1 plays (51lp1)', () => {
  const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const method = source.slice(source.indexOf('  holdCountdownForHostedWarm('), source.indexOf('  /** Clear only this family'));
  const cap = source.match(/const HOSTED_WARM_JOIN_MAX_MS = ([\d_]+);/)[1];
  const { Owner } = vm.runInNewContext(`const HOSTED_WARM_JOIN_MAX_MS = ${cap};\nclass Owner {${method}}; ({ Owner });`);
  // The frame loop treats a held count like an unfrozen audio clock: no gameplay advance.
  assert.match(source, /const hostedWarmHold = !audioFreeze && this\.holdCountdownForHostedWarm\(graph, beforeAdvance, countdown, frameNow\);\n\s+const awaitingAudioFreeze = audioFreeze \|\| hostedWarmHold;/);
  let assets = 'loading';
  const graph = { renderer: { describe: () => ({ gameplayAssets: { state: assets } }) } };
  const owner = Object.assign(new Owner(), { hostedFlat: {}, sessionGeneration: 1 });
  const session = (state = 'countdown') => ({ purpose: 'play', state });
  const count = (value, reason = 'initial_start') => ({ reason, value });
  // The countdown begins and counts 3, 2 without waiting on the warm.
  assert.equal(owner.holdCountdownForHostedWarm(graph, session('calibrating'), count(null), 0), false);
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(3), 0), false);
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(2), 1000), false);
  // "1" holds while the parked world still links, and releases when it is ready.
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 2000), true);
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 3500), true);
  assets = 'ready';
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 3600), false, 'the joined warm finished');
  assets = 'loading';
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 3700), false, 'released once per session');
  // A stuck warm costs Start at most the cap.
  owner.sessionGeneration = 2;
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 10_000), true);
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 10_000 + Number(cap.replace('_', '')) - 1), true);
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 10_000 + Number(cap.replace('_', ''))), false, 'bounded');
  // Resume counts, Visual Test and non-hosted play never wait.
  owner.sessionGeneration = 3;
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1, 'resume'), 0), false);
  assert.equal(owner.holdCountdownForHostedWarm(graph, { purpose: 'visual_test', state: 'countdown' }, count(1), 0), false);
  owner.hostedFlat = null;
  assert.equal(owner.holdCountdownForHostedWarm(graph, session(), count(1), 0), false);
});

// aerobeat-web-assembly-8h3fe: while the initial "1" is held for the parked warm,
// gameplay does not advance (no scoring), but equipment keeps following the athlete.
test('hosted warm hold refreshes equipment poses without scoring (8h3fe)', () => {
  const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const method = source.slice(source.indexOf('  refreshEquipmentWithoutScoring('), source.indexOf('  /** Clear only this family'));
  const { Owner } = vm.runInNewContext(`class Owner {${method}}; ({ Owner });`);
  // The held frame skips advance and calls the refresh; an audio freeze keeps its old path.
  assert.match(source, /const hostedWarmHold = !audioFreeze && this\.holdCountdownForHostedWarm\(graph, beforeAdvance, countdown, frameNow\);\n\s+const awaitingAudioFreeze = audioFreeze \|\| hostedWarmHold;/);
  assert.match(source, /if \(hostedWarmHold && !pausedDuringHold\) this\.refreshEquipmentWithoutScoring\(graph, beforeAdvance, xrPlay, frameNow\);\n\s+this\.adaptiveFrame\(graph\);/);
  const graph = {}, session = { purpose: 'play', state: 'countdown' }, frames = [];
  const owner = Object.assign(new Owner(), { currentEquipmentPoses: ['frozen'], xrPlayFrame: (...args) => { frames.push(args); return { input: 'unscored' }; } });
  owner.refreshEquipmentWithoutScoring(graph, session, false, 10);
  assert.deepEqual(frames, [], 'webcam: no XR frame');
  assert.equal(owner.currentEquipmentPoses, null, 'webcam: renderGameplay resolves the live pose, not the frozen override');
  owner.currentEquipmentPoses = ['frozen'];
  owner.refreshEquipmentWithoutScoring(graph, session, true, 20);
  assert.deepEqual(frames, [[graph, session, 20, null]], 'XR: grips rebuilt with no audio clock, like the transport-render path');
  assert.equal(owner.currentEquipmentPoses, null);
});

// aerobeat-web-assembly-8h3fe: the menu tick parks the hosted world for webcam/VR
// menus only; mouse input, a starting run or gameplay never park (51lp1).
test('menu tick parkMenuGameplayWorld parks only an idle webcam menu, at most every 500 ms', () => {
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const start = app.indexOf('let menuParkCheckedAt = 0;');
  const body = app.slice(start, app.indexOf('\nfunction syncPreviewPreparation(', start));
  // The real menu tick calls it.
  const tick = app.slice(app.indexOf('  const tick = () => {'), app.indexOf('preparePreviewSong(true);', app.indexOf('  const tick = () => {')));
  assert.match(tick, /parkMenuGameplayWorld\(\);/);
  let now = 1000;
  const parks = [], graph = {}, menu = { app: {}, context: { camera: {} }, rig: {} };
  const ctx = { performance: { now: () => now }, state: { mode: 'menu' }, vertical: { input: 'webcam' }, menu,
    game: { graph, isConnected: true, parkRendererInHost: (...args) => parks.push(args) } };
  const park = vm.runInNewContext(`let starting = false; ${body}; ({ park: parkMenuGameplayWorld, setStarting: value => { starting = value; } })`, ctx);
  park.park();
  assert.equal(parks.length, 1, 'webcam menu parks');
  assert.equal(parks[0][0], graph);
  const parked = parks[0][1];
  assert.ok(parked.app === menu.app && parked.camera === menu.context.camera && parked.parent === menu.rig, 'on the menu host Start unparks');
  now += 499; park.park();
  assert.equal(parks.length, 1, 'throttled to one check per 500 ms');
  const blocked = (label, apply, undo) => { now += 500; apply(); park.park(); undo(); assert.equal(parks.length, 1, label); };
  blocked('mouse menu never parks', () => { ctx.vertical.input = 'mouse'; }, () => { ctx.vertical.input = 'webcam'; });
  blocked('a starting run never parks', () => park.setStarting(true), () => park.setStarting(false));
  blocked('gameplay never parks', () => { ctx.state.mode = 'game'; }, () => { ctx.state.mode = 'menu'; });
  blocked('a disconnected game never parks', () => { ctx.game.isConnected = false; }, () => { ctx.game.isConnected = true; });
  now += 500; park.park();
  assert.equal(parks.length, 2, 'idle webcam menu parks again (a cheap no-op once parked)');
});
