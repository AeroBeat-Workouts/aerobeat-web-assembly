import test from 'node:test';
import assert from 'node:assert/strict';
import { bundleSummary } from '../src/integration/package-summary.js';
import { appliedScoreModifiers, hostedSongScore } from '../src/integration/hosted-song-score.js';
import { createAudioHash } from '../src/integration/audio-hash-client.js';
const bytes = new Uint8Array([1, 2, 3]).buffer;
test('one worker answers every hash, in any order, and the caller keeps its bytes', async () => {
  const made = [], hash = createAudioHash(() => { const w = { sent: [], postMessage(m) { this.sent.push(m); }, terminate() {} }; made.push(w); return w; }, async () => 'here');
  const a = hash(bytes, 'SHA-256'), b = hash(bytes, 'SHA-256');
  made[0].onmessage({ data: { id: 2, result: 'bb' } }); made[0].onmessage({ data: { id: 1, result: 'aa' } });
  assert.deepEqual([await a, await b, made.length, bytes.byteLength], ['aa', 'bb', 1, 3]);
});
test('a worker that cannot start, breaks or cannot hash falls back to this thread', async () => {
  assert.equal(await createAudioHash(() => { throw new Error('blocked'); }, async () => 'here')(bytes, 'SHA-256'), 'here');
  let w; const hash = createAudioHash(() => w = { postMessage() {}, terminate() {} }, async () => 'here');
  const broken = hash(bytes, 'SHA-256'); w.onerror({}); assert.equal(await broken, 'here');
  const refused = hash(bytes, 'SHA-256'); w.onmessage({ data: { id: 2 } }); assert.equal(await refused, 'here');
  await assert.rejects(hash(bytes, 'SHA-1'), TypeError);
});

test('the package summary keeps the song-end score, and leaves a service error whole', () => {
  const beats = [{ type: 'note', start: 1 }, { type: 'bomb', start: 2, x: 9 }, { type: 'obstacle', start: 3 }];
  const chart = { mode: 'flow', chartId: 'f', beats }, song = { timing: { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] } };
  const counts = { forward: 4, selected: 5 }, full = { version: 1, musicalVariants: { plans: [] }, packages: [{ packageId: 'p', packageHash: 'h', scoreMetadata: { xr: counts }, package: { packageId: 'p', song, charts: [chart], conversionTrace: { flow: [{ events: [1] }] } } }] };
  const small = bundleSummary(structuredClone(full));
  assert.deepEqual(small.packages[0].package.charts[0].beats, [{ type: 'bomb', start: 2 }, { type: 'obstacle', start: 3 }]);
  const play = { session: { packageId: 'p' }, scorePartitions: [{ rulesetId: 'flow_colliders_v1', score: 100, modifierIds: ['no_bombs', 'no_obstacles'] }] };
  for (const f of [hostedSongScore, appliedScoreModifiers]) assert.deepEqual(f(play, small.packages, 'xr', {}, { mode: 'flow' }), f(play, full.packages, 'xr', {}, { mode: 'flow' }));
  assert.equal(appliedScoreModifiers(play, small.packages, 'xr', {}, { mode: 'flow' })?.removedFlowBombs, true);
  for (const other of [{ message: 'busy', retryable: true }, { packages: [] }, { packages: [{ package: null }] }, null]) assert.deepEqual(bundleSummary(other), other);
});
