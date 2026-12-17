// @ts-check
// Own birthday only. Year is a transient date-validation/age entry, never persisted here.

/** @param {number} year @param {number} month */
export function daysInMonth(year, month) {
  if (!Number.isInteger(year) || year < 1 || !Number.isInteger(month) || month < 1 || month > 12) return 0;
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** Known month/day without assuming a birth year. @param {{birthday?: {month?: number, day?: number} | null} | null | undefined} profile */
export function ownBirthday(profile) {
  const b = profile?.birthday;
  return b && Number.isInteger(b.month) && Number.isInteger(b.day) && b.day >= 1 && b.day <= daysInMonth(2000, b.month)
    ? { month: b.month, day: b.day } : null;
}

/** @param {{month: number, year: number, day: number | null}} draft */
export function birthdayDateError(draft) {
  const max = daysInMonth(draft.year, draft.month);
  if (!max) return "Choose a valid birth month and year.";
  if (draft.day === null) return "";
  return Number.isInteger(draft.day) && draft.day >= 1 && draft.day <= max ? "" : "Choose a valid day for that month and year.";
}

/** @param {number | null} day @param {number} direction @param {number} year @param {number} month */
export function stepBirthdayDay(day, direction, year, month) {
  const max = daysInMonth(year, month);
  if (!max) return null;
  if (day === null) return direction < 0 ? max : 1;
  return direction < 0 ? (day <= 1 ? max : Math.min(max, day - 1)) : (day >= max ? 1 : day + 1);
}

/** Never send explicit null or retain year beyond the request. @param {{month: number, year: number, day: number | null}} draft */
export function birthdayPayload(draft) {
  const error = birthdayDateError(draft);
  if (error) throw new Error(error);
  return { month: draft.month, year: draft.year, ...(draft.day === null ? {} : { day: draft.day }) };
}

/** Exact local date; no February28/March1 substitute for February29. @param {{month: number, day: number} | null} birthday @param {Date} [now] */
export function isLocalBirthday(birthday, now = new Date()) {
  return Boolean(birthday && birthday.month === now.getMonth() + 1 && birthday.day === now.getDate());
}
