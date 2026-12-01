// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prepareMenuContent, topSongs, normalizeMenuPlace } from "../src/menu/content.js";

/** The prototype playlists every style comp and the menu demo use. */
function prototypeData() {
  /** @type {{AEROBEAT_PROTOTYPE?: import("../src/menu/content.js").MenuContentData}} */
  const win = {};
  new Function("window", readFileSync(new URL("../design/hand-ui/assets/data.js", import.meta.url), "utf8"))(win);
  if (!win.AEROBEAT_PROTOTYPE) throw new Error("data.js did not define AEROBEAT_PROTOTYPE");
  return win.AEROBEAT_PROTOTYPE;
}

test("menu content matches the comps' content (names, counts, covers, songs)", () => {
  const lists = prepareMenuContent(prototypeData(), (p) => "covers:" + p);
  assert.deepEqual(lists.map((l) => [l.name, l.songCount]), [["Silver Songs", 20], ["Linkin Park", 13], ["Mega Man", 10], ["Game Grumps", 5]]);
  assert.deepEqual(lists[0].artUrls, ["covers:covers/playlist-sonic.jpg"], "a playlist with a cover shows that cover");
  assert.equal(lists[2].artUrls.length, 4, "a playlist without a cover shows four member covers");
  assert.equal(lists[2].artUrls[0], "covers:covers/map-Mega Man-0.jpg");
  assert.deepEqual(lists[0].songs.map((s) => s.title), ["Dreams of an Absolution", "His World", "My Destiny"], "duplicate titles are skipped");
  assert.deepEqual(lists[1].songs.map((s) => s.title), ["In The End", "Crawling", "Numb"]);
  assert.equal(lists[1].owner, "Neflarg");
});

test("topSongs trims an artist suffix that repeats the playlist name", () => {
  const songs = topSongs({ name: "Band", maps: [{ name: "Hit - Band" }, { name: "hit - band" }, { name: "Other", cover: "c.jpg" }] });
  assert.deepEqual(songs, [{ title: "Hit", cover: null }, { title: "Other", cover: "c.jpg" }]);
});

test("menu content needs exactly three recommendations", () => {
  const data = prototypeData();
  assert.throws(() => prepareMenuContent({ ...data, recommended: data.recommended.slice(0, 2) }, String), TypeError);
});

test("each song keeps its playlist map entry (onItem's data on a preview)", () => {
  const data = prototypeData();
  const lists = prepareMenuContent(data, String);
  lists[0].songs.forEach((s) => assert.ok(data.playlistOfTheDay.maps.includes(s.map), "the map entry is the caller's own object"));
  assert.equal(lists[0].songs[1].map.songName ?? lists[0].songs[1].map.name, "His World", "the entry of the second distinct song, not the second map");
  assert.deepEqual(topSongs({ name: "x", maps: [{ name: "a", cover: "c" }] }), [{ title: "a", cover: "c" }], "topSongs keeps its shape");
});

/** A deliberately malformed place spec. @param {unknown} v */
const badPlace = (v) => /** @type {import("../src/menu/content.js").MenuPlaceData} */ (v);

test("setPlace specs: 1-4 items with optional sub and art, lines, more; reserved ids refused", () => {
  const img = { width: 1, height: 1 };
  const p = normalizeMenuPlace("results", { title: "Results", lines: ["Score 1200"], art: "cover.jpg", items: [{ title: "Again" }, { title: "Home", sub: "Back", art: img }] });
  assert.deepEqual(p, { title: "Results", lines: ["Score 1200"], art: "cover.jpg", more: false,
    items: [{ title: "Again", sub: null, art: null }, { title: "Home", sub: "Back", art: img }] });
  assert.deepEqual(normalizeMenuPlace("library", { title: "L", items: [{ title: "a" }], more: true }).lines, [], "lines default to none; built-in places can be replaced");
  assert.equal(normalizeMenuPlace("x", { title: "X", items: [{ title: "a" }], more: true }).more, true);
  for (const id of ["home", "preview", "hidden", "boot", ""]) assert.throws(() => normalizeMenuPlace(id, { title: "X", items: [{ title: "a" }] }), TypeError, id);
  assert.throws(() => normalizeMenuPlace("x", { title: "X", items: [] }), /1-4 items/);
  assert.throws(() => normalizeMenuPlace("x", { title: "X", items: [1, 2, 3, 4, 5].map((n) => ({ title: String(n) })) }), /1-4 items/);
  assert.throws(() => normalizeMenuPlace("x", badPlace({ title: "X", items: [{}] })), /item 0 needs a title/);
  assert.throws(() => normalizeMenuPlace("x", badPlace({ items: [{ title: "a" }] })), /needs a title/);
  assert.throws(() => normalizeMenuPlace("x", badPlace({ title: "X", lines: [3], items: [{ title: "a" }] })), /lines/);
});
