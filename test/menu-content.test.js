// @ts-check
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { prepareMenuContent, topSongs } from "../src/menu/content.js";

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
