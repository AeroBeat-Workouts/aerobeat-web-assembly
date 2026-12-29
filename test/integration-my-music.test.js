// @ts-check
// My Music (src/integration/my-music.js): the pure parts and the upload flow, with a fake API.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deleteMusicItem, updateMusicSong, saveMusicPlaylist, createMyMusic, addYouTubeLink, audioExt, retrySong, libraryItem, readView, readySongs, sha256Hex, songsPlaylist, titleFromFileName, toMusicPlaylist, uploadSong, waitForSong } from "../src/integration/my-music.js";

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

test('song edits require the same upload and the requested metadata', async () => {
  const fields = { title: 'New title', artist: '' };
  await updateMusicSong(async (path, options) => {
    assert.equal(path, `/v1/music/${SHA_A}`);
    assert.deepEqual(options, { method: 'PUT', body: fields });
    return { status: 200, body: { sha: SHA_A, ...fields } };
  }, SHA_A, fields);
  await assert.rejects(updateMusicSong(async () => ({ status: 200, body: { sha: SHA_B, ...fields } }), SHA_A, fields), /confirm/);
});

test('owner deletes require the server to confirm the selected playlist or song', async () => {
  await deleteMusicItem(async (path, options) => {
    assert.equal(path, '/v1/music/playlists/mix%2B1');
    assert.deepEqual(options, { method: 'DELETE' });
    return { status: 200, body: { deleted: 'mix+1' } };
  }, 'playlist', 'mix+1');
  await deleteMusicItem(async (path, options) => {
    assert.equal(path, `/v1/music/${SHA_A}`);
    assert.deepEqual(options, { method: 'DELETE' });
    return { status: 200, body: { removed: SHA_A } };
  }, 'song', SHA_A);
  await assert.rejects(deleteMusicItem(async () => ({ status: 200, body: { removed: SHA_B } }), 'song', SHA_A), /confirm/);
  await assert.rejects(deleteMusicItem(async () => ({ status: 404, body: {} }), 'playlist', 'other'), /confirm/);
});

test('switching between paid athletes discards delayed music and stops old retries', async () => {
  let athlete = 'first', finish, calls = 0;
  const music = createMyMusic({ identity: () => athlete, tier: () => 'paid', say() {}, getMenu: () => null,
    request: async () => { calls++; return new Promise(resolve => { finish = resolve; }); } });
  const pending = music.refresh();
  athlete = 'second';
  music.dispose();
  finish({ status: 200, body });
  assert.equal(await pending, null);
  athlete = 'first';
  await music.retry(SHA_A);
  assert.equal(calls, 1);
  assert.equal(music.state.view, null);
});

test('saving a mix twice updates its visibility without changing the upload identity', async () => {
  const draft = { title: 'Mix', visibility: 'private', songs: body.playlists[0].songs };
  const id = await saveMusicPlaylist(async (path, options) => {
    assert.equal(path, '/v1/music/playlists');
    assert.deepEqual(options, { method: 'POST', body: draft });
    return { status: 201, body: { ...draft, id: 'mix+1' } };
  }, null, draft);
  const edit = { ...draft, visibility: 'unlisted' };
  assert.equal(await saveMusicPlaylist(async (path, options) => {
    assert.equal(path, '/v1/music/playlists/mix%2B1');
    assert.deepEqual(options, { method: 'PUT', body: edit });
    return { status: 200, body: { ...edit, id } };
  }, id, edit), id);
  await assert.rejects(saveMusicPlaylist(async () => ({ status: 200, body: { ...draft, id } }), id, edit), /confirm/);
});

test("readView and readySongs: only ready songs with a hash are playable", () => {
  const v = readView(body);
  assert.equal(v.songs.length, 4);
  assert.deepEqual(readySongs(v).map((s) => s.title), ["Beat One"]);
  assert.deepEqual(v.playlists[0].shares, ["friend-1"]);
  assert.equal(v.sharedWithMe[0].ownerHandle, "dj#0042");
  assert.deepEqual(readView(null).songs, []);
  assert.equal(readView(body).canEditSongDetails, false);
  assert.equal(readView({ canEditSongDetails: true }).canEditSongDetails, true);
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
  assert.deepEqual(shared.maps.map((m) => m.songName), ["Song 1", "Song 2"]);
  assert.equal(shared.name, "Friend mix");
});

test("owner uploads retain server song identity and visibility separately from package and playlist", () => {
  const v = readView({
    songs: [{ ...body.songs[0], songId: "Owner+42", visibility: "private" }],
    playlists: [{ ...body.playlists[0], visibility: "public" }]
  });
  for (const p of [songsPlaylist(v), toMusicPlaylist(v.playlists[0], v.songs)]) {
    assert.partialDeepStrictEqual(p.maps[0], { provider: "upload", mapId: SHA_A, id: `upload:${SHA_A}`, songId: "Owner+42", visibility: "private" });
  }
});

test("same-package uploads keep labels tied to their server song IDs", () => {
  const v = readView({ songs: [
    { ...body.songs[0], songId: "upload-a", visibility: "private", title: "Owner copy", artist: "A" },
    { ...body.songs[0], songId: "upload-b", visibility: "public", title: "Public copy", artist: "B" }
  ] });
  assert.deepEqual(songsPlaylist(v).maps.map((m) => [m.songName, m.artist]), [["Owner copy", "A"], ["Public copy", "B"]]);
});

test("linked Preview uses authorized upload labels rather than a listener's same-file copy", () => {
  const ref = { provider: "upload", mapId: SHA_A, songId: "upload-owner", visibility: "unlisted", title: "Owner track", artist: "Owner artist" };
  const view = readView({ playlists: [{ id: "linked", owner: "other", songs: [ref] }] });
  for (const library of [[], readView(body).songs]) {
    const [map] = toMusicPlaylist(view.playlists[0], library).maps;
    assert.deepEqual([map.songName, map.artist, map.songId, map.visibility], [ref.title, ref.artist, ref.songId, ref.visibility]);
  }
});

test("shared upload refs retain per-song metadata without borrowing a listener's matching package", () => {
  const ref = { provider: "upload", mapId: SHA_A };
  const v = readView({
    songs: [{ ...body.songs[0], songId: "listener", visibility: "public" }],
    sharedWithMe: [{ ...body.sharedWithMe[0], visibility: "public", songs: [
      { ...ref, songId: "opaque:A", visibility: "unlisted" }, {},
      { ...ref, songId: "opaque:B", visibility: "public" }, ref
    ] }]
  });
  for (const library of [v.songs, []]) {
    const { maps } = toMusicPlaylist(v.sharedWithMe[0], library);
    assert.equal(maps.length, 3);
    assert.deepEqual(maps.map((m) => m.songName), ["Song 1", "Song 3", "Song 4"]);
    assert.ok(maps.every((m) => m.artist !== "Me"));
    assert.partialDeepStrictEqual(maps[0], { mapId: SHA_A, songId: "opaque:A", visibility: "unlisted" });
    assert.partialDeepStrictEqual(maps[1], { mapId: SHA_A, songId: "opaque:B", visibility: "public" });
    assert.equal("songId" in maps[2], false);
    assert.equal("visibility" in maps[2], false);
  }
});

test("Library item: guests see Sign in without a paid crown; signed-in tiers see ready count", () => {
  const v = readView(body);
  assert.deepEqual(libraryItem(null, null), { title: "My Music", sub: "Sign in", mm: "open" });
  assert.equal(libraryItem("free", null).mm, "open");
  assert.equal(libraryItem("paid", v).sub, "1 song");
  assert.equal(libraryItem("free", v).sub, "1 song");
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
  const renderer = { open: false, tab: "songs", show(tab) { this.tab = tab; this.open = true; events.push("show"); }, refresh() { events.push("refresh"); }, close() { this.open = false; events.push("close"); } };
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

test("free renderer plays owned and shared music while retaining identity, readiness and guest boundaries", async () => {
  const c = controller("free");
  await c.ctl.refresh();
  c.ctl.onItem({ screen: "library", data: { mm: "open" }, xr: false });
  await new Promise((resolve) => setImmediate(resolve)); // Settle the normal onItem refresh before sign-out.
  assert.equal(c.renderer.tab, "songs");
  const v = c.ctl.state.view;
  c.callbacks.onPlaySong(v.songs[0]);
  assert.equal(c.plays[0][0].maps[0].id, `upload:${SHA_A}`);
  for (const song of [v.songs[1], v.songs[3], { ...v.songs[0], sha: "unknown" }]) c.callbacks.onPlaySong(song);
  assert.equal(c.plays.length, 1, "unready, removed and unknown songs cannot play");
  c.callbacks.onPlayPlaylist(v.playlists[0], { shared: false });
  assert.equal(c.plays[1][0].name, "Mix");
  c.callbacks.onPlayPlaylist(v.sharedWithMe[0], { shared: true });
  assert.equal(c.plays[2][0].name, "Friend mix");
  for (const shared of [false, true]) {
    const p = shared ? v.sharedWithMe[0] : v.playlists[0];
    c.callbacks.onPlayPlaylist({ ...p, owner: "other" }, { shared });
    c.callbacks.onPlayPlaylist({ ...p, id: "unknown" }, { shared });
  }
  assert.equal(c.plays.length, 3, "playlist id and owner remain required");
  const before = c.requests.length;
  c.callbacks.onShare({ ...v.playlists[0], owner: "other" });
  c.callbacks.onShare({ ...v.playlists[0], id: "unknown" });
  c.callbacks.onRetry(v.songs[3]); c.callbacks.onRetry({ sha: "unknown" });
  assert.equal(c.requests.length, before, "invalid share/retry identities issue no request");
  c.setTier(null);
  c.callbacks.onAdd(); c.callbacks.onNewPlaylist(); c.callbacks.onShare(v.playlists[0]); c.callbacks.onRetry(v.songs[0]);
  c.callbacks.onPlaySong(v.songs[0]);
  c.callbacks.onPlayPlaylist(v.playlists[0], { shared: false });
  c.callbacks.onPlayPlaylist(v.sharedWithMe[0], { shared: true });
  assert.equal(c.plays.length, 3, "stale callbacks cannot play private music after sign-out");
  await c.ctl.refresh();
  assert.equal(c.ctl.state.view, null);
  assert.equal(c.requests.length, before, "guest refresh makes no private request");
});

test("free Add routes to the host; DOM Create/Share and account guards remain intact", async () => {
  // Only the form methods used by this controller; no browser or real API.
  const element = (tag) => ({
    tag, children: [], events: {}, attrs: {}, value: "", checked: false, disabled: false,
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren() { this.children = []; },
    setAttribute(key, value) { this.attrs[key] = value; },
    addEventListener(type, fn) { this.events[type] = fn; },
    querySelector(selector) {
      const match = (node) => selector.startsWith("[data-mm=") ? node.attrs["data-mm"] === selector.slice(9, -1) : selector.startsWith(".") ? node.className === selector.slice(1) : node.tag === selector;
      const walk = (node) => { for (const child of node.children) { if (match(child)) return child; const found = walk(child); if (found) return found; } return null; };
      return walk(this);
    }
  });
  const doc = { head: element("head"), body: element("body"), createElement: element };
  let tier = "free", callbacks;
  const calls = [], notes = [];
  const renderer = { show() {}, refresh() {}, close() {} };
  let adds = 0;
  const ctl = createMyMusic({ document: doc, tier: () => tier, getMenu: () => ({ xr: { active: false } }), onAdd: () => { adds++; },
    say: (text) => notes.push(text), play() {}, learnCopyright() {}, createRenderer: (c) => { callbacks = c; return renderer; },
    request: async (path, options) => { calls.push([path, options]); return { status: 200, body: path === '/v1/music/youtube' ? { sha: SHA_A } : body }; } });
  await ctl.refresh(); ctl.onItem({ data: { mm: "open" }, screen: "library", xr: false });
  await new Promise((resolve) => setImmediate(resolve));
  const find = (key) => doc.body.querySelector(`[data-mm=${key}]`);
  const form = () => doc.body.querySelector("form");
  const submit = () => form().events.submit({ preventDefault() {} });
  callbacks.onAdd(); assert.equal(adds, 1); assert.equal(form(), null);
  const progress = [];
  const input = { file: null, link: " https://www.youtube.com/watch?v=9bZkp7q19f0 ", title: " Beat ", artist: " Me ", attest: true, onProgress: t => progress.push(t) };
  const before = calls.length;
  await assert.rejects(ctl.upload({ ...input, attest: false }), /rights/);
  await assert.rejects(ctl.upload({ ...input, link: " " }), /audio file/);
  tier = null; callbacks.onAdd(); assert.equal(adds, 1);
  await assert.rejects(ctl.upload(input), /Sign in/);
  assert.equal(calls.length, before);
  tier = "free";
  const song = await ctl.upload(input);
  assert.deepEqual(calls[before], ["/v1/music/youtube", { method: "POST", body: { url: input.link.trim(), title: "Beat", artist: "Me", attest: true } }]);
  assert.equal(song, ctl.state.view.songs[0]);
  assert.deepEqual(progress.slice(0, 2), ["Fetching the song…", "Making your maps…"]);
  assert.match(progress.at(-1), /^Ready:/);
  assert.equal(form(), null);
  callbacks.onNewPlaylist(); find("playlist-title").value = "Free mix"; find("playlist-title").events.input(); submit();
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(calls.some(([path, o]) => path === "/v1/music/playlists" && o?.method === "POST"));
  const own = ctl.state.view.playlists[0];
  callbacks.onShare({ ...own, owner: "other" }); assert.equal(find("friends"), null, "foreign owner cannot open Share");
  callbacks.onShare(own); await new Promise((resolve) => setImmediate(resolve)); assert.ok(find("friends")); submit();
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(calls.some(([path, o]) => path === "/v1/music/playlists/p1/shares" && o?.method === "PUT"));
  callbacks.onNewPlaylist(); find("playlist-title").value = "Guest mix"; find("playlist-title").events.input();
  tier = null; const signedOut = calls.length; submit();
  callbacks.onAdd(); callbacks.onNewPlaylist(); callbacks.onShare(own); callbacks.onRetry(ctl.state.view.songs[0]);
  assert.equal(calls.length, signedOut, "all private entry points remain signed-in only");
  assert.ok(notes.some((text) => text.includes("Sign in")));
  assert.ok(!notes.some((text) => text.includes("Premium")));
});

test("native duplicate file resolves the failed song, then retry refreshes the library", async () => {
  const file = new File(["abc"], "Beat.mp3", { type: "audio/mpeg" });
  const sha = await sha256Hex(new Uint8Array(await file.arrayBuffer()));
  const progress = [], calls = [];
  let state = "failed";
  const ctl = createMyMusic({ tier: () => "free", say() {}, fetch: async () => assert.fail("no duplicate PUT"),
    request: async path => {
      calls.push(path);
      if (path === "/v1/music/uploads") throw Object.assign(new Error("duplicate"), { status: 409 });
      if (path === `/v1/music/${sha}/retry`) state = "ready";
      return { status: 200, body: { songs: [{ sha, title: "Beat", state, error: "Map failed" }] } };
    } });
  const input = { file, link: "", title: "Beat", artist: "", attest: true, onProgress: text => progress.push(text) };
  const pending = ctl.upload(input);
  await assert.rejects(ctl.upload(input), /already being added/);
  const failed = await pending;
  assert.equal(failed.state, "failed");
  assert.deepEqual(progress, ["Reading the file…", "Already in your library.", "Could not make maps for Beat: Map failed"]);
  await ctl.retry(failed.sha);
  assert.ok(calls.includes(`/v1/music/${sha}/retry`));
  assert.equal(ctl.state.view.songs[0].state, "ready");
});

test("changing athletes during file read stops the upload before presign", async () => {
  let owner = "one";
  const ctl = createMyMusic({ identity: () => owner, tier: () => "free", request: async () => assert.fail("stale request") });
  const pending = ctl.upload({ file: new File(["abc"], "Beat.mp3"), link: "", title: "Beat", artist: "", attest: true });
  owner = "two";
  await assert.rejects(pending, /account changed/);
  assert.equal(ctl.state.busy, false);
});

test("free renderer retry calls existing POST then redraws ready result", async () => {
  const c = controller("free");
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
