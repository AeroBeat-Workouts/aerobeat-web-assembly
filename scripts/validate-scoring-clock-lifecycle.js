// @ts-check

import assert from "node:assert/strict";
import { test } from "node:test";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { readFileSync } from "node:fs";
import { scoringClockMinimumDurationSeconds } from "../src/scoring-clock-minimum.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { gameplayFlowColliderSettings, gameplayBoxingColliderSettings } from "../src/gameplay-visual-runtime.js";
import { isBoxingColliderRulesetId } from "../src/gameplay-mode-selection.js";
import { defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";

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
