// Only Latest UI follows the game's public daily. Standalone design reviews stay offline.
export const liveDaily = /^\/review\/latest-ui(?:\/|$)/.test(globalThis.location?.pathname ?? '');
export let today = null;

async function artwork(url, signal) {
  if (typeof url !== 'string' || !url.startsWith('https://api.aerobeat-workouts.com/')
      || signal.aborted || typeof Image === 'undefined') return null;
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.referrerPolicy = 'no-referrer';
  const cancel = () => image.removeAttribute('src');
  signal.addEventListener('abort', cancel, { once: true });
  try { image.src = url; await image.decode(); return image; }
  catch { return null; }
  finally { signal.removeEventListener('abort', cancel); }
}

let shared = null;
export function dailyById(id) {
  if (id === 'daily' || today?.id === id) return today;
  return shared?.id === id ? shared : null;
}

export async function loadSharedDaily(id, fetchImpl = fetch) {
  if (typeof id !== 'string' || !/^daily-\d{4}-\d{2}-\d{2}$/.test(id) || dailyById(id)) return;
  shared = await loadDaily(fetchImpl, id);
}

export async function loadDaily(fetchImpl = fetch, id = 'daily') {
  const options = { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) };
  try {
    const response = await fetchImpl(`https://api.aerobeat-workouts.com/v1/playlists/${encodeURIComponent(id)}`, options);
    if (response.status !== 200) return null;
    const p = await response.json();
    if (!p?.id || (id !== 'daily' && p.id !== id) || p.removed || !Array.isArray(p.songs)) return null;
    return await hydratePlaylist(p, options, fetchImpl);
  } catch { return null; }
}

async function hydratePlaylist(p, options, fetchImpl) {
    const entries = p.songs.filter(s => s?.provider && s.mapId);
    if (!entries.length) return null;
    // Demo uses decoded images, not GPU textures. Start server artwork before optional metadata.
    const images = new Map();
    const image = url => {
      if (!images.has(url)) images.set(url, artwork(url, options.signal));
      return images.get(url);
    };
    const cover = image(p.coverVariants?.png).then(result => result ?? image(p.cover));
    const songCovers = entries.map(s => image(s.coverVariants?.png));
    const ids = [...new Set(entries.filter(s => s.provider === 'beatsaver').map(s => s.mapId.toLowerCase()))];
    const details = new Map();
    for (let i = 0; i < ids.length && !options.signal.aborted; i += 20) {
      try {
        const batch = ids.slice(i, i + 20).map(encodeURIComponent).join(',');
        const result = await fetchImpl(`https://api.beatsaver.com/maps/ids/${batch}`, options);
        if (!result.ok) continue;
        const data = await result.json();
        for (const map of data.id ? [data] : Object.values(data)) {
          if (map?.id) details.set(map.id.toLowerCase(), map);
        }
      } catch { /* Optional metadata must not replace or drop the service songs. */ }
    }
    const songs = await Promise.all(entries.map(async (s, index) => {
      const map = s.provider === 'beatsaver' && details.get(s.mapId.toLowerCase());
      const sec = Number.isFinite(s.seconds) ? Math.floor(s.seconds) : 0;
      return { id: s.provider === 'beatsaver' ? s.mapId : `${s.provider}:${s.mapId}`,
        songKey: `${s.provider}:${s.provider === 'beatsaver' ? s.mapId.toLowerCase() : s.mapId}`,
        title: s.title ?? map?.metadata?.songName ?? s.mapId, artist: map?.metadata?.songAuthorName ?? '',
        sec, length: sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : null,
        video: typeof s.video === 'string' && /^https:\/\//i.test(s.video) ? s.video : null,
        cover: await songCovers[index] };
    }));
    return { id: p.id ?? JSON.stringify(entries.map(s => [s.provider, s.mapId])), name: p.title ?? p.id,
      description: p.description?.trim() || null, date: p.date, owner: 'AeroBeat', daily: Boolean(p.date), free: true,
      songs, cover: (await cover) ?? songs[0].cover, theme: p.themeId, total: `${Math.round(songs.reduce((n, s) => n + s.sec, 0) / 60)} min` };
}

export async function loadLibrary(filter, fetchImpl = fetch) {
  const path = { daily: 'playlists', popular: 'playlists/popular', 'for-you': 'workouts/for-you' }[filter];
  if (!liveDaily || !path) return [];
  const options = { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000) };
  const response = await fetchImpl(`https://api.aerobeat-workouts.com/v1/${path}`, options);
  if (!response.ok) throw new Error('Library unavailable');
  const data = await response.json();
  const records = filter === 'for-you' ? (data.state === 'ready' ? [data.workout] : []) : data.playlists;
  const cutoff = today?.date ?? new Date().toISOString().slice(0, 10);
  const available = records.filter(p => p?.songs?.length && !p.removed
    && (filter !== 'daily' || (p.date && (p.date < cutoff || p.date === today?.date))))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  return (await Promise.all(available.map(p => hydratePlaylist(p, options, fetchImpl)))).filter(Boolean);
}

export const dailyReady = liveDaily ? loadDaily().then(p => { today = p; }) : Promise.resolve();
