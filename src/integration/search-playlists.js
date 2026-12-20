// Search the loaded catalog, not the cropped Home cards or their display models.
export function playlistSearchResults(content, query = '', publicMusic = []) {
  const needle = query.trim().toLowerCase();
  const matches = text => text?.toLowerCase().includes(needle);
  const seen = new Set();
  const results = [];
  for (const playlist of [content?.playlistOfTheDay, ...(content?.recommended ?? []), ...publicMusic]) {
    const personal = playlist?.source === 'my-music';
    if (personal && (!playlist.musicOwner || playlist.visibility !== 'public')) continue;
    const key = personal ? `music:${encodeURIComponent(playlist.musicOwner)}/${encodeURIComponent(playlist.id)}` : playlist?.id;
    if (!playlist?.id || seen.has(key) || playlist.removed || !playlist.maps?.length
      || playlist.source === 'loading' || playlist.source === 'empty') continue;
    const { maps, name, owner } = playlist;
    const track = maps.find(m => [m.songName, m.name, m.artist, m.mapper].some(matches));
    if (needle && !matches(name) && !track) continue;
    seen.add(key);
    const coverUrl = typeof playlist.cover === 'string' && playlist.cover.startsWith('https://api.aerobeat-workouts.com/')
      ? playlist.cover : null;
    results.push({
      providerId: 'aerobeat', mapId: `playlist:${key}`, playlist,
      songName: name, mapName: name, songAuthorName: track?.artist || maps[0].artist,
      levelAuthorName: owner, tags: [],
      durationSeconds: maps.every(m => m.seconds > 0) ? maps.reduce((sum, m) => sum + m.seconds, 0) : null,
      // The first map's raw cover may be a provider JPEG, not a catalog asset.
      versions: [{ coverUrl }],
      coverVariants: playlist.coverVariants ?? (coverUrl ? undefined : maps[0].coverVariants),
    });
  }
  return results;
}
