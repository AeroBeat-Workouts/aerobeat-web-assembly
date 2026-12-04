// @ts-check
// Source-only driver checks. No credentials, browser, server, API or account fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
const configSource = source.slice(source.indexOf('function accountCaptureConfig('), source.indexOf('\nconst accountCapture ='));
const config = vm.runInNewContext(`(${configSource})`);
const workoutFlags = (values = {}, overrides = {}) => vm.runInNewContext(`(() => {
  ${source.slice(source.indexOf('const workoutPaired ='), source.indexOf('let pairedBackend ='))}
  return { workoutPaired, workoutNatural, workoutLocalStop, workoutActualHitPause, workoutFrontInterruption, workoutCombinedNatural, workoutActualBackend };
})()`, { flag: (key) => values[key], journeys: ['workout-recording'], round5Mode: 'vr', round5Input: 'mouse', round5PlayMode: 'flow',
  process: { env: { AEROBEAT_WORKOUT_BACKEND_REPO: 'source-check-only' } }, ...overrides });

test('local Front Stop is opt-in, paired only, and rejects natural playback before setup', () => {
  assert.equal(workoutFlags().workoutLocalStop, false);
  assert.equal(workoutFlags({ 'workout-paired': true }).workoutLocalStop, false);
  assert.equal(workoutFlags({ 'workout-paired': true, 'workout-natural': true }).workoutLocalStop, false);
  assert.equal(workoutFlags({ 'workout-paired': true, 'workout-local-stop': true }).workoutLocalStop, true);
  assert.throws(() => workoutFlags({ 'workout-local-stop': true }), /requires --workout-paired/);
  assert.throws(() => workoutFlags({ 'workout-paired': true, 'workout-natural': true, 'workout-local-stop': true }), /rejects --workout-natural/);
  assert.throws(() => workoutFlags({ 'workout-paired': true, 'workout-local-stop': true, 'workout-actual-hit-pause': true }), /separate cases/);
});

test('actual-hit input is a separate opt-in native paired Flow early-End case, not natural or flat playback', () => {
  const hit = { 'workout-paired': true, 'workout-actual-hit-pause': true };
  assert.equal(workoutFlags().workoutActualHitPause, false);
  assert.equal(workoutFlags(hit).workoutActualHitPause, true);
  assert.throws(() => workoutFlags({ 'workout-actual-hit-pause': true }), /requires workout-recording/);
  assert.throws(() => workoutFlags({ ...hit, 'workout-natural': true }), /without --workout-natural/);
  assert.throws(() => workoutFlags(hit, { round5PlayMode: 'box' }), /--round5-play-mode=flow/);
  assert.throws(() => workoutFlags(hit, { round5Mode: 'flat' }), /--round5-mode=vr/);
  assert.throws(() => workoutFlags(hit, { journeys: ['home'] }), /requires workout-recording/);
});

test('local Front Stop uses existing native target selection without focus or product writes', () => {
  const local = source.slice(source.indexOf("if (workoutLocalStop && J.recordingRole === 'front')"), source.indexOf("      await select('strip-settings');", source.indexOf('const readRecording =')));
  assert.match(local, /await select\('recording-stop-camera'\)/);
  assert.match(local, /End camera recording/);
  assert.match(local, /track\.readyState === 'live'/);
  assert.match(local, /poseFrameCount > before\.poses \+ 3/);
  assert.match(local, /quiet\.violations\.length === 0/);
  assert.doesNotMatch(local, /bringToFront|dispatchEvent|\.action\(|endPlaylist\(|\.dispose\(|\.click\(/);
});

// Execute the same read-only predicate passed to the real browser. These are source checks, not captures.
const quietStoppedSource = source.match(/function quietStoppedCameraPage\(\) \{[\s\S]*?\n {8}\}/)?.[0];
assert.ok(quietStoppedSource, 'actual native-render predicate is present');
const drawnPart = (key) => ({ key, alive: true, removing: false, hidden: false, want: 1, show: 1, disabled: key === 'recording-stop-camera' });
const stoppedPage = () => ({ workoutRecording: { cameraOnly: true, cameraMode: 'front-only', cameraArmed: false, state: 'uploading' },
  state: { mode: 'menu', run: null }, round5: { route: 'workout-recording', kit: { items: ['recording-content', 'recording-stop-camera'].map(drawnPart) } } });
const isQuietStoppedPage = (x) => vm.runInNewContext(`(${quietStoppedSource})()`, { window: { __integration: x } });

test('actual native predicate requires the quiet stopped-page render, not just a retained camera role and route', () => {
  for (const state of ['saving', 'uploading']) {
    const x = stoppedPage(); x.workoutRecording.state = state;
    assert.equal(isQuietStoppedPage(x), true);
  }
  // The actual a188 failure: role/route stayed correct, but ordinary setup controls returned.
  const oldLayout = stoppedPage();
  oldLayout.round5.kit.items.push(...['recording-enable', 'recording-role', 'recording-back', 'strip-settings', 'strip-fullscreen', 'account-chip'].map(drawnPart));
  assert.equal(isQuietStoppedPage(oldLayout), false);
  for (const key of ['recording-enable', 'recording-role', 'recording-back', 'recording-play', 'strip-settings', 'strip-fullscreen', 'account-chip']) {
    const x = stoppedPage(); x.round5.kit.items.push(drawnPart(key));
    assert.equal(isQuietStoppedPage(x), false, key);
  }
});

test('quiet stopped-page predicate rejects live/terminal/gameplay states and missing or unrevealed disabled Stop', () => {
  for (const change of [
    (x) => { x.workoutRecording.cameraArmed = true; },
    (x) => { x.workoutRecording.cameraMode = 'play-front'; },
    (x) => { x.workoutRecording.cameraOnly = false; },
    (x) => { x.workoutRecording.state = 'saved'; },
    (x) => { x.state.mode = 'game'; },
    (x) => { x.round5.route = 'home'; },
    (x) => { x.round5.kit.items.pop(); },
    (x) => { x.round5.kit.items[1].disabled = false; },
    (x) => { x.round5.kit.items[1].show = 0.5; },
    (x) => { x.round5.kit.items[0].show = 0.5; }
  ]) {
    const x = stoppedPage(); change(x); assert.equal(isQuietStoppedPage(x), false);
  }
  const retiring = stoppedPage(); retiring.round5.kit.items.push({ ...drawnPart('recording-back'), removing: true });
  assert.equal(isQuietStoppedPage(retiring), true, 'retired setup is not an active render target');
});

test('paired local Stop retains one Front manifest and exact existing partial reason and ordered drain checks', () => {
  const footer = source.slice(source.indexOf('async function pairedWorkoutRecording('), source.indexOf('\nconst RUN ='));
  assert.match(footer, /event\.status === 200 && event\.participant === 'front'\)/);
  assert.match(footer, /frontManifests\.length === 1/);
  assert.match(footer, /frontManifests\[0\]\.epochMs >= playerEnd\.epochMs/);
  assert.match(footer, /const localFront = workoutLocalStop && event\.participant === 'front'/);
  assert.match(footer, /const endingMatches = event\.manifest\.partial === !workoutNatural\s*&& event\.manifest\.reason === \(workoutNatural \? 'complete' : 'early_end'\)/);
  assert.match(footer, /puts\.length === event\.manifest\.chunks\.length/);
  assert.match(footer, /put\.index === index && put\.epochMs <= event\.epochMs/);
  assert.match(footer, /front\.stoppedEpochMs < side\.stoppedEpochMs/);
  assert.match(footer, /both actual ordered native videos decode silently/);
});

test('Front interruption is paired opt-in and mutually excludes natural/local Stop/hit before setup', () => {
  assert.equal(workoutFlags().workoutFrontInterruption, false);
  const interrupt = { 'workout-paired': true, 'workout-front-interruption': true };
  assert.equal(workoutFlags(interrupt).workoutFrontInterruption, true);
  assert.throws(() => workoutFlags({ 'workout-front-interruption': true }), /requires --workout-paired/);
  for (const other of ['workout-natural', 'workout-local-stop', 'workout-actual-hit-pause']) {
    assert.throws(() => workoutFlags({ ...interrupt, [other]: true }), /separate case/);
    assert.equal(workoutFlags({ 'workout-paired': true, [other]: true }).workoutFrontInterruption, false);
  }
});

test('revocation targets exact Front context and requires real native ended/Stop/device_lost, without fallback', () => {
  const begin = source.indexOf("if (workoutFrontInterruption && J.recordingRole === 'front') J.interruptCamera");
  const revoke = source.slice(begin, source.indexOf("      await select('strip-settings');", begin));
  assert.match(revoke, /J\.context\.newCDPSession\(page\)/);
  assert.match(revoke, /Target\.getTargetInfo/);
  assert.match(revoke, /Browser\.setPermission/);
  assert.match(revoke, /permission: \{ name: 'camera' \}, setting: 'denied'/);
  assert.match(revoke, /browserContextId: targetInfo\.browserContextId/);
  for (const required of ['m.nativeStopTrusted === true', "t.state === 'ended'", 't.endedTrusted === true', "errorCode === 'device_lost'"]) assert.ok(revoke.includes(required), required);
  assert.doesNotMatch(revoke, /bringToFront|dispatchEvent|resetPermissions|grantPermissions|\.stop\(|\.action\(|\.dispose\(|endPlaylist\(/);
  const observer = source.slice(source.indexOf('function observeWorkoutMedia('), source.indexOf('/** Passive production publications'));
  assert.match(observer, /sample\.endedTrusted = event\.isTrusted/);
  assert.match(observer, /record\.nativeStopTrusted = event\.isTrusted/);
});

test('missing Front is exact producer state after unchanged real grace; Side retains private GET and full decode', () => {
  const footer = source.slice(source.indexOf('async function pairedWorkoutRecording('), source.indexOf('\nconst RUN ='));
  assert.match(footer, /feedback\.limits\?\.finalizationGraceMs/);
  assert.match(footer, /grace === 600000/);
  assert.match(footer, /Date\.now\(\) \+ grace \+ 15000/);
  assert.match(footer, /state === 'uploading' && Date\.now\(\) < deadline/);
  assert.match(footer, /view\.view === 'front' && view\.state === 'missing'/);
  assert.match(footer, /view\.view === 'side' && view\.state === 'partial'/);
  assert.match(source, /!device\.removed \|\| device\.finalized \|\| device\.videoKey/);
  assert.match(footer, /playback\?view=/);
  assert.match(footer, /workout-recording-other-fixture/);
  assert.match(footer, /await video\.arrayBuffer\(\)/);
  assert.doesNotMatch(footer, /removeDevice\(|setTier\(|finalizationGraceMs\s*=/);
});

test('real interruption keeps uploads flowing through native global End rather than holding the final fragment', () => {
  const player = source.slice(source.indexOf('        if (workoutLocalStop || workoutFrontInterruption)'),
    source.indexOf("        must(`${J.j} camera-less player never encoded video`"));
  const guard = player.match(/if \(!workoutFrontInterruption\) pairedBackend\.holdUploads\(\);/)?.[0];
  assert.ok(guard);
  for (const interruption of [false, true]) {
    let held = false;
    vm.runInNewContext(guard, { workoutFrontInterruption: interruption, pairedBackend: { holdUploads: () => { held = true; } } });
    assert.equal(held, !interruption);
  }
  assert.equal(player.match(/pairedBackend\.holdUploads\(/g)?.length, 1);
  assert.match(player, /await button\('b-button'\)/);
  assert.match(player, /await route\('workout-feedback'\)/);
  assert.match(player, /\['uploading', 'saved', 'partial'\]\.includes/);
});

test('only interruption outer deadline grows to cover actual API grace; other native limits unchanged', () => {
  const deadline = source.slice(source.indexOf('const journeyTimeoutMs ='), source.indexOf('      const timeout =', source.indexOf('const journeyTimeoutMs =')));
  const check = (journey, natural = false, interruption = false) => vm.runInNewContext(`(() => { ${deadline}; return journeyTimeoutMs; })()`,
    { journey, workoutNatural: natural, workoutFrontInterruption: interruption, workoutNaturalTimeoutMs: 3000000 });
  assert.equal(check('workout-recording'), 480000);
  assert.equal(check('workout-recording', true), 3900000);
  assert.equal(check('workout-recording', false, true), 1200000);
  assert.equal(check('vr-advance'), 720000);
});

// Execute only the actual runner observation code; no browser, files or native capture.
const outcomeSource = source.slice(source.indexOf('function cameraRecordingOutcome('), source.indexOf('/** Test-owned HTTP boundary only.'));
const cameraWaitSource = source.slice(source.indexOf('        const outcome = await until(page, cameraRecordingOutcome'), source.indexOf('        const quiet = await ev', source.indexOf('        const outcome = await until(page, cameraRecordingOutcome')));
function cameraObservation(state, { local = false, stops = 1, starts = 1, complete = true, writeFails = false } = {}) {
  const recording = { state, errorCode: state === 'failed' ? 'heartbeat_failed' : null };
  const media = [{ starts, stops, nativeEvents: [{ type: 'start', eventTimeStampMs: 12 }] }];
  const writes = [], checks = [], J = { j: 'workout-recording', recordingRole: 'side', errors: [] };
  const events = [{ type: 'forward-error', participant: 'side', message: 'route.fetch: socket hang up', path: '/v1/workout-recordings/s/devices/d/heartbeat' }];
  const context = { window: { __integration: { workoutRecording: recording }, __workoutMedia: { recorders: media },
    __workoutQuietObservation: { localStopComplete: complete } }, J, page: {}, localFront: local, interruptedFront: false,
    workoutNatural: true, workoutActualHitPause: false, workoutNaturalTimeoutMs: 3000000, workoutPaired: true, workoutActualBackend: true, prefix: 'workout-paired-side', outDir: '/source-only',
    recordingFixture: { summary: () => ({ events, actualBackend: true }) }, path: { join: (...parts) => parts.join('/') },
    readRecording: async () => JSON.parse(JSON.stringify({ ...recording, media })), ev: async (fn, arg) => fn(arg),
    until: (_page, fn, arg) => fn(arg) ? Promise.resolve(true) : new Promise(() => {}),
    writeFileSync: (file, text) => { if (writeFails) throw new Error('private filesystem detail'); writes.push({ file, data: JSON.parse(text) }); },
    must: (label, pass) => { checks.push({ label, pass, writes: writes.length }); assert.equal(pass, true, 'actual camera success remains required'); } };
  const run = vm.runInNewContext(`(() => { ${outcomeSource}; return { wait: async () => { ${cameraWaitSource} return done; }, outcome: cameraRecordingOutcome }; })()`, context);
  return { ...run, context, recording, media, writes, checks, J, events };
}

test('actual camera wait retains feature failure/disposal before rejecting the unchanged success gate', async () => {
  for (const state of ['failed', 'disposed']) for (const local of [false, true]) for (const stops of [0, 1]) {
    const f = cameraObservation(state, { local, stops });
    assert.equal(f.outcome({ local, wakeOnFailure: true }), true, `${state} wakes without waiting for native stop`);
    assert.equal(f.outcome({ local }), false, `${state} is never success, even after local Stop`);
    await assert.rejects(f.wait(), /actual camera success remains required/);
    assert.equal(f.writes.length, 1); assert.equal(f.checks[0].writes, 1, 'retained before must throws/finally');
    assert.equal(f.writes[0].file, '/source-only/workout-paired-side-fixture.json');
    assert.equal(f.writes[0].data.recording.state, state); assert.equal(f.writes[0].data.recording.errorCode, f.recording.errorCode);
    assert.deepEqual(f.writes[0].data.recording.media, f.media); assert.deepEqual(f.writes[0].data.events, f.events);
  }
});

test('actual camera success still needs saved/partial or completed local Stop and exactly one native start/stop', async () => {
  for (const state of ['saved', 'partial', 'uploading']) {
    const local = state === 'uploading', f = cameraObservation(state, { local });
    await f.wait(); assert.equal(f.checks[0].pass, true); assert.equal(f.writes.length, 1);
    for (const bad of [{ starts: 0 }, { starts: 2 }, { stops: 0 }, { stops: 2 }]) {
      assert.equal(cameraObservation(state, { local, ...bad }).outcome({ local, wakeOnFailure: true }), false);
    }
  }
  for (const state of ['ready', 'recording', 'paused', 'uploading', 'unavailable']) {
    const f = cameraObservation(state); let settled = false;
    void f.wait().then(() => { settled = true; }); await Promise.resolve(); await Promise.resolve();
    assert.equal(settled, false, `${state} is not a guessed terminal controller state`);
    assert.equal(f.writes.length, 0); assert.equal(f.checks.length, 0);
  }
  assert.equal(cameraObservation('uploading', { local: true, complete: false }).outcome({ local: true, wakeOnFailure: true }), false);
});

test('interruption retains first failure immediately, then waits for independently verified loss and reads fresh media', async () => {
  const f = cameraObservation('failed', { stops: 0 });
  f.context.interruptedFront = true;
  f.recording.errorCode = 'device_lost';
  f.context.until = async (_page, fn, arg, timeout) => {
    if (arg.interrupted) {
      assert.equal(timeout, 15000);
      assert.equal(f.writes.length, 1, 'first failure persisted before waiting for the revocation actor');
      assert.equal(f.writes[0].data.recording.media[0].stops, 0);
      assert.equal(fn(arg), false, 'failure alone cannot satisfy interruption');
      Object.assign(f.media[0], { stops: 1, nativeStopTrusted: true,
        trackEnds: [{ initialState: 'live', state: 'ended', endedTrusted: true }] });
      f.context.window.__workoutQuietObservation.interruptionComplete = true;
    }
    return fn(arg);
  };
  const done = await f.wait();
  assert.equal(done.media[0].stops, 1, 'acceptance reads fresh native Stop evidence');
  assert.equal(f.outcome({}), false, 'expected interruption never weakens ordinary success');
});

test('interruption success rejects wrong failure, untrusted events and incomplete revocation actor', () => {
  const f = cameraObservation('failed');
  f.recording.errorCode = 'device_lost';
  Object.assign(f.media[0], { nativeStopTrusted: true,
    trackEnds: [{ initialState: 'live', state: 'ended', endedTrusted: true }] });
  f.context.window.__workoutQuietObservation.interruptionComplete = true;
  const check = () => f.outcome({ interrupted: true });
  assert.equal(check(), true);
  for (const [object, key, bad] of [
    [f.recording, 'state', 'disposed'], [f.recording, 'errorCode', 'heartbeat_failed'],
    [f.media[0], 'starts', 2], [f.media[0], 'stops', 0], [f.media[0], 'nativeStopTrusted', false],
    [f.media[0], 'trackEnds', []], [f.media[0].trackEnds[0], 'initialState', 'ended'],
    [f.media[0].trackEnds[0], 'state', 'live'], [f.media[0].trackEnds[0], 'endedTrusted', false],
    [f.context.window.__workoutQuietObservation, 'interruptionComplete', false]
  ]) {
    const previous = object[key]; object[key] = bad;
    assert.equal(check(), false, key); object[key] = previous;
  }
});

test('early snapshot cannot replace the existing actual-hit post-handler-bounds media read', async () => {
  const f = cameraObservation('saved'); f.context.workoutActualHitPause = true;
  f.media[0].nativeEvents[0].afterDispatchMs = null;
  f.context.until = async (_page, fn, arg) => {
    if (!fn(arg)) f.media[0].nativeEvents[0].afterDispatchMs = 20;
    return fn(arg);
  };
  const done = await f.wait();
  assert.equal(f.writes[0].data.recording.media[0].nativeEvents[0].afterDispatchMs, null, 'first outcome is retained immediately');
  assert.equal(f.checks.length, 2); assert.ok(f.checks.every((check) => check.pass));
  assert.equal(done.media[0].nativeEvents[0].afterDispatchMs, 20, 'existing later acceptance consumes the post-bounds snapshot');
});

const forwardSource = source.slice(source.indexOf("  const participant = J.recordingRole ?? 'combined';"), source.indexOf('  if (workoutActualBackend) await J.page.route', source.indexOf('  const forwardActual = async (route)')));
test('actual forward settlement persists sanitized participant errors before finally without throwing callback write failures', async () => {
  for (const error of [false, true]) for (const writeFails of [false, true]) {
    const f = cameraObservation('failed', { writeFails }), events = [];
    f.J.recordingObservation = { ...f.recording, media: f.media };
    f.J.recordingFixtureObserved = { recorders: f.media };
    const http = {};
    const forward = vm.runInNewContext(`(() => { ${outcomeSource}; ${forwardSource}; return forwardActual; })()`, {
      ...f.context, pairedBackend: { browserOrigin: 'http://source-only', origin: 'http://127.0.0.1:45684', http, events },
      forwardWorkoutRecordingRequest: async (_route, options) => {
        assert.equal(options.participant, 'side');
        assert.equal(options.localOrigin, 'http://127.0.0.1:45684');
        assert.equal(options.http, http);
        events.push({ participant: 'front', type: 'forward-error' });
        if (error) events.push(f.events[0]);
      } });
    await assert.doesNotReject(forward({}));
    assert.equal(f.J.errors.length, error && writeFails ? 1 : 0);
    assert.equal(f.writes.length, error && !writeFails ? 1 : 0);
    if (f.writes.length) {
      assert.deepEqual(f.writes[0].data.events, f.events, 'does not mix other participant errors');
      assert.deepEqual(f.writes[0].data.recording, f.J.recordingObservation);
      assert.deepEqual(f.writes[0].data.observed, f.J.recordingFixtureObserved, 'late settlement retains prior native observation');
    }
    assert.ok(f.J.errors.every((message) => !message.includes('private filesystem detail')));
  }
});

test('paired driver owns one empty local HTTP context and disposes it even if camera setup or existing persistence fails', async () => {
  const paired = source.slice(source.indexOf('async function pairedWorkoutRecording('), source.indexOf('\nconst shot =', source.indexOf('async function pairedWorkoutRecording(')));
  assert.match(paired, /pairedBackend\.http = await httpRequest\.newContext\(\)/);
  assert.equal(paired.match(/httpRequest\.newContext\(/g)?.length, 1);
  for (const failure of ['camera', 'persistence', 'context']) {
    let creates = 0, disposals = 0, cameraAttempts = 0;
    const sentinel = new Error(failure);
    const run = vm.runInNewContext(`(${paired})`, {
      workoutActualHitPause: false,
      httpRequest: { newContext: async (...args) => { creates++; assert.equal(args.length, 0);
        if (failure === 'context') throw sentinel;
        return { dispose: async () => { disposals++; } }; } },
      pairedBackend: { releaseUploads() {}, summary: () => ({}) },
      openJourney: async () => { cameraAttempts++; throw sentinel; },
      writeFileSync: () => { if (failure === 'persistence') throw sentinel; },
      path: { join: (...args) => args.join('/') }, outDir: 'source-only', pageErrors: [],
    });
    await assert.rejects(run({}), (error) => error === sentinel);
    assert.equal(creates, 1); assert.equal(cameraAttempts, failure === 'context' ? 0 : 1);
    assert.equal(disposals, failure === 'context' ? 0 : 1);
  }
});

test('early observation retains existing final persistence, native observer and independent acceptance assertions', () => {
  assert.match(source, /addInitScript\(observeWorkoutMedia, \{ collectActualHitPause: workoutActualHitPause \|\| workoutNatural,/);
  assert.match(source, /persistWorkoutRecordingFixture\(prefix, recordingFixture.summary\(\), J, observed\)/);
  assert.match(source, /native event handler bounds completed/);
  assert.match(source, /done.media.length === 1 && done.media\[0\].audioTracks === 0/);
  assert.match(source, /actual handler accepted exactly one drained manifest/);
  assert.match(source, /recordingFixture.events.filter\(\(event\) => event.type === 'finalize' && event.status === 200\).length === 1/);
  assert.match(source, /both actual ordered native videos decode silently/);
});

const flags = (tier = 'free', cleared = true) => (key) => ({ 'round5-account': tier, 'round5-account-cleared': cleared })[key];
const selected = ['round5-account-capture'];
const forbiddenEnv = new Proxy({}, { get() { throw new Error('must not read credentials'); } });

test('default/guest journeys never inspect account token inputs', () => {
  for (const names of [['all'], ['round5-settings-version'], ['round5-first-vertical'], ['round5-camera']]) assert.equal(config(names, flags(), forbiddenEnv), null);
  const defaults = source.match(/const ALL = (\[[^;]+\]);/)[1];
  assert.ok(!vm.runInNewContext(defaults).includes('round5-account-capture'));
});
test('invalid mode or missing explicit clearance rejects before looking up tokens', () => {
  for (const read of [flags('guest'), flags('admin'), flags('free', false), flags('paid', 'true')]) assert.throws(() => config(selected, read, forbiddenEnv), /requires --round5-account/);
});
test('missing tokens fail honestly with no paid/free fallback', () => {
  for (const env of [{}, { AEROBEAT_API_TOKEN_FREE: '  ' }, { AEROBEAT_API_TOKEN: 'opaque-paid-input' }]) assert.throws(() => config(selected, flags('free'), env), /requires supplied cleared free token/);
  for (const env of [{ AEROBEAT_API_TOKEN_FREE: 'opaque-free-input' }, { AEROBEAT_API_TOKEN: 'opaque-paid-input' }]) assert.throws(() => config(selected, flags('paid'), env), /requires supplied cleared free token/);
});
test('free capture reads only its supplied opaque input; paid also needs genuine-free switch input', () => {
  const free = config(selected, flags(), { AEROBEAT_API_TOKEN_FREE: 'opaque-free-input', get AEROBEAT_API_TOKEN() { throw new Error('unused paid input'); } });
  assert.equal(free.tier, 'free'); assert.equal(free.free, 'opaque-free-input'); assert.equal(free.paid, null);
  const paid = config(selected, flags('paid'), { AEROBEAT_API_TOKEN_FREE: 'opaque-free-input', AEROBEAT_API_TOKEN: 'opaque-paid-input' });
  assert.equal(paid.tier, 'paid'); assert.equal(paid.paid, 'opaque-paid-input'); assert.equal(paid.free, 'opaque-free-input');
});
test('account input validation executes before server, fixture generation and browser launch', () => {
  const at = source.indexOf('const accountCapture = accountCaptureConfig');
  for (const code of ['const y4m = fakeCamera()', 'await startServer()', 'await chromium.connect(']) assert.ok(at < source.indexOf(code), code);
});
test('opt-in uses sanctioned hook, real server tier and native selection, never direct product writes', () => {
  const flow = source.slice(source.indexOf('    if (accountOnly) {'), source.indexOf('    if (settingsOnly) {'));
  assert.match(flow, /tier = await x\.setApiToken\(token\)/);
  assert.match(flow, /await x\.auth\.api\.request\('\/v1\/music'\)/);
  assert.match(flow, /applied\.rightsAccepted/);
  for (const fact of ["state.serverTier === tier", 'state.authTier === tier', 'state.appliedTier === tier', '!state.ageRequired', '!state.overlay', "state.session === 'idle'"]) assert.ok(flow.includes(fact), fact);
  assert.match(flow, /await select\('daily'\)/); assert.match(flow, /await select\('options'\)/);
  assert.match(flow, /\['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'\]\.entries\(\)/);
  assert.match(flow, /await select\('opt-difficulty'\)/);
  assert.match(flow, /if \(level === 3\) await snapshot\('paid-options-fixed3'\)/);
  assert.match(flow, /await applyAccount\('free', 'options'\)/);
  assert.match(flow, /downgraded\.effectiveMode === 'automatic' && downgraded\.locked === true/);
  assert.match(flow, /await snapshot\('signed-free-home'\)/);
  assert.doesNotMatch(flow, /\.tier\s*=(?!=)|\.athlete\s*=(?!=)|\.difficulty\s*=(?!=)|\.fulfill\(|setAthleteDifficulty\(|startRun\(|select\('play'\)|console\./);
  assert.match(flow, /noErrors\(J, 'paid-options-and-free-switch'\); return;/);
});
test('remote fixture path comparison preserves all actual-browser recording guards', () => {
  // Execute only the real path/argv check, not a simulated browser or product flow.
  const code = source.slice(source.indexOf('const browserY4m ='), source.indexOf('} finally { await cdp.detach(); }'));
  const check = (args, env) => vm.runInNewContext(`(() => { let cameraLaunch; ${code}; return cameraLaunch; })()`, { args, env, process: { env }, y4m: '/pico/fixture.y4m' });
  const flags = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'];
  const remote = { AEROBEAT_E2E_BROWSER_WS: 'ws://owned.invalid/browser', AEROBEAT_E2E_BROWSER_CAMERA_Y4M: '/spark/fixture.y4m' };
  const recorded = [...flags, '--use-file-for-fake-video-capture=/spark/fixture.y4m'];
  assert.ok(Object.values(check(recorded, remote)).every(Boolean));
  assert.equal(check([...flags, '--use-file-for-fake-video-capture=/pico/fixture.y4m'], remote).recordedFile, false);
  assert.ok(Object.values(check([...flags, '--use-file-for-fake-video-capture=/pico/fixture.y4m'], { AEROBEAT_E2E_BROWSER_CAMERA_Y4M: '/ignored/fixture.y4m' })).every(Boolean));
  for (const missing of recorded) assert.ok(!Object.values(check(recorded.filter(value => value !== missing), remote)).every(Boolean));
});

test('natural is opt-in for combined flat and existing paired VR, never another journey', () => {
  assert.equal(workoutFlags({}, { round5Mode: 'flat' }).workoutNatural, false);
  assert.equal(workoutFlags({ 'workout-natural': true }, { round5Mode: 'flat' }).workoutNatural, true);
  assert.equal(workoutFlags({ 'workout-natural': true, 'workout-paired': true }).workoutNatural, true);
  assert.throws(() => workoutFlags({ 'workout-natural': true }), /combined.*flat/);
  assert.throws(() => workoutFlags({ 'workout-natural': true }, { journeys: ['home'], round5Mode: 'flat' }), /combined/);
  assert.throws(() => workoutFlags({ 'workout-natural': true }, { journeys: ['workout-recording', 'home'], round5Mode: 'flat' }), /combined/);
});

test('combined flat natural selects the actual backend and permits existing monthly pause without paired/XR roles', () => {
  for (const paused of [false, true]) {
    const flags = workoutFlags({ 'workout-natural': true, 'workout-budget-paused': paused }, { round5Mode: 'flat' });
    assert.equal(flags.workoutCombinedNatural, true);
    assert.equal(flags.workoutActualBackend, true);
    assert.equal(flags.workoutPaired, false);
  }
  assert.equal(workoutFlags({}, { round5Mode: 'flat' }).workoutActualBackend, false);
  assert.equal(workoutFlags({ 'workout-paired': true }).workoutActualBackend, true);
  assert.throws(() => workoutFlags({ 'workout-budget-paused': true }, { round5Mode: 'flat' }), /requires the actual/);
  assert.throws(() => workoutFlags({ 'workout-natural': true }, { round5Mode: 'flat', process: { env: {} } }), /AEROBEAT_WORKOUT_BACKEND_REPO/);
  assert.throws(() => workoutFlags({ 'workout-natural': true, 'workout-paired': true }, { round5Mode: 'flat' }), /requires.*vr/);
  assert.match(source, /if \(workoutActualBackend\) pairedBackend = await actualWorkoutBackend\(\)/);
  assert.match(source, /workoutPaired \? pairedWorkoutRecording : workoutCombinedNatural \? combinedWorkoutRecording : round5FirstVertical/);
});

test('combined actual HTTP routes reuse the relay and participant without mutating recordingRole', async () => {
  const fixtureSource = source.slice(source.indexOf('async function workoutRecordingFixture('), source.indexOf('async function round5FirstVertical('));
  const routes = [], forwarded = [], J = { recordingRole: undefined, errors: [], page: {
    addInitScript: async () => {}, route: async (pattern, callback) => routes.push({ pattern, callback }) } };
  const backend = { events: [], origin: 'http://local-only', browserOrigin: 'http://native-only', http: {} };
  const fixture = vm.runInNewContext(`(${fixtureSource})`, {
    workoutActualBackend: true, workoutActualHitPause: false, workoutNatural: true, workoutFrontInterruption: false,
    URL, pairedBackend: backend, observeWorkoutMedia() {}, forwardWorkoutRecordingRequest: async (_route, options) => forwarded.push(options) });
  const adapter = await fixture(J);
  assert.equal(J.recordingRole, undefined, 'combined must retain flat gameplay and normal camera UI semantics');
  assert.equal(routes.length, 2);
  assert.ok(routes[0].pattern.endsWith('/local-workout-media/*'));
  assert.ok(routes[1].pattern.endsWith('/v1/**'));
  assert.ok(!routes.some(({ pattern }) => pattern.includes('__e2e-workout-put')));
  await routes[0].callback({});
  await routes[1].callback({ request: () => ({ url: () => 'https://api.aerobeat-workouts.com/v1/workout-recordings/sessions',
    method: () => 'POST', allHeaders: async () => ({ authorization: 'Bearer workout-recording-local-fixture' }), postData: () => null }) });
  assert.equal(forwarded.length, 2);
  assert.ok(forwarded.every((options) => options.participant === 'combined' && options.http === backend.http));
  backend.events.push({ participant: 'combined', type: 'put' }, { participant: 'side', type: 'put' });
  assert.equal(adapter.events.length, 1);
  assert.equal(adapter.summary().actualBackend, true);
  assert.equal(Object.hasOwn(adapter, 'finalized'), false, 'actual target has no simulated save state');
});

test('combined actor owns one empty HTTP context and disposes it on normal completion and failures', async () => {
  const combined = source.slice(source.indexOf('async function combinedWorkoutRecording('), source.indexOf('/** Same existing journey/controls in three independent contexts;'));
  for (const failure of ['none', 'context', 'journey', 'persistence']) {
    let creates = 0, disposes = 0, calls = 0;
    const sentinel = new Error(failure), J = {};
    const run = vm.runInNewContext(`(${combined})`, {
      httpRequest: { newContext: async (...args) => { creates++; assert.equal(args.length, 0);
        if (failure === 'context') throw sentinel; return { dispose: async () => { disposes++; } }; } },
      pairedBackend: { releaseUploads() {}, summary: () => ({}) },
      round5FirstVertical: async (actor) => { calls++; assert.equal(actor, J); assert.equal(actor.recordingRole, undefined);
        if (failure === 'journey') throw sentinel; },
      writeFileSync: () => { if (failure === 'persistence') throw sentinel; },
      path: { join: (...args) => args.join('/') }, outDir: 'source-only',
    });
    if (failure === 'none') await run(J); else await assert.rejects(run(J), (error) => error === sentinel);
    assert.equal(creates, 1); assert.equal(calls, failure === 'context' ? 0 : 1); assert.equal(disposes, failure === 'context' ? 0 : 1);
  }
});

// Controlled data executes the actual new acceptance body, not a second save implementation.
// It proves rejection predicates only; no browser/backend/native acceptance is implied.
function combinedSaveObservation() {
  const begin = source.indexOf('      if (workoutCombinedNatural) {', source.indexOf('final actual fragment drains'));
  const body = source.slice(begin, source.indexOf('      const deadline = Date.now() + 30000;', begin));
  assert.ok(begin > 0 && body.includes('actual stored Front native video'));
  const manifest = { partial: false, reason: 'complete', actualStartMs: 1, actualEndMs: 100,
    chunks: [{ index: 0, byteSize: 20 }] };
  const events = [
    { type: 'api', path: '/v1/workout-recordings/sessions/s/devices', status: 200, deviceId: 'f',
      participant: 'combined', sessionId: 's', kind: 'player', role: 'front', consentVersion: 1 },
    { type: 'start', status: 200, deviceId: 'f' },
    { type: 'put', status: 204, deviceId: 'f', index: 0, bytes: 20, noAuthorization: true, noCookie: true, epochMs: 50 },
    { type: 'end', status: 200, deviceId: 'f', ending: { reason: 'complete' }, epochMs: 100 },
    { type: 'finalize', status: 200, deviceId: 'f', manifest, epochMs: 101 },
  ];
  const feedback = { cameraCount: 1, views: [{ view: 'front', state: 'complete' }],
    analysis: { status: 'unavailable', reason: 'monthly_compute_budget', message: 'Analysis is paused this month.', observations: [] } };
  const stored = { slots: ['s'], sessions: { s: { committed: true, state: 'ended', reason: 'complete', devices: { f: {
    finalized: true, partial: false, videoKey: 'real-key', timing: { actualStartMs: 1, actualEndMs: 100 } } } } } };
  const media = [{ starts: 1, stops: 1, pauses: 0, resumes: 0, videoTracks: 1, audioTracks: 0, bytes: 20, startedEpochMs: 1, stoppedEpochMs: 100 }];
  const native = { state: 'partial', frontAvailable: true, observations: [], analysis: feedback.analysis, status: feedback.analysis.message };
  const streams = [{ role: 'front', streams: [{ codec_type: 'video', nb_read_frames: '10' }] }];
  const checks = [], backend = { events: [...events, { type: 'analysis-admission', reason: 'monthly_compute_budget' }],
    sessionId: 's', ownerId: 'owned', store: { read: async () => stored }, origin: 'source-only', persist: async () => streams };
  const context = { workoutCombinedNatural: true, workoutBudgetPaused: true, J: { j: 'workout-recording', naturalObservation: {
    initial: { playingEpochMs: 2 }, songEnds: [{ epochMs: 100 }] } }, recordingFixture: { events }, pairedBackend: backend,
    successfulWorkoutDeviceEvents: (items) => items.filter((event) => event.type === 'api' && event.status === 200 && event.path.endsWith('/devices')),
    page: {}, window: { __integration: { workoutRecording: native } },
    must: (label, passed) => { assert.ok(passed, label); checks.push(label); },
    until: async (_page, predicate, arg) => predicate(arg), readRecording: async () => ({ media }),
    fetch: async () => ({ status: 200, json: async () => feedback }), select: async () => {}, snapshot: async () => {},
    sameWorld: async () => {}, noErrors() {}, writeFileSync() {}, path: { join: (...args) => args.join('/') }, outDir: 'source-only' };
  const run = vm.runInNewContext(`(async () => { ${body} })`, context);
  return { run, events, manifest, stored, feedback, media, streams, native, checks };
}

test('combined actual save acceptance consumes real event/store/media DTO shapes and truthful monthly feedback', async () => {
  const f = combinedSaveObservation(); await f.run(); assert.equal(f.checks.length, 10);
});

test('combined save rejects wrong topology/consent, partial or unordered bytes, unsaved storage, invented analysis and bad decode', async () => {
  for (const change of [
    (f) => { f.events[0].kind = 'camera'; },
    (f) => { f.events[0].consentVersion = 0; },
    (f) => { f.manifest.partial = true; },
    (f) => { f.events[2].index = 1; },
    (f) => { f.events[2].bytes = 19; },
    (f) => { f.events[2].noAuthorization = false; },
    (f) => { f.media[0].pauses = 1; },
    (f) => { f.stored.slots = []; },
    (f) => { f.feedback.analysis.status = 'processing'; },
    (f) => { f.feedback.analysis.message = 'Pretend success'; },
    (f) => { f.native.frontAvailable = false; },
    (f) => { f.streams[0].streams.push({ codec_type: 'audio' }); },
  ]) {
    const f = combinedSaveObservation(); change(f); await assert.rejects(f.run(), /workout-recording/);
  }
});

test('actual nonpaired fixture limit admits observed full video only in natural mode and retains both ceilings', () => {
  const limit = source.match(/const fixtureByteLimit = [^;]+;/)[0];
  const condition = source.match(/if \((\[\.\.\.chunks\.values\(\)\]\.reduce\([^\n]+)\) \{/)[1];
  // Execute the actual arithmetic with length metadata only: no large buffers or native acceptance claim.
  const rejects = (workoutNatural, stored, incoming) => vm.runInNewContext(`(() => { ${limit} return ${condition}; })()`,
    { workoutNatural, chunks: new Map([[0, { length: stored }]]), bytes: { length: incoming } });
  const observedBytes = 166743114, shortLimit = 128 * 1024 * 1024, naturalLimit = 4294967296;
  assert.equal(rejects(true, observedBytes - 512, 512), false);
  assert.equal(rejects(false, observedBytes - 512, 512), true);
  assert.equal(rejects(false, shortLimit - 1, 1), false);
  assert.equal(rejects(false, shortLimit, 1), true);
  assert.equal(rejects(true, naturalLimit - 1, 1), false);
  assert.equal(rejects(true, naturalLimit, 1), true);
});

test('local fixture command echoes the real client End reason, complete as well as early_end', () => {
  const fixture = source.slice(source.indexOf('async function workoutRecordingFixture('), source.indexOf('async function round5FirstVertical('));
  const command = fixture.match(/const command = \(\) => \(\{[\s\S]*?\}\);/)[0];
  const run = (ended, endReason) => vm.runInNewContext(`(() => { ${command} return command(); })()`,
    { ended, endReason, state: ended ? 'ended' : 'ready', version: 1, startAtMs: null });
  assert.equal(run(false, 'early_end').reason, 'complete');
  assert.equal(run(true, 'early_end').reason, 'early_end');
  assert.equal(run(true, 'complete').reason, 'complete');
  assert.match(fixture, /endReason = data\.reason; ended = true/);
  assert.match(fixture, /playlistId: data\.playlistId, queue: data\.queue/);
});

test('combined natural reuses actual song boundaries and requires genuine CV playing without held uploads or End input', () => {
  const begin = source.indexOf("      if (workoutNatural) await installNaturalObservation();\n      await select('recording-play');");
  assert.ok(begin > 0);
  const combined = source.slice(begin, source.indexOf('    if (accountOnly) {', begin));
  assert.match(combined, /game\.graph\.cv\.getStatus\(\)\.poseFrameCount > 3/);
  assert.match(combined, /const waitPlaying = workoutNatural \|\|/);
  assert.match(combined, /if \(workoutNatural\) await observeNaturalPlaying\(\)/);
  assert.match(combined, /if \(workoutNatural\) \{\s*await waitNaturalFeedback\(\);\s*await snapshot\('combined-natural-feedback'\);\s*\} else \{[\s\S]*recordingFixture\.holdUploads\(\)/);
  const natural = source.slice(source.indexOf('      const waitNaturalFeedback ='), source.indexOf("      if (workoutLocalStop && J.recordingRole === 'front')"));
  assert.match(natural, /route\('workout-feedback', workoutNaturalTimeoutMs\)/);
  assert.match(natural, /songEnds\.length === queue\.length/);
  assert.match(natural, /runEnds\[0\]\.end === 'completed'/);
  assert.doesNotMatch(natural, /holdUploads\(|select\(|button\(|endPlaylist\(|dispatchEvent\(/);
  assert.match(combined, /manifest\.partial === false && manifest\.reason === 'complete'/);
  assert.match(combined, /puts\.length === manifest\.chunks\.length/);
  assert.match(combined, /media\[0\]\.pauses === 0 && media\[0\]\.resumes === 0/);
  assert.doesNotMatch(combined, /track\.stop\(|\.cv\.stop\(|stopMenuCamera\(/, 'runner never stops borrowed CV tracks; native host owns handoff');
  assert.match(combined, /must\(`\$\{J\.j\} exactly one partial early end/);
  assert.match(source, /workoutPaired \? 'workout-paired-natural\.json' : 'workout-combined-natural\.json'/);
});

// Execute the existing XR selection body, not a second implementation. Controlled
// native-state updates here are source regression data, NEVER browser/input evidence.
const selectStart = source.indexOf('  const select = async (key, allowDisabled = false) => {');
assert.ok(selectStart > 0);
const xrSelectSource = source.slice(selectStart, source.indexOf('\n    } else {', selectStart)) + '\n    }\n  };';
const xrSelection = (hoverStates, allowDisabled = false) => {
  const target = { id: 'recording-back#0:39', disabled: allowDisabled, flash: 0,
    root: { getPosition: () => ({ x: 0, y: 1, z: -2 }) } };
  const nativeTarget = { name: target.id, hovered: false };
  const pressed = [], sleeps = [], waits = [], quaternions = [], inputs = [];
  const controller = { position: { set(x, y, z) { Object.assign(this, { x, y, z }); } },
    quaternion: { set(...values) { quaternions.push(values); } } };
  const select = vm.runInNewContext(`(() => { ${xrSelectSource} return select; })()`, {
    window: { __integration: { menu: { xr: { active: true }, hands: { targets: [nativeTarget] },
      context: { camera: { parent: { getPosition: () => ({ x: 0, y: 0, z: 0 }) } } } },
      round5: { kit: { items: [target] } } },
      __xrDevice: { position: { x: 0, y: 1.65, z: 0 }, controllers: { right: controller } } },
    target: async () => target, ev: async (fn, arg) => fn(arg), page: {}, J: { j: 'source-only' }, inputs,
    sleep: async ms => { sleeps.push(ms); }, must: (label, ok) => assert.ok(ok, label),
    trigger: async value => {
      if (value === 1 && !allowDisabled) assert.equal(nativeTarget.hovered, true, 'never press before actual predicate');
      pressed.push(value); if (value === 1) target.flash = 1;
    },
    until: async (_page, predicate, arg, timeout) => {
      waits.push(timeout);
      if (pressed.includes(1)) return Boolean(predicate(arg));
      for (const hovered of hoverStates) {
        nativeTarget.hovered = hovered;
        if (predicate(arg)) return true;
      }
      return false;
    },
  });
  return { run: () => select('recording-back', allowDisabled), pressed, sleeps, waits, quaternions, inputs };
};

test('source-executed XR selection waits for delayed native hover before its single trigger press', async () => {
  const actor = xrSelection([false, false, true]);
  await actor.run();
  assert.deepEqual(actor.pressed, [0, 1, 0]);
  assert.deepEqual(actor.sleeps, [200, 400, 150], 'keep established leave/settle/hold-release timing');
  assert.deepEqual(actor.waits, [6000, 6000], 'bounded hover and existing hold');
  assert.equal(actor.quaternions.length, 2, 'one leave and one genuine aim, no re-aim retry');
  assert.equal(actor.inputs.length, 1);
  assert.equal(actor.inputs[0].type, 'iwer-ray-trigger');
});

test('source-executed XR selection never presses or records success when native hover stays false', async () => {
  const actor = xrSelection([false, false, false]);
  await assert.rejects(actor.run(), /ray hovers recording-back/);
  assert.deepEqual(actor.pressed, [0]);
  assert.deepEqual(actor.sleeps, [200, 400]);
  assert.deepEqual(actor.waits, [6000]);
  assert.equal(actor.quaternions.length, 2);
  assert.equal(actor.inputs.length, 0);
});

test('source-executed XR disabled-target probe keeps its existing bounded hold path', async () => {
  const actor = xrSelection([], true);
  await actor.run();
  assert.deepEqual(actor.pressed, [0, 1, 0]);
  assert.deepEqual(actor.sleeps, [200, 400, 900, 150]);
  assert.deepEqual(actor.waits, [], 'disabled probe must not require hover or a successful selection');
  assert.equal(actor.inputs[0].disabled, true);
});
