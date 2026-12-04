// Source-only regression for the actual Front-loss polling loop. No browser/API or clock changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../scripts/e2e-integration.mjs', import.meta.url), 'utf8');
const paired = source.indexOf('async function pairedWorkoutRecording(J)');
const start = source.indexOf('      const deadline = Date.now() + grace + 15000;', paired);
const end = source.indexOf('      must(`${J.j} actual producer explicitly declares Front missing', start);
assert.ok(paired >= 0 && start > paired && end > start, 'extract the actual paired grace loop');
// J is the journey's actual available parameter. Deliberately do not supply a free sleep binding.
const poll = vm.runInNewContext(`(async function (J, getFeedback, initial) {
  const grace = 600000;
  let feedback = initial;
  ${source.slice(start, end)}
  return feedback;
})`);
const feedback = (state) => ({ views: [{ view: 'front', state }] });

test('Front grace loop uses existing journey wait and polls until producer reports missing', async () => {
  const waits = [];
  let requests = 0;
  const result = await poll({ sleep: async (ms) => { waits.push(ms); } }, async () => {
    requests++;
    return feedback(requests === 1 ? 'uploading' : 'missing');
  }, feedback('uploading'));
  assert.deepEqual(waits, [2000, 2000]);
  assert.equal(requests, 2);
  assert.equal(result.views[0].state, 'missing');
});

test('already missing Front does not wait or make another GET', async () => {
  const result = await poll({}, async () => { throw Error('unexpected GET'); }, feedback('missing'));
  assert.equal(result.views[0].state, 'missing');
});
