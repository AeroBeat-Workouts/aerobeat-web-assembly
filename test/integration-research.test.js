// @ts-check
// Integration build research entry (src/integration/research.js, `?research=1`): the Library item,
// the selection hook, and the research chart bundle (design/integration-research/).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { canonicalJson, exportConvertedPackages, inspectAuthoredPackageExport, validateAuthoredPackage } from "@aerobeat/web-content-authoring";
import { RESEARCH_ID, buildResearchPackages, installResearch, withResearchItem } from "../src/integration/research.js";

const bundleUrl = new URL("../design/integration-research/b2b-shadowboxr.json", import.meta.url);
const bundle = JSON.parse(readFileSync(bundleUrl, "utf8"));
const timing = JSON.parse(readFileSync(new URL("./fixtures/b2b-shadowboxr-timing.json", import.meta.url), "utf8"));
const shiftSeconds = 0.2625;
const sha256 = (/** @type {string | Uint8Array} */ value) => createHash("sha256").update(value).digest("hex");
const close = (/** @type {number} */ actual, /** @type {number} */ expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

/** Check all original event times and relative intervals, not just agreement between two charts.
 * @param {Record<string, any>} pkg
 */
function assertCalibratedTiming(pkg) {
  assert.equal(timing.events.length, 602);
  const charts = pkg.charts.filter((/** @type {{mode: string}} */ c) => c.mode === "boxing");
  assert.equal(charts.length, 2);
  for (const chart of charts) {
    const trace = pkg.conversionTrace.boxing.find((/** @type {{chartId: string}} */ t) => t.chartId === chart.chartId);
    assert.equal(chart.beats.length, 602);
    assert.equal(trace.events.length, 602);
    assert.equal(trace.contentHash, chart.prototype.contentHash);
    for (let i = 0; i < timing.events.length; i++) {
      const [id, raw] = timing.events[i];
      assert.equal(chart.beats[i].eventId, id);
      assert.equal(trace.events[i].eventId, id);
      close(chart.beats[i].start, raw + shiftSeconds);
      close(trace.events[i].start, raw + shiftSeconds);
      for (let j = 0; j < i; j++) {
        close(chart.beats[i].start - chart.beats[j].start, raw - timing.events[j][1]);
        close(trace.events[i].start - trace.events[j].start, raw - timing.events[j][1]);
      }
    }
    // These independently matched source notes distinguish zero, one and two applications.
    assert.equal(timing.events[0][2], 5);
    assert.equal(timing.events.at(-1)[2], 412.5);
    close(chart.beats[0].start, 2.0015); // source 2.000s, residual +1.5ms
    close(chart.beats.at(-1).start, 164.9965); // source 165.000s, residual -3.5ms
    const residuals = timing.events.flatMap((/** @type {[string, number, number | null]} */ row, /** @type {number} */ i) => row[2] === null ? [] : [chart.beats[i].start - row[2] * 60 / timing.source.bpm]).sort((/** @type {number} */ a, /** @type {number} */ b) => a - b);
    assert.equal(residuals.length, 584);
    assert.ok(Math.abs(residuals[Math.floor(residuals.length / 2)]) < 0.002, "source residual median must stay near zero, not another +0.2625s");
    const absolute = residuals.map(Math.abs).sort((/** @type {number} */ a, /** @type {number} */ b) => a - b);
    assert.ok(absolute[Math.floor(absolute.length * 0.95)] < 0.08, "retain fitted timing residuals; do not snap notes to the grid");
  }
  // Nothing besides Boxing starts and their content hashes may change: this also binds all
  // durations, tempo anchors, target geometry, IDs, raw source hashes and the Flow placeholder.
  const unchanged = structuredClone(pkg);
  delete unchanged.song.audio; // export attaches the verified, unedited song
  for (const chart of unchanged.charts.filter((/** @type {{mode: string}} */ c) => c.mode === "boxing")) {
    delete chart.prototype.contentHash;
    for (const event of chart.beats) delete event.start;
  }
  for (const trace of unchanged.conversionTrace.boxing) {
    delete trace.contentHash;
    for (const event of trace.events) delete event.start;
  }
  assert.equal(sha256(canonicalJson(unchanged)), timing.unchangedPackageFieldsSha256);
}

/** Inspect genuine framing/hash integrity, then decode the serialized package, not the input bundle.
 * @param {Uint8Array} bytes
 */
async function decodedPackage(bytes) {
  await inspectAuthoredPackageExport(bytes);
  const length = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(8, true);
  const metadata = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + length)));
  const validation = await validateAuthoredPackage(metadata.package);
  assert.equal(validation.valid, true, JSON.stringify(validation.issues));
  assert.equal(validation.packageHash, metadata.packageHash);
  assertCalibratedTiming(metadata.package);
  return { metadata, dataStart: 12 + length };
}
/** The original BeatSaver 32ca9 song.egg, when this machine has a research copy (never in the repo). */
const localSong = new URL("../../.research/sbx/map/song.egg", import.meta.url);

/** A minimal Ogg Vorbis header, enough for exportConvertedPackages (it does not check the hash). */
const fakeOgg = () => { const b = new Uint8Array(128); b.set([0x4f, 0x67, 0x67, 0x53]); b.set(new TextEncoder().encode("vorbis"), 30); return b; };

test("the bundle is a converted-charts bundle: BeatSaver 32ca9 song.egg by SHA-256, no edits, no audio inside", () => {
  assert.equal(bundle.schema, "aerobeat/generated-converted-charts");
  assert.equal(bundle.version, 1);
  const m = bundle.audioManifest;
  assert.deepEqual({ provider: m.source.provider, mapId: m.source.mapId, entry: m.source.entry }, { provider: "beatsaver", mapId: "32ca9", entry: "song.egg" });
  assert.equal(m.source.sourceVersionHash, "f7074c40d4835836e86bcbe800094cf30f8a8fa8");
  assert.equal(m.source.sourceDownloadUrl, `https://r2cdn.beatsaver.com/${m.source.sourceVersionHash}.zip`);
  assert.equal(m.source.archiveSha256, "f466faab2364eb9e439d7c8d673d6ac0743c91880a2061397b6b0d21d35f5322");
  assert.equal(m.verify.kind, "sha256");
  assert.match(m.verify.sha256, /^[0-9a-f]{64}$/u);
  assert.deepEqual(m.edits, { leadSeconds: 0, gainDb: 0 });
  assert.equal(bundle.packages.length, 1);
  assert.equal(bundle.packages[0].package.song.audio, undefined);
  assert.match(bundle.packages[0].package.songName, /research/iu);
});

test("research calibration applies +0.2625s once to all 602 Boxing events and trace records, preserving every interval", async () => {
  assert.deepEqual(bundle.audioManifest, timing.audioManifest);
  assert.equal(bundle.research.timingCalibration.measuredLagSeconds, timing.source.lagSeconds);
  assert.equal(bundle.research.timingCalibration.appliedShiftSeconds, shiftSeconds);
  assert.equal(bundle.research.timingCalibration.applications, 1);
  assertCalibratedTiming(bundle.packages[0].package);
  const validation = await validateAuthoredPackage(bundle.packages[0].package);
  assert.equal(validation.valid, true, JSON.stringify(validation.issues));
  assert.equal(validation.packageHash, bundle.packages[0].packageHash);
});

test("bundle -> decoded AEROPKG1 retains the calibrated times and valid hashes", async () => {
  const [exported] = await exportConvertedPackages({ bundle, song: fakeOgg() });
  const { metadata } = await decodedPackage(exported.bytes);
  assert.equal(metadata.packageHash, exported.packageHash);
});

/** Stub only archive transport and parsing. Keep the real audio hash and package checks.
 * @param {Uint8Array} audio @param {string[]} asked */
function offlineResearch(audio, asked) {
  const archive = new TextEncoder().encode("local research archive fixture");
  const fixture = structuredClone(bundle);
  const source = fixture.audioManifest.source;
  source.archiveSha256 = sha256(archive);
  const sourceVendor = /** @type {any} */ ({
    transport: { getBytes: async (/** @type {URL} */ url) => {
      assert.equal(url.href, timing.audioManifest.source.sourceDownloadUrl);
      return archive;
    } },
    importLocalArchive: async (/** @type {Uint8Array} */ bytes) => {
      assert.deepEqual(bytes, archive);
      return { sourceHash: source.sourceVersionHash, source: {
        manifest: { audioPath: "song.egg" },
        readEntry(/** @type {string} */ entry) { asked.push(`${source.mapId}/${entry}`); return audio; }
      } };
    }
  });
  return { fixture, sourceVendor };
}

test("audio that is not the original song.egg is refused", async t => {
  t.mock.method(globalThis, "fetch", async () => assert.fail("unexpected network request"));
  /** @type {string[]} */
  const asked = [];
  const { fixture, sourceVendor } = offlineResearch(fakeOgg(), asked);
  await assert.rejects(buildResearchPackages(fixture, { sourceVendor, importPackages: null }), /BeatSaver source audio SHA256 mismatch/u);
  assert.deepEqual(asked, ["32ca9/song.egg"]);
});

test("the original song.egg rebuilds the package", { skip: !existsSync(localSong) && "no local research copy of song.egg" }, async t => {
  t.mock.method(globalThis, "fetch", async () => assert.fail("unexpected network request"));
  /** @type {string[]} */
  const asked = [];
  const originalAudio = new Uint8Array(readFileSync(localSong));
  const { fixture, sourceVendor } = offlineResearch(originalAudio, asked);
  const built = await buildResearchPackages(fixture, {
    sourceVendor,
    importPackages: null,
    decode: async () => { throw new Error("unedited original audio must not be decoded"); },
    encodeVorbis: async () => { throw new Error("unedited original audio must not be re-encoded"); }
  });
  assert.deepEqual(asked, ["32ca9/song.egg"]);
  assert.equal(built.packages.length, 1);
  assert.equal(built.songName, "Back 2 Back (ShadowBoxr research)");
  const bytes = built.packages[0].bytes;
  const { metadata, dataStart } = await decodedPackage(bytes);
  assert.equal(metadata.assets.length, 1);
  const audio = metadata.assets[0];
  assert.equal(audio.path, "song.egg");
  assert.equal(audio.sha256, timing.audioManifest.verify.sha256);
  assert.deepEqual(bytes.subarray(dataStart + audio.offset, dataStart + audio.offset + audio.byteLength), originalAudio);
});

test("flag on: the Library place gets the research item first; other places and selections are unchanged", async () => {
  /** @type {[string, Record<string, any>][]} */
  const placed = [];
  const menu = { setPlace: async (/** @type {string} */ id, /** @type {Record<string, any>} */ spec) => { placed.push([id, spec]); } };
  /** @type {string[]} */
  const requested = [];
  const game = /** @type {HTMLElement & Record<string, any>} */ (/** @type {unknown} */ ({ requestLibrarySelection: async (/** @type {string} */ c) => { requested.push(c); return null; } }));
  installResearch(menu, game, () => {}, { fetch: async () => { throw new Error("no fetch at install"); } });
  await menu.setPlace("library", { title: "Library", items: [{ title: "Empty", sub: "Nothing downloaded" }] });
  await menu.setPlace("library", { title: "Library", items: [{ title: "Song", collectionId: "collection:a", packageId: "p" }] });
  await menu.setPlace("settings", { title: "Settings", items: [{ title: "Aqua" }] });
  assert.deepEqual(placed[0][1].items.map((/** @type {{title: string}} */ i) => i.title), ["Research: Back 2 Back (ShadowBoxr)"]);
  assert.deepEqual(placed[1][1].items.map((/** @type {{collectionId: string}} */ i) => i.collectionId), [RESEARCH_ID, "collection:a"]);
  assert.deepEqual(placed[2][1].items, [{ title: "Aqua" }]);
  await game.requestLibrarySelection("collection:a", "p");
  assert.deepEqual(requested, ["collection:a"]);
});

test("flag off: without installResearch the Library place has no research item", () => {
  assert.equal(withResearchItem({ title: "Library", items: [] }).items[0].collectionId, RESEARCH_ID);
  const app = readFileSync(new URL("../src/integration/app.js", import.meta.url), "utf8");
  const hooks = app.split("\n").filter((line) => line.includes("research"));
  assert.equal(hooks.length, 1);
  assert.match(hooks[0], /get\("research"\) === "1"\) \(await import\("\.\/research\.js"\)\)\.installResearch/u);
});
