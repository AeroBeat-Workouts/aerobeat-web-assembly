// @ts-check
// Source-only driver checks. No credentials, browser, server, API or account fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { EventEmitter, getEventListeners } from 'node:events';
import { XRController } from 'iwer/lib/device/XRController.js';
import { GlobalSpace, metaQuestTouchPlus, oculusTouchV3 } from 'iwer';
import { createHands, HOLD_MS } from '../src/menu/hands.js';
import { toggle, bindMenuTheme } from '@aerobeat/web-ui/menu-kit';
import * as menuPrimitives from '@aerobeat/theme-frutiger-aqua/primitives';
import { featureProofConfig, installFeatureFailureSanitizer, installKneeFeatureInput, readKneeLockFeature, readPreviewViewsFeature, observeFeatureMediaPipeRequests, readPreviewFeatureIntent } from '../scripts/feature-proof-scenarios.mjs';
const source = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
const configSource = source.slice(source.indexOf('function accountCaptureConfig('), source.indexOf('\nconst accountCapture ='));
const config = vm.runInNewContext(`(${configSource})`);
const flags = (tier = 'free', cleared = true) => (key) => ({ 'round5-account': tier, 'round5-account-cleared': cleared })[key];
const selected = ['round5-account-capture'];

test('header retains the first saved webcam ID across a transient Home tracking gap', () => {
  const start = source.indexOf('const savedWebcamId =');
  const end = source.indexOf('const waitForWebcamId =', start);
  assert.ok(start > 0 && end > start);
  const profile = { units: 'projected_world', height: 1.7 };
  const c = { source: 'webcam', status: 'measured', tracking: true, fresh: true, calibrationId: 'first', measuredProfile: profile };
  const observe = vm.runInNewContext(`${source.slice(start, end)} savedWebcamId`, {
    window: { __integration: { round5: { route: 'home' }, game: { getBodyCalibrationSnapshot: () => c } } },
    localStorage: { getItem: () => JSON.stringify({ schemaVersion: 1, profiles: { webcam: profile } }) },
  });
  const first = observe(null);
  assert.equal(first, 'first');
  Object.assign(c, { tracking: false, calibrationId: null });
  assert.equal(observe(first), false);
  Object.assign(c, { tracking: true, calibrationId: first });
  assert.equal(observe(first), false);
  c.calibrationId = 'second';
  c.tracking = false;
  assert.equal(observe(first), false);
  c.tracking = true;
  c.measuredProfile = { ...profile, height: 1.8 };
  assert.equal(observe(first), false);
  c.measuredProfile = profile;
  assert.equal(observe(first), 'second');
  assert.match(source, /previous = await waitForWebcamId\(null\);[^]*?await snapshot\('home'\);[^]*?previous && await waitForWebcamId\(previous\)/);
});

test('webcam initial countdown requires the visible shared digit, not preparation or resume', () => {
  const start = source.indexOf('() => {', source.indexOf('hosted webcam reaches countdown'));
  const end = source.indexOf(', null, 30000)', start);
  assert.ok(start > 0 && end > start);
  const digit = { key: 'resume-countdown', alive: true, root: { enabled: true }, show: 1 };
  const round5 = { route: 'paused', kit: { items: [digit] } };
  const countdown = { reason: 'initial_start', value: 3 };
  const gameplay = { getSnapshot: () => ({ session: { state: 'countdown' }, countdown }) };
  const observe = vm.runInNewContext(`(${source.slice(start, end)})`, { window: { __integration: { round5, game: { graph: { gameplay } } } } });
  assert.equal(observe(), true);
  round5.route = 'between'; assert.equal(observe(), false);
  round5.route = 'paused'; digit.root.enabled = false; assert.equal(observe(), false);
  digit.root.enabled = true; countdown.reason = 'manual_resume'; assert.equal(observe(), false);
});

test('disabled Charts endpoint follows a completed webcam render without waiting on window frames in XR', async () => {
  const first = source.indexOf("const charts = await select('beatsaver-2', true);");
  const end = source.indexOf('must(`', first);
  assert.ok(first >= 0 && end > first);
  for (const vrMode of [false, true]) {
    let frame = 931;
    const observed = await vm.runInNewContext(`(async () => { ${source.slice(first, end)} return afterCharts; })()`, {
      vrMode, select: async () => ({ disabled: true }), ev: fn => fn(),
      requestAnimationFrame: fn => { assert.equal(vrMode, false); frame++; fn(); },
      probe: label => { assert.equal(label, 'after-charts'); return frame; },
    });
    assert.equal(observed, vrMode ? 931 : 933);
  }
});
const forbiddenEnv = new Proxy({}, { get() { throw new Error('must not read credentials'); } });

test('passive BeatSaver diagnostics retain real status/CORS headers and loading failure without interception or private data', async () => {
  const first = source.indexOf('async function observeBeatSaverNetwork('), last = source.indexOf('\nlet buildInfo', first);
  assert.ok(first > 0 && last > first);
  const observe = vm.runInNewContext(`(${source.slice(first, last)})`, { URL });
  const cdp = new EventEmitter(), commands = [], rows = [];
  cdp.send = async command => { commands.push(command); };
  await observe({ newCDPSession: async () => cdp }, {}, 'unit-only', rows);
  cdp.emit('Network.requestWillBeSent', { requestId: 'foreign', request: { url: 'https://api.aerobeat-workouts.com/v1/me', method: 'GET' } });
  assert.equal(rows.length, 0);
  cdp.emit('Network.requestWillBeSent', { requestId: 'blocked', request: { url: 'https://api.beatsaver.com/playlists/id/1301784/0?private=not-retained', method: 'GET' } });
  cdp.emit('Network.responseReceivedExtraInfo', { requestId: 'blocked', statusCode: 429, headers: { Server: 'nginx', 'Retry-After': '10', 'Set-Cookie': 'not-retained' } });
  cdp.emit('Network.loadingFailed', { requestId: 'blocked', errorText: 'net::ERR_FAILED', corsErrorStatus: { corsError: 'MissingAllowOriginHeader', failedParameter: '' } });
  assert.equal(rows[0].status, 429); assert.equal(rows[0].acao, null);
  assert.equal(rows[0].server, 'nginx'); assert.equal(rows[0].retryAfter, '10');
  assert.equal(rows[0].failure, 'net::ERR_FAILED'); assert.equal(rows[0].corsError.corsError, 'MissingAllowOriginHeader');
  cdp.emit('Network.requestWillBeSent', { requestId: 'ok', request: { url: 'https://api.beatsaver.com/maps/ids/22111', method: 'GET' } });
  cdp.emit('Network.responseReceivedExtraInfo', { requestId: 'ok', statusCode: 200, headers: { 'access-control-allow-origin': '*', server: 'nginx' } });
  assert.equal(rows[1].status, 200); assert.equal(rows[1].acao, '*'); assert.equal(rows[1].failure, null);
  assert.doesNotMatch(JSON.stringify(rows), /not-retained|Set-Cookie/u);
  assert.deepEqual(commands, ['Network.enable'], 'no cache/header/interception commands');
  assert.match(source, /pageErrors, beatSaverNetwork/u, 'retained even on journey failure in existing metrics.json');
});

// SOURCE ONLY: actual IWER controllers/frame-edge implementation; native calibration snapshots below are fixtures.
function gripButtonFixture(profile = metaQuestTouchPlus, nativePatch = {}, suppressEvents = false) {
  const space = new GlobalSpace(), controllers = Object.fromEntries(['left', 'right'].map(hand => [hand, new XRController(profile, hand, space)]));
  const session = new EventTarget(); session.inputSources = Object.values(controllers).map(c => c.inputSource);
  if (suppressEvents) session.dispatchEvent = () => true;
  const native = Object.freeze({ source: 'xr', status: 'measured', fresh: true, tracking: true, calibrationId: 'unit-native-id', ...nativePatch });
  const app = Object.assign(new EventEmitter(), { xr: { session } });
  const window = { __xrDevice: { controllers }, __integration: { round5: { route: 'setup-vr' }, menu: { xr: { active: true }, app },
    game: { getBodyCalibrationSnapshot: () => native } } };
  const first = source.indexOf('async function holdNativeCalibrationGripButtons('), last = source.indexOf('// Actual public PlayCanvas meshes', first);
  assert.ok(first > 0 && last > first);
  const must = (label, ok) => assert.ok(ok, label);
  const until = async (_page, predicate) => { for (let i = 0; i < 3; i++) {
    for (const c of Object.values(controllers)) c.onFrameStart({ session });
    app.emit('update');
    // Setup can return Home before Playwright observes the next frame.
    window.__integration.round5.route = 'home';
    window.__integration.game.getBodyCalibrationSnapshot = () => ({ ...native, fresh: false, tracking: false, calibrationId: null });
    if (predicate()) return true;
  } return false; };
  const hold = vm.runInNewContext(`(${source.slice(first, last)})`, { window, performance, must, until });
  const J = { j: 'source-only-grip', page: {}, ev: async fn => fn() };
  return { hold: () => hold(J), controllers, session, window, native };
}

test('native grip calibration procedure uses actual IWER squeeze button1/frame events for Quest2 and Quest3, then releases', async () => {
  for (const profile of [oculusTouchV3, metaQuestTouchPlus]) {
    const h = gripButtonFixture(profile), row = await h.hold();
    assert.ok(row.baseline.buttons.every(b => b.mapping === 'xr-standard' && b.value === 0 && !b.pressed));
    assert.ok(row.held.ready); assert.equal(row.held.native.calibrationId, h.native.calibrationId);
    assert.ok(row.held.buttons.every(b => b.value === 1 && b.pressed));
    assert.ok(row.released.ready); assert.ok(row.released.buttons.every(b => b.value === 0 && !b.pressed));
    for (const hand of ['left', 'right']) for (const type of ['squeezestart', 'squeeze', 'squeezeend']) {
      assert.equal(row.released.events.filter(e => e.hand === hand && e.type === type && e.sameSource).length, 1);
    }
    assert.equal(h.window.__round5GripHold, undefined);
    for (const type of ['squeezestart', 'squeeze', 'squeezeend']) assert.equal(getEventListeners(h.session, type).length, 0);
  }
  const setup = source.slice(source.indexOf("await select('setup-vr'); must"), source.indexOf('recorded camera fixture exists (no replacement pose/readiness)'));
  assert.match(setup, /const grip = await holdNativeCalibrationGripButtons\(J\);\s*inputs\.push\(grip\);\s*const s = grip\.held\.native;/u);
  assert.doesNotMatch(setup, /if \(vrSmoke \|\| workoutOnly\)/u, 'normal Round5 VR also performs genuine button-held native calibration');
  assert.doesNotMatch(source, /installNativeCvWorkerPoseActor|commandNativeCameraPose|calibration-tpose/u);
});

test('grip procedure rejects missing native events and unmeasured/stale/untracked/wrong-source calibration, releasing on failure', async () => {
  for (const [patch, suppress] of [[{ status: 'pending' }, false], [{ fresh: false }, false], [{ tracking: false }, false],
    [{ source: 'webcam' }, false], [{ calibrationId: null }, false], [{}, true]]) {
    const h = gripButtonFixture(metaQuestTouchPlus, patch, suppress);
    await assert.rejects(h.hold(), /actual L\/R squeeze/u);
    assert.ok(Object.values(h.controllers).every(c => c.inputSource.gamepad.buttons[1].value === 0 && !c.inputSource.gamepad.buttons[1].pressed));
    assert.equal(h.window.__round5GripHold, undefined);
    for (const type of ['squeezestart', 'squeeze', 'squeezeend']) assert.equal(getEventListeners(h.session, type).length, 0);
  }
});

function observedRequest(url, type = 'script') {
  return { url: () => url, resourceType: () => type,
    frame() { assert.fail('worker requests need not have a frame'); },
    headers() { assert.fail('observer must not inspect credential headers'); } };
}

test('MediaPipe observer attaches to context requests, including frame-less worker requests and every asset signature', () => {
  const context = new EventEmitter(), observation = observeFeatureMediaPipeRequests(context);
  assert.equal(context.listenerCount('request'), 1);
  assert.equal(observation.count, 0); assert.deepEqual(observation.requests, []); assert.equal(observation.truncated, false);
  const paths = ['MediaPipe/pose.js', 'TASKS-VISION/vision.js', 'VISION-BUNDLE.js', 'vision_bundle.mjs',
    'vision_wasm_internal.wasm', 'Pose-Landmarker.task', 'pose_landmarker_full.task'];
  for (const path of paths) context.emit('request', observedRequest(`https://assets.example.invalid/${path}`, 'worker'));
  context.emit('request', observedRequest('https://ODML.PA.GOOGLEAPIS.COM/v1/model', 'fetch'));
  assert.equal(observation.count, 8); assert.equal(observation.requests.length, 8);
  assert.deepEqual(observation.requests.map(r => r.resourceType), [...Array(7).fill('worker'), 'fetch']);
  assert.equal(observation.truncated, false);
});

test('MediaPipe observer ignores unrelated traffic and matches only safe URL host/path, never query or hash', () => {
  const context = new EventEmitter(), observation = observeFeatureMediaPipeRequests(context);
  for (const url of ['https://api.example.invalid/v1/maps', 'https://assets.example.invalid/music.ogg',
    'https://assets.example.invalid/chart?name=mediapipe', 'https://assets.example.invalid/plain#pose_landmarker',
    'https://mediapipe:password@assets.example.invalid/plain', 'not a URL']) context.emit('request', observedRequest(url));
  assert.equal(observation.count, 0); assert.deepEqual(observation.requests, []);
});

test('MediaPipe request evidence strips credentials/query/hash and redacts path JWTs without losing the asset', () => {
  const context = new EventEmitter(), observation = observeFeatureMediaPipeRequests(context);
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ0ZXN0LWFjdG9yIn0.abcdefghijklmnopqrstuv';
  context.emit('request', observedRequest(`https://private-user:private-password@assets.example.invalid/mediapipe/${jwt}/vision_wasm.wasm?token=private-query#private-fragment`, 'fetch'));
  assert.equal(observation.count, 1); assert.equal(observation.requests.length, 1);
  const row = observation.requests[0];
  assert.deepEqual(Object.keys(row).sort(), ['resourceType', 'url']); assert.equal(row.resourceType, 'fetch');
  assert.match(row.url, /mediapipe/iu); assert.match(row.url, /vision_wasm\.wasm/u);
  assert.doesNotMatch(row.url, /private-user|private-password|private-query|private-fragment|eyJhbGci|eyJzdWIi|abcdefghijklmnopqrstuv|[?#@]/u);
});

test('MediaPipe observation caps retained requests at100 but keeps exact count and truncation', () => {
  const context = new EventEmitter(), observation = observeFeatureMediaPipeRequests(context);
  for (let i = 0; i < 100; i++) context.emit('request', observedRequest(`https://assets.example.invalid/mediapipe/${i}.wasm`));
  assert.equal(observation.count, 100); assert.equal(observation.requests.length, 100); assert.equal(observation.truncated, false);
  for (let i = 100; i < 137; i++) context.emit('request', observedRequest(`https://assets.example.invalid/mediapipe/${i}.wasm`));
  context.emit('request', observedRequest('https://assets.example.invalid/unrelated.js'));
  assert.equal(observation.count, 137); assert.equal(observation.requests.length, 100); assert.equal(observation.truncated, true);
  assert.match(observation.requests.at(-1).url, /\/99\.wasm$/u);
});

test('context MediaPipe observation starts immediately after newContext before page creation/navigation, and zero gate follows Preview audio', () => {
  const start = source.indexOf('async function openJourney('), end = source.indexOf('const page = await context.newPage(', start);
  const setup = source.slice(start, end);
  assert.ok(start > 0 && end > start);
  assert.match(setup, /const context = await browser\.newContext\([^\n]+\);\s*const mediaPipeRequests = observeFeatureMediaPipeRequests\(context\);/u);
  assert.doesNotMatch(setup.slice(0, setup.indexOf('observeFeatureMediaPipeRequests(context)')), /\.goto\(|\.reload\(|\.newPage\(/u);
  const viewsStart = source.indexOf('    const runPreviewViews = async row => {');
  const viewsEnd = source.indexOf('    let baseline = null;', viewsStart);
  const views = source.slice(viewsStart, viewsEnd);
  assert.ok(views.indexOf('if (J.mediaPipeRequests.count !== 0)') > views.indexOf('row.audioAdvanced ='), 'zero assertion includes requests through actual audio progression');
  const afterViews = source.slice(viewsEnd);
  assert.doesNotMatch(afterViews, /mediaPipeRequests\.count\s*!==?\s*0/u, 'webcam diagnostics must not inherit a global zero-request gate');
});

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
  for (const code of ['const y4m = vrSmoke || nativeBriefMenu ? null : fakeCamera()', 'await startServer()', 'await chromium.connect(']) assert.ok(at < source.indexOf(code), code);
});
test('native brief CLI rejects string values before main and preserves absent/bare boolean behavior (source only)', () => {
  const start = source.indexOf('const args = process.argv.slice(2);');
  const end = source.indexOf('const vrSmoke =', start);
  assert.ok(start > 0 && end > start);
  assert.ok(end < source.indexOf('// ---------- main ----------'));
  const run = (valueArgs) => vm.runInNewContext(`(() => {${source.slice(start, end)}; return nativeBriefMenu;})()`, {
    process: { argv: ['node', 'runner', '--journey=round5-first-vertical', '--round5-mode=vr',
      'http://localhost:5173/integration.html', ...valueArgs], env: { AEROBEAT_E2E_BROWSER_WS: 'source-only-never-connected' } },
  });
  assert.equal(run([]), false);
  assert.equal(run(['--native-brief-menu']), true);
  for (const value of ['true', 'false', 'typo', '', ' true']) {
    assert.throws(() => run([`--native-brief-menu=${value}`]), /bare boolean flag/, value);
  }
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
test('flat diagnostics retain bounded native dwell history without selecting or reading credentials', () => {
  const marker = source.indexOf('// Observe actual hands/runtime state in both modes.');
  const start = source.indexOf('      const events = [], x = window.__integration;', marker);
  const end = source.indexOf('\n    });\n    // Temporary read-only dispatch diagnosis', start);
  assert.ok(marker > 0 && start > marker && end > start);
  assert.doesNotMatch(source.slice(marker, start), /if\s*\(vrMode\)/);
  let receive;
  const target = { name: 'setup-webcam#0:1', onSelect() { throw new Error('observer must not select'); } };
  const window = { __integration: {
    get auth() { throw new Error('observer must not read credentials'); },
    menu: { xr: { active: false }, hands: { onState(fn) { receive = fn; return () => {}; } }, moving: false, app: { graphicsDevice: { gl: { isContextLost: () => false } } } },
    round5: { route: 'setup', kit: { items: [] } },
  } };
  vm.runInNewContext(`(() => {${source.slice(start, end)}\n})()`, {
    window, document: { visibilityState: 'visible' }, performance: { now: () => 2000 }, Date: { now: () => 1000000 },
  });
  const state = { rects: [], ray: null, consumed: target, arming: null, hover: [target] };
  for (let i = 0; i < 600; i++) { window.__integration.round5.route = `observed-${i}`; receive(state); }
  const events = window.__round5RayObservation.events;
  assert.equal(events.length, 500);
  assert.equal(events[0].consumed, target.name); assert.equal(events[0].hover[0], target.name);
  assert.equal(events[0].epochMs, 1000000); assert.equal(events[0].route, 'observed-100');
  assert.equal(events.at(-1).route, 'observed-599');
});
test('flat pointer observation is bounded and preserves real pointer identity without dispatch', () => {
  const start = source.indexOf("      for (const type of ['pointermove', 'pointerdown', 'pointerup'])");
  const end = source.indexOf("      addEventListener('click'", start);
  assert.ok(start > 0 && end > start);
  const listeners = {}, window = { __round5ClickEvents: [], __integration: { round5: { route: 'setup' } } };
  vm.runInNewContext(source.slice(start, end), { window,
    addEventListener(type, callback, capture) { assert.equal(capture, true); listeners[type] = callback; },
    performance: { now: () => 520 }, Date: { now: () => 1000520 },
  });
  const event = { isTrusted: true, clientX: 610, clientY: 480, buttons: 0, pointerType: 'mouse' };
  for (let i = 0; i < 600; i++) listeners.pointermove(event);
  assert.equal(window.__round5ClickEvents.length, 500);
  const actual = window.__round5ClickEvents[0];
  assert.equal(actual.kind, 'actual-pointermove'); assert.equal(actual.trusted, true);
  assert.equal(actual.epochMs, 1000520); assert.equal(actual.buttons, 0); assert.equal(actual.route, 'setup');
  assert.equal(actual.x, 610); assert.equal(actual.y, 480);
});
test('desktop mouse requires passive hover then a fresh click, while tracked/disabled mouse retains native click', () => {
  const select = source.slice(source.indexOf('  const select = async (key,'), source.indexOf('  const snapshot = async (label)'));
  for (const phase of ['mouse-move-start', 'mouse-move-resolved', 'tracking-read-start', 'tracking-read-resolved', 'mouse-click-start', 'native-click-consumed']) assert.ok(select.includes(`mark('${phase}')`));
  assert.ok(select.includes('} : p, widthThemeSwap ? 60000 : 6000)'));
  assert.ok(select.includes("attempt.startedAt === attemptStartedAt && attempt.input === 'mouse' && attempt.consumed === true"));
  assert.ok(select.includes('if (allowDisabled || tracking) await page.mouse.click(p.x, p.y, { delay: 80 })'));
  assert.ok(!select.slice(select.indexOf('const mark = (phase)')).includes('?.hovered === true'));
  assert.ok(!select.includes('consumedByDwell'));
  assert.match(source, /rayEvents, lastAttempt/);
  assert.match(source, /inputs, inputAttempts, probes, popupChecks/);
});
// Execute the actual observer/target/select closures, not the runner or a browser.
function nativeDriver({ tracking = false, vr = false, key = vr ? 'between-pause' : 'setup-webcam', handsOverride = null, clock = null, onSleep = () => {}, onMove = () => {}, onWait = () => {}, onLateRead = () => {}, onClick = () => {} } = {}) {
  const id = `${key}#0:1`, calls = [], target = handsOverride?.targets[0] ?? { name: id, hovered: vr };
  const part = { id, key, alive: true, show: 1, want: 1,
    onSelect() { throw new Error('driver must never invoke the part callback'); },
    target: { live: true, blocked: false }, root: { getPosition: () => ({ x: 610, y: 480, z: -2 }) } };
  let receive, snapshotReads = 0, now = 100;
  const gameplay = { session: { state: 'countdown' }, countdown: { state: 'running', value: 3 } };
  part.label = 'Pause';
  const hands = handsOverride ?? { tracking, targets: [target], onState(fn) { receive = fn; return () => {}; },
    targetsOnScreen: () => ({ [id]: { left: 480, right: 740, top: 350, bottom: 610 } }) };
  const window = { __integration: { game: { graph: { gameplay: { getSnapshot() { snapshotReads++; return gameplay; } } } }, round5: { route: 'setup', kit: { items: [part] } }, menu: {
    hands, moving: false, xr: { active: vr }, context: { camera: { parent: { getPosition: () => ({ x: 0, y: 0, z: 0 }) }, camera: { worldToScreen: p => p } } },
    app: { graphicsDevice: { canvas: { width: 1600, height: 1000, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 1000 }) }, gl: { isContextLost: () => false } } },
  } } };
  window.__xrDevice = { position: { x: 0, y: 0, z: 0 }, controllers: { right: {
    position: { set(x, y, z) { Object.assign(this, { x, y, z }); } },
    quaternion: { set(x, y, z, w) { target.hovered = !(x === 0 && y === 1 && z === 0 && w === 0); emit({ ray: { pressed: false } }); } },
    updateButtonValue(_key, value) { calls.push(`trigger:${value}`); },
  } } };
  const emit = ({ consumed = null, armedAt = null, name = id, ray = null, tracked = tracking ? [] : null } = {}) => receive({
    rects: [], ray, tracked, consumed: consumed ? { name: consumed } : null,
    arming: armedAt === null ? null : { target: { name }, startedAt: armedAt }, hover: [target.hovered ? target : null],
  });
  const harness = { window, part, target, hands, emit, calls, gameplay, snapshotReads: () => snapshotReads };
  const context = vm.createContext({ window, document: { visibilityState: 'visible' },
    premiumVisible: async () => window.__integration.round5.kit.items.some(p => p.key === 'premium-tip'),
    performance: { now: () => clock ? clock() : now++ }, innerWidth: 1600, innerHeight: 1000,
    J: { j: 'round5-camera' }, round5Input: 'mouse', vrMode: vr, nativeBriefMenu: false, dailyProfile: false, betweenWaitCount: 0, inputAttempts: [], inputs: [],
    ev: async (fn, arg) => {
      const result = fn(arg);
      // Model transport latency AFTER the old final false consumption read.
      if (fn.toString().includes('attempt.consumed === true') && !result) onLateRead(harness);
      return result;
    },
    until: async (_page, fn, arg, timeout) => {
      // Drive held input once; the post-release read must not synthesize a second press.
      if ((vr && calls.at(-1) === 'trigger:0') || ![550, 6000, 60000].includes(timeout) || !fn.toString().includes('attempt.consumed === true')) return Boolean(fn(arg));
      calls.push(vr ? 'ray-wait' : 'click-wait'); onWait(harness);
      const result = Boolean(fn(arg));
      if (!result) { onLateRead(harness); return Boolean(fn(arg)); }
      return result;
    },
    must: (name, value) => { if (!value) throw new Error(name); }, sleep: async (ms) => onSleep(ms, harness),
    rest: async () => { calls.push('rest'); },
    page: { mouse: { move: async () => { calls.push('move'); target.hovered = true; onMove(harness); }, click: async () => { calls.push('click'); onClick(harness); } } },
  });
  const marker = source.indexOf('// Observe actual hands/runtime state in both modes.');
  const start = source.indexOf('      const events = [], x = window.__integration;', marker);
  const end = source.indexOf('\n    });\n    // Temporary read-only dispatch diagnosis', start);
  vm.runInContext(`(() => {${source.slice(start, end)}\n})()`, context);
  const targetStart = source.indexOf('  const target = async (key,');
  const targetSource = source.slice(targetStart, source.indexOf('  const trigger =', targetStart));
  const selectSource = source.slice(source.indexOf('  const select = async (key,'), source.indexOf('  const snapshot = async (label)'));
  const triggerSource = source.slice(source.indexOf('  const trigger =', targetStart), source.indexOf('  const grips =', targetStart));
  vm.runInContext(`${targetSource}\n${triggerSource}\n${selectSource}\nglobalThis.runSelect = select; globalThis.readTarget = target;`, context);
  return { ...harness, context, run: (disabled = false) => context.runSelect(key, disabled) };
}

function dispatchClick({ window, emit, part }) {
  const canvas = window.__integration.menu.app.graphicsDevice.canvas;
  window.__round5RayObservation.record('click', null, { isTrusted: true, currentTarget: canvas, composedPath: () => [canvas] });
  emit({ consumed: part.id });
}

test('tracked-camera native click attribution requires trusted current exact eligible dispatch and actual emitted consumption', async () => {
  for (const guard of [null, 'untrusted', 'wrong-canvas', 'wrong-id', 'retired', 'disabled', 'blocked', 'hidden',
    'stale-click', 'replaced-attempt', 'changed-start', 'expired-dispatch', 'capture-only', 'missing-consumption', 'disposed']) {
    const h = nativeDriver({ tracking: true, key: 'camera-continue', onClick(h) {
      const { window, part, emit } = h, o = window.__round5RayObservation;
      Object.assign(part, { hidden: false, disabled: false, removing: false });
      window.__integration.round5.route = 'setup-webcam';
      emit();
      if (guard === 'retired') { part.removing = true; part.want = 0; }
      if (['disabled', 'hidden'].includes(guard)) part[guard] = true;
      if (guard === 'blocked') part.target.blocked = true;
      if (guard === 'stale-click') o.attempt.startedAt = Infinity;
      const canvas = window.__integration.menu.app.graphicsDevice.canvas;
      const event = { isTrusted: guard !== 'untrusted', currentTarget: window,
        composedPath: () => guard === 'wrong-canvas' ? [] : [canvas] };
      o.record('click', null, event);
      if (guard === 'replaced-attempt') o.attempt = { ...o.attempt };
      if (guard === 'changed-start') o.attempt.startedAt++;
      event.currentTarget = guard === 'expired-dispatch' ? null : guard === 'capture-only' ? window : canvas;
      if (guard === 'disposed') o.dispose();
      // These are supplied native states, not fabricated acceptance or callback execution.
      part.removing = true; part.want = 0; window.__integration.round5.route = 'home';
      if (guard !== 'missing-consumption') emit({ consumed: guard === 'wrong-id' ? 'other#1' : part.id });
    } });
    await h.run();
    const o = h.window.__round5RayObservation;
    assert.equal(o.attempt.consumed, guard === null, guard ?? 'actual emitted consumption');
    assert.equal(o.events.some(e => e.input === 'click'), guard === null, guard ?? 'exact click emission');
    if (guard === null) {
      assert.equal(o.attempt.input, 'mouse');
      assert.equal(o.attempt.nativeConsumption.currentHold.consumedTargetId, h.part.id);
      assert.equal(o.attempt.timeline.some(e => e.kind === 'consume' && e.route === 'home'), true);
    }
  }
});

test('width-only flat theme swap retains actual full consume across kit teardown and requires the new world without XR requests', async () => {
  for (const failure of [null, 'wrong-world', 'short-hold', 'requests-changed', 'wrong-id', 'stale-attempt', 'no-consume']) {
    let now = 100, world = 'frutiger-aqua';
    const h = nativeDriver({ key: 'theme-switch', clock: () => now, onClick(h) {
      now = failure === 'short-hold' ? 200 : 750;
      dispatchClick(h);
      const a = h.window.__round5RayObservation.attempt;
      if (failure === 'wrong-id') a.id = 'old-theme-switch';
      if (failure === 'stale-attempt') a.startedAt--;
      if (failure === 'no-consume') a.consumed = false;
      world = failure === 'wrong-world' ? 'frutiger-aqua' : 'frutiger-aero';
      if (failure === 'requests-changed') h.window.__xrRec.calls.push('immersive-vr');
      h.window.__integration.round5.kit = null;
      h.window.__round5RayObservation.record = () => { throw new Error('native retired kit unavailable'); };
    } });
    h.context.widthWorldSmoke = true;
    h.window.__integration.registry = { current: () => ({ id: world }) };
    h.window.__xrRec = { calls: ['immersive-vr'], ends: 1 };
    const run = () => h.context.runSelect('theme-switch', false, null, false, 'frutiger-aero');
    if (failure) await assert.rejects(run(), /fresh native mouse click selects theme-switch/);
    else { await run(); assert.ok(h.calls.includes('rest')); }
    assert.equal(h.calls.filter(c => c === 'click').length, 1);
  }
  const ordinary = nativeDriver({ key: 'theme-switch' });
  ordinary.context.widthWorldSmoke = false;
  await assert.rejects(ordinary.context.runSelect('theme-switch', false, null, false, 'frutiger-aero'), /width-smoke-only/);
});

for (const missing of ['no cache', 'old generation', 'outside left', 'outside right', 'outside top', 'outside bottom']) {
  test(`flat interactive readiness refuses ${missing} before any input`, async () => {
    const h = nativeDriver({ key: 'hud-pause' });
    const rect = { left: 480, right: 740, top: 350, bottom: 610 };
    if (missing === 'outside left') rect.left = 611;
    if (missing === 'outside right') rect.right = 609;
    if (missing === 'outside top') rect.top = 481;
    if (missing === 'outside bottom') rect.bottom = 479;
    h.hands.targetsOnScreen = () => missing === 'no cache' ? {} : { [missing === 'old generation' ? 'hud-pause#0:0' : h.part.id]: rect };
    await assert.rejects(h.run(), /native part hud-pause is ready/);
    assert.deepEqual(h.calls, []);
    assert.equal(h.window.__round5RayObservation.attempt, null);
  });
}
for (const exemption of ['XR', 'allowDisabled', 'noninteractive']) {
  test(`geometry readiness preserves existing ${exemption} semantics`, async () => {
    const h = nativeDriver({ vr: exemption === 'XR' });
    h.hands.targetsOnScreen = () => ({});
    if (exemption === 'allowDisabled') h.part.disabled = true;
    if (exemption === 'noninteractive') { delete h.part.onSelect; h.part.target.live = false; }
    const result = await h.context.readTarget(h.part.key, exemption === 'allowDisabled');
    assert.equal(result.id, h.part.id);
    assert.equal(result.nativeHitRect, null);
    assert.equal(result.inNativeHit, exemption !== 'noninteractive');
    assert.deepEqual(h.calls, []);
  });
}
test('the unchanged final geometry guard still refuses a cache entry lost after readiness', async () => {
  const h = nativeDriver({ key: 'hud-pause' });
  const publications = [h.hands.targetsOnScreen(), {}];
  h.hands.targetsOnScreen = () => publications.shift() ?? {};
  await assert.rejects(h.run(), /hud-pause projects inside the genuine viewport\/native target/);
  assert.deepEqual(h.calls, []);
});
test('flat readiness waits for actual native cache publication, not just a visible current root', async (t) => {
  class Vec3 { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } set(x, y, z) { Object.assign(this, { x, y, z }); return this; } copy(p) { return this.set(p.x, p.y, p.z); } }
  class BoundingBox { copy(b) { Object.assign(this, b); return this; } getMin() { return this.min; } getMax() { return this.max; } }
  const canvas = new EventTarget(); canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const app = new EventEmitter(); app.graphicsDevice = { canvas };
  const hands = createHands({ Vec3, BoundingBox }, app, null, { project: (p, out) => out.copy(p) });
  t.after(() => hands.destroy());
  const entity = { enabled: false };
  const bounds = { min: new Vec3(480, 350, 0.9), max: new Vec3(740, 610, 1.1) };
  hands.register('hud-pause#0:1', { findComponents: () => [{ enabled: true, entity, meshInstances: [{ aabb: bounds }] }] }, { onSelect() { assert.fail('readiness must never select'); } });
  const h = nativeDriver({ key: 'hud-pause', handsOverride: hands });
  app.emit('update');
  await assert.rejects(h.run(), /native part hud-pause is ready/);
  entity.enabled = true;
  await assert.rejects(h.run(), /native part hud-pause is ready/, 'root visibility does not replace the cached publication');
  app.emit('update');
  const result = await h.context.readTarget('hud-pause');
  assert.equal(result.id, h.part.id); assert.equal(result.inNativeHit, true);
  assert.deepEqual({ ...result.nativeHitRect }, hands.targetsOnScreen()[h.part.id]);
  assert.deepEqual(h.calls, []);
});

test('source-only XR polling without a native selectstart event cannot select', async (t) => {
  class Vec3 { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { Object.assign(this, { x, y, z }); return this; } copy(p) { return this.set(p.x, p.y, p.z); } }
  class BoundingBox { copy(b) { Object.assign(this, b); return this; } getMin() { return this.min; } getMax() { return this.max; } }
  let now = 1000, pressed = false, away = false, selections = 0;
  t.mock.method(performance, 'now', () => now);
  const canvas = new EventTarget(); canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const app = new EventEmitter(); app.graphicsDevice = { canvas };
  const hands = createHands({ Vec3, BoundingBox }, app, null, { project: (p, out) => out.copy(p) });
  t.after(() => hands.destroy());
  const entity = { enabled: true };
  const bounds = { min: new Vec3(480, 350, 0.9), max: new Vec3(740, 610, 1.1) };
  hands.register('between-pause#0:1', { findComponents: () => [{ enabled: true, entity, meshInstances: [{ aabb: bounds }] }] }, { onSelect() { selections++; } });
  const frame = () => {
    // Only native geometry eligibility expires. No countdown/session/product action is injected.
    entity.enabled = now < 1900;
    hands.setRay({ x: away ? -10000 : 610, y: away ? -10000 : 480, pressed }); app.emit('update');
  };
  const advance = (ms) => { for (let i = 0; i < ms; i++) { now++; frame(); } };
  const h = nativeDriver({ vr: true, handsOverride: hands, clock: () => now, onSleep: advance, onWait() {
    advance(HOLD_MS); assert.equal(selections, 0, 'frame polling has no actual selectstart and cannot select');
  } });
  const controller = h.window.__xrDevice.controllers.right;
  controller.quaternion.set = (x, y, z, w) => { away = x === 0 && y === 1 && z === 0 && w === 0; frame(); };
  controller.updateButtonValue = (_key, value) => { pressed = Boolean(value); frame(); };
  const readsBeforeFrames = h.snapshotReads();
  for (let i = 0; i < 510; i++) { hands.setRay({ x: i, y: 480, pressed: false }); app.emit('update'); }
  assert.equal(h.snapshotReads(), readsBeforeFrames);
  assert.equal(h.window.__round5RayObservation.events.length, 500);
  frame();
  await assert.rejects(h.run(), /completed trigger hold between-pause/);
  assert.equal(HOLD_MS, 520); assert.equal(selections, 0);
  assert.equal(h.window.__round5RayObservation.attempt.consumed, false);
  const trace = h.window.__round5RayObservation.attempt.timeline;
  assert.equal(trace.find((e) => e.kind === 'trigger-press').ms, 1000);
  assert.equal(trace.some((e) => e.kind === 'consume'), false);
  assert.equal(h.gameplay.session.state, 'countdown', 'fixture never calls or fabricates application pause');
});

test('XR handoff cannot press before real release-clear and exact-target hover', async () => {
  for (const notReady of ['pressed', 'arming', 'consumed', 'hover', 'wrong-target']) {
    const h = nativeDriver({ vr: true });
    const controller = h.window.__xrDevice.controllers.right;
    const set = controller.quaternion.set;
    controller.quaternion.set = (x, y, z, w) => {
      const away = x === 0 && y === 1 && z === 0 && w === 0;
      if (notReady === 'wrong-target' && away) { set(x, y, z, w); return; }
      h.target.hovered = notReady === 'hover';
      h.emit({ ray: { pressed: notReady === 'pressed' },
        armedAt: notReady === 'arming' ? 110 : null, consumed: notReady === 'consumed' ? h.part.id : null });
      if (notReady === 'wrong-target') h.hands.targets.push({ name: 'other#1', hovered: true });
    };
    await assert.rejects(h.run(), notReady === 'wrong-target' ? /ray hovers between-pause/ : /native ray release clears before between-pause/);
    assert.ok(!h.calls.includes('trigger:1'), notReady);
  }
});

test('width-only native XR exit accepts the same fresh full ray hold plus actual end, never stale/short/wrong attempts', async () => {
  for (const failure of [null, 'no-end', 'still-active', 'second-request', 'short', 'wrong-attempt', 'no-hover', 'wrong-route']) {
    let now = 1000;
    const h = nativeDriver({ vr: true, key: 'v2-utility-mode', clock: () => now, onWait({ window, part }) {
      now += failure === 'short' ? 519 : 600;
      window.__integration.menu.xr.active = failure === 'still-active';
      window.__integration.round5.route = failure === 'wrong-route' ? 'setup-vr' : 'home';
      window.__integration.round5.kit.items = []; // Native exit retired the clicked target.
      window.__xrRec.ends = failure === 'no-end' ? 0 : 1;
      if (failure === 'second-request') window.__xrRec.calls.push('immersive-vr');
      const attempt = window.__round5RayObservation.attempt;
      assert.equal(attempt.consumed, false, 'native exit can retire before eligible consumption retention');
      if (failure === 'wrong-attempt') attempt.id = `${part.id}-stale`;
      if (failure === 'no-hover') attempt.timeline = attempt.timeline.filter(e => e.kind !== 'ray-hover');
    } });
    h.context.widthWorldSmoke = true;
    h.window.__xrRec = { calls: ['immersive-vr'], ends: 0 };
    h.window.__integration.round5.route = 'home';
    const run = () => h.context.runSelect('v2-utility-mode', false, null, true);
    if (failure) await assert.rejects(run(), /completed trigger hold v2-utility-mode/, failure);
    else await run();
    assert.equal(h.calls.at(-1), 'trigger:0', 'success and failure both release ordinary native trigger');
  }
  const h = nativeDriver({ vr: true, key: 'v2-utility-mode' });
  h.context.widthWorldSmoke = false;
  await assert.rejects(h.context.runSelect('v2-utility-mode', false, null, true), /width-smoke-only/);
  assert.ok(!h.calls.includes('trigger:1'));
});

test('XR scroll tap needs exact same-attempt native consumption on release, not route change', async () => {
  for (const outcome of ['tap', 'wrong-target', 'stale', 'navigation-only']) {
    const h = nativeDriver({ vr: true, key: 'v2-card-0-0' });
    const controller = h.window.__xrDevice.controllers.right, original = controller.updateButtonValue;
    controller.updateButtonValue = (key, value) => {
      original(key, value);
      if (value || !h.calls.includes('trigger:1')) return;
      h.window.__integration.round5.route = 'preview';
      if (outcome === 'stale') h.window.__round5RayObservation.attempt.startedAt++;
      if (outcome !== 'navigation-only') h.emit({ ray: { pressed: true }, consumed: outcome === 'wrong-target' ? 'other' : h.part.id });
    };
    if (outcome === 'tap') await h.run();
    else await assert.rejects(h.run(), /completed trigger hold v2-card-0-0/);
    assert.deepEqual(h.calls.filter(c => c.startsWith('trigger:')), ['trigger:0', 'trigger:1', 'trigger:0']);
  }
});

test('XR target retirement without fresh native consumption cannot complete a trigger hold', async () => {
  for (const outcome of ['absent', 'removing', 'flash', 'locked-tip']) {
    const h = nativeDriver({ vr: true, onWait({ part, window }) {
      if (outcome === 'absent') window.__integration.round5.kit.items = [];
      if (outcome === 'removing') part.removing = true;
      if (outcome === 'flash') part.flash = 1;
      if (outcome === 'locked-tip') { part.locked = true; window.__integration.round5.kit.items.push({ key: 'premium-tip' }); }
    } });
    await assert.rejects(h.run(), /completed trigger hold between-pause/, outcome);
    assert.equal(h.calls.at(-1), 'trigger:0', 'failed holds still release the actual trigger');
  }
});

test('XR locked difficulty rejects Premium visible before trigger press', async () => {
  const h = nativeDriver({ vr: true, key: 'opt-difficulty' });
  h.part.locked = true;
  h.window.__integration.round5.kit.items.push({ key: 'premium-tip' });
  await assert.rejects(h.run(), /ray hover alone cannot open Premium/);
  assert.ok(!h.calls.includes('trigger:1'));
});

test('XR fresh native consumption passes after frame cap, including locked targets, with bounded action state', async () => {
  for (const locked of [false, true]) {
    const h = nativeDriver({ vr: true, tracking: locked, key: locked ? 'opt-difficulty' : 'between-pause', onWait({ emit, snapshotReads, part, window, gameplay }) {
      const before = snapshotReads();
      for (let i = 0; i < 510; i++) emit({ ray: { x: i, pressed: false } });
      assert.equal(snapshotReads(), before, 'ordinary XR frames must not read gameplay snapshots');
      emit({ armedAt: h.context.performance.now(), ray: { pressed: true } });
      gameplay.session.state = 'paused_manual'; gameplay.countdown = { state: 'cancelled', value: null };
      part.label = 'Resume';
      if (locked) window.__integration.round5.kit.items.push({ key: 'premium-tip' });
      emit({ consumed: part.id, ray: { pressed: true } });
      if (!locked) part.removing = true;
    } });
    h.part.locked = locked;
    await h.run();
    const o = h.window.__round5RayObservation, attempt = o.attempt, timeline = [...attempt.timeline];
    assert.equal(o.events.length, 500);
    assert.equal(attempt.consumed, true); assert.equal(attempt.input, 'ray');
    assert.deepEqual(timeline.map((e) => e.kind), ['trigger-release', 'ray-clear', 'ray-hover', 'trigger-press', 'consume', 'trigger-release']);
    assert.equal(timeline[1].hovered, false);
    assert.equal(timeline[2].hovered, true);
    assert.equal(timeline[3].session, 'countdown'); assert.equal(timeline[3].countdown.value, 3);
    assert.equal(timeline[3].label, 'Pause');
    assert.equal(timeline[4].session, 'paused_manual'); assert.equal(timeline[4].countdown.value, null);
    assert.equal(timeline[4].label, 'Resume'); assert.equal(timeline[4].consumed, true);
    assert.equal(timeline[5].session, 'paused_manual');
    for (let i = 1; i < timeline.length; i++) assert.ok(timeline[i].ms > timeline[i - 1].ms);
    for (let i = 0; i < 20; i++) await vm.runInContext('trigger(0)', h.context);
    assert.equal(attempt.timeline.length, 8); assert.equal(o.events.length, 500);
    assert.equal(h.calls.filter((call) => call === 'trigger:1').length, 1);
    assert.ok(!h.calls.includes('click'));
  }
});

test('fresh native mouse and XR evidence cannot satisfy the other input branch', async () => {
  for (const vr of [false, true]) {
    const ray = vr ? null : { pressed: true };
    const h = nativeDriver({ vr, onWait({ emit, part }) {
      emit({ armedAt: h.context.performance.now(), ray }); emit({ consumed: part.id, ray });
    } });
    await assert.rejects(h.run(), vr ? /completed trigger hold between-pause/ : /fresh native mouse click selects setup-webcam/);
    assert.equal(h.window.__round5RayObservation.attempt.consumed, true);
    assert.equal(h.window.__round5RayObservation.attempt.input, vr ? 'mouse' : 'ray');
    assert.equal(h.calls.includes('click'), !vr);
  }
});

test('XR disabled probes retain their native trigger protocol without requiring consumption', async () => {
  const h = nativeDriver({ vr: true }); h.part.disabled = true;
  await h.run(true);
  assert.deepEqual(h.calls, ['trigger:0', 'trigger:1', 'trigger:0']);
  assert.equal(h.window.__round5RayObservation.attempt.consumed, false);
});

test('XR stale, wrong-ID, pre-attempt, ineligible and input-mismatched consumption cannot complete a hold', async () => {
  for (const guard of ['absent-arm', 'stale-arm', 'wrong-id', 'wrong-attempt', 'held', 'disabled', 'blocked', 'hidden', 'removing', 'not-live', 'unpressed', 'mouse-arm', 'mouse-consume']) {
    const h = nativeDriver({ vr: true, onWait({ emit, part, window }) {
      const attempt = window.__round5RayObservation.attempt;
      // These are dwell-arm negatives, not a fresh native released-hover/press edge.
      emit({ ray: null });
      const armRay = guard === 'mouse-arm' ? null : { pressed: true };
      if (guard === 'held') emit({ consumed: part.id, ray: armRay });
      if (guard === 'disabled') part.disabled = true;
      if (guard === 'blocked') part.target.blocked = true;
      if (guard === 'hidden') part.hidden = true;
      if (guard === 'removing') part.removing = true;
      if (guard === 'not-live') part.target.live = false;
      if (guard !== 'absent-arm') emit({ armedAt: guard === 'stale-arm' ? 90 : h.context.performance.now(), ray: armRay,
        ...(guard === 'held' ? { consumed: part.id } : {}) });
      emit({ consumed: guard === 'wrong-id' ? 'other#1' : part.id,
        ray: guard === 'mouse-consume' ? null : { pressed: guard !== 'unpressed' } });
      if (guard === 'wrong-attempt') attempt.startedAt++;
      part.removing = true;
    } });
    await assert.rejects(h.run(), /completed trigger hold between-pause/, guard);
    assert.equal(h.calls.at(-1), 'trigger:0');
  }
});

test('source-only immediate native press accepts same-target consumption without dwell arming, including action retirement', async () => {
  for (const delayed of [false, true]) {
    const h = nativeDriver({ vr: true, key: 'enter-vr', onWait({ emit, part, window }) {
      for (let i = 0; i < 510; i++) {
        window.__integration.round5.route = `sample-${i}`; emit({ ray: { pressed: false } });
      }
      if (delayed) emit({ ray: { pressed: true } });
      // The real action may retire/disable its own target before public onState.
      part.removing = true; part.disabled = true; part.flash = 1;
      window.__integration.round5.route = 'home';
      emit({ consumed: part.id, ray: { pressed: true } });
    } });
    await h.run();
    const o = h.window.__round5RayObservation;
    assert.equal(o.attempt.consumed, true); assert.equal(o.attempt.input, 'ray');
    assert.equal(o.attempt.timeline.filter(e => e.kind === 'consume').length, 1);
    assert.ok(o.events.every(event => event.arming === null));
    assert.equal(o.events.length, 500); assert.ok(!h.calls.includes('click'));
  }
});

test('source-only immediate native oracle rejects missing consumption, ineligible hover, stale press and held transfer', async () => {
  for (const guard of ['no-consumption', 'disabled', 'native-disabled', 'blocked', 'hidden', 'removing', 'not-live',
    'not-alive', 'fading', 'not-wanted', 'stale-ready', 'stale-attempt', 'held-transfer', 'wrong-consumption', 'unpressed', 'tracked-only']) {
    const h = nativeDriver({ vr: true, key: 'enter-vr', onWait({ emit, part, target, window }) {
      const o = window.__round5RayObservation;
      if (guard === 'disabled') part.disabled = true;
      if (guard === 'native-disabled') target.disabled = true;
      if (guard === 'blocked') part.target.blocked = true;
      if (guard === 'hidden') part.hidden = true;
      if (guard === 'removing') part.removing = true;
      if (guard === 'not-live') part.target.live = false;
      if (guard === 'not-alive') part.alive = false;
      if (guard === 'fading') part.show = 0.5;
      if (guard === 'not-wanted') part.want = 0;
      if (guard === 'held-transfer') target.hovered = false;
      emit({ ray: { pressed: false } });
      if (guard === 'stale-ready') o.attempt.startedAt++;
      emit({ ray: { pressed: true } });
      if (guard === 'stale-attempt') o.attempt = { ...o.attempt, consumed: false };
      if (guard === 'held-transfer') { target.hovered = true; emit({ ray: { pressed: true } }); }
      if (guard === 'wrong-consumption') {
        emit({ consumed: 'other#1', ray: { pressed: true } });
        emit({ ray: { pressed: true } });
      }
      // Neither Home nor removal alone is native activation proof.
      window.__integration.round5.route = 'home'; part.removing = true;
      emit({ consumed: guard === 'no-consumption' ? null : part.id,
        ray: guard === 'tracked-only' ? null : { pressed: guard !== 'unpressed' }, tracked: guard === 'tracked-only' ? [] : null });
      assert.notEqual(o.attempt.consumed, true, guard);
    } });
    await assert.rejects(h.run(), /completed trigger hold enter-vr/, guard);
    assert.equal(h.calls.at(-1), 'trigger:0', guard);
  }
});

test('last attempt retains bounded consume/read/click state after frame cap without per-frame snapshots', async () => {
  const h = nativeDriver({ onMove({ emit, snapshotReads, window }) {
    const before = snapshotReads();
    for (let i = 0; i < 510; i++) { window.__integration.round5.route = `sample-${i}`; emit(); }
    assert.equal(snapshotReads(), before, 'ordinary frames must not read gameplay snapshots');
  }, onClick: dispatchClick });
  await h.run();
  const attempt = h.window.__round5RayObservation.attempt;
  assert.equal(h.window.__round5RayObservation.events.length, 500);
  assert.equal(attempt.timeline[0].kind, 'click');
  assert.equal(attempt.timeline[1].kind, 'consume');
  assert.equal(attempt.timeline[0].session, 'countdown');
  assert.equal(attempt.timeline[0].countdown.value, 3);
  assert.equal(attempt.timeline[0].countdown.state, 'running');
  assert.equal(attempt.timeline[0].label, 'Pause');
  assert.equal(attempt.lastRead.kind, 'last-read');
  assert.equal(attempt.lastRead.consumed, true);
  assert.ok(attempt.lastRead.ms > attempt.timeline[0].ms);

  // Execute the existing passive native-canvas click listener, not a product callback.
  const listeners = {};
  Object.assign(h.context, { addEventListener(type, fn) { listeners[type] = fn; },
    queueMicrotask: (fn) => fn(), requestAnimationFrame: (fn) => fn() });
  h.window.__round5ClickEvents = [];
  const start = source.indexOf("      addEventListener('click', (e) => {", source.indexOf('await page.addInitScript(() => {', source.indexOf('const select = async (key,')));
  const end = source.indexOf('\n    });', start);
  assert.ok(start > 0 && end > start);
  vm.runInContext(source.slice(start, end), h.context);
  h.part.label = 'Resume'; h.gameplay.session.state = 'paused_manual';
  h.gameplay.countdown = { state: 'cancelled', value: null };
  const canvas = h.window.__integration.menu.app.graphicsDevice.canvas;
  const event = { isTrusted: true, clientX: 610, clientY: 480, composedPath: () => [canvas] };
  listeners.click(event);
  const click = attempt.timeline.at(-1);
  assert.equal(click.kind, 'click'); assert.equal(click.session, 'paused_manual');
  assert.equal(click.countdown.state, 'cancelled'); assert.equal(click.countdown.value, null);
  assert.equal(click.label, 'Resume'); assert.ok(click.ms > attempt.lastRead.ms);
  for (let i = 0; i < 20; i++) listeners.click(event);
  assert.equal(attempt.timeline.length, 8);
  assert.equal(h.window.__round5RayObservation.events.length, 500);
  assert.match(source, /attempt: o\?\.attempt \?\? null/);
});

test('unexpected hover consumption rejects before click even after history cap', async () => {
  const h = nativeDriver({ onMove({ emit, window, part, hands }) {
    for (let i = 0; i < 510; i++) { window.__integration.round5.route = `sample-${i}`; emit(); }
    emit({ armedAt: 110 });
    part.removing = true; part.flash = 1; window.__integration.round5.route = 'setup-webcam';
    hands.targets.length = 0; emit({ consumed: part.id });
  } });
  await assert.rejects(h.run(), /mouse hovers/);
  assert.equal(h.window.__round5RayObservation.events.length, 500);
  assert.equal(h.window.__round5RayObservation.attempt.consumed, true);
  assert.deepEqual(h.calls, ['move']);
});

test('stale, wrong-ID, pre-attempt arm, absent and same held consumption reject retired-target gate', async () => {
  for (const scenario of ['stale', 'wrong', 'pre-arm', 'absent', 'held']) {
    const h = nativeDriver({ onMove({ emit, window, part, hands }) {
      if (scenario === 'wrong') { emit({ armedAt: 110, name: 'other' }); emit({ consumed: 'other' }); }
      if (scenario === 'pre-arm') { emit({ armedAt: 90 }); emit({ consumed: part.id }); }
      if (scenario === 'held') emit({ consumed: part.id });
      if (scenario === 'stale') window.__round5RayObservation.attempt = { id: part.id, startedAt: 99, consumed: true };
      hands.targets.length = 0; window.__integration.round5.route = 'setup-webcam'; // Route alone is insufficient.
    } });
    if (scenario === 'held') { h.emit({ armedAt: 90 }); h.emit({ consumed: h.part.id }); }
    await assert.rejects(h.run(), /mouse hovers setup-webcam/, scenario);
    assert.ok(!h.calls.includes('click'), scenario);
  }
});

test('late native consumption after a false read cannot be followed by an obsolete mouse click', async () => {
  let selections = 0;
  const h = nativeDriver({
    onMove({ target, emit }) { target.hovered = true; emit({ armedAt: 110 }); },
    onSleep(ms, { emit, part }) { if (ms === 650) { selections++; emit({ consumed: part.id }); } },
    onClick() { selections++; },
  });
  await assert.rejects(h.run(), /passive mouse hover/);
  assert.equal(selections, 1, 'one test intent must not become a native dwell plus a later click');
  assert.ok(!h.calls.includes('click'));
});

test('live hover alone never counts as a selection or falls back to a second gesture', async () => {
  const h = nativeDriver({ onMove({ target }) { target.hovered = true; } });
  await assert.rejects(h.run(), /fresh native mouse click selects setup-webcam/);
  assert.deepEqual(h.calls, ['move', 'click', 'click-wait']);
});

test('dwell consumption after click cannot substitute for native click dispatch', async () => {
  const h = nativeDriver({ onWait({ emit, part, hands }) {
    emit({ armedAt: 110 }); part.removing = true; hands.targets.length = 0; emit({ consumed: part.id });
  } });
  await assert.rejects(h.run(), /fresh native mouse click selects setup-webcam/);
});

test('disabled and camera-tracking branches preserve parallel click without hover requirement', async () => {
  for (const tracking of [false, true]) {
    const h = nativeDriver({ tracking, onMove({ emit, part }) { emit({ armedAt: 110 }); emit({ consumed: part.id }); } });
    if (!tracking) h.part.disabled = true;
    await h.run(!tracking);
    assert.deepEqual(h.calls, ['move', 'click', 'rest']);
    assert.equal(h.window.__round5RayObservation.attempt.consumed, false);
  }
});

test('blocked, disabled, hidden, removing, not-live and ray/tracked arms cannot satisfy fresh dwell', async () => {
  for (const guard of ['blocked', 'disabled', 'hidden', 'removing', 'not-live', 'ray', 'tracked']) {
    const h = nativeDriver({ onMove({ emit, part, hands }) {
      if (guard === 'blocked') part.target.blocked = true;
      else if (guard === 'not-live') part.target.live = false;
      else if (!['ray', 'tracked'].includes(guard)) part[guard] = true;
      emit({ armedAt: 110 });
      emit({ consumed: part.id, ray: guard === 'ray' ? {} : null, tracked: guard === 'tracked' ? [] : null });
      hands.targets.length = 0;
    } });
    await assert.rejects(h.run(), /mouse hovers setup-webcam/, guard);
    assert.equal(h.window.__round5RayObservation.attempt.consumed, false, guard);
  }
});

test('only full first-vertical with the actual Between flag gets the approved outer budget, beside existing vr-advance', () => {
  const start = source.indexOf('      const timeoutMinutes =');
  const end = source.indexOf('      const timeout =', start);
  const selector = source.slice(start, end);
  for (const [journey, flags, expected] of [
    ['round5-first-vertical', ['--round5-between'], 12],
    ['round5-first-vertical', [], 8],
    ['round5-first-vertical', ['--round5-between=false'], 8],
    ['round5-startup', ['--round5-between'], 8],
    ['round5-account-capture', ['--round5-between'], 8],
    ['round5-camera', ['--round5-between'], 8],
    ['round5-settings-version', ['--round5-between'], 8],
    ['home', ['--round5-between'], 8],
    ['vr-advance', [], 12],
    ['vr-advance', ['--round5-between'], 12],
  ]) {
    const minutes = vm.runInNewContext(`(() => { ${selector}; return timeoutMinutes; })()`, { journey, process: { argv: ['node', 'driver', ...flags] } });
    assert.equal(minutes, expected, `${journey} ${flags.join(' ')}`);
  }
  const timeout = source.slice(end, source.indexOf('      await Promise.race', end));
  assert.match(timeout, /journey timed out after \$\{timeoutMinutes\} min/);
  assert.match(timeout, /timeoutMinutes \* 60000/);
});

test('startup-only is opt-in and reuses actual native startup through playing, never full-flow acceptance', () => {
  const defaults = source.slice(source.indexOf('const ALL ='), source.indexOf(';', source.indexOf('const ALL =')) + 1);
  assert.equal(vm.runInNewContext(`(() => { ${defaults}; return ALL.includes('round5-startup'); })()`), false);
  assert.match(source, /j === 'round5-startup'/);
  assert.match(source, /'round5-startup': round5FirstVertical/);
  assert.match(source, /OPTIONS\['round5-startup'\] = OPTIONS\['round5-first-vertical'\]/);
  const start = source.indexOf('async function round5FirstVertical(');
  const flow = source.slice(start, source.indexOf('const shot =', start));
  assert.match(flow, /startupOnly = J\.j === 'round5-startup'/);
  const skipped = flow.slice(flow.indexOf('if (!startupOnly && !vrSmoke) {'), flow.indexOf("await sameWorld(startupOnly ? 'startup preview'"));
  assert.match(skipped, /pressPreview\('preview-report'\)/); assert.match(skipped, /pressPreview\('preview-difficulty'\)/); assert.match(skipped, /pressPreview\('preview-mod-noObstacles'\)/);
  assert.doesNotMatch(skipped, /select\('play'\)|waitForRun/);
  const cut = flow.indexOf("if (startupOnly) { noErrors(J, 'startup-only:");
  assert.ok(flow.indexOf("await waitForRun(J, 'play'") < cut && flow.indexOf('actual calibration reaches playing (never forced ready)') < cut);
  assert.ok(cut < flow.indexOf("if (process.argv.includes('--round5-between'))"));
  assert.match(flow.slice(cut, cut + 130), /return;/);
  assert.match(flow, /startupOnly \? 'startup-only' : 'first-vertical'/);
  assert.match(source, /SCOPE startup-only:[^\n]*NOT full first-vertical\/Between\/flows/);
  assert.match(source, /diagnostic scope startup-only \(not full first-vertical\/Between\/flows\)/);
  const state = source.slice(source.indexOf('const gameState ='), source.indexOf('/** After Play'));
  assert.match(state, /g\.getSnapshot\(\)\.interaction/);
  assert.doesNotMatch(state, /g\.pendingSessionAction|g\.activeSessionAction/);
});

test('first hosted scene failure retains already-read startup diagnostics without relaxing the guard or timeout', async () => {
  // Exercise only the real driver failure formatter, not simulated gameplay/startup.
  const state = { state: 'calibrating', startup: { requested: false, cv: { state: 'starting' } }, error: 'diagnostic-marker' };
  const scene = { hostedFlat: true, started: false, sameApp: true, menuCanvas: true, gameCanvas: false, environment: false, menuHidden: true, nativeGameplayUi: false };
  const checks = [], waits = [];
  const code = source.slice(source.indexOf('async function waitForRun('), source.indexOf('/** The library holds'));
  const wait = vm.runInNewContext(`(${code})`, {
    until: async (_page, _read, purpose, timeout) => { waits.push([purpose, timeout]); return false; },
    gameState: async () => state,
    must(label, pass, info) { checks.push({ label, pass, info }); if (!pass) throw new Error(label); },
  });
  await assert.rejects(wait({ j: 'source-check', page: null, ev: async () => scene }, 'play', 'explicit Play'), /shares the menu world/);
  assert.deepEqual(waits, [['play', 150000]]); assert.equal(checks.length, 1); assert.equal(checks[0].pass, false);
  assert.deepEqual(JSON.parse(checks[0].info), { scene, state });
  const finalProbe = source.slice(source.indexOf("    if (label === 'final-or-failure') {"), source.indexOf('    probes.push({ label, ...state });'));
  assert.match(finalProbe, /const actual = await gameState\(J, true\)/);
  assert.match(finalProbe, /startup: actual\.startup, error: actual\.error, note: actual\.note/);
});

test('source-only initial XR entry checks actual activity for every path, independently of brief mode', async () => {
  const guard = "if (!await ev(() => window.__integration.menu.xr.active)) await select('enter-vr');";
  assert.equal(source.split(guard).length - 1, 3, 'first entry, width re-entry and returning reload');
  assert.doesNotMatch(source, /!nativeBriefMenu\s*\|\|\s*!await ev\(\(\) => window\.__integration\.menu\.xr\.active/);
  for (const nativeBriefMenu of [false, true]) for (const active of [false, true]) {
    const calls = [];
    await vm.runInNewContext(`(async () => { ${guard} })()`, {
      nativeBriefMenu, window: { __integration: { menu: { xr: { active } } } },
      ev: async read => read(), select: async key => calls.push(key)
    });
    assert.deepEqual(calls, active ? [] : ['enter-vr']);
  }
  const entry = source.indexOf(guard, source.indexOf('async function round5FirstVertical'));
  const measured = source.indexOf('native pre-Home controller T-pose is measured and current', entry);
  const continued = source.indexOf('native setup reaches Home with real content', measured);
  assert.ok(entry > 0 && measured > entry && continued > measured);
  assert.doesNotMatch(source.slice(measured, continued), /select\('enter-vr'\)/);
  assert.match(source.slice(entry, measured), /holdNativeCalibrationGripButtons\(J\)/);
  assert.match(source.slice(measured, continued), /s\.status === 'measured'.*s\.fresh === true.*s\.tracking === true.*s\.calibrationId/s);
});

test('source-only final native sample retains owner/Input/freshness and CSS button scope without raw poses', async () => {
  const style = { display: 'block', visibility: 'visible', opacity: '1' };
  const body = { hidden: false, style, classList: { contains: () => false } };
  const button = (host, visibility = 'visible') => ({ hidden: false, textContent: 'Enter VR',
    parentElement: host, style: { ...style, visibility }, getBoundingClientRect: () => ({ width: 80, height: 30 }) });
  let bodyReads = 0, modelReads = 0;
  const graph = { gameplay: { getSnapshot: () => ({ session: { state: 'idle' } }) },
    cv: { getStatus: () => ({ running: true, poseFrameCount: 400 }),
      getLatestPoseFrame: () => ({ timestampMs: 950, landmarks: ['RAW_POSE_MUST_NOT_ESCAPE'] }) },
    video: { describeStatus: () => ({ readabilityState: 'readable' }) },
    input: { getCalibrationModel: () => { modelReads++; return { timestampMs: 950, calibrationState: 'holding',
      readiness: 'calibrating', invalidationReason: 'tracking_lost', freshCalibrationRequired: true,
      sourceIdentity: 'camera-current', bounds: { secretPose: 'RAW_MODEL_MUST_NOT_ESCAPE' },
      interpretation: { calibrationDefaults: { trackingLossPauseMs: 100 } } }; },
      captureBodyMetrics: () => null } };
  const owner = Object.freeze({ source: 'webcam', status: 'pending', running: false, graph,
    cameraIdentity: 'camera-prior', measuredAt: -Infinity, lastPoseTimestamp: 900 });
  const g = { graph, bodyCalibration: owner, lastCameraIdentity: 'camera-current', hidden: false, parentElement: body,
    style: { ...style, visibility: 'hidden' }, getSnapshot: () => ({ interaction: {} }),
    getBodyCalibrationSnapshot: () => { bodyReads++; return { source: 'webcam', status: 'pending', fresh: false, tracking: false }; } };
  const documentButton = button(body), shadowButton = button(g, 'hidden');
  g.shadowRoot = { querySelectorAll: () => [shadowButton] };
  const code = source.slice(source.indexOf('const gameState ='), source.indexOf('/** After Play'));
  const read = vm.runInNewContext(`(() => { ${code}; return gameState; })()`, {
    window: { __integration: { round5: { route: 'setup-webcam' }, state: {} } },
    document: { hidden: false, body, querySelector: () => g, querySelectorAll: () => [documentButton],
      getElementById: () => ({ hidden: true }) },
    performance: { now: () => 1000 }, getComputedStyle: element => element.style
  });
  const J = { ev: async (fn, arg) => fn(arg) };
  assert.equal((await read(J)).startup.calibration, undefined);
  assert.equal(bodyReads, 0); assert.equal(modelReads, 0, 'ordinary snapshots do not add calibration reads');
  const actual = JSON.parse(JSON.stringify(await read(J, true)));
  assert.equal(actual.startup.cv.poses, 400);
  const c = actual.startup.calibration;
  assert.equal(c.body.status, 'pending'); assert.equal(c.owner.running, false); assert.equal(c.owner.graphCurrent, true);
  assert.equal(c.owner.measuredAt, null); assert.equal(c.owner.cameraIdentity, 'camera-prior');
  assert.equal(c.cameraIdentity, 'camera-current'); assert.equal(c.latestPoseTimestampMs, 950); assert.equal(c.poseAgeMs, 50);
  assert.equal(c.input.model.readiness, 'calibrating'); assert.equal(c.input.model.invalidationReason, 'tracking_lost');
  assert.equal(c.input.model.trackingLossPauseMs, 100); assert.equal(c.input.metrics, null);
  assert.equal(actual.startup.domVrButtons.count, 2); assert.equal(actual.startup.domVrButtons.cssVisibleCount, 1);
  assert.deepEqual(actual.startup.domVrButtons.buttons.map(b => b.owner), ['document', 'aero-game.shadowRoot']);
  assert.equal(actual.startup.domVrButtons.buttons[1].hostVisibility, 'hidden');
  assert.doesNotMatch(JSON.stringify(actual), /RAW_POSE|RAW_MODEL|landmarks|secretPose/);
  body.style = { ...style, opacity: '0' };
  assert.equal((await read(J, true)).startup.domVrButtons.cssVisibleCount, 0, 'CSS-hidden ancestor is retained');
  g.bodyCalibration = null; graph.cv.getLatestPoseFrame = () => null;
  const absent = (await read(J, true)).startup.calibration;
  assert.equal(absent.owner, null); assert.equal(absent.latestPoseTimestampMs, null); assert.equal(absent.poseAgeMs, null);
  assert.equal(g.lastCameraIdentity, 'camera-current'); assert.equal(owner.running, false, 'passive sampling does not restart an owner');
});

test('natural Between drive admits XR through unchanged native selection, checks fresh three and restores the shared XR HUD', () => {
  const start = source.indexOf("    if (process.argv.includes('--round5-between')) {");
  const flow = source.slice(start, source.indexOf("      await checkSecondaryButtons('playing');", start));
  assert.doesNotMatch(flow, /!vrMode\s*&&|game\.(pause|resume)\(|startRun\(|dispatchEvent\(|\.fulfill\(/);
  assert.equal((flow.match(/await select\('between-pause'\)/g) ?? []).length, 2);
  assert.match(flow, /g\.countdown\?\.value === 3/);
  assert.match(flow, /await sameWorld\('native Between paused', true\)/);
  assert.match(flow, /next\.position === 1 && next\.map !== outgoingMap && next\.outgoing === outgoingMap/);
  assert.match(flow, /x\.round5\.route === 'playing' && x\.menu\.xr\.active/);
  assert.match(flow, /window\.__xrRec\.calls\.length === 1 && window\.__xrRec\.ends === 0/);
});

test('XR Pause uses genuine native Resume and explicit Exit to Results', () => {
  const start = source.indexOf('const pauseWithStick =');
  const flow = source.slice(source.lastIndexOf('    if (vrMode) {', start), source.indexOf('    } else {', start));
  assert.equal((flow.match(/await pauseWithStick\(\)/g) ?? []).length, 2);
  assert.match(flow, /updateButtonValue\('thumbstick', v\)/);
  assert.match(flow, /await stick\(1\)[\s\S]*stickPauseHold\?\.progress > 0[\s\S]*paused_manual[\s\S]*finally \{ await stick\(0\)/);
  assert.match(flow, /await select\('pause-exit'\)/);
  assert.equal((flow.match(/await select\('pause-resume'\)/g) ?? []).length, 1);
  for (const key of ['pause-panel', 'pause-resume', 'pause-exit', 'pause-restart', 'pause-recalibrate', 'pause-next', 'pause-audio-0-left', 'pause-audio-0-right', 'pause-audio-1-left', 'pause-audio-1-right']) assert.ok(flow.includes(`'${key}'`));
  assert.ok(flow.includes("Boolean(part('pause-next').disabled) === !run.queue[run.position + 1]"));
  assert.ok(flow.indexOf("snapshot('paused')") < flow.indexOf("select('pause-resume')"));
  assert.ok(flow.indexOf("select('pause-resume')") < flow.indexOf('second HUD Pause holds'));
  assert.match(flow, /await sameWorld\('native XR Pause UI resumed', true\)/);
  assert.match(flow, /await route\('results', 20000\)/);
  assert.match(flow, /result\.map === map && result\.end === 'stopped'[\s\S]*?result\.requests === 1 && result\.ends === 0/);
  assert.doesNotMatch(flow, /game\.(pause|resume|stop|endHostedPlay)\(|dispatchEvent\(|\.fulfill\(/);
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

test('daily shader metadata observes one actual 32x32 pre-XR postrender, not flat draws; missing helper stays unknown', () => {
  const start = source.indexOf('function installDailyMenuShaderObserver() {');
  const code = source.slice(start, source.indexOf('// ---------- main ----------', start));
  assert.doesNotMatch(code.replace(/\/\/[^\n]*/gu, ''), /requestAnimationFrame|requestSession|\.render\(|\.update\(|getShaderVariant\(|compile\(|getParameter\(|startXr\(|\.ready\s*=(?!=)/);
  for (const helperObserved of [true, false]) {
    const app = new EventEmitter(), xr = new EventEmitter(); xr.active = false; app.xr = xr;
    const camera = { renderTarget: null }, device = { id: 4, shaders: [{ id: 1, name: 'flat-ui', ready: true }] };
    app.graphicsDevice = device; app.root = { findComponents: () => [] };
    const context = vm.createContext({ window: { __integration: {
      menu: { app, xr, context: { camera: { camera } } }, round5: { kit: { items: [] } },
      game: { graph: { renderer: { app: { graphicsDevice: device } } } },
    } }, performance: { now: () => 100 } });
    vm.runInContext(`${code}; installDailyMenuShaderObserver(); installDailyMenuShaderObserver();`, context);
    const rec = context.window.__dailyMenuShaderEntry;
    assert.equal(rec.snapshots.length, 1); assert.equal(app.listenerCount('postrender'), 1);
    assert.equal(xr.listenerCount('update'), 1);
    // Ordinary restored-null flat draws and nonmatching resource geometry are not the helper.
    app.emit('postrender');
    camera.renderTarget = { width: 64, height: 32 }; app.emit('postrender');
    camera.renderTarget = { width: 32, height: 64 }; app.emit('postrender');
    assert.equal(rec.snapshots.length, 1); assert.match(rec.offscreenObservation, /^unknown:/);
    if (helperObserved) {
      const target = { width: 32, height: 32, colorBuffer: { width: 32, height: 32 },
        get name() { assert.fail('target names are not resource identity'); } };
      camera.renderTarget = target;
      device.shaders.push({ id: 2, name: 'ExitStandard-ImmediateLine-prewarmed', ready: true });
      app.emit('postrender'); app.emit('postrender');
      assert.equal(camera.renderTarget, target, 'observer never changes the actual camera target');
      assert.equal(rec.snapshots.length, 2); assert.equal(app.listenerCount('postrender'), 0);
      assert.match(rec.offscreenObservation, /^observed:/);
      const checkpoint = rec.snapshots[1];
      assert.equal(checkpoint.phase, 'after-observed-32x32-offscreen-render');
      assert.equal(checkpoint.actualXrUpdates, 0); assert.equal(checkpoint.xrActive, false);
      assert.deepEqual(JSON.parse(JSON.stringify(checkpoint.observedRenderTarget)), {
        nonNull: true, width: 32, height: 32, colorBufferWidth: 32, colorBufferHeight: 32,
      });
      assert.equal(checkpoint.menu.shaders.at(-1).id, 2);
    }
    camera.renderTarget = null; app.emit('postrender'); // Actual helper restores flat target.
    xr.emit('update'); assert.equal(rec.xrUpdates, 0);
    xr.active = true;
    for (let frame = 1; frame <= 2; frame++) {
      xr.emit('update', { neverRetainFrame: true });
      app.emit('postrender');
      assert.equal(rec.snapshots.at(-1).phase, `after-actual-xr-render-${frame}`);
      assert.equal(rec.snapshots.at(-1).sameDevice, true);
    }
    xr.emit('update'); app.emit('postrender');
    assert.equal(rec.snapshots.length, helperObserved ? 4 : 3);
    assert.equal(xr.listenerCount('update'), 0); assert.equal(app.listenerCount('postrender'), 0);
    assert.doesNotMatch(JSON.stringify(rec), /neverRetainFrame/);
    if (!helperObserved) {
      assert.match(rec.offscreenObservation, /^unknown:/);
      assert.equal(rec.snapshots.some(s => s.phase === 'after-observed-32x32-offscreen-render'), false);
    }
  }
});

test('width-world smoke is opt-in cleared admin VR Boxing only and does not change daily defaults', () => {
  const config = source.slice(source.indexOf('const widthWorldSmoke ='), source.indexOf('// Urgent exact-day'));
  const run = (flags, kind = 'admin-on', mode = 'vr', play = 'boxing') => vm.runInNewContext(`${config};widthWorldSmoke`, {
    flag: key => flags[key], workoutAccount: { kind }, round5Mode: mode, round5PlayMode: play, journeys: ['workout-entitlements'],
  });
  assert.equal(run({}), false);
  const flags = { 'width-world-smoke': true, 'workout-account-cleared': true };
  assert.equal(run(flags), true);
  for (const kind of ['guest', 'free', 'admin-off']) assert.throws(() => run(flags, kind), /requires/);
  assert.throws(() => run({ ...flags, 'workout-account-cleared': false }), /requires/);
  assert.throws(() => run({ ...flags, 'today-daily': '2026-12-08' }), /requires/);
  assert.throws(() => run(flags, 'admin-on', 'flat'), /requires/);
  assert.throws(() => run(flags, 'admin-on', 'vr', 'flow'), /requires/);
});

test('width geometry measures actual public mesh and world transform, not configured width; metric unknown stays unknown', () => {
  const code = source.slice(source.indexOf('function readWidthWorldGeometry() {'), source.indexOf('// Passive metadata only'));
  const vector = { x: 1, y: 1, z: 1 }, matrix = scale => ({ data: [scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1] });
  const node = { name: 'track-0', enabled: true, parent: null, getLocalScale: () => vector, getWorldTransform: () => matrix(.6) };
  const mesh = { aabb: { halfExtents: { x: 2.1, y: .1, z: 36 } }, primitive: [{ count: 12 }], vertexBuffer: { numVertices: 8 } };
  const component = { enabled: true, entity: node, meshInstances: [{ node, mesh }] };
  node.findComponents = () => [component];
  const root = { findByName: () => node, findComponents: () => [component], getWorldTransform: () => matrix(1 / 2.5) };
  const app = { root: { findByName: () => root }, xr: { session: {} } }, profile = { units: 'm', armSpanM: 1.7 }, rig = {};
  const renderer = { app, xrRigState: { scale: 2.5 } };
  const safety = { ready: true, freshCalibrationRequired: false };
  const presentation = { playCalibrationId: 'native-play', bodyMetricsProfile: profile, calibration: { cellMetres: .4 }, lostSinceMs: null };
  const before = { snapshot: { source: 'xr', status: 'measured', fresh: true, tracking: true, calibrationId: 'native-before', measuredProfile: profile }, app, rig, xrSession: app.xr.session, world: 'frutiger-aqua' };
  const context = vm.createContext({ window: { __integration: { registry: { current: () => ({ id: 'frutiger-aqua' }) },
    round5: { route: 'playing' }, state: { mode: 'game' }, menu: { app, rig, xr: { active: true } },
    game: { graph: { renderer, gameplay: { getSnapshot: () => ({ session: { state: 'playing', calibrationId: 'native-play' }, safety }) } }, xrPresentation: presentation,
      getBodyCalibrationSnapshot: () => ({ source: 'xr', status: 'pending', fresh: false, tracking: false, calibrationId: null, measuredProfile: profile }) },
  }, __widthPrePlay: before, __xrRec: { calls: ['immersive-vr'], ends: 0 } } });
  const read = () => vm.runInContext(`${code};readWidthWorldGeometry()`, context);
  assert.equal(read().widthMetres, 2.52); assert.equal(read().calibration.observedArmSpan, 1.7);
  assert.equal(read().calibration.status, 'pending'); assert.equal(read().calibration.fresh, false); assert.equal(read().calibration.tracking, false);
  assert.equal(read().beforePlayCalibration.status, 'measured'); assert.equal(read().beforePlayCalibration.fresh, true);
  assert.equal(read().playCalibration.sameProfile, true); assert.equal(read().playCalibration.committed, true);
  for (const [object, key, value] of [[before.snapshot, 'fresh', false], [before.snapshot, 'tracking', false], [before.snapshot, 'status', 'pending'], [before, 'xrSession', {}], [presentation, 'bodyMetricsProfile', { ...profile }], [presentation, 'playCalibrationId', 'wrong'], [safety, 'ready', false], [safety, 'freshCalibrationRequired', true]]) {
    const original = object[key]; object[key] = value;
    assert.equal(read().widthMetres, null, `mismatched ${key} stays unknown`); object[key] = original;
  }
  assert.equal(read().trackMeshes[0].primitiveIndexCounts[0], 12);
  node.getWorldTransform = () => matrix(.7);
  assert.ok(Math.abs(read().widthMetres - 2.94) < .00001, 'large/native width is observed rather than forced to minimum');
  delete renderer.xrRigState;
  assert.equal(read().widthMetres, null); assert.match(read().widthStatus, /^unknown:/);
  assert.equal(read().trackMeshes[0].renderedWidthAlongMeshX, 2.94);
});

test('width smoke native sequence visits four worlds and uses real calibration/Play/Pause/Exit without natural-run shortcuts', async () => {
  const start = source.indexOf('  const checkSettingsThenCalibrate = async () => {');
  const code = source.slice(start, source.indexOf('  const runReturningPrelude =', start));
  assert.doesNotMatch(code, /setApiToken|startRun\(|requestSession|seek|nextSong|setSnapshot|setBody|captureBodyMetrics/);
  const selected = [], screenshots = [], calls = [];
  let world = 'frutiger-aqua', preview = world, offset = 0, current = 'home', active = true, state = 'playing', saved;
  const catalog = ['frutiger-aqua', 'winter-holidays', 'winter-style-1', 'winter-style-2', 'new-years', 'ny-style-1', 'ny-style-2', 'frutiger-aero', 'aero-1', 'aero-2', 'aero-3', 'aero-4', 'aero-5'];
  const context = vm.createContext({ J: { j: 'width-vm' }, prefix: 'width', outDir: '/owned', path: { join: (...args) => args.join('/') },
    writeFileSync: (_file, body) => { saved = JSON.parse(body); }, sleep: async () => {}, page: {},
    must: (label, result) => assert.ok(result, label), route: async id => current === id,
    until: async () => true, installNativeObservation: async () => {}, target: async () => ({}),
    grips: async (l, r) => {
      assert.equal(l[0], -.85); assert.equal(r[0], .85);
      assert.equal(active, false, 'tracked calibration input is prepared BEFORE native XR entry');
      assert.equal(current, 'setup-vr'); assert.equal(selected.at(-1), 'v2-utility-calibrate');
      calls.push('tracked-input');
    },
    snapshot: async label => screenshots.push(label), readWidthWorldGeometry: () => ({}),
    button: async key => { assert.equal(key, 'b-button'); calls.push('pause'); },
    ev: async (fn, arg) => {
      const text = String(fn);
      if (text.includes('parts = [...x.round5.kit.items]')) { const index = catalog.indexOf(arg); return { visible: index >= offset && index < offset + 3, count: catalog.length, canDown: offset < catalog.length - 3 }; }
      if (text.includes('registry.current().id !== id')) return world !== arg;
      if (text.includes('window.__widthPrePlay =')) { calls.push('native-pre-play-observation'); return; }
      if (text.includes('!window.__integration.state.run')) return true;
      if (text.includes('window.__integration.menu.xr.active')) return active;
      if (text.includes('lastResult')) return true;
      return { world, trackEnabled: true, trackMeshes: [{}], widthMetres: 2.52 };
    },
    select: async key => {
      selected.push(key);
      if (key === 'v2-utility-mode') active = false;
      if (key === 'v2-settings-theme') { current = 'themes'; offset = 0; preview = world; }
      if (key === 'theme-down') { assert.ok(offset < catalog.length - 3); offset++; }
      if (key.startsWith('theme-row-')) { const id = key.slice(10), index = catalog.indexOf(id); assert.ok(index >= offset && index < offset + 3, 'hidden rows cannot be selected'); preview = id; }
      if (key === 'theme-switch') { assert.equal(active, false); assert.notEqual(preview, world); world = preview; }
      if (key === 'v2-nav-home' || key === 'results-home') current = 'home';
      if (key === 'v2-nav-settings') current = 'settings';
      if (key === 'v2-friends-empty') { assert.equal(current, 'home'); current = 'friends'; }
      if (key === 'v2-utility-calibrate') current = 'setup-vr';
      if (key === 'enter-vr') {
        if (!active) assert.equal(calls.at(-1), 'tracked-input', 'native calibration input must precede FIRST XR samples');
        if (active) current = 'home'; active = true;
      }
      if (key === 'pause-exit') { current = 'results'; state = 'stopped'; }
    },
  });
  await vm.runInContext(`${code};runWidthWorldSmoke()`, context);
  assert.equal(saved.worlds.length, 4); assert.equal(screenshots.length, 8);
  assert.equal(selected.filter(key => key === 'theme-down').length, 7, 'Aero needs five native increments and NY needs two');
  assert.equal(selected.filter(key => key === 'theme-switch').length, 3, 'row only previews; current Aqua needs no switch');
  assert.equal(calls.filter(key => key === 'native-pre-play-observation').length, 4);
  for (const theme of ['frutiger-aqua', 'frutiger-aero', 'winter-holidays', 'new-years']) assert.ok(selected.includes(`theme-row-${theme}`));
  assert.equal(selected.filter(key => key === 'preview-workout-cta').length, 4);
  assert.equal(selected.filter(key => key === 'pause-exit').length, 4);
  assert.equal(selected.filter(key => key === 'v2-utility-mode').length, 4);
  assert.equal(calls.filter(key => key === 'tracked-input').length, 4);
  assert.equal(selected.includes('v2-settings-input'), false);
  assert.equal(selected.filter(key => key === 'v2-utility-calibrate').length, 4);
  const appSource = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(appSource, /if \(id === "input"\) requestRecalibration\(\)/);
  assert.match(appSource, /calibrationUi\.recalibrating = true/);
  assert.match(appSource, /!calibrationUi\.recalibrating && compatible \? calibrationProfile\.metrics\(\)/);
  assert.equal(state, 'stopped');
});

test('feature picks failures capture only bounded safe response and request selector/map/build without reading headers', async () => {
  const page = new EventEmitter();
  const code = source.slice(source.indexOf('  const dailyNetwork ='), source.indexOf("  page.on('worker'"));
  const { dailyNetwork, dailyPending } = vm.runInNewContext(`(()=>{${code}; return {dailyNetwork,dailyPending};})()`, { page, todayDaily: '2026-12-09', featureProof: { scenarios: ['mixed'] }, URL, installFeatureFailureSanitizer });
  dailyNetwork.build = { assembly: 'real-build' };
  const secret = 'TEST-CREDENTIAL-MUST-NOT-LEAK';
  page.emit('response', { url: () => 'https://api.aerobeat-workouts.com/v1/picks', status: () => 400,
    headers: () => { throw new Error('never inspect headers'); },
    request: () => ({ method: () => 'POST', headers: () => { throw new Error('never inspect auth headers'); },
      postDataJSON: () => ({ provider: 'beatsaver', mapId: '751f', via: secret, token: secret,
        recipe: { musicalVariants: { profile: 'selected-v1', mode: 'mixed', lane: 'off', knees: true }, token: secret } }) }),
    json: async () => ({ code: 'invalid_recipe', error: 'bad_request', message: `Bearer ${secret} https://signed.example/audio?token=${secret}`,
      details: { issues: [{ code: 'invalid_value', path: ['recipe','musicalVariants'], message: 'Unsupported selected recipe' }], authorization: secret }, authorization: secret }),
  });
  await Promise.all([...dailyPending]);
  const row = JSON.parse(JSON.stringify(dailyNetwork.traffic[0]));
  assert.equal(row.status, 400); assert.equal(row.failure.code, 'invalid_recipe');
  assert.deepEqual(Object.keys(row.failure).sort(), ['code','details_safe','error','message']);
  assert.deepEqual(row.request, { musicalVariants: { profile: 'selected-v1', mode: 'mixed', lane: 'off', knees: true }, build: { assembly: 'real-build' }, map: { provider: 'beatsaver', mapId: '751f' } });
  assert.ok(!JSON.stringify(row).includes(secret)); assert.ok(!JSON.stringify(row).includes('signed.example'));
  assert.equal(row.failure.details_safe.issues[0].code, 'invalid_value');
  const sanitize = installFeatureFailureSanitizer();
  const bounded = sanitize({ message: 'x'.repeat(9000), details_safe: Array(100).fill({ message: 'y'.repeat(9000) }) });
  assert.ok(JSON.stringify(bounded).length < 4096);
});

test('knee-lock observes pending native request selectors without recording headers, tokens or unrelated traffic', () => {
  const page = new EventEmitter();
  const code = source.slice(source.indexOf('  const dailyNetwork ='), source.indexOf("  page.on('worker'"));
  const network = vm.runInNewContext(`(()=>{${code};return dailyNetwork;})()`, {
    page, todayDaily: '2026-12-09', featureProof: { scenarios: ['knee-lock'] }, URL, installFeatureFailureSanitizer,
  });
  const axes = { profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false };
  const request = (url, method = 'GET') => ({ url: () => url, method: () => method,
    headers() { assert.fail('never read credentials'); },
    postDataJSON: () => ({ recipe: { musicalVariants: { ...axes, token: 'must-not-retain' } }, token: 'must-not-retain' }),
  });
  page.emit('request', request('https://unrelated.invalid/v1/picks', 'POST'));
  page.emit('request', request('https://api.aerobeat-workouts.com/v1/me'));
  page.emit('request', request('https://api.aerobeat-workouts.com/v1/picks', 'POST'));
  page.emit('request', request(`https://api.aerobeat-workouts.com/v1/maps/beatsaver/751f/package?token=must-not-retain&musicalVariants=${encodeURIComponent(JSON.stringify(axes))}`));
  assert.deepEqual(JSON.parse(JSON.stringify(network.requests)), [
    { method: 'POST', path: '/v1/picks', musicalVariants: axes },
    { method: 'GET', path: '/v1/maps/beatsaver/751f/package', musicalVariants: axes },
  ]);
  assert.equal(network.traffic.length, 0, 'attempts remain observable before responses');
});

test('feature read sanitizes native preparation signal reason and admission stops on actual preparation error', async () => {
  const window = { __integration: { round5: { route: 'between' }, state: { run: { playlist: { id: 'daily' }, map: { id: '751f' }, position: 0,
    preparation: { status: 'error', operation: { signal: { reason: Object.assign(new Error('400 https://signed.example/a?token=PRIVATE'), { code: 'invalid_recipe' }) } } } } },
    game: { desiredGameSetup: {}, getWorkoutModifiersSnapshot: () => ({}), graph: { content: { getSnapshot: () => ({ packageId: null }) }, gameplay: { getSnapshot: () => ({ session: { state: 'idle' } }) }, audio: { getClockSnapshot: () => ({ playing: false }) } } } } };
  vm.runInNewContext(`(${installFeatureFailureSanitizer.toString()})()`, { window });
  const start = source.indexOf('    const read = () => ev(', source.indexOf('  const runFeatureProof ='));
  const readCode = source.slice(start, source.indexOf('    const returnHome =', start));
  const read = vm.runInNewContext(`(()=>{${readCode};return read;})()`, { window, ev: async (fn, arg) => fn(arg) });
  const snapshot = await read(); assert.equal(snapshot.run.preparation, 'error');
  assert.equal(snapshot.run.preparationError.code, 'invalid_recipe');
  assert.ok(!JSON.stringify(snapshot).includes('signed.example')); assert.ok(!JSON.stringify(snapshot).includes('PRIVATE'));
  const waitStart = source.indexOf('      const settled = admitted');
  const waitEnd = source.indexOf('      result.audioStartSeconds =', waitStart);
  let calls = 0;
  const result = await vm.runInNewContext(`(async()=>{${source.slice(waitStart,waitEnd)};return {settled,playing};})()`, { window, admitted: true, page: {},
    until: async (_page, fn) => { calls++; return fn(); }, ev: async fn => fn() });
  assert.equal(calls, 1); assert.equal(result.settled, true); assert.equal(result.playing, false, 'error is never admission or playing');
});

test('feature refusal uses real Preview Back and failed Between Exit; only playing runs select HUD Pause', async () => {
  const start=source.indexOf('    const returnHome = async () => {',source.indexOf('  const runFeatureProof ='));
  const code=source.slice(start,source.indexOf('\n    await ev(() => window.__integration.contentReady)',start));
  assert.ok(start>0);
  for(const initial of ['preview','results','playing','between']) {
    const state={route:initial,run:['playing','between'].includes(initial),calls:[]};
    const realm={ev:async()=>state.run,route:async name=>state.route===name, page: {}, until: async()=>['home','results'].includes(state.route),
      target:async key=>assert.equal(key,'pause-exit'),
      select:async key=>{
        if(state.route==='playing'){assert.equal(key,'hud-pause');state.calls.push(key);state.route='pause';return;}
        const expected={preview:'preview-back',results:'results-home',pause:'pause-exit',between:'between-exit'}[state.route];
        assert.equal(key,expected,'only an actual native control can recover this route');
        state.calls.push(key);state.route=key==='pause-exit'?'results':'home';state.run=false;
      }};
    const home=vm.runInNewContext(`(()=>{${code};return returnHome;})()`,realm);
    await home(); assert.equal(state.route,'home');
    assert.deepEqual(state.calls,initial==='playing'?['hud-pause','pause-exit','results-home']:[initial==='between'?'between-exit':initial==='preview'?'preview-back':'results-home']);
  }
});

test('modifier admission waits for real audio advance and binds exact Hard from native library without Auto siblings', async () => {
  const start = source.indexOf('      result.audioStartSeconds =');
  const code = source.slice(start, source.indexOf('      await page.evaluate(installModifierFeatureObservation);', start));
  assert.ok(start > 0);
  for (const invalid of [null, 'wrongDifficulty', 'wrongPackage', 'wrongSelectedPackage', 'missingCollection', 'stoppedAudio', 'staleNativeMirror', 'unfrozenRecipe']) {
    const frames = invalid === 'stoppedAudio' ? [{ playing: false, positionSeconds: 0 }]
      : [{ playing: false, positionSeconds: 0 }, { playing: true, positionSeconds: .203 }, { playing: true, positionSeconds: .3 }];
    const graph = { content: { getSnapshot: () => ({ packageId: 'actual-native-package', siblingCharts: null }) },
      gameplay: { getSnapshot: () => ({ selectedVariant: { mode: 'flow' } }) },
      audio: { getPlaybackRate: () => 1, getClockSnapshot: () => frames.length > 1 ? frames.shift() : frames[0] } };
    const libraryView = { selectedCollectionId: invalid === 'missingCollection' ? 'absent' : 'real-song',
      selectedPackageId: invalid === 'wrongSelectedPackage' ? 'other' : 'actual-native-package', collections: [{ collectionId: 'real-song',
        difficulties: [{ difficultyId: invalid === 'wrongDifficulty' ? 'Easy' : 'Hard', packageId: invalid === 'wrongPackage' ? 'other' : 'actual-native-package' }] }] };
    const result = { activation: { consumed: true } };
    let polls = 0;
    const run = vm.runInNewContext(`(async()=>{${code}})`, { window: { __integration: { game: { graph, libraryView, athleteDifficulty: { mode: 'fixed', level: 'Hard' } } } },
      result, playing: true, page: {}, served: { id: 'real-daily' }, mirror: false, speed: 1, oneHanded: null, seated: false, ev: async (fn,arg) => fn(arg),
      until: async (_page, fn, arg) => { for (let n = 0; n < 4; n++) { polls++; if (fn(arg)) return true; } return false; },
      read: async () => ({ packageId: 'actual-native-package', run: { playlist: 'real-daily', position: 0, recipeFrozen: invalid !== 'unfrozenRecipe', axesFrozen: true,
        recipe: { musicalVariants: { profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false } } },
        knees: false, obstacles: true, modifiers: { oneHanded: null, seated: false, noBombs: false, noObstacles: false, mirror: invalid === 'staleNativeMirror', speed: 1 },
        session: { state: 'playing' }, clock: graph.audio.getClockSnapshot(), selectedVariant: { modifierIds: [] } }),
    });
    if (invalid) await assert.rejects(run(), /Actual fixed Flow modifier run refused\/mismatched|Applied native modifiers differ from staged Preview intent/u);
    else { await run(); assert.equal(result.native.siblings, null); assert.equal(result.native.fixedChart.difficultyId, 'Hard');
      assert.equal(result.native.fixedChart.packageId, 'actual-native-package'); assert.equal(result.started.clock.positionSeconds, .3); assert.ok(polls >= 2); }
  }
  assert.ok(!code.includes('actual.siblings?.activeDifficulty')); assert.ok(!code.includes("packageId.endsWith"));
});

// Actual public toggle drawing, with view intent deliberately independent from native setup.
function previewFeatureIntentFixture() {
  bindMenuTheme(menuPrimitives);
  const intent = { mode: 'mixed', lane: '360', knees: true,
    modifiers: { oneHanded: 'left', seated: true, noBombs: true, noObstacles: true, mirror: true, speed: 1.25 } };
  const keys = ['lane90', 'lane360', 'obstacles', 'nobombs', 'onehanded', 'seated', 'knees', 'mirror', 'speed'];
  const context = new Proxy({ measureText: s => ({ width: String(s).length * 8 }) }, { get: (o, key) => o[key] ?? (() => {}) });
  const document = { createElement() { return { width: 0, height: 0, getContext: () => context }; } };
  const canvas = { width: 624, height: 128 };
  const on = key => ({ lane90: intent.lane === '90', lane360: intent.lane === '360', obstacles: !intent.modifiers.noObstacles,
    nobombs: intent.modifiers.noBombs, onehanded: Boolean(intent.modifiers.oneHanded), seated: intent.modifiers.seated,
    knees: intent.knees, mirror: intent.modifiers.mirror, speed: intent.modifiers.speed !== 1 })[key];
  const parts = keys.map(key => ({ key: `preview-mod-${key}`, alive: true, removing: false, w: 312, h: 64, canvas,
    draw(g, w, h) {
      g.fillText(key, 20, h / 2 - 6);
      const detail = key === 'speed' ? `${intent.modifiers.speed}×` : key === 'onehanded' && intent.modifiers.oneHanded
        ? `${intent.modifiers.oneHanded === 'left' ? 'Left' : 'Right'} hand` : 'Native detail';
      g.fillText(detail, 20, h / 2 + 24); toggle(g, w - 74, h / 2 - 15, on(key));
    } }));
  parts.push({ key: 'preview-playlist', alive: true, w: 312, h: 650, canvas,
    draw: g => g.fillText(`${intent.mode === 'mixed' ? 'Mixed' : intent.mode === 'boxing' ? 'Boxing' : 'Flow'} · Daily`, 20, 26) });
  for (const part of parts) for (const key of ['on', 'view', 'label']) Object.defineProperty(part, key, { get() { assert.fail(`no invented part.${key}`); } });
  const native = { knees: false, mirror: false, speed: 1 };
  const x = { round5: { difficulty: 'auto', kit: { items: new Set(parts) } }, game: {
    desiredGameSetup: { get kneeStrikesEnabled() { return native.knees; } }, getWorkoutModifiersSnapshot: () => ({ ...native }),
  } };
  const window = { __integration: x };
  const ev = async (fn, arg) => vm.runInNewContext(`(${fn.toString()})(arg)`, { window, document, arg });
  return { intent, parts, native, x, window, document, ev,
    read: () => vm.runInNewContext(`(${readPreviewFeatureIntent.toString()})()`, { window, document }) };
}

test('Preview intent observer decodes actual public toggle ink/text, independent of previously applied native values', () => {
  const h = previewFeatureIntentFixture();
  Object.defineProperty(h.x, 'game', { get() { assert.fail('preflight must not read prior native workout'); } });
  for (const mode of ['flow', 'boxing', 'mixed']) for (const speed of [.75, 1, 1.25]) {
    h.intent.mode = mode; h.intent.modifiers.speed = speed;
    const actual = h.read();
    assert.equal(actual.mode, mode); assert.equal(actual.lane, '360'); assert.equal(actual.knees, true);
    assert.equal(actual.modifiers.speed, speed); assert.equal(actual.modifiers.oneHanded, 'left');
    for (const field of ['seated', 'noBombs', 'noObstacles', 'mirror']) assert.equal(actual.modifiers[field], true);
    assert.equal(actual.fixed, 'auto'); assert.equal(actual.rows.length, 9);
    assert.equal(actual.rows.find(p => p.key === 'preview-mod-knees').on, true);
  }
  h.intent.knees = false; h.intent.lane = '90'; h.intent.modifiers.oneHanded = 'right';
  assert.equal(h.read().knees, false); assert.equal(h.read().lane, '90'); assert.equal(h.read().modifiers.oneHanded, 'right');
  h.intent.modifiers.oneHanded = null; h.intent.lane = 'off';
  assert.equal(h.read().modifiers.oneHanded, null); assert.equal(h.read().lane, 'off');
});

test('Preview intent missing/malformed/ambiguous toggle geometry stays unknown, never manufactured OFF', () => {
  const h = previewFeatureIntentFixture(), knee = h.parts.find(p => p.key === 'preview-mod-knees');
  for (const draw of [g => g.fillText('Knee strikes', 20, 26), g => g.arc(277, 32, 11, 0, 7),
    g => g.arc(277, 31, 12, 0, 7), g => g.arc(100, 32, 12, 0, 7),
    g => { g.arc(277, 32, 12, 0, 7); g.arc(253, 32, 12, 0, 7); }]) {
    knee.draw = draw; assert.equal(h.read().knees, null);
  }
  knee.canvas = null; assert.equal(h.read().knees, null);
  knee.alive = false; assert.equal(h.read().knees, null);
  h.x.round5.kit = null;
  const missing = h.read(); assert.equal(missing.mode, null); assert.equal(missing.lane, null); assert.equal(missing.knees, null);
  assert.equal(missing.modifiers.noObstacles, null); assert.equal(missing.modifiers.speed, null);
});

function previewFeatureControlFixture({ clipped = false, boundary = false, settling = false } = {}) {
  const h = previewFeatureIntentFixture(), calls = [];
  let offset = 0, polls = 0;
  h.x.menu = { moving: settling };
  const rows = h.parts.filter(p => p.key.startsWith('preview-mod-'));
  const arrows = ['up', 'down'].map(direction => ({ key: `preview-modifiers-${direction}`, alive: true, show: 1, want: 1 }));
  arrows.forEach(p => h.x.round5.kit.items.add(p));
  const limit = boundary ? 3 : clipped ? 6 : 5;
  const paint = () => {
    rows.forEach((p, i) => Object.assign(p, { hidden: i < offset || i >= offset + 4, show: 1, want: 1,
      y: (i - offset) * 64 + 32, scrollViewports: [{ y: 0, h: (clipped ? 3.5 : 4) * 64 }],
      disabled: i < offset || i >= offset + (clipped ? 3 : 4) }));
    arrows[0].disabled = offset === 0; arrows[1].disabled = offset === limit;
  };
  paint();
  Object.defineProperty(h.x, 'game', { get() { assert.fail('staging Preview must not consult previous native workout'); } });
  const select = async key => {
    calls.push(key);
    if (key.startsWith('preview-mode-')) h.intent.mode = key.slice('preview-mode-'.length);
    else if (key === 'preview-difficulty') h.x.round5.difficulty = h.x.round5.difficulty === 'auto' ? 1 : h.x.round5.difficulty === 5 ? 'auto' : h.x.round5.difficulty + 1;
    else if (key === 'preview-modifiers-down' || key === 'preview-modifiers-up') {
      assert.equal(arrows[key.endsWith('down') ? 1 : 0].disabled, false, 'must respect native paging boundary');
      offset += key.endsWith('down') ? 1 : -1; assert.ok(offset >= 0 && offset <= limit); paint();
    } else {
      const p = rows.find(p => p.key === key); assert.ok(p && !p.hidden && !p.disabled, `${key} must be a whole enabled target, not clipped artwork`);
      const k = key.slice('preview-mod-'.length), m = h.intent.modifiers;
      if (k === 'knees') h.intent.knees = !h.intent.knees;
      else if (k === 'lane90' || k === 'lane360') h.intent.lane = h.intent.lane === k.slice(4) ? 'off' : k.slice(4);
      else if (k === 'onehanded') m.oneHanded = m.oneHanded === 'left' ? 'right' : m.oneHanded === 'right' ? null : 'left';
      else if (k === 'speed') m.speed = m.speed === 1.25 ? .75 : m.speed === .75 ? 1 : 1.25;
      else { const field = { obstacles: 'noObstacles', nobombs: 'noBombs', seated: 'seated', mirror: 'mirror' }[k]; assert.ok(field); m[field] = !m[field]; }
    }
  };
  const start = source.indexOf('    const modifierControl ='), end = source.indexOf('    const reopenModifierPreview =', start);
  assert.ok(start > 0 && end > start);
  const controls = vm.runInNewContext(`(()=>{${source.slice(start, end)};return {modifierControl,configureFeatureIntent,configureModifierRun,setPreviewFeatureControl};})()`,
    { ev: h.ev, readPreviewFeatureIntent, select, target: async key => key, page: {},
      until: async (_page, read, key) => { for (let n = 0; n < 3; n++) { polls++; if (await h.ev(read, key)) return true; h.x.menu.moving = false; } return false; } });
  return { ...h, ...controls, calls, polls: () => polls };
}

test('source-only Preview paging skips partially clipped knee artwork, settles, and stops at actual canDown boundary', async () => {
  const h = previewFeatureControlFixture({ clipped: true, settling: true });
  await h.modifierControl('preview-mod-knees');
  assert.deepEqual(h.calls, [...Array(4).fill('preview-modifiers-down'), 'preview-mod-knees']);
  assert.ok(h.polls() > 5, 'existing settle wait must observe the transition, not select during motion');
  await h.modifierControl('preview-mod-lane90');
  assert.equal(h.calls.filter(k => k === 'preview-modifiers-up').length, 4);
  const stopped = previewFeatureControlFixture({ clipped: true, boundary: true });
  await assert.rejects(stopped.modifierControl('preview-mod-knees'), /boundary before preview-mod-knees:.*"canDown":false.*"disabled":true/u);
  assert.deepEqual(stopped.calls, Array(3).fill('preview-modifiers-down'), 'no boundary bypass or forced toggle');
});

test('stale Preview knee ON with previous native OFF resets to Mixed OFF through actual row intent, without preflight native reads', async () => {
  const h = previewFeatureControlFixture();
  assert.equal(h.native.knees, false); assert.equal(h.read().knees, true);
  const configured = await h.configureFeatureIntent('mixed', false);
  assert.equal(configured.mode, 'mixed'); assert.equal(configured.knees, false); assert.equal(configured.lane, 'off');
  assert.ok(h.calls.includes('preview-mod-knees'), 'stale UI ON must be toggled despite prior native OFF');
  assert.deepEqual(h.native, { knees: false, mirror: false, speed: 1 }, 'view staging leaves previous applied native values unchanged');
  const again = h.calls.length; await h.configureFeatureIntent('mixed', false);
  assert.deepEqual(h.calls.slice(again), ['preview-mode-mixed'], 'already matching rendered intent needs no toggle');
  await h.configureFeatureIntent('flow', true); assert.equal(h.read().knees, true);
  assert.equal(h.native.knees, false, 'knees ON remains uncommitted until Workout');
});

test('modifier proof stages all mirror/speed combinations through bounded nine-row holds without assuming native application', async () => {
  const h = previewFeatureControlFixture();
  for (const mirror of [true, false]) for (const speed of [1.25, .75, 1]) {
    const configured = await h.configureModifierRun(mirror, speed);
    assert.equal(configured.mode, 'flow'); assert.equal(configured.fixed, 3); assert.equal(configured.knees, false);
    assert.equal(configured.lane, 'off'); assert.equal(configured.modifiers.mirror, mirror); assert.equal(configured.modifiers.speed, speed);
    assert.equal(configured.modifiers.oneHanded, null); assert.equal(configured.modifiers.seated, false);
    assert.equal(configured.modifiers.noBombs, false); assert.equal(configured.modifiers.noObstacles, false);
    assert.deepEqual(h.native, { knees: false, mirror: false, speed: 1 });
  }
  h.intent.lane = '90'; await h.configureModifierRun(false, 1);
  assert.ok(h.calls.includes('preview-modifiers-down')); assert.ok(h.calls.includes('preview-modifiers-up'));
  const feature = source.slice(source.indexOf('  const runFeatureProof ='), source.indexOf('  const runNaturalDaily'));
  for (const key of ['mirror', 'speed', 'mirror-speed', 'lane90', 'lane360', 'one-handed-left', 'one-handed-right', 'fixed-easy', 'fixed-normal', 'fixed-hard', 'fixed-expert', 'fixed-expert-plus', 'auto-up', 'auto-down', 'use-theme-on', 'use-theme-off']) assert.ok(feature.includes(`'${key}'`));
  assert.ok(!feature.includes("'all-modifiers'")); assert.ok(!feature.includes("'fixed-difficulties'"));
  for (const disallowed of ['.seek(', '.setPlaybackRate(', '.selectVariant(', '.setWorkoutModifiers(', '.setAthleteDifficulty(']) assert.ok(!feature.includes(disallowed));
  assert.match(feature, /assessPlaybackFeature\(result.observation, speed\)/);
  assert.match(feature, /assessMirroredFeature\(baseline.observation, result.observation\)/);
});

test('feature proof stays opt-in and rejects unsupported/incompatible scenarios before browser work', () => {
  assert.equal(featureProofConfig(() => undefined, {}), null);
  const base = { account: { kind: 'admin-on' }, mode: 'vr', daily: '2026-12-09', width: false, returning: false };
  const flags = value => key => key === 'feature-proof' ? value : undefined;
  assert.deepEqual(featureProofConfig(flags(true), base), { scenarios: ['knees', 'mixed'], timeoutMs: 600000 });
  assert.deepEqual(featureProofConfig(flags('mirror,speed,mirror-speed'), base), { scenarios: ['mirror', 'speed', 'mirror-speed'], timeoutMs: 600000 });
  for (const value of ['fake', 'knees,knees', '']) assert.throws(() => featureProofConfig(flags(value), base));
  for (const bad of [{ account: { kind: 'guest' } }, { mode: 'flat' }, { daily: null }, { width: true }, { returning: true }]) assert.throws(() => featureProofConfig(flags('knees'), { ...base, ...bad }));
  for (const value of [0, 900001, NaN]) assert.throws(() => featureProofConfig(key => key === 'feature-proof' ? 'knees' : value, base));
  assert.ok(source.indexOf('const featureProof = featureProofConfig') < source.indexOf('await chromium.connect('));
  assert.match(source, /if \(featureProof\) \{\s*(?:if \(featureProof\.scenarios\.includes\('preview-views'\)\) await runReturningPrelude\(\);\s*)?await runFeatureProof\(\); return;\s*\}/);
});

test('knee-lock alone admits guest/free VR daily identities without opening paid feature cases', () => {
  const base = { mode: 'vr', daily: '2026-12-09', width: false, returning: false };
  const flags = value => key => key === 'feature-proof' ? value : undefined;
  for (const kind of ['guest', 'free']) {
    assert.deepEqual(featureProofConfig(flags('knee-lock'), { ...base, account: { kind } }),
      { scenarios: ['knee-lock'], timeoutMs: 600000 });
    for (const value of [true, 'knees', 'mixed', 'mirror', 'speed', 'mirror-speed', 'knee-lock,knees', 'knee-lock,mixed']) {
      assert.throws(() => featureProofConfig(flags(value), { ...base, account: { kind } }), undefined, `${kind}: ${value}`);
    }
    for (const patch of [{ mode: 'flat' }, { daily: null }, { width: true }, { returning: true }]) {
      assert.throws(() => featureProofConfig(flags('knee-lock'), { ...base, account: { kind }, ...patch }));
    }
  }
  for (const kind of ['paid', 'developer-free', 'developer-paid', 'admin-off', 'admin-on']) {
    assert.throws(() => featureProofConfig(flags('knee-lock'), { ...base, account: { kind } }), undefined, kind);
  }
  assert.throws(() => featureProofConfig(flags('knee-lock,knee-lock'), { ...base, account: { kind: 'guest' } }));
  assert.throws(() => featureProofConfig(flags('knee-lock'), { ...base, account: null }));
});

test('today-daily admits signed free only for the isolated knee-lock case before browser work', () => {
  const start = source.indexOf("const todayDaily = flag('today-daily');");
  const end = source.indexOf('const round5CaptureObservation =', start);
  assert.ok(start > 0 && end > start);
  const run = (kind, feature, extra = {}, journeys = ['workout-entitlements']) => {
    const values = { 'today-daily': '2026-12-09', 'feature-proof': feature, ...extra };
    return vm.runInNewContext(`(() => {${source.slice(start, end)}; return featureProof;})()`, {
      flag: key => values[key], workoutAccount: { kind }, round5Mode: 'vr', round5PlayMode: 'flow', journeys,
      widthWorldSmoke: false, featureProofConfig,
    });
  };
  assert.equal(run('free', 'knee-lock').scenarios[0], 'knee-lock');
  assert.equal(run('guest', 'knee-lock').scenarios[0], 'knee-lock');
  assert.equal(run('guest', undefined), null);
  assert.equal(run('admin-on', 'mixed').scenarios[0], 'mixed');
  for (const feature of [undefined, true, 'knees', 'mixed', 'mirror', 'speed', 'mirror-speed', 'knee-lock,mixed']) {
    assert.throws(() => run('free', feature), undefined, String(feature));
  }
  assert.throws(() => run('free', 'knee-lock', { 'returning-prelude': true }));
  assert.throws(() => run('free', 'knee-lock', { 'today-daily': 'not-a-date' }));
  assert.throws(() => run('free', 'knee-lock', {}, ['workout-entitlements', 'home']));
});

test('preview-views is isolated admin VR daily proof with explicit or automatic returning prelude', () => {
  const base = { account: { kind: 'admin-on' }, mode: 'vr', daily: '2026-12-09', width: false };
  const flags = value => key => key === 'feature-proof' ? value : undefined;
  for (const returning of [false, true]) {
    assert.deepEqual(featureProofConfig(flags('preview-views'), { ...base, returning }),
      { scenarios: ['preview-views'], timeoutMs: 600000 });
    for (const kind of ['guest', 'free', 'paid', 'developer-free', 'developer-paid', 'admin-off']) {
      assert.throws(() => featureProofConfig(flags('preview-views'), { ...base, returning, account: { kind } }), undefined, kind);
    }
    for (const patch of [{ mode: 'flat' }, { daily: null }, { width: true }]) {
      assert.throws(() => featureProofConfig(flags('preview-views'), { ...base, returning, ...patch }));
    }
    for (const value of ['preview-views,mixed', 'knees,preview-views', 'preview-views,preview-views']) {
      assert.throws(() => featureProofConfig(flags(value), { ...base, returning }));
    }
  }
  assert.throws(() => featureProofConfig(flags('mixed'), { ...base, returning: true }), 'ordinary modifier proof still excludes returning');
});

// Faithful public row/kit doubles test ONLY the serialized observer contract.
// They do not supply Root readiness or establish pixels/gameplay acceptance.
function kneeLockObserverFixture(kind = 'guest') {
  const paints = [], exports = [], scratch = { width: 0, height: 0 };
  const context = {
    fillText(value) { assert.equal(this, context, 'native canvas methods retain their receiver'); paints.push(String(value)); },
    measureText(value) { assert.equal(this, context); return { width: String(value).length * 8 }; },
  };
  scratch.getContext = type => { assert.equal(type, '2d'); return context; };
  const canvas = { width: 624, height: 128, toDataURL(type) { assert.equal(this, canvas); exports.push(type); return 'data:image/png;base64,actual-row-canvas'; } };
  const keys = ['lane90', 'lane360', 'obstacles', 'nobombs', 'onehanded', 'seated', 'knees', 'mirror', 'speed'];
  const items = keys.map(key => ({ key: `preview-mod-${key}`, id: `preview-mod-${key}#17`, alive: true }));
  const row = items[6];
  Object.assign(row, { hidden: false, removing: false, show: 1, want: 1, disabled: false, locked: true, greyed: true,
    w: 312, h: 64, canvas, target: { live: true, blocked: false },
    draw(g, w, h, p) { assert.equal(this, row); assert.equal(p, row); assert.equal(w, 312); assert.equal(h, 64);
      g.font = '22px sans-serif'; g.measureText('Knee strikes'); g.fillText('Knee strikes', 20, 26); g.fillText('Premium', 20, 56); },
    redraw() { assert.fail('observer must not redraw the product'); },
    onSelect() { assert.fail('observer must not select'); },
  });
  for (const key of ['label', 'crown', 'root']) Object.defineProperty(row, key, { get() { assert.fail(`observer must not invent/read ${key}`); } });
  const modifiers = Object.freeze({ mirror: false, speed: 1, locked: false });
  const auth = { signedIn: kind === 'free', athlete: kind === 'free' ? { tier: 'free', roles: ['athlete'], devMode: false, ageRequired: false } : null };
  Object.defineProperty(auth, 'getAccessToken', { get() { assert.fail('observer must not inspect credentials'); } });
  const x = { auth, state: { athleteTier: kind === 'free' ? 'free' : null, run: null }, round5: { route: 'preview', kit: { items: new Set(items) } },
    game: { desiredGameSetup: { kneeStrikesEnabled: false }, getWorkoutModifiersSnapshot: () => modifiers, lastGameplayRulesetId: 'flow' } };
  const read = () => vm.runInNewContext(`(${readKneeLockFeature.toString()})()`, { window: { __integration: x },
    document: { createElement(tag) { assert.equal(tag, 'canvas'); return scratch; } } });
  return { x, items, row, canvas, scratch, paints, exports, read };
}

test('serialized knee-lock observer reads actual row canvas/draw/public flags and genuine guest/free identity', () => {
  for (const kind of ['guest', 'free']) {
    const h = kneeLockObserverFixture(kind), beforeDraw = h.row.draw, beforeCanvas = h.row.canvas;
    const actual = h.read();
    assert.equal(actual.identity.signedIn, kind === 'free'); assert.equal(actual.identity.tier, kind === 'free' ? 'free' : null);
    assert.equal(actual.identity.appliedTier, kind === 'free' ? 'free' : null);
    assert.equal(actual.identity.ageRequired, false); assert.equal(actual.identity.devMode, false);
    assert.equal(actual.route, 'preview'); assert.equal(actual.knees, false); assert.equal(actual.run, null);
    const row = actual.row;
    assert.equal(row.index, 7); assert.equal(row.count, 9); assert.equal(row.id, h.row.id);
    for (const key of ['alive', 'locked', 'greyed', 'live']) assert.equal(row[key], true, key);
    for (const key of ['hidden', 'removing', 'disabled', 'blocked']) assert.equal(row[key], false, key);
    assert.equal(row.show, 1); assert.equal(row.want, 1);
    assert.deepEqual(Array.from(row.drawnText), ['Knee strikes', 'Premium']);
    assert.equal(row.canvasPng, 'data:image/png;base64,actual-row-canvas');
    assert.equal(row.canvasWidth, 624); assert.equal(row.canvasHeight, 128);
    assert.deepEqual(h.exports, ['image/png']); assert.deepEqual(h.paints, ['Knee strikes', 'Premium']);
    assert.equal(h.scratch.width, 624); assert.equal(h.scratch.height, 128);
    assert.equal(h.row.canvas, beforeCanvas); assert.equal(h.row.draw, beforeDraw);
    assert.equal(h.x.state.run, null); assert.equal(h.x.game.desiredGameSetup.kneeStrikesEnabled, false);
    assert.equal(h.x.round5.kit.items.size, 9); assert.equal(h.row.target.blocked, false);
  }
});

test('knee-lock observer preserves absent canvas/target/row as unknown and reads fresh native recipe/state', () => {
  const h = kneeLockObserverFixture('free');
  h.row.canvas = null; h.row.target = null;
  const missing = h.read();
  assert.equal(missing.row.canvasPng, null); assert.equal(missing.row.canvasWidth, null); assert.equal(missing.row.canvasHeight, null);
  assert.equal(missing.row.live, null); assert.equal(missing.row.blocked, null); assert.deepEqual(Array.from(missing.row.drawnText), []);
  assert.deepEqual(h.exports, []); assert.deepEqual(h.paints, []);
  h.row.hidden = true; h.row.disabled = true; h.row.show = .3; h.row.want = 0;
  const hidden = h.read().row;
  assert.equal(hidden.hidden, true); assert.equal(hidden.disabled, true); assert.equal(hidden.show, .3); assert.equal(hidden.want, 0);
  const recipe = Object.freeze({ musicalVariants: Object.freeze({ profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false }) });
  h.x.state.run = { recipe }; h.x.round5.route = 'between'; h.x.game.desiredGameSetup.kneeStrikesEnabled = true;
  const fresh = h.read();
  assert.equal(fresh.route, 'between'); assert.equal(fresh.knees, true); assert.equal(fresh.run.recipe, recipe);
  assert.equal(fresh.run.recipeFrozen, true); assert.equal(fresh.run.axesFrozen, true);
  h.row.removing = true; assert.equal(h.read().row, null, 'retired row cannot remain current');
  h.x.round5.kit = null; assert.equal(h.read().row, null, 'absent kit is not a fabricated row');
});

function previewViewsObserverFixture() {
  const h = kneeLockObserverFixture('free'), x = h.x;
  x.auth.athlete.tier = 'admin'; x.state.athleteTier = 'admin'; x.state.mode = 'flow';
  x.round5.playlistId = 'actual-daily'; x.content = { playlistOfTheDay: { id: 'actual-daily' } };
  const cta = h.row;
  cta.key = 'preview-workout-cta'; cta.locked = false; cta.greyed = false;
  cta.draw = (g, w, height, p) => { assert.equal(p, cta); assert.equal(w, 312); assert.equal(height, 64); g.fillText('Workout', 20, 26); };
  x.round5.kit.items = new Set([cta, ...['flow', 'boxing'].map(mode => ({ key: `preview-mode-${mode}`, id: `native-${mode}`,
    alive: true, show: 1, want: 1, target: { live: true, blocked: false }, w: 100, h: 64, canvas: h.canvas,
    draw: g => g.fillText(mode === 'flow' ? 'Flow' : 'Boxing', 20, 26) }))]);
  x.round5.kit.items.add({ key: 'preview-playlist', id: 'native-playlist', alive: true, w: 312, h: 650, canvas: h.canvas,
    draw: g => g.fillText(`${x.state.mode === 'boxing' ? 'Boxing' : 'Flow'} · Daily`, 20, 26) });
  const calibration = Object.freeze({ status: 'observed-native-marker' });
  x.game.getBodyCalibrationSnapshot = () => calibration;
  const session = { state: 'idle' }, clock = { playing: false, positionSeconds: 0 };
  x.game.graph = { content: { getSnapshot: () => ({ packageId: 'native-cached-package', selectedVariant: { mode: 'flow' } }) },
    gameplay: { getSnapshot: () => ({ session }) }, audio: { getClockSnapshot: () => clock } };
  const window = { __integration: x };
  const read = () => vm.runInNewContext(`(${readPreviewViewsFeature.toString()})()`, { window,
    document: { createElement(tag) { assert.equal(tag, 'canvas'); return h.scratch; } } });
  return { ...h, cta, calibration, session, clock, window, read };
}

test('serialized Preview observer reads actual CTA/mode surfaces and tracks references only in its observation object', () => {
  const h = previewViewsObserverFixture(), x = h.x, kit = x.round5.kit, playlist = x.content.playlistOfTheDay;
  for (const mode of ['flow', 'boxing', 'flow']) {
    x.state.mode = mode; // Fixture observation changes, not a simulated native action or readiness claim.
    const actual = h.read();
    assert.equal(actual.mode, mode); assert.equal(actual.route, 'preview'); assert.equal(actual.run, null);
    assert.equal(actual.sameKit, true); assert.equal(actual.sameCta, true); assert.equal(actual.samePlaylist, true);
    assert.deepEqual(Array.from(actual.cta.drawnText), ['Workout']);
    assert.deepEqual(Array.from(actual.modes, p => Array.from(p.drawnText)), [['Flow'], ['Boxing']]);
    assert.deepEqual(Array.from(actual.playlist.drawnText), [`${mode === 'boxing' ? 'Boxing' : 'Flow'} · Daily`]);
    assert.equal(actual.cta.canvasPng, 'data:image/png;base64,actual-row-canvas');
    assert.equal(actual.cta.disabled, false); assert.equal(actual.cta.locked, false); assert.equal(actual.cta.live, true);
    assert.equal(actual.identity.signedIn, true); assert.equal(actual.identity.tier, 'admin'); assert.equal(actual.identity.appliedTier, 'admin');
    assert.equal(actual.session, h.session); assert.equal(actual.clock, h.clock); assert.equal(actual.calibration, h.calibration);
    assert.equal(actual.packageId, 'native-cached-package'); assert.equal(actual.knees, false);
  }
  assert.equal(x.round5.kit, kit); assert.equal(x.content.playlistOfTheDay, playlist); assert.equal(x.state.run, null);
  assert.equal(h.window.__previewViewsIdentity.kit, kit); assert.equal(h.window.__previewViewsIdentity.cta, h.cta);
  x.round5.kit = { items: kit.items }; assert.equal(h.read().sameKit, false);
  x.round5.kit = kit;
  const replacement = { ...Object.getOwnPropertyDescriptors(h.cta) };
  const nextCta = Object.defineProperties({}, replacement);
  nextCta.draw = g => g.fillText('Workout', 20, 26);
  kit.items.delete(h.cta); kit.items.add(nextCta); assert.equal(h.read().sameCta, false);
  kit.items.delete(nextCta); kit.items.add(h.cta);
  x.content.playlistOfTheDay = { ...playlist }; assert.equal(h.read().samePlaylist, false);
  x.content.playlistOfTheDay = playlist; x.round5.playlistId = 'different'; assert.equal(h.read().samePlaylist, false);
});

test('Preview observer reports missing/retired CTA and fresh frozen recipe/session/clock without manufacturing enabled or loading', () => {
  const h = previewViewsObserverFixture(), x = h.x;
  h.read(); h.cta.disabled = true; h.cta.target.blocked = true;
  h.cta.draw = g => g.fillText('Loading…', 20, 26);
  const disabled = h.read(); assert.equal(disabled.cta.disabled, true); assert.equal(disabled.cta.blocked, true);
  assert.deepEqual(Array.from(disabled.cta.drawnText), ['Loading…']);
  assert.equal(Object.hasOwn(disabled.cta, 'enabled'), false); assert.equal(Object.hasOwn(disabled.cta, 'loading'), false);
  const recipe = Object.freeze({ musicalVariants: Object.freeze({ mode: 'flow', knees: false }) });
  x.state.run = { playlist: { id: 'actual-daily' }, position: 0, recipe };
  h.session.state = 'playing'; h.clock.playing = true; h.clock.positionSeconds = 1.25;
  const running = h.read(); assert.equal(running.run.recipe, recipe); assert.equal(running.run.recipeFrozen, true); assert.equal(running.run.axesFrozen, true);
  assert.equal(running.session.state, 'playing'); assert.equal(running.clock.positionSeconds, 1.25);
  h.cta.removing = true; assert.equal(h.read().cta, null);
  h.cta.removing = false; h.cta.alive = false; assert.equal(h.read().cta, null);
  x.round5.kit = null; assert.equal(h.read().cta, null);
});

test('Preview source preserves ordinary returning cache setup and auto invokes the existing prelude before feature proof', () => {
  const prelude = source.slice(source.indexOf('  const runReturningPrelude ='), source.indexOf('  // Explicit feature proof only.'));
  assert.match(prelude, /previewViews \? 'flow' : round5PlayMode/u);
  assert.match(prelude, /const oldKnees = \(await ev\(readPreviewFeatureIntent\)\)\.knees/u);
  assert.match(prelude, /expectedKnees = previewViews \? false : !oldKnees/u);
  const workout = prelude.indexOf("await select('preview-workout-cta')");
  const applied = prelude.indexOf('applies native knee preference only after Workout');
  assert.ok(workout > 0 && applied > workout);
  const staging = prelude.slice(prelude.indexOf('let expectedKnees'), workout);
  assert.doesNotMatch(staging, /desiredGameSetup|getWorkoutModifiersSnapshot/u);
  for (const native of ["select('preview-workout-cta')", "select('pause-exit')", 'await page.reload(', 'sameRemoteActor', 'sameRemoteXrMetrics']) assert.ok(prelude.includes(native), native);
  assert.match(source, /if \(featureProof\.scenarios\.includes\('preview-views'\)\) await runReturningPrelude\(\);\s*await runFeatureProof\(\)/u);
  const start = source.indexOf('    const runPreviewViews = async row => {');
  const code = source.slice(start, source.indexOf('    let baseline = null;', start));
  assert.ok(start > 0);
  assert.match(code, /for \(const mode of \['flow', 'boxing', 'flow'\]\)/u);
  assert.match(code, /await select\(`preview-mode-\$\{mode\}`\)/u);
  assert.match(code, /const held = await select\('preview-workout-cta'\)/u);
  assert.match(code, /a\.playing && a\.positionSeconds > start \+ \.25/u);
  assert.match(code, /!r\.recipeFrozen \|\| !r\.axesFrozen/u);
  assert.doesNotMatch(code, /setGameSetup|setWorkoutModifiers|setCalibration|\.seek\(|requestStart\(/u);
});

test('actual Preview CTA guard uses observable flags/text/reference identity, never invented busy or Root readiness', () => {
  const start = source.indexOf('const ready = state =>', source.indexOf('    const runPreviewViews ='));
  const end = source.indexOf('const requestsAt =', start);
  assert.ok(start > 0 && end > start);
  const ready = vm.runInNewContext(`(()=>{${source.slice(start, end)};return ready;})()`);
  const h = previewViewsObserverFixture(); h.x.state.mode = 'menu';
  const state = h.read(); assert.equal(ready(state), true);
  for (const mutate of [s => { s.sameKit = false; }, s => { s.sameCta = false; }, s => { s.samePlaylist = false; },
    s => { s.identity.tier = 'free'; }, s => { s.identity.appliedTier = 'free'; }, s => { s.identity.signedIn = false; },
    s => { s.run = {}; }, s => { s.knees = true; }, s => { s.cta = null; }, s => { s.route = 'between'; },
    s => { s.cta.disabled = true; }, s => { s.cta.hidden = true; }, s => { s.cta.locked = true; },
    s => { s.cta.live = false; }, s => { s.cta.blocked = true; }, s => { s.cta.alive = false; },
    s => { s.cta.show = .5; }, s => { s.cta.want = 0; }, s => { s.cta.drawnText = ['Loading…']; }]) {
    const invalid = structuredClone(state); mutate(invalid); assert.equal(Boolean(ready(invalid)), false);
  }
  const guard = source.slice(start, end); assert.doesNotMatch(guard, /busy|calibration|\.ready|loading\s*===/u);
});

for (const mediaPipeCount of [0, 1]) test(`Preview driver source closure keeps prefetch nonblocking with ${mediaPipeCount} MediaPipe requests at first audio (protocol doubles only)`, async () => {
  const start = source.indexOf('    const runPreviewViews = async row => {');
  const end = source.indexOf('    let baseline = null;', start);
  assert.ok(start > 0 && end > start);
  const h = previewViewsObserverFixture(), x = h.x, selected = [], writes = [];
  x.state.mode = 'menu';
  let choice = 'flow';
  const playlistPart = [...x.round5.kit.items].find(p => p.key === 'preview-playlist');
  playlistPart.draw = g => g.fillText(`${choice === 'boxing' ? 'Boxing' : 'Flow'} · Daily`, 20, 26);
  const requests = [], row = { media: [] }, mediaPipeRequests = { count: 0, requests: [], truncated: false };
  h.window.__featureProofMedia = { still() {} };
  const ev = (fn, arg) => vm.runInNewContext(`(${fn.toString()})(arg)`, { window: h.window, arg,
    document: { createElement() { return h.scratch; } } });
  const context = {
    workoutAccount: { kind: 'admin-on' }, returningEvidence: { sameRemoteActor: true, sameRemoteXrMetrics: true },
    ev, readPreviewViewsFeature, mediaPipeRequests, J: { dailyNetwork: { requests }, mediaPipeRequests }, served: { id: 'actual-daily' },
    mediaDirectory: '/protocol-only', path: { join: (...p) => p.join('/') }, Buffer,
    writeFileSync(name, data) { writes.push({ name, size: data.length }); }, save() {}, page: {},
    async select(key) {
      selected.push(key);
      if (key.startsWith('preview-mode-')) {
        choice = key.slice('preview-mode-'.length);
        requests.push({ path: '/v1/maps/native/prefetch' }); // Ordinary prefetch may run during view choice.
      } else {
        assert.equal(key, 'preview-workout-cta'); assert.equal(choice, 'flow');
        const recipe = Object.freeze({ musicalVariants: Object.freeze({ profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false }) });
        x.state.run = { playlist: { id: 'actual-daily' }, position: 0, recipe };
        h.session.state = 'playing'; h.clock.playing = true; h.clock.positionSeconds = 1;
        x.round5.kit = null; x.round5.route = 'play';
      }
      return { id: `held-${selected.length}` };
    },
    activation: async p => ({ id: p.id, sameAttempt: true, consumed: true, input: 'ray' }),
    grips: async () => {}, until: async (_page, predicate, arg) => {
      if (typeof arg === 'number') {
        h.clock.positionSeconds = arg + .3;
        // Simulate a context worker request appearing only as audio advances.
        mediaPipeRequests.count = mediaPipeCount;
        if (mediaPipeCount) mediaPipeRequests.requests.push({ url: 'https://assets.example.invalid/mediapipe/pose.task', resourceType: 'worker' });
      }
      return ev(predicate, arg);
    },
  };
  const running = vm.runInNewContext(`(()=>{${source.slice(start, end)};return runPreviewViews;})()`, context)(row);
  if (mediaPipeCount) await assert.rejects(running, /MediaPipe/iu); else await running;
  assert.deepEqual(selected, ['preview-mode-flow', 'preview-mode-boxing', 'preview-mode-flow', 'preview-workout-cta']);
  assert.equal(row.choices.length, 3); assert.equal(row.views.length, 4); assert.equal(writes.length, 16);
  assert.equal(row.preWorkoutRequests.length, 3, 'prefetch is recorded, not refused as a busy gate');
  assert.equal(row.audioAdvanced, true); assert.equal(h.session.state, 'playing'); assert.ok(h.clock.positionSeconds > 1.25);
  if (!mediaPipeCount) {
    assert.equal(row.started.session.state, 'playing');
    assert.equal(row.started.sameKit, false, 'post-start teardown is not claimed as preserved Preview identity');
    assert.equal(row.coverage.fullDaily, false);
  }
});

// SOURCE ONLY: supplied snapshots/judgements exercise serialization, not actual native hits.
test('serialized knee driver follows bound native trails, retains bounded passive native/PNG diagnostics and cleans listeners/timer', () => {
  let tick, postrender, removed = false, cleared = false, now = 100, perf = 0, frameId = 0;
  const positions = {}, stills = [];
  const event = { eventId: 'actual-event-1', type: 'knee_drop_left', hands: ['left', 'right'],
    phases: { prepareStartMs: 0, holdStartMs: 200, descentStartMs: 800, contactMs: 1400, recoveryEndMs: 2000 },
    kneeHandSequence: { trails: { left: [{ x: 1, y: 2 }, { x: .7, y: .6 }], right: [{ x: 2, y: 2 }, { x: 1.7, y: .6 }] } } };
  const calibration = Object.freeze({ cellMetres: .4, hitPlaneDistanceM: .3, facingYawRad: 0, bodyCentreM: { x: 0, z: 0 }, shoulderHeightM: 1.4 });
  const snap = { session: { state: 'playing', timelinePositionMs: now, timestampMs: 10100 }, judgements: [],
    kneeHandSequences: [{ eventId: event.eventId, view: { sequencePhase: 'hold', hands: { left: { actualProgress: .25, actualPosition: { x: 1, y: 1.5 } } } } }] };
  const game = { sessionGeneration: 1, activeGameplayConfiguration: { selectedVariant: { variantId: 'native-flow', mode: 'flow', rulesetId: 'flow_colliders_v1', modifierIds: ['knee_drop_upper_body_v1'] }, resolvedEvents: [event] },
    xrPresentation: { calibration, playCalibrationId: 'native-commit' }, graph: { gameplay: { getSnapshot: () => snap }, content: { getSnapshot: () => ({ packageId: 'actual-package', lineage: { sourceVersionHash: 'actual-source' } }) }, renderer: { lastModel: { objects: [{ kneeHand: 'left', targetId: event.eventId }] } } } };
  const controllers = Object.fromEntries(['left', 'right'].map(hand => [hand, { quaternion: { set() {} }, position: { set(x,y,z) { positions[hand] = { x,y,z }; } } }]));
  const app = { on(name, fn) { assert.equal(name, 'postrender'); postrender = fn; },
    off(name, fn) { assert.equal(name, 'postrender'); assert.equal(fn, postrender); removed = true; } };
  const evidence = { measuredSourceFrameId: 'fixture-frame-0', measurementTimestampMs: 10100,
    calibrationId: 'native-commit', provenance: 'measured', anchors: [{ anchor: 'left_wrist', x: .25, y: .3, valid: true, confidence: 1 }] };
  game.xrEquipment = { frame: { input: { sourceIdentity: 'fixture-xr-source', latestEvidence: evidence } } };
  game.graph.audio = { getClockSnapshot: () => ({ playing: true, positionSeconds: snap.session.timelinePositionMs / 1000 }) };
  const window = { __integration: { game, state: { run: { map: { id: 'daily-song' } } }, menu: { app } }, __xrDevice: { controllers },
    __featureProofMedia: { still: label => { perf += 7; stills.push(label); } } };
  vm.runInNewContext(`(${installKneeFeatureInput.toString()})()`, { window, performance: { now: () => perf },
    setInterval(fn, ms) { tick = fn; assert.equal(ms, 20); return 10; }, clearInterval(id) { assert.equal(id,10); cleared = true; } });
  const step = (time, phase) => {
    snap.session.timelinePositionMs = time; snap.session.timestampMs = 10000 + time;
    evidence.measurementTimestampMs = snap.session.timestampMs; evidence.measuredSourceFrameId = `fixture-frame-${++frameId}`;
    snap.kneeHandSequences[0].view.sequencePhase = phase; postrender(); tick();
  };
  step(100, 'hold'); assert.equal(positions.left.x, -.2); assert.equal(positions.left.y, 1.7999999999999998);
  step(1100, 'descent'); assert.ok(Math.abs(positions.left.x - (-.26)) < 1e-9);
  const diagnostic = window.__kneeFeatureInput.diagnostic, count = diagnostic.frames.length;
  postrender(); assert.equal(diagnostic.frames.length, count, 'same native frame is not manufactured into extra samples');
  for (let i = 0; i < 250; i++) {
    snap.session.timestampMs++; evidence.measurementTimestampMs++;
    evidence.measuredSourceFrameId = `fixture-frame-${++frameId}`; postrender();
  }
  assert.equal(diagnostic.frames.length, 240, 'public-port history is bounded');
  assert.equal(diagnostic.frames[0].sequenceView.sequencePhase, 'descent');
  snap.judgements = [{ eventId: event.eventId, result: 'hit' }]; step(1450, 'recovery');
  event.eventId = 'actual-event-2'; game.graph.renderer.lastModel.objects[0].targetId = event.eventId;
  snap.kneeHandSequences[0].eventId = event.eventId; snap.judgements = [];
  step(500, 'wait'); step(1100, 'descent'); assert.equal(positions.left.x, -.2, 'intentional miss stays at acquired start');
  snap.judgements = [{ eventId: event.eventId, result: 'miss' }]; step(1550, 'failed');
  assert.equal(window.__kneeFeatureInput.complete, true);
  const result = window.__kneeFeatureInput.stop(); assert.equal(cleared, true); assert.equal(removed, true);
  assert.equal(result.diagnostic.firstFailure.eventId, 'actual-event-2');
  assert.equal(result.diagnostic.firstFailure.sequenceView.sequencePhase, 'failed');
  assert.equal(result.diagnostic.firstFailure.sequenceView.hands.left.actualProgress, .25);
  assert.equal(result.diagnostic.firstFailure.measurement.frameId, evidence.measuredSourceFrameId);
  assert.equal(result.diagnostic.firstFailure.measurement.wrists[0].x, .25);
  assert.equal(result.diagnostic.firstFailure.session.timelinePositionMs, 1550);
  assert.equal(result.diagnostic.firstFailure.audioClock.positionSeconds, 1.55);
  assert.equal(result.diagnostic.firstFailure.reason, null);
  assert.match(result.diagnostic.reasonUnavailable, /not private reducer state.reason/);
  assert.ok(result.diagnostic.png.every(p => p.endMs - p.startMs === 7));
  snap.kneeHandSequences[0].view.sequencePhase = 'changed'; evidence.anchors[0].x = .99;
  assert.equal(result.diagnostic.firstFailure.sequenceView.sequencePhase, 'failed', 'retains actual copied snapshot, not mutable source reference');
  assert.equal(result.diagnostic.firstFailure.measurement.wrists[0].x, .25);
  assert.deepEqual(Array.from(result.rows[0].spawned), ['actual-event-1', 'actual-event-2']);
  assert.equal(result.rows[0].judgements.length, 2); assert.equal(result.errors.length, 0); assert.ok(stills.length > 0);
  assert.equal(game.xrPresentation.calibration, calibration); assert.equal(snap.session.state, 'playing');
  const code = installKneeFeatureInput.toString();
  assert.doesNotMatch(code, /\.advance\(|\.seek\(|requestStart\(|configure\(|setCalibration|setGameSetup|score\s*=/);
  game.activeGameplayConfiguration.selectedVariant.modifierIds = [];
  vm.runInNewContext(`(${code})()`, { window, setInterval(fn) { tick = fn; return 10; }, clearInterval() {} });
  tick();
  const invalid = window.__kneeFeatureInput.stop();
  assert.equal(invalid.complete, false);
  assert.match(invalid.errors[0], /knee_drop_upper_body_v1 variant identity/);
  assert.equal(invalid.attempts.length, 0, 'no native input proof for a mismatched variant');
});

test('feature scenario preserves refusal media, checks same-song actual Mixed modes and uses native exit', () => {
  const code = source.slice(source.indexOf('  const runFeatureProof ='), source.indexOf('  const runTodayDaily ='));
  assert.match(code, /actual requested API daily, not fallback\/review chart/);
  assert.match(code, /const admitted = await until/);
  assert.match(code, /row\.activation/);
  assert.match(code, /g\.graph\.renderer\.lastModel\?\.presentation/);
  assert.match(code, /native\.authoredModePlan\?\.currentMode !== mode/);
  assert.match(code, /stream\.selectedVariant\.variantId !== native\.selectedVariant\.variantId/);
  assert.match(code, /stream\.resolvedEvents\?\.find/);
  assert.match(code, /b\.key === a\.key/);
  assert.match(code, /window\.__featureProofMedia\.stop\(\)/);
  assert.match(code, /finalStillError/);
  assert.match(code, /await select\('hud-pause'\)/);
  assert.match(code, /await select\('pause-exit'\)/);
  assert.doesNotMatch(code, /endWorkout\(|startRun\(|setGameSetup|setWorkoutModifiers|\.seek\(/);
});

// SOURCE ONLY: supplied native judgements/scores below are fixture inputs, not hits or acceptance.
function oneHandActorFixture(hand) {
  const start = source.indexOf('function installVrSmokeSwings('), end = source.indexOf('// --daily-profile:', start);
  assert.ok(start > 0 && end > start);
  let tick, cleared = 0; const handlers = new Map();
  const vector = (...values) => {
    const keys = values.length === 4 ? ['x', 'y', 'z', 'w'] : ['x', 'y', 'z'];
    return { ...Object.fromEntries(keys.map((key, i) => [key, values[i]])),
      set(...args) { keys.forEach((key, i) => { this[key] = args[i]; }); },
      clone() { return vector(...keys.map(key => this[key])); },
      copy(other) { keys.forEach(key => { this[key] = other[key]; }); } };
  };
  const controllers = Object.fromEntries(['left', 'right'].map((name, i) => [name,
    { position: vector(i ? .3 : -.3, 1.3, -.2), quaternion: vector(0, 0, 0, 1) }]));
  const initial = JSON.stringify(controllers);
  const events = [2000, 4000, 6000].map((centerTimestampMs, i) => ({ eventId: `retarget-${i}`, centerTimestampMs,
    variantId: 'retarget-variant', chartId: 'retarget-chart', authoredBeat: { type: 'note', hand, placement: hand === 'left' ? 5 : 6, direction: 'down' } }));
  const native = { session: { state: 'playing' }, judgements: [], scorePartitions: [{ score: 0 }] };
  const clock = { positionSeconds: 0, playing: true };
  const model = { presentation: 'flow', nowMs: 0, objects: events.map(event => ({ kind: 'icon', targetId: event.eventId,
    role: hand, assetId: 'native-note-icon', alpha: 1, position: { x: hand === 'left' ? -.5 : .5, y: 1, z: -2 }, scale: { x: 1, y: 1, z: 1 } })) };
  const game = { sessionGeneration: 7, activeGameplayConfiguration: { packageId: 'native-package', selectedVariant: { variantId: 'retarget-variant', chartId: 'retarget-chart', mode: 'flow',
    modifierIds: [`one_handed_${hand}`] }, resolvedEvents: events },
    xrPresentation: { calibration: { cellMetres: .4, shoulderHeightM: 1.4, facingYawRad: 0, hitPlaneDistanceM: .6, bodyCentreM: { x: 0, z: 0 } } },
    graph: { content: { getSnapshot: () => ({ packageId: 'native-package', resolvedEvents: [] }) },
      audio: { getClockSnapshot: () => clock }, gameplay: { getSnapshot: () => native }, renderer: { lastModel: model } } };
  const window = { __integration: { game, menu: { app: { on: (key, fn) => handlers.set(key, fn), off: key => handlers.delete(key) } }, round5: { kit: { items: [] } } },
    __xrDevice: { controllers }, __featureProofMedia: { still() {} } };
  const install = vm.runInNewContext(`(${source.slice(start, end).trim()})`, { window,
    setInterval(fn) { tick = fn; return 43; }, clearInterval(id) { assert.equal(id, 43); cleared++; } });
  install({ oneHanded: hand });
  return { game, native, events, controllers, initial, observation: window.__vrSmokeSwings,
    step(ms) { clock.positionSeconds = ms / 1000; native.session.timelinePositionMs = ms; model.nowMs = ms; tick(); handlers.get('postrender')?.(); },
    cleared: () => cleared, handlers };
}

function fixtureWristMiss(h) {
  h.step(0); h.step(1800); h.step(1900); h.step(2000);
  h.native.judgements = [{ eventId: 'retarget-0', result: 'miss', shadow: false }]; h.step(2200);
}

for (const hand of ['left', 'right']) {
  test(`one-hand ${hand} actor drives actual opposite then selected wrist against retargeted canonical notes (source only)`, () => {
    const h = oneHandActorFixture(hand), other = hand === 'left' ? 'right' : 'left';
    // Content snapshot intentionally has NO notes: only active canonical retargeted output is usable.
    fixtureWristMiss(h);
    const wrong = h.observation.attempts[0];
    assert.equal(wrong.eventId, 'retarget-0'); assert.equal(wrong.canonicalHand, hand);
    assert.equal(wrong.physicalHand, other); assert.equal(wrong.expected, 'miss');
    assert.equal(wrong.result, 'miss'); assert.equal(wrong.scoreDelta, 0);
    assert.equal(wrong.rendered.chartId, 'retarget-chart'); assert.equal(wrong.rendered.variantId, 'retarget-variant');
    assert.equal(wrong.rendered.role, hand); assert.ok(wrong.poses.length >= 2);
    assert.equal(h.controllers[hand].position.z, .1, 'unattempted wrist stays behind hit plane');
    assert.equal(h.controllers[other].position.z, -.6, 'only attempted physical wrist reaches hit plane');
    h.step(2300); h.step(3800); h.step(3900); h.step(4000);
    const chosen = h.observation.attempts[1];
    assert.equal(chosen.eventId, 'retarget-1'); assert.equal(chosen.canonicalHand, hand);
    assert.equal(chosen.physicalHand, hand); assert.equal(chosen.expected, 'hit');
    assert.ok(chosen.centerTimestampMs >= 2300 + 700);
    assert.equal(h.controllers[other].position.z, .1); assert.equal(h.controllers[hand].position.z, -.6);
    h.native.judgements.push({ eventId: 'retarget-1', result: 'hit', shadow: false });
    h.native.scorePartitions[0].score = 100; h.step(4050);
    assert.equal(chosen.scoreDelta, 100); assert.equal(h.observation.hit.eventId, chosen.eventId);
    assert.equal(h.observation.complete, false, 'retain one real song-second for video');
    h.step(5049); assert.equal(h.observation.complete, false);
    h.step(5050); assert.equal(h.observation.complete, true);
    assert.equal(h.observation.errors.length, 0);
    assert.ok(chosen.poses.every(p => [p.songMs, p.x, p.y, p.z].every(Number.isFinite)));
    h.observation.dispose();
    assert.equal(h.cleared(), 1); assert.equal(h.handlers.size, 0);
    assert.equal(JSON.stringify(h.controllers), h.initial, 'dispose restores original physical poses');
  });
}

test('one-hand actor refuses wrong-wrist HIT, chosen-wrist MISS and zero-score HIT fixture judgements', () => {
  for (const defect of ['wrong hit', 'chosen miss', 'zero score']) {
    const h = oneHandActorFixture('left');
    if (defect === 'wrong hit') {
      h.step(0); h.step(1800); h.step(1900); h.step(2000);
      h.native.judgements = [{ eventId: 'retarget-0', result: 'hit', shadow: false }];
      h.native.scorePartitions[0].score = 100; h.step(2200);
    } else {
      fixtureWristMiss(h); h.step(2300); h.step(3800); h.step(3900); h.step(4000);
      h.native.judgements.push({ eventId: 'retarget-1', result: defect === 'chosen miss' ? 'miss' : 'hit', shadow: false });
      h.step(4200);
    }
    assert.ok(h.observation.errors.length, defect); assert.equal(h.observation.complete, false, defect);
    assert.equal(h.observation.hit, null, defect); h.observation.dispose();
  }
});

test('default VR swing actor retains legacy source notes and timer/postrender cleanup without judgement writes', () => {
  const h = oneHandActorFixture(null);
  h.game.graph.content.getSnapshot = () => ({ resolvedEvents: h.events.map(e => ({ ...e, authoredBeat: { ...e.authoredBeat, hand: 'left' } })) });
  h.step(1800); assert.equal(h.controllers.left.position.z, -.6);
  assert.equal(h.observation.oneHanded, null); assert.equal(h.observation.attempts.length, 0);
  h.observation.dispose(); assert.equal(h.cleared(), 1); assert.equal(h.handlers.size, 0);
  const code = source.slice(source.indexOf('function installVrSmokeSwings('), source.indexOf('// --daily-profile:'));
  assert.doesNotMatch(code, /\.seek\(|\.advance\(|requestStart\(|setWorkoutModifiers\(|scorePartitions\s*=|judgements\s*=/);
});

// Execute the real inline Mixed polling callback with source-only native-shaped doubles.
// No browser, playback, hit/score or installed acceptance is represented here.
function mixedRenderFixture() {
  const marker = 'const mixed = await until(page, () => {';
  const start = source.indexOf(marker), end = source.indexOf('}, null, featureProof.timeoutMs);', start);
  assert.ok(start > 0 && end > start, 'extract existing inline callback only');
  const stills = [], native = { session: {} }, content = { packageId: 'actual-package' }, clock = {};
  const prepared = { packageId: content.packageId, segments: [
    { startMs: 0, endMs: 10000, content: {} }, { startMs: 10000, endMs: 50000, content: {} },
    { startMs: 50000, endMs: Infinity, content: {} },
  ] };
  const game = { sessionGeneration: 17, authoredTransitionsForContent: () => prepared,
    graph: { content: { getSnapshot: () => content }, audio: { getClockSnapshot: () => clock },
      gameplay: { getSnapshot: () => native }, renderer: { lastModel: null } } };
  const window = { __integration: { game, state: { run: { map: { id: 'actual-map' } } } },
    __mixedFeatureModes: [], __featureProofMedia: { still: label => stills.push(label) } };
  const poll = vm.runInNewContext(`(() => {${source.slice(start + marker.length, end)}})`, { window });
  function frame(now, mutate = () => {}) {
    const segment = prepared.segments.find(s => now >= s.startMs && now < s.endMs);
    const mode = segment === prepared.segments[1] ? 'boxing' : 'flow';
    const variant = { mode, variantId: `${mode}-native-variant`, chartId: `${mode}-native-chart`, rulesetId: `${mode}-rules` };
    const event = { eventId: `${mode}-event-${now}`, variantId: variant.variantId, chartId: variant.chartId,
      centerTimestampMs: now, authoredBeat: { type: mode === 'flow' ? 'note' : 'straight', hand: 'left' } };
    segment.content = { selectedVariant: variant, resolvedEvents: [event] };
    native.session = { state: 'playing', timelinePositionMs: now, rulesetId: variant.rulesetId };
    native.selectedVariant = { ...variant }; native.authoredModePlan = { currentMode: mode };
    Object.assign(clock, { playing: true, positionSeconds: now / 1000 });
    const icon = { kind: 'icon', targetId: event.eventId, role: 'left', assetId: `${mode}-actual-icon`, alpha: 1,
      position: { x: -.5, y: 1, z: -3 }, scale: { x: 1, y: 1, z: 1 } };
    const model = { presentation: mode === 'flow' ? 'flow' : 'boxing_collider', nowMs: now, objects: [icon] };
    game.graph.renderer.lastModel = model;
    mutate({ game, native, content, clock, prepared, segment, event, model, icon, window });
    return poll();
  }
  return { frame, window, stills, game };
}

test('Mixed callback requires rendered same-song Flow→Boxing→Flow and at least thirty seconds of Boxing draws', () => {
  const h = mixedRenderFixture();
  assert.equal(h.frame(1000), false);
  assert.equal(h.frame(11000), false);
  assert.equal(h.frame(26000), false, 'fifteen seconds is not sufficient');
  assert.equal(h.frame(42000), false, 'Boxing dwell alone is not the return to Flow');
  assert.equal(h.frame(51000), true);
  const rows = h.window.__mixedFeatureModes;
  assert.deepEqual(Array.from(rows, row => row.mode), ['flow', 'boxing', 'flow']);
  assert.equal(new Set(Array.from(rows, row => row.key)).size, 1);
  assert.equal(rows[1].firstRenderedSongMs, 11000); assert.equal(rows[1].lastRenderedSongMs, 42000);
  assert.equal(rows[1].rendered[0].eventId, 'boxing-event-11000');
  assert.equal(rows[1].rendered[0].type, 'straight');
  assert.equal(rows[1].rendered[0].variantId, 'boxing-native-variant');
  assert.equal(rows[1].rendered[0].chartId, 'boxing-native-chart');
  assert.equal(rows[1].rendered[0].centerTimestampMs, 11000);
  assert.equal(h.stills.length, 4); assert.ok(h.stills.includes('mixed-boxing-rendered-after-30s'));
});

test('Mixed old mode-label-only counterexample cannot pass without genuine Boxing primitives or a return to Flow', () => {
  const h = mixedRenderFixture(); h.frame(700);
  assert.equal(h.frame(45100, ({ model }) => { model.objects = []; }), false);
  assert.equal(h.frame(45500, ({ model }) => { model.objects = []; }), false);
  assert.equal(h.window.__mixedFeatureModes.at(-1).rendered.length, 0);
  assert.equal(h.stills.length, 1, 'no fabricated Boxing still');
  const short = mixedRenderFixture(); short.frame(1000); short.frame(45000);
  assert.equal(short.frame(51000), false, 'two actual pictures without thirty seconds of Boxing are insufficient');
});

for (const [defect, mutate] of Object.entries({
  'wrong primitive kind': ({ icon }) => { icon.kind = 'text'; },
  'wrong hand role': ({ icon }) => { icon.role = 'neutral'; },
  'invisible primitive': ({ icon }) => { icon.alpha = 0; },
  'missing asset': ({ icon }) => { delete icon.assetId; },
  'nonfinite position': ({ icon }) => { icon.position.z = NaN; },
  'nonfinite scale': ({ icon }) => { icon.scale.x = Infinity; },
  'zero scale': ({ icon }) => { icon.scale.y = 0; },
  'stale submitted model': ({ model }) => { model.nowMs -= 1001; },
  'nonfinite frame clock': ({ model }) => { model.nowMs = NaN; },
  'unbound target': ({ icon }) => { icon.targetId = 'not-a-canonical-event'; },
  'source variant mismatch': ({ event }) => { event.variantId = 'another-variant'; },
  'source chart mismatch': ({ event }) => { event.chartId = 'another-chart'; },
  'selected variant mismatch': ({ native }) => { native.selectedVariant.variantId = 'another-variant'; },
  'selected chart mismatch': ({ native }) => { native.selectedVariant.chartId = 'another-chart'; },
  'wrong segment family': ({ segment }) => { segment.content.selectedVariant.mode = 'flow'; },
  'wrong ruleset': ({ native }) => { native.session.rulesetId = 'another-ruleset'; },
  'event outside segment': ({ event }) => { event.centerTimestampMs = 0; },
  'Flow note masquerading as Boxing': ({ event }) => { event.authoredBeat.type = 'note'; },
  'bomb hazard': ({ event }) => { event.authoredBeat.type = 'bomb'; },
  'obstacle hazard': ({ event }) => { event.authoredBeat.type = 'obstacle'; },
  'stopped audio': ({ clock }) => { clock.playing = false; },
  'drifting audio': ({ clock }) => { clock.positionSeconds += 2; },
  'prepared package mismatch': ({ prepared }) => { prepared.packageId = 'another-package'; },
})) {
  test(`Mixed callback rejects ${defect} despite correct mode labels`, () => {
    const h = mixedRenderFixture(); h.frame(1000);
    h.frame(11000, mutate); h.frame(42000, mutate);
    assert.equal(h.frame(51000), false);
    assert.equal(h.stills.some(label => label.includes('boxing')), false);
  });
}

test('Mixed callback cannot combine rendered phases across run, package or map identities', () => {
  for (const change of [({ game }) => { game.sessionGeneration++; },
    ({ content, prepared }) => { content.packageId = prepared.packageId = 'next-package'; },
    ({ window }) => { window.__integration.state.run.map.id = 'next-map'; }]) {
    const h = mixedRenderFixture(); h.frame(1000); h.frame(11000); h.frame(42000);
    assert.equal(h.frame(51000, change), false, 'cross-song mode sequence is not proof');
  }
});

import { installModifierFeatureObservation, assessMirroredFeature, assessPlaybackFeature, assessAccessibilityFeature } from '../scripts/feature-proof-scenarios.mjs';

// Source-only VM fixtures: these do not establish actual-product acceptance.
function modifierObserverFixture(count = 4) {
  let tick, wall = 0, cleared = 0;
  const events = Array.from({ length: count }, (_, i) => ({ eventId: `native-${i}`, centerTimestampMs: 1000 + i * 1000,
    authoredBeat: { type: 'note', hand: i % 2 ? 'right' : 'left', placement: i % 12, direction: i % 2 ? 2 : 'up-left', angleOffset: .2 } }));
  const content = { packageId: 'native-package', lineage: { sourceVersionHash: 'native-source' } };
  const native = { session: { state: 'playing', calibrationId: 'native-calibration' }, safety: { ready: true, freshCalibrationRequired: false } };
  const clock = { positionSeconds: 10, playing: true };
  const game = { activeGameplayConfiguration: { selectedVariant: { mode: 'flow', chartId: 'native-chart', variantId: 'native-variant', modifierIds: [] }, resolvedEvents: events },
    xrPresentation: { calibration: { cellMetres: .4 }, playCalibrationId: 'native-calibration', lostSinceMs: null },
    getWorkoutModifiersSnapshot: () => ({ playbackRate: 1.2 }), graph: {
      content: { getSnapshot: () => content }, gameplay: { getSnapshot: () => native },
      audio: { getClockSnapshot: () => clock, getPlaybackRate: () => 1.2 }, renderer: { lastModel: { presentation: 'flow', nowMs: 1000000, grid: { columns: 4, rows: 3, columnX: [-1.5, -.5, .5, 1.5], rowY: [2, 1, 0] }, objects: events.map((e, i) => ({
        kind: 'icon', targetId: e.eventId, role: e.authoredBeat.hand, state: 'miss', position: { x: i - 1.5, y: 2, z: 0 }, scale: { x: 1, y: 1, z: 1 }, rotationZRad: .3, assetId: 'actual-icon' })) } },
    } };
  const window = { __integration: { game } };
  vm.runInNewContext(`(${installModifierFeatureObservation.toString()})()`, { window, performance: { now: () => wall },
    setInterval(fn, ms) { assert.equal(ms, 50); tick = fn; return 23; }, clearInterval(id) { assert.equal(id, 23); cleared++; } });
  return { game, events, content, native, clock, live: window.__modifierFeatureObservation, step(ms) { wall = ms; clock.positionSeconds = 10 + ms / 1000 * 1.2; tick(); },
    stop: () => window.__modifierFeatureObservation.stop(), cleared: () => cleared };
}

test('serialized modifier observer reads actual native icons once, fresh snapshots, bounded samples and idempotent stop', () => {
  const h = modifierObserverFixture(520);
  h.events.push({ eventId: 'not-a-note', authoredBeat: { type: 'bomb', hand: 'left' } });
  const before = JSON.stringify(h.game.activeGameplayConfiguration);
  h.step(0); h.step(50); h.step(250);
  h.game.xrPresentation = { ...h.game.xrPresentation, playCalibrationId: 'replacement' };
  h.step(500);
  h.game.xrPresentation = { ...h.game.xrPresentation, playCalibrationId: 'native-calibration' };
  for (let ms = 750; ms <= 55000; ms += 250) h.step(ms);
  const result = h.stop();
  assert.equal(result.notes.length, 520); assert.equal(result.rendered.length, 512); assert.equal(result.samples.length, 200);
  assert.deepEqual(JSON.parse(JSON.stringify(result.grid)), { columns: 4, rows: 3, columnX: [-1.5, -.5, .5, 1.5], rowY: [2, 1, 0] });
  assert.equal(result.eventTypes.filter(type => type === 'note').length, 520); assert.equal(result.eventTypes.at(-1), 'bomb');
  assert.deepEqual(JSON.parse(JSON.stringify(result.notes[0])), { eventId: 'native-0', centerTimestampMs: 1000,
    hand: 'left', placement: 0, direction: 'up-left', angleOffset: .2 });
  assert.equal(result.rendered[0].x, -1.5); assert.equal(result.rendered[0].rotationZRad, .3);
  assert.equal(result.rendered[0].assetId, 'actual-icon'); assert.equal(result.modifiers.playbackRate, 1.2);
  assert.ok(result.errors.some(error => /calibration/.test(error)));
  assert.ok(result.errors.some(error => /observation capacity exceeded/.test(error)), 'truncation cannot silently pass later-frame assertions');
  assert.equal(result.calibration.playCalibrationId, 'native-calibration');
  assert.equal(JSON.stringify(h.game.activeGameplayConfiguration), before, 'no product writes');
  assert.equal(h.stop(), result); assert.equal(h.cleared(), 1);
  h.step(60000); assert.equal(result.samples.length, 200);
  assert.doesNotMatch(installModifierFeatureObservation.toString(), /\.seek\(|\.advance\(|setPlaybackRate\(|setWorkoutModifiers\(|requestStart\(|setCalibration/);
});

test('modifier observer retains later wrong-role/side/height frames for the same event without duplicate identical frames', () => {
  const h = modifierObserverFixture();
  h.step(0); h.step(250);
  assert.equal(h.live.rendered.length, 4, 'identical submitted frames deduplicate');
  const icon = h.game.graph.renderer.lastModel.objects[0];
  icon.role = 'right'; h.step(500);
  icon.position.x = .5; h.step(750);
  icon.position.y = 1; h.step(1000);
  const result = h.stop(), frames = result.rendered.filter(r => r.eventId === icon.targetId);
  assert.equal(frames.length, 4);
  assert.deepEqual(JSON.parse(JSON.stringify(frames.map(r => [r.role, r.x, r.y]))),
    [['left', -1.5, 2], ['right', -1.5, 2], ['right', .5, 2], ['right', .5, 1]]);
});

test('modifier observer preserves state transitions at identical XY and validates all frames before dedup', () => {
  const h = modifierObserverFixture(), model = h.game.graph.renderer.lastModel, icon = model.objects[0];
  icon.state = 'active'; icon.position.z = -1; h.step(0);
  icon.state = 'miss'; icon.position.z = 0; h.step(250);
  const frames = h.live.rendered.filter(r => r.eventId === icon.targetId);
  assert.deepEqual(Array.from(frames, r => r.state), ['active', 'miss']);
  assert.equal(frames[1].frameMs, model.nowMs); assert.equal(frames[1].z, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(frames[1].scale)), { x: 1, y: 1, z: 1 });
  // Same target/role/XY/state must not hide a later invalid geometry record.
  icon.scale.x = NaN; h.step(500);
  assert.ok(h.stop().errors.length);
});

test('modifier observer reports missing/changing actual grid and unbound hand icons', () => {
  for (const defect of ['missing grid', 'changed grid', 'unbound icon']) {
    const h = modifierObserverFixture(); h.step(0);
    const model = h.game.graph.renderer.lastModel;
    if (defect === 'missing grid') delete model.grid;
    if (defect === 'changed grid') model.grid.columnX[0] = -2;
    if (defect === 'unbound icon') model.objects.push({ ...model.objects[0], targetId: 'not-a-canonical-note' });
    h.step(250);
    assert.ok(h.stop().errors.length > 0, defect);
  }
});

test('modifier observer records missing config/render boundaries and rejects a changed fixed chart', () => {
  for (const kind of ['config', 'renderer', 'chart', 'notes']) {
    const h = modifierObserverFixture(); h.step(0);
    if (kind === 'config') h.game.activeGameplayConfiguration = null;
    if (kind === 'renderer') h.game.graph.renderer.lastModel = null;
    if (kind === 'chart') h.game.activeGameplayConfiguration.selectedVariant.chartId = 'changed';
    if (kind === 'notes') h.events[0].authoredBeat.placement = 9;
    h.step(250);
    assert.ok(h.stop().errors.length > 0, kind);
  }
});

function mirroredFixture() {
  const h = modifierObserverFixture(); h.step(0); h.step(4000);
  const baseline = JSON.parse(JSON.stringify(h.stop())), mirrored = structuredClone(baseline);
  mirrored.configuration.variantId = 'actual-mirror-variant';
  for (let i = 0; i < mirrored.notes.length; i++) {
    const n = mirrored.notes[i], r = mirrored.rendered[i];
    n.eventId = `mirror-${i}`; n.hand = n.hand === 'left' ? 'right' : 'left';
    n.placement = Math.floor(n.placement / 4) * 4 + 3 - n.placement % 4;
    n.direction = typeof n.direction === 'number' ? [0,1,3,2,5,4,7,6,8][n.direction] : n.direction.replace(/left|right/gu, s => s === 'left' ? 'right' : 'left');
    n.angleOffset = -n.angleOffset;
    r.eventId = n.eventId; r.role = n.hand; r.x = -r.x; r.rotationZRad = -r.rotationZRad + 2 * Math.PI;
  }
  return { baseline, mirrored };
}

test('mirror assessment pairs actual renders by chart index across different event/variant IDs and reflects numeric/string directions', () => {
  const { baseline, mirrored } = mirroredFixture();
  mirrored.rendered.reverse();
  const before = JSON.stringify({ baseline, mirrored });
  const result = assessMirroredFeature(baseline, mirrored);
  assert.equal(result.pass, true, result.errors.join('; ')); assert.equal(result.comparedNotes, 4); assert.equal(result.comparedRendered, 4);
  assert.equal(result.changes.directions, 4); assert.equal(result.changes.x, 4); assert.equal(result.changes.hands, 4);
  assert.equal(JSON.stringify({ baseline, mirrored }), before, 'pure comparator');
});

test('mirror assessment refuses unchanged pictures, identity drift, geometry/direction errors and insufficient native renders', () => {
  for (const defect of ['unchanged', 'package', 'source', 'chart', 'time', 'count', 'hand', 'placement', 'direction', 'angle', 'role', 'x', 'rotation', 'missing', 'errors']) {
    const pair = mirroredFixture(); const { baseline } = pair; let { mirrored } = pair;
    if (defect === 'unchanged') mirrored = structuredClone(baseline);
    if (defect === 'package') mirrored.configuration.packageId = 'other';
    if (defect === 'source') mirrored.configuration.sourceHash = 'other';
    if (defect === 'chart') mirrored.configuration.baseChartId = 'other';
    if (defect === 'time') mirrored.notes[0].centerTimestampMs++;
    if (defect === 'count') mirrored.notes.pop();
    if (defect === 'hand') mirrored.notes[0].hand = baseline.notes[0].hand;
    if (defect === 'placement') mirrored.notes[0].placement++;
    if (defect === 'direction') mirrored.notes[0].direction = baseline.notes[0].direction;
    if (defect === 'angle') mirrored.notes[0].angleOffset = .2;
    if (defect === 'role') mirrored.rendered[0].role = baseline.rendered[0].role;
    if (defect === 'x') mirrored.rendered[0].x += .02;
    if (defect === 'rotation') mirrored.rendered[0].rotationZRad += .02;
    if (defect === 'missing') mirrored.rendered.length = 2;
    if (defect === 'errors') mirrored.errors.push('native boundary failed');
    assert.equal(assessMirroredFeature(baseline, mirrored).pass, false, defect);
  }
  assert.equal(assessMirroredFeature(null, null).pass, false);
});

test('playback assessment requires real rate every sample, playing, fixed identity and monotonic four-second progression', () => {
  const h = modifierObserverFixture();
  for (let ms = 0; ms <= 8000; ms += 250) h.step(ms);
  const summary = JSON.parse(JSON.stringify(h.stop()));
  const result = assessPlaybackFeature(summary, 1.2);
  assert.equal(result.pass, true, result.errors.join('; ')); assert.ok(Math.abs(result.ratio - 1.2) < 1e-9);
  for (const defect of ['rate', 'playing', 'package', 'chart', 'wall', 'song', 'short', 'ratio', 'errors']) {
    const bad = structuredClone(summary);
    if (defect === 'rate') bad.samples[1].rate = 1;
    if (defect === 'playing') bad.samples[1].playing = false;
    if (defect === 'package') bad.samples[1].packageId = 'other';
    if (defect === 'chart') bad.samples[1].chartId = 'other';
    if (defect === 'wall') bad.samples[1].wallMs = 0;
    if (defect === 'song') bad.samples[1].songSeconds = 0;
    if (defect === 'short') bad.samples.length = 5;
    if (defect === 'ratio') for (const s of bad.samples) s.songSeconds = 10 + s.wallMs / 1000;
    if (defect === 'errors') bad.errors.push('native failure');
    assert.equal(assessPlaybackFeature(bad, 1.2).pass, false, defect);
  }
  assert.equal(assessPlaybackFeature(null, 1.2).pass, false);
});

test('modifier live arrays support polling without stop and stable identity uses actual sibling difficulty/package hash', () => {
  for (const unexpectedGetter of [false, true]) {
    const h = modifierObserverFixture();
    const siblings = { songId: 'actual-song', activeDifficulty: 'Hard', charts: [{ difficulty: 'Hard', packageId: 'native-package', packageHash: { value: 'actual-package-hash' }, variants: [] }] };
    h.content.siblingCharts = siblings;
    if (unexpectedGetter) h.game.graph.content.getDifficultySiblingSet = () => assert.fail('only native snapshot contract may be read');
    h.content.packageHash = { algorithm: 'sha256', value: 'actual-package-hash' };
    h.step(0); h.step(8000);
    assert.equal(h.cleared(), 0);
    assert.equal(h.live.rendered.length, 4); assert.equal(h.live.samples.length, 2); assert.equal(h.live.errors.length, 0);
    const result = h.stop();
    assert.equal(h.live.rendered, result.rendered); assert.equal(h.live.samples, result.samples); assert.equal(h.live.errors, result.errors);
    assert.equal(result.configuration.chartId, 'native-chart');
    assert.equal(result.configuration.baseChartId, 'native-chart');
    assert.equal(result.configuration.nativeChartId, 'native-chart');
    assert.equal(result.configuration.activeDifficulty, 'Hard');
    assert.equal(result.configuration.packageHash.value, 'actual-package-hash');
    assert.equal(result.samples[0].chartId, result.configuration.chartId);
    assert.equal(assessPlaybackFeature(result, 1.2).pass, true);
  }
  const { baseline, mirrored } = mirroredFixture();
  baseline.configuration.packageHash = { value: 'first' }; mirrored.configuration.packageHash = { value: 'second' };
  assert.equal(assessMirroredFeature(baseline, mirrored).pass, false);
});

test('runtime-composite identity resolves the actual base variant without parsing generated chart IDs', () => {
  for (const missingBase of [false, true]) {
    const h = modifierObserverFixture();
    const variant = h.game.activeGameplayConfiguration.selectedVariant;
    variant.chartId = 'arbitrary-actual-composite-chart';
    variant.provenance = { kind: 'runtime_composite', baseVariantId: 'authored-base' };
    h.content.variants = missingBase ? [] : [{ variantId: 'authored-base', chartId: 'native-authored-chart' }];
    h.step(0); h.step(8000);
    assert.equal(h.live.rendered.length, 4); assert.equal(h.live.samples.length, 2);
    const result = h.stop();
    assert.equal(result.configuration.chartId, 'arbitrary-actual-composite-chart');
    assert.equal(result.samples[0].chartId, 'arbitrary-actual-composite-chart');
    assert.equal(result.configuration.baseChartId, missingBase ? null : 'native-authored-chart');
    assert.equal(result.errors.length > 0, missingBase);
  }
  const { baseline, mirrored } = mirroredFixture();
  mirrored.configuration.chartId = 'actual-mirror-chart';
  assert.equal(assessMirroredFeature(baseline, mirrored).pass, true, 'actual chart IDs may differ while native base identity matches');
  delete mirrored.configuration.baseChartId;
  assert.equal(assessMirroredFeature(baseline, mirrored).pass, false, 'missing native base never accepted');
});

test('malformed actual renderer fields and wrong presentation cannot pass speed-only observations', () => {
  for (const defect of ['presentation', 'x', 'y', 'z', 'scale', 'zero scale', 'state', 'frame', 'rotation', 'asset', 'role']) {
    const h = modifierObserverFixture();
    const model = h.game.graph.renderer.lastModel, icon = model.objects[0];
    if (defect === 'presentation') model.presentation = 'boxing';
    if (defect === 'x') icon.position.x = NaN;
    if (defect === 'y') icon.position.y = Infinity;
    if (defect === 'z') icon.position.z = NaN;
    if (defect === 'scale') icon.scale.z = NaN;
    if (defect === 'zero scale') icon.scale.x = 0;
    if (defect === 'state') delete icon.state;
    if (defect === 'frame') delete model.nowMs;
    if (defect === 'rotation') delete icon.rotationZRad;
    if (defect === 'asset') icon.assetId = null;
    if (defect === 'role') icon.role = 'neutral';
    h.step(0); h.step(8000);
    const result = h.stop();
    assert.ok(result.errors.length, defect);
    assert.equal(result.rendered.some(r => r.eventId === icon.targetId), false, defect);
    assert.equal(assessPlaybackFeature(result, 1.2).pass, false, defect);
  }
});

// Genuine-data-shaped source fixtures only: never installed feature acceptance.
function accessibilityFixture(options = { oneHanded: 'left', seated: false }) {
  const grid = { columns: 4, rows: 3, columnX: [-1.5, -.5, .5, 1.5], rowY: [2, 1, 0] };
  const notes = Array.from({ length: 12 }, (_, i) => ({ eventId: `base-${i}`, centerTimestampMs: 1000 + i * 1000,
    hand: i % 2 ? 'right' : 'left', placement: i, direction: i % 2 ? 2 : 'up-left', angleOffset: .2 }));
  const renders = ns => ns.map(n => ({ eventId: n.eventId, role: n.hand, x: grid.columnX[n.placement % 4],
    y: grid.rowY[Math.floor(n.placement / 4)], z: .1, state: 'miss', frameMs: n.centerTimestampMs + 100,
    scale: { x: 1, y: 1, z: 1 }, rotationZRad: .3, assetId: 'actual-icon', songMs: n.centerTimestampMs + 100 }));
  const baseline = { configuration: { packageId: 'native-package', sourceHash: 'native-source', baseChartId: 'native-chart',
    chartId: 'native-chart', nativeChartId: 'native-chart', variantId: 'native-variant', mode: 'flow', modifierIds: [],
    packageHash: { algorithm: 'sha256', value: 'actual-package-hash' } },
    grid, notes, rendered: renders(notes), eventTypes: [...notes.map(() => 'note'), 'bomb', 'obstacle'], errors: [],
    modifiers: { oneHanded: null, seated: false, noBombs: false, noObstacles: false, mirror: false, speed: 1 } };
  const observation = structuredClone(baseline);
  observation.configuration.chartId = 'actual-runtime-composite';
  observation.configuration.variantId = 'actual-accessibility-variant';
  observation.configuration.modifierIds = options.seated ? ['seated'] : [`one_handed_${options.oneHanded}`];
  observation.modifiers = { ...observation.modifiers, ...options };
  observation.notes = notes.map((n, i) => ({ ...n, eventId: `modified-${i}`,
    hand: options.oneHanded ?? n.hand,
    placement: options.seated ? 4 + (n.placement % 4 < 2 ? 1 : 2)
      : n.placement }));
  observation.rendered = renders(observation.notes);
  observation.eventTypes = observation.notes.map(() => 'note');
  return { baseline, observation, options };
}

test('accessibility admits actual-shaped high incoming Y only with three distinct settled source IDs', () => {
  const { baseline, observation, options } = accessibilityFixture();
  const settled = observation.rendered.filter(r => [4, 5, 6].some(i => r.eventId === observation.notes[i].eventId));
  // Incoming outer cell4 has contactY1, but sky/bounce can give49.749 at682ms.
  const incoming = { ...settled[0], state: 'active', frameMs: 682, songMs: 682, y: 49.749, z: -5 };
  observation.rendered = [incoming, ...settled];
  assert.equal(observation.notes[4].placement, 4);
  assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, true);
  observation.rendered = [incoming];
  assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, 'no arrival/settled evidence');
  observation.rendered = [incoming, settled[0], settled[0], settled[1]];
  assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, 'three records cannot stand in for three IDs');
});

test('accessibility checks every contact height and every frame hand/X/finite geometry, not incoming animation Y', () => {
  const defects = {
    'later settled wrong Y': r => ({ ...r, y: r.y + .02 }),
    'incoming wrong X': r => ({ ...r, state: 'active', z: -5, y: 49.749, x: -r.x }),
    'incoming wrong role': r => ({ ...r, state: 'active', z: -5, y: 49.749, role: 'right' }),
    'incoming NaN Z': r => ({ ...r, state: 'active', z: NaN, y: 49.749 }),
    'incoming NaN scale': r => ({ ...r, state: 'active', z: -5, scale: { x: 1, y: NaN, z: 1 } }),
    'missing state': r => ({ ...r, state: undefined }),
    'unknown state': r => ({ ...r, state: 'invented' }),
    'missing frame': r => ({ ...r, frameMs: undefined }),
    'missing Z': r => ({ ...r, z: undefined }),
  };
  for (const [defect, bad] of Object.entries(defects)) {
    const { baseline, observation, options } = accessibilityFixture();
    observation.rendered.push(bad(observation.rendered[4]));
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, defect);
  }
});

test('accessibility hit/miss contact domains stay tight without reproducing renderer animation', () => {
  for (const state of ['hit', 'miss']) {
    const { baseline, observation, options } = accessibilityFixture();
    observation.rendered = observation.rendered.slice(0, 3).map(r => ({ ...r, state, z: state === 'hit' ? 0 : .1 }));
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, true, state);
    observation.rendered[0].y += .02;
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, `${state} wrong contact Y`);
    observation.rendered[0].y -= .02;
    observation.rendered.forEach(r => { if (state === 'hit') r.z = -.02; else r.frameMs = 0; });
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, `${state} outside contact domain`);
  }
});

for (const options of [{ oneHanded: 'left', seated: false }, { oneHanded: 'right', seated: false }, { oneHanded: null, seated: true }]) {
  const label = options.oneHanded ?? 'seated';
  test(`accessibility ${label} matches canonical notes and submitted grid icons without mutating observations`, () => {
    const pair = accessibilityFixture(options);
    pair.observation.rendered.reverse();
    const before = JSON.stringify(pair);
    const result = assessAccessibilityFeature(pair.baseline, pair.observation, options);
    assert.equal(result.pass, true, result.errors.join('; '));
    if (options.oneHanded) {
      assert.deepEqual([...new Set(pair.observation.notes.map(n => n.placement % 4))], [0, 1, 2, 3]);
      assert.deepEqual(pair.observation.notes.map(n => [n.placement, n.direction, n.angleOffset]),
        pair.baseline.notes.map(n => [n.placement, n.direction, n.angleOffset]));
      assert.ok(pair.observation.rendered.some(r => r.x < 0) && pair.observation.rendered.some(r => r.x > 0));
    }
    assert.equal(JSON.stringify(pair), before, 'pure assessment');
  });

  test(`accessibility ${label} rejects identity-only claims and wrong canonical or submitted geometry`, () => {
    const defects = {
      'ID-only unchanged chart': (a, b) => { b.notes = structuredClone(a.notes); b.rendered = structuredClone(a.rendered); },
      'wrong hand': (a, b) => { b.notes[0].hand = b.notes[0].hand === 'left' ? 'right' : 'left'; b.rendered[0].role = b.notes[0].hand; },
      'canonical hand on wrong side': (a, b) => { b.notes[0].placement = options.seated ? 6 : Math.floor(b.notes[0].placement / 4) * 4 + (options.oneHanded === 'left' ? 2 : 1); b.rendered[0].x = b.grid.columnX[b.notes[0].placement % 4]; },
      'wrong row': (a, b) => { b.notes[0].placement += 4; b.rendered[0].y = b.grid.rowY[Math.floor(b.notes[0].placement / 4)]; },
      'renderer role': (a, b) => { b.rendered[0].role = b.rendered[0].role === 'left' ? 'right' : 'left'; },
      'renderer X': (a, b) => { b.rendered[0].x += 1; },
      'renderer Y': (a, b) => { b.rendered[0].y += 1; },
      'later wrong-role frame': (a, b) => { b.rendered.push({ ...b.rendered[0], role: b.rendered[0].role === 'left' ? 'right' : 'left' }); },
      'later wrong-side frame': (a, b) => { b.rendered.push({ ...b.rendered[0], x: -b.rendered[0].x }); },
      'later wrong-height frame': (a, b) => { b.rendered.push({ ...b.rendered[0], y: b.rendered[0].y + 1 }); },
      'extra unbound hand icon': (a, b) => { b.rendered.push({ ...b.rendered[0], eventId: 'no-native-note' }); },
      'time drift': (a, b) => { b.notes[0].centerTimestampMs++; },
      'direction drift': (a, b) => { b.notes[0].direction = 'down'; },
      ...(!options.seated ? {
        'automatic opposite-hand mirror': (a, b) => { b.notes[1].direction = 3; b.notes[1].angleOffset = -.2; },
        'angle drift': (a, b) => { b.notes[0].angleOffset = -.2; },
        'unjustified Any': (a, b) => { delete b.notes[0].direction; b.notes[0].requiresDirection = false; },
        'chosen inner-column collapse': (a, b) => { b.notes.forEach(n => { n.placement = Math.floor(n.placement / 4) * 4 + (options.oneHanded === 'left' ? 1 : 2); }); b.rendered.forEach((r, i) => { r.x = b.grid.columnX[b.notes[i].placement % 4]; }); },
      } : {}),
      'source drift': (a, b) => { b.configuration.sourceHash = 'other'; },
      'package drift': (a, b) => { b.configuration.packageId = 'other'; },
      'base chart drift': (a, b) => { b.configuration.baseChartId = 'other'; },
      'package hash drift': (a, b) => { b.configuration.packageHash.value = 'other'; },
      'missing package hash': (a, b) => { delete a.configuration.packageHash; delete b.configuration.packageHash; },
      'missing identity': (a, b) => { delete a.configuration.sourceHash; delete b.configuration.sourceHash; },
      'missing grid': (a, b) => { delete b.grid; },
      'missing X geometry': (a, b) => { delete b.grid.columnX; },
      'missing Y geometry': (a, b) => { delete a.grid.rowY; },
      'missing configuration': (a, b) => { delete b.configuration; },
      'wrong mode': (a, b) => { b.configuration.mode = 'boxing'; },
      'empty event types': (a, b) => { b.eventTypes = []; },
      'missing event types': (a, b) => { delete b.eventTypes; },
      'insufficient notes': (a, b) => { b.notes.length = 2; b.rendered.length = 2; b.eventTypes = ['note', 'note']; },
      'duplicate canonical IDs': (a, b) => { b.notes[1].eventId = b.notes[0].eventId; },
      'invalid canonical placement': (a, b) => { b.notes[0].placement = 12; },
      'invalid canonical time': (a, b) => { b.notes[0].centerTimestampMs = NaN; },
      'missing notes': (a, b) => { delete b.notes; },
      'empty notes': (a, b) => { b.notes = []; },
      'empty baseline': a => { a.notes = []; },
      'missing renders': (a, b) => { delete b.rendered; },
      'empty renders': (a, b) => { b.rendered = []; },
      'insufficient renders': (a, b) => { b.rendered.length = 2; },
      'duplicate matched renders': (a, b) => { b.rendered = Array(3).fill(b.rendered[0]); },
      'unmatched renders': (a, b) => { b.rendered.forEach(r => { r.eventId = 'unknown'; }); },
      'unmatched final note': (a, b) => { b.notes.at(-1).centerTimestampMs += 11; },
      'baseline errors': a => { a.errors.push('native failure'); },
      'output errors': (a, b) => { b.errors.push('native failure'); },
      'missing errors': (a, b) => { delete b.errors; },
      'missing modifiers': (a, b) => { delete b.modifiers; },
      'wrong selected flags': (a, b) => { b.modifiers = { ...a.modifiers }; },
      'missing modifier ID': (a, b) => { b.configuration.modifierIds = []; },
      'wrong modifier ID': (a, b) => { b.configuration.modifierIds = ['one_handed_wrong']; },
      'one-hand-only baseline': a => { a.notes.forEach(n => { n.hand = 'left'; }); a.rendered.forEach(r => { r.role = 'left'; }); },
    };
    const unexpectedPasses = [];
    for (const [defect, mutate] of Object.entries(defects)) {
      const { baseline, observation } = accessibilityFixture(options);
      mutate(baseline, observation);
      if (assessAccessibilityFeature(baseline, observation, options).pass !== false) unexpectedPasses.push(defect);
    }
    assert.deepEqual(unexpectedPasses, [], 'every malformed observation must fail independently');
  });
}

test('one-handed accepts native simultaneous merge and sub-400ms culling, not alternating-hand filtering', () => {
  for (const hand of ['left', 'right']) {
    const options = { oneHanded: hand, seated: false }, { baseline, observation } = accessibilityFixture(options);
    // Three retained notes originally use both hands; simultaneous/nearby notes may be culled.
    baseline.notes[1].centerTimestampMs = baseline.notes[0].centerTimestampMs;
    baseline.notes[2].centerTimestampMs = baseline.notes[0].centerTimestampMs + 200;
    observation.notes = observation.notes.filter((n, i) => i !== 1 && i !== 2);
    observation.rendered = observation.rendered.filter(r => observation.notes.some(n => n.eventId === r.eventId));
    observation.eventTypes = observation.notes.map(() => 'note');
    const result = assessAccessibilityFeature(baseline, observation, options);
    assert.equal(result.pass, true, result.errors.join('; '));
    // A distant source note is still remapped, not silently retained on the opposite hand.
    observation.notes.at(-1).hand = hand === 'left' ? 'right' : 'left';
    observation.rendered.at(-1).role = observation.notes.at(-1).hand;
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false);
  }
});

test('one-handed admits only source-bound wrong-way Flow turn-final Any exceptions for either hand', () => {
  for (const hand of ['left', 'right']) {
    const { baseline, observation, options } = accessibilityFixture({ oneHanded: hand, seated: false });
    // The second note is the last retained note before this actual right turn.
    baseline.laneTurns = observation.laneTurns = [{ kind: 'right', startMs: 2100, endMs: 2500 }];
    baseline.notes[1].requiresDirection = true; // authored numeric 2 points left
    observation.notes[1].requiresDirection = false;
    delete observation.notes[1].direction;
    const before = JSON.stringify({ baseline, observation });
    const result = assessAccessibilityFeature(baseline, observation, options);
    assert.equal(result.pass, true, result.errors.join('; '));
    assert.equal(JSON.stringify({ baseline, observation }), before);
    for (const defect of ['no turn', 'different turns', 'toward turn', 'not final', 'not directional', 'wrong cell']) {
      const a = structuredClone(baseline), b = structuredClone(observation);
      if (defect === 'no turn') a.laneTurns = b.laneTurns = [];
      if (defect === 'different turns') a.laneTurns = [];
      if (defect === 'toward turn') a.notes[1].direction = 3;
      if (defect === 'not final') { a.laneTurns[0].endMs = 3500; b.laneTurns[0].endMs = 3500; }
      if (defect === 'not directional') a.notes[1].requiresDirection = false;
      if (defect === 'wrong cell') b.notes[1].placement++;
      assert.equal(assessAccessibilityFeature(a, b, options).pass, false, `${hand}: ${defect}`);
    }
  }
});

test('modifier observer captures actual Flow direction requirement and played turns without product writes', () => {
  const h = modifierObserverFixture();
  h.events[1].authoredBeat.requiresDirection = false;
  const cues = [{ kind: 'right', startMs: 2100, endMs: 2500 }, { kind: 'stance', startMs: 4000, endMs: 4500 }];
  h.game.authoredTransitionsForContent = () => ({ timeline: { cues } });
  h.step(0);
  const result = h.stop();
  assert.equal(result.notes[1].requiresDirection, false);
  assert.deepEqual(JSON.parse(JSON.stringify(result.laneTurns)), [cues[0]]);
  assert.equal(cues.length, 2);
});

test('seated requires an informative baseline and removes native hazards', () => {
  for (const hazard of ['bomb', 'obstacle', 'knee_drop', 'squat', 'weave_left']) {
    const { baseline, observation, options } = accessibilityFixture({ oneHanded: null, seated: true });
    observation.eventTypes.push(hazard);
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, hazard);
  }
  const { baseline, observation, options } = accessibilityFixture({ oneHanded: null, seated: true });
  baseline.notes.forEach(n => { n.placement = 4 + n.placement % 4; });
  baseline.rendered.forEach((r, i) => { r.y = baseline.grid.rowY[Math.floor(baseline.notes[i].placement / 4)]; });
  assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, 'baseline must contain nonmiddle rows');
  delete observation.eventTypes;
  assert.equal(assessAccessibilityFeature(accessibilityFixture(options).baseline, observation, options).pass, false, 'missing hazard records');
});

test('accessibility rejects malformed/contradictory options and missing observations without throwing', () => {
  const { baseline, observation } = accessibilityFixture();
  for (const options of [undefined, null, {}, [], { oneHanded: 'both', seated: false }, { oneHanded: 'left', seated: true },
    { oneHanded: null, seated: false }, { oneHanded: 'left', seated: 'false' }, { oneHanded: true, seated: false }]) {
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false, JSON.stringify(options));
  }
  for (const [a, b] of [[null, null], [baseline, null], [null, observation], [[], []], [0, false], ['bad', 17]]) {
    assert.equal(assessAccessibilityFeature(a, b, { oneHanded: 'left', seated: false }).pass, false);
  }
});

for (const boundary of ['baseline note', 'output note', 'output render']) {
  test(`accessibility refuses a null ${boundary} record without throwing`, () => {
    const { baseline, observation, options } = accessibilityFixture();
    if (boundary === 'baseline note') baseline.notes[0] = null;
    if (boundary === 'output note') observation.notes[0] = null;
    if (boundary === 'output render') observation.rendered[0] = null;
    assert.equal(assessAccessibilityFeature(baseline, observation, options).pass, false);
  });
}

test('feature proof admits callable accessibility keys only within existing cleared admin VR daily scope', () => {
  const base = { account: { kind: 'admin-on' }, mode: 'vr', daily: '2026-12-09', width: false, returning: false };
  for (const name of ['one-handed-left', 'one-handed-right', 'seated']) {
    const flag = key => key === 'feature-proof' ? name : undefined;
    assert.deepEqual(featureProofConfig(flag, base), { scenarios: [name], timeoutMs: 600000 });
    for (const patch of [{ account: { kind: 'free' } }, { account: { kind: 'guest' } }, { mode: 'flat' }, { daily: null }, { returning: true }, { width: true }]) {
      assert.throws(() => featureProofConfig(flag, { ...base, ...patch }), undefined, `${name}: ${JSON.stringify(patch)}`);
    }
    assert.throws(() => featureProofConfig(key => key === 'feature-proof' ? `${name},${name}` : undefined, base));
  }
});
