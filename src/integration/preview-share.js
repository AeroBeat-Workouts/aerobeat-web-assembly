// @ts-check
// Only service playlists can be resolved by the game's ?playlist= entry point.
export function previewShareActions({ playlist, menu, current, copied, browser = navigator, page = location }) {
  if (playlist?.source !== 'aerobeat-api' || !playlist.id || !playlist.maps.length ||
      (!browser.share && !browser.clipboard?.writeText)) return {};
  function send(song, part, input) {
    const url = new URL(page.pathname, page.origin);
    url.searchParams.set('playlist', playlist.id);
    url.searchParams.set('screen', 'home-v2-preview');
    if (song) url.searchParams.set('songId', song.id);
    const title = song?.songName || playlist.name;
    const payload = { title, text: song?.artist ? `${title} — ${song.artist}` : title, url: url.href };
    const invoke = async () => {
      if (!current() || (part && (!part.alive || part.removing || part.disabled))) return;
      try {
        if (browser.share && (!browser.canShare || browser.canShare(payload))) {
          await browser.share(payload);
        } else if (browser.clipboard?.writeText) {
          await browser.clipboard.writeText(url.href);
          if (current()) copied();
        }
      } catch { /* A rejected or cancelled share must not silently copy the link. */ }
    };
    if (input === 'xr' && menu.xr?.active) menu.xr.runAfterSelect(invoke);
    else void invoke();
  }
  return {
    sharePlaylist(id, part, input) { if (id === playlist.id) send(null, part, input); },
    shareSong(id, part, input) {
      const song = playlist.maps.find(map => map.id === id);
      if (song && id) send(song, part, input);
    },
  };
}

export function sharedPreview(search, playlist) {
  const params = new URLSearchParams(search);
  if (params.get('screen') !== 'home-v2-preview' || !playlist?.id || params.get('playlist') !== playlist.id ||
      playlist.removed || !playlist.maps.length) return null;
  const songId = params.get('songId');
  if (songId !== null && !playlist.maps.some(map => map.id === songId)) return null;
  return { playlist, songId };
}
