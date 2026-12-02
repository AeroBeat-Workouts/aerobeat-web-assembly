// @ts-check
// Athlete score dev mode overlay (plan .plans/2026-12-01-athlete-score.md section 5 "Dev mode", Bead
// aerobeat-web-assembly-3r8t.6). Admin and dev accounts only: the host calls element.setDevMode(me.devMode)
// from /v1/me. During Play it shows the hidden athlete-score numbers. It only reads element.athleteScoreDebug;
// it never sets a rating or a level.

/** The four internal ratings in display order. */
const RATING_KEYS = Object.freeze(["flow-webcam", "flow-vr", "boxing-webcam", "boxing-vr"]);
/** Controller decisions and switches kept in the rolling log. */
export const athleteDevLogLength = 8;
/** Longest line the VR panel takes (renderer setXrDevPanel). */
export const athleteDevLineMaxChars = 72;

/**
 * `?dev=1` turns dev mode on only on a dev build or a local host; everywhere else the host's
 * /v1/me devMode is the only switch.
 * @param {{search: string, hostname: string} | null | undefined} location
 * @param {boolean} devBuild
 */
export function devModeFromUrl(location, devBuild) {
  if (!location) return false;
  let wanted = false;
  try { wanted = new URLSearchParams(location.search).get("dev") === "1"; } catch { return false; }
  if (!wanted) return false;
  return devBuild || ["localhost", "127.0.0.1", "[::1]", "::1"].includes(location.hostname) || location.hostname.endsWith(".localhost");
}

/** @param {number} R */
const r100 = (R) => String(Math.round(R * 100));
/** @param {string} text */
const clip = (text) => (text.length > athleteDevLineMaxChars ? `${text.slice(0, athleteDevLineMaxChars - 1)}…` : text);
/** @param {string} line */
const barOf = (line) => { const match = /^bar (\d+):/u.exec(line); return match ? Number(match[1]) : -1; };

/**
 * Controller decisions plus the run's switch outcomes, in bar order (a switch after the decision that asked
 * for it), last `athleteDevLogLength` entries.
 * @param {{controllerDecisions?: readonly string[], log?: readonly string[]}} song
 */
export function athleteDevLog(song) {
  const decisions = (song.controllerDecisions ?? []).map((line, index) => ({ line, bar: barOf(line), order: index }));
  const switches = (song.log ?? []).filter((line) => /^bar \d+: (switched|switch to)|not loaded$/u.test(line)).map((line, index) => ({ line, bar: barOf(line), order: 10000 + index }));
  return [...decisions, ...switches].sort((a, b) => a.bar - b.bar || a.order - b.order).slice(-athleteDevLogLength).map((entry) => entry.line);
}

/**
 * The overlay text, one string per line (at most 18 lines of at most 72 characters).
 * @param {{
 *   ratings: Readonly<Record<string, {R: number, sigma: number, sections: number}>>,
 *   blended: {blendedR: number, score0to100: number},
 *   note?: string | null,
 *   song: null | {
 *     ratingKey: string, servedDifficulty: string, servedLevel: number, controllerLevel: number,
 *     rating: {R: number, sigma: number, sections: number},
 *     nextSwitch: {to: string, switchAtMs: number} | null,
 *     nextCheck?: {bar: number, atMs: number} | null,
 *     controllerDecisions?: readonly string[], log?: readonly string[], disabled?: string | null
 *   }
 * }} debug
 * @param {{levelNames?: Readonly<Record<number, string>>}} [options]
 * @returns {string[]}
 */
export function athleteDevOverlayLines(debug, options = {}) {
  const names = options.levelNames ?? { 2: "Easy", 3: "Normal", 4: "Hard", 5: "Expert", 6: "ExpertPlus" };
  const song = debug.song;
  const lines = ["DEV athlete score (read only)"];
  for (const key of RATING_KEYS) {
    const live = song && song.ratingKey === key && !song.disabled ? song.rating : null;
    const rating = live ?? debug.ratings[key];
    const label = `${key}${live ? "*" : ""}`.padEnd(15);
    lines.push(rating ? `${label}R ${r100(rating.R).padStart(3)}  σ ${rating.sigma.toFixed(2)}  n ${rating.sections}${live ? " live" : ""}` : `${label}R   -  (no play)`);
  }
  lines.push(`blend R ${debug.blended.blendedR.toFixed(2)} (${r100(debug.blended.blendedR)})  score ${debug.blended.score0to100}/100`);
  if (!song) { lines.push(debug.note ? clip(debug.note) : "no adaptive song"); return lines.map(clip); }
  lines.push(`now ${song.servedDifficulty} (level ${song.servedLevel}), controller wants ${song.controllerLevel}`);
  if (song.disabled) lines.push(clip(song.disabled));
  else if (song.nextSwitch) lines.push(`next switch: to ${song.nextSwitch.to} at ${(song.nextSwitch.switchAtMs / 1000).toFixed(2)} s`);
  else if (song.controllerLevel !== song.servedLevel) lines.push(`next switch: to ${names[song.controllerLevel] ?? song.controllerLevel}${song.nextCheck ? ` at bar ${song.nextCheck.bar} (${(song.nextCheck.atMs / 1000).toFixed(1)} s)` : ""}`);
  else lines.push(`no switch planned${song.nextCheck ? `; next check bar ${song.nextCheck.bar} (${(song.nextCheck.atMs / 1000).toFixed(1)} s)` : ""}`);
  lines.push("log:");
  lines.push(...athleteDevLog(song));
  return lines.map(clip);
}
