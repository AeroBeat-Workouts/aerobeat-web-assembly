// @ts-check
// Source-only real authoring -> content binding. No browser or physical reach claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { convertDifficulty, deriveBeatSaberSpawnTiming, createMemoryPersistenceAdapter, createAeroWebContentAuthoringService } from '@aerobeat/web-content-authoring';
import { materializeConvertedSong } from '../src/integration/package-import-worker.js';
import { createAeroContentRuntime } from '@aerobeat/web-content';
import { createHash } from 'node:crypto';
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

test('isolated crossed Flow note is NOT spatially remapped by current conversion or receiving runtime', async t => {
  const converted = await convertDifficulty(summary([note(11, 'left', 0)]), options);
  const runtime = await importAndBind(converted, t);
  const events = runtime.getSnapshot().resolvedEvents.filter(event => event.authoredBeat.type === 'note');
  assert.deepEqual(events.map(event => [event.authoredBeat.hand, event.authoredBeat.placement]), [['left', 11]], 'documents the actual boundary, not a claim that this target is physically reachable');
});
