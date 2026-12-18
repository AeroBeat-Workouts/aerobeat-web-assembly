// The board cursor is independent of the selected workout and audio preview.
export function boardChoices(playlist) {
  if (['library', 'my-music'].includes(playlist?.source)) return [];
  const songs = (playlist?.maps ?? []).filter(map => !map.removed && (map.mapId ?? map.id))
    .map(map => ({ id: map.mapId ?? map.id, title: map.songName || map.mapId || map.id }));
  if (playlist?.id && !playlist.generated && !['beatsaver-search', 'library', 'my-music'].includes(playlist.source)) {
    songs.unshift({ title: 'Playlist' });
  }
  return songs;
}

export function createSongBoards(request, refresh) {
  let current;
  return {
    reset() { current = undefined; },
    select(id, athlete, friendsEnabled, pending) {
      if (!id) { current = undefined; return null; }
      if (current?.id === id && current.athlete === athlete && current.friendsEnabled === friendsEnabled) return current;
      const audiences = ['global'];
      if (athlete && !athlete.ageRequired) {
        audiences.push('personal');
        if (friendsEnabled) audiences.push('friends');
      }
      const board = current = { id, athlete, friendsEnabled, loading: true };
      Promise.resolve(pending).catch(() => {}).then(async () => {
        if (current !== board) return;
        await Promise.allSettled(audiences.map(async audience => {
          const path = `/v1/leaderboards/songs/${encodeURIComponent(id)}?audience=${audience}`;
          const { status, body } = await request(path);
          if (status === 200 && Array.isArray(body?.rows)) board[audience] = body.rows;
        }));
        if (current !== board) return;
        board.loading = false;
        refresh();
      });
      return board;
    },
  };
}
