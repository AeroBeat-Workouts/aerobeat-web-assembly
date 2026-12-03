// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkoutRecordingFeature, projectWorkoutRecordingFeedback, projectWorkoutRecordingSlots } from '../src/integration/workout-recording.js';

// Frozen server builder: no pose worker, no nonempty observation/comparison DTO.
const feedback = (extra = {}) => ({ id: 'session-a', sessionId: 'session-a', state: 'partial',
  createdAt: 1796324400000, durationSec: 60, cameraCount: 1,
  views: [{ view: 'front', state: 'complete', offsetMs: 0, alignment: 'approximate' }],
  analysis: { status: 'unavailable', reason: 'analysis_worker_not_configured', version: null, observations: [], pointer: null },
  comparisons: [], retryable: false, ...extra });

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
