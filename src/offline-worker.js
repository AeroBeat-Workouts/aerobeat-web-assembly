// @ts-nocheck: runs as a service worker, copied unchanged into the build root.
// Opens the game with no internet. The site always comes first; the stored copy is used only when it
// does not answer. A release is stored as a complete set, checked file by file, before it replaces the old one.
// To take this off players' devices, publish src/offline-worker-remove.js under this file's name.
const BASE = new URL('./', self.location.href), PAGE = new URL('integration.html', BASE).href, LIST = new URL('offline-files.json', BASE).href;
const PREFIX = `aerobeat-game-v1:${BASE.pathname}:`, READY = new URL('offline-ready', BASE).href;
const WAIT_MS = 4000, HASHED = /^assets\/[^/]+-[\w-]{8}\.\w+$/u;
// Added by the publisher after the build, so the list cannot carry their hashes.
const UNCHECKED = ['loader.js'];
let storing = null, stop = null;

self.addEventListener('install', () => { void self.skipWaiting(); });
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  if (event.data?.type === 'pause') stop?.abort();
  if (event.data?.type === 'store') event.waitUntil(storing ??= store(event.data).catch(error => {
    if (error?.name === 'QuotaExceededError' || error?.name === 'ChangedFile') event.source?.postMessage({ type: 'offline-gave-up' });
  }).finally(() => { storing = null; stop = null; }));
});
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url), path = url.pathname.slice(BASE.pathname.length);
  if (request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname) || request.headers.has('range')) return;
  const page = request.mode === 'navigate';
  if (page ? path !== 'integration.html' : /^(?:latest|status|offline-files)\.json$|^offline-worker\.js$/u.test(path)) return;
  event.respondWith(!page && HASHED.test(path) ? storedHashed(url).then(hit => hit ?? fetch(request)) : siteFirst(request, url));
});

/** The complete stored set, newest first. */
async function readySet() {
  let best = null, at = -1;
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX)) continue;
    const cache = await caches.open(name), mark = await cache.match(READY);
    if (!mark) continue;
    const info = await mark.json();
    if (info.at > at) { best = { name, cache, at: info.at, files: info.files }; at = info.at; }
  }
  return best;
}
async function stored(url) {
  try { return await (await readySet())?.cache.match(url.origin + url.pathname); } catch { return undefined; }
}
/** A hashed name never changes its bytes, so any set will do: a page left open across a release still finds its files. */
async function storedHashed(url) {
  try {
    for (const name of await caches.keys()) {
      const hit = name.startsWith(PREFIX) && await (await caches.open(name)).match(url.origin + url.pathname);
      if (hit) return hit;
    }
  } catch { /* Storage unavailable: ask the site. */ }
  return undefined;
}
async function siteFirst(request, url) {
  let timer;
  const site = fetch(request); site.catch(() => {});
  const slow = new Promise(resolve => { timer = setTimeout(resolve, WAIT_MS); });
  try {
    const answer = await Promise.race([site, slow]);
    if (answer && answer.status < 500) return answer;
  } catch { /* No connection. */ } finally { clearTimeout(timer); }
  return await stored(url) ?? site;
}

const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
/** Stores the release now on the site, so a slow connection that opened the stored page still moves on. Stopping is safe: finished files stay for the next try. */
async function store({ build, loaded = [], camera = false }) {
  const { signal } = stop = new AbortController();
  const get = async url => { const r = await fetch(url, { cache: 'no-cache', signal }); if (!r.ok || r.redirected) throw new Error(`${r.status} ${url}`); return r; };
  const text = await (await get(LIST)).text(), list = JSON.parse(text);
  // Publishing is not atomic: the list and the page on the site must be one release.
  const html = await get(PAGE), copy = html.clone();
  if (!(await copy.text()).includes(list.build)) return;
  const name = PREFIX + await digest(new TextEncoder().encode(text)), old = await readySet(), next = await caches.open(name);
  const want = new Set([...list.core, ...(camera ? list.camera : []), ...loaded]);
  // Keep what this player used before, when it is the same file: that costs no download.
  for (const [path, hash] of Object.entries(old?.files ?? {})) if (list.files[path] === hash) want.add(path);
  const files = {};
  try {
    for (const path of want) {
      const hash = list.files[path], url = new URL(path, BASE).href;
      if (!hash) continue;
      if (!await next.match(url)) {
        const same = old?.files[path] === hash && await old.cache.match(url);
        if (same) await next.put(url, same);
        else {
          const file = await get(url), bytes = await file.clone().arrayBuffer();
          if (await digest(bytes) !== hash) throw Object.assign(new Error(path), { name: 'ChangedFile' });
          await next.put(url, file);
        }
      }
      files[path] = hash;
      if (signal.aborted) return;
    }
    for (const path of UNCHECKED) {
      const file = await fetch(new URL(path, BASE).href, { cache: 'no-cache', signal });
      if (file.status === 403 || file.status === 404) continue; // The site answers 403 for a missing file.
      if (!file.ok || file.redirected) throw new Error(`${file.status} ${path}`);
      await next.put(new URL(path, BASE).href, file);
    }
    await next.put(PAGE, html);
    if (signal.aborted) return;
    // Later than the old set even when the device clock went back.
    await next.put(READY, new Response(JSON.stringify({ at: Math.max(Date.now(), (old?.at ?? 0) + 1), files })));
  } catch (error) {
    // A full device keeps its old set rather than two half ones.
    if (error?.name === 'QuotaExceededError' && old?.name !== name) await caches.delete(name);
    throw error;
  }
  // A page still running the old release keeps its files until the next open.
  if (list.build === build) for (const other of await caches.keys()) if (other.startsWith(PREFIX) && other !== name) await caches.delete(other);
}
