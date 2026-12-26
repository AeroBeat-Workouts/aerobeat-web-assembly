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

function setup(t, supported = true, options = undefined) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const loads = new Map(), destroyed = [], calls = [], created = [];
  let dispose;
  // Constructing a texture is the GPU upload, so this records what each frame pays for.
  const pc = { basisInitialize() {}, ADDRESS_CLAMP_TO_EDGE: 1, Texture: class {
    constructor(device, { name, width, height }) {
      created.push(name);
      Object.assign(this, { width, height, _compressed: true, gpuSize: width * height, destroy: () => destroyed.push(name) });
    }
  } };
  const refresh = t.mock.fn();
  const app = { once(event, fn) {
    assert.equal(event, 'update');
    const timer = setTimeout(fn, 16);
    return { off: () => clearTimeout(timer) };
  }, graphicsDevice: { extCompressedTextureS3TC: supported }, loader: { getHandler(type) {
    assert.equal(type, 'texture');
    return { load({ load: url }, cb) { calls.push(url); loads.set(url, cb); } };
  } } };
  const globals = { Worker: class {}, document: { baseURI: 'https://example.org/review/' },
    requestAnimationFrame: () => { throw Error('Window frames may stop in immersive XR'); } };
  for (const [key, value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const cache = menuCovers({ app, context: { pc }, onDestroy: fn => { dispose = fn; } }, url => url, refresh, options);
  const arrive = (url, size) => loads.get(url)(null, { width: size, height: size, levels: [{ byteLength: size * size }] });
  const finish = (url, size) => { arrive(url, size); t.mock.timers.tick(16); };
  return { cache, dispose, calls, created, destroyed, arrive, finish, loads, refresh };
}

test('cover completions coalesce on the game update even without window frames', t => {
  const { cache, arrive: finish, refresh, dispose } = setup(t);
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
  t.mock.timers.tick(83);
  assert.deepEqual(calls, [variants.ktx256]);
  finish(variants.ktx256, 256);
  assert.equal(cache.small('original', variants).width, 256);
  t.mock.timers.tick(1);
  finish(variants.ktx512, 512);
  assert.equal(cache.hero(variants).width, 512);
  cache.select(null);
  assert.equal(cache.hero(variants), undefined);
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, []);
  dispose();
  assert.deepEqual(destroyed.sort(), [variants.ktx512, variants.ktx256].sort());
});

test('workout waits for both cover sizes and keeps them through swaps and after exit', async t => {
  const { cache, calls, finish, destroyed, dispose } = setup(t);
  const second = { ktx256: 'two-small', ktx512: 'two-large' };
  const maps = [variants, second].map(coverVariants => ({ coverVariants }));
  const commit = cache.beginRoute();
  let ready = false;
  const staging = cache.prepareWorkout(maps).then(() => { ready = true; });
  commit();
  finish(variants.ktx256, 256); finish(variants.ktx512, 512);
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
  assert.deepEqual(destroyed, []);
  dispose();
  assert.equal(destroyed.length, 4);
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

test('failed and timed-out loads fall back; late results never reach the GPU', t => {
  const { cache, loads, finish, created, dispose } = setup(t);
  cache.small('original', variants);
  loads.get(variants.ktx256)(new Error('network'));
  assert.equal(cache.small('original', variants), variants.png);
  const slow = { ...variants, ktx256: 'slow' };
  cache.small('original', slow);
  t.mock.timers.tick(6001);
  assert.equal(cache.small('original', slow), variants.png);
  finish('slow', 256);
  assert.deepEqual(created, []);
  dispose();
});

test('covers are downloaded once and reused across screens and visits', t => {
  const { cache, calls, dispose, destroyed, finish } = setup(t);
  cache.beginRoute()(); // Search
  cache.small('', variants);
  finish(variants.ktx256, 256);
  const tile = cache.small('', variants);
  for (let visit = 0; visit < 3; visit++) {
    cache.beginRoute()();
    t.mock.timers.tick(2000);
    assert.equal(cache.small('', variants), tile);
  }
  assert.deepEqual(calls, [variants.ktx256]);
  assert.deepEqual(destroyed, []);
  assert.equal(cache.stats().hits, 3);
  assert.equal(cache.stats().bytes, 256 * 256);
  dispose();
});

test('over the cap the least recently used covers go, never those on screen or during a fade', t => {
  const { cache, dispose, destroyed, finish } = setup(t, true, { capBytes: 2 * 256 * 256 });
  const show = names => { for (const ktx256 of names) cache.small('', { ktx256 }); };
  cache.beginRoute()();
  show(['a', 'b', 'c']);
  for (const url of ['a', 'b', 'c']) finish(url, 256);
  t.mock.timers.tick(2000);
  assert.deepEqual(destroyed, [], 'all three are on screen');
  cache.beginRoute(); // A failed screen build never commits.
  t.mock.timers.tick(2000);
  assert.deepEqual(destroyed, []);
  const next = cache.beginRoute();
  show(['a', 'd']);
  next();
  finish('d', 256);
  assert.deepEqual(destroyed, [], 'the outgoing page is still fading');
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, ['b', 'c']);
  assert.equal(cache.stats().bytes, 2 * 256 * 256);
  dispose();
});

test('cover uploads stay inside the per-frame budget and are published only once uploaded', t => {
  const { cache, arrive, created, refresh, dispose } = setup(t);
  const small = ['a', 'b', 'c', 'd', 'e'];
  for (const ktx256 of small) cache.small('', { ktx256 });
  for (const url of small) arrive(url, 256);
  const shown = () => small.filter(ktx256 => cache.small('', { ktx256 })).length;
  assert.equal(shown(), 0);
  assert.deepEqual(created, [], 'nothing is uploaded when the download lands');
  for (const expected of [2, 4, 5]) {
    t.mock.timers.tick(16);
    assert.equal(shown(), expected);
    assert.equal(created.length, expected);
  }
  assert.equal(refresh.mock.callCount(), 3);
  assert.equal(cache.stats().maxFrameUploadBytes, 2 * 256 * 256);
  // A 512 cover (256 KiB here) and two more small ones exceed the 384 KiB budget.
  cache.select({ ktx512: 'big' });
  t.mock.timers.tick(100);
  for (const ktx256 of ['f', 'g', 'h']) cache.small('', { ktx256 });
  arrive('f', 256); arrive('big', 512); arrive('g', 256);
  t.mock.timers.tick(16);
  assert.ok(cache.small('', { ktx256: 'f' }));
  assert.ok(cache.hero({ ktx512: 'big' }));
  assert.equal(cache.small('', { ktx256: 'g' }), null);
  t.mock.timers.tick(16);
  assert.ok(cache.small('', { ktx256: 'g' }));
  assert.ok(cache.stats().maxFrameUploadBytes <= 384 * 1024);
  dispose();
});

test('loads still in flight at a route change are kept, and a failed URL retries on a later visit', t => {
  const { cache, calls, loads, dispose, destroyed, finish } = setup(t);
  cache.beginRoute()();
  cache.small('', variants);
  cache.small('', { ktx256: 'broken' });
  cache.beginRoute()();
  t.mock.timers.tick(751);
  finish(variants.ktx256, 256);
  loads.get('broken')(new Error('network'));
  cache.beginRoute()();
  t.mock.timers.tick(751);
  assert.equal(cache.small('', variants).width, 256);
  cache.small('', { ktx256: 'broken' });
  assert.deepEqual(calls, [variants.ktx256, 'broken', 'broken']);
  assert.deepEqual(destroyed, []);
  dispose();
});

test('a timed-out URL stays reserved until its real callback, which is released', t => {
  const { cache, calls, created, dispose, finish } = setup(t);
  cache.small('', { ktx256: 'slow' });
  cache.beginRoute()();
  t.mock.timers.tick(6001);
  assert.equal(cache.small('original', { ktx256: 'slow' }), 'original');
  finish('slow', 256);
  assert.deepEqual(calls, ['slow']);
  assert.deepEqual(created, []);
  dispose();
});

test('downloads are capped and unstarted ones for a page that left are skipped', t => {
  const { cache, calls, dispose, finish } = setup(t);
  const names = ['a', 'b', 'c', 'd', 'e', 'f', 'obsolete', 'kept'];
  for (const ktx256 of names) cache.small('', { ktx256 });
  assert.equal(calls.length, 6);
  const preview = cache.beginRoute();
  cache.small('', { ktx256: 'kept' });
  preview();
  t.mock.timers.tick(751);
  finish('a', 256);
  assert.deepEqual(calls.slice(6), ['kept']);
  dispose();
});

test('the cap evicts in least-recently-used order and spares the workout and hero covers', async t => {
  const { cache, dispose, destroyed, finish } = setup(t, true, { capBytes: 3 * 256 * 256 });
  const visit = names => { const commit = cache.beginRoute(); for (const ktx256 of names) cache.small('', { ktx256 }); commit(); };
  visit(['a', 'b', 'c']);
  for (const url of ['a', 'b', 'c']) finish(url, 256);
  t.mock.timers.tick(751);
  visit(['a']); // b is now the oldest, then c.
  visit(['d']);
  finish('d', 256);
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, ['b']);
  visit(['e']);
  finish('e', 256);
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, ['b', 'c']);
  // A running workout and the selected hero stay, even though they are over the cap.
  cache.beginRoute()();
  const ready = cache.prepareWorkout([{ coverVariants: { ktx256: 'w', ktx512: 'W' } }]);
  cache.select({ ktx512: 'h' });
  t.mock.timers.tick(100);
  for (const [url, size] of [['w', 256], ['W', 512], ['h', 512]]) finish(url, size);
  await ready;
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, ['b', 'c', 'a', 'd', 'e']);
  assert.ok(cache.stats().bytes > cache.stats().capBytes);
  dispose();
});

test('the byte budget alone holds a second large cover back a frame', t => {
  const { cache, arrive, created, dispose } = setup(t);
  void cache.prepareWorkout([{ coverVariants: { ktx256: 'a', ktx512: 'A' } }, { coverVariants: { ktx256: 'b', ktx512: 'B' } }]);
  arrive('A', 512); arrive('B', 512); // 256 KiB each here: two exceed 384 KiB.
  t.mock.timers.tick(16);
  assert.deepEqual(created, ['A']);
  t.mock.timers.tick(16);
  assert.deepEqual(created, ['A', 'B']);
  dispose();
});

test('the selected hero stays pinned on a page that only reads it back', t => {
  const { cache, destroyed, finish, dispose } = setup(t, true, { capBytes: 0 });
  const hero = { ktx512: 'h' };
  cache.beginRoute()();
  cache.select(hero);
  t.mock.timers.tick(100);
  finish('h', 512);
  const next = cache.beginRoute();
  assert.ok(cache.hero(hero));
  next();
  t.mock.timers.tick(751);
  assert.deepEqual(destroyed, []);
  assert.ok(cache.hero(hero));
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
