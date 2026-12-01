// @ts-check
// API-backed playlists for the integration build (AeroBeat API, contract: aerobeat-docs
// docs/architecture/generated-chart-service-api.md at 6c6bd1f).
//
//   Content   The playlist of the day is the API daily (GET /v1/playlists/daily, no token for
//             guests). A reviewer can open any playlist by id (?playlist=<id>; with ?review=1 the
//             page waits for a token given through __integration.setApiToken). The three
//             recommendations stay the curated BeatSaver catalog. With no daily (404) or no API
//             (unreachable, CORS), the whole menu falls back to the BeatSaver catalog.
//   Songs     A song from an API playlist downloads its converted bundle (GET .../package), gets
//             its audio (BeatSaver archive through the game's vendor layer, or GET .../audio when
//             the service delivers it), and becomes AEROPKG1 packages (renderGeneratedSong +
//             exportConvertedPackages), imported into the game's library (library-import.js:
//             the game's `importAuthoredPackages` when it has one, else an interim adapter). When
//             the package is not available (403/404/410/422), a BeatSaver song falls back to the
//             game's own BeatSaver import.
//   Activity  Signed in only: playlist_play when a playlist starts, song_play when a song ends.
//             Fire-and-forget; guests send nothing.
//
// The token lives only in this module's memory: never persisted, never logged, never in a URL.
import { exportConvertedPackages, renderGeneratedSong } from "@aerobeat/web-content-authoring";
import { menuCatalog, resolveCatalogEntry } from "./catalog.js";
import { libraryImporter } from "./library-import.js";

/** @typedef {import("./catalog.js").CatalogMap} CatalogMap */
/** @typedef {import("./catalog.js").CatalogPlaylist} CatalogPlaylist */
/**
 * A song of an API playlist, as the menu and the run use it. `id` is the BeatSaver map id for
 * BeatSaver songs (so the BeatSaver fallback import works) and `provider:mapId` otherwise.
 * @typedef {CatalogMap & {provider: string, mapId: string, bpm: number | null, seconds: number | null}} ApiMap
 * @typedef {{playlistOfTheDay: CatalogPlaylist, recommended: CatalogPlaylist[], sources: {playlistOfTheDay: "api-daily" | "api-review" | "beatsaver", recommended: "beatsaver"}}} MenuContent
 * @typedef {{status: number, body: Record<string, unknown> | null}} ApiResponse
 */

export const API_BASE = "https://api.aerobeat-workouts.com";
/** Package answers that mean "not for you / not there": fall back, do not fail the run. */
export const PACKAGE_UNAVAILABLE = Object.freeze([403, 404, 410, 422]);

/** @param {unknown} v @returns {Record<string, unknown>} */
const obj = (v) => (v && typeof v === "object" ? /** @type {Record<string, unknown>} */ (v) : {});

/**
 * Small AeroBeat API client. The token is read through `getToken` on every call.
 * @param {{fetch?: typeof fetch, base?: string, getToken?: () => string | null}} [options]
 */
export function createApiClient({ fetch: fetchImpl = globalThis.fetch.bind(globalThis), base = API_BASE, getToken = () => null } = {}) {
  /** @param {boolean} auth */
  const headers = (auth) => { const token = auth ? getToken() : null; return token ? { authorization: `Bearer ${token}` } : {}; };
  return {
    get signedIn() { return Boolean(getToken()); },
    /** @param {string} path @param {{auth?: boolean}} [o] @returns {Promise<ApiResponse>} */
    async getJson(path, { auth = true } = {}) {
      const response = await fetchImpl(new URL(path, base), { headers: headers(auth), credentials: "omit", referrerPolicy: "no-referrer" });
      let body = null; try { body = obj(await response.json()); } catch { body = null; }
      return { status: response.status, body };
    },
    /** @param {string} path @returns {Promise<{status: number, bytes: Uint8Array | null}>} */
    async getBytes(path) {
      const response = await fetchImpl(new URL(path, base), { headers: headers(true), credentials: "omit", referrerPolicy: "no-referrer" });
      return { status: response.status, bytes: response.ok ? new Uint8Array(await response.arrayBuffer()) : null };
    },
    /** @param {string} path @param {Record<string, unknown>} body @returns {Promise<number>} */
    async postJson(path, body) {
      const response = await fetchImpl(new URL(path, base), { method: "POST", headers: { ...headers(true), "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit", referrerPolicy: "no-referrer" });
      return response.status;
    }
  };
}
/** @typedef {ReturnType<typeof createApiClient>} ApiClient */

/** @param {string} provider @param {string} mapId */
const songKey = (provider, mapId) => `${provider}:${provider === "beatsaver" ? mapId.toLowerCase() : mapId}`;

/**
 * An API playlist ({id, title, songs: [{provider, mapId, title, bpm, seconds}]}) as a menu playlist.
 * `beatsaverMaps` (by lower-case BeatSaver id) adds names, artists and covers for BeatSaver songs.
 * @param {Record<string, unknown>} playlist @param {Map<string, CatalogMap>} [beatsaverMaps]
 * @returns {CatalogPlaylist & {maps: ApiMap[], themeId: string | null}}
 */
export function toMenuPlaylist(playlist, beatsaverMaps = new Map()) {
  const songs = Array.isArray(playlist.songs) ? playlist.songs.map(obj) : [];
  /** @type {ApiMap[]} */
  const maps = [];
  for (const s of songs) {
    const provider = String(s.provider ?? ""), mapId = String(s.mapId ?? "");
    if (!provider || !mapId) continue;
    const bs = provider === "beatsaver" ? beatsaverMaps.get(mapId.toLowerCase()) : undefined;
    const title = String(s.title ?? bs?.songName ?? mapId);
    maps.push({
      id: provider === "beatsaver" ? mapId : `${provider}:${mapId}`, name: bs?.name ?? title, songName: bs?.songName ?? title,
      artist: bs?.artist ?? "", mapper: bs?.mapper ?? "", cover: bs?.cover ?? null,
      provider, mapId, bpm: typeof s.bpm === "number" ? s.bpm : null, seconds: typeof s.seconds === "number" ? s.seconds : null
    });
  }
  // themeId: the playlist's catalog theme (theme kit contract playlistThemeFieldName), when it names one.
  return { id: String(playlist.id ?? ""), name: String(playlist.title ?? playlist.id ?? "AeroBeat"), owner: "AeroBeat", source: "aerobeat-api", cover: null, maps, themeId: typeof playlist.themeId === "string" && playlist.themeId ? playlist.themeId : null };
}

/**
 * BeatSaver details (names, covers) for the BeatSaver songs of an API playlist, by lower-case id.
 * A BeatSaver failure only loses the covers.
 * @param {Record<string, unknown>} playlist @param {typeof fetch} fetchImpl @returns {Promise<Map<string, CatalogMap>>}
 */
async function beatsaverDetails(playlist, fetchImpl) {
  const ids = (Array.isArray(playlist.songs) ? playlist.songs.map(obj) : []).filter((s) => s.provider === "beatsaver" && typeof s.mapId === "string").map((s) => String(s.mapId));
  if (!ids.length) return new Map();
  try {
    const resolved = await resolveCatalogEntry({ kind: "authored", id: "api", name: "", owner: "", maps: ids }, fetchImpl);
    return new Map(resolved.maps.map((m) => [m.id.toLowerCase(), m]));
  } catch { return new Map(); }
}

/**
 * The playlist of the day from the API: `?playlist=<id>` (review) or the daily. Null when the API
 * has none for this athlete or cannot be reached; `note` says why when a review id failed.
 * @param {ApiClient} api @param {string | null} reviewId
 * @returns {Promise<{playlist: Record<string, unknown> | null, source: "api-daily" | "api-review", note: string}>}
 */
export async function fetchApiPlaylist(api, reviewId) {
  if (reviewId) {
    const path = `/v1/playlists/${encodeURIComponent(reviewId)}`;
    try {
      const one = await api.getJson(path);
      if (one.status === 200 && one.body) return { playlist: one.body, source: "api-review", note: "" };
      // Drafts: an admin token also sees unreleased playlists in the admin list.
      if (api.signedIn && one.status === 404) {
        const all = await api.getJson("/v1/admin/playlists");
        const found = Array.isArray(all.body?.playlists) ? all.body.playlists.map(obj).find((p) => p.id === reviewId) : undefined;
        if (found) return { playlist: found, source: "api-review", note: "" };
      }
      return { playlist: null, source: "api-review", note: `Playlist ${reviewId}: ${String(one.body?.message ?? `HTTP ${one.status}`)}` };
    } catch (error) { return { playlist: null, source: "api-review", note: `Playlist ${reviewId}: ${error instanceof Error ? error.message : String(error)}` }; }
  }
  try {
    const daily = await api.getJson("/v1/playlists/daily", { auth: false });
    return { playlist: daily.status === 200 && daily.body ? daily.body : null, source: "api-daily", note: "" };
  } catch { return { playlist: null, source: "api-daily", note: "" }; }
}

/**
 * Menu content: the API playlist of the day when there is one, the BeatSaver catalog otherwise.
 * The three recommendations are always the curated BeatSaver catalog.
 * @param {{api: ApiClient, fetch?: typeof fetch, reviewId?: string | null, catalog?: typeof menuCatalog, onNote?: (text: string) => void}} options
 * @returns {Promise<MenuContent>}
 */
export async function loadMenuContentFromApi({ api, fetch: fetchImpl = globalThis.fetch.bind(globalThis), reviewId = null, catalog = menuCatalog, onNote = () => {} }) {
  const recommendedLoad = Promise.all(catalog.slice(1, 4).map((entry) => resolveCatalogEntry(entry, fetchImpl)));
  recommendedLoad.catch(() => {});
  const fromApi = await fetchApiPlaylist(api, reviewId);
  if (fromApi.note) onNote(`${fromApi.note}. Showing the BeatSaver catalog.`);
  const apiPlaylist = fromApi.playlist ? toMenuPlaylist(fromApi.playlist, await beatsaverDetails(fromApi.playlist, fetchImpl)) : null;
  const usable = apiPlaylist && apiPlaylist.maps.length > 0 ? apiPlaylist : null;
  const [recommended, fallbackDaily] = await Promise.all([recommendedLoad, usable ? null : resolveCatalogEntry(catalog[0], fetchImpl)]);
  const playlistOfTheDay = usable ?? /** @type {CatalogPlaylist} */ (fallbackDaily);
  const empty = [playlistOfTheDay, ...recommended].find((p) => p.maps.length === 0);
  if (empty) throw new Error(`Playlist "${empty.name}" has no playable maps`);
  return { playlistOfTheDay, recommended, sources: { playlistOfTheDay: usable ? fromApi.source : "beatsaver", recommended: "beatsaver" } };
}

/**
 * Waits for a token (review mode) up to `ms`. Resolves early when `tokenReady` fires.
 * @param {Promise<unknown>} tokenReady @param {number} ms
 */
export function waitForToken(tokenReady, ms) {
  return Promise.race([tokenReady, new Promise((resolve) => setTimeout(resolve, ms))]);
}

// ---------------------------------------------------------------------------
// Songs
// ---------------------------------------------------------------------------

/**
 * @typedef {{difficulty: string, fileName: string, bytes: Uint8Array, packageHash: string}} ExportedPackage
 * @typedef {{sourceProvider: string, sourceId: string, songName: string}} ExportedSource
 * Library import (see library-import.js for the game method this stands in for).
 * @typedef {(packages: ExportedPackage[], source: ExportedSource) => Promise<{collectionId: string, packageId: string}>} ImportPackages
 * @typedef {(bytes: Uint8Array) => Promise<{sampleRate: number, channels: Float32Array[]}>} Decode
 * @typedef {(pcm: {sampleRate: number, channels: Float32Array[]}, o: {quality: number}) => Promise<Uint8Array>} EncodeVorbis
 * @typedef {{acquireBeatSaverAudio: (mapId: string, entry: string | null) => Promise<Uint8Array>, importPackages: ImportPackages | null, decode?: Decode, encodeVorbis?: EncodeVorbis}} SongPorts
 */

/**
 * Builds the AEROPKG1 packages for one API song, or says why it cannot.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports
 * @returns {Promise<{ok: true, packages: ExportedPackage[], songName: string} | {ok: false, status: number, reason: string}>}
 */
export async function buildSongPackages(api, song, ports) {
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  const pkg = await api.getJson(`${base}/package`);
  if (pkg.status !== 200 || !pkg.body) return { ok: false, status: pkg.status, reason: String(pkg.body?.code ?? `HTTP ${pkg.status}`) };
  const bundle = /** @type {Parameters<typeof exportConvertedPackages>[0]["bundle"]} */ (/** @type {unknown} */ (pkg.body));
  const source = obj(obj(bundle.audioManifest).source);
  /** @type {Uint8Array} */
  let audio;
  if (source.serverDelivered === true) {
    const delivered = await api.getBytes(`${base}/audio`);
    if (!delivered.bytes) return { ok: false, status: delivered.status, reason: "audio_unavailable" };
    audio = delivered.bytes;
  } else if (song.provider === "beatsaver") {
    audio = await ports.acquireBeatSaverAudio(song.mapId, typeof source.entry === "string" ? source.entry : null);
  } else return { ok: false, status: 422, reason: "audio_unavailable" };
  const { song: rendered } = await renderGeneratedSong({ bundle, audio, decode: ports.decode, encodeVorbis: ports.encodeVorbis });
  const packages = await exportConvertedPackages({ bundle, song: rendered });
  const first = obj(bundle.packages?.[0]?.package);
  return { ok: true, packages, songName: String(first.songName ?? obj(first.song).songName ?? "") };
}

/**
 * Prepares an API song for play. Returns the library selection when the game imported the
 * generated packages; null when the caller should use the BeatSaver import (BeatSaver songs whose
 * package is unavailable, or a game without importAuthoredPackages). Throws for a non-BeatSaver
 * song that cannot be prepared.
 * @param {ApiClient} api @param {ApiMap} map @param {SongPorts} ports @param {(text: string) => void} say
 * @returns {Promise<{collectionId: string, packageId: string} | null>}
 */
export async function prepareApiSong(api, map, ports, say) {
  const beatsaver = map.provider === "beatsaver";
  /** @param {string} why */
  const fallback = (why) => { if (!beatsaver) throw new Error(`${map.songName}: ${why}`); say(`${map.songName}: ${why}; using the BeatSaver import.`, 5000); return null; };
  if (!ports.importPackages && beatsaver) return fallback("this game cannot import API charts yet");
  let built;
  try { built = await buildSongPackages(api, map, ports); }
  catch (error) { return fallback(`API charts failed (${error instanceof Error ? error.message : String(error)})`); }
  if (!built.ok) return PACKAGE_UNAVAILABLE.includes(built.status) || beatsaver ? fallback(`API charts unavailable (${built.reason})`) : fallback(built.reason);
  if (!ports.importPackages) return fallback("this game cannot import API charts yet");
  return ports.importPackages(built.packages, { sourceProvider: map.provider, sourceId: map.mapId, songName: built.songName || map.songName });
}

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------

/** @param {CatalogPlaylist} playlist */
export const isApiPlaylist = (playlist) => playlist?.source === "aerobeat-api";

/**
 * POST /v1/activity bodies (contract: kind, song "provider:mapId", playlist, durationSec,
 * completed, input, score {points, combo}).
 * @param {{kind: "playlist_play", playlist: CatalogPlaylist} | {kind: "song_play", playlist: CatalogPlaylist, map: CatalogMap & {provider?: string, mapId?: string}, end: string, score: number, maxCombo: number, durationSec: number | null, xr: boolean}} event
 * @returns {Record<string, unknown> | null}
 */
export function activityBody(event) {
  if (event.kind === "playlist_play") return isApiPlaylist(event.playlist) ? { kind: "playlist_play", playlist: event.playlist.id } : null;
  const provider = event.map.provider ?? (event.map.id ? "beatsaver" : "");
  const mapId = event.map.mapId ?? event.map.id;
  if (!provider || !mapId) return null;
  return {
    kind: "song_play", song: songKey(provider, mapId), ...(isApiPlaylist(event.playlist) ? { playlist: event.playlist.id } : {}),
    completed: event.end === "completed", input: event.xr ? "vr" : "webcam",
    ...(event.durationSec !== null ? { durationSec: Math.max(0, Math.round(event.durationSec)) } : {}),
    score: { points: event.score, combo: event.maxCombo }
  };
}

/**
 * Sends one activity event when signed in. Never throws, never waits for the caller.
 * @param {ApiClient} api @param {Parameters<typeof activityBody>[0]} event
 */
export function recordActivity(api, event) {
  if (!api.signedIn) return;
  const body = activityBody(event);
  if (body) api.postJson("/v1/activity", body).catch(() => {});
}

// ---------------------------------------------------------------------------
// Browser wiring for the integration page
// ---------------------------------------------------------------------------

/**
 * The integration page's API content: token holder, content load, song preparation, activity.
 * @param {{game: HTMLElement & Record<string, any>, say: (text: string, ms?: number) => void, search?: string, fetch?: typeof fetch, reviewWaitMs?: number}} options
 */
export function createApiContent({ game, say, search = globalThis.location?.search ?? "", fetch: fetchImpl = globalThis.fetch.bind(globalThis), reviewWaitMs = 20000 }) {
  /** @type {string | null} */
  let token = null;
  /** @type {(value?: unknown) => void} */
  let tokenSet = () => {};
  const tokenReady = new Promise((resolve) => { tokenSet = resolve; });
  const api = createApiClient({ fetch: fetchImpl, getToken: () => token });
  const params = new URLSearchParams(search);
  const reviewId = params.get("playlist");

  /** @type {SongPorts} */
  const ports = {
    // The game's vendor layer downloads and checks the BeatSaver archive; the song file is the
    // manifest's original entry.
    async acquireBeatSaverAudio(mapId, entry) {
      const vendor = game.graph?.vendor; if (!vendor) throw new Error("game is not connected");
      const acquired = await vendor.acquireVersion(await vendor.getMapById(mapId), undefined);
      const source = acquired.source;
      const wanted = (entry ?? source.manifest.audioPath).toLowerCase();
      const path = source.listEntryPaths().find((/** @type {string} */ p) => p.toLowerCase() === wanted || p.toLowerCase().endsWith(`/${wanted}`)) ?? source.manifest.audioPath;
      return source.readEntry(path);
    },
    importPackages: libraryImporter(game),
    decode: decodeAudio,
    // ffmpeg.wasm (~31 MB) loads only when a song's charts need edited audio.
    async encodeVorbis(pcm, options) { encoder ??= import("./vorbis-encoder.js").then((m) => m.loadVorbisEncoder()); return (await encoder)(pcm, options); }
  };
  /** @type {Promise<EncodeVorbis> | null} */
  let encoder = null;

  return {
    /** Test/reviewer hook: an ID token for API calls. Memory only; never persisted or logged. */
    setApiToken(/** @type {unknown} */ value) { token = typeof value === "string" && value ? value : null; if (token) tokenSet(); },
    get signedIn() { return api.signedIn; },
    /**
     * The signed-in athlete's tier from GET /v1/me ("free" | "paid" | "admin"), or null for a
     * guest or when /v1/me fails. Never throws.
     * @returns {Promise<string | null>}
     */
    async athleteTier() {
      if (!api.signedIn) return null;
      try { const me = await api.getJson("/v1/me"); return me.status === 200 && typeof me.body?.tier === "string" ? me.body.tier : null; } catch { return null; }
    },
    reviewId,
    /** @returns {Promise<MenuContent>} */
    async load() {
      if (reviewId && params.get("review") === "1") await waitForToken(tokenReady, reviewWaitMs);
      return loadMenuContentFromApi({ api, fetch: fetchImpl, reviewId, onNote: (text) => say(text, 8000) });
    },
    /** @param {CatalogMap} map @returns {map is ApiMap} */
    isApiSong: (map) => typeof /** @type {Partial<ApiMap>} */ (map).provider === "string",
    /** @param {ApiMap} map */
    prepare: (map) => prepareApiSong(api, map, ports, say),
    /** @param {CatalogPlaylist} playlist */
    playlistStarted: (playlist) => recordActivity(api, { kind: "playlist_play", playlist }),
    /** @param {{playlist: CatalogPlaylist, map: CatalogMap, end: string, score: number, maxCombo: number, startedAt: number | null, xr: boolean}} e */
    songEnded: (e) => recordActivity(api, { kind: "song_play", playlist: e.playlist, map: e.map, end: e.end, score: e.score, maxCombo: e.maxCombo, durationSec: e.startedAt ? (Date.now() - e.startedAt) / 1000 : null, xr: e.xr })
  };
}

/** Browser decode for renderGeneratedSong (WebAudio). @type {Decode} */
async function decodeAudio(bytes) {
  const context = new OfflineAudioContext(2, 1, 44100);
  const buffer = await context.decodeAudioData(bytes.slice().buffer);
  return { sampleRate: buffer.sampleRate, channels: Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)) };
}
