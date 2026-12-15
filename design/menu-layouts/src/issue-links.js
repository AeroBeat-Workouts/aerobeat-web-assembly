// Design-only link contract. Contact/session information must never be added here.
export const accountLegalUrls = Object.freeze({
  terms: './legal/terms/index.html', privacy: './legal/privacy/index.html', copyright: './help/copyright/index.html',
});
export const ISSUE_CATEGORIES = Object.freeze(['offensive/profanity', 'broken map/song', 'copyright', 'other']);

function id(value) {
  if ((typeof value !== 'string' && typeof value !== 'number') || !String(value).trim()) {
    throw new TypeError('A nonempty playlist/song ID is required');
  }
  return String(value);
}

/** Same-origin sibling form, with only playlist, repeated song, and category parameters.
 * Old design fixtures have no song IDs: use stable, playlist-local mock IDs in that case.
 * Songs may be ID strings or objects with an id property. Returns an absolute URL string.
 */
export function issueUrl({ id: playlistId, songs = [], playlistSource, source }, category) {
  if (!ISSUE_CATEGORIES.includes(category)) throw new RangeError('Unknown issue category');
  const playlist = id(playlistId);
  const copyright = category === 'copyright';
  const url = new URL(copyright ? accountLegalUrls.copyright : 'report.html', window.location.href);
  if (copyright) url.searchParams.set('playlistSource', (playlistSource ?? source) === 'beatsaver' ? 'beatsaver' : 'aerobeat');
  url.searchParams.set(copyright ? 'playlistId' : 'playlist', playlist);
  songs.forEach((song, index) => {
    const songId = typeof song === 'object' && song !== null
      ? song.id ?? `${playlist}-song-${index + 1}` : song;
    const key = song?.songKey ?? song?.key ?? (song?.provider && song.mapId ? `${song.provider}:${song.mapId}` : songId);
    url.searchParams.append(copyright ? 'songKey' : 'song', id(copyright ? key : songId));
  });
  if (!copyright) url.searchParams.set('category', category);
  return url.href;
}

/** Call synchronously from a user gesture; popup blocking remains the browser's decision. */
export function openIssue(playlist, category) {
  const url = issueUrl(playlist, category);
  if (category === 'copyright') return window.open(url, '_blank', 'noopener,noreferrer');
  // Display-only MOCK context, separate from the mock contact/session prefill.
  // Pick fields explicitly: never persist the entire playlist or any contact information.
  const songIds = new URL(url).searchParams.getAll('song');
  const display = (value) => typeof value === 'string' ? value : '';
  try {
    window.localStorage.setItem('aerobeat-review-issue-context', JSON.stringify({
      playlist: { id: String(playlist.id), name: display(playlist.name) },
      songs: (playlist.songs ?? []).map((song, index) => ({
        id: songIds[index], title: display(song?.title), artist: display(song?.artist),
      })),
    }));
  } catch {
    // Disabled/full storage must not prevent opening the form; it can display honest IDs.
  }
  return window.open(url, '_blank', 'noopener');
}
