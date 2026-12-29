// @ts-check
// bfbg.36 Account "Your progress": read only data the server already has, in parallel.
// Prefers GET /v1/me/stats; falls back to the older per-fact routes while it is not deployed.
// Unknown stays null (the screen shows an em dash); nothing here invents a value.
import { targetLevel } from "@aerobeat/web-gameplay";

/** Chart stars (Easy 2 .. Expert+ 6) to the label athletes see (Derrick Dec 28). */
const DIFFICULTY_LABELS = Object.freeze({ 2: "Easy", 3: "Medium", 4: "Hard", 5: "Expert", 6: "Expert+" });
/** The chart auto difficulty starts on for a blended rating R, or null when unknown. @param {unknown} blended */
export function recommendedDifficulty(blended) {
  return typeof blended === "number" && Number.isFinite(blended) ? DIFFICULTY_LABELS[targetLevel(blended)] ?? null : null;
}
/** Flow or Boxing, whichever has more play time over 30 days (GET /v1/rating playSeconds30d), or null. @param {unknown} seconds */
export function favoriteMode(seconds) {
  if (!seconds || typeof seconds !== "object") return null;
  const total = (/** @type {string} */ mode) => Object.entries(seconds).reduce((sum, [key, n]) => key.startsWith(`${mode}-`) && Number.isFinite(n) && n > 0 ? sum + n : sum, 0);
  const flow = total("flow"), boxing = total("boxing");
  return flow === 0 && boxing === 0 ? null : flow >= boxing ? "Flow" : "Boxing";
}

/** Weeks shown in the weekly workout-time chart. */
export const PROGRESS_WEEKS = 12;

/** The server's day for a time: 05:00 UTC boundary (bsgen dayOf), as "YYYY-MM-DD". @param {number} t */
export const serverDay = (t) => new Date(t - 5 * 3_600_000).toISOString().slice(0, 10);

/** ISO week key "2026-W49" (Monday start) for a "YYYY-MM-DD" day, matching the server's weekOf. @param {string} d */
export function isoWeek(d) {
  const t = new Date(`${d}T00:00:00Z`); const dow = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dow + 3); // Thursday decides the year
  const y = t.getUTCFullYear(), first = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((t.getTime() - first.getTime()) / 86_400_000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}

/**
 * Minutes for the last `count` server ISO weeks, oldest first, ending with the server's current week.
 * Missing weeks are 0. Weeks follow the server's day boundary, not the browser's zone, so the bars
 * match the keys GET /v1/me/trends files plays under.
 * @param {unknown} weeks GET /v1/me/trends `weeks` ([{week, minutes}]). @param {number} now Epoch ms.
 * @returns {number[] | null} null when the response has no week list.
 */
export function weeklyMinutes(weeks, now = Date.now(), count = PROGRESS_WEEKS) {
  if (!Array.isArray(weeks)) return null;
  const byWeek = new Map();
  for (const w of weeks) if (typeof w?.week === "string" && Number.isFinite(w.minutes) && w.minutes >= 0) byWeek.set(w.week, w.minutes);
  const today = Date.parse(`${serverDay(now)}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => byWeek.get(isoWeek(new Date(today - 7 * (count - 1 - i) * 86_400_000).toISOString().slice(0, 10))) ?? 0);
}

const finite = (/** @type {unknown} */ n) => typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;

/**
 * Display progress from what is known now. `server` is GET /v1/me progress; `reads` holds the
 * extra reads (undefined while loading). Server calories win over the browser-local estimate.
 * With GET /v1/me/stats (`reads.stats`), its time, workouts, streaks and weekly minutes are used
 * for every athlete; streak fields exist only then (the screen adds two tiles for them).
 * @param {{server?: any, localCalories?: number | null, paid: boolean, reads?: {stats?: boolean, minutes?: number | null, workouts?: number | null, recommended?: string | null, favorite?: string | null, weeks?: number[] | null, trendsFailed?: boolean, currentStreakDays?: number | null, bestStreakDays?: number | null}}} input
 */
export function accountProgressView({ server, localCalories = null, paid, reads }) {
  const stats = Boolean(reads?.stats);
  return {
    lifetimeWorkoutMinutes: stats ? finite(reads?.minutes) : finite(server?.lifetimeWorkoutMinutes),
    completedWorkouts: finite(reads?.workouts),
    estimatedCalories: finite(server?.lifetimeEstimatedCalories) ?? finite(localCalories),
    recommendedDifficulty: reads?.recommended ?? null,
    favoriteMode: reads?.favorite ?? null,
    ...(stats ? { currentStreakDays: finite(reads?.currentStreakDays), bestStreakDays: finite(reads?.bestStreakDays) } : {}),
    weeklyMinutes: stats || paid ? reads?.weeks ?? null : null,
    // Locked only once we know there is no stats route and the athlete is not Pro (loading shows '—').
    trendsLocked: Boolean(reads) && !stats && !paid,
    trendsUnavailable: Boolean(reads && !stats && paid && reads.trendsFailed),
  };
}

/** The browser's IANA zone, or null. */
function zone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } }

/**
 * Read progress. GET /v1/me/stats first (all signed-in athletes); the recommended difficulty and favorite mode always come from
 * GET /v1/rating in parallel. If stats is not 200 (today the live API answers 400 "no route"; 404 also) or the network
 * fails, fall back to GET /v1/me/achievements and (Pro only) GET /v1/me/trends. Each failure leaves only
 * that fact unknown. `request` is auth.api.request (resolves {status, body}; 404 resolves, others throw).
 * @param {(path: string) => Promise<{status: number, body: any}>} request
 * @param {{paid: boolean, now?: number, tz?: string | null}} options now is epoch ms.
 */
export async function readAccountProgress(request, { paid, now = Date.now(), tz = zone() }) {
  const ok = async (/** @type {string} */ path) => { const { status, body } = await request(path); if (status !== 200) throw new Error(`${path} ${status}`); return body; };
  const query = `?${tz ? `tz=${encodeURIComponent(tz)}&` : ""}weeks=${PROGRESS_WEEKS}`;
  const [stats, rating] = await Promise.allSettled([ok(`/v1/me/stats${query}`), ok("/v1/rating")]);
  // bfbg.47: the rating gives the recommended chart (from the blended R) and the most-played mode.
  const recommended = rating.status === "fulfilled" ? recommendedDifficulty(rating.value?.blended) : null;
  const favorite = rating.status === "fulfilled" ? favoriteMode(rating.value?.playSeconds30d) : null;
  if (stats.status === "fulfilled" && stats.value && typeof stats.value === "object") {
    const s = stats.value;
    return {
      stats: true, recommended, favorite,
      minutes: finite(s.totalWorkoutMinutes), workouts: finite(s.workoutsCompleted),
      currentStreakDays: finite(s.currentStreakDays), bestStreakDays: finite(s.bestStreakDays),
      // Server-zoned ISO weeks, oldest first and zero-filled; keep the last PROGRESS_WEEKS.
      weeks: Array.isArray(s.weeklyMinutes) ? s.weeklyMinutes.slice(-PROGRESS_WEEKS).map((/** @type {any} */ w) => finite(w?.minutes)) : null,
      trendsFailed: false,
    };
  }
  const [achievements, trends] = await Promise.allSettled([
    ok("/v1/me/achievements"), paid ? ok("/v1/me/trends") : Promise.resolve(null)]);
  const weeks = trends.status === "fulfilled" && trends.value ? weeklyMinutes(trends.value.weeks, now) : null;
  return {
    stats: false, recommended, favorite,
    workouts: achievements.status === "fulfilled" ? finite(achievements.value?.completedWorkouts) : null,
    weeks,
    trendsFailed: paid && weeks === null,
  };
}
