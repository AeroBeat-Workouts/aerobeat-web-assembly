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
  return { workoutPaired, workoutNatural, workoutLocalStop, workoutActualHitPause };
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
  assert.match(combined, /recordingFixture\.finalized\.partial === false && recordingFixture\.finalized\.reason === 'complete'/);
  assert.match(combined, /puts\.length === recordingFixture\.finalized\.chunks\.length/);
  assert.match(combined, /media\[0\]\.pauses === 0 && media\[0\]\.resumes === 0/);
  assert.match(combined, /else must\(`\$\{J\.j\} exactly one partial early end/);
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
