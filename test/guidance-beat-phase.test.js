import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionTargetIndex, guidanceBeatPhase } from '../src/session-render-projection.js';

test('HUD pulse follows mapped whole beats across a tempo change without extrapolating', () => {
  const times = [250, 750, 1000, 1250, 1500];
  const index = createSessionTargetIndex([], {
    mapBeatToTimelineMs: beat => times[beat],
    songDurationMs: 1250,
  });
  assert.deepEqual(
    [0, 250, 500, 750, 875, 1000, 1250, 1300].map(ms => guidanceBeatPhase(index, ms)),
    [null, 0, 0.5, 0, 0.5, 0, 0, null],
  );
  assert.equal(guidanceBeatPhase(index, NaN), null);
  assert.equal(guidanceBeatPhase(createSessionTargetIndex([]), 500), null);
});
