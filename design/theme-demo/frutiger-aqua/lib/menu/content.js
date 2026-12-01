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
 * @property {{title: string, coverUrl: string | null}[]} songs The first three distinct songs.
 */

/**
 * First distinct song titles of a playlist, with an artist suffix trimmed when it repeats the playlist name.
 * @param {MenuPlaylistData} data
 * @param {number} [n]
 * @returns {{title: string, cover: string | null}[]}
 */
export function topSongs(data, n = 3) {
  /** @type {{title: string, cover: string | null}[]} */
  const out = [];
  const seen = new Set();
  for (const m of data.maps) {
    const t = (m.songName || m.name).trim().replace(new RegExp("\\s*-\\s*" + data.name + "$", "i"), "");
    if (seen.has(t.toLowerCase())) continue;
    seen.add(t.toLowerCase());
    out.push({ title: t, cover: m.cover ?? null });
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
    songs: topSongs(p).map((s) => ({ title: s.title, coverUrl: url(s.cover) }))
  }));
}
