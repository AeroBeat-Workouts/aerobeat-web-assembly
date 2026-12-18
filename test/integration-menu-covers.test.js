import test from 'node:test';
import assert from 'node:assert/strict';
import { menuCovers } from '../src/integration/menu-covers.js';
import { artwork } from '../src/integration/cover-variants.js';
import { chartReadiness } from '../src/integration/search-controller.js';

const variants = { png: 'https://example.org/s.png', ktx256: 'https://example.org/s.ktx2', ktx512: 'https://example.org/l.ktx2' };

test('only advertised, parseable variants for the exact version enter search', async () => {
  assert.deepEqual(artwork({ ...variants, ktx256: 'http://example.org/s.ktx2' }), {});
  assert.deepEqual(artwork({ ...variants, ktx512: 'https://example.org/l.png' }),
    { coverVariants: { png: variants.png, ktx256: variants.ktx256 } });
  const versionHash = 'a'.repeat(40);
  const request = async () => ({ status: 200, body: { maps: [{ mapId: 'ff', sourceVersionHash: versionHash, ready: true, coverVariants: variants }] } });
  const ready = await chartReadiness(request, [{ mapId: 'ff', versionHash }]);
  assert.deepEqual(ready.get(`ff:${versionHash}`).coverVariants, variants);
  assert.equal((await chartReadiness(request, [{ mapId: 'ff', versionHash: 'b'.repeat(40) }])).size, 0);
});

function setup(t, supported = true) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const loads = new Map(), destroyed = [], calls = [];
  let dispose;
  const pc = { basisInitialize() {}, ADDRESS_CLAMP_TO_EDGE: 1 };
  const app = { graphicsDevice: { extCompressedTextureS3TC: supported }, loader: {
    load(url, type, cb) { assert.equal(type, 'texture'); calls.push(url); loads.set(url, cb); }, clearCache() {},
  } };
  const globals = { Worker: class {}, document: { baseURI: 'https://example.org/review/' },
    requestAnimationFrame: fn => setTimeout(fn, 16), cancelAnimationFrame: clearTimeout };
  for (const [key, value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const cache = menuCovers({ app, context: { pc }, onDestroy: fn => { dispose = fn; } }, url => url, () => {});
  const finish = (url, size) => loads.get(url)(null, { width: size, height: size, _compressed: true, destroy: () => destroyed.push(url) });
  return { cache, dispose, calls, destroyed, finish, loads };
}

test('small handles are shared and the center upgrades only after settling', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  assert.equal(cache.small('original', variants), null);
  cache.small('original', variants);
  cache.select({ ktx512: 'stale' });
  cache.select(variants);
  t.mock.timers.tick(99);
  assert.deepEqual(calls, [variants.ktx256]);
  finish(variants.ktx256, 256);
  assert.equal(cache.small('original', variants).width, 256);
  t.mock.timers.tick(1);
  finish(variants.ktx512, 512);
  assert.equal(cache.hero(variants).width, 512);
  cache.select(null);
  assert.equal(cache.hero(variants), undefined);
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, [variants.ktx512]);
  dispose();
  assert.deepEqual(destroyed, [variants.ktx512, variants.ktx256]);
});

test('failed and timed-out loads fall back; late textures are destroyed', t => {
  const { cache, loads, finish, destroyed, dispose } = setup(t);
  cache.small('original', variants);
  loads.get(variants.ktx256)(new Error('network'));
  assert.equal(cache.small('original', variants), variants.png);
  const slow = { ...variants, ktx256: 'slow' };
  cache.small('original', slow);
  t.mock.timers.tick(6001);
  assert.equal(cache.small('original', slow), variants.png);
  finish('slow', 256);
  assert.deepEqual(destroyed, ['slow']);
  dispose();
});

test('unsupported devices use PNG or the original without a texture load', t => {
  const { cache, calls, dispose } = setup(t, false);
  assert.equal(cache.small('original', variants), variants.png);
  assert.equal(cache.small('original'), 'original');
  cache.select(variants);
  t.mock.timers.tick(500);
  assert.deepEqual(calls, []);
  dispose();
});
