// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSongPreparation, preparationFailureDetails, SONG_PREPARATION_TIMEOUT_MS } from '../src/integration/song-preparation.js';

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

test('new import milestones renew the deadline, repeated observations cannot mask a stall', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const operation = createSongPreparation({ timeoutMs: 120 });
  await assert.rejects(operation.run(({ signal, onProgress }) => {
    t.mock.timers.tick(90);
    onProgress({ phase: 'import', state: 'rebound' });
    t.mock.timers.tick(90);
    assert.equal(signal.aborted, false);
    onProgress({ phase: 'import', state: 'rebound' });
    t.mock.timers.tick(30);
    assert.equal(signal.aborted, true);
    return new Promise(() => {});
  }), { name: 'TimeoutError' });
});

test('each new workout download clears the old job and renews the deadline once', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let progress;
  const operation = createSongPreparation({ timeoutMs: 120, onProgress: value => { progress = value; } });
  await assert.rejects(operation.run(({ signal, onProgress }) => {
    onProgress({ phase: 'job', job: { state: 'queued' } });
    t.mock.timers.tick(90);
    onProgress({ phase: 'download', workoutIndex: 1 });
    assert.equal(progress.job, undefined);
    t.mock.timers.tick(90);
    assert.equal(signal.aborted, false);
    onProgress({ phase: 'download', workoutIndex: 1 });
    t.mock.timers.tick(30);
    return new Promise(() => {});
  }), { name: 'TimeoutError' });
});

test('body readiness pauses the remaining load budget until another phase starts', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  t.mock.method(performance, 'now', () => Date.now());
  const preparation = createSongPreparation({ timeoutMs: 120 });
  let report, remaining;
  const pending = preparation.run(({ onProgress, remainingMs }) => {
    report = onProgress; remaining = remainingMs;
    return new Promise(() => {});
  });
  await Promise.resolve();
  t.mock.timers.tick(90);
  report({ phase: 'body-readiness' });
  t.mock.timers.tick(300);
  report({ phase: 'body-readiness' });
  report({ loadedBytes: 1 });
  assert.equal(remaining(), 30);
  report({ phase: 'video-readiness' });
  t.mock.timers.tick(29);
  assert.equal(preparation.signal.aborted, false);
  t.mock.timers.tick(1);
  await assert.rejects(pending, { name: 'TimeoutError' });
});

test('body readiness stays cancellable beyond the load timeout', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const preparation = createSongPreparation({ timeoutMs: 120 });
  const pending = preparation.run(({ onProgress }) => {
    onProgress({ phase: 'body-readiness' });
    return new Promise(() => {});
  });
  await Promise.resolve();
  t.mock.timers.tick(300);
  preparation.cancel();
  await assert.rejects(pending, { name: 'AbortError' });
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

test('caught failure details preserve phase and native cause without transport secrets', () => {
  const cause = Object.assign(new Error('native selection locked'), { code: 'configuration_locked', stage: 'authored-selection' });
  const failure = new Error('Could not prepare https://user:secret@example.test/package?X-Amz-Signature=private#token', { cause });
  failure.stack = 'Error: Bearer private-token\n at apply (https://example.test/integration.js:12:34)';
  const details = preparationFailureDetails(failure, 'Applying prepared chart');
  assert.equal(details.phase, 'Applying prepared chart');
  assert.equal(details.message, 'Could not prepare https://example.test/package');
  assert.equal(details.cause.message, 'native selection locked');
  assert.equal(details.cause.code, 'configuration_locked');
  assert.equal(details.cause.stage, 'authored-selection');
  assert.match(details.stack, /integration.js:12:34/);
  assert.match(details.stack, /Bearer \[redacted\]/);
  assert.doesNotMatch(JSON.stringify(details), /private-token|X-Amz|user:secret|#token/);
  assert.match(failure.message, /X-Amz-Signature=private/);
  assert.equal(failure.cause, cause);
});

test('failure diagnostics accept primitive or missing errors and redact token-shaped messages', () => {
  assert.equal(preparationFailureDetails('failed', 'import').message, 'failed');
  assert.equal(preparationFailureDetails(null, 'import').cause, null);
  const details = preparationFailureDetails(new Error('eyJabc.def.ghi'), 'import');
  assert.equal(details.message, '[token]');
  assert.ok(preparationFailureDetails('x'.repeat(5000), 'import').message.length <= 4000);
});

test('successful startup clears its deadline without aborting the playing owner', async () => {
  const preparation = createSongPreparation({ timeoutMs: 5 });
  assert.equal(await preparation.run(() => 'started'), 'started');
  await delay(12);
  assert.equal(preparation.signal.aborted, false);
});

test('queued/leased server job pauses the load budget; done resumes it (ly76e)', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const preparation = createSongPreparation({ timeoutMs: 120 });
  let report;
  const pending = preparation.run(({ onProgress }) => { report = onProgress; return new Promise(() => {}); });
  await Promise.resolve();
  report({ phase: 'job', state: 'queued', job: { state: 'queued' } });
  t.mock.timers.tick(10000);
  report({ phase: 'job', state: 'leased', job: { state: 'leased' } });
  t.mock.timers.tick(10000);
  assert.equal(preparation.signal.aborted, false);
  report({ phase: 'job', state: 'done', job: { state: 'done' } });
  t.mock.timers.tick(119);
  assert.equal(preparation.signal.aborted, false);
  t.mock.timers.tick(1);
  await assert.rejects(pending, { name: 'TimeoutError' });
});
