// @ts-check
// bfbg.36 Account "Your progress": read only data the server already has, in parallel.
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
 * @param {{server?: any, localCalories?: number | null, paid: boolean, reads?: {workouts?: number | null, score?: number | null, weeks?: number[] | null, trendsFailed?: boolean}}} input
 */
export function accountProgressView({ server, localCalories = null, paid, reads = {} }) {
  return {
    lifetimeWorkoutMinutes: finite(server?.lifetimeWorkoutMinutes),
    completedWorkouts: finite(reads.workouts),
    estimatedCalories: finite(server?.lifetimeEstimatedCalories) ?? finite(localCalories),
    athleteScore: finite(reads.score),
    weeklyMinutes: paid ? reads.weeks ?? null : null,
    trendsLocked: !paid,
    trendsUnavailable: Boolean(paid && reads.trendsFailed),
  };
}

/**
 * Read workouts, athlete score and (Pro) weekly trends in parallel. Each failure leaves only
 * that fact unknown. `request` is auth.api.request (resolves {status, body}).
 * @param {(path: string) => Promise<{status: number, body: any}>} request
 * @param {{paid: boolean, now?: Date}} options
 */
export async function readAccountProgress(request, { paid, now = new Date() }) {
  const ok = async (/** @type {string} */ path) => { const { status, body } = await request(path); if (status !== 200) throw new Error(`${path} ${status}`); return body; };
  const [achievements, rating, trends] = await Promise.allSettled([
    ok("/v1/me/achievements"), ok("/v1/rating"), paid ? ok("/v1/me/trends") : Promise.resolve(null)]);
  const weeks = trends.status === "fulfilled" && trends.value ? weeklyMinutes(trends.value.weeks, now) : null;
  return {
    workouts: achievements.status === "fulfilled" ? finite(achievements.value?.completedWorkouts) : null,
    score: rating.status === "fulfilled" ? finite(rating.value?.score) : null,
    weeks,
    trendsFailed: paid && weeks === null,
  };
}
