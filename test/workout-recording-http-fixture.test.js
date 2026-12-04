// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { request as httpRequest } from 'playwright';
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

function nativeRoute({ method = 'POST', path = '/v1/workout-recordings/sessions/s/devices/d/heartbeat',
  body = Buffer.from('{}'), headers = { authorization: 'Bearer test-only-fixture' }, fetch, fulfill, abort } = {}) {
  const fulfilled = [], aborted = [], options = [];
  const response = { headers: () => ({ 'content-type': 'video/webm' }),
    body: async () => { throw new Error('whole native video must not cross control WebSocket'); } };
  return { fulfilled, aborted, options, response,
    request: () => ({ method: () => method, url: () => 'https://api.aerobeat-workouts.com' + path,
      allHeaders: async () => headers, postDataBuffer: () => body }),
    fetch: async (value) => { options.push(value); return fetch ? fetch(value) : response; },
    fulfill: async (value) => { if (fulfill) await fulfill(value); fulfilled.push(value); },
    abort: async (value) => { aborted.push(value); if (abort) await abort(); } };
}

const forwarding = (http, events = []) => ({ browserOrigin: 'http://localhost:5173',
  localOrigin: 'http://127.0.0.1:45684', http, participant: 'side', events });

test('control forwards original method/raw body/headers/query locally and disposes its response after fulfillment', async () => {
  const calls = [], order = [], body = Buffer.from([0, 255, 128, 13, 10]);
  const response = { headers: () => ({ 'content-type': 'application/octet-stream', 'cache-control': 'no-store' }),
    dispose: async () => { order.push('dispose'); } };
  const http = { fetch: async (...args) => { calls.push(args); return response; } };
  const route = nativeRoute({ method: 'PATCH', path: '/v1/workout-recordings/sessions/s/command?after=4&view=side', body,
    fulfill: async () => { order.push('fulfill'); }, fetch: async () => { throw new Error('must not invoke native control fetch'); } });
  const options = forwarding(http);
  await forwardWorkoutRecordingRequest(route, options);
  assert.deepEqual(calls, [['http://127.0.0.1:45684/v1/workout-recordings/sessions/s/command?after=4&view=side', {
    method: 'PATCH', headers: { authorization: 'Bearer test-only-fixture', 'x-e2e-participant': 'side' }, data: body, maxRedirects: 0 }]]);
  assert.equal(calls[0][1].data, body);
  assert.equal(route.fulfilled[0].response, response);
  assert.deepEqual(route.fulfilled[0].headers, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'access-control-allow-origin': '*' });
  assert.deepEqual(order, ['fulfill', 'dispose']);
  assert.deepEqual(route.options, []); assert.deepEqual(route.aborted, []); assert.deepEqual(options.events, []);
});

test('signed whole-video GET keeps native fetch and the identical response without reading its body locally', async () => {
  const route = nativeRoute({ method: 'GET', path: '/local-workout-media/test-only-capability?view=side', body: null, headers: { range: 'bytes=0-' } });
  const options = forwarding({ fetch: async () => { throw new Error('must not fetch whole video locally'); } });
  await forwardWorkoutRecordingRequest(route, options);
  assert.deepEqual(route.options, [{ url: 'http://localhost:5173/local-workout-media/test-only-capability?view=side',
    headers: { range: 'bytes=0-', 'x-e2e-participant': 'side' }, maxRedirects: 0 }]);
  assert.equal(route.fulfilled[0].response, route.response);
  assert.equal(route.fulfilled[0].headers['access-control-allow-origin'], '*');
  assert.deepEqual(route.aborted, []); assert.deepEqual(options.events, []);
});

test('real SDK HTTP preserves binary uploads, owner API auth, actual status/headers/body and no ambient media credentials', async (t) => {
  const received = [];
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    received.push({ method: req.method, url: req.url, headers: req.headers, body: Buffer.concat(chunks) });
    res.writeHead(req.method === 'PUT' ? 204 : 409, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-actual-response': 'preserved' });
    res.end(req.method === 'PUT' ? undefined : Buffer.from([255, 0, 128, 10]));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const http = await httpRequest.newContext();
  t.after(async () => { await http.dispose(); await new Promise((resolve) => server.close(resolve)); });
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const options = { ...forwarding(http), localOrigin: `http://127.0.0.1:${address.port}` };
  for (const media of [false, true]) {
    const body = media ? Buffer.from([0, 255, 128, 13, 10]) : Buffer.from('{"requestId":"actual-local-only"}');
    let reply;
    const route = nativeRoute({ method: media ? 'PUT' : 'POST', path: media ? '/local-workout-media/test-only?chunk=16' : '/v1/workout-recordings/sessions?after=4', body,
      headers: media ? { 'content-type': 'video/webm;codecs=vp8' } : { 'content-type': 'application/json', authorization: 'Bearer test-only-fixture' },
      fetch: async () => { throw new Error('native fetch must not run'); },
      fulfill: async ({ response, headers }) => { reply = { status: response.status(), headers, body: await response.body() }; } });
    await forwardWorkoutRecordingRequest(route, options);
    const observed = received.at(-1);
    assert.equal(observed.method, media ? 'PUT' : 'POST');
    assert.equal(observed.url, media ? '/local-workout-media/test-only?chunk=16' : '/v1/workout-recordings/sessions?after=4');
    assert.deepEqual(observed.body, body);
    assert.equal(observed.headers['x-e2e-participant'], 'side');
    assert.equal(observed.headers.authorization, media ? undefined : 'Bearer test-only-fixture');
    assert.equal(observed.headers.cookie, undefined);
    assert.equal(reply.status, media ? 204 : 409);
    assert.equal(reply.headers['x-actual-response'], 'preserved');
    assert.equal(reply.headers['cache-control'], 'no-store');
    assert.equal(reply.headers['access-control-allow-origin'], '*');
    assert.deepEqual(reply.body, media ? Buffer.alloc(0) : Buffer.from([255, 0, 128, 10]));
    assert.deepEqual(route.aborted, []); assert.deepEqual(route.options, []);
  }
  assert.equal(received.length, 2); assert.deepEqual(options.events, []);
});

test('real SDK HTTP socket reset aborts honestly with one attempt and no native fallback', async (t) => {
  let received = 0, attempts = 0;
  const server = createServer((req) => { received++; req.socket.destroy(); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const context = await httpRequest.newContext();
  t.after(async () => { await context.dispose(); await new Promise((resolve) => server.close(resolve)); });
  const address = server.address(); assert.ok(address && typeof address === 'object');
  const options = { ...forwarding({ fetch: (...args) => { attempts++; return context.fetch(...args); } }), localOrigin: `http://127.0.0.1:${address.port}` };
  const route = nativeRoute({ fetch: async () => { throw new Error('no native fallback'); } });
  await assert.doesNotReject(() => forwardWorkoutRecordingRequest(route, options));
  assert.equal(received, 1); assert.equal(attempts, 1); assert.deepEqual(route.options, []);
  assert.deepEqual(route.aborted, ['failed']); assert.deepEqual(route.fulfilled, []);
  assert.equal(options.events.length, 1); assert.equal(options.events[0].type, 'forward-error');
  assert.equal(options.events[0].participant, 'side'); assert.match(options.events[0].message, /socket hang up$/);
  assert.equal(options.events[0].abortFailed, false);
});

test('failed local upload retains sanitized failure when the route closed, without private capability/call-log or native fallback', async () => {
  let attempts = 0;
  const http = { fetch: async () => { attempts++; throw new Error('apiRequestContext.fetch: socket hang up\nCall log:\n authorization: Bearer do-not-copy'); } };
  const route = nativeRoute({ method: 'PUT', path: '/local-workout-media/do-not-copy-capability', headers: {},
    fetch: async () => { throw new Error('no native fallback'); }, abort: async () => { throw new Error('Target page closed'); } });
  const options = forwarding(http);
  await assert.doesNotReject(() => forwardWorkoutRecordingRequest(route, options));
  assert.equal(attempts, 1); assert.deepEqual(route.options, []); assert.deepEqual(route.fulfilled, []);
  assert.equal(options.events[0].path, '/local-workout-media/[capability]');
  assert.equal(options.events[0].message, 'apiRequestContext.fetch: socket hang up');
  assert.equal(options.events[0].abortFailed, true);
  assert.equal(JSON.stringify(options.events).includes('do-not-copy'), false);
});

test('disposed local response fulfillment still releases response and records failed abort without fabricating success', async () => {
  let disposed = 0;
  const response = { headers: () => ({}), dispose: async () => { disposed++; } };
  const route = nativeRoute({ fulfill: async () => { throw new Error('route.fulfill: Fetch response has been disposed'); },
    abort: async () => { throw new Error('Target page closed'); } });
  const options = forwarding({ fetch: async () => response });
  await forwardWorkoutRecordingRequest(route, options);
  assert.equal(disposed, 1); assert.deepEqual(route.fulfilled, []); assert.deepEqual(route.options, []);
  assert.equal(options.events[0].message, 'route.fulfill: Fetch response has been disposed');
  assert.equal(options.events[0].abortFailed, true);
});

test('control GET remains local and passes no invented request body', async () => {
  const calls = [], response = { headers: () => ({}), dispose: async () => {} };
  const options = forwarding({ fetch: async (...args) => { calls.push(args); return response; } });
  const route = nativeRoute({ method: 'GET', path: '/v1/workout-recordings/sessions/s/command?after=4', body: null });
  await forwardWorkoutRecordingRequest(route, options);
  assert.equal(calls[0][0], options.localOrigin + '/v1/workout-recordings/sessions/s/command?after=4');
  assert.equal(calls[0][1].data, undefined); assert.deepEqual(route.options, []);
});

test('preflight stays local without invoking either HTTP transport or adding a failure', async () => {
  let fetched = false;
  const route = nativeRoute({ method: 'OPTIONS' }), options = forwarding({ fetch: async () => { fetched = true; } });
  await forwardWorkoutRecordingRequest(route, options);
  assert.equal(route.fulfilled[0].status, 204); assert.equal(route.options.length, 0); assert.equal(fetched, false);
  assert.deepEqual(route.aborted, []); assert.deepEqual(options.events, []);
});
