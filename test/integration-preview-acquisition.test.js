// @ts-check
// Source-only fixtures at the real vendor/API/render boundary, not device proof.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createApiContent } from "../src/integration/api-content.js";

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const turn = () => new Promise(resolve => setImmediate(resolve));
const map = (id = "preview-map") => ({ id, provider: "beatsaver", mapId: id, songName: id });
const recipe = (mode = "flow", lane = "off", knees = false) => ({ musicalVariants: { profile: "selected-v1", mode, lane, knees } });
function fixture() {
  const bundle = JSON.parse(readFileSync(new URL("../design/integration-research/b2b-shadowboxr.json", import.meta.url), "utf8"));
  const audio = new Uint8Array(128);
  audio.set([0x4f, 0x67, 0x67, 0x53]);
  audio.set(new TextEncoder().encode("vorbis"), 30);
  const digest = createHash("sha256").update(audio).digest("hex");
  bundle.audioManifest.verify = { kind: "sha256", sha256: digest };
  bundle.audioContentHash = `sha256:${digest}`;
  bundle.audioManifest.source.serverDelivered = false;
  bundle.packages[0].package.packageId = bundle.packages[0].packageId = "preview-exact-package";
  return { bundle, audio };
}
function harness({ acquire, fetchResponse } = {}) {
  const { bundle, audio } = fixture();
  const vendorCalls = [], http = [], imports = [], reads = [];
  const source = (label = "fresh") => ({ manifest: { audioPath: "song.ogg" }, listEntryPaths: () => ["song.ogg", "folder/" + bundle.audioManifest.source.entry],
    readEntry(path) { reads.push({ label, path }); return audio; } });
  const selection = { collectionId: "preview-exact-collection", packageId: bundle.packages[0].packageId };
  const game = { graph: { vendor: {
    async getMapById(id, options) { vendorCalls.push({ phase: "map", id, ...options }); return { id }; },
    async acquireVersion(record, version, options) {
      vendorCalls.push({ phase: "zip", id: record.id, version, ...options });
      return acquire ? acquire(record, options, source) : { source: source() };
    }
  } }, async prepareConvertedSong(received, bytes, identity, options) {
    imports.push({ received, bytes, identity, options });
    assert.deepEqual(received, bundle);
    assert.deepEqual(bytes, audio);
    return selection;
  } };
  const finalFor = selected => ({ state: "done", chartKey: "preview-exact-chart", packageSha256: "preview-exact-digest", selectedMusicalProfile: selected });
  const content = createApiContent({ game, say() {}, signedIn: () => true, getToken: () => "unit-preview-token", fetch: async (input, options = {}) => {
    const url = new URL(input), body = options.body ? JSON.parse(options.body) : null;
    http.push({ url, options, body });
    assert.equal(options.headers.authorization, "Bearer unit-preview-token");
    if (fetchResponse) {
      const response = fetchResponse(url, options, body, { bundle, audio, finalFor });
      if (response !== undefined) return response;
    }
    if (options.method === "POST") return Response.json(finalFor(body.recipe.musicalVariants));
    if (url.pathname.endsWith("/package")) return Response.json(bundle);
    if (url.pathname.endsWith("/audio")) return new Response(audio);
    return Response.json(finalFor(JSON.parse(url.searchParams.get("musicalVariants"))));
  } });
  return { content, bundle, audio, source, selection, vendorCalls, http, imports, reads };
}
const zipCalls = h => h.vendorCalls.filter(call => call.phase === "zip");
const prepare = (h, song = map(), selected = recipe(), signal = new AbortController().signal, extra = {}) => h.content.prepare(song, "daily", { recipe: selected, signal, background: false, ...extra });

for (const completed of [false, true]) test(`Preview ${completed ? "completed" : "in-flight"} archive is reused once by normal Workout only`, { timeout: 2000 }, async () => {
  const zip = deferred(), entered = deferred();
  const h = harness({ acquire: () => { entered.resolve(); return zip.promise; } });
  assert.equal(h.content.prefetchAudio(map()), undefined, "Preview returns void, not a workout preparation gate");
  await entered.promise;
  h.content.prefetchAudio(map());
  assert.equal(zipCalls(h).length, 1, "same Preview map does not reacquire");
  assert.equal(h.http.length, 0, "Preview sends no picks, metadata or package request");
  assert.equal(h.imports.length, 0); assert.equal(h.reads.length, 0, "Preview does not read/decode audio");
  if (completed) { zip.resolve({ source: h.source("warm") }); await turn(); }
  const pending = prepare(h);
  await turn();
  assert.equal(zipCalls(h).length, 1);
  if (!completed) assert.equal(h.imports.length, 0, "Workout still awaits the actual source");
  // For completed acquisition, rendering can already finish in the task above.
  if (!completed) zip.resolve({ source: h.source("warm") });
  assert.deepEqual(await pending, { ...h.selection, chartKey: "preview-exact-chart" });
  assert.equal(h.imports.length, 1); assert.equal(h.reads[0].label, "warm");
  assert.equal(zipCalls(h).length, 1);
  assert.equal(zipCalls(h)[0].signal.aborted, true, "consumed warm controller is released in finally");
  await prepare(h);
  assert.equal(zipCalls(h).length, 2, "slot is consumed, not a second workout cache");
});

test("Preview captures no draft recipe; Workout uses changed exact selected profile and package IDs", { timeout: 2000 }, async () => {
  const h = harness();
  const draft = recipe("flow", "off", false);
  // An extra draft field on the viewed card is deliberately irrelevant to raw acquisition.
  h.content.prefetchAudio({ ...map(), recipe: draft });
  await turn();
  assert.equal(h.http.length, 0); assert.equal(h.imports.length, 0); assert.equal(h.reads.length, 0);
  const selected = recipe("mixed", "360", true);
  const result = await prepare(h, map(), selected);
  assert.deepEqual(result, { ...h.selection, chartKey: "preview-exact-chart" });
  assert.deepEqual(h.http[0].body, { provider: "beatsaver", mapId: map().mapId, via: "daily", recipe: selected });
  for (const call of h.http.slice(1)) assert.deepEqual(JSON.parse(call.url.searchParams.get("musicalVariants")), selected.musicalVariants);
  assert.equal(h.http.filter(call => call.url.pathname.endsWith("/package")).length, 1);
  assert.deepEqual(h.imports[0].identity, { sourceProvider: "beatsaver", sourceId: map().mapId, songName: h.imports[0].identity.songName });
  assert.equal(h.imports[0].received.packages[0].packageId, h.selection.packageId);
});

for (const action of ["replacement", "back", "nonmatching-prepare"]) test(`Preview ${action} aborts obsolete acquisition and ignores late source`, { timeout: 2000 }, async () => {
  const obsolete = deferred(), entered = deferred();
  let attempts = 0;
  const h = harness({ acquire: (_record, _options, source) => ++attempts === 1 ? (entered.resolve(), obsolete.promise) : { source: source("current") } });
  h.content.prefetchAudio(map("obsolete")); await entered.promise;
  const oldSignal = zipCalls(h)[0].signal;
  if (action === "replacement") h.content.prefetchAudio(map());
  else if (action === "back") h.content.clearPreviewAudio();
  const pending = prepare(h);
  assert.equal(oldSignal.aborted, true);
  obsolete.resolve({ source: h.source("obsolete-late") });
  assert.deepEqual(await pending, { ...h.selection, chartKey: "preview-exact-chart" });
  assert.equal(h.reads.length, 1); assert.equal(h.reads[0].label, "current");
  assert.equal(h.imports.length, 1); assert.equal(zipCalls(h).length, 2);
});

for (const phase of ["picks", "zip"]) test(`Workout cancellation during ${phase} promptly aborts warm ZIP with no retry/import`, { timeout: 2000 }, async () => {
  const zip = deferred(), entered = deferred(), picked = deferred(), pickResponse = deferred();
  const h = harness({ acquire: () => { entered.resolve(); return zip.promise; }, fetchResponse: (_url, options) => {
    if (options.method === "POST") { picked.resolve(); if (phase === "picks") return pickResponse.promise; }
  } });
  h.content.prefetchAudio(map()); await entered.promise;
  const controller = new AbortController(), reason = new DOMException("cancel workout", "AbortError"), downloading = deferred();
  const pending = prepare(h, map(), recipe(), controller.signal, { onProgress: value => { if (value.phase === "download") downloading.resolve(); } });
  const rejected = assert.rejects(pending, error => error === reason);
  await picked.promise;
  if (phase === "zip") await downloading.promise;
  controller.abort(reason);
  await rejected;
  assert.equal(zipCalls(h)[0].signal.aborted, true);
  zip.resolve({ source: h.source("cancelled-late") });
  pickResponse.resolve(Response.json({ state: "done", chartKey: "late", packageSha256: "late", selectedMusicalProfile: recipe().musicalVariants }));
  await turn();
  assert.equal(zipCalls(h).length, 1, "cancellation is never foreground retry");
  assert.equal(h.imports.length, 0); assert.equal(h.reads.length, 0);
  if (phase === "picks") assert.equal(h.http.length, 1, "cancelled picks must not acquire selected package/metadata");
});

for (const joined of [false, true]) test(`ordinary Preview failure ${joined ? "joined by Workout" : "before Workout"} permits one fresh foreground attempt`, { timeout: 2000 }, async () => {
  const warm = deferred(), entered = deferred(); let attempts = 0;
  const h = harness({ acquire: (_record, _options, source) => ++attempts === 1 ? (entered.resolve(), warm.promise) : { source: source("retry") } });
  h.content.prefetchAudio(map()); await entered.promise;
  let pending;
  if (joined) {
    const downloading = deferred();
    pending = prepare(h, map(), recipe(), new AbortController().signal, { onProgress: value => { if (value.phase === "download") downloading.resolve(); } });
    await downloading.promise;
  }
  warm.reject(new TypeError("ordinary vendor network error"));
  if (!joined) { await turn(); pending = prepare(h); }
  assert.deepEqual(await pending, { ...h.selection, chartKey: "preview-exact-chart" });
  assert.equal(zipCalls(h).length, 2); assert.equal(h.imports.length, 1); assert.equal(h.reads[0].label, "retry");
});

test("joined vendor AbortError is cancellation, not an ordinary warm failure to retry", { timeout: 2000 }, async () => {
  const warm = deferred(), entered = deferred(), downloading = deferred(); let attempts = 0;
  const h = harness({ acquire: (_record, _options, source) => ++attempts === 1 ? (entered.resolve(), warm.promise) : { source: source("unexpected-retry") } });
  h.content.prefetchAudio(map()); await entered.promise;
  const reason = new DOMException("vendor acquisition aborted", "AbortError");
  const pending = prepare(h, map(), recipe(), new AbortController().signal, { onProgress: value => { if (value.phase === "download") downloading.resolve(); } });
  const rejected = assert.rejects(pending, error => error === reason);
  await downloading.promise;
  warm.reject(reason);
  await rejected;
  assert.equal(zipCalls(h).length, 1); assert.equal(h.reads.length, 0); assert.equal(h.imports.length, 0);
});

test("real selected HTTP denial after warming never reads/imports and releases pending archive", { timeout: 2000 }, async () => {
  const zip = deferred(), entered = deferred();
  const h = harness({ acquire: () => { entered.resolve(); return zip.promise; }, fetchResponse: (_url, options) => options.method === "POST" ? Response.json({ message: "selected denied" }, { status: 403 }) : undefined });
  h.content.prefetchAudio(map()); await entered.promise;
  await assert.rejects(prepare(h), /selected denied/);
  assert.equal(zipCalls(h)[0].signal.aborted, true);
  zip.resolve({ source: h.source("denied-late") }); await turn();
  assert.equal(h.http.length, 1); assert.equal(h.reads.length, 0); assert.equal(h.imports.length, 0); assert.equal(zipCalls(h).length, 1);
});

test("server-delivered audio releases unused warm archive without reading or reacquiring it", { timeout: 2000 }, async () => {
  const zip = deferred(), entered = deferred();
  const h = harness({ acquire: () => { entered.resolve(); return zip.promise; } });
  h.bundle.audioManifest.source.serverDelivered = true;
  h.content.prefetchAudio(map()); await entered.promise;
  assert.deepEqual(await prepare(h), { ...h.selection, chartKey: "preview-exact-chart" });
  assert.equal(zipCalls(h)[0].signal.aborted, true);
  zip.resolve({ source: h.source("unused") }); await turn();
  assert.equal(h.reads.length, 0); assert.equal(zipCalls(h).length, 1); assert.equal(h.imports.length, 1);
  assert.equal(h.http.filter(call => call.url.pathname.endsWith("/audio")).length, 1);
});
