import test from 'node:test';
import assert from 'node:assert/strict';
import { workoutVideo } from '../src/integration/workout-video.js';

test('public workout media reuses 304 bodies and replaces stale and removed videos', async t => {
  const entries = new Map(), requests = [];
  const cache = { match: async key => entries.get(key)?.clone(), put: async (key, response) => entries.set(key, response), keys: async () => [...entries.keys()], delete: async key => entries.delete(key) };
  const origin = 'https://example.test';
  const url = `${origin}/media/track.mp4`;
  for (const [key, value] of Object.entries({ location: { origin }, caches: { open: async () => cache } })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  let version = 'one';
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    const validator = options.headers?.['If-None-Match'];
    requests.push(validator);
    if (!version) return new Response(null, { status: 410 });
    if (validator === version) return new Response(null, { status: 304 });
    return new Response(version, { headers: { etag: version, 'content-type': 'video/mp4', 'cache-control': 'public,max-age=60' } });
  });
  const load = () => workoutVideo(url, new AbortController().signal);
  assert.equal(await (await load()).text(), 'one');
  const reused = await load();
  assert.equal(reused.type, 'video/mp4');
  assert.equal(await reused.text(), 'one');
  version = 'two';
  assert.equal(await (await load()).text(), 'two');
  version = null;
  assert.equal(await load(), null);
  assert.equal(entries.size, 0);
  assert.deepEqual(requests, [undefined, 'one', 'one', 'two']);
});
