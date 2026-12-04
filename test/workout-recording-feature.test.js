// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkoutRecordingFeature, projectWorkoutRecordingFeedback, projectWorkoutRecordingSlots } from '../src/integration/workout-recording.js';

const playlist = { purpose: 'play', fullPlaylist: true, playlistId: 'workout', queue: ['song-a', 'song-b'] };
const flush = () => new Promise((resolve) => setImmediate(resolve));

// Real feature/controller/recorder with browser primitives replaced only at globals.
function scheduledFixture(t, { rejectStart = false, holdTail = false } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let clock = 1000, cameraTrack, starts = 0, quits = 0, ended = false, releaseTail;
  const tail = new Promise((resolve) => { releaseTail = resolve; });
  const epoch = 1796324400000, calls = [], routes = [];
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
    constructor() { super(); this.state = 'inactive'; }
    start() { this.state = 'recording'; starts++; }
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
    calls.push({ url, method: init.method, body });
    let value;
    if (url.endsWith('/sessions')) value = command();
    else if (url.endsWith('/devices')) value = command({ deviceId: 'camera-a', version: 2 });
    else if (url.endsWith('/start')) {
      if (rejectStart) return new Response(JSON.stringify({ code: 'not_ready' }), { status: 409 });
      value = command({ state: 'scheduled', version: 3, startAtMs: epoch + clock + 3000 });
    } else if (url.endsWith('/heartbeat')) {
      if (ended) assert.equal(Object.hasOwn(body, 'paused'), false);
      value = command({ state: ended ? 'ended' : 'scheduled', version: ended ? 4 : 3, startAtMs: epoch + 4000 });
    } else if (url.endsWith('/end')) { ended = true; value = command({ state: 'ended', version: 4, reason: 'camera_failure' }); }
    else if (url.endsWith('/chunks')) value = { uploadUrl: 'https://storage.example.test/tail', objectRef: 'tail-part' };
    else if (url.endsWith('/finalize')) value = {};
    else if (url.endsWith('/v1/workout-recordings')) value = { slots: [] };
    else if (url.endsWith('/session-a')) value = feedback();
    else throw new Error('Unexpected request');
    return new Response(JSON.stringify(value), { status: 200 });
  });
  const auth = { athlete: { athleteId: 'athlete-a' }, getToken: () => 'private-test-token' };
  const feature = createWorkoutRecordingFeature({ auth, getTier: () => 'paid', getMenu: () => null,
    getCameraStream: () => new Stream([new Track()]), navigate: (route) => routes.push(route),
    playPlaylist: () => {}, quitPlaylist: () => { quits++; }, apiBase: 'https://api.example.test' });
  t.after(() => feature.dispose());
  return { feature, calls, routes, auth, releaseTail: () => releaseTail(), get starts() { return starts; }, get quits() { return quits; },
    failCamera() { cameraTrack.readyState = 'ended'; cameraTrack.dispatchEvent(new Event('ended')); },
    advance(ms) { clock += ms; t.mock.timers.tick(ms); } };
}

// Frozen server builder: no pose worker, no nonempty observation/comparison DTO.
const feedback = (extra = {}) => ({ id: 'session-a', sessionId: 'session-a', state: 'partial',
  createdAt: 1796324400000, durationSec: 60, cameraCount: 1,
  views: [{ view: 'front', state: 'complete', offsetMs: 0, alignment: 'approximate' }],
  analysis: { status: 'unavailable', reason: 'analysis_worker_not_configured', version: null, observations: [], pointer: null },
  comparisons: [], retryable: false, ...extra });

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
  f.failCamera(); await flush();
  assert.equal(f.feature.view().state, 'failed');
  f.advance(3000);
  assert.equal(await starting, false);
  assert.deepEqual(f.calls.filter((call) => call.url.endsWith('/end')).map((call) => call.body), [
    { requestId: f.calls.find((call) => call.url.endsWith('/end')).body.requestId, deviceId: 'camera-a', reason: 'camera_failure' }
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
