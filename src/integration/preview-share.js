// Only service playlists can be resolved by the game's ?playlist= entry point.
export function previewShareActions({ playlist, menu, current, copied, browser = navigator, page = location }) {
  if (!playlist?.id || playlist.removed || !playlist.maps.length ||
      (!browser.share && !browser.clipboard?.writeText)) return {};
  const search = playlist.source === 'beatsaver-search';
  const service = playlist.source === 'aerobeat-api';
  if (!service && !search && playlist.source !== 'beatsaver') return {};
  function send(song, part, input) {
    if (song?.removed) return;
    let url;
    if (service) {
      url = new URL(page.pathname, page.origin);
      url.searchParams.set('playlist', playlist.id);
      url.searchParams.set('screen', 'home-v2-preview');
      if (song) url.searchParams.set('songId', song.id);
    } else {
      // Search wraps a single map in a synthetic playlist with no public playlist ID.
      const map = song ?? (search ? playlist.maps[0] : null);
      const id = map ? map.mapId ?? map.id : playlist.id;
      if (!id || map?.removed) return;
      url = new URL(`https://beatsaver.com/${map ? 'maps' : 'playlists'}/${encodeURIComponent(id)}`);
    }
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
