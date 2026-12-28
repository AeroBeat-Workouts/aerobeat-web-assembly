// @ts-check
// Pure helper cases ported from dc748e519bed2b47cdac1cd4c8e24de020fe758a.
// Component cases execute unchanged current Root methods. Synthetic service
// boundaries only: no native scoring simulation, browser or installed acceptance.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createAeroBodyGridService } from "@aerobeat/web-input";
import { createAeroGameplaySessionCoordinator } from "@aerobeat/web-gameplay";
import { AeroGameMediaLeaseCoordinator } from "../src/media-lease-coordinator.js";
import { createSongFever } from "../src/song-fever.js";
import { conversionRecipeIds, rulesetIds } from "@aerobeat/web-contracts";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { gameplayFlowColliderSettings, gameplayBoxingColliderSettings } from "../src/gameplay-visual-runtime.js";
import { gameplayRulesetIds, isBoxingColliderRulesetId, boxingGameplayRulesetIds, flowGameplayRulesetIds, preferredBoxingColliderVariant, exactGameplayVariant } from "../src/gameplay-mode-selection.js";
import { scoringClockMinimumDurationSeconds } from "../src/scoring-clock-minimum.js";
import { activeWorkoutHand, defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutEquipmentPosesMatch, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";

const production = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
function method(name, imports = {}) {
  const start = [production.indexOf(`\n  ${name}(`), production.indexOf(`\n  async ${name}(`)].find(index => index >= 0) ?? -1;
  assert.ok(start >= 0, `production ${name} exists`);
  const firstLineEnd = production.indexOf("\n", start + 1);
  const singleLine = production.slice(start, firstLineEnd).trim().endsWith("}");
  const end = singleLine ? firstLineEnd : production.indexOf("\n  }\n", start) + 5;
  assert.ok(end > start, `production ${name} closes`);
  return Function(...Object.keys(imports), `return ({${production.slice(start, end).trim()}}).${name};`)(...Object.values(imports));
}
const imports = { activeWorkoutHand, defaultWorkoutModifiers, normalizeWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds };

function harness() {
  let state = "idle";
  let selected = { variantId: "derived-flow", mode: "flow", modifierIds: ["no_bombs"], provenance: { baseVariantId: "authored-flow", requestedModifierIds: ["no_bombs", "authored_custom"] } };
  const selections = [], rates = [], hands = [], presentations = [];
  const input = createAeroBodyGridService({ calibrationIdPrefix: "workout-modifiers" });
  const graph = {
    gameplay: { getSnapshot: () => ({ session: { state, timestampMs: 0 } }), stop() { state = "stopped"; }, setLeaseSnapshot() {} },
    content: { getSnapshot: () => ({ state: "ready", packageId: "song", selectedVariant: selected }), async selectVariant(id, options) { selections.push({ id, options }); selected = { ...selected, modifierIds: options.modifierIds }; } },
    audio: { setPlaybackRate: value => rates.push(value), async stop() {} },
    input: { ...input, setActiveHand(value) { hands.push(value); return input.setActiveHand(value); } },
    cv: { async stop() {} }, video: { pause() {} }
  };
  const host = {
    graph, workoutModifiers: defaultWorkoutModifiers,
    sessionStartRequested: false, menuStarting: false, connectedGeneration: 1,
    lifecycleIntentGeneration: 0, lifecycleIntentActiveGeneration: 0, lifecycleIntentTail: Promise.resolve(),
    transportIntentTail: Promise.resolve(), sessionActionGeneration: 0, sessionGeneration: 0,
    assertConnected() {}, isCurrent: (generation, candidate) => generation === 1 && candidate === graph,
    getSnapshot: () => ({}), invalidatePendingSessionStart() {}, syncContentPlayback() {},
    renderGameSetupControls() {}, configureGameplayFromContent() {},
    finishAdaptiveSong() {}, resetTestEquipmentAuthoringState() {}, stopFrameLoop() {}, detachPrivateCameraPresentation() {},
    videoElement: () => null, syncAuthoredTransitionPresentation(value) { presentations.push(value); }, publish() {},
    preparedKneeContent: null, preparedAuthoredTransitions: null, authoredEquipmentFrameKey: null
  };
  for (const name of ["getWorkoutModifiersSnapshot", "setWorkoutModifiers", "enqueueLifecycleIntent", "isLifecycleIntentOwner"]) host[name] = method(name, imports);
  return { host, graph, selections, rates, hands, presentations, setState: value => { state = value; }, selected: () => selected };
}

test("default choices preserve the authored variant; bounded choices bind sorted runtime IDs", () => {
  assert.deepEqual(defaultWorkoutModifiers, { seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false, ghostNotes: false, noHop: false, earlySpawn: 'off', beatEffects: true });
  assert.deepEqual(workoutModifierIds(normalizeWorkoutModifiers({ beatEffects: false })), [], 'visual effects never change chart/scoring IDs');
  assert.deepEqual(normalizeWorkoutModifiers({}), defaultWorkoutModifiers);
  assert.deepEqual(workoutModifierIds(defaultWorkoutModifiers), []);
  for (const hand of ["left", "right"]) for (const speed of [0.75, 1, 1.25]) {
    const choices = normalizeWorkoutModifiers({ seated: true, oneHanded: hand, speed, mirror: false });
    assert.ok(Object.isFrozen(choices));
    const ids = workoutModifierIds(choices);
    assert.deepEqual(ids, [...ids].sort());
    assert.equal(activeWorkoutHand(ids), hand, "chosen physical hand retains its role");
    assert.equal(ids.includes("mirror"), false);
    assert.equal(ids.includes("speed_slow"), speed === 0.75);
    assert.equal(ids.includes("speed_fast"), speed === 1.25);
  }
});

test("legacy Seated boolean migrates to standard without changing other modifier semantics", () => {
  const other = { oneHanded: "right", speed: .75, mirror: false, noObstacles: true, noBombs: true, ghostNotes: true, noHop: true, earlySpawn: true, beatEffects: false };
  for (const seated of [true, false]) {
    const legacy = Object.freeze({ ...other, seated });
    assert.deepEqual(normalizeWorkoutModifiers(legacy), { ...defaultWorkoutModifiers, ...other, earlySpawn: 'full', seated: false });
    for (const mode of [undefined, "flow", "boxing"]) {
      assert.deepEqual(workoutModifierIds(legacy, mode), workoutModifierIds(normalizeWorkoutModifiers(other), mode), 'even an unnormalized legacy record cannot emit the retired chart ID');
      assert.equal(workoutModifierIds(legacy, mode).includes("seated"), false);
    }
    assert.equal(legacy.seated, seated, 'migration does not mutate caller records');
  }
  assert.ok(workoutRuntimeModifierIds.includes("seated"), 'retired ID remains classified so old selections are stripped');
});

test("unsupported values and removed no-fail reject without invoking accessors", () => {
  for (const value of [null, [], { seated: "true" }, { oneHanded: "both" }, { speed: 2 }, { speed: NaN }, { speed: "1" }, { mirror: 1 }, { noFail: true }]) assert.throws(() => normalizeWorkoutModifiers(value), TypeError);
  let invoked = false;
  assert.throws(() => normalizeWorkoutModifiers({ get speed() { invoked = true; return 1; } }), TypeError);
  assert.equal(invoked, false);
  for (const field of ["seated", "noObstacles", "noBombs", "ghostNotes", "noHop", "earlySpawn", "beatEffects"]) {
    for (const invalid of [undefined, null, 0, 1, "true", [], {}]) assert.throws(() => normalizeWorkoutModifiers({ [field]: invalid }), TypeError);
    assert.throws(() => normalizeWorkoutModifiers(Object.defineProperty({}, field, { enumerable: true, get() { invoked = true; return true; } })), TypeError);
    assert.throws(() => normalizeWorkoutModifiers(Object.defineProperty({}, field, { value: true })), TypeError);
  }
  assert.equal(invoked, false, "new field accessors are never invoked");
});

test("hazard choices compose and retain desired bombs across mode switches", () => {
  for (const noObstacles of [false, true]) for (const noBombs of [false, true]) {
    const choices = normalizeWorkoutModifiers({ seated: true, oneHanded: "left", speed: .75, mirror: false, noObstacles, noBombs });
    for (const mode of [undefined, "flow", "boxing"]) {
      const expected = ["one_handed_left", "speed_slow", ...(noObstacles ? ["no_obstacles"] : []), ...(noBombs && mode !== "boxing" ? ["no_bombs"] : [])].sort();
      const ids = workoutModifierIds(choices, mode);
      assert.deepEqual(ids, expected);
      assert.ok(Object.isFrozen(ids));
      assert.ok(ids.every(id => workoutRuntimeModifierIds.includes(id)));
    }
    assert.equal(choices.noBombs, noBombs, "Boxing applicability does not erase desired Flow choice");
    assert.deepEqual(workoutModifierIds(choices, "flow"), workoutModifierIds(choices));
    assert.ok(Object.isFrozen(choices));
  }
});

test("mirror remains available without one-handed mode in both modes", () => {
  const choices = normalizeWorkoutModifiers({ mirror: true, seated: true, noObstacles: true, noBombs: true });
  for (const mode of ["flow", "boxing"]) {
    const ids = workoutModifierIds(choices, mode);
    assert.deepEqual(ids, ["mirror", "no_obstacles", ...(mode === "flow" ? ["no_bombs"] : [])].sort());
    assert.equal(activeWorkoutHand(ids), null);
    assert.equal(workoutEquipmentPosesMatch([{ role: "left_wrist" }, { role: "right_wrist" }], ids), true);
    assert.equal(workoutEquipmentPosesMatch([{ role: "left_wrist" }], ids), false);
  }
});

test("mirror and either one-handed choice reject atomically", () => {
  for (const hand of ["left", "right"]) {
    const accepted = normalizeWorkoutModifiers({ oneHanded: hand, seated: true, noObstacles: true, noBombs: true });
    const conflicting = { ...accepted, mirror: true }, before = { ...conflicting };
    assert.throws(() => normalizeWorkoutModifiers(conflicting), { name: "TypeError", message: "Mirror and one-handed mode cannot be combined" });
    assert.deepEqual(conflicting, before);
    assert.equal(accepted.mirror, false);
    assert.equal(accepted.oneHanded, hand);
    assert.ok(Object.isFrozen(accepted));
    assert.deepEqual(normalizeWorkoutModifiers({ mirror: true }), { ...defaultWorkoutModifiers, mirror: true });
  }
});

test("scoring forwarding accepts exact active roles, never stale opposite hand", () => {
  const left = [{ role: "left_wrist" }], right = [{ role: "right_wrist" }];
  for (const hand of ["left", "right"]) {
    const ids = [`one_handed_${hand}`], own = hand === "left" ? left : right, opposite = hand === "left" ? right : left;
    assert.equal(workoutEquipmentPosesMatch(own, ids), true);
    for (const poses of [[], opposite, [...left, ...right], [...own, ...own]]) assert.equal(workoutEquipmentPosesMatch(poses, ids), false);
  }
  assert.equal(workoutEquipmentPosesMatch([...right, ...left], []), true);
  for (const poses of [[], left, right, [...left, ...left]]) assert.equal(workoutEquipmentPosesMatch(poses, []), false);
});

test("full-record normalization defaults omitted hazards and rejects atomically", () => {
  const selected = normalizeWorkoutModifiers({ noObstacles: true, noBombs: true });
  assert.deepEqual(selected, { ...defaultWorkoutModifiers, noObstacles: true, noBombs: true });
  assert.deepEqual(normalizeWorkoutModifiers({ mirror: true }), { ...defaultWorkoutModifiers, mirror: true });
  assert.throws(() => normalizeWorkoutModifiers({ ...selected, noBombs: "yes" }), TypeError);
  assert.deepEqual(selected, { ...defaultWorkoutModifiers, noObstacles: true, noBombs: true });
  assert.deepEqual(defaultWorkoutModifiers, { seated: false, oneHanded: null, speed: 1, mirror: false, noObstacles: false, noBombs: false, ghostNotes: false, noHop: false, earlySpawn: 'off', beatEffects: true });
  assert.deepEqual(workoutModifierIds(normalizeWorkoutModifiers({ beatEffects: false })), [], 'visual effects never change chart/scoring IDs');
});

test("production public API returns a frozen seven-field record plus readonly locked; replacements default every omission", async () => {
  const { host, selections } = harness();
  const initial = host.getWorkoutModifiersSnapshot();
  assert.deepEqual(initial, { ...defaultWorkoutModifiers, locked: false });
  assert.ok(Object.isFrozen(initial));
  assert.throws(() => { initial.locked = true; }, TypeError);
  assert.throws(() => { initial.speed = .75; }, TypeError);
  const requested = { seated: true, oneHanded: "left", speed: .75, mirror: false, noObstacles: true, noBombs: true, ghostNotes: true };
  const result = await host.setWorkoutModifiers(requested);
  assert.deepEqual(result, { ...defaultWorkoutModifiers, ...requested, seated: false, locked: false });
  assert.ok(Object.isFrozen(result));
  requested.noBombs = false;
  requested.ghostNotes = false;
  assert.equal(host.getWorkoutModifiersSnapshot().noBombs, true, "caller cannot mutate accepted choices");
  assert.equal(host.getWorkoutModifiersSnapshot().ghostNotes, true);
  assert.throws(() => { result.ghostNotes = false; }, TypeError);
  await host.setWorkoutModifiers({ mirror: true });
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, mirror: true, locked: false });
  assert.deepEqual(selections.at(-1), { id: "authored-flow", options: { modifierIds: ["authored_custom", "mirror"] } });
  await host.setWorkoutModifiers({});
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), initial);
  assert.deepEqual(initial, { ...defaultWorkoutModifiers, locked: false }, "earlier snapshot stays unchanged");
});

test("production setter completes selected-content reconfiguration without an invented calibration method", async () => {
  const { host, graph, selections } = harness();
  assert.equal("syncUpperBodyCalibrationRequirement" in host, false, "fixture must not invent a method missing from Root");
  const configurations = [], clockSetups = [];
  const snapshot = graph.content.getSnapshot;
  graph.content.getSnapshot = () => ({ ...snapshot(), resolvedEvents: [] });
  graph.profiles = { getActive: () => ({ identity: { profileId: "fixture-scoring" }, settings: {} }) };
  graph.gameplay.configureContent = configuration => configurations.push(configuration);
  host.desiredGameSetup = defaultAeroGameSetupSnapshot;
  host.extendSelectedScoringClock = setup => clockSetups.push(setup);
  host.applyGameSetup = () => {};
  for (const name of ["authoredTransitionsForContent", "preparedKneeForContent", "gameplayContentPurpose"]) host[name] = method(name);
  host.configureGameplayFromContent = method("configureGameplayFromContent", { gameplayRulesetIds, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, isBoxingColliderRulesetId });
  host.syncKneeCalibrationRequirement = method("syncKneeCalibrationRequirement", imports);
  calibrateInput(graph.input);
  for (const oneHanded of ["left", "right", null]) {
    const result = await host.setWorkoutModifiers({ oneHanded });
    assert.deepEqual(result, { ...defaultWorkoutModifiers, oneHanded, locked: false });
    assert.equal(graph.input.getSnapshot().calibrationChecklist.activeHand, oneHanded, "actual native input retains the requested physical hand");
    assert.equal(configurations.length, selections.length, "each successful selection reaches actual Root configure exactly once");
    assert.deepEqual(configurations.at(-1).selectedVariant.modifierIds, ["authored_custom", ...workoutModifierIds(normalizeWorkoutModifiers({ oneHanded }))].sort());
    assert.equal(host.activeGameplayConfiguration, configurations.at(-1));
    assert.equal(clockSetups.at(-1), defaultAeroGameSetupSnapshot, "ordinary configure retains its existing clock extension");
    // The actual normal presenter/frame synchronizer still agrees with the selected chart.
    host.syncKneeCalibrationRequirement(graph);
    const input = graph.input.getSnapshot();
    assert.equal(input.calibrationChecklist.activeHand, oneHanded);
    assert.equal(input.calibrationChecklist.kneesRequired, false, "canonical path never requires legacy knee evidence");
    assert.equal(input.tracking.freshCalibrationRequired, true, "a hand change never reuses the old committed calibration");
    assert.equal(input.latestEvidence, null);
  }
});

test("production setter with empty selection retains requested native hand without chart-based reset", async () => {
  const { host, graph, selections, hands } = harness();
  graph.content.getSnapshot = () => ({ state: "empty", packageId: null, selectedVariant: null, resolvedEvents: [] });
  host.configureGameplayFromContent = () => assert.fail("empty selection must not configure gameplay");
  // Bind the real canonical method, not a no-op: a blind rename would run it on
  // [] and reset native activeHand to null, which the assertions below reject.
  host.syncKneeCalibrationRequirement = method("syncKneeCalibrationRequirement", imports);
  assert.equal("syncUpperBodyCalibrationRequirement" in host, false);
  calibrateInput(graph.input);
  for (const oneHanded of ["left", "right", null]) {
    const result = await host.setWorkoutModifiers({ oneHanded });
    assert.deepEqual(result, { ...defaultWorkoutModifiers, oneHanded, locked: false });
    assert.equal(graph.input.getSnapshot().calibrationChecklist.activeHand, oneHanded);
    assert.equal(hands.at(-1), oneHanded);
    assert.equal(selections.length, 0, "no selected chart is manufactured");
    assert.equal(graph.input.getSnapshot().tracking.freshCalibrationRequired, true);
    assert.equal(graph.input.getSnapshot().latestEvidence, null);
  }
});

test("production API accepts all three speeds and chosen null/left/right physical hands", async () => {
  const { host, rates, hands, selections } = harness();
  for (const oneHanded of [null, "left", "right"]) for (const speed of [.75, 1, 1.25]) {
    const result = await host.setWorkoutModifiers({ oneHanded, speed });
    assert.deepEqual(result, { ...defaultWorkoutModifiers, oneHanded, speed, locked: false });
    assert.equal(rates.at(-1), speed);
    assert.equal(hands.at(-1), oneHanded);
    assert.deepEqual(selections.at(-1).options.modifierIds, ["authored_custom", ...workoutModifierIds(normalizeWorkoutModifiers({ oneHanded, speed }))].sort());
  }
});

// Exercise the complete unchanged Start method, not just the Preview setter.
// Content/audio/gameplay remain service doubles: requestStart acknowledges playing
// here to reach the real initial-audio commit, not to prove native body readiness.
function speedStartHarness(mode) {
  const h = harness(), { host, graph } = h;
  const calls = [];
  let rate = 1, state = "idle";
  let selected = { variantId: `authored-${mode}`, mode, rulesetId: mode === "boxing" ? gameplayRulesetIds.boxingCollider : gameplayRulesetIds.flow, modifierIds: [], provenance: { requestedModifierIds: ["authored_custom", "speed_fast"] } };
  graph.content.getSnapshot = () => ({ state: "ready", packageId: "song", selectedVariant: selected, variants: [selected] });
  graph.content.setPlaybackState = value => calls.push(["content-playback", value]);
  graph.content.selectVariant = async (id, options) => {
    calls.push(["select", id, options]);
    selected = { ...selected, modifierIds: options.modifierIds, provenance: { baseVariantId: id, requestedModifierIds: options.modifierIds } };
  };
  graph.audio.setPlaybackRate = value => { rate = value; calls.push(["rate", value]); };
  graph.audio.stop = async () => { calls.push(["stop"]); };
  graph.audio.seek = async position => { calls.push(["seek", position]); };
  graph.audio.play = async () => { calls.push(["play", rate]); };
  graph.gameplay.getSnapshot = () => ({ session: { state, timestampMs: 0 } });
  graph.gameplay.requestStart = (_timestamp, request) => { calls.push(["request", request]); state = "playing"; };
  const noop = () => {};
  Object.assign(host, {
    hostedVr: true, lifecycle: "connected", sessionActionIntentOrdinal: 0, menuTransitionGeneration: 0,
    terminalServiceTail: Promise.resolve(), menuPauseTail: Promise.resolve(), audioSyncTail: Promise.resolve(),
    athleteDifficulty: { mode: "auto" }, desiredGameSetup: { ...defaultAeroGameSetupSnapshot, kneeStrikesEnabled: false },
    renderPresenters: noop, prepareAdaptiveSong: async () => null, stopPreview: noop,
    ensureEquipmentConfigIdentity: async () => {}, invalidateVisualTestInteraction: noop,
    authoredTransitionsForContent: () => null, preparedKneeForContent: () => null,
    beginXrCapture: noop, endPlayMovementRecording: noop, startFrameLoop: noop,
    isSessionCurrent: (generation, connection, candidate) => generation === host.sessionGeneration && host.isCurrent(connection, candidate)
  });
  const playableDeclaration = production.match(/^function playableContent\(content\) \{.*\}$/m);
  assert.ok(playableDeclaration, "production playable-content guard exists");
  const xrRequest = Object.freeze({ schema: "aerobeat/gameplay_session_start", version: 1, purpose: "play", input: "xr" });
  host.startSession = method("startSession", {
    ...imports, createSongFever, playableContent: Function(`return (${playableDeclaration[0]});`)(),
    isBoxingColliderRulesetId, preferredBoxingColliderVariant, XR_PLAY_START_REQUEST: xrRequest,
    aeroGameMediaLeaseCoordinator: { snapshot: () => ({ generation: 1 }), async requestActionResources() { return { generation: 1 }; } }
  });
  host.isActionIntentOwner = method("isActionIntentOwner");
  host.commitInitialAudioForAction = method("commitInitialAudioForAction", { document: { hidden: false } });
  return { ...h, calls, selected: () => selected, resetRate(value) { rate = value; } };
}

for (const mode of ["flow", "boxing"]) for (const speed of [.75, 1, 1.25]) test(`production ${mode} Start reapplies selected ${speed}x to content and initial audio play`, async () => {
  const { host, calls, selected, resetRate } = speedStartHarness(mode);
  await host.setWorkoutModifiers({ speed });
  // Deliberately disturb the service after Preview. A setter-only rate call
  // cannot satisfy Start's obligation to reapply the accepted next-run choice.
  resetRate(speed === 1 ? .75 : 1);
  calls.length = 0;
  await host.startSession("play", { input: "xr" });
  const ids = ["authored_custom", ...(speed === .75 ? ["speed_slow"] : speed === 1.25 ? ["speed_fast"] : [])];
  assert.deepEqual(calls.filter(([kind]) => kind === "rate"), [["rate", speed]]);
  assert.deepEqual(calls.filter(([kind]) => kind === "select"), [["select", `authored-${mode}`, { modifierIds: ids, inputKind: "xr" }]], "fresh Start explicitly clears any previous webcam played-chart context");
  assert.deepEqual(selected().modifierIds, ids, "Start carries the speed ID, retaining unrelated authored choices");
  assert.deepEqual(calls.filter(([kind]) => kind === "content-playback"), [["content-playback", { state: "idle", positionMs: 0, judgedEventIds: [], activeEventIds: [] }]]);
  assert.deepEqual(calls.filter(([kind]) => kind === "seek"), [["seek", 0]], "only the ordinary restart seek; no speed-by-seek workaround");
  assert.deepEqual(calls.filter(([kind]) => kind === "play"), [["play", speed]], "real Root audio commit reaches service play at the selected rate");
  const order = calls.map(([kind]) => kind);
  assert.ok(order.indexOf("rate") < order.indexOf("select"));
  assert.ok(order.indexOf("select") < order.indexOf("request"));
  assert.ok(order.indexOf("request") < order.indexOf("play"));
  assert.equal(host.sessionStartRequested, true);
  assert.equal(host.pendingSessionAction, "");
});

const integrationProduction = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
function integrationFunction(name, imports = {}) {
  const start = [integrationProduction.indexOf(`\nfunction ${name}(`), integrationProduction.indexOf(`\nasync function ${name}(`)].find(index => index >= 0) ?? -1;
  assert.ok(start >= 0, `production integration ${name} exists`);
  const firstLineEnd = integrationProduction.indexOf("\n", start + 1);
  const end = integrationProduction.slice(start, firstLineEnd).trim().endsWith("}") ? firstLineEnd : integrationProduction.indexOf("\n}", start) + 2;
  assert.ok(end > start, `production integration ${name} closes`);
  return Function(...Object.keys(imports), `return (${integrationProduction.slice(start, end).trim()});`)(...Object.values(imports));
}
function previewModifierHarness(tier = "paid") {
  const h = harness(), { host } = h;
  const vertical = { busy: false, error: "" }, state = { mode: "menu", athleteTier: tier, beatEffects: true };
  const requests = [], notices = [], repaints = [];
  const game = {
    getWorkoutModifiersSnapshot: () => host.getWorkoutModifiersSnapshot(),
    setWorkoutModifiers(value) { requests.push(value); return host.setWorkoutModifiers(value); }
  };
  const paidWorkoutAccess = integrationFunction("paidWorkoutAccess", { state });
  const requirePaidWorkout = integrationFunction("requirePaidWorkout", { paidWorkoutAccess, say: value => notices.push(value) });
  const select = integrationFunction("selectPreviewModifier", {
    vertical, state, game, previewModifiers: integrationFunction("previewModifiers",{vertical,game,state,paidWorkoutAccess,getGameSetupSnapshot:()=>({obstaclesEnabled:true})}), requirePaidWorkout, refreshRound5: () => repaints.push({ ...vertical }),
    message: error => error.message
  });
  return { ...h, vertical, state, requests, notices, repaints, select };
}

for (const tier of ["paid", "admin"]) test(`production Preview ${tier} retains exact speed/Mirror choices without native preparation`, async () => {
  const { host, select, requests, vertical } = previewModifierHarness(tier);
  await host.setWorkoutModifiers({ noBombs: true });
  const before=host.getWorkoutModifiersSnapshot();
  for (const speed of [.75, 1, 1.25]) {
    await select("speed", speed);await select("mirror",true);
    assert.deepEqual(vertical.previewModifiers,{...defaultWorkoutModifiers,noBombs:true,speed,mirror:true});
    assert.equal("locked" in vertical.previewModifiers,false);
    assert.equal(vertical.busy,false);assert.equal(vertical.error,"");
    assert.deepEqual(host.getWorkoutModifiersSnapshot(),before);
  }
  await select("mirror",false);assert.equal(vertical.previewModifiers.mirror,false);
  assert.equal(requests.length,0,'Workout, not Preview, will apply these choices');
});

for (const tier of [null, "free"]) test(`production Preview ${tier ?? "guest"} rejects Pro choices in both directions, including native 1x and Mirror off`, async () => {
  const { host, select, requests, notices, state, selections, rates } = previewModifierHarness(tier);
  const before = host.getWorkoutModifiersSnapshot();
  for (const [key, value] of [["speed", .75], ["speed", 1.25], ["mirror", true]]) await select(key, value);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.equal(requests.length, 0);
  assert.equal(selections.length, 0);
  assert.equal(rates.length, 0);
  assert.equal(notices.length, 3);
  assert.ok(notices.every(value => /Premium/.test(value)));
  // Derrick13:34: Pro controls stay locked in BOTH directions after downgrade,
  // including restoring Speed1/Mirror-off; OneHand remains free.
  state.athleteTier = "paid";
  await select("speed", 1.25); await select("mirror", true);
  state.athleteTier = tier;
  await select("speed", 1); await select("mirror", false);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.equal(requests.length,0);
  assert.equal(notices.length, 5, "restoring Speed1 and Mirror-off each remains a locked Pro action after downgrade");
});

test("Preview never changes active native state; native Workout validation still rejects Mirror/hand incompatibility", async () => {
  const { host, select, vertical, setState, selections, rates, hands } = previewModifierHarness();
  await host.setWorkoutModifiers({ oneHanded: "left", speed: .75 });
  const before = host.getWorkoutModifiersSnapshot(), counts = [selections.length, rates.length, hands.length];
  await select("mirror",true);assert.equal(vertical.busy,false);
  await assert.rejects(host.setWorkoutModifiers(vertical.previewModifiers),/Mirror and one-handed/);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(),before);
  setState("playing");const locked=host.getWorkoutModifiersSnapshot();
  await select("speed",1.25);
  await assert.rejects(host.setWorkoutModifiers(vertical.previewModifiers),/locked/);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(),locked);
  assert.deepEqual([selections.length,rates.length,hands.length],counts);
});

test("production Preview keeps accepting latest choices while native lifecycle work is pending", async () => {
  const { host, select, requests, vertical, repaints } = previewModifierHarness();
  let release;host.lifecycleIntentTail=new Promise(resolve=>{release=resolve;});
  await select("speed",.75);await select("speed",1.25);await select("mirror",true);
  assert.equal(vertical.busy,false);assert.equal(requests.length,0);
  assert.equal(vertical.previewModifiers.speed,1.25);assert.equal(vertical.previewModifiers.mirror,true);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(),{...defaultWorkoutModifiers,locked:false});
  assert.ok(repaints.every(value=>value.busy===false));release();
});

test("production API rejects Mirror plus either hand without choices, chart, input or rate mutation", async () => {
  const { host, selections, rates, hands } = harness();
  await host.setWorkoutModifiers({ noObstacles: true });
  const before = host.getWorkoutModifiersSnapshot(), counts = [selections.length, rates.length, hands.length];
  for (const oneHanded of ["left", "right"]) await assert.rejects(() => host.setWorkoutModifiers({ mirror: true, oneHanded }), /Mirror and one-handed/);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.deepEqual([selections.length, rates.length, hands.length], counts);
});

for (const state of ["calibrating", "countdown", "playing", "paused_manual", "paused_tracking"]) test(`production modifier API locks during requested ${state}`, async () => {
  const { host, setState, selections, rates, hands } = harness();
  setState(state); host.sessionStartRequested = true;
  const before = host.getWorkoutModifiersSnapshot();
  assert.equal(before.locked, true);
  await assert.rejects(() => host.setWorkoutModifiers({ noBombs: true, ghostNotes: true }), /locked/);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.deepEqual([selections.length, rates.length, hands.length], [0, 0, 0]);
});

test("production cached-content calibration without a requested run allows next-run speed changes", async () => {
  const { host, setState, rates, selections } = harness();
  setState("calibrating");
  host.sessionStartRequested = false; host.menuStarting = false; host.pendingSessionAction = "";
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, locked: false },
    "configured cached content is not an admitted workout");
  const result = await host.setWorkoutModifiers({ speed: .75 });
  assert.deepEqual(result, { ...defaultWorkoutModifiers, speed: .75, locked: false });
  assert.equal(rates.at(-1), .75, "actual setter forwards the accepted native playback rate");
  assert.deepEqual(selections.at(-1).options.modifierIds, ["authored_custom", "speed_slow"]);
});

for (const state of ["countdown", "playing", "paused_manual", "paused_tracking"]) test(`production ${state} remains locked even without requested flag`, async () => {
  const { host, setState, selections, rates, hands } = harness();
  setState(state); host.sessionStartRequested = false;
  assert.equal(host.getWorkoutModifiersSnapshot().locked, true);
  await assert.rejects(() => host.setWorkoutModifiers({ noBombs: true, ghostNotes: true }), /locked/);
  assert.deepEqual([selections.length, rates.length, hands.length], [0, 0, 0]);
});

for (const flag of ["menuStarting", "pendingSessionAction"]) test(`production unrequested calibrating still locks for ${flag}`, async () => {
  const { host, setState, selections, rates, hands } = harness();
  setState("calibrating"); host.sessionStartRequested = false;
  host[flag] = flag === "pendingSessionAction" ? "start" : true;
  assert.equal(host.getWorkoutModifiersSnapshot().locked, true);
  await assert.rejects(() => host.setWorkoutModifiers({ noBombs: true, ghostNotes: true }), /locked/);
  assert.deepEqual([selections.length, rates.length, hands.length], [0, 0, 0]);
});

test("production pending Start locks immediately and queued setters recheck before mutation", async () => {
  const { host, selections, rates } = harness();
  host.menuStarting = true;
  assert.equal(host.getWorkoutModifiersSnapshot().locked, true);
  await assert.rejects(() => host.setWorkoutModifiers({ seated: true }), /locked/);
  host.menuStarting = false;
  let release;
  host.lifecycleIntentTail = new Promise(resolve => { release = resolve; });
  const queued = host.setWorkoutModifiers({ seated: true });
  host.menuStarting = true;
  release();
  await assert.rejects(queued, /locked/);
  assert.deepEqual(host.workoutModifiers, defaultWorkoutModifiers);
  assert.deepEqual([selections.length, rates.length], [0, 0]);
});

test("production Stop unlocks modifiers while retaining every selected choice", async () => {
  const { host, setState } = harness();
  const choices = { seated: true, oneHanded: "right", speed: 1.25, mirror: false, noObstacles: true, noBombs: true, ghostNotes: true };
  await host.setWorkoutModifiers(choices);
  setState("paused_manual"); host.sessionStartRequested = true;
  assert.equal(host.getWorkoutModifiersSnapshot().locked, true);
  host.stop = method("stop", { aeroGameMediaLeaseCoordinator: { async release() {}, snapshot: () => ({}) } });
  await host.stop();
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, ...choices, seated: false, locked: false });
  await host.setWorkoutModifiers({});
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, locked: false });
});

for (const dependency of ["input", "audio"]) test(`production missing nondefault ${dependency} support rejects before choices or chart mutation`, async () => {
  const { host, graph, selected, selections, rates, hands } = harness();
  if (dependency === "input") delete graph.input.setActiveHand;
  else delete graph.audio.setPlaybackRate;
  const before = host.getWorkoutModifiersSnapshot(), chart = selected();
  await assert.rejects(() => host.setWorkoutModifiers(dependency === "input" ? { oneHanded: "left", noBombs: true } : { speed: .75, noBombs: true }), dependency === "input" ? /[Hh]and.*support.*unavailable/ : /[Ss]peed.*support.*unavailable/);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.equal(selected(), chart);
  assert.deepEqual([selections.length, rates.length, hands.length], [0, 0, 0]);
});

test("production default 1x supports older audio without playback-rate API", async () => {
  const { host, graph, selections } = harness();
  delete graph.audio.setPlaybackRate;
  await host.setWorkoutModifiers({ noBombs: true });
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, noBombs: true, locked: false });
  assert.deepEqual(selections.at(-1).options.modifierIds, ["authored_custom", "no_bombs"]);
});

test("production failed selection rolls playback rate back and preserves accepted choices/input", async () => {
  const { host, graph, rates, hands, selected } = harness();
  await host.setWorkoutModifiers({ speed: .75, oneHanded: "left", ghostNotes: true });
  const before = host.getWorkoutModifiersSnapshot(), chart = selected(), handCount = hands.length;
  const failure = new Error("actual content selection refused");
  graph.content.selectVariant = async () => { throw failure; };
  await assert.rejects(() => host.setWorkoutModifiers({ speed: 1.25, oneHanded: "right" }), error => error === failure);
  assert.deepEqual(rates.slice(-2), [1.25, .75]);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.equal(selected(), chart);
  assert.equal(hands.length, handCount);
});

test("production native audio rate refusal precedes chart and choices mutation", async () => {
  const { host, graph, selections } = harness();
  const before = host.getWorkoutModifiersSnapshot();
  graph.audio.setPlaybackRate = () => { throw new Error("pitch-preserving rate unavailable"); };
  await assert.rejects(() => host.setWorkoutModifiers({ speed: 1.25, noObstacles: true }), /pitch-preserving rate unavailable/);
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), before);
  assert.equal(selections.length, 0);
});

// Same measured T-pose geometry/cadence used by the producer's existing
// validate-body-grid-service.js. The actual producer computes and owns all
// calibration state; no injected calibration/model or replacement reducer.
function calibrateInput(input, start = 0) {
  const points = { nose: [.5, .3], left_shoulder: [.6, .4], right_shoulder: [.4, .4], left_elbow: [.7, .4], right_elbow: [.3, .4], left_wrist: [.8, .4], right_wrist: [.2, .4] };
  for (let offset = 0; offset <= 2250; offset += 250) input.processPoseSample({
    sourceId: "workout-camera", timestampMs: start + offset, mirrored: true,
    landmarks: Object.entries(points).map(([name, [x, y]]) => ({ name, x, y, confidence: .95 }))
  });
  assert.ok(input.getSnapshot().calibration.calibrationId, "actual input completed measured calibration hold");
  assert.equal(input.getSnapshot().tracking.freshCalibrationRequired, false);
  assert.ok(input.getCalibrationModel().calibratedArmMetrics, "actual producer computed arm metrics");
}

test("production retired Seated input leaves actual committed calibration unchanged", async () => {
  const { host, graph, selections } = harness();
  calibrateInput(graph.input);
  const before = graph.input.getSnapshot(), model = graph.input.getCalibrationModel();
  for (const seated of [true, false, true]) {
    await host.setWorkoutModifiers({ seated });
    assert.equal(host.getWorkoutModifiersSnapshot().seated, false);
    assert.equal(graph.input.getSnapshot(), before, "retired choice is not a calibration transition");
    assert.deepEqual(graph.input.getCalibrationModel(), model);
    assert.equal(graph.input.getSnapshot().tracking.freshCalibrationRequired, false);
    assert.equal(selections.at(-1).options.modifierIds.includes("seated"), false);
  }
});

test("production retired Seated input needs no reset API and preserves other choices", async () => {
  const { host, graph, selections } = harness();
  delete graph.input.resetCalibration;
  await host.setWorkoutModifiers({ seated: true, noBombs: true });
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, noBombs: true, locked: false });
  assert.deepEqual(selections.at(-1).options.modifierIds, ["authored_custom", "no_bombs"]);
});

test("production idle choice updates clear old knee/Mixed preparation and authored presentation before reconfigure", async () => {
  const { host, presentations, setState } = harness();
  setState("stopped");
  host.preparedKneeContent = { stale: "knee" };
  host.preparedAuthoredTransitions = { stale: "mixed" };
  host.authoredEquipmentFrameKey = "outgoing-mode-frame";
  let configurations = 0;
  host.configureGameplayFromContent = () => {
    configurations++;
    assert.equal(host.preparedKneeContent, null);
    assert.equal(host.preparedAuthoredTransitions, null);
    assert.equal(host.authoredEquipmentFrameKey, null);
    assert.equal(presentations.at(-1), null, "old authored presentation clears before any ordinary reconfiguration");
  };
  await host.setWorkoutModifiers({ noObstacles: true });
  assert.equal(host.preparedKneeContent, null);
  assert.equal(host.preparedAuthoredTransitions, null);
  assert.equal(host.authoredEquipmentFrameKey, null);
  assert.equal(presentations.at(-1), null);
  assert.equal(configurations, 1);
});

test("production locked is always Boolean and pending Start locks without a committed run", () => {
  const { host, setState } = harness();
  for (const state of ["idle", "stopped", "completed"]) {
    setState(state);
    host.sessionStartRequested = false;
    host.menuStarting = false;
    assert.equal(host.getWorkoutModifiersSnapshot().locked, false);
    host.pendingSessionActionOrdinal = 8;
    host.pendingSessionAction = "start";
    assert.equal(host.getWorkoutModifiersSnapshot().locked, true);
    host.pendingSessionActionOrdinal = 0;
    host.pendingSessionAction = "";
  }
  host.sessionStartRequested = undefined;
  host.menuStarting = undefined;
  assert.equal(host.getWorkoutModifiersSnapshot().locked, false, "not undefined before lifecycle fields initialize");
});

function variantSelectionHarness() {
  const h = harness(), { host, graph, selections } = h;
  const variants = [
    { variantId: "ordinary-flow", mode: "flow", rulesetId: gameplayRulesetIds.flow, modifierIds: [], recipeId: null },
    { variantId: "ordinary-boxing", mode: "boxing", rulesetId: gameplayRulesetIds.boxingCollider, modifierIds: [], recipeId: null }
  ];
  let selected = variants[0];
  graph.content.getSnapshot = () => ({ state: "ready", packageId: "song", variants, selectedVariant: selected, resolvedEvents: [] });
  graph.content.selectVariant = async (id, options) => {
    selections.push({ id, options });
    const target = variants.find(entry => entry.variantId === id);
    assert.ok(target, "ordinary content selection names a real fixture variant");
    selected = { ...target, modifierIds: [...options.modifierIds], provenance: { baseVariantId: id, requestedModifierIds: [...options.modifierIds] } };
  };
  graph.audio.getSource = () => null;
  graph.audio.getStatus = () => ({ state: "empty", positionSeconds: 0, durationSeconds: 0 });
  host.desiredGameSetup = defaultAeroGameSetupSnapshot;
  host.selectedScoringClockMinimum = method("selectedScoringClockMinimum", { gameplayRulesetIds, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, scoringClockMinimumDurationSeconds, isBoxingColliderRulesetId });
  host.performSelectVariant = method("performSelectVariant", { ...imports, conversionRecipeIds });
  host.recoverFailedContentConfiguration = error => { throw error; };
  return { ...h, selected: () => selected };
}

test("production selectGameplayAxes configures prior cached content without requesting a session", async () => {
  const { host, graph, selections, setState } = variantSelectionHarness();
  setState("calibrating"); // Observed returning runtime state; not native readiness.
  const configurations = [];
  graph.profiles = { getActive: () => ({ identity: { profileId: "cached-selection" }, settings: {} }) };
  graph.gameplay.configureContent = (...args) => configurations.push(args);
  host.extendSelectedScoringClock = () => {}; host.applyGameSetup = () => {};
  for (const name of ["authoredTransitionsForContent", "preparedKneeForContent", "gameplayContentPurpose"]) host[name] = method(name);
  host.configureGameplayFromContent = method("configureGameplayFromContent", { gameplayRulesetIds, gameplayFlowColliderSettings, gameplayBoxingColliderSettings, isBoxingColliderRulesetId });
  host.selectGameplayAxes = method("selectGameplayAxes", { rulesetIds, boxingGameplayRulesetIds, flowGameplayRulesetIds, conversionRecipeIds, isBoxingColliderRulesetId, preferredBoxingColliderVariant, exactGameplayVariant });
  await host.selectGameplayAxes(gameplayRulesetIds.boxingCollider, conversionRecipeIds[0]);
  assert.equal(host.sessionStartRequested, false, "mode choice never admits a workout");
  assert.equal(host.menuStarting, false);
  assert.equal(selections.length, 1);
  assert.equal(configurations.length, 1, "actual Root path reaches configureContent, not startRun");
  assert.equal(configurations[0][0].selectedVariant.variantId, "ordinary-boxing");
  assert.equal(configurations[0][1], undefined, "ordinary fresh configuration, not future-only swap");
});

test("production ordinary Flow to Boxing to Flow selection reapplies seven-field choices without forcing knees", async () => {
  const { host, graph, selections, selected } = variantSelectionHarness();
  const choices = { seated: true, oneHanded: "left", speed: .75, mirror: false, noObstacles: true, noBombs: true, ghostNotes: true };
  await host.setWorkoutModifiers(choices);
  const accepted = host.getWorkoutModifiersSnapshot();
  // Deliberately stale global IDs in a caller's prior selection must not beat
  // accepted choices. Non-workout caller IDs remain the content owner's input.
  const requested = Object.freeze(["authored_custom", "mirror", "one_handed_right", "seated", "speed_fast"]);
  for (const [id, mode] of [["ordinary-flow", "flow"], ["ordinary-boxing", "boxing"], ["ordinary-flow", "flow"]]) {
    await host.enqueueLifecycleIntent("variant-select", owner => host.performSelectVariant(id, requested, owner));
    const selection = selections.at(-1);
    assert.deepEqual(selection, { id, options: { modifierIds: ["authored_custom", ...workoutModifierIds(normalizeWorkoutModifiers(choices), mode)].sort() } });
    assert.equal(selected().mode, mode);
    assert.equal(selected().modifierIds.includes("no_bombs"), mode === "flow");
    assert.equal(selected().modifierIds.includes("knee_drop_upper_body_v1"), false, "ordinary choices never force a knee stream");
    assert.equal(selected().modifierIds.includes("knee_strikes"), false);
    assert.deepEqual(host.getWorkoutModifiersSnapshot(), accepted, "mode applicability never erases desired noBombs or other fields");
  }
  assert.equal(graph.content.getSnapshot().selectedVariant.mode, "flow");
  assert.deepEqual(requested, ["authored_custom", "mirror", "one_handed_right", "seated", "speed_fast"], "caller-owned IDs remain unchanged");
});

test("production recorded Test selection preserves captured IDs rather than applying global defaults", async () => {
  const { host, selections, selected } = variantSelectionHarness();
  assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, locked: false });
  host.recordedTestPrepared = { capture: { id: "recorded-modifier-capture" } };
  const capturedIds = Object.freeze(["authored_custom", "no_bombs", "one_handed_right", "seated", "speed_fast"]);
  for (const id of ["ordinary-flow", "ordinary-boxing", "ordinary-flow"]) {
    await host.enqueueLifecycleIntent("recorded-variant-select", owner => host.performSelectVariant(id, capturedIds, owner));
    assert.deepEqual(selections.at(-1), { id, options: { modifierIds: capturedIds } });
    assert.deepEqual(selected().modifierIds, capturedIds, "recorded content's IDs are not filtered by global choice applicability");
    assert.deepEqual(host.getWorkoutModifiersSnapshot(), { ...defaultWorkoutModifiers, locked: false }, "recorded selection never rewrites next-run choices");
  }
});

// Visibility/lease use the real public SDK's initial session and pause/stop.
// Synthetic DOM/media boundaries record quiescence; they do not grant readiness.
function lifecyclePauseHarness(t, { session = {}, content = {}, pending = {}, legacy = false } = {}) {
  const sdk = createAeroGameplaySessionCoordinator({ instanceId: 'empty-lifecycle', sessionId: 'empty-lifecycle' });
  t.after(() => sdk.destroy());
  const initial = sdk.getSnapshot(), events = [], document = { hidden: true };
  const lease = new AeroGameMediaLeaseCoordinator();
  let beforePause = Object.keys(session).length ? session : null;
  const graph = {
    gameplay: { ...sdk,
      getSnapshot: () => beforePause ? { ...sdk.getSnapshot(), session: { ...sdk.getSnapshot().session, ...beforePause } } : sdk.getSnapshot(),
      pause(timestamp, reason) { events.push(['pause', reason]); beforePause = null; return sdk.pause(timestamp, reason); },
      resume() { assert.fail('lifecycle must never automatically resume'); }
    },
    content: { getSnapshot: () => ({ state: 'idle', packageId: null, ...content }) },
    video: { setDocumentHidden: hidden => events.push(['video-hidden', hidden]),
      pauseForLease: () => events.push('video-lease-pause'), pause: () => events.push('video-pause'),
      activateLease() {}, releaseLease() {}, getRetainedCameraStream: () => null },
    audio: { async setDocumentHidden(hidden) { events.push(['audio-hidden', hidden]); },
      async pauseForLease() { events.push('audio-lease-pause'); }, async stop() { events.push('audio-stop'); },
      async activateLease() {}, async releaseLease() {} },
    cv: { async stop() { events.push('cv-stop'); } },
    renderer: { endXrPresentation() { assert.fail('lifecycle cannot end menu XR'); } }
  };
  const host = {
    graph, instanceId: 'empty-lifecycle', connectedGeneration: 1, visibilityGeneration: 0,
    workoutModifiers: defaultWorkoutModifiers, sessionStartRequested: false, pendingSessionAction: '',
    menuStarting: false, pendingLibrarySelection: null, transportIntentTail: Promise.resolve(),
    sessionActionGeneration: 0, sessionGeneration: 0, environmentLoadNeedsReconcile: false,
    assertConnected() {}, getSnapshot: () => sdk.getSnapshot(),
    isCurrent: (generation, candidate) => generation === 1 && candidate === graph,
    stopPreview: () => events.push('preview-stop'), stopFrameLoop: () => events.push('frame-stop'),
    detachPrivateCameraPresentation: () => events.push('camera-detach'),
    synchronizePausedClock: () => events.push('paused-clock'), syncContentPlayback() {},
    measureContainer() {}, publish() {}, observeEnvironmentLoad() {},
    attachRetainedCamera() { events.push('camera-attach'); }, videoElement: () => ({}),
    async startCv() { events.push('cv-start'); }, syncAudioForGameplay() {}, startFrameLoop() {},
    finishAdaptiveSong() {}, resetTestEquipmentAuthoringState() {}, syncAuthoredTransitionPresentation() {},
    exitVr() { assert.fail('lifecycle cannot exit native XR'); },
    ...pending
  };
  const injected = { document, aeroGameMediaLeaseCoordinator: lease };
  host.shouldPauseLifecycleSession = legacy ? () => true : method('shouldPauseLifecycleSession');
  for (const name of ['applyVisibility', 'bindLease', 'stop']) host[name] = method(name, injected);
  host.getWorkoutModifiersSnapshot = method('getWorkoutModifiersSnapshot', { defaultWorkoutModifiers });
  host.bindLease();
  return { host, graph, sdk, initial, events, document, lease };
}

for (const caller of ['visibility', 'lease']) test(`legacy ${caller} lifecycle pause reproduces empty native paused_manual modifier lock`, async t => {
  const f = lifecyclePauseHarness(t, { legacy: true });
  assert.equal(f.sdk.getSnapshot().session.state, 'idle');
  assert.equal(f.host.getWorkoutModifiersSnapshot().locked, false);
  if (caller === 'visibility') await f.host.applyVisibility(); else await f.host.leaseParticipant.pauseForLease();
  const session = f.sdk.getSnapshot().session;
  assert.equal(session.state, 'paused_manual');
  for (const id of ['packageId', 'chartId', 'rulesetId', 'recipeId']) assert.equal(session[id], null);
  assert.equal(session.pauseReason, caller === 'visibility' ? 'document_hidden' : 'media_lease_transferred');
  assert.equal(f.host.getWorkoutModifiersSnapshot().locked, true);
  // Actual Root public stop remains a live recovery; it never closes menu XR.
  await f.host.stop();
  assert.equal(f.sdk.getSnapshot().session.state, 'completed');
  assert.equal(f.host.getWorkoutModifiersSnapshot().locked, false);
  assert.ok(f.events.includes('audio-stop')); assert.ok(f.events.includes('video-pause'));
});

for (const caller of ['visibility', 'lease']) test(`empty native idle remains unlocked across ${caller} while media quiesces`, async t => {
  const f = lifecyclePauseHarness(t);
  const readiness = { calibrationId: f.initial.session.calibrationId, safety: f.initial.safety, countdown: f.initial.countdown };
  assert.equal(f.host.shouldPauseLifecycleSession(), false);
  if (caller === 'visibility') {
    await f.host.applyVisibility(); f.document.hidden = false; await f.host.applyVisibility();
    assert.deepEqual(f.events.filter(event => Array.isArray(event) && event[0].endsWith('-hidden')), [['video-hidden', true], ['audio-hidden', true], ['video-hidden', false], ['audio-hidden', false]]);
    assert.ok(f.events.includes('preview-stop'));
  } else {
    await f.host.leaseParticipant.pauseForLease();
    assert.ok(f.events.includes('audio-lease-pause')); assert.ok(f.events.includes('video-lease-pause'));
  }
  assert.ok(f.events.includes('cv-stop')); assert.ok(f.events.includes('frame-stop'));
  assert.ok(!f.events.some(event => Array.isArray(event) && event[0] === 'pause'));
  assert.equal(f.sdk.getSnapshot().session.state, 'idle');
  assert.equal(f.host.getWorkoutModifiersSnapshot().locked, false);
  assert.deepEqual({ calibrationId: f.sdk.getSnapshot().session.calibrationId, safety: f.sdk.getSnapshot().safety, countdown: f.sdk.getSnapshot().countdown }, readiness);
});

const lifecycleActiveCases = [
  ...['calibrating', 'countdown', 'playing', 'paused_manual', 'paused_tracking'].map(state => ({ name: state, session: { state } })),
  ...['packageId', 'chartId', 'rulesetId', 'recipeId'].map(id => ({ name: `configured ${id}`, session: { [id]: 'configured' } })),
  { name: 'visual Test', session: { purpose: 'visual_test' } },
  { name: 'loading content', content: { state: 'loading' } },
  { name: 'configured content', content: { state: 'ready', packageId: 'configured' } },
  ...[{ sessionStartRequested: true }, { pendingSessionAction: 'start' }, { menuStarting: true }, { pendingLibrarySelection: Promise.resolve(null) }].map(pending => ({ name: Object.keys(pending)[0], pending }))
];
for (const caller of ['visibility', 'lease']) for (const scenario of lifecycleActiveCases) test(`${caller} retains native pause and modifier lock for ${scenario.name}`, async t => {
  const f = lifecyclePauseHarness(t, scenario);
  assert.equal(f.host.shouldPauseLifecycleSession(), true);
  if (caller === 'visibility') await f.host.applyVisibility(); else await f.host.leaseParticipant.pauseForLease();
  assert.equal(f.sdk.getSnapshot().session.state, 'paused_manual');
  assert.equal(f.host.getWorkoutModifiersSnapshot().locked, true);
  assert.equal(f.events.filter(event => Array.isArray(event) && event[0] === 'pause').length, 1);
  if (caller === 'visibility') {
    f.document.hidden = false; await f.host.applyVisibility();
    assert.equal(f.sdk.getSnapshot().session.state, 'paused_manual', 'return never automatically resumes a real session');
  }
});
