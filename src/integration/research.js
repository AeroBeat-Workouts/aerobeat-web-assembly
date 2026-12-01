// @ts-check
// Research entry (integration build, `?research=1` only; app.js loads this module behind that flag).
//
// The Library gets one item, "Research: Back 2 Back (ShadowBoxr)". Selecting it goes through the
// page's normal downloaded-song path (app.js playDownloaded → game.requestLibrarySelection, flat or
// hosted VR). For the research id only, that request first:
//   1. loads the research chart bundle (design/integration-research/, `aerobeat/generated-converted-charts`,
//      the shape the bsgen service delivers; charts only, no audio),
//   2. downloads the original BeatSaver 32ca9 archive in the browser (the game's vendor layer, as
//      api-content.js does) and takes the manifest's song file,
//   3. verifies its SHA-256 against the bundle's audioManifest,
//   4. rebuilds AEROPKG1 packages (api-content.js buildSongPackages: renderGeneratedSong + exportConvertedPackages),
//   5. imports them into the library (library-import.js), then selects the real song and Boxing.
//
// Removal: delete this file, its hook line in app.js, design/integration-research/ and its test.
import { buildSongPackages } from "./api-content.js";
import { libraryImporter } from "./library-import.js";

/** Library item id: stands in for the real collection until the song is imported. */
export const RESEARCH_ID = "research:b2b-shadowboxr";
export const RESEARCH_ITEM = Object.freeze({ title: "Research: Back 2 Back (ShadowBoxr)", sub: "BeatSaver 32ca9 · Boxing", collectionId: RESEARCH_ID, packageId: RESEARCH_ID });
/** Vite emits the bundle into the build output (new URL + import.meta.url); fetched only when selected. */
export const BUNDLE_URL = new URL("../../design/integration-research/b2b-shadowboxr.json", import.meta.url).href;
const BOXING = "boxing_collider_v1";

/** @typedef {import("./api-content.js").SongPorts} SongPorts */
/** @typedef {{title: string, lines?: string[], items: Record<string, unknown>[], more?: boolean}} PlaceSpec */

/**
 * The Library place with the research item first (the menu shows at most four items; the
 * "Empty" placeholder is replaced).
 * @param {PlaceSpec} spec @returns {PlaceSpec}
 */
export function withResearchItem(spec) {
  const songs = (spec.items ?? []).filter((item) => item.collectionId && item.collectionId !== RESEARCH_ID);
  return { ...spec, items: [{ ...RESEARCH_ITEM }, ...songs].slice(0, 4) };
}

/**
 * Packages for the research bundle, built by the API song path with the bundle in place of
 * GET /v1/maps/:provider/:mapId/package.
 * @param {Record<string, unknown>} bundle @param {SongPorts} ports
 */
export async function buildResearchPackages(bundle, ports) {
  const manifest = /** @type {{source?: {provider?: string, mapId?: string}}} */ (bundle.audioManifest ?? {});
  const song = { provider: String(manifest.source?.provider ?? ""), mapId: String(manifest.source?.mapId ?? "") };
  if (song.provider !== "beatsaver" || !song.mapId) throw new Error("research bundle has no BeatSaver audio source");
  const local = /** @type {import("./api-content.js").ApiClient} */ (/** @type {unknown} */ ({ signedIn: false, getJson: async () => ({ status: 200, body: bundle }), getBytes: async () => ({ status: 404, bytes: null }), postJson: async () => 404 }));
  const built = await buildSongPackages(local, song, ports);
  if (!built.ok) throw new Error(`research charts unavailable (${built.reason})`);
  return { ...built, song };
}

/**
 * Installs the research entry on one menu (app.js calls this for every menu it builds; a theme
 * switch builds a new one). The game's library request is wrapped once.
 * @param {Record<string, any>} menu @param {HTMLElement & Record<string, any>} game @param {(text: string, ms?: number) => void} say
 * @param {{fetch?: typeof fetch, bundleUrl?: string}} [options]
 */
export function installResearch(menu, game, say, { fetch: fetchImpl = globalThis.fetch.bind(globalThis), bundleUrl = BUNDLE_URL } = {}) {
  const setPlace = menu.setPlace;
  menu.setPlace = (/** @type {string} */ id, /** @type {PlaceSpec} */ spec) => setPlace(id, id === "library" ? withResearchItem(spec) : spec);
  if (game.researchEntry) return;
  /** @type {Promise<{collectionId: string, packageId: string}> | null} */
  let imported = null;
  const importSong = async () => {
    say("Research: loading charts…", 0);
    const response = await fetchImpl(bundleUrl);
    if (!response.ok) throw new Error(`research bundle HTTP ${response.status}`);
    const bundle = /** @type {Record<string, unknown>} */ (await response.json());
    say("Research: downloading BeatSaver 32ca9…", 0);
    const built = await buildResearchPackages(bundle, { acquireBeatSaverAudio: (mapId, entry) => beatSaverAudio(game, mapId, entry), importPackages: null });
    say("Research: importing…", 0);
    const selection = await libraryImporter(game)(built.packages, { sourceProvider: "research", sourceId: `${built.song.provider}-${built.song.mapId}`, songName: built.songName });
    say("");
    return selection;
  };
  const request = game.requestLibrarySelection.bind(game);
  game.requestLibrarySelection = async (/** @type {string} */ collectionId, /** @type {string} */ packageId) => {
    if (collectionId !== RESEARCH_ID) return request(collectionId, packageId);
    imported ??= importSong().catch((error) => { imported = null; say(""); throw error; });
    const selection = await imported;
    const result = await request(selection.collectionId, selection.packageId);
    await game.selectGameplayAxes(BOXING);
    return result;
  };
  game.researchEntry = { id: RESEARCH_ID, get imported() { return imported; } };
}

/**
 * The song file from the BeatSaver archive through the game's vendor layer (download, map-hash
 * check); same steps as api-content.js acquireBeatSaverAudio.
 * @param {HTMLElement & Record<string, any>} game @param {string} mapId @param {string | null} entry
 * @returns {Promise<Uint8Array>}
 */
async function beatSaverAudio(game, mapId, entry) {
  const vendor = game.graph?.vendor; if (!vendor) throw new Error("game is not connected");
  const acquired = await vendor.acquireVersion(await vendor.getMapById(mapId), undefined);
  const source = acquired.source;
  const wanted = (entry ?? source.manifest.audioPath).toLowerCase();
  const path = source.listEntryPaths().find((/** @type {string} */ p) => p.toLowerCase() === wanted || p.toLowerCase().endsWith(`/${wanted}`)) ?? source.manifest.audioPath;
  return source.readEntry(path);
}
