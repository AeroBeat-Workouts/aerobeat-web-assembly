// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { workoutRecordingFeedbackFixture } from '../scripts/workout-recording-http-fixture.mjs';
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
