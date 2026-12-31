import { readScore } from './score-read.js';

// Public scores are independent of the signed-in Friends endpoint.
export function createGlobalScores(request, refresh) {
  let current;
  return {
    reset() { current = undefined; },
    select(playlist, selection, pending) {
      if (!playlist?.id || playlist.generated || ['beatsaver-search', 'library', 'my-music'].includes(playlist.source) || !selection) {
        current = undefined;
        return null;
      }
      const path = `/v1/leaderboards/${encodeURIComponent(playlist.id)}?${new URLSearchParams(selection)}`;
      if (current?.path !== path) {
        const board = current = { path, loading: true };
        Promise.resolve(pending).then(async () => {
          if (current !== board) return;
          const { status, body } = await readScore(() => request(path), () => current === board);
          if (status === 403) board.globalForbidden = true;
          if (status === 200 && Array.isArray(body?.rows)) board.rows = body.rows;
        }).catch(() => { /* A failed read is not an empty board. */ }).finally(() => {
          if (current !== board) return;
          board.loading = false;
          refresh();
        });
      }
      return current;
    },
  };
}

export function leaderboardPreference(pref) {
  const eligible = pref?.eligible === true;
  return { id: 'leaderboard', label: 'Global leaderboard', on: eligible && pref.enabled === true,
    disabled: !eligible, sub: eligible ? 'On by default for adults: your handle and best scores show publicly' : pref?.eligible === false
      ? 'Only available to adults (18+)' : pref?.error ? 'Unavailable. Reopen Privacy to retry.' : 'Loading…' };
}

export async function publicSharing(request, enabled) {
  const options = enabled === undefined ? {} : { method: 'PUT', body: { enabled } };
  try {
    const { status, body } = await request('/v1/me/leaderboard', options);
    if (status === 200 && typeof body?.eligible === 'boolean' && typeof body.enabled === 'boolean') return body;
  } catch { /* The host displays the unavailable state and never assumes consent. */ }
  return { error: true };
}
