// Source-only regressions of observed driver checkpoints/attribution, NOT game acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { witnessedCameraContinue, witnessedBetweenResume, witnessedDisabledOptions } from '../scripts/round5-checkpoint-witness.mjs';

const checkpoint = { route: 'setup-webcam', id: 'camera-continue#0:8', startedAt: 6400 };
function cameraEvents() {
  // Existing passive observer array shape, matching A41 frames206–207.
  return [
    { ms: 16541, frame: 206, route: 'setup-webcam', consumed: null,
      arming: { id: checkpoint.id, startedAt: 16044.6 },
      part: { id: checkpoint.id, live: true, blocked: false, show: 1, want: 1, hidden: false, disabled: false, flash: 0 } },
    { ms: 16629, frame: 207, route: 'home', consumed: checkpoint.id, arming: null,
      part: { id: checkpoint.id, live: true, blocked: false, show: 1, want: 0, hidden: false, disabled: false, removing: true, flash: 1 } },
  ];
}

test('Continue accepts exact fresh native consumption into Home, including legitimate retirement', () => {
  const events = cameraEvents();
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), true);
  assert.equal(events[1].part.want, 0);
  assert.equal(events[1].part.removing, true);
  // Readiness may complete later; the cutoff is the pre-Allow mark, not CV4 time.
  assert.equal(witnessedCameraContinue({ ...checkpoint, startedAt: 17000 }, 'home', events), false);
});

const cameraNegatives = {
  'Home without witness': events => events.splice(0),
  'no native consumption': events => { events[1].consumed = null; },
  'stale arm before fresh Allow mark': events => { events[0].arming.startedAt = 6300; },
  'stale event timestamps': events => { events[0].ms = 6300; events[1].ms = 6350; },
  'wrong consumed generation': events => { events[1].consumed = 'camera-continue#0:7'; },
  'wrong armed generation': events => { events[0].arming.id = 'camera-continue#0:7'; },
  'wrong observed part generation': events => { events[1].part.id = 'camera-continue#0:7'; },
  'no eligible preceding arm': events => events.shift(),
  'disabled arming control': events => { events[0].part.disabled = true; },
  'nonlive arming control': events => { events[0].part.live = false; },
  'hidden arming control': events => { events[0].part.hidden = true; },
  'blocked arming control': events => { events[0].part.blocked = true; },
  'unrevealed arming control': events => { events[0].part.show = 0.5; },
  'retiring before arming': events => { events[0].part.want = 0; events[0].part.removing = true; },
  'disabled consumed control': events => { events[1].part.disabled = true; },
  'nonlive consumed control': events => { events[1].part.live = false; },
  'consumption before arm': events => events.reverse(),
  'consumption without Home': events => { events[1].route = 'setup-webcam'; },
};
for (const [label, mutate] of Object.entries(cameraNegatives)) test(`Continue rejects ${label}`, () => {
  const events = cameraEvents(); mutate(events);
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), false);
});
test('Continue requires current Home and a captured setup generation', () => {
  assert.equal(witnessedCameraContinue(checkpoint, 'setup-webcam', cameraEvents()), false);
  assert.equal(witnessedCameraContinue({ ...checkpoint, id: null }, 'home', cameraEvents()), false);
  assert.equal(witnessedCameraContinue({ ...checkpoint, route: 'home' }, 'home', cameraEvents()), false);
});

function cameraClickEvents() {
  const events = cameraEvents();
  events[0] = { ...events[0], kind: 'click', trusted: true, nativeCanvas: true, arming: null };
  events[1].input = 'click';
  return events;
}
test('Continue accepts trusted exact eligible click plus actual native emitted consumption and Home', () => {
  assert.equal(witnessedCameraContinue(checkpoint, 'home', cameraClickEvents()), true);
  const events = cameraClickEvents();
  events[1].route = 'setup-webcam';
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), false, 'not merely caller Home');
  events.push({ ms: 16650, frame: 208, route: 'home' });
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), false, 'unrelated later Home is not callback receipt');
});
for (const [label, mutate] of Object.entries({
  untrusted: e => { e[0].trusted = false; },
  'not native canvas': e => { e[0].nativeCanvas = false; },
  'wrong clicked ID': e => { e[0].part.id = 'camera-continue#old'; },
  'wrong consumed ID': e => { e[1].consumed = 'camera-continue#old'; },
  'wrong emitted part ID': e => { e[1].part.id = 'camera-continue#old'; },
  'stale click': e => { e[0].ms = checkpoint.startedAt - 1; },
  'retired before click': e => { e[0].part.removing = true; e[0].part.want = 0; },
  disabled: e => { e[0].part.disabled = true; },
  hidden: e => { e[0].part.hidden = true; },
  blocked: e => { e[0].part.blocked = true; },
  'not live': e => { e[0].part.live = false; },
  'unrevealed click': e => { e[0].part.show = 0.5; },
  'already consumed': e => { e[0].consumed = checkpoint.id; },
  'no actual emission': e => { e[1].consumed = null; },
  'no dispatch attribution': e => { e[1].input = null; },
  'no actual callback Home': e => { e[1].route = 'setup-webcam'; },
  'same pre-click sample': e => { e[1].frame = e[0].frame; },
  'consumption before click': e => e.reverse(),
})) test(`Continue click rejects ${label}`, () => {
  const events = cameraClickEvents(); mutate(events);
  assert.equal(witnessedCameraContinue(checkpoint, 'home', events), false);
});

const resume = { key: 'between-pause', id: 'between-pause#0:184', attemptStartedAt: 358522.1 };
function resumeAttempt() {
  // Existing constant-space attempt timeline; native consumption precedes the
  // real state-three observation on trigger-release in the served VR failure.
  return { id: resume.id, startedAt: resume.attemptStartedAt, consumed: true, input: 'ray', timeline: [
    { kind: 'trigger-press', ms: 359446.7, route: 'between', consumed: false, input: null,
      session: 'paused_manual', label: 'Resume', countdown: { state: 'cancelled', value: null } },
    { kind: 'consume', ms: 360069.1, route: 'between', consumed: true, input: 'ray',
      session: 'paused_manual', label: 'Resume', disabled: true, countdown: { state: 'cancelled', value: null } },
    { kind: 'trigger-release', ms: 360606.8, route: 'between', consumed: true, input: 'ray',
      session: 'countdown', label: 'Pause', countdown: { state: 'three', value: 3 } },
    { kind: 'trigger-release', ms: 376336.5, route: null, consumed: true, input: 'ray',
      session: 'playing', label: null, countdown: { state: 'complete', value: null } },
  ] };
}
test('Resume accepts timestamped three after this exact native Resume, even once already playing', () => {
  assert.equal(witnessedBetweenResume(resume, resumeAttempt()), true);
});
const resumeNegatives = {
  'wrong current generation': attempt => { attempt.id = 'between-pause#0:183'; },
  'stale prior attempt': attempt => { attempt.startedAt -= 1; },
  'unconsumed attempt': attempt => { attempt.consumed = false; },
  'no native consume event': attempt => { attempt.timeline.splice(1, 1); },
  'not a Resume action': attempt => { attempt.timeline[1].label = 'Pause'; },
  'not resuming paused session': attempt => { attempt.timeline[1].session = 'playing'; },
  'no three': attempt => { attempt.timeline.splice(2, 1); },
  'stale initial three': attempt => { attempt.timeline[2].ms = 300000; },
  'three before Resume consumption': attempt => { attempt.timeline[2].ms = 359999; },
  'old consumption before attempt': attempt => { attempt.timeline[1].ms = 350000; },
  'wrong countdown value': attempt => { attempt.timeline[2].countdown.value = 2; },
  'wrong countdown state': attempt => { attempt.timeline[2].countdown.state = 'two'; },
  'wrong session state': attempt => { attempt.timeline[2].session = 'playing'; },
  'three not on Between': attempt => { attempt.timeline[2].route = 'home'; },
  'three without consumed native input': attempt => { attempt.timeline[2].consumed = false; },
  'input does not match Resume': attempt => { attempt.timeline[2].input = 'mouse'; },
};
for (const [label, mutate] of Object.entries(resumeNegatives)) test(`Resume rejects ${label}`, () => {
  const attempt = resumeAttempt(); mutate(attempt);
  assert.equal(witnessedBetweenResume(resume, attempt), false);
});
test('Resume requires the actual Between control and fresh target timestamp', () => {
  assert.equal(witnessedBetweenResume({ ...resume, key: 'pause-resume' }, resumeAttempt()), false);
  assert.equal(witnessedBetweenResume({ ...resume, attemptStartedAt: undefined }, resumeAttempt()), false);
  assert.equal(witnessedBetweenResume(resume, null), false);
});

// Execute the actual driver observer in Node VM with native-event/snapshot doubles.
// This is source-only observation coverage, not a browser or installed countdown.
const driver = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
// Execute the original select + Issue popup block, not an alternate driver.
const selectSource = driver.slice(driver.indexOf('const select = async (key, allowDisabled = false,'), driver.indexOf('  const snapshot = async (label)'));
const diagnosticSource = driver.slice(driver.indexOf('const popupUrlDiagnostic ='), driver.indexOf("    for (const category of ['offensive', 'broken', 'copyright', 'other'])"));
const popupStart = driver.indexOf('const beforeUrl = page.url();', driver.indexOf("for (const category of ['offensive', 'broken', 'copyright', 'other'])"));
const popupSource = driver.slice(popupStart, driver.indexOf('// A website handoff leaves', popupStart));
assert.ok(selectSource.startsWith('const select =') && diagnosticSource.startsWith('const popupUrlDiagnostic =') && popupStart > 0);
const popupContext = { playlistId: 'actual-list', playlistSource: 'aerobeat', songKeys: ['beatsaver:abc'] };
function popupHref(category) {
  const u = new URL(category === 'copyright' ? '/help/copyright/' : '/help/report/', 'https://www.aerobeat-workouts.com');
  u.searchParams.set('category', category); u.searchParams.set('playlistId', popupContext.playlistId);
  u.searchParams.set('playlistSource', popupContext.playlistSource); u.searchParams.append('songKey', popupContext.songKeys[0]);
  return u.href;
}
async function runPopupBoundary(firstCategory = 'copyright', flags = {}) {
  const order = [], checks = [], pages = [];
  let listener = null, calls = 0;
  const emit = (category) => {
    order.push(`page:${category}`);
    const url = new URL(popupHref(category)); flags.mutateUrl?.(url);
    const popup = { url: () => url.href,
      waitForURL: async (predicate) => assert.equal(predicate(url), true),
      waitForLoadState: async () => {}, evaluate: async () => flags.noOpener !== false,
      close: async () => { popup.closed = true; } };
    pages.push(popup);
    if (listener) { const deliver = listener; listener = null; deliver(popup); }
  };
  const observation = { attempt: { id: 'issue-copyright#0:109', startedAt: flags.stale ? 47182 : 47183.6, consumed: !flags.unconsumed },
    state: { consumed: 'issue-broken#0:108' }, events: [{ consumed: 'issue-broken#0:108', ms: 47191, frame: 566 }], record() {} };
  const page = { url: () => flags.gameMoved && calls ? 'https://elsewhere.invalid/' : 'https://game.invalid/',
    mouse: { move: async () => { order.push('input:move'); calls++; emit(firstCategory); emit('copyright'); }, click: async () => { order.push('input:click'); } } };
  const context = { URL, performance: { now: () => 48000 }, Date, category: 'copyright', issueContext: popupContext,
    page, popupChecks: checks, round5Input: 'mouse', inputs: [], inputAttempts: [],
    nativeBriefMenu: false, dailyProfile: false, betweenWaitCount: 0,
    window: { __round5RayObservation: observation, __integration: { menu: { xr: { active: false }, hands: { tracking: true } } } },
    J: { j: 'round5-first-vertical', context: { waitForEvent: () => { order.push('listener'); return new Promise((resolve) => { listener = resolve; }); } } },
    target: async () => { order.push('ready/projection'); emit('broken'); return { id: 'issue-copyright#0:109', attemptStartedAt: 47183.6, inNativeHit: true, x: 800, y: 540, width: 1600, height: 1000 }; },
    ev: async (fn) => fn(), sleep: async () => {}, rest: async () => {},
    must: (_label, passed) => { assert.equal(passed, true); } };
  let error;
  try { await vm.runInNewContext(`(async () => { ${selectSource}\n${diagnosticSource}\n${popupSource} })()`, context); }
  catch (e) { error = e; }
  return { order, checks, pages, error };
}
test('Issue actual driver excludes premature unrelated page during its own readiness, then observes native input', async () => {
  const { order, checks, pages, error } = await runPopupBoundary();
  assert.ifError(error);
  assert.deepEqual(order.slice(0, 5), ['ready/projection', 'page:broken', 'listener', 'input:move', 'page:copyright']);
  assert.equal(checks.length, 1); assert.equal(checks[0].correctCanonicalUrl, true);
  assert.equal(pages[0].closed, undefined); assert.equal(pages[1].closed, true);
  const d = checks[0].diagnostic;
  assert.equal(d.expected.href, popupHref('copyright')); assert.equal(d.actual.href, popupHref('copyright'));
  assert.ok(d.pageEventObservedAtEpochMs >= d.boundaryObservedAtEpochMs);
  assert.ok(d.actual.observedAtEpochMs >= d.initialUrl.observedAtEpochMs);
  assert.equal(d.nativeAttempt.id, 'issue-copyright#0:109');
  assert.equal(d.nativeWitness.lastConsumed.id, 'issue-broken#0:108');
});
test('Issue actual driver FAILS first wrong-category page AFTER boundary, never accepts later matching page', async () => {
  const { checks, pages, error } = await runPopupBoundary('broken');
  assert.ok(error); assert.equal(checks[0].correctCanonicalUrl, false);
  assert.equal(checks[0].diagnostic.actual.href, popupHref('broken'));
  assert.equal(pages[1].closed, true); assert.equal(pages[2].closed, undefined);
});
for (const flag of ['stale', 'unconsumed']) test(`Report rejects ${flag} press despite correct canonical popup`, async () => {
  const { checks, error } = await runPopupBoundary('copyright', { [flag]: true });
  assert.ok(error); assert.equal(checks[0].correctCanonicalUrl, true); assert.equal(checks[0].consumed, false);
});
for (const flag of ['noOpener', 'gameMoved']) test(`Issue actual driver preserves ${flag} assertion`, async () => {
  const { checks, error } = await runPopupBoundary('copyright', { [flag]: flag === 'gameMoved' });
  assert.ok(error); assert.equal(checks[0][flag === 'gameMoved' ? 'gameStayed' : flag], false);
});
for (const [label, mutateUrl, safeAllowlist] of [
  ['hash', (u) => { u.hash = 'SECRET'; }, false],
  ['credentials', (u) => { u.password = 'SECRET'; }, false],
  ['unknown key', (u) => { u.searchParams.set('SECRET', 'SECRET'); }, false],
  ['unknown value', (u) => { u.searchParams.set('songKey', 'SECRET'); }, true],
]) test(`Issue actual driver still FAILS ${label}, with safe-only diagnostic output`, async () => {
  const { checks, error } = await runPopupBoundary('copyright', { mutateUrl });
  assert.ok(error); assert.equal(checks[0].correctCanonicalUrl, false);
  assert.equal(checks[0].safeAllowlist, safeAllowlist);
  assert.equal(checks[0].diagnostic.actual.redacted, true);
  assert.equal(JSON.stringify(checks).includes('SECRET'), false);
});
for (const [label, change] of Object.entries({
  'URL credentials': (u) => { u.username = 'SECRET'; },
  'hash': (u) => { u.hash = 'SECRET'; },
  'unapproved key': (u) => { u.searchParams.set('SECRET', 'SECRET'); },
  'unapproved category value': (u) => { u.searchParams.set('category', 'SECRET'); },
  'unapproved song value': (u) => { u.searchParams.set('songKey', 'SECRET'); },
  'unapproved playlist value': (u) => { u.searchParams.set('playlistId', 'SECRET'); },
  'unapproved source value': (u) => { u.searchParams.set('playlistSource', 'SECRET'); },
  'foreign origin': (u) => { u.hostname = 'SECRET.invalid'; },
  'foreign path': (u) => { u.pathname = '/SECRET/'; },
})) test(`Issue actual diagnostic redacts ${label} without echoing secrets`, () => {
  const u = new URL(popupHref('copyright')); change(u);
  const result = vm.runInNewContext(`${diagnosticSource}\npopupUrlDiagnostic(href)`, { URL, issueContext: popupContext, href: u.href });
  assert.equal(result.redacted, true); assert.equal(Object.hasOwn(result, 'href'), false);
  assert.equal(JSON.stringify(result).includes('SECRET'), false);
});
test('Issue actual diagnostic retains only approved canonical URLs, including a wrong known category', () => {
  for (const category of ['offensive', 'broken', 'copyright', 'other']) {
    const href = popupHref(category);
    const result = vm.runInNewContext(`${diagnosticSource}\npopupUrlDiagnostic(href)`, { URL, issueContext: popupContext, href });
    assert.equal(result.href, href);
  }
});
// The current native host has Next, then a NEW final Continue generation;
// it no longer has the old allow-camera branch this fixture once extracted.
const checkpointStart = driver.indexOf('const nextId = await ev(() => {');
const checkpointEnd = driver.indexOf("await select('camera-continue');", checkpointStart) + "await select('camera-continue');".length;
assert.ok(checkpointStart >= 0 && checkpointEnd > checkpointStart);
test('actual driver marks current Next before selecting it; final Continue is not pre-attributed', async () => {
  const order = [], id = 'camera-continue#4:28', observation = {};
  const context = { J: { j: 'round5-first-vertical' }, must: (_label, condition) => assert.equal(condition, true),
    window: { __round5RayObservation: observation, __integration: { round5: { kit: { items: [
    { key: 'camera-continue', id: 'old#4:8', alive: true, removing: true },
    { key: 'camera-continue', id, alive: true, removing: false },
  ] } } } }, ev: fn => { order.push('capture'); return fn(); }, select: async key => { order.push(key); } };
  const result = await vm.runInNewContext(`(async () => { ${driver.slice(checkpointStart, checkpointEnd)}; return nextId; })()`, context);
  assert.equal(result, id);
  assert.deepEqual(order, ['capture', 'camera-continue']);
  assert.deepEqual({ ...observation.cameraSetup }, { nextId: id, checkpoint: null, measured: null });
});

// Opt-in replay of the ENTIRE saved actual trace, never a runtime checkpoint or
// installed PASS. Normal CI has no private .tmp artifact; the explicit diagnostic
// invocation supplies it and runs these assertions without skips or fabricated rows.
if (process.env.AEROBEAT_DIAGNOSTIC_NATIVE_JSON) {
  const saved = JSON.parse(readFileSync(process.env.AEROBEAT_DIAGNOSTIC_NATIVE_JSON, 'utf8'));
  const permission = saved.probes.find((p) => p.label === 'webcam-permission');
  const diagnostic = { route: permission.route, id: 'camera-continue#0:8', startedAt: permission.ms };
  assert.equal(saved.rayEvents.length, 222);
  const cases = {
    'actual222 diagnostic native chain (NOT captured57 checkpoint)': [diagnostic, 'home', saved.rayEvents, true],
    'wrong generation': [{ ...diagnostic, id: 'camera-continue#0:7' }, 'home', saved.rayEvents, false],
    'late cutoff': [{ ...diagnostic, startedAt: 17000 }, 'home', saved.rayEvents, false],
    'missing arms': [diagnostic, 'home', saved.rayEvents.filter((e) => e.arming?.id !== diagnostic.id), false],
    'missing consume': [diagnostic, 'home', saved.rayEvents.filter((e) => e.consumed !== diagnostic.id), false],
    'not Home': [diagnostic, 'setup-webcam', saved.rayEvents, false],
  };
  for (const [label, [mark, route, events, expected]] of Object.entries(cases)) {
    test(`diagnosis-only saved57 source replay: ${label}`, () => {
      assert.equal(witnessedCameraContinue(mark, route, events), expected);
    });
  }
}
function resumeObserver(input = 'mouse') {
  let ms = resume.attemptStartedAt + 1, reads = 0, handsListener;
  let snapshot = { session: { state: 'paused_manual' }, countdown: { state: 'cancelled', value: null } };
  const listeners = new Set(), ray = input === 'ray' ? { pressed: true } : null;
  const part = { id: resume.id, key: resume.key, label: 'Resume', show: 1, want: 1,
    hidden: false, disabled: false, removing: false, target: { live: true, blocked: false } };
  const x = { round5: { route: 'between', kit: { items: new Set([part]) } },
    game: { graph: { gameplay: {
      getSnapshot() { reads++; return snapshot; },
      subscribe(listener) { listeners.add(listener); listener(snapshot); return () => listeners.delete(listener); },
    } } }, menu: { xr: { active: false }, hands: { targets: [], onState(listener) { handsListener = listener; return () => { handsListener = null; }; } },
      app: { xr: {}, graphicsDevice: { gl: { isContextLost: () => false } } } } };
  const realm = { window: { __integration: x }, performance: { now: () => ms }, Date: { now: () => 1 }, document: { visibilityState: 'visible' } };
  const start = driver.indexOf('      const events = [], x = window.__integration;');
  const end = driver.indexOf('\n    });', start);
  assert.ok(start >= 0 && end > start, 'test must execute the existing driver observer body');
  vm.runInNewContext(`(() => { ${driver.slice(start, end)}\n })()`, realm);
  const observation = realm.window.__round5RayObservation;
  observation.attempt = { id: resume.id, startedAt: resume.attemptStartedAt, consumed: false };
  const native = (state) => handsListener?.({ rects: [], hover: [], ray, tracked: false, arming: null, consumed: null, ...state });
  return { x, part, observation, listeners, native, get reads() { return reads; },
    setMs(value) { ms = value; },
    arm() { native({ arming: { target: { name: part.id }, startedAt: ms } }); },
    consume(state) { ms += 520; native({ consumed: { name: part.id }, ...state }); },
    emit(value) { snapshot = value; for (const listener of listeners) listener(value); },
  };
}
const dailySelectionStart = driver.indexOf('    const recommendation = vrSmoke');
const dailySelectionEnd = driver.indexOf('\n    const selectedPlaylistId =', dailySelectionStart);
function selectCurrentDaily(parts, flags = {}) {
  const calls = [], checks = [];
  const realm = { vrSmoke: false, flag: key => flags[key], J: { j: 'first-vertical' },
    window: { __integration: { content: { playlistOfTheDay: { id: 'daily-2026-12-11' } }, round5: { kit: { items: parts } } } },
    ev: fn => fn(), select: async key => calls.push(key), route: async () => true, probe: async () => ({ mode: 'menu' }),
    must(label, result) { checks.push(label); assert.ok(result, label); } };
  return vm.runInNewContext(`(async () => { ${driver.slice(dailySelectionStart, dailySelectionEnd)} })()`, realm).then(() => calls);
}
test('actual first-vertical selects live public tile for exact API Daily, never the legacy key or recommendation', async () => {
  const parts = [
    { key: 'daily', alive: true, playlist: { id: 'wrong-playlist' } },
    { key: 'old-hero', alive: true, removing: true, playlist: { id: 'daily-2026-12-11' } },
    { key: 'v2-hero', alive: true, disabled: false, playlist: { id: 'daily-2026-12-11' } },
  ];
  assert.deepEqual(await selectCurrentDaily(parts), ['v2-hero']);
});
for (const [label, overrides] of Object.entries({ absent: { alive: false }, hidden: { hidden: true },
  retiring: { removing: true }, disabled: { disabled: true }, 'wrong API identity': { playlist: { id: 'daily-yesterday' } } })) {
  test(`actual first-vertical rejects ${label} Daily tile rather than selecting a fallback`, async () => {
    await assert.rejects(selectCurrentDaily([{ key: 'v2-hero', alive: true, disabled: false, playlist: { id: 'daily-2026-12-11' }, ...overrides }]), /exact API daily/);
  });
}

// Source-boundary dispatcher regression for Ea's optional-hidden failure. Executes
// the actual native click handler + actual driver observer, not fabricated input rows.
const handsSource = readFileSync(new URL('../src/menu/hands.js', import.meta.url), 'utf8');
const clickStart = handsSource.indexOf('  const onClick = (e) => {');
const clickEnd = handsSource.indexOf("  canvas.addEventListener('pointermove'", clickStart);
assert.ok(clickStart >= 0 && clickEnd > clickStart);
function dispatchCamera(mutate = () => {}) {
  const f = resumeObserver(), canvas = {}, mark = { ...checkpoint };
  Object.assign(f.part, { id: mark.id, key: 'camera-continue', alive: true });
  delete f.part.hidden; // Actual Ea native JSON omits this optional runtime property.
  f.x.round5.route = 'setup-webcam'; f.x.menu.app.graphicsDevice.canvas = canvas;
  f.observation.attempt = { id: mark.id, startedAt: mark.startedAt, consumed: false };
  const target = { name: mark.id, disabled: false, onSelect() {
    f.x.round5.route = 'home'; f.part.removing = true; f.part.want = 0; f.part.flash = 1;
  } };
  f.x.menu.hands.targets.push(target);
  const event = { isTrusted: true, currentTarget: canvas, composedPath: () => [canvas] };
  const state = { rects: [], consumed: null };
  const options = { emit: true };
  mutate({ f, mark, target, event, options });
  f.setMs(16540); f.native({ tracked: true });
  f.setMs(16541); f.observation.record('click', null, event);
  const onClick = vm.runInNewContext(`${handsSource.slice(clickStart, clickEnd)}\nonClick`, {
    pointerFromEvent: e => e, best: hits => hits[0], overlapped: () => [target], state,
    cancelArming() {}, emit() { if (options.emit) { f.setMs(16629); f.native({ tracked: true, consumed: state.consumed }); } },
  });
  onClick(event); event.currentTarget = null;
  return { ...f, mark, accepted: witnessedCameraContinue(mark, f.x.round5.route, f.observation.events) };
}
test('actual native click dispatcher and observer accept optional-hidden Continue with exact-generation receipt', () => {
  const f = dispatchCamera();
  assert.equal(f.accepted, true);
  assert.equal(f.observation.attempt.consumed, true);
  assert.equal(f.observation.events.find(e => e.kind === 'click').part.hidden, false);
  assert.equal(f.observation.events.find(e => e.consumed === checkpoint.id).input, 'click');
  f.observation.dispose();
});
for (const [label, mutate] of Object.entries({
  hidden: ({ f }) => { f.part.hidden = true; },
  disabled: ({ f }) => { f.part.disabled = true; },
  blocked: ({ f }) => { f.part.target.blocked = true; },
  untrusted: ({ event }) => { event.isTrusted = false; },
  'foreign canvas': ({ event }) => { event.composedPath = () => []; },
  'wrong consumed generation': ({ target }) => { target.name = 'camera-continue#old'; },
  'wrong clicked generation': ({ f }) => { f.observation.attempt.id = 'camera-continue#old'; },
  'no native emission': ({ options }) => { options.emit = false; },
  'Home without native consumption': ({ target, options, f }) => { options.emit = false; target.onSelect = () => { f.x.round5.route = 'home'; }; },
})) test(`actual click dispatcher observer rejects ${label}`, () => {
  const f = dispatchCamera(mutate); assert.equal(f.accepted, false); f.observation.dispose();
});

const nativeThree = () => ({ session: { state: 'countdown', timestampMs: 1234 }, countdown: { state: 'three', value: 3 } });
for (const input of ['mouse', 'ray']) test(`native Resume subscription retains fresh three after exact ${input} consumption beyond500 history`, () => {
  const f = resumeObserver(input);
  f.observation.events.push(...Array(500).fill(null));
  f.arm(); f.consume();
  assert.equal(f.listeners.size, 1);
  assert.equal(f.observation.attempt.timeline.length, 1, 'identical immediate paused publication adds nothing');
  const reads = f.reads, snapshot = nativeThree();
  snapshot.secret = 'must not retain full snapshot';
  f.emit(snapshot);
  const row = f.observation.attempt.timeline.at(-1);
  assert.equal(row.kind, 'gameplay-state');
  assert.equal(row.nativeMs, 1234);
  assert.notEqual(row.countdown, snapshot.countdown);
  assert.equal(JSON.stringify(row).includes(snapshot.secret), false);
  f.emit({ session: { state: 'playing' }, countdown: { state: 'complete', value: null } });
  assert.equal(witnessedBetweenResume(resume, f.observation.attempt), true);
  assert.equal(f.observation.events.length, 500);
  assert.equal(f.reads, reads, 'subscription consumes supplied native snapshots, never getSnapshot per publication');
  f.observation.dispose();
});
const noResumeSubscription = {
  'missing attempt': f => { f.observation.attempt = null; f.consume(); },
  'wrong control generation': f => { f.observation.attempt.id = 'between-pause#0:old'; f.consume(); },
  'stale arm before current attempt': f => { f.observation.attempt.startedAt += 2; f.consume(); },
  'missing arm': f => { f.native({}); f.consume(); },
  'unconsumed input': f => f.consume({ consumed: null }),
  'input different from arm': f => f.consume({ ray: { pressed: true } }),
  'not current Between control': f => { f.part.key = 'pause-resume'; f.consume(); },
  'not Resume label': f => { f.part.label = 'Pause'; f.consume(); },
  'not Between route': f => { f.x.round5.route = 'home'; f.consume(); },
  'not paused manual': f => { f.emit(nativeThree()); f.consume(); },
};
for (const [label, act] of Object.entries(noResumeSubscription)) test(`native Resume subscription does not bind ${label}`, () => {
  const f = resumeObserver(); f.arm(); act(f); f.emit(nativeThree());
  assert.equal(f.listeners.size, 0);
  assert.equal(witnessedBetweenResume(resume, f.observation.attempt), false);
  f.observation.dispose();
});
const supersededResume = {
  'old replaced attempt': f => { f.observation.attempt = { ...f.observation.attempt, timeline: [] }; },
  'changed id': f => { f.observation.attempt.id = 'between-pause#0:old'; },
  'changed start': f => { f.observation.attempt.startedAt++; },
  'unconsumed current attempt': f => { f.observation.attempt.consumed = false; },
  'changed input': f => { f.observation.attempt.input = 'ray'; },
};
for (const [label, mutate] of Object.entries(supersededResume)) test(`native Resume subscription stops recording ${label}`, () => {
  const f = resumeObserver(); f.arm(); f.consume();
  const attempt = f.observation.attempt; mutate(f); f.emit(nativeThree());
  assert.equal(attempt.timeline.length, 1);
  assert.equal(f.listeners.size, 0, 'superseded binding unsubscribes');
  assert.equal(witnessedBetweenResume(resume, f.observation.attempt), false);
  f.observation.dispose();
});
test('native Resume ignores old three before binding and timestamps before attempt or consumption', () => {
  const f = resumeObserver();
  f.emit(nativeThree());
  f.emit({ session: { state: 'paused_manual' }, countdown: { state: 'cancelled', value: null } });
  f.arm(); f.consume();
  const consumedAt = f.observation.attempt.timeline[0].ms;
  for (const ms of [resume.attemptStartedAt - 1, consumedAt - 1]) { f.setMs(ms); f.emit(nativeThree()); }
  assert.equal(f.observation.attempt.timeline.length, 1);
  assert.equal(witnessedBetweenResume(resume, f.observation.attempt), false);
  f.setMs(consumedAt + 1); f.emit(nativeThree());
  assert.equal(witnessedBetweenResume(resume, f.observation.attempt), true);
  f.observation.dispose();
});
for (const [session, state, value] of [['countdown', 'two', 2], ['countdown', 'three', 2], ['countdown', 'two', 3], ['playing', 'three', 3]]) {
  test(`native Resume ${session}/${state}/${value} cannot replace genuine countdown three`, () => {
    const f = resumeObserver(); f.arm(); f.consume();
    f.emit({ session: { state: session }, countdown: { state, value } });
    assert.equal(witnessedBetweenResume(resume, f.observation.attempt), false);
    f.observation.dispose();
  });
}
test('native Resume records changed primitives only, keeps8 entries, and existing dispose removes both listeners', () => {
  const f = resumeObserver(); f.arm(); f.consume();
  for (let i = 0; i < 1000; i++) f.emit({ session: { state: 'paused_manual', timestampMs: i }, countdown: { state: 'cancelled', value: null }, frame: i });
  assert.equal(f.observation.attempt.timeline.length, 1, 'timestamps/unrelated fields alone cannot fill timeline');
  for (let i = 0; i < 1000; i++) f.emit({ session: { state: 'countdown', timestampMs: i }, countdown: { state: 'two', value: i % 2 + 1 } });
  assert.equal(f.observation.attempt.timeline.length, 8);
  assert.equal(f.reads, 2, 'existing native-state and accepted-consume records each read once');
  const saved = JSON.stringify(f.observation.attempt.timeline);
  f.observation.dispose();
  assert.equal(f.listeners.size, 0);
  f.emit(nativeThree()); f.arm(); f.consume();
  assert.equal(JSON.stringify(f.observation.attempt.timeline), saved);
  assert.equal(f.reads, 2, 'disposed hands listener cannot rebind');
});

function disabledOptionsEvidence() {
  const id = 'opt-seated#0:162', obstaclesId = 'opt-obstaclesOff#0:160';
  const before = { ms: 116100, nativeFrame: 692, route: 'options', guest: true, difficulty: 'auto', obstaclesEnabled: true,
    parts: [{ key: 'opt-seated', id, disabled: true }, { key: 'opt-obstaclesOff', id: obstaclesId, disabled: false }] };
  const after = { ...structuredClone(before), ms: 119800, nativeFrame: 696, obstaclesEnabled: false };
  const expected = { key: 'opt-seated', id, disabled: true, attemptStartedAt: 116202 };
  const attempt = { id, startedAt: 116202, consumed: false,
    lastRead: { ms: 116202, route: 'options', disabled: true, consumed: false },
    timeline: [{ kind: 'click', ms: 117802.3, route: 'options', disabled: true, consumed: false }] };
  const part = { id: obstaclesId, live: true, blocked: false, show: 1, want: 1, disabled: false, flash: 0 };
  // Actual A43 chronology and observer shape. Snapshot metadata is the driver's
  // new read-only boundary data; the click itself never consumes disabled Seated.
  const events = [
    { ms: 115650, frame: 692, route: 'options', moving: false, consumed: null,
      arming: { id: obstaclesId, startedAt: 115633.1 }, part: { ...part } },
    { ms: 116650, frame: 693, route: 'options', moving: false, consumed: null, arming: null, part: null },
    { ms: 117668, frame: 694, route: 'options', moving: false, consumed: null,
      arming: { id: obstaclesId, startedAt: 117667.6 }, part: { ...part } },
    { ms: 118706, frame: 695, route: 'options', moving: false, consumed: obstaclesId, arming: null, part: { ...part, flash: 1 } },
    { ms: 119701, frame: 696, route: 'options', moving: false, consumed: obstaclesId, arming: null, part: { ...part, flash: 0.75 } },
  ];
  return { before, after, expected, attempt, events };
}
const acceptsDisabled = ({ before, after, expected, attempt, events }) => witnessedDisabledOptions(before, after, expected, attempt, events);
test('disabled Seated remains unconsumed while ONE fresh enabled Obstacles activation explains its flip', () => {
  const evidence = disabledOptionsEvidence();
  assert.equal(acceptsDisabled(evidence), true);
  assert.equal(evidence.events[3].consumed, evidence.events[4].consumed, 'latched rows are one activation');
});
test('disabled control with no other activation still requires original global equality', () => {
  const evidence = disabledOptionsEvidence();
  evidence.events.splice(2);
  evidence.after.nativeFrame = 693;
  evidence.events[1].ms = 117900; // A genuine native sample AFTER the disabled click.
  evidence.after.obstaclesEnabled = true;
  assert.equal(acceptsDisabled(evidence), true);
  evidence.after.obstaclesEnabled = false;
  assert.equal(acceptsDisabled(evidence), false);
});
test('disabled-options witness accepts an arming timestamp rounded down in native history', () => {
  const evidence = disabledOptionsEvidence();
  evidence.events[2].arming.startedAt = 117667.1;
  evidence.events[2].ms = 117667;
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness compares fractional snapshot bounds to rounded boundary samples', () => {
  const evidence = disabledOptionsEvidence();
  evidence.before.ms = 116099.6;
  evidence.events[0].ms = 116100; // Native event raw116099.55 precedes the snapshot.
  evidence.after.ms = 119700.6;
  evidence.events[4].ms = 119701; // Native event raw119700.55 precedes the snapshot.
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness accepts a rounded-down event just after fractional before snapshot', () => {
  const evidence = disabledOptionsEvidence();
  evidence.before.ms = 116650.1;
  evidence.expected.attemptStartedAt = evidence.attempt.startedAt = evidence.attempt.lastRead.ms = 116650.15;
  evidence.events[1].ms = 116650; // Native event raw116650.2 follows before/start.
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness normalizes consumed sample clock, not exact fresh-arm cutoff', () => {
  const evidence = disabledOptionsEvidence();
  evidence.expected.attemptStartedAt = evidence.attempt.startedAt = evidence.attempt.lastRead.ms = 117667.15;
  evidence.events[2].arming.startedAt = 117667.2;
  evidence.events[2].ms = evidence.events[3].ms = 117667;
  assert.equal(acceptsDisabled(evidence), true);
});
test('disabled-options witness rejects sub-millisecond stale arming even in the same rounded bucket', () => {
  const evidence = disabledOptionsEvidence();
  evidence.expected.attemptStartedAt = evidence.attempt.startedAt = evidence.attempt.lastRead.ms = 117667.2;
  evidence.events[2].arming.startedAt = 117667.1;
  evidence.events[2].ms = 117667;
  assert.equal(acceptsDisabled(evidence), false);
});
const disabledNegatives = {
  'disabled current generation consumed': e => { e.events[3].consumed = e.expected.id; },
  'attempt consumed latch': e => { e.attempt.consumed = true; },
  'wrong attempt generation': e => { e.attempt.id = 'opt-seated#0:161'; },
  'wrong attempt start': e => { e.attempt.startedAt--; },
  'disabled flag lost': e => { e.after.parts[0].disabled = false; },
  'disabled generation changed': e => { e.after.parts[0].id = 'opt-seated#0:163'; },
  'disabled click evidence missing': e => { e.attempt.timeline = []; },
  'disabled click shows consumption': e => { e.attempt.timeline[0].consumed = true; },
  'unknown disabled click state': e => { delete e.attempt.timeline[0].disabled; },
  'disabled last-read shows consumption': e => { e.attempt.lastRead.consumed = true; },
  'wrong Obstacles generation consumed': e => { e.events[3].consumed = 'opt-obstaclesOff#0:159'; },
  'wrong Obstacles generation armed': e => { e.events[2].arming.id = 'opt-obstaclesOff#0:159'; },
  'current Obstacles generation changed': e => { e.after.parts[1].id = 'opt-obstaclesOff#0:170'; },
  'disabled Obstacles arm': e => { e.events[2].part.disabled = true; },
  'disabled Obstacles consumption': e => { e.events[3].part.disabled = true; },
  'nonlive Obstacles': e => { e.events[2].part.live = false; },
  'blocked Obstacles': e => { e.events[2].part.blocked = true; },
  'unknown Obstacles eligibility': e => { delete e.events[2].part.disabled; },
  'missing arm': e => { e.events.splice(2, 1); },
  'stale arm before disabled attempt': e => { e.events[2].arming.startedAt = 116201; },
  'arm timestamp after consumed frame': e => { e.events[2].arming.startedAt = 119000; },
  'consumption outside snapshot interval': e => { e.after.ms = 118000; },
  'prior latch alone': e => { e.events[2].consumed = e.events[3].consumed; e.events[2].arming = null; },
  'explained activation without global flip': e => { e.after.obstaclesEnabled = true; },
  'unknown before boolean': e => { e.before.obstaclesEnabled = null; },
  'unknown after boolean': e => { e.after.obstaclesEnabled = undefined; },
  'Options route changed': e => { e.after.route = 'preview'; },
  'guest difficulty changed': e => { e.after.difficulty = 'hard'; },
  'guest difficulty was not auto': e => { e.before.difficulty = 'hard'; },
  'Premium appeared': e => { e.after.parts.push({ key: 'premium-tip' }); },
  'missing boundary frame': e => { e.events.shift(); },
  'unknown boundary': e => { e.after.nativeFrame = null; },
  'oversized history': e => { e.events.push(...Array.from({ length: 496 }, () => ({ frame: 999 }))); },
  'frozen boundary frame': e => { e.after.nativeFrame = e.before.nativeFrame; e.after.obstaclesEnabled = true; },
  'after boundary missing': e => { e.events.pop(); },
  'click without subsequent native observation': e => { e.events.splice(2); e.after.nativeFrame = 693; e.after.obstaclesEnabled = true; },
  'wrong disabled semantic key': e => { e.expected.key = 'opt-obstaclesOff'; },
  'unknown before boundary clock': e => { e.events[0].ms = NaN; },
  'unknown after boundary clock': e => { e.events.at(-1).ms = NaN; },
  'activation on unregistered enabled action': e => { e.events[3].consumed = 'opt-done#0:159'; },
  'zero native events': e => { e.events = []; },
  'window reversed': e => { e.after.nativeFrame = 691; },
  'reordered ambiguous trace': e => { [e.events[2], e.events[3]] = [e.events[3], e.events[2]]; },
  'second fresh native activation': e => {
    e.events.push(
      { ...structuredClone(e.events[2]), frame: 697, ms: 119720, arming: { id: e.events[3].consumed, startedAt: 119719 } },
      { ...structuredClone(e.events[3]), frame: 698, ms: 119750 });
    e.after.nativeFrame = 698;
  },
};
for (const [label, mutate] of Object.entries(disabledNegatives)) test(`disabled-options attribution rejects ${label}`, () => {
  const evidence = disabledOptionsEvidence(); mutate(evidence);
  assert.equal(acceptsDisabled(evidence), false);
});

test('actual observer rolls latest500 native samples beyond exhaustion at unchanged100ms cadence', () => {
  const f = resumeObserver();
  for (let i = 1; i <= 1200; i++) { f.setMs(i * 100); f.native({}); }
  const rows = f.observation.events;
  assert.equal(rows.length, 500);
  assert.equal(rows[0].frame, 701);
  assert.equal(rows.at(-1).frame, 1200);
  assert.equal(rows.at(-1).ms, 120000);
  const beforeFrame = rows.at(-1).frame;
  f.setMs(120099); f.native({});
  assert.equal(rows.at(-1).frame, beforeFrame, 'unchanged state retains original100ms sampling');
  f.setMs(120100); f.native({});
  assert.equal(rows.length, 500);
  assert.equal(rows.at(-1).frame, 1202);
  f.setMs(120101); f.x.menu.moving = true; f.native({});
  assert.equal(rows.at(-1).frame, 1203, 'changed state still publishes immediately');
  f.observation.dispose();
});

function fullDisabledRing(e) {
  // Source fixture only: old prefix lies OUTSIDE the complete tested window.
  e.events.unshift(...Array.from({ length: 500 - e.events.length }, (_, i) => ({ ms: i * 100, frame: i + 1 })));
  return e;
}
test('full500 rolling ring accepts BOTH retained boundaries and the complete ordered toggle window', () => {
  assert.equal(acceptsDisabled(fullDisabledRing(disabledOptionsEvidence())), true);
});
test('full500 ring with no activation accepts unchanged settings only after genuine post-click native sample', () => {
  const e = disabledOptionsEvidence();
  e.events = [e.events[0], { ...e.events[1], ms: 117900 }];
  e.after.nativeFrame = 693; e.after.obstaclesEnabled = true;
  fullDisabledRing(e);
  assert.equal(acceptsDisabled(e), true);
  e.after.obstaclesEnabled = false;
  assert.equal(acceptsDisabled(e), false);
});
for (const key of ['missing boundary frame', 'after boundary missing', 'frozen boundary frame',
  'disabled current generation consumed', 'wrong Obstacles generation consumed', 'second fresh native activation',
  'reordered ambiguous trace', 'explained activation without global flip', 'click without subsequent native observation']) {
  test(`full rolling ring still rejects ${key}`, () => {
    const e = disabledOptionsEvidence(); disabledNegatives[key](e); fullDisabledRing(e);
    assert.equal(acceptsDisabled(e), false);
  });
}
test('observed56 frozen863 boundary remains unknown even without the old500-row blanket rejection', () => {
  // Exact saved boundary/attempt timing, not a reconstruction of missing native rows.
  const e = disabledOptionsEvidence();
  e.before.ms = 74924; e.after.ms = 76180.29999923706;
  e.before.nativeFrame = e.after.nativeFrame = 863;
  e.before.obstaclesEnabled = e.after.obstaclesEnabled = true;
  e.expected.attemptStartedAt = e.attempt.startedAt = 75102.89999961853;
  e.attempt.lastRead.ms = 75103; e.attempt.timeline[0].ms = 75461;
  e.events = [{ ms: 67181, frame: 863, consumed: e.before.parts[1].id }];
  assert.equal(acceptsDisabled(e), false);
  fullDisabledRing(e);
  assert.equal(acceptsDisabled(e), false);
});

// Execute the existing browser read, not a parallel projector or hit predicate.
const targetReadStart = driver.indexOf('return ev(([key, allowDisabled]) => {');
const targetReadEnd = driver.indexOf('}, [key, allowDisabled]);', targetReadStart);
assert.ok(targetReadStart >= 0 && targetReadEnd > targetReadStart);
const targetReadSource = driver.slice(targetReadStart + 'return ev('.length, targetReadEnd + 1);
function targetDiagnostic({ hit = null, oldHit = null, allowDisabled = false, xr = false } = {}) {
  const reads = { project: 0, rect: 0, bounds: 0, clock: 0, record: 0 };
  const point = { x: 100, y: 200, z: 2 };
  const part = { key: 'hud-pause', id: 'hud-pause#0:188', alive: true, disabled: allowDisabled,
    root: { getPosition: () => 'existing root position' } };
  const observation = { record: kind => { assert.equal(kind, 'last-read'); reads.record++; } };
  const window = { __round5RayObservation: observation, __integration: {
    round5: { kit: { items: new Set([part]) } }, menu: {
      xr: { active: xr },
      app: { graphicsDevice: { canvas: { width: 1600, height: 1000,
        getBoundingClientRect: () => { reads.bounds++; return { left: 10, top: 20, width: 800, height: 500 }; } } } },
      context: { camera: { camera: { worldToScreen: position => {
        assert.equal(position, 'existing root position'); reads.project++; return point;
      } } } },
      hands: { targetsOnScreen: () => { reads.rect++; return { [part.id]: hit, 'hud-pause#0:183': oldHit }; } },
    },
  } };
  const result = vm.runInNewContext(`(${targetReadSource})(['hud-pause', ${allowDisabled}])`, {
    window, innerWidth: 1600, innerHeight: 1000, performance: { now: () => { reads.clock++; return 377435.7; } },
  });
  return { result, reads, point, hit, observation };
}
const insideHit = { left: 90, top: 190, right: 110, bottom: 210 };
for (const [label, options, accepted] of [
  ['missing rectangle', {}, false],
  ['only an older generation rectangle', { oldHit: insideHit }, false],
  ['present outside rectangle', { hit: { left: 0, top: 0, right: 20, bottom: 20 } }, false],
  ['present containing rectangle', { hit: insideHit }, true],
  ['inclusive native bounds', { hit: { left: 100, top: 190, right: 110, bottom: 200 } }, true],
  ['existing explicit disabled-selection exception', { allowDisabled: true }, true],
  ['existing XR exception', { xr: true }, true],
]) test(`target diagnostic retains ${label} without changing the original guard`, () => {
  const { result, reads, observation } = targetDiagnostic(options);
  assert.equal(result.inNativeHit, accepted);
  assert.deepEqual(JSON.parse(JSON.stringify(result.nativeHitRect)), options.hit || null);
  assert.deepEqual(JSON.parse(JSON.stringify(result.rawProjectedPoint)), { x: 100, y: 200, z: 2 });
  assert.equal(result.id, 'hud-pause#0:188');
  assert.equal(result.attemptStartedAt, 377435.7);
  assert.deepEqual([result.x, result.y, result.width, result.height], [60, 120, 1600, 1000]);
  assert.deepEqual(reads, { project: 1, rect: 1, bounds: 1, clock: 1, record: 1 }, 'no additional reads or callbacks');
  assert.equal(observation.attempt.id, result.id);
  assert.equal(observation.attempt.consumed, false);
});
test('target diagnostic copies current primitives rather than retaining mutable geometry', () => {
  const f = targetDiagnostic({ hit: { ...insideHit } });
  f.hit.left = -999; f.point.x = -999;
  assert.equal(f.result.nativeHitRect.left, 90);
  assert.equal(f.result.rawProjectedPoint.x, 100);
  f.result.nativeHitRect.top = -999; f.result.rawProjectedPoint.y = -999;
  assert.equal(f.hit.top, 190);
  assert.equal(f.point.y, 200);
});
