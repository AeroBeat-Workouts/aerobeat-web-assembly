// @ts-check
// Source regressions; real hosted playback/performance belongs to e2e-hosted-scene.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { backgroundSongTask, createNextSongPreparation } from "../src/integration/next-song.js";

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

test("actual host update starts preparation only during play, not calibration, countdown, pause or Test", () => {
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const source = app.slice(app.indexOf("function prepareNextSong()"), app.indexOf("\n/**\n * Plays the run's current song"));
  const current = { packageId: "song1", calibration: "same", audio: "same", rating: 1 }, map = { id: "next" };
  const run = { position: 0, autoAdvance: true, queue: [{ id: "current" }, map, { id: "not-next" }], playlist: {} }, calls = [];
  const state = { mode: "game", run };
  const snapshot = { session: { state: "calibrating", purpose: "play" } };
  const update = vm.runInNewContext(`(${source})`, { state, game: { graph: { gameplay: { getSnapshot: () => snapshot } } },
    apiContent: { isApiSong: () => true }, content: {}, nextSong: { start: (...args) => calls.push(args) } });
  for (const phase of ["calibrating", "countdown", "paused_manual", "completed"]) { snapshot.session.state = phase; update(); }
  assert.equal(calls.length, 0);
  snapshot.session.state = "playing";
  run.autoAdvance = false; update();
  assert.equal(calls.length, 0, "Test does not advance and must not prepare the playlist");
  run.autoAdvance = true;
  update(); assert.equal(calls.length, 0, "old run's playing state cannot preload a newly preparing run");
  run.hostedStarted = true;
  update(); update();
  assert.deepEqual(calls, [[run, map, "playlist"]]);
  assert.deepEqual(current, { packageId: "song1", calibration: "same", audio: "same", rating: 1 });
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
