// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { reviewCandidate, reviewCameraCandidate, reviewSong, bootstrapGhostReview, seedGhostReviewCandidate, waitForGhostReviewReady } from "../src/review/ghosts-ingame.js";
import { parsePlayMovementFile } from "../src/play-movement-replay.js";
import { ghostBestKey } from "../src/ghost-playback.js";
import { MOVEMENT_TABLES } from "../src/movement-chunk-store.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { parseXrCapture } from "../src/xr-capture-replay.js";
import { createGhostSession } from "../src/ghost-session.js";

// Node-only reader storage for these genuine full-song files (the existing small
// fixture stops at512rows). Not an OPFS/browser-storage acceptance claim.
function createReviewTestStore() {
  const rows = Object.fromEntries(MOVEMENT_TABLES.map(table => [table, []]));
  let disposed = false;
  return {
    ready: Promise.resolve(),
    append(table, row) {
      assert.equal(disposed, false);
      assert.ok(rows[table].length < 120000, "bounded full-song test store");
      return rows[table].push(row) - 1;
    },
    async flush() {},
    async readRows(table, start, count) { assert.equal(disposed, false); return rows[table].slice(start, start + count); },
    get disposed() { return disposed; },
    async dispose() { disposed = true; for (const table of Object.values(rows)) table.length = 0; }
  };
}

const bytes = await readFile(new URL("../design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz", import.meta.url));
const blob = new Blob([bytes], { type: "application/gzip" });
const capture = await parseXrCapture(bytes);
const cameraBoxingBlob = new Blob([await readFile(process.env.AEROBEAT_GHOST_CAMERA_BOXING_CAPTURE ?? new URL("../design/ghosts/evidence/runtime-4abecada-camera-boxing-live-r3/camera-completed-numeric.jsonl.gz", import.meta.url))]);
const cameraBoxingScore = process.env.AEROBEAT_GHOST_CAMERA_BOXING_CAPTURE ? Number(process.env.AEROBEAT_GHOST_CAMERA_BOXING_SCORE) : 58750;
const movementFileOptions = { createStore: createReviewTestStore };
const cameraBoxing = await parsePlayMovementFile(cameraBoxingBlob, movementFileOptions);
test.after(async () => { await cameraBoxing.dispose(); });

test("camera candidate preserves the genuine camera chart, full setup, bytes and actual score", async () => {
  const candidate = await reviewCameraCandidate(cameraBoxing, cameraBoxingBlob, "boxing", cameraBoxingScore);
  const binding = (await cameraBoxing.readRows("configurations", 0, 1))[0];
  assert.equal(candidate.key, ghostBestKey(cameraBoxing.movement.metadata.configuration, "camera", binding.setup));
  assert.notEqual(candidate.key, ghostBestKey(cameraBoxing.movement.metadata.configuration, "xr", binding.setup));
  assert.notEqual(candidate.key, ghostBestKey(cameraBoxing.movement.metadata.configuration, "camera", cameraBoxing.options), "flattened export options are not the original strict setup");
  assert.deepEqual(binding.setup, defaultAeroGameSetupSnapshot);
  assert.equal(candidate.metadata.inputKind, "camera");
  assert.equal(candidate.metadata.chartId, "ab-chart-bad-hatter-boxing-collider-knee-easy");
  assert.equal(candidate.score, cameraBoxingScore);
  assert.equal(candidate.blob, cameraBoxingBlob);
});

test("camera validation rejects wrong input, mode, song, incomplete run and missing score", async () => {
  await assert.rejects(reviewCameraCandidate(capture, blob, "flow", 1), /completed camera Play/);
  assert.throws(() => reviewCandidate(cameraBoxing, cameraBoxingBlob, "boxing"));
  await assert.rejects(reviewCameraCandidate(cameraBoxing, cameraBoxingBlob, "flow", cameraBoxingScore), /mode mismatch/);
  for (const patch of [{ run: { purpose: "play", state: "stopped" } }, { song: { ...cameraBoxing.song, sourceVersionHash: "other" } }, { movement: { ...cameraBoxing.movement, complete: false } }]) {
    await assert.rejects(reviewCameraCandidate({ ...cameraBoxing, ...patch }, cameraBoxingBlob, "boxing", cameraBoxingScore), /completed camera Play|song\/chart mismatch/);
  }
  await assert.rejects(reviewCameraCandidate(cameraBoxing, cameraBoxingBlob, "boxing", undefined), /recorded score/);
  const changed = { ...cameraBoxing, readRows: async (table, start, count) => {
    const rows = structuredClone(await cameraBoxing.readRows(table, start, count));
    if (table === "configurations") rows[0].gameplay.selectedVariant.chartId = "another-chart";
    return rows;
  } };
  await assert.rejects(reviewCameraCandidate(changed, cameraBoxingBlob, "boxing", cameraBoxingScore), /chart\/setup changed/);
});

test("private migration replaces only byte-identical old XR fixtures, even for a lower seed score", async () => {
  const candidate = reviewCandidate(capture, blob, "flow");
  // Store-only score scenario: no capture bytes are fabricated or rewritten.
  let row = { ...candidate, score: candidate.score + 1, savedAt: 42 }, removals = 0, seeds = 0;
  const store = {
    get: async () => row,
    removeIfSavedAt: async (key, savedAt) => { assert.equal(key, row.key); assert.equal(savedAt, 42); row = null; removals++; return true; },
    consider: async value => { seeds++; assert.equal(row, null); row = value; return { stored: true }; },
    clear() { throw Error("migration must never clear PBs"); }
  };
  assert.deepEqual(await seedGhostReviewCandidate(store, candidate, async () => blob), { stored: true });
  assert.equal(removals, 1);
  assert.equal(seeds, 1);
  assert.equal(row.score, capture.header.final.scorePartitions[0].score, "new actual score is not boosted to beat the old row");
  assert.equal(row.blob, blob);
});

test("private migration preserves changed bytes, every camera PB and a raced player revision", async () => {
  const candidate = reviewCandidate(capture, blob, "flow");
  const changed = new Uint8Array(await blob.arrayBuffer()); changed[changed.length - 1] ^= 1;
  for (const [storedBlob, inputKind, race] of [[new Blob([changed]), "xr", false], [new Blob(["different size"]), "xr", false], [blob, "camera", false], [blob, "xr", true]]) {
    const player = { ...candidate, score: 1, savedAt: 43, blob: storedBlob };
    let removals = 0, seeds = 0, loaded = 0;
    const store = {
      get: async () => player,
      removeIfSavedAt: async (_key, savedAt) => { assert.equal(savedAt, 43); removals++; return false; },
      consider: async () => { seeds++; throw Error("must not seed over a player PB"); },
      clear() { throw Error("must never clear PBs"); }
    };
    assert.deepEqual(await seedGhostReviewCandidate(store, { ...candidate, metadata: { ...candidate.metadata, inputKind } }, async () => { loaded++; return blob; }), { stored: false, reason: "preserved" });
    assert.equal(seeds, 0, "even a higher-scored seed cannot replace a non-fixture/player row");
    assert.equal(removals, race ? 1 : 0);
    assert.equal(loaded, inputKind === "camera" ? 0 : 1);
    assert.equal(player.blob, storedBlob);
  }
});

test("review waits for the actual ready event, subscribed before index registration", async () => {
  const game = new EventTarget();
  let settled = false;
  const waiting = waitForGhostReviewReady(game).then(value => { settled = true; return value; });
  game.dispatchEvent(Object.assign(new Event("aero-game-event"), { detail: { type: "content_changed" } }));
  await Promise.resolve();
  assert.equal(settled, false, "registration or unrelated events cannot start import");
  game.dispatchEvent(Object.assign(new Event("aero-game-event"), { detail: { type: "ready" } }));
  assert.equal(await waiting, game);
  const entry = await readFile(new URL("../src/review/ghosts-ingame-entry.js", import.meta.url), "utf8");
  assert.ok(entry.indexOf("waitForGhostReviewReady(game)") < entry.indexOf('await import("../index.js")'));
  assert.ok(entry.indexOf("await ready;") < entry.indexOf("await bootstrapGhostReview"));
  assert.ok(entry.indexOf("await bootstrapGhostReview") < entry.indexOf('await import("../integration/app.js")'), "existing product shell starts after genuine seed/import");
  const source = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
  const connected = source.slice(source.indexOf("  connectedCallback()"), source.indexOf("  disconnectedCallback()"));
  assert.ok(connected.indexOf("this.bindGraph();") < connected.indexOf('this.publish("ready")'));
  assert.ok(connected.indexOf('this.publish("ready")') < connected.indexOf("void this.refreshLibrary"));
});

test("review retains genuine completed Flow XR score, original numeric bytes and exact recorded key", async () => {
  const candidate = reviewCandidate(capture, blob, "flow");
  const report = JSON.parse(await readFile(new URL("../design/ghosts/evidence/runtime-4abecada-xr-live/xr-result.json", import.meta.url), "utf8"));
  assert.equal(candidate.key, report.snapshots.find(s => s.ghostKey)?.ghostKey);
  assert.equal(candidate.score, 99750);
  assert.equal(candidate.score, capture.header.final.scorePartitions[0].score);
  assert.equal(candidate.blob, blob);
  assert.equal(candidate.metadata.inputKind, "xr");
  assert.equal(candidate.metadata.mode, "flow");
  assert.equal(candidate.metadata.completed, true);
  assert.equal(candidate.metadata.packageId, reviewSong.packageId);
});

test("review cannot relabel Flow as Boxing, camera as XR, incomplete runs or another song", () => {
  assert.throws(() => reviewCandidate(capture, blob, "boxing"), /mode mismatch/);
  for (const mutate of [h => { h.inputKind = "camera"; }, h => { h.complete = false; }, h => { h.finalState = "stopped"; }, h => { h.purpose = "visual_test"; }]) {
    const header = structuredClone(capture.header); mutate(header);
    assert.throws(() => reviewCandidate({ ...capture, header }, blob, "flow"), /completed XR Play/);
  }
  const header = structuredClone(capture.header); header.map.beatSaverVersionHash = "different";
  assert.throws(() => reviewCandidate({ ...capture, header }, blob, "flow"), /song\/chart mismatch/);
});

test("review preserves captured settings identity and rejects absent score/hash", () => {
  const header = structuredClone(capture.header); header.settings.setup.timingWindowMs += 1;
  assert.notEqual(reviewCandidate({ ...capture, header }, blob, "flow").key, reviewCandidate(capture, blob, "flow").key);
  delete header.final.scorePartitions[0].score;
  assert.throws(() => reviewCandidate({ ...capture, header }, blob, "flow"), /recorded score/);
  const missing = structuredClone(capture.header); delete missing.preamble.content[0].args[0].selectedVariant.mapHash;
  assert.throws(() => reviewCandidate({ ...capture, header: missing }, blob, "flow"), /chart identity/);
});

test("seeded genuine candidate reaches existing session reader and song-time sampler", async () => {
  const candidate = reviewCandidate(capture, blob, "flow");
  const session = createGhostSession({ store: { get: async key => key === candidate.key ? candidate : null, close() {} } });
  session.setMode("personal_best");
  await session.prepare(candidate.key, "xr");
  assert.equal(session.status, "Personal best ready");
  session.render(30000);
  await new Promise(resolve => setImmediate(resolve));
  const frame = session.render(30000);
  assert.equal(frame?.mode, "flow");
  assert.equal(frame.equipmentPoses.length, 2);
  assert.ok(frame.opacity > 0);
  session.dispose();
});

test("wrong mode fails bootstrap without calling import, Start or granting fixed entitlement", async () => {
  const calls = [];
  const game = new Proxy({}, { get: (_, name) => () => { calls.push(name); throw Error("must not touch game before valid seeds"); } });
  const store = { get: async () => null, consider: async record => { calls.push(record.metadata.mode); return { stored: true }; }, close() { calls.push("close"); } };
  await assert.rejects(bootstrapGhostReview(game, { flow: "flow", boxing: "boxing" }, { store, fetch: async () => new Response(blob) }), /mode mismatch/);
  assert.deepEqual(calls, ["flow", "close"]);
});

test("camera bootstrap rejects a mismatched real recording and disposes temporary import", async () => {
  const boxingBlob = new Blob([await readFile(process.env.AEROBEAT_GHOST_BOXING_CAPTURE ?? new URL("../design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz", import.meta.url))]);
  const files = { flow: blob, boxing: boxingBlob, wrongCameraFlow: cameraBoxingBlob };
  const assets = { flow: "flow", boxing: "boxing", cameraFlow: { url: "wrongCameraFlow", score: cameraBoxingScore }, cameraBoxing: { url: "cameraBoxing", score: cameraBoxingScore } };
  const records = [], units = [];
  let closed = false;
  const store = { get: async () => null, consider: async record => { records.push(record); return { stored: true }; }, close() { closed = true; } };
  const game = new Proxy({}, { get() { throw Error("must not touch game before valid seeds"); } });
  const options = { store, fetch: async url => new Response(files[url]), movementFileOptions: { createStore: () => { const unit = createReviewTestStore(); units.push(unit); return unit; } } };
  await assert.rejects(bootstrapGhostReview(game, assets, options), /mode mismatch/);
  assert.equal(records.length, 2, "XR seeds remain their own original inputs, not camera replacements");
  assert.equal(closed, true);
  assert.equal(units[0].disposed, true);
  await assert.rejects(bootstrapGhostReview(game, { flow: "flow", boxing: "boxing" }, options), /needs camera flow capture/);
});

test("explicit recording-only config emits just two genuine XR clips; default stays strict", async () => {
  const url = new URL("../vite.ghosts-ingame.config.js", import.meta.url);
  // Execute the real private config body without importing integration's pin
  // snapshot builder. This is source/config proof, not an affected-build claim.
  const source = (await readFile(url, "utf8")).replace(/^import .*;\n/gm, "").replace("export default", "return").replaceAll("import.meta.url", JSON.stringify(url.href));
  const load = env => new Function("process", "readFileSync", "fileURLToPath", "integration", source)({ env }, readFileSync, fileURLToPath, { plugins: [], build: {} });
  const env = { AEROBEAT_GHOST_BOXING_CAPTURE: fileURLToPath(new URL("../design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz", import.meta.url)) };
  assert.throws(() => load(env), /AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE/);
  assert.throws(() => load({ ...env, AEROBEAT_GHOST_RECORDING_ONLY: "true" }), /AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE/, "only literal1 opts in");
  const config = load({ ...env, AEROBEAT_GHOST_RECORDING_ONLY: "1" });
  const captures = JSON.parse(config.define.__AEROBEAT_GHOST_REVIEW_CAPTURES__);
  assert.equal(config.build.outDir, "dist-ghosts-recording");
  assert.deepEqual(Object.keys(captures).sort(), ["boxing", "flow", "recordingOnly"]);
  assert.equal(captures.recordingOnly, true);
  const emitted = [];
  config.plugins.at(-1).buildStart.call({ emitFile: asset => emitted.push(asset) });
  assert.equal(emitted.length, 2);
  for (const [i, mode] of ["flow", "boxing"].entries()) {
    const parsed = await parseXrCapture(emitted[i].source);
    assert.equal(reviewCandidate(parsed, new Blob([emitted[i].source]), mode).metadata.inputKind, "xr");
  }
});

test("recording-only bootstrap validates two genuine XR seeds and keeps the real host path", async () => {
  const boxingBlob = new Blob([await readFile(new URL("../design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz", import.meta.url))]);
  const records = [], fetched = [], calls = [];
  const collection = { collectionId: "downloaded", difficulties: [{ packageId: reviewSong.packageId }] };
  const game = {
    connectedGeneration: 1, libraryView: { collections: [collection] },
    refreshLibrary: async () => { calls.push("refresh"); },
    requestLibrarySelection: async (...args) => { calls.push(args); },
    ghost: { setMode: value => calls.push(value) }, renderPresenters() { calls.push("render"); }
  };
  const store = { get: async () => null, consider: async value => { records.push(value); return { stored: true }; }, close() { calls.push("close"); } };
  await bootstrapGhostReview(game, { recordingOnly: true, flow: "flow", boxing: "boxing", cameraFlow: { url: "must-not-fetch-camera", score: 1 } }, { store, fetch: async url => { fetched.push(url); return new Response(url === "flow" ? blob : boxingBlob); } });
  assert.deepEqual(fetched, ["flow", "boxing"]);
  assert.deepEqual(records.map(r => [r.metadata.inputKind, r.metadata.mode]), [["xr", "flow"], ["xr", "boxing"]]);
  assert.equal(records[0].score, capture.header.final.scorePartitions[0].score);
  assert.equal(game.forcedDifficultyPackageId, reviewSong.packageId);
  assert.deepEqual(calls, ["close", "refresh", ["downloaded", reviewSong.packageId], "personal_best", "render"]);
});

test("all four genuine captures bootstrap through existing store/library APIs without starting play", { skip: !process.env.AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE && "genuine camera Flow capture not supplied yet" }, async () => {
  const boxingBytes = await readFile(process.env.AEROBEAT_GHOST_BOXING_CAPTURE ?? new URL("../design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz", import.meta.url));
  const boxingBlob = new Blob([boxingBytes], { type: "application/gzip" });
  const boxingCapture = await parseXrCapture(boxingBytes);
  const boxing = reviewCandidate(boxingCapture, boxingBlob, "boxing");
  const flowBlob = process.env.AEROBEAT_GHOST_FLOW_CAPTURE ? new Blob([await readFile(process.env.AEROBEAT_GHOST_FLOW_CAPTURE)]) : blob;
  const flowCapture = process.env.AEROBEAT_GHOST_FLOW_CAPTURE ? await parseXrCapture(await flowBlob.arrayBuffer()) : capture;
  const flow = reviewCandidate(flowCapture, flowBlob, "flow");
  assert.equal(JSON.stringify(flowCapture.header.settings.setup), JSON.stringify(defaultAeroGameSetupSnapshot), "recorded Flow setup exactly matches fresh runtime, without resetting preferences");
  assert.equal(JSON.stringify(boxingCapture.header.settings.setup), JSON.stringify(defaultAeroGameSetupSnapshot), "recorded Boxing setup exactly matches fresh runtime, without resetting preferences");
  assert.equal(boxing.metadata.chartId, "ab-chart-bad-hatter-boxing-collider-vr-easy");
  const calls = [], records = [];
  const collection = { collectionId: "downloaded", difficulties: [{ packageId: reviewSong.packageId }] };
  const game = {
    connectedGeneration: 1, libraryView: { collections: [] },
    refreshLibrary: async () => { calls.push("refresh"); },
    importBeatSaverById: async (...args) => { calls.push(["import", ...args]); game.libraryView.collections = [collection]; },
    requestLibrarySelection: async (...args) => { calls.push(["select", ...args]); },
    ghost: { setMode: mode => { calls.push(["ghost", mode]); } },
    renderPresenters() { calls.push("render"); }
  };
  const store = { get: async () => null, consider: async record => { records.push(record); return { stored: true }; }, close() { calls.push("close"); } };
  const cameraFlowBlob = new Blob([await readFile(process.env.AEROBEAT_GHOST_CAMERA_FLOW_CAPTURE)]);
  const assets = { flow: "flow", boxing: "boxing", cameraFlow: { url: "cameraFlow", score: Number(process.env.AEROBEAT_GHOST_CAMERA_FLOW_SCORE) }, cameraBoxing: { url: "cameraBoxing", score: cameraBoxingScore } };
  const files = { flow: flowBlob, boxing: boxingBlob, cameraFlow: cameraFlowBlob, cameraBoxing: cameraBoxingBlob };
  const units = [];
  const options = { store, movementFileOptions: { createStore: () => { const unit = createReviewTestStore(); units.push(unit); return unit; } }, fetch: async url => new Response(files[url]) };
  await bootstrapGhostReview(game, assets, options);
  assert.equal(records.length, 4);
  assert.equal(new Set(records.map(record => record.key)).size, 4);
  assert.deepEqual(records.map(record => [record.metadata.inputKind, record.metadata.mode]), [["xr", "flow"], ["xr", "boxing"], ["camera", "flow"], ["camera", "boxing"]]);
  assert.equal(records[2].score, assets.cameraFlow.score);
  assert.equal(records[3].score, cameraBoxingScore);
  assert.equal(records[0].key, flow.key);
  assert.equal(records[0].score, flow.score);
  assert.equal(records[1].key, boxing.key);
  assert.equal(records[1].score, boxing.score);
  assert.ok(units.length === 2 && units.every(unit => unit.disposed), "each successful camera validation removes its temporary parsed import");
  assert.equal(game.forcedDifficultyPackageId, reviewSong.packageId);
  assert.deepEqual(calls, ["close", "refresh", ["import", reviewSong.mapId, reviewSong.versionHash, { sourceId: reviewSong.mapId }], ["select", "downloaded", reviewSong.packageId], ["ghost", "personal_best"], "render"]);
  calls.length = 0;
  await bootstrapGhostReview(game, assets, options);
  assert.ok(!calls.some(call => Array.isArray(call) && call[0] === "import"), "reload reuses the verified library package");
});

test("private binding uses ordinary integration content/play controller and one real song", async () => {
  const { createApiContent } = await import("../src/review/ghosts-ingame-content.js");
  const controller = createApiContent({ game: {}, say() {}, fetch: async () => { throw Error("catalog binding must not fetch unrelated playlists"); } });
  const content = await controller.load();
  assert.equal(content.recommended.length, 3, "normal menu contract remains intact");
  for (const playlist of [content.playlistOfTheDay, ...content.recommended]) {
    assert.equal(playlist.maps.length, 1);
    assert.equal(playlist.maps[0].id, reviewSong.mapId);
    assert.equal(playlist.source, "beatsaver");
  }
  assert.equal(typeof controller.prepare, "function", "ordinary content preparation is preserved");
  const config = await readFile(new URL("../vite.ghosts-ingame.config.js", import.meta.url), "utf8");
  assert.ok(config.includes('new URL("integration.html", import.meta.url)'), "real product shell is the HTML source");
  assert.doesNotMatch(await readFile(new URL("../src/review/ghosts-ingame-entry.js", import.meta.url), "utf8"), /style|display:none|innerHTML/);
});

test("normal HTML/config do not load the private review bootstrap", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const config = await readFile(new URL("../vite.config.js", import.meta.url), "utf8");
  assert.ok(html.includes('src="/src/index.js"'));
  assert.doesNotMatch(html + config, /ghosts-ingame|GHOST_REVIEW_CAPTURES/);
});
