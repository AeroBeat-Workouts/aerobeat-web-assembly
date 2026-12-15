import test from 'node:test';
import assert from 'node:assert/strict';
import { inputReady, mouseRoute, rememberedInput } from '../src/input-policy.js';

test('Back to pre-shell survives refresh without losing legacy calibration', () => {
  const storage = { getItem: () => JSON.stringify({ input: 'webcam' }) };
  const restore = mode => rememberedInput(mode, storage, ['calibration']);
  assert.equal(restore(null), 'webcam');
  assert.equal(restore(''), null);
  assert.equal(restore('mouse'), 'mouse');
  assert.equal(restore('vr'), 'vr');
});

test('Mouse can enter Home without a calibration; workout inputs still require one', () => {
  assert.equal(inputReady({ input: 'mouse', calibrated: false }), true);
  assert.equal(inputReady({ input: null, calibrated: true }), false);
  for (const input of ['webcam', 'vr']) {
    assert.equal(inputReady({ input, calibrated: false }), false);
    assert.equal(inputReady({ input, calibrated: true }), true);
  }
});

test('Mouse intercepts workouts and redirects camera setup while leaving browsing available', () => {
  for (const route of ['play', 'pause', 'between', 'pause-calibration', 'settings-form-recording']) {
    assert.equal(mouseRoute('mouse', route), 'mouse-notice');
    for (const input of ['webcam', 'vr']) assert.equal(mouseRoute(input, route), route);
  }
  for (const route of ['setup-webcam', 'setup-tracking', 'setup-vr', 'tpose']) assert.equal(mouseRoute('mouse', route), 'setup');
  for (const route of ['home-v2', 'home-v2-preview', 'results', 'setup', 'setup-mouse', 'confirm']) assert.equal(mouseRoute('mouse', route), route);
});
