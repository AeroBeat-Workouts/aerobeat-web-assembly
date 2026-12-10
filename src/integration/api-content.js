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
//             a default BeatSaver package is missing (404), request server preparation and poll
//             its real job before retrying the package. All other errors remain errors; chart
//             conversion never falls back to the device. Explicit selected-v1 recipes preserve
//             the same selector through pick/job/metadata/package/audio and retain final IDs.
//   Picks     Signed-in playlist activity retains the existing callback. A missing default
//             BeatSaver package uses POST /v1/picks plus its returned job Location, including
//             guests where the service grants access; denials remain visible errors.
//   Library   The archive (GET /v1/playlists) is requested for everyone; For You
//             (GET /v1/playlists/mine) requires a signed-in account, not a frontend paid tier.
//   DMCA      A removed playlist (`removed`, `replacement`, no songs) keeps its `removed` (with the
//             replacement) so the menu shows the removed card; a daily with `swapped: true` keeps
//             `swapped` (dmca-ui.js).
//   Activity  Signed in only: playlist_play when a playlist starts, song_play when a song ends.
//             Fire-and-forget; guests send nothing.
//
// Tokens come from the page's sign-in (auth.js: the Cognito session, or the E2E override); this
// module holds none, and never logs or persists one.
import { exportConvertedPackages, renderGeneratedSong } from "@aerobeat/web-content-authoring";
import { menuCatalog, resolveCatalogEntry } from "./catalog.js";
import { libraryImporter } from "./library-import.js";
import { importConvertedSong } from "./package-import-client.js";
import { backgroundSongTask, songPreparationWait } from "./next-song.js";
import { playlistRemoval } from "./dmca-ui.js";

/** @typedef {import('./next-song.js').SongProgress} SongProgress */
/** Check cancellation even at boundaries where no cooperative callback was supplied.
 * @param {SongPorts} ports */
async function songCheckpoint(ports) {
  ports.signal?.throwIfAborted();
  if (ports.checkpoint) await songPreparationWait(Promise.resolve().then(ports.checkpoint), ports.signal);
  ports.signal?.throwIfAborted();
}
/** Report only a boundary/byte observation that actually occurred.
 * @param {SongPorts} ports @param {SongProgress} progress */
function songProgress(ports, progress) {
  ports.signal?.throwIfAborted();
  try { ports.onProgress?.(Object.freeze({ ...progress })); } catch (error) { ports.signal?.throwIfAborted(); }
}

/** @typedef {import("./catalog.js").CatalogMap} CatalogMap */
/** @typedef {import("./catalog.js").CatalogPlaylist} CatalogPlaylist */
/**
 * A song of an API playlist, as the menu and the run use it. `id` is the BeatSaver map id for
 * BeatSaver songs (for the vendor's original-audio lookup) and `provider:mapId` otherwise.
 * @typedef {CatalogMap & {provider: string, mapId: string, bpm: number | null, seconds: number | null}} ApiMap
 * @typedef {{playlistOfTheDay: CatalogPlaylist, recommended: CatalogPlaylist[], sources: {playlistOfTheDay: "api-daily" | "api-review" | "beatsaver", recommended: "beatsaver"}, removedReview?: CatalogPlaylist & {removed: import("./dmca-ui.js").PlaylistRemoval}}} MenuContent
 * @typedef {{status: number, body: Record<string, unknown> | null, location?: string | null}} ApiResponse
 */

export const API_BASE = "https://api.aerobeat-workouts.com";
/** Unavailable package status codes retained for callers; none permits device conversion. */
export const PACKAGE_UNAVAILABLE = Object.freeze([403, 404, 410, 422]);

/** @param {unknown} v @returns {Record<string, unknown>} */
const obj = (v) => (v && typeof v === "object" ? /** @type {Record<string, unknown>} */ (v) : {});

/**
 * Small AeroBeat API client. The token is read through `getToken` on every call (the page's
 * sign-in); `signedIn` says whether there is one without waiting for it.
 * @param {{fetch?: typeof fetch, base?: string, getToken?: () => string | null | Promise<string | null>, signedIn?: () => boolean}} [options]
 */
export function createApiClient({ fetch: fetchImpl = globalThis.fetch.bind(globalThis), base = API_BASE, getToken = () => null, signedIn } = {}) {
  /** @param {boolean} auth @returns {Promise<Record<string, string>>} */
  const headers = async (auth) => { const token = auth ? await getToken() : null; return token ? { authorization: `Bearer ${token}` } : {}; };
  const isSignedIn = signedIn ?? (() => { const t = getToken(); return typeof t === "string" && t.length > 0; });
  return {
    get signedIn() { return isSignedIn(); },
    /** @param {string} path @param {{auth?: boolean, signal?: AbortSignal}} [o] @returns {Promise<ApiResponse>} */
    async getJson(path, { auth = true, signal } = {}) {
      signal?.throwIfAborted();
      const requestHeaders = await songPreparationWait(headers(auth), signal);
      signal?.throwIfAborted();
      const response = await songPreparationWait(fetchImpl(new URL(path, base), { headers: requestHeaders, credentials: "omit", referrerPolicy: "no-referrer", signal }), signal);
      let body = null; try { body = obj(await songPreparationWait(response.json(), signal)); } catch { signal?.throwIfAborted(); body = null; }
      signal?.throwIfAborted();
      return { status: response.status, body };
    },
    /** @param {string} path @param {{auth?: boolean, signal?: AbortSignal, onProgress?: (progress: SongProgress) => void}} [o] @returns {Promise<{status: number, bytes: Uint8Array | null}>} */
    async getBytes(path, { auth = true, signal, onProgress } = {}) {
      signal?.throwIfAborted();
      const requestHeaders = await songPreparationWait(headers(auth), signal);
      signal?.throwIfAborted();
      const response = await songPreparationWait(fetchImpl(new URL(path, base), { headers: requestHeaders, credentials: "omit", referrerPolicy: "no-referrer", signal }), signal);
      const bytes = response.ok ? new Uint8Array(await songPreparationWait(response.arrayBuffer(), signal)) : null;
      signal?.throwIfAborted();
      if (bytes) onProgress?.({ phase: "download", loadedBytes: bytes.byteLength });
      return { status: response.status, bytes };
    },
    /** Normal pick response, including the existing queued job and final chart identity.
     * @param {Record<string, unknown>} body @param {AbortSignal} [signal] @returns {Promise<ApiResponse>} */
    async submitPick(body, signal) {
      signal?.throwIfAborted();
      const requestHeaders = await songPreparationWait(headers(true), signal);
      signal?.throwIfAborted();
      const response = await songPreparationWait(fetchImpl(new URL("/v1/picks", base), { method: "POST", headers: { ...requestHeaders, "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit", referrerPolicy: "no-referrer", signal }), signal);
      let result = null; try { result = obj(await songPreparationWait(response.json(), signal)); } catch { signal?.throwIfAborted(); result = null; }
      signal?.throwIfAborted();
      return { status: response.status, body: result, location: response.headers.get("location") };
    },
    /** @param {string} path @param {Record<string, unknown>} body @returns {Promise<number>} */
    async postJson(path, body) {
      const response = await fetchImpl(new URL(path, base), { method: "POST", headers: { ...(await headers(true)), "content-type": "application/json" }, body: JSON.stringify(body), credentials: "omit", referrerPolicy: "no-referrer" });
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
 * @returns {CatalogPlaylist & {maps: ApiMap[], themeId: string | null, removed?: import("./dmca-ui.js").PlaylistRemoval, swapped?: true}}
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
  // A removed playlist (DMCA) never plays: no maps, and `removed` says why and what replaces it.
  const removed = playlistRemoval(playlist);
  return { id: String(playlist.id ?? ""), name: String(playlist.title ?? playlist.id ?? "AeroBeat"), owner: "AeroBeat", source: "aerobeat-api", cover: null, maps: removed ? [] : maps, themeId: typeof playlist.themeId === "string" && playlist.themeId ? playlist.themeId : null,
    ...(removed ? { removed } : {}), ...(playlist.swapped === true ? { swapped: /** @type {const} */ (true) } : {}) };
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
  if (fromApi.playlist && playlistRemoval(fromApi.playlist)) fromApi.note = "";
  if (fromApi.note) onNote(`${fromApi.note}. Showing the BeatSaver catalog.`);
  const apiPlaylist = fromApi.playlist ? toMenuPlaylist(fromApi.playlist, await beatsaverDetails(fromApi.playlist, fetchImpl)) : null;
  const usable = apiPlaylist && apiPlaylist.maps.length > 0 ? apiPlaylist : null;
  // A removed playlist opened by id (a shared link): the menu shows its removed card.
  const removedReview = apiPlaylist?.removed ? /** @type {NonNullable<MenuContent["removedReview"]>} */ (apiPlaylist) : null;
  const [recommended, fallbackDaily] = await Promise.all([recommendedLoad, usable ? null : resolveCatalogEntry(catalog[0], fetchImpl)]);
  const playlistOfTheDay = usable ?? /** @type {CatalogPlaylist} */ (fallbackDaily);
  const empty = [playlistOfTheDay, ...recommended].find((p) => p.maps.length === 0);
  if (empty) throw new Error(`Playlist "${empty.name}" has no playable maps`);
  return { playlistOfTheDay, recommended, sources: { playlistOfTheDay: usable ? fromApi.source : "beatsaver", recommended: "beatsaver" }, ...(removedReview ? { removedReview } : {}) };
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
 * POST /v1/picks for a signed-in athlete (free for playlist songs).
 * @typedef {(song: {provider: string, mapId: string}, via: "daily" | "playlist", signal?: AbortSignal) => Promise<unknown>} Pick
 * @typedef {(bundle: Parameters<typeof exportConvertedPackages>[0]["bundle"], song: Uint8Array, source: ExportedSource) => Promise<{collectionId: string, packageId: string}>} ImportConverted
 * @typedef {{acquireBeatSaverAudio: (mapId: string, entry: string | null, signal?: AbortSignal, onProgress?: (progress: SongProgress) => void) => Promise<Uint8Array>, importPackages: ImportPackages | null, importConverted?: ImportConverted, decode?: Decode, encodeVorbis?: EncodeVorbis, pick?: Pick, recipe?: SelectedRecipe | null, signal?: AbortSignal, checkpoint?: () => Promise<void>, onProgress?: (progress: SongProgress) => void}} SongPorts
 */

/** @typedef {{musicalVariants: {profile: "selected-v1", mode: "flow" | "boxing" | "mixed", lane: "off" | "90" | "360", knees?: boolean}}} SelectedRecipe */

/** Snapshot the approved selector once; never translate legacy `ninety` into genuine 90.
 * @param {SelectedRecipe | null | undefined} recipe */
function selectedSelector(recipe) {
  if (recipe == null) return null;
  const value = recipe.musicalVariants;
  if (!value || value.profile !== "selected-v1" || !["flow", "boxing", "mixed"].includes(value.mode) || !["off", "90", "360"].includes(value.lane) || (value.knees !== undefined && typeof value.knees !== "boolean")) throw new Error("invalid selected-v1 recipe");
  return JSON.stringify({ profile: value.profile, mode: value.mode, lane: value.lane, knees: value.knees ?? true });
}

/** Request/prewarm key only, NOT a generated chart or persisted package identity.
 * Parent must bind a run's immutable recipe to its normal next-song slot.
 * @param {{provider: string, mapId: string}} song @param {SelectedRecipe | null} [recipe] */
export function apiSongPreparationKey(song, recipe = null) {
  return JSON.stringify([songKey(song.provider, song.mapId), selectedSelector(recipe)]);
}

/** @param {string} path @param {string | null} selector */
const selectedPath = (path, selector) => selector === null ? path : `${path}${path.includes("?") ? "&" : "?"}musicalVariants=${encodeURIComponent(selector)}`;

/** Keep the service's actual unavailable/error text, including the natural-gap result.
 * @param {ApiResponse} response */
const serviceReason = (response) => {
  const error = response.body?.error;
  const detail = typeof error === "string" ? error : obj(error).message ?? obj(error).code;
  return String(response.body?.message ?? detail ?? response.body?.code ?? `HTTP ${response.status}`);
};

/** Normal job polling is cancellable and bounded; timeout never means ordinary fallback.
 * @param {AbortSignal} [signal] */
function pollDelay(signal) {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(signal?.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", abort); resolve(undefined); }, 1000);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

/** The normal service echoes the normalized four-key selector, not an annotation wire DTO.
 * @param {ApiResponse} response @param {string} selector */
function requireSelectedProfile(response, selector) {
  const profile = obj(response.body?.selectedMusicalProfile), requested = JSON.parse(selector);
  if (Object.keys(profile).length !== 4 || !Object.keys(requested).every(key => profile[key] === requested[key])) throw new Error("selected workout profile mismatch or unavailable");
}

/** Selected requests must reach a matching final service record before package acquisition.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports @param {string} selector @param {string} via */
async function resolveSelectedSong(api, song, ports, selector, via) {
  if (!api.signedIn) throw new Error("Sign in to generate the selected workout");
  songProgress(ports, { phase: "request" });
  let response = await api.submitPick({ provider: song.provider, mapId: song.mapId, via, recipe: { musicalVariants: JSON.parse(selector) } }, ports.signal);
  if (response.status !== 200 && response.status !== 202) throw new Error(serviceReason(response));
  const pollLocation = response.location;
  for (let polls = 0; response.body?.state !== "done"; polls++) {
    if (response.body?.state === "failed") throw new Error(serviceReason(response));
    if (response.body?.selectedMusicalProfile !== undefined) requireSelectedProfile(response, selector);
    if (!["queued", "leased"].includes(String(response.body?.state)) || !pollLocation) throw new Error("selected workout job Location unavailable");
    if (new URL(pollLocation, API_BASE).searchParams.get("musicalVariants") !== selector) throw new Error("selected workout job Location profile mismatch");
    if (polls >= 300) throw new Error("selected workout is still pending");
    songProgress(ports, { phase: "job", state: String(response.body.state) });
    await pollDelay(ports.signal);
    await songCheckpoint(ports);
    // The returned Location binds this job to its requested final profile; do not
    // reconstruct a bare job URL from the shared base-generation jobId.
    response = await api.getJson(pollLocation, { signal: ports.signal });
    if (response.status !== 200) throw new Error(serviceReason(response));
  }
  requireSelectedProfile(response, selector);
  const chartKey = response.body?.chartKey, packageSha256 = response.body?.packageSha256;
  if (typeof chartKey !== "string" || !chartKey || typeof packageSha256 !== "string" || !packageSha256) throw new Error("selected workout final identity unavailable");
  await songCheckpoint(ports);
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  // Only transport overlaps: validated DONE authorizes these independent reads.
  // Metadata must still pass before any package materialization or audio work.
  const metadata = api.getJson(selectedPath(base, selector), { signal: ports.signal }).then(metadata => {
    if (metadata.status !== 200) throw new Error(serviceReason(metadata));
    requireSelectedProfile(metadata, selector);
    if (metadata.body?.chartKey !== chartKey || metadata.body?.packageSha256 !== packageSha256) throw new Error("selected workout final identity mismatch");
    if (JSON.parse(selector).lane !== "off" && metadata.body?.laneChangesAvailable === false) throw new Error("no lane changes available for this song");
  });
  const [, packageResponse] = await Promise.all([metadata, api.getJson(selectedPath(`${base}/package`, selector), { signal: ports.signal })]);
  return { chartKey, packageResponse };
}

/** A default cache miss must be generated by the service, never by the device.
 * Uses the same pick/job contract as selected workouts; guest entitlement is
 * decided by the service. A denial, malformed job or timeout remains an error.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports @param {string} via
 */
async function resolveOrdinarySong(api, song, ports, via) {
  songProgress(ports, { phase: "request" });
  let response = await api.submitPick({ provider: song.provider, mapId: song.mapId, via }, ports.signal);
  if (response.status !== 200 && response.status !== 202) throw new Error(serviceReason(response));
  const pollLocation = response.location;
  for (let polls = 0; response.body?.state !== "done"; polls++) {
    if (response.body?.state === "failed") throw new Error(serviceReason(response));
    if (!["queued", "leased"].includes(String(response.body?.state)) || !pollLocation) throw new Error("server workout job Location unavailable");
    if (polls >= 300) throw new Error("Preparing song on server timed out; retry or skip this song");
    songProgress(ports, { phase: "job", state: String(response.body.state) });
    await pollDelay(ports.signal);
    await songCheckpoint(ports);
    response = await api.getJson(pollLocation, { signal: ports.signal });
    if (response.status !== 200) throw new Error(serviceReason(response));
  }
  const chartKey = response.body?.chartKey, packageSha256 = response.body?.packageSha256;
  if (typeof chartKey !== "string" || !chartKey || typeof packageSha256 !== "string" || !packageSha256) throw new Error("server workout final identity unavailable");
  return chartKey;
}

/**
 * Builds the AEROPKG1 packages for one API song, or says why it cannot.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts & {packageResponse?: ApiResponse}} ports
 * @returns {Promise<{ok: true, packages: ExportedPackage[], songName: string} | {ok: false, status: number, reason: string, packageMissing?: boolean}>}
 */
export async function buildSongPackages(api, song, ports) {
  const rendered = await renderSongAssets(api, song, ports);
  if (!rendered.ok) return rendered;
  await songCheckpoint(ports);
  songProgress(ports, { phase: "convert" });
  const packages = await songPreparationWait(exportConvertedPackages({ bundle: rendered.bundle, song: rendered.song }), ports.signal);
  await songCheckpoint(ports);
  return { ok: true, packages, songName: rendered.songName };
}

/** Acquire and verify audio as before; defer package materialization to its caller.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts & {packageResponse?: ApiResponse}} ports
 */
async function renderSongAssets(api, song, ports) {
  await songCheckpoint(ports);
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  const selector = selectedSelector(ports.recipe);
  songProgress(ports, { phase: "package" });
  const pkg = ports.packageResponse ?? await api.getJson(selectedPath(`${base}/package`, selector), { signal: ports.signal });
  if (pkg.status !== 200 || !pkg.body) return { ok: false, status: pkg.status, reason: serviceReason(pkg), packageMissing: pkg.status === 404 };
  const bundle = /** @type {Parameters<typeof exportConvertedPackages>[0]["bundle"]} */ (/** @type {unknown} */ (pkg.body));
  if (selector !== null && (!Array.isArray(bundle.packages) || !bundle.packages.length)) return { ok: false, status: 422, reason: "selected workout package family unavailable" };
  const source = obj(obj(bundle.audioManifest).source);
  await songCheckpoint(ports);
  /** @type {Uint8Array} */
  let audio;
  if (source.serverDelivered === true) {
    // Do not follow API → S3 redirects: browsers send a tainted Origin on that hop.
    // The API authorizes the owner/share, then S3 gets a fresh request without our bearer token.
    let audioPath = selectedPath(`${base}/audio`, selector);
    if (song.provider === "upload") {
      const signed = await api.getJson(selectedPath(`${base}/audio?as=url`, selector), { signal: ports.signal });
      if (signed.status !== 200 || typeof signed.body?.url !== "string") return { ok: false, status: signed.status, reason: "audio_unavailable" };
      audioPath = signed.body.url;
    }
    await songCheckpoint(ports);
    songProgress(ports, { phase: "download" });
    const delivered = await api.getBytes(audioPath, { auth: song.provider !== "upload", signal: ports.signal, onProgress: (progress) => songProgress(ports, progress) });
    if (!delivered.bytes) return { ok: false, status: delivered.status, reason: "audio_unavailable" };
    audio = delivered.bytes;
  } else if (song.provider === "beatsaver") {
    songProgress(ports, { phase: "download" });
    audio = await songPreparationWait(ports.acquireBeatSaverAudio(song.mapId, typeof source.entry === "string" ? source.entry : null, ports.signal, (progress) => songProgress(ports, progress)), ports.signal);
  } else return { ok: false, status: 422, reason: "audio_unavailable" };
  await songCheckpoint(ports);
  songProgress(ports, { phase: "convert" });
  const { song: rendered } = await songPreparationWait(renderGeneratedSong({ bundle, audio,
    decode: ports.decode && (async (bytes) => { await songCheckpoint(ports); return ports.decode(bytes); }),
    encodeVorbis: ports.encodeVorbis && (async (pcm, options) => { await songCheckpoint(ports); return ports.encodeVorbis(pcm, options); }) }), ports.signal);
  await songCheckpoint(ports);
  const first = obj(bundle.packages?.[0]?.package);
  return { ok: true, bundle, song: rendered, songName: String(first.songName ?? obj(first.song).songName ?? "") };
}

/**
 * Prepares a server-authored song and returns its actual persisted library selection.
 * A default BeatSaver cache miss requests server preparation, never device conversion.
 * The historical signed-in pick callback is nonfatal; generation, validation and
 * persistence failures remain errors for the existing Retry/Skip/Exit recovery.
 * Explicit selected recipes retain their normal pick/job/metadata identity checks.
 * @param {ApiClient} api @param {ApiMap} map @param {SongPorts} ports @param {(text: string) => void} say
 * @param {"daily" | "playlist"} [via]
 * @returns {Promise<{collectionId: string, packageId: string, chartKey?: string}>}
 */
export async function prepareApiSong(api, map, ports, say, via = "playlist") {
  await songCheckpoint(ports);
  const beatsaver = map.provider === "beatsaver";
  const selector = selectedSelector(ports.recipe);
  // Snapshot before awaiting the service: changing Preview cannot retarget in-flight work.
  ports = { ...ports, recipe: selector === null ? null : { musicalVariants: JSON.parse(selector) } };
  const selected = selector === null ? null : await resolveSelectedSong(api, map, ports, selector, via);
  let chartKey = selected?.chartKey ?? null;
  const buildPorts = { ...ports, packageResponse: selected?.packageResponse };
  // My Music songs need no ordinary pick. The legacy callback may discard the response;
  // selected requests therefore use the normal HTTP client above, not that callback.
  if (selector === null && api.signedIn && ports.pick && map.provider !== "upload") {
    songProgress(ports, { phase: "request" });
    await songPreparationWait(ports.pick({ provider: map.provider, mapId: map.mapId }, via, ports.signal), ports.signal).catch(() => { ports.signal?.throwIfAborted(); });
  }
  await songCheckpoint(ports);
  /** @param {string} why */
  const unavailable = (why) => { throw new Error(`${map.songName}: ${why}`); };
  if (!ports.importPackages && !ports.importConverted && beatsaver) return unavailable("this game cannot import API charts yet");
  const build = () => ports.importConverted ? renderSongAssets(api, map, buildPorts) : buildSongPackages(api, map, buildPorts);
  let built = await build();
  await songCheckpoint(ports);
  if (!built.ok && built.packageMissing === true && selector === null && beatsaver) {
    say("Preparing song on server…", 0);
    chartKey = await resolveOrdinarySong(api, map, ports, via);
    await songCheckpoint(ports);
    built = await build();
    await songCheckpoint(ports);
  }
  if (!built.ok) throw new Error(built.reason);
  const source = { sourceProvider: map.provider, sourceId: map.mapId, songName: built.songName || map.songName };
  if (ports.importConverted && "bundle" in built) {
    try {
      songProgress(ports, { phase: "import" });
      const selection = await songPreparationWait(ports.importConverted(built.bundle, built.song, source), ports.signal);
      await songCheckpoint(ports);
      return chartKey === null ? selection : { ...selection, chartKey };
    }
    catch (error) {
      ports.signal?.throwIfAborted();
      if (error?.name === "AbortError") throw error;
      // Invalid exports and storage failures are both fatal. Neither authorizes
      // on-device chart conversion.
      throw error;
    }
  }
  if (!ports.importPackages || !("packages" in built)) return unavailable("this game cannot import API charts yet");
  songProgress(ports, { phase: "import" });
  const selection = await songPreparationWait(ports.importPackages(built.packages, source), ports.signal);
  await songCheckpoint(ports);
  return chartKey === null ? selection : { ...selection, chartKey };
}

// ---------------------------------------------------------------------------
// Library playlists (legacy export name retained)
// ---------------------------------------------------------------------------

/**
 * The newest archive playlists (GET /v1/playlists) and signed-in For You picks
 * (GET /v1/playlists/mine), as menu playlists with songs. A failed or forbidden call gives an
 * empty list; this adapter never invents access the server denied. A removed playlist (DMCA) stays
 * in the list, with no songs and its `removed` (the menu shows the removed card).
 * @param {(path: string) => Promise<{status: number, body: unknown}>} request authenticated GET
 * @param {{limit?: number, signedIn?: boolean}} [options]
 * @returns {Promise<{archive: ReturnType<typeof toMenuPlaylist>[], forYou: {slot: string, title: string, playlist: ReturnType<typeof toMenuPlaylist>}[]}>}
 */
export async function fetchPremiumPlaylists(request, { limit = 4, signedIn = true } = {}) {
  const get = async (/** @type {string} */ path) => { try { const r = await request(path); return r.status === 200 ? obj(r.body) : {}; } catch { return {}; } };
  const [archiveBody, mineBody] = await Promise.all([get("/v1/playlists"), signedIn ? get("/v1/playlists/mine") : {}]);
  const archive = (Array.isArray(archiveBody.playlists) ? archiveBody.playlists.map(obj) : [])
    .sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")))
    .map((p) => toMenuPlaylist(p)).filter((p) => p.maps.length > 0 || p.removed).slice(0, limit);
  const forYou = (Array.isArray(mineBody.playlists) ? mineBody.playlists.map(obj) : [])
    .filter((x) => x.playlist && typeof x.playlist === "object")
    .map((x) => ({ slot: String(x.slot ?? ""), title: String(x.title ?? x.slot ?? "For You"), playlist: toMenuPlaylist(obj(x.playlist)) }))
    .filter((x) => x.playlist.maps.length > 0 || x.playlist.removed).slice(0, limit);
  return { archive, forYou };
}

// ---------------------------------------------------------------------------
// Activity
// ---------------------------------------------------------------------------

/** @param {CatalogPlaylist} playlist */
export const isApiPlaylist = (playlist) => playlist?.source === "aerobeat-api";

/**
 * POST /v1/activity bodies (contract: kind, song "provider:mapId", playlist, durationSec,
 * completed, input, score {points, combo}).
 * Activity v3: a finished playlist sends a second playlist_play with completed, partial (a song
 * stopped or skipped) and the run's total points; only that sets a friends' playlist best.
 * @param {{kind: "playlist_play", playlist: CatalogPlaylist, finished?: {partial: boolean, points: number, durationSec: number | null}} | {kind: "song_play", playlist: CatalogPlaylist, map: CatalogMap & {provider?: string, mapId?: string}, end: string, score: number, maxCombo: number, durationSec: number | null, xr: boolean}} event
 * @returns {Record<string, unknown> | null}
 */
export function activityBody(event) {
  if (event.kind === "playlist_play") {
    if (!isApiPlaylist(event.playlist)) return null;
    const f = event.finished;
    return f ? { kind: "playlist_play", playlist: event.playlist.id, completed: true, partial: f.partial, score: { points: f.points }, ...(f.durationSec !== null ? { durationSec: Math.max(0, Math.round(f.durationSec)) } : {}) }
      : { kind: "playlist_play", playlist: event.playlist.id };
  }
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
 * The integration page's API content: content load, song preparation, activity. Tokens come from
 * the page's sign-in (`getToken`, `signedIn`, `tokenReady`: auth.js).
 * @param {{game: HTMLElement & Record<string, any>, say: (text: string, ms?: number) => void, search?: string, fetch?: typeof fetch, reviewWaitMs?: number,
 *   getToken?: () => Promise<string | null>, signedIn?: () => boolean, tokenReady?: Promise<unknown>, pick?: Pick}} options
 */
export function createApiContent({ game, say, search = globalThis.location?.search ?? "", fetch: fetchImpl = globalThis.fetch.bind(globalThis), reviewWaitMs = 20000, getToken = async () => null, signedIn = () => false, tokenReady = new Promise(() => {}), pick }) {
  const api = createApiClient({ fetch: fetchImpl, getToken, signedIn });
  const params = new URLSearchParams(search);
  const reviewId = params.get("playlist");

  /** @typedef {{manifest: {audioPath: string}, listEntryPaths: () => string[], readEntry: (path: string) => Uint8Array | Promise<Uint8Array>}} AudioSource */
  /** @typedef {{mapId: string, controller: AbortController, promise: Promise<AudioSource>, onProgress?: (progress: SongProgress) => void}} PreviewAudio */
  /** @type {PreviewAudio | null} */
  let previewAudio = null;
  const clearPreviewAudio = () => {
    const current = previewAudio; previewAudio = null;
    current?.controller.abort();
  };
  /** Normal public vendor acquisition, independent of any selected workout recipe.
   * @param {string} mapId @param {AbortSignal} [signal] @param {(progress: SongProgress) => void} [onProgress]
   * @returns {Promise<AudioSource>} */
  const acquireAudioSource = async (mapId, signal, onProgress) => {
    const vendor = game.graph?.vendor; if (!vendor) throw new Error("game is not connected");
    const map = await songPreparationWait(vendor.getMapById(mapId, { signal }), signal);
    if (signal) await backgroundSongTask(signal);
    const acquired = await songPreparationWait(vendor.acquireVersion(map, undefined, { signal, onProgress }), signal);
    signal?.throwIfAborted();
    return acquired.source;
  };
  /** @param {AudioSource} source @param {string | null} entry */
  const readAudio = (source, entry) => {
    const wanted = (entry ?? source.manifest.audioPath).toLowerCase();
    const path = source.listEntryPaths().find(p => p.toLowerCase() === wanted || p.toLowerCase().endsWith(`/${wanted}`)) ?? source.manifest.audioPath;
    return source.readEntry(path);
  };
  /** @type {SongPorts} */
  const ports = {
    // Read only the entry selected by the normal generated package, even when its
    // independent archive was acquired earlier while viewing Preview.
    async acquireBeatSaverAudio(mapId, entry, signal, onProgress) {
      return readAudio(await acquireAudioSource(mapId, signal, onProgress), entry);
    },
    importPackages: libraryImporter(game),
    // Native Root can retain genuine validated wrappers in memory. Older hosts keep
    // their existing authored-package/worker import boundary unchanged.
    ...(typeof game.prepareConvertedSong === "function"
      ? { importConverted: (bundle, song, source) => game.prepareConvertedSong(bundle, song, source) }
      : typeof game.importAuthoredPackages === "function" ? {} : { importConverted: (bundle, song, source) => importConvertedSong(game, bundle, song, source) }),
    ...(pick ? { pick } : {}),
    decode: decodeAudio,
    // ffmpeg.wasm (~31 MB) loads only when a song's charts need edited audio.
    async encodeVorbis(pcm, options) { encoder ??= import("./vorbis-encoder.js").then((m) => m.loadVorbisEncoder()); return (await encoder)(pcm, options); }
  };
  /** @type {Promise<EncodeVorbis> | null} */
  let encoder = null;

  return {
    get signedIn() { return api.signedIn; },
    reviewId,
    /** @returns {Promise<MenuContent>} */
    async load() {
      if (reviewId && params.get("review") === "1") await waitForToken(tokenReady, reviewWaitMs);
      return loadMenuContentFromApi({ api, fetch: fetchImpl, reviewId, onNote: (text) => say(text, 8000) });
    },
    /** @param {CatalogMap} map @returns {map is ApiMap} */
    isApiSong: (map) => typeof /** @type {Partial<ApiMap>} */ (map).provider === "string",
    // Parent's request-slot key; persisted/imported identity still comes from service packages.
    preparationKey: apiSongPreparationKey,
    clearPreviewAudio,
    /** Acquire only the first known public archive: no picks, charts, imports,
     * native selection, entitlement decision or frozen recipe from Preview.
     * @param {CatalogMap | undefined} map */
    prefetchAudio(map) {
      const song = /** @type {Partial<ApiMap>} */ (map ?? {});
      const mapId = song.mapId ?? map?.id;
      if (!mapId || map?.library || (song.provider ?? "beatsaver") !== "beatsaver") { clearPreviewAudio(); return; }
      if (previewAudio?.mapId === mapId) return;
      clearPreviewAudio();
      const controller = new AbortController();
      /** @type {PreviewAudio} */
      const current = { mapId, controller, promise: acquireAudioSource(mapId, controller.signal, progress => current.onProgress?.(progress)) };
      previewAudio = current;
      // Browsing must never show a warming error or create an unhandled rejection.
      // An ordinary failure permits the existing foreground acquisition to retry.
      void current.promise.catch(() => { if (previewAudio === current) previewAudio = null; });
    },
    /** @param {ApiMap} map @param {"daily" | "playlist"} [via]
     * @param {{signal?: AbortSignal, checkpoint?: () => Promise<void>, recipe?: SelectedRecipe | null, background?: boolean, onProgress?: (progress: SongProgress) => void}} [background]
     * Foreground now has a signal too; background:false distinguishes it from prefetch. */
    prepare: async (map, via, background) => {
      if (map.provider !== "beatsaver" || previewAudio?.mapId !== map.mapId) clearPreviewAudio();
      const audio = previewAudio; previewAudio = null;
      const signal = background?.signal;
      const abort = () => audio?.controller.abort(signal?.reason);
      signal?.addEventListener("abort", abort, { once: true });
      if (signal?.aborted) abort();
      try {
      const recipe = background?.recipe ?? null;
      const prefetch = Boolean(signal) && background?.background !== false;
      /** @type {SongPorts} */
      const selectedPorts = { ...ports, recipe, signal, checkpoint: background?.checkpoint, onProgress: background?.onProgress,
        ...(audio ? { acquireBeatSaverAudio: async (mapId, entry, operationSignal, onProgress) => {
          if (mapId !== audio.mapId) return ports.acquireBeatSaverAudio(mapId, entry, operationSignal, onProgress);
          audio.onProgress = onProgress;
          let source;
          try { source = await songPreparationWait(audio.promise, operationSignal); }
          catch (error) {
            operationSignal?.throwIfAborted();
            audio.controller.signal.throwIfAborted();
            if (error?.name === "AbortError") throw error;
            // Only an ordinary browsing failure gets a fresh foreground attempt.
            return ports.acquireBeatSaverAudio(mapId, entry, operationSignal, onProgress);
          }
          operationSignal?.throwIfAborted();
          return readAudio(source, entry);
        } } : {}) };
      const selection = await prepareApiSong(api, map, background?.signal ? { ...selectedPorts,
        // Neither path selects active content while the outgoing song plays.
        importConverted: (bundle, song, source) => typeof game.prepareConvertedSong === "function"
          ? game.prepareConvertedSong(bundle, song, source, { ...background, deferRefresh: prefetch })
          : importConvertedSong(game, bundle, song, source, { ...background, deferRefresh: prefetch })
      } : selectedPorts, prefetch ? () => {} : say, via);
      await songCheckpoint(selectedPorts);
      if (selection && prefetch && typeof game.prepareConvertedSong !== "function") {
        try { await songPreparationWait(Promise.resolve(game[Symbol.for("aerobeat.web-assembly.internal-next-package-family")]?.(selection, background)), background.signal); }
        catch (error) {
          background.signal.throwIfAborted();
          if (error?.name === "AbortError") throw error;
          // Acquisition/import succeeded. A stale or unavailable warm family must not post/import twice.
          // Normal library selection will perform the unchanged foreground validation instead.
        }
      }
      return selection;
      } finally {
        signal?.removeEventListener("abort", abort);
        if (audio) { audio.onProgress = undefined; audio.controller.abort(); }
      }
    },
    /** @param {CatalogPlaylist} playlist */
    playlistStarted: (playlist) => recordActivity(api, { kind: "playlist_play", playlist }),
    /** @param {CatalogPlaylist} playlist @param {{partial: boolean, points: number, durationSec: number | null}} finished */
    playlistFinished: (playlist, finished) => recordActivity(api, { kind: "playlist_play", playlist, finished }),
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
