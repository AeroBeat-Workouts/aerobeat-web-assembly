// @ts-check
// Synthetic source fixture through real conversion/export/import/content APIs.
// Not the pending producer package, a built browser or Quest acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bakeAuthoredVariantPlan, convertDifficulty, createAeroWebContentAuthoringService, deriveBeatSaberSpawnTiming, exportConvertedPackages } from '@aerobeat/web-content-authoring';
import { createAeroContentRuntime } from '@aerobeat/web-content';
import { createAeroGameplaySessionCoordinator } from '@aerobeat/web-gameplay';
import { normalizeAuthoredTransitionSelection, assertAuthoredTransitionInput, prepareAuthoredTransitionContent, authoredTransitionCapabilities } from '../src/authored-transition-runtime.js';
import { importLaneChangeReview } from '../src/private-lane-change-review-bootstrap.js';
import { packageLaneChangeReview } from '../scripts/build-lane-change-review.js';

let fixturePromise, v4FixturePromise;
function fixture() { return fixturePromise ??= makeFixture(); }
function v4Fixture() { return v4FixturePromise ??= makeFixture(true); }
async function makeFixture(laneTurns = false) {
  const sourceHash = `sha256:${'7'.repeat(64)}`;
  const source = { colorNotes: [{ start: 2, cell: 5, hand: 'left', direction: 1, angleOffset: 0, sourceIndex: 0 }], bombNotes: [], obstacles: [], sliders: [], burstSliders: [] };
  const converted = await convertDifficulty(source, { difficulty: 'Easy', songToken: 'synthetic-lane-import', songName: 'Synthetic Lane Import', bpm: 120,
    noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, spawnTiming: deriveBeatSaberSpawnTiming(120, 10, 1), sourceProvider: 'synthetic', sourceId: 'synthetic-lane-import', sourceVersionHash: 'source-v1',
    sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: sourceHash, sourceDifficultyPath: 'Easy.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0', sourceDifficultyHash: sourceHash, notePalette: null });
  const timing = { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] };
  const policy = { cueLeadMs: 600, recoveryMs: 500, maximumShiftMs: 0, minimumSpacingMs: 2000, beatStep: .25 };
  const fullCircle = bakeAuthoredVariantPlan({ variant: 'full-circle', timing, durationMs: 60000, occupiedIntervalsMs: [], policy,
    actions: Array.from({ length: 12 }, (_, i) => ({ id: `turn-${i}`, authoredBeat: 20 + i * 8 })) });
  assert.equal(fullCircle.transitions.length, 12);
  const clocks = [1, 3, 6, 5, 3, 12], leads = [600, 2600, 3600, 600, 2600, 3600];
  const heading = laneTurns ? { variant: 'lane-turns', initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: clocks.map((clockPosition, i) => {
    const sourceCandidateId = `turn-${i}`, cutTimeMs = (i + 1) * 8000;
    return { id: `lane-turns:authored:${sourceCandidateId}`, sourceCandidateId, sourceCandidateKind: 'authored', cueTimeMs: cutTimeMs - leads[i], cutTimeMs, authoredBeat: cutTimeMs / 500, state: { clockPosition, headingDegrees: (clockPosition % 12) * 30 } };
  }) } : fullCircle;
  const { cueLeadMs: _legacyLead, ...v4Policy } = policy;
  const annotations = { schema: 'aerobeat.musical-variants', schemaVersion: laneTurns ? 4 : 3, plannerVersion: laneTurns ? '4.0.0' : '3.0.0', durationMs: 60000, policy: laneTurns ? v4Policy : policy, lateJudgementMs: 1000, activityIntervalsMs: [],
    chartBindings: [{ packageId: converted.package.packageId, packageHash: converted.packageHash, chartIds: converted.package.charts.map(chart => chart.chartId).sort() }], plans: [heading], stanceActions: [] };
  const audio = new Uint8Array([79, 103, 103, 83, 1, 2, 3]);
  const exportWith = async musicalVariants => {
    const [result] = await exportConvertedPackages({ bundle: { schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg', audioManifest: null,
      packages: [{ difficulty: 'Easy', packageId: converted.package.packageId, packageHash: converted.packageHash, package: converted.package }], ...(musicalVariants ? { musicalVariants } : {}) }, song: audio });
    return result.bytes;
  };
  return { bytes: await exportWith(annotations), plain: await exportWith(null), empty: await exportWith({ ...annotations, plans: [{ ...heading, transitions: [] }] }), package: converted.package, annotations, audio };
}

async function harness(t) {
  const authoring = createAeroWebContentAuthoringService();
  const content = createAeroContentRuntime({ persistenceResolver: authoring });
  t.after(() => { content.destroy(); authoring.destroy(); });
  const calls = [];
  const game = {
    graph: { authoring, content }, connectedGeneration: 1, lifecycleIntentTail: Promise.resolve(), shadowRoot: null,
    locked: false, selection: null,
    getWorkoutModifiersSnapshot() { return { locked: this.locked }; },
    async setAuthoredTransitionSelection(value) { if (this.locked) throw new Error('locked'); this.selection = normalizeAuthoredTransitionSelection(value); calls.push(['selection', this.selection]); },
    async refreshLibrary(generation, options) { calls.push(['refresh', generation, options]); await authoring.listCollections(); },
    async requestLibrarySelection(collectionId, packageId) {
      calls.push(['library', collectionId, packageId]);
      const collection = (await authoring.listCollections()).find(entry => entry.collectionId === collectionId);
      const target = collection.packages.find(entry => entry.packageId === packageId);
      const loaded = await authoring.loadPackage(target.packageKey);
      await content.loadPersistenceHandle(loaded.handle);
    },
    async selectVariant(variantId) { calls.push(['variant', variantId]); await content.selectVariant(variantId); },
    async setWorkoutModifiers(value) { calls.push(['modifiers', value]); }
  };
  return { game, calls, authoring, content };
}

test('local bytes import unchanged through actual persistence and closed content; real default package is selected', async t => {
  const data = await fixture(), h = await harness(t), before = data.bytes.slice();
  const result = await importLaneChangeReview(h.game, data.bytes);
  assert.deepEqual(data.bytes, before);
  assert.deepEqual(result, { packageId: data.package.packageId, transitionCount: 12 });
  assert.deepEqual(h.game.selection, { packageId: result.packageId, mode: null, direction: 'full-circle' });
  assert.equal(h.content.getSnapshot().state, 'ready');
  assert.equal(h.content.getSnapshot().selectedVariant.rulesetId, 'flow_colliders_v1');
  assert.deepEqual(structuredClone(h.content.getMusicalVariants().plans), data.annotations.plans);
  const collection = (await h.authoring.listCollections())[0];
  const loaded = await h.authoring.loadPackage(collection.packages[0].packageKey);
  assert.deepEqual(structuredClone(loaded.package.charts), data.package.charts, 'all delivered charts remain unchanged');
  assert.deepEqual((await h.authoring.exportPackage(loaded.handle)).bytes, data.bytes, 'the complete imported package round trips byte-for-byte');
  const audioPath = loaded.assetPaths.find(path => path.endsWith('.ogg'));
  assert.ok(audioPath);
  assert.deepEqual(await h.authoring.readAsset(loaded.handle, audioPath), data.audio);
  assert.deepEqual(h.calls.map(call => call[0]), ['selection', 'refresh', 'library', 'modifiers', 'variant', 'selection']);
  assert.deepEqual(h.calls[1][2], { autoSelect: false });
  assert.equal(h.calls[2][2], result.packageId);
  assert.throws(() => assertAuthoredTransitionInput(h.game.selection, false), /VR/);
  assert.doesNotThrow(() => assertAuthoredTransitionInput(h.game.selection, true));
});

test('v4 bytes bind the same variable-warning lane-turns plan through closed import and real native streams', async t => {
  const data = await v4Fixture(), h = await harness(t), before = data.bytes.slice();
  const result = await importLaneChangeReview(h.game, data.bytes);
  assert.deepEqual(result, { packageId: data.package.packageId, transitionCount: 6 });
  assert.deepEqual(data.bytes, before);
  assert.deepEqual(h.game.selection, { packageId: result.packageId, mode: null, direction: 'lane-turns' });
  const capabilities = authoredTransitionCapabilities(h.content, h.game.selection, false);
  assert.deepEqual(capabilities.loadedPlans, ['lane-turns']);
  assert.deepEqual(capabilities.supportedPlans, ['lane-turns']);
  assert.equal(authoredTransitionCapabilities(h.content, null, false).selection, null);
  assert.throws(() => assertAuthoredTransitionInput(h.game.selection, false), /VR/);
  for (const rulesetId of ['flow_colliders_v1', 'boxing_collider_v1', 'boxing_collider_vr_v1']) {
    const variant = h.content.getSnapshot().variants.find(entry => entry.rulesetId === rulesetId && !entry.modifierIds.length);
    assert.ok(variant, rulesetId);
    await h.content.selectVariant(variant.variantId);
    const prepared = await prepareAuthoredTransitionContent(h.content, { selection: h.game.selection, xr: true });
    assert.equal(prepared.headingPlan, h.content.getMusicalVariants().plans[0], 'the exact loaded plan reaches the SDK adapter');
    assert.deepEqual(structuredClone(prepared.headingPlan), data.annotations.plans[0], 'no duration translation, new fields or microstep conversion');
    assert.equal(prepared.modePlan, null);
    assert.equal(prepared.initial.selectedVariant.rulesetId, rulesetId);
    assert.deepEqual(prepared.timeline.cues.map(cue => cue.endMs - cue.startMs), [600, 2600, 3600, 600, 2600, 3600]);
    const game = createAeroGameplaySessionCoordinator();
    try {
      game.configureContent({ packageId: prepared.initial.packageId, selectedVariant: prepared.initial.selectedVariant, resolvedEvents: prepared.initial.resolvedEvents });
      game.configureAuthoredHeadingPlan(prepared.headingPlan);
      for (const cut of prepared.headingPlan.transitions) {
        game.seekTo(cut.cutTimeMs);
        assert.deepEqual(game.getSnapshot().authoredHeadingPlan.currentState, structuredClone(cut.state));
      }
      game.seekTo(0);
      assert.deepEqual(game.getSnapshot().authoredHeadingPlan.currentState, { clockPosition: 12, headingDegrees: 0 });
    } finally { game.destroy(); }
  }
  const empty = await harness(t);
  await assert.rejects(importLaneChangeReview(empty.game, data.empty), /nonempty lane-turns/);
  assert.equal(empty.game.selection, null);
});

test('missing or empty full-circle plans reject before selecting content, without claiming readiness', async t => {
  const data = await fixture();
  for (const bytes of [data.plain, data.empty]) {
    const h = await harness(t);
    await assert.rejects(importLaneChangeReview(h.game, bytes), /nonempty full-circle/);
    assert.equal(h.game.selection, null);
    assert.equal(h.calls.some(call => call[0] === 'library'), false);
    assert.equal(h.content.getSnapshot().state, 'idle');
  }
});

test('closed importer errors and native run locks are not bypassed', async t => {
  const h = await harness(t);
  await assert.rejects(importLaneChangeReview(h.game, new Uint8Array([1, 2, 3])));
  assert.equal(h.game.selection, null);
  h.game.locked = true;
  const before = h.calls.length;
  await assert.rejects(importLaneChangeReview(h.game, (await fixture()).bytes), /End the current run/);
  assert.equal(h.calls.length, before);
});

test('connection replacement during import cannot bind the stale result', async t => {
  const h = await harness(t), original = h.authoring.importPackage.bind(h.authoring);
  h.game.graph.authoring = { ...h.authoring, async importPackage(bytes) { const result = await original(bytes); h.game.connectedGeneration += 1; return result; } };
  await assert.rejects(importLaneChangeReview(h.game, (await fixture()).bytes), /connection changed/);
  assert.equal(h.game.selection, null);
  assert.equal(h.calls.some(call => call[0] === 'library'), false);
});

test('private packaging adds only its own bootstrap and no media/sidecar', async t => {
  const dist = await mkdtemp(join(tmpdir(), 'lane-import-entry-'));
  t.after(() => rm(dist, { recursive: true, force: true }));
  await writeFile(join(dist, 'index.html'), '<html><body><aero-game></aero-game></body></html>');
  packageLaneChangeReview(dist);
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  assert.match(html, /src="\.\/private-lane-change-review-bootstrap\.js"/);
  assert.doesNotMatch(html, /private-authored-review-bootstrap|musical-variants|\.aeropkg/);
  assert.deepEqual(await readdir(dist), ['index.html']);
  await writeFile(join(dist, 'index.html'), '<html>');
  assert.throws(() => packageLaneChangeReview(dist), /body close/);
});
