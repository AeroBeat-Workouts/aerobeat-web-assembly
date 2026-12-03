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
    between("  syncXrHud(", "  /**\n   * Camera-free Play"),
    between("  async stop()", "  reset()")
  ].join("\n");
  const { Native, families } = vm.runInNewContext(`const preparedNextFamilies = new WeakMap(); class Native { ${methods} }; ({Native, families: preparedNextFamilies});`, {
    Symbol, JSON, performance: { now: () => now }, document: { hidden: false },
    setTimeout: (callback) => { tasks.push(callback); },
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } },
    comboMultiplierLabel: () => "x1",
    aeroGameMediaLeaseCoordinator: { async release() {}, snapshot: () => ({}) }
  });
  const snapshot = { session: { state: "completed", purpose: "play" }, scorePartitions: [{ score: 456, combo: 7, maxCombo: 9, hits: 10, misses: 1 }], countdown: { value: 3 } };
  const authoringSnapshot = {}, controller = new AbortController(), host = { app: { xr: { session: {} } }, camera: {} };
  const graph = {
    authoring: { getSnapshot: () => authoringSnapshot, [Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness")]: { isCurrent(token) { freshnessCalls++; assert.equal(token, prepared.persistenceToken); return freshness(); } } },
    gameplay: { getSnapshot: () => snapshot, stop() { snapshot.session.state = "stopped"; }, setLeaseSnapshot() {} },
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
    xrPresentation: presentation, frameTimer: 1, sessionInputKind: "xr", sessionStartRequested: true, xrHudKey: "",
    lastAthleteResult: null, isConnected: true, lifecycle: "connected", transportIntentTail: Promise.resolve(), sessionActionGeneration: 1,
    isCurrent(generation, current) { return generation === this.connectedGeneration && current === this.graph; },
    boxingReprocessSettings: () => ({ spacing: 1 }), runDisplayFrame() { events.push("frame"); },
    observeEnvironmentLoad() {}, renderGameplay() {}, equipmentModeForSession: () => "flow", pollXrButtons() {}, syncAthleteDevOverlay() {},
    finishAdaptiveSong(reason) { events.push(`rating:${reason}`); this.lastAthleteResult = { rating: "final" }; },
    stopFrameLoop() {}, syncVrButton() {}, dispatchEvent(event) { events.push(event); },
    assertConnected() {}, resetTestEquipmentAuthoringState() {}, detachPrivateCameraPresentation() {}, videoElement() {}, syncContentPlayback() {}, publish() {}, getSnapshot: () => snapshot
  });
  const prepared = { graph, generation: 1, signal: controller.signal, settings: JSON.stringify(game.boxingReprocessSettings()),
    authoringSnapshot, libraryView: game.libraryView, librarySelectionGeneration: 3,
    token: {}, librarySnapshot: {}, persistenceToken: {}, selection: { collectionId: "next", packageId: "next-easy" }, collectionId: "next",
    entries: [{ handle: { packageId: "next-easy" } }, { handle: { packageId: "next-hard" } }]
  };
  if (hasPrepared) families.set(game, prepared);
  const frame = () => xr ? game.runXrFrame(graph, presentation) : game.runHostedFlatFrame(graph, 1);
  const flush = async () => { while (tasks.length) await tasks.shift()(); };
  return { game, graph, snapshot, prepared, controller, host, frame, flush, tasks, events, hud, families,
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

for (const scenario of ["terminal", "missing-token", "missing-seam", "partial", "stale", "failed", "test"]) test(`${scenario} retains the exact terminal dwell`, async () => {
  const f = fixture({ prepared: scenario !== "terminal" });
  if (scenario === "missing-token") f.prepared.persistenceToken = null;
  if (scenario === "missing-seam") delete f.graph.authoring[Symbol.for("aerobeat.web-content-authoring.internal-persistence-freshness")];
  if (scenario === "partial") f.prepared.librarySnapshot = null;
  if (scenario === "stale") f.freshness(async () => false);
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

for (const scenario of ["abort", "family", "connection", "session", "settings", "library", "selection-generation", "authoring", "host", "stop"]) test(`pending freshness cannot continue after ${scenario} changes`, async () => {
  const f = fixture(); let resolve;
  f.freshness(() => new Promise((done) => { resolve = done; }));
  f.frame();
  const checking = f.tasks.shift()();
  assert.equal(f.calls(), 1);
  if (scenario === "abort") f.controller.abort();
  if (scenario === "family") f.families.set(f.game, { ...f.prepared });
  if (scenario === "connection") f.game.connectedGeneration++;
  if (scenario === "session") f.game.sessionGeneration++;
  if (scenario === "settings") f.game.boxingReprocessSettings = () => ({ spacing: 2 });
  if (scenario === "library") f.game.libraryView = { ...f.game.libraryView };
  if (scenario === "selection-generation") f.game.librarySelectionGeneration++;
  if (scenario === "authoring") f.graph.authoring.getSnapshot = () => ({});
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
