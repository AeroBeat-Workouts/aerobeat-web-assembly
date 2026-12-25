// @ts-check
// Menu catalog for the integration build: which playlists the menu offers, resolved live from
// BeatSaver (names, owners, covers, map ids). This replaces the design/hand-ui prototype data.
//
// The list itself is a small curated set (the playlist of the day plus three recommendations).
// A BeatSaver playlist is fetched by id; an AeroBeat-authored playlist is a list of BeatSaver
// map ids fetched in one call. Later the list comes from the AeroBeat backend.

import { BeatSaverTransport } from "@aerobeat/web-vendor-beatsaver";

const API = "https://api.beatsaver.com/";

/**
 * @typedef {{kind: "beatsaver", id: string} | {kind: "authored", id: string, name: string, owner: string, maps: readonly string[]}} CatalogEntry
 */

/** The playlist of the day first, then the three recommendations. @type {readonly CatalogEntry[]} */
export const menuCatalog = Object.freeze([
  { kind: "beatsaver", id: "1262082" },
  { kind: "beatsaver", id: "1301784" },
  { kind: "authored", id: "aerobeat-mega-man", name: "Mega Man", owner: "AeroBeat",
    maps: ["22111", "3e175", "24115", "21100", "3c775", "25850", "3e220", "42350", "24110", "33222"] },
  { kind: "authored", id: "aerobeat-game-grumps", name: "Game Grumps", owner: "AeroBeat",
    maps: ["1d93b", "54510", "3d44b", "40f7f", "49abd"] }
]);

/**
 * One map as the menu and the game use it.
 * @typedef {{id: string, name: string, songName: string, description?: string, artist: string, mapper: string, cover: string | null, coverVariants?: import('./cover-variants.js').CoverVariants, versionHash?: string, previewUrl?: string, seconds?: number}} CatalogMap
 * @typedef {{id: string, name: string, owner: string, source: string, date?: string, description?: string, cover: string | null, coverVariants?: import('./cover-variants.js').CoverVariants, maps: CatalogMap[]}} CatalogPlaylist
 */

/** BeatSaver JSON, read defensively. @typedef {Record<string, unknown>} Json */
/** @param {unknown} v @returns {Json} */
const obj = (v) => (v && typeof v === "object" ? /** @type {Json} */ (v) : {});

/** @param {unknown} value BeatSaver map JSON @returns {CatalogMap | null} */
function toMap(value) {
  if (!value || typeof value !== "object") return null;
  const m = /** @type {{id?: unknown, name?: unknown, description?: unknown, metadata?: {songName?: unknown, songAuthorName?: unknown, levelAuthorName?: unknown, duration?: unknown}, versions?: {state?: unknown, hash?: unknown, previewURL?: unknown, coverURL?: unknown}[]}} */ (value);
  if (!m || typeof m.id !== "string") return null;
  const version = Array.isArray(m.versions) ? m.versions.find((v) => v.state === "Published") ?? m.versions[0] : null;
  return {
    id: m.id, name: String(m.name ?? m.id), songName: String(m.metadata?.songName ?? m.name ?? m.id),
    artist: String(m.metadata?.songAuthorName ?? ""), mapper: String(m.metadata?.levelAuthorName ?? ""),
    ...(typeof m.description === 'string' && m.description.trim() && { description: m.description.trim() }),
    cover: typeof version?.coverURL === "string" ? version.coverURL : null,
    ...(version?.state === "Published" && typeof version.hash === "string" && typeof version.previewURL === "string"
      ? { versionHash: version.hash, previewUrl: version.previewURL } : {}),
    ...(typeof m.metadata?.duration === "number" ? { seconds: m.metadata.duration } : {})
  };
}

/** @param {string} path @param {typeof fetch} fetchImpl @param {AbortSignal} [signal] @returns {Promise<Json>} */
async function getJson(path, fetchImpl, signal) {
  // The transport calls its fetch as a method; an unbound window.fetch rejects that receiver.
  const transport = new BeatSaverTransport({ fetch: (input, init) => fetchImpl(input, init), retryBaseMs: 2000 });
  return obj(await transport.getJson(new URL(path, API), { signal }));
}

/**
 * Resolves one catalog entry.
 * @param {CatalogEntry} entry @param {typeof fetch} fetchImpl @param {AbortSignal} [signal]
 * @returns {Promise<CatalogPlaylist>}
 */
export async function resolveCatalogEntry(entry, fetchImpl = fetch, signal) {
  if (entry.kind === "beatsaver") {
    const data = await getJson(`playlists/id/${encodeURIComponent(entry.id)}/0`, fetchImpl, signal);
    const list = Array.isArray(data.maps) ? data.maps : [];
    const maps = list.map((x) => toMap(obj(x).map)).filter(Boolean);
    const playlist = obj(data.playlist);
    // BeatSaver's playlist images carry no CORS header, so WebGL cannot use them: the menu shows
    // the first four member covers instead (map covers do allow cross-origin use).
    return { id: entry.id, name: String(playlist.name ?? entry.id), owner: String(obj(playlist.owner).name ?? ""), source: "beatsaver",
      cover: null, maps: /** @type {CatalogMap[]} */ (maps) };
  }
  const data = await getJson(`maps/ids/${entry.maps.map(encodeURIComponent).join(",")}`, fetchImpl, signal);
  const maps = entry.maps.map((id) => toMap(data[id])).filter(Boolean);
  return { id: entry.id, name: entry.name, owner: entry.owner, source: "aerobeat-authored", cover: null, maps: /** @type {CatalogMap[]} */ (maps) };
}

/**
 * Resolves the whole catalog into the menu's content shape ({ playlistOfTheDay, recommended[3] }).
 * A playlist that cannot be resolved, or resolves empty, fails the whole load: the host shows the
 * error rather than a half-empty menu.
 * @param {{fetch?: typeof fetch, signal?: AbortSignal, catalog?: readonly CatalogEntry[]}} [options]
 */
export async function loadMenuContent({ fetch: fetchImpl = globalThis.fetch.bind(globalThis), signal, catalog = menuCatalog } = {}) {
  const lists = await Promise.all(catalog.map((entry) => resolveCatalogEntry(entry, fetchImpl, signal)));
  const empty = lists.find((p) => p.maps.length === 0);
  if (empty) throw new Error(`Playlist "${empty.name}" has no playable maps`);
  return { playlistOfTheDay: lists[0], recommended: lists.slice(1, 4) };
}
