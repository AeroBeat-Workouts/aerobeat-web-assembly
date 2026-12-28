// @ts-check
// Source-only regression: execute the native methods, not a duplicate continuation implementation.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { getGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { attachPortraitFloorJoin } from "../src/portrait-floor-join.js";
import { attachPortraitCamera } from "../src/portrait-camera.js";
import { createXrContentWorkGate } from "../src/xr-content-work-gate.js";
import { AeroGameMediaLeaseCoordinator } from "../src/media-lease-coordinator.js";
import { defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds } from "../src/workout-modifiers.js";
import { songActivity } from "../src/activity-calories.js";
import { hostedSongStats } from "../src/integration/workout-result.js";
import { difficultyLevels } from "../src/athlete-adaptive.js";
import { createSongFever } from "../src/song-fever.js";
import { muffleNewBombContacts } from "../src/hazard-muffle.js";
import { convertedCharts } from "./converted-fever-charts.js";
import { authoredFrameSongMs } from "../src/authored-transition-runtime.js";
import { workoutEquipmentPosesMatch } from "../src/workout-modifiers.js";

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const abortablePreparation = Function(`${source.slice(source.indexOf('function abortablePreparation('), source.indexOf('// One private, run-local'))}; return abortablePreparation;`)();
const between = (start, end) => {
  const index = source.indexOf(start);
  assert.notEqual(index, -1, start);
  const stop = source.indexOf(end, index);
  assert.notEqual(stop, -1, end);
  return source.slice(index, stop);
};
test('VR countdown and gameplay clear the dev panel immediately without disabling flat diagnostics', () => {
  const session = { purpose: 'play', state: 'calibrating' };
  const panels = [];
  const graph = { gameplay: { getSnapshot: () => ({ session }) }, renderer: { setXrDevPanel: panel => panels.push(panel) } };
  const game = vm.runInNewContext(`new class { ${between('  syncAthleteDevOverlay(', '  get athleteScoreDebug()')} }`, {
    athleteDevOverlayLines: () => ['DEV'],
    document: { createElement: () => ({ dataset: {}, setAttribute() {}, remove() {} }) }
  });
  Object.assign(game, { graph, devModeEnabled: true, sessionStartRequested: true, xrPresentation: true });
  game.syncAthleteDevOverlay(graph, 300);
  assert.equal(panels[0].lines[0], 'DEV');
  session.state = 'countdown';
  game.syncAthleteDevOverlay(graph, 301);
  assert.equal(panels[1], null);
  session.state = 'playing';
  game.syncAthleteDevOverlay(graph, 700);
  assert.equal(panels.length, 2);
  assert.equal(game.athleteDevOverlay, null);
  game.xrPresentation = false;
  game.syncAthleteDevOverlay(graph, 701);
  assert.equal(game.athleteDevOverlay.hidden, false);
});

function fixture({ xr = true, prepared: hasPrepared = true } = {}) {
  const tasks = [], events = [], hud = [];
  let now = 100, freshnessCalls = 0, freshness = async () => true;
  const methods = [
    between("  preparedKneeForContent(", "  /** Bind once from genuine"),
    between("  authoredTransitionsForContent(", "  /** Prospective native stream"),
    between("  syncAuthoredTransitionPresentation(", "  configureAuthoredTransitionGameplay("),
    between("  runDisplayFrame(", "  /** VR is offered"),
    between("  runHostedFlatFrame(", "  /** One completion"),
    between("  updateHostedCompletion(", "  /**\n   * End a hosted run"),
    between("  endHostedPlay(", "  /** The PlayCanvas module"),
    between("  releaseHostedVr(", "  /** Re-attach"),
    between("  runXrFrame(", "  /** Controllers first"),
    between("  pollXrButtons(", "  /** The in-world HUD"),
    between("  syncXrHud(", "  /**\n   * Camera-free Play"),
    between("  async stop()", "  reset()"),
    between("  reconcileTerminalServices(", "  shouldPauseLifecycleSession("),
    between("  async requestBodyCalibration(", "  /** Consume current native measurements"),
    between("  configureGameplayFromContent(", "  gameplayContentPurpose()"),
    between("  async startSession(", "  /** Await the initial action-owned audio")
  ].join("\n");
  const { Native, families } = vm.runInNewContext(`const preparedNextFamilies = new WeakMap(); class Native { ${methods} }; ({Native, families: preparedNextFamilies});`, {
    Symbol, JSON, abortablePreparation, nextAudioSource: Symbol.for("aerobeat.web-audio.internal-next-source"), dataValue: (record, key) => record?.[key], songActivity, hostedSongStats, difficultyLevels, createSongFever, muffleNewBombContacts, libraryPackageTarget: () => null, defaultWorkoutModifiers, workoutModifierIds, workoutRuntimeModifierIds, performance: { now: () => now }, document: { hidden: false },
    setTimeout: (callback) => { tasks.push(callback); },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    authoredFrameSongMs, workoutEquipmentPosesMatch, createFrameSplineEquipmentProjector: () => null,
    xrIdentityEquipmentProjector: null, cameraPerformanceFormat: () => ({}), currentDpr: () => 1,
    comboMultiplierLabel: () => "x1",
    // Parent owns the actual freshness implementation; this stub supplies its record-or-null contract.
    freshNextFamily: async (current) => { assert.equal(current, game); freshnessCalls++; const result = await freshness(); return result === true ? prepared : result || null; },
    gameplayRulesetIds: { flow: "flow", boxingColliderKnee: "knee" }, isBoxingColliderRulesetId: () => false,
    playableContent: () => true, XR_PLAY_START_REQUEST: {}, PLAY_START_REQUEST: { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'play' }, createLiveCameraSourceDescriptor: value => value,
    aeroGameMediaLeaseCoordinator: { async release() {}, snapshot: () => new AeroGameMediaLeaseCoordinator().snapshot(), async requestActionResources() { return { generation: 1 }; } }
  });
  const snapshot = { session: { state: "completed", purpose: "play", packageId: "current" }, scorePartitions: [{ score: 456, combo: 7, maxCombo: 9, hits: 10, misses: 1 }], countdown: { value: 3 } };
  const authoringSnapshot = {}, controller = new AbortController(), host = { app: { xr: { session: {} } }, camera: {} };
  const content = { state: "ready", packageId: "current", selectedVariant: { rulesetId: "fixture" }, resolvedEvents: [] };
  const graph = {
    input: {}, // This XR fixture has no webcam chosen-hand capability; never synthesize it.
    content: { getSnapshot: () => content }, profiles: { getActive: () => ({ identity: {}, settings: {} }) },
    authoring: { getSnapshot: () => authoringSnapshot },
    gameplay: { getSnapshot: () => snapshot, stop() { snapshot.session.state = "stopped"; }, setLeaseSnapshot() {},
      configureContent(configuration) { snapshot.session = { packageId: configuration.packageId, state: "idle", purpose: "play" }; },
      requestStart() { snapshot.session.state = "countdown"; }
    },
    audio: { getStatus: () => ({ state: "stopped" }), async stop() {} }, cv: { async stop() {} }, video: { pause() {} },
    renderer: { parkHosted() { events.push("park"); }, setXrHud(value) { hud.push(value); } }
  };
  const game = new Native();
  game.rootXrGate = createXrContentWorkGate(); // Native fixture omits the real constructor.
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
    desiredGameSetup: getGameSetupSnapshot(), extendSelectedScoringClock() {}, applyGameSetup() {}, renderPresenters() {}, stopPreview() {},
    enqueueLifecycleIntent(kind, work) { return Promise.resolve(work({ graph })); }, async prepareAdaptiveSong() { return null; },
    isActionIntentOwner: () => true, isSessionCurrent: () => true, sessionActionIntentOrdinal: 0,
    async ensureEquipmentConfigIdentity() {}, invalidateVisualTestInteraction() {}, beginXrCapture() {}, async commitInitialAudioForAction() {},
    endPlayMovementRecording() {}, startFrameLoop() {}, syncCameraPresentation() {}, handleError(error) { throw error; }, releaseMemorySongFamily() {}
  });
  const prepared = { graph, generation: 1, signal: controller.signal, settings: JSON.stringify(game.boxingReprocessSettings()),
    authoringSnapshot, libraryView: game.libraryView, librarySelectionGeneration: 3,
    token: {}, librarySnapshot: {}, persistenceToken: {}, selection: { collectionId: "next", packageId: "next-easy" }, collectionId: "next",
    entries: [{ handle: { packageId: "next-easy" } }, { handle: { packageId: "next-hard" } }]
  };
  if (hasPrepared) families.set(game, prepared);
  const frame = () => xr ? game.runXrFrame(graph, presentation) : game.runHostedFlatFrame(graph, 1);
  const flush = async () => { while (tasks.length) await tasks.shift()(); if (game.hostedPlayEndPromise) await game.hostedPlayEndPromise; };
  return { game, graph, snapshot, content, prepared, controller, host, frame, flush, tasks, events, hud, families,
    time(value) { now = value; }, freshness(value) { freshness = value; }, calls: () => freshnessCalls };
}
const ended = (f) => f.events.filter((event) => event?.type === "aerobeat-hosted-play-end");

// tn7go: the track and sabers must not vanish while the next VR song is set up, nor stay up when none follows.
for (const [name, options, reason, kept] of [
  ["a ready next VR song keeps the finished scene", { xr: true, prepared: true }, "completed", true],
  ["the last VR song hides it", { xr: true, prepared: false }, "completed", false],
  ["leaving a VR song hides it", { xr: true, prepared: true }, "host", false],
  ["flat play hides it", { xr: false, prepared: true }, "completed", false]
]) test(`hosted song end: ${name}`, async () => {
  const f = fixture(options), parks = []; let released = 0;
  f.graph.renderer.parkHosted = value => parks.push(value?.keepScene === true);
  f.graph.renderer.releaseHostedScene = () => { released++; };
  if (reason === "completed" && options.prepared) { f.frame(); await f.flush(); }
  if (!parks.length) await f.game.endHostedPlay(reason);
  assert.deepEqual(parks, [kept]);
  assert.equal(released, reason === "completed" ? 0 : 1, "every other end also drops a scene kept earlier");
});

// Real Game display loop and hosted end; input and score snapshots are synthetic.
// Start with a prepared collector, not device acquisition or a live scoring session.
for (const xr of [false, true]) test(`hosted ${xr ? 'XR' : 'camera'} publishes post-advance Fever for converted Flow, Boxing and Mixed`, async t => {
  const charts = await convertedCharts(t);
  for (const [index, events] of charts.entries()) {
    const f = fixture({ xr, prepared: false }), { game, graph, snapshot } = f;
    const cameraInput = {}, xrInput = {};
    delete game.runDisplayFrame; // Use the native prototype instead of the continuation fixture's frame counter.
    Object.assign(game, {
      sessionInputKind: xr ? 'xr' : 'camera', xrPresentation: xr ? game.xrPresentation : null,
      songFever: createSongFever(events), stickPauseHold: { advance: () => false },
      privatePerformance: { record() {} }, container: { devicePixelRatio: 1 }, lastValidEquipmentPoses: [],
      authoredSessionAt: session => session, xrPlayFrame: () => ({ input: xrInput }),
      rendererFrame: () => ({}), resolveEquipmentPoses: () => [], leaseSnapshotForGameplay: () => ({}),
      playMovementFrameContext: () => null, holdCountdownForHostedWarm: () => false
    });
    for (const name of ['syncKneeCalibrationRequirement', 'updateCameraIdentity', 'updateWebcamPauseHold', 'bindPreparedKneeContent',
      'pulseXrHits', 'adaptiveFrame', 'syncAudioForGameplay', 'syncDebugCameraControlState', 'renderVisualTestTransport',
      'syncAbDownloadButton', 'renderRuntimePresentation']) game[name] = () => {};
    Object.assign(graph.video, { describeSurface: () => ({}) });
    Object.assign(graph.cv, { getLatestPoseFrame: () => null, getStatus: () => ({ running: false }) });
    Object.assign(graph.input, { getSnapshot: () => cameraInput });
    Object.assign(graph.audio, { getClockSnapshot: () => ({ positionSeconds: 11, playing: true }) });
    Object.assign(snapshot, { judgements: [] });
    Object.assign(snapshot.session, { state: 'playing', timelinePositionMs: 10000 });
    // Only advance publishes combo 8. A pre-advance observer would miss the stretch entirely.
    Object.assign(graph.gameplay, { advance({ input }) {
      assert.equal(input, xr ? xrInput : cameraInput);
      snapshot.scorePartitions[0].combo = 8;
      Object.assign(snapshot.session, { timelinePositionMs: 11000 });
    } });
    f.time(11000);
    game.runDisplayFrame(graph);
    const reason = index === 2 ? 'stopped' : 'completed';
    Object.assign(snapshot.session, { state: reason, timelinePositionMs: index === 2 ? 31000 : 44000 });
    await game.endHostedPlay(reason);
    assert.equal(ended(f).length, 1);
    const { detail } = ended(f)[0];
    assert.equal(detail.reason, reason);
    assert.equal(detail.hosted, xr ? undefined : 'flat');
    assert.deepEqual(detail.summary.feverIntervals, [[.25, index === 2 ? .75 : 1]]);
  }
});

for (const xr of [false, true]) {
  test(`native ${xr ? 'XR' : 'flat'} completed retirement admits calibration without resetting completed score`, async () => {
    const f = fixture({ xr }); f.game.activeSessionAction = 'start';
    const original = structuredClone(f.snapshot);
    f.game.stop = () => assert.fail('natural completion must not rewrite native terminal truth');
    await f.game.endHostedPlay('completed');
    assert.equal(f.game.sessionStartRequested, false); assert.equal(f.game.activeSessionAction, '');
    assert.deepEqual(f.snapshot, original); assert.equal(ended(f).length, 1);
    f.game.enqueueLifecycleIntent = kind => kind; // Exercise real facade admission, not camera/model setup.
    assert.equal(await f.game.requestBodyCalibration({ source: 'webcam' }), 'body-calibration');
    f.game.sessionStartRequested = true;
    for (const state of ['playing', 'paused_manual', 'paused_tracking']) {
      f.snapshot.session.state = state;
      await assert.rejects(f.game.requestBodyCalibration({ source: 'webcam' }), /Stop the workout/);
    }
  });
  test(`native ${xr ? 'XR' : 'flat'} completed end joins terminal services before publishing a successor`, async () => {
    const f = fixture({ xr }), cv = deferred(); let stops = 0;
    f.game.activeSessionAction = 'start';
    f.graph.cv.stop = () => { stops++; return cv.promise; };
    const terminal = f.game.reconcileTerminalServices(f.graph);
    const ending = f.game.endHostedPlay('completed'); await turn();
    assert.equal(stops, 1); assert.equal(ended(f).length, 0); assert.equal(f.game.sessionStartRequested, true);
    cv.resolve(); await Promise.all([terminal, ending]);
    assert.equal(stops, 1); assert.equal(ended(f).length, 1); assert.equal(f.game.sessionStartRequested, false);
  });
  for (const replace of ['host', 'session']) test(`native ${xr ? 'XR' : 'flat'} completed cleanup cannot retire a replacement ${replace}`, async () => {
    const f = fixture({ xr }), cv = deferred(); f.graph.cv.stop = () => cv.promise;
    const ending = f.game.endHostedPlay('completed'); await turn();
    if (replace === 'host') f.game[xr ? 'hostedVr' : 'hostedFlat'] = { ...f.host };
    else f.game.sessionGeneration++;
    f.game.activeSessionAction = 'successor'; f.game.sessionStartRequested = true;
    cv.resolve(); await ending;
    assert.equal(f.game.sessionStartRequested, true); assert.equal(f.game.activeSessionAction, 'successor');
    assert.equal(ended(f).length, 0); assert.ok(!f.events.includes('park'));
  });
  test(`native ${xr ? 'XR' : 'flat'} completed reason cannot retire a still-playing native song`, async () => {
    const f = fixture({ xr }); f.snapshot.session.state = 'playing';
    await f.game.endHostedPlay('completed');
    assert.equal(f.game.sessionStartRequested, true); assert.equal(ended(f).length, 0);
  });
}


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

// sipcu: an API next song lives only in memorySongFamilies (no persisted prepared family).
const expectNext = Symbol.for("aerobeat.web-assembly.internal-expected-next-song");
function memoryNext(f, { audio = true } = {}) {
  const active = { collectionId: "current", entries: [{ packageId: "current" }] };
  const next = { collectionId: "next", packageId: "next-easy", graph: f.graph, generation: 1, signal: new AbortController().signal,
    contentHandle: {}, audioToken: audio ? {} : null, entries: [{ packageId: "next-easy" }, { packageId: "next-hard" }] };
  if (audio) f.graph.audio[Symbol.for("aerobeat.web-audio.internal-next-source")] = { clear() {} };
  f.game.memorySongFamilies = new Map([["current", active], ["next", next]]);
  f.game.activeMemorySongFamily = active; f.game.pendingMemorySongFamily = null;
  f.game[expectNext]({ collectionId: "next", packageId: "next-easy" });
  return next;
}

for (const xr of [false, true]) test(`native ${xr ? "XR" : "flat"} ready incoming memory family ends immediately and keeps the outgoing result`, async () => {
  const f = fixture({ xr, prepared: false }); const next = memoryNext(f);
  f.frame(); await f.flush();
  assert.equal(ended(f).length, 1, "no 1.5 s dwell");
  assert.equal(ended(f)[0].detail.reason, "completed");
  assert.equal(ended(f)[0].detail.summary.score, 456);
  assert.equal(f.calls(), 0, "memory family needs no persistence freshness");
  assert.equal(f.game.hostedContinuationFeedback.prepared, next);
  // The incoming countdown keeps Song complete / score beside the real digits.
  f.game.hostedVr = f.host; f.game.hostedFlat = null; f.game.sessionGeneration++; f.game.sessionStartRequested = true;
  f.game.libraryView = { selectedCollectionId: "next", selectedPackageId: "next-hard" };
  f.snapshot.session.state = "countdown"; f.snapshot.scorePartitions[0].score = 0;
  for (const value of [3, 2, 1]) {
    f.snapshot.countdown.value = value; f.game.syncXrHud(f.graph);
    assert.deepEqual(Array.from(f.hud.at(-1).lines), [String(value), "Song complete", "Score 456"]);
  }
  f.snapshot.session.state = "playing"; f.game.syncXrHud(f.graph);
  assert.equal(f.game.hostedContinuationFeedback, null);
});

for (const scenario of ["unexpected", "other-song", "no-content", "no-audio", "aborted", "stale-generation", "two-incoming", "pending", "replaced", "test"]) test(`memory family ${scenario} retains the exact terminal dwell`, async () => {
  const f = fixture({ prepared: false }); const next = memoryNext(f);
  if (scenario === "unexpected") f.game.expectedNextMemorySongFamily = null;
  if (scenario === "other-song") f.game[expectNext]({ collectionId: "other", packageId: "other-easy" });
  if (scenario === "no-content") next.contentHandle = null;
  if (scenario === "no-audio") next.audioToken = null;
  if (scenario === "aborted") { const c = new AbortController(); c.abort(); next.signal = c.signal; }
  if (scenario === "stale-generation") next.generation = 0;
  if (scenario === "two-incoming") f.game.memorySongFamilies.set("other", { ...next, collectionId: "other" });
  if (scenario === "pending") f.game.pendingMemorySongFamily = next;
  if (scenario === "replaced") f.game.memorySongFamilies.set("next", { ...next });
  if (scenario === "test") f.snapshot.session.purpose = "visual_test";
  f.frame(); await f.flush();
  assert.equal(ended(f).length, 0);
  f.time(1600); f.frame(); await f.flush();
  assert.equal(ended(f).length, 0, "1500 ms itself does not end");
  f.time(1601); f.frame(); await f.flush();
  assert.equal(ended(f).length, 1);
  assert.equal(f.game.hostedContinuationFeedback, null);
});

test("memory family without native audio preparation needs no audio token", async () => {
  const f = fixture({ prepared: false }); memoryNext(f, { audio: false });
  f.frame(); await f.flush();
  assert.equal(ended(f).length, 1);
});

test("app names the next queued song only after its run lookahead is ready", () => {
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const prepare = app.slice(app.indexOf("function prepareNextSong("), app.indexOf("async function playSong(run)"));
  assert.match(prepare, /nextSong\.start\(run, next, via\)\)\.then\(result => \{/);
  assert.match(app, /state\.lastResult = null;\n    game\[Symbol\.for\("aerobeat\.web-assembly\.internal-expected-next-song"\)\]\?\.\(null\)/);
  assert.match(prepare, /state\.run === run && run\.queue\[run\.position \+ 1\] === next && nextSong\.ready\(run, next\)/);
  assert.match(prepare, /Symbol\.for\("aerobeat\.web-assembly\.internal-expected-next-song"\)\]\?\.\(result\.value\)/);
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
  f.game.hostedVr = f.host; f.game.sessionGeneration++; f.game.sessionStartRequested = true;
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
  assert.deepEqual(stock.lines.slice(1), ["A / X: resume", "Stick click: recalibrate"]);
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
  assert.doesNotMatch(f.hud.at(-1).lines.join(" "), /B \/ Y/);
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
  let trackingCancelled = 0;
  f.game.cancelBodyTracking = async () => { trackingCancelled++; };
  teardown.call(f.game, "destroyed");
  assert.equal(trackingCancelled, 1, "current native teardown cancels its tracking owner");
  assert.equal(f.game.hostedXrHudVisible, true);
  assert.equal(f.game.lifecycle, "destroyed");
});

test("Play ignores secondary and held menu while preserving paused resume and recalibration", async () => {
  const f = fixture(), actions = [];
  delete f.game.pollXrButtons;
  let buttons = {}, now = 0;
  f.graph.renderer.getXrButtons = () => buttons;
  f.game.vrEligible = () => true;
  for (const action of ["pause", "exitVr", "endHostedPlay", "resume"]) f.game[action] = async () => { actions.push(action); };
  f.game.setHostedXrHudVisible(false);
  for (const state of ["countdown", "playing", "paused_manual", "paused_tracking"]) {
    f.snapshot.session.state = state;
    for (const side of ["left", "right"]) {
      buttons = {}; f.frame();
      buttons = { [side]: { secondary: true, menu: true } }; f.frame();
      f.time(now += 1100); f.frame(); await f.flush();
      assert.deepEqual(actions, [], `${state}: ${side}`);
    }
  }
  f.snapshot.session.state = "paused_manual";
  buttons = { left: { primary: true } }; f.frame(); f.frame();
  buttons = { right: { stick: true } }; f.frame();
  assert.deepEqual(actions, ["resume", "resume"]);
  assert.equal(f.game.xrPresentation.recalibrate, true);
});

test("Visual Test retains native B/Y, A/X, stick and held-menu polling", async () => {
  const f = fixture(), actions = [];
  f.snapshot.session.purpose = "visual_test";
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
  f.snapshot.session.state = "playing"; buttons = {}; f.frame();
  buttons = { right: { secondary: true } };
  for (let i = 0; i < 5; i++) f.frame();
  await f.flush();
  assert.deepEqual(actions, ["xr_controller", "resume", "xr_controller"], "held B after Resume pauses once without also ending play");
  assert.equal(f.snapshot.session.state, "paused_manual");
  buttons = {}; f.frame();
  buttons = { right: { stick: true } }; f.frame();
  assert.equal(f.game.xrPresentation.recentred, false);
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

// Exact facade methods, with controlled vendor/renderer/media ports. Source evidence only.
function preparationNative(imports = {}) {
  const names = ['prepareBeatSaverById', 'convertAcquired', 'enqueueLifecycleIntent', 'enqueueImportIntent', 'importProgressSnapshot', 'isLifecycleIntentOwner', 'ensureLibraryListed', 'refreshLibrary', 'requestLibrarySelection',
    'playInHosted', 'playInHostedVr', 'playInVr', 'settlePlayableSelection', 'startWhenPlayable', 'awaitHostedGameplayReady', 'runHostedFlatFrame', 'runXrFrame', 'isSessionCurrent', 'isActionIntentOwner'];
  const methods = names.map(name => {
    const start = [source.indexOf(`\n  ${name}(`), source.indexOf(`\n  async ${name}(`)].find(i => i >= 0);
    assert.ok(start >= 0, name);
    const match = source.slice(start + 1).search(/\n  (?:async )?[\w$]+\(/);
    const end = start + 1 + match;
    return source.slice(start, end);
  }).join('\n');
  const helpers = ['dataValue', 'boundedString', 'boundedIdentifier', 'stringList'].map(name => source.split('\n').find(line => line.startsWith(`function ${name}(`))).join('\n')
    + '\n' + between('async function readLibrarySnapshot(', '/** Full-container, reconnectable')
    + '\n' + between('function productLibraryPackages(', 'function currentDpr(');
  const dependencies = { abortablePreparation, attachPortraitFloorJoin, attachPortraitCamera, freshNextFamily: async () => null, HOSTED_SELECTION_SETTLE_MS: 30000, safeData: value => structuredClone(value), importKneeAnalysis: async () => null,
    packageCarriesConverterProfile: () => true, errorCode: () => 'error', errorMessage: String,
    importedSelectionTarget: value => value, AeroGame: {}, document: { hidden: false }, ...imports };
  return Function(...Object.keys(dependencies), `${helpers}; return class Native { ${methods} };`)(...Object.values(dependencies));
}
const deferred = () => { let resolve, reject; const promise = new Promise((r, j) => { resolve = r; reject = j; }); return { promise, resolve, reject }; };
const turn = () => new Promise(resolve => setImmediate(resolve));
test('Library demand coalesces metadata reads without opening content or replacing a newer selection', async () => {
  const Native = preparationNative();
  for (const selectedPackageId of [null, 'p']) {
    const game = new Native(), request = deferred();
    let calls = 0;
    const row = { collectionId: 'c', sourceProvider: 'local', sourceId: 'private-id', sourceVersionHash: 'a'.repeat(40), packages: [{ packageKey: 'key', packageId: 'p', difficultyId: 'easy' }] };
    const graph = { authoring: {
      listCollections(options) { assert.deepEqual(options, { includeSource: true }); calls++; return request.promise; },
      listPackages: () => [{ packageId: 'p' }], estimateStorage: () => ({}),
      getCollectionReimportSource: () => assert.fail('opened collection for list')
    } };
    Object.assign(game, { graph, libraryView: { selectedPackageId, selectedCollectionId: selectedPackageId && 'c' },
      isCurrent: () => true, renderPresenters() {}, publish() {}, handleError(error) { throw error; } });
    const first = game.ensureLibraryListed();
    assert.equal(game.ensureLibraryListed(), first);
    request.resolve([row]); await first; await game.ensureLibraryListed();
    assert.equal(calls, 1);
    assert.deepEqual(game.libraryView.reusableCollectionIds, ['c']);
    assert.equal(game.libraryView.selectedPackageId, selectedPackageId);
    assert.equal(JSON.stringify(game.libraryView).includes('private-id'), false);
    game.libraryView = {};
    const stale = game.ensureLibraryListed();
    const newer = game.libraryView = { selectedPackageId: 'new' };
    await stale; assert.equal(game.libraryView, newer);
  }
});

function importPreparationFixture(overrides = {}, imports = {}) {
  const Native = preparationNative(imports), game = new Native(), controller = new AbortController();
  const result = { collection: { collectionId: 'cached-collection' }, defaultPackage: { packageId: 'cached-package', handle: { key: 'cached' } }, packages: [{}] };
  const acquired = { map: { mapId: '238a' }, sourceHash: 'a'.repeat(40), source: {} };
  const authoring = { getSnapshot: () => ({ state: 'idle' }), async convertAllStandardAndPersist() { return result; }, async loadPackage() { return { package: {} }; }, ...overrides.authoring };
  const vendor = { async getMapById() { return { mapId: '238a' }; }, async acquireVersion() { return acquired; }, ...overrides.vendor };
  const forbidden = () => assert.fail('background preparation mutated active selection/transport');
  const graph = { authoring, vendor, profiles: { getActive: () => ({ profile: { profileId: 'converter' } }), select: forbidden } };
  for (const name of ['content', 'audio', 'gameplay']) Object.defineProperty(graph, name, { get: forbidden });
  Object.assign(game, { graph, activeAbort: new AbortController(), connectedGeneration: 1, lifecycleIntentGeneration: 0, lifecycleIntentTail: Promise.resolve(),
    browsedMaps: new Map(), desiredGameSetup: { guardSpacing: 'standard' }, libraryView: { selectedPackageId: 'outgoing' }, sessionGeneration: 7, sessionStartRequested: true,
    assertConnected() {}, isCurrent: (generation, candidate) => generation === 1 && candidate === graph,
    renderPresenters() {}, emitGameEvent() {}, getSnapshot: () => ({}), invalidatePendingSessionStart: forbidden, stopPreview: forbidden,
    refreshLibrary: forbidden, selectLibraryPackage: forbidden });
  return { game, graph, authoring, vendor, acquired, result, controller };
}

test('native fallback prepares the actual persisted identity without publishing or selecting current content', async () => {
  const { createAeroWebContentAuthoringService, createMemoryPersistenceAdapter } = await import('@aerobeat/web-content-authoring');
  const { inspectBeatSaverArchive, computeBeatSaverMapHash } = await import('@aerobeat/web-vendor-beatsaver');
  const { createAeroPrototypeProfileRegistry, canonicalPrototypeProfileJson } = await import('@aerobeat/web-gameplay');
  // Retained local archive, also used by import-knee-analysis.test.js. No HTTP acquisition.
  const archive = readFileSync(process.env.AEROBEAT_KNEE_6B55_ARCHIVE ?? new URL('../../aerobeat-web-assembly/.tmp/6b55/m.zip', import.meta.url));
  const bundle = await inspectBeatSaverArchive(archive), sourceHash = await computeBeatSaverMapHash(bundle);
  const persistence = createMemoryPersistenceAdapter(), authoring = createAeroWebContentAuthoringService({ persistence });
  const registry = createAeroPrototypeProfileRegistry();
  const profileCheck = Function('canonicalPrototypeProfileJson', 'dataValue', `${between('function packageCarriesConverterProfile(', '/** Return keyboard-focusable')}; return packageCarriesConverterProfile;`)(canonicalPrototypeProfileJson, (value, key) => value?.[key]);
  const f = importPreparationFixture({}, { packageCarriesConverterProfile: profileCheck });
  f.graph.authoring = authoring;
  f.game.desiredGameSetup = getGameSetupSnapshot();
  f.graph.profiles.getActive = registry.getActive;
  // Synthetic provider identity isolates this source contract from retained musical metadata.
  f.vendor.acquireVersion = async (_map, _version, options) => { options.onProgress({ phase: 'download', loadedBytes: archive.byteLength, totalBytes: archive.byteLength }); return { map: { mapId: 'source-fixture' }, sourceHash, source: bundle }; };
  const before = f.game.libraryView, progress = []; let checkpoints = 0;
  try {
    const selection = await f.game.prepareBeatSaverById('source-fixture', { signal: f.controller.signal, checkpoint: async () => { checkpoints++; }, onProgress: p => progress.push(p) });
    const collections = await authoring.listCollections();
    assert.ok(collections.some(collection => collection.collectionId === selection.collectionId));
    const stored = (await authoring.listPackages()).find(row => row.packageId === selection.packageId);
    assert.ok(stored, 'returned package is really persisted, not a fabricated selection');
    assert.ok((await authoring.loadPackage({ key: stored.key, packageId: stored.packageId })).package);
    assert.equal(f.game.libraryView, before); assert.equal(f.game.sessionGeneration, 7); assert.equal(f.game.sessionStartRequested, true);
    assert.ok(checkpoints >= 4); assert.ok(progress.some(p => p.phase === 'download' && p.loadedBytes === archive.byteLength));
    assert.ok(progress.some(p => p.phase === 'converting')); assert.ok(progress.every(p => !Object.hasOwn(p, 'percent')));

    // A persisted server response still needs foreground publication. Exercise
    // the app's server-selection composition and native exact-pair guard with the
    // retained fixture store; this is not a server download or playback claim.
    const { createNextSongPreparation } = await import('../src/integration/next-song.js');
    const { createRunRecipe, selectedApiRecipe } = await import('../src/integration/run-recipe.js');
    const app = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
    const binding = app.slice(app.indexOf('const nextSong = createNextSongPreparation('), app.indexOf('/** GET /v1/inbox'));
    const Native = Object.getPrototypeOf(f.game), selected = [];
    f.game.refreshLibrary = Native.refreshLibrary;
    f.game.libraryView = { collections: [], selectedCollectionId: null, selectedPackageId: null };
    f.game.librarySelectionGeneration = 0;
    f.game.invalidatePendingSessionStart = () => {};
    f.game.stopPreview = () => {};
    f.game.selectLibraryPackage = async target => { selected.push(target); return target; };
    const next = vm.runInNewContext(`${binding}\nnextSong`, {
      createNextSongPreparation, selectedApiRecipe, game: f.game,
      vertical: { previewAuthGeneration: 1 }, state: { athleteTier: 'free' }, calibrationUi: { generation: 1 },
      apiContent: { isApiSong: () => true, prepare: async () => {
        await f.game.refreshLibrary(undefined, { autoSelect: false, preparedSelection: selection });
        return selection;
      } },
    });
    const run = { recipe: createRunRecipe({ mode: 'flow', lane: 'off', knees: true }) };
    const prepared = await next.take(run, { id: 'source-fixture' }, 'playlist', { signal: f.controller.signal });
    assert.equal(prepared.collectionId, selection.collectionId);
    assert.equal(prepared.packageId, selection.packageId, 'foreground must retain the exact persisted default, not choose any difficulty');
    assert.equal(f.game.libraryView.selectedPackageId, null, 'publication does not activate content ahead of hosted Play');
    const activated = await f.game.requestLibrarySelection(prepared.collectionId, prepared.packageId);
    assert.equal(activated.packageId, prepared.packageId);
    assert.equal(selected.length, 1);
    const persisted = (await authoring.listPackages()).find(row => row.packageId === prepared.packageId);
    assert.equal(selected[0].packageKey, persisted.key);
    await assert.rejects(f.game.requestLibrarySelection(prepared.collectionId, `${prepared.packageId}-missing`), /Downloaded difficulty is unavailable/);
    await assert.rejects(f.game.requestLibrarySelection('wrong-collection', prepared.packageId), /Downloaded difficulty is unavailable/);
    assert.equal(selected.length, 1, 'the real exact-pair guard rejects alternatives before activation');

    const cancelledAuthoring = createAeroWebContentAuthoringService({ persistence: createMemoryPersistenceAdapter() });
    const cancelled = importPreparationFixture();
    cancelled.game.desiredGameSetup = f.game.desiredGameSetup;
    cancelled.graph.profiles.getActive = registry.getActive;
    cancelled.vendor.acquireVersion = f.vendor.acquireVersion;
    cancelled.graph.authoring = { ...cancelledAuthoring, convertAllStandardAndPersist: (...args) => {
      const result = cancelledAuthoring.convertAllStandardAndPersist(...args); // Real async profile normalization precedes signal listener attachment.
      cancelled.controller.abort();
      return result;
    } };
    try {
      await assert.rejects(cancelled.game.prepareBeatSaverById('source-fixture', { signal: cancelled.controller.signal }), { name: 'AbortError' });
      await cancelled.game.lifecycleIntentTail;
      assert.equal((await cancelledAuthoring.listPackages()).length, 0, 'abort in producer normalization cannot leave a late persisted import');
      assert.equal(cancelledAuthoring.getSnapshot().state, 'cancelled');
    } finally { cancelledAuthoring.destroy(); }
  } finally { authoring.destroy(); }
});

for (const stage of ['metadata', 'archive', 'conversion']) test(`native fallback abort propagates through ${stage} and cannot select after late completion`, async () => {
  const pending = deferred(), entered = deferred(), signals = [];
  const port = async (...args) => { const options = args.at(-1); signals.push(options.signal); entered.resolve(); return pending.promise; };
  const f = importPreparationFixture(stage === 'metadata' ? { vendor: { getMapById: port } } : stage === 'archive' ? { vendor: { acquireVersion: port } } : { authoring: { convertAllStandardAndPersist: port } });
  const preparing = f.game.prepareBeatSaverById('238a', { signal: f.controller.signal });
  await entered.promise; f.controller.abort();
  await assert.rejects(preparing, { name: 'AbortError' });
  assert.ok(signals.length); assert.equal(signals[0].aborted, true);
  pending.resolve(stage === 'metadata' ? { mapId: '238a' } : stage === 'archive' ? f.acquired : f.result);
  await f.game.lifecycleIntentTail;
  assert.equal(f.game.sessionGeneration, 7); assert.equal(f.game.libraryView.selectedPackageId, 'outgoing');
});

test('native fallback preserves converter provenance rejection and forwards checkpoint cancellation', async () => {
  const f = importPreparationFixture({}, { packageCarriesConverterProfile: () => false });
  await assert.rejects(f.game.prepareBeatSaverById('238a'), /converter provenance/);
  const g = importPreparationFixture(); let calls = 0;
  await assert.rejects(g.game.prepareBeatSaverById('238a', { signal: g.controller.signal, checkpoint() { if (++calls === 2) g.controller.abort(); } }), { name: 'AbortError' });
});

function hostedPreparationFixture(xr, { selectionWait, startWait } = {}) {
  const Native = preparationNative(), game = new Native(), controller = new AbortController(), calls = [];
  const snapshot = { session: { state: 'idle', purpose: 'play' } };
  const graph = { gameplay: { getSnapshot: () => snapshot }, content: { getSnapshot: () => ({ state: 'ready', packageId: 'next' }) },
    renderer: { attachHosted() {}, startHostedFlat() {} } };
  const host = { app: { xr: { active: true } }, camera: { camera: {} } };
  Object.assign(game, { graph, activeAbort: new AbortController(), connectedGeneration: 1, sessionGeneration: 1, hostedVr: null, hostedFlat: null, xrPresentation: null,
    libraryView: { selectedCollectionId: 'next', selectedPackageId: 'next' }, lifecycleIntentTail: Promise.resolve(), downloadedPlayable: () => true,
    isCurrent: (generation, candidate) => generation === 1 && candidate === graph, stopFrameLoop() {},
    requestLibrarySelection: async () => { calls.push('select'); if (selectionWait) await selectionWait.promise; },
    enterVr: async () => { game.xrPresentation = {}; }, setMenuOpen() { calls.push('menu'); },
    async startSession(_purpose, options) { calls.push(options.signal); if (startWait) await abortablePreparation(startWait.promise, options.signal); options.signal.throwIfAborted(); game.sessionStartRequested = true; game.activeSessionAction = 'start'; calls.push('start'); },
    handleError(error) { calls.push(error); }, async endHostedPlay() { calls.push('end'); game.hostedVr = game.hostedFlat = game.xrPresentation = null; game.sessionStartRequested = false; } });
  return { game, graph, host, controller, calls, run: () => xr ? game.playInHostedVr(host, { collectionId: 'next', packageId: 'next' }, { signal: controller.signal }) : game.playInHosted(host, { collectionId: 'next', packageId: 'next' }, { signal: controller.signal }) };
}
for (const xr of [false, true]) for (const stage of ['selection', 'body']) test(`native ${xr ? 'VR' : 'flat'} hosted ${stage} wait aborts promptly without a late start`, async () => {
  const pending = deferred();
  const f = hostedPreparationFixture(xr, stage === 'selection' ? { selectionWait: pending } : { startWait: pending });
  const running = f.run(); await turn(); f.controller.abort();
  await assert.rejects(running, { name: 'AbortError' });
  assert.equal(f.calls.filter(call => call === 'end').length, 1);
  if (stage === 'body') assert.equal(f.calls.find(call => call instanceof AbortSignal)?.aborted, true);
  pending.resolve(); await turn();
  assert.ok(!f.calls.includes('start')); assert.equal(f.game.hostedVr, null); assert.equal(f.game.hostedFlat, null);
});
for (const xr of [false, true]) test(`native ${xr ? 'VR' : 'flat'} stale hosted owner cannot stop or park a newer run`, async () => {
  const pending = deferred(), f = hostedPreparationFixture(xr, { selectionWait: pending });
  const running = f.run(); await turn();
  const newer = { ...f.host }; f.game[xr ? 'hostedVr' : 'hostedFlat'] = newer;
  f.controller.abort(); await assert.rejects(running, { name: 'AbortError' });
  pending.resolve(); await turn();
  assert.equal(f.game[xr ? 'hostedVr' : 'hostedFlat'], newer);
  assert.ok(!f.calls.includes('end')); assert.ok(!f.calls.includes('start'));
});
for (const stage of ['camera', 'video', 'cv']) test(`actual native Start cancels ${stage} readiness before requestStart and cannot commit late`, async () => {
  const f = fixture({ xr: false }), pending = deferred(), entered = deferred(), controller = new AbortController();
  let starts = 0, rollbacks = 0, cameraSignal; const progress = [];
  f.snapshot.session.state = 'idle';
  f.graph.gameplay.requestStart = () => { starts++; };
  f.graph.video.getRetainedCameraStream = () => stage === 'camera' ? null : {};
  f.graph.video.requestCamera = async (_source, options) => { cameraSignal = options.signal; entered.resolve(); await pending.promise; return { status: 'granted' }; };
  f.graph.video.play = async () => { if (stage === 'video') { entered.resolve(); await pending.promise; } };
  Object.assign(f.game, { attachRetainedCamera() {}, startCv: async () => { if (stage === 'cv') { entered.resolve(); await pending.promise; } },
    watchPublicModelDownload: () => () => {}, async rollbackUncommittedMediaAction() { rollbacks++; } });
  const starting = f.game.startSession('play', { signal: controller.signal, onProgress: value => progress.push(value) });
  await entered.promise; controller.abort();
  await assert.rejects(starting, { name: 'AbortError' });
  assert.equal(rollbacks, 1); assert.equal(starts, 0); assert.equal(f.game.sessionStartRequested, false);
  if (stage === 'camera') assert.equal(cameraSignal, controller.signal);
  assert.ok(progress.some(value => value.phase === ({ camera: 'camera-acquisition', video: 'video-readiness', cv: 'tracking-model' })[stage]));
  assert.ok(progress.every(value => !Object.hasOwn(value, 'percent')));
  pending.resolve(); await turn(); assert.equal(starts, 0);
});
for (const xr of [false, true]) test(`actual ${xr ? 'VR' : 'flat'} hosted end cannot park a replacement while stop settles`, async () => {
  const f = fixture({ xr }), pending = deferred();
  f.game.stop = () => pending.promise;
  const ending = f.game.endHostedPlay('host');
  const newer = { ...f.host }; f.game[xr ? 'hostedVr' : 'hostedFlat'] = newer;
  pending.resolve(); await ending;
  assert.equal(f.game[xr ? 'hostedVr' : 'hostedFlat'], newer);
  assert.ok(!f.events.includes('park'));
});

test('native fallback carries cancellation to actual vendor fetch body after response headers', async () => {
  const { BeatSaverTransport } = await import('@aerobeat/web-vendor-beatsaver');
  const entered = deferred(); let fetchSignal, cancelled = false;
  // The browser fetch/body is the controlled port; the vendor transport is real. No HTTP occurs.
  const transport = new BeatSaverTransport({ fetch: async (_url, options) => {
    fetchSignal = options.signal;
    const body = new ReadableStream({ start(controller) { options.signal.addEventListener('abort', () => { cancelled = true; controller.error(options.signal.reason); }, { once: true }); } });
    entered.resolve(); return new Response(body, { status: 200 });
  }, maxRetries: 0 });
  const f = importPreparationFixture({ vendor: { acquireVersion: (_map, _version, options) => transport.getBytes(new URL('https://synthetic.invalid/map.zip'), options) } });
  const preparing = f.game.prepareBeatSaverById('238a', { signal: f.controller.signal });
  await entered.promise; await turn(); f.controller.abort();
  await assert.rejects(preparing, { name: 'AbortError' });
  await f.game.lifecycleIntentTail;
  assert.equal(fetchSignal.aborted, true); assert.equal(cancelled, true);
});

test('actual native Start reports body state without inventing tracking readiness', async () => {
  const f = fixture(), progress = [];
  f.graph.gameplay.requestStart = () => { f.snapshot.session.state = 'calibrating'; };
  await f.game.startSession('play', { input: 'xr', onProgress: value => progress.push(value) });
  assert.equal(progress.find(value => value.phase === 'body-readiness')?.state, 'calibrating');
  assert.equal(f.snapshot.session.state, 'calibrating', 'progress cannot skip T-pose, create fresh input or advance native state');
});
function actualEnterVr(overrides = {}) {
  const dependencies = { createXrCalibration: () => ({}), xrModeCalibration: () => ({}), xrRendererRig: () => ({}),
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } }, document: { hidden: false }, ...overrides };
  return Function(...Object.keys(dependencies), `return ({${between('  async enterVr(', '  /** Warm verified packages')}}).enterVr;`)(...Object.values(dependencies));
}
function xrAttachFixture({ pending, tasks = [] } = {}) {
  const f = hostedPreparationFixture(true), events = []; let callbacks;
  f.game.enterVr = actualEnterVr({ setTimeout: callback => tasks.push(callback) });
  f.graph.renderer.startXrPresentation = async value => { callbacks = value; await pending?.promise; };
  f.graph.renderer.parkHosted = () => events.push('park');
  Object.assign(f.game, { equipmentModeForSession: () => 'flow', testAutomaticFeedbackEnabled: false, frameTimer: 0,
    syncVrButton() {}, runXrFrame() {}, renderEquipmentConfigControls() {}, measureContainer() {}, releaseHostedVr() { events.push('release'); },
    dispatchEvent: value => events.push(value) });
  return { ...f, events, callbacks: () => callbacks };
}
test('a kept VR scene stays in place for the next song without becoming a calibration', async () => {
  for (const same of [true, false]) {
    const f = xrAttachFixture(), session = {}, body = { yaw: 90 }; let rig;
    f.game.enterVr = actualEnterVr({ createXrCalibration: () => ({ yaw: 0 }), xrModeCalibration: value => value, xrRendererRig: value => value });
    f.graph.renderer.startXrPresentation = async value => { rig = value.rig; };
    f.host.app.xr.session = session; f.game.hostedVrPlacement = { session: same ? session : {}, body, mode: 'flow' };
    await f.run();
    assert.equal(rig.yaw, same ? 90 : 0, 'another headset session starts from the default place');
    assert.equal(f.game.xrPresentation.recentred, false, 'the first frame still measures the athlete');
    assert.ok(!f.game.xrPresentation.keptCalibration); assert.equal(f.game.hostedVrPlacement, null);
  }
});
test('late native XR attach completion and stale onEnd cannot mutate a newer owner', async () => {
  const pending = deferred(), f = xrAttachFixture({ pending });
  const running = f.run(); await turn(); f.controller.abort();
  await assert.rejects(running, { name: 'AbortError' });
  const newerHost = { ...f.host }, newerPresentation = {}, newerLoop = {};
  f.game.hostedVr = newerHost; f.game.xrPresentation = newerPresentation; f.game.frameLoop = newerLoop; f.game.frameTimer = 17;
  pending.resolve(); await turn(); f.callbacks().onEnd();
  assert.equal(f.game.hostedVr, newerHost); assert.equal(f.game.xrPresentation, newerPresentation);
  assert.equal(f.game.frameLoop, newerLoop); assert.equal(f.game.frameTimer, 17); assert.equal(f.events.length, 0);
});
test('queued native XR-end park is scoped to the ended owner, never its replacement', async () => {
  const tasks = [], f = xrAttachFixture({ tasks });
  await f.run(); f.callbacks().onEnd();
  assert.equal(tasks.length, 1);
  const newerHost = { ...f.host }; f.game.hostedVr = newerHost; f.game.xrPresentation = {};
  tasks.shift()();
  assert.equal(f.game.hostedVr, newerHost); assert.ok(!f.events.includes('park')); assert.ok(!f.events.includes('release'));
});
test('signal-bearing native selection preserves its existing30s bound', async () => {
  let now = 0; const timers = [], progress = [];
  const Native = preparationNative({ performance: { now: () => now }, setTimeout: (callback, delay) => {
    timers.push(delay); queueMicrotask(() => { now += delay; callback(); }); return 1;
  }, clearTimeout() {} });
  const f = hostedPreparationFixture(false);
  f.game.settlePlayableSelection = Native.prototype.settlePlayableSelection;
  f.game.startWhenPlayable = Native.prototype.startWhenPlayable;
  f.game.downloadedPlayable = () => false;
  f.game.pendingLibrarySelection = deferred().promise;
  await assert.rejects(f.game.startWhenPlayable('play', { signal: f.controller.signal, onProgress: value => progress.push(value) }, 1, f.graph, null, () => true), /hosted_song_not_ready.*30 s/);
  assert.deepEqual(timers, [30000]); assert.ok(!f.calls.includes('start'));
  assert.deepEqual(progress, [{ phase: 'selection-settling' }]);
});
for (const xr of [false, true]) test(`native ${xr ? 'VR' : 'flat'} hosted start forwards actual stages through third options`, async () => {
  const f = hostedPreparationFixture(xr), progress = [];
  await f.game[xr ? 'playInHostedVr' : 'playInHosted'](f.host, { collectionId: 'incoming', packageId: 'incoming-package' }, { signal: f.controller.signal, onProgress: value => progress.push(value) });
  const phases = progress.map(value => value.phase);
  assert.ok(phases.includes('host-attach')); assert.ok(phases.includes('selection-settling')); assert.ok(phases.includes('session-start'));
  if (xr) assert.ok(phases.includes('xr-presentation'));
  assert.ok(progress.every(value => !Object.hasOwn(value, 'percent')));
});
for (const xr of [false, true]) test(`actual ${xr ? 'XR' : 'flat'} host frames cannot restage outgoing Flow while incoming Boxing selection awaits`, async () => {
  const selection = deferred(), f = hostedPreparationFixture(xr), draws = []; let selected = 'flow';
  f.game.frameTimer = 0;
  Object.assign(f.game, { observeEnvironmentLoad() {}, renderGameplay: () => draws.push(selected), equipmentModeForSession: () => 'flow',
    pollXrButtons() {}, updateHostedCompletion() {}, syncXrHud() {}, syncAthleteDevOverlay() {},
    enterVr: async () => { f.game.xrPresentation = { recentred: true, generation: 1, mode: 'flow', fadeInFromMs: null }; },
    requestLibrarySelection: async () => { await selection.promise; selected = 'boxing'; } });
  const starting = f.run(); await turn();
  const frame = () => xr ? f.game.runXrFrame(f.graph, f.game.xrPresentation) : f.game.runHostedFlatFrame(f.graph, 1);
  frame(); frame();
  assert.deepEqual(draws, [], 'pending host frames must not draw outgoing chart or equipment');
  selection.resolve(); await starting;
  frame(); assert.deepEqual(draws, ['boxing'], 'actual incoming native Start releases normal drawing');
});
for (const xr of [false, true]) test(`native ${xr ? 'XR' : 'flat'} incoming preparation cannot complete the retired outgoing session`, async () => {
  const f = fixture({ xr }); f.host.preparing = true;
  f.game.sessionGeneration += 1; // Actual content retirement occurs before incoming requestStart.
  f.game.updateHostedCompletion(f.graph);
  f.time(10000); f.frame(); await f.flush();
  assert.equal(f.tasks.length, 0); assert.equal(ended(f).length, 0); assert.ok(!f.events.includes('park'));
  assert.equal(f.game.hostedCompletion, null);
});
for (const xr of [false, true]) test(`actual nonselecting preparation preserves live ${xr ? 'XR' : 'flat'} owner, audio, field and glove resources`, async () => {
  const f = fixture({ xr, prepared: false }), p = importPreparationFixture(), Native = preparationNative(), conversion = deferred();
  for (const method of ['prepareBeatSaverById', 'convertAcquired', 'enqueueLifecycleIntent', 'enqueueImportIntent', 'importProgressSnapshot', 'isLifecycleIntentOwner', 'isSessionCurrent']) f.game[method] = Native.prototype[method];
  f.graph.vendor = p.vendor; f.graph.authoring = p.authoring; f.graph.profiles = p.graph.profiles;
  f.graph.authoring.convertAllStandardAndPersist = () => conversion.promise;
  const source = {}, field = { enabled: true }, glove = { enabled: true }; let audioPosition = 1000;
  Object.assign(f.graph.audio, { source, getStatus: () => ({ state: 'playing', positionSeconds: audioPosition / 1000 }), stop: () => assert.fail('prefetch stopped live audio') });
  Object.assign(f.graph.renderer, { field, glove, attachHosted: () => assert.fail('prefetch reattached the field'), parkHosted: () => assert.fail('prefetch parked the field'), detach: () => assert.fail('prefetch disposed the field') });
  Object.assign(f.game, { activeAbort: new AbortController(), browsedMaps: new Map(), lifecycleIntentGeneration: 0, lifecycleIntentTail: Promise.resolve(),
    runDisplayFrame() { audioPosition += 20; f.events.push('live-frame'); }, syncXrHud() {}, activeSessionAction: 'start' });
  f.snapshot.session.state = 'playing';
  const owner = { sessionGeneration: f.game.sessionGeneration, actionGeneration: f.game.sessionActionGeneration, host: f.host, presentation: f.game.xrPresentation, renderer: f.graph.renderer };
  const assertLive = () => {
    assert.equal(f.game.isSessionCurrent(owner.sessionGeneration, 1, f.graph), true);
    assert.equal(f.game.sessionActionGeneration, owner.actionGeneration); assert.equal(f.game[xr ? 'hostedVr' : 'hostedFlat'], owner.host);
    assert.equal(f.game.xrPresentation, owner.presentation); assert.equal(f.graph.renderer, owner.renderer);
    assert.equal(f.graph.audio.source, source); assert.equal(f.graph.audio.getStatus().state, 'playing');
    assert.equal(f.graph.renderer.field, field); assert.equal(f.graph.renderer.glove, glove); assert.equal(field.enabled, true); assert.equal(glove.enabled, true);
    assert.equal(f.snapshot.session.state, 'playing'); assert.equal(f.game.sessionStartRequested, true);
  };
  f.frame(); const preparing = f.game.prepareBeatSaverById('238a', { signal: p.controller.signal });
  await turn(); assertLive(); f.frame(); f.frame();
  conversion.resolve(p.result); await preparing; assertLive(); f.frame();
  assert.equal(audioPosition, 1080); assert.equal(f.events.filter(value => value === 'live-frame').length, 4);
  assert.ok(!f.events.includes('park')); assert.equal(f.game.lifecycleIntentActiveGeneration, 0);
});
test('native completion event follows park/release; its finally cannot clear a replacement host', async () => {
  const f = fixture(), replacement = {};
  f.game.dispatchEvent = event => { f.events.push(event); if (event.type === 'aerobeat-hosted-play-end') f.game.hostedVr = replacement; };
  await f.game.endHostedPlay('completed');
  assert.equal(f.game.hostedVr, replacement); assert.equal(f.events.filter(value => value === 'park').length, 1);
  assert.ok(f.events.indexOf('park') < f.events.indexOf(ended(f)[0]));
});
for (const cancelPreparation of [false, true]) test(`actual nonselecting preparation ${cancelPreparation ? 'abort' : 'enqueue'} cannot supersede native Start awaiting body readiness`, async () => {
  const f = fixture({ xr: false }), p = importPreparationFixture(), Native = preparationNative();
  const pending = deferred(), entered = deferred(), signal = new AbortController(); let owner, starts = 0, rollbacks = 0, metadataCalls = 0;
  for (const method of ['prepareBeatSaverById', 'convertAcquired', 'enqueueImportIntent', 'importProgressSnapshot', 'isLifecycleIntentOwner', 'isActionIntentOwner', 'isSessionCurrent']) f.game[method] = Native.prototype[method];
  f.game.enqueueLifecycleIntent = function (kind, operation) {
    return Native.prototype.enqueueLifecycleIntent.call(this, kind, current => { if (kind === 'session-start') owner = current; return operation(current); });
  };
  const metadata = p.vendor.getMapById; p.vendor.getMapById = (...args) => { metadataCalls++; return metadata(...args); };
  Object.assign(f.graph, { vendor: p.vendor, authoring: p.authoring, profiles: p.graph.profiles });
  Object.assign(f.game, { activeAbort: new AbortController(), browsedMaps: new Map(), lifecycleIntentGeneration: 0, lifecycleIntentTail: Promise.resolve(),
    attachRetainedCamera() {}, beginPlayMovementRecording() {}, watchPublicModelDownload: () => () => {}, startCv: async () => { entered.resolve(); await pending.promise; },
    async rollbackUncommittedMediaAction() { rollbacks++; } });
  f.snapshot.session.state = 'idle'; f.graph.video.getRetainedCameraStream = () => ({}); f.graph.video.play = async () => {};
  f.graph.gameplay.requestStart = () => { starts++; f.snapshot.session.state = 'countdown'; };
  const starting = f.game.startSession('play', { signal: signal.signal }); await entered.promise;
  const sessionGeneration = f.game.sessionGeneration, actionGeneration = f.game.sessionActionGeneration;
  assert.equal(f.game.isActionIntentOwner(owner, sessionGeneration, actionGeneration), true);
  const preparing = f.game.prepareBeatSaverById('238a', { signal: p.controller.signal }); await turn();
  assert.ok(f.game.lifecycleIntentGeneration > owner.generation, 'a later import has genuinely queued');
  assert.equal(f.game.isActionIntentOwner(owner, sessionGeneration, actionGeneration), true, 'pending Start remains native action owner');
  assert.equal(metadataCalls, 0, 'background import cannot interleave before native Start commits');
  if (cancelPreparation) { p.controller.abort(); await assert.rejects(preparing, { name: 'AbortError' }); }
  assert.equal(f.game.isActionIntentOwner(owner, sessionGeneration, actionGeneration), true);
  assert.equal(signal.signal.aborted, false); assert.equal(f.game.activeAbort.signal.aborted, false);
  pending.resolve(); await starting; if (!cancelPreparation) await preparing; await f.game.lifecycleIntentTail;
  assert.equal(starts, 1); assert.equal(rollbacks, 0); assert.equal(metadataCalls, cancelPreparation ? 0 : 1);
  assert.equal(f.game.sessionGeneration, sessionGeneration); assert.equal(f.game.sessionActionGeneration, actionGeneration);
  assert.equal(f.game.sessionStartRequested, true); assert.equal(f.game.activeSessionAction, 'start'); assert.equal(f.snapshot.session.state, 'countdown');
});
test('actual renderer parked same-app reuse retains world and glove identities without asset reload', async () => {
  const { AeroPlayCanvasRenderer } = await import('@aerobeat/web-renderer');
  const renderer = new AeroPlayCanvasRenderer(); const pc = renderer.playcanvas;
  // Controlled host/graphics ports; real renderer park/unpark and real PlayCanvas entities, no app/GPU startup.
  const app = Object.create(pc.AppBase.prototype), rig = new pc.Entity('controlled-rig'), camera = new pc.Entity('controlled-camera');
  Object.defineProperty(app, 'graphicsDevice', { value: { canvas: {} } });
  Object.defineProperty(app, 'scene', { value: { ambientLight: new pc.Color(.1, .2, .3), exposure: .8 } });
  Object.defineProperty(camera, 'camera', { value: { layers: [101, 9], gammaCorrection: 1, toneMapping: 1 } });
  rig._enabledInHierarchy = true; // Synthetic host replaces AppBase.root's enabled hierarchy.
  const root = new pc.Entity('aero-gameplay-world'); rig.addChild(root);
  const field = new pc.Entity('retained-track'), glove = new pc.Entity('retained-glove'); root.addChild(field); root.addChild(glove);
  Object.assign(renderer, { app, cameraEntity: camera, hostedWorldRoot: root, gameplayGridLayer: { id: 101 },
    hosted: { rig, parked: false, flat: null, restore: { gammaCorrection: 1, toneMapping: 1, ambient: new pc.Color(.1, .2, .3), exposure: .8 } },
    trackRamp: { entity: field }, equipmentPools: new Map([['glove', [glove]]]) });
  renderer.gameplayAssetLoader.preload = () => assert.fail('reuse reloaded assets');
  renderer.detach = () => assert.fail('reuse disposed retained world');
  renderer.parkHosted();
  assert.equal(root.enabled, false); assert.equal(field.enabled, false); assert.equal(glove.enabled, false);
  renderer.attachHosted({ app, camera, parent: rig });
  assert.equal(renderer.hostedWorldRoot, root); assert.equal(renderer.trackRamp.entity, field); assert.equal(renderer.equipmentPools.get('glove')[0], glove);
  assert.equal(root.enabled, true); assert.equal(renderer.hostedWorldReuses, 1);
});
function hostedReadinessFixture(xr, initialState = 'calibrating') {
  const f = hostedPreparationFixture(xr), snapshot = f.graph.gameplay.getSnapshot(), listeners = new Set(), progress = [];
  const setState = state => { snapshot.session.state = state; for (const listener of [...listeners]) listener(snapshot); };
  const start = f.game.startSession.bind(f.game);
  Object.assign(f.graph.gameplay, { subscribe(listener) { listeners.add(listener); listener(snapshot); return () => listeners.delete(listener); },
    stop: () => setState('stopped'), setLeaseSnapshot() {} });
  f.graph.audio = { async stop() { f.calls.push('audio-stop'); } }; f.graph.cv = { async stop() {} }; f.graph.video = { pause() {} };
  const native = fixture({ xr }).game;
  Object.assign(f.game, { frameTimer: 0, isConnected: true, lifecycle: 'connected', sessionActionGeneration: 1,
    startSession: async (...args) => { await start(...args); setState(initialState); },
    enterVr: async () => { f.game.xrPresentation = { recentred: true, generation: 1, mode: 'flow', fadeInFromMs: null }; },
    observeEnvironmentLoad() {}, renderGameplay() { f.calls.push('native-frame'); }, equipmentModeForSession: () => 'flow', pollXrButtons() {}, updateHostedCompletion() {}, syncXrHud() {}, syncAthleteDevOverlay() {},
    endHostedPlay: native.endHostedPlay, stop: native.stop, releaseHostedVr: native.releaseHostedVr,
    assertConnected() {}, finishAdaptiveSong() {}, resetTestEquipmentAuthoringState() {}, detachPrivateCameraPresentation() {}, syncAuthoredTransitionPresentation() {},
    syncContentPlayback() {}, publish() {}, videoElement: () => ({}), getSnapshot: () => snapshot, syncVrButton() {}, dispatchEvent(event) { f.calls.push(event.type); } });
  f.graph.renderer.parkHosted = () => { f.calls.push('park'); f.game.xrPresentation = null; };
  const run = (options = {}) => {
    const arguments_ = [f.host, { collectionId: 'next', packageId: 'next' }, { signal: f.controller.signal, onProgress: value => progress.push(value), ...options }];
    return xr ? f.game.playInHostedVr(...arguments_) : f.game.playInHosted(...arguments_);
  };
  return { ...f, snapshot, listeners, progress, setState, run, frame: () => xr ? f.game.runXrFrame(f.graph, f.game.xrPresentation) : f.game.runHostedFlatFrame(f.graph, 1) };
}
for (const xr of [false, true]) {
  test(`native ${xr ? 'XR' : 'flat'} hosted default still resolves at calibrating Start commit`, async () => {
    const f = hostedReadinessFixture(xr); await f.run();
    assert.equal(f.snapshot.session.state, 'calibrating'); assert.equal(f.listeners.size, 0); assert.ok(!f.calls.includes('park'));
  });
  for (const ready of ['countdown', 'playing']) test(`native ${xr ? 'XR' : 'flat'} awaitReady waits existing ${ready} while calibration frames continue`, async () => {
    const f = hostedReadinessFixture(xr); let resolved = false;
    const starting = f.run({ awaitReady: true }).then(() => { resolved = true; }); await turn();
    assert.equal(resolved, false); assert.equal(f.listeners.size, 1); assert.equal(f.snapshot.session.state, 'calibrating');
    assert.equal((f.game.hostedVr ?? f.game.hostedFlat).preparing, false, 'Start committed; existing native calibration frames must not be suppressed');
    f.frame(); assert.ok(f.calls.includes('native-frame'));
    f.setState(ready); await starting;
    assert.equal(f.listeners.size, 0); assert.deepEqual(f.progress.filter(value => value.phase === 'body-readiness').map(value => value.state), ['calibrating', ready]);
    assert.ok(!f.calls.includes('park'));
  });
  test(`native ${xr ? 'XR' : 'flat'} awaitReady abort stops and parks its still-calibrating host before rejecting`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    f.controller.abort(); await assert.rejects(starting, { name: 'AbortError' });
    assert.equal(f.listeners.size, 0); assert.equal(f.snapshot.session.state, 'stopped'); assert.equal(f.game.sessionStartRequested, false);
    assert.equal(f.game.hostedVr ?? f.game.hostedFlat, null); assert.ok(f.calls.includes('audio-stop')); assert.equal(f.calls.filter(value => value === 'park').length, 1);
    const count = f.progress.length; f.setState('countdown'); assert.equal(f.progress.length, count, 'no late progress after abort');
  });
  test(`native ${xr ? 'XR' : 'flat'} stale awaitReady abort cannot stop or park replacement host`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    const replacement = { app: {}, camera: {} }; f.game[xr ? 'hostedVr' : 'hostedFlat'] = replacement;
    f.controller.abort(); await assert.rejects(starting, { name: 'AbortError' });
    assert.equal(f.game[xr ? 'hostedVr' : 'hostedFlat'], replacement); assert.equal(f.listeners.size, 0);
    assert.ok(!f.calls.includes('audio-stop')); assert.ok(!f.calls.includes('park'));
  });
  for (const token of ['sessionGeneration', 'sessionActionGeneration']) test(`native ${xr ? 'XR' : 'flat'} stale readiness cannot tear down newer ${token} in the same host`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    const owner = f.game.hostedVr ?? f.game.hostedFlat; f.game[token] += 1; f.setState('countdown');
    await assert.rejects(starting, { name: 'AbortError' }); assert.equal(f.listeners.size, 0);
    assert.equal(f.game.hostedVr ?? f.game.hostedFlat, owner); assert.equal(f.game.sessionStartRequested, true);
    assert.ok(!f.calls.includes('audio-stop')); assert.ok(!f.calls.includes('park'));
  });
  test(`native ${xr ? 'XR' : 'flat'} old readiness abort preserves successor action in the same host`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    const owner = f.game.hostedVr ?? f.game.hostedFlat; f.game.sessionGeneration += 1; f.controller.abort();
    await assert.rejects(starting, { name: 'AbortError' }); assert.equal(f.listeners.size, 0);
    assert.equal(f.game.hostedVr ?? f.game.hostedFlat, owner); assert.ok(!f.calls.includes('audio-stop')); assert.ok(!f.calls.includes('park'));
  });
  test(`native ${xr ? 'XR' : 'flat'} awaitReady handles synchronous ready subscription without retaining listener`, async () => {
    const f = hostedReadinessFixture(xr, 'countdown'); await f.run({ awaitReady: true }); assert.equal(f.listeners.size, 0);
  });
  test(`native ${xr ? 'XR' : 'flat'} awaitReady abort during synchronous progress removes its subscription`, async () => {
    const f = hostedReadinessFixture(xr, 'countdown');
    await assert.rejects(f.run({ awaitReady: true, onProgress(value) { if (value.phase === 'body-readiness') f.controller.abort(); } }), { name: 'AbortError' });
    assert.equal(f.listeners.size, 0); assert.equal(f.game.hostedVr ?? f.game.hostedFlat, null); assert.ok(f.calls.includes('park'));
  });
  test(`native ${xr ? 'XR' : 'flat'} awaitReady honors cancellation before its ready continuation returns`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    f.setState('countdown'); f.controller.abort(); await assert.rejects(starting, { name: 'AbortError' });
    assert.equal(f.listeners.size, 0); assert.ok(f.calls.includes('park'));
  });
  test(`native ${xr ? 'XR' : 'flat'} readiness notification cannot resolve or end a replacement owner`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    const replacement = {}; f.game[xr ? 'hostedVr' : 'hostedFlat'] = replacement; f.setState('countdown');
    await assert.rejects(starting, { name: 'AbortError' }); assert.equal(f.listeners.size, 0);
    assert.equal(f.game[xr ? 'hostedVr' : 'hostedFlat'], replacement); assert.ok(!f.calls.includes('park')); assert.ok(!f.calls.includes('audio-stop'));
  });
  test(`native ${xr ? 'XR' : 'flat'} awaitReady rejects native stop instead of claiming tracking readiness`, async () => {
    const f = hostedReadinessFixture(xr), starting = f.run({ awaitReady: true }); await turn();
    f.setState('stopped'); await assert.rejects(starting, /hosted_start_not_ready: stopped/);
    assert.equal(f.listeners.size, 0); assert.equal(f.game.hostedVr ?? f.game.hostedFlat, null); assert.ok(f.calls.includes('park'));
  });
}
for (const xr of [false, true]) {
  test(`native ${xr ? 'XR' : 'flat'} concurrent end callers await the same pending stop and park`, async () => {
    const f = fixture({ xr }), stop = deferred(); let stops = 0, secondDone = false;
    f.game.stop = () => { stops++; return stop.promise; };
    const first = f.game.endHostedPlay('host'), shared = f.game.endHostedPlay('host'); assert.equal(shared, first);
    const second = shared.then(() => { secondDone = true; });
    try {
      await turn(); assert.equal(secondDone, false, 'a navigation caller cannot finish while signal cleanup still waits for stop');
      assert.equal(stops, 1); assert.ok(!f.events.includes('park'));
    } finally { stop.resolve(); await Promise.all([first, second]); }
    assert.equal(f.events.filter(value => value === 'park').length, 1); assert.equal(ended(f).length, 1);
    assert.ok(f.events.indexOf('park') < f.events.indexOf(ended(f)[0])); assert.equal(f.game.hostedPlayEnding, false);
  });
  test(`native ${xr ? 'XR' : 'flat'} concurrent end callers both receive stop failure after owned park`, async () => {
    const f = fixture({ xr }), stop = deferred(); f.game.stop = () => stop.promise;
    const first = f.game.endHostedPlay('host'), second = f.game.endHostedPlay('host');
    const results = Promise.allSettled([first, second]); await turn(); assert.ok(!f.events.includes('park'));
    const error = new Error('owned-stop-failed'); stop.reject(error);
    const settled = await results; assert.deepEqual(settled.map(value => value.status), ['rejected', 'rejected']);
    assert.ok(settled.every(value => value.reason === error)); assert.equal(f.events.filter(value => value === 'park').length, 1);
    assert.equal(f.game.hostedPlayEnding, false); assert.equal(f.game.hostedPlayEndPromise, null);
  });
  test(`native ${xr ? 'XR' : 'flat'} pending end cannot release or park a replacement owner`, async () => {
    const f = fixture({ xr }), stop = deferred(); f.game.stop = () => stop.promise;
    const first = f.game.endHostedPlay('host'), joined = f.game.endHostedPlay('host'); await turn();
    const replacement = { ...f.host }; f.game[xr ? 'hostedVr' : 'hostedFlat'] = replacement;
    stop.resolve(); await Promise.all([first, joined]);
    assert.equal(f.game[xr ? 'hostedVr' : 'hostedFlat'], replacement); assert.ok(!f.events.includes('park')); assert.equal(ended(f).length, 0);
  });
}
// Controlled native-media ports exercise real Audio + Gameplay; this is source
// regression evidence, not a forced-end browser/playlist acceptance run.
for (const rate of [0.75, 1, 1.25]) test(`native media EOF at ${rate}x retires consecutive songs, never elapsed wall time`, async t => {
  const { createAeroWebAudioService } = await import('@aerobeat/web-audio');
  const { createAeroGameplaySessionCoordinator } = await import('@aerobeat/web-gameplay');
  let duration = 10, media;
  const context = { state: 'running', currentTime: 1000, destination: {},
    async resume() {}, async suspend() {},
    async decodeAudioData() { return { duration, sampleRate: 48000, numberOfChannels: 2, length: duration * 48000 }; },
    createMediaElementSource() { return { connect() {}, disconnect() {} }; },
    createGain() { return { gain: { value: 1 }, connect() {}, disconnect() {} }; }
  };
  const audio = createAeroWebAudioService({ audioContext: context, initialLeaseActive: true, mediaElementFactory() {
    const listeners = new Map();
    media = { currentTime: 0, playbackRate: 1, preservesPitch: true, paused: true, ended: false, seeking: false, readyState: 4,
      async play() { this.paused = false; this.emit('playing'); }, pause() { this.paused = true; }, load() {}, removeAttribute() {},
      addEventListener(name, listener) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(listener); },
      removeEventListener(name, listener) { listeners.get(name)?.delete(listener); },
      emit(name) { for (const listener of listeners.get(name) ?? []) listener(); }
    }; return media;
  } });
  const coordinator = createAeroGameplaySessionCoordinator({ sessionId: `terminal-rate-${rate}` });
  t.after(() => { audio.destroy(); coordinator.destroy(); });
  const hash = value => ({ schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: value.repeat(64) });
  let timestampMs = 1_000_000;
  for (const song of [1, 2]) {
    duration = song === 1 ? 10 : 20;
    await audio.load({ id: `song-${song}:audio`, label: `Song ${song}`, kind: 'array-buffer', arrayBuffer: new Uint8Array([song]).buffer });
    audio.setPlaybackRate(rate); await audio.play();
    coordinator.configureContent({ packageId: `song-${song}`, selectedVariant: { variantId: 'flow', chartId: 'flow-chart', mode: 'flow', rulesetId: 'flow_colliders_v1', recipeId: null, ranked: false, localOnly: true, modifierIds: [], mapHash: hash('a'), scoreIdentityHash: hash('b') }, resolvedEvents: [] }, { purpose: 'visual_test' });
    coordinator.requestStart(timestampMs, { schema: 'aerobeat/gameplay_session_start', version: 1, purpose: 'visual_test' });
    assert.equal(coordinator.getSnapshot().session.state, 'playing');
    context.currentTime += 1000; media.currentTime = 4;
    coordinator.advance({ timestampMs: ++timestampMs, clock: audio.getClockSnapshot() });
    assert.equal(media.playbackRate, rate); assert.equal(coordinator.getSnapshot().session.timelinePositionMs, 4000);
    assert.equal(coordinator.getSnapshot().session.state, 'playing', 'old wall-clock time cannot complete this new native song');
    media.currentTime = duration; media.ended = true; media.emit('ended');
    const clock = audio.getClockSnapshot(); assert.equal(clock.playing, false); assert.equal(clock.positionSeconds, duration);
    coordinator.advance({ timestampMs: ++timestampMs, clock });
    assert.equal(coordinator.getSnapshot().session.state, 'completed');
    const f = fixture({ xr: false }); f.graph.gameplay = coordinator; f.graph.audio = audio;
    await f.game.endHostedPlay('completed');
    assert.equal(ended(f).length, 1); assert.equal(f.game.sessionStartRequested, false);
    assert.equal(coordinator.getSnapshot().session.state, 'completed');
  }
});

test('awaitReady observes the actual gameplay coordinator calibrating to countdown, without a new readiness condition', async () => {
  const { createAeroGameplaySessionCoordinator } = await import('@aerobeat/web-gameplay');
  const coordinator = createAeroGameplaySessionCoordinator({ sessionId: 'native-await-ready' });
  const hash = value => ({ schema: 'aerobeat/content_hash', version: 1, algorithm: 'sha256', value: value.repeat(64) });
  coordinator.configureContent({ packageId: 'song', selectedVariant: { variantId: 'flow', chartId: 'flow-chart', mode: 'flow', rulesetId: 'flow_colliders_v1', recipeId: null, ranked: false, localOnly: true, modifierIds: [], mapHash: hash('a'), scoreIdentityHash: hash('b') }, resolvedEvents: [] });
  coordinator.requestStart(0); assert.equal(coordinator.getSnapshot().session.state, 'calibrating');
  const f = hostedReadinessFixture(false), owner = {}; f.graph.gameplay = coordinator; f.game.hostedFlat = owner;
  const states = []; const waiting = f.game.awaitHostedGameplayReady(f.graph, 1, owner, { signal: f.controller.signal, onProgress: value => states.push(value.state) });
  coordinator.advance({ timestampMs: 1, clock: { positionSeconds: 0, contextTimeSeconds: 0, playing: false }, input: {
    sourceIdentity: 'camera', calibration: { calibrationId: 'cal', readiness: 'countdown' }, tracking: { gameplayPaused: false, freshCalibrationRequired: false }, countdownFrozen: false, latestEvidence: null, straightQualifications: [] } });
  // Existing native input loop requests the already-calibrated countdown; the observer never does.
  assert.equal(coordinator.requestStart(1).accepted, true);
  await waiting; assert.deepEqual(states, ['calibrating', 'countdown']); coordinator.destroy();
});

// Execute the same native presentation methods as the activation path. No
// timers or timing threshold: the regression is unnecessary hidden input work.
function authoringPresentationFixture(withPanel = true) {
  class Panel { setAttribute(name, value) { this[name] = value; } }
  const document = { hidden: false }, panel = withPanel ? new Panel() : null;
  const methods = between('  debugCameraSnapshot()', '  /** @param {{visible:boolean,enabled:boolean}}') +
    between('  testPresentationAuthoringSnapshot()', '  applyTestPresentationControls()');
  const Native = vm.runInNewContext(`class Native { ${methods} }; Native`, { HTMLElement: Panel, document });
  const game = new Native(), calls = [], refreshed = [];
  const session = { purpose: 'play', state: 'calibrating' };
  const renderer = {
    debugCameraEnabled: false, describe() { return this; },
    setDebugCameraEnabled(value) { this.debugCameraEnabled = value; calls.push(['camera', value]); },
    setDebugCameraAuthoringInputEnabled(value) { calls.push(['input', value]); },
    setGameplayCameraPose() { calls.push(['pose']); }, setDebugCameraSpeedMode() {}
  };
  Object.assign(game, {
    graph: { gameplay: { getSnapshot: () => ({ session }) }, renderer },
    sessionStartRequested: false, activeSessionAction: '', lifecycle: 'connected', menuOpen: true,
    testEquipmentMouseHand: 'off', cameraPoses: { flow: {} }, cameraControlMode: () => 'flow',
    shadowRoot: { querySelector: () => panel }, testPresentationAuthoringEnabled: false,
    authoringValue: 1, releaseDebugCameraControls() { calls.push(['release']); },
    cameraPoseInput: () => ({}), environmentConfigInput: () => ({}), setDebugCameraPoseStatus() {},
    invalidateTestPresentationPicker() { calls.push(['invalidate']); this.testPresentationPickerRequest = null; },
    syncDebugCameraControlState(snapshot) { calls.push(['metadata', snapshot.visible, snapshot.enabled]); },
    renderEnvironmentControls() { refreshed.push(['environment', this.authoringValue]); },
    renderTestPresentationControls() { refreshed.push(['presentation', this.authoringValue]); },
    renderEquipmentConfigControls() { refreshed.push(['equipment', this.authoringValue]); }
  });
  return { game, panel, session, renderer, calls, refreshed, document };
}

test('native authoring refresh skips only inputs inside the hidden Visual Test panel', () => {
  const template = source.slice(source.indexOf('function template()'));
  const panel = template.match(/<aside\b[^>]*data-role="debug-camera-controls"[\s\S]*?<\/aside>/u)?.[0];
  assert.ok(panel, 'actual native template owns the hidden panel');
  for (const marker of ['data-environment-field=', 'data-test-presentation-field=', '${equipmentControlMarkup()}', 'data-role="recording-load"']) {
    assert.ok(panel.includes(marker), `${marker} belongs to the hidden panel, not the standalone drawer`);
  }
  const f = authoringPresentationFixture();
  f.game.syncDebugCameraPresentation();
  f.game.sessionStartRequested = true; f.game.activeSessionAction = 'start';
  f.session.state = 'playing'; f.game.menuOpen = false;
  f.game.authoringValue = 2; f.game.syncDebugCameraPresentation();
  assert.equal(f.panel.hidden, true);
  assert.deepEqual(f.refreshed, [], 'normal Play performs no authoring input refresh');
  assert.equal(f.calls.filter(([name]) => name === 'metadata').length, 2, 'metadata synchronization is retained');
  assert.equal(f.renderer.debugCameraEnabled, false);
});

test('native Visual Test opening and subsequent content/settings publications fully refresh current controls', () => {
  const f = authoringPresentationFixture();
  f.game.syncDebugCameraPresentation(); f.game.authoringValue = 2;
  f.game.sessionStartRequested = true; f.game.activeSessionAction = 'test';
  f.session.purpose = 'visual_test'; f.session.state = 'playing'; f.game.menuOpen = false;
  f.game.syncDebugCameraPresentation();
  assert.equal(f.panel.hidden, false); assert.equal(f.renderer.debugCameraEnabled, true);
  assert.deepEqual(f.refreshed, [['environment', 2], ['presentation', 2], ['equipment', 2]]);
  f.game.authoringValue = 3; f.game.menuOpen = true; f.game.syncDebugCameraPresentation();
  assert.equal(f.panel.hidden, false, 'visible but disabled authoring still refreshes');
  assert.deepEqual(f.refreshed.slice(3), [['environment', 3], ['presentation', 3], ['equipment', 3]]);
});

test('native leaving Visual Test retires camera and picker ownership before skipping hidden input refresh', () => {
  const f = authoringPresentationFixture();
  f.game.sessionStartRequested = true; f.game.activeSessionAction = 'test';
  f.session.purpose = 'visual_test'; f.session.state = 'playing'; f.game.menuOpen = false;
  f.game.syncDebugCameraPresentation(); f.refreshed.length = 0; f.calls.length = 0;
  f.game.testPresentationPickerRequest = {}; f.game.debugCameraPosePickerRequest = {}; f.game.environmentPickerRequest = {};
  f.game.activeSessionAction = 'start'; f.session.purpose = 'play'; f.game.syncDebugCameraPresentation();
  assert.equal(f.panel.hidden, true); assert.equal(f.renderer.debugCameraEnabled, false);
  assert.equal(f.game.testPresentationAuthoringEnabled, false);
  for (const key of ['testPresentationPickerRequest', 'debugCameraPosePickerRequest', 'environmentPickerRequest']) assert.equal(f.game[key], null);
  assert.ok(f.calls.some(([name]) => name === 'release')); assert.ok(f.calls.some(([name]) => name === 'invalidate'));
  assert.ok(f.calls.some(([name]) => name === 'metadata')); assert.deepEqual(f.refreshed, []);
  f.game.activeSessionAction = 'test'; f.session.purpose = 'visual_test'; f.game.authoringValue = 4;
  f.game.syncDebugCameraPresentation();
  assert.deepEqual(f.refreshed, [['environment', 4], ['presentation', 4], ['equipment', 4]], 'reopening never uses stale hidden inputs');
});

test('native authoring refresh preserves adapters without the standard hidden panel', () => {
  const f = authoringPresentationFixture(false); f.game.syncDebugCameraPresentation();
  assert.deepEqual(f.refreshed, [['environment', 1], ['presentation', 1], ['equipment', 1]]);
});
