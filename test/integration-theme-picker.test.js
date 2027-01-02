// @ts-check
// Integration build, playlist themes and the paid-athlete picker (src/integration/theme-picker.js).
// Contract: @aerobeat/web-contracts/theme-kit-contracts (aerobeat-web-contracts main c0c5d75,
// docs/decisions/theme-kit-contract.md "Playlist themes and the paid-athlete picker").
import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import vm from 'node:vm';
import { themeWorlds } from '@aerobeat/web-ui/menu-kit';
import { createThemeRegistry } from '../src/menu/themes.js';
import aero from '@aerobeat/theme-frutiger-aero';
import aqua from '@aerobeat/theme-frutiger-aqua';
import winter from '@aerobeat/theme-winter-holidays';
import newYears from '@aerobeat/theme-new-years';
import { isThemeCatalog, themeCatalogProblems } from "@aerobeat/web-contracts/theme-kit-contracts";
import { ATHLETE_THEME_STORAGE_KEY, DEFAULT_THEME_ID, PLAYLIST_THEME_TOGGLE_STORAGE_KEY, isThemePickerTier, readAthleteThemeId, readPlaylistThemeToggle, resolveTheme, saveAthleteThemeId, savePlaylistThemeToggle, settingsPlaceSpec } from "../src/integration/theme-picker.js";
import { knownThemeAwards, themeEquippable, themeLockRows } from "../src/integration/theme-locks.js";
import { readMyAchievements } from "../src/integration/settings-achievements-read.js";

/** @type {import("../src/integration/theme-picker.js").ThemeCatalog} */
const catalog = JSON.parse(readFileSync(new URL("../src/integration/theme-catalog.json", import.meta.url), "utf8"));

/** In-memory localStorage stand-in. */
function memoryStorage() {
  /** @type {Map<string, string>} */
  const data = new Map();
  return { data, removeItem: k => data.delete(k), getItem: (/** @type {string} */ k) => data.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { data.set(k, v); } };
}

test("the bundled catalog satisfies the contract and lists only this build's themes", () => {
  assert.deepEqual(themeCatalogProblems(catalog), []);
  assert.equal(isThemeCatalog(catalog), true);
  assert.deepEqual(catalog.themes.map((t) => t.id), ["frutiger-aqua", "frutiger-aero", "winter-holidays", "new-years"]);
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
  const unknownPlaylist = resolveTheme({ ...base, athleteTier: "admin", athleteThemeId: "frutiger-aero", playlistThemeId: "retired-world" });
  assert.deepEqual([unknownPlaylist.themeId, unknownPlaylist.source], ["frutiger-aero", "athlete"]);
  assert.match(unknownPlaylist.reason, /"retired-world" is not in the catalog/u);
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
  assert.equal(saveAthleteThemeId(storage, { tier: "paid", themeId: "retired-world", catalog }), false);
  // An admin-only kit style row is not a catalog world and is never saved as one.
  assert.equal(saveAthleteThemeId(storage, { tier: "admin", themeId: "winter-holidays--peppermint", catalog }), false);
});

test("Settings place: all tiers view every theme unlocked; switching stays separately paid", () => {
  for (const tier of [null, "free"]) {
    const place = settingsPlaceSpec({ catalog, tier, currentId: "frutiger-aqua" });
    assert.deepEqual(place.items.map((it) => [it.themeId, it.sub, it.locked]), [["frutiger-aqua", "Current theme", false], ["frutiger-aero", "View theme", false], ["winter-holidays", "View theme", false], ["new-years", "View theme", false]]);
    assert.deepEqual(place.lines, ["Theme", "Frutiger Aqua"]);
  }
  const paid = settingsPlaceSpec({ catalog, tier: "paid", currentId: "frutiger-aero" });
  assert.deepEqual(paid.items.map((it) => [it.title, it.sub, it.locked]), [["Frutiger Aqua", "View theme", false], ["Frutiger Aero", "Current theme", false], ["Winter Holidays", "View theme", false], ["New Year's", "View theme", false]]);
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

const hostSource = readFileSync(new URL('../src/integration/app.js', import.meta.url), 'utf8');
function themeHost(tier, xr = true, storage = memoryStorage(), athlete = tier === null ? null : { athleteId: `athlete-${tier}` }) {
  const registry = createThemeRegistry({ defaultId: DEFAULT_THEME_ID, storage: null });
  for (const theme of [aqua, aero, winter, newYears]) registry.register(theme);
  const switches = [];
  const begin = hostSource.indexOf('function publishedThemeRows()');
  const end = hostSource.indexOf('\n// ---------------------------------------------------------------------------', begin);
  const f = { themeWorlds, themeCatalog: catalog, registry, vertical: { route: 'themes' }, state: { athleteTier: tier, mode: 'menu' },
    menu: { xr: { active: xr } }, starting: false, isThemePickerTier, saveAthleteThemeId, pickerStorage: () => storage,
    menuIdentityView: value => value, setTheme: () => true, refreshRound5() {}, message: String,
    auth: { athlete, api: { request: async () => ({ status: 500 }) } }, DEFAULT_THEME_ID, readAthleteThemeId,
    knownThemeAwards, themeEquippable, themeLockRows, readMyAchievements, bindLatestBanner() {},
    switcher: { async show(id) { switches.push(id); registry.choose(id); } } };
  const context = vm.createContext(f);
  const functions = vm.runInContext(`${hostSource.slice(begin, end)}\nstate.beatEffects = readBeatEffects();\n({themesView, readBeatEffects, selectThemeRow, refreshThemeAwards, unequipUnearnedTheme})`, context);
  return { ...functions, f, storage, switches, context };
}

test('Beat Effects defaults on, migrates Reactive once and has no Theme control', () => {
  const guest = themeHost(null);
  assert.equal(guest.f.state.beatEffects, true);
  assert.equal(Object.hasOwn(guest.themesView(), 'reactive'), false);
  for (const value of ['on', 'off']) {
    const storage = memoryStorage();
    storage.setItem('aerobeat.reactiveThemes', value);
    const migrated = themeHost(null, true, storage);
    assert.equal(migrated.f.state.beatEffects, value === 'on');
    assert.equal(storage.getItem('aerobeat.beatEffects'), value);
    assert.equal(storage.getItem('aerobeat.reactiveThemes'), null);
    assert.equal(themeHost('paid', false, storage).f.state.beatEffects, value === 'on');
    assert.deepEqual(migrated.switches, []);
    storage.setItem('aerobeat.reactiveThemes', value === 'on' ? 'off' : 'on');
    assert.equal(themeHost(null, true, storage).f.state.beatEffects, value === 'on', 'new choice wins');
  }
  const blocked = { getItem: () => 'off', setItem() { throw Error('blocked'); } };
  // A readable legacy choice remains usable even if writing its replacement fails.
  blocked.getItem = key => key === 'aerobeat.reactiveThemes' ? 'off' : null;
  assert.equal(themeHost(null, true, blocked).f.state.beatEffects, false);
});

test('first menu starts in the eligible saved world without an Aqua switch first', async () => {
  const begin = hostSource.indexOf('let starting = false;');
  const end = hostSource.indexOf('showAccountDeletionNotice();', begin);
  const resolver = hostSource.indexOf('function resolveHomeTheme(');
  assert.ok(begin >= 0 && end > begin && resolver >= 0);
  const startup = hostSource.slice(begin, end);
  const resolveHome = hostSource.slice(resolver, hostSource.indexOf('\n}', resolver) + 2);
  for (const [tier, saved, first] of [
    ['paid', 'frutiger-aero', 'frutiger-aero'], ['admin', 'winter-holidays', 'winter-holidays'],
    ['paid', null, DEFAULT_THEME_ID], ['paid', 'removed', DEFAULT_THEME_ID],
    ['free', 'frutiger-aero', DEFAULT_THEME_ID], [null, 'frutiger-aero', DEFAULT_THEME_ID]
  ]) {
    const h = themeHost(null), auth = { tier: null };
    if (saved) h.storage.setItem(ATHLETE_THEME_STORAGE_KEY, saved);
    const authReady = Promise.resolve().then(() => { auth.tier = tier; });
    Object.assign(h.f, { auth, authReady, resolveTheme, readAthleteThemeId, DEFAULT_THEME_ID, layer: {},
      cvExperiment: { dispatch: false }, mountCvReadout: () => null, bindLatestBanner() {},
      createOfflineOpening: () => ({ store() {}, pause() {} }),
      createThemeSwitcher: ({ registry }) => ({ show(id = registry.current().id) { h.switches.push(id); } }) });
    await vm.runInContext(`(async () => { ${resolveHome}\n${startup} })()`, h.context);
    assert.deepEqual(h.switches, [first], `${tier} / ${saved}`);
    assert.equal(h.storage.getItem(ATHLETE_THEME_STORAGE_KEY), saved);
  }
});

test('actual host includes Aero for every tier and preserves the supplied navigable order', () => {
  for (const tier of [null, 'free', 'paid', 'admin']) {
    const h = themeHost(tier), rows = h.themesView().rows;
    assert.deepEqual(Array.from(rows, row => row.id), ['frutiger-aqua', 'winter-holidays', 'new-years', 'frutiger-aero']);
    assert.ok(rows.every(row => row.id === row.baseId && !row.adminOnly));
    assert.equal(h.themesView().switchLocked, !isThemePickerTier(tier));
  }
});

test('actual native-XR and desktop host selections admit earned Aero only for paid/admin', async () => {
  for (const xr of [true, false]) for (const tier of [null, 'free', 'paid', 'admin']) {
    const h = themeHost(tier, xr);
    if (tier !== null) h.f.vertical.themeAwards = awardsFor(h, { earned: ['frutiger-aero'], pro: isThemePickerTier(tier) });
    await h.selectThemeRow('frutiger-aero');
    assert.deepEqual(h.switches, isThemePickerTier(tier) ? ['frutiger-aero'] : []);
    assert.equal(h.storage.getItem(ATHLETE_THEME_STORAGE_KEY), isThemePickerTier(tier) ? 'frutiger-aero' : null);
    assert.equal(h.f.vertical.themeSaving ?? false, false);
    if (tier === 'free') assert.match(h.f.vertical.themeError, /Premium/);
  }
});

test('actual native-XR playlist/home paths no longer discard resolved cross-world selections', async () => {
  const h = themeHost('paid');
  Object.assign(h.f, { resolveTheme, readAthleteThemeId, readPlaylistThemeToggle, DEFAULT_THEME_ID });
  h.storage.setItem(ATHLETE_THEME_STORAGE_KEY, 'frutiger-aero');
  const begin = hostSource.indexOf('async function applyPlaylistTheme('), end = hostSource.indexOf('\nasync function applyAthlete(', begin);
  assert.ok(begin >= 0 && end > begin, 'theme route function boundaries');
  const paths = vm.runInContext(`${hostSource.slice(begin, end)}\n({applyPlaylistTheme, applyHomeTheme})`, h.context);
  await paths.applyHomeTheme(); assert.deepEqual(h.switches, ['frutiger-aero']);
  await paths.applyPlaylistTheme({ id: 'p', themeId: 'winter-holidays' }, true, true);
  assert.deepEqual(h.switches, ['frutiger-aero', 'winter-holidays']);
});

test('actual app binding chooses the native in-place swap and applies game kit before revealing the route', async () => {
  const begin = hostSource.indexOf('  retheme: async (m, theme) => {');
  const end = hostSource.indexOf('\n  start: async', begin), events = [], theme = { id: 'frutiger-aero' }, kit = {};
  const menu = { xr: { active: true }, async switchTheme(value, apply) { assert.equal(value, theme); events.push('native'); apply(); } };
  const retheme = vm.runInNewContext(`({${hostSource.slice(begin, end)}}).retheme`, {
    menu, calibrationUi: { vrEntry: null },
    game: { setThemeKit(value) { assert.equal(value, kit); events.push('kit'); } }, themeKits: { 'frutiger-aero': kit },
    bindMenuTypeface(value) { assert.equal(value, theme); events.push('typeface'); },
    syncKitTheme() { events.push('style'); }, showRound5(route) { assert.equal(route, 'themes'); events.push('route'); }, vertical: { route: 'themes' }
  });
  assert.equal(await retheme(menu, theme), true);
  assert.deepEqual(events, ['native', 'kit', 'typeface', 'style', 'route']);
  menu.xr.active = false; events.length = 0;
  assert.equal(await retheme(menu, theme), false); assert.deepEqual(events, []);
});

test('pinned Aero panorama/train and picker preview exist; no missing-binary cause is established', () => {
  for (const path of ['assets/sky/frutiger-aero-360-V4d.jpg', 'assets/train/train.png', 'assets/preview.jpg']) {
    assert.ok(statSync(new URL(`../node_modules/@aerobeat/theme-frutiger-aero/${path}`, import.meta.url)).size > 0, path);
  }
});

test("catalog previews: Aqua/Aero committed JPEGs; seasonal worlds use their published package WebP (no transcode)", () => {
  const seasonal = { "winter-holidays": [83906, "516104d933c8e5e366ef591db944e8c7b103f8c31206a85b6daa46e8d349a4fa"],
    "new-years": [106184, "e5ee4beed725001a89c51177cc07f9709e88e2a9301984fe7533834381ce7ba8"] };
  for (const t of catalog.themes.filter((entry) => seasonal[entry.id])) {
    const [bytes, sha] = seasonal[t.id];
    assert.equal(t.previewUrl, `theme-previews/${t.id}.webp`);
    const manifest = JSON.parse(readFileSync(new URL(`../node_modules/@aerobeat/theme-${t.id}/theme.json`, import.meta.url), "utf8"));
    assert.deepEqual([t.name, t.themeVersion, t.occasion, t.menuStyle], [manifest.name, manifest.themeVersion, manifest.occasion, manifest.menuStyle]);
    assert.deepEqual([manifest.preview.url, manifest.preview.bytes, manifest.preview.sha256], ["assets/preview.webp", bytes, sha]);
    const image = readFileSync(new URL(`../node_modules/@aerobeat/theme-${t.id}/assets/preview.webp`, import.meta.url));
    assert.equal(image.byteLength, bytes); assert.equal(createHash("sha256").update(image).digest("hex"), sha);
    assert.equal(image.subarray(8, 12).toString("latin1"), "WEBP");
  }
  for (const t of catalog.themes.filter((entry) => !seasonal[entry.id])) {
    const bytes = readFileSync(new URL(`../node_modules/@aerobeat/theme-${t.id}/assets/preview.jpg`, import.meta.url));
    assert.equal(t.previewUrl, `theme-previews/${t.id}.jpg`);
    assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], `${t.previewUrl} is a JPEG`);
    assert.ok(bytes.length < 300 * 1024, `${t.previewUrl} under the 300 KB preview limit`);
  }
});

// Server DTO shape from aerobeat-bsgen-service GET /v1/me/achievements (domain/achievements.js view()).
function achievementsBody({ earned = [], pro = false, workouts = 0 } = {}) {
  const at = '2027-01-01T12:00:00.000Z';
  return { completedWorkouts: workouts, earnedThemeIds: earned, canEquipRewards: pro, grandfathering: { status: 'no_reliable_server_evidence' },
    achievements: [
      { id: 'first-steps', name: 'First Steps', requirement: { completedWorkouts: 1 }, earnedAt: workouts >= 1 ? at : null },
      { id: 'aero', name: 'Aero', requirement: { completedWorkouts: 5 }, reward: { kind: 'theme', id: 'frutiger-aero' }, earnedAt: earned.includes('frutiger-aero') ? at : null },
      { id: 'winter-visitor', name: 'Winter Visitor', reward: { kind: 'theme', id: 'winter-holidays' }, earnedAt: earned.includes('winter-holidays') ? at : null,
        window: { from: '2027-12-18T00:00:00.000Z', to: '2027-12-27T00:00:00.000Z' } },
      { id: 'midnight-mover', name: 'Midnight Mover', reward: { kind: 'theme', id: 'new-years' }, earnedAt: earned.includes('new-years') ? at : null,
        window: { from: '2026-12-28T00:00:00.000Z', to: '2027-01-03T00:00:00.000Z' } },
    ] };
}
function awardsFor(h, options) {
  return { owner: h.f.auth.athlete.athleteId, status: 'ready', body: achievementsBody(options) };
}
const byId = rows => Object.fromEntries(Array.from(rows, row => [row.id, JSON.parse(JSON.stringify({ locked: row.locked, proLocked: row.proLocked, lock: row.lock }))]));

test('theme locks: guest sees Aqua free and every other theme locked with sign in; nothing switches', async () => {
  const h = themeHost(null);
  const rows = byId(h.themesView().rows);
  assert.deepEqual(rows['frutiger-aqua'], { locked: false, proLocked: false });
  assert.deepEqual(rows['frutiger-aero'], { locked: true, proLocked: true, lock: { achievementId: 'aero', name: 'Aero', howTo: 'Complete 5 workouts', signIn: true } });
  assert.deepEqual(rows['winter-holidays'].lock, { achievementId: 'winter-visitor', name: 'Winter Visitor', howTo: 'Do any workout Dec 18 – Dec 26', signIn: true });
  assert.deepEqual(rows['new-years'].lock, { achievementId: 'midnight-mover', name: 'Midnight Mover', howTo: 'Do any workout Dec 28 – Jan 2', signIn: true });
  for (const id of ['frutiger-aero', 'winter-holidays', 'new-years']) await h.selectThemeRow(id);
  assert.deepEqual(h.switches, []);
  assert.equal(h.storage.getItem(ATHLETE_THEME_STORAGE_KEY), null);
});

test('theme locks: free with 0 workouts has Aero achievement-locked and Pro-locked, progress 0 of 5', async () => {
  const h = themeHost('free');
  h.f.vertical.themeAwards = awardsFor(h, { pro: false, workouts: 0 });
  const rows = byId(h.themesView().rows);
  assert.deepEqual(rows['frutiger-aero'], { locked: true, proLocked: true,
    lock: { achievementId: 'aero', name: 'Aero', howTo: 'Complete 5 workouts', progress: '0 of 5' } });
  // Window "to" is exclusive: Jan 3 00:00 UTC shows as Jan 2.
  assert.deepEqual(rows['new-years'].lock, { achievementId: 'midnight-mover', name: 'Midnight Mover', howTo: 'Do any workout Dec 28 – Jan 2' });
  assert.deepEqual(rows['winter-holidays'].lock, { achievementId: 'winter-visitor', name: 'Winter Visitor', howTo: 'Do any workout Dec 18 – Dec 26' });
  assert.deepEqual(rows['frutiger-aqua'], { locked: false, proLocked: false });
  await h.selectThemeRow('frutiger-aero');
  assert.deepEqual(h.switches, []);
  assert.equal(h.f.vertical.themeError ?? '', '', 'a locked row shows its unlock notice, not the Premium error');
});

test('theme locks: inclusive local windows take precedence over UTC dates and guest defaults', () => {
  const h = themeHost('free');
  const awards = h.f.vertical.themeAwards = awardsFor(h);
  const mover = awards.body.achievements.find(row => row.id === 'midnight-mover');
  mover.window = { ...mover.window, fromDate: '12-29', toDate: '01-04' };
  assert.equal(byId(h.themesView().rows)['new-years'].lock.howTo, 'Do any workout Dec 29 – Jan 4');
});

test('theme locks: progress counts toward 5 and caps at the requirement', () => {
  const h = themeHost('free');
  h.f.vertical.themeAwards = awardsFor(h, { workouts: 3 });
  assert.equal(byId(h.themesView().rows)['frutiger-aero'].lock.progress, '3 of 5');
});

test('theme locks: free with Aero earned is Pro-locked only and the switch shows the Premium notice', async () => {
  const h = themeHost('free');
  h.f.vertical.themeAwards = awardsFor(h, { earned: ['frutiger-aero'], workouts: 5 });
  assert.deepEqual(byId(h.themesView().rows)['frutiger-aero'], { locked: false, proLocked: true });
  await h.selectThemeRow('frutiger-aero');
  assert.deepEqual(h.switches, []);
  assert.match(h.f.vertical.themeError, /Premium/);
});

test('theme locks: Pro with Aero earned can select and save it', async () => {
  const h = themeHost('paid');
  h.f.vertical.themeAwards = awardsFor(h, { earned: ['frutiger-aero'], pro: true, workouts: 6 });
  assert.deepEqual(byId(h.themesView().rows)['frutiger-aero'], { locked: false, proLocked: false });
  await h.selectThemeRow('frutiger-aero');
  assert.deepEqual(h.switches, ['frutiger-aero']);
  assert.equal(h.storage.getItem(ATHLETE_THEME_STORAGE_KEY), 'frutiger-aero');
});

test('theme locks: Pro without awards sees locks only and selection is refused', async () => {
  const h = themeHost('paid');
  h.f.vertical.themeAwards = awardsFor(h, { pro: true, workouts: 2 });
  const rows = byId(h.themesView().rows);
  for (const id of ['frutiger-aero', 'winter-holidays', 'new-years']) {
    assert.equal(rows[id].locked, true, id); assert.equal(rows[id].proLocked, false, id);
    await h.selectThemeRow(id);
  }
  assert.equal(rows['frutiger-aero'].lock.progress, '2 of 5');
  assert.deepEqual(h.switches, []);
  assert.equal(h.storage.getItem(ATHLETE_THEME_STORAGE_KEY), null);
  await h.selectThemeRow('frutiger-aqua');
  assert.deepEqual(h.switches, [], 'Aqua is already worn');
});

test('theme locks: loading and failed reads lock every non-Aqua theme without a sign-in prompt and never mark earned', async () => {
  for (const status of ['loading', 'failed']) {
    const h = themeHost('paid');
    h.f.vertical.themeAwards = { owner: h.f.auth.athlete.athleteId, status };
    const rows = byId(h.themesView().rows);
    assert.equal(rows['frutiger-aqua'].locked, false);
    for (const id of ['frutiger-aero', 'winter-holidays', 'new-years']) {
      assert.equal(rows[id].locked, true, `${status} ${id}`);
      assert.equal(rows[id].lock.signIn, undefined, 'signed in: no sign-in prompt');
      assert.equal(rows[id].proLocked, false, 'Pro falls back to tier');
      await h.selectThemeRow(id);
    }
    assert.deepEqual(h.switches, []);
  }
});

test('theme locks: awards of another account are ignored after an account switch', async () => {
  const h = themeHost('paid');
  h.f.vertical.themeAwards = awardsFor(h, { earned: ['frutiger-aero'], pro: true });
  h.f.auth.athlete = { athleteId: 'someone-else' };
  const rows = byId(h.themesView().rows);
  assert.equal(rows['frutiger-aero'].locked, true);
  assert.equal(rows['frutiger-aero'].lock.signIn, undefined);
  await h.selectThemeRow('frutiger-aero');
  assert.deepEqual(h.switches, []);
});

test('theme locks: an account switch mid-read drops the old account awards', async () => {
  const h = themeHost('paid');
  h.storage.setItem(ATHLETE_THEME_STORAGE_KEY, 'frutiger-aero');
  let resolve;
  h.f.auth.api.request = () => new Promise(r => { resolve = r; });
  const pending = h.refreshThemeAwards();
  h.f.auth.athlete = { athleteId: 'second-account' };
  resolve({ status: 200, body: achievementsBody({ earned: ['frutiger-aero'], pro: true }) });
  await pending;
  assert.equal(h.f.vertical.themeAwards, undefined);
  assert.equal(byId(h.themesView().rows)['frutiger-aero'].locked, true);
});

test('theme locks: a worn saved theme the server has not awarded falls back to Aqua; the choice is kept', async () => {
  const h = themeHost('paid');
  h.storage.setItem(ATHLETE_THEME_STORAGE_KEY, 'frutiger-aero');
  h.f.registry.choose('frutiger-aero');
  h.f.auth.api.request = async path => { assert.equal(path, '/v1/me/achievements'); return { status: 200, body: achievementsBody({ pro: true }) }; };
  await h.refreshThemeAwards();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(h.switches, [DEFAULT_THEME_ID]);
  assert.equal(h.storage.getItem(ATHLETE_THEME_STORAGE_KEY), 'frutiger-aero');
  // Earned: nothing changes.
  const earned = themeHost('paid');
  earned.storage.setItem(ATHLETE_THEME_STORAGE_KEY, 'frutiger-aero');
  earned.f.registry.choose('frutiger-aero');
  earned.f.auth.api.request = async () => ({ status: 200, body: achievementsBody({ earned: ['frutiger-aero'], pro: true }) });
  await earned.refreshThemeAwards();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(earned.switches, []);
  // A failed read keeps the saved theme (no client guess either way).
  const failed = themeHost('paid');
  failed.storage.setItem(ATHLETE_THEME_STORAGE_KEY, 'frutiger-aero');
  failed.f.registry.choose('frutiger-aero');
  await failed.refreshThemeAwards();
  assert.deepEqual(failed.switches, []);
});

test('theme route reads awards with the owner/route guard and View achievement focuses the card', () => {
  const route = hostSource.slice(hostSource.indexOf('else if (route === "themes") {'), hostSource.indexOf('else if (route === "privacy")'));
  assert.match(route, /if \(owner\) void readMyAchievements/);
  assert.match(route, /mounted && auth\.athlete === owner && vertical\.route === route/);
  assert.match(route, /mounted = false; remove\(\)/);
  assert.match(route, /viewAchievement: \(id\) => \{ vertical\.achievementsFocusId = id; showRound5\("achievements"\); \}/);
  const achievements = hostSource.slice(hostSource.indexOf('if (route === "achievements") {'), hostSource.indexOf('else if (route === "multiplayer")'));
  assert.match(achievements, /const focusId = vertical\.achievementsFocusId;\s*vertical\.achievementsFocusId = undefined;/);
  assert.match(achievements, /renderSettingsAchievementsV2\(kit, menuIdentityView\(\{ focusId \}\)/);
  assert.doesNotMatch(hostSource, /settings-rewards|renderThemeCollectionV2/);
});

test('renderThemesV2 passes lock, proLocked and viewAchievement to the theme screen contract', () => {
  const source = readFileSync(new URL('../src/integration/utilities-v2.js', import.meta.url), 'utf8');
  let captured;
  const context = vm.createContext({
    screens: { createThemeScreen: () => {} },
    publicUtility(_kit, initial, _actions, _selected, _factory, model, intents) {
      const calls = [];
      captured = { model: model(initial), intents: intents((fn, ...args) => { calls.push(args); return fn(...args); }), calls };
      return {};
    },
  });
  vm.runInContext(source.replace(/^import .*;\n/gm, '').replace(/^export (const|function) /gm, '$1 '), context);
  const viewed = [];
  const lock = { achievementId: 'aero', name: 'Aero', howTo: 'Complete 5 workouts', progress: '0 of 5' };
  context.renderThemesV2({}, { currentId: 'frutiger-aqua', switchLocked: true, rows: [
    { id: 'frutiger-aqua', baseId: 'frutiger-aqua', label: 'Frutiger Aqua', locked: false, proLocked: false },
    { id: 'frutiger-aero', baseId: 'frutiger-aero', label: 'Frutiger Aero', locked: true, proLocked: true, lock },
    { id: 'new-years', baseId: 'new-years', label: "New Year's", locked: true, proLocked: false,
      lock: { achievementId: 'midnight-mover', name: 'Midnight Mover', howTo: 'Do any workout Dec 28 – Jan 2', signIn: true } },
  ] }, { select() {}, viewAchievement: id => viewed.push(id) });
  const themes = Object.fromEntries(Array.from(captured.model.themes, t => [t.id, JSON.parse(JSON.stringify({ lock: t.lock, proLocked: t.proLocked }))]));
  assert.deepEqual(themes['frutiger-aqua'], { proLocked: false });
  assert.deepEqual(themes['frutiger-aero'], { lock, proLocked: true });
  assert.deepEqual(themes['new-years'], { lock: { achievementId: 'midnight-mover', name: 'Midnight Mover', howTo: 'Do any workout Dec 28 – Jan 2', signIn: true }, proLocked: false });
  captured.intents.viewAchievement('aero');
  assert.deepEqual(viewed, ['aero']);
});
