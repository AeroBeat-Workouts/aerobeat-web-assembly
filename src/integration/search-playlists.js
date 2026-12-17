// Search the loaded catalog, not the cropped Home cards or their display models.
export function playlistSearchResults(content, query = '') {
  const needle = query.trim().toLowerCase();
  const matches = text => text?.toLowerCase().includes(needle);
  const seen = new Set();
  const results = [];
  for (const playlist of [content?.playlistOfTheDay, ...(content?.recommended ?? [])]) {
    if (!playlist?.id || seen.has(playlist.id) || playlist.removed || !playlist.maps?.length
      || playlist.source === 'loading' || playlist.source === 'empty') continue;
    const { maps, name, owner } = playlist;
    const track = maps.find(m => [m.songName, m.name, m.artist, m.mapper].some(matches));
    if (needle && !matches(name) && !track) continue;
    seen.add(playlist.id);
    results.push({
      providerId: 'aerobeat', mapId: `playlist:${playlist.id}`, playlist,
      songName: name, mapName: name, songAuthorName: track?.artist || maps[0].artist,
      levelAuthorName: owner, tags: [],
      durationSeconds: maps.every(m => m.seconds > 0) ? maps.reduce((sum, m) => sum + m.seconds, 0) : null,
      versions: [{ coverUrl: playlist.cover ?? maps[0].cover }],
    });
  }
  return results;
}
