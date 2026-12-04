// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { successfulWorkoutDeviceEvents, workoutRecordingFeedbackFixture } from '../scripts/workout-recording-http-fixture.mjs';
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
