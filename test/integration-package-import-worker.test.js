// @ts-check
// Source-only worker-boundary regressions. Legacy fake import workers do not detach;
// memory preparation also runs the actual worker handler with real Node transfers.
// Browser/XR responsiveness remains a separate product check.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createAeroWebContentAuthoringService, createMemoryPersistenceAdapter, exportConvertedPackages, renderGeneratedSong, validateAuthoredPackage } from "@aerobeat/web-content-authoring";
import { createAeroContentRuntime } from "@aerobeat/web-content";
import { prepareAuthoredTransitionContent } from "../src/authored-transition-runtime.js";
import { persistPackages } from "../src/integration/library-import.js";
import { buildSongPackages, createApiClient, prepareApiSong, toMenuPlaylist } from "../src/integration/api-content.js";
import { materializeConvertedSong, packageSummary, prepareConvertedSongInMemory } from "../src/integration/package-import-worker.js";
import { canonicalPrototypeProfileJson } from "@aerobeat/web-gameplay";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { importConvertedSong, prepareConvertedSong } from "../src/integration/package-import-client.js";
import { Worker as NodeWorker } from "node:worker_threads";
import { sourceAudioFixture, providerZipResponse, sourceDownloadUrl } from './source-audio-fixture.js';
import { serverFinalFixture } from './server-final-fixture.js';

const source = { sourceProvider: "beatsaver", sourceId: "32ca9", songName: "Worker regression" };
const hash = (bytes) => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

async function fixture() {
  const { bundle, audio: song, archive } = await sourceAudioFixture('worker-original', source.sourceId);
  // A legacy original can omit the optional audio reference. Its original hash
  // must be genuine before the worker adds the actual rendered audio binding.
  delete bundle.packages[0].package.song.audio;
  const second = structuredClone(bundle.packages[0]);
  second.difficulty = "Hard";
  second.package.packageId += "-hard";
  second.packageId = second.package.packageId;
  bundle.packages.push(second);
  for (const entry of bundle.packages) {
    const validation = await validateAuthoredPackage(entry.package);
    assert.equal(validation.valid, true);
    entry.packageHash = validation.packageHash;
  }
  return { bundle, song, archive };
}

const apiMap = toMenuPlaylist({ id: "worker-regression", songs: [{ provider: source.sourceProvider, mapId: source.sourceId, title: source.songName }] }).maps[0];
function apiFor(bundle, archive, onAudio = () => {}) {
  return createApiClient({ getToken: () => 'worker-api-token', fetch: async (input, options) => {
    const url = new URL(input), path = url.pathname;
    if (String(input) === sourceDownloadUrl) {
      const response = providerZipResponse(input, options, archive);
      onAudio(options);
      return response;
    }
    assert.equal(new Headers(options.headers).get('authorization'), null, 'public package GET is CDN-cacheable: no bearer');
    assert.equal(path, '/v1/maps/beatsaver/32ca9/package', 'no API audio proxy/signing request');
    return new Response(JSON.stringify(bundle), { status: 200 });
  } });
}

function capturingStore(events = []) {
  const batches = [];
  return {
    schemaVersion: 9,
    batches,
    async putCollection(batch) {
      events.push("commit");
      batches.push(batch);
    }
  };
}

// Wall-clock publication fields do not participate in collection/package identity.
function withoutClock(batch) {
  const copy = structuredClone(batch);
  for (const row of [copy.collection, ...copy.packages]) {
    delete row.createdAtMs;
    delete row.writeToken;
  }
  return copy;
}

function fakeWorker(store, events = []) {
  return {
    onmessage: null,
    onerror: null,
    messages: [],
    terminateCount: 0,
    postMessage(message, transfer) {
      this.messages.push({ message, transfer });
      // Keep event delivery asynchronous like a real Worker. Use production export
      // and persistence logic, not a parallel fake implementation of finalization.
      queueMicrotask(async () => {
        try {
          const selection = await materializeConvertedSong(message.bundle, message.song, message.source, store);
          this.onmessage({ data: { ok: true, selection } });
        } catch (error) {
          this.onmessage({ data: { ok: false, error: { message: error.message, code: error.code, stage: error.stage } } });
        }
      });
    },
    terminate() {
      this.terminateCount += 1;
      events.push("terminate");
    }
  };
}

// Exercise the assembly bridge against official storage and content, not the
// capturing store used by the narrower worker protocol tests below. Empty plans
// are transport fixtures only: these tests do not claim playable knee/lane cues.
async function annotatedFixture(schemaVersion) {
  const data = await fixture();
  for (const entry of data.bundle.packages) {
    const validated = await validateAuthoredPackage(entry.package);
    assert.equal(validated.valid, true);
    entry.packageHash = validated.packageHash; // Hard has a changed packageId.
  }
  const policy = { recoveryMs: 500, maximumShiftMs: 2000, minimumSpacingMs: 8000, beatStep: 0.25 };
  data.bundle.musicalVariants = {
    schema: "aerobeat.musical-variants", schemaVersion, plannerVersion: `${schemaVersion}.0.0`,
    durationMs: data.bundle.audioManifest.sourceDurationSeconds * 1000,
    policy: schemaVersion === 3 ? { ...policy, cueLeadMs: 500 } : policy,
    lateJudgementMs: 1000, activityIntervalsMs: [], stanceActions: [],
    chartBindings: data.bundle.packages.map(entry => ({ packageId: entry.packageId, packageHash: entry.packageHash, chartIds: entry.package.charts.map(chart => chart.chartId).sort() })),
    plans: schemaVersion === 3
      ? [{ variant: "mixed", initialState: { mode: "flow" }, transitions: [] }]
      : [{ variant: "lane-turns", initialState: { clockPosition: 12, headingDegrees: 0 }, transitions: [] }]
  };
  return data;
}

// Exact source fixture whose native packages already reference these no-edit bytes.
async function boundSourceFixture(version = null) {
  const data = version === null ? await fixture() : await annotatedFixture(version);
  data.bundle.audioManifest.source.serverDelivered = false;
  data.bundle.audioManifest.edits = { leadSeconds: 0, gainDb: 0 };
  for (const entry of data.bundle.packages) {
    entry.package.song.audio = { filePath: data.bundle.songFilename, contentHash: hash(data.song) };
    const validation = await validateAuthoredPackage(entry.package);
    assert.equal(validation.valid, true);
    entry.packageHash = validation.packageHash;
  }
  for (const binding of data.bundle.musicalVariants?.chartBindings ?? []) {
    binding.packageHash = data.bundle.packages.find(entry => entry.packageId === binding.packageId).packageHash;
  }
  return data;
}

for (const version of [null, 3, 4]) test(`memory finalization v${version ?? "ordinary"} loads native wrappers with identical future cache identity`, async t => {
  const { bundle, song } = version === null ? await fixture() : await annotatedFixture(version);
  const before = structuredClone(bundle), audioBefore = song.slice(), sourceBefore = structuredClone(source);
  const prepared = await prepareConvertedSongInMemory(bundle, song, source);
  const store = capturingStore();
  const persisted = await materializeConvertedSong(bundle, song, source, store);
  assert.deepEqual({ collectionId: prepared.collectionId, packageId: prepared.packageId }, persisted);
  assert.equal(prepared.bundle, bundle);
  assert.equal(prepared.song, song);
  assert.equal(prepared.source, source);
  assert.deepEqual(prepared.collection, { collectionId: persisted.collectionId, songName: source.songName,
    sourceProvider: "aerobeat-api-beatsaver", sourceId: source.sourceId,
    difficulties: prepared.entries.map(({ packageId, difficultyId, label }) => ({ packageId, difficultyId, label })) });
  const content = createAeroContentRuntime();
  t.after(() => content.destroy());
  for (const [index, entry] of prepared.entries.entries()) {
    assert.deepEqual(Object.keys(entry).sort(), ["difficultyId", "label", "packageId", "wrapper"]);
    assert.equal(entry.wrapper.assets[0].bytes, song, "one shared rendered audio object across wrappers");
    assert.equal(entry.wrapper.packageHash, store.batches[0].packages[index].packageHash);
    await content.loadPackage(entry.wrapper);
    assert.equal(content.getSnapshot().state, "ready");
    assert.equal(content.getSnapshot().packageId, entry.packageId);
    assert.deepEqual(content.readAsset(bundle.songFilename), audioBefore);
    if (version === null) assert.equal(content.getMusicalVariants(), null);
    else {
      const annotations = content.getMusicalVariants();
      assert.equal(annotations.chartBindings.find(binding => binding.packageId === entry.packageId).packageHash, entry.wrapper.packageHash);
      assert.deepEqual(JSON.parse(JSON.stringify(annotations)), entry.wrapper.musicalVariants);
      assert.notEqual(entry.wrapper.packageHash, bundle.packages[index].packageHash);
    }
  }
  assert.deepEqual(bundle, before);
  assert.deepEqual(song, audioBefore);
  assert.deepEqual(source, sourceBefore);
});

for (const defect of ["stale binding", "stale package", "wrong identity", "duplicate", "extra binding", "malformed"]) test(`memory finalization rejects original selected ${defect} before rebinding`, async () => {
  const { bundle, song } = await annotatedFixture(3);
  if (defect === "stale binding") bundle.musicalVariants.chartBindings[1].packageHash = `sha256:${"0".repeat(64)}`;
  if (defect === "stale package") bundle.packages[1].packageHash = `sha256:${"0".repeat(64)}`;
  if (defect === "wrong identity") bundle.packages[1].packageId += "wrong";
  if (defect === "duplicate") bundle.packages.push(structuredClone(bundle.packages[0]));
  if (defect === "extra binding") bundle.musicalVariants.chartBindings.push({ ...bundle.musicalVariants.chartBindings[0], packageId: "extra" });
  if (defect === "malformed") bundle.musicalVariants.extra = true;
  const before = structuredClone(bundle), audioBefore = song.slice();
  await assert.rejects(prepareConvertedSongInMemory(bundle, song, source));
  assert.deepEqual(bundle, before);
  assert.deepEqual(song, audioBefore);
});

for (const defect of ["content", "audio", "annotations"]) test(`native runtime rejects tampered memory ${defect}`, async t => {
  const { bundle, song } = await annotatedFixture(4);
  const prepared = await prepareConvertedSongInMemory(bundle, song, source);
  const wrapper = structuredClone(prepared.entries[0].wrapper);
  if (defect === "content") wrapper.package.songName += "tampered";
  if (defect === "audio") wrapper.assets[0].bytes[127] ^= 1;
  if (defect === "annotations") wrapper.musicalVariants.chartBindings[0].packageHash = `sha256:${"0".repeat(64)}`;
  const content = createAeroContentRuntime();
  t.after(() => content.destroy());
  await assert.rejects(content.loadPackage(wrapper));
  assert.equal(content.getSnapshot().state, "error");
  assert.deepEqual(song, prepared.song);
});

for (const when of ["before", "during"]) test(`memory cancellation ${when} public validation returns no family`, async () => {
  const { bundle, song } = await annotatedFixture(3), controller = new AbortController();
  const before = structuredClone(bundle), audioBefore = song.slice();
  if (when === "before") controller.abort();
  const operation = prepareConvertedSongInMemory(bundle, song, source, { signal: controller.signal });
  if (when === "during") queueMicrotask(() => controller.abort());
  let published = false;
  await assert.rejects(operation.then(value => { published = true; return value; }), { name: "AbortError" });
  assert.equal(published, false);
  assert.deepEqual(bundle, before);
  assert.deepEqual(song, audioBefore);
});

function selectedBridgeApi(bundle, recipe, archive) {
  return createApiClient({ signedIn: () => true, getToken: async () => "source-test-token", fetch: async (input, options) => {
    const url = new URL(input);
    const provider = providerZipResponse(input, options, archive);
    if (provider) return provider;
    // Selected (musicalVariants) reads, including the package GET, keep the
    // bearer: the service checks the athlete's tier before serving them.
    assert.equal(new Headers(options.headers).get('authorization'), 'Bearer source-test-token');
    assert.ok(!url.pathname.endsWith('/audio'), 'BeatSaver never requests signed API audio');
    if (url.pathname === "/v1/picks") assert.deepEqual(JSON.parse(options.body).recipe, recipe);
    else assert.deepEqual(JSON.parse(url.searchParams.get("musicalVariants")), recipe.musicalVariants);
    if (url.pathname.endsWith("/package")) return new Response(JSON.stringify(bundle));
    return Response.json({ state: "done", selectedMusicalProfile: recipe.musicalVariants, chartKey: "bridge-selected", packageSha256: hash(new TextEncoder().encode(JSON.stringify(bundle))).slice(7) });
  } });
}

for (const schemaVersion of [3, 4]) for (const deferRefresh of [false, true]) {
  test(`API/worker/official persistence/native content retains v${schemaVersion} annotations (${deferRefresh ? "prefetch" : "foreground"}) and replaces same-hash truth`, async t => {
    const { bundle, song, archive } = await boundSourceFixture(schemaVersion);
    const store = createMemoryPersistenceAdapter();
    const authoring = createAeroWebContentAuthoringService({ persistence: store });
    const content = createAeroContentRuntime({ persistenceResolver: authoring });
    t.after(() => { content.destroy(); authoring.destroy(); store.destroy(); });
    const recipe = { musicalVariants: { profile: "selected-v1", mode: schemaVersion === 3 ? "mixed" : "flow", lane: schemaVersion === 3 ? "off" : deferRefresh ? "360" : "90", knees: false } };
    let refreshes = 0;
    const game = { async refreshLibrary() { refreshes++; } };
    let firstSelection, firstHash, firstAnnotations;
    for (const stage of ["A", "ordinary", "B"]) {
      const incoming = structuredClone(bundle);
      if (stage === "ordinary") delete incoming.musicalVariants;
      if (stage === "B") incoming.musicalVariants.lateJudgementMs = 1100;
      const before = structuredClone(incoming), worker = fakeWorker(store);
      const selection = await prepareApiSong(stage === "ordinary" ? apiFor(incoming, archive) : selectedBridgeApi(incoming, recipe, archive), apiMap, {
        recipe: stage === "ordinary" ? null : recipe,
        importPackages: null,
        importConverted: (received, audio, source) => importConvertedSong(game, received, audio, source, { deferRefresh, workerFactory: () => worker })
      }, () => assert.fail("no generation fallback"));
      assert.deepEqual(incoming, before, "actual export must not mutate API input");
      assert.equal(worker.terminateCount, 1);
      const collection = await authoring.getCollection(selection.collectionId);
      assert.equal(collection.packages.length, 2);
      const loaded = await authoring.loadPackage(collection.packages[0].packageKey);
      const exported = await authoring.exportPackage(loaded.handle);
      const metadataLength = new DataView(exported.bytes.buffer, exported.bytes.byteOffset).getUint32(8, true);
      const metadata = JSON.parse(new TextDecoder().decode(exported.bytes.subarray(12, 12 + metadataLength)));
      await content.loadPersistenceHandle(loaded.handle);
      if (stage === "A") {
        firstSelection = { collectionId: selection.collectionId, packageId: selection.packageId };
        firstHash = metadata.packageHash;
        firstAnnotations = content.getMusicalVariants();
      } else {
        assert.deepEqual({ collectionId: selection.collectionId, packageId: selection.packageId }, firstSelection, "authored package/cache identity intentionally stays identical");
        assert.equal(metadata.packageHash, firstHash);
      }
      if (stage === "ordinary") {
        assert.equal(metadata.version, 1);
        assert.equal(content.getMusicalVariants(), null, "ordinary same-hash native load must clear A");
        await assert.rejects(prepareAuthoredTransitionContent(content, { selection: { packageId: selection.packageId, mode: "mixed", direction: null }, xr: true }), /The selected package has no loaded musical annotations/);
      } else {
        assert.equal(metadata.version, 2);
        const expected = structuredClone(incoming.musicalVariants);
        for (const binding of expected.chartBindings) {
          const row = collection.packages.find(entry => entry.packageId === binding.packageId);
          const sibling = await authoring.loadPackage(row.packageKey);
          assert.equal(binding.packageHash, `sha256:${sibling.handle.packageHash.value}`, 'final authored hash stays unchanged');
        }
        assert.deepEqual(JSON.parse(JSON.stringify(content.getMusicalVariants())), expected, "getMusicalVariants is the real receiving boundary (runtime owns null-prototype frozen records)");
        assert.deepEqual(metadata.musicalVariants, expected, "official re-export preserves unchanged final sidecar");
        assert.ok(Object.isFrozen(content.getMusicalVariants()));
        if (stage === "B") assert.notDeepEqual(content.getMusicalVariants(), firstAnnotations, "same-hash B replaces A rather than retaining cached annotations");
      }
    }
    assert.equal(refreshes, deferRefresh ? 0 : 3);
  });
}

for (const defect of ["malformed", "wrong binding"]) test(`actual worker rejects ${defect} annotations before official persistence publishes`, async t => {
  const { bundle, song } = await annotatedFixture(3);
  if (defect === "malformed") bundle.musicalVariants.extra = true;
  else bundle.musicalVariants.chartBindings[1].packageHash = `sha256:${"0".repeat(64)}`;
  const store = createMemoryPersistenceAdapter();
  const authoring = createAeroWebContentAuthoringService({ persistence: store });
  t.after(() => { authoring.destroy(); store.destroy(); });
  const worker = fakeWorker(store);
  await assert.rejects(importConvertedSong({ refreshLibrary: async () => assert.fail("invalid import must not refresh") }, bundle, song, source, { workerFactory: () => worker }), error => {
    assert.equal(error.stage, "export");
    return true;
  });
  assert.deepEqual(await authoring.listCollections(), []);
  assert.deepEqual(await authoring.listPackages(), []);
  assert.equal(worker.terminateCount, 1);
});

test("prepareApiSong sends verified source assets to importConverted and preserves export versus persistence failures", async () => {
  const { bundle, song, archive } = await boundSourceFixture();
  const selection = { collectionId: "collection:worker-test", packageId: "worker-test" };
  const notes = [];
  let imports = 0;
  let failure = null;
  const ports = {
    importPackages: null,
    decode: async () => { throw new Error("unedited Vorbis must not decode"); },
    encodeVorbis: async () => { throw new Error("unedited Vorbis must not encode"); },
    async importConverted(receivedBundle, renderedSong, receivedSource) {
      imports += 1;
      assert.deepEqual(receivedBundle, bundle);
      assert.deepEqual(renderedSong, song);
      assert.deepEqual(receivedSource, { ...source, songName: bundle.packages[0].package.songName });
      if (failure) throw failure;
      return selection;
    }
  };
  const say = (note) => notes.push(note);
  assert.deepEqual(await prepareApiSong(apiFor(bundle, archive), apiMap, ports, say), selection);
  assert.equal(imports, 1);
  assert.deepEqual(notes, []);

  failure = Object.assign(new Error("invalid converted chart"), { stage: "export" });
  await assert.rejects(prepareApiSong(apiFor(bundle, archive), apiMap, ports, say), error => error === failure);
  assert.deepEqual(notes, [], 'invalid server charts cannot offer on-device generation');
  const persistenceError = new Error("persistence unavailable");
  failure = persistenceError;
  await assert.rejects(prepareApiSong(apiFor(bundle, archive), apiMap, ports, say), (error) => error === persistenceError);
  assert.equal(notes.length, 0, "persistence failures must not offer local generation");
  assert.equal(imports, 3);

  bundle.audioManifest.verify.sha256 = '0'.repeat(64);
  await assert.rejects(prepareApiSong(apiFor(bundle, archive), apiMap, ports, say), /audio SHA256 mismatch/);
  assert.equal(imports, 3, "audio mismatch must be refused before importConverted");
  assert.deepEqual(notes, []);
});

test("background preparation yields between acquisition/render/import and preserves the real selection", async () => {
  const { bundle, song, archive } = await boundSourceFixture();
  const events = [], store = capturingStore(events);
  const controller = new AbortController();
  const selection = await prepareApiSong(apiFor(bundle, archive, options => {
    assert.equal(options.signal.aborted, false, 'vendor composes the caller signal with its bounded transport timeout'); events.push('acquire');
  }), apiMap, {
    importPackages: null,
    signal: controller.signal,
    checkpoint: async () => { controller.signal.throwIfAborted(); events.push("yield"); await new Promise((resolve) => setImmediate(resolve)); },
    importConverted: async (received, audio, source) => { events.push("import"); return materializeConvertedSong(received, audio, source, store); }
  }, () => assert.fail("must not fall back"), "daily");
  const expected = await persistPackages(capturingStore(), await exportConvertedPackages({ bundle, song }), { ...source, songName: bundle.packages[0].package.songName });
  assert.deepEqual(selection, expected, "same collection/package/hash identity as foreground");
  assert.ok(events.indexOf("acquire") > 0);
  assert.ok(events.slice(events.indexOf("acquire") + 1, events.indexOf("import")).filter((e) => e === "yield").length >= 2);
});

test("cancel during signed upload URL lookup prevents subsequent audio acquisition", async () => {
  const { bundle } = await serverFinalFixture();
  bundle.audioManifest.source.provider = 'upload';
  const controller = new AbortController(), calls = [];
  const api = createApiClient({ fetch: async (input, options) => {
    const path = new URL(input).pathname; calls.push(path);
    assert.equal(options.signal, controller.signal);
    if (path.endsWith("/package")) return new Response(JSON.stringify(bundle));
    controller.abort();
    return new Response(JSON.stringify({ url: "https://audio.example/abandoned" }));
  } });
  await assert.rejects(prepareApiSong(api, { ...apiMap, provider: "upload" }, {
    signal: controller.signal, checkpoint: async () => controller.signal.throwIfAborted(),
    acquireBeatSaverAudio: async () => assert.fail("not BeatSaver"), importPackages: null,
    importConverted: async () => assert.fail("cancelled work must not import")
  }, () => assert.fail("cancel is not a fallback")), { name: "AbortError" });
  assert.equal(calls.length, 2, "no subsequent audio request after cancelled URL lookup");
});

test("background worker import leaves the current library selection untouched until advance", async () => {
  const { bundle, song } = await fixture();
  const store = capturingStore(), worker = fakeWorker(store);
  let refreshes = 0;
  const selection = await importConvertedSong({ refreshLibrary: async () => { refreshes++; } }, bundle, song, source,
    { deferRefresh: true, workerFactory: () => worker });
  assert.ok(selection.collectionId);
  assert.equal(store.batches.length, 1, "next song was genuinely imported into the existing store");
  assert.equal(refreshes, 0, "even autoSelect:false refresh clears current library selection, so defer it");
  assert.equal(worker.terminateCount, 1);
});

test("cancelled package worker terminates without refreshing or selecting a library", async () => {
  const controller = new AbortController();
  let terminated = 0, refreshes = 0;
  const worker = { postMessage() { controller.abort(); }, terminate() { terminated++; } };
  await assert.rejects(importConvertedSong({ refreshLibrary: async () => { refreshes++; } }, {}, new Uint8Array(4), source,
    { signal: controller.signal, workerFactory: () => worker }), { name: "AbortError" });
  assert.equal(terminated, 1);
  assert.equal(refreshes, 0);
});

test("default buildSongPackages and prepareApiSong succeed without Worker or importConverted", async () => {
  const { bundle, song, archive } = await boundSourceFixture();
  const expectedPackages = await exportConvertedPackages({ bundle, song });
  const selection = { collectionId: "collection:direct-test", packageId: "direct-test" };
  let imports = 0;
  const ports = {
    async importPackages(packages, receivedSource) {
      imports += 1;
      assert.deepEqual(packages, expectedPackages);
      assert.ok(packages.every((p) => p.bytes instanceof Uint8Array));
      assert.deepEqual(receivedSource, { ...source, songName: bundle.packages[0].package.songName, audioManifest: bundle.audioManifest });
      return selection;
    }
  };
  assert.equal(typeof globalThis.Worker, "undefined", "Node run has no browser Worker fallback");
  const built = await buildSongPackages(apiFor(bundle, archive), apiMap, ports);
  assert.equal(built.ok, true);
  assert.deepEqual(built.packages, expectedPackages);
  assert.equal(imports, 0, "buildSongPackages returns packages without importing");
  assert.deepEqual(await prepareApiSong(apiFor(bundle, archive), apiMap, ports, () => assert.fail("no fallback expected")), selection);
  assert.equal(imports, 1);
});

test("generated finalization preserves real package hashes, difficulty order and deduplicated audio", async () => {
  const { bundle, song } = await fixture();
  const before = structuredClone(bundle);
  const rendered = await renderGeneratedSong({ bundle, audio: song });
  assert.deepEqual(rendered.song, song, "synthetic source audio genuinely matches its manifest");
  const exported = await exportConvertedPackages({ bundle, song });
  const directStore = capturingStore();
  const expected = await persistPackages(directStore, exported, { ...source, audioManifest: bundle.audioManifest });
  const workerStore = capturingStore();
  const selection = await materializeConvertedSong(bundle, song, source, workerStore);
  assert.deepEqual(selection, expected);
  assert.equal(workerStore.batches.length, 1);
  const batch = workerStore.batches[0];
  assert.deepEqual(withoutClock(batch), withoutClock(directStore.batches[0]));
  assert.deepEqual(batch.packages.map((p) => p.packageHash), exported.map((p) => p.packageHash));
  assert.deepEqual(batch.collection.packages.map((p) => p.difficultyId), ["Expert", "Hard"]);
  assert.equal(batch.collection.sourceProvider, "aerobeat-api-beatsaver");
  assert.equal(batch.collection.sourceId, source.sourceId);
  assert.equal(batch.collection.songName, source.songName);
  assert.equal(batch.collection.schemaVersion, 9);
  assert.equal(batch.assets.length, 2, 'one deduplicated audio plus genuine source manifest');
  assert.equal(batch.assets[0].contentHash, hash(song));
  assert.deepEqual(batch.assets[0].bytes, song);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(batch.assets[1].bytes)), bundle.audioManifest);
  for (const row of batch.packages) {
    assert.equal(row.schemaVersion, 9);
    assert.deepEqual(row.assetRefs, [{ path: bundle.songFilename, contentHash: hash(song) }, { path: 'aerobeat-generation.json', contentHash: batch.assets[1].contentHash }]);
    assert.equal(row.package.song.audio.contentHash, hash(song));
  }
  assert.deepEqual(bundle, before, "finalization must not mutate input chart bundle");
});

test("invalid second converted chart rejects at export before any collection is written", async () => {
  const { bundle, song } = await fixture();
  bundle.packages[1].package.packageId = "";
  const store = capturingStore();
  await assert.rejects(materializeConvertedSong(bundle, song, source, store), (error) => {
    assert.equal(error.stage, "export");
    assert.match(error.message, /validation|invalid/i);
    return true;
  });
  assert.equal(store.batches.length, 0);
});

test("a corrupted second AEROPKG1 export is rejected before persistence publishes anything", async () => {
  const { bundle, song } = await fixture();
  const exported = await exportConvertedPackages({ bundle, song });
  exported[1].bytes = exported[1].bytes.slice();
  exported[1].bytes[exported[1].bytes.length - 1] ^= 1;
  const store = capturingStore();
  await assert.rejects(persistPackages(store, exported, source));
  assert.equal(store.batches.length, 0);
});

test("client posts rendered audio for transfer, refreshes only its real committed selection and always terminates", async () => {
  const { bundle, song } = await fixture();
  const controller = new AbortController();
  const events = [];
  const store = capturingStore(events);
  const worker = fakeWorker(store, events);
  const game = { async refreshLibrary(...args) {
    assert.equal(store.batches.length, 1);
    assert.deepEqual(args, [undefined, { autoSelect: false, preparedSelection: { collectionId: store.batches[0].collection.collectionId, packageId: store.batches[0].collection.packages[0].packageId }, signal: controller.signal }]);
    events.push("refresh");
  } };
  const selection = await importConvertedSong(game, bundle, song, source, { signal: controller.signal, workerFactory: (...args) => {
    assert.deepEqual(args, [], "worker factory takes no arguments");
    return worker;
  } });
  assert.deepEqual(selection, { collectionId: store.batches[0].collection.collectionId, packageId: store.batches[0].collection.packages[0].packageId });
  assert.equal(worker.messages.length, 1);
  assert.deepEqual(worker.messages[0].message, { bundle, song, source });
  assert.deepEqual(worker.messages[0].transfer, [song.buffer]);
  assert.equal(events.filter((e) => e === "refresh").length, 1);
  assert.ok(events.indexOf("refresh") > events.indexOf("commit"));
  assert.equal(worker.terminateCount, 1);
});

test("client cancellation releases a pending targeted publication after commit and terminates its worker", async () => {
  const { bundle, song } = await fixture(), controller = new AbortController();
  const store = capturingStore(), worker = fakeWorker(store);
  let entered, release;
  const publishing = new Promise((resolve) => { entered = resolve; });
  const pending = new Promise((resolve) => { release = resolve; });
  const operation = importConvertedSong({ async refreshLibrary(_generation, preferences) {
    assert.equal(store.batches.length, 1);
    assert.equal(preferences.signal, controller.signal);
    entered();
    await pending;
  } }, bundle, song, source, { signal: controller.signal, workerFactory: () => worker });
  await publishing;
  controller.abort(new DOMException("Workout cancelled", "AbortError"));
  await assert.rejects(operation, { name: "AbortError", message: "Workout cancelled" });
  assert.equal(worker.terminateCount, 1);
  release();
});

test("client preserves export validation errors, terminates and does not refresh", async () => {
  const { bundle, song } = await fixture();
  bundle.packages[1].package.packageId = "";
  const store = capturingStore();
  const worker = fakeWorker(store);
  let refreshes = 0;
  await assert.rejects(importConvertedSong({ async refreshLibrary() { refreshes += 1; } }, bundle, song, source, { workerFactory: () => worker }), (error) => {
    assert.ok(error instanceof Error);
    assert.equal(error.stage, "export");
    assert.match(error.message, /validation|invalid/i);
    return true;
  });
  assert.equal(store.batches.length, 0);
  assert.equal(refreshes, 0);
  assert.equal(worker.terminateCount, 1);
});

for (const eventName of ["onerror", "onmessageerror"]) {
  test(`client cleans up ${eventName} failures without refreshing the library`, async () => {
    const { bundle, song } = await fixture();
    let refreshes = 0;
    const worker = {
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      terminateCount: 0,
      postMessage() {
        queueMicrotask(() => this[eventName]({ message: `synthetic ${eventName} failure`, preventDefault() {} }));
      },
      terminate() { this.terminateCount += 1; }
    };
    await assert.rejects(importConvertedSong({ async refreshLibrary() { refreshes += 1; } }, bundle, song, source, { workerFactory: () => worker }), (error) => {
      assert.ok(error instanceof Error);
      assert.ok(error.message.length > 0);
      assert.equal(error.stage, undefined);
      return true;
    });
    assert.equal(refreshes, 0);
    assert.equal(worker.terminateCount, 1);
  });
}

test("client terminates even when the post-commit library refresh fails", async () => {
  const { bundle, song } = await fixture();
  const store = capturingStore();
  const worker = fakeWorker(store);
  await assert.rejects(importConvertedSong({ async refreshLibrary() {
    assert.equal(store.batches.length, 1);
    throw new Error("synthetic refresh failure");
  } }, bundle, song, source, { workerFactory: () => worker }), /synthetic refresh failure/);
  assert.equal(worker.terminateCount, 1);
});

// Adapt only the browser Worker transport. Production dispatch, validation and
// reply transfer run unchanged inside a genuine separate Node worker thread.
function nativeMemoryWorker(t) {
  const workerUrl = new URL('../src/integration/package-import-worker.js', import.meta.url).href;
  const native = new NodeWorker(`
    const { parentPort } = require('node:worker_threads');
    globalThis.self = { postMessage: (data, transfer) => {
      if (data.ok && data.family && (transfer?.length !== 1 || transfer[0] !== data.family.assets[0].bytes.buffer)) throw new Error('memory reply must transfer its one audio buffer');
      parentPort.postMessage(data, transfer);
    } };
    import(${JSON.stringify(workerUrl)}).then(() => {
      parentPort.on('message', data => self.onmessage({ data }));
    }).catch(error => { throw error; });
  `, { eval: true });
  t.after(() => native.terminate());
  const adapter = {
    onmessage: null, onerror: null, onmessageerror: null,
    messages: [], responses: [], terminateCount: 0,
    postMessage(message, transfer) { this.messages.push({ message, transfer }); native.postMessage(message, transfer); },
    terminate() { this.terminateCount++; void native.terminate(); }
  };
  native.on('message', data => { adapter.responses.push(data); adapter.onmessage?.({ data }); });
  native.on('error', error => adapter.onerror?.({ message: error.message, preventDefault() {} }));
  native.on('messageerror', () => adapter.onmessageerror?.());
  return adapter;
}

for (const version of [null, 3]) test(`memory client sends response text to actual worker and returns encoded family v${version ?? 'ordinary'} without detaching caller`, async t => {
  const { bundle, song } = version === null ? await fixture() : await annotatedFixture(version);
  const before = structuredClone(bundle), audio = song.slice(), worker = nativeMemoryWorker(t), jsonText = JSON.stringify(bundle);
  const expected = await prepareConvertedSongInMemory(structuredClone(bundle), song.slice(), source);
  let checkpoints = 0;
  const pending = prepareConvertedSong(jsonText, song, source, { workerFactory: () => worker, checkpoint: async () => { checkpoints++; } });
  assert.equal(song.byteLength, audio.byteLength, 'outbound transport never detaches original audio');
  assert.deepEqual(song, audio);
  const family = await pending;
  assert.equal(worker.messages.length, 1);
  const { message } = worker.messages[0];
  assert.equal(message.operation, 'prepare-memory');
  assert.ok(!worker.messages[0].transfer?.length, 'outbound preparation has no transfer list');
  // 51lp1: the playing thread posts the original response text, never a parsed package graph.
  assert.equal(typeof message.jsonText, 'string'); assert.equal(message.jsonText, jsonText);
  assert.equal(Object.hasOwn(message, 'bundle'), false, 'no parsed bundle is structured-cloned to the worker');
  assert.equal(message.song, song);
  assert.deepEqual(bundle, before); assert.ok(checkpoints > 0);
  // Reply: encoded family text, one transferred audio buffer and small summaries only.
  const response = worker.responses[0];
  assert.equal(response.ok, true); assert.equal(Object.hasOwn(response, 'selection'), false, 'preparation is not persistence');
  assert.equal(typeof family.familyJson, 'string');
  assert.deepEqual(Object.keys(family).sort(), ['assets', 'collectionId', 'entries', 'familyJson', 'packageId']);
  assert.equal(family.collectionId, expected.collectionId); assert.equal(family.packageId, expected.packageId);
  assert.notEqual(family.assets[0].bytes.buffer, song.buffer);
  assert.deepEqual(family.assets[0].bytes, audio); assert.deepEqual(song, audio);
  assert.equal(worker.terminateCount, 1);
  const encoded = JSON.parse(family.familyJson);
  assert.equal(encoded.packages.length, expected.entries.length);
  for (const [index, entry] of family.entries.entries()) {
    const full = expected.entries[index];
    assert.equal(entry.packageId, full.packageId); assert.equal(entry.difficultyId, full.difficultyId);
    assert.equal(entry.wrapper.packageHash, full.wrapper.packageHash, 'same rebound package hash as the object path');
    assert.deepEqual(encoded.packages[index], { package: full.wrapper.package, packageHash: full.wrapper.packageHash });
    assert.deepEqual(entry.wrapper.package.song, full.wrapper.package.song);
    assert.equal(Object.hasOwn(entry.wrapper.package.conversionTrace ?? {}, 'boxing') ? entry.wrapper.package.conversionTrace.boxing.every(value => Object.keys(value).every(key => ['converterProfile', 'chartId'].includes(key))) : true, true, 'summaries omit chart/trace payloads');
    assert.equal(Object.hasOwn(entry.wrapper, 'assets'), false);
  }
  const content = createAeroContentRuntime(); t.after(() => content.destroy());
  const handle = await content.prepareEncodedPackageFamily(family.familyJson, { assets: family.assets });
  for (const entry of family.entries) {
    await content.loadPreparedPackage(handle, entry.packageId);
    assert.equal(content.getSnapshot().state, 'ready');
    assert.equal(content.getSnapshot().packageId, entry.packageId);
    assert.equal(`sha256:${content.getSnapshot().packageHash.value}`, entry.wrapper.packageHash);
    assert.deepEqual(content.readAsset(bundle.songFilename), audio);
    if (version !== null) assert.equal(content.getMusicalVariants().chartBindings.find(binding => binding.packageId === entry.packageId).packageHash, entry.wrapper.packageHash);
  }
  assert.deepEqual(song, audio, 'native validation does not mutate or detach original');
});

// 51lp1: host summaries replace full packages on Root's memory selection path.
// Converter provenance must resolve exactly as it does for the full package.
test('memory package summary keeps every field Root converter provenance reads', () => {
  const root = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const line = name => root.split('\n').find(value => value.startsWith(`function ${name}(`));
  const start = root.indexOf('function packageCarriesConverterProfile(');
  const carries = vm.runInNewContext(`${line('dataValue')}\n${root.slice(start, root.indexOf('\n}\n', start) + 3)};packageCarriesConverterProfile`, { canonicalPrototypeProfileJson });
  const profile = { profileId: 'converter-a', contentHash: `sha256:${'b'.repeat(64)}`, settings: { lanes: 4 } };
  const rulesets = ['boxing_collider_v1', 'boxing_collider_knee_v1', 'boxing_collider_vr_v1'];
  const build = (count, mutate = () => {}) => {
    const pkg = { packageId: 'p', songName: 'Song', song: { songName: 'Song', audio: { filePath: 'a.ogg', contentHash: `sha256:${'c'.repeat(64)}` } },
      source: { provider: 'beatsaver', converterProfile: profile },
      conversionTrace: { converterProfile: profile, flow: [{ events: [1, 2, 3] }],
        boxing: rulesets.slice(0, count).map((_, index) => ({ converterProfile: profile, chartId: `boxing-${index}`, events: [1, 2, 3] })) },
      charts: [...rulesets.slice(0, count).map((rulesetId, index) => ({ chartId: `boxing-${index}`, mode: 'boxing', beats: [1, 2, 3], prototype: { converterProfile: profile, rulesetId, contentHash: 'x' } })),
        { chartId: 'flow', mode: 'flow', beats: [1, 2, 3] }] };
    mutate(pkg); return pkg;
  };
  const cases = [build(1), build(2), build(3), build(4 - 1, pkg => { pkg.charts[1].chartId = 'other'; }),
    build(2, pkg => { pkg.charts[1].prototype.rulesetId = 'boxing_collider_vr_v1'; }), build(3, pkg => { pkg.conversionTrace.flow[0].converterProfile = profile; }),
    build(2, pkg => { pkg.source.converterProfile = { ...profile, profileId: 'other' }; })];
  assert.deepEqual(cases.map(pkg => carries(pkg, profile)), [true, true, true, false, false, false, false], 'fixture exercises both outcomes');
  for (const pkg of cases) {
    const summary = packageSummary(structuredClone(pkg));
    assert.equal(carries(summary, profile), carries(pkg, profile));
    assert.ok(!JSON.stringify(summary).includes('"beats"') && !JSON.stringify(summary).includes('"events"'), 'summary omits chart beats and trace events');
    assert.deepEqual({ packageId: summary.packageId, songName: summary.songName, song: summary.song, source: summary.source },
      { packageId: pkg.packageId, songName: pkg.songName, song: pkg.song, source: pkg.source });
  }
});

for (const defect of ['invalid chart', 'stale ordinary hash', 'changed ordinary package', 'wrong ordinary identity', 'duplicate ordinary package', 'stale selected binding']) test(`memory client actual worker rejects ${defect} without mutating caller`, async t => {
  const { bundle, song } = defect === 'stale selected binding' ? await annotatedFixture(3) : await fixture();
  if (defect === 'invalid chart') bundle.packages[1].package.packageId = '';
  if (defect === 'stale ordinary hash') bundle.packages[1].packageHash = `sha256:${'0'.repeat(64)}`;
  if (defect === 'changed ordinary package') bundle.packages[1].package.songName += 'tampered';
  if (defect === 'wrong ordinary identity') bundle.packages[1].packageId += '-wrong';
  if (defect === 'duplicate ordinary package') bundle.packages.push(structuredClone(bundle.packages[0]));
  if (defect === 'stale selected binding') bundle.musicalVariants.chartBindings[1].packageHash = `sha256:${'0'.repeat(64)}`;
  const before = structuredClone(bundle), audio = song.slice(), worker = nativeMemoryWorker(t);
  await assert.rejects(prepareConvertedSong(JSON.stringify(bundle), song, source, { workerFactory: () => worker }), defect === 'invalid chart' ? /invalid|validation/i : /binding|hash/i);
  assert.deepEqual(bundle, before); assert.deepEqual(song, audio);
  assert.equal(worker.terminateCount, 1); assert.equal(worker.responses[0].ok, false);
});

for (const input of [null, '', {}]) test(`memory transport requires response text before any worker (${JSON.stringify(input)})`, async () => {
  const { song } = await fixture(); let workers = 0;
  // Root keeps the own-data musicalVariants guard before serializing object callers.
  await assert.rejects(prepareConvertedSong(input, song, source, { workerFactory: () => { workers++; return controlledMemoryWorker(); } }), /Encoded converted chart bundle required/);
  assert.equal(workers, 0);
});

function controlledMemoryWorker(dispatch = () => {}) {
  return { onmessage: null, onerror: null, onmessageerror: null, terminateCount: 0, messages: [],
    postMessage(message, transfer) { this.messages.push({ message, transfer }); dispatch(this); },
    terminate() { this.terminateCount++; } };
}

test('memory client pre-abort never creates worker; pending cancellation terminates and ignores late messages', async () => {
  const { bundle, song } = await fixture(), audio = song.slice(), pre = new AbortController();
  const reason = new DOMException('native preparation cancelled', 'AbortError'); pre.abort(reason);
  await assert.rejects(prepareConvertedSong(JSON.stringify(bundle), song, source, { signal: pre.signal, workerFactory: () => assert.fail('no worker after pre-abort') }), error => error === reason);
  const controller = new AbortController(), worker = controlledMemoryWorker();
  const pending = prepareConvertedSong(JSON.stringify(bundle), song, source, { signal: controller.signal, workerFactory: () => worker });
  controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  assert.equal(worker.terminateCount, 1); assert.deepEqual(song, audio);
  worker.onmessage?.({ data: { ok: false, error: { message: 'late worker failure' } } });
  assert.equal(worker.terminateCount, 1);
});

for (const failure of ['reply', 'onerror', 'onmessageerror', 'postMessage']) test(`memory client ${failure} failure rejects and terminates without detaching caller`, async () => {
  const { bundle, song } = await fixture(), audio = song.slice();
  const worker = controlledMemoryWorker(instance => {
    if (failure === 'postMessage') throw new Error('synthetic dispatch failure');
    queueMicrotask(() => {
      if (failure === 'reply') instance.onmessage({ data: { ok: false, error: { message: 'synthetic validation failure', code: 'memory_test', stage: 'prepare-memory' } } });
      else instance[failure]({ message: 'synthetic transport failure', preventDefault() {} });
    });
  });
  await assert.rejects(prepareConvertedSong(JSON.stringify(bundle), song, source, { workerFactory: () => worker }), error => {
    assert.ok(error instanceof Error); assert.ok(error.message.length > 0);
    if (failure === 'reply') { assert.equal(error.code, 'memory_test'); assert.equal(error.stage, 'prepare-memory'); }
    return true;
  });
  assert.equal(worker.terminateCount, 1); assert.deepEqual(song, audio);
});

test('memory client cancellation rejects and terminates while its native checkpoint remains unresolved', { timeout: 1000 }, async () => {
  const { bundle, song } = await fixture(), audio = song.slice(), controller = new AbortController();
  const reason = new DOMException('cancel while checkpoint is pending', 'AbortError');
  let release, entered;
  const checkpoint = new Promise(resolve => { release = resolve; });
  const checkpointEntered = new Promise(resolve => { entered = resolve; });
  const worker = controlledMemoryWorker(instance => queueMicrotask(() => instance.onmessage({ data: { ok: true, family: {} } })));
  const pending = prepareConvertedSong(JSON.stringify(bundle), song, source, { signal: controller.signal, workerFactory: () => worker,
    checkpoint: () => { entered(); return checkpoint; }
  });
  const outcome = pending.then(() => ({ resolved: true }), error => ({ error }));
  try {
    await checkpointEntered;
    controller.abort(reason);
    const settled = await Promise.race([outcome, new Promise(resolve => setImmediate(() => resolve({ stillPending: true })))]);
    assert.equal(settled.error, reason, 'cancellation settles before any checkpoint release, with the exact reason');
    assert.equal(worker.terminateCount, 1, 'worker terminates without waiting for checkpoint');
    assert.deepEqual(song, audio);
  } finally {
    release(); // A broken implementation fails promptly, rather than leaving a hanging test.
    await outcome;
  }
});

for (const checkpointFailure of ['abort', 'throw']) test(`memory client honors ${checkpointFailure} after actual worker response at checkpoint`, async t => {
  const { bundle, song } = await fixture(), audio = song.slice(), worker = nativeMemoryWorker(t), controller = new AbortController();
  const reason = checkpointFailure === 'abort' ? new DOMException('late native deadline', 'AbortError') : new Error('checkpoint failure');
  await assert.rejects(prepareConvertedSong(JSON.stringify(bundle), song, source, { signal: controller.signal, workerFactory: () => worker,
    checkpoint: async () => { if (checkpointFailure === 'abort') controller.abort(reason); else throw reason; }
  }), error => error === reason);
  assert.equal(worker.responses[0].ok, true, 'late checkpoint cannot publish an already prepared family');
  assert.equal(worker.terminateCount, 1); assert.deepEqual(song, audio);
});

test("client preserves persistence failure message and code without mislabeling it as export", async () => {
  const { bundle, song } = await fixture();
  const store = { async putCollection() { throw Object.assign(new Error("synthetic quota failure"), { code: "quota_test" }); } };
  const worker = fakeWorker(store);
  let refreshes = 0;
  await assert.rejects(importConvertedSong({ async refreshLibrary() { refreshes += 1; } }, bundle, song, source, { workerFactory: () => worker }), (error) => {
    assert.ok(error instanceof Error);
    assert.equal(error.message, "synthetic quota failure");
    assert.equal(error.code, "quota_test");
    assert.equal(error.stage, undefined);
    return true;
  });
  assert.equal(refreshes, 0);
  assert.equal(worker.terminateCount, 1);
});
