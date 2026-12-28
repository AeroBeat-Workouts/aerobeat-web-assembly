import { guestProgress } from './playlist-scores.js';
import { answerWithin } from './request-limit.js';

// A versioned bookmark, a standalone workout and a track share one song key.
// Upload map IDs can be package hashes; only use the stable song identity.
export function completionKey(kind, item) {
  if (!item) return null;
  if (kind === 'playlist') return item.id ? `playlist:${item.id}` : null;
  const provider = item.provider ?? item.providerId ?? 'beatsaver';
  const id = provider === 'upload' ? item.songId : item.mapId ?? item.id;
  if (provider === 'aerobeat' && typeof id === 'string' && /^[^:\s]+$/.test(id)) return `song:aerobeat:${id}`;
  if (provider === 'upload' && /^upload-[^:\s]+$/.test(id)) return `song:upload:${id}`;
  if (provider === 'beatsaver' && typeof id === 'string' && /^[a-f\d]{1,16}$/i.test(id)) return `song:beatsaver:${id.toLowerCase()}`;
  return null;
}

function playKey(play) {
  if (play?.kind === 'playlist_play' && typeof play.playlist === 'string' && play.playlist) return `playlist:${play.playlist}`;
  if (play?.kind === 'song_play' && typeof play.song === 'string') return `song:${play.song}`;
  return null;
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
export function createCompletionHistory({ request, refresh, storage, wait = delay }) {
  let current;
  function reset(owner) {
    current = { owner, keys: new Set(), status: 'loading', expires: 0 };
  }
  function state(kind, item) {
    const key = completionKey(kind, item);
    if (!key) return 'not-completed';
    if (!current?.owner) {
      const id = kind === 'playlist' ? item.id : `song:${key.split(':')[2]}`;
      return guestProgress(storage(), id) ? 'completed' : 'not-completed';
    }
    return current.keys.has(key) ? 'completed' : current.status;
  }
  async function load(batch, writes, expected) {
    await (writes && answerWithin(writes).catch(() => {})); // A post that hangs must not hold Recent.
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await wait((400 + Math.random() * 300) * 2 ** (attempt - 1));
      if (current !== batch) return;
      try {
        const { status, body } = await answerWithin(request('/v1/library/recent?partial=1'));
        if (current !== batch) return;
        if (status !== 200 || !Array.isArray(body?.plays) || !body.plays.every(playKey)) throw Object.assign(new Error('Invalid history'), { status });
        // Partly played rows belong in Recent but never earn a completed check.
        const keys = new Set(body.plays.filter(play => !play.partial).map(playKey));
        // The activity table is eventually consistent. A settled POST alone
        // never earns a check, and an older read cannot erase a known finish.
        for (const key of keys) batch.keys.add(key);
        if (attempt < 2 && expected.some(key => !keys.has(key))) continue;
        batch.plays = body.plays;
        batch.status = 'not-completed';
        batch.expires = Date.now() + 60000;
        break;
      } catch (error) {
        if (current !== batch) return;
        if (attempt < 2 && error.retryable !== false && (!error.status || error.status === 429 || error.status >= 500)) continue;
        batch.status = 'failed';
        batch.error = error;
        batch.expires = Date.now() + 5000;
        break;
      }
    }
    batch.pending = null;
    refresh();
  }
  function ensure(owner) {
    if (current?.owner !== owner || !current) reset(owner);
    if (!owner || current.pending || current.expires > Date.now()) return;
    current.status = 'loading';
    current.pending = load(current, null, []);
  }
  function afterWorkout(owner, writes, expected) {
    const previous = current?.owner === owner ? current : null;
    reset(owner);
    if (previous) current.keys = new Set(previous.keys);
    current.pending = load(current, Promise.allSettled(writes), expected.filter(Boolean));
  }
  /** @param {{retry?: boolean}} [options] retry: read again now, even just after a failure. */
  async function recent({ retry = false } = {}) {
    if (retry && current?.owner && current.status === 'failed') { current.expires = 0; ensure(current.owner); }
    const batch = current;
    await batch?.pending;
    // The same account was applied again meanwhile: its new read has the answer.
    if (batch?.owner && batch !== current && batch.owner === current?.owner) { ensure(batch.owner); return recent(); }
    if (!batch?.owner || batch !== current || batch.status === 'failed')
      throw Object.assign(new Error('History unavailable'), { status: batch?.error?.status });
    return batch.plays;
  }
  return { state, reset, ensure, afterWorkout, recent };
}
