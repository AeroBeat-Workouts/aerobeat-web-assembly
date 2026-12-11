// @ts-check
// Source/config tests only. Import does not create accounts or launch a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { WORKOUT_ACCOUNT_KINDS, workoutAccountConfig, workoutAccountContract, createOwnedWorkoutFixtures } from '../scripts/workout-account-fixture.mjs';
const source = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
const helper = readFileSync(new URL('../scripts/workout-account-fixture.mjs', import.meta.url), 'utf8');
const flags = (kind, cleared = true) => key => ({ 'workout-account': kind, 'workout-account-cleared': cleared })[key];
const forbidden = new Proxy({}, { get() { throw new Error('credential input unexpectedly read'); } });
test('seven cases use raw tier and separate roles, never a fabricated toggle', () => {
  assert.deepEqual(WORKOUT_ACCOUNT_KINDS, ['guest', 'free', 'paid', 'dev-free', 'dev-paid', 'admin-on', 'admin-off']);
  assert.deepEqual(WORKOUT_ACCOUNT_KINDS.map(k => { const c = workoutAccountContract(k); return [k, c.tier, c.role, c.paid]; }), [
    ['guest', null, null, false], ['free', 'free', null, false], ['paid', 'paid', null, true],
    ['dev-free', 'free', 'dev', false], ['dev-paid', 'paid', 'dev', true],
    ['admin-on', 'admin', 'admin', true], ['admin-off', 'free', 'admin', false],
  ]);
});
test('unselected journeys and guest never inspect credential inputs', () => {
  assert.equal(workoutAccountConfig(['home'], flags('paid'), forbidden), null);
  assert.equal(workoutAccountConfig(['workout-entitlements'], flags('guest'), forbidden).token, null);
});
test('missing clearance, unknown case and missing token fail before any runtime', () => {
  for (const [kind, cleared] of [['paid', false], ['dev', true], ['admin', true]]) assert.throws(() => workoutAccountConfig(['workout-entitlements'], flags(kind, cleared), forbidden), /requires --workout-account/);
  assert.throws(() => workoutAccountConfig(['workout-entitlements'], flags('paid'), {}), /Missing owned genuine/);
  assert.throws(() => workoutAccountConfig(['workout-entitlements'], flags('paid'), { AEROBEAT_WORKOUT_ACCOUNT_TOKEN: ' ' }), /Missing owned genuine/);
});
test('account creation is inert without parent GO', async () => {
  await assert.rejects(createOwnedWorkoutFixtures(), /explicit parent GO/);
});
test('existing runner reuses native setup, token hook, real targets, PNGs and actual Flow', () => {
  const branch = source.slice(source.indexOf('    if (workoutOnly) {'), source.indexOf('    if (accountOnly) {'));
  for (const contract of ['window.__integration.setApiToken(token)', "x.auth.api.request('/v1/music')", "await select('preview-workout-cta')", "session?.state === 'playing'", "await snapshot('playing-flow')", "await select('hud-pause')", "await button('b-button')", "await select(vrMode ? 'pause-exit' : 'pause-quit')", "audio.getStatus().state === 'playing'"]) assert.ok(branch.includes(contract), contract);
  const setupEnd = source.indexOf('    must(`${J.j} native Continue reaches Home');
  assert.ok(setupEnd >= 0 && setupEnd < source.indexOf('    if (workoutOnly) {') && setupEnd < source.indexOf('    if (accountOnly) {'));

  assert.ok(source.includes('window.__integration.game.getBodyTrackingSnapshot()'));
  assert.ok(source.includes('native webcam T-pose is genuinely measured and current'));
  assert.ok(source.includes("journey === 'workout-entitlements' || vrSmoke ? 'metaQuest2'"));
  assert.match(source, /'workout-entitlements': round5FirstVertical/);
  assert.match(source, /OPTIONS\['workout-entitlements'\] = OPTIONS\['round5-first-vertical'\]/);
  assert.doesNotMatch(branch, /\.fulfill\(|setBodyCalibration|setAthleteDifficulty\(|setWorkoutModifiers\(|\.athlete\s*=(?!=)|\.tier\s*=(?!=)|showRound5\(|startRun\(/);
});
test('flat setup waits for native tracking, Next, measured current calibration and exact Continue', () => {
  const start = source.indexOf('      must(`${J.j} recorded camera fixture exists');
  const flat = source.slice(start, source.indexOf('    must(`${J.j} native Continue reaches Home', start));
  const predicate = label => {
    const begin = flat.indexOf('await until(page, ', flat.indexOf(label)) + 'await until(page, '.length;
    return flat.slice(begin, flat.indexOf(', null, 120000)', begin));
  };
  const tracking = { state: 'ready', error: null, feed: { source: { readyState: 2 }, width: 640, height: 480, frameVersion: 1 } };
  const calibrated = { source: 'webcam', status: 'measured', fresh: true, tracking: true, calibrationId: 'actual-unit-profile' };
  const setup = { checkpoint: { id: 'final' }, measured: calibrated };
  const run = (body, t = tracking, c = calibrated, s = setup, route = 'setup-webcam') => Boolean(vm.runInNewContext(`(${body})()`, {
    window: { __integration: { game: { getBodyTrackingSnapshot: () => t, getBodyCalibrationSnapshot: () => c }, round5: { route },
      camera: { session: { cv: { getStatus: () => ({ poseFrameCount: 99 }) } }, video: { readyState: 4 } } },
      __round5RayObservation: { cameraSetup: s } }
  }));
  const track = predicate('const ready ='), measure = predicate('native webcam T-pose');
  assert.equal(run(track), true);
  for (const t of [{ ...tracking, state: 'loading' }, { ...tracking, error: 'native failure' }, { ...tracking, feed: null }]) assert.equal(run(track, t), false, 'menu hand-CV cannot make native tracking ready');
  assert.equal(run(measure), true);
  for (const c of [{ ...calibrated, status: 'pending' }, { ...calibrated, status: 'restored' }, { ...calibrated, fresh: false },
    { ...calibrated, tracking: false }, { ...calibrated, calibrationId: null }, { ...calibrated, calibrationId: 'other' }]) assert.equal(run(measure, tracking, c), false);
  assert.equal(run(measure, tracking, calibrated, { checkpoint: null, measured: null }, 'home'), false, 'Home alone never proves calibration');
  assert.ok(flat.indexOf('cameraSetup =') < flat.indexOf("await select('camera-continue')"));
  assert.ok(flat.includes('witnessedCameraContinue(cameraCheckpoint, consumed.route, consumed.events)'));
  assert.ok(flat.includes('cameraCheckpoint.id !== nextId'));
  assert.doesNotMatch(flat, /select\('allow-camera'|__integration\.camera|setBodyCalibration|requestBodyCalibration|showRound5\(|startRun\(/);
});

test('passive native observer captures only final Continue before consumption and genuine measurement', () => {
  const begin = source.indexOf('        const setup = observation.cameraSetup;');
  const block = source.slice(begin, source.indexOf('        window.__round5DiagnosticRects =', begin));
  const observation = { cameraSetup: { nextId: 'next', checkpoint: null, measured: null } };
  const part = { key: 'camera-continue', id: 'next', alive: true, removing: false };
  let calibration = { source: 'webcam', status: 'pending', fresh: false, tracking: false, calibrationId: null };
  const x = { round5: { route: 'setup-webcam', kit: { items: [part] } }, game: { getBodyCalibrationSnapshot: () => calibration } };
  const observe = s => vm.runInNewContext(block, { observation, x, s, performance: { now: () => 20 } });
  observe({}); assert.equal(observation.cameraSetup.checkpoint, null, 'Next is never the final generation');
  part.id = 'final'; observe({ consumed: { name: 'final' } });
  assert.equal(observation.cameraSetup.checkpoint, null, 'a first-seen consumed target is too late');
  observe({ arming: { target: { name: 'final' }, startedAt: 12 } });
  assert.equal(observation.cameraSetup.checkpoint.id, 'final'); assert.equal(observation.cameraSetup.checkpoint.startedAt, 12);
  assert.equal(observation.cameraSetup.measured, null);
  calibration = { source: 'webcam', status: 'measured', fresh: true, tracking: false, calibrationId: 'unit' };
  observe({}); assert.equal(observation.cameraSetup.measured, null, 'measurement without current native tracking is insufficient');
  calibration.tracking = true; observe({}); assert.equal(observation.cameraSetup.measured.calibrationId, 'unit');
});

test('shared native Play helper keeps world and DOM guards in real XR and flat hosting', async () => {
  const start = source.indexOf('async function waitForRun(');
  const code = source.slice(start, source.indexOf('\n/** The library', start));
  for (const xr of [true, false]) {
    const canvas = { getBoundingClientRect: () => ({ width: 1280, height: 800 }) };
    const app = { graphicsDevice: { canvas } };
    const game = { hostedFlat: !xr, sessionStartRequested: true, graph: {
      renderer: { app }, gameplay: { getSnapshot: () => ({ session: { purpose: 'play', state: 'playing' } }) }
    }, shadowRoot: { querySelector: () => null } };
    const menu = { app, xr: { active: xr }, hidden: false, targets: [{ root: { enabled: false }, handle: { disabled: true } }] };
    const context = { J: { j: 'source-only', page: {}, ev: fn => fn() },
      document: { querySelector: () => game, body: { classList: { contains: () => !xr } } },
      window: { __integration: { menu, round5: { route: 'playing' } } },
      getComputedStyle: () => ({ display: 'block', visibility: 'visible' }),
      until: async (_page, fn, arg) => { assert.equal(Boolean(fn(arg)), true); return true; },
      gameState: async () => ({ body: !xr, back: false, nativeHud: true, mode: 'game', purpose: 'play', state: 'playing' }),
      must: (_label, actual) => assert.equal(Boolean(actual), true)
    };
    await vm.runInNewContext(`${code}; waitForRun(J, 'play', 'Search Workout')`, context);
  }
  assert.match(code, /!scene\.gameCanvas && !scene\.environment/);
  assert.match(code, /scene\.sameApp && scene\.menuCanvas/);
});

test('Search outcome recognizes stable native XR Play without a transient flat start flag', () => {
  const start = source.indexOf("          return ['pending', 'error'].includes(x.state.run?.preparation?.status)");
  assert.ok(start >= 0);
  const code = source.slice(start, source.indexOf('\n', start));
  const actual = (session, preparation) => vm.runInNewContext(`(()=>{${code}})()`, { x: {
    state: { run: { preparation: preparation ? { status: preparation } : null } },
    game: { hostedFlat: false, sessionStartRequested: false, graph: { gameplay: { getSnapshot: () => ({ session: { state: session } }) } } }
  } });
  assert.equal(actual('playing'), true);
  assert.equal(actual('idle'), false);
  assert.equal(actual('idle', 'pending'), true);
  assert.equal(actual('idle', 'error'), true);
});

test('Search scrolls actual arrows until the requested cropped row is eligible', async () => {
  const start = source.indexOf('      for (let n = 0; n < providerResults.length; n++)', source.indexOf('const runBeatSaverSearch'));
  assert.ok(start >= 0);
  const code = source.slice(start, source.indexOf('      await select(`search-result-${index}`)', start));
  for (const initiallyDisabled of [true, false]) {
    const row = { key: 'search-result-15', alive: true, removing: false, hidden: false, disabled: initiallyDisabled, show: 1, target: { live: true } };
    const arrows = [];
    await vm.runInNewContext(`(async()=>{${code}})()`, {
      providerResults: Array(20).fill({}), index: 15,
      window: { __integration: { round5: { kit: { items: [row] } } } },
      ev: (fn, arg) => fn(arg), select: async key => { arrows.push(key); if (arrows.length === 2) row.disabled = false; }
    });
    assert.deepEqual(arrows, initiallyDisabled ? ['search-results-down','search-results-down'] : []);
  }
  assert.doesNotMatch(code, /onSelect\(|\.highlight\(|\.disabled\s*=/);
});

test('Search uses genuine world keyboard in XR and DOM input only outside XR', async () => {
  const start = source.indexOf('      if (vrMode) {', source.indexOf("      await select('search-field');", source.indexOf('const runBeatSaverSearch')));
  const code = source.slice(start, source.indexOf('      must(`${J.j} live BeatSaver search', start));
  const keys = [];
  await vm.runInNewContext(`(async()=>{${code}})()`, {
    vrMode: true, evidence: { query: 'linkin park' }, beatSaverSearch: 'Linkin Park',
    select: async key => keys.push(key), page: { locator() { throw new Error('XR has no DOM search input'); } }
  });
  assert.deepEqual(keys, ['key-l','key-i','key-n','key-k','key-i','key-n','key-_','key-p','key-a','key-r','key-k','search-keyboard-done']);
  const dom = [];
  await vm.runInNewContext(`(async()=>{${code}})()`, {
    vrMode: false, beatSaverSearch: 'Linkin Park', select() { throw new Error('Flat must use native DOM entry'); },
    page: { locator: selector => ({ fill: async text => dom.push([selector, text]), press: async key => dom.push([selector, key]) }) }
  });
  assert.deepEqual(dom, [['#search-v2-input','Linkin Park'],['#search-v2-input','Enter']]);
  const branch = source.slice(source.indexOf('const runBeatSaverSearch'), source.indexOf('const runTodayDaily'));
  assert.ok(branch.includes("await select(vrMode ? 'pause-exit' : 'pause-quit')"));
  assert.doesNotMatch(code, /\.fulfill\(|requestQuery\(|\.search\(|onSelect\(|showRound5\(|startRun\(/);
});

test('Search cached-ready is explicit/map-bound and cannot select mandatory cold/error coverage', () => {
  const block = source.slice(source.indexOf("const beatSaverSearch = flag('beatsaver-search');"), source.indexOf('const widthWorldSmoke ='));
  const parse = (values, account = { kind: 'admin-on', paid: true }, mode = 'flat') => vm.runInNewContext(`${block}\n({ready:beatSaverExpectReady,error:beatSaverExpectError})`, {
    flag: key => values[key], workoutAccount: account, journeys: ['workout-entitlements'], round5Mode: mode
  });
  const ready = { 'beatsaver-search': 'Linkin Park', 'beatsaver-map': '5E', 'beatsaver-expect-ready': true };
  assert.equal(parse(ready).ready, true); assert.equal(parse(ready).error, false);
  for (const values of [
    { ...ready, 'beatsaver-search': undefined }, { ...ready, 'beatsaver-map': undefined },
    { ...ready, 'beatsaver-map': '../bad' }, { ...ready, 'beatsaver-expect-error': true },
    { ...ready, 'beatsaver-expect-ready': 'false' }
  ]) assert.throws(() => parse(values), /requires|mutually exclusive|boolean/);
  assert.throws(() => parse(ready, { kind: 'guest', paid: false }), /cleared paid/);
  const paid = { kind: 'admin-on', paid: true };
  for (const mode of ['flat', 'vr']) {
    assert.equal(parse(ready, paid, mode).ready, true);
    assert.equal(parse({ 'beatsaver-search': 'Linkin Park' }, paid, mode).ready, false);
    assert.equal(parse({ 'beatsaver-search': 'Linkin Park', 'beatsaver-expect-error': true }, paid, mode).error, true);
  }
  assert.throws(() => parse(ready, paid, 'unsupported'), /flat\/VR/);
});

test('cached-ready permits normal signed-in picks but rejects observed queued/leased/cold work', () => {
  const start = source.indexOf('        // Normal authorized signed-in picks may dispatch;');
  assert.ok(start >= 0);
  const block = source.slice(start, source.indexOf('      } else {', start));
  const own = row => row.path === '/v1/maps/beatsaver/5E/package';
  const check = traffic => vm.runInNewContext(block, { traffic, own, J: { j: 'workout-entitlements' },
    must: (_name, pass) => assert.equal(pass, true) });
  // Ordinary Flow/Boxing with lanes/knees Off need not send selected-v1.
  const warm = [{ method: 'POST', path: '/v1/picks', jobState: 'done' },
    { method: 'GET', path: '/v1/maps/beatsaver/5E/package', status: 200 }];
  check(warm);
  for (const jobState of ['queued', 'leased']) assert.throws(() => check([...warm, { path: '/v1/jobs/unit', jobState }]));
  assert.throws(() => check([...warm, { path: '/v1/maps/beatsaver/5E/package', status: 404 }]));
  assert.doesNotMatch(source, /readyPickAttempts|blockedPickAttempts|cached-ready forbids attempted pick|serviceWorkers: 'block'/);
  const opening = source.slice(source.indexOf('async function openJourney('), source.indexOf('  const page = await context.newPage();', source.indexOf('async function openJourney(')));
  assert.doesNotMatch(opening, /\/v1\/picks|beatSaverExpectReady/);
});

test('cached-ready rejoins the real final packet/native/audio checks, never the required cold/error oracle', () => {
  const branch = source.slice(source.indexOf('  const runBeatSaverSearch ='), source.indexOf('  const runTodayDaily ='));
  assert.match(branch, /if \(beatSaverExpectReady\) \{[\s\S]*?\} else \{\s*if \(beatSaverExpectError\)/);
  for (const check of ['genuine cold conversion detaches at120s', "detached.status === 'pending'", "row.jobState === 'failed'",
    'real cache miss converts through returned job Location', 'packet?.family.length === 5',
    "packet.family.find(p => p.difficulty === 'Expert').packageId === played.packageId", 'packet.audio.leadSeconds === 0',
    'packet.audio.gainDb === 0', "bytes.subarray(0, 4).toString('ascii') === 'OggS'", 'sha256 === packet.audio.sha256',
    "key.toLowerCase() === 'authorization'", "played.state === 'playing'", "played.difficulty.level === 'Expert'",
    'a.getClockSnapshot().positionSeconds > start + .25', "case: beatSaverExpectReady ? 'cached-ready'",
    'coverage: { readyPlay: false, coldPending: false, backendError: false }']) assert.ok(branch.includes(check), check);
  assert.doesNotMatch(branch, /\.fulfill\(|startRun\(|showRound5\(|setAthleteDifficulty\(/);
});

test('owned fixture uses genuine Cognito and full account DELETE, not charged recording smoke', () => {
  for (const call of ['AdminCreateUserCommand', "MessageAction: 'SUPPRESS'", 'AdminSetUserPasswordCommand', 'InitiateAuthCommand', 'AdminGetUserCommand', 'athletes.setTier', 'athletes.setRoles', "call('DELETE', '/v1/me'", "['/v1/me', '/v1/me/data']", "status: 'failed'"]) assert.ok(helper.includes(call), call);
  assert.doesNotMatch(helper, /import\([^\n]*smoke-installed|workout-recordings|client-batch|ClientSecret\s*:/);
  assert.ok(helper.indexOf('await owned(a)') < helper.indexOf("call('DELETE', '/v1/me'"));
  assert.ok(helper.indexOf('const row = await owned(a)') < helper.indexOf('await athletes.setTier'));
  assert.match(helper, /AEROBEAT_WORKOUT_ACCOUNT_TOKEN: a\?\.token/);
  assert.match(helper, /finally \{[\s\S]*await fixtures.cleanup\(\)/);
});
