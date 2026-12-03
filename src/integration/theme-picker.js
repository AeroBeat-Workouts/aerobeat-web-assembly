// @ts-check
// Playlist themes and the paid-athlete theme picker for the integration build.
//
// Contract: @aerobeat/web-contracts/theme-kit-contracts (aerobeat-web-contracts main c0c5d75,
// docs/decisions/theme-kit-contract.md "Playlist themes and the paid-athlete picker"):
// isThemePickerTier and themeCatalogProblems come from there; this module adds the host's storage,
// Settings helpers and optional personal-reward eligibility around the contract resolver.
// resolveTheme: home and menus show a paid athlete's
// personal theme (free and guests: the default); playing a playlist shows the playlist's theme
// (paid athletes can turn that off per playlist; the toggle UI is not built yet, so it is on).
// Catalog previewUrl: theme-previews/<id>.jpg, 640x360 home shots committed under
// src/integration/theme-previews/ and shipped next to the page (the pinned theme packages have no
// manifest preview yet; replace them with the theme's own `preview` when its pin carries one).
//
// The catalog this build publishes is src/integration/theme-catalog.json (`aerobeat/theme_catalog`
// v1): only the themes registered in this build. Only picker tiers (paid, admin) may pick a theme;
// their choice is stored under `aerobeat.athleteThemeId` and kept when they downgrade, so it comes
// back if they upgrade again.
import { isThemePickerTier, resolveTheme as resolveContractTheme, themeCatalogProblems, themePickerTiers } from "@aerobeat/web-contracts/theme-kit-contracts";

export { isThemePickerTier, themeCatalogProblems, themePickerTiers };

/**
 * @typedef {import("@aerobeat/web-contracts/theme-kit-contracts").ThemeCatalog} ThemeCatalog
 * @typedef {import("@aerobeat/web-contracts/theme-kit-contracts").ResolvedTheme} ResolvedTheme
 * @typedef {{getItem(key: string): string | null, setItem(key: string, value: string): void}} PickerStorage
 * @typedef {{rewardThemeIds?: readonly string[] | null, earnedThemeIds?: readonly string[] | null}} RewardEligibility
 * Caller supplies reward classification and current account's server-earned theme IDs. Missing/null
 * earned IDs (loading or failed read) unlock nothing. Omit reward metadata for legacy behavior.
 */

/**
 * @param {RewardEligibility} eligibility @param {string} themeId
 * @returns {boolean}
 */
function isUnearnedReward({ rewardThemeIds, earnedThemeIds }, themeId) {
  return !!rewardThemeIds?.includes(themeId) && !earnedThemeIds?.includes(themeId);
}

/**
 * Filter only unavailable personal rewards; the contract still owns tier and playlist precedence.
 * This never deletes the saved hint or restricts a playlist-provided theme.
 * @param {Parameters<typeof resolveContractTheme>[0] & RewardEligibility} input
 * @returns {ResolvedTheme}
 */
export function resolveTheme(input) {
  const athleteThemeId = input.athleteThemeId;
  return resolveContractTheme(athleteThemeId && isUnearnedReward(input, athleteThemeId)
    ? { ...input, athleteThemeId: null }
    : input);
}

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
 * Saves a picker-tier athlete's choice. Reward themes also require current server-earned IDs.
 * Returns false (and saves nothing) for unavailable choices or themes outside the catalog.
 * @param {PickerStorage | null} storage @param {{tier: string | null, themeId: string, catalog: ThemeCatalog} & RewardEligibility} choice
 * @returns {boolean}
 */
export function saveAthleteThemeId(storage, choice) {
  const { tier, themeId, catalog } = choice;
  if (!isThemePickerTier(tier) || isUnearnedReward(choice, themeId) || !catalog.themes.some((t) => t.id === themeId)) return false;
  try { storage?.setItem(ATHLETE_THEME_STORAGE_KEY, themeId); } catch { /* storage blocked: the switch still happens */ }
  return true;
}

/**
 * The Settings place: one item per catalog theme. Picker tiers see "Current theme" / "Switch
 * theme"; guests and free athletes see baseline themes locked ("Premium"). Rewards distinguish
 * "Not earned" from "Earned / Pro required"; only earned picker-tier choices are unlocked.
 * @param {{catalog: ThemeCatalog, tier: string | null, currentId: string} & RewardEligibility} input
 * @returns {{title: string, lines: string[], items: {title: string, sub: string, action: "theme", themeId: string, locked: boolean}[]}}
 */
export function settingsPlaceSpec(input) {
  const { catalog, tier, currentId, rewardThemeIds } = input;
  const picker = isThemePickerTier(tier);
  const current = catalog.themes.find((t) => t.id === currentId);
  return {
    title: "Settings",
    lines: ["Theme", current?.name ?? currentId],
    items: catalog.themes.map((t) => {
      const unearned = isUnearnedReward(input, t.id);
      return {
        title: t.name,
        sub: unearned ? "Not earned" : !picker
          ? rewardThemeIds?.includes(t.id) ? "Earned / Pro required" : "Premium"
          : t.id === currentId ? "Current theme" : "Switch theme",
        action: /** @type {const} */ ("theme"), themeId: t.id, locked: !picker || unearned
      };
    })
  };
}

/** localStorage key of the per-playlist "Play in this playlist's theme" choices: {playlistId: boolean}. */
export const PLAYLIST_THEME_TOGGLE_STORAGE_KEY = "aerobeat.playInPlaylistTheme";

/**
 * @param {PickerStorage | null} storage
 * @returns {Record<string, boolean>}
 */
function readToggleMap(storage) {
  try {
    const value = JSON.parse(storage?.getItem(PLAYLIST_THEME_TOGGLE_STORAGE_KEY) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

/**
 * The athlete's "Play in this playlist's theme" choice for a playlist: true/false when they set
 * it, undefined when not (resolveTheme then uses the contract default, on). Kept whatever the
 * tier, like the personal theme.
 * @param {PickerStorage | null} storage @param {string} playlistId
 * @returns {boolean | undefined}
 */
export function readPlaylistThemeToggle(storage, playlistId) {
  const value = readToggleMap(storage)[playlistId];
  return typeof value === "boolean" ? value : undefined;
}

/**
 * Saves a picker-tier athlete's toggle for one playlist. Returns false (saves nothing) for other tiers.
 * @param {PickerStorage | null} storage @param {{tier: string | null, playlistId: string, on: boolean}} choice
 * @returns {boolean}
 */
export function savePlaylistThemeToggle(storage, { tier, playlistId, on }) {
  if (!isThemePickerTier(tier) || !playlistId) return false;
  const map = readToggleMap(storage);
  map[playlistId] = on;
  try { storage?.setItem(PLAYLIST_THEME_TOGGLE_STORAGE_KEY, JSON.stringify(map)); } catch { /* storage blocked */ }
  return true;
}
