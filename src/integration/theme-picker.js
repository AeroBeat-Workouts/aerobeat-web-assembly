// @ts-check
// Playlist themes and the paid-athlete theme picker for the integration build.
//
// Contract: aerobeat-web-contracts docs/decisions/theme-kit-contract.md, section "Playlist themes
// and the paid-athlete picker" (branch theme-kit-schema, commit 4c4888e). That branch is not merged
// or pinned yet, so `isThemePickerTier` and `resolvePlaylistTheme` below are small local copies
// that follow the contract text exactly. Replace them with the `@aerobeat/web-contracts` import
// once it is merged and pinned.
//
// The catalog this build publishes is src/integration/theme-catalog.json (`aerobeat/theme_catalog`
// v1): only the themes registered in this build. Only picker tiers (paid, admin) may pick a theme;
// their choice is stored under `aerobeat.athleteThemeId` and kept when they downgrade, so it comes
// back if they upgrade again.

/**
 * @typedef {{id: string, name: string, manifestUrl: string, themeVersion: string, occasion: {kind: string, from: string, to: string}, menuStyle: string, previewUrl?: string}} ThemeCatalogEntry
 * @typedef {{schema: "aerobeat/theme_catalog", version: 1, themes: readonly ThemeCatalogEntry[]}} ThemeCatalog
 * @typedef {{themeId: string, source: "athlete" | "playlist" | "default", reason: string}} ResolvedPlaylistTheme
 * @typedef {{getItem(key: string): string | null, setItem(key: string, value: string): void}} PickerStorage
 */

/** localStorage key of a picker-tier athlete's own theme choice. */
export const ATHLETE_THEME_STORAGE_KEY = "aerobeat.athleteThemeId";
/** The client's built-in theme (contract rule 3). */
export const DEFAULT_THEME_ID = "frutiger-aqua";
/** Athlete tiers (`GET /v1/me` `tier`) that may pick their own theme. Contract `themePickerTiers`. */
export const themePickerTiers = Object.freeze(["paid", "admin"]);

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
/** @param {unknown} v @returns {v is string} */
const isNonEmptyString = (v) => typeof v === "string" && v.length > 0;

/**
 * Whether an athlete with this `GET /v1/me` tier may pick their own theme in settings.
 * Guests (no tier) and `free` athletes cannot; unknown tiers cannot. (Contract copy.)
 * @param {unknown} tier
 * @returns {boolean}
 */
export function isThemePickerTier(tier) {
  return typeof tier === "string" && themePickerTiers.includes(tier);
}

/**
 * Picks the theme for a playlist. Pure; the caller supplies every input. (Contract copy.)
 *
 * 1. A picker-tier athlete's own choice wins when it is in the catalog.
 * 2. Otherwise the playlist's `themeId`, when it is in the catalog.
 * 3. Otherwise `defaultThemeId` (it need not be in the catalog).
 *
 * A choice that is not in the catalog is skipped, never an error. A free athlete's saved choice is
 * kept by the caller but ignored here.
 *
 * @param {{playlistThemeId?: string | null, athleteTier?: string | null, athleteThemeId?: string | null, catalog: ThemeCatalog | null | undefined, defaultThemeId: string}} input
 * @returns {ResolvedPlaylistTheme}
 */
export function resolvePlaylistTheme({ playlistThemeId, athleteTier, athleteThemeId, catalog, defaultThemeId }) {
  const ids = new Set(isRecord(catalog) && Array.isArray(catalog.themes) ? catalog.themes.map((t) => t.id) : []);
  const has = (/** @type {unknown} */ id) => typeof id === "string" && ids.has(id);
  /** @type {string[]} */
  const skipped = [];
  if (isNonEmptyString(athleteThemeId)) {
    if (!isThemePickerTier(athleteTier)) skipped.push(`athlete choice "${athleteThemeId}" ignored: tier ${athleteTier ?? "guest"} cannot pick themes`);
    else if (has(athleteThemeId)) return Object.freeze({ themeId: athleteThemeId, source: /** @type {const} */ ("athlete"), reason: `athlete (${athleteTier}) chose "${athleteThemeId}"` });
    else skipped.push(`athlete choice "${athleteThemeId}" is not in the catalog`);
  }
  if (isNonEmptyString(playlistThemeId)) {
    if (has(playlistThemeId)) return Object.freeze({ themeId: playlistThemeId, source: /** @type {const} */ ("playlist"), reason: [`playlist names "${playlistThemeId}"`, ...skipped].join("; ") });
    skipped.push(`playlist theme "${playlistThemeId}" is not in the catalog`);
  }
  return Object.freeze({ themeId: defaultThemeId, source: /** @type {const} */ ("default"), reason: ["default theme", ...(skipped.length ? skipped : ["no athlete or playlist theme"])].join("; ") });
}

/**
 * The athlete's saved theme choice, whatever their tier (a free athlete's choice is kept).
 * @param {PickerStorage | null} storage
 * @returns {string | null}
 */
export function readAthleteThemeId(storage) {
  try { return storage?.getItem(ATHLETE_THEME_STORAGE_KEY) || null; } catch { return null; }
}

/**
 * Saves a picker-tier athlete's choice. Returns false (and saves nothing) for other tiers or a
 * theme that is not in the catalog.
 * @param {PickerStorage | null} storage @param {{tier: string | null, themeId: string, catalog: ThemeCatalog}} choice
 * @returns {boolean}
 */
export function saveAthleteThemeId(storage, { tier, themeId, catalog }) {
  if (!isThemePickerTier(tier) || !catalog.themes.some((t) => t.id === themeId)) return false;
  try { storage?.setItem(ATHLETE_THEME_STORAGE_KEY, themeId); } catch { /* storage blocked: the switch still happens */ }
  return true;
}

/**
 * The Settings place: one item per catalog theme. Picker tiers see "Current theme" / "Switch
 * theme"; guests and free athletes see every theme locked ("Premium").
 * @param {{catalog: ThemeCatalog, tier: string | null, currentId: string}} input
 * @returns {{title: string, lines: string[], items: {title: string, sub: string, action: "theme", themeId: string, locked: boolean}[]}}
 */
export function settingsPlaceSpec({ catalog, tier, currentId }) {
  const picker = isThemePickerTier(tier);
  const current = catalog.themes.find((t) => t.id === currentId);
  return {
    title: "Settings",
    lines: ["Theme", current?.name ?? currentId],
    items: catalog.themes.map((t) => ({
      title: t.name,
      sub: !picker ? "Premium" : t.id === currentId ? "Current theme" : "Switch theme",
      action: "theme", themeId: t.id, locked: !picker
    }))
  };
}
