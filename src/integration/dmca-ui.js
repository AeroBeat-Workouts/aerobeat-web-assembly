// @ts-check
// What athletes see after a DMCA takedown (plan .plans/2026-12-02-dmca-tombstone.md; design
// .plans/2026-12-02-music-sourcing-research.md "What athletes see"). API shapes:
//
//   Playlist   GET /v1/playlists (archive), /v1/playlists/mine (For You) and /v1/playlists/:id may
//              carry `removed: {reason: "copyright", at}` and `replacement: {id, title} | null`, with
//              `songs: []`. The menu shows a grey card (title struck through, REMOVED_PLAYLIST_TEXT)
//              and "Play a similar playlist", which plays the replacement. A removed playlist never plays.
//   Daily      GET /v1/playlists/daily may carry `swapped: true`: a small line under the daily's title.
//   Inbox      GET /v1/inbox (signed in) -> {items: [{id, kind, title, body, link?, at, read}], unread};
//              POST /v1/inbox/:id/read. Signed out, 404 or a failed call: no inbox at all.
//   Library    a song with `removed: {reason: "copyright", noticeId, at}` is a removed row:
//              "Removed after a copyright notice." and "Learn more" (/help/copyright/).
//              removedSongItem / removedSongPlace are the row and its screen (for the My Music library).
//
// The card and the caption are host-drawn world-space quads (like the playlist-theme pill in app.js),
// so they show the same in the flat menu and in VR.

export const REMOVED_PLAYLIST_TEXT = "This playlist was removed after a copyright notice.";
export const PLAY_SIMILAR_TEXT = "Play a similar playlist";
export const DAILY_SWAPPED_TEXT = "Today's original playlist was removed after a copyright notice, so here's another favourite.";
export const REMOVED_SONG_TEXT = "Removed after a copyright notice.";
export const LEARN_MORE_TEXT = "Learn more";
export const HELP_COPYRIGHT_PATH = "/help/copyright/";

/** @param {unknown} v @returns {Record<string, unknown>} */
const obj = (v) => (v && typeof v === "object" ? /** @type {Record<string, unknown>} */ (v) : {});

/**
 * @typedef {{reason: string, at: string | null, replacement: {id: string, title: string} | null}} PlaylistRemoval
 * @typedef {{id: string, kind: string, title: string, body: string, link: string | null, at: string | null, read: boolean}} InboxMessage
 * @typedef {{items: InboxMessage[], unread: number}} Inbox
 * @typedef {{title: string, body: string, strike?: boolean, grey?: boolean, foot?: string | null, bodyLines?: string[], page?: number, pageCount?: number}} CardSpec
 */

/**
 * The removal of an API playlist body, or null when it is not removed.
 * @param {unknown} body @returns {PlaylistRemoval | null}
 */
export function playlistRemoval(body) {
  const p = obj(body), r = p.removed;
  if (!r || typeof r !== "object") return null;
  const rep = obj(p.replacement);
  return {
    reason: String(obj(r).reason ?? "copyright"),
    at: typeof obj(r).at === "string" ? String(obj(r).at) : null,
    replacement: typeof rep.id === "string" && rep.id ? { id: rep.id, title: typeof rep.title === "string" && rep.title ? rep.title : rep.id } : null
  };
}

/** @param {{removed?: unknown} | null | undefined} playlist */
export const isRemovedPlaylist = (playlist) => Boolean(playlist && playlist.removed);

/** The archive / For You item for a removed playlist: selecting it opens the card. @param {{name: string, removed?: unknown}} playlist */
export const removedPlaylistItem = (playlist) => ({ title: playlist.name, sub: "Removed", removedPlaylist: playlist });

/**
 * The "removed" place: the card covers the hero; its one item plays the replacement.
 * @param {{name: string, removed?: PlaylistRemoval | null}} playlist
 */
export function removedPlaylistPlace(playlist) {
  const replacement = playlist.removed?.replacement ?? null;
  return {
    // The card covers the hero: the hero itself stays an empty disc.
    title: "", lines: [],
    items: [replacement ? { title: PLAY_SIMILAR_TEXT, sub: replacement.title, action: "similar", replacementId: replacement.id, art: "play" } : { title: "No similar playlist", sub: "Try the archive" }],
    more: false
  };
}
/** @param {{name: string, removed?: PlaylistRemoval | null}} playlist @returns {CardSpec} */
export const removedPlaylistCard = (playlist) => ({ title: playlist.name, body: REMOVED_PLAYLIST_TEXT, strike: true, grey: true, foot: playlist.removed?.replacement ? `Similar: ${playlist.removed.replacement.title}` : null });

/** A library song removed after a notice (My Music: `removed: {reason, noticeId, at}`, state "removed"). @param {unknown} song */
export const isRemovedSong = (song) => { const s = obj(song); return (Boolean(s.removed) && typeof s.removed === "object") || s.state === "removed"; };

/**
 * A library row for a removed song (My Music: `removed: {reason, noticeId, at}`): the menu item
 * (title, "Removed"); selecting it opens removedSongPlace. `text`, `linkText` and `href` are the
 * row's words for a list that draws its own rows.
 * @param {{title?: string, songName?: string, removed?: unknown}} song
 */
export function removedSongItem(song) {
  const title = String(song.title ?? song.songName ?? "Song");
  return { title, sub: "Removed", action: "removed-song", removedSong: song, text: REMOVED_SONG_TEXT, linkText: LEARN_MORE_TEXT, href: HELP_COPYRIGHT_PATH };
}
/** The removed song's screen: the card says why, "Learn more" opens /help/copyright/. @param {{title?: string, songName?: string}} song */
export function removedSongPlace(song) {
  return { title: "", lines: [], items: [{ title: LEARN_MORE_TEXT, sub: "Copyright notices", action: "learn-more", href: HELP_COPYRIGHT_PATH }], more: false };
}
/** @param {{title?: string, songName?: string}} song @returns {CardSpec} */
export const removedSongCard = (song) => ({ title: String(song.title ?? song.songName ?? "Song"), body: REMOVED_SONG_TEXT, strike: true, grey: true, foot: `${LEARN_MORE_TEXT}: aerobeat-workouts.com${HELP_COPYRIGHT_PATH}` });

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

/**
 * GET /v1/inbox body -> inbox (newest first), or null when the body is not an inbox.
 * @param {unknown} body @returns {Inbox | null}
 */
export function parseInbox(body) {
  const b = obj(body);
  if (!Array.isArray(b.items)) return null;
  const items = b.items.map(obj).filter((m) => typeof m.id === "string" && m.id).map((m) => ({
    id: String(m.id), kind: String(m.kind ?? ""), title: String(m.title ?? "Message"), body: String(m.body ?? ""),
    link: typeof m.link === "string" && m.link ? m.link : null, at: typeof m.at === "string" ? m.at : null, read: m.read === true
  })).sort((x, y) => String(y.at ?? "").localeCompare(String(x.at ?? "")));
  const unread = typeof b.unread === "number" && b.unread >= 0 ? Math.round(b.unread) : items.filter((m) => !m.read).length;
  return { items, unread };
}

/**
 * The athlete's inbox through an authenticated request (aerobeat-web-api `api.request`: resolves
 * {status, body} for 2xx and 404, throws otherwise). `load` gives null for a guest or any failure.
 * @param {{request: (path: string, o?: {method?: string}) => Promise<{status: number, body: unknown}>, signedIn: () => boolean}} options
 */
export function createInbox({ request, signedIn }) {
  return {
    /** @returns {Promise<Inbox | null>} */
    async load() {
      if (!signedIn()) return null;
      try { const r = await request("/v1/inbox"); return r.status === 200 ? parseInbox(r.body) : null; } catch { return null; }
    },
    /** POST /v1/inbox/:id/read; never throws. @param {string} id @returns {Promise<boolean>} */
    async markRead(id) {
      try { const r = await request(`/v1/inbox/${encodeURIComponent(id)}/read`, { method: "POST" }); return r.status >= 200 && r.status < 300; } catch { return false; }
    }
  };
}

/** Marks one message read in place (unread count follows). @param {Inbox} inbox @param {string} id */
export function markReadLocally(inbox, id) {
  const m = inbox.items.find((x) => x.id === id);
  if (m && !m.read) { m.read = true; inbox.unread = Math.max(0, inbox.unread - 1); }
  return inbox;
}

/** "Dec 2" (UTC date of an ISO time), or "" for none. @param {string | null} iso */
export function shortDate(iso) {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "";
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** The Library row for the inbox. @param {Inbox} inbox */
export const inboxItem = (inbox) => ({ title: "Inbox", sub: inbox.unread > 0 ? `${inbox.unread} new` : "No new messages", action: "inbox" });

/** The inbox place: the newest messages (up to four), each with its date. @param {Inbox} inbox */
export function inboxPlace(inbox) {
  const items = inbox.items.slice(0, 4).map((m) => ({ title: m.title, sub: `${m.read ? "" : "New · "}${shortDate(m.at)}`, messageId: m.id }));
  return {
    title: "Inbox", lines: [inbox.unread > 0 ? `${inbox.unread} new` : "All read", `${inbox.items.length} message${inbox.items.length === 1 ? "" : "s"}`],
    items: items.length ? items : [{ title: "Empty", sub: "No messages" }], more: false
  };
}
/** One opened message, with pager targets only where a neighbouring page exists.
 * @param {InboxMessage} m @param {Partial<CardSpec>} [card]
 */
export function messagePlace(m, card = {}) {
  const page = card.page ?? 0, count = card.pageCount ?? 1;
  return { title: "", lines: [], items: [{ title: "Inbox", sub: "All messages", action: "inbox" }, ...(m.link ? [{ title: "Open link", sub: "In a browser", action: "link", href: m.link }] : []),
    ...(page > 0 ? [{ title: "Previous", sub: "", action: "message-page", page: page - 1 }] : []),
    ...(page + 1 < count ? [{ title: "Next", sub: "", action: "message-page", page: page + 1 }] : [])], more: false };
}
/** @param {InboxMessage} m @returns {CardSpec} */
export const messageCard = (m) => ({ title: m.title, body: m.body, foot: shortDate(m.at) });

// ---------------------------------------------------------------------------
// Drawing: a card over the hero, a caption under it (world-space quads)
// ---------------------------------------------------------------------------

const INK = "#0B4566", FONT = "system-ui, sans-serif";

/**
 * Greedy word wrap.
 * @param {{measureText: (s: string) => {width: number}}} g @param {string} text @param {number} maxW @param {number} [maxLines]
 */
export function wrapText(g, text, maxW, maxLines = 8) {
  /** @type {string[]} */
  const lines = [];
  let cur = "";
  for (const w of text.trim().split(/\s+/u).filter(Boolean)) {
    const t = cur ? `${cur} ${w}` : w;
    if (!cur || g.measureText(t).width <= maxW) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += "…"; }
  return lines;
}

/** Wrap a message without a line limit; split overwide tokens without losing characters.
 * Whitespace is collapsed as on the existing cards.
 * @param {{measureText: (s: string) => {width: number}}} g @param {string} text @param {number} maxW
 */
export function wrapMessageBody(g, text, maxW) {
  /** @type {string[]} */
  const lines = [];
  let cur = "";
  for (const word of text.trim().split(/\s+/u).filter(Boolean)) {
    const joined = cur ? `${cur} ${word}` : word;
    if (g.measureText(joined).width <= maxW) { cur = joined; continue; }
    if (cur) { lines.push(cur); cur = ""; }
    for (const char of word) {
      if (cur && g.measureText(cur + char).width > maxW) { lines.push(cur); cur = ""; }
      cur += char;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Shared by pagination and painting: title, first body baseline and body-line capacity.
 * @param {{font: string, measureText: (s: string) => {width: number}}} g @param {CardSpec} spec @param {number} w @param {number} h
 */
function cardLayout(g, spec, w, h) {
  g.font = `700 34px ${FONT}`;
  const title = wrapText(g, spec.title, w - 60, 2);
  const y = 62 + title.length * 40 + 8;
  const room = Math.max(1, Math.floor((h - y - (spec.foot ? 46 : 18)) / 33));
  g.font = `400 26px ${FONT}`;
  return { title, y, room };
}

/** Measure with the actual card font/geometry and return one unellipsized body page.
 * The full body remains on the spec for existing read-only probes.
 * @param {InboxMessage} m @param {number} [page]
 * @param {{font: string, measureText: (s: string) => {width: number}}} [g] @param {number} [w] @param {number} [h]
 * @returns {CardSpec & {bodyLines: string[], page: number, pageCount: number}}
 */
export function messagePageCard(m, page = 0, g = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d")), w = 470, h = 330) {
  const spec = messageCard(m);
  let { room } = cardLayout(g, spec, w, h);
  const lines = wrapMessageBody(g, spec.body, w - 60);
  // A dateless short message keeps its old room; a multipage one needs a footer for the count.
  if (lines.length > room && !spec.foot) room = cardLayout(g, { ...spec, foot: "Page" }, w, h).room;
  const pageCount = Math.max(1, Math.ceil(lines.length / room));
  page = Math.max(0, Math.min(pageCount - 1, Number.isFinite(page) ? Math.trunc(page) : 0));
  return { ...spec, bodyLines: lines.slice(page * room, (page + 1) * room), page, pageCount,
    foot: pageCount > 1 ? [spec.foot, `Page ${page + 1} of ${pageCount}`].filter(Boolean).join(" · ") : spec.foot };
}

/** The card (w x h design px, drawn at 2x): grey for removed items, the title struck through. @param {CardSpec} spec @param {number} w @param {number} h */
export function cardCanvas(spec, w = 460, h = 320) {
  const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  g.scale(2, 2);
  g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 28);
  g.fillStyle = spec.grey ? "#D6DADE" : "#FFFFFF"; g.fill();
  g.lineWidth = 3; g.strokeStyle = spec.grey ? "#7A8590" : INK; g.stroke();
  const ink = spec.grey ? "#3E4A55" : INK;
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = ink;
  const layout = cardLayout(g, spec, w, h);
  g.font = `700 34px ${FONT}`;
  const title = layout.title;
  let y = 62;
  for (const line of title) {
    g.fillText(line, w / 2, y);
    if (spec.strike) { const lw = g.measureText(line).width; g.fillRect(w / 2 - lw / 2 - 4, y - 12, lw + 8, 3); }
    y += 40;
  }
  y = layout.y;
  g.font = `400 26px ${FONT}`;
  for (const line of spec.bodyLines ?? wrapText(g, spec.body, w - 60, layout.room)) { g.fillText(line, w / 2, y + 8); y += 33; }
  if (spec.foot) { g.font = `700 20px ${FONT}`; g.fillText(spec.foot, w / 2, h - 24); }
  return c;
}

/**
 * Item art "play" -> a round play icon (an item with art is drawn as a song bubble, whose title
 * gets up to three lines, so "Play a similar playlist" fits); other values pass through.
 * @template T @param {T & {art?: unknown}} item @returns {T & {art?: unknown}}
 */
export function withIconArt(item) {
  if (item.art !== "play") return item;
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  g.fillStyle = INK; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#FFFFFF"; g.beginPath(); g.moveTo(100, 76); g.lineTo(188, 128); g.lineTo(100, 180); g.closePath(); g.fill();
  return { ...item, art: c };
}

/** The small swapped-daily caption (w design px wide, height from the text). @param {string} text @param {number} w */
export function captionCanvas(text, w = 520) {
  const probe = /** @type {CanvasRenderingContext2D} */ (document.createElement("canvas").getContext("2d"));
  probe.font = `600 21px ${FONT}`;
  const lines = wrapText(probe, text, w - 40, 3);
  const h = 22 + lines.length * 27;
  const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d"));
  g.scale(2, 2);
  g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 18); g.fillStyle = "rgba(255,255,255,0.9)"; g.fill();
  g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.font = `600 21px ${FONT}`; g.textAlign = "center"; g.textBaseline = "alphabetic";
  lines.forEach((l, i) => g.fillText(l, w / 2, 32 + i * 27));
  return { canvas: c, w, h };
}

/**
 * A host-drawn quad in the menu's world, placed each frame in design px relative to the hero:
 * `where(menu, hero)` returns {x, y, w, h} (centre and size, design px) or null to hide. It sits a
 * little in front of the hero, so it covers it, flat and in VR. Not a target (no input).
 * @param {Record<string, any>} menu @param {string} name
 * @param {(menu: Record<string, any>, hero: {x: number, y: number, top: number, bottom: number, depth: number}) => {x: number, y: number, w: number, h: number} | null} where
 */
export function mountMenuQuad(menu, name, where) {
  const ctx = menu.context, pc = ctx.pc;
  const material = new pc.StandardMaterial();
  material.useLighting = false; material.useSkybox = false; material.useFog = false; material.useTonemap = false;
  material.emissive = new pc.Color(1, 1, 1); material.diffuse = new pc.Color(0, 0, 0);
  material.blendType = pc.BLEND_NORMAL; material.depthWrite = false; material.depthTest = false; material.cull = pc.CULLFACE_NONE;
  material.opacityMapChannel = "a"; material.update();
  const root = ctx.entity(name);
  const visual = ctx.entity(`${name}-visual`, root);
  ctx.addRender(visual, ctx.quad, material, 195);
  root.enabled = false;
  /** @type {unknown} */
  let texture = null;
  const heroTarget = /** @type {Record<string, any>} */ (menu.targets.find((/** @type {{name: string}} */ t) => t.name === "hero"));
  const corner = new pc.Vec3();
  const state = {
    /** @param {HTMLCanvasElement | null} canvas */
    set(canvas) {
      if (texture) /** @type {{destroy: () => void}} */ (texture).destroy();
      texture = canvas ? ctx.texture(canvas, { mips: false }) : null;
      material.emissiveMap = texture; material.opacityMap = texture; material.update();
    },
    get visible() { return root.enabled; }
  };
  menu.app.on("update", () => {
    if (menu.destroyed) return;
    const centre = heroTarget ? menu.designProject(heroTarget.root.getPosition()) : null;
    let top = Infinity, bottom = -Infinity;
    const mi = heroTarget?.hit?.render?.meshInstances?.[0];
    if (mi) {
      const min = mi.aabb.getMin(), max = mi.aabb.getMax();
      for (let i = 0; i < 8; i++) { corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z); const p = menu.designProject(corner); top = Math.min(top, p.y); bottom = Math.max(bottom, p.y); }
    }
    const spot = texture && centre && !menu.hidden && !menu.moving ? where(menu, { x: centre.x, y: centre.y, top, bottom, depth: centre.depth }) : null;
    root.enabled = Boolean(spot);
    if (!spot || !centre) return;
    const depth = centre.depth * 0.9, px = ctx.pxAt(depth);
    root.setPosition(ctx.worldAt(spot.x, spot.y, depth)); root.setRotation(ctx.cameraRotation);
    // Negative Y: the runtime quad maps the canvas's top row to v=0.
    root.setLocalScale(spot.w * px, -spot.h * px, 1);
  });
  return state;
}
