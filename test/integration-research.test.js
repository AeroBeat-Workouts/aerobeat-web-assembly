// @ts-check
// Integration build research entry (src/integration/research.js, `?research=1`): the Library item,
// the selection hook, and the research chart bundle (design/integration-research/).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { exportConvertedPackages } from "@aerobeat/web-content-authoring";
import { RESEARCH_ID, buildResearchPackages, installResearch, withResearchItem } from "../src/integration/research.js";

const bundleUrl = new URL("../design/integration-research/b2b-shadowboxr.json", import.meta.url);
const bundle = JSON.parse(readFileSync(bundleUrl, "utf8"));
/** The original BeatSaver 32ca9 song.egg, when this machine has a research copy (never in the repo). */
const localSong = new URL("../../.research/sbx/map/song.egg", import.meta.url);

/** A minimal Ogg Vorbis header, enough for exportConvertedPackages (it does not check the hash). */
const fakeOgg = () => { const b = new Uint8Array(128); b.set([0x4f, 0x67, 0x67, 0x53]); b.set(new TextEncoder().encode("vorbis"), 30); return b; };

test("the bundle is a converted-charts bundle: BeatSaver 32ca9 song.egg by SHA-256, no edits, no audio inside", () => {
  assert.equal(bundle.schema, "aerobeat/generated-converted-charts");
  assert.equal(bundle.version, 1);
  const m = bundle.audioManifest;
  assert.deepEqual({ provider: m.source.provider, mapId: m.source.mapId, entry: m.source.entry }, { provider: "beatsaver", mapId: "32ca9", entry: "song.egg" });
  assert.equal(m.verify.kind, "sha256");
  assert.match(m.verify.sha256, /^[0-9a-f]{64}$/u);
  assert.deepEqual(m.edits, { leadSeconds: 0, gainDb: 0 });
  assert.equal(bundle.packages.length, 1);
  assert.equal(bundle.packages[0].package.song.audio, undefined);
  assert.match(bundle.packages[0].package.songName, /research/iu);
});

test("bundle -> AEROPKG1: valid package, both Boxing charts keep the 602 events at their times", async () => {
  const [exported] = await exportConvertedPackages({ bundle, song: fakeOgg() });
  assert.match(exported.packageHash, /^sha256:[0-9a-f]{64}$/u);
  const charts = bundle.packages[0].package.charts.filter((/** @type {{mode: string}} */ c) => c.mode === "boxing");
  assert.equal(charts.length, 2);
  for (const c of charts) assert.equal(c.beats.length, 602);
  assert.deepEqual(charts[0].beats.map((/** @type {{start: number}} */ b) => b.start), charts[1].beats.map((/** @type {{start: number}} */ b) => b.start));
});

test("audio that is not the original song.egg is refused", async () => {
  await assert.rejects(buildResearchPackages(bundle, { acquireBeatSaverAudio: async () => fakeOgg(), importPackages: null }), /does not match/u);
});

test("the original song.egg rebuilds the package", { skip: !existsSync(localSong) && "no local research copy of song.egg" }, async () => {
  /** @type {string[]} */
  const asked = [];
  const built = await buildResearchPackages(bundle, { acquireBeatSaverAudio: async (mapId, entry) => { asked.push(`${mapId}/${entry}`); return new Uint8Array(readFileSync(localSong)); }, importPackages: null });
  assert.deepEqual(asked, ["32ca9/song.egg"]);
  assert.equal(built.packages.length, 1);
  assert.equal(built.songName, "Back 2 Back (ShadowBoxr research)");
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
