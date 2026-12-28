import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudioHash } from '../src/integration/audio-hash-client.js';
const bytes = new Uint8Array([1, 2, 3]).buffer;
test('one worker answers every hash, in any order, and the caller keeps its bytes', async () => {
  const made = [], hash = createAudioHash(() => { const w = { sent: [], postMessage(m) { this.sent.push(m); }, terminate() {} }; made.push(w); return w; }, async () => 'here');
  const a = hash(bytes, 'SHA-256'), b = hash(bytes, 'SHA-256');
  made[0].onmessage({ data: { id: 2, hash: 'bb' } }); made[0].onmessage({ data: { id: 1, hash: 'aa' } });
  assert.deepEqual([await a, await b, made.length, bytes.byteLength], ['aa', 'bb', 1, 3]);
});
test('a worker that cannot start, breaks or cannot hash falls back to this thread', async () => {
  assert.equal(await createAudioHash(() => { throw new Error('blocked'); }, async () => 'here')(bytes, 'SHA-256'), 'here');
  let w; const hash = createAudioHash(() => w = { postMessage() {}, terminate() {} }, async () => 'here');
  const broken = hash(bytes, 'SHA-256'); w.onerror({}); assert.equal(await broken, 'here');
  const refused = hash(bytes, 'SHA-256'); w.onmessage({ data: { id: 2 } }); assert.equal(await refused, 'here');
  await assert.rejects(hash(bytes, 'SHA-1'), TypeError);
});
