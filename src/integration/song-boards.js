// Uploaded audio uses mapId for package lookup only. Never share boards by file hash.
export function songBoard(playlist, map) {
  if (map.removed) return null;
  const upload = map.provider === 'upload' || ['library', 'my-music'].includes(playlist?.source);
  const id = upload ? map.songId : map.mapId ?? map.id;
  if (!id || (upload && (id === map.mapId || /[a-f0-9]{64}/i.test(id)))) return null;
  return { id, title: map.songName || id, ...(upload && { personalOnly: map.visibility !== 'public' }) };
}

// The board cursor is independent of the selected workout and audio preview.
export function boardChoices(playlist) {
  const songs = (playlist?.maps ?? []).map(map => songBoard(playlist, map)).filter(Boolean);
  if (playlist?.id && !playlist.generated && !['beatsaver-search', 'library', 'my-music'].includes(playlist.source)) {
    songs.unshift({ title: 'Playlist' });
  }
  return songs;
}

export function createSongBoards(request, refresh) {
  let current;
  return {
    reset() { current = undefined; },
    select(id, athlete, friendsEnabled, pending, personalOnly = false) {
      if (!id) { current = undefined; return null; }
      if (current?.id === id && current.athlete === athlete && current.friendsEnabled === friendsEnabled &&
          current.personalOnly === personalOnly) return current;
      const audiences = personalOnly ? [] : ['global'];
      if (athlete && !athlete.ageRequired) {
        audiences.push('personal');
        if (!personalOnly && friendsEnabled) audiences.push('friends');
      }
      const board = current = { id, athlete, friendsEnabled, personalOnly, loading: true };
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
