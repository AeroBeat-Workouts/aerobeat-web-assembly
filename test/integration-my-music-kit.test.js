// @ts-check
// My Music glass-kit screens (src/integration/my-music-kit.js) against a recording kit: tabs per tier,
// paged song rows with their states and actions, the removed row, paged playlists and shared lists,
// every callback, and no label cut or spilling past its part. The real kit needs WebGL and the theme,
// so ./kit/adapter.js is swapped for test/fixtures/kit-adapter-fake.js by a resolve hook.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

const fake = new URL("./fixtures/kit-adapter-fake.js", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s, c, next) {
  if (s === "./kit/adapter.js" && c.parentURL?.endsWith("/my-music-kit.js")) return { url: ${JSON.stringify(fake)}, shortCircuit: true };
  return next(s, c); }`)}`);
const { createMusicKit, REMOVED_TEXT, SONGS_PER_PAGE, LISTS_PER_PAGE, songStatus } = await import("../src/integration/my-music-kit.js");
const { createFakeHost, overflow, texts } = await import("./fixtures/kit-adapter-fake.js");

const STATES = ["generating", "ready", "failed", "removed", "uploading", "ready", "ready"];
/** A live-shaped GET /v1/music view (as my-music.js readView makes it). @param {number} [n] */
function view(n = 12) {
  const songs = Array.from({ length: n }, (_, i) => ({ sha: `sha${i}`.padEnd(64, "0"), provider: "upload", mapId: `sha${i}`.padEnd(64, "0"), title: `Song number ${i} with a fairly long title`, artist: "Studio A",
    state: STATES[i % STATES.length], ...(i % 3 === 0 ? { source: "youtube" } : {}), ...(STATES[i % STATES.length] === "removed" ? { removed: { reason: "copyright" } } : {}) }));
  const pl = (/** @type {number} */ i, /** @type {string} */ owner) => ({ id: `pl${i}`, owner, title: `Playlist ${i}`, songs: songs.slice(0, 3 + i).map((s) => ({ provider: "upload", mapId: s.sha })), shares: i === 0 ? ["f1", "f2", "f3"] : [], ownerHandle: owner === "me" ? null : `sam#48${i}1` });
  return { tier: "paid", limits: { maxSongs: 500, maxPlaylists: 50, maxShareFriends: 25 }, usage: { songs: 212, bytes: 1 }, songs,
    playlists: Array.from({ length: 6 }, (_, i) => pl(i, "me")), sharedWithMe: Array.from({ length: 5 }, (_, i) => pl(i, "friend" + i)) };
}
/** @param {{tier?: string | null, v?: Record<string, any> | null, xr?: boolean}} [o] */
function setup({ tier = "paid", v = view(), xr = false } = {}) {
  const host = createFakeHost(), calls = /** @type {[string, unknown[]][]} */ ([]);
  const rec = (/** @type {string} */ name) => (/** @type {unknown[]} */ ...a) => { calls.push([name, a]); };
  const mk = createMusicKit({ host, getView: () => /** @type {import("../src/integration/my-music-kit.js").KitView} */ (v), getTier: () => tier, isXr: () => xr,
    onAdd: rec("add"), onPlaySong: rec("playSong"), onPlayPlaylist: rec("playPlaylist"), onNewPlaylist: rec("newPlaylist"), onShare: rec("share"), onRetry: rec("retry"), onLearnCopyright: rec("learn"), onClose: rec("close") });
  const names = () => host.parts.map((p) => p.key).filter(Boolean);
  const press = (/** @type {string} */ name) => { const p = host.part(name); assert.ok(p, `${name} on screen (${names().join(", ")})`); assert.ok(!p.disabled, `${name} enabled`); p.onSelect(p); };
  return { host, mk, calls, names, press };
}
const noOverflow = (/** @type {string} */ what) => { assert.deepEqual(overflow.splice(0), [], `text fits on ${what}`); };

test("paid: four tabs, Songs first with the counter and five rows per page", () => {
  const { mk, host, names } = setup();
  mk.show();
  assert.equal(mk.tab, "songs");
  for (const id of ["songs", "add", "playlists", "shared"]) assert.equal(host.part("music-tab-" + id)?.locked ?? false, false);
  assert.equal(host.part("music-tab-songs")?.accent, true);
  assert.deepEqual(texts.get("music-counter")?.[1], "212 of 500 songs");
  assert.equal(names().filter((n) => n.startsWith("music-row-")).length, SONGS_PER_PAGE);
  noOverflow("songs");
});

test("song rows: states, Try again on Failed, Play only after selecting a Ready row", () => {
  const { mk, host, calls, press } = setup();
  mk.show("songs");
  assert.deepEqual(texts.get("music-row-0"), ["Making your maps…", "Song number 0 with a fairly long title", "Studio A · YouTube link"]);
  assert.equal(texts.get("music-row-1")?.[0], "Ready");
  assert.equal(texts.get("music-row-2")?.[0], "Failed");
  assert.equal(texts.get("music-row-4")?.[0], "Uploading…");
  assert.equal(host.part("music-song-play"), undefined, "no Play before a Ready row is chosen");
  press("music-retry-2"); assert.equal(calls.at(-1)?.[0], "retry"); assert.equal(/** @type {Record<string, unknown>} */ (calls.at(-1)?.[1][0]).sha, view().songs[2].sha);
  press("music-row-0"); assert.equal(host.part("music-song-play"), undefined, "a song still making maps can't be played");
  press("music-row-1"); assert.equal(host.part("music-row-1")?.accent, true);
  press("music-song-play"); assert.equal(calls.at(-1)?.[0], "playSong"); assert.equal(/** @type {Record<string, unknown>} */ (calls.at(-1)?.[1][0]).state, "ready");
  noOverflow("song rows");
});

test("removed row: exact text, not selectable, no Play, Learn more calls back", () => {
  const { mk, host, calls, press } = setup();
  mk.show("songs");
  const row = host.part("music-row-3");
  assert.equal(row?.kind, "panel"); assert.equal(row?.onSelect, undefined);
  assert.deepEqual(texts.get("music-row-3"), ["Song number 3 with a fairly long title", REMOVED_TEXT]);
  assert.equal(REMOVED_TEXT, "Removed after a copyright notice.");
  assert.equal(songStatus({ sha: "x", title: "t", artist: "", state: "ready", removed: { reason: "copyright" } }), null, "a removed record wins over its state");
  press("music-learn-3"); assert.equal(calls.at(-1)?.[0], "learn"); assert.equal(/** @type {Record<string, unknown>} */ (calls.at(-1)?.[1][0]).sha, view().songs[3].sha);
});

test("songs paging: More / Up walk every page; the last page holds the rest", () => {
  const { mk, host, names, press } = setup({ v: view(12) });
  mk.show("songs");
  assert.equal(host.part("music-songs-up")?.disabled, true);
  press("music-songs-more"); assert.equal(mk.state.songsPage, 1); assert.ok(names().includes("music-row-5"));
  press("music-songs-more"); assert.deepEqual(names().filter((n) => n.startsWith("music-row-")), ["music-row-10", "music-row-11"]);
  assert.equal(host.part("music-songs-more")?.disabled, true);
  press("music-songs-up"); assert.equal(mk.state.songsPage, 1);
  noOverflow("songs paging");
});

test("free signed-in athlete: music actions unlocked without crowns", () => {
  const { mk, host, calls, press } = setup({ tier: "free" });
  mk.show("songs");
  assert.equal(mk.tab, "songs");
  for (const id of ["songs", "add", "playlists", "shared"]) assert.equal(host.part("music-tab-" + id)?.locked ?? false, false);
  assert.equal(host.part("music-retry-2")?.locked ?? false, false);
  press("music-retry-2"); assert.equal(calls.at(-1)?.[0], "retry");
  press("music-row-0"); assert.equal(host.part("music-song-play"), undefined);
  assert.equal(host.part("music-row-3")?.onSelect, undefined, "removed remains nonselectable");
  press("music-row-1");
  assert.ok(!host.part("music-song-play")?.locked);
  press("music-song-play"); assert.equal(calls.at(-1)?.[0], "playSong");
  press("music-tab-playlists"); assert.equal(mk.tab, "playlists");
  assert.equal(host.part("music-pl-new")?.locked ?? false, false);
  assert.equal(host.part("music-pl-share")?.locked ?? false, false);
  press("music-pl-new"); assert.equal(calls.at(-1)?.[0], "newPlaylist");
  press("music-pl-share"); assert.equal(calls.at(-1)?.[0], "share");
  assert.ok(!host.part("music-pl-play")?.locked);
  press("music-pl-play"); assert.deepEqual(calls.at(-1)?.[1][1], { shared: false });
  press("music-tab-shared"); assert.equal(mk.tab, "shared");
  assert.equal(texts.get("music-shared-0")?.[1], "from sam#4801 · 3 songs");
  press("music-shared-play-0"); assert.equal(calls.at(-1)?.[0], "playPlaylist"); assert.deepEqual(calls.at(-1)?.[1][1], { shared: true });
  assert.equal(host.part("music-free-note"), undefined);
  mk.show("add"); assert.equal(mk.tab, "add");
  assert.equal(host.part("music-add-open")?.locked ?? false, false);
  press("music-add-open"); assert.deepEqual(calls.at(-1), ["add", [{ xr: false }]]);
  noOverflow("free playback");
});

test("guest: a sign-in note only; Back closes and calls onClose", () => {
  const { mk, host, calls, names, press } = setup({ tier: null });
  mk.show();
  assert.ok(!names().some((n) => n.startsWith("music-tab-")));
  press("music-back"); assert.equal(host.closed, 1); assert.equal(calls.at(-1)?.[0], "close"); assert.equal(mk.open, false);
});

test("shared with me pages (4 per page), not truncated", () => {
  const { mk, names, press } = setup();
  mk.show("shared");
  assert.deepEqual(names().filter((n) => n.startsWith("music-shared-play-")), ["music-shared-play-0", "music-shared-play-1", "music-shared-play-2", "music-shared-play-3"]);
  press("music-shared-more"); assert.deepEqual(names().filter((n) => n.startsWith("music-shared-play-")), ["music-shared-play-4"]);
  assert.equal(LISTS_PER_PAGE, 4);
});

test("my playlists: paged list, detail, Play, Share, New playlist callbacks", () => {
  const { mk, host, calls, names, press } = setup();
  mk.show("playlists");
  assert.deepEqual(texts.get("music-pl-counter")?.at(-1), "6 of 50 playlists");
  assert.deepEqual(names().filter((n) => /^music-pl-\d+$/u.test(n)), ["music-pl-0", "music-pl-1", "music-pl-2", "music-pl-3"]);
  assert.equal(texts.get("music-pl-detail")?.at(-1), "Shared with 3 of 25 friends");
  press("music-pl-more"); assert.deepEqual(names().filter((n) => /^music-pl-\d+$/u.test(n)), ["music-pl-4", "music-pl-5"]);
  press("music-pl-5"); assert.equal(host.part("music-pl-5")?.accent, true); assert.equal(texts.get("music-pl-detail")?.[0], "Playlist 5");
  press("music-pl-play"); assert.equal(calls.at(-1)?.[0], "playPlaylist"); assert.equal(/** @type {Record<string, unknown>} */ (calls.at(-1)?.[1][0]).id, "pl5"); assert.deepEqual(calls.at(-1)?.[1][1], { shared: false });
  press("music-pl-share"); assert.equal(calls.at(-1)?.[0], "share"); assert.equal(/** @type {Record<string, unknown>} */ (calls.at(-1)?.[1][0]).id, "pl5");
  press("music-pl-new"); assert.equal(calls.at(-1)?.[0], "newPlaylist");
  noOverflow("playlists");
});

test("add song: flat opens the host's form; VR says Add songs from a browser; a full library disables Add", () => {
  const flat = setup(); flat.mk.show("add");
  flat.press("music-add-open"); assert.deepEqual(flat.calls.at(-1), ["add", [{ xr: false }]]);
  const vr = setup({ xr: true }); vr.mk.show("add");
  assert.equal(texts.get("music-add-note")?.[0], "Add songs from a browser");
  vr.press("music-add-browser"); assert.deepEqual(vr.calls.at(-1), ["add", [{ xr: true }]]);
  const v = view(); v.usage.songs = 500;
  const full = setup({ v }); full.mk.show("add");
  assert.equal(full.host.part("music-add-open")?.disabled, true);
  noOverflow("add");
});

test("free actions honor zero and finite quotas, unlimited playlists, and VR capability", () => {
  const v = view(); v.limits.maxSongs = 0; v.limits.maxPlaylists = 0; v.usage.songs = 0;
  const denied = setup({ tier: "free", v });
  denied.mk.show("add"); assert.equal(denied.host.part("music-add-open")?.disabled, true);
  denied.mk.show("playlists"); assert.equal(denied.host.part("music-pl-new")?.disabled, true);
  v.limits.maxSongs = 1; v.usage.songs = 1;
  denied.mk.show("add"); assert.equal(denied.host.part("music-add-open")?.disabled, true);
  v.limits.maxPlaylists = v.playlists.length;
  denied.mk.show("playlists"); assert.equal(denied.host.part("music-pl-new")?.disabled, true);
  v.limits.maxPlaylists = null;
  denied.mk.refresh(); assert.equal(denied.host.part("music-pl-new")?.disabled, false);
  const vr = setup({ tier: "free", xr: true }); vr.mk.show("add");
  assert.equal(vr.host.part("music-add-open"), undefined);
  vr.press("music-add-browser"); assert.deepEqual(vr.calls.at(-1), ["add", [{ xr: true }]]);
  noOverflow("free quotas and VR");
});

test("refresh() redraws with the latest view; empty and loading states fit", () => {
  /** @type {Record<string, any> | null} */ let v = null;
  const host = createFakeHost();
  const mk = createMusicKit({ host, getView: () => /** @type {import("../src/integration/my-music-kit.js").KitView} */ (v), getTier: () => "paid" });
  mk.show("songs"); assert.ok(host.part("music-loading"));
  v = { tier: "paid", limits: { maxSongs: 500, maxPlaylists: 50, maxShareFriends: 25 }, usage: { songs: 0 }, songs: [], playlists: [], sharedWithMe: [] };
  mk.refresh(); assert.ok(host.part("music-songs-empty")); assert.equal(texts.get("music-counter")?.[1], "0 of 500 songs");
  for (const tab of /** @type {const} */ (["playlists", "shared", "add"])) { mk.show(tab); assert.ok(host.parts.length > 5); }
  assert.ok(host.part("music-add-open")); mk.show("playlists"); assert.ok(host.part("music-pl-empty")); assert.equal(host.part("music-pl-play"), undefined);
  noOverflow("empty states");
  mk.close(); assert.equal(mk.open, false); mk.refresh(); assert.equal(host.open, false, "refresh after close does not reopen");
});
