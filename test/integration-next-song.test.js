// @ts-check
// Source regressions; real hosted playback/performance belongs to e2e-hosted-scene.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { backgroundSongTask, createNextSongPreparation } from "../src/integration/next-song.js";
import { createGuestAthleteRatingStore, emptyAthleteRatingState, planAdaptiveSong } from "../src/athlete-adaptive.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; }

test("one next song prepares before advance, in a real host task, without changing the current run", async () => {
  const current = { packageId: "current", chart: [1, 2], calibration: "tpose", audio: "current", score: 5, adaptation: "current" };
  const run = { position: 0, map: { id: "song1" }, queue: [{ id: "song1" }, { id: "song2" }, { id: "song3" }], current };
  const before = structuredClone(run), calls = [], prepared = deferred();
  const next = createNextSongPreparation(async (map, via, options) => {
    calls.push([map, via]);
    assert.equal(options.signal.aborted, false);
    prepared.resolve();
    return { collectionId: "song2", packageId: "difficulty-hash" };
  });
  next.start(run, run.queue[1], "daily");
  next.start(run, run.queue[1], "daily");
  assert.equal(calls.length, 0, "not a synchronous/microtask preload on the frame callback");
  await prepared.promise;
  assert.deepEqual(run, before, "preparation cannot change song, chart, score, audio or adaptation");
  assert.deepEqual(calls, [[run.queue[1], "daily"]], "only one next song, not the whole queue");
  assert.deepEqual(await next.take(run, run.queue[1], "daily"), { collectionId: "song2", packageId: "difficulty-hash" });
  assert.equal(calls.length, 1, "cached advance does not acquire/render/import twice");
});

test("short-song advance waits for the same preparation, not a second import", async () => {
  const pending = deferred(), entered = deferred(), run = {}, map = {}, calls = [];
  const next = createNextSongPreparation(async () => { calls.push(1); entered.resolve(); return pending.promise; });
  next.start(run, map, "playlist");
  await entered.promise;
  let completed = false;
  const advance = next.take(run, map, "playlist").then((r) => { completed = true; return r; });
  await tick();
  assert.equal(completed, false);
  pending.resolve("ready");
  assert.equal(await advance, "ready");
  assert.equal(calls.length, 1);
});

test("stop, skip and replacement isolate late preparation even for the same song ID", async () => {
  const pending = deferred(), entered = deferred(), run = {}, map = { id: "same" };
  const next = createNextSongPreparation(async (_map, _via, options) => {
    if (!options) return "foreground";
    entered.resolve(); await pending.promise;
    return "old result";
  });
  next.start(run, map, "daily"); await entered.promise;
  const stale = next.take(run, map, "daily");
  next.clear(); pending.resolve();
  await assert.rejects(stale, { name: "AbortError" });
  assert.equal(await next.take({}, { id: "same" }, "daily"), "foreground");
});

test("background failure retries the unchanged foreground fallback; unavailable packages remain null", async () => {
  const entered = deferred(), run = {}, map = {}, calls = [];
  const next = createNextSongPreparation(async (_map, via, options) => {
    calls.push([via, Boolean(options)]);
    if (options) { entered.resolve(); throw new Error("background unavailable"); }
    return null;
  });
  next.start(run, map, "daily"); await entered.promise;
  assert.equal(await next.take(run, map, "daily"), null);
  assert.deepEqual(calls, [["daily", true], ["daily", false]]);
});

test("scheduler dispatch is background priority and abortable; fallback yields to a host task", async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "scheduler"), calls = [];
  Object.defineProperty(globalThis, "scheduler", { configurable: true, value: { postTask(callback, options) { calls.push(options); return Promise.resolve().then(callback); } } });
  try {
    const controller = new AbortController();
    await backgroundSongTask(controller.signal);
    assert.equal(calls[0].priority, "background");
    assert.equal(calls[0].signal, controller.signal);
    controller.abort();
    assert.throws(() => backgroundSongTask(controller.signal), { name: "AbortError" });
  } finally {
    if (previous) Object.defineProperty(globalThis, "scheduler", previous); else delete globalThis.scheduler;
  }
  const controller = new AbortController();
  let completed = false;
  const pending = backgroundSongTask(controller.signal).then(() => { completed = true; });
  await Promise.resolve();
  assert.equal(completed, false, "MessageChannel fallback is not Promise.resolve yielding");
  await pending;
});

test("advance promotes the same pending background work rather than waiting for idle forever", async () => {
  const previousScheduler = Object.getOwnPropertyDescriptor(globalThis, "scheduler");
  const previousController = Object.getOwnPropertyDescriptor(globalThis, "TaskController");
  const queued = [], priorities = [], entered = deferred();
  const drain = () => {
    for (const task of queued.splice(0)) {
      if ((task.options.priority ?? task.options.signal.priority) === "background") queued.push(task);
      else Promise.resolve().then(task.callback).then(task.resolve, task.reject);
    }
  };
  class PriorityController extends AbortController {
    constructor({ priority }) { super(); this.priority = priority; Object.defineProperty(this.signal, "priority", { get: () => this.priority }); }
    setPriority(priority) { this.priority = priority; priorities.push(priority); drain(); }
  }
  Object.defineProperty(globalThis, "TaskController", { configurable: true, value: PriorityController });
  Object.defineProperty(globalThis, "scheduler", { configurable: true, value: { postTask(callback, options) {
    return new Promise((resolve, reject) => { queued.push({ callback, options, resolve, reject }); drain(); });
  } } });
  try {
    let calls = 0;
    const run = {}, map = {};
    const next = createNextSongPreparation(async (_map, _via, options) => {
      calls++; await options.checkpoint(); entered.resolve(); return "ready";
    });
    next.start(run, map, "daily");
    await tick(); assert.equal(calls, 0, "during N preparation remains genuinely background priority");
    const advance = next.take(run, map, "daily");
    await tick();
    assert.equal(calls, 1, "mandatory advance must release the same queued preparation even without idle time");
    await entered.promise; assert.equal(await advance, "ready");
    assert.deepEqual(priorities, ["user-visible"]);
    assert.equal(calls, 1, "no foreground re-import is launched");
  } finally {
    if (previousScheduler) Object.defineProperty(globalThis, "scheduler", previousScheduler); else delete globalThis.scheduler;
    if (previousController) Object.defineProperty(globalThis, "TaskController", previousController); else delete globalThis.TaskController;
  }
});

// Join the ACTUAL producer and hosted-start methods to the ACTUAL update callback.
// Do not fabricate fields on run: doing so hid the nonexistent advance flag regression.
function producedHostRun({ xr = false, hostedAdvance = true, active = true, purpose = "play", single = false } = {}) {
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const source = app.slice(app.indexOf("async function startRun("), app.indexOf("async function playDownloaded("));
  const maps = [{ id: "current", songName: "Current" }, { id: "next", songName: "Next" }, { id: "not-next", songName: "Later" }];
  const playlist = { maps }, state = { mode: "menu", run: null }, calls = [];
  const snapshot = { session: { state: "playing", purpose } }, startingHost = deferred(), entered = deferred();
  let clears = 0;
  const host = async () => { entered.resolve(); await startingHost.promise; };
  const game = { hostedAdvance, graph: { gameplay: { getSnapshot: () => snapshot } }, playInHosted: host, playInHostedVr: host };
  const api = vm.runInNewContext(`let starting = false; ${source}; ({startRun, update: prepareNextSong});`, {
    state, game, Date, content: { playlistOfTheDay: playlist, sources: { playlistOfTheDay: "api-daily" } },
    menu: { xr: { active }, app: {}, context: { camera: {} }, rig: {}, setHidden() {} },
    applyPlaylistTheme: async () => {}, stopMenuCamera() {}, showHosted() {}, say() {}, backToMenu() { throw new Error("unexpected start failure"); },
    apiContent: { isApiSong: () => true, playlistStarted() {} },
    nextSong: { clear() { clears++; }, take: async () => ({ collectionId: "current", packageId: "current" }), start: (...args) => calls.push(args) }
  });
  const started = single ? api.startRun(purpose, playlist, maps[0], xr) : api.startRun(purpose, playlist, maps[0], xr, maps);
  return { ...api, state, snapshot, calls, maps, started, startingHost, entered, clears: () => clears };
}

test("actual produced playlist run reaches playing update and prepares exactly next once", async () => {
  for (const xr of [false, true]) {
    const f = producedHostRun({ xr });
    await f.entered.promise;
    const run = f.state.run;
    f.update();
    assert.equal(f.calls.length, 0, "old playing session cannot warm a run before hosted start completes");
    f.startingHost.resolve(); await f.started;
    assert.equal(run.hostedStarted, true, "actual hosted-start method supplies this state");
    for (const phase of ["calibrating", "countdown", "paused_manual", "completed"]) { f.snapshot.session.state = phase; f.update(); }
    assert.equal(f.calls.length, 0);
    f.snapshot.session.state = "playing";
    f.update(); f.update();
    assert.deepEqual(f.calls, [[run, f.maps[1], "daily"]], "real-produced run must reach nextSong.start, once only");
    assert.equal(f.clears(), 1, "actual producer clears old preparation before assigning the new run");
    f.state.mode = "menu"; f.update();
    f.state.run = null; f.state.mode = "game"; f.update();
    assert.equal(f.calls.length, 1, "retired run cannot trigger more preparation");
  }
});

test("produced runs use real flat/XR advance eligibility, excluding Test and single song", async () => {
  for (const [options, expected] of [
    [{ hostedAdvance: false, active: false }, 1],
    [{ xr: true, hostedAdvance: false, active: true }, 0],
    [{ xr: true, hostedAdvance: true, active: false }, 0],
    [{ xr: true, hostedAdvance: true, active: true }, 1],
    [{ purpose: "visual_test" }, 0],
    [{ single: true }, 0]
  ]) {
    const f = producedHostRun(options);
    f.startingHost.resolve(); await f.started;
    f.update(); f.update();
    assert.equal(f.calls.length, expected, JSON.stringify(options));
  }
});

test("library consume happens only on advance and late refresh cannot return a stale selection", async () => {
  const run = {}, map = {}, entered = deferred(), refresh = deferred();
  let consumes = 0;
  const next = createNextSongPreparation(async () => "cached", async () => { consumes++; entered.resolve(); await refresh.promise; });
  next.start(run, map, "daily");
  await tick();
  assert.equal(consumes, 0);
  const result = next.take(run, map, "daily"); await entered.promise;
  next.clear(); refresh.resolve();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(consumes, 1);
});

test("host wiring only starts next preparation during actual playing and clears it on return", () => {
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  assert.match(app, /m\.app\.on\("update", prepareNextSong\)/);
  const prepare = app.slice(app.indexOf("function prepareNextSong()"), app.indexOf("async function playSong(run)"));
  assert.match(prepare, /run\.queue\[run\.position \+ 1\]/);
  assert.match(prepare, /session\.state !== "playing"\) return/);
  assert.match(prepare, /nextSong\.start\(run, next, via\)/);
  assert.doesNotMatch(prepare, /requestLibrarySelection|playInHosted|prepareAdaptiveSong|startSession/);
  assert.match(app, /function backToMenu\(\) \{\s*nextSong\.clear\(\)/);
  assert.match(app, /selection = await nextSong\.take\(run, map, via\)/);
});

// Execute the actual game methods without the HTMLElement/browser bootstrap. The SDK's own
// family validation is tested by its owner; spies here protect assembly ordering and fallback.
function familyConsumer() {
  const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const between = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
  const methods = [
    between('  async [Symbol.for("aerobeat.web-assembly.internal-next-package-family")]', '  /** Lane settings'),
    between('  boxingReprocessSettings()', '  /**\n   * Athlete score'),
    between('  async performSelectContent(', '  /** After content'),
    between('  async selectLibraryPackage(', '  async clearStaleLibrarySelection('),
    between('  async prepareAdaptiveSong(', '  /** Before a run')
  ].join('\n');
  const flow = "flow", events = [], stored = new Map();
  const entries = ["Easy", "Normal", "Hard", "Expert", "ExpertPlus"].map((difficultyId) => ({ packageId: `next-${difficultyId}`, packageKey: `key-${difficultyId}`, difficultyId }));
  for (const entry of entries) stored.set(entry.packageId, { handle: { namespace: "test", key: entry.packageKey, packageId: entry.packageId, packageHash: { value: `stored-${entry.packageId}` } }, package: { packageId: entry.packageId }, assetPaths: ["song.ogg"] });
  let snapshot = { packageId: "current", packageHash: { value: "current" }, selectedVariant: { variantId: "flow", mode: "flow", rulesetId: flow }, variants: [{ variantId: "flow", rulesetId: flow }] };
  let token = null, stale = false;
  const family = {
    clear() { token = null; events.push("clear"); },
    async prepare(inputs, options) { events.push(["prepare", inputs, options]); token = {}; return token; },
    async activate(value, id) {
      events.push(["activate", id]);
      if (stale || value !== token) throw Object.assign(new Error("stale"), { code: "operation_aborted" });
      snapshot = { ...snapshot, packageId: id, packageHash: { value: `warm-${id}` } };
    },
    activateSiblings(value) { assert.equal(value, token); events.push("siblings"); }
  };
  const graph = {
    content: {
      getSnapshot: () => snapshot,
      [Symbol.for("aerobeat.web-content.internal-next-package-family")]: family,
      async loadPersistenceHandle(handle) { events.push(["normal-load", handle.packageId]); snapshot = { ...snapshot, packageId: handle.packageId }; },
      async replaceBoxingPackage() { events.push("replace"); },
      async loadSiblingPackages() { events.push("normal-siblings"); }
    },
    authoring: {
      async listCollections() { return [{ collectionId: "next", packages: entries }]; },
      async loadPackage(handle) { events.push(["load", handle.packageId]); const loaded = stored.get(handle.packageId); if (!loaded) throw new Error("deleted"); return loaded; },
      async reprocessBoxing(handle, settings) { events.push(["reprocess", handle.packageId, settings]); return { package: { packageId: handle.packageId, warm: true }, packageHash: { value: `warm-${handle.packageId}` } }; },
      async readAsset(handle, path) { events.push(["asset", handle.packageId, path]); return new Uint8Array([1, 2]); }
    }
  };
  const { Consumer } = vm.runInNewContext(`${between('const preparedNextFamilies =', 'export class AeroGame')}\nclass Consumer {${methods}}; ({Consumer});`, {
    Symbol, WeakMap, JSON, DOMException, performance, Date, planAdaptiveSong,
    contentSource: (value) => value, playableContent: () => true,
    rulesetIds: [flow], conversionRecipeIds: [], boxingGameplayRulesetIds: [], flowGameplayRulesetIds: [flow], gameplayRulesetIds: { flow },
    stringList: (value) => value, isBoxingColliderRulesetId: () => false, flowReimportReason: () => false, reimportReason: () => null,
    librarySelectionTarget: (collections, collectionId, id) => ({ collectionId, ...entries.find((entry) => entry.packageId === id) }),
    activateLibraryCollection: (collections) => collections, publicLibrarySongs: () => []
  });
  const game = new Consumer();
  Object.assign(game, {
    graph, connectedGeneration: 1, librarySelectionGeneration: 1,
    desiredGameSetup: { guardSpacing: 1, sameHandPunchMinGapMs: 0, uppercutOppositeLane: false, anyOppositeLane: false },
    libraryView: { selectedCollectionId: "next", collections: [{ collectionId: "next", difficulties: entries }] },
    athleteRatingStore: createGuestAthleteRatingStore(null),
    assertConnected() {}, isCurrent: (_generation, current) => current === graph, isLifecycleIntentOwner: (owner) => owner.graph === graph,
    getSnapshot: () => snapshot, contentLoadOptions: () => ({}),
    async loadSelectedAudio() { events.push("audio"); }, synchronizeConverterProvenance() { events.push("provenance"); },
    configureGameplayFromContent() { events.push("configure"); }, syncContentPlayback() {}, publish() {}, renderPresenters() {}
  });
  const warm = (controller = new AbortController(), checkpoint = async () => {}) => game[Symbol.for("aerobeat.web-assembly.internal-next-package-family")]({ collectionId: "next", packageId: entries[0].packageId }, { signal: controller.signal, checkpoint });
  return { game, graph, events, stored, entries, owner: { graph }, warm, stale: () => { stale = true; } };
}

test("actual assembly warms without changing current content; late rating chooses a cached sibling through normal selection", async () => {
  const f = familyConsumer(), before = f.graph.content.getSnapshot();
  const ratingBefore = f.game.athleteRatingStore.load();
  await f.warm();
  assert.equal(f.graph.content.getSnapshot(), before);
  assert.deepEqual(f.game.athleteRatingStore.load(), ratingBefore, "no early adaptive planning/rating writes");
  assert.equal(f.events.filter((e) => e[0] === "reprocess").length, 5);
  const inputs = f.events.find((e) => e[0] === "prepare")[1];
  assert.equal(inputs[0].assets.length, 1);
  assert.ok(inputs.slice(1).every((input) => !input.assets), "shared assets read once");
  assert.ok(!f.events.includes("audio") && !f.events.includes("configure"));
  f.events.length = 0;
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.deepEqual(f.events.map((e) => Array.isArray(e) ? e[0] : e), ["load", "activate", "audio", "provenance", "configure"]);
  // The previous result can change the rating after warming. Use the real existing planner now.
  const now = Date.now();
  f.game.athleteRatingStore.save({ ...emptyAthleteRatingState(), ratings: { "flow-vr": { R: 5.8, sigma: 0.1, sections: 50 } }, mostRecentKey: "flow-vr", sessionStartedAtMs: now - 600000, lastPlayedAtMs: now, songsThisSession: 2 });
  f.events.length = 0;
  const plan = await f.game.prepareAdaptiveSong(f.owner, "xr");
  assert.ok(plan.start.packageId !== f.entries[0].packageId, "final rating selects a different sibling");
  assert.deepEqual(f.events.filter((e) => Array.isArray(e) && e[0] === "load").map((e) => e[1]), [plan.start.packageId], "chosen persisted handle still checked, no sibling load loop");
  assert.ok(f.events.includes("siblings"));
  assert.ok(!f.events.includes("normal-siblings"));
  assert.equal(f.events.filter((e) => Array.isArray(e) && e[0] === "reprocess").length, 0);
});

test("actual selection falls back for changed settings/stale tokens and still rejects deleted persisted packages", async () => {
  for (const invalidate of [(f) => { f.game.desiredGameSetup.guardSpacing = 2; }, (f) => f.stale()]) {
    const f = familyConsumer(); await f.warm(); f.events.length = 0; invalidate(f);
    await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
    assert.ok(f.events.some((e) => e[0] === "normal-load"));
    assert.ok(f.events.some((e) => e[0] === "reprocess"));
    assert.ok(f.events.includes("audio") && f.events.includes("configure"));
  }
  const f = familyConsumer(); await f.warm(); f.stored.delete(f.entries[0].packageId); f.events.length = 0;
  await assert.rejects(f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner), /deleted/);
  assert.ok(!f.events.some((e) => e[0] === "activate"));
});

test("aborting an old preparation cannot clear the newer family", async () => {
  const f = familyConsumer(), old = new AbortController(), current = new AbortController();
  await f.warm(old); await f.warm(current); f.events.length = 0;
  old.abort();
  assert.deepEqual(f.events, []);
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.ok(f.events.some((e) => e[0] === "activate"));
  current.abort();
  assert.equal(f.events.at(-1), "clear");

  const pending = deferred(), entered = deferred(), abandoned = new AbortController();
  const oldWork = f.warm(abandoned, async () => { entered.resolve(); await pending.promise; });
  await entered.promise;
  await f.warm(); f.events.length = 0;
  abandoned.abort(); pending.resolve();
  await assert.rejects(oldWork, { name: "AbortError" });
  assert.deepEqual(f.events, [], "old catch/abort cannot clear replacement");
  await f.game.selectLibraryPackage({ collectionId: "next", ...f.entries[0] }, 1, f.owner);
  assert.ok(f.events.some((e) => e[0] === "activate"));
});

test("actual API prepare retains the imported selection when warming is unavailable (no duplicate pick/import)", async () => {
  const source = readFileSync(new URL("../src/integration/api-content.js", import.meta.url), "utf8");
  const prepare = source.slice(source.indexOf("async (map, via, background) =>"), source.indexOf("\n    /** @param {CatalogPlaylist} playlist */", source.indexOf("async (map, via, background) =>"))).trim().replace(/,$/, "");
  const selection = { collectionId: "next", packageId: "next-Easy" }, controller = new AbortController(), events = [];
  const run = vm.runInNewContext(`(${prepare})`, {
    Symbol, api: {}, ports: {}, say() {},
    prepareApiSong: async () => { events.push("pick/import"); return selection; },
    game: { async [Symbol.for("aerobeat.web-assembly.internal-next-package-family")](value) { assert.equal(value, selection); events.push("warm"); throw new Error("stale"); } }
  });
  assert.equal(await run({}, "daily", { signal: controller.signal, checkpoint: async () => {} }), selection);
  assert.deepEqual(events, ["pick/import", "warm"]);
});
