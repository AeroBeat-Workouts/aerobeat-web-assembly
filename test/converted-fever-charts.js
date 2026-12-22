import assert from 'node:assert/strict';
import { createAeroContentRuntime } from '@aerobeat/web-content';
import { bakeAuthoredVariantPlan, convertDifficulty, deriveBeatSaberSpawnTiming,
  exportConvertedPackages, inspectAuthoredPackageExport } from '@aerobeat/web-content-authoring';
import { prepareAuthoredTransitionContent } from '../src/authored-transition-runtime.js';

// Use the same converter, binary transport and Mixed preparation as authored-transition-runtime.test.js.
export async function convertedCharts(t) {
  const sourceHash = `sha256:${'7'.repeat(64)}`;
  // 1–41 seconds with a clear gap for the switch to Boxing at 20 seconds.
  const colorNotes = Array.from({ length: 41 }, (_, i) => (i + 1) * 2).filter(beat => beat < 34 || beat > 42)
    .map((start, sourceIndex) => ({ start, cell: 5, hand: 'left', direction: 1, angleOffset: 0, sourceIndex }));
  const { package: pkg, packageHash } = await convertDifficulty({ colorNotes, bombNotes: [], obstacles: [], sliders: [], burstSliders: [] }, {
    difficulty: 'Hard', songToken: 'fever-runtime', songName: 'Fever runtime', bpm: 120,
    noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, spawnTiming: deriveBeatSaberSpawnTiming(120, 10, 1),
    sourceProvider: 'synthetic', sourceId: 'fever-runtime', sourceVersionHash: 'runtime-v1',
    sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: sourceHash,
    sourceDifficultyPath: 'Hard.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0', sourceDifficultyHash: sourceHash, notePalette: null
  });
  const { packageId } = pkg, durationMs = 60000;
  const timing = { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] };
  const policy = { cueLeadMs: 3000, recoveryMs: 500, maximumShiftMs: 0, minimumSpacingMs: 4000, beatStep: .25 };
  const mixed = bakeAuthoredVariantPlan({ variant: 'mixed', timing, durationMs, policy, occupiedIntervalsMs: [],
    actions: [{ id: 'switch-to-boxing', authoredBeat: 40 }] });
  const musicalVariants = { schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs, policy,
    lateJudgementMs: 1000, activityIntervalsMs: [], plans: [mixed], stanceActions: [],
    chartBindings: [{ packageId, packageHash, chartIds: pkg.charts.map(chart => chart.chartId).sort() }] };
  const bundle = { schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg', audioManifest: null,
    packages: [{ difficulty: 'Hard', packageId, packageHash, package: pkg }], musicalVariants };
  const [{ bytes }] = await exportConvertedPackages({ bundle, song: new Uint8Array([79, 103, 103, 83, 1, 2, 3]) });
  const { packageHash: hash } = await inspectAuthoredPackageExport(bytes);
  const runtime = createAeroContentRuntime({ persistenceResolver: { async exportPackage() { return bytes; } } });
  t.after(() => runtime.destroy());
  await runtime.loadPersistenceHandle({ schema: 'aerobeat/persistence_handle', version: 1, storage: 'memory', namespace: 'test.fever', key: 'fixture', packageId,
    packageHash: { schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: typeof hash === 'string' ? hash.replace(/^sha256:/, '') : hash.value } });
  const prepared = await prepareAuthoredTransitionContent(runtime, { selection: { packageId, mode: 'mixed', direction: null } });
  assert.deepEqual(prepared.segments.map(s => s.content.selectedVariant.mode), ['flow', 'boxing']);
  assert.ok(prepared.segments.every(s => s.content.resolvedEvents.length > 0));
  return [prepared.flow.resolvedEvents, prepared.boxing.resolvedEvents, prepared.segments.flatMap(s => s.content.resolvedEvents)];
}
