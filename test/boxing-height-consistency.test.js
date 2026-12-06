// @ts-check
// Source-boundary regression: actual native methods and public SDK helpers, not Quest acceptance.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as gameplay from '@aerobeat/web-gameplay';
import { prototypeJudgementDefaults } from '@aerobeat/web-contracts';
import { boxingColliderRowY } from '@aerobeat/web-contracts/gameplay-contracts';
import { defaultTestPresentationConfig } from '@aerobeat/web-renderer';
import * as projection from '../src/session-render-projection.js';
import * as effects from '../src/gameplay-frame-effects.js';
import * as visuals from '../src/gameplay-visual-runtime.js';
import * as modes from '../src/gameplay-mode-selection.js';
import { defaultAeroGameSetupSnapshot } from '../src/game-setup-coordinator.js';
import { createXrCalibration, xrBoxingTargetWorldY } from '../src/xr-equipment-source.js';

const source = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
function method(name) {
  const start = source.indexOf(`  ${name}(`), end = source.indexOf('\n  }', start);
  assert.ok(start >= 0 && end > start, `actual native ${name} body`);
  return source.slice(start, end + 4);
}
const normalizerStart = source.indexOf('function normalizedHazardContactState(');
const normalizerEnd = source.indexOf('\n}', normalizerStart) + 2;
assert.ok(normalizerStart >= 0 && normalizerEnd > normalizerStart);
const normalizedHazardContactState = new Function(`${source.slice(normalizerStart, normalizerEnd)}; return normalizedHazardContactState;`)();
const context = { ...projection, ...effects, ...visuals, ...modes, ...gameplay, prototypeJudgementDefaults,
  xrBoxingTargetWorldY, normalizedHazardContactState, document: { hidden: false },
  INTERNAL_CONTENT_RENDER_PROJECTION: Symbol.for('aerobeat.web-content.internal-render-projection'),
  INTERNAL_CONTENT_TIMING_MAPPER: Symbol.for('aerobeat.web-content.internal-timing-mapper') };
const native = new Function(...Object.keys(context), `return ({${method('boxingHeightTuning')},${method('rendererFrame')}});`)(...Object.values(context));
const offsets = { straight: .03, hook: -.1, uppercut: .12, guard: -.05, knee: -.2 };
const hash = value => ({ schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: value.repeat(64) });
const variant = { variantId: 'boxing', chartId: 'boxing-chart', mode: 'boxing', rulesetId: 'boxing_collider_v1', recipeId: null,
  modifierIds: [], ranked: false, localOnly: true, mapHash: hash('a'), scoreIdentityHash: hash('b') };
function fixture({ tuning = null, xr = true, rows = [0, 1, 2] } = {}) {
  const events = rows.map(row => ({ schema: 'aerobeat/resolved_content_event', version: 3, eventId: `punch-${row}`, variantId: variant.variantId,
    chartId: variant.chartId, centerTimestampMs: 1000, type: 'uppercut_left',
    authoredBeat: { type: 'uppercut_left', beat: 2, spatialTarget: { targetCell: row * 4 + 1, acceptedSubcells: [] } } }));
  const content = { state: 'ready', packageId: 'source-unit', selectedVariant: variant, resolvedEvents: events, song: { durationSec: 10 } };
  const snapshot = { session: { state: 'playing', purpose: 'play', timelinePositionMs: 1000, timestampMs: 1000 },
    judgements: events.map(event => ({ eventId: event.eventId, result: 'hit', committedTimelinePositionMs: 1000 })) };
  const input = { calibratedShoulderWorldY: .8, calibratedArmMetrics: { shoulderWidthWorldUnits: .8, shoulderToWristWorldUnits: { left: 1.4, right: 1.4 } } };
  const calibration = createXrCalibration({ armSpanM: 1.7, shoulderHeightM: 1.43 });
  const graph = { content: { getSnapshot: () => content }, gameplay: { getSnapshot: () => snapshot }, input: { getSnapshot: () => input } };
  const game = { ...native, graph, desiredGameSetup: { ...defaultAeroGameSetupSnapshot, boxingHeightOffsets: offsets, spawnDistanceOverride: { enabled: true, normalSpawnDistanceWorldUnits: 20 } },
    xrPresentation: xr ? { calibration } : null, recordedTestPlayback: null, testPresentationConfig: defaultTestPresentationConfig,
    authoredTransitionsForContent: () => null, preparedKneeForContent: () => null, syncAuthoredTransitionPresentation() {},
    visualTrackExtensionWorldUnits: value => value, setTestPresentationStatus() {}, testAutomaticFeedbackEnabled: false,
    activeCvSource: null, menuOpen: false, lifecycle: 'connected' };
  if (tuning) game.boxingHeightTuning = () => tuning;
  return { game, graph, content, snapshot, events, calibration, input };
}
const approx = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
test('actual native renderer retains all authored Boxing rows using the public height helper', () => {
  const tuning = { shoulderWorldY: .8, offsets, tierSpacingWorldUnits: .4 }, f = fixture({ tuning });
  const before = JSON.stringify(f.events), frame = f.game.rendererFrame();
  assert.equal(frame.targets.length, 3);
  for (const row of [0, 1, 2]) {
    const expected = gameplay.boxingTargetHeightWorldY(row * 4 + 1, 'uppercut', tuning);
    approx(frame.targets.find(target => target.id === `punch-${row}`).heightWorldY, expected);
  }
  assert.equal(new Set(frame.targets.map(target => target.heightWorldY)).size, 3);
  assert.equal(JSON.stringify(f.events), before, 'live geometry never rewrites chart content');
});
test('actual native persistent aftermath agrees with the same row-aware judge/render height', () => {
  const tuning = { shoulderWorldY: .8, offsets, tierSpacingWorldUnits: .4 }, f = fixture({ tuning });
  const frame = f.game.rendererFrame(); assert.equal(frame.aftermath.length, 3);
  for (const row of [0, 1, 2]) {
    const expected = gameplay.boxingTargetHeightWorldY(row * 4 + 1, 'uppercut', tuning);
    approx(frame.aftermath.find(entry => entry.targetId === `punch-${row}`).spawn.y, expected);
  }
  f.snapshot.session.timelinePositionMs = 3000;
  const afterCull = f.game.rendererFrame(); assert.equal(afterCull.targets.length, 0);
  assert.deepEqual(afterCull.aftermath, frame.aftermath, 'persistent spawns do not depend on the culled target list');
});
test('omitted or zero spacing preserves existing flattened family heights without changing row reach', () => {
  for (const spacing of [{}, { tierSpacingWorldUnits: 0 }]) {
    const f = fixture({ tuning: { shoulderWorldY: .8, offsets, ...spacing } });
    f.game.desiredGameSetup.topRowReachWU = .13; f.game.desiredGameSetup.bottomRowReachWU = .71;
    const frame = f.game.rendererFrame();
    assert.deepEqual(frame.rowReach, { topRowReachWU: .13, bottomRowReachWU: .71 });
    for (const target of frame.targets) approx(target.heightWorldY, .8 + offsets.uppercut);
    for (const entry of frame.aftermath) approx(entry.spawn.y, .8 + offsets.uppercut);
  }
});
test('no height tuning retains existing public row-reach centers and persistent aftermath', () => {
  const f = fixture();
  for (const reach of [
    { topRowReachWU: defaultAeroGameSetupSnapshot.topRowReachWU, bottomRowReachWU: defaultAeroGameSetupSnapshot.bottomRowReachWU },
    { topRowReachWU: .13, bottomRowReachWU: .71 },
    { topRowReachWU: 0, bottomRowReachWU: 1 }
  ]) {
    const index = projection.createSessionTargetIndex(f.events);
    const aftermath = effects.projectAftermathEntries(f.events, f.snapshot, 1000, null, index, reach, null, false, null);
    assert.equal(aftermath.length, 3);
    for (const row of [0, 1, 2]) {
      const expected = boxingColliderRowY(row, reach).worldY;
      approx(gameplay.boxingColliderTargetCenter(row * 4 + 1, reach).y, expected);
      approx(aftermath.find(entry => entry.targetId === `punch-${row}`).spawn.y, expected);
    }
  }
});
test('native calibrated Boxing tuning actually separates the three authored rows', () => {
  const f = fixture(); const frame = f.game.rendererFrame();
  assert.equal(frame.targets.length, 3);
  assert.equal(new Set(frame.targets.map(target => target.heightWorldY)).size, 3,
    'native tuning must supply approved nonzero calibrated spacing; public-helper omission still flattens all rows');
});
// C19's existing-policy oracle: the calibrated anchor is separate from the
// public row-reach displacement. No shoulder/arm fraction or averaged step.
for (const xr of [true, false]) {
  test(`native ${xr ? 'XR' : 'webcam'} height uses the existing symmetric row-reach policy`, () => {
    const f = fixture({ xr }), frame = f.game.rendererFrame();
    const reach = { topRowReachWU: f.game.desiredGameSetup.topRowReachWU, bottomRowReachWU: f.game.desiredGameSetup.bottomRowReachWU };
    const anchor = xr ? xrBoxingTargetWorldY(f.calibration) : f.input.calibratedShoulderWorldY;
    for (const row of [0, 1, 2]) {
      const expected = anchor + offsets.uppercut + (boxingColliderRowY(row, reach).worldY - 1);
      approx(frame.targets.find(target => target.id === `punch-${row}`).heightWorldY, expected);
      approx(frame.aftermath.find(entry => entry.targetId === `punch-${row}`).spawn.y, expected);
    }
  });
  test(`native ${xr ? 'XR' : 'webcam'} height preserves asymmetric effective run reach without averaging`, () => {
    const f = fixture({ xr }), reach = { topRowReachWU: .13, bottomRowReachWU: .71 };
    f.game.activeSessionSetup = { ...f.game.desiredGameSetup, ...reach };
    f.game.desiredGameSetup = { ...f.game.desiredGameSetup, topRowReachWU: .8, bottomRowReachWU: .8 };
    const before = JSON.stringify({ events: f.events, calibration: f.calibration, run: f.game.activeSessionSetup });
    const frame = f.game.rendererFrame(), anchor = xr ? xrBoxingTargetWorldY(f.calibration) : f.input.calibratedShoulderWorldY;
    assert.deepEqual(frame.rowReach, reach, 'row heights and judgement use the same run-effective preferences');
    for (const row of [0, 1, 2]) {
      const expected = anchor + offsets.uppercut + (boxingColliderRowY(row, reach).worldY - 1);
      approx(frame.targets.find(target => target.id === `punch-${row}`).heightWorldY, expected);
      approx(frame.aftermath.find(entry => entry.targetId === `punch-${row}`).spawn.y, expected);
    }
    assert.equal(JSON.stringify({ events: f.events, calibration: f.calibration, run: f.game.activeSessionSetup }), before);
  });
}
test('native public tuning binding carries the active run pair and never a competing scalar', () => {
  const f = fixture(), rowReach = { topRowReachWU: .13, bottomRowReachWU: .71 };
  f.game.activeSessionSetup = { ...f.game.desiredGameSetup, ...rowReach };
  f.game.desiredGameSetup = { ...f.game.desiredGameSetup, topRowReachWU: .8, bottomRowReachWU: .8 };
  const tuning = f.game.boxingHeightTuning();
  assert.deepEqual(tuning.rowReach, rowReach);
  assert.equal(Object.hasOwn(tuning, 'tierSpacingWorldUnits'), false);
  const coordinator = gameplay.createAeroGameplaySessionCoordinator({ sessionId: 'native-row-reach-binding' });
  assert.doesNotThrow(() => coordinator.setBoxingHeightTuning(tuning), 'installed public setter accepts the exact native binding');
  approx(tuning.shoulderWorldY, xrBoxingTargetWorldY(f.calibration));
  assert.equal(tuning.offsets, offsets, 'live family offsets stay independent of captured run reach');
});
test('native public tuning binding uses the recorded effective render setup for replay', () => {
  const f = fixture(), rowReach = { topRowReachWU: .17, bottomRowReachWU: .63 };
  const recordedOffsets = { ...offsets, uppercut: -.3 };
  f.game.recordedTestPlayback = {};
  f.game.activeSessionSetup = { ...f.game.desiredGameSetup, topRowReachWU: .9, bottomRowReachWU: .9 };
  f.game.recordedTestFrame = { input: { calibratedShoulderWorldY: .73 },
    binding: { renderSetup: { ...f.game.desiredGameSetup, ...rowReach, boxingHeightOffsets: recordedOffsets } } };
  const tuning = f.game.boxingHeightTuning();
  assert.deepEqual(tuning.rowReach, rowReach);
  assert.equal(Object.hasOwn(tuning, 'tierSpacingWorldUnits'), false);
  approx(tuning.shoulderWorldY, .73);
  assert.equal(tuning.offsets, recordedOffsets);
});
test('native tuning keeps the measured XR chest anchor and live offsets, not a nominal athlete height', () => {
  const f = fixture(); const before = JSON.stringify(f.calibration);
  approx(f.game.boxingHeightTuning().shoulderWorldY, xrBoxingTargetWorldY(f.calibration));
  assert.equal(f.game.boxingHeightTuning().offsets, offsets);
  f.game.xrPresentation.calibration = createXrCalibration({ armSpanM: 2.1, shoulderHeightM: 1.7 });
  approx(f.game.boxingHeightTuning().shoulderWorldY, xrBoxingTargetWorldY(f.game.xrPresentation.calibration));
  assert.equal(JSON.stringify(f.calibration), before, 'height presentation never mutates calibration');
});
test('actual native rendererFrame preserves the real stored 567 guard as two height-consistent shields', async () => {
  // Exact stored 567 Easy VR event, not a headset-selected/audio-loaded run or a manufactured hit.
  // Converted key f13ddd0ccc58659a699071d3317ce9fa32965e49e7961df83a700ab63a1d102e;
  // package SHA256 376f16df5ded3a78264caacdc56ffd09e11ac484ce929e6008f8a434c0487677;
  // chart SHA256 ed21e5ac436b2776d05a1eec2a49e19d3af226bc406294bfabcf44ccc29b744e.
  // Injected spacing tests existing helper composition; it does not approve a calibrated spacing formula.
  const tuning = { shoulderWorldY: .8, offsets, tierSpacingWorldUnits: .4 }, f = fixture({ tuning });
  const chartId = 'ab-chart-in-the-air-tonight-boxing-collider-vr-easy';
  f.content.packageId = 'ab-songpkg-in-the-air-tonight-cdf8288a829e-easy';
  f.content.selectedVariant = { variantId: chartId, chartId, mode: 'boxing', rulesetId: 'boxing_collider_vr_v1',
    recipeId: null, modifierIds: [], ranked: true, localOnly: false,
    mapHash: { schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: 'ed21e5ac436b2776d05a1eec2a49e19d3af226bc406294bfabcf44ccc29b744e' },
    scoreIdentityHash: { schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: '79b4def48f1a546ac3afece05eb38a161838b823aeed748c34fcd9927bd898a4' } };
  const event = { schema: 'aerobeat/resolved_content_event', version: 3, eventId: 'boxing-guard-2a523ea654a3',
    variantId: chartId, chartId, centerTimestampMs: 54088.74294642657,
    authoredBeat: { start: 171.024, type: 'guard', eventId: 'boxing-guard-2a523ea654a3', sourceEventIds: ['note-045'],
      guardTarget: { leftCell: 9, rightCell: 10, sourcePair: [7, 7], spacing: .25 },
      checkpoint: { kind: 'instantaneous', freshnessMs: 150, timingWindowMs: 180 }, timingWindowMs: 180, evidenceFreshnessMs: 150 } };
  f.content.resolvedEvents = [event];
  f.snapshot.session.timelinePositionMs = event.centerTimestampMs - 100;
  f.snapshot.session.timestampMs = event.centerTimestampMs - 100;
  f.snapshot.judgements = [];
  const before = JSON.stringify(event), frame = f.game.rendererFrame();
  const target = frame.targets.find(entry => entry.id === event.eventId);
  assert.ok(target); assert.equal(target.kind, 'guard'); assert.equal(target.family, 'guard');
  assert.equal(target.judgement, 'pending'); assert.deepEqual(target.cells, [9, 10]);
  approx(target.heightWorldY, gameplay.boxingTargetHeightWorldY(9, 'guard', tuning));
  const { buildGameplaySceneModel } = await import('@aerobeat/web-renderer');
  const model = buildGameplaySceneModel(frame);
  const shields = model.objects.filter(entry => entry.targetId === event.eventId && entry.kind === 'icon');
  assert.equal(shields.length, 2);
  assert.deepEqual(shields.map(entry => entry.assetId), ['guard/outlined-shield-v1', 'guard/outlined-shield-v1']);
  assert.deepEqual(shields.map(entry => [entry.role, entry.guardPairIndex]), [['left', 0], ['right', 1]]);
  shields.forEach((shield, index) => approx(shield.position.y, gameplay.boxingTargetHeightWorldY([9, 10][index], 'guard', tuning)));
  assert.equal(frame.aftermath.length, 0, 'pending real guard is not given fabricated hit aftermath');
  assert.equal(JSON.stringify(event), before, 'native frame and scene model preserve stored event fields');
});
