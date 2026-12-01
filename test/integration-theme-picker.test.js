// @ts-check
// Integration build, playlist themes and the paid-athlete picker (src/integration/theme-picker.js).
// Contract: @aerobeat/web-contracts/theme-kit-contracts (aerobeat-web-contracts main 2bf1578,
// docs/decisions/theme-kit-contract.md "Playlist themes and the paid-athlete picker").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isThemeCatalog, themeCatalogProblems } from "@aerobeat/web-contracts/theme-kit-contracts";
import { ATHLETE_THEME_STORAGE_KEY, DEFAULT_THEME_ID, isThemePickerTier, readAthleteThemeId, resolvePlaylistTheme, saveAthleteThemeId, settingsPlaceSpec } from "../src/integration/theme-picker.js";

/** @type {import("../src/integration/theme-picker.js").ThemeCatalog} */
const catalog = JSON.parse(readFileSync(new URL("../src/integration/theme-catalog.json", import.meta.url), "utf8"));

/** In-memory localStorage stand-in. */
function memoryStorage() {
  /** @type {Map<string, string>} */
  const data = new Map();
  return { data, getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); } };
}

test("the bundled catalog satisfies the contract and lists only this build's themes", () => {
  assert.deepEqual(themeCatalogProblems(catalog), []);
  assert.equal(isThemeCatalog(catalog), true);
  assert.deepEqual(catalog.themes.map((t) => t.id), ["frutiger-aqua", "frutiger-aero"]);
  assert.ok(catalog.themes.some((t) => t.id === DEFAULT_THEME_ID));
  // The rules bite: a bad catalog is reported.
  assert.ok(themeCatalogProblems({ ...catalog, themes: [...catalog.themes, { ...catalog.themes[0] }] }).some((p) => /listed twice/u.test(p)));
  assert.ok(themeCatalogProblems({ ...catalog, themes: [{ ...catalog.themes[0], id: "Frutiger Aqua", menuStyle: "tiles" }] }).length >= 2);
});

test("picker tiers: paid and admin only", () => {
  assert.equal(isThemePickerTier("paid"), true);
  assert.equal(isThemePickerTier("admin"), true);
  for (const tier of ["free", null, undefined, "", "PAID", "gold"]) assert.equal(isThemePickerTier(tier), false, String(tier));
});

test("resolution: athlete choice > playlist theme > default", () => {
  const base = { catalog, defaultThemeId: DEFAULT_THEME_ID };
  const athlete = resolvePlaylistTheme({ ...base, athleteTier: "paid", athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aqua" });
  assert.deepEqual([athlete.themeId, athlete.source], ["frutiger-aero", "athlete"]);
  const playlist = resolvePlaylistTheme({ ...base, athleteTier: "paid", athleteThemeId: null, playlistThemeId: "frutiger-aero" });
  assert.deepEqual([playlist.themeId, playlist.source], ["frutiger-aero", "playlist"]);
  const fallback = resolvePlaylistTheme({ ...base, athleteTier: null, athleteThemeId: null, playlistThemeId: null });
  assert.deepEqual([fallback.themeId, fallback.source, fallback.reason], [DEFAULT_THEME_ID, "default", "default theme; no athlete or playlist theme"]);
  // The default need not be in the catalog.
  assert.equal(resolvePlaylistTheme({ catalog, defaultThemeId: "built-in" }).themeId, "built-in");
});

test("resolution: unknown ids are skipped, never an error; reason names them", () => {
  const athleteUnknown = resolvePlaylistTheme({ catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "admin", athleteThemeId: "winter-holidays", playlistThemeId: "frutiger-aero" });
  assert.deepEqual([athleteUnknown.themeId, athleteUnknown.source], ["frutiger-aero", "playlist"]);
  assert.match(athleteUnknown.reason, /"winter-holidays" is not in the catalog/u);
  const both = resolvePlaylistTheme({ catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "paid", athleteThemeId: "retired", playlistThemeId: "typo-theme" });
  assert.deepEqual([both.themeId, both.source], [DEFAULT_THEME_ID, "default"]);
  assert.match(both.reason, /"retired" is not in the catalog.*"typo-theme" is not in the catalog/u);
  // No catalog loaded: everything is skipped.
  assert.equal(resolvePlaylistTheme({ catalog: null, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "paid", athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aero" }).source, "default");
});

test("a free athlete's saved choice is ignored, not deleted, and returns on upgrade", () => {
  const storage = memoryStorage();
  assert.equal(saveAthleteThemeId(storage, { tier: "paid", themeId: "frutiger-aero", catalog }), true);
  assert.equal(storage.data.get(ATHLETE_THEME_STORAGE_KEY), "frutiger-aero");
  // Downgraded to free: ignored by resolution, still stored, and a free pick saves nothing.
  const free = resolvePlaylistTheme({ catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "free", athleteThemeId: readAthleteThemeId(storage), playlistThemeId: null });
  assert.deepEqual([free.themeId, free.source], [DEFAULT_THEME_ID, "default"]);
  assert.match(free.reason, /athlete choice "frutiger-aero" ignored: tier free cannot pick themes/u);
  assert.equal(saveAthleteThemeId(storage, { tier: "free", themeId: "frutiger-aqua", catalog }), false);
  assert.equal(saveAthleteThemeId(storage, { tier: null, themeId: "frutiger-aqua", catalog }), false);
  assert.equal(readAthleteThemeId(storage), "frutiger-aero");
  // Guest wording.
  assert.match(resolvePlaylistTheme({ catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: null, athleteThemeId: "frutiger-aero" }).reason, /tier guest cannot pick/u);
  // Upgrade again: the choice is back.
  assert.equal(resolvePlaylistTheme({ catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "paid", athleteThemeId: readAthleteThemeId(storage) }).themeId, "frutiger-aero");
  // A paid pick of a theme outside the catalog saves nothing.
  assert.equal(saveAthleteThemeId(storage, { tier: "paid", themeId: "winter-holidays", catalog }), false);
});

test("Settings place: locked (Premium) for guests and free athletes, pickable for paid", () => {
  for (const tier of [null, "free"]) {
    const place = settingsPlaceSpec({ catalog, tier, currentId: "frutiger-aqua" });
    assert.deepEqual(place.items.map((it) => [it.themeId, it.sub, it.locked]), [["frutiger-aqua", "Premium", true], ["frutiger-aero", "Premium", true]]);
    assert.deepEqual(place.lines, ["Theme", "Frutiger Aqua"]);
  }
  const paid = settingsPlaceSpec({ catalog, tier: "paid", currentId: "frutiger-aero" });
  assert.deepEqual(paid.items.map((it) => [it.title, it.sub, it.locked]), [["Frutiger Aqua", "Switch theme", false], ["Frutiger Aero", "Current theme", false]]);
});
