// @ts-check
// My Music (src/integration/my-music.js): the pure parts and the upload flow, with a fake API.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { addYouTubeLink, audioExt, retrySong, libraryItem, musicPlaces, readView, readySongs, sha256Hex, songsPlaylist, titleFromFileName, toMusicPlaylist, uploadSong, waitForSong } from "../src/integration/my-music.js";

const SHA_A = "a".repeat(64), SHA_B = "b".repeat(64), SHA_C = "c".repeat(64);
/** GET /v1/music as the live API answers it (bsgen-service src/domain/music.js view). */
const body = {
  tier: "paid", limits: { maxSongs: 500, maxPlaylists: 50 }, usage: { songs: 3, bytes: 1000 }, rightsAcceptedAt: null,
  songs: [
    { sha: SHA_A, song: `upload:${SHA_A}`, provider: "upload", mapId: SHA_A, title: "Beat One", artist: "Me", state: "ready", source: "file" },
    { sha: SHA_B, provider: "upload", mapId: SHA_B, title: "Beat Two", artist: "", state: "generating", source: "youtube", youtubeId: "9bZkp7q19f0" },
    { youtubeId: "xxxxxxxxxxx", title: null, state: "fetching" },
    { sha: SHA_C, provider: "upload", mapId: SHA_C, title: "Gone", artist: "", state: "removed" }
  ],
  playlists: [{ id: "p1", owner: "me", title: "Mix", songs: [{ provider: "upload", mapId: SHA_A }], shares: ["friend-1"] }],
  sharedWithMe: [{ id: "p9", owner: "friend-2", ownerHandle: "dj#0042", title: "Friend mix", songs: [{ provider: "upload", mapId: SHA_C }, { provider: "upload", mapId: "d".repeat(64) }] }]
};

test("readView and readySongs: only ready songs with a hash are playable", () => {
  const v = readView(body);
  assert.equal(v.songs.length, 4);
  assert.deepEqual(readySongs(v).map((s) => s.title), ["Beat One"]);
  assert.deepEqual(v.playlists[0].shares, ["friend-1"]);
  assert.equal(v.sharedWithMe[0].ownerHandle, "dj#0042");
  assert.deepEqual(readView(null).songs, []);
});

test("songs become API maps: provider upload, mapId = sha, title from the library", () => {
  const v = readView(body);
  const p = songsPlaylist(v);
  assert.equal(p.maps.length, 1);
  const map = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (p.maps[0]));
  assert.equal(map.provider, "upload"); assert.equal(map.mapId, SHA_A); assert.equal(map.id, `upload:${SHA_A}`);
  assert.equal(map.songName, "Beat One"); assert.equal(map.artist, "Me");
  assert.equal(p.source, "my-music");
  // A friend's shared songs are not in this library: numbered titles.
  const shared = toMusicPlaylist(v.sharedWithMe[0], v.songs);
  assert.deepEqual(shared.maps.map((m) => m.songName), ["Gone", "Song 2"]);
  assert.equal(shared.name, "Friend mix");
});

test("Library item and places by tier: guest locked, free Shared with me only, paid everything", () => {
  const v = readView(body);
  assert.deepEqual(libraryItem(null, null), { title: "My Music", sub: "Sign in", mm: "locked", locked: true });
  assert.equal(libraryItem("free", null).mm, "open");
  assert.equal(libraryItem("paid", v).sub, "1 song");
  const paid = Object.fromEntries(musicPlaces({ tier: "paid", view: v }));
  assert.deepEqual(paid["my-music"].items.map((i) => [i.title, i.mm]), [["Songs", "songs"], ["My playlists", "playlists"], ["Shared with me", "shared"], ["Add song", "add"]]);
  assert.equal(paid["my-music"].lines[0], "3 of 500 songs");
  for (const [, spec] of Object.entries(paid)) assert.ok(spec.items.length >= 1 && spec.items.length <= 4);
  const free = Object.fromEntries(musicPlaces({ tier: "free", view: { ...v, tier: "free", playlists: [] } }));
  assert.deepEqual(free["my-music"].items.map((i) => [i.title, i.locked ?? false]), [["Songs", true], ["My playlists", true], ["Shared with me", false], ["Add song", true]]);
  assert.deepEqual(free["mm-shared"].items.map((i) => [i.title, i.sub, i.mm]), [["Friend mix", "From dj", "play-shared"]]);
  const vr = Object.fromEntries(musicPlaces({ tier: "paid", view: v, xr: true, playlistId: "p1" }));
  assert.equal(vr["my-music"].items[3].sub, "From a browser");
  assert.deepEqual(vr["mm-playlist"].items.map((i) => i.mm), ["play-mine", "share"]);
});

test("audioExt and titleFromFileName", () => {
  assert.equal(audioExt({ name: "x.MP3" }), "mp3");
  assert.equal(audioExt({ name: "blob", type: "audio/mpeg" }), "mp3");
  assert.equal(audioExt({ name: "doc.pdf", type: "application/pdf" }), null);
  assert.equal(titleFromFileName("my_song-01.mp3"), "my song-01");
});

test("sha256Hex matches node:crypto", async () => {
  const bytes = new TextEncoder().encode("aerobeat");
  assert.equal(await sha256Hex(bytes), createHash("sha256").update(bytes).digest("hex"));
});

test("uploadSong: presign with the hash and size, PUT the bytes to S3 without a token, complete", async () => {
  const bytes = new Uint8Array([0x49, 0x44, 0x33, 1, 2, 3]);
  const sha = createHash("sha256").update(bytes).digest("hex");
  /** @type {{path: string, method?: string, body?: unknown}[]} */
  const calls = [];
  /** @type {{url: string, init: RequestInit}[]} */
  const puts = [];
  const request = async (/** @type {string} */ path, /** @type {{method?: string, body?: unknown}} */ o = {}) => {
    calls.push({ path, ...o });
    if (path === "/v1/music/uploads") return { status: 201, body: { sha, uploadUrl: "https://s3.example/put?sig=1", method: "PUT", headers: { "content-type": "application/octet-stream" } } };
    return { status: 200, body: { sha, state: "generating" } };
  };
  /** @type {typeof fetch} */
  const fetchImpl = async (url, init = {}) => { puts.push({ url: String(url), init }); return new Response(null, { status: 200 }); };
  const progress = /** @type {string[]} */ ([]);
  const r = await uploadSong({ request, fetch: fetchImpl, file: { name: "Beat.mp3", type: "audio/mpeg", bytes }, title: "Beat", artist: "Me", attest: true, onProgress: (t) => progress.push(t) });
  assert.deepEqual(r, { sha, state: "generating" });
  assert.deepEqual(calls[0], { path: "/v1/music/uploads", method: "POST", body: { sha256: sha, bytes: 6, ext: "mp3", title: "Beat", artist: "Me", attest: true } });
  assert.equal(calls[1].path, `/v1/music/uploads/${sha}/complete`);
  assert.equal(puts.length, 1);
  assert.equal(puts[0].url, "https://s3.example/put?sig=1");
  assert.equal(puts[0].init.method, "PUT");
  assert.deepEqual(puts[0].init.headers, { "content-type": "application/octet-stream" });
  assert.equal(puts[0].init.credentials, "omit");
  assert.deepEqual(progress, ["Reading the file…", "Uploading…", "Making your maps…"]);
});

test("uploadSong refuses without the rights box or with a non-audio file; a failed PUT throws", async () => {
  const request = async () => ({ status: 201, body: { uploadUrl: "https://s3.example/put" } });
  const file = { name: "a.mp3", bytes: new Uint8Array([1]) };
  await assert.rejects(uploadSong({ request, file, title: "", artist: "", attest: false }), /rights/u);
  await assert.rejects(uploadSong({ request, file: { name: "a.txt", bytes: new Uint8Array([1]) }, title: "", artist: "", attest: true }), /audio file/u);
  await assert.rejects(uploadSong({ request, fetch: async () => new Response(null, { status: 403 }), file, title: "", artist: "", attest: true }), /HTTP 403/u);
});

test("addYouTubeLink sends the link with attest", async () => {
  /** @type {unknown[]} */
  const sent = [];
  const request = async (/** @type {string} */ path, /** @type {{body?: unknown}} */ o = {}) => { sent.push([path, o.body]); return { status: 202, body: { youtubeId: "9bZkp7q19f0", state: "fetching" } }; };
  const r = await addYouTubeLink({ request, url: "https://youtu.be/9bZkp7q19f0", title: "", artist: "", attest: true });
  assert.deepEqual(sent, [["/v1/music/youtube", { url: "https://youtu.be/9bZkp7q19f0", attest: true }]]);
  assert.equal(r.youtubeId, "9bZkp7q19f0");
  await assert.rejects(addYouTubeLink({ request, url: "x", title: "", artist: "", attest: false }), /rights/u);
});

test("waitForSong polls GET /v1/music until the song is ready", async () => {
  const states = ["uploading", "generating", "ready"];
  let n = 0;
  const request = async () => ({ status: 200, body: { songs: [{ sha: SHA_A, title: "Beat", state: states[Math.min(n++, 2)] }] } });
  const song = await waitForSong({ request, match: (s) => s.sha === SHA_A, sleep: async () => {} });
  assert.equal(song.state, "ready");
  assert.equal(n, 3);
});

test("retrySong posts /v1/music/:sha/retry", async () => {
  /** @type {unknown[]} */
  const sent = [];
  const request = async (/** @type {string} */ path, /** @type {{method?: string}} */ o = {}) => { sent.push([path, o.method]); return { status: 200, body: { sha: SHA_A, state: "generating" } }; };
  assert.equal(await retrySong({ request, sha: SHA_A }), "generating");
  assert.deepEqual(sent, [[`/v1/music/${SHA_A}/retry`, "POST"]]);
});
