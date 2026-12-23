// @ts-check
// Adapted real C19 lifecycle and coordinator bodies. Synthetic source parameters,
// not browser/device acceptance or physical certification.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as gameplay from "@aerobeat/web-gameplay";
import * as content from "@aerobeat/web-content";
import { isGameplayEvidenceSnapshot, isGameplayJudgement } from "@aerobeat/web-contracts";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { scoringClockMinimumDurationSeconds } from "../src/scoring-clock-minimum.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { gameplayFlowColliderSettings, gameplayBoxingColliderSettings } from "../src/gameplay-visual-runtime.js";
import { isBoxingColliderRulesetId } from "../src/gameplay-mode-selection.js";
import { activeWorkoutHand, defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";
import { createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig } from "../src/knee-hand-sequence-runtime.js";
import { defaultKneeStrikeTuning, kneePhasesFor, kneeSpawnTiming } from "../src/knee-strike-tuning.js";

const { createAeroGameplaySessionCoordinator } = gameplay;
const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const method = (name, next) => {
  const position = source.indexOf(`  ${name}(`) >= 0 ? source.indexOf(`  ${name}(`) : source.indexOf(`  async ${name}(`);
  const end = source.indexOf(`\n  ${next}(`, position) >= 0 ? source.indexOf(`\n  ${next}(`, position) : source.indexOf(`\n  async ${next}(`, position);
  assert(position >= 0 && end > position, `${name} production method found`);
  return source.slice(position, end);
};

// Existing donor extraction executes the production methods, not a second implementation.
function productionClockMethods() {
  return new Function("gameplayRulesetIds", "gameplayFlowColliderSettings", "gameplayBoxingColliderSettings", "scoringClockMinimumDurationSeconds", "conversionRecipeIds", "isBoxingColliderRulesetId", "defaultWorkoutModifiers", "workoutModifierIds", "workoutRuntimeModifierIds", `return ({${method("selectedScoringClockMinimum", "extendSelectedScoringClock")},${method("extendSelectedScoringClock", "configureGameplayFromContent")},${method("performSelectVariant", "selectGameplayAxes")}})`)(
    { flow: "flow_colliders_v1", boxingCollider: "boxing_collider_v1" }, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, scoringClockMinimumDurationSeconds, [], isBoxingColliderRulesetId, defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds
  );
}

test("retired leg-knee chart and ruleset requests reject before any content mutation", async () => {
  const legacy = { variantId: "legacy-leg-knee", rulesetId: "boxing_collider_knee_v1" };
  let mutations = 0;
  const graph = { content: { getSnapshot: () => ({ variants: [legacy] }), selectVariant() { mutations++; } } };
  const game = { ...productionClockMethods(), graph, isLifecycleIntentOwner: () => true };
  await assert.rejects(game.performSelectVariant(legacy.variantId, [], { graph }), /Legacy leg-knee charts are no longer supported/u);
  const axes = new Function(`return ({${method("selectGameplayAxes", "selectPrototypeProfile")}})` )();
  await assert.rejects(axes.selectGameplayAxes.call({ assertConnected() {} }, legacy.rulesetId), /Legacy leg-knee charts are no longer supported/u);
  assert.equal(mutations, 0);
});

test("scoring clock lifecycle: active switch extends, completed later variant reloads, setup extends", async () => {
  const methods = productionClockMethods();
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
  graph.content.selectVariant = async (id) => { selected = id === "boxing" ? boxing : flow; events = [note(selected, 3100, selected === boxing ? "hook_left" : "note")]; };
  await game.performSelectVariant("boxing", [], owner);
  assert.equal(loads, 1, "completed selection reloads music before attempting to extend its ended clock");
  assert.equal(durationSeconds, 4.5);
  assert.equal(configurations, 4);
  const longerSetup = { ...defaultAeroGameSetupSnapshot, timingWindowMs: 300, boxingColliderVolume: { ...defaultAeroGameSetupSnapshot.boxingColliderVolume, colliderDepthBackward: 4 } };
  game.extendSelectedScoringClock(longerSetup);
  assert.equal(loads, 1);
  assert.equal(durationSeconds, 4.7);
});

// validate-scoring-clock-lifecycle.js actual public SDK lifecycle bodies.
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

// validate-knee-hand-coordinator.js helpers and ordinary native score/lifecycle bodies.
const hash = kneeHash;
const equipmentIdentity = { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "b".repeat(64) };
const variant = (knee = true) => ({ variantId: "derived-chart", chartId: "normal-chart", mode: "boxing", rulesetId: "boxing_collider_v1", recipeId: null, ranked: false, localOnly: true, modifierIds: knee ? ["knee_drop_upper_body_v1"] : [], mapHash: hash("a"), scoreIdentityHash: hash(knee ? "c" : "a") });
const phases = { prepareStartMs: 100, holdStartMs: 200, descentStartMs: 600, contactMs: 1000, recoveryEndMs: 1200 };
const tolerances = { trails: { left: [{ x: 1, y: 2 }, { x: 1, y: 1 }, { x: 1, y: 0 }], right: [{ x: 2, y: 2 }, { x: 2, y: 1 }, { x: 2, y: 0 }] }, holdDurationMs: 200, contactToleranceMs: 50, freshnessMs: 80, maxSampleGapMs: 100, minimumConfidence: .5, acquisitionRadius: .1, pathRadius: .1, terminalRadius: .1, maxProgressStep: .3, backtrackTolerance: .05, terminalProgress: .95 };
const action = (hands = ["left", "right"], id = "planner-stable-drop-left") => ({ schema: "aerobeat/resolved_content_event", version: 3, eventId: id, chartId: "normal-chart", variantId: "derived-chart", centerTimestampMs: phases.contactMs, type: "knee_drop_left", endpointSide: "left", placement: { kind: "calibrated_upper_reach", side: "left" }, hands, phases: { ...phases }, kneeHandSequence: structuredClone(tolerances) });
const configuration = (events, knee = true) => ({ packageId: "actual-selected-package", selectedVariant: variant(knee), resolvedEvents: events });

// A prepared future config is visible, but it must still be the exact fresh
// native state: no acquisition, measured position or held/path progress.
function expectedInactiveKneeRow(event, songMs) {
  const config = gameplay.createKneeHandSequenceConfig({ ...event.kneeHandSequence, hands: event.hands, phases: event.phases });
  assert.deepEqual(config.phases, { ...event.phases });
  assert.equal(config.phases.contactMs, event.centerTimestampMs, "authored contact is not inferred from progress");
  assert.ok(songMs < config.phases.prepareStartMs, "expected row really is before preparation");
  const view = gameplay.getKneeHandSequenceView(config, gameplay.createKneeHandSequenceState(), songMs);
  assert.deepEqual(view, {
    active: false, sequencePhase: "prepare", cuePhase: "inactive", expectedProgress: 0, contactTimeMs: null,
    hands: Object.fromEntries(event.hands.map(hand => [hand, {
      cuePosition: config.trails[hand][0], actualPosition: null, actualProgress: null
    }]))
  }, "exact inactive initial native view has no fabricated arm or earned progress");
  return { eventId: event.eventId, endpointSide: event.endpointSide, phases: config.phases, trails: config.trails, view };
}
const clock = (t, playing = true) => ({ positionSeconds: t / 1000, contextTimeSeconds: t / 1000, playing });
const anchor = (name, t, x, y, cal) => ({ schema: "aerobeat/body_grid_anchor_snapshot", version: 1, anchor: name, calibrationId: cal, measurementTimestampMs: t, valid: true, confidence: 1, rawX: .5, rawY: .5, x: (x + .5) / 4, y: (2.5 - y) / 3, cell: 5, subcell: 20 });
function evidence(song, y = 2, options = {}) {
  const t = song + 10; const cal = options.calibrationId ?? "cal";
  return { schema: "aerobeat/gameplay_evidence_snapshot", version: 1, calibrationId: cal, measuredSourceFrameId: options.id ?? `f${song}`, measurementTimestampMs: t, provenance: "measured", activeBoxingActions: [], entries: [], anchors: [anchor("nose", t, 1.5, 1, cal), anchor("left_shoulder", t, 0, 1, cal), anchor("right_shoulder", t, 3, 1, cal), anchor("left_elbow", t, 0, 1, cal), anchor("right_elbow", t, 3, 1, cal), anchor("left_wrist", t, options.leftX ?? 1, y, cal), anchor("right_wrist", t, options.rightX ?? 2, y, cal)] };
}
function input(sample, options = {}) { return { sourceIdentity: options.sourceIdentity ?? "camera", calibration: { calibrationId: options.calibrationId ?? sample?.calibrationId ?? "cal", readiness: "countdown" }, tracking: { gameplayPaused: options.loss === true, freshCalibrationRequired: options.loss === true }, countdownFrozen: false, latestEvidence: sample, straightQualifications: [] }; }
function poses(sample) { return ["left_wrist", "right_wrist"].filter(role => sample.anchors.some(a => a.anchor === role)).map(role => { const a = sample.anchors.find(a => a.anchor === role); return { role, mode: "boxing", anchor: { x: 4 * a.x - .5, y: 2.5 - 3 * a.y, z: 0 }, scale: 1, orientation: { x: 0, y: 0, z: 0, w: 1 }, geometryIdentity: "aerobeat/glove_obb_v1", configIdentity: equipmentIdentity }; }); }
function ready(events = [action()], knee = true, modifiers = []) {
  const c = createAeroGameplaySessionCoordinator({ sessionId: "knee-real-coordinator", countdownStepMs: 1 });
  const config = configuration(events, knee);
  if (modifiers.length > 0) {
    config.selectedVariant.modifierIds = [...config.selectedVariant.modifierIds, ...modifiers].sort();
    config.selectedVariant.scoreIdentityHash = hash("d");
  }
  c.configureContent(config);
  c.advance({ timestampMs: 0, clock: clock(0, false), input: input(null) });
  assert.equal(c.requestStart(0).accepted, true);
  for (const t of [1, 2, 3]) c.advance({ timestampMs: t, clock: clock(0, false) });
  assert.equal(c.getSnapshot().session.state, "playing"); return c;
}
function send(c, song, y = 2, options = {}) {
  const sample = evidence(song, y, options); const age = options.age ?? 0;
  if (options.onlyHand) sample.anchors = sample.anchors.filter(a => !a.anchor.endsWith("_wrist") || a.anchor === `${options.onlyHand}_wrist`);
  c.advance({ timestampMs: song + 10 + age, clock: clock(song + age), input: input(sample, options), equipmentPoses: poses(sample) });
  return sample;
}
function hold(c) { for (const t of [100, 200, 300, 400, 500]) send(c, t); }
function descend(c, options = {}) { for (const [t, y] of [[600, 2], [700, 1.5], [800, 1], [900, .5], [1000, 0]]) send(c, t, y, options); }
const results = c => c.getJudgements().map(j => [j.eventId, j.result]);
const flowIdentity = { ...equipmentIdentity, value: "e".repeat(64) };

for (const [mode, rulesetId] of [["flow", "flow_colliders_v1"], ["boxing", "boxing_collider_v1"], ["boxing", "boxing_collider_vr_v1"]]) {
  test(`${mode}/${rulesetId} admits canonical knees and retains native on-time/late scoring exactly once`, () => {
    for (const offset of [0, 10]) {
      const c = createAeroGameplaySessionCoordinator({ sessionId: `native-knee-${rulesetId}-${offset}`, countdownStepMs: 1 });
      const config = configuration([action()]);
      config.selectedVariant = { ...config.selectedVariant, mode, rulesetId };
      c.configureContent(config);
      assert.equal(c.getSnapshot().session.state, "calibrating");
      c.advance({ timestampMs: 0, clock: clock(0, false), input: input(null) });
      assert.equal(c.requestStart(0).accepted, true);
      for (const t of [1, 2, 3]) c.advance({ timestampMs: t, clock: clock(0, false) });
      assert.equal(c.getSnapshot().session.state, "playing");
      const advance = (song, y) => {
        const sample = evidence(song, y);
        const equipment = poses(sample).map(pose => mode === "flow" ? { ...pose, mode: "flow", geometryIdentity: "aerobeat/saber_capsule_v1", configIdentity: flowIdentity } : pose);
        c.advance({ timestampMs: song + 10, clock: clock(song), input: input(sample), equipmentPoses: equipment });
      };
      for (const t of [100, 200, 300, 400, 500]) advance(t, 2);
      assert.equal(c.getSnapshot().kneeHandSequences[0].view.sequencePhase, "wait");
      for (const [t, y] of [[600, 2], [700, 1.5], [800, 1], [900, .5]]) advance(t, y);
      if (offset) advance(1000, .5);
      advance(1000 + offset, 0);
      assert.deepEqual(results(c), [["planner-stable-drop-left", "hit"]]);
      const judgement = c.getJudgements()[0], partition = c.getScorePartitions()[0];
      assert.equal(isGameplayJudgement(judgement), true);
      assert.equal(judgement.rulesetId, rulesetId);
      assert.equal(judgement.timingOffsetMs, offset);
      assert.equal(judgement.tier, mode === "flow" || offset === 0 ? "great" : "good");
      assert.equal(partition.score, mode === "flow" || offset === 0 ? 100 : 50);
      assert.equal(partition.hits, 1); assert.equal(partition.rulesetId, rulesetId);
      assert.equal(partition.equipmentConfigIdentity.value, (mode === "flow" ? flowIdentity : equipmentIdentity).value);
      assert.deepEqual(partition.modifierIds, ["knee_drop_upper_body_v1"]);
      assert.deepEqual(partition.scoreIdentityHash, hash("c"));
      assert.equal(c.getSnapshot().selectedVariant.mode, mode);
      assert.equal(c.getSnapshot().selectedVariant.rulesetId, rulesetId);
      advance(1020 + offset, 0); advance(1040 + offset, 0);
      assert.equal(c.getJudgements().length, 1); assert.deepEqual(c.getScorePartitions()[0], partition);
      c.destroy();
    }
  });
}

test("pause cancels in-flight sequence, resume cannot restore held progress", () => {
  const c = ready(); hold(c); c.pause(520);
  assert.equal(c.getSnapshot().kneeHandSequences[0].view.sequencePhase, "cancelled");
  assert.equal(c.resume(521).accepted, true);
  for (const wall of [522, 523, 524]) c.advance({ timestampMs: wall, clock: clock(500, false) });
  // Resume forgives misses until a hit. Isolate cancellation from that scoring grace.
  assert.equal(c.getSnapshot().warmup.armed, true);
  c.setJoinWarmup(false);
  descend(c); send(c, 1100, 0);
  assert.deepEqual(results(c), [["planner-stable-drop-left", "miss"]]);
});

test("new run, explicit seek, reconfigure and destroy do not leak helper state or scores", () => {
  const c = ready(); hold(c); descend(c);
  c.seekTo(0); assert.equal(c.getJudgements().length, 0);
  assert.deepEqual(c.getSnapshot().kneeHandSequences, [expectedInactiveKneeRow(action(), 0)]);
  assert.equal(c.getSnapshot().session.state, "playing");
  for (const t of [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]) {
    const s = evidence(t, t <= 600 ? 2 : 2 - (t - 600) / 200); s.measurementTimestampMs += 2000; for (const a of s.anchors) a.measurementTimestampMs = s.measurementTimestampMs;
    c.advance({ timestampMs: t + 2010, clock: clock(t), input: input(s), equipmentPoses: poses(s) });
  }
  assert.equal(c.getScorePartitions()[0].hits, 1);
  c.configureContent(configuration([action()]));
  assert.equal(c.getSnapshot().session.timelinePositionMs, 0); assert.equal(c.getJudgements().length, 0);
  c.destroy(); assert.deepEqual(c.getSnapshot().kneeHandSequences, []);
});

test("snapshot consumes same helper geometry and clock view, including presentation-only Test", () => {
  const { createKneeHandSequenceConfig, getKneeHandSequenceView, createKneeHandSequenceState } = gameplay;
  const e = action(); const c = ready([e]); hold(c); send(c, 600); send(c, 700, 1.5);
  const row = c.getSnapshot().kneeHandSequences[0];
  const cfg = createKneeHandSequenceConfig({ ...e.kneeHandSequence, hands: e.hands, phases: e.phases });
  assert.deepEqual(row.trails, cfg.trails); assert.equal(row.view.expectedProgress, .25);
  assert.equal(row.view.hands.left.actualProgress, .25); assert.deepEqual(row.view.hands.left.cuePosition, row.view.hands.left.actualPosition);
  assert.ok(Object.isFrozen(row.trails.left[0])); assert.ok(Object.isFrozen(row.view));
  assert.deepEqual(row.view.hands.left.cuePosition, getKneeHandSequenceView(cfg, createKneeHandSequenceState(), 700).hands.left.cuePosition);
  const v = createAeroGameplaySessionCoordinator(); v.configureContent(configuration([e]), { purpose: "visual_test" });
  v.requestStart(0, { schema: "aerobeat/gameplay_session_start", version: 1, purpose: "visual_test" });
  v.advance({ timestampMs: 100, clock: clock(100) });
  assert.equal(v.getSnapshot().kneeHandSequences.length, 1); assert.deepEqual(v.getJudgements(), []);
});

// Real ordinary-load body from validate-knee-timed-actions.js. Resolve the
// selected producer's existing fixture; do not introduce an alternate package.
test("real ordinary package load composes canonical Flow/Boxing and scores through the real GP exactly once", async () => {
  const { composeKneeTimedActions, createAeroContentRuntime, validateRuntimePackage } = content;
  const fixture = JSON.parse(await readFile(new URL("../fixtures/flow-colliders-3c9d-successor-v1.json", import.meta.resolve("@aerobeat/web-content")), "utf8"));
  const audioBytes = new TextEncoder().encode("knee-composer-source-fixture-audio");
  const audioHash = `sha256:${createHash("sha256").update(audioBytes).digest("hex")}`;
  fixture.package.song.audio = { filePath: "song.ogg", contentHash: audioHash };
  await validateRuntimePackage(fixture.package);
  const runtime = createAeroContentRuntime();
  try {
    await runtime.loadPackage({ package: fixture.package, assets: [{ path: "song.ogg", bytes: audioBytes, hash: audioHash }] });
    const flowSnapshot = runtime.getSnapshot();
    assert.equal(flowSnapshot.state, "ready");
    assert.equal(flowSnapshot.selectedVariant.mode, "flow");
    const boxingVariant = flowSnapshot.variants.find((variant) => variant.mode === "boxing");
    await runtime.selectVariant(boxingVariant.variantId);
    const snapshot = runtime.getSnapshot();
    const cue = { eventId: "drop-left", sourceCandidateId: "analysis-drop-1", actionType: "knee_drop_left", endpointSide: "left", placement: { kind: "calibrated_upper_reach", side: "left" }, hands: ["left", "right"], phases: { prepareStartMs: 700, holdStartMs: 1000, descentStartMs: 1200, contactMs: 1345, recoveryEndMs: 1600 } };
    assert.equal(typeof composeKneeTimedActions, "function", "selected web-content must export composeKneeTimedActions after genuine ordinary Flow load and Boxing selection");
    const compose = (actions = [cue], input = snapshot) => composeKneeTimedActions(input, actions);
    const result = await compose();
    assert.equal(await compose([], flowSnapshot), flowSnapshot, "empty cues preserve ordinary Flow exactly");
    const flowResult = await compose([cue], flowSnapshot);
    assert.equal(flowResult.selectedVariant.mode, "flow");
    assert.equal(flowResult.selectedVariant.rulesetId, "flow_colliders_v1");
    assert.equal(flowResult.packageId, flowSnapshot.packageId);
    assert.equal(flowResult.lineage, flowSnapshot.lineage);
    assert.equal(flowResult.selectedVariant.chartId, flowSnapshot.selectedVariant.chartId);
    assert.equal(flowResult.selectedVariant.mapHash, flowSnapshot.selectedVariant.mapHash);
    assert.equal(flowResult.selectedVariant.ranked, false);
    assert.equal(flowResult.selectedVariant.localOnly, true);
    assert.deepEqual(flowResult.selectedVariant.modifierIds, ["knee_drop_upper_body_v1"]);
    assert.notDeepEqual(flowResult.selectedVariant.scoreIdentityHash, flowSnapshot.selectedVariant.scoreIdentityHash);
    assert.equal(flowResult.resolvedEvents.length, flowSnapshot.resolvedEvents.length + 1);
    for (const event of flowSnapshot.resolvedEvents) {
      const retained = flowResult.resolvedEvents.find((entry) => entry.eventId === event.eventId);
      assert.equal(retained.authoredBeat, event.authoredBeat);
      assert.deepEqual({ ...retained, variantId: event.variantId }, event, "ordinary Flow event geometry/timing/lineage are unchanged");
    }
    assert.equal(result.selectedVariant.chartId, boxingVariant.chartId);
    assert.equal(result.selectedVariant.rulesetId, "boxing_collider_v1");
    assert.equal(result.resolvedEvents.length, snapshot.resolvedEvents.length + 1);
    assert.equal(result.resolvedEvents.find((event) => event.eventId === cue.eventId).type, "knee_drop_left");

    // Join the real donor package/compositor body above to the real coordinator
    // body below. Use its full hold/descent phases with the canonical factory's
    // actual trails, never a separate score calculation or a dummy coordinator.
    const scoringCue = { ...cue, eventId: "planner-stable-drop-left", phases: { ...phases } };
    for (const loaded of [flowSnapshot, snapshot]) {
      const composed = await composeKneeTimedActions(loaded, [scoringCue]);
      const canonical = composed.resolvedEvents.find(event => event.eventId === scoringCue.eventId);
      assert.ok(canonical, "canonical composition must retain the authored timed action");
      assert.deepEqual({ ...canonical.phases }, scoringCue.phases, "every authored phase key/value is unchanged, independent of the parser record prototype");
      const kneeHandSequence = createKneeHandSequenceRuntimeConfig(canonical, committedModel);
      assert.ok(kneeHandSequence, "genuine committed upper-body calibration must bind the loaded action");
      const bound = { ...composed, resolvedEvents: composed.resolvedEvents.map(event => event === canonical ? { ...event, kneeHandSequence } : event) };
      const c = createAeroGameplaySessionCoordinator({ sessionId: "ordinary-loaded-knee-score", countdownStepMs: 1 });
      try {
        c.configureContent({ packageId: bound.packageId, selectedVariant: bound.selectedVariant, resolvedEvents: bound.resolvedEvents });
        c.advance({ timestampMs: 0, clock: clock(0, false), input: input(null) });
        assert.equal(c.requestStart(0).accepted, true);
        for (const t of [1, 2, 3]) c.advance({ timestampMs: t, clock: clock(0, false) });
        assert.equal(c.getSnapshot().session.state, "playing");
        const mode = loaded.selectedVariant.mode;
        const identity = mode === "flow" ? flowIdentity : equipmentIdentity;
        const advance = (song, progress) => {
          // Reuse donor measured-evidence/equipment helpers; only wrist positions
          // change to the shared canonical trails. No hip/knee/ankle samples.
          const sample = evidence(song);
          for (const hand of canonical.hands) {
            const trail = kneeHandSequence.trails[hand];
            const x = trail[0].x + (trail.at(-1).x - trail[0].x) * progress;
            const y = trail[0].y + (trail.at(-1).y - trail[0].y) * progress;
            const wrist = sample.anchors.find(anchor => anchor.anchor === `${hand}_wrist`);
            wrist.rawX = wrist.x = (x + .5) / 4;
            wrist.rawY = wrist.y = (2.5 - y) / 3;
            const onGrid = wrist.x >= 0 && wrist.x <= 1 && wrist.y >= 0 && wrist.y <= 1;
            wrist.cell = onGrid ? Math.min(2, Math.floor(wrist.y * 3)) * 4 + Math.min(3, Math.floor(wrist.x * 4)) : null;
            wrist.subcell = onGrid ? Math.min(5, Math.floor(wrist.y * 6)) * 8 + Math.min(7, Math.floor(wrist.x * 8)) : null;
          }
          assert.equal(isGameplayEvidenceSnapshot(sample), true, "actual canonical wrist geometry satisfies the public evidence contract, including off-grid points");
          const equipmentPoses = poses(sample).map(pose => mode === "flow" ? { ...pose, mode: "flow", geometryIdentity: "aerobeat/saber_capsule_v1", configIdentity: identity } : pose);
          c.advance({ timestampMs: song + 10, clock: clock(song), input: input(sample), equipmentPoses });
        };
        for (const t of [100, 200, 300, 400, 500]) advance(t, 0);
        assert.equal(c.getSnapshot().kneeHandSequences.find(row => row.eventId === canonical.eventId).view.sequencePhase, "wait");
        advance(600, 0);
        for (const t of [700, 800, 900, 1000]) advance(t, (t - phases.descentStartMs) / (phases.contactMs - phases.descentStartMs));
        const kneeJudgements = () => c.getJudgements().filter(judgement => judgement.eventId === canonical.eventId);
        assert.equal(kneeJudgements().length, 1);
        assert.equal(kneeJudgements()[0].result, "hit");
        assert.equal(isGameplayJudgement(kneeJudgements()[0]), true);
        assert.equal(kneeJudgements()[0].timingOffsetMs, 0);
        assert.equal(kneeJudgements()[0].rulesetId, loaded.selectedVariant.rulesetId);
        const partition = c.getScorePartitions().find(partition => partition.scoreIdentityHash.value === composed.selectedVariant.scoreIdentityHash.value);
        assert.ok(partition, "normal GP scoring must use the actual composed identity");
        assert.ok(partition.hits >= 1);
        assert.ok(partition.score >= 100);
        assert.equal(partition.equipmentConfigIdentity.value, identity.value);
        assert.deepEqual(partition.modifierIds, composed.selectedVariant.modifierIds);
        const row = c.getSnapshot().kneeHandSequences.find(row => row.eventId === canonical.eventId);
        assert.deepEqual(row.trails, kneeHandSequence.trails, "renderer snapshot and scored path share the canonical trails");
        advance(1020, 1); advance(1040, 1);
        assert.equal(kneeJudgements().length, 1, "actual GP records the canonical action exactly once");
        assert.deepEqual(c.getScorePartitions().find(next => next.scoreIdentityHash.value === partition.scoreIdentityHash.value), partition);
      } finally { c.destroy(); }
    }
  } finally { runtime.destroy(); }
});

// Remaining production composition/future/adaptive bodies from the actual C19
// validate-scoring-clock-lifecycle.js extraction, bound to Root's real methods.
let adaptiveDeps;
function productionKneeMethods() {
  return new Function("composeKneeTimedActions", "transformMusicalKneeCues", "activeWorkoutHand", "createKneeHandSequenceRuntimeConfig", "createXrKneeHandSequenceRuntimeConfig", "gameplayRulesetIds", "isBoxingColliderRulesetId", "gameplayFlowColliderSettings", "gameplayBoxingColliderSettings", "createAdaptiveSongRun", "canonicalWorldUnitsPerMs", "defaultKneeStrikeTuning", "kneePhasesFor", `return ({
${method("preparedKneeForContent", "bindPreparedKneeContent")},
${method("bindPreparedKneeContent", "composeSelectedKneeContent")},
${method("composeSelectedKneeContent", "bindKneeRuntimeContent")},
${method("bindKneeRuntimeContent", "prepareFutureKneeContent")},
${method("prepareFutureKneeContent", "constructor")},
${method("authoredTransitionsForContent", "authoredSessionAt")},
${method("configureGameplayFromContent", "gameplayContentPurpose")},
${method("beginAdaptiveSong", "adaptiveFrame")}
})`)(content.composeKneeTimedActions, content.transformMusicalKneeCues, activeWorkoutHand, createKneeHandSequenceRuntimeConfig, createXrKneeHandSequenceRuntimeConfig, { flow: "flow_colliders_v1" }, isBoxingColliderRulesetId, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, (_plan, deps) => { adaptiveDeps = deps; return { sourceFixture: true }; }, .001, defaultKneeStrikeTuning, kneePhasesFor);
}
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
  const app = { ...productionClockMethods(), ...productionKneeMethods(), graph, isLifecycleIntentOwner: () => true, syncContentPlayback() {}, publish() {}, getSnapshot: () => coordinator.getSnapshot(), recoverFailedContentConfiguration(error) { throw error; }, desiredGameSetup: { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: true }, activeSessionSetup: { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: true }, sessionStartRequested: true, sessionInputKind: "camera", sessionGeneration: 1,
    gameplayContentPurpose: () => "play", extendSelectedScoringClock() {},
    activeGameplayConfiguration: configuration, preparedAuthoredTransitions: null,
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
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, [
    ...original.kneeHandSequences,
    expectedInactiveKneeRow(future, original.session.timelinePositionMs)
  ], "entire original cancelled state/geometry retained alongside the exact inactive incoming config");
  assert.equal(app.activeGameplayConfiguration.selectedVariant, composed.selectedVariant);
  assert.deepEqual(coordinator.getJudgements(), original.judgements);
});

test("normal production paused variant selection awaits composition before future GP configuration", async () => {
  const { app, coordinator } = futureApp(); coordinator.pause(520);
  const before = coordinator.getSnapshot();
  await app.performSelectVariant("next", [], { graph: app.graph });
  assert.equal(coordinator.getSnapshot().session.rulesetId, "boxing_collider_vr_v1");
  const future = app.activeGameplayConfiguration.resolvedEvents.find(event => event.eventId === "future-drop");
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, [
    ...before.kneeHandSequences,
    expectedInactiveKneeRow(future, before.session.timelinePositionMs)
  ], "normal selection preserves every retained row and exposes the exact fresh future row");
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
  content.swapSiblingChart = async difficulty => select(rawVariant(difficulty));
  app.preparedKneeContent.base.song = { timing: { anchorMs: 0, tempoSegments: [{ bpm: 120 }] } };
  app.beginAdaptiveSong(app.graph, { difficulty: { mode: "adaptive" }, start: { difficultyId: "old" } }, new Map(), 1);
  const deps = adaptiveDeps;
  await deps.content.swapSiblingChart("next", { switchAtMs: 1500, spawnLeadMs: 100 });
  const after = deps.content.getSnapshot();
  assert(after.selectedVariant.modifierIds.includes("knee_drop_upper_body_v1"));
  assert.equal(after.resolvedEvents.find(event => event.eventId === "held-drop"), oldPrepared.bound.resolvedEvents[0]);
  assert(after.resolvedEvents.find(event => event.eventId === "future-drop").kneeHandSequence);
  deps.gameplay.applyLiveChartSwap({ packageId: "song", selectedVariant: after.selectedVariant, resolvedEvents: after.resolvedEvents, switchAtMs: 1500, spawnLeadMs: 100 });
  assert.deepEqual(coordinator.getSnapshot().kneeHandSequences, [
    ...before.kneeHandSequences,
    expectedInactiveKneeRow(after.resolvedEvents.find(event => event.eventId === "future-drop"), before.session.timelinePositionMs)
  ], "live handoff retains the full begun reducer view and exposes only the exact fresh suffix config");
  assert.equal(coordinator.getSnapshot().session.state, "playing");
  assert.equal(app.activeGameplayConfiguration.selectedVariant, after.selectedVariant);
});

test("production renderer preserves authored contact and separate prepare-start Ghost display", () => {
  const begin = source.indexOf("    const kneeLook = ");
  const end = source.indexOf("    return {", begin);
  assert.ok(begin > 0 && end > begin, "actual rendererFrame knee projection found");
  const project = new Function("gameplay", "document", "defaultKneeStrikeTuning", "kneeSpawnTiming", "canonicalWorldUnitsPerMs", "spawnDistanceWorldUnits", "skyMode", `${source.slice(begin, end)}return {kneeEnabled,kneeHandSequences};`);
  const trails = { right: [{ x: 2, y: 2 }, { x: 2, y: 0 }] };
  const song = [defaultKneeStrikeTuning, kneeSpawnTiming, .006, 9, "prelude"], host = { menuOpen: false, testPresentationConfig: { skyPreludeDurationMs: 1000 } };
  const native = { eventId: "future-right", endpointSide: "right", phases: { prepareStartMs: 4000, holdStartMs: 5000, descentStartMs: 5500, contactMs: 6000, recoveryEndMs: 7000 }, trails, view: { active: false, cuePhase: "inactive", expectedProgress: 0, hands: { right: { actualPosition: null } } } };
  const frame = project.call(host, { kneeHandSequences: [native] }, { hidden: false }, ...song);
  assert.equal(frame.kneeEnabled, true, "future inactive row reaches the normal renderer spawn gate");
  assert.deepEqual(frame.kneeHandSequences, [{ eventId: native.eventId, beatCenterMs: 6000, endpointSide: "right", phases: native.phases, normalSpawnMs: 4500, skyPreludeStartMs: 3500, ghostStartMs: 4000, trails, view: native.view }]);
  assert.equal(frame.kneeHandSequences[0].trails, native.trails);
  assert.equal(frame.kneeHandSequences[0].view, native.view);
  native.view.expectedProgress = .9;
  const progressed = project.call(host, { kneeHandSequences: [native] }, { hidden: false }, ...song).kneeHandSequences[0];
  assert.equal(progressed.beatCenterMs, 6000);
  assert.equal(progressed.ghostStartMs, 4000, "Ghost display uses authored prepare start, never live progress or contact time");
  assert.deepEqual(project.call({ ...host, menuOpen: true }, { kneeHandSequences: [native] }, { hidden: false }, ...song).kneeHandSequences, []);
  assert.deepEqual(project.call(host, { kneeHandSequences: [native] }, { hidden: true }, ...song).kneeHandSequences, []);
});

test("production adaptive rollback preserves the exact owned stream after a native knee cut refusal", async () => {
  const { app, coordinator, content, select } = futureApp();
  content.swapSiblingChart = async difficulty => select(rawVariant(difficulty));
  app.preparedKneeContent.base.song = { timing: { anchorMs: 0, tempoSegments: [{ bpm: 120 }] } };
  app.beginAdaptiveSong(app.graph, { difficulty: { mode: "adaptive" }, start: { difficultyId: "old" } }, new Map(), 1);
  const deps = adaptiveDeps, before = coordinator.getSnapshot(), previous = app.preparedKneeContent.bound;
  await deps.content.swapSiblingChart("next", { switchAtMs: 700, spawnLeadMs: 100 });
  const after = deps.content.getSnapshot();
  assert.throws(() => deps.gameplay.applyLiveChartSwap({ packageId: "song", selectedVariant: after.selectedVariant, resolvedEvents: after.resolvedEvents, switchAtMs: 700, spawnLeadMs: 100 }), error => error.code === "live_chart_swap_events_in_flight");
  await deps.content.swapSiblingChart("old", { switchAtMs: 700, spawnLeadMs: 100 });
  assert.equal(app.preparedKneeContent.bound, previous);
  assert.equal(coordinator.getSnapshot(), before);
});

test("live retiming keeps a strike's old timing when its new ring arrival is already past", async () => {
  const { app, coordinator, select } = futureApp(); coordinator.pause(520);
  app.libraryView = { packages: [{ packageId: "song", difficulty: "Hard" }] };
  select(rawVariant("old"));
  const first = (await app.prepareFutureKneeContent()).resolvedEvents.find(event => event.eventId === "future-drop");
  const now = coordinator.getSnapshot().session.timelinePositionMs;
  assert.ok(first.phases.holdStartMs > now, "the strike's rings are still ahead before retiming");
  const retime = (prepMs, ringLeadMs) => { app.kneeStrikeTuning = { ...defaultKneeStrikeTuning, timing: { ...defaultKneeStrikeTuning.timing, Hard: { prepMs, ringLeadMs } } }; return app.prepareFutureKneeContent(); };
  // Rings 2600 ms before the 3000 ms hit would arrive at 400 ms, already past: keep the old timing.
  const late = (await retime(2700, 2600)).resolvedEvents.find(event => event.eventId === "future-drop");
  assert.equal(late, first);
  // Rings 1000 ms before the hit are still ahead: the new values apply.
  const fresh = (await retime(1500, 1000)).resolvedEvents.find(event => event.eventId === "future-drop");
  assert.deepEqual({ ...fresh.phases }, { ...first.phases, prepareStartMs: 1500, holdStartMs: 2000 });
});
