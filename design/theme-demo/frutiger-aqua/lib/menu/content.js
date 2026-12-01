// @ts-check
// Menu content: turns playlist data into what the menu shows, and loads its images.
// The input is the prototype playlist shape (design/hand-ui/assets/data.js):
// { playlistOfTheDay, recommended: [3] }, each { name, owner, cover, maps: [{ songName, name, cover }] }.

/**
 * @typedef {Object} MenuPlaylistData
 * @property {string} name
 * @property {string} [owner]
 * @property {string | null} [cover] Cover path, resolved with `coverUrl`.
 * @property {readonly {name: string, songName?: string, cover?: string | null}[]} maps
 */

/**
 * @typedef {Object} MenuContentData
 * @property {MenuPlaylistData} playlistOfTheDay
 * @property {readonly MenuPlaylistData[]} recommended Exactly three playlists.
 */

/**
 * @typedef {Object} MenuPlaylist
 * @property {string} name
 * @property {string} owner
 * @property {number} songCount
 * @property {(string | null)[]} artUrls One cover, or the first four member covers.
 * @property {{title: string, coverUrl: string | null, map: MenuPlaylistData["maps"][number]}[]} songs The first three
 *   distinct songs; `map` is the playlist's own entry for that song (what `onItem` passes as `data`).
 */

/**
 * First distinct song titles of a playlist, with an artist suffix trimmed when it repeats the playlist name.
 * @param {MenuPlaylistData} data
 * @param {number} [n]
 * @returns {{title: string, cover: string | null}[]}
 */
export function topSongs(data, n = 3) {
  return topSongEntries(data, n).map(({ title, cover }) => ({ title, cover }));
}

/**
 * Like topSongs, with each song's map entry as given.
 * @param {MenuPlaylistData} data
 * @param {number} [n]
 */
function topSongEntries(data, n = 3) {
  /** @type {{title: string, cover: string | null, map: MenuPlaylistData["maps"][number]}[]} */
  const out = [];
  const seen = new Set();
  for (const m of data.maps) {
    const t = (m.songName || m.name).trim().replace(new RegExp("\\s*-\\s*" + data.name + "$", "i"), "");
    if (seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push({ title: t, cover: m.cover ?? null, map: m });
    if (out.length === n) break;
  }
  return out;
}

/**
 * @param {MenuContentData} data
 * @param {(path: string) => string} coverUrl Resolves a cover path to a URL.
 * @returns {MenuPlaylist[]} The playlist of the day first, then the three recommendations.
 */
export function prepareMenuContent(data, coverUrl) {
  if (!data || !data.playlistOfTheDay || !Array.isArray(data.recommended) || data.recommended.length !== 3) {
    throw new TypeError("menu content needs playlistOfTheDay and exactly three recommended playlists");
  }
  /** @param {string | null | undefined} p */
  const url = (p) => (p ? coverUrl(p) : null);
  return [data.playlistOfTheDay, ...data.recommended].map((p) => ({
    name: p.name,
    owner: p.owner ?? "",
    songCount: p.maps.length,
    artUrls: p.cover ? [url(p.cover)] : p.maps.slice(0, 4).map((m) => url(m.cover)),
    songs: topSongEntries(p).map((s) => ({ title: s.title, coverUrl: url(s.cover), map: s.map }))
  }));
}

/** Screen ids the runtime owns; a place cannot use them. */
export const RESERVED_SCREEN_IDS = Object.freeze(["boot", "home", "preview", "hidden"]);

/**
 * An image for a place: an image, bitmap or canvas, or a URL the runtime loads.
 * @typedef {string | HTMLImageElement | ImageBitmap | HTMLCanvasElement | OffscreenCanvas | null} MenuPlaceArt
 */
/**
 * A place screen (`menu.setPlace`): the hero shows the title, lines and art; the song items show `items`.
 * @typedef {Object} MenuPlaceData
 * @property {string} title
 * @property {readonly string[]} [lines] Information lines under the title.
 * @property {MenuPlaceArt} [art] Hero art (for example a results cover).
 * @property {readonly {title: string, sub?: string | null, art?: MenuPlaceArt}[]} items 1-4 items, shown on the song items in order.
 * @property {boolean} [more] Show the More target on this place (as Library does).
 */

/**
 * Checks and normalises a place spec. Throws a TypeError naming the problem.
 * @param {string} id
 * @param {MenuPlaceData} spec
 * @returns {{title: string, lines: string[], art: MenuPlaceArt, items: {title: string, sub: string | null, art: MenuPlaceArt}[], more: boolean}}
 */
export function normalizeMenuPlace(id, spec) {
  if (typeof id !== "string" || !id) throw new TypeError("menu place id must be a non-empty string");
  if (RESERVED_SCREEN_IDS.includes(id)) throw new TypeError(`menu place id "${id}" is reserved`);
  if (!spec || typeof spec.title !== "string") throw new TypeError(`menu place ${id} needs a title`);
  const lines = spec.lines ?? [];
  if (!Array.isArray(lines) || lines.some((l) => typeof l !== "string")) throw new TypeError(`menu place ${id}: lines must be strings`);
  if (!Array.isArray(spec.items) || spec.items.length < 1 || spec.items.length > 4) throw new TypeError(`menu place ${id} needs 1-4 items`);
  const items = spec.items.map((it, i) => {
    if (!it || typeof it.title !== "string") throw new TypeError(`menu place ${id}: item ${i} needs a title`);
    return { title: it.title, sub: it.sub ?? null, art: it.art ?? null };
  });
  return { title: spec.title, lines: [...lines], art: spec.art ?? null, items, more: Boolean(spec.more) };
}
