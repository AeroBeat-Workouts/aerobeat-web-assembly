// @ts-check
import { artwork } from './cover-variants.js';
import { xrInput } from '../athlete-adaptive.js';
// API-backed playlists for the integration build (AeroBeat API, contract: aerobeat-docs
// docs/architecture/generated-chart-service-api.md at 6c6bd1f).
//
//   Content   The playlist of the day is the API daily (GET /v1/playlists/daily, no token for
//             guests). A reviewer can open any playlist by id (?playlist=<id>; with ?review=1 the
//             page waits for a token given through __integration.setApiToken). Home
//             recommendations come only from the real playlist archive, in service order.
//             Missing daily content stays unavailable; there is no fixed catalog fallback.
//   Songs     Charts remain server-authored. BeatSaver source manifests pin a direct provider ZIP,
//             original Info-declared audio and strict archive/version/audio hashes. The SDK
//             retains those original bytes; native playback applies manifest lead/gain live.
//             Native preparation binds actual source bytes and all selected bindings. Private providers retain their
//             owned/signed server-final no-edit Ogg path. Export/cache waits for actual playing.
//             A default BeatSaver package miss requests server preparation and polls its real job.
//             Denial, removal, malformed or mismatched source stay errors, never preview/proxy or
//             local chart conversion. Selected-v1 preserves the same selector through metadata and
//             package acquisition; source audio comes only from that validated manifest's URL.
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
import { exportConvertedPackages, prepareGeneratedSong } from "@aerobeat/web-content-authoring";
import { AeroBeatSaverVendorService } from "@aerobeat/web-vendor-beatsaver";
import { acquireBeatSaverSourceAudio } from "./beatsaver-source-audio.js";
import { resolveSongAudioPreview } from "./song-audio-preview.js";
/** @typedef {typeof import('./generated-audio-codecs.js').decode} LegacyDecoder */
/** @typedef {typeof import('./generated-audio-codecs.js').encodeVorbis} LegacyEncoder */
import { resolveCatalogEntry } from "./catalog.js";
import { songPrepMeasure, songPreparationWait } from "./next-song.js";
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
 * @typedef {CatalogMap & {provider: string, mapId: string, bpm: number | null, seconds: number | null, video?: string}} ApiMap
 * @typedef {{playlistOfTheDay: CatalogPlaylist, recommended: CatalogPlaylist[], sources: {playlistOfTheDay: "api-daily" | "api-review" | "empty", recommended: "api-archive"}, removedReview?: CatalogPlaylist & {removed: import("./dmca-ui.js").PlaylistRemoval}}} MenuContent
 * @typedef {{status: number, body: Record<string, unknown> | null, jsonText?: string, location?: string | null}} ApiResponse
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
    // Separate provider transport: it never receives the AeroBeat bearer or an API proxy.
    sourceVendor: new AeroBeatSaverVendorService({ fetch: fetchImpl }),
    get signedIn() { return isSignedIn(); },
    /** rawPackage keeps a 200 body as text only; its caller parses it later.
     * @param {string} path @param {{auth?: boolean, signal?: AbortSignal, retainJsonText?: boolean, rawPackage?: boolean}} [o] @returns {Promise<ApiResponse>} */
    async getJson(path, { auth = true, signal, retainJsonText = false, rawPackage = false } = {}) {
      signal?.throwIfAborted();
      const requestHeaders = await songPreparationWait(headers(auth), signal);
      signal?.throwIfAborted();
      const response = await songPreparationWait(fetchImpl(new URL(path, base), { headers: requestHeaders, credentials: "omit", referrerPolicy: "no-referrer", signal }), signal);
      let body = null, jsonText;
      try {
        if (retainJsonText) {
          // Keep the native response, not a reserialized package graph. Root still
          // reads normal transport metadata; Content parses/validates its own text.
          jsonText = await songPreparationWait(response.text(), signal);
          body = rawPackage && response.status === 200 ? null : await parseSongPackage(jsonText, signal);
        } else body = obj(await songPreparationWait(response.json(), signal));
      } catch { signal?.throwIfAborted(); body = null; jsonText = undefined; }
      signal?.throwIfAborted();
      return { status: response.status, body, ...(jsonText === undefined ? {} : { jsonText }) };
    },
    /** The unread native response, for a caller that stores its body unread.
     * @param {string} path @param {{auth?: boolean, signal?: AbortSignal}} [o] @returns {Promise<Response>} */
    async getResponse(path, { auth = true, signal } = {}) {
      signal?.throwIfAborted();
      const requestHeaders = await songPreparationWait(headers(auth), signal);
      signal?.throwIfAborted();
      return songPreparationWait(fetchImpl(new URL(path, base), { headers: requestHeaders, credentials: "omit", referrerPolicy: "no-referrer", signal }), signal);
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

/** @typedef {{partial: boolean, points: number, durationSec: number | null, awards?: {grade: string, accuracy: number, feverKept?: boolean}, completionId?: string, runId?: string, leaderboard?: ReturnType<typeof import('./leaderboard-run.js').leaderboardRun>, run?: ReturnType<typeof import('./workout-history.js').runSummary>}} PlaylistFinish */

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
    const title = String(s.title ?? bs?.songName ?? "Unknown song");
    const description = (typeof s.description === 'string' && s.description.trim()) || bs?.description;
    const video = typeof s.video === 'string' && /^https:\/\/[^/\s]+\/\S+$/iu.test(s.video) && URL.canParse(s.video) ? s.video : null;
    maps.push({
      id: provider === "beatsaver" ? mapId : `${provider}:${mapId}`, name: bs?.name ?? title, songName: title,
      artist: bs?.artist ?? "", mapper: bs?.mapper ?? "",
      ...(description && { description }),
      cover: bs?.cover ?? (typeof s.cover === 'string' && /^https:\/\/[^/\s]+\/\S+$/iu.test(s.cover) && URL.canParse(s.cover) ? s.cover : null),
      ...artwork(s.coverVariants),
      ...(video ? { video } : {}),
      ...(provider === 'beatsaver' && Array.isArray(s.beatsaverDifficulties) && {
        beatsaverDifficulties: [1, 2, 3, 4, 5].filter(level => s.beatsaverDifficulties.includes(level)),
      }),
      ...(bs?.versionHash && bs.previewUrl ? { versionHash: bs.versionHash, previewUrl: bs.previewUrl } : {}),
      provider, mapId, bpm: typeof s.bpm === "number" ? s.bpm : null, seconds: typeof s.seconds === "number" ? s.seconds : null
    });
  }
  // Public playlists may include the published opener. Keep member artwork as fallback.
  const cover = typeof playlist.cover === 'string' && /^https:\/\/[^/\s]+\/\S+$/iu.test(playlist.cover) ? playlist.cover : null;
  // themeId: the playlist's catalog theme (theme kit contract playlistThemeFieldName), when it names one.
  // A removed playlist (DMCA) never plays: no maps, and `removed` says why and what replaces it.
  const removed = playlistRemoval(playlist);
  return { id: String(playlist.id ?? ""), name: String(playlist.title ?? playlist.id ?? "AeroBeat"), owner: "AeroBeat", source: "aerobeat-api", cover: removed ? null : cover, ...(!removed && artwork(playlist.coverVariants)), maps: removed ? [] : maps, themeId: typeof playlist.themeId === "string" && playlist.themeId ? playlist.themeId : null,
    ...(typeof playlist.date === "string" ? { date: playlist.date } : {}),
    ...(typeof playlist.description === "string" && playlist.description.trim() ? { description: playlist.description.trim() } : {}),
    ...(removed ? { removed } : {}), ...(playlist.swapped === true ? { swapped: /** @type {const} */ (true) } : {}) };
}

/**
 * Share artwork lookups across playlists instead of bursting one request per archive card.
 * @param {Record<string, unknown>[]} playlists @param {typeof fetch} fetchImpl @returns {Promise<Map<string, CatalogMap>>}
 */
export async function beatsaverDetails(playlists, fetchImpl) {
  const ids = [...new Set(playlists.flatMap((p) => !playlistRemoval(p) && Array.isArray(p.songs) ? p.songs.map(obj) : [])
    .filter((s) => s.provider === "beatsaver" && typeof s.mapId === "string").map((s) => String(s.mapId).toLowerCase()))];
  const details = new Map();
  const signal = AbortSignal.timeout(8000);
  for (let i = 0; i < ids.length && !signal.aborted; i += 20) {
    try {
      const resolved = await resolveCatalogEntry({ kind: "authored", id: "api", name: "", owner: "", maps: ids.slice(i, i + 20) }, fetchImpl, signal);
      for (const map of resolved.maps) details.set(map.id.toLowerCase(), map);
    } catch { /* Missing artwork must not discard service songs or other batches. */ }
  }
  return details;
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
    return { playlist: daily.status === 200 && daily.body ? daily.body : null, source: "api-daily", note: daily.status === 200 && daily.body ? "" : `Daily playlist unavailable: ${String(daily.body?.message ?? daily.body?.code ?? `HTTP ${daily.status}`)}` };
  } catch (error) { return { playlist: null, source: "api-daily", note: `Daily playlist unavailable: ${error instanceof Error ? error.message : String(error)}` }; }
}

/**
 * Home uses only the daily/review and archive service responses. Archive failure does not
 * discard a real daily. Missing daily stays an explicitly nonplayable placeholder.
 * @param {{api: ApiClient, fetch?: typeof fetch, reviewId?: string | null, onNote?: (text: string) => void}} options
 * @returns {Promise<MenuContent>}
 */
export async function loadMenuContentFromApi({ api, fetch: fetchImpl = globalThis.fetch.bind(globalThis), reviewId = null, onNote = () => {} }) {
  const [fromApi, archive] = await Promise.all([
    fetchApiPlaylist(api, reviewId),
    api.getJson("/v1/playlists").catch(() => null)
  ]);
  const apiPlaylist = fromApi.playlist ? toMenuPlaylist(fromApi.playlist, await beatsaverDetails([fromApi.playlist], fetchImpl)) : null;
  const usable = apiPlaylist && (apiPlaylist.maps.length > 0 || apiPlaylist.removed) ? apiPlaylist : null;
  if (fromApi.note) onNote(fromApi.note);
  else if (!usable) onNote(`${reviewId ? "Review" : "Daily"} playlist unavailable: no playable songs`);
  // Preserve service order, including genuine removal cards, but never repeat the daily.
  const rows = archive?.status === 200 && Array.isArray(archive.body?.playlists) ? archive.body.playlists.map(obj) : [];
  const archived = rows.filter((p) => p.id !== apiPlaylist?.id);
  const details = await beatsaverDetails(archived, fetchImpl);
  const recommended = archived.map((p) => toMenuPlaylist(p, details))
    .filter((p) => p.maps.length > 0 || p.removed);
  const playlistOfTheDay = usable ?? { id: "", name: "Daily playlist unavailable", owner: "AeroBeat", source: "empty", cover: null, maps: [] };
  const removedReview = apiPlaylist?.removed ? /** @type {NonNullable<MenuContent["removedReview"]>} */ (apiPlaylist) : null;
  return { playlistOfTheDay, recommended, sources: { playlistOfTheDay: usable ? fromApi.source : "empty", recommended: "api-archive" }, ...(removedReview ? { removedReview } : {}) };
}

/** Home only: leave the full Archive and its removal notices in service order.
 * @param {{playlistOfTheDay: CatalogPlaylist, recommended: CatalogPlaylist[]}} content
 */
export function priorDailies({ playlistOfTheDay: daily, recommended }) {
  const before = daily.date;
  return recommended.filter(p => p.id !== daily.id && p.maps.length && p.date && (!before || p.date < before))
    .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 9);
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
 * @typedef {{sourceProvider: string, sourceId: string, songName: string, audioManifest?: unknown}} ExportedSource
 * Library import (see library-import.js for the game method this stands in for).
 * @typedef {(packages: ExportedPackage[], source: ExportedSource) => Promise<{collectionId: string, packageId: string}>} ImportPackages
 * POST /v1/picks for a signed-in athlete (free for playlist songs).
 * @typedef {(song: {provider: string, mapId: string}, via: "daily" | "playlist", signal?: AbortSignal) => Promise<unknown>} Pick
 * @typedef {(bundle: Parameters<typeof exportConvertedPackages>[0]["bundle"], song: Uint8Array, source: ExportedSource, options?: {encodedFamilyJson?: string}) => Promise<{collectionId: string, packageId: string}>} ImportConverted
 * @typedef {{importPackages: ImportPackages | null, importConverted?: ImportConverted, pick?: Pick, readOnly?: boolean, recipe?: SelectedRecipe | null, beatsaverDifficulty?: number, resumeJob?: import('./next-song.js').SongJob, selectedPick?: import('./next-song.js').SelectedPick, signal?: AbortSignal, checkpoint?: () => Promise<void>, onProgress?: (progress: SongProgress) => void, deferPackage?: boolean, deferPick?: (send: () => void) => void, sourceVendor?: AeroBeatSaverVendorService, decode?: LegacyDecoder, encodeVorbis?: LegacyEncoder}} SongPorts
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

/** @param {{provider: string}} song @param {{beatsaverDifficulty?: number, recipe?: SelectedRecipe | null, resumeJob?: import('./next-song.js').SongJob}} ports */
function storedDifficulty(song, ports) {
  const level = ports.beatsaverDifficulty;
  if (level === undefined) return null;
  if (song.provider !== 'beatsaver' || !Number.isInteger(level) || level < 1 || level > 5 || ports.recipe || ports.resumeJob) {
    throw new Error('Invalid stored BeatSaver difficulty or incompatible generation request');
  }
  return ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'][level - 1];
}

/** Request/prewarm key only, NOT a generated chart or persisted package identity.
 * Parent must bind a run's immutable recipe to its normal next-song slot.
 * @param {{provider: string, mapId: string}} song @param {SelectedRecipe | null} [recipe] @param {number} [beatsaverDifficulty] */
export function apiSongPreparationKey(song, recipe = null, beatsaverDifficulty = undefined) {
  const stored = storedDifficulty(song, { recipe, beatsaverDifficulty });
  return JSON.stringify([songKey(song.provider, song.mapId), stored ? `beatsaver:${stored}` : selectedSelector(recipe)]);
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

/** @param {AbortSignal} [signal] @param {number} [ms] */
function pollDelay(signal, ms = 1000) {
  signal?.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(signal?.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", abort); resolve(undefined); }, ms);
    signal?.addEventListener("abort", abort, { once: true });
  });
}

/** Retry only an explicitly transient package read, within the original 12s window.
 * Only baseline/stored BeatSaver packages go without the bearer (CDN-cacheable).
 * Selected-variant reads are tier-gated and private packages are owner-scoped.
 * @param {ApiClient} api @param {boolean} auth @param {string} path @param {AbortSignal} [signal] @param {boolean} [rawPackage] */
async function getSongPackage(api, auth, path, signal, rawPackage = false) {
  const started = performance.now();
  const response = await api.getJson(path, { auth, signal, retainJsonText: true, rawPackage });
  if (response.status !== 503 || response.body?.retryable !== true) return response;
  const remaining = Math.floor(12000 - (performance.now() - started));
  if (remaining <= 1000) return response;
  const deadline = AbortSignal.timeout(remaining);
  const retrySignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
  await pollDelay(retrySignal);
  return api.getJson(path, { auth, signal: retrySignal, retainJsonText: true, rawPackage });
}

/** The normal service echoes the normalized four-key selector, not an annotation wire DTO.
 * @param {ApiResponse} response @param {string} selector */
function requireSelectedProfile(response, selector) {
  const profile = obj(response.body?.selectedMusicalProfile), requested = JSON.parse(selector);
  if (Object.keys(profile).length !== 4 || !Object.keys(requested).every(key => profile[key] === requested[key])) throw new Error("selected workout profile mismatch or unavailable");
}

/** Mark definitive selected misses and failed generation, not playable charts
 * with unavailable settings. The error still surfaces without a mode fallback.
 * @param {ApiResponse} response @param {boolean} [selected] */
function preparationServiceError(response, selected = false) {
  return Object.assign(new Error(serviceReason(response)), { status: response.status, signInRequired: response.status === 401,
    ...(selected && (response.status === 404 || response.body?.state === 'failed') && { variantUnavailable: true }) });
}

/** Optional server queue estimate; only finite non-negative numbers and a real
 * boolean etaOverdue are kept.
 * @param {Record<string, unknown> | null | undefined} body */
function queueEstimate(body) {
  /** @type {Record<string, number | boolean>} */
  const estimate = {};
  if (typeof body?.etaOverdue === 'boolean') estimate.etaOverdue = body.etaOverdue;
  for (const key of ['queuePosition', 'etaSeconds', 'etaSecondsMin', 'etaSecondsMax']) {
    const value = body?.[key];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) estimate[key] = value;
  }
  return estimate;
}

/** Observe only the exact returned job, retaining its last real response for UI detachment.
 * Re-entry is GET-only: never resubmit a known generation.
 * A queued or leased job is healthy however long it takes; only a failed job, a
 * lost or denied one, repeated request errors or an abort end the wait.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports @param {string|null} selector @param {string} via @param {ApiResponse} [initialPick] */
async function resolveSongJob(api, song, ports, selector, via, initialPick) {
  const resume = ports.resumeJob;
  if (resume && (resume.provider !== song.provider || resume.mapId !== song.mapId || resume.selector !== selector)) throw new Error('Pending song identity mismatch');
  if (resume && selector !== null && new URL(resume.location, API_BASE).searchParams.get('musicalVariants') !== selector) throw new Error('selected workout job Location profile mismatch');
  songProgress(ports, { phase: resume ? 'job' : 'request', ...(resume ? { job: resume, state: resume.state } : {}) });
  let response = resume ? await api.getJson(resume.location, { signal: ports.signal })
    : initialPick ?? await api.submitPick({ provider: song.provider, mapId: song.mapId, via, ...(selector === null ? {} : { recipe: { musicalVariants: JSON.parse(selector) } }) }, ports.signal);
  const location = resume?.location ?? response.location;
  const started = performance.now();
  for (;;) {
    if (response.status !== 200 && response.status !== 202) throw preparationServiceError(response, selector !== null);
    const state = String(response.body?.state);
    if (location) songProgress(ports, { phase: 'job', state,
      job: Object.freeze({ location, provider: song.provider, mapId: song.mapId, selector, state, observedAt: Date.now(), ...queueEstimate(response.body) }) });
    if (state === 'failed') throw preparationServiceError(response, selector !== null);
    if (selector !== null && response.body?.selectedMusicalProfile !== undefined) requireSelectedProfile(response, selector);
    if (state === 'done') return response;
    if (!['queued', 'leased'].includes(state) || !location) throw new Error(selector === null ? 'server workout job Location unavailable' : 'selected workout job Location unavailable');
    if (selector !== null && new URL(location, API_BASE).searchParams.get('musicalVariants') !== selector) throw new Error('selected workout job Location profile mismatch');
    // Five consecutive transient errors end the wait; a good response resets the count.
    for (let failures = 1; ; failures++) {
      await pollDelay(ports.signal, performance.now() - started < 180000 ? 1000 : 5000);
      await songCheckpoint(ports);
      let error;
      // A hung connection counts as one transient error.
      const hung = new AbortController();
      const timer = setTimeout(() => hung.abort(new DOMException('Song job poll timed out', 'TimeoutError')), 30000);
      try {
        response = await api.getJson(location, { signal: ports.signal ? AbortSignal.any([ports.signal, hung.signal]) : hung.signal });
        // A null body is a response cut off or garbled in transit.
        if (!(response.status === 429 || response.status >= 500 || ([200, 202].includes(response.status) && !response.body))) break;
        error = preparationServiceError(response);
      } catch (caught) {
        ports.signal?.throwIfAborted();
        if (caught?.name === 'AbortError') throw caught;
        error = caught;
      } finally { clearTimeout(timer); }
      if (failures >= 5) throw error;
    }
    // A job record that vanished mid-poll is not proof the variant is missing.
    if (response.status !== 200) throw preparationServiceError(response);
  }
}

/** Read a song package's metadata, in the page's worker when it has one.
 * @param {string} jsonText @param {AbortSignal} [signal] */
async function parseSongPackage(jsonText, signal) {
  const scheduler = /** @type {{scheduler?: {yield?: () => Promise<void>}}} */ (/** @type {unknown} */ (globalThis)).scheduler;
  if (typeof scheduler?.yield === 'function') await songPreparationWait(scheduler.yield(), signal);
  const parsed = performance.now();
  // Set by the integration page (song-package.js). No answer, also for bad JSON, reads it here.
  const read = /** @type {any} */ (globalThis)[Symbol.for('aerobeat.web-assembly.song-package')];
  const body = obj((read && await songPreparationWait(read(jsonText), signal)) ?? JSON.parse(jsonText));
  songPrepMeasure('parse', parsed);
  return body;
}

// Selected BeatSaver package text in 'aerobeat-workout-v1'. The key binds the
// service digest and the exact package path, including its musicalVariants selector.
const selectedPrefix = 'https://aerobeat.invalid/selected/';
/** Up to 17 selected variants per song (5 lane-off + 12 lane); about 3 full songs. */
export const SELECTED_PACKAGE_CACHE_LIMIT = 64;
/** @param {string} digest @param {string} path */
const selectedPackageKey = (digest, path) => `${selectedPrefix}${encodeURIComponent(digest)}${path}`;
/** Stored gzip-compressed (about 0.5 MB instead of 7 MB); readers inflate it. The page's worker compresses
 * when it has one (package-gzip.js); no answer compresses here.
 * @param {Blob} body @returns {Promise<Response>} */
async function storedPackage(body) {
  if (typeof CompressionStream !== 'function') return new Response(body);
  const gzip = /** @type {any} */ (globalThis)[Symbol.for('aerobeat.web-assembly.package-gzip')];
  const packed = gzip && await gzip(body);
  return new Response(packed ?? body.stream().pipeThrough(new CompressionStream('gzip')), { headers: { 'x-aerobeat-encoding': 'gzip' } });
}
/** @param {Response} hit */
const storedPackageText = (hit) => hit.headers.get('x-aerobeat-encoding') === 'gzip' && hit.body
  ? new Response(hit.body.pipeThrough(new DecompressionStream('gzip'))).text() : hit.text();
/** @param {string} url */
const selectedPackageSong = (url) => /\/v1\/maps\/[^/?]+\/[^/?]+\/package/.exec(url)?.[0] ?? url;

/** The package path of a stored key (the digest is URI-encoded, so it holds no '/'). @param {string} url */
const selectedKeyPath = (url) => url.slice(url.indexOf('/', selectedPrefix.length));

/** Runs after every successful write. A new digest for the same package path replaces
 * the old entry. Then keep at most the limit: evict whole songs (all their variants),
 * oldest last write first, and the written song's own oldest entries only as a last
 * resort. Never the entry just written; never audio or other workout assets.
 * @param {Cache} cache @param {string} keepKey @param {string} keepPath */
async function evictSelectedPackages(cache, keepKey, keepPath) {
  const charts = [];
  for (const url of (await cache.keys()).map(request => request.url)) {
    if (!url.startsWith(selectedPrefix)) continue;
    if (url !== keepKey && selectedKeyPath(url) === keepPath) await cache.delete(url);
    else charts.push(url);
  }
  if (charts.length <= SELECTED_PACKAGE_CACHE_LIMIT) return;
  const keep = selectedPackageSong(keepPath);
  /** @type {Map<string, string[]>} */
  const songs = new Map();
  // Cache.keys() is insertion ordered: re-adding moves a song to the newest end.
  for (const url of charts) {
    const song = selectedPackageSong(url), urls = songs.get(song) ?? [];
    songs.delete(song); songs.set(song, [...urls, url]);
  }
  let count = charts.length;
  for (const [song, urls] of songs) {
    if (count <= SELECTED_PACKAGE_CACHE_LIMIT) break;
    if (song === keep) continue;
    for (const url of urls) await cache.delete(url);
    count -= urls.length;
  }
  // The written song still counts toward the cap.
  for (const url of songs.get(keep) ?? []) {
    if (count <= SELECTED_PACKAGE_CACHE_LIMIT) break;
    if (url === keepKey) continue;
    await cache.delete(url); count--;
  }
}

/** Background Preview only: GET one already generated selected variant and store
 * its package bytes, unread and unparsed, where selectedBeatSaverPackage looks.
 * A miss, denial, mismatch or error stores nothing. No POST, audio or import.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {string} selector @param {AbortSignal} signal */
async function cacheSelectedVariant(api, song, selector, signal) {
  if (!api.signedIn || song.provider !== 'beatsaver' || !globalThis.caches) return false;
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  const metadata = await api.getJson(selectedPath(base, selector), { signal });
  const { chartKey, packageSha256 } = metadata.body ?? {};
  if (metadata.status !== 200 || metadata.body?.cache !== 'hit' || typeof chartKey !== 'string' || !chartKey || typeof packageSha256 !== 'string' || !packageSha256) return false;
  requireSelectedProfile(metadata, selector);
  const path = selectedPath(`${base}/package`, selector), key = selectedPackageKey(packageSha256, path);
  const cache = await songPreparationWait(caches.open('aerobeat-workout-v1'), signal);
  const known = await songPreparationWait(cache.match(key), signal);
  if (known) { void known.body?.cancel().catch(() => {}); return true; }
  const response = await api.getResponse(path, { signal });
  if (response.status !== 200 || !response.body) { void response.body?.cancel().catch(() => {}); return false; }
  // A blob keeps the bytes off this thread; the text is never read or parsed here.
  const stored = await songPreparationWait(storedPackage(await songPreparationWait(response.blob(), signal)), signal);
  // The trim is chained to the write itself, so a cancel after the put commits still trims.
  const write = cache.put(key, stored).then(() => evictSelectedPackages(cache, key, path));
  write.catch(() => {});
  await songPreparationWait(write, signal);
  return true;
}

/** Reuse selected public-source charts only after DONE. The caller still requires
 * fresh matching authorized metadata on every hit. Never cache private providers.
 * @param {ApiClient} api @param {string} path @param {string} digest
 * @param {Promise<void>} metadata @param {AbortSignal} [signal] @param {boolean} [rawPackage] */
async function selectedBeatSaverPackage(api, path, digest, metadata, signal, rawPackage = false) {
  const key = selectedPackageKey(digest, path);
  let cache;
  try {
    if (globalThis.caches) cache = await songPreparationWait(caches.open('aerobeat-workout-v1'), signal);
    const hit = cache && await songPreparationWait(cache.match(key), signal);
    if (hit) {
      const jsonText = await songPreparationWait(storedPackageText(hit), signal);
      // A deferred hit is validated by its later parse; a bad entry then takes the normal path.
      if (rawPackage) return { status: 200, body: null, jsonText };
      const body = await parseSongPackage(jsonText, signal);
      if (Array.isArray(body.packages) && body.packages.length) return { status: 200, body, jsonText };
    }
  } catch { signal?.throwIfAborted(); }
  const response = await getSongPackage(api, true, path, signal, rawPackage);
  // Readers validate every hit, so deferred text may be stored before its parse.
  if (cache && response.status === 200 && response.jsonText && (rawPackage || (Array.isArray(response.body?.packages) && response.body.packages.length))) {
    await metadata;
    // Store only after authorization, off the song-start path: compressing must not delay Play.
    const jsonText = response.jsonText;
    void Promise.resolve().then(() => storedPackage(new Blob([jsonText]))).then(stored => cache.put(key, stored)).then(() => evictSelectedPackages(cache, key, path)).catch(() => {});
  }
  return response;
}

/** Selected requests must reach a matching final service record before package acquisition.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports @param {string} selector @param {string} via */
async function resolveSelectedSong(api, song, ports, selector, via) {
  if (!api.signedIn) throw new Error("Sign in to generate the selected workout");
  const prior = !ports.resumeJob && ports.selectedPick?.done;
  let chartKey, packageSha256;
  if (prior && prior.provider === song.provider && prior.mapId === song.mapId && prior.selector === selector) {
    ({ chartKey, packageSha256 } = prior);
  } else {
    const response = await resolveSongJob(api, song, ports, selector, via);
    requireSelectedProfile(response, selector);
    chartKey = response.body?.chartKey;
    packageSha256 = response.body?.packageSha256;
    if (typeof chartKey !== "string" || !chartKey || typeof packageSha256 !== "string" || !packageSha256) throw new Error("selected workout final identity unavailable");
    if (ports.selectedPick && !response.location && !ports.resumeJob) {
      ports.selectedPick.done = Object.freeze({ provider: song.provider, mapId: song.mapId, selector, chartKey, packageSha256 });
    }
  }
  await songCheckpoint(ports);
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  // Validated DONE authorizes independent package/metadata and signed audio transport.
  // Metadata still gates verification, family preparation and publication.
  const metadata = api.getJson(selectedPath(base, selector), { signal: ports.signal }).then(metadata => {
    if (metadata.status !== 200) throw preparationServiceError(metadata, true);
    requireSelectedProfile(metadata, selector);
    if (metadata.body?.chartKey !== chartKey || metadata.body?.packageSha256 !== packageSha256) throw new Error("selected workout final identity mismatch");
  });
  const path = selectedPath(`${base}/package`, selector);
  const packageRequest = song.provider === 'beatsaver'
    ? selectedBeatSaverPackage(api, path, packageSha256, metadata, ports.signal, ports.deferPackage)
    : getSongPackage(api, true, path, ports.signal, ports.deferPackage);
  const audioResponse = song.provider === "beatsaver" ? undefined : acquireSongAudio(api, song, ports, selector);
  // BeatSaver's exact source URL is known only after its package is validated.
  // Private providers retain the independent signed/owned audio transport.
  void audioResponse?.catch(() => {});
  const [, packageResponse] = await Promise.all([metadata, packageRequest]);
  return { chartKey, packageResponse, audioResponse };
}

/** A default cache miss must be generated by the service, never by the device.
 * Uses the same pick/job contract as selected workouts; guest entitlement is
 * decided by the service. A denial, malformed job or timeout remains an error.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports @param {string} via @param {ApiResponse} [initialPick]
 */
async function resolveOrdinarySong(api, song, ports, via, initialPick) {
  const response = await resolveSongJob(api, song, ports, null, via, initialPick);
  const chartKey = response.body?.chartKey, packageSha256 = response.body?.packageSha256;
  if (typeof chartKey !== "string" || !chartKey || typeof packageSha256 !== "string" || !packageSha256) throw new Error("server workout final identity unavailable");
  return chartKey;
}

/**
 * Builds the AEROPKG1 packages for one API song, or says why it cannot.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts & {packageResponse?: ApiResponse, audioResponse?: ReturnType<typeof acquireSongAudio>}} ports
 * @returns {Promise<{ok: true, packages: ExportedPackage[], songName: string} | {ok: false, status: number, reason: string, signInRequired?: boolean, packageMissing?: boolean, variantUnavailable?: boolean}>}
 */
export async function buildSongPackages(api, song, ports) {
  const rendered = await renderSongAssets(api, song, ports);
  if (!rendered.ok) return rendered;
  await songCheckpoint(ports);
  songProgress(ports, { phase: "convert" });
  const packages = await songPreparationWait(exportConvertedPackages({ bundle: rendered.bundle, song: rendered.song }), ports.signal);
  await songCheckpoint(ports);
  return { ok: true, packages, songName: rendered.songName, audioManifest: rendered.bundle.audioManifest };
}

/** Independent transport only; final package/metadata validation still gates consumption.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports @param {string | null} selector
 * @returns {Promise<{ok: true, audio: Uint8Array} | {ok: false, status: number, reason: string}>}
 */
async function acquireSongAudio(api, song, ports, selector) {
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  // Fresh signed-URL request avoids API → S3 redirects and never forwards our bearer.
  let audioPath = selectedPath(`${base}/audio`, selector);
  if (song.provider === "beatsaver") throw new Error("BeatSaver audio requires verified direct source acquisition");
  const signedAudio = song.provider === "upload";
  if (signedAudio) {
    const signed = await api.getJson(selectedPath(`${base}/audio?as=url`, selector), { signal: ports.signal });
    if (signed.status !== 200 || typeof signed.body?.url !== "string") return { ok: false, status: signed.status, reason: "audio_unavailable" };
    audioPath = signed.body.url;
  }
  await songCheckpoint(ports);
  songProgress(ports, { phase: "download" });
  const delivered = await api.getBytes(audioPath, { auth: !signedAudio, signal: ports.signal, onProgress: (progress) => songProgress(ports, progress) });
  if (!delivered.bytes) return { ok: false, status: delivered.status, reason: "audio_unavailable" };
  return { ok: true, audio: delivered.bytes };
}

/** Acquire and verify audio as before; defer package materialization to its caller.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts & {packageResponse?: ApiResponse, audioResponse?: ReturnType<typeof acquireSongAudio>}} ports
 */
async function renderSongAssets(api, song, ports) {
  await songCheckpoint(ports);
  const base = `/v1/maps/${encodeURIComponent(song.provider)}/${encodeURIComponent(song.mapId)}`;
  const selector = selectedSelector(ports.recipe);
  songProgress(ports, { phase: "package" });
  const stored = storedDifficulty(song, ports);
  // The service gates selected (Premium) variants on the bearer.
  const auth = selector !== null || song.provider !== "beatsaver";
  const packageRequest = stored
    ? getSongPackage(api, auth, `${base}/package?charts=beatsaver&difficulty=${ports.beatsaverDifficulty}`, ports.signal, ports.deferPackage)
    : ports.packageResponse ?? getSongPackage(api, auth, selectedPath(`${base}/package`, selector), ports.signal, ports.deferPackage);
  const beatsaver = song.provider === "beatsaver";
  const audioResponse = beatsaver ? null : ports.audioResponse ?? acquireSongAudio(api, song, ports, selector);
  void audioResponse?.catch(() => {});
  const pkg = await packageRequest;
  // Background download: keep the encoded package text. Parsing, validation and
  // source audio (whose URL is inside the package) run later in finish().
  if (ports.deferPackage && pkg.status === 200 && typeof pkg.jsonText === "string") {
    // Private providers fetch their encoded audio independently; keep those bytes too.
    if (audioResponse) await songPreparationWait(audioResponse.then(() => {}, () => {}), ports.signal);
    // BeatSaver: the source ZIP URL is in the package. Parse only its small audio
    // manifest, then fetch the ZIP (extracted and hashed in the source worker).
    const manifestText = beatsaver ? audioManifestText(pkg.jsonText) : null;
    const manifest = manifestText === null ? null : JSON.parse(manifestText);
    const sourceAudio = manifest ? await beatSaverAudio(api, song, ports, manifest) : undefined;
    return { ok: /** @type {const} */ (true), deferred: true, jsonText: pkg.jsonText,
      /** @param {Partial<SongPorts>} later */
      finish: async (later) => {
        const body = await parseSongPackage(pkg.jsonText, later.signal);
        // Reuse the early audio only for the very manifest the full package declares.
        const early = manifestText !== null && JSON.stringify(body.audioManifest) === JSON.stringify(manifest) ? sourceAudio : undefined;
        return finishSongAssets(api, song, { ...ports, ...later, deferPackage: false }, { ...pkg, body }, audioResponse, early);
      } };
  }
  return finishSongAssets(api, song, ports, pkg, audioResponse);
}

/** The JSON text of a package's single "audioManifest" object, or null. A scan,
 * not a parse of the whole chart family.
 * @param {string} text */
function audioManifestText(text) {
  const key = '"audioManifest"', at = text.indexOf(key);
  if (at < 0 || text.indexOf(key, at + key.length) >= 0) return null;
  let i = at + key.length;
  while (/\s/.test(text[i])) i++;
  if (text[i++] !== ':') return null;
  while (/\s/.test(text[i])) i++;
  if (text[i] !== '{') return null;
  for (let j = i, depth = 0, quoted = false; j < text.length; j++) {
    const c = text[j];
    if (quoted) { if (c === '\\') j++; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return text.slice(i, j + 1);
  }
  return null;
}

/** @param {ApiClient} api @param {{mapId: string}} song @param {SongPorts} ports @param {unknown} manifest */
function beatSaverAudio(api, song, ports, manifest) {
  return songPreparationWait(acquireBeatSaverSourceAudio(/** @type {any} */ (manifest), {
    mapId: song.mapId, vendor: ports.sourceVendor ?? api.sourceVendor, signal: ports.signal,
    checkpoint: () => songCheckpoint(ports), onProgress: progress => songProgress(ports, progress)
  }), ports.signal);
}

/** Validate a fetched package and acquire/verify its audio.
 * @param {ApiClient} api @param {{provider: string, mapId: string}} song @param {SongPorts} ports
 * @param {ApiResponse} pkg @param {ReturnType<typeof acquireSongAudio> | null} audioResponse
 * @param {Uint8Array} [sourceAudio] BeatSaver audio already acquired from this package's own manifest. */
async function finishSongAssets(api, song, ports, pkg, audioResponse, sourceAudio) {
  const selector = selectedSelector(ports.recipe), stored = storedDifficulty(song, ports), beatsaver = song.provider === "beatsaver";
  if (pkg.status !== 200 || !pkg.body) return { ok: false, status: pkg.status, reason: serviceReason(pkg), signInRequired: pkg.status === 401, packageMissing: pkg.status === 404,
    variantUnavailable: selector !== null && pkg.status === 404 };
  const bundle = /** @type {Parameters<typeof exportConvertedPackages>[0]["bundle"]} */ (/** @type {unknown} */ (pkg.body));
  if (selector !== null && (!Array.isArray(bundle.packages) || !bundle.packages.length)) return { ok: false, status: 422, reason: "selected workout package family unavailable", variantUnavailable: true };
  const manifest = obj(bundle.audioManifest), source = obj(manifest.source), edits = obj(manifest.edits);
  if (stored) {
    const entry = Array.isArray(bundle.packages) && bundle.packages.length === 1 ? bundle.packages[0] : null;
    const chart = obj(obj(entry?.package).source);
    if (pkg.body.chartOrigin !== 'beatsaver' || pkg.body.chartFallback !== false || entry?.difficulty !== stored ||
        chart.provider !== 'beatsaver' || chart.sourceId !== song.mapId || chart.difficulty !== stored || chart.sourceVersionHash !== source.sourceVersionHash) {
      return { ok: false, status: 422, reason: 'Stored BeatSaver chart mismatch or unavailable' };
    }
  }
  if (!beatsaver && (source.serverDelivered !== true || edits.leadSeconds !== 0 || edits.gainDb !== 0)) {
    return { ok: false, status: 422, reason: "server_final_audio_required" };
  }
  await songCheckpoint(ports);
  let audio;
  if (beatsaver) {
    audio = sourceAudio ?? await beatSaverAudio(api, song, ports, bundle.audioManifest);
  } else {
    const delivered = await audioResponse;
    if (!delivered?.ok) return delivered ?? { ok: false, status: 422, reason: "audio_unavailable" };
    audio = delivered.audio;
  }
  await songCheckpoint(ports);
  songProgress(ports, { phase: "convert" });
  // Verify the unchanged encoded source through the public SDK. Lead/gain remain
  // authoritative manifest fields for native playback, never PCM edits or encoding.
  // The native consumer must bind edits as playbackTransform on normal/prepared
  // loading and preserve that transform through official package persistence.
  // BeatSaver already completed this SDK check in the archive worker.
  if (!beatsaver) await songPreparationWait(prepareGeneratedSong({ bundle, audio }), ports.signal);
  await songCheckpoint(ports);
  const first = obj(bundle.packages?.[0]?.package);
  return { ok: true, bundle, song: audio, jsonText: pkg.jsonText, songName: String(first.songName ?? obj(first.song).songName ?? "") };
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
  return importSongAssets(await acquireSongAssets(api, map, ports, via), ports);
}

/** Resolve a song once without occupying the native next-song slot.
 * @param {ApiClient} api @param {ApiMap} map @param {SongPorts} ports @param {'daily'|'playlist'} via */
async function acquireSongAssets(api, map, ports, via) {
  if (storedDifficulty(map, ports)) ports = { ...ports, readOnly: true };
  await songCheckpoint(ports);
  const beatsaver = map.provider === "beatsaver";
  const selector = selectedSelector(ports.recipe);
  // Snapshot before awaiting the service: changing Preview cannot retarget in-flight work.
  ports = { ...ports, recipe: selector === null ? null : { musicalVariants: JSON.parse(selector) } };
  // Selected preparation requires a real DONE authorization; speculative Preview
  // never submits work before Workout. A chart the service already generated is
  // a real DONE record: read it GET-only and warm its exact identity. A miss
  // or a denial still waits for Workout's normal request.
  if (ports.readOnly && selector !== null) {
    const cached = api.signedIn ? await api.getJson(selectedPath(`/v1/maps/${encodeURIComponent(map.provider)}/${encodeURIComponent(map.mapId)}`, selector), { signal: ports.signal }) : null;
    const { chartKey, packageSha256 } = cached?.body ?? {};
    if (cached?.status !== 200 || cached.body?.cache !== "hit" || typeof chartKey !== "string" || !chartKey || typeof packageSha256 !== "string" || !packageSha256) {
      throw new Error("Selected workout preparation waits for Workout");
    }
    requireSelectedProfile(cached, selector);
    // Local identity only: a GET-only hit never stands in for Workout's own pick.
    ports = { ...ports, resumeJob: undefined, selectedPick: { done: Object.freeze({ provider: map.provider, mapId: map.mapId, selector, chartKey, packageSha256 }) } };
  }
  const selected = selector === null ? null : await resolveSelectedSong(api, map, ports, selector, via);
  let chartKey = selected?.chartKey ?? (ports.resumeJob ? await resolveOrdinarySong(api, map, ports, via) : null);
  const buildPorts = { ...ports, packageResponse: selected?.packageResponse, audioResponse: selected?.audioResponse };
  // BeatSaver owns one cancellable pick with its actual Location. The legacy
  // callback drops headers (and can time out while POST is still in flight).
  // Keep that nonfatal activity callback only for private YouTube; uploads skip it.
  /** @type {Promise<ApiResponse | void>} */
  let ordinaryPick = Promise.resolve();
  const ordinary = !ports.readOnly && selector === null && !ports.resumeJob && api.signedIn && ports.pick && map.provider !== "upload";
  // wky7j: background BeatSaver preparation (download/lookahead) reads the package
  // first. A miss POSTs through resolveOrdinarySong; a hit owes its activity pick
  // to the caller, who sends it once when the song actually plays.
  const deferPick = ordinary && beatsaver && typeof ports.deferPick === "function" ? ports.deferPick : null;
  if (ordinary && !deferPick) {
    songProgress(ports, { phase: "request" });
    ordinaryPick = beatsaver
      ? api.submitPick({ provider: map.provider, mapId: map.mapId, via }, ports.signal).catch(error => {
        ports.signal?.throwIfAborted();
        // Cached playback keeps historical nonfatal activity behavior; a miss
        // must surface this failure, never attempt a second submission.
        return { status: 0, body: { message: error instanceof Error ? error.message : String(error) } };
      })
      : songPreparationWait(ports.pick({ provider: map.provider, mapId: map.mapId }, via, ports.signal), ports.signal).then(() => {}, () => { ports.signal?.throwIfAborted(); });
    void ordinaryPick.catch(() => {});
  }
  await songCheckpoint(ports);
  /** @param {string} why */
  const unavailable = (why) => { throw new Error(`${map.songName}: ${why}`); };
  if (!ports.importPackages && !ports.importConverted && beatsaver) return unavailable("this game cannot import API charts yet");
  const build = () => ports.importConverted ? renderSongAssets(api, map, buildPorts) : buildSongPackages(api, map, buildPorts);
  const [initialBuild, initialPick] = await Promise.all([build(), ordinaryPick]);
  let built = initialBuild, missed = false;
  await songCheckpoint(ports);
  if (!ports.readOnly && !built.ok && built.packageMissing === true && selector === null && !ports.resumeJob && beatsaver) {
    missed = true;
    chartKey = await resolveOrdinarySong(api, map, ports, via, initialPick || undefined);
    await songCheckpoint(ports);
    built = await build();
    await songCheckpoint(ports);
  }
  if (!built.ok) throw Object.assign(new Error(built.reason), { status: 'status' in built ? built.status : undefined, signInRequired: 'signInRequired' in built && built.signInRequired === true,
    ...('variantUnavailable' in built && built.variantUnavailable === true && { variantUnavailable: true }) });
  // Cached playback keeps the historical nonfatal, fire-and-forget activity pick.
  if (deferPick && !missed) deferPick(() => { void api.submitPick({ provider: map.provider, mapId: map.mapId, via }).catch(() => {}); });
  const source = { sourceProvider: map.provider, sourceId: map.mapId, songName: built.songName || map.songName };
  return { built, source, chartKey };
}

/** @param {Awaited<ReturnType<typeof acquireSongAssets>>} assets @param {SongPorts} ports */
async function importSongAssets({ built, source, chartKey }, ports) {
  ports.signal?.throwIfAborted();
  const beatsaver = source.sourceProvider === 'beatsaver';
  if (ports.importConverted && "bundle" in built) {
    try {
      songProgress(ports, { phase: "import" });
      const selection = await songPreparationWait(ports.importConverted(built.bundle, built.song, source, { encodedFamilyJson: built.jsonText }), ports.signal);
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
  if (!ports.importPackages || !("packages" in built)) throw new Error(`${source.songName}: this game cannot import API charts yet`);
  songProgress(ports, { phase: "import" });
  const selection = await songPreparationWait(ports.importPackages(built.packages, { ...source, ...(beatsaver && "audioManifest" in built ? { audioManifest: built.audioManifest } : {}) }), ports.signal);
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
 * @param {{kind: "playlist_play", playlist: CatalogPlaylist, finished?: PlaylistFinish} | {kind: "song_play", playlist: CatalogPlaylist, map: CatalogMap & {provider?: string, mapId?: string}, end: string, score: number, maxCombo: number, durationSec: number | null, xr: boolean, xrMode?: string | null}} event
 * @returns {Record<string, unknown> | null}
 */
export function activityBody(event) {
  if (event.kind === "playlist_play") {
    if (!isApiPlaylist(event.playlist) && !event.playlist.singleSong) return null;
    const f = event.finished;
    const start = { kind: "playlist_play", playlist: event.playlist.id };
    if (!f) return start;
    const workout = f.partial === false && typeof f.completionId === 'string' && /^[A-Za-z0-9_.:-]{1,128}$/.test(f.completionId);
    const ranked = workout && f.leaderboard?.songs.reduce((sum, song) => sum + song.points, 0) === f.points;
    return {
      ...start, completed: true, partial: f.partial, score: { points: f.points, ...(f.partial === false && !event.playlist.singleSong && f.awards) },
      ...(f.durationSec !== null ? { durationSec: Math.max(0, Math.round(f.durationSec)) } : {}),
      ...(workout ? { completionId: f.completionId, context: 'workout' } : {}),
      ...(f.partial === true && typeof f.runId === 'string' && /^[A-Za-z0-9_.:-]{1,128}$/.test(f.runId) ? { runId: f.runId } : {}),
      // Workout history row (bfbg.50): any finished run carries its Results summary, partial ones too (jc61).
      ...(f.run ? { run: f.run } : {}),
      ...(ranked ? { leaderboard: f.leaderboard } : {})
    };
  }
  const provider = event.map.provider ?? (event.map.id ? "beatsaver" : "");
  const mapId = event.map.mapId ?? event.map.id;
  if (!provider || !mapId) return null;
  return {
    kind: "song_play", song: songKey(provider, mapId), ...(isApiPlaylist(event.playlist) ? { playlist: event.playlist.id } : {}),
    completed: event.end === "completed", input: event.xr ? xrInput(event.xrMode) : "webcam",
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
  if (!body) return;
  let query = "";
  if ('context' in body && body.context === 'workout') {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) query = `?tz=${encodeURIComponent(tz)}`;
    } catch { /* The server uses UTC if the browser has no time zone. */ }
  }
  return api.postJson(`/v1/activity${query}`, body).catch(() => {});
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

  /** @type {SongPorts} */
  const ports = {
    importPackages: null,
    importConverted: (bundle, song, source, encoded) => game.prepareConvertedSong(bundle, song, source, encoded),
    ...(pick ? { pick } : {})
  };

  return {
    get signedIn() { return api.signedIn; },
    /** Only reads existing preview metadata/media grants. Never submits or prepares a Workout.
     * @param {object} map @param {boolean} paid @param {AbortSignal} signal */
    previewAudioSource: (map, paid, signal) => resolveSongAudioPreview(map, { paid, api, signal }),
    reviewId,
    /** @param {{quiet?: boolean}} [options] quiet: Home already shows the failure. @returns {Promise<MenuContent>} */
    async load({ quiet = false } = {}) {
      if (reviewId && params.get("review") === "1") await waitForToken(tokenReady, reviewWaitMs);
      return loadMenuContentFromApi({ api, fetch: fetchImpl, reviewId, onNote: (text) => { if (!quiet) say(text, 8000); } });
    },
    /** @param {CatalogMap} map @returns {map is ApiMap} */
    isApiSong: (map) => typeof /** @type {Partial<ApiMap>} */ (map).provider === "string",
    // Parent's request-slot key; persisted/imported identity still comes from service packages.
    preparationKey: apiSongPreparationKey,

    /** Acquire only. The run retains encoded bytes until its normal lookahead imports them.
     * @param {ApiMap} map @param {'daily'|'playlist'} via
     * @param {Omit<SongPorts, 'importPackages'|'importConverted'|'pick'>} options */
    async download(map, via, options) {
      const { built, chartKey, source } = await acquireSongAssets(api, map, { ...options, ...ports, deferPackage: true }, via);
      if (!('deferred' in built)) throw new Error('Expected a deferred song package');
      const { jsonText, finish } = built;
      return async (/** @type {import('./next-song.js').SongPreparationOptions & {difficulty?: number, prewarmAudio?: boolean}} */ next) => {
        next.signal.throwIfAborted();
        // The lookahead, not the download, parses the package and acquires its audio.
        const rendered = await finish({ signal: next.signal, checkpoint: next.checkpoint, onProgress: next.onProgress });
        if (!rendered.ok || !('bundle' in rendered)) throw Object.assign(new Error(rendered.ok ? 'Expected a converted song' : rendered.reason), { status: !rendered.ok && 'status' in rendered ? rendered.status : undefined, signInRequired: !rendered.ok && rendered.signInRequired === true,
          ...(!rendered.ok && 'variantUnavailable' in rendered && rendered.variantUnavailable === true && { variantUnavailable: true }) });
        next.signal.throwIfAborted();
        next.onProgress({ phase: 'import' });
        const selection = await game.prepareConvertedSong(rendered.bundle, rendered.song, { ...source, songName: rendered.songName || source.songName },
          { ...next, encodedFamilyJson: jsonText, deferRefresh: next.background });
        next.signal.throwIfAborted();
        return chartKey === null ? selection : { ...selection, chartKey };
      };
    },

    /** Store other already generated selected variants' raw package bytes, one at a
     * time, GET-only and never imported. A miss or failure skips that variant silently;
     * abort stops the queue and keeps what was stored.
     * @param {ApiMap} map @param {{mode: "flow" | "boxing" | "mixed", lane: "off" | "90" | "360", knees: boolean}[]} variants @param {AbortSignal} signal */
    async cacheVariants(map, variants, signal) {
      let stored = 0;
      for (const variant of variants) {
        if (signal.aborted) break;
        try {
          const selector = /** @type {string} */ (selectedSelector({ musicalVariants: { profile: "selected-v1", ...variant } }));
          if (await cacheSelectedVariant(api, map, selector, signal)) stored++;
        } catch { /* Server misses are normal; never retried here. */ }
      }
      return stored;
    },
    /** Preview: GET-only. true = ready, 'limited' = ready with unavailable settings,
     * false = still converting (404 miss), null = unknown (guest, denial or error).
     * @param {ApiMap} map @param {SelectedRecipe} recipe @param {AbortSignal} signal */
    async variantReady(map, recipe, signal) {
      const selector = selectedSelector(recipe);
      if (selector === null || !api.signedIn) return null;
      let response;
      try { response = await api.getJson(selectedPath(`/v1/maps/${encodeURIComponent(map.provider)}/${encodeURIComponent(map.mapId)}`, selector), { signal }); }
      catch { signal.throwIfAborted(); return null; }
      if (response.status === 404) return false;
      if (response.status !== 200 || response.body?.cache !== 'hit') return null;
      const { laneChangesAvailable, kneeStrikesAvailable, modeSwitchesAvailable } = response.body;
      return laneChangesAvailable === false || kneeStrikesAvailable === false || modeSwitchesAvailable === false ? 'limited' : true;
    },
    /** @param {ApiMap} map @param {"daily" | "playlist"} [via]
     * @param {{signal?: AbortSignal, checkpoint?: () => Promise<void>, recipe?: SelectedRecipe | null, beatsaverDifficulty?: number, resumeJob?: import('./next-song.js').SongJob, selectedPick?: import('./next-song.js').SelectedPick, background?: boolean, readOnly?: boolean, prewarmAudio?: boolean, prewarmPrograms?: boolean, onProgress?: (progress: SongProgress) => void, deferPick?: (send: () => void) => void}} [background]
     * Foreground now has a signal too; background:false distinguishes it from prefetch. */
    prepare: async (map, via, background) => {
      const signal = background?.signal;
      const prefetch = Boolean(signal) && background?.background !== false;
      /** @type {SongPorts} */
      const selectedPorts = { ...ports, beatsaverDifficulty: background?.beatsaverDifficulty, recipe: background?.recipe ?? null, signal, readOnly: background?.readOnly === true,
        checkpoint: background?.checkpoint, onProgress: background?.onProgress, resumeJob: background?.resumeJob, selectedPick: background?.selectedPick,
        // Only a background lookahead defers its cached activity pick (wky7j).
        ...(prefetch && background?.deferPick ? { deferPick: background.deferPick } : {}),
        // Preparation validates an immutable family; it never selects/persists it.
        importConverted: (bundle, song, source, encoded) => game.prepareConvertedSong(bundle, song, source, { ...background, ...encoded, deferRefresh: prefetch })
      };
      const selection = await prepareApiSong(api, map, selectedPorts, prefetch ? () => {} : say, via);
      await songCheckpoint(selectedPorts);
      return selection;
    },
    /** @param {CatalogPlaylist} playlist */
    playlistStarted: (playlist) => recordActivity(api, { kind: "playlist_play", playlist }),
    /** @param {CatalogPlaylist} playlist @param {PlaylistFinish} finished */
    playlistFinished: (playlist, finished) => recordActivity(api, { kind: "playlist_play", playlist, finished }),
    /** @param {{playlist: CatalogPlaylist, map: CatalogMap, end: string, score: number, maxCombo: number, startedAt: number | null, xr: boolean, xrMode?: string | null}} e */
    songEnded: (e) => recordActivity(api, { kind: "song_play", playlist: e.playlist, map: e.map, end: e.end, score: e.score, maxCombo: e.maxCombo, durationSec: e.startedAt ? (Date.now() - e.startedAt) / 1000 : null, xr: e.xr, xrMode: e.xrMode })
  };
}
