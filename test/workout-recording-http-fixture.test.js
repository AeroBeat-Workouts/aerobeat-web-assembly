// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request as httpRequest } from 'node:http';
import { forwardWorkoutRecordingRequest, successfulWorkoutDeviceEvents, workoutRecordingFeedbackFixture } from '../scripts/workout-recording-http-fixture.mjs';
import { projectWorkoutRecordingFeedback } from '../src/integration/workout-recording.js';

test('legacy HTTP fixture stays uploading until final drain, then reports actual analysis processing without invented tips', () => {
  const uploading = workoutRecordingFeedbackFixture(false);
  assert.equal(projectWorkoutRecordingFeedback(uploading).state, 'uploading');
  assert.equal(projectWorkoutRecordingFeedback(uploading).frontAvailable, false);
  const finalized = workoutRecordingFeedbackFixture(true);
  assert.equal(finalized.state, 'partial');
  assert.equal(finalized.views[0].state, 'complete');
  assert.equal(finalized.analysis.status, 'processing');
  assert.equal(Object.hasOwn(finalized, 'status'), false);
  const projected = projectWorkoutRecordingFeedback(finalized);
  assert.equal(projected.state, 'processing');
  assert.equal(projected.frontAvailable, true);
  assert.equal(projected.needsPolling, true);
  assert.deepEqual(projected.observations, []);
});

test('obsolete fixture DTO explains the observed failure and is not accepted as processing', () => {
  const stale = { id: 'qa-workout', status: 'processing', observations: [], views: [] };
  assert.notEqual(projectWorkoutRecordingFeedback(stale).state, 'processing');
});

test('paired summary selects real device API records from the mixed native event collection', () => {
  const front = { type: 'api', path: '/v1/workout-recordings/sessions/s/devices', status: 200, participant: 'front', kind: 'camera', role: 'front', deviceId: 'f' };
  const side = { ...front, participant: 'side', role: 'side', deviceId: 's' };
  const player = { ...front, participant: 'player', kind: 'player', role: 'player', deviceId: 'p' };
  const events = [front, { type: 'put', status: 204, bytes: 100 }, side,
    { type: 'analysis-admission', accepted: false }, player];
  const registrations = successfulWorkoutDeviceEvents(events);
  assert.deepEqual(registrations, [front, side, player]);
  assert.equal(registrations[0], front); // Preserve the actual participant/kind/account fields.
  assert.throws(() => events.filter((event) => event.path.endsWith('/devices')), TypeError);
});

test('paired registration selection excludes failed, unrelated and malformed records without inventing devices', () => {
  assert.deepEqual(successfulWorkoutDeviceEvents([
    { type: 'api', path: '/v1/workout-recordings/sessions/s/devices', status: 409 },
    { type: 'api', path: '/v1/workout-recordings/sessions', status: 200 },
    { type: 'api', status: 200 }, { type: 'put', status: 204 },
    { type: 'finalize', status: 200 }, { type: 'analysis-admission' },
  ]), []);
});

function nativeRoute({ method = 'POST', path = '/v1/workout-recordings/sessions/s/devices/d/heartbeat', fetch, abort } = {}) {
  const fulfilled = [], aborted = [], options = [];
  const response = { headers: () => ({ 'content-type': 'application/json' }) };
  return { fulfilled, aborted, options, response,
    request: () => ({ method: () => method, url: () => 'https://api.aerobeat-workouts.com' + path,
      allHeaders: async () => ({ authorization: 'Bearer test-only-fixture' }) }),
    fetch: async (value) => { options.push(value); return fetch ? fetch(value) : response; },
    fulfill: async (value) => { fulfilled.push(value); },
    abort: async (value) => { aborted.push(value); if (abort) await abort(); } };
}

const forwarding = (events = []) => ({ browserOrigin: 'http://localhost:5173', participant: 'side', events });

test('actual paired forwarder preserves the existing successful URL, identity, response and CORS path', async () => {
  const route = nativeRoute({ path: '/v1/workout-recordings/sessions/s/command?after=4' }), options = forwarding();
  await forwardWorkoutRecordingRequest(route, options);
  assert.deepEqual(route.options, [{ url: 'http://localhost:5173/v1/workout-recordings/sessions/s/command?after=4',
    headers: { authorization: 'Bearer test-only-fixture', 'x-e2e-participant': 'side' }, maxRedirects: 0 }]);
  assert.equal(route.fulfilled[0].response, route.response);
  assert.deepEqual(route.fulfilled[0].headers, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
  assert.deepEqual(route.aborted, []); assert.deepEqual(options.events, []);
});

test('actual paired forwarder turns an actual HTTP socket reset into a failed request, with no bridge retry or fabricated response', async (t) => {
  let received = 0;
  const server = createServer((req) => { received++; req.socket.destroy(); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const options = { ...forwarding(), browserOrigin: `http://127.0.0.1:${address.port}` };
  const route = nativeRoute({ fetch: ({ url }) => new Promise((resolve, reject) => {
    const req = httpRequest(url, { method: 'POST' }, resolve); req.on('error', reject); req.end('{}');
  }) });
  await assert.doesNotReject(() => forwardWorkoutRecordingRequest(route, options));
  assert.equal(received, 1); assert.equal(route.options.length, 1);
  assert.deepEqual(route.aborted, ['failed']); assert.deepEqual(route.fulfilled, []);
  assert.equal(options.events.length, 1); assert.equal(options.events[0].type, 'forward-error');
  assert.equal(options.events[0].participant, 'side'); assert.equal(options.events[0].message, 'socket hang up');
  assert.equal(options.events[0].abortFailed, false);
});

test('actual paired forwarder retains failure when the route has already closed, without copying private call-log headers or media capability', async () => {
  const error = new Error('route.fetch: socket hang up\nCall log:\n  authorization: Bearer do-not-copy');
  const route = nativeRoute({ path: '/local-workout-media/do-not-copy-capability',
    fetch: async () => { throw error; }, abort: async () => { throw new Error('Target page closed'); } });
  const options = forwarding();
  await assert.doesNotReject(() => forwardWorkoutRecordingRequest(route, options));
  assert.equal(route.options.length, 1); assert.deepEqual(route.fulfilled, []);
  assert.equal(options.events[0].path, '/local-workout-media/[capability]');
  assert.equal(options.events[0].message, 'route.fetch: socket hang up');
  assert.equal(options.events[0].abortFailed, true);
  assert.equal(JSON.stringify(options.events).includes('do-not-copy'), false);
});

test('actual paired forwarder keeps preflight local without invoking a request or adding a failure', async () => {
  const route = nativeRoute({ method: 'OPTIONS' }), options = forwarding();
  await forwardWorkoutRecordingRequest(route, options);
  assert.equal(route.fulfilled[0].status, 204); assert.equal(route.options.length, 0);
  assert.deepEqual(route.aborted, []); assert.deepEqual(options.events, []);
});
