// @ts-check
// Theme award locks for Settings -> Theme. The server's GET /v1/me/achievements is the only
// source of "earned"; the client never guesses an award. Theme ids are the catalog/registry
// ids, which are the same ids the server uses in reward.id and earnedThemeIds.
import { DEFAULT_THEME_ID, isThemePickerTier } from "./theme-picker.js";

const DAY_MS = 86400000;

/**
 * Display-only fallback for guests and failed/loading reads. It never marks anything earned.
 * @type {Readonly<Record<string, Readonly<{achievementId: string, name: string, howTo: string}>>>}
 */
export const GUEST_THEME_LOCKS = Object.freeze({
  "frutiger-aero": Object.freeze({ achievementId: "aero", name: "Aero", howTo: "Complete 5 workouts" }),
  "winter-holidays": Object.freeze({ achievementId: "winter-visitor", name: "Winter Visitor", howTo: "Do any workout Dec 18 – Dec 26" }),
  "new-years": Object.freeze({ achievementId: "midnight-mover", name: "Midnight Mover", howTo: "Do any workout Dec 28 – Jan 2" }),
});

const dayLabel = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });

// Anchor recurring month-days in a leap year, formatted in UTC to avoid shifting the label.
function monthDayLabel(value) {
  if (typeof value !== 'string' || !/^\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`2000-${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(5, 10) === value ? dayLabel.format(date) : null;
}

/** Both local dates are inclusive, even when the window crosses New Year. */
export function localWindowHowTo(window) {
  const from = monthDayLabel(window?.fromDate), to = monthDayLabel(window?.toDate);
  return from && to ? `Do any workout ${from} – ${to}` : null;
}

function windowHowTo(window) {
  const local = localWindowHowTo(window);
  if (local) return local;
  // During rollout, the old UTC window has an exclusive `to`.
  const from = Date.parse(window?.from), to = Date.parse(window?.to);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null;
  return `Do any workout ${dayLabel.format(from)} – ${dayLabel.format(to - DAY_MS)}`;
}

/** Lock details for one unearned theme from its server achievement. */
function serverLock(themeId, achievement, completedWorkouts) {
  const fallback = GUEST_THEME_LOCKS[themeId];
  const count = achievement?.requirement?.completedWorkouts;
  const counted = Number.isInteger(count) && count > 0;
  const howTo = counted ? `Complete ${count} workout${count === 1 ? "" : "s"}` : windowHowTo(achievement?.window) ?? fallback?.howTo ?? "";
  return {
    achievementId: typeof achievement?.id === "string" ? achievement.id : fallback?.achievementId ?? "",
    name: typeof achievement?.name === "string" ? achievement.name : fallback?.name ?? "",
    howTo,
    ...(counted && Number.isFinite(completedWorkouts) ? { progress: `${Math.min(Math.max(0, completedWorkouts), count)} of ${count}` } : {}),
  };
}

/**
 * The athlete's award facts, or null when unknown (guest, loading, failed, or another account).
 * @param {{owner: unknown, status: string, body?: any} | null | undefined} awards
 * @param {unknown} owner current signed-in athlete
 */
export function knownThemeAwards(awards, owner) {
  if (!owner || !awards || awards.owner !== owner || awards.status !== "ready") return null;
  const body = awards.body ?? {};
  return {
    earnedThemeIds: Array.isArray(body.earnedThemeIds) ? body.earnedThemeIds.filter((id) => typeof id === "string") : [],
    canEquipRewards: body.canEquipRewards === true,
    completedWorkouts: Number.isFinite(body.completedWorkouts) ? body.completedWorkouts : null,
    achievements: Array.isArray(body.achievements) ? body.achievements : [],
  };
}

/**
 * Adds `lock` and `proLocked` to published theme rows. Aqua (the default) is always earned.
 * Unknown awards (guest, loading, failed) lock every non-default theme; only a guest gets signIn:true.
 * @param {ReadonlyArray<{id: string}>} rows
 * @param {{tier: string | null, awards: ReturnType<typeof knownThemeAwards>, signedIn?: boolean}} facts
 */
export function themeLockRows(rows, { tier, awards, signedIn = false }) {
  const proLocked = awards ? !awards.canEquipRewards : !isThemePickerTier(tier);
  return rows.map((row) => {
    if (row.id === DEFAULT_THEME_ID) return { ...row, locked: false, proLocked: false };
    if (awards?.earnedThemeIds.includes(row.id)) return { ...row, locked: false, proLocked };
    const lock = awards
      ? serverLock(row.id, awards.achievements.find((a) => a?.reward?.kind === "theme" && a.reward.id === row.id), awards.completedWorkouts)
      : { ...(GUEST_THEME_LOCKS[row.id] ?? { achievementId: "", name: "", howTo: "" }), ...(signedIn ? {} : { signIn: true }) };
    return { ...row, locked: true, proLocked, lock };
  });
}

/** Whether a saved theme may still be worn: unknown awards keep the saved choice. */
export function themeEquippable(themeId, awards) {
  return !themeId || themeId === DEFAULT_THEME_ID || !awards || awards.earnedThemeIds.includes(themeId);
}
