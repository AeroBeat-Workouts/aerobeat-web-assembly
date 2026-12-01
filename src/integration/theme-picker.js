// @ts-check
// Playlist themes and the paid-athlete theme picker for the integration build.
//
// Contract: @aerobeat/web-contracts/theme-kit-contracts (aerobeat-web-contracts main 2bf1578,
// docs/decisions/theme-kit-contract.md "Playlist themes and the paid-athlete picker"):
// isThemePickerTier, resolvePlaylistTheme and themeCatalogProblems come from there; this module
// adds only the host's storage and Settings helpers.
//
// The catalog this build publishes is src/integration/theme-catalog.json (`aerobeat/theme_catalog`
// v1): only the themes registered in this build. Only picker tiers (paid, admin) may pick a theme;
// their choice is stored under `aerobeat.athleteThemeId` and kept when they downgrade, so it comes
// back if they upgrade again.
import { isThemePickerTier, resolvePlaylistTheme, themeCatalogProblems, themePickerTiers } from "@aerobeat/web-contracts/theme-kit-contracts";

export { isThemePickerTier, resolvePlaylistTheme, themeCatalogProblems, themePickerTiers };

/**
 * @typedef {import("@aerobeat/web-contracts/theme-kit-contracts").ThemeCatalog} ThemeCatalog
 * @typedef {import("@aerobeat/web-contracts/theme-kit-contracts").ResolvedPlaylistTheme} ResolvedPlaylistTheme
 * @typedef {{getItem(key: string): string | null, setItem(key: string, value: string): void}} PickerStorage
 */

/** localStorage key of a picker-tier athlete's own theme choice. */
export const ATHLETE_THEME_STORAGE_KEY = "aerobeat.athleteThemeId";
/** The client's built-in theme (contract rule 3). */
export const DEFAULT_THEME_ID = "frutiger-aqua";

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
