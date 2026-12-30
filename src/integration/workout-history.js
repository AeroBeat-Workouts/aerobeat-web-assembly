// @ts-check
// Personal workout history (aerobeat-web-ui-bfbg.50): GET/DELETE /v1/me/history and the
// Results summary (`run`) a finished playlist sends so its history row matches Results.
// Until the server ships the route it answers 404 or 400 "no route for ..."; that is
// "unavailable", never an error.

export const HISTORY_DEFAULT_LIMIT = 20, HISTORY_MAX_LIMIT = 50;
const MODES = new Set(["flow", "boxing", "mixed"]);
const INPUTS = new Set(["webcam", "vr", "ar", "mouse", "touch", "gamepad", "keyboard"]);

const MAX_RUN_SONGS = 64;

/** @typedef {{code?: unknown, message?: unknown, items?: unknown, nextCursor?: unknown, removed?: unknown, rating?: unknown} | null | undefined} ReplyBody */
/** @typedef {{status: number, body: ReplyBody}} Reply */
/** @typedef {(path: string, options?: {method?: string, body?: unknown}) => Promise<Reply>} HistoryRequest */
/** @typedef {{song: string | null, title: string | null, artist: string | null, score: number | null, grade: string | null, accuracy: number | null, hits: number | null, misses: number | null}} HistorySong */
/** @typedef {{id: string, kind: string | null, at: string | null, playlist: string | null, title: string | null, cover: string | null, mode: string | null, input: string | null, grade: string | null,
 *   accuracy: number | null, feverKept: boolean | null, points: number | null, durationSec: number | null, calories: number | null, songs: HistorySong[]}} HistoryItem */
/** @typedef {{cursor?: string | null, limit?: number, q?: string, from?: string, to?: string, mode?: string, input?: string, grade?: string}} HistoryFilters */

/** "/v1/me/history?..." with only the set, non-empty filters. @param {HistoryFilters} [filters] */
export function historyPath({ cursor, limit, q, from, to, mode, input, grade } = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ cursor, q, from, to, mode, input, grade })) {
    if (typeof value === "string" && value.trim()) params.set(key, value.trim());
  }
  const n = Number.isInteger(limit) && /** @type {number} */ (limit) > 0 ? Math.min(HISTORY_MAX_LIMIT, /** @type {number} */ (limit)) : HISTORY_DEFAULT_LIMIT;
  params.set("limit", String(n));
  return `/v1/me/history?${params}`;
}

/** The server's unmatched-route reply: 400 "no route for ...", or a 404 that is not "no such workout".
 * @param {Reply} reply */
const noRoute = ({ status, body }) => (status === 404 && body?.code !== "provider_not_found") ||
  (status === 400 && body?.code === "invalid_request" && String(body?.message ?? "").startsWith("no route for "));
/** @param {Reply} reply */
const failure = ({ status, body }) => ({ status: /** @type {const} */ ("error"), message: typeof body?.message === "string" && body.message ? body.message : `HTTP ${status}` });
/** auth.api.request throws AeroApiError {status, code, message} on any non-404 failure, including the
 * missing route's 400 "no route for ...": that is still "unavailable".
 * @param {unknown} error @returns {{status: "unavailable"} | {status: "error", message: string}} */
const thrown = (error) => {
  const e = /** @type {{status?: unknown, code?: unknown, message?: unknown}} */ (error && typeof error === "object" ? error : {});
  if (e.status === 400 && noRoute({ status: 400, body: { code: e.code, message: e.message } })) return { status: "unavailable" };
  return { status: "error", message: error instanceof Error ? error.message : String(error) };
};

const str = (/** @type {unknown} */ v) => (typeof v === "string" ? v : null);
const num = (/** @type {unknown} */ v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** @param {Record<string, unknown> | null | undefined} s @returns {HistorySong} */
const historySong = (s) => ({ song: str(s?.song), title: str(s?.title), artist: str(s?.artist), score: num(s?.score), grade: str(s?.grade),
  accuracy: num(s?.accuracy), hits: num(s?.hits), misses: num(s?.misses) });

/** @param {Record<string, unknown> | null | undefined} item @returns {HistoryItem | null} */
function historyItem(item) {
  if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id) return null;
  return { id: item.id, kind: str(item.kind), at: str(item.at), playlist: str(item.playlist), title: str(item.title), cover: str(item.cover), mode: str(item.mode),
    input: str(item.input), grade: str(item.grade), accuracy: num(item.accuracy), feverKept: typeof item.feverKept === "boolean" ? item.feverKept : null,
    points: num(item.points), durationSec: num(item.durationSec), calories: num(item.calories),
    songs: Array.isArray(item.songs) ? item.songs.map(historySong) : [] };
}

/**
 * One page of history, newest first. Pass the previous page's nextCursor for the next one.
 * @param {HistoryRequest} request @param {HistoryFilters} [filters] @param {string | null} [cursor]
 * @returns {Promise<{status: "ready", items: HistoryItem[], nextCursor: string | null} | {status: "unavailable"} | {status: "error", message: string}>}
 */
export async function readHistory(request, filters = {}, cursor = null) {
  let reply;
  try { reply = await request(historyPath({ ...filters, cursor })); } catch (error) { return thrown(error); }
  // Any 404 on the list means the route is not there yet.
  if (reply.status === 404 || noRoute(reply)) return { status: "unavailable" };
  if (reply.status !== 200) return failure(reply);
  if (!reply.body || typeof reply.body !== "object" || !Array.isArray(reply.body.items)) return { status: "error", message: "Unexpected history reply" };
  return { status: "ready", items: reply.body.items.map(historyItem).filter((/** @type {HistoryItem | null} */ i) => i !== null),
    nextCursor: typeof reply.body.nextCursor === "string" && reply.body.nextCursor ? reply.body.nextCursor : null };
}

/**
 * Remove one run. "missing" means it was already gone. tz is the athlete's IANA zone (as on POST).
 * @param {HistoryRequest} request @param {string} id @param {string} [tz]
 * @returns {Promise<{status: "removed", removed: number, rating: unknown} | {status: "missing"} | {status: "unavailable"} | {status: "error", message: string}>}
 */
export async function deleteHistory(request, id, tz) {
  if (typeof id !== "string" || !id) return { status: "error", message: "No workout to remove" };
  const query = typeof tz === "string" && tz ? `?tz=${encodeURIComponent(tz)}` : "";
  let reply;
  try { reply = await request(`/v1/me/history/${encodeURIComponent(id)}${query}`, { method: "DELETE" }); } catch (error) { return thrown(error); }
  if (reply.status === 200) return { status: "removed", removed: num(reply.body?.removed) ?? 0, rating: reply.body?.rating ?? null };
  if (reply.status === 404 && reply.body?.code === "provider_not_found") return { status: "missing" };
  if (noRoute(reply)) return { status: "unavailable" };
  return failure(reply);
}

/** Keep a finite number in [0, max]; otherwise undefined (not sent). @param {unknown} v @param {number} max */
const bounded = (v, max) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : undefined);
const text = (/** @type {unknown} */ v) => (typeof v === "string" && v.trim() ? v.slice(0, 200) : undefined);
const letter = (/** @type {unknown} */ v) => (typeof v === "string" && v.length >= 1 && v.length <= 4 ? v : undefined);
/** @param {Record<string, unknown>} o */
const defined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/**
 * The POST `run` summary of a Playlist Complete model (completedWorkout()). Unknown values are
 * left out, never guessed; songs without a "provider:mapId" key are dropped.
 * @param {ReturnType<typeof import('./workout-result.js').completedWorkout>} result @param {{input?: string, mode?: string}} [how]
 * @returns {Record<string, unknown> | null}
 */
export function runSummary(result, { input, mode } = {}) {
  if (!result) return null;
  const songs = (Array.isArray(result.songs) ? result.songs : [])
    .filter(s => typeof s?.song === "string" && /^[a-z]+:\S{1,80}$/.test(s.song)).slice(0, MAX_RUN_SONGS)
    .map(s => defined({ song: s.song, title: text(s.title), artist: text(s.artist), score: bounded(s.score, 1e9), grade: letter(s.grade),
      accuracy: bounded(s.accuracy, 100), hits: bounded(s.hits, 100000), misses: bounded(s.misses, 100000) }));
  const seconds = bounded(result.seconds, 6 * 3600);
  return defined({ title: text(result.name), mode: mode && MODES.has(mode) ? mode : undefined, input: input && INPUTS.has(input) ? input : undefined,
    grade: letter(result.grade), accuracy: bounded(result.accuracy, 100),
    // feverAward is false, not unknown, when Fever was not measured.
    feverKept: result.feverShare === null || typeof result.feverAward !== "boolean" ? undefined : result.feverAward,
    points: bounded(result.score, 1e9), durationSec: seconds === undefined ? undefined : Math.round(seconds),
    calories: bounded(result.calories, 10000), songs });
}
