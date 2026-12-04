// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createWorkoutRecordingFeature, projectWorkoutRecordingFeedback, projectWorkoutRecordingSlots } from '../src/integration/workout-recording.js';
import { createWorkoutRecordingPanel } from '../src/menu/workout-recording-panel.js';

const playlist = { purpose: 'play', fullPlaylist: true, playlistId: 'workout', queue: ['song-a', 'song-b'] };
const flush = () => new Promise((resolve) => setImmediate(resolve));

// Real feature/controller/recorder with browser primitives replaced only at globals.
function scheduledFixture(t, { rejectStart = false, holdTail = false, denyCapacity = false, createAnalysis, startAnalysis, onChange } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let clock = 1000, cameraTrack, borrowedTrack, media, starts = 0, plays = 0, quits = 0, ended = false, releaseTail;
  const previews = { create: createAnalysis, start: startAnalysis };
  const tail = new Promise((resolve) => { releaseTail = resolve; });
  const epoch = 1796324400000, calls = [], routes = [];
  let retained = [], tier = 'paid', nextMenu = null, mountedMenu = null;
  class Track extends EventTarget {
    constructor() { super(); this.readyState = 'live'; }
    clone() { cameraTrack = new Track(); return cameraTrack; }
    stop() { this.readyState = 'ended'; }
  }
  class Stream {
    constructor(tracks) { this.tracks = tracks; }
    getVideoTracks() { return this.tracks; }
    getTracks() { return this.tracks; }
  }
  class Media extends EventTarget {
    static isTypeSupported(type) { return type === 'video/webm'; }
    constructor() { super(); this.state = 'inactive'; media = this; }
    start() { this.state = 'recording'; starts++; }
    native(type) { const event = new Event(type); Object.defineProperty(event, 'timeStamp', { value: clock }); this.dispatchEvent(event); }
    pause() { this.state = 'paused'; this.native('pause'); }
    resume() { this.state = 'recording'; this.native('resume'); }
    stop() {
      this.state = 'inactive';
      if (holdTail) { const event = new Event('dataavailable'); Object.defineProperty(event, 'data', { value: new Blob(['silent-tail']) }); this.dispatchEvent(event); }
      this.dispatchEvent(new Event('stop'));
    }
  }
  for (const [name, value] of [['MediaStream', Stream], ['MediaRecorder', Media]]) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => { if (prior) Object.defineProperty(globalThis, name, prior); else delete globalThis[name]; });
  }
  t.mock.method(performance, 'now', () => clock);
  const command = (extra = {}) => ({ sessionId: 'session-a', state: 'ready', version: 1, serverTimeMs: epoch + clock,
    cameras: [{ deviceId: 'camera-a', role: 'front', ready: true }, { deviceId: 'remote-side', role: 'side', ready: true }], ...extra });
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (url === 'https://storage.example.test/tail') {
      calls.push({ url, method: init.method, body: init.body });
      await tail; return new Response(null, { status: 204 });
    }
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ url, method: init.method, body, headers: init.headers });
    let value;
    if (url.endsWith('/sessions')) value = command({ analysis: previews.create });
    else if (url.endsWith('/devices')) value = command({ deviceId: 'camera-a', version: 2 });
    else if (url.endsWith('/devices/camera-a') && init.method === 'DELETE') value = {};
    else if (url.endsWith('/start')) {
      ended = false;
      if (rejectStart) return new Response(JSON.stringify({ code: 'not_ready' }), { status: 409 });
      value = command({ state: 'scheduled', version: 3, startAtMs: epoch + clock + 3000, analysis: previews.start });
    } else if (url.endsWith('/heartbeat')) {
      if (ended) assert.equal(Object.hasOwn(body, 'paused'), false);
      value = command({ state: ended ? 'ended' : 'scheduled', version: ended ? 4 : 3, startAtMs: epoch + 4000 });
    } else if (url.endsWith('/end')) { ended = true; value = command({ state: 'ended', version: 4, reason: 'camera_failure' }); }
    else if (url.endsWith('/chunks')) {
      if (denyCapacity) return new Response(JSON.stringify({ code: 'quota_exhausted', message: 'Recording byte limit reached', retryable: false }), { status: 429 });
      value = { uploadUrl: 'https://storage.example.test/tail', objectRef: 'tail-part' };
    }
    else if (url.endsWith('/finalize')) value = {};
    else if (url.endsWith('/v1/workout-recordings/')) value = { slots: retained };
    else if (url.endsWith('/session-a')) value = feedback();
    else if (retained.some((slot) => url.endsWith(`/${slot.id}`))) value = retained.find((slot) => url.endsWith(`/${slot.id}`));
    else throw new Error('Unexpected request');
    return new Response(JSON.stringify(value), { status: 200 });
  });
  const auth = { athlete: { athleteId: 'athlete-a' }, getToken: () => 'private-test-token' };
  const feature = createWorkoutRecordingFeature({ auth, getTier: () => tier,
    // Supply one actual menu XR snapshot for start-request mode; no renderer is mounted here.
    getMenu: () => { const menu = nextMenu ?? mountedMenu; nextMenu = null; return menu; },
    getCameraStream: () => new Stream([borrowedTrack = new Track()]), navigate: (route) => routes.push(route),
    playPlaylist: () => { plays++; }, quitPlaylist: () => { quits++; }, onChange, apiBase: 'https://api.example.test' });
  t.after(() => feature.dispose());
  return { feature, calls, routes, auth, releaseTail: () => releaseTail(), get starts() { return starts; }, get quits() { return quits; }, get mediaState() { return media?.state; },
    retained(value) { retained = value; }, tier(value) { tier = value; },
    preview(command, value) { previews[command] = value; },
    get plays() { return plays; }, get cameraEnded() { return cameraTrack?.readyState === 'ended'; },
    get borrowedCameraEnded() { return borrowedTrack?.readyState === 'ended'; },
    menuMode(active) { nextMenu = { xr: { active } }; },
    mountMenu(menu, persistent = false) { if (persistent) mountedMenu = menu; else nextMenu = menu; },
    nativePause() { media.pause(); }, nativeResume() { media.resume(); }, remoteEnd() { ended = true; },
    chunk() { const event = new Event('dataavailable'); Object.defineProperty(event, 'data', { value: new Blob(['silent-fragment']) }); media.dispatchEvent(event); },
    failEncoder() { media.dispatchEvent(new Event('error')); },
    failCamera() { cameraTrack.readyState = 'ended'; cameraTrack.dispatchEvent(new Event('ended')); },
    advance(ms) { clock += ms; t.mock.timers.tick(ms); } };
}

// Same source-only native-kit primitives as the existing indicator regression, now
// reaching its REAL feature callback. This is not browser geometry/XR acceptance.
function nativeRecordingMenu(t) {
  class Vec3 { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } copy(value) { Object.assign(this, value); return this; } }
  class Entity {
    children = []; position = new Vec3();
    addChild(child) { this.children.push(child); }
    setPosition(x, y, z) { this.position = typeof x === 'object' ? new Vec3().copy(x) : new Vec3(x, y, z); }
    getPosition() { return this.position; }
    setRotation() {} setLocalScale() {}
    destroy() { for (const child of this.children) child.destroy(); }
  }
  const prior = globalThis.document, drawn = [], targets = new Map();
  globalThis.document = { createElement: () => ({ getContext: () => new Proxy({
    measureText: (text) => ({ width: String(text).length * 6 }), fillText: (text) => drawn.push(text)
  }, { get: (object, key) => key in object ? object[key] : () => {} }) }) };
  t.after(() => { if (prior === undefined) delete globalThis.document; else globalThis.document = prior; });
  const app = new EventEmitter(); app.root = new Entity();
  const menu = { app, xr: { active: true }, hands: { targets: [] },
    context: { pc: { Entity, Vec3 }, pxAt: () => 1, worldAt: (x, y, z) => new Vec3(x, y, z), cameraRotation: {}, texture: () => ({ destroy() {} }) },
    theme: { parts: { create: () => ({ build: (options) => ({ plateSize: [options.w, options.h], setTexture() {}, update() {}, setOverlay() {}, dispose() {} }), dispose() {} }) } },
    addTarget(id, entity, { onSelect }) { targets.set(id, { onSelect }); this.hands.targets.push({ name: id }); return { hover: false, live: true, arm: 0, blocked: false }; },
    removeTarget(id) { targets.delete(id); this.hands.targets = this.hands.targets.filter((target) => target.name !== id); },
    onDestroy: () => () => {}
  };
  return { menu, targets, drawn, update() { drawn.length = 0; for (let i = 0; i < 8; i++) app.emit('update', 0.1); } };
}

test('authoritative capacity denial stops only recording, stays visible and never PUTs the denied fragment', async (t) => {
  const f = scheduledFixture(t, { denyCapacity: true }), native = nativeRecordingMenu(t);
  f.mountMenu(native.menu, true);
  await f.feature.action('enable-camera'); await startFeature(f);
  f.chunk(); await flush(); await flush(); native.update();
  assert.equal(f.feature.view().state, 'failed');
  assert.equal(f.feature.view().status, 'Recording stopped at the storage limit. Your workout can continue.');
  assert.ok(native.drawn.includes('Recording stopped')); assert.ok(native.drawn.includes('Storage limit reached'));
  assert.equal(f.calls.filter((call) => call.url.endsWith('/chunks')).length, 1);
  assert.equal(f.calls.some((call) => call.url === 'https://storage.example.test/tail'), false);
  assert.equal(f.calls.some((call) => call.url.endsWith('/finalize') || call.url.endsWith('/end')), false);
  assert.equal(f.mediaState, 'inactive'); assert.equal(f.borrowedCameraEnded, false);
  assert.equal(f.quits, 0); assert.deepEqual(f.routes, []);
  f.advance(1000); await flush();
  assert.equal(f.calls.filter((call) => call.url.endsWith('/chunks')).length, 1, 'no retry or client aggregate reservation');
});

// Pinned optional command contract through real feature/controller/API JSON parsing.
const commandBudgetPause = { status: 'unavailable', reason: 'monthly_compute_budget', observations: [],
  nextMonthAtMs: 1798761600000, message: 'Analysis is paused this month.' };

for (const [cameraMode, kind, role] of [['play-front', 'player', 'front'], ['front-only', 'camera', 'front'], ['side-only', 'camera', 'side']]) {
  test(`actual feature command JSON registers ${cameraMode} as ${kind}/${role}, with one participant`, async (t) => {
    const f = scheduledFixture(t);
    if (cameraMode !== 'play-front') await f.feature.action('camera-role', cameraMode);
    assert.equal(f.feature.view().cameraMode, cameraMode);
    assert.equal(f.feature.view().cameraOnly, cameraMode !== 'play-front');
    assert.equal(f.feature.view().cameraRole, role);
    assert.equal(f.feature.view().startClock, null);
    await f.feature.action('enable-camera');
    assert.equal(f.feature.view().startClock, null);
    assert.equal(f.feature.view().cameraArmed, true);
    assert.equal(f.feature.view().cameraOnlyScreen, cameraMode !== 'play-front');
    const registrations = f.calls.filter((call) => call.url.endsWith('/devices'));
    assert.equal(registrations.length, 1);
    assert.equal(registrations[0].body.kind, kind); assert.equal(registrations[0].body.role, role);
    assert.equal(f.calls.filter((call) => call.url.endsWith('/sessions')).length, 1);
    assert.equal(await f.feature.action('camera-role', cameraMode === 'play-front' ? 'front-only' : 'play-front'), false);
    if (kind === 'player') {
      assert.equal(await startFeature(f), true);
      assert.equal(f.calls.filter((call) => call.url.endsWith('/devices')).length, 1, 'combined page never creates a second ID');
    } else {
      assert.equal(await f.feature.action('play'), false);
      assert.equal(await f.feature.startPlaylist({ ...playlist, kind: 'player', cameraMode: 'play-front' }), false);
      assert.equal(await f.feature.endPlaylist({ reason: 'early_end' }), false);
      assert.equal(f.plays, 0);
      assert.equal(f.calls.some((call) => /\/(start|end)$/u.test(call.url)), false);
      assert.equal(f.feature.view().startClock, null);
      await f.feature.action('end'); // Even stale global End action is LOCAL in quiet-camera mode.
      assert.equal(f.cameraEnded, true); assert.equal(f.feature.view().cameraArmed, false);
      assert.equal(f.feature.view().cameraOnlyScreen, false, 'pre-start cancellation restores setup');
      assert.equal(f.quits, 0); assert.equal(f.routes.includes('workout-feedback'), false);
      assert.equal(f.calls.filter((call) => call.method === 'DELETE' && call.url.endsWith('/devices/camera-a')).length, 1);
      assert.equal(f.feature.view().cameraMode, cameraMode); assert.equal(f.feature.view().cameraOnly, true);
      assert.equal(await f.feature.action('play'), false, 'local stop never silently upgrades the mode');
      await f.feature.action('camera-role', 'play-front'); await f.feature.action('play'); assert.equal(f.plays, 1);
    }
    assert.equal(JSON.stringify(f.feature.view()).includes('private-test-token'), false);
    assert.equal(JSON.stringify(f.feature.view()).includes('scoredHitTimesMs'), false);
  });
}

test('only the three exact camera mode payloads work; pending arm and start cannot change mode', async (t) => {
  const f = scheduledFixture(t);
  for (const mode of ['front-only', 'side-only', 'play-front']) {
    assert.equal(await f.feature.action('camera-role', mode), true); assert.equal(f.feature.view().cameraMode, mode);
  }
  for (const invalid of ['front', 'side', 'player', 'camera', '', null, {}, { role: 'side' }]) {
    assert.equal(await f.feature.action('camera-role', invalid), false);
    assert.equal(f.feature.view().cameraMode, 'play-front');
  }
  const arm = f.feature.action('enable-camera');
  assert.equal(f.feature.view().busy, true);
  assert.equal(await f.feature.action('camera-role', 'front-only'), false);
  await arm;
  const starting = f.feature.startPlaylist(playlist); await flush();
  assert.equal(f.feature.view().busy, true);
  assert.equal(await f.feature.action('camera-role', 'side-only'), false);
  f.advance(3000); await flush(); assert.equal(await starting, true);
});

test('camera-only REC caption and actual native callback stop this camera, not the workout', async (t) => {
  const f = scheduledFixture(t), native = nativeRecordingMenu(t);
  await f.feature.action('camera-role', 'front-only'); f.mountMenu(native.menu);
  await f.feature.action('enable-camera');
  f.advance(1000); await flush(); f.advance(2000); await flush(); // Real remote-start heartbeat path.
  assert.equal(f.feature.view().state, 'recording'); native.update();
  assert.ok(native.drawn.includes('End camera')); assert.equal(native.drawn.includes('End workout'), false);
  assert.equal(native.targets.size, 1);
  native.targets.values().next().value.onSelect(); await flush();
  assert.equal(f.feature.view().cameraArmed, false); assert.equal(f.cameraEnded, true);
  assert.equal(f.feature.view().cameraOnly, true); assert.equal(f.quits, 0);
  assert.equal(f.calls.some((call) => /\/(start|end)$/u.test(call.url)), false);
  assert.equal(f.calls.filter((call) => call.method === 'DELETE').length, 0, 'captured device must remain expected for later finalization');
  assert.equal(f.borrowedCameraEnded, false);
});

test('remote workout end cannot make a dedicated quiet camera navigate or quit the player', async (t) => {
  const f = scheduledFixture(t, { holdTail: true }), native = nativeRecordingMenu(t);
  await f.feature.action('camera-role', 'side-only'); f.mountMenu(native.menu);
  await f.feature.action('enable-camera');
  f.advance(1000); await flush(); f.advance(2000); await flush();
  assert.equal(f.feature.view().state, 'recording');
  f.mountMenu(native.menu, true); f.releaseTail(); f.remoteEnd();
  f.advance(1000); await flush();
  assert.equal(f.feature.view().cameraOnly, true); assert.equal(f.feature.view().cameraArmed, false);
  assert.equal(f.quits, 0); assert.deepEqual(f.routes, []);
  assert.equal(f.calls.some((call) => /\/(start|end)$/u.test(call.url)), false);
  assert.equal(f.calls.filter((call) => call.url.endsWith('/finalize')).length, 1);
});

test('combined REC native callback keeps End workout authority', async (t) => {
  const f = scheduledFixture(t), native = nativeRecordingMenu(t); f.mountMenu(native.menu);
  await f.feature.action('enable-camera'); assert.equal(await startFeature(f), true); native.update();
  assert.ok(native.drawn.includes('End workout'));
  native.targets.values().next().value.onSelect(); await flush();
  assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, 1); assert.ok(f.quits > 0);
});

test('real optional create budget pause survives device/heartbeat omissions and is drawn at camera arm', async (t) => {
  const f = scheduledFixture(t, { createAnalysis: commandBudgetPause }), native = nativeRecordingMenu(t);
  await f.feature.action('camera-role', 'side-only'); f.mountMenu(native.menu);
  await f.feature.action('enable-camera');
  assert.deepEqual(f.feature.view().analysis, commandBudgetPause);
  assert.match(f.feature.view().status, /Analysis is paused this month\./);
  assert.notEqual(f.feature.view().state, 'paused'); native.update();
  assert.ok(native.drawn.includes(commandBudgetPause.message));
  assert.ok(native.drawn.includes('Camera ready')); assert.equal(native.targets.size, 1);
  f.advance(1000); await flush(); native.update();
  assert.deepEqual(f.feature.view().analysis, commandBudgetPause);
  assert.ok(native.drawn.includes(commandBudgetPause.message)); assert.ok(native.drawn.includes('End camera'));
  assert.equal(f.calls.some((call) => Object.hasOwn(call.body ?? {}, 'analysis')), false, 'preview is read-only, never sent back as admission');
});

test('HMD Home start draws optional start budget pause in existing native indicator before play begins', async (t) => {
  const f = scheduledFixture(t, { startAnalysis: commandBudgetPause }), native = nativeRecordingMenu(t);
  f.mountMenu(native.menu, true);
  const starting = f.feature.startPlaylist(playlist); await flush(); native.update();
  assert.equal(f.feature.view().state, 'scheduled'); assert.equal(f.starts, 0);
  assert.ok(native.drawn.includes('REC starts soon')); assert.ok(native.drawn.includes(commandBudgetPause.message));
  const registration = f.calls.find((call) => call.url.endsWith('/devices'));
  assert.deepEqual(registration.body, { kind: 'player', role: 'player', consentVersion: 1 });
  f.advance(3000); await flush(); assert.equal(await starting, true);
  // An unchanged scheduled pill keeps its texture; no fresh fillText call is required.
  assert.deepEqual(f.feature.view().analysis, commandBudgetPause);
  assert.equal(f.calls.filter((call) => call.url.endsWith('/devices')).length, 1);
});

test('healthy omitted start preview can clear earlier create pause, without promising future analysis', async (t) => {
  const f = scheduledFixture(t, { createAnalysis: commandBudgetPause });
  await f.feature.action('enable-camera'); assert.deepEqual(f.feature.view().analysis, commandBudgetPause);
  assert.equal(await startFeature(f), true);
  assert.equal(f.feature.view().analysis, undefined);
  assert.equal(/paused this month|analysis is ready|analysis guaranteed/iu.test(f.feature.view().status), false);
});

for (const analysis of [undefined, { status: 'unavailable', reason: 'analysis_worker_not_configured' }, { status: 'unavailable', reason: 'preview_failed' }]) {
  test(`optional ${analysis?.reason ?? 'omitted'} preview never blocks capture or invents budget warning`, async (t) => {
    const f = scheduledFixture(t, { createAnalysis: analysis, startAnalysis: analysis });
    await f.feature.action('enable-camera'); assert.equal(f.feature.view().cameraArmed, true);
    assert.equal(await startFeature(f), true); assert.equal(f.starts, 1);
    assert.equal(f.feature.view().analysis, undefined); assert.equal(f.feature.view().status.includes(commandBudgetPause.message), false);
  });
}

test('account and new-workout reset cannot reuse a previous analysis budget pause', async (t) => {
  const f = scheduledFixture(t, { createAnalysis: commandBudgetPause });
  await f.feature.action('enable-camera'); assert.match(f.feature.view().status, /paused this month/);
  f.auth.athlete = { athleteId: 'athlete-b' }; f.feature.accountChanged();
  assert.equal(f.feature.view().analysis, undefined); assert.equal(f.feature.view().status.includes(commandBudgetPause.message), false);
  f.retained([{ ...previousWorkout('old-budget'), analysis: commandBudgetPause }]);
  await f.feature.action('feedback', 'old-budget'); assert.match(f.feature.view().status, /paused this month/);
  f.preview('create', undefined); await f.feature.action('enable-camera');
  assert.equal(f.feature.view().analysis, undefined); assert.equal(f.feature.view().status.includes(commandBudgetPause.message), false);
});

// Default server composition remains explicitly unavailable without a pose worker.
const feedback = (extra = {}) => ({ id: 'session-a', sessionId: 'session-a', state: 'partial',
  createdAt: 1796324400000, durationSec: 60, cameraCount: 1,
  views: [{ view: 'front', state: 'complete', offsetMs: 0, alignment: 'approximate' }],
  analysis: { status: 'unavailable', reason: 'analysis_worker_not_configured', version: null, observations: [], pointer: null },
  comparisons: [], retryable: false, ...extra });

// Actual owned HTTP metadata shape (ISO timestamp and explicit setup, not inferred IDs).
const previousWorkout = (id = 'previous', setupId = 'approved-project-front-fixture') => feedback({ id,
  createdAt: '2026-12-03T20:00:16.800Z', comparisonContext: { setupId, mode: 'flow' } });

async function startFeature(f, context = playlist) {
  const starting = f.feature.startPlaylist(context); await flush(); f.advance(3000); await flush();
  return starting;
}

test('capture-only stop as accepted start begins must not cancel gameplay or auto-send global End', async (t) => {
  let f, stopping = false, stopped;
  f = scheduledFixture(t, { holdTail: true, onChange(view) {
    if (view.state === 'recording' && !stopping) { stopping = true; stopped = f.feature.action('stop-camera'); }
  } });
  await f.feature.action('enable-camera');
  assert.equal(await startFeature(f), true); await stopped; await flush();
  assert.equal(f.starts, 1); assert.equal(f.quits, 0);
  assert.equal(f.calls.some((call) => call.url.endsWith('/end')), false);
  assert.equal(f.routes.includes('workout-feedback'), false);
});

test('combined setup-only stop still disposes/removes without inventing a video or ending gameplay', async (t) => {
  const f = scheduledFixture(t); await f.feature.action('enable-camera');
  await f.feature.action('stop-camera'); await flush();
  assert.equal(f.starts, 0); assert.equal(f.cameraEnded, true); assert.equal(f.borrowedCameraEnded, false);
  assert.equal(f.calls.filter((call) => call.method === 'DELETE').length, 1);
  assert.equal(f.calls.some((call) => call.url.endsWith('/finalize') || call.url.endsWith('/end')), false);
  assert.equal(f.quits, 0);
});

for (const cameraMode of ['play-front', 'front-only', 'side-only']) {
  test(`active ${cameraMode} local camera stop retains tail and device until later real End`, async (t) => {
    const f = scheduledFixture(t, { holdTail: true });
    if (cameraMode !== 'play-front') await f.feature.action('camera-role', cameraMode);
    await f.feature.action('enable-camera');
    if (cameraMode === 'play-front') await startFeature(f);
    else { f.advance(3000); await flush(); f.advance(0); await flush(); }
    assert.equal(f.starts, 1);
    f.advance(500);
    await f.feature.action(cameraMode === 'play-front' ? 'stop-camera' : 'end'); await flush();
    assert.equal(f.calls.some((call) => call.method === 'DELETE'), false, 'record-only stop must retain the registered device');
    assert.equal(f.calls.some((call) => call.url.endsWith('/end')), false);
    assert.equal(f.quits, 0); assert.equal(f.routes.includes('workout-feedback'), false);
    assert.equal(f.mediaState, 'inactive'); assert.equal(f.cameraEnded, true, 'only silent lease is released');
    assert.equal(f.borrowedCameraEnded, false, 'borrowed CV/session track stays live');
    assert.equal(f.feature.view().busy, false, 'local stop does not wait for global End');
    assert.equal(f.feature.view().cameraArmed, false, 'released lease must not be presented as armed');
    assert.equal(f.feature.view().cameraOnlyScreen, cameraMode !== 'play-front');
    if (cameraMode !== 'play-front') {
      const count = f.calls.length, routes = [...f.routes];
      for (const action of ['back','enable-camera','camera-role','feedback','delete','playback','same-setup','refresh','play','stop-camera','end']) {
        assert.equal(await f.feature.action(action, 'play-front'), false, `pending quiet save rejects stale ${action}`);
      }
      assert.equal(f.calls.length, count); assert.deepEqual(f.routes, routes);
    }
    assert.equal(f.calls.some((call) => call.url === 'https://storage.example.test/tail'), true);
    assert.equal(f.calls.some((call) => call.url.endsWith('/finalize')), false);
    const polls = f.calls.filter((call) => call.url.endsWith('/heartbeat')).length;
    f.advance(1000); await flush();
    assert.ok(f.calls.filter((call) => call.url.endsWith('/heartbeat')).length > polls);
    assert.equal(f.starts, 1);
    f.releaseTail(); await flush();
    assert.equal(f.calls.some((call) => call.url.endsWith('/finalize')), false, 'API requires actual later session End');
    if (cameraMode === 'play-front') await f.feature.endPlaylist({ reason: 'complete' });
    else { f.remoteEnd(); f.advance(1000); await flush(); await flush(); }
    const finals = f.calls.filter((call) => call.url.endsWith('/finalize'));
    assert.equal(finals.length, 1);
    assert.equal(finals[0].body.chunks.length, 1);
    assert.equal(finals[0].body.partial, true); assert.equal(finals[0].body.reason, 'early_end');
    assert.equal(finals[0].body.actualEndMs - finals[0].body.actualStartMs, 500);
    assert.equal(finals[0].body.elapsedMs, 500);
    assert.equal(f.feature.view().cameraOnlyScreen, false, 'saving complete releases the quiet page');
    assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, cameraMode === 'play-front' ? 1 : 0);
    assert.equal(f.calls.some((call) => call.method === 'DELETE'), false);
  });
}

for (const recovery of ['encoder failure','signout','app disposal']) {
  test(`pending camera-only quiet page releases on ${recovery}`, async (t) => {
    const f = scheduledFixture(t, { holdTail: true });
    await f.feature.action('camera-role', 'front-only'); await f.feature.action('enable-camera');
    f.advance(3000); await flush(); f.advance(0); await flush(); f.advance(500);
    await f.feature.action('end'); await flush();
    assert.equal(f.feature.view().cameraArmed, false); assert.equal(f.feature.view().cameraOnlyScreen, true);
    if (recovery === 'encoder failure') f.failEncoder();
    else if (recovery === 'signout') { f.auth.athlete = null; f.feature.accountChanged(); }
    else f.feature.dispose();
    await flush();
    assert.equal(f.feature.view().cameraOnlyScreen, false); assert.equal(f.feature.view().cameraArmed, false);
    assert.equal(f.borrowedCameraEnded, false);
    f.releaseTail(); await flush();
    assert.equal(f.calls.some((call) => call.url.endsWith('/finalize')), false);
    if (recovery !== 'app disposal') { await f.feature.action('back'); assert.equal(f.routes.at(-1), 'home'); }
  });
}

for (const ending of ['complete', 'early_end', 'camera_failure']) {
  test(`actual subscribed source-shaped hit reaches authenticated API end JSON on ${ending}`, async (t) => {
    const f = scheduledFixture(t); await f.feature.action('enable-camera'); await startFeature(f);
    const expectedClock = { hitStartLocalMs: 4000, scheduledStartMs: 1796324404000,
      offsetMs: 1796324400000, uncertaintyMs: 0 };
    const exposedClock = f.feature.view().startClock;
    assert.deepEqual(exposedClock, expectedClock, 'view exposes only the four frozen clock primitives');
    assert.notEqual(exposedClock, f.feature.view().startClock);
    for (const key of Object.keys(exposedClock)) exposedClock[key] = -1;
    assert.deepEqual(f.feature.view().startClock, expectedClock);
    const publish = (timestampMs, judgements) => f.feature.observeGameplay({
      schema: 'aerobeat/gameplay_coordinator_snapshot', version: 2, generation: 1,
      session: { schema: 'aerobeat/gameplay_session_snapshot', version: 2, sessionId: 'actual-gameplay',
        state: 'playing', purpose: 'play', timestampMs, timelinePositionMs: 90000 }, judgements });
    publish(4000, []); // Repeated playing state must still collect later judgements, not only pause changes.
    f.advance(500);
    const hit = Object.freeze({ schema: 'aerobeat/gameplay_judgement', version: 2, sessionPurpose: 'play',
      eventId: 'actual-scored-event', result: 'miss', shadow: false, tier: 'almost', evidenceTimestampMs: null,
      committedTimelinePositionMs: 90000, beatCenterTimestampMs: 90000 });
    publish(4500, [hit]); publish(4500, [hit]);
    f.advance(250);
    if (ending === 'camera_failure') { f.failEncoder(); await flush(); }
    assert.equal(await f.feature.endPlaylist({ partial: ending !== 'complete', reason: ending }), true);
    await flush();
    const ends = f.calls.filter((call) => call.url.endsWith('/end')); assert.equal(ends.length, 1);
    assert.equal(ends[0].method, 'POST');
    assert.equal(new Headers(ends[0].headers).get('authorization'), 'Bearer private-test-token');
    assert.deepEqual(ends[0].body, { requestId: ends[0].body.requestId, deviceId: 'camera-a',
      reason: ending, elapsedMs: 750, scoredHitTimesMs: [500] });
    assert.equal(ends[0].body.scoredHitTimesMs[0], 4500 - f.feature.view().startClock.hitStartLocalMs);
    assert.deepEqual(f.feature.view().startClock, expectedClock, 'mutating a view cannot move the End clock');
    assert.equal(Object.hasOwn(f.feature.view(), 'judgements'), false);
    assert.equal(JSON.stringify(f.feature.view()).includes('private-test-token'), false);
    assert.equal(Object.hasOwn(f.feature.view(), 'scoredHitTimesMs'), false);
    if (ending === 'camera_failure') assert.equal(f.calls.some((call) => call.url.endsWith('/finalize')), false);
  });
}

test('actual feature serializes native per-view pause epochs and wall scored commits without upload-drain inflation', async (t) => {
  const f = scheduledFixture(t, { holdTail: true }); await f.feature.action('enable-camera'); await startFeature(f);
  const publish = (timestampMs, judgements) => f.feature.observeGameplay({
    schema: 'aerobeat/gameplay_coordinator_snapshot', version: 2, generation: 1,
    session: { schema: 'aerobeat/gameplay_session_snapshot', version: 2, sessionId: 'actual-gameplay',
      state: 'playing', purpose: 'play', timestampMs, timelinePositionMs: 90000 }, judgements });
  publish(4000, []);
  f.advance(500); f.nativePause();
  f.advance(250); publish(4750, [Object.freeze({ schema: 'aerobeat/gameplay_judgement', version: 2,
    sessionPurpose: 'play', result: 'miss', shadow: false, tier: 'almost', evidenceTimestampMs: null })]);
  f.advance(250); f.nativeResume();
  f.advance(500); const ending = f.feature.endPlaylist({ partial: false, reason: 'complete' }); await flush();
  assert.equal(f.calls.some((call) => call.url.endsWith('/finalize')), false);
  f.advance(5000); await flush(); f.releaseTail(); assert.equal(await ending, true); await flush();
  const epoch = 1796324400000;
  const final = f.calls.find((call) => call.url.endsWith('/finalize')).body;
  assert.deepEqual(final.pauses, [{ startMs: epoch + 4500, endMs: epoch + 5000 }]);
  assert.equal(final.actualStartMs, epoch + 4000); assert.equal(final.actualEndMs, epoch + 5500);
  assert.equal(final.elapsedMs, 1500); assert.equal(Object.hasOwn(final, 'startedAtMs'), false);
  const ends = f.calls.filter((call) => call.url.endsWith('/end')); assert.equal(ends.length, 1);
  assert.equal(ends[0].body.elapsedMs, 1500); assert.deepEqual(ends[0].body.scoredHitTimesMs, [750]);
  assert.equal(Object.hasOwn(f.feature.view(), 'scoredHitTimesMs'), false);
});

for (const localCamera of [false, true]) {
  test(`59:30 recording cap leaves gameplay running and feedback waits for actual game end (camera=${localCamera})`, async (t) => {
    const f = scheduledFixture(t, { holdTail: true });
    if (localCamera) await f.feature.action('enable-camera');
    assert.equal(await startFeature(f), true);
    f.advance(3569999); await flush();
    assert.equal(f.calls.some((call) => call.url.endsWith('/end')), false);
    f.advance(1);
    if (localCamera) assert.equal(f.mediaState, 'inactive', 'native stop is immediate at approved deadline');
    await flush();
    assert.equal(f.quits, 0); assert.deepEqual(f.routes, []);
    assert.match(f.feature.view().status, /time limit.*workout can continue/u);
    const ends = f.calls.filter((call) => call.url.endsWith('/end')); assert.equal(ends.length, 1);
    assert.equal(ends[0].body.reason, 'early_end'); assert.equal(ends[0].body.elapsedMs, 3570000);
    if (localCamera) { f.releaseTail(); await flush(); }
    await f.feature.endPlaylist({ partial: false, reason: 'complete' }); await flush();
    assert.ok(f.routes.includes('workout-feedback'));
    assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, 1, 'actual game end cannot duplicate earlier cap end');
    assert.equal(f.quits, 0);
  });
}

test('first workout seeds a fresh setup even when no prior comparison context exists', async (t) => {
  const f = scheduledFixture(t);
  assert.equal(f.feature.view().sameSetup, false);
  assert.equal(f.feature.view().canCompareSetup, false);
  assert.equal(await startFeature(f), true);
  const context = f.calls.find((call) => call.url.endsWith('/start')).body.comparisonContext;
  assert.match(context.setupId, /^[0-9a-f-]{36}$/u);
  assert.equal(context.mode, 'webcam');
});

test('comparison defaults off and seeds a fresh opaque setup for each workout, even with history', async (t) => {
  const f = scheduledFixture(t);
  f.retained([previousWorkout()]); await f.feature.action('refresh');
  assert.equal(f.feature.view().sameSetup, false);
  assert.equal(f.feature.view().canCompareSetup, true);
  assert.equal(await startFeature(f, { ...playlist, mode: 'vr', comparisonContext: { setupId: 'caller-guessed', mode: 'vr' } }), true);
  const first = f.calls.find((call) => call.url.endsWith('/start')).body.comparisonContext;
  assert.match(first.setupId, /^[0-9a-f-]{36}$/u);
  assert.equal(first.mode, 'webcam');
  assert.notEqual(first.setupId, 'approved-project-front-fixture');
  await f.feature.endPlaylist(); await flush();
  assert.equal(await startFeature(f), true);
  const next = f.calls.filter((call) => call.url.endsWith('/start')).at(-1).body.comparisonContext;
  assert.notEqual(next.setupId, first.setupId);
});

test('explicit setup choice pins latest retained metadata across refresh and sends actual menu VR mode', async (t) => {
  const f = scheduledFixture(t);
  f.retained([previousWorkout('older', 'older-setup'), previousWorkout()]);
  await f.feature.action('refresh'); await f.feature.action('same-setup');
  assert.equal(f.feature.view().sameSetup, true);
  f.retained([previousWorkout(), previousWorkout('newer', 'different-setup')]);
  await f.feature.action('refresh');
  f.menuMode(true);
  assert.equal(await startFeature(f), true);
  const call = f.calls.find((entry) => entry.url.endsWith('/start'));
  assert.deepEqual(call.body.comparisonContext, { setupId: 'approved-project-front-fixture', mode: 'vr' });
  assert.equal(new Headers(call.headers).get('authorization'), 'Bearer private-test-token');
  await f.feature.endPlaylist(); await flush();
  assert.equal(f.feature.view().sameSetup, false);
});

test('unknown most recent workout cannot reuse older known setup and still starts with fresh metadata', async (t) => {
  const f = scheduledFixture(t);
  for (const comparisonContext of [null, { setupId: '', mode: 'webcam' }]) {
    f.retained([previousWorkout('older-known'), feedback({ id: 'latest-unknown', comparisonContext })]);
    await f.feature.action('refresh');
    assert.equal(f.feature.view().canCompareSetup, false);
    await f.feature.action('same-setup'); assert.equal(f.feature.view().sameSetup, false);
  }
  assert.equal(await startFeature(f), true);
  const context = f.calls.find((call) => call.url.endsWith('/start')).body.comparisonContext;
  assert.match(context.setupId, /^[0-9a-f-]{36}$/u);
  assert.notEqual(context.setupId, 'approved-project-front-fixture');
});

test('new latest unknown metadata clears an already chosen older setup without selecting another', async (t) => {
  const f = scheduledFixture(t);
  f.retained([previousWorkout()]); await f.feature.action('refresh'); await f.feature.action('same-setup');
  assert.equal(f.feature.view().sameSetup, true);
  f.retained([previousWorkout(), feedback({ id: 'new-latest', comparisonContext: null })]);
  await f.feature.action('refresh');
  assert.equal(f.feature.view().sameSetup, false);
  assert.equal(f.feature.view().canCompareSetup, false);
  assert.equal(await startFeature(f), true);
  assert.notEqual(f.calls.find((call) => call.url.endsWith('/start')).body.comparisonContext.setupId,
    'approved-project-front-fixture');
});

test('explicit same setup sends webcam from actual inactive XR menu, not prior or playlist mode', async (t) => {
  const f = scheduledFixture(t);
  f.retained([previousWorkout()]); await f.feature.action('refresh'); await f.feature.action('same-setup');
  f.menuMode(false);
  assert.equal(await startFeature(f, { ...playlist, mode: 'vr' }), true);
  assert.deepEqual(f.calls.find((call) => call.url.endsWith('/start')).body.comparisonContext,
    { setupId: 'approved-project-front-fixture', mode: 'webcam' });
});

test('comparison selection clears on role, previous-workout, removal, account and tier changes', async (t) => {
  const f = scheduledFixture(t);
  f.retained([previousWorkout()]); await f.feature.action('refresh');
  await f.feature.action('same-setup'); await f.feature.action('camera-role', 'side-only');
  assert.equal(f.feature.view().sameSetup, false);
  await f.feature.action('same-setup'); await f.feature.action('feedback', 'previous');
  assert.equal(f.feature.view().sameSetup, false);
  await f.feature.action('same-setup');
  f.retained([previousWorkout('newer', 'new-setup')]); await f.feature.action('refresh');
  assert.equal(f.feature.view().sameSetup, false, 'removed prior setup is not silently replaced');
  await f.feature.action('same-setup');
  f.auth.athlete = { athleteId: 'other' }; f.feature.accountChanged();
  assert.equal(f.feature.view().sameSetup, false); assert.equal(f.feature.view().canCompareSetup, false);
  f.retained([previousWorkout()]); await f.feature.action('refresh'); await f.feature.action('same-setup');
  f.tier('free'); f.feature.accountChanged();
  assert.equal(f.feature.view().sameSetup, false);
  await f.feature.action('same-setup'); assert.equal(f.feature.view().sameSetup, false);
});

test('missing or invalid prior metadata cannot opt in; busy refresh cannot toggle choice', async (t) => {
  const f = scheduledFixture(t);
  for (const comparisonContext of [null, {}, { setupId: '', mode: 'webcam' }, { setupId: 'known' }]) {
    f.retained([feedback({ comparisonContext })]); await f.feature.action('refresh');
    assert.equal(f.feature.view().canCompareSetup, false);
    await f.feature.action('same-setup'); assert.equal(f.feature.view().sameSetup, false);
  }
  f.retained([previousWorkout()]); await f.feature.action('refresh');
  const pending = f.feature.action('refresh');
  await f.feature.action('same-setup'); await pending;
  assert.equal(f.feature.view().sameSetup, false);
});

test('feature timer keeps saving camera lease alive until held tail finalizes, then stops heartbeat', async (t) => {
  const f = scheduledFixture(t, { holdTail: true });
  await f.feature.action('enable-camera');
  const starting = f.feature.startPlaylist(playlist); await flush();
  f.advance(3000); await flush(); assert.equal(await starting, true);
  const ending = f.feature.endPlaylist({ partial: true }); await flush();
  assert.equal(f.feature.view().state, 'uploading');
  const before = f.calls.filter((call) => call.url.endsWith('/heartbeat')).length;
  for (let i = 0; i < 3; i++) { f.advance(1000); await flush(); }
  const beats = f.calls.filter((call) => call.url.endsWith('/heartbeat')).slice(before);
  assert.equal(beats.length, 3);
  for (const beat of beats) { assert.equal(beat.body.ready, false); assert.equal(Object.hasOwn(beat.body, 'paused'), false); }
  assert.equal(f.calls.filter((call) => call.url.endsWith('/finalize')).length, 0);
  assert.equal(f.starts, 1);
  f.releaseTail(); await ending; await flush();
  assert.equal(f.calls.filter((call) => call.url.endsWith('/finalize')).length, 1);
  assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, 1);
  const count = f.calls.filter((call) => call.url.endsWith('/heartbeat')).length;
  for (let i = 0; i < 2; i++) { f.advance(1000); await flush(); }
  assert.equal(f.calls.filter((call) => call.url.endsWith('/heartbeat')).length, count);
  assert.equal(f.starts, 1);
});

test('frozen partial feedback exposes saved video but never claims ready analysis', () => {
  const result = projectWorkoutRecordingFeedback(feedback());
  assert.equal(result.state, 'partial');
  assert.equal(result.frontAvailable, true);
  assert.equal(result.sideAvailable, false);
  assert.equal(result.needsPolling, false);
  assert.match(result.status, /Form analysis is unavailable/);
  assert.match(result.status, /Front: saved/);
  assert.match(result.status, /Side: unavailable/);
  assert.deepEqual(result.observations, []);
  assert.equal(result.comparison, '');
});

// Binding budget DTO contract; synthetic source case until producer HTTP capture is pinned.
test('monthly compute pause is analysis-only, stops polling and retains saved video availability', () => {
  const nextMonthAtMs = Date.UTC(2027, 0, 1);
  for (const state of ['partial', 'uploading']) {
    const dto = positiveFeedback();
    dto.state = state;
    dto.views.push({ view: 'side', state: 'partial', offsetMs: null, alignment: 'independent_only' });
    dto.analysis = { ...dto.analysis, status: 'unavailable', reason: 'monthly_compute_budget', nextMonthAtMs,
      message: 'Analysis is paused this month.' };
    dto.comparisons = actualHttpComparisons();
    const result = projectWorkoutRecordingFeedback(dto);
    assert.equal(result.state, state);
    assert.notEqual(result.state, 'paused'); // Existing panel reserves this for live capture.
    assert.equal(result.needsPolling, false);
    assert.equal(result.frontAvailable, true);
    assert.equal(result.sideAvailable, true);
    assert.match(result.status, /Analysis is paused this month\./);
    assert.ok(result.status.includes(`Next budget reset: ${new Date(nextMonthAtMs).toLocaleString()}.`));
    assert.ok(!/queued|processing/iu.test(result.status));
    assert.deepEqual(result.observations, []);
    assert.equal(result.comparison, '');
  }
});

test('monthly pause does not invent reset dates or reinterpret ordinary unavailable/legacy responses', () => {
  for (const nextMonthAtMs of [undefined, null, '2027-01-01', NaN, Infinity, 1e20]) {
    const result = projectWorkoutRecordingFeedback(feedback({ analysis: { status: 'unavailable',
      reason: 'monthly_compute_budget', nextMonthAtMs, message: 'Analysis is paused this month.' } }));
    assert.match(result.status, /Analysis is paused this month\./);
    assert.ok(!/Next budget reset|Invalid Date/iu.test(result.status));
    assert.equal(result.needsPolling, false);
  }
  for (const analysis of [null, { status: 'unavailable' }, { status: 'unavailable', reason: 'other', message: 'Analysis is paused this month.' }]) {
    const result = projectWorkoutRecordingFeedback(feedback({ analysis }));
    assert.match(result.status, /analysis is unavailable/);
    assert.ok(!/paused|Next budget reset/iu.test(result.status));
  }
});

test('uploading/missing/partial view availability uses view and state, not legacy aliases', () => {
  for (const state of ['complete', 'partial', 'missing', 'uploading']) {
    const result = projectWorkoutRecordingFeedback(feedback({ views: [
      { view: 'front', state, offsetMs: null, alignment: 'independent_only' },
      { view: 'side', state: 'missing', offsetMs: null, alignment: 'unknown' }
    ] }));
    assert.equal(result.frontAvailable, state === 'complete' || state === 'partial');
    assert.equal(result.sideAvailable, false);
    assert.equal(result.needsPolling, state === 'uploading');
    assert.equal(result.state, state === 'uploading' ? 'uploading' : 'partial');
    assert.ok(!result.status.includes('synchronized'));
  }
  const legacy = projectWorkoutRecordingFeedback({ status: 'ready', views: [{ role: 'front', status: 'ready' }] });
  assert.equal(legacy.state, 'unavailable');
  assert.equal(legacy.frontAvailable, false);
});

test('top-level uploads continue polling even before any camera view is returned', () => {
  const result = projectWorkoutRecordingFeedback(feedback({ state: 'uploading', views: [] }));
  assert.equal(result.state, 'uploading');
  assert.equal(result.needsPolling, true);
  assert.match(result.status, /upload is not complete/);
  assert.equal(result.frontAvailable, false);
});

test('no fake observations, comparisons or worker processing claims from unknown fields', () => {
  for (const value of [null, {}, { state: 'ready', status: 'ready', observations: [{ text: 'Invented improvement' }], comparison: 'Improved 30%' },
    feedback({ analysis: { status: 'unavailable', observations: [{ text: 'Contradicts frozen unavailable DTO' }] } }),
    feedback({ analysis: { status: 'new_unknown_version', observations: [{ text: 'Unknown shape' }] }, comparisons: [{ text: 'Unknown measure' }] })]) {
    const result = projectWorkoutRecordingFeedback(value);
    assert.deepEqual(result.observations, []);
    assert.equal(result.comparison, '');
    assert.match(result.status, /analysis is unavailable/);
    assert.notEqual(result.state, 'ready');
    assert.notEqual(result.state, 'processing');
  }
});

// Contract-relevant fields captured from service5b5b629 positive-proof/http-feedback.json.
// Unused nested joint/metric detail is omitted; comparison-free cases clear comparisons.
const modelVersion = 'mediapipe-pose-task-sha256:59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
const pointer = 'Keep the relevant joints in view; compare only similar movements and camera setups.';
function positiveFeedback() {
  const observations = [
    { metric: 'lean', timestampSec: 0, intervalSec: [0, 13.6], estimate: 1.2043077228686594, unit: 'projected_degrees', confidence: 0.987575862718665 },
    { metric: 'guard', timestampSec: 0, intervalSec: [0, 13.6], estimate: 0.20588235294117646, unit: 'visible_sample_fraction', confidence: 0.964120444129495 },
    { metric: 'relativeHandActivity', timestampSec: 0.2, intervalSec: [0.2, 13.6], estimate: 0.37074752473197226, unit: 'torso_lengths_per_second', confidence: 0.9577177204783001 },
    { metric: 'armBalance', timestampSec: 0.2, intervalSec: [0.2, 13.6], estimate: 0.4975777463075691, unit: 'left_travel_fraction', confidence: 0.9577177204783001 }
  ];
  const view = { schemaVersion: 1, metricVersion: 'modest2d-v1', modelVersion, runtimeVersion: 'mediapipe:0.10.32;opencv:4.12.0', view: 'front', status: 'partial',
    observations, pointer, metrics: { hipDrop: { value: null, unit: 'baseline_torso_lengths', reason: 'standing_reference_required', coverage: 0, confidence: null } },
    sampling: { targetFps: 5, sampledFrames: 69, decodedFrames: 414, firstTimestampSec: 0, lastTimestampSec: 13.6,
      truncated: false, stopReason: null, multiplePeopleFramesExcluded: 0, elapsedSec: 1.6899475699901814 } };
  return { id: 'e9681c66-aafe-46b3-a685-8410fdbd01e0', sessionId: 'e9681c66-aafe-46b3-a685-8410fdbd01e0',
    state: 'partial', createdAt: '2026-12-03T20:00:16.800Z', durationSec: 13.8, cameraCount: 1,
    views: [{ view: 'front', state: 'complete', offsetMs: 0, alignment: 'approximate' }],
    analysis: { status: 'partial', reason: null, version: 'modest2d-v1',
      observations: observations.map((observation) => ({ ...observation, view: 'front' })), pointer, views: [view] }, comparisons: [], retryable: false };
}

function actualHttpComparisons() {
  return [{ comparable: true, view: 'front', metricVersion: 'modest2d-v1', modelVersion,
    deltas: {
      armBalance: { current: 0.4975777463075691, previous: 0.4975777463075691, delta: 0, unit: 'left_travel_fraction' },
      relativeHandActivity: { current: 0.37074752473197226, previous: 0.37074752473197226, delta: 0, unit: 'torso_lengths_per_second' },
      guard: { current: 0.20588235294117646, previous: 0.20588235294117646, delta: 0, unit: 'visible_sample_fraction' },
      lean: { current: 1.2043077228686594, previous: 1.2043077228686594, delta: 0, unit: 'projected_degrees' }
    }, previousRecordingId: '5c1f530d-ccef-4776-910e-548f76c8849a', contextSource: 'owner_selected' }];
}

test('actual partial GET DTO displays only measured values with pointer ahead of panel clipping', () => {
  const dto = positiveFeedback();
  const result = projectWorkoutRecordingFeedback(dto);
  assert.equal(result.state, 'partial');
  assert.equal(result.frontAvailable, true);
  assert.equal(result.needsPolling, false);
  assert.match(result.status, /Partial 2D estimates; not a form grade/);
  assert.equal(result.observations[0].text, pointer);
  assert.equal(result.observations.length, 5);
  assert.match(result.observations[1].text, /Projected torso lean: 1\.2° \(2D\)/);
  assert.match(result.observations[2].text, /Wrists near shoulders, visible samples: 20\.6%/);
  assert.match(result.observations[3].text, /0\.37 torso lengths\/s/);
  assert.match(result.observations[4].text, /Left share of hand travel, not a symmetry target: 49\.8%/);
  assert.ok(!result.observations.some((observation) => observation.metric === 'hipDrop'));
  assert.equal(Object.hasOwn(dto, 'limits'), false); // This actual GET capture has no limits field; never guess one.

  const drawn = [], live = new Map();
  const panel = createWorkoutRecordingPanel({ kit: { tokens: { palette: {}, soft: '#555' },
    draw: { T: (_g, text) => drawn.push(text), wrapLines: (_g, text) => [text] },
    add(definition) { const part = { ...definition, set(next) { Object.assign(this, next); } }; live.set(part.name, part); return part; },
    remove(part) { live.delete(part.name); } }, onAction: () => {} });
  panel.show({ ...result, screen: 'feedback' });
  live.get('recording-content').draw({}, 1120);
  assert.ok(drawn.includes(pointer));
  assert.ok(drawn.some((text) => text.includes('Projected torso lean')));
  assert.ok(drawn.some((text) => text.includes('Wrists near shoulders')));
  assert.ok(!drawn.some((text) => text.includes('Relative hand activity'))); // Existing three-line cap, not new UI.
  panel.dispose();
});

// Actual API6bcb3ce/CPU10d positive-proof/http-feedback-v2.json, approved13.8s person clip.
// Full DTO shape/numeric values retained; ONLY opaque recording/setup identities replaced.
// No private URL/signature/token appears in this capture. Limits are LOCAL128MiB/2048, not production.
// Baseline-only: scored-hit metadata unavailable,28 samples/414 decoded through EOF; NOT game-hit,
// pause/full-workout/browser/installed proof. Legacy v1 and synthetic protocol cases remain separate.
function actualV2HttpFeedback() {
  const observations = [
    { metric: 'lean', timestampSec: 0, intervalSec: [0, 13.5], estimate: 1.0874667473863893, unit: 'projected_degrees', confidence: 0.9893533417156765 },
    { metric: 'guard', timestampSec: 0, intervalSec: [0, 13.5], estimate: 0.21428571428571427, unit: 'visible_sample_fraction', confidence: 0.9677329318864005 },
    { metric: 'relativeHandActivity', timestampSec: 0.5, intervalSec: [0.5, 13.5], estimate: 0.3167518408013419, unit: 'torso_lengths_per_second', confidence: 0.958219284361059 },
    { metric: 'armBalance', timestampSec: 0.5, intervalSec: [0.5, 13.5], estimate: 0.49862688375097947, unit: 'left_travel_fraction', confidence: 0.958219284361059 }
  ];
  return { id: 'actual-v2-test-current', sessionId: 'actual-v2-test-current', recordingId: 'actual-v2-test-current',
    limits: { maxChunkBytes: 8388608, maxSessionBytes: 134217728, maxChunks: 2048, maxDurationMs: 3600000,
      heartbeatMs: 15000, uploadWindowMs: 86400000, startDelayMs: 3000, finalizationGraceMs: 600000 },
    state: 'partial', createdAt: '2026-12-03T20:00:16.800Z', durationSec: 13.8, cameraCount: 1,
    views: [{ view: 'front', state: 'complete', offsetMs: 0, alignment: 'approximate' }],
    analysis: { status: 'partial', reason: null, version: 'modest2d-v2',
      observations: observations.map((observation) => ({ ...observation, view: 'front' })), pointer,
      views: [{ schemaVersion: 1, metricVersion: 'modest2d-v2', modelVersion,
        runtimeVersion: 'mediapipe:0.10.32;opencv:4.12.0', view: 'front', mirrored: false, status: 'partial', reason: null,
        metrics: {
          armBalance: { value: 0.49862688375097947, unit: 'left_travel_fraction', reason: null, coverage: 0.7857142857142857, confidence: 0.958219284361059, sampleCount: 22, validDurationSec: 11 },
          relativeHandActivity: { value: 0.3167518408013419, unit: 'torso_lengths_per_second', reason: null, coverage: 0.7857142857142857, confidence: 0.958219284361059, sampleCount: 22, validDurationSec: 11 },
          guard: { value: 0.21428571428571427, unit: 'visible_sample_fraction', reason: null, coverage: 1, confidence: 0.9677329318864005, sampleCount: 28 },
          lean: { value: 1.0874667473863893, unit: 'projected_degrees', reason: null, coverage: 1, confidence: 0.9893533417156765, sampleCount: 28 },
          hipDrop: { value: null, unit: 'baseline_torso_lengths', reason: 'standing_reference_required', coverage: 0, confidence: null }
        },
        jointVisibility: {
          leftShoulder: { coverage: 1, confidence: 0.9947391663278852 }, rightShoulder: { coverage: 1, confidence: 0.9915335838283811 },
          leftElbow: { coverage: 1, confidence: 0.9947726832968848 }, rightElbow: { coverage: 1, confidence: 0.991850808262825 },
          leftWrist: { coverage: 1, confidence: 0.9792181359870094 }, rightWrist: { coverage: 1, confidence: 0.9690623389823096 },
          leftHip: { coverage: 1, confidence: 0.9972302147320339 }, rightHip: { coverage: 1, confidence: 0.9952453396150044 },
          leftKnee: { coverage: 0.4642857142857143, confidence: 0.7992829451194177 }, rightKnee: { coverage: 0.42857142857142855, confidence: 0.7459913045167923 },
          leftAnkle: { coverage: 0, confidence: null }, rightAnkle: { coverage: 0, confidence: null }
        },
        observations, pointer,
        limitations: ['Uncalibrated image-plane estimates; no metric 3D, power, medical assessment or correct-form grade.',
          'Arm balance describes visible travel, not equal movement opportunities or a symmetry goal.',
          'Guard means wrists near shoulders, not verified guard-return technique.',
          'Hip lowering requires caller-confirmed standing footage and a fixed camera.'],
        sampling: { policy: 'whole-workout-scored-hit-v2', baselineFps: 2, burstFps: 10, burstHalfWindowSec: 0.75,
          scoredHitEvents: 'unavailable', scoredHitCount: null, mergedBurstWindows: 0, maxSourceSeconds: 3600, maxSourceTargetFrames: 7201,
          sampledFrames: 28, decodedFrames: 414, firstTimestampSec: 0, lastTimestampSec: 13.5,
          firstDecodedTimestampSec: 0, lastDecodedTimestampSec: 13.767, sampledBaselineFrames: 28, sampledBurstFrames: 0,
          coalescedTargetFrames: 0, maxSampleGapSec: 0.5, reachedDecoderEnd: true, truncated: false, stopReason: null,
          multiplePeopleFramesExcluded: 0, maxSampleFrames: 36001, maxDecodedFrames: 1000000, maxWallSeconds: 7315,
          elapsedSec: 1.0564884470077232 }
      }] },
    comparisons: [{ comparable: true, view: 'front', metricVersion: 'modest2d-v2', modelVersion,
      deltas: {
        armBalance: { current: 0.49862688375097947, previous: 0.49862688375097947, delta: 0, unit: 'left_travel_fraction' },
        relativeHandActivity: { current: 0.3167518408013419, previous: 0.3167518408013419, delta: 0, unit: 'torso_lengths_per_second' },
        guard: { current: 0.21428571428571427, previous: 0.21428571428571427, delta: 0, unit: 'visible_sample_fraction' },
        lean: { current: 1.0874667473863893, previous: 1.0874667473863893, delta: 0, unit: 'projected_degrees' }
      }, previousRecordingId: 'actual-v2-test-previous', contextSource: 'owner_selected' }],
    comparisonContext: { setupId: 'actual-v2-test-setup', mode: 'flow' }, retryable: false };
}

test('actual v2 person HTTP body projects exact baseline measurements, pointer and confidence', () => {
  const dto = actualV2HttpFeedback(), result = projectWorkoutRecordingFeedback(dto);
  assert.equal(dto.analysis.version, 'modest2d-v2');
  assert.equal(dto.analysis.views[0].metricVersion, 'modest2d-v2');
  assert.equal(dto.analysis.views[0].modelVersion, modelVersion);
  assert.equal(dto.analysis.views[0].sampling.scoredHitEvents, 'unavailable');
  assert.equal(dto.analysis.views[0].sampling.reachedDecoderEnd, true);
  assert.equal(dto.analysis.views[0].sampling.sampledFrames, 28);
  assert.equal(dto.analysis.views[0].sampling.decodedFrames, 414);
  assert.equal(result.state, 'partial');
  assert.equal(result.frontAvailable, true);
  assert.equal(result.sideAvailable, false);
  assert.equal(result.needsPolling, false);
  assert.match(result.status, /Video saved\. Partial 2D estimates; not a form grade\./);
  assert.equal(result.observations[0].text, pointer);
  assert.equal(result.observations.length, 5);
  const text = [
    'Front · Projected torso lean: 1.1° (2D); 0.0–13.5s; confidence 99%.',
    'Front · Wrists near shoulders, visible samples: 21.4%; 0.0–13.5s; confidence 97%.',
    'Front · Relative hand activity: 0.32 torso lengths/s; 0.5–13.5s; confidence 96%.',
    'Front · Left share of hand travel, not a symmetry target: 49.9%; 0.5–13.5s; confidence 96%.'
  ];
  result.observations.slice(1).forEach(({ text: actualText, ...measurement }, index) => {
    assert.deepEqual(measurement, dto.analysis.observations[index]); // Real doubles/units/timing/confidence survive unchanged.
    assert.equal(actualText, text[index]);
  });
  assert.ok(!result.observations.some((observation) => observation.metric === 'hipDrop'));
});

test('actual v2 same-context HTTP comparisons map all real zero changes without v1 comparison', () => {
  const dto = actualV2HttpFeedback(), entry = dto.comparisons[0];
  const expected = {
    armBalance: 'Front · Left share of hand travel, not a symmetry target: no change (previous 49.9%, current 49.9%).',
    relativeHandActivity: 'Front · Relative hand activity: no change (previous 0.32 torso lengths/s, current 0.32 torso lengths/s).',
    guard: 'Front · Wrists near shoulders, visible samples: no change (previous 21.4%, current 21.4%).',
    lean: 'Front · Projected torso lean: no change (previous 1.1° (2D), current 1.1° (2D)).'
  };
  assert.equal(projectWorkoutRecordingFeedback(dto).comparison, expected.armBalance);
  for (const [metric, actualDelta] of Object.entries(entry.deltas)) {
    const result = projectWorkoutRecordingFeedback({ ...dto, comparisons: [{ ...entry, deltas: { [metric]: actualDelta } }] });
    assert.equal(result.comparison, expected[metric]);
  }
  // Negative protocol variant only: changing the actual comparison version must suppress it.
  assert.equal(projectWorkoutRecordingFeedback({ ...dto, comparisons: [{ ...entry, metricVersion: 'modest2d-v1' }] }).comparison, '');
});

// Synthetic v2 source-contract regression: v1 captured values below are reused ONLY
// to check the approved same four names/units/model shape, not presented as v2 CPU/HTTP proof.
test('explicit v1 and v2 both retain measurements, pointer and confidence without new units', () => {
  const expected = projectWorkoutRecordingFeedback(positiveFeedback());
  for (const version of ['modest2d-v1', 'modest2d-v2']) {
    const dto = positiveFeedback();
    dto.analysis.version = version;
    dto.analysis.views[0].metricVersion = version;
    const result = projectWorkoutRecordingFeedback(dto);
    assert.deepEqual(result.observations, expected.observations);
    assert.equal(result.observations[0].text, pointer);
    assert.equal(result.observations[1].confidence, 0.987575862718665);
    assert.match(result.observations[1].text, /confidence 99%/);
    assert.equal(result.frontAvailable, true);
    assert.equal(result.needsPolling, false);
    // No new guard-return units or unknown metrics become estimates under v2.
    dto.analysis.observations = [{ ...dto.analysis.observations[1], unit: 'milliseconds' },
      { ...dto.analysis.observations[0], metric: 'guardReturn' }];
    dto.analysis.pointer = null;
    assert.deepEqual(projectWorkoutRecordingFeedback(dto).observations, []);
  }
});

test('analysis and view versions must match explicitly; v1/v2 and unknown versions never mix', () => {
  for (const [version, metricVersion] of [['modest2d-v1', 'modest2d-v2'], ['modest2d-v2', 'modest2d-v1'],
    ['modest2d-v3', 'modest2d-v3'], ['modest2d-v2', 'modest2d-v3']]) {
    const dto = positiveFeedback();
    dto.analysis.version = version;
    dto.analysis.views[0].metricVersion = metricVersion;
    dto.comparisons = actualHttpComparisons().map((entry) => ({ ...entry, metricVersion }));
    const result = projectWorkoutRecordingFeedback(dto);
    assert.deepEqual(result.observations, []);
    assert.equal(result.comparison, '');
    assert.match(result.status, /analysis is unavailable/);
    assert.equal(result.frontAvailable, true); // Version suppression never hides saved footage.
  }
});

test('v1/v2 comparison requires the current version, model and camera view together', () => {
  for (const version of ['modest2d-v1', 'modest2d-v2']) {
    const dto = positiveFeedback();
    dto.analysis.version = version;
    dto.analysis.views[0].metricVersion = version;
    const entry = { ...actualHttpComparisons()[0], metricVersion: version };
    assert.match(projectWorkoutRecordingFeedback({ ...dto, comparisons: [entry] }).comparison, /no change/);
    for (const update of [{ metricVersion: version === 'modest2d-v1' ? 'modest2d-v2' : 'modest2d-v1' },
      { modelVersion: 'different-model' }, { view: 'side' }]) {
      assert.equal(projectWorkoutRecordingFeedback({ ...dto, comparisons: [{ ...entry, ...update }] }).comparison, '');
    }
  }
});

test('bad or unsupported observations never turn into estimates or invented text', () => {
  const dto = positiveFeedback(), valid = dto.analysis.observations[0];
  for (const change of [
    { estimate: null }, { estimate: NaN }, { estimate: Infinity }, { estimate: '1.2' },
    { confidence: null }, { confidence: -0.1 }, { confidence: 1.01 }, { confidence: Infinity },
    { metric: 'hipDrop' }, { metric: 'constructor', unit: undefined }, { unit: 'degrees' },
    { timestampSec: null }, { intervalSec: [2, 1] }, { intervalSec: [0, NaN] }, { view: 'unknown' }
  ]) {
    const analysis = { ...dto.analysis, observations: [{ ...valid, ...change }], pointer: null };
    assert.deepEqual(projectWorkoutRecordingFeedback({ ...dto, analysis }).observations, []);
  }
  for (const update of [{ version: 'modest3d-v2' }, { views: [] }, { status: 'unavailable' }]) {
    const result = projectWorkoutRecordingFeedback({ ...dto, analysis: { ...dto.analysis, ...update } });
    assert.deepEqual(result.observations, []);
    assert.match(result.status, /analysis is unavailable/);
  }
  assert.deepEqual(projectWorkoutRecordingFeedback({ ...dto, analysis: null }).observations, []);
});

test('only actual queued or processing analysis requests continued polling', () => {
  for (const status of ['queued', 'processing']) {
    const result = projectWorkoutRecordingFeedback(feedback({ analysis: { status, observations: [], pointer: null } }));
    assert.equal(result.state, 'processing');
    assert.equal(result.needsPolling, true);
    assert.match(result.status, /analysis is processing/);
    assert.deepEqual(result.observations, []);
  }
});

test('a second processing view does not hide actual partial measurements from the first', () => {
  const dto = positiveFeedback();
  dto.analysis.status = 'processing';
  dto.analysis.views.push({ view: 'side', status: 'processing', observations: [], pointer: null });
  const result = projectWorkoutRecordingFeedback(dto);
  assert.equal(result.needsPolling, true);
  assert.equal(result.observations.length, 5);
  assert.equal(result.observations[0].text, pointer);
});

test('owner-selected same-model comparison shows zero or scalar change, never improvement', () => {
  const dto = positiveFeedback();
  // Actual GET comparisons include all four zero changes and explicit owner context.
  const entry = actualHttpComparisons()[0];
  assert.match(projectWorkoutRecordingFeedback({ ...dto, comparisons: [entry] }).comparison, /no change/);
  const changed = { ...entry, deltas: { lean: { current: 2.2043077228686594, previous: 1.2043077228686594, delta: 1, unit: 'projected_degrees' } } };
  assert.match(projectWorkoutRecordingFeedback({ ...dto, comparisons: [changed] }).comparison, /change \+1\.00 projected_degrees/);
  assert.ok(!/better|improv|correct|goal/iu.test(projectWorkoutRecordingFeedback({ ...dto, comparisons: [changed] }).comparison));
  assert.equal(projectWorkoutRecordingFeedback(dto).comparison, '');
  for (const update of [ { contextSource: null }, { previousRecordingId: '' }, { comparable: false },
    { view: 'side' }, { metricVersion: 'other' }, { modelVersion: 'different' },
    { deltas: { lean: { current: null, previous: 1, delta: 0, unit: 'projected_degrees' } } },
    { deltas: { lean: { current: 1, previous: 1, delta: Infinity, unit: 'projected_degrees' } } }
  ]) assert.equal(projectWorkoutRecordingFeedback({ ...dto, comparisons: [{ ...entry, ...update }] }).comparison, '');
});

test('captured positive HTTP contract reaches feedback and ISO library label through existing authenticated API', async (t) => {
  const dto = { ...positiveFeedback(), comparisons: actualHttpComparisons() }, calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    const value = url.endsWith('/v1/workout-recordings/') ? { limit: 3, slots: [dto], reservation: null } : dto;
    return new Response(JSON.stringify(value), { status: 200 });
  });
  const feature = createWorkoutRecordingFeature({ auth: { athlete: { athleteId: 'athlete-a' }, getToken: () => 'private-test-token' },
    getTier: () => 'paid', getMenu: () => null, navigate: () => {}, playPlaylist: () => {}, quitPlaylist: () => {}, apiBase: 'https://api.example.test' });
  t.after(() => feature.dispose());
  await feature.action('refresh');
  assert.equal(feature.view().slots[0].id, dto.id);
  assert.equal(feature.view().slots[0].label, `Workout · ${new Date('2026-12-03T20:00:16.800Z').toLocaleString()}`);
  await feature.action('feedback', dto.id);
  const result = feature.view();
  assert.equal(result.recordingId, dto.id);
  assert.equal(result.state, 'partial');
  assert.equal(result.observations[0].text, pointer);
  assert.equal(result.observations.length, 5);
  assert.match(result.observations[2].text, /20\.6%/);
  assert.match(result.comparison, /no change \(previous 49\.8%, current 49\.8%\)/);
  assert.equal(result.frontAvailable, true);
  assert.equal(result.sideAvailable, false);
  assert.equal(calls.length, 2);
  assert.ok(calls.every((call) => call.init.method === 'GET' && call.init.headers.authorization === 'Bearer private-test-token'));
});

test('current producer ISO createdAt labels retained workout without reordering or context inference', () => {
  const dto = positiveFeedback();
  const result = projectWorkoutRecordingSlots({ slots: [dto], reservation: null });
  assert.equal(result.slots[0].label, `Workout · ${new Date(dto.createdAt).toLocaleString()}`);
  assert.equal(result.replacesLabel, '');
  assert.equal(projectWorkoutRecordingFeedback(dto).comparison, '');
});

test('retained list uses createdAt epoch time and server retention order for replacement', () => {
  const first = feedback({ id: 'oldest-commit', createdAt: 1796324400000 });
  const second = feedback({ id: 'second', createdAt: 1796324300000 }); // Deliberately older creation, later commit.
  const third = feedback({ id: 'third', createdAt: 1796324500000, label: 'Not a server field' });
  const result = projectWorkoutRecordingSlots({ limit: 3, slots: [first, second, third], reservation: null, limits: {} });
  assert.deepEqual(result.slots.map((slot) => slot.id), ['oldest-commit', 'second', 'third']);
  assert.equal(result.slots[0].label, `Workout · ${new Date(first.createdAt).toLocaleString()}`);
  assert.equal(result.replacesLabel, result.slots[0].label);
  assert.ok(!result.slots[2].label.includes('Not a server field'));
  const reserved = projectWorkoutRecordingSlots({ slots: [first, second, third], reservation: { replacesId: 'second' } });
  assert.equal(reserved.replacesLabel, reserved.slots[1].label);
});

test('list has at most three retained slots, no browsable reservation, honest missing timestamps', () => {
  const result = projectWorkoutRecordingSlots({ slots: [{ id: 'a' }, { id: 'b', createdAt: '2026-12-03' }], reservation: { sessionId: 'active' } });
  assert.equal(result.slots.length, 2);
  assert.equal(result.slots[0].label, 'Workout · time unavailable');
  assert.equal(result.slots[1].label, 'Workout · time unavailable');
  assert.equal(result.replacesLabel, '');
  assert.equal(projectWorkoutRecordingSlots({ slots: Array.from({ length: 4 }, (_, i) => feedback({ id: `${i}` })) }).slots.length, 3);
  assert.deepEqual(projectWorkoutRecordingSlots(null), { slots: [], replacesLabel: '' });
});

test('feature consumes frozen list/feedback JSON through its existing authenticated API boundary', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, init });
    const value = url.endsWith('/v1/workout-recordings/')
      ? { limit: 3, slots: [feedback()], reservation: null, limits: {} }
      : feedback({ views: [{ view: 'side', state: 'partial', offsetMs: null, alignment: 'independent_only' }] });
    return new Response(JSON.stringify(value), { status: 200 });
  });
  const auth = { athlete: { athleteId: 'athlete-a' }, getToken: () => 'private-test-token' };
  const feature = createWorkoutRecordingFeature({ auth, getTier: () => 'paid', getMenu: () => null,
    navigate: () => {}, playPlaylist: () => {}, quitPlaylist: () => {}, apiBase: 'https://api.example.test' });
  t.after(() => feature.dispose());
  await feature.action('refresh');
  assert.equal(feature.view().slots[0].id, 'session-a');
  await feature.action('feedback', 'session-a');
  const result = feature.view();
  assert.equal(result.recordingId, 'session-a');
  assert.equal(result.state, 'partial');
  assert.equal(result.frontAvailable, false);
  assert.equal(result.sideAvailable, true);
  assert.deepEqual(result.observations, []);
  assert.equal(result.comparison, '');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, 'https://api.example.test/v1/workout-recordings/session-a');
  assert.equal(calls[1].init.headers.authorization, 'Bearer private-test-token');
  auth.athlete = null;
  feature.accountChanged();
  assert.deepEqual(feature.view().slots, []);
  assert.equal(feature.view().replacesLabel, '');
  assert.equal(feature.view().sideAvailable, false);
});

test('accepted scheduled start ends paired setup once if local camera fails before play', async (t) => {
  const f = scheduledFixture(t);
  await f.feature.action('enable-camera');
  const starting = f.feature.startPlaylist(playlist);
  await flush();
  assert.equal(f.calls.filter((call) => call.url.endsWith('/start')).length, 1);
  assert.equal(f.feature.view().errorCode, null);
  f.failCamera(); await flush();
  assert.equal(f.feature.view().state, 'failed');
  assert.equal(f.feature.view().errorCode, 'device_lost', 'existing fixed failure code remains available to native diagnostics');
  f.advance(3000);
  assert.equal(await starting, false);
  assert.deepEqual(f.calls.filter((call) => call.url.endsWith('/end')).map((call) => call.body), [
    { requestId: f.calls.find((call) => call.url.endsWith('/end')).body.requestId, deviceId: 'camera-a', reason: 'camera_failure', elapsedMs: 0 }
  ]);
  assert.equal(f.starts, 0);
  assert.equal(f.quits, 0);
  assert.deepEqual(f.routes, []); // No saving/feedback navigation recursion.
  assert.ok(!f.calls.some((call) => /\/(finalize|chunks)$/u.test(call.url)));
});

test('ordinary ineligibility and rejected server start never issue paired-camera end', async (t) => {
  const f = scheduledFixture(t, { rejectStart: true });
  assert.equal(await f.feature.startPlaylist({ ...playlist, fullPlaylist: false }), false);
  assert.equal(f.calls.length, 0);
  await f.feature.action('enable-camera');
  assert.equal(await f.feature.startPlaylist(playlist), false);
  assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, 0);
  assert.equal(f.quits, 0);
});

test('ordinary feature end reaches winning controller after real encoder failure without false finalize', async (t) => {
  const f = scheduledFixture(t);
  await f.feature.action('enable-camera');
  const starting = f.feature.startPlaylist(playlist); await flush(); f.advance(3000);
  assert.equal(await starting, true);
  f.failEncoder(); await flush();
  assert.equal(f.feature.view().state, 'failed');
  assert.equal(await f.feature.endPlaylist({ partial: true }), true);
  await f.feature.endPlaylist(); await flush();
  const ends = f.calls.filter((call) => call.url.endsWith('/end'));
  assert.equal(ends.length, 1);
  assert.equal(ends[0].body.deviceId, 'camera-a');
  assert.equal(ends[0].body.reason, 'camera_failure');
  assert.equal(f.calls.some((call) => call.url.endsWith('/finalize')), false);
  // Server feedback may describe another valid view; it must not revive local capture.
  assert.notEqual(f.feature.view().state, 'recording');
  assert.equal(f.starts, 1);
});

test('ordinary failed feature end cannot use a changed account', async (t) => {
  const f = scheduledFixture(t);
  await f.feature.action('enable-camera');
  const starting = f.feature.startPlaylist(playlist); await flush(); f.advance(3000);
  assert.equal(await starting, true);
  f.failEncoder(); await flush();
  f.auth.athlete = { athleteId: 'other-athlete' };
  await f.feature.endPlaylist({ partial: true });
  assert.equal(f.calls.some((call) => call.url.endsWith('/end') || call.url.endsWith('/finalize')), false);
});

test('successful accepted schedule can still proceed without end', async (t) => {
  const f = scheduledFixture(t);
  await f.feature.action('enable-camera');
  const starting = f.feature.startPlaylist(playlist);
  await flush();
  f.advance(3000);
  assert.equal(await starting, true);
  assert.equal(f.starts, 1);
  assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, 0);
});

test('account switch or disposal during accepted schedule cannot send end with stale identity', async (t) => {
  const f = scheduledFixture(t);
  await f.feature.action('enable-camera');
  const starting = f.feature.startPlaylist(playlist);
  await flush();
  f.auth.athlete = { athleteId: 'other-athlete' };
  f.feature.accountChanged();
  f.feature.dispose();
  f.advance(3000);
  assert.equal(await starting, false);
  assert.equal(f.calls.filter((call) => call.url.endsWith('/end')).length, 0);
  assert.equal(f.starts, 0);
  assert.equal(f.quits, 0);
});
