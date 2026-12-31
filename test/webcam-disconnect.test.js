import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const methods = source.slice(source.indexOf('  isWebcamDisconnected() {'), source.indexOf('  async pause(reason ='));
function setup() {
  const track = { readyState: 'live', muted: false }, video = { currentTime: 1, readyState: 4, paused: false };
  const session = { state: 'playing', purpose: 'play' }, lease = { ownerInstanceId: 1, generation: 1 };
  const f = { time: 0, track, video, session, lease, requests: 0, permission: 'granted', pauses: 0 };
  const navigator = { permissions: { query: async () => ({ state: f.permission }) }, mediaDevices: { enumerateDevices: async () => [{ kind: 'videoinput' }] } };
  const Native = vm.runInNewContext(`(class { ${methods} })`, { navigator, document: {}, performance: { now: () => f.time }, aeroGameMediaLeaseCoordinator: { snapshot: () => lease }, createLiveCameraSourceDescriptor: () => ({}) });
  const stream = { getVideoTracks: () => [f.track] };
  const cv = { running: true, stop: async () => { cv.running = false; } };
  const game = Object.assign(new Native(), { instanceId: 1, sessionGeneration: 1, activeAbort: {}, hostedFlat: {}, sessionInputKind: 'camera', activeSessionAction: 'start', sessionStartRequested: true,
    graph: { gameplay: { getSnapshot: () => ({ session }) }, cv, video: { getRetainedCameraStream: () => stream, play: async () => {}, requestCamera: async () => { f.requests++; if (f.reject) return { status: 'blocked' }; f.track = { readyState: 'live' }; return { status: 'granted', stream }; } } },
    pause: async reason => { f.pauses++; session.pauseReason = reason; session.state = 'paused_manual'; await cv.stop(); },
    videoElement: () => video, attachRetainedCamera() {}, startCv: async () => { cv.running = true; }
  });
  f.game = game; f.tick = () => game.isWebcamDisconnected(); f.flush = () => new Promise(resolve => setImmediate(resolve));
  return f;
}
test('missing poses and a short mute never interrupt; sustained mute waits for fresh video', async () => {
  const f = setup(); f.session.state = 'paused_tracking'; assert.equal(f.tick(), false);
  f.track.muted = true; assert.equal(f.tick(), false); f.time = 1200; assert.equal(f.tick(), false);
  f.track.muted = false; assert.equal(f.tick(), false); f.track.muted = true; f.tick(); f.time = 2800;
  assert.equal(f.tick(), true); await f.flush(); assert.equal(f.session.pauseReason, 'webcam_disconnected');
  f.track.muted = false; assert.equal(f.tick(), true); await f.flush(); assert.equal(f.tick(), true);
  f.video.currentTime++; assert.equal(f.tick(), false); assert.equal(f.pauses, 1); assert.equal(f.requests, 0); assert.equal(f.session.state, 'paused_manual');
});
test('ended camera rebinds once without replacing manual pause', async () => {
  const f = setup(); f.session.state = 'paused_manual'; f.track.readyState = 'ended'; assert.equal(f.tick(), true); await f.flush();
  f.tick(); await f.flush(); assert.equal(f.requests, 1); assert.equal(f.pauses, 0); assert.equal(f.tick(), true); f.video.currentTime++; assert.equal(f.tick(), false);
});
for (const mode of ['revoked', 'denied', 'exit', 'lease']) test(`camera recovery respects ${mode}`, async () => {
  const f = setup(); f.track.readyState = 'ended'; f.tick(); await f.flush();
  if (mode === 'revoked') f.permission = 'denied'; if (mode === 'denied') f.reject = true;
  f.tick(); if (mode === 'exit') f.game.hostedPlayEnding = true; if (mode === 'lease') f.lease.ownerInstanceId = f.lease.generation = 2;
  await f.flush(); f.time += 3000; f.tick(); await f.flush(); assert.equal(f.requests, mode === 'denied' ? 1 : 0); assert.equal(f.game.graph.cv.running, false);
});
