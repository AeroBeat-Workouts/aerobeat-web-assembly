// @ts-check
// DMCA states in the integration build (src/integration/dmca-ui.js and the api-content.js parsing),
// with fixture bodies in the API shapes of .plans/2026-12-02-dmca-tombstone.md
// (test/fixtures/dmca-*.json).
import "./dmca-ui-pagination.test.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createApiClient, fetchPremiumPlaylists, loadMenuContentFromApi, toMenuPlaylist } from "../src/integration/api-content.js";
import {
  DAILY_SWAPPED_TEXT, HELP_COPYRIGHT_PATH, LEARN_MORE_TEXT, PLAY_SIMILAR_TEXT, REMOVED_PLAYLIST_TEXT, REMOVED_SONG_TEXT,
  createInbox, inboxItem, inboxPlace, isRemovedPlaylist, isRemovedSong, markReadLocally, messageCard, messagePlace, parseInbox, playlistRemoval,
  removedPlaylistCard, removedPlaylistItem, removedPlaylistPlace, removedSongCard, removedSongItem, removedSongPlace, shortDate, wrapText
} from "../src/integration/dmca-ui.js";

const fixture = (/** @type {string} */ name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8"));
const archive = fixture("dmca-archive.json"), removedOne = fixture("dmca-removed-playlist.json"), swappedDaily = fixture("dmca-daily-swapped.json"), inboxBody = fixture("dmca-inbox.json");
const catalog = Object.freeze(["a0", "a1", "a2", "a3"].map((id, i) => ({ kind: /** @type {const} */ ("authored"), id, name: `Rec ${i}`, owner: "AeroBeat", maps: [`b${i}`] })));

/** Fake fetch by URL substring; BeatSaver /maps/ids answers every id. @param {Record<string, {status: number, body?: unknown}>} routes */
function fakeFetch(routes) {
  /** @type {{url: string, method: string}[]} */
  const calls = [];
  /** @type {typeof fetch} */
  const impl = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, method: init.method ?? "GET" });
    if (url.startsWith("https://api.beatsaver.com/maps/ids/")) {
      const ids = url.slice("https://api.beatsaver.com/maps/ids/".length).split(",");
      return new Response(JSON.stringify(Object.fromEntries(ids.map((id) => [id, { id, name: `Map ${id}`, metadata: { songName: `Song ${id}`, songAuthorName: "A", levelAuthorName: "M" }, versions: [{ state: "Published", coverURL: `https://cdn.beatsaver.com/${id}.jpg` }] }]))), { status: 200 });
    }
    const key = Object.keys(routes).find((k) => url.endsWith(k));
    if (!key) return new Response(JSON.stringify({ code: "not_found" }), { status: 404 });
    return new Response(JSON.stringify(routes[key].body ?? {}), { status: routes[key].status });
  };
  return { impl, calls };
}

test("a removed playlist parses to removed + replacement and never plays (no maps)", () => {
  const r = playlistRemoval(removedOne);
  assert.deepEqual(r, { reason: "copyright", at: "2026-12-02T14:00:00.000Z", replacement: { id: "2026-11-05-cardio-classics", title: "Cardio Classics" } });
  const p = toMenuPlaylist(removedOne);
  assert.equal(p.name, "Summer Hits");
  assert.equal(p.maps.length, 0);
  assert.deepEqual(p.removed, r);
  assert.ok(isRemovedPlaylist(p));
  // A removed playlist with songs still listed (older body) does not play either.
  assert.equal(toMenuPlaylist({ ...removedOne, songs: [{ provider: "beatsaver", mapId: "2144" }] }).maps.length, 0);
  // replacement null: removed, nothing to play instead
  assert.equal(playlistRemoval({ ...removedOne, replacement: null })?.replacement, null);
  assert.equal(playlistRemoval({ id: "x", songs: [] }), null);
  assert.equal(isRemovedPlaylist(toMenuPlaylist({ id: "x", title: "X", songs: [{ provider: "beatsaver", mapId: "1" }] })), false);
});

test("archive / For You keep a removed playlist (as a removed item), drop empty ones", async () => {
  const request = async (/** @type {string} */ path) => (path === "/v1/playlists" ? { status: 200, body: archive } : { status: 200, body: { playlists: [{ slot: "favourite", title: "Your favourite", playlist: removedOne }] } });
  const { archive: a, forYou } = await fetchPremiumPlaylists(request);
  assert.deepEqual(a.map((p) => [p.name, p.maps.length, Boolean(p.removed)]), [["Cardio Classics", 2, false], ["Summer Hits", 0, true]], "newest first");
  assert.equal(forYou.length, 1);
  assert.ok(forYou[0].playlist.removed);
  const item = removedPlaylistItem(a[1]);
  assert.equal(item.title, "Summer Hits");
  assert.equal(item.sub, "Removed");
  assert.equal("playlist" in item, false, "a removed item carries no playable playlist");
});

test("the removed card and place: exact text, struck-through grey title, Play a similar playlist", () => {
  const p = toMenuPlaylist(removedOne);
  assert.deepEqual(removedPlaylistCard(p), { title: "Summer Hits", body: "This playlist was removed after a copyright notice.", strike: true, grey: true, foot: "Similar: Cardio Classics" });
  assert.equal(REMOVED_PLAYLIST_TEXT, "This playlist was removed after a copyright notice.");
  const place = removedPlaylistPlace(p);
  assert.equal(place.items.length, 1);
  assert.deepEqual(place.items[0], { title: PLAY_SIMILAR_TEXT, sub: "Cardio Classics", action: "similar", replacementId: "2026-11-05-cardio-classics", art: "play" });
  assert.equal(PLAY_SIMILAR_TEXT, "Play a similar playlist");
  const none = removedPlaylistPlace(toMenuPlaylist({ ...removedOne, replacement: null }));
  assert.equal(none.items[0].action, undefined, "no replacement: nothing to play");
});

test("a swapped daily is still the playlist of the day, flagged swapped", async () => {
  const { impl } = fakeFetch({ "/v1/playlists/daily": { status: 200, body: swappedDaily } });
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl, catalog });
  assert.equal(content.sources.playlistOfTheDay, "api-daily");
  assert.equal(content.playlistOfTheDay.name, "Cardio Classics");
  assert.equal(/** @type {Record<string, unknown>} */ (content.playlistOfTheDay).swapped, true);
  assert.equal(DAILY_SWAPPED_TEXT, "Today's original playlist was removed after a copyright notice, so here's another favourite.");
  const { impl: plain } = fakeFetch({ "/v1/playlists/daily": { status: 200, body: { ...swappedDaily, swapped: undefined } } });
  const c2 = await loadMenuContentFromApi({ api: createApiClient({ fetch: plain }), fetch: plain, catalog });
  assert.equal("swapped" in c2.playlistOfTheDay, false);
});

test("a removed playlist opened by link retains the nonplayable API card without fallback", async () => {
  const { impl } = fakeFetch({ "/v1/playlists/2026-07-01-summer-hits": { status: 200, body: removedOne } });
  /** @type {string[]} */
  const notes = [];
  const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl, catalog, reviewId: "2026-07-01-summer-hits", onNote: (t) => notes.push(t) });
  assert.equal(content.sources.playlistOfTheDay, "api-review");
  assert.equal(content.playlistOfTheDay.id, removedOne.id);
  assert.deepEqual(content.playlistOfTheDay.maps, []);
  assert.equal(content.removedReview?.name, "Summer Hits");
  assert.equal(content.removedReview?.removed.replacement?.id, "2026-11-05-cardio-classics");
  assert.deepEqual(notes, []);
});

test("inbox: parse (newest first), Library row with unread count, list place, opened message", () => {
  const inbox = /** @type {import("../src/integration/dmca-ui.js").Inbox} */ (parseInbox(inboxBody));
  assert.equal(inbox.unread, 1);
  assert.deepEqual(inbox.items.map((m) => m.id), ["m2", "m1"]);
  assert.deepEqual(inboxItem(inbox), { title: "Inbox", sub: "1 new", action: "inbox" });
  const place = inboxPlace(inbox);
  assert.equal(place.title, "Inbox");
  assert.deepEqual(place.items.map((it) => [it.title, it.sub, it.messageId]), [["A playlist you saved was removed", "New · Dec 2", "m2"], ["Welcome to AeroBeat", "Nov 28", "m1"]]);
  const m2 = inbox.items[0];
  assert.deepEqual(messageCard(m2), { title: m2.title, body: m2.body, foot: "Dec 2" });
  assert.deepEqual(messagePlace(m2).items.map((it) => it.action), ["inbox", "link"]);
  markReadLocally(inbox, "m2");
  assert.equal(inbox.unread, 0);
  assert.equal(inboxItem(inbox).sub, "No new messages");
  markReadLocally(inbox, "m2");
  assert.equal(inbox.unread, 0, "marking twice does not go negative");
  assert.equal(parseInbox({ message: "nope" }), null);
  assert.equal(parseInbox({ items: [] })?.unread, 0);
  assert.equal(inboxPlace({ items: [], unread: 0 }).items[0].title, "Empty");
  assert.equal(shortDate(null), "");
});

test("inbox client: guest, 404 and failures hide quietly; read posts POST /v1/inbox/:id/read", async () => {
  /** @type {string[]} */
  const calls = [];
  /** @param {Record<string, {status: number, body?: unknown} | Error>} routes */
  const request = (routes) => async (/** @type {string} */ path, /** @type {{method?: string}} */ o = {}) => {
    calls.push(`${o.method ?? "GET"} ${path}`);
    const r = routes[path]; if (r instanceof Error) throw r;
    return r ?? { status: 404, body: null };
  };
  assert.equal(await createInbox({ request: request({}), signedIn: () => false }).load(), null);
  assert.deepEqual(calls, [], "a guest asks nothing");
  assert.equal(await createInbox({ request: request({}), signedIn: () => true }).load(), null, "404: no inbox");
  assert.equal(await createInbox({ request: request({ "/v1/inbox": new Error("HTTP 500") }), signedIn: () => true }).load(), null, "failure: no inbox");
  const ok = createInbox({ request: request({ "/v1/inbox": { status: 200, body: inboxBody }, "/v1/inbox/m2/read": { status: 204 } }), signedIn: () => true });
  assert.equal((await ok.load())?.items.length, 2);
  assert.equal(await ok.markRead("m2"), true);
  assert.ok(calls.includes("POST /v1/inbox/m2/read"));
  assert.equal(await createInbox({ request: request({ "/v1/inbox/x/read": new Error("down") }), signedIn: () => true }).markRead("x"), false);
});

test("removed library song: row text, Learn more link to /help/copyright/", () => {
  const song = { title: "My Upload", sha256: "ab", removed: { reason: "copyright", noticeId: "n1", at: "2026-12-02T14:00:00Z" } };
  assert.ok(isRemovedSong(song));
  assert.equal(isRemovedSong({ title: "Fine" }), false);
  assert.ok(isRemovedSong({ title: "Gone", state: "removed" }), "My Music state \"removed\"");
  assert.equal(isRemovedSong({ title: "Fine", state: "ready" }), false);
  const row = removedSongItem(song);
  assert.equal(row.text, "Removed after a copyright notice.");
  assert.equal(row.linkText, "Learn more");
  assert.equal(row.href, "/help/copyright/");
  assert.equal(row.action, "removed-song");
  assert.equal("collectionId" in row, false, "a removed row is not playable");
  assert.equal(REMOVED_SONG_TEXT, row.text);
  assert.deepEqual(removedSongPlace(song).items, [{ title: LEARN_MORE_TEXT, sub: "Copyright notices", action: "learn-more", href: HELP_COPYRIGHT_PATH }]);
  assert.equal(removedSongCard(song).body, REMOVED_SONG_TEXT);
});

test("wrapText wraps by width and ellipsises past maxLines", () => {
  const g = { measureText: (/** @type {string} */ s) => ({ width: s.length * 10 }) };
  assert.deepEqual(wrapText(g, "one two three four", 90), ["one two", "three", "four"]);
  assert.deepEqual(wrapText(g, "one two three four", 90, 2), ["one two", "three…"]);
});
