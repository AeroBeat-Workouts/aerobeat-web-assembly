// Bookmarks live on the athlete's account (aerobeat-web-ui-8ok2), so every signed-in device shows the
// same list. localStorage stays a per-athlete cache: Library and Preview read it at once and offline.
// The server API: GET /v1/me/bookmarks, PUT|DELETE /v1/me/bookmarks/<id>, POST /v1/me/bookmarks/merge.
import { answerWithin } from './request-limit.js';

export const BOOKMARK_PREFIX = 'aerobeat.bookmark.v1:';
export const bookmarkStorageKey = (owner, id) => `${BOOKMARK_PREFIX}${JSON.stringify([owner, id])}`;
/** Set once this browser's bookmarks for the athlete were uploaded (merged) to the account. */
export const bookmarkSyncedKey = owner => `aerobeat.bookmark.synced.v1:${owner}`;

/** @returns {{owner: string, id: string}|null} */
export function parseBookmarkKey(key) {
  if (typeof key !== 'string' || !key.startsWith(BOOKMARK_PREFIX)) return null;
  try {
    const [owner, id] = JSON.parse(key.slice(BOOKMARK_PREFIX.length));
    return typeof owner === 'string' && owner && typeof id === 'string' && id ? { owner, id } : null;
  } catch { return null; }
}

const songId = id => /^beatsaver:[0-9a-f]+$/.test(id);
function songFacts(value) {
  try { const song = JSON.parse(value); return song && typeof song === 'object' && !Array.isArray(song) ? song : null; } catch { return null; }
}

/** This athlete's cached bookmarks: [{key, id, value}]. */
export function localBookmarks(storage, owner) {
  const rows = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i), parsed = parseBookmarkKey(key);
    if (parsed?.owner !== owner) continue;
    const value = storage.getItem(key);
    if (value) rows.push({ key, id: parsed.id, value });
  }
  return rows;
}

/** The cached value for a server row: '1' for a playlist, song display facts as JSON for a song. */
function cachedValue(row, local) {
  if (row.kind !== 'song') return '1';
  const song = { provider: 'beatsaver', mapId: row.id.slice('beatsaver:'.length), ...(row.song && typeof row.song === 'object' && row.song) };
  // The account keeps no preview version; this device's read of it still plays the preview in Library.
  const kept = songFacts(local)?.previewVersionHash;
  if (!song.versionHash && typeof kept === 'string') song.previewVersionHash = kept;
  return JSON.stringify(song);
}
/** The account's rows this client understands; anything newer is skipped, not fatal. */
const knownRows = body => Array.isArray(body?.items) ? body.items.filter(row => typeof row?.id === 'string' && row.id &&
  (row.kind === 'playlist' || (row.kind === 'song' && songId(row.id)))) : null;
/** Not deployed yet: the API answers 404, or 400 "no route for …". */
const routeMissing = error => error?.status === 404 || (error?.status === 400 && /\bno (?:\w+ )?route\b/i.test(error.message ?? ''));

/**
 * @param {{request: (path: string, options?: {method?: string, body?: unknown}) => Promise<{status: number, body: any}>,
 *   storage: () => Storage|null, owner: () => string|null|undefined, log?: (...args: any[]) => void, uploadWaitMs?: number}} deps
 * request: the signed API call (throws on a failed status other than 404, like auth.api.request).
 * owner: the signed-in athlete now; a toggle is only sent with its own athlete's sign-in.
 */
export function createBookmarkSync({ request, storage, owner: signedIn, log = (...args) => console.warn(...args), uploadWaitMs = 60000 }) {
  const synced = new Set(), running = new Map(), edits = new Map(), sending = new Map();
  /** Per athlete: the upload request itself. Merge only adds, so a removal must reach the server after it. */
  const uploads = new Map();
  /** Athletes whose upload was tried since they signed in: a failed one waits for the next sign-in or page load. */
  const tried = new Set();
  /** Athletes whose failed upload was already retried once on reconnect this sign-in (z9cy). */
  const retried = new Set();
  /** Athletes whose upload really failed (ewf6): only these are retried on reconnect, never one in flight or done. */
  const failed = new Set();
  /** Per key: the newest write in flight, and the value the account last had before it. */
  const writes = new Map(), confirmed = new Map();
  const edited = owner => edits.get(owner) ?? 0;
  const count = (map, owner, by) => { const n = (map.get(owner) ?? 0) + by; if (n) map.set(owner, n); else map.delete(owner); };

  /** Replace this athlete's cache with the server list. Other athletes' keys are untouched. */
  function replace(store, owner, rows) {
    const keep = new Set();
    for (const row of rows) {
      const key = bookmarkStorageKey(owner, row.id), value = cachedValue(row, store.getItem(key));
      keep.add(key);
      if (store.getItem(key) !== value) store.setItem(key, value);
    }
    for (const { key } of localBookmarks(store, owner)) if (!keep.has(key)) store.removeItem(key);
  }

  async function run(owner) {
    const store = storage();
    if (!store) return false;
    const before = edited(owner);
    let rows;
    try {
      if (store.getItem(bookmarkSyncedKey(owner))) {
        const { status, body } = await answerWithin(request('/v1/me/bookmarks'));
        rows = status === 200 ? knownRows(body) : null;
      } else {
        // Once per athlete per browser: upload this device's bookmarks. Merge only adds.
        // Account rechecks call load again; a failed upload is not repeated until the next sign-in (1qjn).
        if (tried.has(owner)) return false;
        tried.add(owner);
        const items = localBookmarks(store, owner).map(({ id, value }) => {
          const song = songId(id) ? songFacts(value) : null;
          return song ? { id, song } : { id };
        });
        const upload = Promise.resolve().then(() => request('/v1/me/bookmarks/merge', { method: 'POST', body: { items } }));
        // Toggles wait for the request to settle (or for a long limit), even when this load gives up sooner.
        // A late 200 still uploaded everything: mark it done, so the next load only reads the list.
        const settled = answerWithin(upload, uploadWaitMs).then(({ status, body }) => {
          if (status === 200 && knownRows(body)) try { store.setItem(bookmarkSyncedKey(owner), '1'); } catch { /* Uploaded again next load. */ }
          else failed.add(owner);
        }, () => { failed.add(owner); });
        uploads.set(owner, settled);
        void settled.then(() => { if (uploads.get(owner) === settled) uploads.delete(owner); });
        const { status, body } = await answerWithin(upload);
        rows = status === 200 ? knownRows(body) : null;
        if (rows) store.setItem(bookmarkSyncedKey(owner), '1');
      }
    } catch (error) {
      // Not deployed, offline, a server error or the 500-bookmark cap: keep this device's bookmarks.
      if (!routeMissing(error) && error?.status === 400) log('aerobeat bookmarks not uploaded:', error.message);
      return false;
    }
    if (!rows) return false;
    // A toggle made meanwhile is newer than this list: keep the cache and read again on the next load.
    if (edited(owner) !== before || sending.has(owner)) return false;
    replace(store, owner, rows);
    synced.add(owner);
    return true;
  }

  return {
    /** Sign-in or the first menu load for this athlete on this page. Resolves true when the cache changed to the server list. */
    load(owner) {
      if (!owner || synced.has(owner)) return Promise.resolve(false);
      if (!running.has(owner)) running.set(owner, run(owner).catch(() => false).finally(() => running.delete(owner)));
      return running.get(owner);
    },
    /** Signed out: the next sign-in tries a failed upload again. */
    signedOut() { tried.clear(); retried.clear(); failed.clear(); },
    /** The connection came back: a failed upload may be tried once more this sign-in (z9cy). */
    online() { for (const owner of failed) if (!retried.has(owner)) { failed.delete(owner); tried.delete(owner); retried.add(owner); } },
    /**
     * A Preview toggle: write the cache now (throws when storage fails), then PUT or DELETE.
     * Resolves false after reverting the cache when the server refused or could not be reached; an
     * older toggle a newer one replaced resolves true, so only the newest can report a failure.
     * @param {string} key bookmark storage key @param {boolean} saved @param {string} value cached value when saved
     */
    toggle(key, saved, value) {
      const parsed = parseBookmarkKey(key), store = storage();
      if (!parsed || !store) throw new Error('bookmark unavailable');
      if (!writes.has(key)) confirmed.set(key, store.getItem(key));
      if (saved) store.setItem(key, value); else store.removeItem(key);
      count(edits, parsed.owner, 1); count(sending, parsed.owner, 1);
      const written = saved ? value : null;
      const path = `/v1/me/bookmarks/${encodeURIComponent(parsed.id)}`;
      const song = saved && songId(parsed.id) ? songFacts(value) : null;
      const send = async () => {
        if (signedIn() !== parsed.owner) return false; // Signed out meanwhile: never write to another account.
        try {
          const { status } = await request(path, saved ? { method: 'PUT', ...(song && { body: { song } }) } : { method: 'DELETE' });
          // Not deployed: the bookmark stays on this device, as before accounts kept them.
          return status === 200 || status === 404;
        } catch (error) { return routeMissing(error); }
      };
      // One key's writes go in order, each after a running upload.
      const result = (writes.get(key) ?? Promise.resolve()).then(() => uploads.get(parsed.owner)).then(send).then(ok => {
        count(sending, parsed.owner, -1);
        if (ok) confirmed.set(key, written);
        if (writes.get(key) !== result) return true; // A newer toggle decides what stays.
        writes.delete(key);
        const kept = confirmed.get(key);
        confirmed.delete(key);
        try {
          if (!ok && store.getItem(key) === written) {
            if (kept == null) store.removeItem(key); else store.setItem(key, kept);
          }
        } catch { /* Storage unavailable: the next load reads the account list. */ }
        return ok;
      });
      writes.set(key, result);
      return result;
    },
  };
}
