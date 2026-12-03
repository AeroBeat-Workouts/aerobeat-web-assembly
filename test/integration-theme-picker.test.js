// @ts-check
// Integration build, playlist themes and the paid-athlete picker (src/integration/theme-picker.js).
// Contract: @aerobeat/web-contracts/theme-kit-contracts (aerobeat-web-contracts main c0c5d75,
// docs/decisions/theme-kit-contract.md "Playlist themes and the paid-athlete picker").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isThemeCatalog, themeCatalogProblems } from "@aerobeat/web-contracts/theme-kit-contracts";
import { ATHLETE_THEME_STORAGE_KEY, DEFAULT_THEME_ID, PLAYLIST_THEME_TOGGLE_STORAGE_KEY, isThemePickerTier, readAthleteThemeId, readPlaylistThemeToggle, resolveTheme, saveAthleteThemeId, savePlaylistThemeToggle, settingsPlaceSpec } from "../src/integration/theme-picker.js";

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

test("resolution (contract resolveTheme): home and menus use a paid athlete's personal theme, others the default", () => {
  const base = { catalog, defaultThemeId: DEFAULT_THEME_ID };
  for (const context of /** @type {const} */ (["home", "menu"])) {
    const paid = resolveTheme({ ...base, context, athleteTier: "paid", athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aqua" });
    assert.deepEqual([paid.themeId, paid.source], ["frutiger-aero", "athlete"]);
    const guest = resolveTheme({ ...base, context, athleteTier: null, athleteThemeId: "frutiger-aero" });
    assert.deepEqual([guest.themeId, guest.source], [DEFAULT_THEME_ID, "default"]);
  }
  // The default need not be in the catalog.
  assert.equal(resolveTheme({ context: "home", catalog, defaultThemeId: "built-in" }).themeId, "built-in");
});

test("resolution: playing a playlist uses its theme; with none, paid gets the personal theme, others the default", () => {
  const base = { catalog, defaultThemeId: DEFAULT_THEME_ID, context: /** @type {const} */ ("playlist") };
  const paid = resolveTheme({ ...base, athleteTier: "paid", athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aqua" });
  assert.deepEqual([paid.themeId, paid.source], ["frutiger-aqua", "playlist"]);
  const guest = resolveTheme({ ...base, athleteTier: null, playlistThemeId: "frutiger-aero" });
  assert.deepEqual([guest.themeId, guest.source], ["frutiger-aero", "playlist"]);
  const noTheme = resolveTheme({ ...base, athleteTier: "admin", athleteThemeId: "frutiger-aero", playlistThemeId: null });
  assert.deepEqual([noTheme.themeId, noTheme.source], ["frutiger-aero", "athlete"]);
  const guestNoTheme = resolveTheme({ ...base, athleteTier: null, playlistThemeId: null });
  assert.deepEqual([guestNoTheme.themeId, guestNoTheme.source], [DEFAULT_THEME_ID, "default"]);
  // Paid with the toggle off: the personal theme.
  assert.equal(resolveTheme({ ...base, athleteTier: "paid", athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aqua", playInPlaylistTheme: false }).themeId, "frutiger-aero");
});

test("resolution: unknown ids are skipped, never an error; reason names them", () => {
  const base = { catalog, defaultThemeId: DEFAULT_THEME_ID, context: /** @type {const} */ ("playlist") };
  const unknownPlaylist = resolveTheme({ ...base, athleteTier: "admin", athleteThemeId: "frutiger-aero", playlistThemeId: "winter-holidays" });
  assert.deepEqual([unknownPlaylist.themeId, unknownPlaylist.source], ["frutiger-aero", "athlete"]);
  assert.match(unknownPlaylist.reason, /"winter-holidays" is not in the catalog/u);
  const both = resolveTheme({ ...base, athleteTier: "paid", athleteThemeId: "retired", playlistThemeId: "typo-theme" });
  assert.deepEqual([both.themeId, both.source], [DEFAULT_THEME_ID, "default"]);
  assert.match(both.reason, /"typo-theme" is not in the catalog.*"retired" is not in the catalog/u);
  // No catalog loaded: everything is skipped.
  assert.equal(resolveTheme({ ...base, catalog: null, athleteTier: "paid", athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aero" }).source, "default");
});

test("a free athlete's saved choice is ignored, not deleted, and returns on upgrade", () => {
  const storage = memoryStorage();
  assert.equal(saveAthleteThemeId(storage, { tier: "paid", themeId: "frutiger-aero", catalog }), true);
  assert.equal(storage.data.get(ATHLETE_THEME_STORAGE_KEY), "frutiger-aero");
  // Downgraded to free: ignored by resolution, still stored, and a free pick saves nothing.
  const free = resolveTheme({ context: "home", catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "free", athleteThemeId: readAthleteThemeId(storage) });
  assert.deepEqual([free.themeId, free.source], [DEFAULT_THEME_ID, "default"]);
  assert.match(free.reason, /personal theme "frutiger-aero" ignored: tier free cannot pick themes/u);
  assert.equal(saveAthleteThemeId(storage, { tier: "free", themeId: "frutiger-aqua", catalog }), false);
  assert.equal(saveAthleteThemeId(storage, { tier: null, themeId: "frutiger-aqua", catalog }), false);
  assert.equal(readAthleteThemeId(storage), "frutiger-aero");
  // Guest wording.
  assert.match(resolveTheme({ context: "home", catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: null, athleteThemeId: "frutiger-aero" }).reason, /tier guest cannot pick/u);
  // Upgrade again: the choice is back.
  assert.equal(resolveTheme({ context: "home", catalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "paid", athleteThemeId: readAthleteThemeId(storage) }).themeId, "frutiger-aero");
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

test("playlist theme toggle: per playlist, paid only to set, kept whatever the tier, unset = contract default (on)", () => {
  const storage = memoryStorage();
  assert.equal(readPlaylistThemeToggle(storage, "p1"), undefined);
  assert.equal(savePlaylistThemeToggle(storage, { tier: "free", playlistId: "p1", on: false }), false);
  assert.equal(readPlaylistThemeToggle(storage, "p1"), undefined);
  assert.equal(savePlaylistThemeToggle(storage, { tier: "paid", playlistId: "p1", on: false }), true);
  assert.equal(savePlaylistThemeToggle(storage, { tier: "admin", playlistId: "p2", on: true }), true);
  assert.deepEqual(JSON.parse(storage.data.get(PLAYLIST_THEME_TOGGLE_STORAGE_KEY) ?? "{}"), { p1: false, p2: true });
  assert.equal(readPlaylistThemeToggle(storage, "p1"), false);
  const base = { context: /** @type {const} */ ("playlist"), catalog, defaultThemeId: DEFAULT_THEME_ID, athleteThemeId: "frutiger-aero", playlistThemeId: "frutiger-aqua" };
  // Paid, off: the personal theme; unset: the playlist's theme.
  assert.equal(resolveTheme({ ...base, athleteTier: "paid", playInPlaylistTheme: readPlaylistThemeToggle(storage, "p1") }).themeId, "frutiger-aero");
  assert.equal(resolveTheme({ ...base, athleteTier: "paid", playInPlaylistTheme: readPlaylistThemeToggle(storage, "p3") }).themeId, "frutiger-aqua");
  // Free: the toggle is ignored (kept), the playlist's theme plays.
  assert.equal(resolveTheme({ ...base, athleteTier: "free", playInPlaylistTheme: readPlaylistThemeToggle(storage, "p1") }).themeId, "frutiger-aqua");
  // Corrupt storage reads as unset.
  storage.setItem(PLAYLIST_THEME_TOGGLE_STORAGE_KEY, "not json");
  assert.equal(readPlaylistThemeToggle(storage, "p1"), undefined);
});

// Synthetic reward entry tests policy only; it adds no bundled theme or artwork.
const rewardId = "test-reward";
const rewardCatalog = { ...catalog, themes: [...catalog.themes, { ...catalog.themes[0], id: rewardId, name: "Test reward" }] };
const rewardMetadata = { rewardThemeIds: [rewardId] };

test("reward saves require both current picker tier and server-earned theme ID", () => {
  const storage = memoryStorage();
  storage.setItem(ATHLETE_THEME_STORAGE_KEY, "frutiger-aero");
  const choice = { catalog: rewardCatalog, themeId: rewardId, ...rewardMetadata };
  for (const tier of ["paid", "admin", "free", null]) {
    assert.equal(saveAthleteThemeId(storage, { ...choice, tier, earnedThemeIds: [] }), false);
    assert.equal(readAthleteThemeId(storage), "frutiger-aero");
  }
  for (const tier of ["free", null]) {
    assert.equal(saveAthleteThemeId(storage, { ...choice, tier, earnedThemeIds: [rewardId] }), false);
    assert.equal(readAthleteThemeId(storage), "frutiger-aero");
  }
  for (const tier of ["paid", "admin"]) {
    assert.equal(saveAthleteThemeId(storage, { ...choice, tier, earnedThemeIds: [rewardId] }), true);
    assert.equal(readAthleteThemeId(storage), rewardId);
  }
  // Recheck eligibility at save, even after an eligible picker was rendered.
  settingsPlaceSpec({ ...choice, tier: "paid", currentId: rewardId, earnedThemeIds: [rewardId] });
  assert.equal(saveAthleteThemeId(storage, { ...choice, tier: "free", earnedThemeIds: [rewardId] }), false);
  assert.equal(saveAthleteThemeId(storage, { ...choice, tier: "paid", earnedThemeIds: [] }), false);
  assert.equal(readAthleteThemeId(storage), rewardId);
});

test("reward picker distinguishes not earned, earned but Pro required, and current", () => {
  const base = { catalog: rewardCatalog, currentId: rewardId, ...rewardMetadata };
  for (const tier of ["paid", "admin", "free", null]) {
    const item = settingsPlaceSpec({ ...base, tier, earnedThemeIds: [] }).items.at(-1);
    assert.deepEqual([item?.sub, item?.locked], ["Not earned", true]);
  }
  for (const tier of ["free", null]) {
    const item = settingsPlaceSpec({ ...base, tier, earnedThemeIds: [rewardId] }).items.at(-1);
    assert.deepEqual([item?.sub, item?.locked], ["Earned / Pro required", true]);
  }
  for (const tier of ["paid", "admin"]) {
    const place = settingsPlaceSpec({ ...base, tier, earnedThemeIds: [rewardId] });
    assert.deepEqual([place.items.at(-1)?.sub, place.items.at(-1)?.locked], ["Current theme", false]);
    assert.deepEqual(place.items.slice(0, 2).map((it) => [it.sub, it.locked]), [["Switch theme", false], ["Switch theme", false]]);
    assert.equal(settingsPlaceSpec({ ...base, tier, currentId: DEFAULT_THEME_ID, earnedThemeIds: [rewardId] }).items.at(-1)?.sub, "Switch theme");
  }
});

test("reward resolution rechecks reload, revoked/failed reads and downgrade without deleting saved hint", () => {
  const storage = memoryStorage();
  assert.equal(saveAthleteThemeId(storage, { catalog: rewardCatalog, tier: "paid", themeId: rewardId, ...rewardMetadata, earnedThemeIds: [rewardId] }), true);
  for (const context of /** @type {const} */ (["home", "menu", "playlist"])) {
    const base = { context, catalog: rewardCatalog, defaultThemeId: DEFAULT_THEME_ID, athleteThemeId: readAthleteThemeId(storage), ...rewardMetadata };
    for (const tier of ["paid", "admin"]) {
      assert.equal(resolveTheme({ ...base, athleteTier: tier, earnedThemeIds: [rewardId] }).themeId, rewardId);
      for (const earnedThemeIds of [[], null, undefined]) {
        const result = resolveTheme({ ...base, athleteTier: tier, earnedThemeIds });
        assert.deepEqual([result.themeId, result.source], [DEFAULT_THEME_ID, "default"]);
        assert.equal(saveAthleteThemeId(storage, { catalog: rewardCatalog, tier, themeId: rewardId, ...rewardMetadata, earnedThemeIds }), false);
      }
    }
    for (const athleteTier of ["free", null]) {
      assert.equal(resolveTheme({ ...base, athleteTier, earnedThemeIds: [rewardId] }).themeId, DEFAULT_THEME_ID);
    }
    assert.equal(readAthleteThemeId(storage), rewardId);
    assert.equal(resolveTheme({ ...base, athleteTier: "paid", earnedThemeIds: [rewardId] }).themeId, rewardId);
  }
});

test("reward metadata filters only personal choices, never playlist-provided themes", () => {
  const base = { context: /** @type {const} */ ("playlist"), catalog: rewardCatalog, defaultThemeId: DEFAULT_THEME_ID,
    athleteThemeId: rewardId, playlistThemeId: rewardId, ...rewardMetadata, earnedThemeIds: [] };
  for (const athleteTier of [null, "free", "paid", "admin"]) {
    assert.deepEqual([resolveTheme({ ...base, athleteTier }).themeId, resolveTheme({ ...base, athleteTier }).source], [rewardId, "playlist"]);
    const off = resolveTheme({ ...base, athleteTier, playInPlaylistTheme: false });
    assert.equal(off.themeId, isThemePickerTier(athleteTier) ? DEFAULT_THEME_ID : rewardId);
  }
  assert.equal(resolveTheme({ ...base, athleteTier: "paid", playlistThemeId: "frutiger-aero" }).themeId, "frutiger-aero");
  assert.equal(resolveTheme({ ...base, athleteTier: "paid", playlistThemeId: null }).themeId, DEFAULT_THEME_ID);
});

test("omitted reward metadata preserves legacy behavior and unclassified themes remain pickable", () => {
  const storage = memoryStorage();
  assert.equal(saveAthleteThemeId(storage, { catalog: rewardCatalog, tier: "paid", themeId: rewardId }), true);
  assert.equal(resolveTheme({ context: "home", catalog: rewardCatalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "paid", athleteThemeId: rewardId }).themeId, rewardId);
  assert.equal(settingsPlaceSpec({ catalog: rewardCatalog, tier: "paid", currentId: rewardId }).items.at(-1)?.locked, false);
  for (const themeId of ["frutiger-aqua", "frutiger-aero"]) {
    assert.equal(saveAthleteThemeId(storage, { catalog: rewardCatalog, tier: "paid", themeId, ...rewardMetadata }), true);
    assert.equal(resolveTheme({ context: "home", catalog: rewardCatalog, defaultThemeId: DEFAULT_THEME_ID, athleteTier: "paid", athleteThemeId: themeId, ...rewardMetadata }).themeId, themeId);
  }
});

test("host can classify Aero as the five-workout reward while Aqua remains the default", () => {
  // Server owns the five completed-workout grant. No local count or grandfathering bypass.
  const policy = { rewardThemeIds: ["frutiger-aero"] };
  const storage = memoryStorage();
  const choice = { catalog, themeId: "frutiger-aero", ...policy };
  const home = { context: /** @type {const} */ ("home"), catalog, defaultThemeId: DEFAULT_THEME_ID,
    athleteThemeId: "frutiger-aero", ...policy };
  assert.equal(saveAthleteThemeId(storage, { ...choice, tier: "paid", earnedThemeIds: [] }), false);
  assert.equal(resolveTheme({ ...home, athleteTier: "paid", earnedThemeIds: [] }).themeId, "frutiger-aqua");
  assert.equal(settingsPlaceSpec({ catalog, tier: "paid", currentId: DEFAULT_THEME_ID, ...policy, earnedThemeIds: [] }).items[1].sub, "Not earned");
  // Pending a different approved entitlement rule, Aero uses the same paid/admin rule as rewards.
  assert.equal(saveAthleteThemeId(storage, { ...choice, tier: "free", earnedThemeIds: ["frutiger-aero"] }), false);
  assert.equal(saveAthleteThemeId(storage, { ...choice, tier: "paid", earnedThemeIds: ["frutiger-aero"] }), true);
  assert.equal(resolveTheme({ ...home, athleteTier: "paid", earnedThemeIds: ["frutiger-aero"] }).themeId, "frutiger-aero");
  assert.equal(saveAthleteThemeId(storage, { ...choice, tier: "paid", themeId: DEFAULT_THEME_ID, earnedThemeIds: [] }), true);
});

test("catalog previews: every previewUrl is a committed JPEG the build ships", () => {
  for (const t of catalog.themes) {
    const bytes = readFileSync(new URL(`../src/integration/${t.previewUrl}`, import.meta.url));
    assert.equal(t.previewUrl, `theme-previews/${t.id}.jpg`);
    assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], `${t.previewUrl} is a JPEG`);
    assert.ok(bytes.length < 300 * 1024, `${t.previewUrl} under the 300 KB preview limit`);
  }
});
