import assert from 'node:assert/strict';
import { playCountdown } from '../src/play-countdown.js';

for (const reason of ['initial_start', 'manual_resume']) {
  const sample = (value, timestampMs, prior) => playCountdown({
    session: { state: 'countdown' }, countdown: { reason, value, timestampMs },
  }, prior);
  let prior = null;
  for (const digit of [3, 2, 1]) {
    const start = (4 - digit) * 1000;
    const first = sample(digit, start, prior);
    assert.deepEqual(first, { label: String(digit), stepAt: start, progress: (3 - digit) / 3 });
    prior = sample(digit, start + 500, first);
    assert.equal(prior.progress, (3 - digit + 0.5) / 3);
    assert.deepEqual(sample(digit, start + 500, prior), prior);
    assert.equal(sample(digit, start + 1500, prior).progress, (4 - digit) / 3);
  }
  for (const value of [0, 4, '3', undefined]) assert.equal(sample(value, 5000, prior), null);
}
for (const [state, reason] of [['playing', 'initial_start'], ['countdown', 'tracking_resume']]) {
  assert.equal(playCountdown({ session: { state }, countdown: { reason, value: 3 } }), null);
}
