// @ts-check
// Synthetic source music/chart fixture through actual public converter, binary
// exporter, closed loader and native GP. Not genuine review/installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bakeMusicalVariantPlan, bakeAuthoredStanceActions, convertDifficulty, deriveBeatSaberSpawnTiming, exportConvertedPackages, inspectAuthoredPackageExport } from '@aerobeat/web-content-authoring';
import { createAeroContentRuntime } from '@aerobeat/web-content';
import { createAeroGameplaySessionCoordinator } from '@aerobeat/web-gameplay';
import { normalizeAuthoredTransitionSelection, prepareAuthoredTransitionContent, authoredContentAt, authoredRenderEventsAt, authoredFrameSongMs } from '../src/authored-transition-runtime.js';
import { authoredTransitionStateAt } from '../src/authored-transition-timeline.js';
import { normalizeWorkoutModifiers } from '../src/workout-modifiers.js';

test('prospective equipment follows playing audio but never drifts across a pending pause', () => {
  const clock = {playing:true,positionSeconds:18.001};
  assert.equal(authoredFrameSongMs({state:'playing',timelinePositionMs:17999},clock),18001);
  for (const state of ['paused_manual','paused_tracking','calibrating','countdown','completed']) assert.equal(authoredFrameSongMs({state,timelinePositionMs:17999},clock),17999);
  assert.equal(authoredFrameSongMs({state:'playing',timelinePositionMs:17999},{playing:false,positionSeconds:18.001}),17999);
});

test('approved sign variant is explicit, defaults Aqua and never guesses a native theme ID', () => {
  const base = {packageId:'approved-package',mode:'mixed',direction:'ninety'};
  assert.equal(normalizeAuthoredTransitionSelection(base).cueTheme,'aqua');
  for (const cueTheme of ['aqua','winter','newyear']) assert.equal(normalizeAuthoredTransitionSelection({...base,cueTheme}).cueTheme,cueTheme);
  for (const cueTheme of ['winter-holidays','new-years',null,undefined,'']) assert.throws(() => normalizeAuthoredTransitionSelection({...base,cueTheme}));
});

const durationMs = 60000;
const timing = { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] };
const policy = { cueLeadMs: 3000, recoveryMs: 500, maximumShiftMs: 0, minimumSpacingMs: 4000, beatStep: .25 };
let fixturePromise;
function fixture() { return fixturePromise ??= makeFixture(); }
async function makeFixture() {
  const sourceHash = `sha256:${'7'.repeat(64)}`;
  // Every ordinary note survives conversion. Both mode charts carry all three;
  // the authored native SDK selects the applicable demand in each segment.
  const source = { colorNotes: [2, 28, 92].map((start, sourceIndex) => ({ start, cell: 5, hand: 'left', direction: 1, angleOffset: 0, sourceIndex })), bombNotes: [], obstacles: [], sliders: [], burstSliders: [] };
  const converted = await convertDifficulty(source, {
    difficulty: 'Hard', songToken: 'assembly-authored-runtime', songName: 'Synthetic Authored Runtime', bpm: 120,
    noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, spawnTiming: deriveBeatSaberSpawnTiming(120, 10, 1),
    sourceProvider: 'synthetic', sourceId: 'assembly-authored-runtime', sourceVersionHash: 'runtime-v1',
    sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: sourceHash,
    sourceDifficultyPath: 'Hard.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0', sourceDifficultyHash: sourceHash, notePalette: null
  });
  const pkg = converted.package;
  const plan = (variant, seconds) => bakeMusicalVariantPlan({ variant, timing, durationMs, occupiedIntervalsMs: [], policy,
    analysis: { schema: 'bsgen.musical-analysis', schemaVersion: 1, sections: [], drops: seconds.map((chartSeconds, i) => ({ id: `${variant}-${i}`, chartSeconds, strength: .8, confidence: .7, reasons: ['sustained_energy_release'] })) } });
  const mixed = plan('mixed', [10, 40]);
  const ninety = plan('ninety', [18, 24, 30, 36]);
  assert.equal(mixed.transitions.length, 2);
  assert.equal(ninety.transitions.length, 4);
  const stanceActions = bakeAuthoredStanceActions({ timing, durationMs, actions: [{ id: 'authored-stance', authoredBeat: 39, targetStance: 'right-front' }], mixedPlan: mixed, occupiedIntervalsMs: [], transitionPlans: [{ plan: mixed, recoveryMs: policy.recoveryMs }, { plan: ninety, recoveryMs: policy.recoveryMs }] });
  assert.equal(stanceActions.length, 1);
  const musicalVariants = { schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs, policy, lateJudgementMs: 1000, activityIntervalsMs: [],
    chartBindings: [{ packageId: pkg.packageId, packageHash: converted.packageHash, chartIds: pkg.charts.map(chart => chart.chartId).sort() }], plans: [mixed, ninety], stanceActions };
  const bundle = { schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg', audioManifest: null, packages: [{ difficulty: 'Hard', packageId: pkg.packageId, packageHash: converted.packageHash, package: pkg }], musicalVariants };
  const audio = new Uint8Array([79, 103, 103, 83, 1, 2, 3]);
  const before = structuredClone(bundle);
  const [exported] = await exportConvertedPackages({ bundle, song: audio });
  assert.deepEqual(bundle, before, 'actual audio attachment/rebinding must not mutate the converter result');
  assert.equal(new TextDecoder().decode(exported.bytes.subarray(0, 8)), 'AEROPKG1');
  assert.equal((await inspectAuthoredPackageExport(exported.bytes)).version, 2, 'v3 sidecar travels inside the existing metadata-v2 binary');
  return { exported, packageId: pkg.packageId, originalSidecar: musicalVariants, audio };
}

async function load(bytes, packageId) {
  // The public persistence resolver is binary transport only, never a fake
  // content service. Actual parseAeroPackage and package/asset validators run.
  const runtime = createAeroContentRuntime({ persistenceResolver: { async exportPackage() { return bytes; } } });
  const metadata = await inspectAuthoredPackageExport(bytes);
  const hash = metadata.packageHash;
  const value = typeof hash === 'string' ? hash.replace(/^sha256:/, '') : hash.value;
  await runtime.loadPersistenceHandle({ schema: 'aerobeat/persistence_handle', version: 1, storage: 'memory', namespace: 'test.authored-runtime', key: 'fixture', packageId,
    packageHash: { schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value } });
  assert.equal(runtime.getSnapshot().state, 'ready');
  return runtime;
}
function frozenTree(value) {
  if (value && typeof value === 'object') {
    assert.ok(Object.isFrozen(value));
    for (const item of Object.values(value)) frozenTree(item);
  }
}
function selection(packageId) { return normalizeAuthoredTransitionSelection({ packageId, mode: 'mixed', direction: 'ninety' }); }
const clock = (ms, playing) => ({ contextTimeSeconds: ms / 1000, positionSeconds: ms / 1000, playing });
const identities = Object.fromEntries(['flow', 'boxing'].map((mode, i) => [mode, { schema: 'aerobeat/equipment_config_identity', version: 1, algorithm: 'sha256', value: String(i + 1).repeat(64) }]));

for (const xr of [false, true]) test(`actual binary→closed loader→assembly→native Mixed/heading SDK (${xr ? 'VR' : 'normal'})`, async () => {
  const data = await fixture();
  const content = await load(data.exported.bytes, data.packageId);
  const held = content.getMusicalVariants();
  assert.equal(held.schemaVersion, 3);
  assert.equal(held.plannerVersion, '3.0.0');
  frozenTree(held);
  assert.notEqual(held.chartBindings[0].packageHash, data.originalSidecar.chartBindings[0].packageHash, 'binary exporter rebound package after actual audio attachment');
  assert.deepEqual(structuredClone(held.plans), data.originalSidecar.plans);
  const chosen = selection(data.packageId);
  assert.ok(chosen);
  const prepared = await prepareAuthoredTransitionContent(content, { selection: chosen, xr });
  assert.equal(prepared.flow.selectedVariant.rulesetId, 'flow_colliders_v1');
  assert.equal(prepared.boxing.selectedVariant.rulesetId, xr ? 'boxing_collider_vr_v1' : 'boxing_collider_v1');
  assert.equal(content.getSnapshot().selectedVariant.variantId, prepared.flow.selectedVariant.variantId, 'preparation restores native initial Flow selection');
  assert.deepEqual(prepared.flow.selectedVariant.modifierIds, []);
  assert.deepEqual(prepared.boxing.selectedVariant.modifierIds, []);
  frozenTree(prepared.flow); frozenTree(prepared.boxing);
  const liveProjection = content[Symbol.for('aerobeat.web-content.internal-render-projection')]();
  assert.deepEqual(authoredRenderEventsAt(prepared, 0), liveProjection.filter(event => event.centerTimestampMs < prepared.modePlan.transitions[0].cutTimeMs), 'real private song-colour projection survives stream preparation');
  assert.equal(authoredContentAt(prepared, 0), authoredContentAt(prepared, 1), 'stable native segment avoids per-frame event reindexing');
  assert.equal(authoredRenderEventsAt(prepared, 0), authoredRenderEventsAt(prepared, 1), 'stable render segment avoids per-frame copies');
  for (const plan of held.plans) for (const transition of plan.transitions) {
    const cue = prepared.timeline.cues.find(item => item.id === transition.id);
    assert.ok(cue);
    assert.equal(cue.startMs, transition.cueTimeMs);
    assert.equal(cue.endMs, transition.cutTimeMs, 'binary-loaded source effective point owns cue end');
  }
  const stance = held.stanceActions[0];
  const stanceCue = prepared.timeline.cues.find(item => item.id === stance.id);
  assert.ok(stanceCue);
  assert.equal(stanceCue.startMs, stance.startTimeMs);
  assert.equal(stanceCue.endMs, stance.endTimeMs);
  const before = JSON.stringify(prepared);
  const game = createAeroGameplaySessionCoordinator({ sessionId: `assembly-runtime-${xr}`, countdownStepMs: 1 });
  const configuration = stream => ({ packageId: stream.packageId, selectedVariant: stream.selectedVariant, resolvedEvents: stream.resolvedEvents });
  game.configureAuthoredModePlan({ plan: prepared.modePlan, flowConfiguration: configuration(prepared.flow), boxingConfiguration: configuration(prepared.boxing), equipmentConfigIdentities: identities });
  game.configureAuthoredHeadingPlan(prepared.headingPlan);
  const input = { sourceIdentity: 'synthetic-runtime-input', calibration: { calibrationId: 'runtime-calibration', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: clock(0, false), input });
  assert.equal(game.requestStart(0, { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: xr ? 'xr' : 'camera' }).accepted, true);
  for (const t of [1, 2, 3]) game.advance({ timestampMs: t, clock: clock(0, false) });
  assert.equal(game.getSnapshot().session.state, 'playing');
  // No contact is synthesized: advancing the real SDK produces ordinary misses.
  let wallMs = 10;
  const probes = [0, 6999, 7000, 9999, 10000, 14999, 15000, 17999, 18000, 20000, 21000, 23999, 24000, 30000, 36000, 39999, 40000, 49000];
  for (const songMs of probes) {
    const state = authoredTransitionStateAt(prepared.timeline, songMs);
    const measuredMs = wallMs++;
    const anchor = name => ({ schema: 'aerobeat/body_grid_anchor_snapshot', version: 1, anchor: name, calibrationId: 'runtime-calibration', measurementTimestampMs: measuredMs, valid: true, confidence: 1, rawX: .875, rawY: 1 / 6, x: .875, y: 1 / 6, cell: 3, subcell: 15 });
    const evidence = { schema: 'aerobeat/gameplay_evidence_snapshot', version: 1, calibrationId: 'runtime-calibration', measuredSourceFrameId: `fixture-${measuredMs}`, measurementTimestampMs: measuredMs, provenance: 'measured', activeBoxingActions: [], anchors: ['nose', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'].map(anchor), entries: [] };
    const equipmentPoses = ['left_wrist', 'right_wrist'].map(role => ({ role, mode: state.mode, anchor: { x: 3, y: 2, z: 0 }, scale: 1, orientation: { x: 0, y: 0, z: 0, w: 1 }, geometryIdentity: state.mode === 'flow' ? 'aerobeat/saber_capsule_v1' : 'aerobeat/glove_obb_v1', configIdentity: identities[state.mode] }));
    game.advance({ timestampMs: measuredMs, clock: clock(songMs, true), input: { ...input, latestEvidence: evidence }, equipmentPoses });
    const snapshot = game.getSnapshot();
    assert.equal(snapshot.selectedVariant.mode, state.mode, `native mode at ${songMs}`);
    assert.deepEqual(snapshot.authoredHeadingPlan.currentState, { clockPosition: state.clockPosition, headingDegrees: state.headingDegrees }, `native heading at ${songMs}`);
    const render = authoredContentAt(prepared, songMs);
    assert.equal(render.selectedVariant.variantId, snapshot.selectedVariant.variantId, 'renderer and SDK choose the same native chart');
    const start = [...prepared.timeline.modeTransitions].reverse().find(cut => cut.cutTimeMs <= songMs)?.cutTimeMs ?? 0;
    const end = prepared.timeline.modeTransitions.find(cut => cut.cutTimeMs > songMs)?.cutTimeMs ?? Infinity;
    assert.deepEqual(render.resolvedEvents, prepared[state.mode].resolvedEvents.filter(event => event.centerTimestampMs >= start && event.centerTimestampMs < end));
    assert.ok(render.resolvedEvents.every(event => prepared[state.mode].resolvedEvents.includes(event)), 'projection retains immutable source event references');
  }
  const selected = [authoredContentAt(prepared, 0), authoredContentAt(prepared, 10000), authoredContentAt(prepared, 40000)].flatMap(stream => stream.resolvedEvents);
  assert.ok(selected.length >= 3);
  assert.deepEqual(game.getJudgements().map(j => j.eventId).sort(), selected.map(event => event.eventId).sort(), 'every selected real converted demand produces exactly one ordinary miss');
  assert.ok(game.getJudgements().every(j => j.result === 'miss'));
  game.pause(wallMs++);
  const paused = game.getSnapshot().authoredHeadingPlan;
  game.advance({ timestampMs: wallMs++, clock: clock(0, false) });
  assert.deepEqual(game.getSnapshot().authoredHeadingPlan, paused, 'pause is not implicit seek');
  for (const songMs of [40000, 17999, 18000, 23999, 24000, 0, 36000]) {
    game.seekTo(songMs);
    const state = authoredTransitionStateAt(prepared.timeline, songMs);
    assert.equal(game.getSnapshot().selectedVariant.mode, state.mode);
    assert.equal(game.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, state.headingDegrees);
    assert.equal(game.getJudgements().length, 0, 'normal seek clean-scrub semantics');
  }
  game.reset(wallMs++);
  assert.equal(game.getSnapshot().selectedVariant.mode, 'flow');
  assert.equal(game.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, 0);
  assert.equal(JSON.stringify(prepared), before, 'SDK cuts, rendering, seeking and reset never mutate loaded source streams');
  game.destroy(); content.destroy();
});

test('actual variant composition keeps native normal/VR charts and mode-compatible modifier choices', async () => {
  const data = await fixture();
  for (const xr of [false, true]) {
    const content = await load(data.exported.bytes, data.packageId);
    const chosen = selection(data.packageId); assert.ok(chosen);
    const workoutModifiers = normalizeWorkoutModifiers({ oneHanded: 'left', seated: true, speed: 1.25, noObstacles: true, noBombs: true });
    const prepared = await prepareAuthoredTransitionContent(content, { selection: chosen, xr, workoutModifiers });
    assert.deepEqual(prepared.flow.selectedVariant.provenance.requestedModifierIds, ['no_bombs', 'no_obstacles', 'one_handed_left', 'seated', 'speed_fast']);
    assert.deepEqual(prepared.boxing.selectedVariant.provenance.requestedModifierIds, ['no_obstacles', 'one_handed_left', 'seated', 'speed_fast']);
    assert.equal(prepared.boxing.selectedVariant.rulesetId, xr ? 'boxing_collider_vr_v1' : 'boxing_collider_v1');
    assert.equal(content.getSnapshot().selectedVariant.variantId, prepared.flow.selectedVariant.variantId);
    assert.equal(prepared.flow.selectedVariant.ranked, false);
    assert.equal(prepared.boxing.selectedVariant.localOnly, true);
    frozenTree(prepared.flow); frozenTree(prepared.boxing);
    content.destroy();
  }
});

test('explicit package selection and closed loader refuse mismatched or missing authored plans', async () => {
  const data = await fixture();
  assert.equal(normalizeAuthoredTransitionSelection(null), null);
  for (const value of [{}, { packageId: data.packageId, mode: 'mixed', direction: 'full-circle' }, { packageId: data.packageId, mode: 'mixed', direction: 'ninety', extra: true }]) assert.throws(() => normalizeAuthoredTransitionSelection(value));
  const content = await load(data.exported.bytes, data.packageId);
  const wrong = selection('wrong-package'); assert.ok(wrong);
  const before = content.getSnapshot();
  await assert.rejects(() => prepareAuthoredTransitionContent(content, { selection: wrong }), /does not match/);
  assert.equal(content.getSnapshot(), before);
  content.destroy();
  await inspectAuthoredPackageExport(data.exported.bytes);
  const metadataLength = new DataView(data.exported.bytes.buffer, data.exported.bytes.byteOffset, data.exported.bytes.byteLength).getUint32(8, true);
  const metadata = JSON.parse(new TextDecoder().decode(data.exported.bytes.subarray(12, 12 + metadataLength)));
  // Re-export through the REAL closed exporter for each legal missing-plan case.
  // No source fallback or replacement content/coordinator is involved.
  const { exportAuthoredPackage } = await import('@aerobeat/web-content-authoring');
  for (const missing of ['all', 'mixed', 'ninety']) {
    const musicalVariants = structuredClone(metadata.musicalVariants);
    if (missing === 'mixed') musicalVariants.stanceActions = [];
    if (missing !== 'all') musicalVariants.plans = musicalVariants.plans.filter(plan => plan.variant !== missing);
    const exported = await exportAuthoredPackage({ package: metadata.package, packageHash: metadata.packageHash, assets: [{ path: 'song.ogg', bytes: data.audio }], ...(missing === 'all' ? {} : { musicalVariants }) });
    const runtime = await load(exported.bytes, data.packageId);
    const chosen = selection(data.packageId); assert.ok(chosen);
    await assert.rejects(() => prepareAuthoredTransitionContent(runtime, { selection: chosen }), missing === 'all' ? /no loaded musical annotations/ : /both Mixed and ninety/);
    runtime.destroy();
  }
});
