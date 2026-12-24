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
  const refresh = t.mock.fn();
  const app = { once(event, fn) {
    assert.equal(event, 'update');
    const timer = setTimeout(fn, 16);
    return { off: () => clearTimeout(timer) };
  }, graphicsDevice: { extCompressedTextureS3TC: supported }, loader: {
    load(url, type, cb) { assert.equal(type, 'texture'); calls.push(url); loads.set(url, cb); }, clearCache() {},
  } };
  const globals = { Worker: class {}, document: { baseURI: 'https://example.org/review/' },
    requestAnimationFrame: () => { throw Error('Window frames may stop in immersive XR'); } };
  for (const [key, value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const cache = menuCovers({ app, context: { pc }, onDestroy: fn => { dispose = fn; } }, url => url, refresh);
  const finish = (url, size) => loads.get(url)(null, { width: size, height: size, _compressed: true, destroy: () => destroyed.push(url) });
  return { cache, dispose, calls, destroyed, finish, loads, refresh };
}

test('cover completions coalesce on the game update even without window frames', t => {
  const { cache, finish, refresh, dispose } = setup(t);
  for (const ktx256 of ['first', 'second']) {
    cache.small(null, { ktx256 });
    finish(ktx256, 256);
  }
  assert.equal(refresh.mock.callCount(), 0);
  t.mock.timers.tick(16);
  assert.equal(refresh.mock.callCount(), 1);
  cache.small(null, variants);
  finish(variants.ktx256, 256);
  dispose();
  t.mock.timers.tick(16);
  assert.equal(refresh.mock.callCount(), 1);
});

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

test('workout waits for both cover sizes, keeps them through swaps and releases on exit', async t => {
  const { cache, calls, finish, destroyed, dispose } = setup(t);
  const second = { ktx256: 'two-small', ktx512: 'two-large' };
  const maps = [variants, second].map(coverVariants => ({ coverVariants }));
  const commit = cache.beginRoute();
  let ready = false;
  const staging = cache.prepareWorkout(maps).then(() => { ready = true; });
  commit();
  finish(variants.ktx256, 256); finish(variants.ktx512, 512);
  t.mock.timers.tick(16); // The next two start on the following game frame.
  finish(second.ktx256, 256);
  await Promise.resolve();
  assert.equal(ready, false);
  finish(second.ktx512, 512);
  await staging;
  for (const cover of [variants, second, variants]) {
    cache.select(cover);
    assert.equal(cache.hero(cover).width, 512);
    t.mock.timers.tick(1000);
  }
  assert.equal(calls.length, 4);
  assert.deepEqual(destroyed, []);
  cache.beginRoute()();
  t.mock.timers.tick(751);
  assert.equal(destroyed.length, 4);
  dispose();
});

test('late hero responses never replace the current selection or evict its thumbnail', t => {
  const { cache, finish, dispose } = setup(t);
  const previous = { ktx512: 'previous' };
  cache.select(previous);
  t.mock.timers.tick(100);
  cache.select(variants);
  cache.small('original', variants);
  finish(variants.ktx256, 256);
  const thumbnail = cache.small('original', variants);
  t.mock.timers.tick(100);
  finish(previous.ktx512, 512);
  assert.equal(cache.hero(previous), undefined);
  assert.equal(cache.hero(variants) ?? thumbnail, thumbnail);
  assert.equal(cache.small('original', variants), thumbnail);
  t.mock.timers.tick(6001);
  finish(variants.ktx512, 512);
  assert.equal(cache.hero(variants) ?? thumbnail, thumbnail);
  assert.equal(cache.small('original', variants), thumbnail);
  dispose();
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

test('Search → Preview → workout frees outgoing rows after fade, never idle current covers', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  const rows = Array.from({ length: 17 }, (_, i) => ({ ktx256: `row-${i}` }));
  for (const row of [...rows, variants]) {
    cache.small('', row);
    finish(row.ktx256, 256);
  }
  const chosen = cache.small('', variants);
  cache.beginRoute(); // A failed screen build never commits.
  t.mock.timers.tick(10000);
  assert.deepEqual(destroyed, []);
  const preview = cache.beginRoute();
  assert.equal(cache.small('', variants), chosen);
  preview();
  t.mock.timers.tick(749);
  assert.deepEqual(destroyed, []);
  t.mock.timers.tick(2);
  assert.deepEqual(destroyed, rows.map(row => row.ktx256));
  const workout = cache.beginRoute();
  cache.small('', variants);
  workout();
  t.mock.timers.tick(60000);
  assert.equal(cache.small('', variants), chosen);
  assert.equal(calls.length, 18);
  cache.beginRoute()(); // Results
  t.mock.timers.tick(751);
  dispose();
  assert.deepEqual(destroyed, calls);
});

test('Home tiles survive Preview beyond the fade but retire on another destination', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  const home = cache.beginRoute();
  cache.small('', variants);
  finish(variants.ktx256, 256);
  const tile = cache.small('', variants);
  home();
  cache.beginRoute({ keepHomeTiles: true })();
  t.mock.timers.tick(2000);
  const back = cache.beginRoute();
  assert.equal(cache.small('', variants), tile);
  back();
  assert.deepEqual(calls, [variants.ktx256]);
  cache.beginRoute({ keepHomeTiles: true })();
  cache.beginRoute()();
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, [variants.ktx256]);
  dispose();
});

test('rapid returns reclaim fading and still-loading URLs without duplicate loader callbacks', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  cache.small('', variants);
  cache.select(variants);
  t.mock.timers.tick(100);
  cache.beginRoute()();
  t.mock.timers.tick(751);
  cache.small('', variants);
  cache.select(variants);
  t.mock.timers.tick(101);
  finish(variants.ktx256, 256);
  finish(variants.ktx512, 512);
  cache.beginRoute()();
  t.mock.timers.tick(700);
  assert.equal(cache.small('', variants).width, 256);
  cache.select(variants);
  t.mock.timers.tick(1000);
  assert.equal(cache.hero(variants).width, 512);
  assert.deepEqual(calls, [variants.ktx256, variants.ktx512]);
  assert.deepEqual(destroyed, []);
  dispose();
});

test('abandoned loads release late results and timed-out URLs remain reserved until completion', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  cache.small('', variants);
  cache.small('', { ktx256: 'slow' });
  cache.beginRoute()();
  t.mock.timers.tick(751);
  finish(variants.ktx256, 256);
  t.mock.timers.tick(6000);
  assert.equal(cache.small('original', { ktx256: 'slow' }), 'original');
  finish('slow', 256);
  dispose();
  assert.deepEqual(calls, [variants.ktx256, 'slow']);
  assert.deepEqual(destroyed, calls);
});

test('queued Search art is skipped after retirement while the selected row still loads', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  for (const ktx256 of ['a', 'b', 'c', 'd', 'obsolete', variants.ktx256]) cache.small('', { ktx256 });
  const preview = cache.beginRoute();
  cache.small('', variants);
  preview();
  t.mock.timers.tick(751);
  finish('a', 256);
  assert.deepEqual(calls, ['a', 'b'], 'No new load starts inside the completing frame');
  t.mock.timers.tick(16);
  assert.deepEqual(calls, ['a', 'b', variants.ktx256]);
  finish(variants.ktx256, 256);
  assert.equal(cache.small('', variants).width, 256);
  dispose();
  finish('b', 256);
  assert.deepEqual(destroyed, ['a', variants.ktx256, 'b']);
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
