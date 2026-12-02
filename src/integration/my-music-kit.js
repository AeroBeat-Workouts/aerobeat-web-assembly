// @ts-check
// My Music as full glass-kit screens (plan .plans/2026-12-02-my-music.md, slice M3), laid out as in the
// menu layouts mockup (design/menu-layouts/src/screens-music.js on branch my-music-screens, ab58ab0):
// tabs down the left (Songs, Add song, My playlists, Shared with me), the content column on the right
// (x 510–1410 on the 1600x1000 design frame), Back dome bottom left.
//
// Rendering only. The data is the live GET /v1/music view (`getView()`, as my-music.js readView makes
// it) and every action is a callback; this file makes no API call, holds no token and starts no run.
// Draw helpers come from ./kit/adapter.js; the screens open through its createKitHost.
//
// Tiers (`getTier()`): "paid" / "admin" get every tab. A signed-in free athlete opens on Shared with
// me; Songs, Add song and My playlists carry the Premium crown (the kit shows "Part of AeroBeat
// Premium" + Upgrade, wired by the host's kit.onUpgrade). A guest (null) gets a sign-in note.
import { T, rr, crown, SOFT, C } from "./kit/adapter.js";
import { REMOVED_SONG_TEXT, isRemovedSong } from "./dmca-ui.js";

/**
 * @typedef {{sha: string, title: string, artist: string, state: string, source?: string, error?: string, removed?: unknown, mapId?: string, provider?: string}} KitSong
 * @typedef {{id: string, owner: string, title: string, songs: {provider: string, mapId: string}[], shares?: string[], ownerHandle?: string | null}} KitPlaylist
 * @typedef {{tier?: string, limits?: Record<string, number>, usage?: {songs: number, bytes?: number}, songs?: KitSong[], playlists?: KitPlaylist[], sharedWithMe?: KitPlaylist[]}} KitView
 * @typedef {"songs" | "add" | "playlists" | "shared"} MusicTab
 * @typedef {(g: CanvasRenderingContext2D, w: number, h: number) => void} Draw
 * @typedef {{
 *   host: {show: (build: (a: {kit: Record<string, any>, host: unknown}) => unknown[]) => void, refresh: () => void, close: () => void, open: boolean},
 *   getView: () => KitView | null,
 *   getTier: () => string | null,
 *   isXr?: () => boolean,
 *   onAdd?: (o: {xr: boolean}) => void,
 *   onPlaySong?: (song: KitSong) => void,
 *   onPlayPlaylist?: (playlist: KitPlaylist, o: {shared: boolean}) => void,
 *   onNewPlaylist?: () => void,
 *   onShare?: (playlist: KitPlaylist) => void,
 *   onRetry?: (song: KitSong) => void,
 *   onLearnCopyright?: (song: KitSong) => void,
 *   onClose?: () => void
 * }} MusicKitOptions
 */

export const TABS = /** @type {const} */ ([["songs", "Songs"], ["add", "Add song"], ["playlists", "My playlists"], ["shared", "Shared with me"]]);
export const REMOVED_TEXT = REMOVED_SONG_TEXT;
const X = 960, W = 900;            // the content column, right of the tabs
export const SONGS_PER_PAGE = 5, LISTS_PER_PAGE = 4;
const MINT = "#BFF3E3", ROSE = "#F8C9C4";

/** Paid athletes (and admins) have all of My Music. @param {string | null} tier */
export const isPremium = (tier) => tier === "paid" || tier === "admin";
/** A removed song (API state "removed" or a `removed` record). @param {KitSong} s */
export const isRemoved = (s) => isRemovedSong(s);
/** The status pill of a library song: [label, fill] (null when removed). @param {KitSong} s @returns {[string, string] | null} */
export function songStatus(s) {
  if (isRemoved(s)) return null;
  if (s.state === "ready") return ["Ready", MINT];
  if (s.state === "failed") return ["Failed", ROSE];
  if (s.state === "missing") return ["Upload didn't finish", ROSE];
  if (s.state === "uploading") return ["Uploading…", C.sun];
  return ["Making your maps…", C.sun];
}
/** Athlete-supplied text (titles, artists, handles) may be ellipsised; fixed copy must always fit. */
const USER = { userText: true };
const plural = (/** @type {number} */ n, /** @type {string} */ w) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** "sam#4821" (the API's handle) for a shared playlist's owner. @param {KitPlaylist} p */
const fromLine = (p) => `from ${p.ownerHandle || "a friend"}`;
const pagesOf = (/** @type {number} */ n, /** @type {number} */ per) => Math.max(1, Math.ceil(n / per));
const clampPage = (/** @type {number} */ p, /** @type {number} */ n, /** @type {number} */ per) => Math.min(Math.max(0, p), pagesOf(n, per) - 1);

// ---- small drawing helpers on top of the adapter's T/rr --------------------------------------------
/** A sunlit status pill; returns its width. @param {CanvasRenderingContext2D} g @param {string} s @param {number} right @param {number} y @param {number} size @param {string} fill */
function pill(g, s, right, y, size, fill) {
  g.save(); g.font = `700 ${size}px Aqua Sans`; const w = g.measureText(s).width + size * 1.3, h = Math.round(size * 1.8); g.restore();
  rr(g, right - w, y, w, h, h / 2); g.fillStyle = fill; g.fill();
  T(g, s, right - w / 2, y + h / 2 + size * 0.36, { size, align: "center" });
  return w;
}
/** @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {number} w */
const hairline = (g, x, y, w) => { g.fillStyle = "rgba(11,69,102,0.16)"; g.fillRect(x, y, w, 1.2); };
/** A song disc (uploads have no art): a lagoon disc with a note. @param {CanvasRenderingContext2D} g @param {number} cx @param {number} cy @param {number} r @param {boolean} [dim] */
function songDisc(g, cx, cy, r, dim = false) {
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = dim ? "rgba(11,69,102,0.18)" : C.lagoon; g.fill();
  g.lineWidth = 1.2; g.strokeStyle = "rgba(11,69,102,0.35)"; g.stroke();
  const u = r * 0.42; g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineWidth = Math.max(1.5, r * 0.11);
  g.beginPath(); g.ellipse(cx - u * 0.35, cy + u * 0.75, u * 0.5, u * 0.38, -0.4, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(cx + u * 0.1, cy + u * 0.7); g.lineTo(cx + u * 0.1, cy - u * 1.1); g.lineTo(cx + u * 0.9, cy - u * 0.7); g.stroke();
}
/** A two-tone toggle (Share list). @param {CanvasRenderingContext2D} g @param {number} x @param {number} y @param {boolean} on */
function toggle(g, x, y, on) {
  rr(g, x, y, 54, 30, 15); g.fillStyle = on ? C.lagoon : "rgba(11,69,102,0.18)"; g.fill();
  g.beginPath(); g.arc(on ? x + 39 : x + 15, y + 15, 12, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1.2; g.strokeStyle = "rgba(11,69,102,0.4)"; g.stroke();
}

/**
 * My Music on the glass kit.
 * @param {MusicKitOptions} o
 */
export function createMusicKit(o) {
  const { host, getView, getTier } = o;
  const isXr = o.isXr ?? (() => false);
  const st = { tab: /** @type {MusicTab} */ ("songs"), songsPage: 0, listPage: 0, sharedPage: 0, sel: /** @type {string | null} */ (null), pl: /** @type {string | null} */ (null), shown: false };
  const fire = (/** @type {((...a: any[]) => void) | undefined} */ fn, /** @type {unknown[]} */ ...args) => { if (fn) fn(...args); };

  /** @param {{kit: Record<string, any>}} a */
  function build({ kit }) {
    const tier = getTier(), paid = isPremium(tier), view = getView();
    /** @param {Record<string, unknown>} part */ const add = (part) => kit.add(part);
    const heading = (/** @type {number} */ y, /** @type {string} */ text, /** @type {string} [sub] */ sub) => add({ kind: "plate", x: 800, y, w: 760, h: sub ? 110 : 70, depth: 1.9, noMat: true, name: "music-heading",
      draw: /** @type {Draw} */ ((g, w) => { T(g, text, w / 2, 44, { size: 40, align: "center", max: w - 40 }); if (sub) T(g, sub, w / 2, 88, { size: 20, weight: 400, align: "center", color: SOFT, max: w - 40 }); }) });
    const back = () => add({ kind: "dome", x: 230, y: 820, w: 300, h: 200, icon: "back", label: "Back", sub: "Library", name: "music-back", onSelect: () => { api.close(); fire(o.onClose); } });
    /** A one-line text panel in the content column. */
    const note = (/** @type {number} */ y, /** @type {string} */ text, /** @type {string} */ name, { h = 64, size = 19, w = W, crowned = false } = {}) => add({ kind: "panel", x: X, y, w, h, depth: 1.8, name,
      draw: /** @type {Draw} */ ((g, Wd, H) => { if (crowned) crown(g, 40, H / 2, 13); T(g, text, crowned ? 66 : 30, H / 2 + size * 0.36, { size, weight: 400, max: Wd - (crowned ? 96 : 60) }); }) });
    /** The counter strip at the top of the content column. */
    const top = (/** @type {string} */ left, /** @type {string | null} */ right, /** @type {string} */ name) => add({ kind: "panel", x: X, y: 178, w: W, h: 56, depth: 1.8, name,
      draw: /** @type {Draw} */ ((g, Wd, H) => { const rw = right ? T(g, right, Wd - 30, H / 2 + 6, { size: 16, weight: 400, align: "right", color: SOFT, max: Wd * 0.5 }) : 0; T(g, left, 30, H / 2 + 7, { size: 20, max: Wd - 90 - rw }); }) });
    /** Up / More (n/m) under a paged list. */
    const pager = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ page, /** @type {number} */ pages, /** @type {string} */ name, /** @type {(p: number) => void} */ go) => pages < 2 ? [] : [
      add({ kind: "pill", x: x - 115, y, w: 200, h: 54, label: page > 0 ? "Up" : "Top", size: 18, name: `${name}-up`, disabled: page === 0, onSelect: () => { go(page - 1); api.refresh(); } }),
      add({ kind: "pill", x: x + 115, y, w: 220, h: 54, label: `More (${page + 1}/${pages})`, size: 18, name: `${name}-more`, disabled: page >= pages - 1, onSelect: () => { go(page + 1); api.refresh(); } })];

    if (tier === null) return [heading(260, "My Music", "Sign in to play playlists friends share with you."), back()];
    const tab = paid ? st.tab : "shared";
    const parts = [heading(80, "My Music")];
    TABS.forEach(([id, label], i) => parts.push(add({ kind: "pill", x: 260, y: 170 + i * 74, w: 260, h: 58, label, size: 20, accent: id === tab, name: "music-tab-" + id,
      locked: !paid && id !== "shared", onSelect: () => { st.tab = id; st.sel = null; api.refresh(); } })));
    if (!view) parts.push(note(270, "Loading your music…", "music-loading"));
    else if (tab === "songs") parts.push(...songsTab(view));
    else if (tab === "add") parts.push(...addTab(view));
    else if (tab === "playlists") parts.push(...playlistsTab(view));
    else parts.push(...sharedTab(view, paid));
    parts.push(back());
    return parts;

    // ---- Songs: paged rows with each song's state; a selected Ready song offers Play -------------------
    /** @param {KitView} v */
    function songsTab(v) {
      const songs = v.songs ?? [], max = Number(v.limits?.maxSongs ?? 0), used = Number(v.usage?.songs ?? songs.filter((s) => !isRemoved(s)).length);
      st.songsPage = clampPage(st.songsPage, songs.length, SONGS_PER_PAGE);
      const page = st.songsPage, pages = pagesOf(songs.length, SONGS_PER_PAGE);
      const out = [top(`${used} of ${max} songs`, "Uploads and YouTube links · maps are made for you", "music-counter")];
      if (!songs.length) out.push(note(270, "No songs yet. Add one from a file or a YouTube link.", "music-songs-empty"));
      songs.slice(page * SONGS_PER_PAGE, (page + 1) * SONGS_PER_PAGE).forEach((s, k) => {
        const i = page * SONGS_PER_PAGE + k, y = 260 + k * 88, removed = isRemoved(s), ready = s.state === "ready" && !removed, sel = ready && st.sel === s.sha;
        const status = songStatus(s);
        const rowDraw = /** @type {Draw} */ ((g, Wd, H) => {
          songDisc(g, 44, H / 2, 22, removed);
          if (removed || !status) { T(g, s.title, 80, 32, { size: 19, color: SOFT, max: Wd - 110, ...USER }); T(g, REMOVED_TEXT, 80, 55, { size: 15, weight: 400, max: Wd - 110 }); return; }
          const pw = pill(g, status[0], Wd - 26, H / 2 - 13, 14, status[1]);
          const mx = Wd - 80 - pw - 40;
          T(g, s.title, 80, 32, { size: 19, max: mx, ...USER });
          T(g, [s.artist, s.source === "youtube" ? "YouTube link" : "Uploaded file"].filter(Boolean).join(" · "), 80, 55, { size: 14, weight: 400, color: SOFT, max: mx, ...USER });
        });
        // a removed row is a plain panel: no Play, only Learn more beside it
        out.push(removed
          ? add({ kind: "panel", x: X - 130, y, w: 640, h: 74, depth: 1.8, name: "music-row-" + i, removed: true, draw: rowDraw })
          : add({ kind: "pill", x: X - 130, y, w: 640, h: 74, depth: 1.8, name: "music-row-" + i, accent: sel, draw: rowDraw,
            onSelect: () => { if (ready) { st.sel = s.sha; api.refresh(); } } }));
        if (sel) out.push(add({ kind: "pill", x: X + 330, y, w: 220, h: 62, accent: true, icon: "play", label: "Play", size: 20, name: "music-song-play", onSelect: () => fire(o.onPlaySong, s) }));
        else if (removed) out.push(add({ kind: "pill", x: X + 330, y, w: 220, h: 62, label: "Learn more", size: 20, name: "music-learn-" + i, onSelect: () => fire(o.onLearnCopyright, s) }));
        else if (s.state === "failed" || s.state === "missing") out.push(add({ kind: "pill", x: X + 330, y, w: 220, h: 62, label: "Try again", size: 20, name: "music-retry-" + i, onSelect: () => fire(o.onRetry, s) }));
      });
      out.push(...pager(X - 135, 712, page, pages, "music-songs", (p) => { st.songsPage = p; st.sel = null; }));
      return out;
    }

    // ---- Add song: the host's DOM form (flat) or "Add songs from a browser" (VR) -------------------
    /** @param {KitView} v */
    function addTab(v) {
      const xr = isXr(), max = Number(v.limits?.maxSongs ?? 0), used = Number(v.usage?.songs ?? 0), full = max > 0 && used >= max;
      const out = [top(`${used} of ${max} songs`, "Up to 12 new songs a day", "music-counter")];
      /** @param {string} title @param {string[]} lines */
      const card = (title, lines) => add({ kind: "panel", x: X, y: 330, w: W, h: 170, depth: 1.8, name: "music-add-note", draw: /** @type {Draw} */ ((g, Wd) => {
        T(g, title, 36, 56, { size: 26, max: Wd - 72 }); lines.forEach((l, i) => T(g, l, 36, 96 + i * 32, { size: 19, weight: 400, max: Wd - 72 })); }) });
      if (xr) {
        out.push(card("Add songs from a browser", ["Choosing a file or pasting a link happens on a flat screen.", "Your songs and playlists play here in VR once their maps are ready."]));
        out.push(add({ kind: "pill", x: X, y: 480, w: 360, h: 70, accent: true, icon: "browser", label: "Open in browser", name: "music-add-browser", onSelect: () => fire(o.onAdd, { xr: true }) }));
      } else {
        out.push(card(full ? "Your library is full" : "Add a song from a file or a YouTube link",
          full ? [`You have ${used} of ${max} songs.`, "Remove a song to add another."] : ["MP3, M4A, OGG, FLAC, WAV or WebM, up to 64 MB.", "We make the maps; a new song counts toward 12 new songs a day."]));
        out.push(add({ kind: "pill", x: X, y: 480, w: 420, h: 76, accent: !full, disabled: full, label: "Choose file / Paste link", size: 22, name: "music-add-open", onSelect: () => fire(o.onAdd, { xr: false }) }));
      }
      return out;
    }

    // ---- My playlists: paged list, detail with Play and Share, New playlist ---------------------------
    /** @param {KitView} v */
    function playlistsTab(v) {
      const list = v.playlists ?? [], max = Number(v.limits?.maxPlaylists ?? 0), shareMax = Number(v.limits?.maxShareFriends ?? 0), library = v.songs ?? [];
      st.listPage = clampPage(st.listPage, list.length, LISTS_PER_PAGE);
      const page = st.listPage, pages = pagesOf(list.length, LISTS_PER_PAGE);
      const cur = list.find((p) => p.id === st.pl) ?? list[page * LISTS_PER_PAGE] ?? null;
      const shareLine = (/** @type {KitPlaylist} */ p) => `${p.shares?.length ?? 0} of ${shareMax} friends`;
      const out = [top(`${list.length} of ${max} playlists`, shareMax ? `Share each with up to ${shareMax} friends` : null, "music-pl-counter")];
      if (!list.length) out.push(note(270, "No playlists yet. Make one from your songs.", "music-pl-empty"));
      list.slice(page * LISTS_PER_PAGE, (page + 1) * LISTS_PER_PAGE).forEach((p, k) => out.push(add({ kind: "pill", x: X - 250, y: 258 + k * 84, w: 400, h: 70, depth: 1.8, name: "music-pl-" + (page * LISTS_PER_PAGE + k), accent: p === cur,
        onSelect: () => { st.pl = p.id; api.refresh(); },
        draw: /** @type {Draw} */ ((g, Wd, H) => { songDisc(g, 40, H / 2, 20); T(g, p.title, 74, 31, { size: 19, max: Wd - 104, ...USER });
          T(g, `${plural(p.songs.length, "song")} · shared with ${shareLine(p)}`, 74, 53, { size: 14, weight: 400, color: SOFT, max: Wd - 104 }); }) })));
      const yNew = list.length ? 258 + Math.min(LISTS_PER_PAGE, list.length - page * LISTS_PER_PAGE) * 84 : 370;
      out.push(...pager(X - 250, yNew + 6, page, pages, "music-pl", (p) => { st.listPage = p; st.pl = null; }));
      out.push(add({ kind: "pill", x: X - 250, y: yNew + (pages > 1 ? 80 : 6), w: 300, h: 58, label: "+ New playlist", size: 19, name: "music-pl-new",
        disabled: max > 0 && list.length >= max, onSelect: () => fire(o.onNewPlaylist) }));
      if (cur) {
        const titles = cur.songs.map((s, i) => { const own = library.find((x) => x.sha === s.mapId); return { title: own?.title ?? `Song ${i + 1}`, gone: own ? isRemoved(own) : false }; });
        out.push(add({ kind: "panel", x: X + 250, y: 430, w: 400, h: 416, depth: 1.8, name: "music-pl-detail", draw: /** @type {Draw} */ ((g, Wd, H) => {
          T(g, cur.title, 28, 44, { size: 26, max: Wd - 56, ...USER });
          T(g, plural(cur.songs.length, "song"), 28, 72, { size: 16, weight: 400, color: SOFT, max: Wd - 56 });
          hairline(g, 24, 88, Wd - 48);
          if (!titles.length) T(g, "No songs yet.", 28, 126, { size: 18, weight: 400, max: Wd - 56 });
          titles.slice(0, 5).forEach((s, i) => { const y = 120 + i * 40; songDisc(g, 42, y, 14, s.gone); T(g, s.title, 66, y + 6, { size: 17, color: s.gone ? SOFT : C.ink, max: Wd - 94, ...USER }); });
          if (titles.length > 5) T(g, `+${titles.length - 5} more`, 28, 326, { size: 15, weight: 400, color: SOFT });
          hairline(g, 24, H - 60, Wd - 48);
          T(g, `Shared with ${shareLine(cur)}`, 28, H - 26, { size: 17, max: Wd - 56 });
        }) }));
        out.push(add({ kind: "pill", x: X + 150, y: 700, w: 190, h: 62, accent: cur.songs.length > 0, disabled: !cur.songs.length, icon: "play", label: "Play", size: 20, name: "music-pl-play", onSelect: () => fire(o.onPlayPlaylist, cur, { shared: false }) }));
        out.push(add({ kind: "pill", x: X + 350, y: 700, w: 190, h: 62, icon: "friends", label: "Share", size: 20, name: "music-pl-share", onSelect: () => fire(o.onShare, cur) }));
      }
      return out;
    }

    // ---- Shared with me: friends' playlists, each with Play (any tier) -------------------------------
    /** @param {KitView} v @param {boolean} premium */
    function sharedTab(v, premium) {
      const list = v.sharedWithMe ?? [];
      st.sharedPage = clampPage(st.sharedPage, list.length, LISTS_PER_PAGE);
      const page = st.sharedPage, pages = pagesOf(list.length, LISTS_PER_PAGE);
      const out = [top("Playlists your friends shared with you", premium ? plural(list.length, "playlist") : "Free accounts can play them", "music-shared-counter")];
      if (!list.length) out.push(note(270, "Nothing shared with you yet. Friends can share their playlists.", "music-shared-empty"));
      list.slice(page * LISTS_PER_PAGE, (page + 1) * LISTS_PER_PAGE).forEach((p, k) => {
        const i = page * LISTS_PER_PAGE + k, y = 270 + k * 96;
        out.push(add({ kind: "panel", x: X - 130, y, w: 640, h: 80, depth: 1.8, name: "music-shared-" + i, draw: /** @type {Draw} */ ((g, Wd, H) => {
          songDisc(g, 46, H / 2, 24); T(g, p.title, 84, 34, { size: 21, max: Wd - 110, ...USER });
          T(g, `${fromLine(p)} · ${plural(p.songs.length, "song")}`, 84, 60, { size: 15, weight: 400, color: SOFT, max: Wd - 110, ...USER }); }) }));
        out.push(add({ kind: "pill", x: X + 330, y, w: 200, h: 62, icon: "play", label: "Play", size: 20, accent: k === 0, disabled: !p.songs.length, name: "music-shared-play-" + i, onSelect: () => fire(o.onPlayPlaylist, p, { shared: true }) }));
      });
      out.push(...pager(X - 135, 660, page, pages, "music-shared", (p) => { st.sharedPage = p; }));
      if (!premium) out.push(note(760, "Your own songs, uploads and playlists are part of AeroBeat Premium.", "music-free-note", { crowned: true, size: 18 }));
      return out;
    }
  }

  const api = {
    /** Opens My Music on a tab (free athletes always get Shared with me). @param {MusicTab} [tab] */
    show(tab) { if (tab) { st.tab = tab; st.sel = null; } st.shown = true; host.show(build); },
    /** Redraws with the latest getView()/getTier() (after a poll, an add, a share). */
    refresh() { if (st.shown && host.open) host.show(build); },
    /** Sinks the screen and gives the menu back. */
    close() { if (!st.shown) return; st.shown = false; host.close(); },
    get open() { return st.shown && host.open; },
    /** The tab on screen (after the tier rule). */
    get tab() { return isPremium(getTier()) ? st.tab : "shared"; },
    /** Test hook: the internal paging/selection state. */
    get state() { return { ...st }; },
  };
  return api;
}

