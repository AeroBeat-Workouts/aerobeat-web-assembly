// Personal playlists resolve through the signed music API, never the daily catalog.
export function musicLink(search) {
  const params = new URLSearchParams(search);
  return sharedMusicPath(params.get('musicOwner'), params.get('musicPlaylist'));
}
export function sharedMusicPath(owner, id) {
  if (!owner || !id || [owner, id].some(x => x === '.' || x === '..')) return null;
  return `/v1/music/shared/${encodeURIComponent(owner)}/${encodeURIComponent(id)}`;
}
/** Async Clipboard needs a focused document, which an immersive Quest session is not;
 * fall back to a selected-textarea copy, which only needs the select gesture (5x2lj). */
async function copyText(browser, text, doc = globalThis.document) {
  try { if (browser.clipboard?.writeText) { await browser.clipboard.writeText(text); return true; } }
  catch { /* NotAllowedError: try the gesture-scoped copy below. */ }
  if (!doc?.execCommand || !doc.body) return false;
  const area = doc.createElement('textarea');
  area.value = text; area.setAttribute('readonly', ''); area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  doc.body.appendChild(area);
  try { area.select(); return doc.execCommand('copy') === true; } catch { return false; } finally { area.remove(); }
}

export function previewShareActions({ playlist, menu, current, copied, failed = () => {}, browser = navigator, page = location }) {
  if (!playlist?.id || playlist.removed || !playlist.maps.length ||
      (!browser.share && !browser.clipboard?.writeText)) return {};
  const music = playlist.source === 'my-music' && playlist.musicOwner && ['unlisted', 'public'].includes(playlist.visibility);
  const search = playlist.source === 'beatsaver-search';
  const service = playlist.source === 'aerobeat-api';
  if (!music && !service && !search && playlist.source !== 'beatsaver') return {};
  function send(song, part, input) {
    if (song?.removed) return;
    let url;
    if (service || music) {
      url = new URL(page.pathname, page.origin);
      if (music) url.searchParams.set('musicOwner', playlist.musicOwner);
      url.searchParams.set(music ? 'musicPlaylist' : 'playlist', playlist.id);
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
      // A headset has no visible share sheet, so VR copies the link and says so in the menu (5x2lj).
      const xr = Boolean(menu.xr?.active);
      try {
        if (!xr && browser.share && (!browser.canShare || browser.canShare(payload))) {
          await browser.share(payload);
        } else if (await copyText(browser, url.href)) {
          if (current()) copied();
        } else if (current()) failed();
      } catch (error) {
        // A cancelled share sheet is the athlete's choice; any other failure must not look like success.
        if (error?.name !== 'AbortError' && current()) failed();
      }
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
  if (params.get('screen') !== 'home-v2-preview' || !playlist?.id || playlist.removed || !playlist.maps.length) return null;
  if (playlist.source === 'my-music') {
    if (!musicLink(search) || params.get('musicOwner') !== playlist.musicOwner || params.get('musicPlaylist') !== playlist.id ||
        !['unlisted', 'public'].includes(playlist.visibility)) return null;
  } else if (params.get('playlist') !== playlist.id) return null;
  const songId = params.get('songId');
  if (songId !== null && !playlist.maps.some(map => map.id === songId)) return null;
  return { playlist, songId };
}
