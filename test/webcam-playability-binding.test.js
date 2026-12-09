// @ts-check
// Production authoring -> import -> content binding, with opt-in genuine live GET.
// No browser, rendered collision, or calibrated physical reach claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { convertDifficulty, deriveBeatSaberSpawnTiming, createMemoryPersistenceAdapter, createAeroWebContentAuthoringService } from '@aerobeat/web-content-authoring';
import { materializeConvertedSong } from '../src/integration/package-import-worker.js';
import { createAeroContentRuntime } from '@aerobeat/web-content';
import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
const audioBytes = new TextEncoder().encode('source-only audio asset');
const audioHash = `sha256:${createHash('sha256').update(audioBytes).digest('hex')}`;

async function importAndBind(converted, t) {
  const store = createMemoryPersistenceAdapter();
  const authoring = createAeroWebContentAuthoringService({ persistence: store });
  const runtime = createAeroContentRuntime({ persistenceResolver: authoring });
  t.after(() => { runtime.destroy(); authoring.destroy(); store.destroy(); });
  const bundle = {
    schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg',
    packages: [{ difficulty: 'Easy', packageId: converted.package.packageId, packageHash: converted.packageHash, package: converted.package }]
  };
  const selection = await materializeConvertedSong(bundle, audioBytes, { sourceProvider: 'synthetic', sourceId: 'reach-binding', songName: 'Reach binding' }, store);
  const collection = await authoring.getCollection(selection.collectionId);
  const loaded = await authoring.loadPackage(collection.packages[0].packageKey);
  await runtime.loadPersistenceHandle(loaded.handle);
  return runtime;
}

const options = {
  audioPath: 'song.ogg', audioContentHash: audioHash,
  difficulty: 'Easy', songToken: 'webcam-playability-binding', songName: 'Reach binding', bpm: 120,
  noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 0, spawnTiming: deriveBeatSaberSpawnTiming(120, 10, 0),
  sourceProvider: 'synthetic', sourceId: 'reach-binding', sourceVersionHash: '0'.repeat(40),
  sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: `sha256:${'0'.repeat(64)}`,
  sourceDifficultyPath: 'Easy.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0',
  sourceDifficultyHash: `sha256:${'0'.repeat(64)}`, notePalette: null
};
const note = (placement, hand, sourceIndex, start = 4) => ({
  cell: (2 - Math.floor(placement / 4)) * 4 + placement % 4, hand, sourceIndex, start, direction: 8
});
const summary = colorNotes => ({ colorNotes, bombNotes: [], obstacles: [], sliders: [], burstSliders: [] });

for (const [left, right] of [[11, 8], [2, 9]]) {
  test(`pinned conversion and actual runtime bind crossed Flow L${left}/R${right} to same-side hands`, async t => {
    const input = summary([note(left, 'left', 0), note(right, 'right', 1)]);
    const before = structuredClone(input);
    const converted = await convertDifficulty(input, options);
    const runtime = await importAndBind(converted, t);
    const snapshot = runtime.getSnapshot();
    assert.equal(snapshot.state, 'ready');
    const events = snapshot.resolvedEvents.filter(event => event.authoredBeat.type === 'note');
    assert.deepEqual(events.map(event => [event.authoredBeat.hand, event.authoredBeat.placement]), [['left', right], ['right', left]]);
    assert.ok(events.every(event => event.centerTimestampMs === 2000));
    assert.deepEqual(input, before, 'raw provider evidence is not rewritten');
    assert.equal(snapshot.selectedVariant.rulesetId, 'flow_colliders_v1');
    assert.equal(snapshot.packageHash.value, converted.packageHash.slice(7), 'actual receiving validator retains signed authored identity');
  });
}

test('outside-column source notes bind to concrete own-inner Boxing targets in every collider variant', async t => {
  // Canonical top-left cells: middle row -> straights, bottom -> hooks, top -> uppercuts.
  const input = summary([
    note(7, 'left', 0, 4), note(4, 'right', 1, 8),
    note(11, 'left', 2, 12), note(8, 'right', 3, 16),
    note(3, 'left', 4, 20), note(0, 'right', 5, 24),
    note(3, 'left', 6, 28), note(0, 'right', 7, 28)
  ]);
  const before = structuredClone(input);
  const converted = await convertDifficulty(input, options);
  const runtime = await importAndBind(converted, t);
  const expected = [['straight_left', 1], ['straight_right', 2], ['hook_left', 9], ['hook_right', 2], ['uppercut_left', 5], ['uppercut_right', 2]];
  const variants = runtime.getSnapshot().variants.filter(variant => variant.mode === 'boxing');
  assert.equal(variants.length, 3, 'both webcam variants and separate authored VR chart remain available');
  for (const variant of variants) {
    await runtime.selectVariant(variant.variantId);
    const snapshot = runtime.getSnapshot();
    const events = snapshot.resolvedEvents.filter(event => event.centerTimestampMs < 14000);
    assert.deepEqual(events.map(event => [event.authoredBeat.type, event.authoredBeat.spatialTarget.targetCell]), expected, variant.rulesetId);
    assert.deepEqual(events.map(event => event.centerTimestampMs), [2000, 4000, 6000, 8000, 10000, 12000]);
    assert.ok(events.every(event => event.authoredBeat.spatialTarget.targetCell % 4 === (event.authoredBeat.type.endsWith('_left') ? 1 : 2)));
    assert.equal(snapshot.packageHash.value, converted.packageHash.slice(7));
  }
  const flow = runtime.getSnapshot().variants.find(variant => variant.mode === 'flow');
  await runtime.selectVariant(flow.variantId);
  const pair = runtime.getSnapshot().resolvedEvents.filter(event => event.centerTimestampMs === 14000);
  assert.deepEqual(pair.map(event => [event.authoredBeat.hand, event.authoredBeat.placement]), [['left', 0], ['right', 3]], 'actual imported paired Flow correction survives receiving binding');
  assert.deepEqual(input, before);
});

test('isolated crossed Flow note is NOT spatially remapped by current conversion or receiving runtime', async t => {
  const converted = await convertDifficulty(summary([note(11, 'left', 0)]), options);
  const runtime = await importAndBind(converted, t);
  const events = runtime.getSnapshot().resolvedEvents.filter(event => event.authoredBeat.type === 'note');
  assert.deepEqual(events.map(event => [event.authoredBeat.hand, event.authoredBeat.placement]), [['left', 11]], 'documents the actual boundary, not a claim that this target is physically reachable');
});

test('live existing 751f selected bytes and genuine matching audio retain concrete remaps through Root import/native runtime', { skip: process.env.AEROBEAT_LIVE_REACH !== '1' }, async t => {
  // GET only. Never submits a pick, requests analysis, or alters a stored package.
  const selector = encodeURIComponent(JSON.stringify({ profile: 'selected-v1', mode: 'flow', lane: 'off', knees: false }));
  const response = await fetch(`https://api.aerobeat-workouts.com/v1/maps/beatsaver/751f/package?musicalVariants=${selector}`);
  assert.equal(response.status, 200);
  const bundle = await response.json();
  const archive = await fetch('https://r2cdn.beatsaver.com/0e58e081e88d08a8073ace885ef24a143c5332f6.zip');
  assert.equal(archive.status, 200);
  const song = unzipSync(new Uint8Array(await archive.arrayBuffer()))['song.egg'];
  assert.equal(createHash('sha256').update(song).digest('hex'), bundle.audioManifest.verify.sha256);
  const cases = [
    [4, 8, 'boxing-hook-left-c13036675a0a', 5],
    [10, 7, 'boxing-straight-right-040905fc1042', 2],
    [11, 4, 'boxing-straight-left-bf166c2669e9', 1]
  ];
  const pkg = bundle.packages[0].package;
  const chart = pkg.charts.find(value => value.prototype?.rulesetId === 'boxing_collider_v1');
  for (const [sourceIndex, sourceCell, eventId, target] of cases) {
    const source = pkg.conversionTrace.flow[0].events.find(event => event.note?.sourceIndex === sourceIndex).note;
    assert.equal((2 - source.y) * 4 + source.x, sourceCell);
    const beat = chart.beats.find(value => value.eventId === eventId);
    assert.ok(beat.sourceEventIds.includes(`note-${String(sourceIndex).padStart(3, '0')}`));
    assert.equal(beat.spatialTarget.targetCell, target);
  }
  const store = createMemoryPersistenceAdapter({ quotaBytes: 128 * 1024 * 1024 });
  const authoring = createAeroWebContentAuthoringService({ persistence: store });
  const runtime = createAeroContentRuntime({ persistenceResolver: authoring });
  t.after(() => { runtime.destroy(); authoring.destroy(); store.destroy(); });
  const selection = await materializeConvertedSong(bundle, song, { sourceProvider: 'beatsaver', sourceId: '751f', songName: 'Neon Eyes' }, store);
  const collection = await authoring.getCollection(selection.collectionId);
  const loaded = await authoring.loadPackage(collection.packages[0].packageKey);
  await runtime.loadPersistenceHandle(loaded.handle);
  const variant = runtime.getSnapshot().variants.find(value => value.rulesetId === 'boxing_collider_v1');
  await runtime.selectVariant(variant.variantId);
  for (const [, , eventId, target] of cases) {
    const event = runtime.getSnapshot().resolvedEvents.find(value => value.eventId === eventId);
    assert.equal(event.authoredBeat.spatialTarget.targetCell, target);
  }
  t.diagnostic(JSON.stringify({ sourcePackageHash: bundle.packages[0].packageHash, receivedPackageHash: runtime.getSnapshot().packageHash.value, audioSha256: bundle.audioManifest.verify.sha256, audioBytes: song.length, converterVersion: bundle.converterVersion }));
});
