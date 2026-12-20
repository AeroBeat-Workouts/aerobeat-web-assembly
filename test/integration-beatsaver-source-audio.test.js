import assert from 'node:assert/strict';
import test from 'node:test';
import { AeroBeatSaverVendorService } from '@aerobeat/web-vendor-beatsaver';
import { acquireBeatSaverSourceAudio } from '../src/integration/beatsaver-source-audio.js';
import { sourceAudioFixture } from './source-audio-fixture.js';

async function setup(t) {
  const { bundle: { audioManifest: manifest }, archive, audio } = await sourceAudioFixture();
  const entries = new Map();
  const cache = {
    match: async key => entries.get(key)?.clone(),
    put: async (key, response) => entries.set(key, response),
    keys: async () => Array.from(entries.keys(), url => new Request(url)),
    delete: async request => entries.delete(request.url)
  };
  const previous = globalThis.caches;
  globalThis.caches = { open: async name => { assert.equal(name, 'aerobeat-workout-v1'); return cache; } };
  t.after(() => { if (previous) globalThis.caches = previous; else delete globalThis.caches; });
  const vendor = new AeroBeatSaverVendorService();
  const downloads = t.mock.method(vendor.transport, 'getBytes', async () => archive.slice());
  const options = { mapId: manifest.source.mapId, vendor };
  const load = () => acquireBeatSaverSourceAudio(manifest, options);
  return { cache, entries, manifest, options, audio, downloads, load };
}

test('fresh module reuses only verified original bytes and replaces corrupt hits', async t => {
  const { entries, manifest, options, audio, downloads, load } = await setup(t);
  assert.deepEqual(await load(), audio);
  const [key] = entries.keys();
  assert.ok(key.includes(manifest.source.sourceVersionHash) && key.includes(manifest.verify.sha256));
  const restart = await import('../src/integration/beatsaver-source-audio.js?restart');
  assert.deepEqual(await restart.acquireBeatSaverSourceAudio(manifest, options), audio);
  assert.equal(downloads.mock.callCount(), 1);
  const corrupt = audio.slice(); corrupt[0] ^= 1;
  entries.set(key, new Response(corrupt));
  assert.deepEqual(await load(), audio);
  assert.deepEqual(await load(), audio);
  assert.equal(downloads.mock.callCount(), 2);
  await assert.rejects(acquireBeatSaverSourceAudio(manifest, { ...options, mapId: 'aaaa' }), /identity/);
  manifest.source.entry = 'decoy.ogg';
  await assert.rejects(load(), /entry/);
  assert.equal(entries.size, 1);
});

test('eviction is limited to encoded tracks and quota failures leave playback available', async t => {
  const { cache, entries, audio, downloads, load } = await setup(t);
  await load();
  const [key] = entries.keys();
  entries.clear();
  const cover = 'https://example.org/cover';
  entries.set(cover, new Response());
  for (let i = 0; i < 16; i++) entries.set(`${key}-${i}`, new Response());
  assert.deepEqual(await load(), audio);
  assert.equal(entries.size, 17);
  assert.ok(entries.has(cover) && entries.has(key) && !entries.has(`${key}-0`));
  entries.delete(key);
  cache.put = async () => { throw new DOMException('full', 'QuotaExceededError'); };
  assert.deepEqual(await load(), audio);
  assert.equal(downloads.mock.callCount(), 3);
});

test('abort during cache lookup does not fall through to the provider', { timeout: 2000 }, async t => {
  const { cache, options, downloads, load } = await setup(t);
  const controller = new AbortController();
  options.signal = controller.signal;
  cache.match = () => { controller.abort(); return new Promise(() => {}); };
  await assert.rejects(load(), { name: 'AbortError' });
  assert.equal(downloads.mock.callCount(), 0);
});
