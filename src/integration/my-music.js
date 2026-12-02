// @ts-check
// My Music for the integration build (plan .plans/2026-12-02-my-music.md, slice M3).
//
//   Library   A "My Music" item on the Library place. Paid athletes open the my-music place:
//             Songs (the library played as one playlist), My playlists, Shared with me, Add song.
//             Free athletes get Shared with me only (the rest locked with Premium); guests see
//             the item locked.
//   Songs     A library song is an API song: provider "upload", mapId = the file's SHA-256. It plays
//             like any API playlist song (api-content.js prepare: package, then GET …/audio).
//   Add song  Flat only (VR says "Add songs from a browser"): a small DOM overlay. A file is hashed
//             in the browser (crypto.subtle), POST /v1/music/uploads gives a size-locked presigned
//             PUT, the bytes go straight to S3, then POST …/complete queues the maps. A YouTube link
//             is POST /v1/music/youtube. Both need the "I have the rights to upload this" box. The
//             overlay polls GET /v1/music until the song is ready.
//   Sharing   "New playlist" (from my ready songs) and "Share" (a friend checklist from GET
//             /v1/friends, saved with PUT /v1/music/playlists/:id/shares).
//
// API calls go through the page's signed-in client (auth.api.request); this module holds no token.
import { toMenuPlaylist } from "./api-content.js";

/**
 * @typedef {import("./catalog.js").CatalogPlaylist} CatalogPlaylist
 * @typedef {{status: number, body: Record<string, unknown> | null}} ApiAnswer
 * @typedef {(path: string, options?: {method?: string, body?: unknown}) => Promise<ApiAnswer>} Request
 * @typedef {{sha: string, provider: string, mapId: string, title: string, artist: string, state: string, source?: string, youtubeId?: string, error?: string}} MusicSong
 * @typedef {{id: string, owner: string, title: string, songs: {provider: string, mapId: string}[], shares?: string[], ownerHandle?: string | null}} MusicPlaylist
 * @typedef {{tier: string, limits: Record<string, number>, usage: {songs: number, bytes: number}, rightsAcceptedAt: string | null, songs: MusicSong[], playlists: MusicPlaylist[], sharedWithMe: MusicPlaylist[]}} MusicView
 * @typedef {{title: string, sub: string | null, mm?: string, locked?: boolean, playlistId?: string, owner?: string}} PlaceItem
 * @typedef {{title: string, lines: string[], items: PlaceItem[], more: boolean}} PlaceSpec
 */

/** File extensions the API accepts, and the browser MIME types that mean them. */
export const AUDIO_EXTS = Object.freeze(["mp3", "m4a", "ogg", "flac", "wav", "webm"]);
const MIME_EXT = /** @type {Record<string, string>} */ ({ "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "m4a", "audio/ogg": "ogg", "audio/flac": "flac", "audio/x-flac": "flac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/wave": "wav", "audio/webm": "webm" });

/** @param {unknown} v @returns {Record<string, unknown>} */
const obj = (v) => (v && typeof v === "object" ? /** @type {Record<string, unknown>} */ (v) : {});
const premium = (/** @type {string | null} */ tier) => tier === "paid" || tier === "admin";
const plural = (/** @type {number} */ n, /** @type {string} */ word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The API's file extension for a file (its name first, then its type), or null. @param {{name: string, type?: string}} file */
export function audioExt(file) {
  const ext = String(file.name).toLowerCase().split(".").pop() ?? "";
  if (AUDIO_EXTS.includes(ext)) return ext;
  return MIME_EXT[String(file.type ?? "").toLowerCase()] ?? null;
}

/** A title from a file name ("my_song-01.mp3" → "my song-01"). @param {string} name */
export const titleFromFileName = (name) => String(name).replace(/\.[^.]+$/u, "").replace(/_/gu, " ").trim();

/** GET /v1/music as a typed view (missing parts empty). @param {Record<string, unknown> | null} body @returns {MusicView} */
export function readView(body) {
  const b = obj(body);
  const list = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.map(obj) : []);
  const playlist = (/** @type {Record<string, unknown>} */ p) => ({ id: String(p.id ?? ""), owner: String(p.owner ?? ""), title: String(p.title ?? "Playlist"), songs: list(p.songs).map((s) => ({ provider: String(s.provider ?? ""), mapId: String(s.mapId ?? "") })), shares: Array.isArray(p.shares) ? p.shares.filter((x) => typeof x === "string") : [], ownerHandle: typeof p.ownerHandle === "string" ? p.ownerHandle : null });
  return {
    tier: String(b.tier ?? ""), limits: /** @type {Record<string, number>} */ (obj(b.limits)), usage: { songs: Number(obj(b.usage).songs ?? 0), bytes: Number(obj(b.usage).bytes ?? 0) },
    rightsAcceptedAt: typeof b.rightsAcceptedAt === "string" ? b.rightsAcceptedAt : null,
    songs: list(b.songs).map((s) => ({ sha: String(s.sha ?? ""), provider: String(s.provider ?? "upload"), mapId: String(s.mapId ?? s.sha ?? ""), title: String(s.title ?? "Song"), artist: String(s.artist ?? ""), state: String(s.state ?? ""), ...(s.source ? { source: String(s.source) } : {}), ...(s.youtubeId ? { youtubeId: String(s.youtubeId) } : {}), ...(s.error ? { error: String(s.error) } : {}) })),
    playlists: list(b.playlists).map(playlist), sharedWithMe: list(b.sharedWithMe).map(playlist)
  };
}

/** Ready (playable) library songs. @param {MusicView | null} view */
export const readySongs = (view) => (view?.songs ?? []).filter((s) => s.state === "ready" && s.sha);

/**
 * A My Music playlist as a menu playlist. API songs get their title and artist from the athlete's
 * library; a friend's shared song is not in it, so it is "Song n" (the API sends no titles).
 * `source` is "my-music", so the host records no playlist_play for it (not an API catalog playlist).
 * @param {{id: string, title: string, songs: {provider: string, mapId: string}[]}} playlist @param {MusicSong[]} library
 * @returns {CatalogPlaylist}
 */
export function toMusicPlaylist(playlist, library) {
  const bySha = new Map(library.map((s) => [s.sha, s]));
  const songs = playlist.songs.map((s, i) => ({ ...s, title: bySha.get(s.mapId)?.title ?? `Song ${i + 1}` }));
  const menu = toMenuPlaylist({ id: playlist.id, title: playlist.title, songs });
  for (const map of menu.maps) { const own = bySha.get(/** @type {{mapId: string}} */ (/** @type {unknown} */ (map)).mapId); if (own) map.artist = own.artist; }
  return { ...menu, owner: "My Music", source: "my-music" };
}

/** The athlete's ready songs as one playlist ("Songs"). @param {MusicView | null} view */
export const songsPlaylist = (view) => toMusicPlaylist({ id: "my-music-songs", title: "My songs", songs: readySongs(view).map((s) => ({ provider: "upload", mapId: s.sha })) }, view?.songs ?? []);

/**
 * The My Music item on the Library place.
 * @param {string | null} tier @param {MusicView | null} view
 * @returns {PlaceItem}
 */
export function libraryItem(tier, view) {
  if (tier === null) return { title: "My Music", sub: "Sign in", mm: "locked", locked: true };
  if (!premium(tier)) return { title: "My Music", sub: "Shared with me", mm: "open" };
  return { title: "My Music", sub: plural(readySongs(view).length, "song"), mm: "open" };
}

/**
 * The my-music place and its sub-places, as [id, spec] (a place holds at most four items).
 * @param {{tier: string | null, view: MusicView | null, xr?: boolean, playlistId?: string | null}} o
 * @returns {[string, PlaceSpec][]}
 */
export function musicPlaces({ tier, view, xr = false, playlistId = null }) {
  const paid = premium(tier);
  const shared = view?.sharedWithMe ?? [], mine = view?.playlists ?? [], ready = readySongs(view);
  const working = (view?.songs ?? []).filter((s) => ["uploading", "generating", "fetching"].includes(s.state)).length;
  const lock = (/** @type {string} */ title) => ({ title, sub: "Premium", mm: "locked", locked: true });
  const max = Number(view?.limits?.maxSongs ?? 0);
  /** @type {PlaceSpec} */
  const home = paid
    ? { title: "My Music", lines: [`${view?.usage.songs ?? 0} of ${max} songs`, working ? `${working} making maps` : "Your songs and playlists"], more: true, items: [
      { title: "Songs", sub: ready.length ? `Play all ${ready.length}` : "No songs yet", mm: "songs" },
      { title: "My playlists", sub: plural(mine.length, "playlist"), mm: "playlists" },
      { title: "Shared with me", sub: plural(shared.length, "playlist"), mm: "shared" },
      { title: "Add song", sub: xr ? "From a browser" : "File or link", mm: "add" }] }
    : { title: "My Music", lines: ["Playlists friends shared", "Premium: your own songs"], more: true, items: [
      lock("Songs"), lock("My playlists"), { title: "Shared with me", sub: plural(shared.length, "playlist"), mm: "shared" }, lock("Add song")] };
  const playlists = { title: "My playlists", lines: [plural(mine.length, "playlist"), "Select one to play or share"], more: true,
    items: [...mine.slice(0, 3).map((p) => ({ title: p.title, sub: `${plural(p.songs.length, "song")}${p.shares?.length ? ` · shared` : ""}`, mm: "playlist", playlistId: p.id })),
      { title: "New playlist", sub: xr ? "From a browser" : "From my songs", mm: "new" }] };
  const sharedPlace = { title: "Shared with me", lines: [plural(shared.length, "playlist"), "Hold one to play"], more: true,
    items: shared.length ? shared.slice(0, 4).map((p) => ({ title: p.title, sub: p.ownerHandle ? `From ${p.ownerHandle.replace(/#\d+$/u, "")}` : "From a friend", mm: "play-shared", playlistId: p.id, owner: p.owner })) : [{ title: "Nothing yet", sub: "Friends can share playlists" }] };
  const open = mine.find((p) => p.id === playlistId) ?? null;
  const playlist = open
    ? { title: open.title, lines: [plural(open.songs.length, "song"), open.shares?.length ? `Shared with ${plural(open.shares.length, "friend")}` : "Not shared"], more: true,
      items: [{ title: "Play", sub: plural(open.songs.length, "song"), mm: "play-mine", playlistId: open.id }, { title: "Share", sub: xr ? "From a browser" : "With friends", mm: "share", playlistId: open.id }] }
    : { title: "Playlist", lines: ["Not found"], more: true, items: [{ title: "Empty", sub: "No playlist" }] };
  return [["my-music", home], ["mm-playlists", playlists], ["mm-shared", sharedPlace], ["mm-playlist", playlist]];
}

// ---------------------------------------------------------------------------
// Adding songs
// ---------------------------------------------------------------------------

/** Hex SHA-256 of some bytes (crypto.subtle). @param {Uint8Array} bytes @param {Crypto} [cryptoImpl] */
export async function sha256Hex(bytes, cryptoImpl = globalThis.crypto) {
  const digest = new Uint8Array(await cryptoImpl.subtle.digest("SHA-256", /** @type {BufferSource} */ (bytes)));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Uploads one file to the athlete's library: hash, POST /v1/music/uploads (presigned PUT), PUT the
 * bytes to S3, POST …/complete. Resolves to the song's SHA-256 and state ("generating" or
 * "ready"); a file already in the library resolves with `already: true`. API errors throw (their
 * message is for the athlete).
 * @param {{request: Request, fetch?: typeof fetch, file: {name: string, type?: string, bytes: Uint8Array}, title: string, artist: string, attest: boolean, onProgress?: (text: string) => void}} o
 * @returns {Promise<{sha: string, state: string, already?: boolean}>}
 */
export async function uploadSong({ request, fetch: fetchImpl = globalThis.fetch.bind(globalThis), file, title, artist, attest, onProgress = () => {} }) {
  const ext = audioExt(file);
  if (!ext) throw new Error(`Choose an audio file (${AUDIO_EXTS.join(", ")}).`);
  if (!attest) throw new Error("Tick \"I have the rights to upload this\" to add a song.");
  onProgress("Reading the file…");
  const sha = await sha256Hex(file.bytes);
  let start;
  try { start = await request("/v1/music/uploads", { method: "POST", body: { sha256: sha, bytes: file.bytes.byteLength, ext, title, artist, attest: true } }); }
  catch (error) { if (/** @type {{status?: number}} */ (error)?.status === 409) return { sha, state: "ready", already: true }; throw error; }
  const s = obj(start.body);
  if (typeof s.uploadUrl !== "string") throw new Error(String(s.message ?? `Upload refused (HTTP ${start.status})`));
  onProgress("Uploading…");
  const headers = /** @type {Record<string, string>} */ ({ "content-type": "application/octet-stream", ...obj(s.headers) });
  const put = await fetchImpl(s.uploadUrl, { method: "PUT", headers, body: /** @type {BodyInit} */ (file.bytes), credentials: "omit", referrerPolicy: "no-referrer" });
  if (!put.ok) throw new Error(`The upload did not go through (HTTP ${put.status}). Try again.`);
  onProgress("Making your maps…");
  const done = await request(`/v1/music/uploads/${sha}/complete`, { method: "POST", body: {} });
  return { sha, state: String(obj(done.body).state ?? "generating") };
}

/**
 * Adds a YouTube link (POST /v1/music/youtube). Resolves to the video id the API answered.
 * @param {{request: Request, url: string, title: string, artist: string, attest: boolean}} o
 */
export async function addYouTubeLink({ request, url, title, artist, attest }) {
  if (!attest) throw new Error("Tick \"I have the rights to upload this\" to add a song.");
  const r = await request("/v1/music/youtube", { method: "POST", body: { url, ...(title ? { title } : {}), ...(artist ? { artist } : {}), attest: true } });
  const b = obj(r.body);
  return { youtubeId: String(b.youtubeId ?? ""), sha: typeof b.sha === "string" ? b.sha : null, state: String(b.state ?? "fetching") };
}

/**
 * "Try again" for a song whose maps failed (POST /v1/music/:sha/retry). Resolves to its new state.
 * @param {{request: Request, sha: string}} o
 */
export async function retrySong({ request, sha }) {
  const r = await request(`/v1/music/${encodeURIComponent(sha)}/retry`, { method: "POST", body: {} });
  return String(obj(r.body).state ?? "generating");
}

/**
 * Polls GET /v1/music until `match` finds a song that is ready (or failed/removed), up to `timeoutMs`.
 * @param {{request: Request, match: (s: MusicSong) => boolean, onView?: (v: MusicView) => void, intervalMs?: number, timeoutMs?: number, sleep?: (ms: number) => Promise<unknown>}} o
 * @returns {Promise<MusicSong>}
 */
export async function waitForSong({ request, match, onView = () => {}, intervalMs = 5000, timeoutMs = 20 * 60_000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const until = Date.now() + timeoutMs;
  for (;;) {
    const view = readView((await request("/v1/music")).body);
    onView(view);
    const song = view.songs.find(match);
    if (song && ["ready", "failed", "removed"].includes(song.state)) return song;
    if (Date.now() > until) throw new Error("The maps are taking too long. They will show in My Music when ready.");
    await sleep(intervalMs);
  }
}

// ---------------------------------------------------------------------------
// Browser wiring
// ---------------------------------------------------------------------------

const OVERLAY_CSS = `
.mm-overlay{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(11,69,102,.25)}
.mm-overlay[hidden]{display:none}
.mm-card{min-width:min(420px,90vw);max-width:90vw;max-height:86vh;overflow:auto;padding:20px 24px;border-radius:20px;border:2px solid #0B4566;background:rgba(255,255,255,.96);color:#0B4566;font:500 15px system-ui,sans-serif;box-sizing:border-box}
.mm-card h2{margin:0 0 12px;font:700 20px system-ui,sans-serif}
.mm-card label{display:block;margin:10px 0 4px}
.mm-card input[type=text],.mm-card input[type=url]{width:100%;box-sizing:border-box;padding:8px 10px;border:1.5px solid #8A99A6;border-radius:10px;font:inherit;color:inherit}
.mm-card .mm-check{display:flex;gap:8px;align-items:center;margin:12px 0}
.mm-card .mm-list{margin:8px 0;max-height:40vh;overflow:auto}
.mm-card .mm-row{display:flex;gap:10px;margin:14px 0 0;justify-content:flex-end}
.mm-card button{padding:9px 18px;border-radius:22px;border:2px solid #0B4566;background:#fff;color:#0B4566;font:600 15px system-ui,sans-serif;cursor:pointer}
.mm-card button.mm-primary{background:#0B4566;color:#fff}
.mm-card button:disabled{opacity:.45;cursor:default}
.mm-card .mm-or{margin:10px 0 0;font-size:13px;opacity:.75}
.mm-card .mm-progress{min-height:1.3em;margin:10px 0 0;font-weight:600}`;

/**
 * The page's My Music: places on the menu, item selection, and the flat overlays.
 * @param {{request: Request, say: (text: string, ms?: number) => void, getMenu: () => Record<string, any> | null, tier: () => string | null,
 *   play: (playlist: CatalogPlaylist, xr: boolean) => void, onChange?: () => void, fetch?: typeof fetch, document?: Document}} o
 */
export function createMyMusic({ request, say, getMenu, tier, play, onChange = () => {}, fetch: fetchImpl = globalThis.fetch.bind(globalThis), document: doc = globalThis.document }) {
  const state = { view: /** @type {MusicView | null} */ (null), playlistId: /** @type {string | null} */ (null), progress: "", busy: false, error: "" };
  const xrActive = () => Boolean(getMenu()?.xr?.active);

  async function install(/** @type {Record<string, any>} */ m) {
    for (const [id, spec] of musicPlaces({ tier: tier(), view: state.view, xr: xrActive(), playlistId: state.playlistId })) await m.setPlace(id, spec);
  }
  async function draw() { const m = getMenu(); if (m && !m.destroyed) await install(m); onChange(); }
  /** Reloads GET /v1/music (signed in) and redraws the places. */
  async function refresh() {
    if (tier() === null) state.view = null;
    else { try { state.view = readView((await request("/v1/music")).body); } catch (error) { console.warn("aerobeat my music:", error instanceof Error ? error.message : String(error)); } }
    await draw();
    return state.view;
  }

  /** @param {{screen: string, data: unknown, xr: boolean}} item @returns {boolean} handled */
  function onItem(item) {
    const d = obj(item.data), mm = typeof d.mm === "string" ? d.mm : "";
    if (!mm) return false;
    const m = getMenu();
    if (mm === "locked") { say(tier() === null ? "Sign in to use My Music (Settings → Sign in)." : `${String(d.title)} is part of AeroBeat Premium.`); return true; }
    if (mm === "open") { void refresh(); void m?.goTo({ id: "my-music" }); return true; }
    if (mm === "playlists") { void m?.goTo({ id: "mm-playlists" }); return true; }
    if (mm === "shared") { void refresh(); void m?.goTo({ id: "mm-shared" }); return true; }
    if (mm === "songs") {
      const p = songsPlaylist(state.view);
      if (!p.maps.length) say("No songs ready yet. Add a song from a browser.");
      else play(p, item.xr);
      return true;
    }
    if (mm === "playlist") { state.playlistId = String(d.playlistId ?? ""); void draw().then(() => m?.goTo({ id: "mm-playlist" })); return true; }
    if (mm === "play-mine" || mm === "play-shared") {
      const list = mm === "play-mine" ? state.view?.playlists : state.view?.sharedWithMe;
      const found = list?.find((p) => p.id === d.playlistId && (mm === "play-mine" || p.owner === d.owner));
      const p = found ? toMusicPlaylist(found, state.view?.songs ?? []) : null;
      if (!p || !p.maps.length) say("This playlist has no songs.");
      else play(p, item.xr);
      return true;
    }
    if (mm === "add" || mm === "new" || mm === "share") {
      if (item.xr || xrActive()) { say(mm === "add" ? "Add songs from a browser." : "Do this from a browser."); return true; }
      if (mm === "add") openAdd(); else if (mm === "new") openNewPlaylist(); else openShare(String(d.playlistId ?? ""));
      return true;
    }
    return false;
  }

  // ---- overlay ----
  /** @type {HTMLElement | null} */
  let overlay = null;
  function card(/** @type {string} */ title) {
    if (!doc) throw new Error("no document");
    if (!overlay) {
      const style = doc.createElement("style"); style.textContent = OVERLAY_CSS; doc.head.appendChild(style);
      overlay = doc.createElement("div"); overlay.className = "mm-overlay"; overlay.hidden = true; doc.body.appendChild(overlay);
    }
    overlay.replaceChildren();
    const c = doc.createElement("form"); c.className = "mm-card"; c.noValidate = true;
    const h = doc.createElement("h2"); h.textContent = title; c.appendChild(h);
    overlay.appendChild(c); overlay.hidden = false;
    return c;
  }
  function close() { if (overlay) { overlay.hidden = true; overlay.replaceChildren(); } }
  /** @param {HTMLElement} parent @param {string} tag @param {Record<string, unknown>} [props] @param {string} [text] */
  function el(parent, tag, props = {}, text = "") {
    const e = /** @type {HTMLElement & Record<string, unknown>} */ (/** @type {unknown} */ (/** @type {Document} */ (doc).createElement(tag)));
    for (const [k, v] of Object.entries(props)) { if (k === "class") e.className = String(v); else if (k.startsWith("data-")) e.setAttribute(k, String(v)); else e[k] = v; }
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  function buttons(/** @type {HTMLElement} */ c, /** @type {string} */ action) {
    const row = el(c, "div", { class: "mm-row" });
    const cancel = /** @type {HTMLButtonElement} */ (el(row, "button", { type: "button", "data-mm": "cancel" }, "Close"));
    const ok = /** @type {HTMLButtonElement} */ (el(row, "button", { type: "submit", class: "mm-primary", "data-mm": "submit" }, action));
    cancel.addEventListener("click", close);
    return ok;
  }
  /** @param {HTMLElement} line @param {string} text */
  const progress = (line, text) => { line.textContent = text; state.progress = text; };

  function openAdd() {
    const c = card("Add song");
    el(c, "label", { htmlFor: "mm-file" }, "Audio file");
    const file = /** @type {HTMLInputElement} */ (el(c, "input", { type: "file", id: "mm-file", accept: "audio/*", "data-mm": "file" }));
    el(c, "p", { class: "mm-or" }, "or a YouTube link");
    const link = /** @type {HTMLInputElement} */ (el(c, "input", { type: "url", id: "mm-link", placeholder: "https://www.youtube.com/watch?v=…", "data-mm": "link" }));
    el(c, "label", { htmlFor: "mm-title" }, "Title");
    const title = /** @type {HTMLInputElement} */ (el(c, "input", { type: "text", id: "mm-title", maxLength: 200, "data-mm": "title" }));
    el(c, "label", { htmlFor: "mm-artist" }, "Artist");
    const artist = /** @type {HTMLInputElement} */ (el(c, "input", { type: "text", id: "mm-artist", maxLength: 200, "data-mm": "artist" }));
    const check = el(c, "label", { class: "mm-check" });
    const rights = /** @type {HTMLInputElement} */ (el(check, "input", { type: "checkbox", "data-mm": "rights" }));
    el(check, "span", {}, "I have the rights to upload this");
    const line = el(c, "p", { class: "mm-progress", role: "status", "data-mm": "progress" });
    const add = buttons(c, "Add");
    const update = () => { add.disabled = state.busy || !rights.checked || !(file.files?.length || link.value.trim()); };
    file.addEventListener("change", () => { const f = file.files?.[0]; if (f && !title.value) title.value = titleFromFileName(f.name); update(); });
    for (const e of [link, rights]) { e.addEventListener("input", update); e.addEventListener("change", update); }
    update();
    c.addEventListener("submit", (event) => {
      event.preventDefault();
      if (add.disabled) return;
      state.busy = true; state.error = ""; update();
      const f = file.files?.[0] ?? null;
      void (async () => {
        try {
          /** @type {(s: MusicSong) => boolean} */
          let match;
          if (f) {
            const bytes = new Uint8Array(await f.arrayBuffer());
            const r = await uploadSong({ request, fetch: fetchImpl, file: { name: f.name, type: f.type, bytes }, title: title.value.trim(), artist: artist.value.trim(), attest: rights.checked, onProgress: (t) => progress(line, t) });
            if (r.already) progress(line, "Already in your library.");
            match = (s) => s.sha === r.sha;
          } else {
            progress(line, "Fetching the song…");
            const r = await addYouTubeLink({ request, url: link.value.trim(), title: title.value.trim(), artist: artist.value.trim(), attest: rights.checked });
            match = (s) => Boolean(s.sha) && (s.youtubeId === r.youtubeId || s.sha === r.sha);
          }
          if (state.progress !== "Already in your library.") progress(line, "Making your maps…");
          await waitAndShow(match);
        } catch (error) { state.error = error instanceof Error ? error.message : String(error); progress(line, state.error); }
        finally { state.busy = false; update(); }
      })();
    });
  }

  /**
   * Polls until the song is ready; a failed song (with a hash) gets a "Try again" button
   * (POST /v1/music/:sha/retry), which polls again.
   * @param {(s: MusicSong) => boolean} match @param {HTMLElement} line @param {HTMLElement} form
   */
  async function waitAndShow(match, line = /** @type {HTMLElement} */ (overlay?.querySelector("[data-mm=progress]")), form = /** @type {HTMLElement} */ (overlay?.querySelector("form"))) {
    form.querySelector("[data-mm=retry]")?.remove();
    const song = await waitForSong({ request, match, onView: (v) => { state.view = v; } });
    await draw();
    if (song.state === "ready") { progress(line, `Ready: ${song.title}. Find it in My Music → Songs.`); say(`${song.title} is ready in My Music.`, 6000); return; }
    progress(line, `Could not make maps for ${song.title}${song.error ? `: ${song.error}` : "."}`);
    if (song.state !== "failed" || !song.sha) return;
    const again = /** @type {HTMLButtonElement} */ (el(/** @type {HTMLElement} */ (form.querySelector(".mm-row")), "button", { type: "button", "data-mm": "retry" }, "Try again"));
    form.querySelector(".mm-row")?.prepend(again);
    again.addEventListener("click", () => {
      again.disabled = true; state.busy = true;
      void (async () => {
        try { await retrySong({ request, sha: song.sha }); progress(line, "Making your maps…"); await waitAndShow((s) => s.sha === song.sha, line, form); }
        catch (error) { progress(line, error instanceof Error ? error.message : String(error)); again.disabled = false; }
        finally { state.busy = false; }
      })();
    });
  }

  function openNewPlaylist() {
    const c = card("New playlist");
    el(c, "label", { htmlFor: "mm-pl-title" }, "Title");
    const title = /** @type {HTMLInputElement} */ (el(c, "input", { type: "text", id: "mm-pl-title", maxLength: 60, "data-mm": "playlist-title" }));
    const ready = readySongs(state.view);
    const list = el(c, "div", { class: "mm-list" });
    if (!ready.length) el(list, "p", {}, "No songs ready yet. Add a song first.");
    const boxes = ready.map((s) => { const row = el(list, "label", { class: "mm-check" }); const b = /** @type {HTMLInputElement} */ (el(row, "input", { type: "checkbox", value: s.sha, checked: true, "data-mm": "song" })); el(row, "span", {}, s.artist ? `${s.title} · ${s.artist}` : s.title); return b; });
    const line = el(c, "p", { class: "mm-progress", role: "status", "data-mm": "progress" });
    const ok = buttons(c, "Create");
    const update = () => { ok.disabled = state.busy || !title.value.trim() || !boxes.some((b) => b.checked); };
    title.addEventListener("input", update); for (const b of boxes) b.addEventListener("change", update); update();
    c.addEventListener("submit", (event) => {
      event.preventDefault(); if (ok.disabled) return;
      state.busy = true; update();
      void (async () => {
        try {
          const r = await request("/v1/music/playlists", { method: "POST", body: { title: title.value.trim(), songs: boxes.filter((b) => b.checked).map((b) => ({ provider: "upload", mapId: b.value })) } });
          state.playlistId = String(obj(r.body).id ?? "");
          await refresh();
          progress(line, `Created ${title.value.trim()}.`);
          close(); void getMenu()?.goTo({ id: "mm-playlist" });
        } catch (error) { progress(line, error instanceof Error ? error.message : String(error)); }
        finally { state.busy = false; update(); }
      })();
    });
  }

  function openShare(/** @type {string} */ id) {
    const playlist = state.view?.playlists.find((p) => p.id === id);
    const c = card(`Share ${playlist?.title ?? "playlist"}`);
    const list = el(c, "div", { class: "mm-list", "data-mm": "friends" }, "Loading friends…");
    const line = el(c, "p", { class: "mm-progress", role: "status", "data-mm": "progress" });
    const ok = buttons(c, "Save");
    ok.disabled = true;
    /** @type {HTMLInputElement[]} */
    let boxes = [];
    void (async () => {
      try {
        const listed = obj((await request("/v1/friends")).body).friends;
        const friends = (Array.isArray(listed) ? listed : []).map(obj);
        list.textContent = "";
        if (!friends.length) el(list, "p", {}, "No friends yet. Add friends on the AeroBeat site.");
        boxes = friends.map((f) => { const row = el(list, "label", { class: "mm-check" }); const b = /** @type {HTMLInputElement} */ (el(row, "input", { type: "checkbox", value: String(f.athleteId ?? ""), checked: Boolean(playlist?.shares?.includes(String(f.athleteId))), "data-mm": "friend" })); el(row, "span", {}, String(f.handle ?? "Friend")); return b; });
        ok.disabled = !playlist;
      } catch (error) { list.textContent = error instanceof Error ? error.message : String(error); }
    })();
    c.addEventListener("submit", (event) => {
      event.preventDefault(); if (ok.disabled || !playlist) return;
      ok.disabled = true;
      void (async () => {
        try {
          const friends = boxes.filter((b) => b.checked).map((b) => b.value);
          await request(`/v1/music/playlists/${encodeURIComponent(id)}/shares`, { method: "PUT", body: { friends } });
          await refresh();
          progress(line, friends.length ? `Shared with ${plural(friends.length, "friend")}.` : "Not shared.");
        } catch (error) { progress(line, error instanceof Error ? error.message : String(error)); }
        finally { ok.disabled = false; }
      })();
    });
  }

  return {
    state, refresh, install, onItem, close,
    /** The places as drawn now, by id (E2E). */
    places: () => Object.fromEntries(musicPlaces({ tier: tier(), view: state.view, xr: xrActive(), playlistId: state.playlistId })),
    /** The Library item (synchronous; uses the last loaded view). */
    libraryItem: () => libraryItem(tier(), state.view)
  };
}
