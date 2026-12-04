// @ts-check
// Source-only private-review boundary. Browser import/UI are adapters; converter,
// binary export/import, persistence, asset reads and closed content loader are real.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bakeAuthoredVariantPlan, bakeAuthoredStanceActions, canonicalConverterProfile, convertDifficulty, createAeroWebContentAuthoringService, deriveBeatSaberSpawnTiming, exportConvertedPackages, inspectAuthoredPackageExport } from '@aerobeat/web-content-authoring';
import { createAeroContentRuntime } from '@aerobeat/web-content';

const version = '83257b769e0a8e00f607a88438ed6e4f1ae83b18';
let fixturePromise;
function fixture() { return fixturePromise ??= makeFixture(); }
async function makeFixture(sourceId = '15e09') {
  const durationMs = 60000;
  const timing = { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] };
  const policy = { cueLeadMs: 3000, recoveryMs: 500, maximumShiftMs: 0, minimumSpacingMs: 4000, beatStep: .25 };
  const sourceHash = `sha256:${'7'.repeat(64)}`;
  // Synthetic notes, not genuine15e09 acceptance. Matching the review source ID
  // exercises bootstrap routing, while a separately bound synthetic hash remains.
  const source = { colorNotes: [2, 28, 92].map((start, sourceIndex) => ({ start, cell: 5, hand: 'left', direction: 1, angleOffset: 0, sourceIndex })), bombNotes: [], obstacles: [], sliders: [], burstSliders: [] };
  const converted = await convertDifficulty(source, { difficulty: 'Easy', songToken: 'burn-the-house-down', songName: 'Synthetic Browser Import', bpm: 120,
    noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, spawnTiming: deriveBeatSaberSpawnTiming(120, 10, 1), sourceProvider: 'beatsaver', sourceId, sourceVersionHash: version,
    converterProfile: canonicalConverterProfile, sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: sourceHash, sourceDifficultyPath: 'Easy.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0', sourceDifficultyHash: sourceHash, notePalette: null });
  const audio = new Uint8Array([79, 103, 103, 83, 1, 2, 3]);
  const [normal] = await exportConvertedPackages({ bundle: { schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg', audioManifest: null,
    packages: [{ difficulty: 'Easy', packageId: converted.package.packageId, packageHash: converted.packageHash, package: converted.package }] }, song: audio });
  const metadata = await inspectAuthoredPackageExport(normal.bytes);
  const plan = (variant, seconds, cueLeadMs) => bakeAuthoredVariantPlan({ variant, timing, durationMs, occupiedIntervalsMs: [], policy: { ...policy, cueLeadMs }, actions: seconds.map((at, index) => ({ id: `${variant}-manual-${index}`, authoredBeat: at * 2 })) });
  const mixed = plan('mixed', [10, 40], 2400), ninety = plan('ninety', [18, 24], 600);
  const stanceActions = bakeAuthoredStanceActions({ timing, durationMs, actions: [{ id: 'stance', authoredBeat: 39, targetStance: 'right-front' }], mixedPlan: mixed, occupiedIntervalsMs: [], transitionPlans: [{ plan: mixed, recoveryMs: 500 }, { plan: ninety, recoveryMs: 500 }] });
  const annotations = { schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs, policy, lateJudgementMs: 1000, activityIntervalsMs: [],
    chartBindings: [{ packageId: metadata.packageId, packageHash: metadata.packageHash, chartIds: converted.package.charts.map(chart => chart.chartId).sort() }], plans: [mixed, ninety], stanceActions };
  return { normal, audio, annotations, packageId: metadata.packageId };
}

async function gameHarness(t, data) {
  const authoring = createAeroWebContentAuthoringService();
  const content = createAeroContentRuntime({ persistenceResolver: authoring });
  t.after(() => { content.destroy(); authoring.destroy(); });
  const calls = [], controls = [];
  class Control extends EventTarget {
    checked = true;
    constructor(field) { super(); this.addEventListener('change', event => { calls.push(['setting', field, this.checked, event.bubbles]); }); }
  }
  const previous = globalThis.HTMLInputElement;
  globalThis.HTMLInputElement = Control;
  t.after(() => { if (previous === undefined) delete globalThis.HTMLInputElement; else globalThis.HTMLInputElement = previous; });
  for (const field of ['kneeStrikesEnabled', 'spawnDistanceOverrideEnabled']) controls.push([field, new Control(field)]);
  const load = async key => { const held = await authoring.loadPackage(key); await content.loadPersistenceHandle(held.handle); };
  const game = {
    graph: { authoring, content }, lifecycleIntentTail: Promise.resolve(), libraryView: { collections: [] },
    shadowRoot: { querySelector: selector => controls.find(([field]) => selector.includes(`"${field}"`))?.[1] ?? null },
    async importBeatSaverById(...args) {
      calls.push(['import', ...args]);
      const imported = await authoring.importPackage(data.normal.bytes);
      await load(imported.defaultPackage.handle);
      return imported;
    },
    async refreshLibrary(generation, options) {
      calls.push(['refresh', options]);
      const collections = await authoring.listCollections();
      game.libraryView.collections = collections.map(entry => ({ ...entry, difficulties: entry.packages }));
      if (options.autoSelect === false) return;
      const collection = collections.find(entry => entry.collectionId === options.preferredCollectionId);
      assert.ok(collection, 'normal persisted library contains selected review collection');
      await load(collection.packages.find(entry => entry.packageId === data.packageId).packageKey);
    },
    async requestLibrarySelection(collectionId, packageId) {
      calls.push(['library-select', collectionId, packageId]);
      const collection = (await authoring.listCollections()).find(entry => entry.collectionId === collectionId);
      await load(collection.packages.find(entry => entry.packageId === packageId).packageKey);
    },
    async selectVariant(variantId) { calls.push(['variant', variantId]); await content.selectVariant(variantId); },
    async setWorkoutModifiers(value) { calls.push(['modifiers', value]); },
    async setAuthoredTransitionSelection(value) { calls.push(['authored', value]); }
  };
  return { game, authoring, content, calls, controls };
}

async function configure(game, annotations) {
  const { configureAuthoredTransitionReview } = await import('../src/private-authored-review-bootstrap.js');
  return configureAuthoredTransitionReview(game, annotations);
}

test('private bootstrap imports normally, attaches sidecar through closed exporter, retains all browser-owned notes/audio', async t => {
  const data = await fixture(), h = await gameHarness(t, data);
  const before = structuredClone(data.annotations);
  await configure(h.game, data.annotations);
  const imported = h.calls.find(call => call[0] === 'import');
  assert.equal(imported[1], '15e09');
  assert.equal(imported[2], version, 'never silently import latest map version');
  assert.equal(h.content.getSnapshot().state, 'ready');
  assert.equal(h.content.getSnapshot().packageId, data.packageId);
  assert.equal(h.content.getSnapshot().selectedVariant.mode, 'flow');
  assert.deepEqual(structuredClone(h.content.getMusicalVariants()), before);
  assert.deepEqual(data.annotations, before, 'attachment never rewrites the provided sidecar');
  assert.deepEqual(h.calls.filter(call => call[0] === 'authored'), [['authored', { packageId: data.packageId, mode: 'mixed', direction: 'ninety' }]]);
  assert.ok(h.controls.every(([, control]) => control.checked === false));
  assert.equal(h.calls.filter(call => call[0] === 'setting').length, 2);
  const modifiers = h.calls.find(call => call[0] === 'modifiers')[1];
  assert.equal(modifiers.seated, false); assert.equal(modifiers.oneHanded, null); assert.equal(modifiers.speed, 1); assert.equal(modifiers.mirror, false);
  const collections = await h.authoring.listCollections();
  const records = await Promise.all(collections.flatMap(collection => collection.packages.map(entry => h.authoring.loadPackage(entry.packageKey))));
  const original = records.find(record => !record.musicalVariants), annotated = records.find(record => record.musicalVariants);
  assert.ok(original); assert.ok(annotated, 'annotated collection persists normally instead of bypassing the library');
  assert.deepEqual(annotated.package, original.package, 'attachment preserves complete song/charts and exact package hash');
  assert.deepEqual(annotated.handle.packageHash, original.handle.packageHash);
  assert.deepEqual(annotated.assetPaths, original.assetPaths);
  for (const path of original.assetPaths) assert.deepEqual(await h.authoring.readAsset(annotated.handle, path), await h.authoring.readAsset(original.handle, path));
  await configure(h.game, data.annotations);
  assert.equal(h.calls.filter(call => call[0] === 'import').length, 1, 'profiled normal library download is reused rather than fetched again');
  assert.equal((await h.authoring.listCollections()).length, 2, 'closed identical attachment import is idempotent');
});

test('private attachment rebinds only validated local package hash, never the authored timeline', async t => {
  const data = await fixture(), h = await gameHarness(t, data);
  const oldBinding = structuredClone(data.annotations);
  oldBinding.chartBindings[0].packageHash = `sha256:${'8'.repeat(64)}`;
  const before = structuredClone(oldBinding);
  await configure(h.game, oldBinding);
  const held = structuredClone(h.content.getMusicalVariants());
  assert.deepEqual(held.chartBindings, data.annotations.chartBindings, 'normal profiled browser package supplies actual validated hash');
  assert.deepEqual(held.plans, before.plans);
  assert.deepEqual(held.stanceActions, before.stanceActions);
  assert.deepEqual(held.activityIntervalsMs, before.activityIntervalsMs);
  assert.deepEqual(oldBinding, before, 'approved source sidecar bytes/data are not rewritten');
});

test('private bootstrap refuses another chart set without changing normal browser-imported package', async t => {
  const data = await fixture(), h = await gameHarness(t, data);
  const wrong = structuredClone(data.annotations);
  wrong.chartBindings[0].chartIds[0] += '-other';
  await assert.rejects(configure(h.game, wrong), /chart|binding|match/i);
  assert.equal(h.calls.filter(call => call[0] === 'authored').length, 0);
  const collections = await h.authoring.listCollections();
  assert.equal(collections.length, 1);
  const held = await h.authoring.loadPackage(collections[0].packages[0].packageKey);
  assert.equal(held.musicalVariants, undefined);
});

test('private bootstrap refuses wrong BeatSaver source despite matching package ID and chart set', async t => {
  const data = await makeFixture('15e0a'), h = await gameHarness(t, data);
  await assert.rejects(configure(h.game, data.annotations), /original pinned BeatSaver Easy source/i);
  assert.equal(h.calls.filter(call => call[0] === 'authored').length, 0);
  const collections = await h.authoring.listCollections();
  assert.equal(collections.length, 1);
  const held = await h.authoring.loadPackage(collections[0].packages[0].packageKey);
  assert.equal(held.package.packageId, (await fixture()).packageId);
  assert.deepEqual(held.package.charts.map(chart => chart.chartId), (await fixture()).annotations.chartBindings[0].chartIds);
  assert.equal(held.musicalVariants, undefined, 'wrong source never gains the manual annotation attachment');
});

async function files(root) {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async entry => entry.isDirectory() ? (await files(join(root, entry.name))).map(path => `${entry.name}/${path}`) : [entry.name]));
  return nested.flat().sort();
}

test('private packaging adds sidecar and bundled entry only; normal app entry never imports private bootstrap', async t => {
  const { packageAuthoredTransitionReview } = await import('../scripts/build-authored-transition-review.js');
  const root = await mkdtemp(join(tmpdir(), 'aerobeat-sidecar-review-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dist = join(root, 'dist'); await mkdir(join(dist, 'assets'), { recursive: true });
  const normalHtml = '<!doctype html><body><aero-game></aero-game><script type="module" src="./assets/game.js"></script></body>';
  await writeFile(join(dist, 'index.html'), normalHtml);
  await writeFile(join(dist, 'assets/game.js'), '// ordinary game fixture\n');
  // CLI's separate Vite library build supplies this file before packaging. This
  // fixture tests only the exported packaging step, not Vite/browser execution.
  await writeFile(join(dist, 'private-authored-review-bootstrap.js'), '// prebuilt private entry fixture\n');
  const sourceHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(sourceHtml, /private-authored-review|musical-variants\.json|transition-review\.aeropkg/);
  const sidecar = join(root, 'musical-variants.json'), bytes = JSON.stringify((await fixture()).annotations, null, 2);
  await writeFile(sidecar, bytes);
  await packageAuthoredTransitionReview(dist, sidecar);
  const written = await files(dist);
  assert.ok(written.includes('musical-variants.json'));
  assert.equal(await readFile(join(dist, 'musical-variants.json'), 'utf8'), bytes, 'copy JSON bytes without rewriting authored cues');
  assert.ok(written.some(path => path.includes('private-authored-review') && path.endsWith('.js')));
  assert.ok(written.every(path => !/\.(?:aeropkg|ogg|egg|mp3|wav|zip|dat)$/i.test(path)), 'no song package, audio or Beat Saber chart is published');
  const jsonFiles = written.filter(path => path.endsWith('.json'));
  assert.deepEqual(jsonFiles, ['musical-variants.json'], 'no converted song/chart JSON assets accompany the sidecar');
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  assert.match(html, /private-authored-review/);
  assert.equal(await readFile(join(dist, 'assets/game.js'), 'utf8'), '// ordinary game fixture\n');
  assert.equal(await readFile(new URL('../index.html', import.meta.url), 'utf8'), sourceHtml, 'private packaging does not edit normal entry');
  assert.deepEqual(written, ['assets/game.js', 'index.html', 'musical-variants.json', 'private-authored-review-bootstrap.js']);
});

test('private packaging refuses former song binary and unknown sidecar fields before touching dist', async t => {
  const { packageAuthoredTransitionReview } = await import('../scripts/build-authored-transition-review.js');
  const root = await mkdtemp(join(tmpdir(), 'aerobeat-sidecar-reject-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dist = join(root, 'dist'); await mkdir(dist);
  const html = '<body>normal entry</body>';
  await writeFile(join(dist, 'index.html'), html);
  const binary = join(root, 'review.aeropkg');
  await writeFile(binary, (await fixture()).normal.bytes);
  assert.throws(() => packageAuthoredTransitionReview(dist, binary));
  const unknown = join(root, 'unknown.json');
  await writeFile(unknown, JSON.stringify({ ...(await fixture()).annotations, songPackage: 'must-not-ship' }));
  assert.throws(() => packageAuthoredTransitionReview(dist, unknown));
  assert.deepEqual(await files(dist), ['index.html']);
  assert.equal(await readFile(join(dist, 'index.html'), 'utf8'), html);
});
