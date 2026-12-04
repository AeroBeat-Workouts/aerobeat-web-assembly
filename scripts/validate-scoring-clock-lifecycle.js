// @ts-check

import assert from "node:assert/strict";
import { test } from "node:test";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { readFileSync } from "node:fs";
import { scoringClockMinimumDurationSeconds } from "../src/scoring-clock-minimum.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { gameplayFlowColliderSettings, gameplayBoxingColliderSettings } from "../src/gameplay-visual-runtime.js";
import { isBoxingColliderRulesetId } from "../src/gameplay-mode-selection.js";
import { activeWorkoutHand, defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";
import { composeKneeTimedActions, transformMusicalKneeCues } from "@aerobeat/web-content";
import { createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig } from "../src/knee-hand-sequence-runtime.js";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const method = (name, next) => {
  const position = source.indexOf(`  ${name}(`) >= 0 ? source.indexOf(`  ${name}(`) : source.indexOf(`  async ${name}(`);
  const end = source.indexOf(`\n  ${next}(`, position) >= 0 ? source.indexOf(`\n  ${next}(`, position) : source.indexOf(`\n  async ${next}(`, position);
  assert(position >= 0 && end > position, `${name} production method found`);
  return source.slice(position, end);
};
const methods = new Function("gameplayRulesetIds", "gameplayFlowColliderSettings", "gameplayBoxingColliderSettings", "scoringClockMinimumDurationSeconds", "conversionRecipeIds", "isBoxingColliderRulesetId", "defaultWorkoutModifiers", "workoutModifierIds", "workoutRuntimeModifierIds", `return ({${method("selectedScoringClockMinimum", "extendSelectedScoringClock")},${method("extendSelectedScoringClock", "configureGameplayFromContent")},${method("performSelectVariant", "selectGameplayAxes")}})`)(
  { flow: "flow_colliders_v1", boxingCollider: "boxing_collider_v1" }, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, scoringClockMinimumDurationSeconds, [], isBoxingColliderRulesetId, defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds
);
const flow = { variantId: "flow", chartId: "flow-chart", rulesetId: "flow_colliders_v1" };
const boxing = { variantId: "boxing", chartId: "boxing-chart", rulesetId: "boxing_collider_v1" };
const note = (variant, time, type) => ({ variantId: variant.variantId, chartId: variant.chartId, centerTimestampMs: time, authoredBeat: { type } });
let selected = flow;
let events = [note(flow, 500, "note")];
let state = "playing";
let positionSeconds = 0;
let durationSeconds = 1.9;
let loads = 0;
let extensions = 0;
let configurations = 0;
const graph = {
  content: {
    getSnapshot: () => ({ state: "ready", packageId: "song", variants: [flow, boxing], selectedVariant: selected, resolvedEvents: events }),
    async selectVariant(id) { selected = id === "boxing" ? boxing : flow; events = [note(selected, selected === boxing ? 1500 : 500, selected === boxing ? "hook_left" : "note")]; }
  },
  gameplay: { getSnapshot: () => ({ session: { state, packageId: "song" } }) },
  audio: {
    getSource: () => ({ id: "song:audio" }),
    getStatus: () => ({ state: positionSeconds >= durationSeconds ? "stopped" : "playing", positionSeconds, durationSeconds }),
    ensureMinimumDurationSeconds(seconds) {
      if (positionSeconds >= durationSeconds) throw new Error("naturally ended clock cannot extend");
      extensions++;
      durationSeconds = Math.max(durationSeconds, seconds);
    }
  }
};
const game = {
  ...methods, graph, desiredGameSetup: defaultAeroGameSetupSnapshot, activeSessionSetup: defaultAeroGameSetupSnapshot, sessionStartRequested: true,
  isLifecycleIntentOwner: () => true, syncContentPlayback() {}, configureGameplayFromContent() { this.extendSelectedScoringClock(); configurations++; },
  async loadSelectedAudio() { loads++; durationSeconds = this.selectedScoringClockMinimum(graph.content.getSnapshot(), this.desiredGameSetup); positionSeconds = 0; },
  lastError: null, publish() {}, getSnapshot: () => ({}), recoverFailedContentConfiguration() { throw new Error("variant selection must not recover from a scoring-tail error"); }
};
const owner = { graph };
await game.performSelectVariant("boxing", [], owner);
assert.equal(loads, 0, "active variant switch never reloads music");
assert.equal(extensions, 1, "active variant switch extends the current audio clock");
assert.equal(durationSeconds, 2.9);
positionSeconds = durationSeconds;
state = "completed";
await game.performSelectVariant("flow", [], owner);
assert.equal(loads, 0, "terminal selection with sufficient duration needs no reload");
await game.performSelectVariant("boxing", [], owner);
assert.equal(loads, 0, "same deadline after completion never attempts invalid extension");
// A genuinely later-ending variant requires a new encoded load after natural end.
graph.content.selectVariant = async (id) => { selected = id === "boxing" ? boxing : flow; events = [note(selected, 3100, selected === boxing ? "hook_left" : "note")]; };
await game.performSelectVariant("boxing", [], owner);
assert.equal(loads, 1, "completed selection reloads music before attempting to extend its ended clock");
assert.equal(durationSeconds, 4.5);
assert.equal(configurations, 4);
// Authoring setup change before a new run extends the decoded song in place.
const longerSetup = { ...defaultAeroGameSetupSnapshot, timingWindowMs: 300, boxingColliderVolume: { ...defaultAeroGameSetupSnapshot.boxingColliderVolume, colliderDepthBackward: 4 } };
game.extendSelectedScoringClock(longerSetup);
assert.equal(loads, 1);
assert.equal(durationSeconds, 4.7);
console.log("scoring clock lifecycle: active switch extends, completed later variant reloads, setup extends PASS");

// Actual public SDK boundary, synthetic timed action and measured wrist samples.
// Required source regressions for cj4yw.3 / gameplay-9jh; not browser/device acceptance.
const kneeHash = value => ({ schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: value.repeat(64) });
const kneeVariant = (id = "old") => ({ variantId: id, chartId: `${id}-chart`, mode: "boxing", rulesetId: "boxing_collider_v1", recipeId: null, ranked: false, localOnly: true, modifierIds: ["knee_drop_upper_body_v1"], mapHash: kneeHash("a"), scoreIdentityHash: kneeHash(id === "old" ? "b" : "c") });
const kneeEvent = (variant = kneeVariant()) => ({
  schema: "aerobeat/resolved_content_event", version: 3, eventId: "held-drop", variantId: variant.variantId, chartId: variant.chartId,
  centerTimestampMs: 1000, type: "knee_drop_left", endpointSide: "left", placement: { kind: "calibrated_upper_reach", side: "left" }, hands: ["left", "right"],
  phases: { prepareStartMs: 100, holdStartMs: 200, descentStartMs: 600, contactMs: 1000, recoveryEndMs: 1200 },
  kneeHandSequence: { trails: { left: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 1, y: 0 }], right: [{ x: 2, y: 2 }, { x: 2, y: 1 }, { x: 2, y: 0 }] }, holdDurationMs: 200, contactToleranceMs: 50, freshnessMs: 80, maxSampleGapMs: 100, minimumConfidence: .5, acquisitionRadius: .1, pathRadius: .1, terminalRadius: .1, maxProgressStep: .3, backtrackTolerance: .05, terminalProgress: .95 }
});
function holdingKneeCoordinator() {
  const coordinator = createAeroGameplaySessionCoordinator({ sessionId: "future-knee-regression", countdownStepMs: 1 });
  const configuration = { packageId: "song", selectedVariant: kneeVariant(), resolvedEvents: [kneeEvent()] };
  const clock = (songMs, playing = true) => ({ positionSeconds: songMs / 1000, contextTimeSeconds: songMs / 1000, playing });
  const readyInput = { sourceIdentity: "camera", calibration: { calibrationId: "cal", readiness: "countdown" }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] };
  coordinator.configureContent(configuration);
  coordinator.advance({ timestampMs: 0, clock: clock(0, false), input: readyInput });
  assert.equal(coordinator.requestStart(0).accepted, true);
  for (const timestampMs of [1, 2, 3]) coordinator.advance({ timestampMs, clock: clock(0, false) });
  const equipmentIdentity = { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "d".repeat(64) };
  for (const songMs of [100, 200, 300, 400, 500]) {
    const timestampMs = songMs + 10;
    const anchor = (name, x, y) => ({ schema: "aerobeat/body_grid_anchor_snapshot", version: 1, anchor: name, calibrationId: "cal", measurementTimestampMs: timestampMs, valid: true, confidence: 1, rawX: .5, rawY: .5, x: (x + .5) / 4, y: (2.5 - y) / 3, cell: 5, subcell: 20 });
    const anchors = [anchor("nose", 1.5, 1), anchor("left_shoulder", 0, 1), anchor("right_shoulder", 3, 1), anchor("left_elbow", 0, 1), anchor("right_elbow", 3, 1), anchor("left_wrist", 1, 2), anchor("right_wrist", 2, 2)];
    const latestEvidence = { schema: "aerobeat/gameplay_evidence_snapshot", version: 1, calibrationId: "cal", measuredSourceFrameId: `frame-${songMs}`, measurementTimestampMs: timestampMs, provenance: "measured", activeBoxingActions: [], entries: [], anchors };
    const equipmentPoses = ["left_wrist", "right_wrist"].map((role, index) => ({ role, mode: "boxing", anchor: { x: index + 1, y: 2, z: 0 }, scale: 1, orientation: { x: 0, y: 0, z: 0, w: 1 }, geometryIdentity: "aerobeat/glove_obb_v1", configIdentity: equipmentIdentity }));
    coordinator.advance({ timestampMs, clock: clock(songMs), input: { ...readyInput, latestEvidence }, equipmentPoses });
  }
  assert.equal(coordinator.getSnapshot().session.state, "playing");
  assert.equal(coordinator.getSnapshot().kneeHandSequences[0].view.sequencePhase, "wait", "actual measured hold completed before swap");
  return { coordinator, configuration };
}

test("paused future content retains begun knee reservation and cancellation through recovery", () => {
  const { coordinator, configuration } = holdingKneeCoordinator();
  coordinator.pause(520);
  const before = coordinator.getSnapshot();
  assert.equal(before.kneeHandSequences.length, 1);
  coordinator.applyFutureContent({ ...configuration, selectedVariant: kneeVariant("next"), resolvedEvents: [] });
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, before.kneeHandSequences, "future-only update must retain begun action, its geometry and cancelled state (never resurrect held progress)");
});

test("paused Normal-to-VR future swap retains an explicitly active original knee", () => {
  const { coordinator, configuration } = holdingKneeCoordinator();
  coordinator.setActiveEventIds(["held-drop"]);
  coordinator.pause(520);
  const before = coordinator.getSnapshot();
  const next = { ...kneeVariant("next"), rulesetId: "boxing_collider_vr_v1" };
  coordinator.applyFutureContent({ ...configuration, selectedVariant: next, resolvedEvents: [kneeEvent(next)] });
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, before.kneeHandSequences, "mode swap must not replace original cancelled state/geometry before its recovery finishes");
});

test("live sibling cut cannot silently replace an already holding knee before contact", () => {
  const { coordinator } = holdingKneeCoordinator();
  const before = coordinator.getSnapshot();
  const next = kneeVariant("next");
  try {
    coordinator.applyLiveChartSwap({ packageId: "sibling-song", selectedVariant: next, resolvedEvents: [kneeEvent(next)], switchAtMs: 700, spawnLeadMs: 100 });
  } catch (error) {
    assert.match(String(error.code), /^live_chart_swap_/u, "only an explicit SDK live-swap refusal is acceptable");
    assert.equal(coordinator.getSnapshot(), before, "refused cut must be transactional");
    return;
  }
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, before.kneeHandSequences, "a public live cut inside a begun reservation must preserve its original reducer state and runtime trails or refuse transactionally");
});

// Existing extraction harness: execute production app methods without importing
// its browser/constructor entry. Compositor, calibration factory and GP are real.
let adaptiveDeps;
const appMethods = new Function("composeKneeTimedActions", "transformMusicalKneeCues", "activeWorkoutHand", "createKneeHandSequenceRuntimeConfig", "createXrKneeHandSequenceRuntimeConfig", "gameplayRulesetIds", "isBoxingColliderRulesetId", "gameplayFlowColliderSettings", "gameplayBoxingColliderSettings", "createAdaptiveSongRun", "canonicalWorldUnitsPerMs", `return ({
${method("preparedKneeForContent", "bindPreparedKneeContent")},
${method("bindPreparedKneeContent", "composeSelectedKneeContent")},
${method("composeSelectedKneeContent", "bindKneeRuntimeContent")},
${method("bindKneeRuntimeContent", "prepareFutureKneeContent")},
${method("prepareFutureKneeContent", "constructor")},
${method("configureGameplayFromContent", "gameplayContentPurpose")},
${method("beginAdaptiveSong", "adaptiveFrame")}
})`)(composeKneeTimedActions, transformMusicalKneeCues, activeWorkoutHand, createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig, { flow: "flow_colliders_v1" }, isBoxingColliderRulesetId, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, (_plan, deps) => { adaptiveDeps = deps; return { sourceFixture: true }; }, .001);
const committedModel = {
  schema: "aerobeat/calibration_model", version: 1, calibrationId: "cal", calibrationState: "calibrated", readiness: "countdown",
  freshCalibrationRequired: false, retainedGeometryDimmed: false, invalidationReason: null,
  calibratedArmMetrics: { shoulderWidthWorldUnits: 1, shoulderToWristWorldUnits: { left: 2, right: 2 }, activeHand: null },
  calibratedShoulderWorldY: 1, normalizedNoseBaseline: { x: .5, y: .5 }
};
const rawVariant = (id, rulesetId = "boxing_collider_v1") => ({ ...kneeVariant(id), rulesetId, modifierIds: [] });
const cue = (id, shift = 0, hands = ["left", "right"]) => {
  const event = kneeEvent();
  return { eventId: id, sourceCandidateId: `${id}-candidate`, actionType: event.type, endpointSide: event.endpointSide, placement: event.placement, hands,
    phases: Object.fromEntries(Object.entries(event.phases).map(([key, value]) => [key, value + shift])) };
};
function futureApp() {
  const { coordinator, configuration } = holdingKneeCoordinator();
  const oldBase = { ...configuration, state: "ready", generation: 1, selectedVariant: rawVariant("old"), resolvedEvents: [], variants: [rawVariant("old"), rawVariant("next", "boxing_collider_vr_v1")] };
  let base = oldBase, annotations = { schemaVersion: 2, kneePlans: [{ hands: ["left", "right"], cues: [cue("held-drop"), cue("future-drop", 2000)] }] };
  const content = { getSnapshot: () => base, getMusicalVariants: () => annotations };
  const graph = { content, gameplay: coordinator, input: { getCalibrationModel: () => committedModel }, profiles: { getActive: () => ({ identity: { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "profile", profileVersion: "1", contentHash: "a".repeat(64), class: "between_run_ruleset", regenerationRequired: false }, settings: { comboBonusPerHit: 0, hitPoints: 100, missPenalty: 0 } }) } };
  graph.audio = { getSource: () => null, getStatus: () => ({ state: "paused", positionSeconds: .5, durationSeconds: 10 }) };
  const app = { ...methods, ...appMethods, graph, isLifecycleIntentOwner: () => true, syncContentPlayback() {}, publish() {}, getSnapshot: () => coordinator.getSnapshot(), recoverFailedContentConfiguration(error) { throw error; }, desiredGameSetup: { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: true }, activeSessionSetup: { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: true }, sessionStartRequested: true, sessionInputKind: "camera", sessionGeneration: 1,
    gameplayContentPurpose: () => "play", extendSelectedScoringClock() {},
    activeGameplayConfiguration: configuration,
    preparedKneeContent: { graph, base, canonical: { ...oldBase, ...configuration }, bound: { ...oldBase, ...configuration }, inputKind: "camera" }
  };
  const select = variant => { base = { ...oldBase, selectedVariant: variant, resolvedEvents: [], song: { timing: { anchorMs: 0, tempoSegments: [{ bpm: 120 }] } } }; return base; };
  content.swapFutureVariant = async id => select(oldBase.variants.find(variant => variant.variantId === id));
  return { app, coordinator, configuration, content, select, setAnnotations(value) { annotations = value; } };
}

test("production knee composition accepts the genuine Flow and unchanged Boxing pairs", async () => {
  for (const [mode, rulesetId] of [["flow", "flow_colliders_v1"], ["boxing", "boxing_collider_v1"], ["boxing", "boxing_collider_vr_v1"]]) {
    const { app, select } = futureApp();
    const base = select({ ...rawVariant(`ordinary-${rulesetId}`, rulesetId), mode });
    const composed = await app.composeSelectedKneeContent(base);
    assert.notEqual(composed, base);
    assert.equal(composed.selectedVariant.mode, mode);
    assert.equal(composed.selectedVariant.rulesetId, rulesetId);
    assert.equal(composed.selectedVariant.localOnly, true);
    assert.equal(composed.selectedVariant.ranked, false);
    assert.deepEqual(composed.resolvedEvents.map(event => ({ ...event.phases })), [cue("held-drop").phases, cue("future-drop", 2000).phases]);
    assert(composed.resolvedEvents.every(event => event.chartId === base.selectedVariant.chartId && event.hands.join(",") === "left,right"));
  }
});

test("production knee composition cannot cross mode/ruleset pairs or enable a disabled choice", async () => {
  for (const [mode, rulesetId] of [["flow", "boxing_collider_v1"], ["flow", "boxing_collider_vr_v1"], ["boxing", "flow_colliders_v1"], ["flow", "unsupported_ruleset"]]) {
    const { app, select } = futureApp();
    const base = select({ ...rawVariant("mismatched", rulesetId), mode });
    assert.equal(await app.composeSelectedKneeContent(base), base);
  }
  const { app, select } = futureApp();
  const base = select({ ...rawVariant("disabled-flow", "flow_colliders_v1"), mode: "flow" });
  assert.equal(await app.composeSelectedKneeContent(base, { ...app.desiredGameSetup, kneeStrikesEnabled: false }), base);
});

test("production paused future composition binds only incoming actions and retains original cancelled geometry", async () => {
  const { app, coordinator, select } = futureApp();
  coordinator.pause(520);
  const original = coordinator.getSnapshot(), originalEvent = app.preparedKneeContent.bound.resolvedEvents[0];
  select(rawVariant("next", "boxing_collider_vr_v1"));
  const composed = await app.prepareFutureKneeContent();
  assert.equal(composed.selectedVariant.ranked, false); assert.equal(composed.selectedVariant.localOnly, true);
  assert(composed.selectedVariant.modifierIds.includes("knee_drop_upper_body_v1"));
  assert.equal(composed.resolvedEvents.find(event => event.eventId === "held-drop"), originalEvent);
  const future = composed.resolvedEvents.find(event => event.eventId === "future-drop");
  assert.deepEqual(future.kneeHandSequence, createKneeHandSequenceRuntimeConfig(future, committedModel));
  app.configureGameplayFromContent(true);
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, original.kneeHandSequences);
  assert.equal(app.activeGameplayConfiguration.selectedVariant, composed.selectedVariant);
  assert.deepEqual(coordinator.getJudgements(), original.judgements);
});

test("normal production paused variant selection awaits composition before future GP configuration", async () => {
  const { app, coordinator } = futureApp(); coordinator.pause(520);
  const before = coordinator.getSnapshot();
  await app.performSelectVariant("next", [], { graph: app.graph });
  assert.equal(coordinator.getSnapshot().session.rulesetId, "boxing_collider_vr_v1");
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, before.kneeHandSequences);
  assert(app.activeGameplayConfiguration.selectedVariant.modifierIds.includes("knee_drop_upper_body_v1"));
  assert(app.activeGameplayConfiguration.resolvedEvents.find(event => event.eventId === "future-drop").kneeHandSequence);
});

test("normal production future selection restores its owned stream if genuine new binding is unavailable", async () => {
  const { app, coordinator } = futureApp(); coordinator.pause(520);
  const before = coordinator.getSnapshot(), owned = app.preparedKneeContent.bound;
  app.graph.input.getCalibrationModel = () => null;
  await assert.rejects(app.performSelectVariant("next", [], { graph: app.graph }), /Genuine committed calibration/u);
  assert.equal(coordinator.getSnapshot(), before);
  assert.equal(app.preparedKneeForContent().bound, owned);
});

test("production no-surviving-knee composition returns the exact ordinary snapshot/identity", async () => {
  const { app, select, setAnnotations } = futureApp();
  const variant = { ...rawVariant("left"), modifierIds: ["one_handed_left"] };
  const base = select(variant);
  base.resolvedEvents = [{ schema: "aerobeat/resolved_content_event", version: 3, eventId: "prior-demand", variantId: variant.variantId, chartId: variant.chartId, type: "straight_left", placement: 5, centerTimestampMs: 99 }];
  setAnnotations({ schemaVersion: 2, kneePlans: [{ hands: ["left"], cues: [cue("blocked", 0, ["left"])] }] });
  assert.equal(await app.composeSelectedKneeContent(base), base);
});

test("production future binding refuses invalid calibration without rewriting an already owned event", async () => {
  const { app, coordinator, select } = futureApp();
  coordinator.pause(520); const before = coordinator.getSnapshot(), prepared = app.preparedKneeContent;
  select(rawVariant("next"));
  app.graph.input.getCalibrationModel = () => ({ ...committedModel, freshCalibrationRequired: true, retainedGeometryDimmed: true });
  await assert.rejects(app.prepareFutureKneeContent(), /Genuine committed calibration/u);
  assert.equal(coordinator.getSnapshot(), before);
  assert.equal(app.preparedKneeContent, prepared);
});

test("production adaptive handoff composes/binds the suffix and uses normal GP live retention", async () => {
  const { app, coordinator, content, select } = futureApp();
  const before = coordinator.getSnapshot(), oldPrepared = app.preparedKneeContent;
  // Same canonical song plan; a safe native seam lies after recovery and before
  // the next action's preparation. No phase/geometry/time rewriting.
  content.swapSiblingChart = async difficulty => select(rawVariant(difficulty));
  app.preparedKneeContent.base.song = { timing: { anchorMs: 0, tempoSegments: [{ bpm: 120 }] } };
  app.beginAdaptiveSong(app.graph, { start: { difficultyId: "old" } }, new Map(), 1);
  const deps = adaptiveDeps;
  await deps.content.swapSiblingChart("next", { switchAtMs: 1500, spawnLeadMs: 100 });
  const after = deps.content.getSnapshot();
  assert(after.selectedVariant.modifierIds.includes("knee_drop_upper_body_v1"));
  assert.equal(after.resolvedEvents.find(event => event.eventId === "held-drop"), oldPrepared.bound.resolvedEvents[0]);
  assert(after.resolvedEvents.find(event => event.eventId === "future-drop").kneeHandSequence);
  deps.gameplay.applyLiveChartSwap({ packageId: "song", selectedVariant: after.selectedVariant, resolvedEvents: after.resolvedEvents, switchAtMs: 1500, spawnLeadMs: 100 });
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, before.kneeHandSequences);
  assert.equal(coordinator.getSnapshot().session.state, "playing");
  assert.equal(app.activeGameplayConfiguration.selectedVariant, after.selectedVariant);
});

test("production adaptive rollback preserves the exact owned stream after a native knee cut refusal", async () => {
  const { app, coordinator, content, select } = futureApp();
  content.swapSiblingChart = async difficulty => select(rawVariant(difficulty));
  app.preparedKneeContent.base.song = { timing: { anchorMs: 0, tempoSegments: [{ bpm: 120 }] } };
  app.beginAdaptiveSong(app.graph, { start: { difficultyId: "old" } }, new Map(), 1);
  const deps = adaptiveDeps, before = coordinator.getSnapshot(), previous = app.preparedKneeContent.bound;
  await deps.content.swapSiblingChart("next", { switchAtMs: 700, spawnLeadMs: 100 });
  const after = deps.content.getSnapshot();
  assert.throws(() => deps.gameplay.applyLiveChartSwap({ packageId: "song", selectedVariant: after.selectedVariant, resolvedEvents: after.resolvedEvents, switchAtMs: 700, spawnLeadMs: 100 }), error => error.code === "live_chart_swap_events_in_flight");
  await deps.content.swapSiblingChart("old", { switchAtMs: 700, spawnLeadMs: 100 });
  assert.equal(app.preparedKneeContent.bound, previous);
  assert.equal(coordinator.getSnapshot(), before);
});
