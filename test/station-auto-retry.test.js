import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { loadFailReason } from '../src/integration/stations.js';

// popm9: the actual playSong catch and retryStation, with SDK/station boundaries as spies.
const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
const slice = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
const source = slice('/** popm9: automatic rejoin', 'async function stopHostedForNavigation(') + slice('async function playSong(run) {', '\n/**');

function harness(failures, error = () => Object.assign(new Error('network'), { status: undefined })) {
  const timers = [], reports = [], tunes = [], views = [];
  let takes = 0;
  const station = { id: 'st', slot: 1, date: '2026-12-31', song: 'beatsaver:af9' };
  const map = { id: 'm' }, state = { mode: 'menu', run: null };
  const run = { purpose: 'play', map, queue: [map], position: 0, songs: [], playlist: { station, maps: [map] }, xr: false, recipe: { musicalVariants: { mode: 'flow', knees: false } } };
  state.run = run;
  const ctx = {
    flatUi: {}, state, console: { error() {}, warn() {} }, DOMException, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {},
    game: { setAthleteDifficulty() {}, selectGameplayAxes: async () => {}, getWorkoutModifiersSnapshot: () => ({}), setWorkoutModifiers: async () => {} },
    syncDifficulty() {}, paidWorkoutAccess: () => true, stopMenuCamera() {}, showHosted() {}, say() {}, mountFlatGameplay() {}, scheduleNextSong() {}, downloadRemainingSongs: async () => {},
    refreshSongPreparation: () => views.push(state.run.preparation?.status), auth: { signedIn: true, api: { postPlay: async () => {} } },
    content: {}, nextSong: { clear() {}, ready: () => false, take: async () => { takes++; if (takes <= failures) throw error(); return { collectionId: 'c', packageId: 'p' }; } },
    createSongPreparation: () => { const c = new AbortController(); return { signal: c.signal, cancel: () => c.abort(), run: async fn => fn({ signal: c.signal, onProgress() {} }) }; },
    songChartChoice: () => ({ charts: 'aerobeat', difficulty: 'auto' }), createRunRecipe: () => ({ musicalVariants: { mode: 'flow', knees: false } }),
    gameplayMode: () => 'flow', getGameSetupSnapshot: () => ({ kneeStrikesEnabled: false, obstaclesEnabled: true }), setGameSetupSnapshot() {},
    playLibrarySong: async () => {}, loadFailReason, preparationFailureDetails: () => ({}), backToMenu() {},
    getStations: () => ({ refresh: async () => {}, reportLoadFailure: (s, why) => reports.push(why), tuneIn: async () => { tunes.push(1); return { station, maps: [map] }; } }),
  };
  const api = vm.runInNewContext(`${source}; ({ playSong, retryStation });`, ctx);
  return { api, run, state, timers, reports, tunes, views, takes: () => takes };
}
const settle = () => new Promise(r => setTimeout(r, 5));
async function drain(h) { for (let i = 0; i < 10; i++) { for (let k = 0; k < 5; k++) await settle(); const t = h.timers.shift(); if (!t) break; t.fn(); } for (let k = 0; k < 5; k++) await settle(); }

test('popm9: a transient station fetch failure rejoins on its own before Retry is offered', async () => {
  const h = harness(2);
  await h.api.playSong(h.run); await drain(h);
  assert.equal(h.tunes.length, 2, 'two automatic rejoins');
  assert.equal(h.run.preparation, null, 'third attempt played');
  assert.deepEqual(h.reports, [], 'a recovered slot is not reported as failed');
});

test('popm9: after the bounded retries the error and Retry appear, reported once', async () => {
  const h = harness(99);
  await h.api.playSong(h.run); await drain(h);
  assert.equal(h.tunes.length, 2);
  assert.equal(h.run.preparation.status, 'error');
  assert.deepEqual(h.reports, ['fetch']);
});

test('popm9: refused and timed-out song loads do not retry automatically', async () => {
  for (const make of [() => Object.assign(new Error('gone'), { status: 404 }), () => new DOMException('deadline', 'TimeoutError')]) {
    const h = harness(99, make);
    await h.api.playSong(h.run); await drain(h);
    assert.equal(h.tunes.length, 0);
    assert.equal(h.run.preparation.status, 'error');
  }
});

test('popm9: leaving during the wait cancels the automatic rejoin', async () => {
  const h = harness(99);
  await h.api.playSong(h.run);
  for (let k = 0; k < 5; k++) await settle();
  h.run.exiting = true;
  await drain(h);
  assert.equal(h.tunes.length, 0);
});
