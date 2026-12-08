// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSongPreparation, SONG_PREPARATION_TIMEOUT_MS } from '../src/integration/song-preparation.js';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

test('one signal and deadline cover package work and later native readiness', async () => {
  assert.equal(SONG_PREPARATION_TIMEOUT_MS, 120_000);
  const preparation = createSongPreparation({ timeoutMs: 25 });
  let packageSignal, nativeSignal, enteredNative = false;
  await assert.rejects(preparation.run(async ({ signal }) => {
    packageSignal = signal;
    await delay(3);
    signal.throwIfAborted();
    nativeSignal = signal; enteredNative = true;
    return new Promise(() => {});
  }), { name: 'TimeoutError' });
  assert.equal(enteredNative, true);
  assert.equal(packageSignal, preparation.signal);
  assert.equal(nativeSignal, packageSignal);
  assert.equal(preparation.signal.aborted, true);
});

test('cancel immediately releases a caller even if a stage never settles', async () => {
  const preparation = createSongPreparation();
  let actualSignal;
  const pending = preparation.run(({ signal }) => { actualSignal = signal; return new Promise(() => {}); });
  await Promise.resolve();
  preparation.cancel();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(actualSignal.aborted, true);
});

test('cancellation before start never invokes preparation', async () => {
  const preparation = createSongPreparation();
  preparation.cancel();
  let calls = 0;
  await assert.rejects(preparation.run(() => { calls++; }), { name: 'AbortError' });
  assert.equal(calls, 0);
});

test('progress preserves actual zero bytes, clears old phase bytes and ignores late reports', async () => {
  const reports = [];
  const preparation = createSongPreparation({ onProgress: p => reports.push(p) });
  let late;
  await preparation.run(({ onProgress }) => {
    late = onProgress;
    onProgress({ phase: 'download', loadedBytes: 0, totalBytes: 50 });
    onProgress({ loadedBytes: 20 });
    onProgress({ phase: 'import' });
  });
  late({ phase: 'ready', loadedBytes: 999 });
  assert.deepEqual(reports, [
    { phase: 'download', loadedBytes: 0, totalBytes: 50 },
    { phase: 'download', loadedBytes: 20, totalBytes: 50 },
    { phase: 'import', loadedBytes: null, totalBytes: null },
  ]);
});

test('producer complete never claims whole-song readiness while native startup remains pending', async () => {
  const reports = [];
  const preparation = createSongPreparation({ onProgress: p => reports.push(p) });
  let release;
  const nativeReady = new Promise(resolve => { release = resolve; });
  let settled = false;
  const pending = preparation.run(async ({ onProgress }) => {
    onProgress({ phase: 'request' });
    onProgress({ phase: 'job' });
    onProgress({ phase: 'persisting' });
    onProgress({ phase: 'complete' });
    await nativeReady;
    onProgress({ phase: 'body-readiness' });
  }).then(() => { settled = true; });
  await Promise.resolve(); await Promise.resolve();
  assert.equal(settled, false);
  assert.equal(reports[0].phase, 'Preparing song on server…');
  assert.equal(reports[1].phase, 'Preparing song on server…');
  assert.equal(reports.at(-1).phase, 'Loading saved song');
  assert.equal(reports.some(p => p.phase === 'complete'), false);
  release(); await pending;
  assert.equal(settled, true);
  assert.equal(reports.at(-1).phase, 'body-readiness');
});

test('ordinary stage failure aborts remaining owned work and preserves its error', async () => {
  const preparation = createSongPreparation();
  const failure = new Error('conversion failed');
  let aborts = 0;
  await assert.rejects(preparation.run(({ signal }) => {
    signal.addEventListener('abort', () => aborts++);
    throw failure;
  }), error => error === failure);
  assert.equal(preparation.signal.reason, failure);
  assert.equal(aborts, 1);
});

test('successful startup clears its deadline without aborting the playing owner', async () => {
  const preparation = createSongPreparation({ timeoutMs: 5 });
  assert.equal(await preparation.run(() => 'started'), 'started');
  await delay(12);
  assert.equal(preparation.signal.aborted, false);
});
