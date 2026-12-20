// Large movies can exceed the HTTP cache's per-file limit. Keep complete public
// files, but revalidate before reuse: a playlist URL can outlive its contents.
export async function workoutVideo(url, signal) {
  const source = new URL(url);
  let cache, saved;
  if (source.origin === globalThis.location?.origin && source.pathname.startsWith('/media/') && !source.search) {
    try {
      cache = await globalThis.caches.open('aerobeat-workout-video-v1');
      saved = await cache.match(url);
    } catch { /* Storage unavailable: normal fetch below. */ }
  }
  signal.throwIfAborted();
  const tag = saved?.headers.get('etag');
  const response = await fetch(url, { signal, credentials: 'omit', ...(tag && { headers: { 'If-None-Match': tag } }) });
  if (response.status === 304 && saved) return saved.blob();
  if (response.status !== 200) {
    if (saved && (response.status === 404 || response.status === 410)) {
      try { await cache.delete(url); } catch { /* Never play a removed movie. */ }
    }
    return null;
  }
  const blob = await response.blob();
  signal.throwIfAborted();
  const etag = response.headers.get('etag');
  if (cache && blob.size && etag && /\bpublic\b/i.test(response.headers.get('cache-control') ?? '') && !/no-store|private/i.test(response.headers.get('cache-control'))) {
    try {
      await cache.put(url, new Response(blob, { headers: { etag } }));
      const keys = await cache.keys();
      for (const key of keys.slice(0, -8)) await cache.delete(key);
    } catch { /* Quota pressure must not discard the file already downloaded. */ }
  }
  return blob.size ? blob : null;
}
