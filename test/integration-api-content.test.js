// @ts-check
// Integration build, API-backed playlists (src/integration/api-content.js): the pure parts, with
// a fake fetch. The daily is a recorded playlist in the contract shape
// (test/fixtures/api-daily-playlist.json), since the live daily returns 404 until it is released.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { activityBody, buildSongPackages, createApiClient, fetchPremiumPlaylists, loadMenuContentFromApi, prepareApiSong, recordActivity, toMenuPlaylist } from "../src/integration/api-content.js";

const daily = JSON.parse(readFileSync(new URL("./fixtures/api-daily-playlist.json", import.meta.url), "utf8"));
const catalog = Object.freeze([
  { kind: /** @type {const} */ ("authored"), id: "a0", name: "Fallback daily", owner: "AeroBeat", maps: ["aa"] },
  { kind: /** @type {const} */ ("authored"), id: "a1", name: "Rec 1", owner: "AeroBeat", maps: ["b1"] },
  { kind: /** @type {const} */ ("authored"), id: "a2", name: "Rec 2", owner: "AeroBeat", maps: ["b2"] },
  { kind: /** @type {const} */ ("authored"), id: "a3", name: "Rec 3", owner: "AeroBeat", maps: ["b3"] }
]);

/** A BeatSaver map record, as /maps/ids returns it. @param {string} id */
const bsMap = (id) => ({ id, name: `Map ${id}`, metadata: { songName: `Song ${id}`, songAuthorName: "Artist", levelAuthorName: "Mapper" }, versions: [{ state: "Published", coverURL: `https://cdn.beatsaver.com/${id}.jpg` }] });

/**
 * Fake fetch: routes by URL; records every request (url, method, auth header, body).
 * @param {Record<string, {status: number, body?: unknown} | (() => never)>} routes
 */
function fakeFetch(routes) {
  /** @type {{url: string, method: string, auth: string | null, body: unknown}[]} */
  const calls = [];
  /** @type {typeof fetch} */
  const impl = async (input, init = {}) => {
    const url = String(input);
    const headers = /** @type {Record<string, string>} */ (init.headers ?? {});
    calls.push({ url, method: init.method ?? "GET", auth: headers.authorization ?? null, body: init.body ? JSON.parse(String(init.body)) : null });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (url.startsWith("https://api.beatsaver.com/maps/ids/")) {
      const ids = url.slice("https://api.beatsaver.com/maps/ids/".length).split(",");
      return new Response(JSON.stringify(Object.fromEntries(ids.map((id) => [id, bsMap(id)]))), { status: 200 });
    }
    if (!key) return new Response(JSON.stringify({ code: "provider_not_found" }), { status: 404 });
    const route = routes[key];
    if (typeof route === "function") route();
    const r = /** @type {{status: number, body?: unknown}} */ (route);
    return new Response(JSON.stringify(r.body ?? {}), { status: r.status });
  };
  return { impl, calls };
}

test("the API daily becomes the playlist of the day, with BeatSaver covers; recommendations stay BeatSaver", async () => {
  const { impl, calls } = fakeFetch({ "/v1/playlists/daily": { status: 200, body: daily } });
  const api = createApiClient({ fetch: impl });
  const content = await loadMenuContentFromApi({ api, fetch: impl, catalog });
  assert.equal(content.sources.playlistOfTheDay, "api-daily");
  assert.equal(content.sources.recommended, "beatsaver");
  const p = content.playlistOfTheDay;
  assert.equal(p.name, "December Kickoff");
  assert.equal(p.source, "aerobeat-api");
  assert.deepEqual(p.maps.map((m) => m.id), ["13760", "2144", "8553", "fb"]);
  assert.equal(p.maps[0].cover, "https://cdn.beatsaver.com/13760.jpg");
  assert.equal(/** @type {Record<string, unknown>} */ (p.maps[1]).provider, "beatsaver");
  assert.equal(/** @type {Record<string, unknown>} */ (p.maps[1]).bpm, 128);
  assert.deepEqual(content.recommended.map((r) => r.name), ["Rec 1", "Rec 2", "Rec 3"]);
  assert.ok(!calls.some((c) => c.url.includes("/maps/ids/aa")), "the fallback daily is not fetched when the API has one");
  assert.ok(calls.filter((c) => c.url.includes("aerobeat-workouts")).every((c) => c.auth === null), "guests send no token");
});

test("no daily (404) or no API (network error) falls back to the BeatSaver catalog", async () => {
  for (const daily404 of [{ status: 404, body: { code: "provider_not_found" } }, () => { throw new TypeError("Failed to fetch"); }]) {
    const { impl } = fakeFetch({ "/v1/playlists/daily": daily404 });
    const content = await loadMenuContentFromApi({ api: createApiClient({ fetch: impl }), fetch: impl, catalog });
    assert.equal(content.sources.playlistOfTheDay, "beatsaver");
    assert.equal(content.playlistOfTheDay.name, "Fallback daily");
    assert.equal(content.playlistOfTheDay.source, "aerobeat-authored");
  }
});

test("review by id: GET /v1/playlists/:id with the token; drafts through the admin list; failures fall back with a note", async () => {
  const { impl, calls } = fakeFetch({ "/v1/playlists/rev-1": { status: 200, body: { ...daily, id: "rev-1", title: "Review me" } } });
  const api = createApiClient({ fetch: impl, getToken: () => "tok" });
  const content = await loadMenuContentFromApi({ api, fetch: impl, catalog, reviewId: "rev-1" });
  assert.equal(content.sources.playlistOfTheDay, "api-review");
  assert.equal(content.playlistOfTheDay.name, "Review me");
  assert.equal(calls.find((c) => c.url.endsWith("/v1/playlists/rev-1"))?.auth, "Bearer tok");

  const draft = fakeFetch({ "/v1/admin/playlists": { status: 200, body: { playlists: [{ ...daily, id: "draft-9", title: "Draft", status: "draft" }] } } });
  const fromDraft = await loadMenuContentFromApi({ api: createApiClient({ fetch: draft.impl, getToken: () => "tok" }), fetch: draft.impl, catalog, reviewId: "draft-9" });
  assert.equal(fromDraft.playlistOfTheDay.name, "Draft");

  /** @type {string[]} */
  const notes = [];
  const denied = fakeFetch({ "/v1/playlists/old": { status: 403, body: { code: "forbidden_tier", message: "The playlist archive is part of AeroBeat Premium." } } });
  const guest = await loadMenuContentFromApi({ api: createApiClient({ fetch: denied.impl }), fetch: denied.impl, catalog, reviewId: "old", onNote: (n) => notes.push(n) });
  assert.equal(guest.sources.playlistOfTheDay, "beatsaver");
  assert.match(notes[0], /Premium/u);
  assert.ok(!denied.calls.some((c) => c.url.includes("/admin/")), "guests never call admin routes");
});

test("toMenuPlaylist keeps non-BeatSaver songs as provider:mapId and skips malformed songs", () => {
  const p = toMenuPlaylist({ id: "x", title: "Mixed", songs: [{ provider: "youtube", mapId: "dQw4w9WgXcQ", title: "YT", bpm: 113, seconds: 212 }, { provider: "beatsaver" }] });
  assert.deepEqual(p.maps.map((m) => [m.id, m.provider, m.songName]), [["youtube:dQw4w9WgXcQ", "youtube", "YT"]]);
});

test("song preparation: unavailable packages fall back to the BeatSaver import for BeatSaver songs", async () => {
  const song = toMenuPlaylist(daily).maps[1];
  /** @type {string[]} */
  const said = [];
  const say = (/** @type {string} */ t) => { said.push(t); };
  const noAudio = async () => { throw new Error("audio must not be fetched"); };
  for (const status of [403, 404, 410, 422]) {
    const { impl } = fakeFetch({ "/package": { status, body: { code: `code_${status}` } } });
    const result = await prepareApiSong(createApiClient({ fetch: impl }), song, { acquireBeatSaverAudio: noAudio, importPackages: async () => ({ collectionId: "c", packageId: "p" }) }, say);
    assert.equal(result, null, `HTTP ${status} falls back`);
  }
  assert.match(said[0], /code_403.*BeatSaver import/u);
  // A game without importAuthoredPackages: BeatSaver import without downloading anything.
  const { impl, calls } = fakeFetch({});
  assert.equal(await prepareApiSong(createApiClient({ fetch: impl }), song, { acquireBeatSaverAudio: noAudio, importPackages: null }, say), null);
  assert.equal(calls.length, 0);
  // A non-BeatSaver song has no fallback: the run reports the failure.
  const yt = toMenuPlaylist({ id: "x", songs: [{ provider: "youtube", mapId: "abc" }] }).maps[0];
  await assert.rejects(prepareApiSong(createApiClient({ fetch: fakeFetch({}).impl }), yt, { acquireBeatSaverAudio: noAudio, importPackages: async () => ({ collectionId: "c", packageId: "p" }) }, say), /abc|provider_not_found/u);
});

test("default OFF uses BeatSaver upstream even if a manifest requests server delivery", async () => {
  const { impl, calls } = fakeFetch({ "/package": { status: 200, body: { audioManifest: { source: { serverDelivered: true } } } } });
  await assert.rejects(buildSongPackages(createApiClient({ fetch: impl }), { provider: "beatsaver", mapId: "legacy" }, {
    importPackages: null, acquireBeatSaverAudio: async () => { throw new Error("used existing BeatSaver path"); }
  }), /used existing BeatSaver path/);
  assert.equal(calls.length, 1, "no shared audio authorization or S3 download while OFF");
});

for (const provider of ["upload", "beatsaver", "youtube"]) test(`${provider} audio authorizes a URL then fetches S3 directly without the API bearer`, async () => {
  const url = "https://aerobeat-charts.example/library-audio/owner/song.mp3?signature=test";
  const { impl, calls } = fakeFetch({
    "/package": { status: 200, body: { audioManifest: { source: { serverDelivered: true } } } },
    "/audio?as=url": { status: 200, body: { url } },
    "aerobeat-charts.example": { status: 404 }
  });
  const api = createApiClient({ fetch: impl, getToken: () => "private-api-token" });
  const result = await buildSongPackages(api, { provider, mapId: "sha" }, { sharedSongAudio: true, acquireBeatSaverAudio: async () => { throw new Error("not BeatSaver"); }, importPackages: null });
  assert.deepEqual(result, { ok: false, status: 404, reason: "audio_unavailable" });
  assert.deepEqual(calls.map((c) => [c.url, c.auth]), [
    [`https://api.aerobeat-workouts.com/v1/maps/${provider}/sha/package`, "Bearer private-api-token"],
    [`https://api.aerobeat-workouts.com/v1/maps/${provider}/sha/audio?as=url`, "Bearer private-api-token"],
    [url, null]
  ]);
});

test("activity: playlist_play and song_play bodies; guests send nothing; failures ignored", async () => {
  const playlist = toMenuPlaylist(daily);
  assert.deepEqual(activityBody({ kind: "playlist_play", playlist }), { kind: "playlist_play", playlist: daily.id });
  const catalogPlaylist = { id: "1262082", name: "BS", owner: "", source: "beatsaver", cover: null, maps: [] };
  assert.equal(activityBody({ kind: "playlist_play", playlist: catalogPlaylist }), null, "only API playlists have an id the API knows");
  assert.deepEqual(activityBody({ kind: "playlist_play", playlist, finished: { partial: false, points: 48200, durationSec: 1201.4 } }),
    { kind: "playlist_play", playlist: daily.id, completed: true, partial: false, score: { points: 48200 }, durationSec: 1201 }, "activity v3: finished playlist sets bests");
  assert.equal(activityBody({ kind: "playlist_play", playlist, finished: { partial: true, points: 9, durationSec: null } })?.partial, true);
  assert.deepEqual(activityBody({ kind: "song_play", playlist, map: playlist.maps[3], end: "completed", score: 4200, maxCombo: 31, durationSec: 270.6, xr: true }),
    { kind: "song_play", song: "beatsaver:fb", playlist: daily.id, completed: true, input: "vr", durationSec: 271, score: { points: 4200, combo: 31 } });
  const fromCatalog = activityBody({ kind: "song_play", playlist: catalogPlaylist, map: { id: "3E175", name: "", songName: "", artist: "", mapper: "", cover: null }, end: "stopped", score: 0, maxCombo: 0, durationSec: null, xr: false });
  assert.deepEqual(fromCatalog, { kind: "song_play", song: "beatsaver:3e175", completed: false, input: "webcam", score: { points: 0, combo: 0 } });

  const guest = fakeFetch({ "/v1/activity": { status: 201 } });
  recordActivity(createApiClient({ fetch: guest.impl }), { kind: "playlist_play", playlist });
  assert.equal(guest.calls.length, 0);
  const signed = fakeFetch({ "/v1/activity": () => { throw new TypeError("offline"); } });
  recordActivity(createApiClient({ fetch: signed.impl, getToken: () => "tok" }), { kind: "playlist_play", playlist });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(signed.calls[0].method, "POST");
  assert.equal(signed.calls[0].auth, "Bearer tok");
  assert.deepEqual(signed.calls[0].body, { kind: "playlist_play", playlist: daily.id });
});

test("picks: a signed-in athlete picks a playlist song (via) before its package; guests do not", async () => {
  const song = toMenuPlaylist(daily).maps[1];
  /** @type {unknown[][]} */
  const picks = [];
  const pick = async (/** @type {{provider: string, mapId: string}} */ s, /** @type {string} */ via) => { picks.push([s, via]); };
  const say = () => {};
  const noAudio = async () => { throw new Error("audio must not be fetched"); };
  const { impl } = fakeFetch({ "/package": { status: 403, body: { code: "forbidden_tier" } } });
  await prepareApiSong(createApiClient({ fetch: impl, getToken: async () => "tok", signedIn: () => true }), song, { acquireBeatSaverAudio: noAudio, importPackages: null, pick }, say, "daily");
  assert.deepEqual(picks, [[{ provider: song.provider, mapId: song.mapId }, "daily"]]);
  await prepareApiSong(createApiClient({ fetch: impl }), song, { acquireBeatSaverAudio: noAudio, importPackages: null, pick }, say);
  assert.equal(picks.length, 1, "guests send no pick");
  // A failed pick is not fatal.
  const failing = async () => { throw new Error("quota"); };
  assert.equal(await prepareApiSong(createApiClient({ fetch: impl, getToken: async () => "tok", signedIn: () => true }), song, { acquireBeatSaverAudio: noAudio, importPackages: null, pick: failing }, say), null);
});

test("premium playlists: archive newest first and For You slots; failures give empty lists", async () => {
  const p = (/** @type {string} */ id, /** @type {string} */ date) => ({ ...daily, id, title: id, date });
  /** @type {Record<string, {status: number, body: unknown}>} */
  const routes = { "/v1/playlists": { status: 200, body: { playlists: [p("old", "2026-11-01"), p("new", "2026-11-30"), { ...p("empty", "2026-12-01"), songs: [] }] } }, "/v1/playlists/mine": { status: 200, body: { name: "For You", playlists: [{ slot: "recommended", title: "Recommended", playlist: p("rec", "2026-11-15") }, { slot: "popular", title: "Popular", playlist: null }] } } };
  const got = await fetchPremiumPlaylists(async (path) => routes[path] ?? { status: 404, body: null });
  assert.deepEqual(got.archive.map((x) => x.id), ["new", "old"]);
  assert.deepEqual(got.forYou.map((x) => [x.slot, x.title, x.playlist.id]), [["recommended", "Recommended", "rec"]]);
  const denied = await fetchPremiumPlaylists(async () => { throw Object.assign(new Error("forbidden"), { status: 403 }); });
  assert.deepEqual(denied, { archive: [], forYou: [] });
});
