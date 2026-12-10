// @ts-check
// Source-only FINAL v1 synthetic Ogg fixtures, not playable audio/device proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApiContent } from '../src/integration/api-content.js';
import { serverFinalFixture } from './server-final-fixture.js';

function deferred() {
  let resolve;
  const promise = new Promise(yes => { resolve = yes; });
  return { promise, resolve };
}
const turn = () => new Promise(resolve => setImmediate(resolve));
const map = { id: 'preview-map', provider: 'beatsaver', mapId: 'preview-map', songName: 'Preview song' };
const recipe = (mode = 'flow', lane = 'off', knees = false) => ({ musicalVariants: { profile: 'selected-v1', mode, lane, knees } });
async function harness({ fetchResponse } = {}) {
  const { bundle, audio } = await serverFinalFixture('preview-exact-package');
  const http = [], imports = [], signedUrl = 'https://audio.example/preview-final.ogg?signature=unit-signed';
  const selection = { collectionId: 'preview-exact-collection', packageId: bundle.packages[0].packageId };
  const game = { graph: { vendor: {
    getMapById: () => assert.fail('no vendor metadata'),
    acquireVersion: () => assert.fail('no Preview or Workout ZIP'),
  } }, async prepareConvertedSong(received, bytes, identity, options) {
    assert.deepEqual(received, bundle); assert.deepEqual(bytes, audio);
    imports.push({ received, bytes, identity, options }); return selection;
  } };
  const finalFor = selected => ({ state: 'done', chartKey: 'preview-exact-chart', packageSha256: 'preview-exact-digest', selectedMusicalProfile: selected });
  const content = createApiContent({ game, say() {}, signedIn: () => true, getToken: () => 'unit-preview-token', fetch: async (input, options = {}) => {
    const url = new URL(input), body = options.body ? JSON.parse(options.body) : null;
    http.push({ url, options, body });
    assert.equal(options.headers.authorization, url.href === signedUrl ? undefined : 'Bearer unit-preview-token');
    if (fetchResponse) {
      const response = fetchResponse(url, options, body, { bundle, audio, finalFor });
      if (response !== undefined) return response;
    }
    if (url.href === signedUrl) return new Response(audio, { headers: { 'content-length': String(audio.length) } });
    if (options.method === 'POST') return Response.json(finalFor(body.recipe.musicalVariants));
    if (url.pathname.endsWith('/package')) return Response.json(bundle);
    if (url.pathname.endsWith('/audio')) {
      assert.equal(url.searchParams.get('as'), 'url', 'never follow a direct API audio redirect');
      return Response.json({ url: signedUrl });
    }
    return Response.json(finalFor(JSON.parse(url.searchParams.get('musicalVariants'))));
  } });
  return { content, bundle, audio, selection, http, imports, signedUrl };
}
const prepare = (h, selected = recipe(), options = {}) => h.content.prepare(map, 'daily', { recipe: selected, background: false, ...options });

test('Preview API has no warming ports and app never invokes removed Preview acquisition', async () => {
  const h = await harness();
  assert.equal('prefetchAudio' in h.content, false);
  assert.equal('clearPreviewAudio' in h.content, false);
  const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /\b(?:prefetchAudio|clearPreviewAudio)\b/);
  const apiSource = readFileSync(new URL('../src/integration/api-content.js', import.meta.url), 'utf8');
  assert.doesNotMatch(apiSource, /vorbis-encoder|decodeAudio|encodeVorbis|acquireVersion/);
  assert.match(apiSource, /renderGeneratedSong\(\{\s*bundle,\s*audio\s*\}\)/);
  await turn(); assert.equal(h.http.length, 0); assert.equal(h.imports.length, 0);
});

test('Workout alone requests exact selected FINAL v1 assets without vendor or codec work', async () => {
  const h = await harness(), selected = recipe('mixed', '360', true), progress = [];
  const result = await prepare(h, selected, { onProgress: value => progress.push(value) });
  assert.deepEqual(result, { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.deepEqual(h.http[0].body, { provider: map.provider, mapId: map.mapId, via: 'daily', recipe: selected });
  for (const call of h.http.slice(1).filter(call => call.url.origin === h.http[0].url.origin)) assert.equal(call.url.searchParams.get('musicalVariants'), JSON.stringify(selected.musicalVariants));
  const audioLookup = h.http.filter(call => call.url.pathname.endsWith('/audio'));
  assert.equal(audioLookup.length, 1);
  assert.equal(audioLookup[0].url.searchParams.get('as'), 'url');
  const s3 = h.http.filter(call => call.url.href === h.signedUrl);
  assert.equal(s3.length, 1);
  assert.equal(s3[0].options.headers.authorization, undefined);
  assert.equal(s3[0].url.searchParams.has('musicalVariants'), false, 'selector belongs to authorized API lookup, not signed S3 query');
  assert.equal(h.imports.length, 1);
  assert.deepEqual(h.imports[0].identity, { sourceProvider: map.provider, sourceId: map.mapId, songName: h.imports[0].identity.songName });
  assert.ok(progress.some(value => value.phase === 'download' && value.loadedBytes === 128 && !('totalBytes' in value)));
  assert.ok(progress.every(value => Object.isFrozen(value) && !('percent' in value)));
});

for (const phase of ['picks', 'audio-url', 'audio-bytes']) test(`Workout cancellation during ${phase} ignores late responses without retry/import`, { timeout: 2000 }, async () => {
  const entered = deferred(), response = deferred();
  const h = await harness({ fetchResponse: (url, options) => {
    if ((phase === 'picks' && options.method === 'POST') || (phase === 'audio-url' && url.pathname.endsWith('/audio')) || (phase === 'audio-bytes' && url.origin === 'https://audio.example')) {
      entered.resolve(); return response.promise;
    }
  } });
  const controller = new AbortController(), reason = new DOMException('cancel workout', 'AbortError');
  const pending = prepare(h, recipe(), { signal: controller.signal });
  const rejected = assert.rejects(pending, error => error === reason);
  await entered.promise; controller.abort(reason); await rejected;
  assert.ok(h.http.every(call => call.options.signal === controller.signal));
  response.resolve(phase === 'audio-url' ? Response.json({ url: h.signedUrl }) : phase === 'audio-bytes' ? new Response(h.audio) : Response.json({ state: 'done', chartKey: 'late', packageSha256: 'late', selectedMusicalProfile: recipe().musicalVariants }));
  await turn(); assert.equal(h.imports.length, 0);
  assert.equal(h.http.length, phase === 'picks' ? 1 : phase === 'audio-url' ? 4 : 5);
});

for (const mutation of ['legacy', 'lead', 'gain']) test(`non-final ${mutation} metadata visibly rejects before audio/import without fallback`, async () => {
  const h = await harness();
  if (mutation === 'legacy') h.bundle.audioManifest.source.serverDelivered = false;
  if (mutation === 'lead') h.bundle.audioManifest.edits.leadSeconds = 1;
  if (mutation === 'gain') h.bundle.audioManifest.edits.gainDb = -3;
  await assert.rejects(prepare(h), /server.final|final.audio|server.delivered|immutable/i);
  assert.equal(h.http.some(call => call.url.pathname.endsWith('/audio')), false);
  assert.equal(h.imports.length, 0);
});

test('selected denial never acquires audio/imports or retries ordinary generation', async () => {
  const h = await harness({ fetchResponse: (_url, options) => options.method === 'POST' ? Response.json({ message: 'selected denied' }, { status: 403 }) : undefined });
  await assert.rejects(prepare(h), /selected denied/);
  assert.equal(h.http.length, 1); assert.equal(h.imports.length, 0);
});

for (const target of ['url', 'bytes']) test(`server signed audio ${target} transport failure remains visible and permits explicit normal retry only`, async () => {
  let attempts = 0;
  const h = await harness({ fetchResponse: url => {
    if ((target === 'url' ? url.pathname.endsWith('/audio') : url.origin === 'https://audio.example') && ++attempts === 1) throw new TypeError('server audio network failure');
  } });
  await assert.rejects(prepare(h), /server audio network failure/);
  assert.equal(attempts, 1); assert.equal(h.imports.length, 0);
  assert.deepEqual(await prepare(h), { ...h.selection, chartKey: 'preview-exact-chart' });
  assert.equal(attempts, 2); assert.equal(h.imports.length, 1);
});
