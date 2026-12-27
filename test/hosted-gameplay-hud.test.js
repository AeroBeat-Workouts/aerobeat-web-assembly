// @ts-check
import { webcamFlowSaberGripSlide } from "../src/gameplay-equipment-records.js";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { AeroPlayCanvasRenderer, defaultRendererTuning } from "@aerobeat/web-renderer";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { createRecordedTestPlayback, prepareRecordedTest } from "../src/recorded-test-source.js";
import { createFrameSplineEquipmentProjector } from "../src/spline-equipment-projection.js";
import { difficultyLevels } from "../src/athlete-adaptive.js";
import { projectHostedGameplayFeedback } from "../src/gameplay-frame-effects.js";
import { guidanceBeatPhase } from "../src/session-render-projection.js";
import { songActivity } from "../src/activity-calories.js";
import { hostedSongStats } from "../src/integration/workout-result.js";
import { authoredTransitionStateAt, createAuthoredTransitionTimeline } from "../src/authored-transition-timeline.js";
import { createXrContentWorkGate } from "../src/xr-content-work-gate.js";

// Exercise the actual native class methods, without loading its browser custom element.
const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
function method(name) {
  const start = Math.max(source.indexOf(`  ${name}(`), source.indexOf(`  async ${name}(`));
  assert.ok(start >= 0, `native method ${name} exists`);
  const lineEnd = source.indexOf("\n", start);
  const end = source.slice(start, lineEnd).trimEnd().endsWith("}") ? lineEnd : source.indexOf("\n  }\n", start) + 5;
  assert.ok(end > start);
  return source.slice(start, end);
}
const packageTargetStart = source.indexOf("function libraryPackageTarget(");
const packageTargetEnd = source.indexOf("\nfunction activateLibraryCollection", packageTargetStart);
const abortableStart = source.indexOf("function abortablePreparation("), abortableEnd = source.indexOf("\n}", abortableStart) + 2;
const multiplierStart = source.indexOf("function comboMultiplierLabel(");
const multiplierSource = source.slice(multiplierStart, source.indexOf("\n", multiplierStart));
const Native = vm.runInNewContext(`${multiplierSource}\n${source.slice(packageTargetStart, packageTargetEnd)}\n${source.slice(abortableStart, abortableEnd)}\nclass Native {
${["getHostedGameplayHudSnapshot", "setHostedXrHudVisible", "releaseHostedVr", "playInHosted", "playInHostedVr", "endHostedPlay", "authoredTransitionsForContent", "syncAuthoredTransitionPresentation", "syncXrHud", "holdContentForXrEntry", "releaseMemorySongFamily", "cancelBodyTracking", "teardown", "isCurrent"].map(method).join("\n")}
}; Native`, {
  projectHostedGameplayFeedback, authoredTransitionStateAt, difficultyLevels, AbortSignal, DOMException,
  guidanceBeatPhase, songActivity, hostedSongStats,
  boundedString: (value, fallback) => typeof value === "string" ? value : fallback
});
const plain = (value) => structuredClone(value);

function timeline(kind = "boxing") {
  const mode = kind === "flow" || kind === "boxing";
  const heading = kind === "left" || kind === "right";
  return createAuthoredTransitionTimeline({
    schema: "aerobeat.musical-variants", schemaVersion: 4, plannerVersion: "4.0.0", durationMs: 120000,
    plans: mode ? [{ variant: "mixed", initialState: { mode: kind === "flow" ? "boxing" : "flow" },
      transitions: [{ id: "mode", cueTimeMs: 1500, cutTimeMs: 2500, state: { mode: kind } }] }]
      : heading ? [{ variant: "ninety", initialState: { clockPosition: 12, headingDegrees: 0 },
        transitions: [{ id: "turn", cueTimeMs: 1500, cutTimeMs: 2500,
          state: kind === "left" ? { clockPosition: 11, headingDegrees: 330 } : { clockPosition: 1, headingDegrees: 30 } }] }] : [],
    ...(kind === "stance" ? { stanceActions: [{ id: "stance", actionType: "stance_switch", targetStance: "right-front", startTimeMs: 1500, endTimeMs: 2500 }] } : {})
  }, { mode: mode ? "mixed" : null, direction: heading ? "ninety" : null });
}
function judgement(overrides = {}) {
  return { sessionPurpose: "play", shadow: false, result: "hit", tier: "great", committedTimelinePositionMs: 1900,
    evidenceTimestampMs: 900000, ...overrides };
}
function fixture({ xr = false } = {}) {
  const calls = { gameplay: 0, content: 0, audio: 0 }, attributes = new Set(), hud = [], signs = [];
  let signHides = 0;
  const nativeSign = { destroyed: false, transitionSign: { hide() { signHides++; } }, describe: () => null, prepareTransitionSign() {} };
  const variant = { variantId: "current", chartId: "chart-current", rulesetId: "flow", recipeId: null, modifierIds: [],
    mapHash: { value: "map" }, scoreIdentityHash: { value: "score" } };
  const profile = { profileId: "scoring", profileVersion: "1", contentHash: "profile", class: "live_scoring", regenerationRequired: false };
  const settings = { hitPoints: 100, missPenalty: 0, comboBonusPerHit: 0 };
  const partition = { ...variant, profileId: profile.profileId, profileVersion: profile.profileVersion,
    profileHash: profile.contentHash, profileClass: profile.class, regenerationRequired: profile.regenerationRequired,
    scoringSettings: settings, score: 456, combo: 7 };
  const snapshot = { session: { purpose: "play", state: "playing", packageId: "current-package", timelinePositionMs: 2000 },
    selectedVariant: variant, profileIdentity: profile, scoringSettings: settings, scorePartitions: [partition], judgements: [judgement()] };
  const content = { state: "ready", packageId: "current-package", generation: 4, song: { durationSec: 90 } };
  let clock = { durationSeconds: 120, positionSeconds: 111 };
  const graph = {
    gameplay: { getSnapshot() { calls.gameplay++; return snapshot; } },
    content: { getSnapshot() { calls.content++; return content; } },
    audio: { getClockSnapshot() { calls.audio++; return clock; } },
    renderer: { setXrHud(value) { hud.push(value); },
      setTransitionCueTimeline(cues, options) {
        signs.push({ cues, options });
        // Exercise the actual public renderer setter; clone only the VM fixture records across realms.
        AeroPlayCanvasRenderer.prototype.setTransitionCueTimeline.call(nativeSign, plain(cues), plain(options));
      },
      getSnapshot() { throw new Error("renderer diagnostics are not a HUD source"); },
      describe() { throw new Error("renderer diagnostics are not a HUD source"); } }
  };
  const game = new Native();
  game.rootXrGate = createXrContentWorkGate(); // Native fixture omits the real constructor.
  Object.assign(game, {
    graph, lifecycle: "connected", connectedGeneration: 1, sessionGeneration: 8, sessionStartRequested: true,
    hostedVr: xr ? {} : null, hostedFlat: xr ? null : {}, hostedPlayEnding: false, hostedXrHudVisible: true,
    xrPresentation: xr ? {} : null, xrHudKey: "", sessionInputKind: "xr", xrLoadingLabel: null,
    libraryView: { collections: [{ collectionId: "song", difficulties: [{ packageId: "current-package", difficultyId: "Normal" }] }] },
    adaptiveRun: { sessionGeneration: 8, servedDifficulty: "Hard", snapshot() { throw new Error("do not copy adaptive logs per frame"); } },
    athleteDifficulty: { mode: "fixed", level: "ExpertPlus" },
    getSnapshot() { throw new Error("do not build the full root snapshot per frame"); },
    rendererFrame() { throw new Error("do not rebuild a gameplay frame to read the HUD"); },
    hostedCountdownFeedback: () => null, syncVrButton() {},
    toggleAttribute(name, active) { if (active) attributes.add(name); else attributes.delete(name); },
    removeAttribute(name) { attributes.delete(name); }
  });
  game.preparedAuthoredTransitions = { graph, packageId: content.packageId, generation: content.generation, timeline: timeline() };
  return { game, graph, snapshot, content, partition, calls, attributes, hud, signs, nativeSign, signHides: () => signHides, clock(value) { clock = value; } };
}

test("native multiplier uses the production formatter on the unique current score partition, never combo-count text", () => {
  const f = fixture();
  for (const [combo, multiplier] of [[0, "x1"], [1, "x1"], [2, "x2"], [3, "x2"], [4, "x4"], [7, "x4"], [8, "x8"], [17, "x8"]]) {
    f.partition.combo = combo;
    const hud = f.game.getHostedGameplayHudSnapshot();
    assert.equal(hud.combo, combo); assert.equal(hud.multiplier, multiplier);
  }
  for (const combo of [undefined, null, "8", NaN, Infinity]) {
    f.partition.combo = combo;
    assert.equal(f.game.getHostedGameplayHudSnapshot().multiplier, null);
  }
  for (const partitions of [[{ ...f.partition, combo: 8, chartId: "other" }],
    [{ ...f.partition, combo: 8 }, { ...f.partition, combo: 2, equipmentConfigIdentity: { value: "ambiguous" } }]]) {
    f.snapshot.scorePartitions = partitions;
    const hud = f.game.getHostedGameplayHudSnapshot();
    assert.equal(hud.score, null); assert.equal(hud.combo, null); assert.equal(hud.multiplier, null);
  }
});

for (const xr of [false, true]) test(`hosted ${xr ? "VR" : "2D"} HUD reads actual lightweight native sources`, () => {
  const f = fixture({ xr });
  assert.deepEqual(plain(f.game.getHostedGameplayHudSnapshot()), {
    score: 456, combo: 7, multiplier: "x4", sign: { kind: "boxing", label: "BOXING", direction: null }, level: 3,
    positionSec: 2, beatPhase: null, durationSec: 120, feedback: { label: "Great", ageSec: 0.1 }, pauseHoldProgress: 0
  });
  assert.equal(f.calls.gameplay, 1);
  assert.equal(f.calls.audio, 1);
  assert.ok(f.calls.content <= 2, "cached content reads only, no model/projection work");
  assert.ok(Object.isFrozen(f.game.getHostedGameplayHudSnapshot()));
});

for (const xr of [false, true]) test(`hosted ${xr ? 'VR' : 'desktop'} starts and restarts at zero before the first judgement`, () => {
  const f = fixture({ xr });
  for (const partitions of [[], [f.partition], []]) {
    f.snapshot.scorePartitions = partitions;
    const { score, combo, multiplier } = f.game.getHostedGameplayHudSnapshot();
    assert.deepEqual([score, combo, multiplier], partitions.length ? [456, 7, 'x4'] : [0, 0, 'x1']);
  }
});

for (const xr of [false, true]) test(`hosted ${xr ? 'VR' : 'webcam'} Mixed HUD keeps song points across repeated cuts`, () => {
  const f = fixture({ xr });
  f.game.sessionInputKind = xr ? 'xr' : 'camera';
  f.game.preparedAuthoredTransitions.modePlan = { variant: 'mixed' };
  const flow = f.snapshot.selectedVariant;
  const boxing = { ...flow, variantId: 'boxing', chartId: 'boxing-chart', rulesetId: 'boxing' };
  const punches = { ...f.partition, ...boxing, score: 0 };
  const check = (variant, points) => {
    f.snapshot.selectedVariant = variant;
    const { score, combo, multiplier } = f.game.getHostedGameplayHudSnapshot();
    assert.deepEqual([score, combo, multiplier], [points, 7, 'x4']);
  };
  check(flow, 456);
  f.snapshot.scorePartitions.push(punches);
  check(boxing, 456);
  punches.score = 100;
  check(boxing, 556);
  check(flow, 556);
  f.partition.score += 200;
  check(boxing, 756);
  f.game.sessionGeneration++;
  f.snapshot.scorePartitions = [];
  assert.equal(f.game.getHostedGameplayHudSnapshot().score, 0);
});

test("no ambiguous native partition aggregate", () => {
  const f = fixture();
  f.snapshot.scorePartitions = [{ ...f.partition, variantId: "previous", chartId: "previous", score: 999 }, f.partition];
  assert.equal(f.game.getHostedGameplayHudSnapshot().score, 456, "not first insertion after a non-live content replacement");
  f.snapshot.scorePartitions.push({ ...f.partition, equipmentConfigIdentity: { value: "other" }, score: 777 });
  assert.equal(f.game.getHostedGameplayHudSnapshot().score, null, "no public current selector for ambiguous equipment identities");
  assert.equal(f.game.getHostedGameplayHudSnapshot().combo, null);
});

test("current variant/profile/scoring identity, never a retained partition", () => {
  for (const mutate of [
    (f) => { f.snapshot.selectedVariant = { ...f.snapshot.selectedVariant, mapHash: { value: "new" } }; },
    (f) => { f.snapshot.selectedVariant = { ...f.snapshot.selectedVariant, scoreIdentityHash: { value: "new" } }; },
    (f) => { f.snapshot.selectedVariant = { ...f.snapshot.selectedVariant, modifierIds: ["new"] }; },
    (f) => { f.snapshot.profileIdentity = { ...f.snapshot.profileIdentity, contentHash: "new" }; },
    (f) => { f.snapshot.scoringSettings = { ...f.snapshot.scoringSettings, hitPoints: 200 }; }
  ]) {
    const f = fixture(); mutate(f);
    assert.equal(f.game.getHostedGameplayHudSnapshot().score, null);
  }
  const f = fixture(); f.partition.score = 0; f.partition.combo = 0;
  assert.equal(f.game.getHostedGameplayHudSnapshot().score, 0, "actual native zero is preserved");
  assert.equal(f.game.getHostedGameplayHudSnapshot().combo, 0);
  f.partition.score = NaN; f.partition.combo = "7";
  assert.equal(f.game.getHostedGameplayHudSnapshot().score, null);
  assert.equal(f.game.getHostedGameplayHudSnapshot().combo, null);
});

test("real served difficulty uses existing host 1..5 convention, not next desired setting or old run", () => {
  const f = fixture();
  for (const [difficulty, expected] of [["Easy", 1], ["Normal", 2], ["Hard", 3], ["Expert", 4], ["ExpertPlus", 5]]) {
    f.game.adaptiveRun.servedDifficulty = difficulty;
    assert.equal(f.game.getHostedGameplayHudSnapshot().level, expected);
  }
  f.game.adaptiveRun.sessionGeneration--;
  assert.equal(f.game.getHostedGameplayHudSnapshot().level, 2, "fallback is the committed session package's actual library difficulty");
  f.game.libraryView.collections = [{ collectionId: "next", difficulties: [{ packageId: "next-package", difficultyId: "ExpertPlus" }] }];
  f.game.adaptiveLastRun = { servedDifficulty: "ExpertPlus" };
  assert.equal(f.game.getHostedGameplayHudSnapshot().level, null);
});

test("genuine authored signs and boundaries, not inferred current mode or note direction", () => {
  const f = fixture();
  for (const [kind, label, direction] of [["flow", "FLOW", null], ["boxing", "BOXING", null], ["left", "TURN LEFT", "left"], ["right", "TURN RIGHT", "right"], ["stance", "SWITCH STANCE", null]]) {
    f.game.preparedAuthoredTransitions.timeline = timeline(kind);
    assert.deepEqual(plain(f.game.getHostedGameplayHudSnapshot().sign), { kind, label, direction });
    f.snapshot.session.timelinePositionMs = 1499; assert.equal(f.game.getHostedGameplayHudSnapshot().sign, null);
    f.snapshot.session.timelinePositionMs = 1500; assert.equal(f.game.getHostedGameplayHudSnapshot().sign.kind, kind);
    f.snapshot.session.timelinePositionMs = 2500; assert.equal(f.game.getHostedGameplayHudSnapshot().sign, null);
    f.snapshot.session.timelinePositionMs = 2000;
  }
  for (const stale of ["graph", "generation", "packageId"]) {
    const g = fixture(); g.game.preparedAuthoredTransitions[stale] = "stale";
    assert.equal(g.game.getHostedGameplayHudSnapshot().sign, null);
  }
  f.game.preparedAuthoredTransitions = null;
  assert.equal(f.game.getHostedGameplayHudSnapshot().sign, null);
});

test("song position and feedback share native replay time, never audio interpolation or measurement/wall time", () => {
  const f = fixture(); f.game.recordedTestPlayback = {};
  f.snapshot.session.timelinePositionMs = 1500;
  f.snapshot.judgements = [judgement({ committedTimelinePositionMs: 1450, evidenceTimestampMs: 987654321 })];
  assert.equal(f.game.getHostedGameplayHudSnapshot().positionSec, 1.5);
  assert.deepEqual(plain(f.game.getHostedGameplayHudSnapshot().feedback), { label: "Great", ageSec: 0.05 });
  f.snapshot.session.timelinePositionMs = 1600;
  assert.equal(f.game.getHostedGameplayHudSnapshot().feedback.ageSec, 0.15, "repeated reads never restamp the event");
  f.snapshot.session.timelinePositionMs = 1400;
  assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null, "a future replay commit is not clamped to fresh age zero");
  f.snapshot.judgements = []; // The native coordinator clears its ledger on seek/reset.
  f.snapshot.session.timelinePositionMs = 1500;
  assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null);
});

test("genuine latest Play feedback keeps its real age beyond legacy350ms; presenter owns expiry", () => {
  const f = fixture();
  for (const [tier, label] of [["great", "Great"], ["good", "Good"], ["almost", "Almost"], ["miss", "Miss"]]) {
    f.snapshot.judgements = [judgement({ tier, result: tier === "miss" || tier === "almost" ? "miss" : "hit" })];
    assert.equal(f.game.getHostedGameplayHudSnapshot().feedback.label, label);
  }
  assert.equal(defaultRendererTuning.feedbackDurationMs, 350, "legacy world hint/glow lifetime is unchanged");
  const actual = f.snapshot.judgements[0];
  for (const ageMs of [349, 350, 351, 800, 919, 920, 3000]) {
    f.snapshot.session.timelinePositionMs = actual.committedTimelinePositionMs + ageMs;
    assert.deepEqual(plain(f.game.getHostedGameplayHudSnapshot().feedback), { label: "Miss", ageSec: ageMs / 1000 },
      "latest evidenced age survives the V2 pop/hold/fade window; it is never restamped, even after presenter expiry");
    assert.equal(f.snapshot.judgements[0], actual, "no new judgement, source replacement or retained feedback cache");
  }
  f.snapshot.session.timelinePositionMs = 2000;
  for (const invalid of [{ tier: undefined }, { tier: "ignored", result: "ignored" }, { shadow: true }, { sessionPurpose: "visual_test" },
    { committedTimelinePositionMs: null }, { committedTimelinePositionMs: undefined }, { committedTimelinePositionMs: "1900" },
    { committedTimelinePositionMs: NaN }, { committedTimelinePositionMs: Infinity }, { committedTimelinePositionMs: -1 }, { committedTimelinePositionMs: 2001 }]) {
    f.snapshot.judgements = [judgement(), judgement(invalid)];
    assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null, "do not resurrect an older effect when the latest event is unavailable/ignored");
  }
});

test("unavailable song clocks/duration stay unavailable, not fake zero", () => {
  const f = fixture();
  for (const time of [null, undefined, "2000", NaN, Infinity, -1]) {
    f.snapshot.session.timelinePositionMs = time;
    const hud = f.game.getHostedGameplayHudSnapshot();
    assert.equal(hud.positionSec, null); assert.equal(hud.sign, null); assert.equal(hud.feedback, null);
  }
  f.clock(null);
  assert.equal(f.game.getHostedGameplayHudSnapshot().durationSec, 90, "actual current content metadata fallback");
  f.content.packageId = "next-package";
  assert.equal(f.game.getHostedGameplayHudSnapshot().durationSec, null, "next selection cannot replace active duration");
  f.clock({ durationSeconds: 0 });
  assert.equal(f.game.getHostedGameplayHudSnapshot().durationSec, null, "unloaded audio's initial zero is not a song duration");
});

test("no HUD/feedback leaks before admission, after stop, or across disconnected/ended ownership", () => {
  for (const mutate of [
    (f) => { f.game.graph = null; }, (f) => { f.game.hostedFlat = null; }, (f) => { f.game.hostedFlat.preparing = true; },
    (f) => { f.game.hostedPlayEnding = true; }, (f) => { f.game.sessionStartRequested = false; }, (f) => { f.game.lifecycle = "disconnected"; },
    (f) => { f.snapshot.session.state = "idle"; }, (f) => { f.snapshot.session.state = "stopped"; }, (f) => { f.snapshot.session.state = "completed"; },
    (f) => { f.snapshot.session.purpose = "visual_test"; }
  ]) { const f = fixture(); mutate(f); assert.equal(f.game.getHostedGameplayHudSnapshot(), null); }
  const f = fixture();
  for (const state of ["countdown", "paused_manual", "paused_tracking"]) {
    f.snapshot.session.state = state;
    assert.equal(f.game.getHostedGameplayHudSnapshot().score, 456);
    assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null, "paused feedback cannot freeze indefinitely");
  }
  f.snapshot.session.state = "playing"; f.snapshot.judgements = []; f.snapshot.scorePartitions = []; f.game.sessionGeneration++;
  assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null, "no retained event after same-package new song/reset");
  assert.equal(f.game.getHostedGameplayHudSnapshot().score, 0);
});

for (const xr of [false, true]) test(`existing hosted visibility controls only native HUD in ${xr ? "VR" : "2D"}`, () => {
  const f = fixture({ xr });
  f.game.setHostedXrHudVisible(false);
  assert.equal(f.attributes.has("data-hosted-native-hud-hidden"), true);
  if (xr) assert.equal(f.hud.at(-1), null);
  const writes = f.hud.length;
  f.game.setHostedXrHudVisible(false);
  assert.equal(f.hud.length, writes, "idempotent native XR writes");
  f.game.setHostedXrHudVisible(true);
  assert.equal(f.attributes.has("data-hosted-native-hud-hidden"), false);
  if (xr) assert.ok(f.hud.at(-1).lines[0].startsWith("Score"));
  f.game.setHostedXrHudVisible(false); f.game.releaseHostedVr();
  assert.equal(f.attributes.has("data-hosted-native-hud-hidden"), false);
  assert.equal(f.game.hostedXrHudVisible, true);
  assert.equal(f.game.getHostedGameplayHudSnapshot(), null);
});

test("non-hosted presentation is unaffected and teardown restores native DOM HUD and releases content", async () => {
  const f = fixture({ xr: true }); f.game.hostedVr = null;
  const release = f.game.holdContentForXrEntry(); let contentRan = false;
  const waiting = f.game.rootXrGate.wait().then(() => { contentRan = true; });
  await Promise.resolve(); assert.equal(contentRan, false, "actual Root entry method holds its instance's content checkpoint");
  f.game.setHostedXrHudVisible(false); f.game.syncXrHud(f.graph);
  assert.equal(f.attributes.has("data-hosted-native-hud-hidden"), false);
  assert.ok(f.hud.at(-1).lines[0].startsWith("Score"));
  f.game.hostedFlat = {}; f.game.setHostedXrHudVisible(false);
  assert.equal(f.attributes.has("data-hosted-native-hud-hidden"), true, "same flag still gates a subsequently mounted hosted HUD");
  f.game.lifecycle = "disconnected"; f.game.teardown("destroyed");
  await waiting; assert.equal(contentRan, true); release();
  assert.equal(f.attributes.has("data-hosted-native-hud-hidden"), false);
  assert.equal(f.game.hostedXrHudVisible, true);
});

// Public-SDK fixture, same synthetic numeric input contract as its existing live-swap regression.
// There is no replacement score/combo model: every assertion reads the real coordinator.
function nativeFlowRun() {
  const hash = (c) => ({ schema: "aerobeat/content_hash", version: 1, algorithm: "sha256", value: c.repeat(64) });
  const variant = (id, c) => ({ variantId: id, chartId: id, mode: "flow", rulesetId: "flow_colliders_v1", recipeId: null,
    modifierIds: [], ranked: false, localOnly: true, mapHash: hash(c), scoreIdentityHash: hash(c), provenance: { kind: "authored" } });
  const easy = variant("chart-easy", "c"), hard = variant("chart-hard", "d");
  const note = (owner, t) => ({ schema: "aerobeat/resolved_content_event", version: 3, eventId: `${owner.chartId}-${t}`,
    variantId: owner.variantId, chartId: owner.chartId, centerTimestampMs: t, sourceEventIds: [`source-${t}`], type: "note", hand: "left", placement: 5 });
  const profileIdentity = { schema: "aerobeat/prototype_tuning_identity", version: 1, profileId: "profile", profileVersion: "1",
    contentHash: "a".repeat(64), class: "between_run_ruleset", regenerationRequired: false };
  const coordinator = createAeroGameplaySessionCoordinator({ sessionId: "hosted-hud-live-swap", countdownStepMs: 1 });
  const clock = (ms, playing) => ({ contextTimeSeconds: ms / 1000, positionSeconds: ms / 1000, playing });
  const input = (latestEvidence) => ({ sourceIdentity: "camera-a", calibration: { calibrationId: "cal-1", readiness: "countdown" },
    tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence, straightQualifications: [] });
  const easyEvents = [1000, 2000, 3000, 4000, 5000, 6000].map((t) => note(easy, t));
  coordinator.configureContent({ packageId: "pkg-easy", selectedVariant: easy, resolvedEvents: easyEvents, profileIdentity });
  coordinator.advance({ timestampMs: 0, clock: clock(0, false), input: input(null) });
  assert.equal(coordinator.requestStart(0).accepted, true);
  for (const timestampMs of [1, 2, 3]) coordinator.advance({ timestampMs, clock: clock(0, false) });
  const identity = { schema: "aerobeat/equipment_config_identity", version: 1, algorithm: "sha256", value: "b".repeat(64) };
  function advance(from, to, centers) {
    for (let t = from; t <= to; t += 16) {
      const center = centers.find((value) => Math.abs(t - value) <= 120);
      const leftX = center === undefined ? 3 : 3 - 2 * Math.min(1, (t - (center - 120)) / 120);
      const anchor = (name, x, y) => ({ schema: "aerobeat/body_grid_anchor_snapshot", version: 1, anchor: name, calibrationId: "cal-1",
        measurementTimestampMs: t, valid: true, confidence: 1, rawX: .5, rawY: .5, x: (x + .5) / 4, y: (2.5 - y) / 3, cell: 5, subcell: 20 });
      const anchors = [anchor("nose", 3, 2), anchor("left_shoulder", 0, 0), anchor("right_shoulder", 3, 0),
        anchor("left_elbow", 0, 0), anchor("right_elbow", 3, 0), anchor("left_wrist", leftX, 1), anchor("right_wrist", 3, 1)];
      const evidence = { schema: "aerobeat/gameplay_evidence_snapshot", version: 1, calibrationId: "cal-1", measuredSourceFrameId: `f-${t}`,
        measurementTimestampMs: t, provenance: "measured", activeBoxingActions: [], anchors, entries: [] };
      const poses = ["left_wrist", "right_wrist"].map((role) => { const wrist = anchors.find((a) => a.anchor === role);
        return { role, mode: "flow", anchor: { x: wrist.x * 4 - .5, y: 2.5 - wrist.y * 3, z: 0 }, scale: 1,
          orientation: { x: 0, y: 0, z: 0, w: 1 }, geometryIdentity: "aerobeat/saber_capsule_v1", configIdentity: identity }; });
      coordinator.advance({ timestampMs: t, clock: clock(t, true), input: input(evidence), equipmentPoses: poses });
    }
  }
  return { coordinator, easy, hard, easyEvents, note, advance };
}

test("actual SDK's retained last commit supplies genuine ~800ms age without changing native feedback lifetime", () => {
  const f = fixture(), native = nativeFlowRun();
  try {
    native.advance(4, 2800, native.easyEvents.map((event) => event.centerTimestampMs));
    f.graph.gameplay = native.coordinator; f.game.adaptiveRun = null; f.game.preparedAuthoredTransitions = null;
    const snapshot = native.coordinator.getSnapshot(), actual = snapshot.judgements.at(-1);
    const expectedAge = (snapshot.session.timelinePositionMs - actual.committedTimelinePositionMs) / 1000;
    assert.ok(expectedAge > .75 && expectedAge < .9);
    const hud = f.game.getHostedGameplayHudSnapshot();
    assert.equal(hud.feedback.ageSec, expectedAge);
    assert.equal(hud.feedback.label, { great: "Great", good: "Good", almost: "Almost", miss: "Miss" }[actual.tier]);
    assert.equal(native.coordinator.getSnapshot().judgements.at(-1), actual, "actual source event/commit is unchanged");
    assert.equal(defaultRendererTuning.feedbackDurationMs, 350);
  } finally { native.coordinator.destroy(); }
});

// C4 Dec6 18:30 supersedes transition clearing: common HUD hides score/text ONLY.
for (const xr of [false, true]) test(`approved native V6 timeline stays active under common HUD in hosted ${xr ? "VR" : "2D"}`, () => {
  const f = fixture({ xr }), prepared = f.game.preparedAuthoredTransitions;
  f.game.syncAuthoredTransitionPresentation(prepared);
  assert.equal(f.nativeSign.transitionCueTimeline.cues.length, 1);
  f.game.setHostedXrHudVisible(false);
  assert.equal(f.nativeSign.transitionCueTimeline.cues.length, 1);
  assert.equal(f.signHides(), 1, "HUD visibility does not reset an already-drawn native V6 sign");
  const updates = f.signs.length;
  f.game.syncAuthoredTransitionPresentation(prepared); f.game.setHostedXrHudVisible(false);
  assert.equal(f.signs.length, updates, "existing presentation marker prevents per-frame native timeline rebuilds");
  const next = { ...prepared, timeline: timeline("left") }; f.game.preparedAuthoredTransitions = next;
  f.game.syncAuthoredTransitionPresentation(next);
  assert.equal(f.nativeSign.transitionCueTimeline.cues[0].kind, "left", "new genuine cues remain visible with old score/text hidden");
  assert.equal(f.game.getHostedGameplayHudSnapshot().sign.kind, "left", "gameplay/source timeline is untouched");
  assert.equal(next.timeline.cues.length, 1); assert.equal(prepared.timeline.cues.length, 1);
  f.game.setHostedXrHudVisible(true);
  assert.equal(f.nativeSign.transitionCueTimeline.cues[0].kind, "left");
  assert.equal(f.signs.at(-1).options.theme, "aqua");
  f.game.hostedVr = null; f.game.hostedFlat = null; f.game.setHostedXrHudVisible(false);
  assert.equal(f.nativeSign.transitionCueTimeline.cues[0].kind, "left", "non-hosted sign behavior remains native");
  f.game.preparedAuthoredTransitions = null; f.game.setHostedXrHudVisible(false);
  assert.equal(f.nativeSign.transitionCueTimeline.cues.length, 0, "native cleanup still clears a missing prepared timeline");
});

for (const xr of [false, true]) test(`native signs use actual shared world theme in ${xr ? "VR" : "2D"}`, () => {
  const f = fixture({ xr }), host = f.game.hostedVr ?? f.game.hostedFlat;
  f.game.themeKitSettings = { id: "new-years" };
  for (const [id, theme] of [["frutiger-aqua", "aqua"], ["frutiger-aero", "aqua"], ["winter-holidays", "winter"], ["new-years", "newyear"]]) {
    host.theme = { id };
    f.game.setHostedXrHudVisible(false);
    assert.equal(f.nativeSign.transitionCueTimeline.theme, theme);
    assert.deepEqual(plain(f.nativeSign.transitionCueTimeline.cues), plain(f.game.preparedAuthoredTransitions.timeline.cues));
  }
  f.game.hostedVr = null; f.game.hostedFlat = null;
  f.game.syncAuthoredTransitionPresentation(f.game.preparedAuthoredTransitions);
  assert.equal(f.nativeSign.transitionCueTimeline.theme, "newyear", "standalone falls back to its actual active kit");
});

test("host attaches actual published menu.theme with the same app/camera/rig", async () => {
  const app = await readFile(new URL("../src/integration/app.js", import.meta.url), "utf8");
  assert.match(app, /const host = \{ app: menu\.app, camera: menu\.context\.camera, parent: menu\.rig, theme: menu\.theme \}/);
});

// Proposed successor API is an explicit contract stub here, NOT installed glyph-hide evidence.
for (const xr of [false, true]) test(`optional feedback-text consumer toggles and restores defaults in ${xr ? "VR" : "2D"}`, () => {
  const f = fixture({ xr }), visibility = [];
  f.graph.renderer.setFeedbackTextVisible = (value) => visibility.push(value);
  f.game.setHostedXrHudVisible(false); assert.equal(visibility.at(-1), xr);
  assert.equal(f.game.hostedXrHudVisible, false, "native score stays hidden even with VR words");
  f.game.setHostedXrHudVisible(true); assert.equal(visibility.at(-1), true);
  f.game.setHostedXrHudVisible(false); f.game.releaseHostedVr(); assert.equal(visibility.at(-1), true);
  f.game.setHostedXrHudVisible(false); assert.equal(visibility.at(-1), true, "non-hosted presentation cannot be hidden");
  if (xr) f.game.hostedVr = {}; else f.game.hostedFlat = {};
  f.game.setHostedXrHudVisible(false); assert.equal(visibility.at(-1), xr);
  assert.equal(f.game.hostedXrHudVisible, false, "native score stays hidden even with VR words");
  f.game.lifecycle = "detached"; f.game.teardown("disconnected");
  assert.equal(visibility.at(-1), true, "teardown restores optional capability before disposal/early return");
});

test("older renderer without optional feedback-text capability remains usable, not falsely hidden", () => {
  const f = fixture();
  assert.equal(typeof f.graph.renderer.setFeedbackTextVisible, "undefined");
  assert.doesNotThrow(() => { f.game.setHostedXrHudVisible(false); f.game.setHostedXrHudVisible(true); f.game.releaseHostedVr(); });
});

for (const xr of [false, true]) test(`actual new ${xr ? "VR" : "2D"} attach restores optional feedback-text default before native Start`, async () => {
  const f = fixture(), events = [];
  Object.assign(f.game, { activeAbort: new AbortController(), hostedFlat: null, hostedVr: null, xrPresentation: null,
    hostedXrHudVisible: false, sessionStartRequested: false, stopFrameLoop() {}, setMenuOpen() {},
    async playInVr() { this.sessionStartRequested = true; }, async startWhenPlayable() { this.sessionStartRequested = true; } });
  f.graph.renderer.attachHosted = () => events.push("attach");
  f.graph.renderer.startHostedFlat = () => {};
  f.graph.renderer.setFeedbackTextVisible = (value) => events.push(value);
  const theme = { id: "winter-holidays" };
  if (xr) await f.game.playInHostedVr({ app: { xr: { active: true } }, camera: {}, theme });
  else await f.game.playInHosted({ app: {}, camera: { camera: {} }, theme });
  assert.deepEqual(events, ["attach", true]);
  assert.equal(f.game.hostedXrHudVisible, true);
  assert.equal((f.game.hostedVr ?? f.game.hostedFlat).theme, theme, "native attach keeps the actual shared-world theme, not a copy or guess");
});

for (const xr of [false, true]) test(`integration score-only CSS suppression survives ${xr ? "VR" : "2D"} release, Between and next attach`, async () => {
  // Source/lifecycle regression, not a browser computed-style claim.
  const rule = source.match(/([^{}]+)\{display:none!important\}/gu)?.find(value => value.includes(':host([data-integration-hosted]) .flow-hud'));
  assert.ok(rule, 'shared ownership, not transient renderer handles, hides the legacy score presenter');
  assert.ok(!rule.includes('checklist') && !rule.includes('loading'), 'readiness/loading are not hidden');
  const f = fixture({ xr });
  assert.equal(f.attributes.has('data-integration-hosted'), false, 'standalone does not match integration suppression');
  f.attributes.add('data-integration-hosted');
  f.game.setHostedXrHudVisible(false);
  f.game.releaseHostedVr();
  assert.equal(f.game.hostedVr ?? f.game.hostedFlat, null, 'Between has no native host');
  assert.equal(f.attributes.has('data-hosted-native-hud-hidden'), false, 'normal host cleanup still resets its transient flag');
  assert.equal(f.attributes.has('data-integration-hosted'), true, 'shared score suppression survives that reset');
  f.game.setHostedXrHudVisible(false);
  assert.equal(f.attributes.has('data-integration-hosted'), true, 'hostless shared Between keeps its ownership');
  Object.assign(f.game, { activeAbort: new AbortController(), xrPresentation: null, sessionStartRequested: false,
    stopFrameLoop() {}, setMenuOpen() {}, async playInVr() { this.sessionStartRequested = true; },
    async startWhenPlayable() { this.sessionStartRequested = true; } });
  f.graph.renderer.attachHosted = () => {}; f.graph.renderer.startHostedFlat = () => {};
  if (xr) await f.game.playInHostedVr({ app: { xr: { active: true } }, camera: {} });
  else await f.game.playInHosted({ app: {}, camera: { camera: {} } });
  assert.equal(f.attributes.has('data-integration-hosted'), true, 'next attach cannot uncover native DOM score HUD');
  assert.equal(f.game.sessionStartRequested, true, 'existing native readiness/start path is unchanged');
});

for (const xr of [false, true]) test(`stale ${xr ? "VR" : "2D"} end cannot restore a replacement owner's feedback text`, async () => {
  const f = fixture({ xr }), visibility = [];
  let finishStop;
  const stopped = new Promise((resolve) => { finishStop = resolve; });
  f.graph.renderer.setFeedbackTextVisible = (value) => visibility.push(value);
  Object.assign(f.game, { isConnected: true, finishAdaptiveSong() {}, stop: () => stopped });
  f.game.setHostedXrHudVisible(false);
  const ending = f.game.endHostedPlay("menu");
  await Promise.resolve();
  const replacement = {};
  if (xr) f.game.hostedVr = replacement; else f.game.hostedFlat = replacement;
  f.game.setHostedXrHudVisible(false);
  finishStop(); await ending;
  assert.equal(f.game.hostedVr ?? f.game.hostedFlat, replacement);
  assert.deepEqual(visibility, [xr, xr], "old cleanup never calls release/default restore on the replacement");
});

test("actual SDK live chart swap keeps its original score owner and genuine carried combo", () => {
  const f = fixture(), native = nativeFlowRun();
  try {
    native.advance(4, 2500, native.easyEvents.map((event) => event.centerTimestampMs));
    f.graph.gameplay = native.coordinator; f.game.adaptiveRun = null; f.game.preparedAuthoredTransitions = null;
    f.game.libraryView.collections = [{ collectionId: "song", difficulties: [
      { packageId: "pkg-easy", difficultyId: "Easy" }, { packageId: "pkg-hard", difficultyId: "Hard" }
    ] }];
    const before = native.coordinator.getSnapshot().scorePartitions[0];
    assert.equal(before.combo, 2);
    const hardEvents = [4500, 5000, 5500, 6000, 6500].map((t) => native.note(native.hard, t));
    native.coordinator.applyLiveChartSwap({ packageId: "pkg-hard", selectedVariant: native.hard, resolvedEvents: hardEvents, switchAtMs: 4250, spawnLeadMs: 1500 });
    const after = native.coordinator.getSnapshot();
    assert.equal(after.selectedVariant.chartId, native.hard.chartId);
    assert.equal(after.scorePartitions[0].chartId, native.easy.chartId);
    assert.equal(f.game.getHostedGameplayHudSnapshot().score, before.score);
    assert.equal(f.game.getHostedGameplayHudSnapshot().combo, before.combo);
    assert.equal(f.game.getHostedGameplayHudSnapshot().multiplier, "x2", "multiplier shares the carried score/combo owner");
    assert.equal(f.game.getHostedGameplayHudSnapshot().level, 3, "served package comes from real latest native live-swap entry, not session's start package");
    native.advance(2516, 7000, [3000, 4000, 4500, 5000, 5500, 6000, 6500]);
    const carried = native.coordinator.getSnapshot().scorePartitions[0];
    assert.equal(carried.combo, 9);
    assert.equal(f.game.getHostedGameplayHudSnapshot().score, carried.score);
    assert.equal(f.game.getHostedGameplayHudSnapshot().combo, carried.combo);
    assert.equal(f.game.getHostedGameplayHudSnapshot().multiplier, "x8", "carried nine-hit combo is not displayed as multiplier x9");
  } finally { native.coordinator.destroy(); }
});

async function existingRecordedFixture() {
  // Reuse the project's actual recorder→parser fixture, not a second replay simulation.
  const existing = await readFile(new URL("./recorded-test-source.test.js", import.meta.url), "utf8");
  const start = existing.indexOf("const clock ="), end = existing.indexOf('test("new bomb-core recordings');
  assert.ok(start >= 0 && end > start);
  const modules = await Promise.all([
    "@aerobeat/web-input", "@aerobeat/web-gameplay", "@aerobeat/web-contracts", "@aerobeat/web-hash",
    "../src/ab-judgement-capture.js", "../src/play-movement-recording.js", "../src/play-movement-replay.js",
    "../src/game-setup-coordinator.js", "../src/equipment-config-defaults.js", "../src/equipment-config.js",
    "../src/spline-equipment-projection.js", "../src/gameplay-equipment-records.js", "./movement-store-unit-fixture.js"
  ].map((specifier) => import(specifier)));
  const dependencies = Object.assign({}, ...modules);
  const names = ["createAeroBodyGridService", "sha256Hex", "canonicalEquipmentConfigIdentityInput", "equipmentConfigDefaults",
    "defaultFlowColliderSettings", "defaultAeroGameSetupSnapshot", "createAeroGameplaySessionCoordinator", "reprojectSplineEquipmentPose",
    "createUnitMovementStore", "createPlayMovementRecorder", "buildAbJudgementCapture", "createResolvedEquipmentPose",
    "parsePlayMovementCapture", "legacyUnitMovement", "webcamFlowSaberGripSlide", "slideWebcamSaberAnchor"];
  // Keep numeric fixture records in the SDK's realm: its plain-record contract intentionally rejects foreign VM prototypes.
  const factory = new Function(...names, `${existing.slice(start, end)}\nreturn fixture;`)(...names.map((name) => dependencies[name]));
  return factory();
}

test("actual recorded Play replay admits genuine visual_test judgements, hides paused/rebuilding/completed feedback", async () => {
  const { capture, content } = await existingRecordedFixture(), prepared = await prepareRecordedTest(capture, content);
  const f = fixture(); let projector;
  const gameplay = createAeroGameplaySessionCoordinator({ flowSaberGripSlide: webcamFlowSaberGripSlide, instanceId: "recorded-test", reprojectEquipmentPose: (value) => projector ? projector(value) : value });
  const source = createRecordedTestPlayback(prepared, { gameplay, durationSeconds: 3,
    leaseSnapshot: () => ({ schema: "aerobeat/media_lease_snapshot", version: 1, ownerInstanceId: "recorded-test", generation: 1, state: "owned", resources: ["audio"] }),
    onFrame: (frame) => { f.game.recordedTestFrame = frame; projector = createFrameSplineEquipmentProjector(frame.binding.equipment, frame.pivots); } });
  try {
    f.graph.gameplay = gameplay; f.graph.content.getSnapshot = () => content;
    f.game.preparedAuthoredTransitions = null; f.game.adaptiveRun = null;
    f.game.activeSessionAction = "test"; f.game.recordedTestPrepared = prepared; f.game.recordedTestPlayback = source;
    f.clock({ durationSeconds: 3 });
    source.start(50000);
    let now = 50000;
    for (; now <= 52000; now += 50) {
      await source.advance(now, 32);
      if (gameplay.getSnapshot().judgements.length) break;
    }
    const snapshot = gameplay.getSnapshot(), actual = snapshot.judgements.at(-1);
    assert.ok(actual, "actual native replay produced a real judgement");
    assert.equal(snapshot.session.purpose, "visual_test"); assert.equal(actual.sessionPurpose, "visual_test"); assert.equal(actual.shadow, false);
    assert.equal(source.getSnapshot().playing, true);
    assert.equal(projectHostedGameplayFeedback(snapshot, snapshot.session.timelinePositionMs), null, "helper defaults remain Play-only");
    const hud = f.game.getHostedGameplayHudSnapshot();
    assert.ok(hud.feedback); assert.equal(hud.feedback.ageSec, (snapshot.session.timelinePositionMs - actual.committedTimelinePositionMs) / 1000);
    assert.equal(hud.score, snapshot.scorePartitions[0].score); assert.equal(hud.combo, snapshot.scorePartitions[0].combo);
    const playback = f.game.recordedTestPlayback;
    f.game.recordedTestPlayback = null; assert.equal(f.game.getHostedGameplayHudSnapshot(), null);
    f.game.recordedTestPlayback = playback; f.game.activeSessionAction = "play"; assert.equal(f.game.getHostedGameplayHudSnapshot(), null);
    f.game.activeSessionAction = "test"; f.game.recordedTestPrepared = null; assert.equal(f.game.getHostedGameplayHudSnapshot(), null);
    f.game.recordedTestPrepared = prepared;
    source.pause(now);
    assert.equal(gameplay.getSnapshot().session.state, "playing", "native replay pause is observational, not coordinator Pause");
    assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null, "no indefinitely frozen feedback from a paused replay");
    source.resume(now);
    assert.ok(f.game.getHostedGameplayHudSnapshot().feedback);
    source.rebuild(source.getSnapshot().total, now);
    let sawInterimJudgement = false;
    while (source.getSnapshot().rebuilding) {
      await source.advance(now, 1);
      if (source.getSnapshot().rebuilding && gameplay.getSnapshot().judgements.length) {
        sawInterimJudgement = true;
        assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null, "reprocessed old prefix is not live feedback");
      }
    }
    assert.equal(sawInterimJudgement, true);
    assert.equal(source.getSnapshot().complete, true);
    assert.equal(f.game.getHostedGameplayHudSnapshot().feedback, null);
  } finally { source.dispose(); gameplay.destroy(); await prepared.capture.dispose?.(); }
});

test("the additive 2D gate targets only the existing score HUD; no frame/timer/cache/renderer model work", () => {
  assert.ok(source.includes(':host([data-hosted-native-hud-hidden]) .flow-hud{display:none!important}'));
  const getter = method("getHostedGameplayHudSnapshot");
  assert.doesNotMatch(getter, /this\.getSnapshot\(|rendererFrame\(|\.describe\(|\.renderer\.getSnapshot\(|\.snapshot\(|performance\.now\(|Date\.now\(|setTimeout\(|requestAnimationFrame\(/);
  const setter = method("setHostedXrHudVisible");
  assert.doesNotMatch(setter, /camera|glove|equipment|canvas|setScene|setFrame|pause\(|stop\(/);
});
