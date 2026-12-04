// @ts-check
// Source-only regression: execute the native methods, not a duplicate continuation implementation.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const between = (start, end) => {
  const index = source.indexOf(start);
  assert.notEqual(index, -1, start);
  const stop = source.indexOf(end, index);
  assert.notEqual(stop, -1, end);
  return source.slice(index, stop);
};
function fixture({ xr = true, prepared: hasPrepared = true } = {}) {
  const tasks = [], events = [], hud = [];
  let now = 100, freshnessCalls = 0, freshness = async () => true;
  const methods = [
    between("  runHostedFlatFrame(", "  /** One completion"),
    between("  updateHostedCompletion(", "  /**\n   * End a hosted run"),
    between("  async endHostedPlay(", "  /** The PlayCanvas module"),
    between("  releaseHostedVr(", "  /** Re-attach"),
    between("  runXrFrame(", "  /** Controllers first"),
    between("  pollXrButtons(", "  /** The in-world HUD"),
    between("  syncXrHud(", "  /**\n   * Camera-free Play"),
    between("  async stop()", "  reset()"),
    between("  configureGameplayFromContent(", "  gameplayContentPurpose()"),
    between("  async startSession(", "  /** Await the initial action-owned audio")
  ].join("\n");
  const { Native, families } = vm.runInNewContext(`const preparedNextFamilies = new WeakMap(); class Native { ${methods} }; ({Native, families: preparedNextFamilies});`, {
    Symbol, JSON, performance: { now: () => now }, document: { hidden: false },
    setTimeout: (callback) => { tasks.push(callback); },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    comboMultiplierLabel: () => "x1",
    // Parent owns the actual freshness implementation; this stub supplies its record-or-null contract.
    freshNextFamily: async (current) => { assert.equal(current, game); freshnessCalls++; const result = await freshness(); return result === true ? prepared : result || null; },
    gameplayRulesetIds: { flow: "flow", boxingColliderKnee: "knee" }, isBoxingColliderRulesetId: () => false,
    playableContent: () => true, XR_PLAY_START_REQUEST: {},
    aeroGameMediaLeaseCoordinator: { async release() {}, snapshot: () => ({ generation: 1 }), async requestActionResources() { return { generation: 1 }; } }
  });
  const snapshot = { session: { state: "completed", purpose: "play", packageId: "current" }, scorePartitions: [{ score: 456, combo: 7, maxCombo: 9, hits: 10, misses: 1 }], countdown: { value: 3 } };
  const authoringSnapshot = {}, controller = new AbortController(), host = { app: { xr: { session: {} } }, camera: {} };
  const content = { state: "ready", packageId: "current", selectedVariant: { rulesetId: "fixture" }, resolvedEvents: [] };
  const graph = {
    content: { getSnapshot: () => content }, profiles: { getActive: () => ({ identity: {}, settings: {} }) },
    authoring: { getSnapshot: () => authoringSnapshot },
    gameplay: { getSnapshot: () => snapshot, stop() { snapshot.session.state = "stopped"; }, setLeaseSnapshot() {},
      configureContent(configuration) { snapshot.session = { packageId: configuration.packageId, state: "idle", purpose: "play" }; },
      requestStart() { snapshot.session.state = "countdown"; }
    },
    audio: { async stop() {} }, cv: { async stop() {} }, video: { pause() {} },
    renderer: { parkHosted() { events.push("park"); }, setXrHud(value) { hud.push(value); } }
  };
  const game = new Native();
  const presentation = { generation: 1, recentred: true, mode: "flow", fadeInFromMs: null, playCalibrationId: null };
  Object.assign(game, {
    graph, connectedGeneration: 1, sessionGeneration: 2, hostedAttachSessionGeneration: 1,
    hostedVr: xr ? host : null, hostedFlat: xr ? null : host, hostedPlayEnding: false,
    hostedCompletedAtMs: null, hostedCompletion: null, hostedContinuationFeedback: null,
    libraryView: { selectedCollectionId: "current", selectedPackageId: "current" }, librarySelectionGeneration: 3,
    xrPresentation: presentation, frameTimer: 1, sessionInputKind: "xr", sessionStartRequested: true, xrHudKey: "", hostedXrHudVisible: true,
    lastAthleteResult: null, isConnected: true, lifecycle: "connected", transportIntentTail: Promise.resolve(), sessionActionGeneration: 1,
    isCurrent(generation, current) { return generation === this.connectedGeneration && current === this.graph; },
    boxingReprocessSettings: () => ({ spacing: 1 }), runDisplayFrame() { events.push("frame"); },
    observeEnvironmentLoad() {}, renderGameplay() {}, equipmentModeForSession: () => "flow", pollXrButtons() {}, syncAthleteDevOverlay() {},
    finishAdaptiveSong(reason) { events.push(`rating:${reason}`); this.lastAthleteResult = { rating: "final" }; },
    stopFrameLoop() {}, syncVrButton() {}, dispatchEvent(event) { events.push(event); },
    assertConnected() {}, resetTestEquipmentAuthoringState() {}, detachPrivateCameraPresentation() {}, videoElement() {}, syncContentPlayback() {}, publish() {}, getSnapshot: () => snapshot,
    desiredGameSetup: {}, extendSelectedScoringClock() {}, applyGameSetup() {}, renderPresenters() {}, stopPreview() {},
    enqueueLifecycleIntent(kind, work) { return Promise.resolve(work({ graph })); }, async prepareAdaptiveSong() { return null; },
    isActionIntentOwner: () => true, isSessionCurrent: () => true, sessionActionIntentOrdinal: 0,
    async ensureEquipmentConfigIdentity() {}, invalidateVisualTestInteraction() {}, beginXrCapture() {}, async commitInitialAudioForAction() {},
    endPlayMovementRecording() {}, startFrameLoop() {}
  });
  const prepared = { graph, generation: 1, signal: controller.signal, settings: JSON.stringify(game.boxingReprocessSettings()),
    authoringSnapshot, libraryView: game.libraryView, librarySelectionGeneration: 3,
    token: {}, librarySnapshot: {}, persistenceToken: {}, selection: { collectionId: "next", packageId: "next-easy" }, collectionId: "next",
    entries: [{ handle: { packageId: "next-easy" } }, { handle: { packageId: "next-hard" } }]
  };
  if (hasPrepared) families.set(game, prepared);
  const frame = () => xr ? game.runXrFrame(graph, presentation) : game.runHostedFlatFrame(graph, 1);
  const flush = async () => { while (tasks.length) await tasks.shift()(); };
  return { game, graph, snapshot, content, prepared, controller, host, frame, flush, tasks, events, hud, families,
    time(value) { now = value; }, freshness(value) { freshness = value; }, calls: () => freshnessCalls };
}
const ended = (f) => f.events.filter((event) => event?.type === "aerobeat-hosted-play-end");

for (const xr of [false, true]) test(`native ${xr ? "XR" : "flat"} ready family skips only dwell, defers final rating and hosted end once`, async () => {
  const f = fixture({ xr });
  f.frame(); f.frame();
  assert.equal(f.calls(), 0, "no persistence work in frame");
  assert.equal(ended(f).length, 0);
  assert.equal(f.events.some((event) => typeof event === "string" && event.startsWith("rating:")), false);
  assert.equal(f.tasks.length, 1, "one completion check, not one async job per frame");
  await f.flush();
  assert.equal(f.calls(), 1);
  assert.equal(ended(f).length, 1);
  const end = ended(f)[0];
  assert.equal(end.detail.reason, "completed");
  assert.equal(end.detail.summary.score, 456);
  assert.equal(end.detail.summary.athlete.rating, "final");
  assert.ok(f.events.indexOf("rating:completed") < f.events.indexOf("park"));
  assert.ok(f.events.indexOf("park") < f.events.indexOf(end));
  f.frame(); await f.flush();
  assert.equal(ended(f).length, 1);
});

for (const scenario of ["terminal", "missing-token", "missing-seam", "partial", "stale", "foreign", "failed", "test"]) test(`${scenario} retains the exact terminal dwell`, async () => {
  const f = fixture({ prepared: scenario !== "terminal" });
  // Missing persistence seam/token are reported as null by the parent's shared helper.
  if (scenario === "missing-token" || scenario === "missing-seam") f.freshness(async () => false);
  if (scenario === "partial") f.prepared.librarySnapshot = null;
  if (scenario === "stale") f.freshness(async () => false);
  if (scenario === "foreign") f.freshness(async () => ({ ...f.prepared }));
  if (scenario === "failed") f.freshness(async () => { throw new Error("unavailable"); });
  if (scenario === "test") f.snapshot.session.purpose = "visual_test";
  f.frame(); await f.flush();
  assert.equal(ended(f).length, 0);
  f.time(1600); f.frame(); await f.flush();
  assert.equal(ended(f).length, 0, "1500 ms itself does not end");
  f.time(1601); f.frame(); f.frame();
  assert.equal(ended(f).length, 0, "terminal end also stays deferred");
  await f.flush();
  assert.equal(ended(f).length, 1);
  assert.equal(f.game.hostedContinuationFeedback, null);
  assert.ok(f.calls() <= 1);
});

for (const scenario of ["abort", "family", "connection", "session", "library", "selection-generation", "host", "stop"]) test(`pending freshness cannot continue after ${scenario} changes`, async () => {
  const f = fixture(); let resolve;
  f.freshness(() => new Promise((done) => { resolve = done; }));
  f.frame();
  const checking = f.tasks.shift()();
  assert.equal(f.calls(), 1);
  if (scenario === "abort") f.controller.abort();
  if (scenario === "family") f.families.set(f.game, { ...f.prepared });
  if (scenario === "connection") f.game.connectedGeneration++;
  if (scenario === "session") f.game.sessionGeneration++;
  if (scenario === "library") f.game.libraryView = { ...f.game.libraryView };
  if (scenario === "selection-generation") f.game.librarySelectionGeneration++;
  if (scenario === "host") f.game.hostedVr = { ...f.host };
  if (scenario === "stop") await f.game.stop();
  resolve(true); await checking; await f.flush();
  assert.equal(ended(f).length, 0);
  assert.equal(f.game.hostedContinuationFeedback, null);
});

test("slow freshness cannot delay terminal completion or fire twice after it", async () => {
  const f = fixture(); let resolve;
  f.freshness(() => new Promise((done) => { resolve = done; }));
  f.frame(); const checking = f.tasks.shift()();
  f.time(1601); f.frame(); await f.flush();
  assert.equal(ended(f).length, 1);
  resolve(true); await checking;
  assert.equal(ended(f).length, 1);
  assert.equal(f.game.hostedContinuationFeedback, null);
});

for (const change of ["stop", "replacement"]) test(`queued terminal end cannot end ${change}`, async () => {
  const f = fixture({ prepared: false });
  f.frame(); await f.flush(); f.time(1601); f.frame();
  assert.equal(f.tasks.length, 1);
  if (change === "stop") await f.game.stop(); else f.game.sessionGeneration++;
  await f.flush();
  assert.equal(ended(f).length, 0);
});

test("old completed state at hosted attach does not schedule an end", async () => {
  const f = fixture(); f.game.hostedAttachSessionGeneration = f.game.sessionGeneration;
  f.frame(); await f.flush(); f.time(10000); f.frame(); await f.flush();
  assert.equal(f.calls(), 0); assert.equal(ended(f).length, 0);
});

test("Song complete and outgoing score remain beside every real next-countdown value; first countdown unchanged", async () => {
  const f = fixture();
  f.frame(); await f.flush();
  f.game.hostedVr = f.host; f.game.sessionGeneration++;
  f.game.libraryView = { selectedCollectionId: "next", selectedPackageId: "next-hard" };
  f.snapshot.session.state = "countdown"; f.snapshot.scorePartitions[0].score = 0;
  f.game.xrLoadingLabel = "Preparing";
  for (const value of [3, 2, 1]) {
    f.snapshot.countdown.value = value; f.game.syncXrHud(f.graph);
    assert.deepEqual(Array.from(f.hud.at(-1).lines), [String(value), "Song complete", "Score 456"]);
    assert.equal(f.hud.at(-1).emphasis, "countdown");
    assert.equal(f.snapshot.countdown.value, value, "HUD never rewrites countdown");
  }
  f.game.xrLoadingLabel = ""; f.snapshot.session.state = "playing"; f.game.syncXrHud(f.graph);
  assert.equal(f.game.hostedContinuationFeedback, null);
  f.snapshot.session.state = "countdown"; f.game.syncXrHud(f.graph);
  assert.deepEqual(Array.from(f.hud.at(-1).lines), ["1"]);
  const first = fixture({ prepared: false });
  first.snapshot.session.state = "countdown"; first.game.syncXrHud(first.graph);
  assert.deepEqual(Array.from(first.hud.at(-1).lines), ["3"]);
});

for (const adaptiveSibling of [false, true]) test(`actual content retirement${adaptiveSibling ? " plus adaptive sibling retirement" : ""} and actual Start bind the first next countdown`, async () => {
  const f = fixture(); f.frame(); await f.flush();
  const outgoingGeneration = f.game.sessionGeneration;
  f.game.hostedVr = f.host;
  for (const packageId of adaptiveSibling ? ["next-easy", "next-hard"] : ["next-easy"]) {
    f.game.libraryView = { selectedCollectionId: "next", selectedPackageId: packageId };
    f.content.packageId = packageId;
    f.game.configureGameplayFromContent(false, "play");
    assert.equal(f.snapshot.session.packageId, packageId);
    f.game.syncXrHud(f.graph); // The idle content-install frames must not discard pending feedback.
    assert.notEqual(f.game.hostedContinuationFeedback, null);
    assert.equal(f.game.hostedContinuationFeedback.countdownGeneration, null);
  }
  await f.game.startSession("play", { input: "xr" });
  assert.equal(f.game.sessionGeneration, outgoingGeneration + (adaptiveSibling ? 3 : 2));
  assert.equal(f.snapshot.session.state, "countdown");
  f.game.syncXrHud(f.graph);
  assert.deepEqual(Array.from(f.hud.at(-1).lines), ["3", "Song complete", "Score 456"]);
  assert.equal(f.game.hostedContinuationFeedback.countdownGeneration, f.game.sessionGeneration);
  // Even the same selected package cannot reuse a countdown already bound to another start.
  await f.game.startSession("play", { input: "xr" });
  f.game.syncXrHud(f.graph);
  assert.equal(f.game.hostedContinuationFeedback, null);
  assert.deepEqual(Array.from(f.hud.at(-1).lines), ["3"]);
});

test("host-owned XR HUD clears and restores identical Pause text through the native cache", () => {
  const f = fixture(); f.snapshot.session.state = "paused_manual";
  f.frame();
  const stock = structuredClone(f.hud.at(-1));
  assert.ok(stock.lines[0].startsWith("Paused"));
  assert.equal(stock.lines[3], "B / Y: menu");
  f.game.setHostedXrHudVisible(false);
  assert.equal(f.hud.at(-1), null);
  const hiddenWrites = f.hud.length;
  f.game.setHostedXrHudVisible(false);
  for (let i = 0; i < 10; i++) f.frame();
  assert.equal(f.hud.length, hiddenWrites, "no per-frame competing renderer writes");
  f.game.setHostedXrHudVisible(true);
  assert.deepEqual(structuredClone(f.hud.at(-1)), stock, "same paused payload must repaint after null");
  f.game.setHostedXrHudVisible(false);
  f.snapshot.session.state = "countdown";
  for (const value of [3, 2, 1]) { f.snapshot.countdown.value = value; f.frame(); assert.equal(f.hud.at(-1), null); }
  f.game.setHostedXrHudVisible(true);
  assert.equal(f.hud.at(-1).lines[0], "1");
  assert.equal(f.tasks.length, 0);
});

test("initial calibration stays native and non-hosted XR ignores hosted-only HUD visibility", () => {
  const f = fixture(); f.snapshot.session.state = "calibrating"; f.frame();
  assert.equal(f.hud.at(-1).lines[0], "Get ready");
  f.game.hostedVr = null; f.game.hostedFlat = null;
  f.snapshot.session.state = "paused_manual";
  f.game.setHostedXrHudVisible(false); f.frame();
  assert.ok(f.hud.at(-1).lines[0].startsWith("Paused"));
  assert.equal(f.hud.at(-1).lines[3], "B / Y: exit VR");
});

test("host end/release and disconnected teardown restore default native HUD ownership", async () => {
  const f = fixture(); f.snapshot.session.state = "paused_manual";
  f.game.setHostedXrHudVisible(false);
  await f.game.endHostedPlay("stopped");
  assert.equal(f.game.hostedXrHudVisible, true);
  assert.equal(f.game.hostedVr, null);
  f.game.setHostedXrHudVisible(false); f.game.releaseHostedVr();
  assert.equal(f.game.hostedXrHudVisible, true, "release resets even without a remaining host");
  const teardown = vm.runInNewContext(`({${between("  teardown(finalState)", "  assertConnected()")}}).teardown`);
  f.game.lifecycle = "disconnected"; f.game.setHostedXrHudVisible(false);
  teardown.call(f.game, "destroyed");
  assert.equal(f.game.hostedXrHudVisible, true);
  assert.equal(f.game.lifecycle, "destroyed");
});

test("hidden hosted HUD does not bypass native B/Y, A/X, stick or held-menu polling", async () => {
  const f = fixture(), actions = [];
  delete f.game.pollXrButtons; // Exercise the real extracted native poller, not the default fixture stub.
  let buttons = {};
  f.graph.renderer.getXrButtons = () => buttons;
  f.game.vrEligible = () => true;
  f.game.pause = async (reason) => { actions.push(reason); f.snapshot.session.state = "paused_manual"; };
  f.game.resume = async () => { actions.push("resume"); f.snapshot.session.state = "countdown"; };
  f.game.exitVr = async () => { actions.push("exit"); };
  f.game.endHostedPlay = async (reason) => { actions.push(reason); };
  f.snapshot.session.state = "countdown"; f.game.setHostedXrHudVisible(false);
  buttons = { right: { secondary: true } }; f.frame();
  assert.deepEqual(actions, ["xr_controller"]); assert.equal(f.hud.at(-1), null);
  buttons = {}; f.frame(); buttons = { left: { primary: true } }; f.frame();
  assert.deepEqual(actions, ["xr_controller", "resume"]);
  f.snapshot.session.state = "paused_manual"; buttons = {}; f.frame();
  buttons = { right: { stick: true } }; f.frame();
  assert.equal(f.game.xrPresentation.recalibrate, true); assert.equal(actions.at(-1), "resume");
  f.snapshot.session.state = "paused_manual"; buttons = {}; f.frame();
  buttons = { left: { secondary: true } }; f.frame(); await f.flush();
  assert.equal(actions.at(-1), "menu");
  f.game.xrPresentation.exiting = false; buttons = { left: { menu: true } }; f.frame();
  f.time(1100); f.frame(); await f.flush(); assert.equal(actions.at(-1), "exit");
  assert.equal(f.hud.at(-1), null);
});

test("native HUD preserves cancelled-pause and restarted-three snapshots without running its own countdown", async () => {
  // Exercise the existing HUD with the routed gameplay snapshot contract. This does not simulate
  // or certify the SDK's pause clock: the SDK remains responsible for producing these snapshots.
  const f = fixture(); f.frame(); await f.flush();
  f.game.hostedVr = f.host; f.content.packageId = "next-hard";
  f.game.libraryView = { selectedCollectionId: "next", selectedPackageId: "next-hard" };
  f.game.configureGameplayFromContent(false, "play");
  await f.game.startSession("play", { input: "xr" });
  f.snapshot.countdown = { state: "two", value: 2, reason: "initial_start", timestampMs: 2000 };
  f.game.syncXrHud(f.graph);
  assert.deepEqual(Array.from(f.hud.at(-1).lines), ["2", "Song complete", "Score 456"]);
  const bound = f.game.hostedContinuationFeedback;
  f.snapshot.session.state = "paused_manual";
  f.snapshot.countdown = { state: "cancelled", value: null, reason: "initial_start", timestampMs: 2100 };
  const paused = structuredClone(f.snapshot.countdown);
  f.game.syncXrHud(f.graph);
  assert.ok(f.hud.at(-1).lines[0].startsWith("Paused"));
  assert.deepEqual(f.snapshot.countdown, paused);
  assert.equal(f.game.hostedContinuationFeedback, bound, "pause does not discard the result or bind a new session");
  f.snapshot.session.state = "countdown";
  for (const [state, value] of [["three", 3], ["two", 2], ["one", 1]]) {
    f.snapshot.countdown = { state, value, reason: "manual_resume", timestampMs: 3000 + (3 - value) * 1100 };
    const native = structuredClone(f.snapshot.countdown);
    f.game.syncXrHud(f.graph);
    assert.deepEqual(Array.from(f.hud.at(-1).lines), [String(value), "Song complete", "Score 456"]);
    assert.deepEqual(f.snapshot.countdown, native, "HUD cannot consume time, resume at the old digit, or fast-forward the native countdown");
  }
  assert.equal(f.tasks.length, 0, "HUD schedules no independent clock or start-now command");
  f.snapshot.session.state = "playing";
  f.snapshot.countdown = { state: "complete", value: null, reason: "manual_resume", timestampMs: 6300 };
  f.game.syncXrHud(f.graph);
  assert.equal(f.game.hostedContinuationFeedback, null);
});

for (const scenario of ["abort", "different-song", "different-host", "test", "stop"]) test(`countdown feedback does not leak after ${scenario}`, async () => {
  const f = fixture(); f.frame(); await f.flush();
  f.game.hostedVr = f.host; f.game.sessionGeneration++;
  f.game.libraryView = { selectedCollectionId: "next", selectedPackageId: "next-easy" };
  f.snapshot.session.state = "countdown";
  if (scenario === "abort") f.controller.abort();
  if (scenario === "different-song") f.game.libraryView.selectedCollectionId = "other";
  if (scenario === "different-host") f.game.hostedVr = { app: {}, camera: {} };
  if (scenario === "test") f.snapshot.session.purpose = "visual_test";
  if (scenario === "stop") { await f.game.stop(); f.snapshot.session.state = "countdown"; }
  f.game.syncXrHud(f.graph);
  assert.equal(Boolean(f.hud.at(-1)?.lines.includes("Song complete")), false);
});
