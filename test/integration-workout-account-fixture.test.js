// @ts-check
// Source/config tests only. Import does not create accounts or launch a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { inspectBeatSaverArchive, computeBeatSaverMapHash } from '@aerobeat/web-vendor-beatsaver';
import { sourceAudioFixture } from './source-audio-fixture.js';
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
test('standing Pro is opt-in for isolated paid Search only, without a fixture token', () => {
  const config = (overrides = {}, journeys = ['workout-entitlements']) => workoutAccountConfig(journeys,
    key => ({ 'workout-account': 'paid', 'workout-account-cleared': true, 'standing-pro': true,
      'beatsaver-search-only': true, ...overrides })[key], forbidden);
  assert.deepEqual(config(), { ...workoutAccountContract('paid'), token: null, standingPro: true });
  for (const invalid of [{ 'workout-account': 'guest' }, { 'beatsaver-search-only': false }, { 'standing-pro': 'false' }])
    assert.throws(() => config(invalid), /isolated paid Search/);
  assert.throws(() => config({}, ['workout-entitlements', 'home']), /isolated paid Search/);
  assert.throws(() => config({ 'workout-account-cleared': false }), /requires --workout-account/);
});
test('account creation is inert without parent GO', async () => {
  await assert.rejects(createOwnedWorkoutFixtures(), /explicit parent GO/);
});
test('invalid signed fixture subsets reject before SDK loading or any AWS/API action', async () => {
  for (const kinds of [null, 'admin-on', [], ['guest'], ['unknown'], ['admin-on', 'guest'], ['admin-on', 'admin-on'], [undefined], [1], Array(1)]) {
    await assert.rejects(createOwnedWorkoutFixtures({ parentGo: true, kinds, vendorRoot: '/must-not-load-fixture-sdk' }), /nonempty unique subset of signed/);
  }
});
test('fixture selection keeps all six by default and only explicitly selected signed kinds before the unchanged lifecycle', async () => {
  // Execute the actual preflight, stopping before its first SDK/local vendor load.
  const start = helper.indexOf('export async function createOwnedWorkoutFixtures(');
  const boundary = helper.indexOf("  const API =", start);
  const select = vm.runInNewContext(`(${helper.slice(start, boundary).replace('export async function', 'async function')} return selectedKinds; })`, { WORKOUT_ACCOUNT_KINDS });
  assert.deepEqual(Array.from(await select({ parentGo: true })), WORKOUT_ACCOUNT_KINDS.filter(kind => kind !== 'guest'));
  const kinds = ['admin-on'];
  const selected = await select({ parentGo: true, kinds });
  kinds.push('paid');
  assert.deepEqual(Array.from(selected), ['admin-on'], 'selection is copied before async lifecycle work');
  for (const kind of WORKOUT_ACCOUNT_KINDS.filter(kind => kind !== 'guest')) assert.deepEqual(Array.from(await select({ parentGo: true, kinds: [kind] })), [kind]);
  assert.deepEqual(Array.from(await select({ parentGo: true, kinds: ['admin-off', 'free'] })), ['admin-off', 'free']);
  assert.ok(boundary < helper.indexOf('const require = createRequire', start));
  assert.match(helper, /for \(const kind of selectedKinds\) \{/);
  assert.match(helper, /fixtures = await createOwnedWorkoutFixtures\(\{ parentGo \}\)/, 'matrix retains default all-six creation');
});

test('existing runner reuses native setup, token hook, real targets, PNGs and actual Flow', () => {
  const branch = source.slice(source.indexOf('    if (workoutOnly) {'), source.indexOf('    if (accountOnly) {'));
  for (const contract of ['window.__integration.setApiToken(token)', "x.auth.api.request('/v1/music')", "await select('preview-workout-cta')", "session?.state === 'playing'", "await snapshot('playing-flow')", "await select('hud-pause')", "await route('paused')", "await select(vrMode ? 'pause-exit' : 'pause-quit')", "audio.getStatus().state === 'playing'"]) assert.ok(branch.includes(contract), contract);
  // B/Y must preserve play and pause. The XR vertical checks them independently of the entitlement run.
  for (const contract of ["['right', 'b-button']", "['left', 'y-button']", "await checkSecondaryButtons('playing')", "await checkSecondaryButtons('paused_manual')"]) assert.ok(source.includes(contract), contract);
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
    const run = () => vm.runInNewContext(`${code}; waitForRun(J, 'play', 'Search Workout')`, context);
    await run();
    if (xr) continue;
    const items = ['between-panel', 'between-song', 'between-exit'].map(key => ({ key, alive: true, want: 1 }));
    context.window.__integration.round5 = { route: 'between', kit: { items } };
    for (const state of ['calibrating', 'countdown', 'playing']) {
      game.graph.gameplay.getSnapshot = () => ({ session: { purpose: 'play', state } });
      context.gameState = async () => ({ body: true, back: false, nativeHud: false, mode: 'game', purpose: 'play', state });
      if (state === 'playing') { await assert.rejects(run(), assert.AssertionError); continue; }
      await run();
      items[2].disabled = true;
      await assert.rejects(run(), assert.AssertionError);
      items[2].disabled = false;
      menu.targets[0].root.enabled = true;
      await assert.rejects(run(), assert.AssertionError);
      menu.targets[0].root.enabled = false;
    }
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
      providerResults: Array(20).fill({}), index: 15, beatSaverSearchOnly: false,
      window: { __integration: { round5: { kit: { items: [row] } } } },
      ev: (fn, arg) => fn(arg), select: async key => { arrows.push(key); if (arrows.length === 2) row.disabled = false; }
    });
    assert.deepEqual(arrows, initiallyDisabled ? ['search-results-down','search-results-down'] : []);
  }
  assert.doesNotMatch(code, /onSelect\(|\.highlight\(|\.disabled\s*=/);
});

test('Search requires native focus and a retained draft before Enter in XR and flat', async () => {
  const start = source.indexOf("      await select('search-field');", source.indexOf('const runBeatSaverSearch'));
  const code = source.slice(start, source.indexOf('      must(`${J.j} live BeatSaver search', start));
  for (const vrMode of [true, false]) {
    const query = vrMode ? 'linkin park' : 'Linkin Park';
    const events = [], field = {}, document = { activeElement: null };
    const run = () => vm.runInNewContext(`(async()=>{${code}})()`, {
      vrMode, document, J: { j: 'unit' }, evidence: { query },
      must: (label, ok) => assert.ok(ok, label), select: key => events.push(key), snapshot: key => events.push(key),
      page: { locator(selector) {
        assert.equal(selector, '#search-v2-input');
        return { evaluate: fn => fn(field), inputValue: () => field.value };
      }, keyboard: { press: key => events.push(key), insertText: text => events.push(text) } }
    });
    await assert.rejects(run(), /focuses native input/);
    assert.deepEqual(events, ['search-field']);
    document.activeElement = field;
    await assert.rejects(run(), /retains the typed draft/);
    assert.ok(!events.includes('Enter'));
    events.length = 0; field.value = query;
    await run();
    assert.deepEqual(events, ['search-field', 'Control+a', query, 'beatsaver-search-draft', 'Enter']);
  }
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
    assert.equal(parse({ 'beatsaver-search': 'Linkin Park', 'beatsaver-map': 'a7' }, paid, mode).ready, false);
    assert.equal(parse({ 'beatsaver-search': 'Linkin Park', 'beatsaver-map': 'a7', 'beatsaver-expect-error': true }, paid, mode).error, true);
    assert.throws(() => parse({ 'beatsaver-search': 'Linkin Park' }, paid, mode), /explicit C4-approved/);
  }
  assert.throws(() => parse(ready, paid, 'unsupported'), /--beatsaver-search requires cleared paid journey or exact cached5E guest VR Flow alone/);
  const row0 = { 'beatsaver-search': 'Linkin Park', 'beatsaver-search-only': true };
  assert.equal(parse(row0, paid, 'vr').ready, false);
  for (const values of [{ ...row0, 'beatsaver-map': '5e' }, { ...row0, 'beatsaver-expect-ready': true }, { ...row0, 'beatsaver-search-only': 'false' }]) assert.throws(() => parse(values, paid, 'vr'), /requires VR Search/);
  assert.throws(() => parse(row0, paid, 'flat'), /requires VR Search/);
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
    "packet.family.find(p => p.difficulty === 'Expert').packageId === played.packageId", 'Number.isFinite(packet.audio.leadSeconds)',
    'Number.isFinite(packet.audio.gainDb)', "rendered?.ogg === 'OggS'", 'originalSha256 === packet.audio.sha256',
    'sha256 === packet.audio.archiveSha256', 'versionHash === packet.audio.versionHash', 'e.assetHash === `sha256:${rendered.sha256}`',
    "key.toLowerCase() === 'authorization'", "played.state === 'playing'", "played.difficulty.level === 'Expert'",
    'a.getClockSnapshot().positionSeconds > start + .25', "case: beatSaverExpectReady ? 'cached-ready'",
    'coverage: { readyPlay: false, coldPending: false, backendError: false }']) assert.ok(branch.includes(check), check);
  assert.doesNotMatch(branch, /\.fulfill\(|startRun\(|showRound5\(|setAthleteDifficulty\(/);
});

test('VR theme smoke is isolated and retains actual session identity without Exit or re-entry', () => {
  const begin = source.indexOf("const vrThemeSmoke = flag('vr-theme-smoke')");
  const config = source.slice(begin, source.indexOf('// Urgent exact-day', begin));
  const parse = (overrides = {}) => vm.runInNewContext(config, { flag: key => key === 'vr-theme-smoke' ? true : undefined,
    workoutAccount: { kind: 'admin-on' }, round5Mode: 'vr', beatSaverSearch: null, widthWorldSmoke: false, ...overrides });
  parse();
  for (const overrides of [{ round5Mode: 'flat' }, { workoutAccount: { kind: 'guest' } }, { widthWorldSmoke: true }, { beatSaverSearch: 'Linkin Park' }]) assert.throws(() => parse(overrides), /requires cleared admin-on/);
  const branch = source.slice(source.indexOf('  const runVrThemeSmoke ='), source.indexOf('  const runBeatSaverSearch ='));
  assert.ok(branch.includes("['winter-holidays', 'new-years', 'frutiger-aero', 'frutiger-aqua']"));
  for (const control of ["select('v2-settings-theme')", "select('theme-up')", "select('theme-down')", 'select(`theme-row-${theme}`)', "select('theme-switch')"]) assert.ok(branch.includes(control), control);
  assert.doesNotMatch(branch, /select\('enter-vr'|select\('v2-utility-mode'|switcher\.show\(|\.switchTheme\(|\.disabled\s*=|showRound5\(/);
  const start = branch.indexOf('          return m.app === before.app');
  const predicate = branch.slice(start, branch.indexOf('\n        }, baseline)', start));
  const app = { root: {}, xr: { session: {} } }, game = {}, rec = { calls: [{}], ends: 0 };
  const before = { app, root: app.root, session: app.xr.session, game, requests: 1, ends: 0 };
  const same = () => vm.runInNewContext(`(()=>{${predicate}})()`, { m: { app }, x: { game }, before, window: { __xrRec: rec } });
  assert.equal(same(), true); app.xr.session = {}; assert.equal(same(), false);
  app.xr.session = before.session; rec.ends++; assert.equal(same(), false);
});

test('native row0-only refuses cropping without scroll and returns before Workout', async () => {
  const start = source.indexOf('      for (let n = 0; n < providerResults.length; n++)', source.indexOf('const runBeatSaverSearch'));
  const code = source.slice(start, source.indexOf('      await select(`search-result-${index}`)', start));
  for (const disabled of [true, false]) {
    const run = () => vm.runInNewContext(`(async()=>{${code}})()`, {
      providerResults: [{}], index: 0, beatSaverSearchOnly: true, J: { j: 'unit' },
      window: { __integration: { round5: { kit: { items: [{ key: 'search-result-0', alive: true, show: 1, disabled, target: { live: true } }] } } } },
      ev: (fn, arg) => fn(arg), must: (_name, pass) => assert.equal(pass, true), select: () => { throw new Error('row0 must not scroll'); }
    });
    if (disabled) await assert.rejects(run()); else await run();
  }
  const selected = source.indexOf('      await select(`search-result-${index}`)', start);
  const stop = source.indexOf('      if (beatSaverSearchOnly) {', selected);
  const workout = source.indexOf("      await select('preview-mode-flow');", stop);
  assert.ok(selected > start && stop > selected && workout > stop);
  assert.doesNotMatch(source.slice(selected, workout), /search-workout/);
  assert.match(source.slice(selected, stop), /await route\('preview'\)/);
  assert.match(source.slice(selected, stop), /playlistId\.toLowerCase/);
  const block = source.slice(stop, workout);
  assert.match(block, /row0Selection = true/); assert.match(block, /return;/); assert.match(block, /\/v1\/picks/);
});

test('Option A packet oracle accepts real edit metadata, not a legacy ready label', () => {
  const start = source.indexOf('      must(`${J.j} Option A full-five source packet');
  const code = source.slice(start, source.indexOf('      const transfer = sourceTransfers', start));
  const family = ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'].map(difficulty => ({ difficulty, packageId: difficulty, packageHash: 'hash' }));
  const audio = { serverDelivered: false, provider: 'beatsaver', mapId: '5e', versionHash: 'a'.repeat(40), leadSeconds: 1.25, gainDb: -2.5, verify: 'sha256', sha256: 'b'.repeat(64) };
  const run = (patch = {}, rows = family) => vm.runInNewContext(code, { J: { j: 'unit' }, packet: { family: rows, audio: { ...audio, ...patch } },
    played: { packageId: 'Expert' }, providerDetail: { mapId: '5e', versionHash: 'a'.repeat(40) }, must: (name, pass) => assert.equal(Boolean(pass), true, name) });
  run(); run({ leadSeconds: 0, gainDb: 0 });
  for (const patch of [{ serverDelivered: true }, { versionHash: 'c'.repeat(40) }, { mapId: 'other' }, { leadSeconds: NaN }, { gainDb: undefined }, { sha256: null }]) assert.throws(() => run(patch));
  assert.throws(() => run({}, family.slice(1)));
});

test('Option A source oracle checks actual archive, Info entry and version for cached AND cold', async () => {
  const fixture = await sourceAudioFixture();
  const audio = { ...fixture.bundle.audioManifest.source, ...fixture.bundle.audioManifest.edits,
    verify: 'sha256', sha256: fixture.bundle.audioManifest.verify.sha256,
    versionHash: fixture.bundle.audioManifest.source.sourceVersionHash };
  const start = source.indexOf('      const transfer = sourceTransfers.get(packet.audio.sourceDownloadUrl);');
  const block = source.slice(start, source.indexOf('      // Read only the normal prepared native family.', start));
  const run = async (patch = {}, headers = {}) => {
    const evidence = {}, transfer = { request: () => ({ allHeaders: async () => headers }), body: async () => Buffer.from(fixture.archive), status: () => 200 };
    await vm.runInNewContext(`(async()=>{${block}})()`, { packet: { audio: { ...audio, ...patch } },
      sourceTransfers: new Map([[audio.sourceDownloadUrl, transfer]]), J: { j: 'unit' }, evidence,
      must: (name, pass) => assert.equal(Boolean(pass), true, name), createHash, inspectBeatSaverArchive, computeBeatSaverMapHash });
    return evidence;
  };
  assert.equal((await run()).audioTransfer.originalSha256, audio.sha256);
  for (const patch of [{ archiveSha256: '0'.repeat(64) }, { sha256: '0'.repeat(64) }, { versionHash: '0'.repeat(40) }, { entry: 'decoy.ogg' }, { sourceDownloadUrl: 'https://cdn.beatsaver.com/other.zip' }]) await assert.rejects(run(patch));
  await assert.rejects(run({}, { Authorization: 'unit-not-a-token' }));
  assert.doesNotMatch(block, /if \(beatSaverExpectReady\)|fetch\(|getBytes\(/, 'cold must use the same passive transfer oracle, never refetch');
});

test('rendered-audio oracle rejects absent, partial or source-hash-bound native families', () => {
  const start = source.indexOf('      const rendered = evidence.renderedAudio;');
  const code = source.slice(start, source.indexOf('      must(`${J.j} BeatSaver Option A', start));
  const sha256 = 'a'.repeat(64), family = ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'].map(difficulty => ({ difficulty, packageId: difficulty }));
  const entries = family.map(p => ({ ...p, assetHash: `sha256:${sha256}`, packageHash: 'native-rebound-hash' }));
  const run = renderedAudio => vm.runInNewContext(code, { evidence: { renderedAudio }, packet: { family }, J: { j: 'unit' }, must: (name, pass) => assert.equal(Boolean(pass), true, name) });
  const valid = { ogg: 'OggS', bytes: 100, sha256, entries };
  run(valid);
  for (const bad of [null, { ...valid, ogg: 'RIFF' }, { ...valid, entries: entries.slice(1) },
    { ...valid, entries: entries.map(e => ({ ...e, assetHash: `sha256:${'b'.repeat(64)}` })) },
    { ...valid, entries: entries.map(e => ({ ...e, packageId: 'wrong' })) }]) assert.throws(() => run(bad));
});

test('controlled cold oracle requires exactly one initial pick and GET-only same-Location DONE', () => {
  const initialStart = source.indexOf('      must(`${J.j} controlled cold source has exactly one normal UI pick`');
  const initial = source.slice(initialStart, source.indexOf('\n', initialStart));
  const check = (name, pass) => assert.equal(Boolean(pass), true, name);
  for (const postsAtDetach of [0, 1, 2]) {
    const run = () => vm.runInNewContext(initial, { J: { j: 'unit' }, postsAtDetach, must: check });
    if (postsAtDetach === 1) run(); else assert.throws(run);
  }
  const start = source.indexOf('      const continuation = J.dailyNetwork.requests.slice(requestsAtDetach)');
  const code = source.slice(start, source.indexOf('      evidence.coverage.coldPending = true;', start));
  const location = '/v1/requests/c4-cold-one', done = { path: location, jobState: 'done', chartKey: 'chart', packageSha256: 'hash' };
  const run = (requests, traffic = [done]) => vm.runInNewContext(code, { requestsAtDetach: 1, postsAtDetach: 1, detachedLocation: location, evidence: {},
    J: { j: 'unit', dailyNetwork: { requests: [{ method: 'POST', path: '/v1/picks' }, ...requests], traffic } }, must: check });
  run([{ method: 'GET', path: location }]);
  run([{ method: 'GET', path: '/v1/maps/beatsaver/93/package' }, { method: 'GET', path: location }]);
  for (const requests of [[], [{ method: 'POST', path: location }], [{ method: 'GET', path: '/v1/jobs/other' }]]) assert.throws(() => run(requests));
  for (const traffic of [[], [{ ...done, jobState: 'leased' }], [{ ...done, path: '/v1/jobs/other' }], [{ ...done, packageSha256: null }]]) assert.throws(() => run([{ method: 'GET', path: location }], traffic));
});

test('owned fixture uses genuine Cognito and full account DELETE, not charged recording smoke', () => {
  for (const call of ['AdminCreateUserCommand', "MessageAction: 'SUPPRESS'", 'AdminSetUserPasswordCommand', 'InitiateAuthCommand', 'AdminGetUserCommand', 'athletes.setTier', 'athletes.setRoles', "call('DELETE', '/v1/me'", "['/v1/me', '/v1/me/data']", "status: 'failed'"]) assert.ok(helper.includes(call), call);
  assert.doesNotMatch(helper, /import\([^\n]*smoke-installed|workout-recordings|client-batch|ClientSecret\s*:/);
  assert.ok(helper.indexOf('await owned(a)') < helper.indexOf("call('DELETE', '/v1/me'"));
  assert.ok(helper.indexOf('const row = await owned(a)') < helper.indexOf('await athletes.setTier'));
  assert.match(helper, /AEROBEAT_WORKOUT_ACCOUNT_TOKEN: a\?\.token/);
  assert.match(helper, /finally \{[\s\S]*await fixtures.cleanup\(\)/);
});
