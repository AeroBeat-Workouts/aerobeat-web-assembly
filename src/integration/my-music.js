// @ts-check
// My Music for the integration build (plan .plans/2026-12-02-my-music.md, slice M3).
//
//   Library   A "My Music" item opens the glass kit: Songs, Add song, My playlists, Shared with me.
//             The renderer is constructed lazily by the app on the shared Friends kit host.
//             Signed-in athletes can play their own and shared music; guests see a Sign in note.
//             Adding, creating, sharing and retrying are free for signed-in athletes.
//   Songs     A library song is an API song: provider "upload", mapId = the file's SHA-256. It plays
//             like any API playlist song (api-content.js prepare: package, then GET …/audio).
//   Add song  Flat only (VR says "Add songs from a browser"): a small DOM overlay. A file is hashed
//             in the browser by @aerobeat/web-hash, POST /v1/music/uploads gives a size-locked presigned
//             PUT, the bytes go straight to S3, then POST …/complete queues the maps. A YouTube link
//             is POST /v1/music/youtube. Both need the "I have the rights to upload this" box. The
//             overlay polls GET /v1/music until the song is ready.
//   Sharing   "New playlist" (from my ready songs) and "Share" (a friend checklist from GET
//             /v1/friends, saved with PUT /v1/music/playlists/:id/shares).
//
// API calls go through the page's signed-in client (auth.api.request); this module holds no token.
import { sha256Hex } from "@aerobeat/web-hash";
import { toMenuPlaylist } from "./api-content.js";

export { sha256Hex };

/**
 * @typedef {import("./catalog.js").CatalogPlaylist} CatalogPlaylist
 * @typedef {{status: number, body: Record<string, unknown> | null}} ApiAnswer
 * @typedef {(path: string, options?: {method?: string, body?: unknown}) => Promise<ApiAnswer>} Request
 * @typedef {{provider: string, mapId: string, songId?: string, visibility?: string, title?: string, artist?: string}} MusicRef
 * @typedef {MusicRef & {sha: string, title: string, artist: string, state: string, removed?: unknown, source?: string, youtubeId?: string, error?: string}} MusicSong
 * @typedef {{id: string, owner: string, title: string, songs: MusicRef[], shared?: boolean, visibility?: string, shares?: string[], ownerHandle?: string | null}} MusicPlaylist
 * @typedef {{tier: string, limits: Record<string, number>, usage: {songs: number, bytes: number}, rightsAcceptedAt: string | null, songs: MusicSong[], playlists: MusicPlaylist[], sharedWithMe: MusicPlaylist[]}} MusicView
 * @typedef {{title: string, sub: string | null, mm?: string, locked?: boolean, playlistId?: string, owner?: string}} PlaceItem
 */

/** File extensions the API accepts, and the browser MIME types that mean them. */
export const AUDIO_EXTS = Object.freeze(["mp3", "m4a", "ogg", "flac", "wav", "webm"]);
const MIME_EXT = /** @type {Record<string, string>} */ ({ "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "m4a", "audio/ogg": "ogg", "audio/flac": "flac", "audio/x-flac": "flac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/wave": "wav", "audio/webm": "webm" });

/** @param {unknown} v @returns {Record<string, unknown>} */
const obj = (v) => (v && typeof v === "object" ? /** @type {Record<string, unknown>} */ (v) : {});
const plural = (/** @type {number} */ n, /** @type {string} */ word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The API's file extension for a file (its name first, then its type), or null. @param {{name: string, type?: string}} file */
export function audioExt(file) {
  const ext = String(file.name).toLowerCase().split(".").pop() ?? "";
  if (AUDIO_EXTS.includes(ext)) return ext;
  return MIME_EXT[String(file.type ?? "").toLowerCase()] ?? null;
}

/** A title from a file name ("my_song-01.mp3" → "my song-01"). @param {string} name */
export const titleFromFileName = (name) => String(name).replace(/\.[^.]+$/u, "").replace(/_/gu, " ").trim();

/** Only the server identifies a song; the package hash is not a song ID.
 * @param {{songId?: unknown, visibility?: unknown}} song */
const songMetadata = (song) => ({
  ...(typeof song.songId === "string" ? { songId: song.songId } : {}),
  ...(typeof song.visibility === "string" ? { visibility: song.visibility } : {})
});

/** GET /v1/music as a typed view (missing parts empty). @param {Record<string, unknown> | null} body @returns {MusicView} */
export function readView(body) {
  const b = obj(body);
  const list = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.map(obj) : []);
  const playlist = (/** @type {Record<string, unknown>} */ p) => ({ id: String(p.id ?? ""), owner: String(p.owner ?? ""), ...(typeof p.visibility === "string" ? { visibility: p.visibility } : {}), title: String(p.title ?? "Playlist"), songs: list(p.songs).map((s) => ({ provider: String(s.provider ?? ""), mapId: String(s.mapId ?? ""), ...songMetadata(s),
    ...(s.provider === "upload" && typeof s.title === "string" && s.title.trim() ? { title: s.title } : {}),
    ...(s.provider === "upload" && typeof s.artist === "string" ? { artist: s.artist } : {})
  })), shares: Array.isArray(p.shares) ? p.shares.filter((x) => typeof x === "string") : [], ownerHandle: typeof p.ownerHandle === "string" ? p.ownerHandle : null });
  return {
    tier: String(b.tier ?? ""), limits: /** @type {Record<string, number>} */ (obj(b.limits)), usage: { songs: Number(obj(b.usage).songs ?? 0), bytes: Number(obj(b.usage).bytes ?? 0) },
    rightsAcceptedAt: typeof b.rightsAcceptedAt === "string" ? b.rightsAcceptedAt : null,
    songs: list(b.songs).map((s) => ({ ...songMetadata(s), sha: String(s.sha ?? ""), provider: String(s.provider ?? "upload"), mapId: String(s.mapId ?? s.sha ?? ""), title: String(s.title ?? "Song"), artist: String(s.artist ?? ""), state: String(s.state ?? ""), ...(s.source ? { source: String(s.source) } : {}), ...(s.youtubeId ? { youtubeId: String(s.youtubeId) } : {}), ...(s.error ? { error: String(s.error) } : {}), ...(s.removed ? { removed: s.removed } : {}) })),
    playlists: list(b.playlists).map(playlist), sharedWithMe: list(b.sharedWithMe).map((p) => ({ ...playlist(p), shared: true }))
  };
}

/** Save one draft, updating the same playlist after the first successful POST.
 * @param {Request} request @param {string | null} id
 * @param {{title: string, visibility: string, songs: MusicPlaylist['songs']}} body */
export async function saveMusicPlaylist(request, id, body) {
  const path = id ? `/v1/music/playlists/${encodeURIComponent(id)}` : '/v1/music/playlists';
  const answer = await request(path, { method: id ? 'PUT' : 'POST', body });
  const saved = answer.body;
  if (answer.status !== (id ? 200 : 201) || typeof saved?.id !== 'string' || !saved.id ||
      (id && saved.id !== id) || saved.visibility !== body.visibility || !Array.isArray(saved.songs)) {
    throw new Error('Could not confirm the saved playlist.');
  }
  return saved.id;
}

/** Ready (playable) library songs. @param {MusicView | null} view */
export const readySongs = (view) => (view?.songs ?? []).filter((s) => s.state === "ready" && !s.removed && s.sha);

/**
 * Prefer the owner's labels on shared uploads. Use numbered rows when neither the
 * server nor a matching library entry supplies a title.
 * `source` is "my-music", so the host records no playlist_play for it (not an API catalog playlist).
 * @param {{id: string, title: string, owner?: string, visibility?: string, shared?: boolean, songs: MusicRef[]}} playlist @param {MusicSong[]} library
 * @returns {CatalogPlaylist}
 */
export function toMusicPlaylist(playlist, library) {
  const byMap = new Map(library.map((s) => [s.mapId, s]));
  const bySong = new Map(library.map((s) => [s.songId, s]));
  const songs = playlist.songs.map((ref, i) => {
    // A listener can own the same audio under a different title and song ID.
    const candidate = ref.songId ? bySong.get(ref.songId) : playlist.shared ? undefined : byMap.get(ref.mapId);
    const own = candidate?.provider === ref.provider && candidate.mapId === ref.mapId ? candidate : undefined;
    return { ...ref, own, title: ref.title ?? own?.title ?? `Song ${i + 1}` };
  }).filter((s) => s.provider && s.mapId);
  const menu = toMenuPlaylist({ id: playlist.id, title: playlist.title, songs });
  for (const [i, map] of menu.maps.entries()) {
    const ref = songs[i];
    map.artist = ref.artist ?? ref.own?.artist ?? map.artist;
    if (ref.provider !== "upload") continue;
    Object.assign(map, !playlist.shared && ref.own ? songMetadata(ref.own) : {}, songMetadata(ref));
  }
  return { ...menu, owner: "My Music", source: "my-music",
    ...(playlist.owner ? { musicOwner: playlist.owner, visibility: playlist.visibility ?? "private" } : {}) };
}

/** The athlete's ready songs as one playlist ("Songs"). @param {MusicView | null} view */
export const songsPlaylist = (view) => toMusicPlaylist({ id: "my-music-songs", title: "My songs", songs: readySongs(view).map((s) => ({ provider: "upload", mapId: s.mapId, ...songMetadata(s) })) }, view?.songs ?? []);

/**
 * The My Music item on the Library place.
 * @param {string | null} tier @param {MusicView | null} view
 * @returns {PlaceItem}
 */
export function libraryItem(tier, view) {
  if (tier === null) return { title: "My Music", sub: "Sign in", mm: "open" };
  return { title: "My Music", sub: plural(readySongs(view).length, "song"), mm: "open" };
}

// ---------------------------------------------------------------------------
// Adding songs
// ---------------------------------------------------------------------------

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
 * The page's My Music: live controller, lazy glass renderer and flat forms.
 * @param {{request: Request, identity?: () => string | null | undefined, say: (text: string, ms?: number) => void, getMenu: () => Record<string, any> | null, tier: () => string | null,
 *   createRenderer: (callbacks: Omit<import('./my-music-kit.js').MusicKitOptions, 'host'>) => Pick<ReturnType<typeof import('./my-music-kit.js').createMusicKit>, 'show' | 'refresh' | 'close' | 'open' | 'tab'>,
 *   learnCopyright: () => void, play: (playlist: CatalogPlaylist, xr: boolean) => void, onChange?: () => void, fetch?: typeof fetch, document?: Document}} o
 */
export function createMyMusic({ request: accountRequest, identity, say, getMenu, tier: accountTier, createRenderer, learnCopyright, play, onChange = () => {}, fetch: fetchImpl = globalThis.fetch.bind(globalThis), document: doc = globalThis.document }) {
  const owner = identity?.();
  let disposed = false;
  const tier = () => disposed || (identity && (!owner || owner !== identity())) ? null : accountTier();
  /** Keep delayed file reads, submits and polls bound to the original athlete. @type {Request} */
  const request = async (path, options) => {
    if (tier() === null) throw new Error("Sign in to use My Music (Settings → Sign in).");
    const result = await accountRequest(path, options);
    if (tier() === null) throw new Error("Music account changed.");
    return result;
  };
  const state = { view: /** @type {MusicView | null} */ (null), progress: "", busy: false, error: "" };
  const xrActive = () => Boolean(getMenu()?.xr?.active);
  /** @type {ReturnType<typeof createRenderer> | null} */
  let renderer = null;
  const listeners = new Set();
  async function draw() {
    renderer?.refresh(); onChange();
    for (const notify of listeners) notify(state.view);
  }
  const browserAction = (/** @type {() => void} */ action) => {
    if (tier() === null) { say("Sign in to use My Music (Settings → Sign in)."); return; }
    if (xrActive()) { say("Do this from a browser."); return; }
    action();
  };
  function ensureRenderer() {
    return (renderer ??= createRenderer({
      getView: () => state.view, getTier: tier, isXr: xrActive,
      onAdd: () => browserAction(openAdd), onNewPlaylist: () => browserAction(openNewPlaylist),
      onShare: (p) => browserAction(() => {
        const found = state.view?.playlists.find((x) => x.id === p.id && x.owner === p.owner);
        if (found) openShare(found.id, found.owner);
      }),
      onPlaySong: (s) => {
        const song = readySongs(state.view).find((x) => x.sha === s.sha);
        if (tier() === null || !song) return;
        playMusic(toMusicPlaylist({ id: `my-music-${song.sha}`, title: song.title, songs: [{ provider: song.provider, mapId: song.mapId }] }, state.view?.songs ?? []));
      },
      onPlayPlaylist: (p, { shared }) => {
        if (tier() === null) return;
        const list = shared ? state.view?.sharedWithMe : state.view?.playlists;
        const found = list?.find((x) => x.id === p.id && x.owner === p.owner);
        if (found) playMusic(toMusicPlaylist(found, state.view?.songs ?? []));
      },
      onRetry: (s) => {
        const found = state.view?.songs.find((x) => x.sha === s.sha && x.sha && !x.removed && x.state !== "removed");
        if (tier() !== null && found) void retry(found.sha);
      },
      onLearnCopyright: learnCopyright,
      onClose: () => { closeOverlay(); void getMenu()?.goTo({ id: "library" }); }
    }));
  }
  function playMusic(/** @type {CatalogPlaylist} */ playlist) {
    if (!playlist.maps.length) { say("This playlist has no songs."); return; }
    close(); play(playlist, xrActive());
  }
  async function retry(/** @type {string} */ sha) {
    try {
      await retrySong({ request, sha }); await refresh();
      await waitForSong({ request, match: (s) => s.sha === sha, onView: (v) => { state.view = v; void draw(); } });
    } catch (error) { say(error instanceof Error ? error.message : String(error)); }
  }
  /** Reloads GET /v1/music (signed in) and redraws the open kit without changing its tab. */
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
    if (tier() === null) { say("Sign in to use My Music (Settings → Sign in)."); return true; }
    if (mm === "open" || mm === "locked") { ensureRenderer().show("songs"); void refresh(); return true; }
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
  function closeOverlay() { if (overlay) { overlay.hidden = true; overlay.replaceChildren(); } }
  function close() { closeOverlay(); renderer?.close(); }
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
    cancel.addEventListener("click", closeOverlay);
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
    let finished = false;
    const update = () => {
      for (const input of [file, link, title, artist, rights]) input.disabled = state.busy || finished;
      add.disabled = finished || state.busy || !rights.checked || !(file.files?.length || link.value.trim());
      add.hidden = finished;
    };
    file.addEventListener("change", () => { const f = file.files?.[0]; if (f && !title.value) title.value = titleFromFileName(f.name); update(); });
    for (const e of [link, rights]) { e.addEventListener("input", update); e.addEventListener("change", update); }
    update();
    c.addEventListener("submit", (event) => {
      event.preventDefault();
      if (tier() === null || add.disabled) return;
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
          await waitAndShow(match, line, c);
          finished = true;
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
  async function waitAndShow(match, line, form) {
    form.querySelector("[data-mm=retry]")?.remove();
    const song = await waitForSong({ request, match, onView: (v) => { state.view = v; void draw(); } });
    await draw();
    if (song.state === "ready") { progress(line, `Ready: ${song.title}. Find it in My Music → Songs.`); say(`${song.title} is ready in My Music.`, 6000); return; }
    progress(line, `Could not make maps for ${song.title}${song.error ? `: ${song.error}` : "."}`);
    if (song.state !== "failed" || !song.sha) return;
    const again = /** @type {HTMLButtonElement} */ (el(/** @type {HTMLElement} */ (form.querySelector(".mm-row")), "button", { type: "button", "data-mm": "retry" }, "Try again"));
    form.querySelector(".mm-row")?.prepend(again);
    again.addEventListener("click", () => {
      if (tier() === null || !state.view?.songs.some((s) => s.sha === song.sha && !s.removed && s.state !== "removed")) return;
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
      event.preventDefault(); if (tier() === null || ok.disabled) return;
      state.busy = true; update();
      void (async () => {
        try {
          const selected = boxes.filter((b) => b.checked), current = readySongs(state.view);
          if (selected.some((b) => !current.some((s) => s.sha === b.value))) throw new Error("A selected song is no longer ready in your library.");
          await request("/v1/music/playlists", { method: "POST", body: { title: title.value.trim(), songs: selected.map((b) => ({ provider: "upload", mapId: b.value })) } });
          await refresh();
          progress(line, `Created ${title.value.trim()}.`);
          closeOverlay(); renderer?.show("playlists");
        } catch (error) { progress(line, error instanceof Error ? error.message : String(error)); }
        finally { state.busy = false; update(); }
      })();
    });
  }

  function openShare(/** @type {string} */ id, /** @type {string} */ owner) {
    const playlist = state.view?.playlists.find((p) => p.id === id && p.owner === owner);
    if (tier() === null || !playlist) return;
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
      event.preventDefault(); if (tier() === null || ok.disabled || !state.view?.playlists.some((p) => p.id === id && p.owner === owner)) return;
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
    state, refresh, onItem, close, owner,
    dispose() {
      disposed = true;
      close(); overlay?.remove(); renderer = null;
      state.view = null; listeners.clear();
    },
    subscribe(/** @type {(view: MusicView | null) => void} */ notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    upload: () => browserAction(openAdd),
    retry,
    closeOverlay,
    get renderer() { return renderer; },
    /** The Library item (synchronous; uses the last loaded view). */
    libraryItem: () => libraryItem(tier(), state.view)
  };
}
