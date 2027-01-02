// @ts-check
// Execute the actual app functions. Boundary doubles prove host policy only,
// never native pose accuracy, camera permission, browser pixels or XR hardware.
import test from 'node:test';
import { recentKey } from '../src/integration/device-recent.js';
import { webcamDrawBudget } from '../src/integration/cv-render-budget.js';
import { headsetPosePrompt } from '../src/integration/onboarding-v2.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { isBodyMetricsProfile } from '@aerobeat/web-input';
import { createBrowserVideoMediaFacade, createLiveCameraSourceDescriptor } from '@aerobeat/web-video';
import { isXrBodyMetrics } from '../src/xr-body-metrics.js';
import { createCalibrationProfile } from '../src/integration/calibration-profile.js';
import * as pc from 'playcanvas';
import { createXr } from '../src/menu/xr.js';
import { createThemeRegistry, createThemeSwitcher } from '../src/menu/themes.js';
import aqua from '@aerobeat/theme-frutiger-aqua';
import aero from '@aerobeat/theme-frutiger-aero';
import { DEFAULT_THEME_ID, readAthleteThemeId, resolveTheme } from '../src/integration/theme-picker.js';
import { themeEquippable } from '../src/integration/theme-locks.js';

const source = await readFile(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function hook(name) {
  const start = source.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  assert.ok(start >= 0, `actual app function ${name}`);
  const rest = source.slice(start), next = /\n(?:async )?function \w+\(/.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}
const webcam = { version: 1, units: 'projected_world', shoulderWidthWorldUnits: 1.2,
  shoulderToWristWorldUnits: { left: 1.8, right: 1.9 }, padding: { left: .1, right: .1, top: .1, bottom: .1 } };
const xr = { version: 1, units: 'metres', armSpanM: 1.6, shoulderHeightM: 1.4, eyeToShoulderM: .25, spanMeasurement: 'both' };
const envelope = () => ({ schemaVersion: 1, profiles: { webcam: structuredClone(webcam), xr: structuredClone(xr) } });
const flush = async () => { for (let i = 0; i < 16; i++) await Promise.resolve(); };
test('signed-in admin starts with athlete score dev off unless explicitly requested and authorized', async () => {
  const { game, auth, context } = host();
  const modes = [];
  game.setDevMode = enabled => { modes.push(enabled); };
  Object.assign(auth, { signedIn: true, tier: 'admin', athlete: { devMode: true } });
  await context.applyAthlete();
  context.location.search = '?dev=1';
  await context.applyAthlete();
  auth.athlete.devMode = false;
  await context.applyAthlete();
  assert.deepEqual(modes, [false, true, false]);
});

function host(rows = new Map()) {
  const calls = [], routes = [], requests = [], notices = [], capture = [];
  const profile = createCalibrationProfile({ storage: { getItem: k => rows.get(k) ?? null,
    setItem: (k, v) => rows.set(k, v), removeItem: k => rows.delete(k) }, native: { webcam: isBodyMetricsProfile, xr: isXrBodyMetrics } });
  const ui = { complete: false, busy: false, recalibrating: false, error: '', status: '', generation: 0,
    savedCommit: null, native: null, requestKey: null, returning: false, framingOk: false, inGame: false,
    lastPoll: 0, tracking: false, trackingPassed: false, enteredInput: null };
  const game = { snapshot: { source: 'webcam', status: 'pending', fresh: false, tracking: false, calibrationId: null, measuredProfile: null },
    tracking: { state: 'ready', error: null, progress: null, feed: null }, framing: { fresh: true, fullBodyVisible: true }, measured: null,
    getBodyTrackingSnapshot() { return this.tracking; }, async prepareBodyTracking() { calls.push('prepare-camera'); return this.tracking; },
    async cancelBodyTracking() { calls.push('cancel-camera'); }, getWorkoutModifiersSnapshot: () => ({ oneHanded: null, seated: false, mirror: false }),
    getBodyCalibrationSnapshot() { return this.snapshot; }, getBodyFramingSnapshot() { return this.framing; }, captureBodyMetrics() { return this.measured; },
    async requestBodyCalibration(request) { calls.push(request); this.snapshot = { source: request.source, status: 'pending', fresh: false, tracking: false, calibrationId: null, measuredProfile: null }; return this.snapshot; },
    async cancelBodyCalibration() { calls.push('cancel'); return this.snapshot; },
    setWebcamCalibrationCaptureEnabled(enabled) { assert.equal(typeof enabled, 'boolean'); capture.push(enabled); },
    setDevMode() {}, setHostedXrHudVisible() {} };
  const auth = { athlete: null, tier: null, signedIn: false, completedRedirect: false,
    api: { request: async (...args) => { requests.push(args); throw new Error('unexpected metric/account request'); }, friends: { me: async () => ({ handle: 'Fixture#1234' }) } } };
  const vertical = { route: 'setup', input: null }, menu = { xr: { active: false,
    async enter(mode) { calls.push(['enter', mode]); this.active = true; menu.app.xr.session = {}; },
    async end() { calls.push('xr-end'); this.active = false; } }, app: { xr: { session: null } }, context: { camera: {} }, rig: {}, async setPlace() {} };
  const context = vm.createContext({ premiumTip: null, URLSearchParams, location: { search: '' }, pendingReview: false, pendingMusic: null, calibrationUi: ui, calibrationProfile: profile, game, auth, authReady: Promise.resolve(), vertical, menu,
    state: { mode: 'menu' }, starting: false, Date, JSON, Error, message: e => e.message,
    round5Host: { active: true, update() {} }, stopMenuCamera() {}, refreshRound5() {}, gameplayMode: () => 'flow',
    showRound5(route) { routes.push(route); vertical.route = route; }, say: text => notices.push(text),
    note: { textContent: '' },
    checkOffline() {}, offlineOpening: { store() {}, pause() {} }, dailyFailed: () => false, setCvReadoutXr: null,
    webcamDrawBudget, compareDraws: false, headsetPosePrompt,
    // Unrelated auth boundaries remain doubles; applyAthlete itself is real.
    background: { hurry() {} }, backgroundRead: async () => ({}), readNow: (...args) => auth.api.request(...args),
    syncGameWeight() {}, clearPreviewPreparation() {}, paidWorkoutAccess: () => true, syncDifficulty() {}, syncKitTheme() {}, restorePreviewChoices() {},
    completion: { reset() {}, ensure() {} }, syncBookmarks() {}, historyRoutes: ['home', 'library', 'archive', 'for-you', 'preview', 'search'],
    musicIdentity: () => auth.signedIn ? auth.athlete?.athleteId : null,
    newMusicLibrary: () => ({ owner: auth.signedIn ? auth.athlete?.athleteId : null, refresh: async () => {}, dispose() {} }),
    accountChoices: () => null, currentProfileIcon: () => undefined,
    applyCaptureAccount: async () => {}, fetchPremiumPlaylists: async () => [], inbox: { load: async () => [] },
    settingsPlace: () => ({}), compactLibraryPlace: () => ({}), premiumPlaces: () => [], privacyPlace: () => ({}),
    myMusic: { owner: null, refresh: async () => {}, dispose() {} }, applyHomeTheme: async () => {}, refreshThemeAwards: async () => {}, refreshOwnBirthday: async () => {},
    friendsCtl: { state: { me: null }, refresh: async () => {} }, overlays: null, syncFriendsOverlays() {}, sms: { open: false }, setup: {},
    showAgePlace: async () => {}, showHandlePlace: async () => {},
  });
  const names = ['nativeCalibrationIsCurrent', 'hasSavedSetupCalibration', 'onboardingView', 'trackingFailureReason', 'webcamView', 'vrSetupView',
    'calibrationSource', 'chooseCalibrationHand', 'calibrationPrompt', 'calibrationConfigurationKey', 'beginCameraTracking', 'continueCameraSetup', 'beginCalibrationSetup',
    'persistCurrentBodyCalibration', 'pollCalibrationSetup', 'chooseCalibrationInput', 'enterCalibrationVr', 'releaseCalibrationVrEntry',
    'finishCalibrationSetup', 'finishInputSetup', 'requestRecalibration', 'cancelCalibrationSetup', 'closeCalibrationForPlay', 'applyAthlete'];
  vm.runInContext(names.map(hook).join('\n'), context);
  return { rows, ui, game, profile, auth, vertical, menu, calls, requests, routes, notices, capture, context,
    run: code => vm.runInContext(code, context), poll() { ui.lastPoll = 0; vm.runInContext('pollCalibrationSetup()', context); },
    setupRequests: () => calls.filter(c => c && typeof c === 'object' && !Array.isArray(c)) };
}
async function save(h) { await h.profile.saveMeasured(envelope(), { calibrationMethod: 'measured_t_pose' }); }
async function measure(h, mode = 'webcam') {
  const source = mode === 'vr' ? 'xr' : 'webcam', measured = source === 'xr' ? xr : webcam;
  h.game.snapshot = { source, status: 'measured', fresh: true, tracking: true, calibrationId: `measured-${source}`, measuredProfile: measured };
  const automatic = h.ui.autoReturn && ['setup-vr', 'setup-webcam'].includes(h.vertical.route);
  const start = Date.now();
  h.game.measured = measured; h.poll(); await flush();
  if (automatic && h.ui.savedCommit === measured) {
    assert.ok(h.ui.completionHold?.until >= start + 1000);
    const until = h.ui.completionHold.until;
    h.context.Date = { now: () => until - 1 };
    h.poll();
    assert.equal(h.vertical.route, mode === 'vr' ? 'setup-vr' : 'setup-webcam');
    assert.equal(h.ui.status, 'Calibration complete.');
    h.context.Date = { now: () => until };
    h.poll(); await flush();
    h.context.Date = Date;
  }
}

test('selecting Left as soon as webcam framing appears keeps the pending camera start', async () => {
  const h = host(); let finish;
  h.game.tracking.state = 'loading';
  h.game.prepareBodyTracking = () => new Promise(resolve => { finish = resolve; });
  h.run('chooseCalibrationInput("webcam")'); await flush();
  assert.equal(h.run('webcamView().step'), 'framing');
  h.run('chooseCalibrationHand("left")'); await flush();
  assert.equal(h.profile.activeHand(), 'left');
  assert.equal(h.setupRequests().length, 0);
  h.game.tracking.state = 'ready'; finish(h.game.tracking); await flush();
  assert.equal(h.setupRequests().length, 1);
  assert.equal(h.setupRequests()[0].activeHand, 'left');
  assert.equal(h.capture.at(-1), true);
  await measure(h); assert.equal(h.vertical.route, 'home');
});

test('calibration selection restarts fresh native measurement without changing workout modifiers', async () => {
  const h = host();
  h.profile.setInputMode('webcam'); h.vertical.route = 'setup-webcam'; h.ui.trackingPassed = true;
  h.run('chooseCalibrationHand("left")'); await flush();
  assert.equal(h.profile.activeHand(), 'left');
  assert.equal(h.setupRequests().at(-1).activeHand, 'left');
  assert.equal(h.setupRequests().at(-1).profile, undefined);
  assert.equal(h.game.getWorkoutModifiersSnapshot().oneHanded, null);
  assert.equal(h.ui.complete, false);
  h.run('chooseCalibrationHand("right")'); await flush();
  assert.equal(h.setupRequests().at(-1).activeHand, 'right');
  assert.equal(h.ui.savedCommit, null);
});

test('saved headset entry stays silent for the first second of a pending restore', async () => {
  const h = host(); await save(h);
  let resolve;
  h.game.requestBodyCalibration = () => new Promise(done => { resolve = done; });
  let now = 100;
  h.context.Date = { now: () => now };
  h.run('chooseCalibrationInput("vr")'); await flush();
  now += 999;
  assert.equal(h.run('vrSetupView().status'), '');
  now++;
  assert.equal(h.run('vrSetupView().status'), 'Waiting for headset and controller tracking…');
  h.game.snapshot = { source: 'xr', status: 'restored', fresh: true, tracking: true };
  resolve(h.game.snapshot); await flush();
  assert.equal(h.vertical.route, 'home');
});

test('Pro AR requests immersive AR on the choice stack and shares VR calibration', async () => {
  const h = host();
  h.run('chooseCalibrationInput("ar")');
  assert.deepEqual(h.calls.find(Array.isArray), ['enter', 'ar']);
  assert.equal(h.vertical.input, 'vr');
  assert.equal(h.profile.inputMode(), 'vr');
  assert.equal(h.vertical.route, 'setup-vr');
  await flush();
  assert.equal(h.ui.enteredInput, 'vr');
  assert.equal(h.setupRequests()[0].source, 'xr');
});

for (const mode of ['vr', 'ar']) test(`free ${mode} shows a plain entry error and retries the chosen mode`, async () => {
  const h = host();
  h.context.paidWorkoutAccess = () => false;
  h.menu.xr.enter = async mode => { h.calls.push(['enter', mode]); throw new Error('refused'); };
  const notices = [];
  h.context.say = text => notices.push(text);
  h.run(`chooseCalibrationInput("${mode}")`); await flush();
  assert.equal(h.vertical.route, 'setup-vr');
  assert.equal(h.ui.error, `Couldn't start ${mode.toUpperCase()}`);
  h.run('enterCalibrationVr()');
  assert.equal(h.ui.error, '');
  await flush();
  assert.equal(h.ui.error, `Couldn't start ${mode.toUpperCase()}`);
  assert.deepEqual(notices, []);
  assert.deepEqual(h.calls.filter(Array.isArray), [['enter', mode], ['enter', mode]]);
});

function mouseSetup() {
  const h = host();
  Object.assign(h.auth, { signedIn: true, athlete: {}, tier: 'pro' });
  h.context.arDevice = { kind: () => 'desktop' };
  return h;
}

for (const [device, mode] of [['desktop', 'mouse'], ['handheld', 'touch']]) {
  test(`${mode} opens Home directly without camera setup or a warning`, async () => {
    const h = mouseSetup();
    h.auth.athlete = null;
    h.context.arDevice.kind = () => device;
    await h.run('chooseCalibrationInput("mouse")');
    assert.deepEqual(h.routes, ['home']);
    assert.equal(h.run('vertical.pointerMode'), mode);
    assert.equal(h.calls.includes('prepare-camera'), false);
    assert.deepEqual(h.notices, []);
  });
}

for (const mode of ['mouse', 'vr', 'ar', 'webcam']) {
  test(`signed-in ${mode} reaches Home without profile or music checks`, async () => {
    const h = mouseSetup();
    const checks = [];
    h.auth.api.friends.me = h.auth.api.request = async () => { checks.push('network'); throw new Error('offline'); };
    h.context.showAgePlace = () => checks.push('birthday');
    h.context.showHandlePlace = () => checks.push('handle');
    if (mode === 'mouse') h.auth.athlete.ageRequired = true;
    h.run(`chooseCalibrationInput("${mode}")`);
    if (mode !== 'mouse') {
      await flush();
      await measure(h, mode === 'ar' ? 'vr' : mode);
      h.run('finishCalibrationSetup()');
    }
    assert.equal(h.vertical.route, 'home');
    await flush();
    assert.deepEqual(checks, []);
    assert.deepEqual(h.notices, []);
    assert.equal(h.ui.busy, false);
  });
}

test('VR choice invokes actual native entry synchronously before requesting calibration', async () => {
  const h = host(); let finish;
  h.menu.xr.enter = mode => { h.calls.push(['enter', mode]); return new Promise(resolve => { finish = () => { h.menu.xr.active = true; resolve(); }; }); };
  h.run('chooseCalibrationInput("vr")');
  assert.deepEqual(h.calls.find(Array.isArray), ['enter', 'vr']); assert.equal(h.setupRequests().length, 0);
  finish(); await flush(); assert.equal(h.setupRequests().length, 1); assert.equal(h.setupRequests()[0].source, 'xr'); assert.equal(h.ui.complete, false);
});
test('Back while XR permission is pending prevents late calibration and ends setup-owned entry', async () => {
  const h = host(); let finish;
  h.menu.xr.enter = () => new Promise(resolve => { finish = () => { h.menu.xr.active = true; resolve(); }; });
  h.run('chooseCalibrationInput("vr")'); await h.run('cancelCalibrationSetup()'); finish(); await flush();
  assert.equal(h.vertical.route, 'setup'); assert.ok(h.calls.includes('xr-end')); assert.equal(h.setupRequests().length, 0);
});
test('active XR is borrowed without another EnterVR and Back does not end it', async () => {
  const h = host(); h.menu.xr.active = true; h.menu.app.xr.session = {};
  h.run('chooseCalibrationInput("vr")'); await flush(); await h.run('cancelCalibrationSetup()');
  assert.equal(h.calls.some(Array.isArray), false); assert.equal(h.calls.includes('xr-end'), false);
});
test('native game VR button remains suppressed', () => {
  const styles = [];
  vm.runInNewContext(`${hook('hideGameControls')}; hideGameControls()`, { game: { shadowRoot: { appendChild: s => styles.push(s) } }, document: { createElement: () => ({ dataset: {} }) } });
  assert.match(styles[0].textContent, /\.vr-button\{display:none!important\}/); assert.doesNotMatch(source, /mountVrButton\(m\)/);
});
test('valid saved vr skips calibration only after actual mode entry', async () => {
  const h = host(); await save(h); h.profile.setInputMode('vr');
  assert.equal(h.ui.complete, false); assert.equal(h.vertical.route, 'setup', 'remembered choice is not entry');
  h.run('chooseCalibrationInput("vr")'); await flush(); assert.deepEqual(h.calls.find(Array.isArray), ['enter', 'vr']);
  assert.equal(h.vertical.route, 'home'); assert.equal(h.ui.complete, true);
  assert.deepEqual(h.profile.metrics(), envelope()); assert.equal(h.game.snapshot.tracking, false, 'saved geometry never fabricates native tracking');
});
for (const mode of ['webcam', 'vr']) test(`entered ${mode} forbids a mode swap, but refreshed remembered choice does not lock`, async () => {
  const h = host(); h.run(`chooseCalibrationInput('${mode}')`); await flush();
  const other = mode === 'vr' ? 'webcam' : 'vr', before = h.calls.length;
  h.run(`chooseCalibrationInput('${other}')`); await flush();
  assert.equal(h.profile.inputMode(), mode); assert.equal(h.calls.length, before, 'rejected swap must not touch native owners');
  const refreshed = host(h.rows); refreshed.run(`chooseCalibrationInput('${other}')`); await flush();
  assert.equal(refreshed.profile.inputMode(), other, 'persisted device choice is not the session lock');
});
for (const mode of ['webcam', 'vr']) test(`menu Recalibrate clears only ${mode} and Back never resurrects cleared metrics`, async () => {
  const h = host(); await save(h); h.profile.setInputMode(mode); h.menu.xr.active = mode === 'vr';
  h.ui.complete = true; h.vertical.route = 'home'; h.run('requestRecalibration()'); await flush();
  const current = mode === 'vr' ? 'xr' : 'webcam', other = current === 'xr' ? 'webcam' : 'xr';
  assert.deepEqual(h.profile.metrics(), { schemaVersion: 1, profiles: { [other]: envelope().profiles[other] } });
  assert.equal(h.profile.inputMode(), mode); assert.equal(h.ui.complete, false);
  assert.equal(Object.hasOwn(h.setupRequests().at(-1), 'profile'), false);
  await h.run('cancelCalibrationSetup()'); await flush();
  assert.equal(h.profile.metrics().profiles[current], undefined); assert.equal(h.profile.inputMode(), mode);
  assert.equal(h.game.snapshot.tracking, false);
});
for (const mode of ['webcam', 'vr']) test(`genuine completed/saved ${mode} remains ready with arms lowered`, async () => {
  const h = host(); h.run(`chooseCalibrationInput('${mode}')`); await flush(); await measure(h, mode);
  assert.equal(h.ui.complete, true);
  h.game.snapshot = { ...h.game.snapshot, fresh: false, tracking: false, status: 'pending', calibrationId: null };
  h.poll(); assert.equal(h.ui.complete, true);
  if (mode === 'webcam') assert.equal(h.run('webcamView().continueEnabled'), true);
  h.run('finishCalibrationSetup()'); await flush(); assert.equal(h.vertical.route, 'home');
  assert.equal(h.game.snapshot.tracking, false, 'Continue must not manufacture readiness');
});
test('VR Play never requests setup or waits on missing configuration', async () => {
  const h = host(); h.vertical.route = 'preview';
  for (const busy of [false, true]) {
    h.ui.busy = busy;
    assert.equal(await h.run('closeCalibrationForPlay(true)'), true);
    assert.deepEqual(h.routes, []); assert.deepEqual(h.calls, []);
    assert.equal(h.ui.complete, false);
  }
});
for (const mode of ['webcam', 'vr']) test(`${mode} returns automatically after saving from supported routes`, async () => {
  for (const origin of ['setup', 'home', 'library']) {
    const h = host(); h.vertical.route = origin;
    if (origin === 'setup') h.run(`chooseCalibrationInput('${mode}')`);
    else {
      await save(h); h.profile.setInputMode(mode); h.menu.xr.active = mode === 'vr';
      h.run('requestRecalibration()');
    }
    await flush();
    const automatic = mode === 'vr' || origin !== 'library';
    assert.equal(h.ui.autoReturn, automatic);
    assert.equal(h.routes.includes('home'), false);
    await measure(h, mode);
    assert.equal(h.ui.complete, true);
    assert.deepEqual(h.routes.filter(route => route === 'home'), automatic ? ['home'] : []);
    assert.equal(h.ui.autoReturn, false);
  }
});
test('a pending unsaved native candidate never grants completion', async () => {
  const h = host(); h.run('chooseCalibrationInput("webcam")'); await flush();
  h.game.snapshot.measuredProfile = webcam; h.poll(); h.run('finishCalibrationSetup()');
  assert.equal(h.ui.complete, false); assert.equal(h.routes.includes('home'), false); assert.equal(h.profile.metrics(), null);
});
test('full-body webcam framing remains informational for actual measured persistence', async () => {
  const h = host(); h.run('chooseCalibrationInput("webcam")'); await flush(); h.game.framing.fullBodyVisible = false; await measure(h);
  assert.equal(h.ui.complete, true); assert.deepEqual(h.profile.metrics().profiles.webcam, webcam);
  h.run('finishCalibrationSetup()'); assert.equal(h.vertical.route, 'home');
});
test('auth transitions never fetch/save/reset local calibration, setup completion or native ownership', async () => {
  const h = host(); await save(h); h.profile.setInputMode('webcam');
  Object.assign(h.ui, { complete: true, savedCommit: webcam, requestKey: 'owner', enteredInput: 'webcam' });
  h.vertical.route = 'settings'; const before = structuredClone(h.ui);
  for (const athlete of [ { athleteId: 'adult', ageRequired: false, friends: { ageBand: 'adult' } },
    { athleteId: 'child', ageRequired: false, friends: { ageBand: 'under13' } }, null ]) {
    h.auth.athlete = athlete; await h.run('applyAthlete()'); await flush();
    assert.deepEqual(h.profile.metrics(), envelope()); assert.equal(h.profile.inputMode(), 'webcam'); assert.deepEqual(h.ui, before);
  }
  assert.deepEqual(h.requests, []); assert.deepEqual(h.calls, []);
  assert.doesNotMatch(source, /function (?:applyCalibrationAccount|stageSignInCalibrationDraft|takeSignInCalibrationDraft|adoptSignInCalibrationDraft)\(/);
  assert.doesNotMatch(source, /calibrationProfile\.setAccount\(|bodyMetrics\s*[,}]\s*\}|body:\s*\{\s*bodyMetrics/);
});
for (const [name, reason] of [['NotAllowedError', 'Camera is blocked'], ['NotFoundError', 'Camera unavailable'], ['NotReadableError', 'Camera unavailable'], ['Error', "Tracking couldn't load"]]) {
  test(`webcam ${name} persists a plain reason until Retry`, async () => {
    const h = host();
    h.game.tracking.state = 'loading';
    h.game.prepareBodyTracking = async ({ retry }) => {
      if (!retry) throw Object.assign(new Error('internal device details'), { name });
      return h.game.tracking;
    };
    h.run('chooseCalibrationInput("webcam")'); await flush();
    assert.equal(h.run('webcamView().step'), 'blocked');
    assert.equal(h.run('webcamView().error'), reason);
    h.run('beginCameraTracking({ retry: true })'); await flush();
    assert.equal(h.run('webcamView().error'), null);
  });
}

for (const [name, reason] of [['NotFoundError', 'Camera unavailable'], ['NotAllowedError', 'Camera is blocked']]) {
  test(`Webcam reentry with a ready model classifies ${name} during camera reacquisition`, async () => {
    const h = host();
    h.game.tracking.state = 'ready';
    h.game.requestBodyCalibration = async () => { throw new DOMException('internal device details', name); };
    h.run('chooseCalibrationInput("webcam")'); await flush();
    assert.equal(h.run('webcamView().error'), reason);
  });
  test(`Webcam reentry classifies ${name} before the preparation rejection settles`, async () => {
    const h = host();
    const early = [];
    const video = createBrowserVideoMediaFacade({ document: null, mediaDevices: {
      async getUserMedia() { throw new DOMException('synthetic device failure', name); }
    } });
    h.game.graph = { video };
    h.game.tracking.state = 'loading';
    h.game.prepareBodyTracking = async () => {
      const result = await video.requestCamera(createLiveCameraSourceDescriptor({ sourceId: 'test', mirrored: true }));
      Object.assign(h.game.tracking, { state: 'failed', error: 'AeroBeat operation failed' });
      early.push(h.run('webcamView().error'));
      throw new DOMException(result.message, result.errorName);
    };
    h.run('chooseCalibrationInput("webcam")'); await flush();
    assert.equal(h.run('webcamView().error'), reason);
    h.run('beginCameraTracking({ retry: true })'); await flush();
    assert.equal(h.run('webcamView().error'), reason);
    await h.run('cancelCalibrationSetup()');
    h.run('chooseCalibrationInput("webcam")'); await flush();
    assert.deepEqual(early, [reason, reason, reason]);
    assert.equal(h.run('webcamView().error'), reason);
  });
}

test('Back cancels model preparation and generation guards suppress late failure', async () => {
  const h = host(); let fail;
  h.game.tracking.state = 'loading'; h.game.prepareBodyTracking = () => new Promise((_resolve, reject) => { fail = reject; });
  h.run('chooseCalibrationInput("webcam")'); await h.run('cancelCalibrationSetup()');
  const generation = h.ui.generation; fail(new Error('obsolete camera failure')); await flush();
  assert.equal(h.ui.generation, generation); assert.equal(h.ui.tracking, false); assert.equal(h.ui.error, '');
  assert.equal(h.vertical.route, 'setup'); assert.equal(h.setupRequests().length, 0); assert.ok(h.calls.includes('cancel-camera'));
});
test('only a download shows Tracking; warmup and automatic T-pose use native pose progress', async () => {
  const h = host(); let finish;
  h.game.tracking.state = 'loading'; h.game.prepareBodyTracking = () => new Promise(resolve => { finish = resolve; });
  h.run('chooseCalibrationInput("webcam")'); await flush();
  assert.equal(h.run('webcamView().step'), 'framing');
  h.game.tracking.downloading = true;
  h.game.tracking.progress = { verified: true, receivedBytes: 12, totalBytes: 12 };
  assert.equal(h.run('webcamView().step'), 'tracking');
  assert.equal(h.run('webcamView().progress'), 1); assert.equal(h.run('webcamView().continueEnabled'), false);
  h.game.tracking.downloading = false;
  assert.equal(h.run('webcamView().step'), 'framing'); assert.equal(h.run('webcamView().progress'), null);
  assert.equal(h.setupRequests().length, 0);
  h.game.tracking.framing = { inFrame: false };
  h.game.tracking.state = 'ready'; finish(h.game.tracking); await flush();
  assert.equal(h.setupRequests().length, 1); assert.equal(h.run('webcamView().continueEnabled'), false);
  assert.equal(h.run('webcamView().progress'), null);
  h.game.snapshot.progress = 0.4; h.poll();
  assert.equal(h.run('webcamView().progress'), 0.4);
});
test('Play releases native setup ownership without requesting another T-pose', async () => {
  const h = host(); h.profile.setInputMode('webcam'); h.ui.complete = true;
  assert.equal(await h.run('closeCalibrationForPlay(false)'), true); assert.deepEqual(h.calls, ['cancel']);
});
for (const mode of ['webcam', 'vr']) test(`first completed ${mode} sample with no live calibration ID saves once by candidate identity`, async () => {
  const h = host(); h.run(`chooseCalibrationInput('${mode}')`); await flush();
  const candidate = mode === 'vr' ? xr : webcam, modeKey = mode === 'vr' ? 'xr' : 'webcam';
  const saves = [], saveMeasured = h.profile.saveMeasured;
  h.profile.saveMeasured = (...args) => { saves.push(args[0]); return saveMeasured(...args); };
  h.game.snapshot = { source: modeKey, status: 'measured', measuredProfile: candidate, calibrationId: null, fresh: false, tracking: false };
  h.game.measured = candidate; h.poll(); assert.equal(h.ui.complete, false);
  await flush(); assert.equal(h.ui.complete, true); assert.equal(h.ui.savedCommit, candidate);
  assert.deepEqual(h.profile.metrics().profiles[modeKey], candidate); assert.equal(saves.length, 1);
  assert.equal(h.capture.at(-1), false);
  for (const calibrationId of ['live-again', null, 'different-live-id']) { h.game.snapshot = { ...h.game.snapshot, calibrationId }; h.poll(); await flush(); }
  assert.equal(saves.length, 1); assert.equal(h.ui.savedCommit, candidate);
  h.game.snapshot = { ...h.game.snapshot, calibrationId: null }; h.run('finishCalibrationSetup()');
  assert.equal(h.vertical.route, 'home'); assert.equal(h.game.snapshot.calibrationId, null);
  assert.equal(h.game.snapshot.tracking, false); assert.equal(h.game.snapshot.fresh, false);
});
test('webcam capture enables only a new measurement, disables on completion and explicit Back', async () => {
  const h = host(); h.run('chooseCalibrationInput("webcam")'); await flush();
  assert.equal(h.capture.at(-1), true, 'actual new webcam native request enables capture');
  await measure(h); assert.equal(h.capture.at(-1), false);
  h.run('requestRecalibration()'); await flush(); assert.equal(h.capture.at(-1), true);
  await h.run('cancelCalibrationSetup()'); assert.equal(h.capture.at(-1), false);
});
test('saved webcam automatically captures a fresh T-pose when preparation resolves ready', async () => {
  const h = host(); await save(h); h.profile.setInputMode('webcam'); let finish;
  h.game.tracking.state = 'loading'; h.game.prepareBodyTracking = () => new Promise(resolve => { finish = resolve; });
  h.run('chooseCalibrationInput("webcam")'); await flush();
  assert.equal(h.capture.includes(true), false); assert.equal(h.setupRequests().length, 0);
  h.game.tracking.state = 'ready'; finish(h.game.tracking); await flush();
  assert.equal(h.setupRequests().length, 1); assert.equal(h.vertical.route, 'setup-webcam');
  assert.equal(h.capture.at(-1), true); assert.equal(h.ui.complete, false);
  assert.equal(Object.hasOwn(h.setupRequests().at(-1), 'profile'), false);
  await measure(h); assert.equal(h.vertical.route, 'home');
});
test('VR entry, measurement and completion never enable webcam capture', async () => {
  const h = host(); h.run('chooseCalibrationInput("vr")'); await flush(); await measure(h, 'vr'); h.run('finishCalibrationSetup()');
  assert.equal(h.capture.includes(true), false); assert.equal(h.capture.at(-1), false);
});
function resultsHome(h) {
  const actions = {};
  Object.assign(h.context, { ONBOARDING_V2_ROUTES: ['setup', 'setup-webcam', 'setup-vr'], overlays: null, kitHost: null,
    primaryView: () => ({}), resultsView: () => ({}), vrSetupView: () => ({}), selectPlaylist() {}, preparePreviewSong() {}, signIn() {},
    refreshHomeWeek: async () => {}, chooseGoal() {},
    renderResultsV2: (_kit, _view, callbacks) => { Object.assign(actions, callbacks); return {}; },
    renderHomeV2: () => ({}), renderOnboardingV2: () => ({}),
    round5Host: { active: true, route: null, update() {}, show(route, render) { this.route = route; h.routes.push(route); render({}); } } });
  vm.runInContext(hook('showRound5'), h.context); h.context.state.lastResult = { purpose: 'play', end: 'completed' };
  h.run('showRound5("results")'); assert.equal(h.vertical.route, 'results'); return actions;
}
for (const mode of ['webcam', 'vr']) for (const signedIn of [false, true]) test(`completed ${mode} ${signedIn ? 'account' : 'guest'} Results Home retains saved setup after released native owner`, async () => {
  const h = host(); h.run(`chooseCalibrationInput('${mode}')`); await flush();
  // VR releases native setup on automatic return, before Play is pressed.
  h.game.cancelBodyCalibration = async () => { h.calls.push('cancel'); h.game.snapshot = { source: mode === 'vr' ? 'xr' : 'webcam', status: 'cancelled', fresh: false, tracking: false, calibrationId: null, measuredProfile: null }; };
  await measure(h, mode);
  if (mode === 'vr') assert.equal(h.game.snapshot.status, 'cancelled');
  const saved = h.profile.metrics(), requests = h.setupRequests().length;
  if (signedIn) h.auth.athlete = { athleteId: 'other-account', ageRequired: false, friends: { ageBand: 'adult' } };
  await h.run(`closeCalibrationForPlay(${mode === 'vr'})`); h.run('state.mode = "game"'); h.poll(); h.run('state.mode = "menu"');
  const actions = resultsHome(h); h.poll(); actions.home();
  assert.equal(h.vertical.route, 'home'); assert.equal(h.ui.complete, true); assert.deepEqual(h.profile.metrics(), saved);
  assert.equal(h.setupRequests().length, requests); assert.equal(h.game.snapshot.tracking, false); assert.equal(h.game.snapshot.fresh, false);
  h.run('state.lastResult = null'); actions.home(); assert.equal(h.vertical.route, 'home', 'retired Results action is inert');
});
test('Home recovery requires missing VR setup and returns only after measurement', async () => {
  const h = host(); h.profile.setInputMode('vr'); h.menu.xr.active = true;
  h.vertical.input = h.ui.enteredInput = 'vr';
  resultsHome(h).home(); h.poll(); await flush();
  assert.equal(h.vertical.route, 'setup-vr'); assert.equal(h.ui.complete, false);
  assert.equal(h.setupRequests().length, 1);
  await measure(h, 'vr');
  assert.equal(h.vertical.route, 'home'); assert.equal(h.ui.complete, true);
});
test('Results Home never bypasses unfinished first setup or treats remembered choice as real entry', () => {
  const h = host(); h.profile.setInputMode('webcam'); const actions = resultsHome(h); actions.home();
  assert.equal(h.vertical.route, 'setup'); assert.equal(h.ui.complete, false);
});
function accountHost() {
  const h = host(), transient = new Map(), downloads = [];
  h.auth.signOutAfterDeletion = async () => { h.calls.push('sign-out'); h.auth.athlete = null; };
  h.context.window = { location: { reload: () => h.calls.push('reload') } };
  Object.assign(h.context, { recentKey, pickerStorage: () => ({ getItem: k => h.rows.get(k) ?? null, setItem: (k, v) => h.rows.set(k, v), removeItem: k => h.rows.delete(k) }),
    clearCalories: (_, id) => h.calls.push(`calories:${id}`), videos: { clear: id => h.calls.push(`videos:${id}`) },
    ACCOUNT_DELETION_NOTICE_KEY: 'aerobeat.account.deletion-notice.v1',
    sessionStorage: { getItem: k => transient.get(k) ?? null, setItem: (k, v) => transient.set(k, v), removeItem: k => transient.delete(k) },
    saveAccountJson: data => downloads.push(data) });
  vm.runInContext(['dataAccountId', 'updateAccountDataView', 'downloadAccountData', 'confirmAccountDeletion', 'showAccountDeletionNotice', 'deleteAccountData'].map(hook).join('\n'), h.context);
  h.auth.athlete = { athleteId: 'adult', ageRequired: false, friends: { ageBand: 'adult' } }; h.vertical.route = 'account';
  return Object.assign(h, { downloads, transient });
}
for (const status of [200, 202]) test(`confirmed account DELETE ${status} signs out without resetting browser metrics or input`, async () => {
  const h = accountHost(); await save(h); h.profile.setInputMode('webcam'); h.ui.complete = true;
  h.rows.set(recentKey('adult'), '[]'); h.rows.set(recentKey('other'), '[]');
  const requests = []; h.auth.api.request = async (...args) => { requests.push(args); return { status, body: status === 200 ? { deleted: true } : { deleted: false, deletionPending: true } }; };
  await h.run('deleteAccountData()'); assert.equal(requests.length, 0);
  h.run('confirmAccountDeletion()'); await h.run('deleteAccountData()');
  assert.equal(requests.length, 1); assert.equal(requests[0][0], '/v1/me'); assert.equal(requests[0][1].method, 'DELETE');
  assert.ok(!h.rows.has(recentKey('adult')), 'private play history leaves with the account');
  assert.equal(h.rows.get(recentKey('other')), '[]');
  assert.equal(h.auth.athlete, null); assert.deepEqual(h.calls.slice(-2), ['sign-out', 'reload']); assert.equal(h.ui.complete, true);
  assert.deepEqual(h.profile.metrics(), envelope()); assert.equal(h.profile.inputMode(), 'webcam');
  h.run('showAccountDeletionNotice()'); assert.equal(h.transient.size, 0);
  assert.match(h.notices.at(-1), status === 202 ? /still pending/ : /was deleted/);
});
test('account download preserves real JSON/private-file links and retry UI, without merging metrics', async () => {
  const h = accountHost(); await save(h); let fail, requests = 0;
  h.auth.api.request = () => { requests++; return new Promise((_resolve, reject) => { fail = reject; }); };
  const pending = h.run('downloadAccountData()'); await h.run('downloadAccountData()'); assert.equal(requests, 1);
  assert.equal(h.vertical.account.dataRights.done.disabled, true); fail(new Error('export unavailable')); await pending;
  assert.equal(h.vertical.accountBusy, false); assert.match(h.vertical.account.dataRights.status.text, /export unavailable/);
  assert.equal(h.vertical.account.dataRights.done.id, 'download-data');
  const exported = { schemaVersion: 1, account: { athleteId: 'adult' }, files: [{ downloadUrl: 'https://private.example/owned', expiresIn: 3600 }] };
  assert.equal(h.vertical.account.dataRights.done.label, 'Try again');
  assert.deepEqual(h.downloads, []);
  h.auth.api.request = async path => { requests++; assert.equal(path, '/v1/me/data'); return { status: 200, body: exported }; };
  await h.run('downloadAccountData()');
  assert.deepEqual(h.downloads, [exported], 'success automatically saves the JSON');
  const { dataRights, downloadAgain } = h.vertical.account;
  assert.equal(dataRights.status, null);
  assert.match(dataRights.explanation[0].text, /Downloads.*one hour/);
  assert.equal(dataRights.downloadAgain.id, 'download-again');
  assert.equal(dataRights.downloadAgain.label, 'Download again');
  assert.equal(dataRights.downloadAgain.disabled, false);
  assert.equal(dataRights.done.id, 'data-done');
  assert.equal(dataRights.done.label, 'Done');
  assert.equal(dataRights.done.disabled, false);
  downloadAgain();
  assert.deepEqual(h.downloads, [exported, exported]);
  assert.equal(requests, 2, 'Download again reuses the successful export');
  assert.deepEqual(h.profile.metrics(), envelope());
});
test('failed account DELETE preserves identity/metrics and guarded retry after finally', async () => {
  const h = accountHost(); await save(h); h.ui.complete = true; const athlete = h.auth.athlete; let fail, requests = 0;
  h.run('confirmAccountDeletion()'); assert.match(h.vertical.account.dataRights.explanation[0].text, /cannot be undone/);
  assert.equal(h.vertical.account.dataRights.status, null);
  h.auth.api.request = () => { requests++; return new Promise((_resolve, reject) => { fail = reject; }); };
  const pending = h.run('deleteAccountData()'); await h.run('deleteAccountData()'); await h.run('downloadAccountData()'); assert.equal(requests, 1);
  assert.equal(h.vertical.account.dataRights.confirm.disabled, true); fail(new Error('genuine service failure')); await pending;
  assert.equal(h.auth.athlete, athlete); assert.deepEqual(h.profile.metrics(), envelope()); assert.equal(h.ui.complete, true);
  assert.equal(h.vertical.accountBusy, false); assert.equal(h.vertical.account.dataRights.confirm.disabled, false);
  assert.match(h.vertical.account.error, /can retry/); assert.equal(h.calls.includes('sign-out'), false);
  assert.equal(h.calls.includes('reload'), false);
});
test('account actions reject under13/admin-token and off-route or wrong-identity deletion', async () => {
  for (const athlete of [{ athleteId: 'child', ageRequired: false, friends: { ageBand: 'under13' } }, { athleteId: 'admin-token', ageRequired: false, friends: { ageBand: 'adult' } }]) {
    const h = accountHost(); h.auth.athlete = athlete;
    await h.run('downloadAccountData()'); h.run('confirmAccountDeletion()'); await h.run('deleteAccountData()'); assert.deepEqual(h.requests, []);
  }
  const h = accountHost(); h.run('confirmAccountDeletion()'); h.vertical.route = 'home'; await h.run('deleteAccountData()');
  h.vertical.route = 'account'; h.auth.athlete = { ...h.auth.athlete, athleteId: 'second' }; await h.run('deleteAccountData()'); assert.deepEqual(h.requests, []);
});
test('late account data success/failure cannot overwrite the next identity or download/sign out', async () => {
  for (const operation of ['deleteAccountData', 'downloadAccountData']) for (const error of [false, true]) {
    const h = accountHost(); h.run('confirmAccountDeletion()'); let finish, fail;
    h.auth.api.request = () => new Promise((resolve, reject) => { finish = resolve; fail = reject; });
    const pending = h.run(`${operation}()`); h.auth.athlete = { ...h.auth.athlete, athleteId: 'second' };
    const view = { handle: 'Second#1234' }; h.vertical.account = view;
    if (error) fail(new Error('obsolete error')); else finish({ status: 200, body: operation === 'deleteAccountData' ? { deleted: true } : { schemaVersion: 1, account: { athleteId: 'adult' } } });
    await pending; assert.equal(h.vertical.account, view); assert.equal(h.auth.athlete.athleteId, 'second'); assert.equal(h.vertical.accountBusy, false);
    assert.deepEqual(h.downloads, []); assert.equal(h.calls.includes('sign-out'), false); assert.deepEqual(h.notices, []);
  }
});
function pausedHost(h, mode) {
  const run = { xr: mode === 'vr', map: { id: 'owned-map' } }, flatUi = { busy: false, calibration: null, session: { session: { state: 'paused_manual' } } };
  const actions = {}, returned = [];
  Object.assign(h.context, { flatUi, gameRunActive: (r, m) => r === run && m === run.map,
    flatGameView: () => ({ canRecalibrate: true }), showFlatGameplay: route => returned.push(route),
    renderOnboardingV2: (_kit, _route, _view, callbacks) => { Object.assign(actions, callbacks); } });
  h.context.state.mode = 'game'; h.context.state.run = run;
  h.context.round5Host.show = (_route, render) => render({});
  h.game.requestPausedBodyCalibration = async () => { h.calls.push('paused-request'); };
  h.game.cancelPausedBodyCalibration = async () => { h.calls.push('paused-cancel'); };
  h.game.advancePausedBodyCalibration = () => h.game.snapshot;
  vm.runInContext(['pausedCalibrationIntentCurrent', 'pausedCalibrationView', 'beginPausedCalibration', 'closePausedCalibration', 'pollPausedCalibration'].map(hook).join('\n'), h.context);
  return { run, flatUi, actions, returned };
}
for (const mode of ['webcam', 'vr']) test(`paused ${mode} Recalibrate clears current mode only and Back returns to same held Pause`, async () => {
  const h = host(); await save(h); h.profile.setInputMode(mode); const p = pausedHost(h, mode);
  await h.run('beginPausedCalibration()');
  const current = mode === 'vr' ? 'xr' : 'webcam', other = mode === 'vr' ? 'webcam' : 'xr';
  assert.deepEqual(h.profile.metrics(), { schemaVersion: 1, profiles: { [other]: envelope().profiles[other] } });
  assert.equal(h.profile.inputMode(), mode); assert.equal(p.flatUi.busy, true); assert.ok(h.calls.includes('paused-request'));
  p.actions.back(); await flush();
  assert.deepEqual(p.returned, ['paused']); assert.equal(h.context.state.run, p.run);
  assert.equal(p.flatUi.session.session.state, 'paused_manual'); assert.equal(p.flatUi.busy, false);
  assert.equal(h.profile.metrics().profiles[current], undefined); assert.ok(h.calls.includes('paused-cancel'));
});
for (const mode of ['webcam', 'vr']) test(`paused ${mode} saves first completed null-ID candidate once and returns to held Pause`, async () => {
  const h = host(); await save(h); h.profile.setInputMode(mode); const p = pausedHost(h, mode);
  await h.run('beginPausedCalibration()');
  assert.equal(h.capture.at(-1), mode === 'webcam');
  const candidate = mode === 'vr' ? xr : webcam, modeKey = mode === 'vr' ? 'xr' : 'webcam';
  h.game.snapshot = { source: modeKey, status: 'measured', calibrationId: null, measuredProfile: candidate, fresh: false, tracking: false };
  h.game.measured = candidate;
  const saves = [], saveMeasured = h.profile.saveMeasured;
  h.profile.saveMeasured = (...args) => { saves.push(args[0]); return saveMeasured(...args); };
  h.run('pollPausedCalibration()'); await flush();
  assert.deepEqual(p.returned, ['paused'], 'returns on save without another frame');
  assert.equal(h.context.state.run, p.run); assert.equal(p.flatUi.session.session.state, 'paused_manual');
  assert.equal(saves.length, 1); assert.deepEqual(h.profile.metrics().profiles[modeKey], candidate);
  assert.equal(h.capture.at(-1), false); assert.equal(h.game.snapshot.calibrationId, null); assert.equal(h.game.snapshot.tracking, false);
  h.game.snapshot = { ...h.game.snapshot, calibrationId: 'transient-reanchor' };
  h.run('pollPausedCalibration()'); await flush();
  assert.equal(saves.length, 1); assert.deepEqual(p.returned, ['paused']); assert.equal(p.flatUi.session.session.state, 'paused_manual');
});
test('late paused calibration preparation cannot repaint or resume a replacement run', async () => {
  const h = host(); await save(h); h.profile.setInputMode('webcam'); const p = pausedHost(h, 'webcam'); let finish;
  h.game.requestPausedBodyCalibration = () => new Promise(resolve => { finish = resolve; });
  const pending = h.run('beginPausedCalibration()'); h.context.state.run = { map: {} };
  // Actual owner predicate also binds gameRunActive to the replacement run.
  h.context.gameRunActive = () => false; finish(); await pending;
  assert.equal(p.flatUi.calibration, null); assert.deepEqual(p.returned, []); assert.ok(h.calls.includes('paused-cancel'));
});
test('late save cannot complete a cancelled setup generation', async () => {
  const h = host(); h.run('chooseCalibrationInput("webcam")'); await flush(); let finish;
  const original = h.profile.saveMeasured; h.profile.saveMeasured = (...args) => new Promise(resolve => { finish = async () => resolve(await original(...args)); });
  h.game.snapshot = { source: 'webcam', status: 'measured', fresh: true, tracking: true, calibrationId: 'late-save', measuredProfile: webcam };
  h.game.measured = webcam; h.poll(); await h.run('cancelCalibrationSetup()'); await finish(); await flush();
  assert.equal(h.ui.complete, false); assert.equal(h.ui.savedCommit, null); assert.equal(h.routes.includes('home'), false);
});
test('authenticated signup retains the tracker after reload, never for Guest, edits or calibration', () => {
  const h = host();
  for (const signedIn of [false, true]) for (const complete of [false, true]) {
    h.auth.signedIn = signedIn;
    h.ui.complete = complete;
    for (const route of ['setup', 'setup-webcam', 'setup-vr'])
      assert.equal(h.run(`onboardingView('${route}', {firstRun:true,accountCreation:true}).accountCreation`), false);
    assert.equal(h.run(`onboardingView('rights').accountCreation`), false);
    for (const route of ['handle', 'birthday']) {
      assert.equal(h.run(`onboardingView('${route}').accountCreation`), signedIn, route);
      assert.equal(h.run(`onboardingView('${route}', {editing:true,accountCreation:true}).accountCreation`), false);
    }
  }
});
for (const action of ['dispose', 'destroy']) test(`actual current Host ${action} disables webcam calibration capture`, () => {
  const h = host(); let destroy, disposed = 0;
  const boundHost = { active: false, dispose() { disposed++; } };
  Object.assign(h.context, { createRound5Host: () => boundHost, pc: {}, createMenuKit() {}, ONBOARDING_V2_ROUTES: [],
    bindHostedSurroundings: () => ({}), document: { getElementById: () => null },
    attachSharedMenuFraming: () => () => {}, bindNativeWebcamWrists: () => () => {},
    cameraMenuControls: { value: 'fixture' }, flatUi: { calibration: null } });
  h.menu.hands = { setWebcamControlMode() {} }; h.menu.app.on = () => {}; h.menu.app.off = () => {};
  h.menu.xr.onChange = () => () => {}; h.menu.onDestroy = callback => { destroy = callback; };
  vm.runInContext(hook('bindRound5'), h.context); h.run('bindRound5(menu)');
  assert.equal(h.capture.includes(true), false);
  if (action === 'dispose') { boundHost.dispose(); boundHost.dispose(); assert.equal(disposed, 1); }
  else destroy();
  assert.equal(h.capture.at(-1), false);
});
test('actual Home route disables capture even when calibration is already complete', async () => {
  const h = host(); await save(h); h.profile.setInputMode('webcam');
  h.ui.savedCommit = webcam; h.ui.complete = true; const actions = resultsHome(h); h.capture.length = 0;
  actions.home(); assert.equal(h.vertical.route, 'home'); assert.equal(h.capture.at(-1), false);
});
// Existing app/theme/XR fixture ports, not browser or native-device acceptance.
// Execute live app behavior only: no replacement product functions or candidate patch.
for (const disposeOwner of [false, true]) test(`delayed signed-in home theme ${disposeOwner ? 'never rethemes a disposed entry owner' : 'preserves pending entry and rethemes the same host'}`, async () => {
  const h = host(), log = [], hosts = []; let finishAccount;
  const account = new Promise(resolve => { finishAccount = resolve; });
  const registry = createThemeRegistry({ defaultId: DEFAULT_THEME_ID, storage: null });
  registry.register(aqua); registry.register(aero);
  h.rows.set('aerobeat.athleteThemeId', aero.id);
  Object.assign(h.auth, { signedIn: true, tier: 'paid', athlete: { athleteId: 'adult', ageRequired: false, friends: { ageBand: 'adult' } } });
  Object.assign(h.context, { registry, DEFAULT_THEME_ID, resolveTheme, readAthleteThemeId, themeEquippable, currentThemeAwards: () => null,
    themeCatalog: JSON.parse(await readFile(new URL('../src/integration/theme-catalog.json', import.meta.url), 'utf8')),
    pickerStorage: () => ({ getItem: key => h.rows.get(key) ?? null }),
    applyCaptureAccount: () => account });
  h.run([hook('resolveHomeTheme'), hook('applyHomeTheme')].join('\n'));
  const rethemeSource = /retheme: (async \(m, theme\) => \{[\s\S]*?\n  \}),\n  start:/.exec(source);
  assert.ok(rethemeSource, 'actual current app retheme callback');
  function nativeHost() {
    const id = hosts.length + 1, requests = [], session = new EventTarget();
    const input = Object.assign(new pc.EventHandler(), { inputSources: [] });
    const native = Object.assign(new pc.EventHandler(), { supported: true, input, session, active: false,
      type: pc.XRTYPE_VR, views: { list: [] }, xrBridge: { presentationLayer: { framebufferWidth: 2048, framebufferHeight: 1024 } }, isAvailable: () => true,
      end(callback) { this.active = false; this.fire('end'); callback?.(); } });
    const device = new pc.NullGraphicsDevice({ width: 640, height: 480 });
    const app = Object.assign(new pc.EventHandler(), { xr: native, graphicsDevice: device,
      render() { this.fire('postrender'); }, drawLine() {} });
    const camera = { camera: { startXr(type, space, options) { log.push(`request:${id}`); requests.push({ type, space, ...options }); } } };
    const xr = createXr({ pc, app, cam: camera, rig: {}, hands: { setRay() {} }, rayToDesign: () => null, onStart() {}, onEnd() {} });
    const m = { app, xr, native, session, requests, context: { camera }, rig: {}, destroyed: false,
      async setPlace() {}, async switchTheme() { log.push(`retheme:${id}`); },
      destroy() { if (this.destroyed) return; this.destroyed = true; log.push(`destroy:${id}`); xr.destroy(); } };
    hosts.push(m); return m;
  }
  let reachRetheme;
  const rethemeStarted = new Promise(resolve => { reachRetheme = resolve; });
  const actualRetheme = h.run(`(${rethemeSource[1]})`);
  const switcher = createThemeSwitcher({ registry, container: { appendChild() {} },
    makeCanvas: () => ({ remove() {} }), retheme: (...args) => { reachRetheme(); return actualRetheme(...args); },
    start: async () => { const m = nativeHost(); h.context.menu = m; return m; } });
  h.context.switcher = switcher;
  await switcher.show();
  const original = h.context.menu;
  const applying = h.run('applyAthlete()');
  h.run('chooseCalibrationInput("vr")');
  assert.deepEqual(log, ['request:1'], 'actual native start invoked on the choice stack');
  assert.equal(original.xr.active, false); assert.equal(h.ui.vrEntry.pending, true);
  assert.equal(h.setupRequests().length, 0, 'calibration waits native entry');
  finishAccount(); await Promise.race([rethemeStarted, applying]);
  assert.equal(registry.current().id, aero.id, 'real theme switch has reached retheme');
  assert.deepEqual(log, ['request:1'], 'existing entry is awaited, no second native request or host destruction');
  original.native.active = true; original.native.views.list.push({});
  original.requests[0].callback(null); original.native.fire('start');
  original.native.fire('update', { session: original.session }); original.app.fire('postrender');
  await flush();
  assert.deepEqual(log, ['request:1'], 'one rendered update cannot settle entry or retheme');
  assert.equal(h.setupRequests().length, 0);
  original.native.fire('update', { session: original.session }); original.app.fire('postrender');
  if (disposeOwner) {
    // A real host owner can retire after native settlement but before its promise continuations.
    ++h.ui.generation; h.context.menu = nativeHost(); original.destroy();
  }
  await applying; await flush();
  assert.equal(original.requests.length, 1); assert.deepEqual(h.notices, []);
  if (disposeOwner) {
    assert.deepEqual(log, ['request:1', 'destroy:1'], 'no late in-place work on the retired host');
    assert.notEqual(h.context.menu, original); assert.equal(original.destroyed, true);
    assert.equal(h.setupRequests().length, 0, 'retired generation cannot acquire calibration');
    assert.equal(h.ui.enteredInput, null);
  } else {
    assert.deepEqual(log, ['request:1', 'retheme:1']);
    assert.equal(h.context.menu, original); assert.equal(original.destroyed, false);
    assert.equal(h.setupRequests().length, 1); assert.equal(h.ui.enteredInput, 'vr');
  }
  await switcher.destroy();
});

test('webcam view passes the raw native feed by identity for the UI to mirror', () => {
  const h = host();
  const feed = Object.freeze({ source: Object.freeze({ fixture: 'native source' }), width: 13, height: 7, frameVersion: 47 });
  h.game.tracking.feed = feed;
  assert.equal(h.run('webcamView().frame'), feed);
  h.game.tracking.feed = Object.freeze({ ...feed, frameVersion: 48 });
  assert.equal(h.run('webcamView().frame'), h.game.tracking.feed);
  assert.equal(h.ui.complete, false); assert.equal(h.profile.metrics(), null);
});
test('webcam view never manufactures or retains a frame when the native feed is absent', () => {
  const h = host();
  assert.equal(h.run('webcamView().frame'), null);
  h.game.tracking.feed = { source: {}, width: 13, height: 7, frameVersion: 0 };
  assert.equal(h.run('webcamView().frame'), h.game.tracking.feed);
  delete h.game.tracking.feed;
  assert.equal(h.run('webcamView().frame'), null);
  assert.equal(h.run('webcamView().continueEnabled'), false);
});
for (const route of ['home', 'setup-webcam']) test(`actual framing poll retains facts without a global step-back toast on ${route}`, async () => {
  const h = host(); await save(h); h.profile.setInputMode('webcam');
  h.vertical.route = route; h.ui.complete = true; h.ui.returning = true; h.ui.enteredInput = 'webcam';
  h.ui.requestKey = h.run('calibrationConfigurationKey()');
  h.game.snapshot = { source: 'webcam', status: 'restored', fresh: true, tracking: true,
    calibrationId: 'restored-current-owner', measuredProfile: webcam };
  h.game.framing.fullBodyVisible = false;
  h.poll();
  assert.equal(h.ui.framingOk, false); assert.equal(h.ui.status, 'step back into frame');
  assert.equal(h.ui.complete, true); assert.deepEqual(h.profile.metrics(), envelope());
  assert.equal(h.ui.native, h.game.snapshot); assert.deepEqual(h.notices, []);
  h.game.framing = { fresh: false, fullBodyVisible: true }; h.poll();
  assert.equal(h.ui.framingOk, false); assert.deepEqual(h.notices, []);
  h.game.snapshot = { ...h.game.snapshot, fresh: false, tracking: false }; h.poll();
  assert.equal(h.ui.native.tracking, false); assert.equal(h.ui.complete, true);
  assert.deepEqual(h.notices, []); assert.equal(h.setupRequests().length, 0);
});
