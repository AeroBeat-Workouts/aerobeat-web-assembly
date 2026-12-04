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
  return { workoutPaired, workoutNatural, workoutLocalStop, workoutActualHitPause, workoutFrontInterruption };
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

test('only interruption outer deadline grows to cover actual API grace; other native limits unchanged', () => {
  const deadline = source.slice(source.indexOf('const journeyTimeoutMs ='), source.indexOf('      const timeout =', source.indexOf('const journeyTimeoutMs =')));
  const check = (journey, natural = false, interruption = false) => vm.runInNewContext(`(() => { ${deadline}; return journeyTimeoutMs; })()`,
    { journey, workoutNatural: natural, workoutFrontInterruption: interruption, workoutNaturalTimeoutMs: 3000000 });
  assert.equal(check('workout-recording'), 480000);
  assert.equal(check('workout-recording', true), 3900000);
  assert.equal(check('workout-recording', false, true), 1200000);
  assert.equal(check('vr-advance'), 720000);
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
