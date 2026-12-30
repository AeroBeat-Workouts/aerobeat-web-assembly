// @ts-check
// Source-only execution of exact AeroGame methods, with the actual native SDK
// and XR pose/calibration functions. No DOM/Canvas/browser/headset acceptance.
import test from 'node:test';
import { playCountdown } from '../src/play-countdown.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createAeroGameplaySessionCoordinator, createAeroPrototypeProfileRegistry } from '@aerobeat/web-gameplay';
import { isResolvedEquipmentPose } from '@aerobeat/web-contracts';
import { authoredContentAt, authoredFrameSongMs, normalizeAuthoredTransitionSelection, assertAuthoredTransitionInput, authoredTransitionCapabilities, prepareAuthoredTransitionContent } from '../src/authored-transition-runtime.js';
import { gameplayFlowColliderSettings, gameplayBoxingColliderSettings } from '../src/gameplay-visual-runtime.js';
import { defaultAeroGameSetupSnapshot } from '../src/game-setup-coordinator.js';
import { createAuthoredTransitionTimeline, authoredTransitionStateAt, authoredXrLaneState } from '../src/authored-transition-timeline.js';
import { activeWorkoutHand, defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from '../src/workout-modifiers.js';
import { composeKneeTimedActions, transformMusicalKneeCues } from '@aerobeat/web-content';
import { xrGloveMetresPerModelUnit } from '@aerobeat/web-renderer';
import { createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig } from '../src/knee-hand-sequence-runtime.js';
import { defaultKneeStrikeTuning, kneePhasesFor } from '../src/knee-strike-tuning.js';
import { bindAuthoredTransitionContent, authoredRenderEventsAt } from '../src/authored-transition-runtime.js';
import { isBoxingColliderRulesetId, preferredBoxingColliderVariant } from '../src/gameplay-mode-selection.js';
import { gameplayRulesetIds, flowGameplayRulesetIds, boxingGameplayRulesetIds } from '../src/gameplay-mode-selection.js';
import { equipmentColliderAnchors } from '../src/equipment-collider-anchors.js';
import { createSongFever } from '../src/song-fever.js';
import { syncHazardHeadFeedback } from '../src/hazard-muffle.js';
import { captureXrBodyMetrics, placeXrBody, restoreXrBodyMetrics } from '../src/xr-body-metrics.js';
import { createXrCalibration, xrCalibrationFromHead, xrGloveScale, xrEquipmentFrame, xrRenderEquipmentPoses, xrModeCalibration, xrRendererRig, xrTposeCalibration } from '../src/xr-equipment-source.js';

const production = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
// Class methods end at column two. Execute each complete production method
// unchanged; do not recreate its control flow or test source strings for a fix.
function method(name, imports) {
  const start = [production.indexOf(`\n  ${name}(`), production.indexOf(`\n  async ${name}(`)].find(index => index >= 0) ?? -1;
  assert.ok(start >= 0, `production ${name} exists`);
  const end = production.indexOf('\n  }\n', start);
  assert.ok(end > start, `production ${name} closes`);
  const text = production.slice(start, end + 5).trim();
  return Function(...Object.keys(imports), `return ({${text}}).${name};`)(...Object.values(imports));
}
test('No Hop binds trusted zero bounce only for selected workouts; VR Boxing stays steady', async () => {
  const { createTestPresentationConfig, defaultTestPresentationConfig: authored, normalizeTestPresentationConfig } = await import('@aerobeat/web-renderer');
  const sync = method('syncXrBoxingPresentationConfig', { createTestPresentationConfig, rendererPresentationForVariant: value => value });
  for (const xrPresentation of [null, {}]) for (const selectedVariant of ['flow', 'boxing_collider']) {
    let actual = authored;
    const renderer = { get testPresentationConfig() { return actual; }, setTestPresentationConfig(value) { actual = normalizeTestPresentationConfig(value); } };
    const graph = { renderer, content: { getSnapshot: () => ({ selectedVariant }) } };
    const state = { xrPresentation, testPresentationConfig: authored, workoutModifiers: normalizeWorkoutModifiers({ noHop: true }), recordedTestPlayback: false };
    sync.call(state, graph);
    assert.deepEqual(actual, { ...authored, bounceHeightWorldUnits: 0 });
    assert.deepEqual(workoutModifierIds(state.workoutModifiers, 'flow'), []);
    state.workoutModifiers = defaultWorkoutModifiers;
    sync.call(state, graph);
    assert.equal(actual.bounceHeightWorldUnits, xrPresentation && selectedVariant === 'boxing_collider' ? 0 : authored.bounceHeightWorldUnits);
    const bounce = actual.bounceHeightWorldUnits;
    sync.call(state, graph, true);
    assert.deepEqual(actual, { ...authored, skyMode: 'off', bounceHeightWorldUnits: bounce });
    const cached = actual;
    sync.call(state, graph, true);
    assert.equal(actual, cached);
    state.workoutModifiers = normalizeWorkoutModifiers({ noHop: true, earlySpawn: true });
    sync.call(state, graph, true);
    assert.deepEqual(actual, { ...authored, skyMode: 'off', bounceHeightWorldUnits: 0 });
    sync.call(state, graph, false);
    assert.deepEqual(actual, { ...authored, bounceHeightWorldUnits: 0 });
    state.recordedTestPlayback = true;
    sync.call(state, graph, true);
    assert.equal(actual, authored);
  }
});
const identity = { schema: 'aerobeat/equipment_config_identity', version: 1, algorithm: 'sha256', value: 'c'.repeat(64) };
const hash = { schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: 'a'.repeat(64) };
const variant = mode => ({ variantId: `transport-${mode}`, chartId: `transport-${mode}`, mode, rulesetId: mode === 'flow' ? 'flow_colliders_v1' : 'boxing_collider_vr_v1', recipeId: null, modifierIds: [], ranked: false, localOnly: true, mapHash: hash, scoreIdentityHash: hash, provenance: { kind: 'authored' } });
const cut = (id, at, state, duration) => ({ id: `${state.mode ? 'mixed' : 'ninety'}:authored:${id}`, sourceCandidateId: id, sourceCandidateKind: 'authored', cueTimeMs: at - duration, cutTimeMs: at, authoredBeat: at / 500, state });
const modePlan = { variant: 'mixed', cueDurationMs: 2400, initialState: { mode: 'flow' }, transitions: [cut('boxing', 10000, { mode: 'boxing' }, 2400), cut('flow', 40000, { mode: 'flow' }, 2400)] };
const headingPlan = { variant: 'ninety', cueDurationMs: 600, initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: [cut('left', 18000, { clockPosition: 11, headingDegrees: 330 }, 600), cut('right', 24000, { clockPosition: 12, headingDegrees: 0 }, 600)] };

function harness(t) {
  const game = createAeroGameplaySessionCoordinator({ countdownStepMs: 1 });
  t.after(() => game.destroy());
  const flow = { packageId: 'transport-fixture', selectedVariant: variant('flow'), resolvedEvents: [] };
  const boxing = { ...flow, selectedVariant: variant('boxing') };
  game.configureAuthoredModePlan({ plan: modePlan, flowConfiguration: flow, boxingConfiguration: boxing, equipmentConfigIdentities: { flow: identity, boxing: identity } });
  game.configureAuthoredHeadingPlan(headingPlan);
  const calibrationId = 'committed-transport-calibration';
  const input = { sourceIdentity: 'transport-source', calibration: { calibrationId, readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  game.advance({ timestampMs: 0, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false }, input });
  game.requestStart(0, { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: 'xr' });
  for (const timestampMs of [1, 2, 3]) game.advance({ timestampMs, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false } });
  game.pause(4);
  const body = createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.7, facingYawRad: .35, bodyCentreM: { x: 2, z: -1 } });
  const orientation = Object.freeze({ x: 0, y: 0, z: 0, w: 1 });
  const grips = { left: { position: { x: 1.6, y: 1.3, z: -1.5 }, orientation }, right: { position: { x: 2.4, y: 1.35, z: -1.6 }, orientation } };
  const head = Object.freeze({ position: Object.freeze({ x: 2, y: 1.7, z: -1 }), orientation });
  const renders = [], rigs = [], samples = [];
  const graph = {
    gameplay: game,
    content: { getSnapshot: () => ({ state: 'ready', packageId: flow.packageId, generation: 1, selectedVariant: flow.selectedVariant }) },
    input: { getSnapshot: () => null },
    renderer: {
      getXrViewerPose: () => head,
      setXrRig: rig => rigs.push(rig),
      setGameplayCameraPose() {},
      renderGameplayFrameWithCursorsAndEquipment(frame, cursors, options, equipment) {
        const expectedMode = game.getSnapshot().selectedVariant.mode;
        for (const pose of equipment) {
          assert.ok(isResolvedEquipmentPose(pose), 'actual builder produces valid native equipment');
          assert.equal(pose.mode, expectedMode, 'strict renderer same-mode invariant is not bypassed');
        }
        renders.push({ frame, equipment });
        return equipment;
      }
    }
  };
  const timeline = createAuthoredTransitionTimeline({ schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs: 60000, plans: [modePlan, headingPlan], stanceActions: [] });
  const prepared = { graph, packageId: flow.packageId, generation: 1, flow, boxing, timeline, segments: [{ startMs: 0, endMs: 10000, content: flow }, { startMs: 10000, endMs: 40000, content: boxing }, { startMs: 40000, endMs: Infinity, content: flow }] };
  const imports = { playCountdown, syncHazardHeadFeedback, xrCalibrationFromHead, captureXrBodyMetrics, placeXrBody, restoreXrBodyMetrics, authoredContentAt, authoredFrameSongMs, authoredTransitionStateAt, authoredXrLaneState, activeWorkoutHand, gameplayRulesetIds, flowGameplayRulesetIds, boxingGameplayRulesetIds, equipmentColliderAnchors, xrRenderEquipmentPoses, xrModeCalibration, xrRendererRig, xrTposeCalibration,
    xrEquipmentFrame: options => { samples.push(options); return xrEquipmentFrame(options); },
    XR_TPOSE_HOLD_MS: 1000, XR_LOSS_PAUSE_MS: 300,
    // Unrelated visual tuning/UI adapters have no bearing on gear construction.
    rendererVisualScalesId: () => 'fixed-test-scales', GAMEPLAY_CURSOR_GRID: { columns: 4, rows: 3 }
  };
  const host = {
    graph, preparedAuthoredTransitions: prepared, authoredEquipmentFrameKey: null,
    sessionInputKind: 'xr', sessionGeneration: 1, frameTimer: 0, menuOpen: false,
    equipmentConfigIdentity: identity, currentEquipmentPoses: [], lastValidEquipmentPoses: [], xrEquipment: null,
    visualTestEvidenceTimestampMs: -1, visualTestEvidenceFrameSequence: 0,
    cameraPoses: { flow: {}, boxing: {} }, desiredGameSetup: { flowCorpseFade: 1, boxingCorpseFade: 1, noseMarkerVisible: false }, lastAppliedScaleId: 'fixed-test-scales',
    xrPresentation: { body, mode: 'flow', calibration: xrModeCalibration(body, 'flow'), playCalibrationId: calibrationId, lostSinceMs: null, recalibrate: false },
    xrInputPoses: () => grips,
    syncXrBoxingPresentationConfig() {},
    rendererFrame: () => ({ presentation: game.getSnapshot().selectedVariant.mode === 'flow' ? 'flow' : 'boxing_collider' })
  };
  for (const name of ['authoredTransitionsForContent', 'authoredSessionAt', 'authoredXrCalibrationForFrame', 'equipmentModeForSession', 'resolveEquipmentPoses', 'xrPlayFrame', 'renderGameplay', 'recentreHostedVr']) host[name] = method(name, imports);
  // The production one-line method does not fit this extractor's closing-brace rule; same body here.
  host.xrGloveFrameOptions = (mode, calibration) => ({ ...(mode === 'boxing' ? { scale: xrGloveScale(calibration, xrGloveMetresPerModelUnit()) } : {}), controllers: { left: host.xrHandSources?.left === 'controller', right: host.xrHandSources?.right === 'controller' } });
  return { host, graph, game, body, grips, head, samples, rigs, renders, calibrationId };
}

for (const profile of [null, { version: -1 }]) test(`hosted VR starts from live tracking with ${profile ? 'stale' : 'no'} metrics, only once`, async t => {
  const { host, graph, game, head, grips } = harness(t);
  const xr = host.xrPresentation;
  Object.assign(xr, { hostedStart: true, playCalibrationId: null, playCalibrationSeq: 0, tposeSinceMs: null,
    keptCalibration: Boolean(profile), bodyMetricsProfile: profile, bodyMetricsHand: null, bodyMetricsSeated: false });
  host.hostedVr = {};
  host.isCurrent = () => true;
  const progress = [];
  const gameplay = { subscribe(notify) {
    for (const state of ['calibrating', 'countdown']) notify({ session: { state } });
    return () => {};
  } };
  await method('awaitHostedGameplayReady', {}).call(host, { gameplay }, 1, host.hostedVr, { onProgress: p => progress.push(p) });
  assert.equal(progress[0].needsPose, false);
  const playing = { ...game.getSnapshot().session, state: 'playing' };
  const input = now => host.xrPlayFrame(graph, playing, now).input;
  graph.renderer.getXrViewerPose = () => null;
  assert.equal(input(10).calibration.calibrationId, null);
  graph.renderer.getXrViewerPose = () => head;
  host.xrInputPoses = () => ({ left: grips.left, right: null });
  assert.equal(input(20).calibration.calibrationId, null);
  host.xrInputPoses = () => grips;
  assert.equal(input(30).calibration.readiness, 'countdown');
  assert.deepEqual(xr.body, xrCalibrationFromHead(head));
  assert.equal(xr.bodyMetricsProfile, null);
  assert.equal(host.hostedVrCalibration, null);
  host.xrInputPoses = () => ({ left: null, right: null });
  assert.equal(input(40), null);
  assert.equal(input(341).calibration.readiness, 'paused_tracking');
  host.xrInputPoses = () => grips;
  assert.equal(input(350).calibration.readiness, 'countdown', 'hosted play goes on once the controllers are back, without a T-pose');
  host.hostedVr = null;
  host.xrInputPoses = () => ({ left: null, right: null });
  input(360); input(700);
  host.xrInputPoses = () => grips;
  assert.equal(input(710).calibration.readiness, 'calibration_required', 'standalone still asks for a T-pose');
});

test('yx7sj: a song paused by hand keeps its calibration while the controllers sleep, and Resume waits for them', t => {
  const { host, graph, game, grips, calibrationId } = harness(t);
  host.hostedVr = {};
  const sample = now => host.xrPlayFrame(graph, game.getSnapshot().session, now)?.input ?? null;
  const step = now => { const input = sample(now); game.advance({ timestampMs: now, ...(input && { input }), clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false } }); };
  assert.equal(game.getSnapshot().session.pauseReason, 'manual');
  host.xrInputPoses = () => ({ left: null, right: null });
  assert.equal(sample(10), null); assert.equal(sample(5000), null);
  assert.equal(host.xrPresentation.playCalibrationId, calibrationId);
  game.resume(5001);
  // The first frame only starts the 300 ms grace.
  sample(5001); step(5400);
  assert.equal(game.getSnapshot().session.state, 'paused_tracking');
  step(9000);
  assert.equal(game.getSnapshot().session.state, 'paused_tracking', 'waits as long as it takes');
  host.xrInputPoses = () => grips;
  step(9001);
  assert.equal(game.getSnapshot().countdown.reason, 'tracking_resume');
  for (const now of [9002, 9003, 9004]) step(now);
  assert.equal(game.getSnapshot().session.state, 'playing');
});

test('y3oqh: Resume puts the measured body where the athlete now stands, facing the current lane', t => {
  const { host, graph, game, grips, rigs, calibrationId } = harness(t);
  host.hostedVr = {};
  const xr = host.xrPresentation;
  xr.measuredProfile = { version: 1, units: 'metres', armSpanM: 1.7, shoulderHeightM: 1.4, eyeToShoulderM: 0.3, spanMeasurement: 'both' };
  const before = xr.body;
  graph.renderer.getXrViewerPose = () => ({ position: { x: 0.5, y: 1.4, z: 0.2 }, orientation: { x: 0, y: 0, z: 0, w: 1 } });
  const at = (state, timelinePositionMs, now) => host.xrPlayFrame(graph, { ...game.getSnapshot().session, state, timelinePositionMs }, now);
  host.recentreHostedVr();
  at('paused_manual', 0, 10); at('playing', 0, 20);
  assert.equal(xr.body, before, 'never while paused or mid-swing');
  host.xrInputPoses = () => ({ left: null, right: null }); at('countdown', 0, 30);
  assert.equal(xr.body, before, 'waits for tracked controllers');
  host.xrInputPoses = () => grips; at('countdown', 0, 40);
  assert.ok(Math.abs(xr.body.shoulderHeightM - 1.1) < 1e-9, 'measured eye-to-shoulder height, on the new floor');
  assert.ok(Math.abs(xr.body.facingYawRad) < 1e-9);
  assert.equal(xr.playCalibrationId, calibrationId, 'the same run and calibration');
  assert.deepEqual(rigs.at(-1), xrRendererRig(xrModeCalibration(xr.body, 'flow')));
  const placed = xr.body; at('countdown', 0, 50);
  assert.equal(xr.body, placed, 'once');
  host.recentreHostedVr({ reset: true });
  assert.equal(xr.spaceReset, true, 'the menu faces the new forward at once');
  at('countdown', 0, 55);
  assert.equal(xr.spaceReset, false, 'and follows the lane again once the body is placed');
  // The song has turned the lane 30 degrees left (heading 330) and the athlete faces that lane.
  host.recentreHostedVr(); at('countdown', 20000, 60);
  const lane = authoredXrLaneState(xr.calibration, 330).calibration.facingYawRad;
  assert.ok(Math.abs(Math.atan2(Math.sin(lane), Math.cos(lane))) < 1e-9, 'the turned lane is straight ahead');
});

test('y3oqh: a new T-pose clears the pending re-placement, so the body just measured is not moved again', t => {
  const { host, graph, game, rigs } = harness(t), xr = host.xrPresentation;
  const head = { position: { x: 0, y: 1.6, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } };
  const hand = x => ({ position: { x, y: 1.4, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } });
  graph.renderer.getXrViewerPose = () => head; host.xrInputPoses = () => ({ left: hand(-0.8), right: hand(0.8) });
  Object.assign(xr, { playCalibrationId: null, playCalibrationSeq: 0, tposeSinceMs: null, replaceBody: true, spaceReset: true });
  const at = now => host.xrPlayFrame(graph, { ...game.getSnapshot().session, state: 'countdown' }, now);
  at(10); assert.equal(xr.replaceBody, true, 'still pending before the pose is held');
  rigs.length = 0;
  at(5010);
  assert.notEqual(xr.playCalibrationId, null, 'the T-pose was measured');
  assert.equal(xr.replaceBody, false); assert.equal(xr.spaceReset, false);
  assert.equal(rigs.length, 1, 'placed once, by the measurement');
  const measured = xr.body; at(5020);
  assert.equal(xr.body, measured);
});

test('hosted XR system menu pauses without losing calibration or auto-resuming', async t => {
  const { host, graph, game, grips, calibrationId } = harness(t);
  const session = Object.assign(new EventTarget(), { visibilityState: 'visible' });
  const visibility = state => { session.visibilityState = state; session.dispatchEvent(new Event('visibilitychange')); };
  const presentation = host.xrPresentation;
  const initialBody = presentation.body;
  let pauses = 0;
  graph.renderer.attachHosted = () => {};
  Object.assign(host, {
    activeAbort: new AbortController(), xrPresentation: null, syncVrButton() {},
    async playInVr(_, { hostedOwner }) { host.xrPresentation = presentation; hostedOwner.preparing = false; },
    async pause(reason) { pauses++; game.pause(9, reason); }
  });
  await method('playInHostedVr', { abortablePreparation: task => task }).call(host, { app: { xr: { active: true, session } } });
  game.resume(5);
  for (const timestampMs of [6, 7, 8]) game.advance({ timestampMs, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false } });
  assert.equal(game.getSnapshot().session.state, 'playing');
  visibility('visible-blurred');
  assert.equal(game.getSnapshot().session.state, 'paused_manual');
  visibility('hidden');
  host.xrInputPoses = () => ({ left: null, right: null });
  const sample = now => host.xrPlayFrame(graph, game.getSnapshot().session, now);
  sample(10); sample(400);
  visibility('visible');
  sample(800);
  assert.equal(game.getSnapshot().session.state, 'paused_manual');
  assert.equal(presentation.playCalibrationId, calibrationId);
  host.xrInputPoses = () => grips;
  game.resume(801);
  assert.equal(game.getSnapshot().countdown.reason, 'manual_resume');
  for (const timestampMs of [802, 803, 804]) {
    const { input } = sample(timestampMs);
    assert.equal(input.calibration.calibrationId, calibrationId);
    game.advance({ timestampMs, input, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false } });
  }
  assert.equal(game.getSnapshot().session.state, 'playing');
  assert.notEqual(presentation.body, initialBody, 'resume places the playfield where the athlete now stands');
  assert.equal(presentation.body.armSpanM, initialBody.armSpanM);
  // The controllers slept first: taking the headset off must still end on the Pause menu, not restart by itself.
  host.xrInputPoses = () => ({ left: null, right: null }); sample(810);
  const lost = sample(1200); game.advance({ timestampMs: 1200, input: lost.input, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false } });
  assert.equal(game.getSnapshot().session.state, 'paused_tracking');
  host.pause = async reason => { pauses++; game.pause(1201, reason); };
  visibility('hidden');
  assert.equal(game.getSnapshot().session.state, 'paused_manual');
  assert.equal(pauses, 2);
  visibility('visible');
  method('releaseHostedVr', {}).call(host);
  visibility('hidden');
  assert.equal(pauses, 2);
});

test('hosted webcam sends start, resume and tracking recovery digits to the lane sign', t => {
  const { host, graph, game, renders } = harness(t);
  Object.assign(host, { hostedFlat: {}, sessionInputKind: 'camera', xrPresentation: null });
  const snapshot = game.getSnapshot();
  const session = { ...snapshot.session, state: 'countdown' };
  for (const reason of ['initial_start', 'manual_resume', 'tracking_resume']) {
    for (const value of [3, 2, 1]) {
      const countdown = { reason, value, timestampMs: (3 - value) * 1000 };
      const gameplay = { getSnapshot: () => ({ ...snapshot, session, countdown }) };
      host.renderGameplay({ ...graph, gameplay }, []);
      assert.deepEqual(renders.at(-1).frame.signCountdown, {
        label: String(value), stepAt: countdown.timestampMs, progress: (3 - value) / 3
      });
    }
    host.renderGameplay(graph, []);
    assert.equal(renders.at(-1).frame.signCountdown, undefined);
  }
});

test('hosted VR sends native start and resume digits to the lane sign only during countdown', t => {
  const { host, graph, game, renders } = harness(t);
  host.hostedVr = {};
  const snapshot = game.getSnapshot();
  for (const reason of ['initial_start', 'manual_resume', 'tracking_resume']) {
    for (const value of [3, 2, 1]) {
      const countdown = { reason, value, timestampMs: (3 - value) * 1000 };
      const gameplay = { getSnapshot: () => ({ ...snapshot, session: { ...snapshot.session, state: 'countdown' }, countdown }) };
      host.renderGameplay({ ...graph, gameplay });
      assert.deepEqual(renders.at(-1).frame.signCountdown, {
        label: String(value), stepAt: countdown.timestampMs, progress: (3 - value) / 3
      });
    }
    host.renderGameplay(graph);
    assert.equal(renders.at(-1).frame.signCountdown, undefined);
  }
});

test('hosted VR pause and completion retire targets without losing equipment or resume content', t => {
  const { host, graph, game, renders } = harness(t);
  host.hostedVr = {};
  const snapshot = game.getSnapshot();
  const targets = [{ eventId: 'visible-arrow' }];
  host.rendererFrame = () => ({ presentation: 'flow', targets, kneeHandSequences: targets, aftermath: targets });
  for (const state of ['playing', 'paused_tracking', 'paused_manual', 'playing', 'completed', 'stopped']) {
    const gameplay = { getSnapshot: () => ({ ...snapshot, session: { ...snapshot.session, state } }) };
    host.renderGameplay({ ...graph, gameplay });
    const { frame, equipment } = renders.at(-1);
    for (const key of ['targets', 'kneeHandSequences', 'aftermath']) {
      assert.deepEqual(frame[key], state === 'playing' ? targets : [], `${state}: ${key}`);
    }
    assert.equal(equipment.length, 2);
    assert.equal(targets.length, 1);
  }
});

test('production configure paths clear previous heading and Mixed state on the next run', t => {
  const { host, graph, game } = harness(t);
  const prepared = host.preparedAuthoredTransitions;
  graph.profiles = createAeroPrototypeProfileRegistry();
  graph.audio = { getStatus: () => ({ state: 'empty' }) };
  host.applyGameSetup = () => {};
  host.selectedScoringClockMinimum = () => undefined;
  host.configureAuthoredTransitionGameplay = method('configureAuthoredTransitionGameplay', { gameplayFlowColliderSettings, gameplayBoxingColliderSettings, VISUAL_TEST_CONTENT_OPTIONS: { purpose: 'visual_test' } });
  const setup = { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: false };
  game.seekTo(18000);
  assert.equal(game.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, 330);
  host.configureAuthoredTransitionGameplay({ ...prepared, initial: prepared.flow, modePlan, headingPlan: null }, 'play', setup);
  assert.equal(game.getSnapshot().authoredHeadingPlan, null, 'Mixed-forward clears outgoing heading using native configure semantics');
  assert.equal(game.getSnapshot().authoredModePlan.currentMode, 'flow');
  host.configureAuthoredTransitionGameplay({ ...prepared, initial: prepared.boxing, modePlan: null, headingPlan }, 'play', setup);
  assert.equal(game.getSnapshot().authoredModePlan, null, 'standalone heading uses normal content configure');
  assert.equal(game.getSnapshot().selectedVariant.mode, 'boxing');
  assert.equal(host.activeGameplayConfiguration.selectedVariant.mode, 'boxing');
  game.seekTo(18000);
  assert.equal(game.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, 330);
  host.configureAuthoredTransitionGameplay({ ...prepared, initial: prepared.flow, modePlan, headingPlan }, 'play', setup);
  assert.equal(game.getSnapshot().selectedVariant.mode, 'flow');
  assert.equal(game.getSnapshot().authoredHeadingPlan.currentState.headingDegrees, 0);
  game.configureContent(prepared.boxing);
  assert.equal(game.getSnapshot().authoredModePlan, null);
  assert.equal(game.getSnapshot().authoredHeadingPlan, null, 'ordinary next content clears both states without invented reset API');
});

test('production authored lock uses lifecycle state without a workout snapshot API', () => {
  const locked = method('authoredTransitionLocked', {});
  for (const state of ['idle', 'stopped', 'completed', 'calibrating', 'countdown', 'playing', 'paused_manual', 'paused_tracking']) {
    const host = { graph: { gameplay: { getSnapshot: () => ({ session: { state } }) } }, menuStarting: false, sessionStartRequested: false };
    assert.equal(locked.call(host), false, `no requested run in ${state}`);
    host.sessionStartRequested = true;
    assert.equal(locked.call(host), !['idle', 'stopped', 'completed'].includes(state), `requested run in ${state}`);
    host.menuStarting = true;
    assert.equal(locked.call(host), true, `pending Start locks in ${state}`);
  }
});

test('production selection getter/setter keep package binding, both lock checks, ownership and null reset', async () => {
  let locked = false, owned = true, queued;
  const selection = { packageId: 'selection-fixture', mode: 'mixed', direction: null };
  const cues = [];
  const graph = { content: { getSnapshot: () => ({ state: 'ready', packageId: selection.packageId, variants: [] }), getMusicalVariants: () => null }, renderer: { setTransitionCueTimeline: value => cues.push(value) } };
  const host = { graph, authoredTransitionSelection: null, assertConnected() {}, authoredTransitionLocked: () => locked, isLifecycleIntentOwner: () => owned,
    enqueueLifecycleIntent: (name, callback) => { queued = () => callback({ graph }); return Promise.resolve('queued'); } };
  host.syncAuthoredTransitionPresentation = method('syncAuthoredTransitionPresentation', {});
  host.setAuthoredTransitionSelection = method('setAuthoredTransitionSelection', { normalizeAuthoredTransitionSelection });
  host.getAuthoredTransitionSnapshot = method('getAuthoredTransitionSnapshot', { authoredTransitionCapabilities });
  locked = true;
  await assert.rejects(() => host.setAuthoredTransitionSelection(selection), /locked/);
  assert.equal(queued, undefined, 'first lock check rejects before queueing');
  locked = false;
  await host.setAuthoredTransitionSelection(selection);
  locked = true;
  await assert.rejects(queued, /locked/);
  assert.equal(host.authoredTransitionSelection, null, 'queued lock rejects atomically');
  locked = false;
  await host.setAuthoredTransitionSelection(selection); owned = false; await queued();
  assert.equal(host.authoredTransitionSelection, null, 'superseded owner does not mutate selection');
  owned = true; await host.setAuthoredTransitionSelection(selection); await queued();
  assert.deepEqual(host.getAuthoredTransitionSnapshot().selection, selection);
  assert.equal(host.getAuthoredTransitionSnapshot().locked, false);
  locked = true; assert.equal(host.getAuthoredTransitionSnapshot().locked, true); locked = false;
  await host.setAuthoredTransitionSelection(null); await queued();
  assert.equal(host.getAuthoredTransitionSnapshot().selection, null);
  assert.equal(host.preparedAuthoredTransitions, null); assert.deepEqual(cues.at(-1), []);
});

test('production Start rejects webcam heading before any resource or content operation', async () => {
  const host = { assertConnected() {}, authoredTransitionSelection: { packageId: 'camera-reject', mode: null, direction: 'ninety' }, graph: { content: { getSnapshot: () => ({ packageId: 'camera-reject' }) } },
    ensureOwnSurface() { assert.fail('invalid input touched surface'); }, clearRecordedTest() { assert.fail('invalid input touched recorded content'); }, enqueueLifecycleIntent() { assert.fail('invalid input entered resource lifecycle'); } };
  const start = method('startSession', { assertAuthoredTransitionInput });
  await assert.rejects(() => start.call(host, 'play', { input: 'camera' }), /requires VR/);
  await assert.rejects(() => start.call(host, 'visual_test'), /requires VR/);
});

test('production Start rejects authored recorded conflict before resource or input mutation', async () => {
  const start = method('startSession', { assertAuthoredTransitionInput });
  for (const [purpose, options, direction] of [['play', { input: 'camera' }, null], ['play', { input: 'xr' }, 'ninety'], ['visual_test', {}, null]]) {
    const fail = () => assert.fail('rejected authored Start mutated resources or input');
    const selection = Object.freeze({ packageId: 'preflight-fixture', mode: 'mixed', direction });
    const desiredGameSetup = Object.freeze({ kneeStrikesEnabled: true });
    const recordedTestPrepared = Object.freeze({ id: 'keep-recording' });
    const host = {
      assertConnected() {}, authoredTransitionSelection: selection, desiredGameSetup, recordedTestPrepared,
      graph: { content: { getSnapshot: () => ({ packageId: selection.packageId }) } },
      recordedTestPlayback: { pause: fail, dispose: fail }, recordedTestLoadAbort: { abort: fail },
      ensureOwnSurface: fail, clearRecordedTest: fail, enqueueLifecycleIntent: fail,
      stopFrameLoop: fail, renderPresenters: fail, finishAdaptiveSong: fail,
      sessionActionIntentOrdinal: 7, pendingSessionActionOrdinal: 6, menuStarting: false
    };
    await assert.rejects(() => start.call(host, purpose, options), /Recorded Test cannot replace an authored transition run/);
    assert.equal(host.authoredTransitionSelection, selection);
    assert.equal(host.desiredGameSetup, desiredGameSetup);
    assert.equal(host.recordedTestPrepared, recordedTestPrepared);
    assert.equal(host.sessionActionIntentOrdinal, 7);
    assert.equal(host.pendingSessionActionOrdinal, 6);
    assert.equal(host.menuStarting, false);
  }
});

// Execute the exact post-advance admission block from runDisplayFrame. The
// native coordinator only learns about a newly committed XR input at advance.
function admitAfterAdvance(host, graph, advanceTimestampMs, input) {
  const start = production.indexOf('          if (!visualTest && this.sessionStartRequested && (!this.preparedKneeForContent()');
  assert.ok(start >= 0, 'production post-advance Start block exists');
  const end = production.indexOf('\n          }', start);
  assert.ok(end > start);
  return Function('graph', 'advanceTimestampMs', 'input', 'visualTest', 'xrPlay', 'movementSurface', production.slice(start, end + '\n          }'.length)).call(host, graph, advanceTimestampMs, input, false, true, null);
}

const xrStartRequest = Object.freeze({ schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play', input: 'xr' });

// Minimal selected-content adapter only: canonical composition, XR calibration,
// Root configuration and scoring all execute their production implementations.
function kneeRoot(t, { unsafe = false, oneHanded = null } = {}) {
  const h = harness(t), { host, graph, game } = h;
  const variants = [variant('flow'), variant('boxing')];
  let snapshot = { state: 'ready', packageId: 'transport-fixture', generation: 1, selectedVariant: variants[0], variants, resolvedEvents: [] };
  const cue = (id, contact, hands) => ({ eventId: id, sourceCandidateId: id, actionType: 'knee_drop_left', endpointSide: 'left', placement: { kind: 'calibrated_upper_reach', side: 'left' }, hands,
    phases: { prepareStartMs: contact - 1500, holdStartMs: contact - 1000, descentStartMs: contact - 300, contactMs: contact, recoveryEndMs: contact + 800 } });
  const annotations = { schema: 'aerobeat.musical-variants', schemaVersion: 3, plannerVersion: '3.0.0', durationMs: 60000, plans: [modePlan, headingPlan], stanceActions: [],
    kneePlans: [['left'], ['left', 'right'], ['right']].map(hands => ({ hands, cues: [5e3, unsafe ? 10100 : 14e3, 46e3].map((ms, i) => cue(`root-knee-${i}`, ms, hands)) })) };
  graph.content = {
    getSnapshot: () => snapshot, getMusicalVariants: () => annotations, setPlaybackState() {},
    async selectVariant(id, { modifierIds = [] } = {}) {
      const base = variants.find(v => v.variantId === id); assert.ok(base, 'select an existing ordinary native chart');
      snapshot = { ...snapshot, selectedVariant: { ...base, modifierIds, provenance: { ...base.provenance, baseVariantId: id, requestedModifierIds: modifierIds } }, resolvedEvents: [] };
    }
  };
  graph.profiles = createAeroPrototypeProfileRegistry();
  graph.audio = { getStatus: () => ({ state: 'empty' }), async stop() {}, async seek() {}, setPlaybackRate() {} };
  graph.cv = { async stop() {} }; graph.video = { pause() {} };
  graph.input = { getSnapshot: () => null, setActiveHand() {} };
  Object.assign(host, { preparedAuthoredTransitions: null, preparedKneeContent: null,
    desiredGameSetup: { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: true }, activeSessionSetup: null,
    workoutModifiers: normalizeWorkoutModifiers({ oneHanded, speed: 1.25, noObstacles: true }),
    sessionStartRequested: false, applyGameSetup() {}, selectedScoringClockMinimum: () => undefined,
    preparedKneeForContent: () => null });
  const imports = { composeKneeTimedActions, transformMusicalKneeCues, activeWorkoutHand, createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig, defaultKneeStrikeTuning, kneePhasesFor,
    bindAuthoredTransitionContent, xrModeCalibration, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, VISUAL_TEST_CONTENT_OPTIONS: {}, XR_PLAY_START_REQUEST: xrStartRequest };
  for (const name of ['composeSelectedKneeContent', 'bindKneeRuntimeContent', 'bindPreparedKneeContent', 'configureGameplayFromContent', 'configureAuthoredTransitionGameplay']) host[name] = method(name, imports);
  return { ...h, annotations };
}

test('requested native knees never silently fall back when annotations or selected-hand plan are missing', async t => {
  for (const missing of ['annotations','version','plans','hands']) {
    const h=kneeRoot(t), base=h.graph.content.getSnapshot();
    if(missing==='annotations') h.graph.content.getMusicalVariants=()=>null;
    if(missing==='version') h.annotations.schemaVersion=1;
    if(missing==='plans') delete h.annotations.kneePlans;
    if(missing==='hands') h.annotations.kneePlans=h.annotations.kneePlans.filter(plan=>plan.hands.length===1);
    await assert.rejects(h.host.composeSelectedKneeContent(base),/Requested knee strikes.*plan/);
    assert.equal(await h.host.composeSelectedKneeContent(base,{...h.host.desiredGameSetup,kneeStrikesEnabled:false}),base);
  }
});

for(const schemaVersion of [2,3,4]) test(`native knee compositor uses schema${schemaVersion} canonical plans and preserves genuine empty-safe result`,async t=>{
  const h=kneeRoot(t),base=h.graph.content.getSnapshot();
  h.annotations.schemaVersion=schemaVersion;
  const composed=await h.host.composeSelectedKneeContent(base);
  assert.equal(composed.resolvedEvents.filter(event=>event.type==='knee_drop_left').length,3);
  const before=JSON.stringify(h.annotations);
  for(const event of composed.resolvedEvents) {
    assert.ok(event.kneeHandSequence===undefined,'native binding must wait for real input calibration');
    assert.ok(event.centerTimestampMs>0);
  }
  assert.equal(JSON.stringify(h.annotations),before);
  for(const plan of h.annotations.kneePlans) plan.cues=[];
  assert.equal(await h.host.composeSelectedKneeContent(base),base,'zero safe musical drops never creates a percentage-based knee');
});

import { effectiveAthleteDifficulty } from '../src/athlete-adaptive.js';

function installStart(host, graph) {
  const noop = () => {};
  Object.assign(host, { hostedVr: true, lifecycle: 'connected', connectedGeneration: 1, sessionActionGeneration: 0, sessionActionIntentOrdinal: 0,
    menuTransitionGeneration: 0, transportIntentTail: Promise.resolve(), terminalServiceTail: Promise.resolve(), menuPauseTail: Promise.resolve(), audioSyncTail: Promise.resolve(),
    athleteDifficulty: effectiveAthleteDifficulty(2),
    authoredTransitionSelection: { packageId: graph.content.getSnapshot().packageId, mode: 'mixed', direction: 'ninety' },
    assertConnected: noop, renderPresenters: noop, finishAdaptiveSong: noop, stopPreview: noop, stopFrameLoop: noop, detachPrivateCameraPresentation: noop,
    videoElement: () => null, ensureEquipmentConfigIdentity: async () => {}, invalidateVisualTestInteraction: noop,
    syncAuthoredTransitionPresentation: noop, beginXrCapture: noop, commitInitialAudioForAction: async () => {}, endPlayMovementRecording: noop,
    startFrameLoop: noop, syncContentPlayback: noop, publish: noop, isActionIntentOwner: () => true, isSessionCurrent: () => true, isCurrent: () => true,
    getSnapshot: () => graph.gameplay.getSnapshot(), enqueueLifecycleIntent: (_name, callback) => callback({ graph }) });
  host.startSession = method('startSession', { createSongFever, assertAuthoredTransitionInput, playableContent: content => content.state === 'ready',
    isBoxingColliderRulesetId, preferredBoxingColliderVariant, defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds, activeWorkoutHand, prepareAuthoredTransitionContent,
    XR_PLAY_START_REQUEST: xrStartRequest, aeroGameMediaLeaseCoordinator: { snapshot: () => ({ schema: 'aerobeat/media_lease_snapshot', version: 1, generation: 1, ownerInstanceId: 'root-test', state: 'owned', resources: ['audio'] }), async requestActionResources() { return { generation: 1 }; } } });
}

test('production Start accepts authored Knees On and composes schema-3 current hand/modifiers once per ordinary mode', async t => {
  const { host, graph, game, annotations } = kneeRoot(t, { oneHanded: 'left' });
  let startRequests = 0;
  graph.gameplay = { ...game, requestStart(...args) { startRequests++; return game.requestStart(...args); } };
  installStart(host, graph);
  const compose = host.composeSelectedKneeContent, composed = [];
  host.composeSelectedKneeContent = async function(base) { composed.push(base); return compose.call(this, base); };
  await host.startSession('play', { input: 'xr' });
  const prepared = host.preparedAuthoredTransitions;
  assert.equal(composed.length, 2, 'no standalone initial composition in addition to the two selected modes');
  assert.equal(host.preparedKneeContent, null);
  assert.equal(prepared.annotations, annotations);
  assert.equal(prepared.graph, graph);
  assert.equal(prepared.kneesBound, false);
  assert.equal(startRequests, 0, 'unbound joint knee family suppresses native Start even if input retained cached readiness');
  assert.equal(game.getSnapshot().session.state, 'calibrating');
  for (const mode of ['flow', 'boxing']) {
    const canonical = prepared.kneeContent[mode], base = prepared[mode];
    assert.equal(base.resolvedEvents.length, 0, 'native starts with ordinary streams before calibration');
    assert.notEqual(canonical.selectedVariant.variantId, base.selectedVariant.variantId, 'real compositor creates the derived variant');
    assert.ok(canonical.selectedVariant.modifierIds.includes('one_handed_left'));
    assert.ok(canonical.selectedVariant.modifierIds.includes('speed_fast'));
    assert.ok(canonical.resolvedEvents.length > 0);
    assert.ok(canonical.resolvedEvents.every(event => event.hands.length === 1 && event.hands[0] === 'left' && !event.kneeHandSequence));
    assert.deepEqual(canonical, await composeKneeTimedActions(composed.find(base => base.selectedVariant.mode === mode), transformMusicalKneeCues(annotations.kneePlans[0].cues, base.selectedVariant.modifierIds)));
  }
});

test('actual Root T-pose commits before atomic native family binding, mode-specific geometry and prospective rendering', async t => {
  const { host, graph, game } = kneeRoot(t);
  installStart(host, graph);
  await host.startSession('play', { input: 'xr' });
  const ordinary = host.preparedAuthoredTransitions;
  assert.equal(host.xrPresentation.playCalibrationId, null, 'Start clears the outgoing calibration');
  assert.equal(host.xrPresentation.hostedStart, true);
  host.xrPresentation.recalibrate = true; // Explicit measurement still requires a held pose.
  let configured = 0, boundEvents = 0;
  const configure = host.configureGameplayFromContent, bind = host.bindKneeRuntimeContent;
  host.configureGameplayFromContent = function(...args) { configured++; return configure.apply(this, args); };
  host.bindKneeRuntimeContent = function(content, ...args) { boundEvents += content.resolvedEvents.length; return bind.call(this, content, ...args); };
  assert.equal(host.bindPreparedKneeContent(graph, 0), false);
  assert.equal(host.preparedAuthoredTransitions, ordinary);
  assert.equal(configured, 0); assert.equal(boundEvents, 0);
  const orientation = { x: 0, y: 0, z: 0, w: 1 };
  const grips = { left: { position: { x: -.8, y: 1.4, z: 0 }, orientation }, right: { position: { x: .8, y: 1.4, z: 0 }, orientation } };
  graph.renderer.getXrViewerPose = () => ({ position: { x: 0, y: 1.7, z: 0 }, orientation });
  host.xrInputPoses = () => grips;
  Object.assign(host.xrPresentation, { playCalibrationSeq: 0, tposeSinceMs: null, keptCalibration: false });
  const clock = (ms = 0, playing = false) => ({ positionSeconds: ms / 1000, contextTimeSeconds: ms / 1000, playing });
  const startMs = game.getSnapshot().session.timestampMs + 10;
  const committedMs = startMs + 1010;
  for (const timestampMs of [startMs, startMs + 999]) {
    const frame = host.xrPlayFrame(graph, game.getSnapshot().session, timestampMs, clock());
    game.advance({ timestampMs, clock: clock(), input: frame.input });
    admitAfterAdvance(host, graph, timestampMs, frame.input);
    assert.equal(host.xrPresentation.playCalibrationId, null, 'hold must finish before commitment');
    assert.equal(host.bindPreparedKneeContent(graph, timestampMs), false);
    assert.equal(game.getSnapshot().session.state, 'calibrating');
  }
  const frame = host.xrPlayFrame(graph, game.getSnapshot().session, committedMs, clock());
  const calibrationId = host.xrPresentation.playCalibrationId;
  assert.equal(calibrationId, `xr-play-calibration:${host.sessionGeneration}:1`, 'ID is committed by actual Root XR hold, not injected by the test');
  // Probe the existing post-advance guard with genuinely ready native input
  // but a still-unbound family. Cached readiness must not bypass full binding.
  game.advance({ timestampMs: committedMs, clock: clock(), input: frame.input });
  assert.equal(game.getSnapshot().safety.ready, true);
  admitAfterAdvance(host, graph, committedMs, frame.input);
  assert.equal(game.getSnapshot().session.state, 'calibrating', 'ready input cannot admit an unbound joint family');
  assert.equal(host.preparedAuthoredTransitions, ordinary);
  // Production runDisplayFrame binds before advancing the calibrated input.
  assert.equal(host.bindPreparedKneeContent(graph, committedMs), true);
  const prepared = host.preparedAuthoredTransitions;
  assert.notEqual(prepared, ordinary); assert.equal(prepared.kneesBound, true);
  assert.equal(prepared.graph, graph); assert.equal(prepared.timeline, ordinary.timeline);
  assert.equal(prepared.modePlan, ordinary.modePlan); assert.equal(prepared.headingPlan, ordinary.headingPlan);
  assert.equal(configured, 1);
  const cell = {};
  for (const mode of ['flow', 'boxing']) {
    const content = prepared[mode], calibration = xrModeCalibration(host.xrPresentation.body, mode);
    cell[mode] = calibration.cellMetres;
    assert.equal(content.selectedVariant, ordinary.kneeContent[mode].selectedVariant);
    assert.ok(content.resolvedEvents.length > 0);
    for (const event of content.resolvedEvents) {
      assert.ok(event.kneeHandSequence);
      assert.equal(event.variantId, content.selectedVariant.variantId);
      assert.deepEqual(event.kneeHandSequence, createXrKneeHandSequenceRuntimeConfig(event, { calibrationId, calibration, activeHand: null }));
    }
  }
  assert.notEqual(cell.flow, cell.boxing, 'existing XR mode scales must not collapse to the initial mode');
  // Approved canonical judge-space lanes are shared; physical mode scales remain distinct above.
  for (const content of [prepared.flow, prepared.boxing]) for (const event of content.resolvedEvents) {
    assert.deepEqual(event.kneeHandSequence.trails, Object.fromEntries(event.hands.map(hand => {
      const x = hand === 'left' ? 1 : 2;
      const spread = event.hands.length === 1 ? 0 : (hand === 'left' ? -1 : 1) * defaultKneeStrikeTuning.judge.handSpreadAtKnee;
      return [hand, [{ x, y: 2 }, { x: (event.endpointSide === 'left' ? 1 : 2) + spread, y: 0 }]];
    })), 'each genuinely bound mode uses the approved ring cells and finishes both hands on the one shown knee');
  }
  assert.equal(host.activeGameplayConfiguration.selectedVariant, prepared.initial.selectedVariant);
  game.advance({ timestampMs: committedMs, clock: clock(), input: frame.input });
  admitAfterAdvance(host, graph, committedMs, frame.input);
  assert.equal(game.getSnapshot().session.state, 'countdown', 'production post-advance requestStart admits the genuinely calibrated input');
  for (const timestampMs of [committedMs + 1, committedMs + 2, committedMs + 3]) game.advance({ timestampMs, clock: clock() });
  assert.equal(game.getSnapshot().session.state, 'playing');
  const beforeBoundEvents = boundEvents;
  for (const songMs of [0, 10000, 18000, 24000, 40000]) {
    const prospective = host.authoredSessionAt(game.getSnapshot().session, songMs);
    const selected = authoredContentAt(prepared, songMs);
    assert.equal(prospective.mode, selected.selectedVariant.mode);
    assert.equal(prospective.rulesetId, selected.selectedVariant.rulesetId);
    game.seekTo(songMs);
    assert.equal(game.getSnapshot().selectedVariant.variantId, selected.selectedVariant.variantId);
    assert.deepEqual(authoredRenderEventsAt(prepared, songMs), selected.resolvedEvents);
    assert.ok(selected.resolvedEvents.every(event => event.kneeHandSequence && prepared[prospective.mode].resolvedEvents.includes(event)));
    assert.equal(host.bindPreparedKneeContent(graph, 2000 + songMs), true);
    assert.equal(host.preparedAuthoredTransitions, prepared);
  }
  assert.equal(configured, 1, 'repeat binding never reconfigures the native timeline');
  assert.equal(boundEvents, beforeBoundEvents, 'owned events are not rebound');
});

test('actual Root configuration retains native full-phase unsafe-cut rejection for composed knees', async t => {
  const { host, graph } = kneeRoot(t, { unsafe: true });
  const prepared = await prepareAuthoredTransitionContent(graph.content, { selection: { packageId: 'transport-fixture', mode: 'mixed', direction: 'ninety' }, xr: true,
    workoutModifiers: host.workoutModifiers, composeKneeContent: content => host.composeSelectedKneeContent(content) });
  // Binding geometry is independently covered above; here use the actual XR
  // config builder to reach the native full-phase validator, not a fake scorer.
  const body = createXrCalibration({ shoulderHeightM: 1.4, armSpanM: 1.6 });
  const bound = bindAuthoredTransitionContent(prepared, content => ({ ...content, resolvedEvents: content.resolvedEvents.map(event => ({ ...event,
    kneeHandSequence: createXrKneeHandSequenceRuntimeConfig(event, { calibrationId: 'unsafe-cut-fixture', calibration: xrModeCalibration(body, content.selectedVariant.mode), activeHand: null }) })) }));
  assert.ok(bound);
  host.preparedAuthoredTransitions = { ...bound, graph };
  assert.throws(() => host.configureGameplayFromContent(false, 'play'), { code: 'authored_mode_cut_unsafe' });
});

test('production capability getter admits old content while explicit preparation refuses missing authored API', async () => {
  const selection = Object.freeze({ packageId: 'old-content-fixture', mode: 'mixed', direction: null });
  const snapshot = Object.freeze({ state: 'ready', packageId: selection.packageId, variants: Object.freeze([variant('flow'), variant('boxing')]) });
  const content = { getSnapshot: () => snapshot, selectVariant() { assert.fail('unsupported preparation selected a stream'); } };
  assert.equal('getMusicalVariants' in content, false, 'exercise the actual old-content API boundary');
  const host = { graph: { content }, authoredTransitionSelection: selection, assertConnected() {}, authoredTransitionLocked: () => false };
  const getter = method('getAuthoredTransitionSnapshot', { authoredTransitionCapabilities });
  const capabilities = getter.call(host);
  assert.equal(capabilities.packageId, selection.packageId);
  assert.deepEqual(capabilities.loadedPlans, []);
  assert.deepEqual(capabilities.supportedPlans, []);
  assert.equal(capabilities.nativeStreams.length, 2, 'ordinary native streams remain visible');
  assert.equal(capabilities.selection, selection);
  assert.equal(capabilities.locked, false);
  assert.ok(Object.isFrozen(capabilities) && Object.isFrozen(capabilities.loadedPlans) && Object.isFrozen(capabilities.supportedPlans));
  await assert.rejects(() => prepareAuthoredTransitionContent(content, { selection, xr: false }), /Content runtime does not support authored transition annotations/);
  assert.equal(content.getSnapshot(), snapshot, 'failure preserves old content');
});

test('actual paused render bridge rebuilds native gear across forward/backward mode and absolute-heading seeks', t => {
  const h = harness(t), { host, graph, game } = h;
  const bodyBefore = structuredClone(h.body), headBefore = structuredClone(h.head);
  host.renderGameplay(graph);
  const flowCache = host.xrEquipment;
  assert.equal(flowCache.renderPoses.length, 2);
  const staleFlowOverride = flowCache.renderPoses;
  const posesAtHeading = new Map();
  for (const songMs of [10000, 18000, 24000, 17999, 40000, 0, 18000, 10000, 40000]) {
    game.seekTo(songMs);
    const before = game.getSnapshot(), judgements = game.getJudgements();
    const sampleCount = h.samples.length;
    // Deliberately pass the pre-seek Flow override, just as the paused XR callback can.
    const gear = host.renderGameplay(graph, staleFlowOverride);
    assert.equal(h.samples.length, sampleCount + 1, 'render-only entry samples real current grips');
    assert.equal(gear.length, 2);
    const expected = authoredTransitionStateAt(host.preparedAuthoredTransitions.timeline, songMs);
    assert.ok(gear.every(pose => pose.mode === expected.mode));
    assert.notEqual(host.xrEquipment, flowCache);
    const sample = h.samples.at(-1);
    const expectedCalibration = authoredXrLaneState(xrModeCalibration(h.body, expected.mode), expected.headingDegrees).calibration;
    assert.deepEqual(sample.calibration, expectedCalibration, 'absolute song heading is based on fixed body, never accumulated');
    assert.equal(sample.identity.calibrationId, h.calibrationId);
    assert.equal(host.xrPresentation.playCalibrationId, h.calibrationId);
    assert.deepEqual(host.xrPresentation.body, bodyBefore);
    assert.deepEqual(h.head, headBefore);
    assert.equal(game.getSnapshot(), before, 'paused render does not advance native session');
    assert.deepEqual(game.getJudgements(), judgements, 'paused render never judges');
    const key = `${expected.mode}:${expected.headingDegrees}`;
    const projection = gear.map(pose => ({ ...pose, configIdentity: pose.configIdentity }));
    if (posesAtHeading.has(key)) assert.deepEqual(projection, posesAtHeading.get(key), 'reverse seek reconstructs identical absolute equipment');
    posesAtHeading.set(key, projection);
  }
  for (const rig of h.rigs) assert.equal(rig.yawDegrees, xrRendererRig(xrModeCalibration(h.body, 'flow')).yawDegrees, 'rig never follows authored heading');
});

test('actual prospective live mode/heading cuts invalidate every old cache before tracking-loss grace', t => {
  const { host, graph, game, grips } = harness(t);
  const committed = game.getSnapshot();
  const calId = host.xrPresentation.playCalibrationId;
  for (const [outgoing, incoming] of [[0, 10000], [10000, 18000], [18000, 24000], [40000, 18000]]) {
    // Seed valid outgoing gear through the production sampler, then lose both grips.
    const before = host.authoredSessionAt({ ...committed.session, state: 'playing' }, outgoing);
    host.xrPlayFrame(graph, before, 100, { positionSeconds: outgoing / 1000, playing: true });
    assert.equal(host.xrEquipment.renderPoses.length, 2);
    host.currentEquipmentPoses = host.xrEquipment.renderPoses;
    host.lastValidEquipmentPoses = host.xrEquipment.frame.equipmentPoses;
    const left = grips.left, right = grips.right;
    grips.left = null; grips.right = null;
    const prospective = host.authoredSessionAt({ ...committed.session, state: 'playing' }, incoming);
    assert.equal(host.xrEquipment, null, 'no prior-coordinate XR cache survives the key change');
    assert.deepEqual(host.currentEquipmentPoses, []);
    assert.deepEqual(host.lastValidEquipmentPoses, []);
    const lost = host.xrPlayFrame(graph, prospective, 101, { positionSeconds: incoming / 1000, playing: true });
    assert.equal(lost.input, null, 'existing short tracking-loss grace remains');
    assert.equal(host.xrEquipment, null);
    assert.equal(host.xrPresentation.playCalibrationId, calId, 'short loss never fabricates or replaces calibration');
    assert.equal(game.getSnapshot(), committed, 'prospective assembly sampling itself does not advance/judge SDK');
    grips.left = left; grips.right = right;
  }
});

test('actual playing seek refreshes at committed time, while continuous sampled frames never resample', t => {
  const { host, graph, game, samples } = harness(t);
  host.renderGameplay(graph);
  const oldFlow = host.xrEquipment.renderPoses;
  game.resume(5);
  for (const timestampMs of [6, 7, 8]) game.advance({ timestampMs, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false } });
  assert.equal(game.getSnapshot().session.state, 'playing');
  host.frameTimer = 1; // resumed loop exists; no post-seek display frame has sampled yet
  for (const songMs of [10000, 18000, 24000, 0, 18000, 40000]) {
    game.seekTo(songMs);
    const snapshot = game.getSnapshot();
    const count = samples.length;
    const gear = host.renderGameplay(graph, oldFlow);
    assert.equal(samples.length, count + 1, 'key change during playing render must rebuild immediately');
    assert.equal(gear.length, 2);
    assert.ok(gear.every(pose => pose.mode === snapshot.selectedVariant.mode));
    const expected = authoredTransitionStateAt(host.preparedAuthoredTransitions.timeline, songMs);
    assert.deepEqual(samples.at(-1).calibration, authoredXrLaneState(xrModeCalibration(host.xrPresentation.body, expected.mode), expected.headingDegrees).calibration, 'null clock binds projection to committed renderer timeline');
    assert.equal(game.getSnapshot(), snapshot, 'playing seek redraw does not itself advance native session');
  }
  // Execute the exact live producer pair first, as runDisplayFrame does. Audio
  // can be prospectively across a cut before SDK commits it; the subsequent
  // render must reuse that fresh native gear once the SDK timeline has caught up.
  for (const songMs of [10000, 18000, 24000, 40000]) {
    const session = game.getSnapshot().session;
    const prospective = host.authoredSessionAt(session, songMs);
    host.xrPlayFrame(graph, prospective, 200, { positionSeconds: songMs / 1000, playing: true });
    game.seekTo(songMs);
    const snapshot = game.getSnapshot(), count = samples.length, cache = host.xrEquipment;
    const gear = host.renderGameplay(graph, oldFlow);
    assert.equal(samples.length, count, 'continuous valid production sample is never duplicated by render');
    assert.equal(host.xrEquipment, cache);
    assert.equal(gear, cache.renderPoses);
    assert.equal(gear.length, 2);
    assert.equal(game.getSnapshot(), snapshot);
  }
});

test('actual Stop clears the current authored cue after async ownership checks, retaining selection for restart', async t => {
  for (const replaceGraphDuringRelease of [false, true]) {
    const { host, graph, game } = harness(t);
    const prepared = host.preparedAuthoredTransitions;
    const selection = Object.freeze({ packageId: prepared.packageId, mode: 'mixed', direction: 'ninety' });
    const timelines = [];
    let releaseEntered, finishRelease, leaseUpdates = 0;
    const entered = new Promise(resolve => { releaseEntered = resolve; });
    const released = new Promise(resolve => { finishRelease = resolve; });
    const leases = { async release() { releaseEntered(); await released; }, snapshot: () => ({}) };
    // Native coordinator owns seek/Stop. Only unrelated browser/media adapters
    // and lease publication are bounded stubs, as in the existing method harness.
    graph.gameplay = { ...game, setLeaseSnapshot() { leaseUpdates += 1; } };
    graph.audio = { async stop() {} }; graph.cv = { async stop() {} }; graph.video = { pause() {} };
    graph.renderer.setTransitionCueTimeline = cues => { timelines.push(cues); };
    Object.assign(host, {
      connectedGeneration: 1, leaseParticipant: {}, authoredTransitionSelection: selection,
      transportIntentTail: Promise.resolve(), sessionActionGeneration: 0,
      assertConnected() {}, finishAdaptiveSong() {}, resetTestEquipmentAuthoringState() {},
      stopFrameLoop() {}, detachPrivateCameraPresentation() {}, videoElement: () => null,
      isCurrent: (generation, currentGraph) => generation === host.connectedGeneration && currentGraph === host.graph,
      syncContentPlayback() {}, publish() {}, getSnapshot: () => game.getSnapshot()
    });
    host.syncAuthoredTransitionPresentation = method('syncAuthoredTransitionPresentation', {});
    host.stop = method('stop', { aeroGameMediaLeaseCoordinator: leases });
    game.seekTo(8800); // An actual paused native song time inside the BOXING cue.
    host.syncAuthoredTransitionPresentation(prepared);
    assert.equal(timelines.at(-1), prepared.timeline.cues);
    const stopping = host.stop();
    await entered;
    assert.equal(host.preparedAuthoredTransitions, prepared, 'async release is not yet owned/settled');
    assert.equal(timelines.length, 1, 'do not clear presentation before the final ownership check');
    let nextPrepared;
    if (replaceGraphDuringRelease) {
      const nextGraph = { ...graph, renderer: { setTransitionCueTimeline() { assert.fail('stale Stop touched replacement renderer'); } } };
      nextPrepared = { ...prepared, graph: nextGraph };
      host.graph = nextGraph; host.preparedAuthoredTransitions = nextPrepared; host.presentedAuthoredTransitions = nextPrepared;
    }
    finishRelease(); await stopping;
    assert.equal(host.authoredTransitionSelection, selection, 'Stop preserves the opted-in selection');
    if (replaceGraphDuringRelease) {
      assert.equal(host.preparedAuthoredTransitions, nextPrepared, 'stale Stop preserves replacement preparation');
      assert.equal(host.presentedAuthoredTransitions, nextPrepared);
      assert.equal(timelines.length, 1); assert.equal(leaseUpdates, 0);
      continue;
    }
    assert.equal(game.getSnapshot().session.state, 'completed', 'actual native Stop is executed');
    assert.equal(host.preparedAuthoredTransitions, null);
    assert.equal(host.authoredTransitionsForContent(), null);
    assert.deepEqual(timelines.at(-1), [], 'renderer receives an empty cue timeline, not a DOM hide');
    assert.equal(host.presentedAuthoredTransitions, null); assert.equal(host.presentedTransitionTheme, 'aqua');
    assert.equal(leaseUpdates, 1);
    // Execute the exact production presentation helper at the later redraw seam.
    host.syncAuthoredTransitionPresentation(host.authoredTransitionsForContent());
    assert.equal(timelines.length, 2, 'stopped redraw cannot reinstall the old prepared cue');
    // Normal Start may prepare the still-selected content again. Even the same
    // preparation identity must reinstall its cues after Stop cleared the cache.
    host.preparedAuthoredTransitions = prepared;
    host.syncAuthoredTransitionPresentation(host.authoredTransitionsForContent());
    assert.equal(timelines.length, 3); assert.equal(timelines.at(-1), prepared.timeline.cues);
  }
});

test('rpop4: a Mix/360 selection follows its song onto the loaded sibling difficulty; another song is left alone', () => {
  const rebind = method('rebindAuthoredSelectionToLoadedSibling', {});
  const collections = [{ difficulties: [{ packageId: 'song-a-hard' }, { packageId: 'song-a-expert' }] }, { difficulties: [{ packageId: 'song-b-expert' }] }];
  let loaded = 'song-a-expert';
  const host = { graph: { content: { getSnapshot: () => ({ packageId: loaded }) } }, libraryView: { collections }, authoredTransitionLocked: () => false,
    authoredTransitionSelection: Object.freeze({ packageId: 'song-a-hard', mode: 'mixed', direction: 'full-circle' }), preparedAuthoredTransitions: {}, authoredEquipmentFrameKey: 'k' };
  rebind.call(host);
  assert.deepEqual(host.authoredTransitionSelection, { packageId: 'song-a-expert', mode: 'mixed', direction: 'full-circle' });
  assert.equal(host.preparedAuthoredTransitions, null);
  loaded = 'song-b-expert';
  const warn = console.warn; console.warn = () => {};
  try { rebind.call(host); } finally { console.warn = warn; }
  assert.equal(host.authoredTransitionSelection.packageId, 'song-a-expert', 'a different song keeps its selection');
});
