// @ts-check
// bfbg.36 Account "Your progress": read only data the server already has, in parallel.
// Prefers GET /v1/me/stats; falls back to the older per-fact routes while it is not deployed.
// Unknown stays null (the screen shows an em dash); nothing here invents a value.

/** Weeks shown in the weekly workout-time chart. */
export const PROGRESS_WEEKS = 12;

/** ISO week key "2026-W49" (Monday start), matching the server's weekOf. @param {Date} date */
export function isoWeek(date) {
  const t = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dow = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dow + 3); // Thursday decides the year
  const y = t.getUTCFullYear(), first = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((t.getTime() - first.getTime()) / 86_400_000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}

/**
 * Minutes for the last `count` ISO weeks, oldest first, ending with this week. Missing weeks are 0.
 * @param {unknown} weeks GET /v1/me/trends `weeks` ([{week, minutes}]). @param {Date} now
 * @returns {number[] | null} null when the response has no week list.
 */
export function weeklyMinutes(weeks, now = new Date(), count = PROGRESS_WEEKS) {
  if (!Array.isArray(weeks)) return null;
  const byWeek = new Map();
  for (const w of weeks) if (typeof w?.week === "string" && Number.isFinite(w.minutes) && w.minutes >= 0) byWeek.set(w.week, w.minutes);
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * (count - 1 - i));
    return byWeek.get(isoWeek(day)) ?? 0;
  });
}

const finite = (/** @type {unknown} */ n) => typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : null;

/**
 * Display progress from what is known now. `server` is GET /v1/me progress; `reads` holds the
 * extra reads (undefined while loading). Server calories win over the browser-local estimate.
 * With GET /v1/me/stats (`reads.stats`), its time, workouts, streaks and weekly minutes are used
 * for every athlete; streak fields exist only then (the screen adds two tiles for them).
 * @param {{server?: any, localCalories?: number | null, paid: boolean, reads?: {stats?: boolean, minutes?: number | null, workouts?: number | null, score?: number | null, weeks?: number[] | null, trendsFailed?: boolean, currentStreakDays?: number | null, bestStreakDays?: number | null}}} input
 */
export function accountProgressView({ server, localCalories = null, paid, reads }) {
  const stats = Boolean(reads?.stats);
  return {
    lifetimeWorkoutMinutes: stats ? finite(reads?.minutes) : finite(server?.lifetimeWorkoutMinutes),
    completedWorkouts: finite(reads?.workouts),
    estimatedCalories: finite(server?.lifetimeEstimatedCalories) ?? finite(localCalories),
    athleteScore: finite(reads?.score),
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
 * Read progress. GET /v1/me/stats first (all signed-in athletes); the athlete score always comes from
 * GET /v1/rating in parallel. If stats is not 200 (today the live API answers 400 "no route"; 404 also) or the network
 * fails, fall back to GET /v1/me/achievements and (Pro only) GET /v1/me/trends. Each failure leaves only
 * that fact unknown. `request` is auth.api.request (resolves {status, body}; 404 resolves, others throw).
 * @param {(path: string) => Promise<{status: number, body: any}>} request
 * @param {{paid: boolean, now?: Date, tz?: string | null}} options
 */
export async function readAccountProgress(request, { paid, now = new Date(), tz = zone() }) {
  const ok = async (/** @type {string} */ path) => { const { status, body } = await request(path); if (status !== 200) throw new Error(`${path} ${status}`); return body; };
  const query = `?${tz ? `tz=${encodeURIComponent(tz)}&` : ""}weeks=${PROGRESS_WEEKS}`;
  const [stats, rating] = await Promise.allSettled([ok(`/v1/me/stats${query}`), ok("/v1/rating")]);
  const score = rating.status === "fulfilled" ? finite(rating.value?.score) : null;
  if (stats.status === "fulfilled" && stats.value && typeof stats.value === "object") {
    const s = stats.value;
    return {
      stats: true, score,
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
    stats: false, score,
    workouts: achievements.status === "fulfilled" ? finite(achievements.value?.completedWorkouts) : null,
    weeks,
    trendsFailed: paid && weeks === null,
  };
}
