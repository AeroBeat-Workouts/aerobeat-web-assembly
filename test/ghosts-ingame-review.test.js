// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reviewCandidate, reviewSong, bootstrapGhostReview, waitForGhostReviewReady } from "../src/review/ghosts-ingame.js";
import { defaultAeroGameSetupSnapshot } from "../src/game-setup-coordinator.js";
import { parseXrCapture } from "../src/xr-capture-replay.js";
import { createGhostSession } from "../src/ghost-session.js";

const bytes = await readFile(new URL("../design/ghosts/evidence/runtime-4abecada-xr-live/xr-completed-numeric.abxc.gz", import.meta.url));
const blob = new Blob([bytes], { type: "application/gzip" });
const capture = await parseXrCapture(bytes);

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
  const store = { consider: async record => { calls.push(record.metadata.mode); return { stored: true }; }, close() { calls.push("close"); } };
  await assert.rejects(bootstrapGhostReview(game, { flow: "flow", boxing: "boxing" }, { store, fetch: async () => new Response(blob) }), /mode mismatch/);
  assert.deepEqual(calls, ["flow", "close"]);
});

test("both real captures bootstrap through existing store/library APIs without starting play", async () => {
  const boxingBytes = await readFile(process.env.AEROBEAT_GHOST_BOXING_CAPTURE ?? new URL("../design/ghosts/evidence/ingame-boxing-xr-recording/xr-completed-numeric.abxc.gz", import.meta.url));
  const boxingBlob = new Blob([boxingBytes], { type: "application/gzip" });
  const boxingCapture = await parseXrCapture(boxingBytes);
  const boxing = reviewCandidate(boxingCapture, boxingBlob, "boxing");
  assert.equal(JSON.stringify(capture.header.settings.setup), JSON.stringify(defaultAeroGameSetupSnapshot), "recorded Flow setup exactly matches fresh runtime, without resetting preferences");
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
  const store = { consider: async record => { records.push(record); return { stored: true }; }, close() { calls.push("close"); } };
  await bootstrapGhostReview(game, { flow: "flow", boxing: "boxing" }, { store, fetch: async url => new Response(url === "flow" ? blob : boxingBlob) });
  assert.equal(records.length, 2);
  assert.equal(records[1].key, boxing.key);
  assert.equal(records[1].score, boxing.score);
  assert.equal(game.forcedDifficultyPackageId, reviewSong.packageId);
  assert.deepEqual(calls, ["close", "refresh", ["import", reviewSong.mapId, reviewSong.versionHash, { sourceId: reviewSong.mapId }], ["select", "downloaded", reviewSong.packageId], ["ghost", "personal_best"], "render"]);
  calls.length = 0;
  await bootstrapGhostReview(game, { flow: "flow", boxing: "boxing" }, { store, fetch: async url => new Response(url === "flow" ? blob : boxingBlob) });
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
