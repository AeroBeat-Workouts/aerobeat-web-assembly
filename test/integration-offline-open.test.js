import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sha256Hex } from '@aerobeat/web-hash';
import { createOfflineOpening } from '../src/integration/offline-open.js';
import { offlineFiles } from '../scripts/offline-files.js';

const BASE = 'https://site.test/game/', source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8').replace(/^import .*web-hash';$/mu, '');
const sha = text => createHash('sha256').update(text).digest('hex');
const release = (id, extra = {}) => {
  const build = `assets/integration-${id.repeat(8)}.js`, files = { [build]: `game ${id}`, 'assets/tone.glb': 'same', 'assets/sky/a.webp': `sky ${id}`, 'assets/mediapipe/m.task': 'model', ...extra };
  return { build, site: { ...files, 'loader.js': `loader ${id}`, 'integration.html': `<script src="./${build}">`,
    'offline-files.json': JSON.stringify({ build, core: [build, 'assets/tone.glb'], camera: ['assets/mediapipe/m.task'], files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, sha(v)])) }) } };
};
function device(site) {
  const boxes = new Map([['aerobeat-workout-v1', new Map()]]), net = { site, up: true, asked: [], hang: false, before: null, now: 1e12, told: [] }; // The clock runs backwards.
  const box = data => ({ match: async key => data.get(String(key.url ?? key))?.clone(), put: async (key, value) => { data.set(String(key), new Response(await value.arrayBuffer(), { status: value.status })); } });
  const caches = { keys: async () => [...boxes.keys()], open: async name => { if (!boxes.has(name)) boxes.set(name, new Map()); return box(boxes.get(name)); }, delete: async name => boxes.delete(name) };
  const load = code => {
    const on = {}, self = { location: { href: `${BASE}offline-worker.js` }, addEventListener: (type, f) => { on[type] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} }, registration: { unregister: async () => { net.unregistered = true; } } };
    const fetch = async (request, { signal } = {}) => {
      const path = String(request.url ?? request).slice(BASE.length).split('?')[0]; net.asked.push(path); net.before?.(path);
      if (signal?.aborted) throw new DOMException('stopped', 'AbortError');
      if (net.hang) return new Promise(() => {});
      if (!net.up) throw new TypeError('no connection');
      if (net.redirect === path) return Object.defineProperty(new Response('moved'), 'redirected', { value: true });
      if (net.status?.[path]) return new Response('', { status: net.status[path] });
      return path in net.site ? new Response(net.site[path]) : new Response('', { status: 404 });
    };
    vm.runInNewContext(code, { self, caches, fetch, sha256Hex, URL, Response, AbortController, TextEncoder, Uint8Array, setTimeout: f => setTimeout(f, 5), clearTimeout, Date: { now: () => net.now-- }, Set, Map });
    const run = async (type, event) => { const waits = []; let answer; on[type]({ ...event, waitUntil: p => waits.push(p), respondWith: p => { answer = p; } }); await Promise.all(waits); return answer; };
    return { run, store: (build, more) => run('message', { data: { type: 'store', build, ...more }, source: { postMessage: m => net.told.push(m.type) } }),
      get: async (path, mode = 'cors', method = 'GET') => { const answer = await run('fetch', { request: { url: path.startsWith('http') ? path : BASE + path, method, mode, headers: new Headers() } }); return answer && (await answer).text(); } };
  };
  return { net, boxes, load, worker: load(source('offline-worker.js')), sets: () => [...boxes.keys()].filter(k => k.startsWith('aerobeat-game-')) };
}

test('after one online visit the page and its files open with no connection', async () => {
  const a = release('a'), { net, worker } = device(a.site);
  await worker.store(a.build, { loaded: ['assets/sky/a.webp'], camera: true });
  net.up = false;
  assert.equal(await worker.get('integration.html?x=1', 'navigate'), a.site['integration.html']);
  for (const path of [a.build, 'assets/tone.glb', 'assets/sky/a.webp', 'assets/mediapipe/m.task', 'loader.js']) assert.equal(await worker.get(path), a.site[path], path);
  net.up = true; net.hang = true;
  assert.equal(await worker.get('integration.html', 'navigate'), a.site['integration.html'], 'a site that never answers');
});

test('a new release shows on the next online open, and replaces the stored one only when complete', async () => {
  const a = release('a'), b = release('b'), { net, worker, sets } = device(a.site);
  await worker.store(a.build, { loaded: ['assets/sky/a.webp'] });
  net.site = b.site;
  assert.equal(await worker.get('integration.html', 'navigate'), b.site['integration.html']);
  net.before = path => { if (path === b.build) net.up = false; }; // The connection drops halfway.
  await worker.store(b.build);
  net.before = null; net.up = false;
  assert.equal(await worker.get('integration.html', 'navigate'), a.site['integration.html'], 'the old complete set stays');
  assert.equal(await worker.get(a.build), 'game a');
  net.up = true; net.asked.length = 0;
  await worker.store(b.build);
  assert.ok(!net.asked.includes('assets/tone.glb'), 'an unchanged file is not downloaded again');
  assert.equal(sets().length, 1);
  net.up = false;
  assert.equal(await worker.get('integration.html', 'navigate'), b.site['integration.html']);
});

test('a half-published release or a changed file is never switched to', async () => {
  const a = release('a'), b = release('b'), { net, worker } = device(a.site);
  await worker.store(a.build);
  net.site = { ...b.site, 'integration.html': a.site['integration.html'] }; // The page is published last.
  await worker.store(a.build);
  net.site = { ...b.site, 'assets/tone.glb': 'cut off' , [b.build]: 'cut off' };
  await worker.store(b.build);
  net.up = false;
  assert.equal(await worker.get('integration.html', 'navigate'), a.site['integration.html']);
});

test('an open page of the old release keeps its files while the new one is stored', async () => {
  const a = release('a'), b = release('b'), { net, worker } = device(a.site);
  await worker.store(a.build);
  net.site = b.site; await worker.store(a.build); net.up = false;
  assert.equal(await worker.get('integration.html', 'navigate'), b.site['integration.html']);
  assert.equal(await worker.get(a.build), 'game a');
});

test('a workout stops storing; the next try finishes it', async () => {
  const a = release('a'), { net, worker } = device(a.site);
  net.before = path => { if (path === a.build) void worker.run('message', { data: { type: 'pause' } }); };
  await worker.store(a.build);
  net.before = null; net.up = false;
  await assert.rejects(worker.get('integration.html', 'navigate'));
  net.up = true; await worker.store(a.build); net.up = false;
  assert.equal(await worker.get('integration.html', 'navigate'), a.site['integration.html']);
});

test('the API, other sites, writes and the publisher\'s live files bypass the worker', async () => {
  const { worker } = device(release('a').site);
  for (const args of [['https://api.test/v1/me'], ['https://site.test/other/x.js'], ['x', 'cors', 'POST'], ['latest.json'], ['status.json'], ['offline-files.json'], ['other.html', 'navigate']]) assert.equal(await worker.get(...args), undefined, args[0]);
});

test('the removal worker deletes only the stored game', async () => {
  const a = release('a'), d = device(a.site);
  await d.worker.store(a.build); assert.equal(d.sets().length, 1);
  await d.load(source('offline-worker-remove.js')).run('activate', {});
  assert.deepEqual([...d.boxes.keys()], ['aerobeat-workout-v1']); assert.equal(d.net.unregistered, true);
});

test('the build lists every file, and stores new ones for everyone unless named', () => {
  const dir = mkdtempSync(join(tmpdir(), 'offline-files-')), build = 'assets/integration-abcdefgh.js';
  const camera = ['pose_landmarker_lite.task', 'vision_bundle.js', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm'].map(f => `assets/mediapipe/${f}`);
  for (const file of [build, ...camera, 'assets/mediapipe/wasm/other.wasm', 'assets/sky/x.webp', 'assets/new-thing.glb', 'integration.html']) {
    mkdirSync(join(dir, file, '..'), { recursive: true });
    writeFileSync(join(dir, file), file === 'integration.html' ? `<script type="module" crossorigin src="./${build}"></script>` : file);
  }
  const list = offlineFiles(dir);
  assert.equal(list.build, build); assert.deepEqual(list.core, [build, 'assets/new-thing.glb']); assert.deepEqual(list.camera, camera);
  assert.equal(list.files['assets/sky/x.webp'], sha('assets/sky/x.webp')); assert.equal(list.files['integration.html'], undefined);
});

test('the page never asks for storing during a workout, nor again after the worker gave up', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = [], on = {}, worker = { postMessage: m => sent.push(m.type) }, old = { navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), document: Object.getOwnPropertyDescriptor(globalThis, 'document') };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true, userAgent: 'x', serviceWorker: { register: async () => ({}), ready: Promise.resolve({ active: worker }), addEventListener: (type, f) => { on[type] = f; } } } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { baseURI: `${BASE}integration.html`, querySelector: () => ({ src: `${BASE}assets/integration-aaaaaaaa.js` }) } });
  t.after(() => { for (const [key, was] of Object.entries(old)) if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key]; });
  const settle = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
  let menu = true; const opening = createOfflineOpening({ mayStore: () => menu });
  const home = async () => { opening.store(); t.mock.timers.tick(10_000); await settle(); };
  menu = false; await home(); assert.deepEqual(sent, [], 'Home redrawn while a workout starts');
  menu = true; await home(); assert.deepEqual(sent, ['store']);
  opening.pause(); await settle(); assert.deepEqual(sent, ['store', 'pause']);
  on.message({ data: { type: 'offline-gave-up' } }); await home(); assert.equal(sent.length, 2);
});

test('storing goes on without loader.js, but not when the site fails on it or the connection drops', async () => {
  const a = release('a');
  for (const [problem, opens] of [[net => { net.status = { 'loader.js': 404 }; }, true], [net => { net.status = { 'loader.js': 403 }; }, true], [net => { net.redirect = 'loader.js'; }, false], [net => { net.status = { 'loader.js': 503 }; }, false],
    [net => { net.before = path => { if (path === 'loader.js') net.up = false; }; }, false]]) {
    const { net, worker } = device(a.site); problem(net);
    await worker.store(a.build); net.before = null; net.up = false;
    const page = worker.get('integration.html', 'navigate');
    if (opens) assert.equal(await page, a.site['integration.html']); else await assert.rejects(page);
    assert.deepEqual(net.told, []);
  }
});

test('the worker gives up on a changed file, not on a drop', async () => {
  const a = release('a'), { net, worker } = device({ ...a.site, 'assets/tone.glb': 'cut off' });
  net.up = false; await worker.store(a.build); assert.deepEqual(net.told, []);
  net.up = true; await worker.store(a.build); assert.deepEqual(net.told, ['offline-gave-up']);
});

test('a site error on loader.js keeps the old complete release', async () => {
  const a = release('a'), b = release('b'), { net, worker } = device(a.site);
  await worker.store(a.build);
  net.site = b.site; net.status = { 'loader.js': 503 };
  await worker.store(b.build); net.up = false;
  assert.equal(await worker.get('integration.html', 'navigate'), a.site['integration.html']);
  assert.equal(await worker.get('loader.js'), a.site['loader.js']);
});
