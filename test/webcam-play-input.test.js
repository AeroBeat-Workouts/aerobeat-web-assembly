import test from 'node:test';
import assert from 'node:assert/strict';
import { webcamPlayInput } from '../src/webcam-play-input.js';

const model = { calibrationId: 'measured-before-song' };
const equipment = { value: 'selected-equipment' };
const tracked = {
  sourceIdentity: 'webcam', calibration: { calibrationId: 'placed', readiness: 'ready' },
  latestEvidence: { provenance: 'measured' }, tracking: {}, straightQualifications: ['left']
};

test('a compatible measured Webcam starts before the first placed frame, without scoring', () => {
  const pending = { ...tracked, calibration: { calibrationId: null, readiness: 'pending' },
    tracking: { gameplayPaused: true, freshCalibrationRequired: true }, countdownFrozen: true, latestEvidence: null };
  assert.equal(webcamPlayInput(pending, null, false, equipment), pending, 'initial measurement still required');
  const clock = webcamPlayInput(pending, model, false, equipment);
  assert.equal(clock.calibration.calibrationId, model.calibrationId);
  assert.equal(clock.calibration.readiness, 'ready');
  assert.equal(clock.webcamTrackingAbsent, true);
  assert.equal(clock.webcamEquipmentConfigIdentity, equipment);
  assert.equal(clock.latestEvidence, null);
  assert.equal(clock.countdownFrozen, false);
  assert.equal(pending.countdownFrozen, true, 'native placement remains pending');
});

test('a lost athlete supplies no frozen or held scoring evidence and returns on measured input', () => {
  for (const [input, equipped] of [
    [{ ...tracked, tracking: { anchorsFrozen: true } }, true],
    [{ ...tracked, latestEvidence: { provenance: 'frozen' } }, true],
    [{ ...tracked, tracking: { gameplayPaused: true } }, true],
    [tracked, false]
  ]) {
    const clock = webcamPlayInput(input, model, equipped, equipment);
    assert.equal(clock.webcamTrackingAbsent, true);
    assert.equal(clock.tracking.gameplayPaused, false);
    assert.equal(clock.latestEvidence, null);
    assert.deepEqual(clock.straightQualifications, []);
    assert.equal(clock.calibration.calibrationId, 'placed');
  }
  assert.equal(webcamPlayInput(tracked, model, true, equipment), tracked);
});
