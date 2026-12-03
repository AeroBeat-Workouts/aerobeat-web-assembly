// @ts-check
import { canonicalJson, parseBeatMapDifficulty, prefixedSha256, prepareSourceMaterial, renderGeneratedSong } from "@aerobeat/web-content-authoring";
import { computeBeatSaverMapHash, rebuildSourceFromEntries } from "@aerobeat/web-vendor-beatsaver";
import { fixture } from "./fixture.js";

const api = "https://api.aerobeat-workouts.com";
const rawFiles = ["Info.dat", "EasyStandard.dat", "NormalStandard.dat", "HardStandard.dat", "ExpertStandard.dat", "ExpertPlusStandard.dat"];
/** @type {Promise<Awaited<ReturnType<typeof cachedInput>>>|null} */
let cached = null;
/** @type {Promise<Awaited<ReturnType<typeof import("./vorbis-encoder.js").loadVorbisEncoder>>>|null} */
let encoder = null;

/** @param {import("../../../src/index.js").AeroGame} game */
async function cachedInput(game) {
  // The normal public cache route, never a pick, generation or auth bypass.
  const response = await fetch(`${api}/v1/maps/beatsaver/${fixture.mapId}/package`, { credentials: "omit" });
  if (!response.ok) throw new Error(`Cached bsgen unavailable (HTTP ${response.status}); no original-note fallback was used`);
  const bundle = await response.json();
  const expert = bundle.packages?.filter((entry) => entry.difficulty === fixture.difficulty);
  if (expert?.length !== 1) throw new Error("Cached bsgen must contain exactly one Expert input");
  const audioSource = bundle.audioManifest?.source;
  if (audioSource?.provider !== "beatsaver" || String(audioSource.mapId).toLowerCase() !== fixture.mapId || audioSource.serverDelivered === true) throw new Error("Unexpected cached audio source");
  const map = await game.graph.vendor.getMapById(fixture.mapId);
  const original = await game.graph.vendor.acquireVersion(map, fixture.version);
  if (original.sourceHash !== fixture.version) throw new Error("Original audio did not match the pinned BeatSaver version");
  const wanted = (audioSource.entry ?? original.source.manifest.audioPath).toLowerCase();
  const path = original.source.listEntryPaths().find((entry) => entry.toLowerCase() === wanted || entry.toLowerCase().endsWith(`/${wanted}`));
  if (!path) throw new Error("The declared original audio entry is absent");
  const { song } = await renderGeneratedSong({ bundle, audio: original.source.readEntry(path), decode: decodeAudio,
    async encodeVorbis(pcm, options) { encoder ??= import("./vorbis-encoder.js").then((module) => module.loadVorbisEncoder()); return (await encoder)(pcm, options); } });
  // These are the actual existing generation's raw charts, exported by its owner.
  // Rebuild through the existing vendor cache boundary, which allows an absent cover.
  const entries = await Promise.all(rawFiles.map(async (path) => {
    const response = await fetch(new URL(`./input/bsgen-304ea/${path}`, document.baseURI));
    if (!response.ok) throw new Error(`Cached raw input unavailable: ${path}`);
    return { path, bytes: new Uint8Array(await response.arrayBuffer()) };
  }));
  const source = await rebuildSourceFromEntries([...entries, { path: bundle.songFilename, bytes: song }]);
  const material = await prepareSourceMaterial(source, { difficulty: fixture.difficulty });
  const manifest = material.requestManifest;
  const summary = parseBeatMapDifficulty(material.difficultyBytes, manifest.selectedDifficulty.beatMapFormat);
  const expected = expert[0].package.source;
  if (manifest.infoHash !== expected.sourceInfoHash || manifest.selectedDifficulty.contentHash !== expected.sourceDifficultyHash || await prefixedSha256(canonicalJson(summary)) !== expected.sourceHash) throw new Error("Raw Expert input is not the identical cached bsgen generation; refusing a mixed comparison");
  return { acquired: { source, sourceHash: await computeBeatSaverMapHash(source), map: { mapId: `bsgen-cache-${fixture.mapId}` } }, sourceHash: expected.sourceHash };
}
/** @param {Uint8Array} bytes */
async function decodeAudio(bytes) {
  const context = new OfflineAudioContext(2, 1, 44100);
  const buffer = await context.decodeAudioData(bytes.slice().buffer);
  return { sampleRate: buffer.sampleRate, channels: Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index)) };
}

/** @param {import("../../../src/index.js").AeroGame} game @param {{id:string,title:string,source:string,familyPolicy:string}} choice */
export async function prepareComparisonChoice(game, choice) {
  let imported, description;
  if (choice.source === "original") {
    imported = await game.importBeatSaverById(fixture.mapId, fixture.version, { reviewBoxingDirectionFamilies: true });
    description = `Original BeatSaver ${fixture.mapId}/${fixture.version}, Standard Expert. Reconstructed directions: up → uppercut; horizontal → hook; other punches → straight. Existing diagonal guard precedence, spacing, recovery and obstacle-feasibility limits remain. Unknown ShadowBoxr uppercut/row/sequence exceptions are not guessed.`;
  } else {
    cached ??= cachedInput(game).catch((error) => { cached = null; throw error; });
    const input = await cached;
    imported = await game.enqueueImportIntent("boxing-comparison-import", (owner) => game.convertAcquired(input.acquired, {
      sourceProvider: "local", sourceId: `bsgen-cache-${fixture.mapId}`,
      ...(choice.familyPolicy === "direction" ? { reviewBoxingDirectionFamilies: true } : {})
    }, owner));
    description = `Cached bsgen ${fixture.mapId}, Expert (5★). ${choice.familyPolicy === "direction" ? "Reconstructed direction" : "Current row"} families, converted through the same normal importer from one shared raw input/audio: ${input.sourceHash}. Source obstacles and all existing feasibility/timing/recovery limits remain; gameplay walls are off.`;
  }
  if (!imported) throw new Error("Import was superseded");
  const collection = game.libraryView.collections.find((entry) => entry.collectionId === imported.collection.collectionId);
  const expert = collection?.difficulties.find((entry) => entry.difficultyId.toLowerCase() === "expert" || entry.label === fixture.difficulty);
  if (!collection || !expert) throw new Error("Standard Expert chart unavailable");
  return { selection: { collectionId: collection.collectionId, packageId: expert.packageId }, description };
}
