// @ts-check
// Synthetic source music/chart fixture through actual public converter, binary
// exporter, closed loader and native GP. Not genuine review/installed acceptance.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { bakeMusicalVariantPlan, bakeAuthoredVariantPlan, bakeAuthoredStanceActions, convertDifficulty, deriveBeatSaberSpawnTiming, exportConvertedPackages, inspectAuthoredPackageExport } from '@aerobeat/web-content-authoring';
import { createAeroContentRuntime, composeKneeTimedActions, transformMusicalKneeCues } from '@aerobeat/web-content';
import { bakeMusicalKneePlan } from '@aerobeat/web-content-authoring/musical-variant-planner';
import { createXrKneeHandSequenceRuntimeConfig } from '../src/knee-hand-sequence-runtime.js';
import { createAeroGameplaySessionCoordinator } from '@aerobeat/web-gameplay';
import { normalizeAuthoredTransitionSelection, prepareAuthoredTransitionContent, bindAuthoredTransitionContent, authoredContentAt, authoredRenderEventsAt, authoredFrameSongMs, authoredTransitionCapabilities, assertAuthoredTransitionInput } from '../src/authored-transition-runtime.js';
import { authoredTransitionStateAt } from '../src/authored-transition-timeline.js';
import { normalizeWorkoutModifiers } from '../src/workout-modifiers.js';
import vm from 'node:vm';
import { createRunRecipe, applyRunAuthoredSelection } from '../src/integration/run-recipe.js';
import { createAeroPlayCanvasRenderer } from '@aerobeat/web-renderer';
import { authoredXrLaneState } from '../src/authored-transition-timeline.js';

for (const [lane, version] of [['90',4],['360',4],['360',3]]) test(`actual host ${lane} schema${version} binding drives closed binary, native heading and real renderer lane transform`, async t => {
  const data = await fixture(), bundle = structuredClone(data.bundle);
  const annotations = bundle.musicalVariants;
  const requestedDirection = lane === '90' ? 'lane-turns' : 'full-circle';
  const direction = version === 4 ? 'lane-turns' : 'full-circle';
  if (version === 4) {
    annotations.schemaVersion=4; annotations.plannerVersion='4.0.0';
    delete annotations.policy.cueLeadMs;
    annotations.plans=[{variant:direction,initialState:{clockPosition:12,headingDegrees:0},transitions:[[30,22],[90,28],[0,34],[330,40],[270,52],[0,58]].map(([heading,seconds],index)=>({
      id:`lane-turns:authored:literal-${index}`,sourceCandidateId:`literal-${index}`,sourceCandidateKind:'authored',
      cueTimeMs:seconds*1000-4500,cutTimeMs:seconds*1000,authoredBeat:seconds*2,state:{clockPosition:heading===0?12:heading/30,headingDegrees:heading}
    }))}];
  } else {
    annotations.policy.minimumSpacingMs=1000;
    annotations.plans=[bakeAuthoredVariantPlan({variant:direction,timing,durationMs,occupiedIntervalsMs:[],policy:{...annotations.policy,cueLeadMs:600},
      actions:Array.from({length:12},(_,index)=>({id:`circle-${index}`,authoredBeat:(17+index*2)*2}))})];
    assert.equal(annotations.plans[0].transitions.length,12);
  }
  annotations.stanceActions=[];
  const [exported]=await exportConvertedPackages({bundle,song:data.audio});
  const content=await load(exported.bytes,data.packageId), sdk=createAeroGameplaySessionCoordinator();
  t.after(()=>{content.destroy();sdk.destroy();});
  const renderer=createAeroPlayCanvasRenderer({});
  // Real PlayCanvas entity transform, no canvas/WebGL or rendered-frame claim.
  const pc=renderer.playcanvas, root=new pc.Entity('source-lane');
  renderer.gameplayLaneRoot=root; renderer.app={};
  t.after(()=>{root.destroy();renderer.app=null;renderer.gameplayLaneRoot=null;renderer.destroy();});
  const source=await readFile(new URL('../src/integration/app.js',import.meta.url),'utf8');
  const start=source.indexOf('async function playLibrarySong('),end=source.indexOf('\n/** @param {{collectionId:',start);
  let selected,prepared;
  const game={async setAuthoredTransitionSelection(value){return selected=normalizeAuthoredTransitionSelection(value);},
    async playInHostedVr(_host,pair){
      assert.deepEqual(selected,{packageId:pair.packageId,mode:null,direction:requestedDirection});
      prepared=await prepareAuthoredTransitionContent(content,{selection:selected,xr:true});
      sdk.configureContent({packageId:pair.packageId,selectedVariant:prepared.initial.selectedVariant,resolvedEvents:prepared.initial.resolvedEvents});
      sdk.configureAuthoredHeadingPlan(prepared.headingPlan);
    }};
  const play=vm.runInNewContext(source.slice(start,end)+'\nplayLibrarySong',{game,applyRunAuthoredSelection,menu:{app:{},context:{camera:{}},rig:{},theme:{}}});
  await play({xr:true,purpose:'play',recipe:createRunRecipe({mode:'flow',lane,knees:false})},{collectionId:'source-import',packageId:data.packageId},{onProgress(){}},()=>{});
  const calibration={shoulderHeightM:1.5,armSpanM:1.7,facingYawRad:0,hitPlaneDistanceM:.6,bodyCentreM:{x:.2,z:.3},cellMetres:.3};
  const states=[];
  for(const cut of prepared.headingPlan.transitions){
    for(const at of [cut.cutTimeMs-.001,cut.cutTimeMs]){
      sdk.seekTo(at);
      const state=authoredTransitionStateAt(prepared.timeline,at);
      assert.equal(sdk.getSnapshot().authoredHeadingPlan.currentState.headingDegrees,state.headingDegrees);
      const projected=authoredXrLaneState(calibration,state.headingDegrees);
      renderer.applyGameplayLaneFrame(projected.lane);
      const point=root.getWorldTransform().transformPoint(new pc.Vec3(.2,0,-.7));
      assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.z));
      if(at===cut.cutTimeMs) states.push({heading:state.headingDegrees,x:point.x,z:point.z,yaw:projected.calibration.facingYawRad});
    }
  }
  assert.equal(states.at(-1).heading,0);
  assert.equal(prepared.headingPlan.variant,direction);
  assert.equal(new Set(states.map(state=>state.heading)).size,version===4?5:12);
  assert.ok(states.some(state=>Math.abs(state.x-.2)>.1),'real lane geometry moves away from front');
  assert.ok(states.some(state=>state.yaw!==calibration.facingYawRad),'native equipment projection turns with lane');
  if(version===4) {
    assert.deepEqual(states.map(state=>state.heading),[30,90,0,330,270,0]);
    let previous=0;
    assert.deepEqual(states.map(state=>{const delta=(state.heading-previous+540)%360-180;previous=state.heading;return delta;}),[30,60,-90,-30,-60,90]);
  }
});

for(const version of [2,3,4]) test(`actual schema${version} knee package reaches production native compositor without enabling a heading carrier`,async t=>{
  const data=await makeFixture(false,version===4?3:version);
  let bytes=data.exported.bytes;
  if(version===4){
    const bundle=structuredClone(data.bundle), annotations=bundle.musicalVariants;
    annotations.schemaVersion=4; annotations.plannerVersion='4.0.0';
    delete annotations.policy.cueLeadMs;
    annotations.plans=[{variant:'lane-turns',initialState:{clockPosition:12,headingDegrees:0},transitions:[]}];
    annotations.stanceActions=[];
    const [exported]=await exportConvertedPackages({bundle,song:data.audio});
    bytes=exported.bytes;
  }
  const content=await load(bytes,data.packageId);
  t.after(()=>content.destroy());
  const source=await readFile(new URL('../src/index.js',import.meta.url),'utf8');
  const start=source.indexOf('\n  async composeSelectedKneeContent('),end=source.indexOf('\n  }\n',start);
  const compose=Function('composeKneeTimedActions','transformMusicalKneeCues','activeWorkoutHand',`return ({${source.slice(start,end+5).trim()}}).composeSelectedKneeContent`)(composeKneeTimedActions,transformMusicalKneeCues,()=>null);
  const base=content.getSnapshot(), annotations=content.getMusicalVariants(),before=JSON.stringify(annotations);
  const host={graph:{content},desiredGameSetup:{kneeStrikesEnabled:true}};
  const result=await compose.call(host,base);
  assert.equal(result.resolvedEvents.filter(event=>event.type?.startsWith('knee_drop_')).length,3);
  assert.equal(content.getSnapshot().resolvedEvents,base.resolvedEvents,'native source remains immutable');
  assert.equal(JSON.stringify(annotations),before);
  const recipe=createRunRecipe({mode:'flow',lane:'off',knees:true});
  assert.equal(await applyRunAuthoredSelection({async setAuthoredTransitionSelection(value){assert.equal(value,null);return null;}},recipe,{packageId:data.packageId}),null);
  assert.equal(await compose.call(host,base,{kneeStrikesEnabled:false}),base);
});

// Actual host prepared-package handoff with real binary content and SDK family.
// No fabricated native readiness or installed/renderer acceptance is asserted.
test('Mixed host binds the imported package before genuine content/SDK family preparation', async t => {
  const data = await fixture(), content = await load(data.exported.bytes, data.packageId);
  const sdk = createAeroGameplaySessionCoordinator();
  t.after(() => { content.destroy(); sdk.destroy(); });
  const source = await readFile(new URL('../src/integration/app.js', import.meta.url), 'utf8');
  const start = source.indexOf('async function playLibrarySong(');
  const end = source.indexOf('\n/** @param {{collectionId:', start);
  let selected = null, prepared;
  const calls = [];
  const game = {
    async setAuthoredTransitionSelection(value) { calls.push('selection'); return selected = normalizeAuthoredTransitionSelection(value); },
    async playInHostedVr(_host, pair) {
      calls.push('hosted');
      assert.equal(selected.packageId, pair.packageId);
      assert.equal(selected.mode, 'mixed'); assert.equal(selected.direction, null);
      prepared = await prepareAuthoredTransitionContent(content, {selection:selected, xr:true});
      const configuration = stream => ({packageId:stream.packageId, selectedVariant:stream.selectedVariant, resolvedEvents:stream.resolvedEvents});
      sdk.configureAuthoredModePlan({plan:prepared.modePlan, flowConfiguration:configuration(prepared.flow), boxingConfiguration:configuration(prepared.boxing), equipmentConfigIdentities:identities});
    },
  };
  const play = vm.runInNewContext(source.slice(start,end)+'\nplayLibrarySong', {game, applyRunAuthoredSelection,
    menu:{app:{}, context:{camera:{}}, rig:{}, theme:{}}});
  const run = {xr:true, purpose:'play', recipe:createRunRecipe({mode:'mixed',lane:'off',knees:true})};
  await play(run, {collectionId:'synthetic-imported',packageId:data.packageId}, {onProgress(){}}, ()=>{});
  assert.deepEqual(calls,['selection','hosted']);
  for (const [at,mode] of [[0,'flow'],[10000,'boxing'],[40000,'flow']]) {
    sdk.seekTo(at);
    const stream = authoredContentAt(prepared,at);
    assert.equal(stream.selectedVariant.mode,mode);
    assert.equal(sdk.getSnapshot().selectedVariant.variantId,stream.selectedVariant.variantId);
    assert.deepEqual(authoredRenderEventsAt(prepared,at).map(event=>event.eventId),stream.resolvedEvents.map(event=>event.eventId));
  }
});

test('prospective equipment follows playing audio but never drifts across a pending pause', () => {
  const clock = {playing:true,positionSeconds:18.001};
  assert.equal(authoredFrameSongMs({state:'playing',timelinePositionMs:17999},clock),18001);
  for (const state of ['paused_manual','paused_tracking','calibrating','countdown','completed']) assert.equal(authoredFrameSongMs({state,timelinePositionMs:17999},clock),17999);
  assert.equal(authoredFrameSongMs({state:'playing',timelinePositionMs:17999},{playing:false,positionSeconds:18.001}),17999);
});

test('review selection has no sign-theme configuration or invented environment selection', () => {
  const base = {packageId:'approved-package',mode:'mixed',direction:'ninety'};
  assert.deepEqual(normalizeAuthoredTransitionSelection(base),base);
  for (const cueTheme of ['aqua','winter','newyear','winter-holidays','new-years',null,undefined,'']) assert.throws(() => normalizeAuthoredTransitionSelection({...base,cueTheme}));
});

const durationMs = 60000;
const timing = { anchorMs: 0, tempoSegments: [{ startBeat: 0, bpm: 120 }], stopSegments: [], timeSignatureSegments: [{ startBeat: 0, numerator: 4, denominator: 4 }] };
const policy = { cueLeadMs: 3000, recoveryMs: 500, maximumShiftMs: 0, minimumSpacingMs: 4000, beatStep: .25 };
let fixturePromise, manualFixturePromise;
function fixture() { return fixturePromise ??= makeFixture(); }
function manualFixture() { return manualFixturePromise ??= makeFixture(true); }
async function makeFixture(manual = false, kneeVersion = null, difficulty = 'Hard', beats = [2, 28, 92], cuts = [10, 40]) {
  const sourceHash = `sha256:${'7'.repeat(64)}`;
  // Every ordinary note survives conversion. Both mode charts carry all three;
  // the authored native SDK selects the applicable demand in each segment.
  const source = { colorNotes: beats.map((start, sourceIndex) => ({ start, cell: 5, hand: 'left', direction: 1, angleOffset: 0, sourceIndex })), bombNotes: [], obstacles: [], sliders: [], burstSliders: [] };
  const converted = await convertDifficulty(source, {
    difficulty, songToken: 'assembly-authored-runtime', songName: 'Synthetic Authored Runtime', bpm: 120,
    noteJumpMovementSpeed: 10, noteJumpStartBeatOffset: 1, spawnTiming: deriveBeatSaberSpawnTiming(120, 10, 1),
    sourceProvider: 'synthetic', sourceId: 'assembly-authored-runtime', sourceVersionHash: 'runtime-v1',
    sourceInfoFormat: 'v2', sourceInfoVersion: '2.1.0', sourceInfoHash: sourceHash,
    sourceDifficultyPath: 'Hard.dat', sourceBeatmapFormat: 'v3', sourceBeatmapVersion: '3.3.0', sourceDifficultyHash: sourceHash, notePalette: null
  });
  const pkg = converted.package;
  const plan = (variant, seconds) => bakeMusicalVariantPlan({ variant, timing, durationMs, occupiedIntervalsMs: [], policy,
    analysis: { schema: 'bsgen.musical-analysis', schemaVersion: 1, sections: [], drops: seconds.map((chartSeconds, i) => ({ id: `${variant}-${i}`, chartSeconds, strength: .8, confidence: .7, reasons: ['sustained_energy_release'] })) } });
  const authoredPlan = (variant, seconds, cueLeadMs) => bakeAuthoredVariantPlan({ variant, timing, durationMs, occupiedIntervalsMs: [], policy: { ...policy, cueLeadMs }, actions: seconds.map((seconds, index) => ({ id: `${variant}-manual-${index}`, authoredBeat: seconds * 2 })) });
  const mixed = manual ? authoredPlan('mixed', cuts, 2400) : plan('mixed', cuts);
  const ninety = manual ? authoredPlan('ninety', [18, 24], 600) : plan('ninety', [18, 24, 30, 36]);
  assert.equal(mixed.transitions.length, cuts.length);
  assert.equal(ninety.transitions.length, manual ? 2 : 4);
  const stanceActions = bakeAuthoredStanceActions({ timing, durationMs, actions: [{ id: 'authored-stance', authoredBeat: 39, targetStance: 'right-front' }], mixedPlan: mixed, occupiedIntervalsMs: [], transitionPlans: [{ plan: mixed, recoveryMs: policy.recoveryMs }, { plan: ninety, recoveryMs: policy.recoveryMs }] });
  assert.equal(stanceActions.length, 1);
  const musicalVariants = { schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs, policy, lateJudgementMs: 1000, activityIntervalsMs: [],
    chartBindings: [{ packageId: pkg.packageId, packageHash: converted.packageHash, chartIds: pkg.charts.map(chart => chart.chartId).sort() }], plans: [mixed, ninety, plan('full-circle', [])], stanceActions };
  if (kneeVersion !== null) {
    musicalVariants.schemaVersion = kneeVersion;
    musicalVariants.plannerVersion = `${kneeVersion}.0.0`;
    if (kneeVersion === 2) delete musicalVariants.stanceActions;
    musicalVariants.kneePlans = [['left'], ['left', 'right'], ['right']].map(hands => bakeMusicalKneePlan({
      analysis: { schema: 'bsgen.musical-analysis', schemaVersion: 1, sections: [], drops: [5, 14, 46].map((chartSeconds, i) => ({ id: `joint-knee-${i}`, chartSeconds, strength: .8, confidence: .7, reasons: ['sustained_energy_release'] })) },
      durationMs, hands, durations: { prepareMs: 500, holdMs: 700, descentMs: 300, recoveryMs: 800 }, handActivityIntervalsMs: []
    }));
    assert.ok(musicalVariants.kneePlans.every(plan => plan.cues.length === 3));
  }
  const bundle = { schema: 'aerobeat/generated-converted-charts', version: 1, songFilename: 'song.ogg', audioManifest: null, packages: [{ difficulty, packageId: pkg.packageId, packageHash: converted.packageHash, package: pkg }], musicalVariants };
  const audio = new Uint8Array([79, 103, 103, 83, 1, 2, 3]);
  const before = structuredClone(bundle);
  const [exported] = await exportConvertedPackages({ bundle, song: audio });
  assert.deepEqual(bundle, before, 'actual audio attachment/rebinding must not mutate the converter result');
  assert.equal(new TextDecoder().decode(exported.bytes.subarray(0, 8)), 'AEROPKG1');
  assert.equal((await inspectAuthoredPackageExport(exported.bytes)).version, 2, 'v3 sidecar travels inside the existing metadata-v2 binary');
  return { exported, packageId: pkg.packageId, originalSidecar: musicalVariants, audio, bundle };
}

test('Root Mixed Auto schedules a native scoring and render step but serves Easy until the cut', async t => {
  const adaptive = await import('../src/athlete-adaptive.js');
  const { scheduleMixedChart } = await import('../src/authored-transition-runtime.js');
  const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const methods = source.slice(source.indexOf('  async prepareAdaptiveSong('), source.indexOf('  finishAdaptiveSong(reason) {'));
  const Root = Function('planAdaptiveSong', 'createAdaptiveSongRun', 'scheduleMixedChart', 'playableContent', 'canonicalWorldUnitsPerMs', `return class Root {${methods}}`)(adaptive.planAdaptiveSong, adaptive.createAdaptiveSongRun, scheduleMixedChart, snapshot => snapshot.state === 'ready', 1);
  const root = new Root();
  const beats = [2, 4, 6, 8, 10, 12, 14, 26, 28, 30, 40, 42, 44, 52, 54, 56, 88, 108];
  const charts = await Promise.all(['Easy', 'Normal'].map(level => makeFixture(false, null, level, beats)));
  const content = await load(charts[0].exported.bytes, charts[0].packageId);
  const game = createAeroGameplaySessionCoordinator({ countdownStepMs: 1 });
  t.after(() => { content.destroy(); game.destroy(); });
  const entries = charts.map(({ packageId }, i) => ({ packageId, difficultyId: i ? 'Normal' : 'Easy' }));
  const contentHandle = charts.map(({ exported: { bytes } }) => {
    const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(8, true);
    return JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + length))).package;
  });
  // Supply only performance and clock input; use native Content and Gameplay for both chart changes.
  const judgements = [];
  const graph = { content, gameplay: { getSnapshot: () => ({ ...game.getSnapshot(), judgements }), applyAuthoredChartSwap: request => game.applyAuthoredChartSwap(request) } };
  const configuration = ({ packageId, selectedVariant, resolvedEvents }) => ({ packageId, selectedVariant, resolvedEvents });
  Object.assign(root, { graph, connectedGeneration: 1, sessionGeneration: 1, athleteRatingStore: adaptive.createGuestAthleteRatingStore(null),
    libraryView: { selectedCollectionId: 'song', collections: [{ collectionId: 'song', difficulties: entries }] },
    activeMemorySongFamily: { collectionId: 'song', generation: 1, graph, entries, contentHandle },
    authoredTransitionSelection: selection(entries[0].packageId), mixedChartConfiguration: configuration,
    isLifecycleIntentOwner: owner => owner.graph === graph, preparedKneeForContent: () => null,
    authoredTransitionsForContent: () => root.preparedAuthoredTransitions, renderEventIndex: { maximumPresentationLeadMs: 2000 } });
  const plan = await root.prepareAdaptiveSong({ graph }, 'xr', adaptive.effectiveAthleteDifficulty('auto'));
  assert.ok(plan?.packageBound, root.adaptiveNote);
  const prepared = root.preparedAuthoredTransitions = await prepareAuthoredTransitionContent(content, { selection: root.authoredTransitionSelection, xr: true, mixedDifficulties: plan.collection.difficulties });
  game.configureAuthoredModePlan({ plan: prepared.modePlan, flowConfiguration: configuration(prepared.flow), boxingConfiguration: configuration(prepared.boxing), equipmentConfigIdentities: identities });
  game.configureAuthoredHeadingPlan(prepared.headingPlan);
  const request = { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: 'xr' };
  game.requestStart(0, request);
  const input = { sourceIdentity: 'synthetic-runtime-input', calibration: { calibrationId: 'runtime-calibration', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: clock(0, false), input });
  assert.equal(game.requestStart(0, request).accepted, true);
  for (const timestampMs of [1, 2, 3]) game.advance({ timestampMs, clock: clock(0, false) });
  root.beginAdaptiveSong(graph, plan, new Map(), 1);
  assert.ok(root.adaptiveRun, root.adaptiveNote);
  for (const beat of beats.filter(b => b < 64)) judgements.push({ beatCenterTimestampMs: beat * 500, tier: 'great' });
  for (const ms of [32000, 39999, 40000, 44000]) {
    game.seekTo(ms);
    root.adaptiveFrame(graph);
    const state = root.adaptiveRun.snapshot();
    assert.equal(state.swaps[0]?.switchAtMs, 40000, JSON.stringify(state));
    assert.equal(state.servedDifficulty, ms < 40000 ? 'Easy' : 'Normal');
    const rendered = authoredContentAt(root.preparedAuthoredTransitions, ms);
    assert.equal(rendered.packageId, entries[Number(ms >= 40000)].packageId);
    assert.equal(game.getSnapshot().selectedVariant.variantId, rendered.selectedVariant.variantId);
    assert.equal(content.getSnapshot().packageId, entries[0].packageId);
  }
  for (const beat of beats.slice(-2)) judgements.push({ beatCenterTimestampMs: beat * 500, tier: 'great' });
  game.seekTo(55000);
  const result = root.adaptiveRun.finish('completed');
  assert.equal(result.summary.accuracy, 100);
  assert.equal(result.summary.avgStars, (16 * 2 + 2 * 3) / 18);
});

test('Mixed Auto commits the same future sibling to real gameplay and renderer, never on refusal', async t => {
  const { scheduleMixedChart } = await import('../src/authored-transition-runtime.js');
  // Boxing source index 3 falls before the second cut on Normal, after the third on Easy.
  const cuts = [10, 40, 49];
  const charts = [await makeFixture(false, null, 'Easy', [2, 28, 88, 108], cuts), await makeFixture(false, null, 'Normal', [2, 28, 42, 54, 88, 108], cuts)];
  const content = await load(charts[0].exported.bytes, charts[0].packageId);
  const game = createAeroGameplaySessionCoordinator({ countdownStepMs: 1 });
  t.after(() => { content.destroy(); game.destroy(); });
  await content.loadSiblingPackages(charts.map(({ exported: { bytes } }) => {
    const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(8, true);
    return JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + length))).package;
  }));
  const prepared = await prepareAuthoredTransitionContent(content, { selection: selection(charts[0].packageId), xr: true,
    mixedDifficulties: charts.map(({ packageId }, i) => ({ packageId, difficultyId: i ? 'Normal' : 'Easy' })) });
  const configuration = ({ packageId, selectedVariant, resolvedEvents }) => ({ packageId, selectedVariant, resolvedEvents });
  game.configureAuthoredModePlan({ plan: prepared.modePlan, flowConfiguration: configuration(prepared.flow), boxingConfiguration: configuration(prepared.boxing), equipmentConfigIdentities: identities });
  game.configureAuthoredHeadingPlan(prepared.headingPlan);
  const request = { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: 'xr' };
  game.requestStart(0, request);
  const input = { sourceIdentity: 'synthetic-runtime-input', calibration: { calibrationId: 'runtime-calibration', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: clock(0, false), input });
  assert.equal(game.requestStart(0, request).accepted, true);
  for (const timestampMs of [1, 2, 3]) game.advance({ timestampMs, clock: clock(0, false) });
  const swap = spawnLeadMs => scheduleMixedChart(prepared, 'Normal', 5000, stream => stream, ({ flow, boxing }, switchAtMs) => game.applyAuthoredChartSwap({ flowConfiguration: configuration(flow), boxingConfiguration: configuration(boxing), switchAtMs, spawnLeadMs }));
  assert.throws(() => swap(11000), { code: 'live_chart_swap_inside_lead_window' });
  assert.equal(authoredContentAt(prepared, 14000).packageId, charts[0].packageId);
  const { replacement, switchAtMs } = swap(2000);
  assert.equal(switchAtMs, 10000);
  assert.equal(replacement.segments[0], prepared.segments[0]);
  assert.equal(replacement.timeline, prepared.timeline);
  for (const ms of [14000, 27000]) {
    game.seekTo(ms);
    const rendered = authoredContentAt(replacement, ms);
    assert.equal(rendered.packageId, charts[1].packageId);
    assert.equal(game.getSnapshot().selectedVariant.variantId, rendered.selectedVariant.variantId);
    assert.deepEqual(authoredRenderEventsAt(replacement, ms).map(e => e.eventId), rendered.resolvedEvents.map(e => e.eventId));
  }
  const down = scheduleMixedChart(replacement, 'Easy', 30000, stream => stream, ({ flow, boxing }, switchAtMs) => game.applyAuthoredChartSwap({ flowConfiguration: configuration(flow), boxingConfiguration: configuration(boxing), switchAtMs, spawnLeadMs: 2000 }));
  assert.equal(down.switchAtMs, 40000);
  const ids = down.replacement.segments.flatMap(segment => segment.renderEvents.map(event => event.eventId));
  assert.equal(new Set(ids).size, ids.length);
  const [last] = authoredRenderEventsAt(down.replacement, 54000);
  assert.notEqual(last.eventId, prepared.boxing.resolvedEvents.at(-1).eventId);
  assert.equal(last.authoredBeat.eventId, last.eventId);
  assert.equal(last.eventId, authoredContentAt(down.replacement, 54000).resolvedEvents[0].eventId);
  for (const ms of [44000, 54000]) {
    game.seekTo(ms);
    const rendered = authoredContentAt(down.replacement, ms);
    assert.equal(rendered.packageId, charts[0].packageId);
    assert.equal(game.getSnapshot().selectedVariant.variantId, rendered.selectedVariant.variantId);
  }
});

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

const isKnee = event => event.type === 'knee_drop_left' || event.type === 'knee_drop_right';

for (const kneeVersion of [2, 3]) test(`canonical v${kneeVersion} knees share one prepared/bound Mixed family and native identities`, async t => {
  const data = await makeFixture(false, kneeVersion), content = await load(data.exported.bytes, data.packageId);
  t.after(() => content.destroy());
  assert.equal(content.getMusicalVariants().schemaVersion, kneeVersion);
  const canonicalPlan = content.getMusicalVariants().kneePlans.find(plan => plan.hands.length === 2);
  const ordinary = {}, projections = {}, calls = [];
  const prepared = await prepareAuthoredTransitionContent(content, { selection: selection(data.packageId), xr: true,
    workoutModifiers: normalizeWorkoutModifiers({ speed: 1.25 }),
    composeKneeContent: async snapshot => {
      const mode = snapshot.selectedVariant.mode;
      calls.push(mode); ordinary[mode] = snapshot;
      assert.equal(content.getSnapshot(), snapshot, 'canonical composition runs while its ordinary mode is selected');
      projections[mode] = content[Symbol.for('aerobeat.web-content.internal-render-projection')]();
      const own = snapshot.resolvedEvents.filter(event => event.variantId === snapshot.selectedVariant.variantId && event.chartId === snapshot.selectedVariant.chartId);
      return composeKneeTimedActions({ ...snapshot, resolvedEvents: own }, transformMusicalKneeCues(canonicalPlan.cues, snapshot.selectedVariant.modifierIds));
    }
  });
  assert.deepEqual(calls, ['flow', 'boxing']);
  assert.equal(prepared.kneesBound, false);
  for (const mode of calls) {
    assert.equal(prepared[mode], ordinary[mode], 'pre-calibration public family remains ordinary');
    assert.ok(!prepared[mode].resolvedEvents.some(isKnee));
    assert.equal(prepared.kneeContent[mode].resolvedEvents.filter(isKnee).length, 3);
    assert.deepEqual(prepared.kneeContent[mode].resolvedEvents.filter(isKnee).map(event => event.phases), canonicalPlan.cues.map(cue => cue.phases), 'no knee retiming');
  }
  const before = JSON.stringify(prepared);
  let binds = 0;
  assert.equal(bindAuthoredTransitionContent(prepared, snapshot => ++binds === 2 ? null : snapshot), null);
  assert.equal(binds, 2);
  assert.throws(() => bindAuthoredTransitionContent(prepared, () => { throw new Error('binding defect'); }), /binding defect/, 'unexpected binding errors must reach the normal error handler, not masquerade as pending calibration');
  assert.equal(JSON.stringify(prepared), before, 'failure leaves the original complete family untouched');
  const graph = {};
  const committed = mode => ({ calibrationId: 'synthetic-joint-xr-calibration', activeHand: null,
    calibration: { cellMetres: mode === 'flow' ? .4 : .3, armSpanM: 1.6, shoulderHeightM: 1.4, facingYawRad: 0, hitPlaneDistanceM: .4, bodyCentreM: { x: 0, z: 0 } } });
  const bound = bindAuthoredTransitionContent({ ...prepared, graph }, snapshot => Object.freeze({ ...snapshot,
    resolvedEvents: Object.freeze(snapshot.resolvedEvents.map(event => {
      if (!isKnee(event)) return event;
      const kneeHandSequence = createXrKneeHandSequenceRuntimeConfig(event, committed(snapshot.selectedVariant.mode));
      assert.ok(kneeHandSequence);
      return Object.freeze({ ...event, kneeHandSequence });
    }))
  }));
  assert.ok(bound); assert.equal(bound.graph, graph); assert.equal(bound.kneesBound, true);
  assert.equal(bound.timeline, prepared.timeline); assert.equal(bound.annotations, prepared.annotations);
  assert.equal(bound.kneeContent, prepared.kneeContent);
  assert.equal(bindAuthoredTransitionContent(bound, () => { throw new Error('must not rebind'); }), bound);
  assert.equal(JSON.stringify(prepared), before);
  const game = createAeroGameplaySessionCoordinator({ countdownStepMs: 1 }); t.after(() => game.destroy());
  const configuration = stream => ({ packageId: stream.packageId, selectedVariant: stream.selectedVariant, resolvedEvents: stream.resolvedEvents });
  game.configureAuthoredModePlan({ plan: bound.modePlan, flowConfiguration: configuration(bound.flow), boxingConfiguration: configuration(bound.boxing), equipmentConfigIdentities: identities });
  game.configureAuthoredHeadingPlan(bound.headingPlan);
  for (const mode of calls) {
    const stream = bound[mode];
    assert.equal(stream.selectedVariant, prepared.kneeContent[mode].selectedVariant);
    assert.notEqual(stream.selectedVariant.variantId, ordinary[mode].selectedVariant.variantId);
    assert.notDeepEqual(stream.selectedVariant.scoreIdentityHash, ordinary[mode].selectedVariant.scoreIdentityHash);
    assert.equal(stream.selectedVariant.chartId, ordinary[mode].selectedVariant.chartId);
    assert.deepEqual(stream.selectedVariant.mapHash, ordinary[mode].selectedVariant.mapHash);
    assert.ok(stream.resolvedEvents.every(event => event.variantId === stream.selectedVariant.variantId));
    for (const event of stream.resolvedEvents) {
      const rendered = bound.renderEvents[mode].find(item => item.eventId === event.eventId);
      assert.deepEqual(rendered, { ...projections[mode].find(item => item.eventId === event.eventId), ...event }, 'private ordinary fields/colours plus derived public identity; knees appended');
    }
    frozenTree(stream);
  }
  for (const at of [0, 10000, 40000]) {
    game.seekTo(at);
    const segment = authoredContentAt(bound, at), render = authoredRenderEventsAt(bound, at);
    assert.equal(segment.selectedVariant.variantId, game.getSnapshot().selectedVariant.variantId);
    assert.deepEqual(render.map(event => event.eventId), segment.resolvedEvents.map(event => event.eventId));
    assert.ok(render.every(event => event.variantId === segment.selectedVariant.variantId));
    assert.equal(authoredContentAt(bound, at), authoredContentAt(bound, at + 1));
  }
  assert.equal(bound.segments.flatMap(segment => segment.content.resolvedEvents).filter(isKnee).length, 3, 'existing center ownership admits every canonical knee exactly once');
  const unsafe = structuredClone(bound.modePlan);
  unsafe.transitions[0].cutTimeMs = 5000;
  unsafe.transitions[0].cueTimeMs = 2000;
  const rejected = createAeroGameplaySessionCoordinator(); t.after(() => rejected.destroy());
  assert.throws(() => rejected.configureAuthoredModePlan({ plan: unsafe, flowConfiguration: configuration(bound.flow), boxingConfiguration: configuration(bound.boxing), equipmentConfigIdentities: identities }), { code: 'authored_mode_cut_unsafe' });
  const unsafeHeading = structuredClone(bound.headingPlan);
  unsafeHeading.transitions[0].cutTimeMs = 14000; unsafeHeading.transitions[0].cueTimeMs = 11000;
  assert.throws(() => game.configureAuthoredHeadingPlan(unsafeHeading), { code: 'authored_heading_cut_unsafe' });
  game.reset(0);
  const input = { sourceIdentity: 'synthetic-joint-input', calibration: { calibrationId: 'synthetic-joint-xr-calibration', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: clock(0, false), input });
  assert.equal(game.requestStart(0, { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: 'xr' }).accepted, true);
  for (const at of [1, 2, 3]) game.advance({ timestampMs: at, clock: clock(0, false) });
  let wallMs = 4;
  for (const at of [6500, 10000, 15500, 40000, 48000, 60000]) {
    const mode = authoredContentAt(bound, at).selectedVariant.mode;
    const equipmentPoses = ['left_wrist', 'right_wrist'].map(role => ({ role, mode, anchor: { x: 3, y: 2, z: 0 }, scale: 1, orientation: { x: 0, y: 0, z: 0, w: 1 }, geometryIdentity: mode === 'flow' ? 'aerobeat/saber_capsule_v1' : 'aerobeat/glove_obb_v1', configIdentity: identities[mode] }));
    const measuredMs = wallMs++;
    const anchor = name => ({ schema: 'aerobeat/body_grid_anchor_snapshot', version: 1, anchor: name, calibrationId: 'synthetic-joint-xr-calibration', measurementTimestampMs: measuredMs, valid: true, confidence: 1, rawX: .875, rawY: 1 / 6, x: .875, y: 1 / 6, cell: 3, subcell: 15 });
    const latestEvidence = { schema: 'aerobeat/gameplay_evidence_snapshot', version: 1, calibrationId: 'synthetic-joint-xr-calibration', measuredSourceFrameId: `joint-fixture-${measuredMs}`, measurementTimestampMs: measuredMs, provenance: 'measured', activeBoxingActions: [], anchors: ['nose', 'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist'].map(anchor), entries: [] };
    game.advance({ timestampMs: measuredMs, clock: clock(at, true), input: { ...input, latestEvidence }, equipmentPoses });
  }
  const selected = bound.segments.flatMap(segment => segment.content.resolvedEvents);
  assert.deepEqual(game.getJudgements().map(row => row.eventId).sort(), selected.map(event => event.eventId).sort(), 'actual native GP judges every owned ordinary/knee demand once');
  for (const mode of calls) {
    const stream = bound[mode], partition = game.getScorePartitions().find(row => row.variantId === stream.selectedVariant.variantId);
    assert.ok(partition, `${mode} has its native derived score partition`);
    assert.deepEqual(partition.scoreIdentityHash, stream.selectedVariant.scoreIdentityHash);
    assert.equal(partition.chartId, stream.selectedVariant.chartId);
    const owned = selected.filter(event => event.variantId === stream.selectedVariant.variantId);
    assert.equal(partition.misses, owned.length, `${mode} native partition counts every owned demand`);
    assert.ok(game.getJudgements().filter(row => row.rulesetId === stream.selectedVariant.rulesetId).some(row => owned.some(event => isKnee(event) && event.eventId === row.eventId)), `${mode} native judgement includes a canonical knee`);
  }
});

test('empty canonical composition preserves ordinary preparation without an extra knee family', async t => {
  const data = await fixture(), content = await load(data.exported.bytes, data.packageId); t.after(() => content.destroy());
  const chosen = selection(data.packageId);
  for (const composeKneeContent of [undefined, snapshot => composeKneeTimedActions(snapshot, [])]) {
    const prepared = await prepareAuthoredTransitionContent(content, { selection: chosen, xr: true, composeKneeContent });
    assert.equal(Object.hasOwn(prepared, 'kneeContent'), false);
    assert.equal(prepared.kneesBound, false);
    assert.equal(bindAuthoredTransitionContent(prepared, () => { throw new Error('empty family must not bind'); }), prepared);
  }
});

for (const [xr, manual] of [[true, false], [true, true]]) test(`actual binary→closed loader→assembly→native Mixed/heading SDK (${xr ? 'VR' : 'normal'}, ${manual ? 'authored 2400/600ms left/return' : 'legacy detected route'})`, async () => {
  const data = await (manual ? manualFixture() : fixture());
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
  if (manual) {
    assert.equal(prepared.modePlan.cueDurationMs, 2400);
    assert.equal(prepared.headingPlan.cueDurationMs, 600);
    assert.deepEqual(prepared.headingPlan.transitions.map(cut => [cut.cutTimeMs, cut.state.clockPosition, cut.state.headingDegrees]), [[18000, 11, 330], [24000, 12, 0]]);
    assert.deepEqual(prepared.timeline.cues.map(cue => [cue.kind, cue.startMs, cue.endMs]), [
      ['boxing', 7600, 10000], ['left', 17400, 18000], ['stance', 19500, 20500], ['right', 23400, 24000], ['flow', 37600, 40000]
    ]);
    for (const cue of prepared.timeline.cues) {
      assert.equal(authoredTransitionStateAt(prepared.timeline, cue.startMs).cue.id, cue.id);
      assert.equal(authoredTransitionStateAt(prepared.timeline, cue.endMs - .001).cue.id, cue.id);
      assert.notEqual(authoredTransitionStateAt(prepared.timeline, cue.endMs).cue?.id, cue.id);
    }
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
  assert.equal(game.getSnapshot().session.state, 'calibrating');
  assert.deepEqual(game.requestStart(0, { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: xr ? 'xr' : 'camera' }), { accepted: false, reason: 'calibration_required' });
  const input = { sourceIdentity: 'synthetic-runtime-input', calibration: { calibrationId: 'runtime-calibration', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: clock(0, false), input });
  assert.equal(game.requestStart(0, { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: xr ? 'xr' : 'camera' }).accepted, true);
  for (const t of [1, 2, 3]) game.advance({ timestampMs: t, clock: clock(0, false) });
  assert.equal(game.getSnapshot().session.state, 'playing');
  // No contact is synthesized: advancing the real SDK produces ordinary misses.
  let wallMs = 10;
  const probes = [0, 6999, 7000, 7600, 9999, 10000, 14999, 15000, 17400, 17999, 18000, 19500, 20000, 20500, 21000, 23400, 23999, 24000, 30000, 36000, 37600, 39999, 40000, 49000];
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

test('default Mixed preparation preserves existing native map modifier choices on both streams', async t => {
  const data = await fixture();
  const modifierIds = ['any_punch', 'cross_body', 'no_squats', 'no_weaves'];
  for (const xr of [false, true]) {
    const content = await load(data.exported.bytes, data.packageId);
    t.after(() => content.destroy());
    await content.selectVariant(content.getSnapshot().selectedVariant.variantId, { modifierIds });
    const chosen = selection(data.packageId); assert.ok(chosen);
    // The component supplies no unrelated workout-choice override.
    const prepared = await prepareAuthoredTransitionContent(content, { selection: { ...chosen, direction: xr ? 'ninety' : null }, xr });
    for (const mode of ['flow', 'boxing']) assert.deepEqual(prepared[mode].selectedVariant.provenance.requestedModifierIds, modifierIds, `${mode}, XR ${xr}`);
    assert.equal(prepared.flow.selectedVariant.rulesetId, 'flow_colliders_v1');
    assert.equal(prepared.boxing.selectedVariant.rulesetId, xr ? 'boxing_collider_vr_v1' : 'boxing_collider_v1');
    assert.equal(content.getSnapshot().selectedVariant.variantId, prepared.initial.selectedVariant.variantId);
    assert.deepEqual(content.getSnapshot().selectedVariant.provenance.requestedModifierIds, modifierIds);
  }
});

test('actual variant composition keeps native normal/VR charts and mode-compatible modifier choices', async () => {
  const data = await fixture();
  for (const xr of [false, true]) {
    const content = await load(data.exported.bytes, data.packageId);
    const chosen = selection(data.packageId); assert.ok(chosen);
    const workoutModifiers = normalizeWorkoutModifiers({ oneHanded: 'left', seated: true, speed: 1.25, noObstacles: true, noBombs: true });
    const prepared = await prepareAuthoredTransitionContent(content, { selection: { ...chosen, direction: xr ? 'ninety' : null }, xr, workoutModifiers });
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
  for (const value of [{}, { packageId: data.packageId, mode: null, direction: null }, { packageId: data.packageId, mode: 'mixed', direction: 'ninety', extra: true }]) assert.throws(() => normalizeAuthoredTransitionSelection(value));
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
    await assert.rejects(() => prepareAuthoredTransitionContent(runtime, { selection: chosen, xr: true }), missing === 'all' ? /no loaded musical annotations/ : /missing a selected authored plan/);
    if (missing !== 'all') {
      const independent = { packageId: data.packageId, mode: missing === 'mixed' ? null : 'mixed', direction: missing === 'ninety' ? null : 'ninety' };
      const prepared = await prepareAuthoredTransitionContent(runtime, { selection: independent, xr: true });
      assert.equal(Boolean(prepared.modePlan), missing !== 'mixed');
      assert.equal(Boolean(prepared.headingPlan), missing !== 'ninety');
    }
    runtime.destroy();
  }
});

test('native authored heading admission accepts adjacent 10/11/12/1/2 routes, keeps closed negative gates', async () => {
  const data = await manualFixture();
  const content = await load(data.exported.bytes, data.packageId);
  const chosen = selection(data.packageId); assert.ok(chosen);
  const prepared = await prepareAuthoredTransitionContent(content, { selection: chosen, xr: true });
  const configure = () => {
    const game = createAeroGameplaySessionCoordinator();
    const configuration = stream => ({ packageId: stream.packageId, selectedVariant: stream.selectedVariant, resolvedEvents: stream.resolvedEvents });
    game.configureAuthoredModePlan({ plan: prepared.modePlan, flowConfiguration: configuration(prepared.flow), boxingConfiguration: configuration(prepared.boxing), equipmentConfigIdentities: identities });
    return game;
  };
  // This wider route exercises the native admission boundary, not a claim that
  // the current two-cut manual producer emits all these states or detector data.
  const route = { ...structuredClone(prepared.headingPlan), transitions: [11, 10, 11, 12, 1, 2, 1, 12].map((clockPosition, index) => {
    const cutTimeMs = 18000 + index * 2000;
    return { id: `ninety:authored:adjacent-${index}`, sourceCandidateId: `adjacent-${index}`, sourceCandidateKind: 'authored', cueTimeMs: cutTimeMs - 600, cutTimeMs, authoredBeat: cutTimeMs / 500, state: { clockPosition, headingDegrees: clockPosition % 12 * 30 } };
  }) };
  const game = configure();
  game.configureAuthoredHeadingPlan(route);
  for (const [index, cut] of route.transitions.entries()) {
    game.seekTo(cut.cutTimeMs - .001);
    assert.deepEqual(game.getSnapshot().authoredHeadingPlan.currentState, index ? route.transitions[index - 1].state : route.initialState);
    game.seekTo(cut.cutTimeMs);
    assert.deepEqual(game.getSnapshot().authoredHeadingPlan.currentState, cut.state);
  }
  game.destroy();
  for (const [label, mutate] of [
    ['unknown mode field', plan => { plan.unapproved = true; }],
    ['zero duration', plan => { plan.cueDurationMs = 0; }],
    ['negative duration', plan => { plan.cueDurationMs = -1; }],
    ['nonfinite duration', plan => { plan.cueDurationMs = Infinity; }],
    ['duration/cut mismatch', plan => { plan.cueDurationMs++; }]
  ]) {
    const rejected = createAeroGameplaySessionCoordinator();
    const plan = structuredClone(prepared.modePlan); mutate(plan);
    const configuration = stream => ({ packageId: stream.packageId, selectedVariant: stream.selectedVariant, resolvedEvents: stream.resolvedEvents });
    assert.throws(() => rejected.configureAuthoredModePlan({ plan, flowConfiguration: configuration(prepared.flow), boxingConfiguration: configuration(prepared.boxing), equipmentConfigIdentities: identities }), { code: 'authored_mode_plan_invalid' }, label);
    rejected.destroy();
  }
  for (const [label, mutate] of [
    ['unknown heading field', plan => { plan.unapproved = true; }],
    ['zero heading duration', plan => { plan.cueDurationMs = 0; }],
    ['heading duration mismatch', plan => { plan.cueDurationMs++; }],
    ['nonadjacent teleport', plan => { plan.transitions[0].state = { clockPosition: 10, headingDegrees: 300 }; }],
    ['outside ninety range', plan => { plan.transitions[1].state = { clockPosition: 9, headingDegrees: 270 }; }],
    ['clock/degree disagreement', plan => { plan.transitions[0].state.headingDegrees = 30; }],
    ['unfinished manual route', plan => { plan.transitions.pop(); }],
    ['detected route may not use manual excursion', plan => { for (const cut of plan.transitions) { cut.sourceCandidateKind = 'drop'; cut.id = `ninety:drop:${cut.sourceCandidateId}`; } }]
  ]) {
    const rejected = configure();
    const plan = structuredClone(route); mutate(plan);
    assert.throws(() => rejected.configureAuthoredHeadingPlan(plan), { code: 'authored_heading_plan_invalid' }, label);
    rejected.destroy();
  }
  content.destroy();
});

test('Boxing Off binds stance only to native Boxing without a heading or mode cut', async t => {
  const data = await fixture(), bundle = structuredClone(data.bundle);
  const annotations = bundle.musicalVariants;
  annotations.plans = [{ variant: 'mixed', initialState: { mode: 'boxing' }, transitions: [] }];
  const [exported] = await exportConvertedPackages({ bundle, song: data.audio });
  const content = await load(exported.bytes, data.packageId);
  t.after(() => content.destroy());
  const selection = normalizeAuthoredTransitionSelection({ packageId: data.packageId, mode: 'boxing', direction: null });
  await assert.rejects(prepareAuthoredTransitionContent(content, { selection }), /native Boxing/);
  for (const xr of [false, true]) {
    const variant = content.getSnapshot().variants.find(v => v.rulesetId === (xr ? 'boxing_collider_vr_v1' : 'boxing_collider_v1'));
    await content.selectVariant(variant.variantId, { modifierIds: [] });
    const { timeline, modePlan, headingPlan, initial } = await prepareAuthoredTransitionContent(content, { selection, xr });
    assert.equal(initial.selectedVariant.variantId, variant.variantId);
    assert.equal(modePlan, null); assert.equal(headingPlan, null);
    const [action] = annotations.stanceActions;
    assert.equal(authoredTransitionStateAt(timeline, action.startTimeMs - 1).cue, null);
    assert.equal(authoredTransitionStateAt(timeline, action.startTimeMs).cue.kind, 'stance');
    const after = authoredTransitionStateAt(timeline, action.endTimeMs);
    assert.equal(after.mode, 'boxing'); assert.equal(after.headingDegrees, 0);
    assert.equal(after.cue, null); assert.equal(after.targetStance, 'right_front');
  }
});

test('independent selections retain real native base stream, modifiers and forward-only Mixed on webcam', async t => {
  const data = await fixture();
  for (const rulesetId of ['flow_colliders_v1', 'boxing_collider_v1', 'boxing_collider_vr_v1']) {
    const content = await load(data.exported.bytes, data.packageId);
    t.after(() => content.destroy());
    const variant = content.getSnapshot().variants.find(item => item.rulesetId === rulesetId);
    await content.selectVariant(variant.variantId, { modifierIds: ['one_handed_left', 'speed_fast'] });
    const original = content.getSnapshot();
    const selected = normalizeAuthoredTransitionSelection({ packageId: data.packageId, mode: null, direction: 'ninety' });
    const prepared = await prepareAuthoredTransitionContent(content, { selection: selected, xr: true });
    assert.equal(prepared.modePlan, null);
    assert.equal(prepared.initial.selectedVariant.variantId, original.selectedVariant.variantId);
    assert.deepEqual(prepared.initial.selectedVariant.provenance.requestedModifierIds, original.selectedVariant.provenance.requestedModifierIds);
    assert.deepEqual(prepared.initial.resolvedEvents, original.resolvedEvents);
    assert.equal(prepared.timeline.initialMode, variant.mode);
    assert.deepEqual(prepared.timeline.modeTransitions, []);
    assert.ok(!prepared.timeline.cues.some(cue => ['flow', 'boxing'].includes(cue.kind)));
    assert.equal(prepared.segments.length, 1);
    assert.equal(content.getSnapshot().selectedVariant.variantId, original.selectedVariant.variantId);
    assert.equal(prepared[variant.mode === 'flow' ? 'boxing' : 'flow'], undefined, 'does not resolve another native mode');
    const native = createAeroGameplaySessionCoordinator();
    t.after(() => native.destroy());
    native.configureContent({ packageId: data.packageId, selectedVariant: prepared.initial.selectedVariant, resolvedEvents: prepared.initial.resolvedEvents });
    native.configureAuthoredHeadingPlan(prepared.headingPlan);
    assert.equal(native.getSnapshot().authoredModePlan, null);
    assert.equal(native.getSnapshot().selectedVariant.variantId, original.selectedVariant.variantId);
    native.seekTo(18000);
    assert.equal(native.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, 30);
  }
  const content = await load(data.exported.bytes, data.packageId);
  t.after(() => content.destroy());
  const mixedOnly = normalizeAuthoredTransitionSelection({ packageId: data.packageId, mode: 'mixed', direction: null });
  const prepared = await prepareAuthoredTransitionContent(content, { selection: mixedOnly, xr: false });
  assert.equal(prepared.headingPlan, null);
  assert.deepEqual(prepared.timeline.headingTransitions, []);
  assert.ok(prepared.timeline.cues.every(cue => !['left', 'right'].includes(cue.kind)));
  for (const songMs of [0, 18000, 24000, 40000]) {
    const state = authoredTransitionStateAt(prepared.timeline, songMs);
    assert.equal(state.clockPosition, 12); assert.equal(state.headingDegrees, 0);
  }
  assert.equal(authoredContentAt(prepared, 10000).selectedVariant.mode, 'boxing');
  assert.equal(content.getSnapshot().selectedVariant.variantId, prepared.initial.selectedVariant.variantId);
});

test('camera heading fails before stream preparation; loaded canonical full-circle is independently selected', async t => {
  const data = await fixture(), content = await load(data.exported.bytes, data.packageId);
  t.after(() => content.destroy());
  const before = content.getSnapshot();
  const combined = selection(data.packageId);
  for (const mode of [null, 'mixed']) {
    const beforePreparation = content.getSnapshot();
    await assert.rejects(() => prepareAuthoredTransitionContent(content, { selection: { ...combined, mode }, xr: false }), /requires VR/);
    assert.equal(content.getSnapshot(), beforePreparation);
    const full = normalizeAuthoredTransitionSelection({ packageId: data.packageId, mode, direction: 'full-circle' });
    await assert.rejects(() => prepareAuthoredTransitionContent(content, { selection: full, xr: false }), /requires VR/);
    assert.equal(content.getSnapshot(), beforePreparation);
    const prepared = await prepareAuthoredTransitionContent(content, { selection: full, xr: true });
    assert.equal(prepared.headingPlan.variant, 'full-circle');
    assert.equal(Boolean(prepared.modePlan), mode === 'mixed');
    assert.deepEqual(prepared.timeline.headingTransitions, [], 'loaded empty safe full-circle stays no-turn, not twelve-heading positive proof');
    assert.ok(prepared.timeline.cues.every(cue => !['left', 'right'].includes(cue.kind)));
  }
  assert.doesNotThrow(() => assertAuthoredTransitionInput({ ...combined, direction: null }, false));
  const snapshot = authoredTransitionCapabilities(content, combined, true);
  assert.deepEqual(snapshot.loadedPlans, ['mixed', 'ninety', 'full-circle']);
  assert.deepEqual(snapshot.supportedPlans, ['mixed', 'ninety', 'full-circle']);
  assert.deepEqual(snapshot.nativeStreams.map(stream => stream.rulesetId).sort(), ['flow_colliders_v1', 'boxing_collider_v1', 'boxing_collider_vr_v1'].sort());
  assert.equal(snapshot.selection, combined); assert.equal(snapshot.locked, true);
  frozenTree(snapshot);
  assert.equal(authoredTransitionCapabilities(content, { ...combined, packageId: 'another' }, false).selection, null);
  assert.equal(authoredTransitionCapabilities(content, null, false).selection, null);
  const noCharts = { getSnapshot: () => ({ ...before, variants: [], selectedVariant: null }), getMusicalVariants: () => content.getMusicalVariants() };
  await assert.rejects(() => prepareAuthoredTransitionContent(noCharts, { selection: { ...combined, direction: null } }), /requires native Flow and Boxing/);
  await assert.rejects(() => prepareAuthoredTransitionContent(noCharts, { selection: { ...combined, mode: null }, xr: true }), /requires the selected native/);
  assert.deepEqual(authoredTransitionCapabilities(noCharts, combined, false).supportedPlans, []);
  const empty = { getSnapshot: () => ({ state: 'empty' }) };
  assert.deepEqual(authoredTransitionCapabilities(empty, combined, false), { packageId: null, loadedPlans: [], supportedPlans: [], nativeStreams: [], selection: null, locked: false });
  // Requires the approved matching SDK extension; no alias or alternate configure path.
  const native = createAeroGameplaySessionCoordinator(); t.after(() => native.destroy());
  native.configureContent({ packageId: before.packageId, selectedVariant: before.selectedVariant, resolvedEvents: before.resolvedEvents });
  const fullPlan = content.getMusicalVariants().plans.find(plan => plan.variant === 'full-circle');
  assert.deepEqual(fullPlan.transitions, []);
  native.configureAuthoredHeadingPlan(fullPlan);
  assert.equal(native.getSnapshot().authoredHeadingPlan.variant, 'full-circle');
  assert.deepEqual(native.getSnapshot().authoredHeadingPlan.currentState, { clockPosition: 12, headingDegrees: 0 });
});

test('optional unchanged genuine five-cue binary admits native VR calibration/Start and exact-cut seeks', async t => {
  const artifact = new URL('../../.mixed-engine-authoring/.tmp/engine-review-15e09-easy/hand-authored-review.aeropkg', import.meta.url);
  let bytes;
  try { bytes = await readFile(artifact); } catch (error) {
    if (error.code === 'ENOENT') { t.skip('genuine private .tmp artifact absent; persistent producer-backed manual regression still runs'); return; }
    throw error;
  }
  assert.equal(createHash('sha256').update(bytes).digest('hex'), 'ea298468fd5faba22d223eff8144b6dac387e7001a9e409b9b0e6471a6d8ddd3', 'use original full-five artifact, never a replacement or edited sidecar');
  const metadata = await inspectAuthoredPackageExport(bytes);
  const content = await load(bytes, metadata.packageId);
  t.after(() => content.destroy());
  const chosen = selection(metadata.packageId); assert.ok(chosen);
  const prepared = await prepareAuthoredTransitionContent(content, { selection: chosen, xr: true });
  const before = JSON.stringify(prepared);
  assert.equal(prepared.modePlan.cueDurationMs, 2400);
  assert.equal(prepared.headingPlan.cueDurationMs, 600);
  assert.deepEqual(prepared.headingPlan.transitions.map(cut => cut.state.clockPosition), [11, 12]);
  assert.deepEqual(prepared.timeline.cues.map(cue => cue.kind).sort(), ['boxing', 'flow', 'left', 'right', 'stance']);
  const game = createAeroGameplaySessionCoordinator({ countdownStepMs: 1 });
  t.after(() => game.destroy());
  const configuration = stream => ({ packageId: stream.packageId, selectedVariant: stream.selectedVariant, resolvedEvents: stream.resolvedEvents });
  game.configureAuthoredModePlan({ plan: prepared.modePlan, flowConfiguration: configuration(prepared.flow), boxingConfiguration: configuration(prepared.boxing), equipmentConfigIdentities: identities });
  game.configureAuthoredHeadingPlan(prepared.headingPlan);
  const request = { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: 'xr' };
  assert.deepEqual(game.requestStart(0, request), { accepted: false, reason: 'calibration_required' });
  const input = { sourceIdentity: 'synthetic-xr-calibration-for-source-test', calibration: { calibrationId: 'genuine-package-test-calibration', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: clock(0, false), input });
  assert.equal(game.requestStart(0, request).accepted, true);
  for (const at of [1, 2, 3]) game.advance({ timestampMs: at, clock: clock(0, false) });
  assert.equal(game.getSnapshot().session.state, 'playing');
  game.pause(4);
  const cuts = [...prepared.modePlan.transitions, ...prepared.headingPlan.transitions].map(cut => cut.cutTimeMs);
  for (const songMs of [...cuts.flatMap(cut => [cut - .001, cut]), ...cuts.reverse(), 0]) {
    game.seekTo(songMs);
    const expected = authoredTransitionStateAt(prepared.timeline, songMs);
    assert.equal(game.getSnapshot().selectedVariant.mode, expected.mode);
    assert.deepEqual(game.getSnapshot().authoredHeadingPlan.currentState, { clockPosition: expected.clockPosition, headingDegrees: expected.headingDegrees });
    assert.equal(game.getJudgements().length, 0);
  }
  game.reset(5);
  assert.equal(game.getSnapshot().selectedVariant.mode, 'flow');
  assert.equal(game.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, 0);
  assert.equal(JSON.stringify(prepared), before, 'native lifecycle leaves all real selected streams and source sidecar unchanged');
});
