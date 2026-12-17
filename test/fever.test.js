import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeverEnvelope } from '../src/integration/fever.js';

test('Fever eases both edges over 320 ms and stays full across mode switches', () => {
  const sample = createFeverEnvelope();
  assert.equal(sample(true, false, 0), 0);
  assert.equal(sample(true, true, 100), 0);
  assert.equal(sample(true, true, 180), 0.15625);
  assert.equal(sample(true, true, 260), 0.5);
  assert.equal(sample(true, true, 420), 1);
  assert.equal(sample(true, true, 5000), 1);
  assert.equal(sample(true, false, 5010), 1);
  assert.equal(sample(true, false, 5170), 0.5);
  assert.equal(sample(true, false, 5330), 0);
});

test('a quick Miss reverses from the current intensity; leaving play clears it', () => {
  const sample = createFeverEnvelope();
  sample(true, true, 0);
  assert.equal(sample(true, false, 160), 0.5);
  assert.equal(sample(true, false, 320), 0.25);
  assert.equal(sample(false, false, 330), 0);
  assert.equal(sample(true, true, 340), 0);
});
