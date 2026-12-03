// @ts-check
// My Music (src/integration/my-music.js): the pure parts and the upload flow, with a fake API.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createMyMusic, addYouTubeLink, audioExt, retrySong, libraryItem, readView, readySongs, sha256Hex, songsPlaylist, titleFromFileName, toMusicPlaylist, uploadSong, waitForSong } from "../src/integration/my-music.js";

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

test("Library item by tier: guest locked; free can open shares; paid sees ready song count", () => {
  const v = readView(body);
  assert.deepEqual(libraryItem(null, null), { title: "My Music", sub: "Sign in", mm: "locked", locked: true });
  assert.equal(libraryItem("free", null).mm, "open");
  assert.equal(libraryItem("paid", v).sub, "1 song");
  const removed = readView({ songs: [{ sha: SHA_A, state: "ready", removed: { reason: "copyright" } }] });
  assert.deepEqual(removed.songs[0].removed, { reason: "copyright" });
  assert.deepEqual(readySongs(removed), []);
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

test("sha256Hex: empty and abc known vectors, including a padded Uint8Array subview", async () => {
  const abcSha = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  assert.equal(await sha256Hex(new Uint8Array()), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(await sha256Hex(new TextEncoder().encode("abc")), abcSha);
  const padded = new Uint8Array([0xff, 0x61, 0x62, 0x63, 0xfe]);
  assert.equal(await sha256Hex(padded.subarray(1, 4)), abcSha);
  assert.deepEqual(padded, new Uint8Array([0xff, 0x61, 0x62, 0x63, 0xfe]));
});

test("uploadSong: presign with the subview hash and size, PUT the exact view without a token, complete", async () => {
  const padded = new Uint8Array([0xff, 0x49, 0x44, 0x33, 1, 2, 3, 0xfe]);
  const bytes = padded.subarray(1, 7);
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
  assert.deepEqual(calls[1], { path: `/v1/music/uploads/${sha}/complete`, method: "POST", body: {} });
  assert.equal(calls.length, 2);
  assert.equal(puts.length, 1);
  assert.equal(puts[0].url, "https://s3.example/put?sig=1");
  assert.equal(puts[0].init.method, "PUT");
  assert.deepEqual(puts[0].init.headers, { "content-type": "application/octet-stream" });
  assert.equal(puts[0].init.credentials, "omit");
  assert.equal(puts[0].init.referrerPolicy, "no-referrer");
  assert.strictEqual(puts[0].init.body, bytes, "PUT retains the original offset/length view");
  assert.deepEqual(bytes, new Uint8Array([0x49, 0x44, 0x33, 1, 2, 3]));
  assert.deepEqual(padded, new Uint8Array([0xff, 0x49, 0x44, 0x33, 1, 2, 3, 0xfe]));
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

/** Controller with a recording renderer, no DOM and no menu place fallback. */
function controller(tierValue = "paid", xr = false) {
  const events = [], plays = [], requests = [];
  let callbacks, currentTier = tierValue, made = 0;
  const renderer = { open: false, tab: "songs", show(tab) { this.tab = currentTier === "free" ? "shared" : tab; this.open = true; events.push("show"); }, refresh() { events.push("refresh"); }, close() { this.open = false; events.push("close"); } };
  const ctl = createMyMusic({
    request: async (path, options) => { requests.push([path, options]); return { status: 200, body }; },
    say: (text) => events.push(text), getMenu: () => ({ xr: { active: xr }, goTo: ({ id }) => events.push(id) }),
    tier: () => currentTier,
    createRenderer: (c) => { callbacks = c; made++; return renderer; },
    learnCopyright: () => events.push("copyright"),
    play: (p, inXr) => { events.push("play"); plays.push([p, inXr]); }
  });
  return { ctl, events, plays, requests, renderer, get callbacks() { return callbacks; }, get made() { return made; }, setTier: (t) => { currentTier = t; } };
}

test("Library opens lazy renderer; refresh redraws kit without installing old places", async () => {
  const c = controller();
  await c.ctl.refresh();
  assert.equal(c.made, 0, "early account refresh does not touch the late shared host");
  assert.equal(c.ctl.onItem({ screen: "library", data: { mm: "open" }, xr: false }), true);
  assert.equal(c.made, 1);
  assert.equal(c.renderer.open, true);
  assert.equal(c.callbacks.getView().songs[0].title, "Beat One");
  await c.ctl.refresh();
  assert.equal(c.renderer.tab, "songs");
  assert.ok(c.events.includes("refresh"));
  c.callbacks.onClose();
  assert.equal(c.events.at(-1), "library");
});

test("renderer Play uses existing music conversion and closes before the game starts", async () => {
  const c = controller("paid", true);
  await c.ctl.refresh();
  c.ctl.onItem({ screen: "library", data: { mm: "open" }, xr: true });
  c.callbacks.onPlaySong(c.ctl.state.view.songs[0]);
  assert.deepEqual(c.events.slice(-2), ["close", "play"]);
  assert.equal(c.plays[0][0].maps[0].id, `upload:${SHA_A}`);
  assert.equal(c.plays[0][0].maps[0].songName, "Beat One");
  assert.equal(c.plays[0][1], true);
  c.callbacks.onPlaySong(c.ctl.state.view.songs[3]);
  assert.equal(c.plays.length, 1, "removed song cannot start a run");
  c.callbacks.onLearnCopyright(c.ctl.state.view.songs[3]);
  assert.equal(c.events.at(-1), "copyright");
});

test("free renderer plays original shared API songs but refuses paid song playback", async () => {
  const c = controller("free");
  await c.ctl.refresh();
  c.ctl.onItem({ screen: "library", data: { mm: "open" }, xr: false });
  assert.equal(c.renderer.tab, "shared");
  c.callbacks.onPlaySong(c.ctl.state.view.songs[0]);
  assert.equal(c.plays.length, 0);
  c.callbacks.onPlayPlaylist(c.ctl.state.view.sharedWithMe[0], { shared: true });
  assert.equal(c.plays[0][0].source, "my-music");
  assert.equal(c.plays[0][0].maps[0].id, `upload:${SHA_C}`);
  assert.equal(c.plays[0][0].name, "Friend mix");
  c.callbacks.onPlayPlaylist({ ...c.ctl.state.view.sharedWithMe[0], owner: "other" }, { shared: true });
  assert.equal(c.plays.length, 1, "owner remains part of shared identity");
});

test("renderer retry calls existing POST then redraws ready result", async () => {
  const c = controller();
  await c.ctl.refresh();
  c.ctl.onItem({ screen: "library", data: { mm: "open" }, xr: false });
  c.callbacks.onRetry(c.ctl.state.view.songs[0]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(c.requests.some(([path, o]) => path === `/v1/music/${SHA_A}/retry` && o?.method === "POST"));
  assert.ok(c.events.includes("refresh"));
});

test("retrySong posts /v1/music/:sha/retry", async () => {
  /** @type {unknown[]} */
  const sent = [];
  const request = async (/** @type {string} */ path, /** @type {{method?: string}} */ o = {}) => { sent.push([path, o.method]); return { status: 200, body: { sha: SHA_A, state: "generating" } }; };
  assert.equal(await retrySong({ request, sha: SHA_A }), "generating");
  assert.deepEqual(sent, [[`/v1/music/${SHA_A}/retry`, "POST"]]);
});
