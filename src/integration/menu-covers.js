import { fetchKtx2 } from '../menu/ktx2-texture.js';

// Covers stay on the GPU across screens and visits until the cache passes this size.
// 24 MiB holds about 280 small covers with alpha (87 KiB each) or 560 without (43 KiB),
// several times what Home, Search and Library show together, at about 1/8 of menu texture memory.
export const COVER_CACHE_BYTES = 24 * 1024 * 1024;
// Strict per-frame budget for new covers (one cover always goes). The count matters as
// much as the bytes: each published cover also makes the kit repaint its tile's text canvas.
const UPLOAD_BYTES_PER_FRAME = 384 * 1024;
const UPLOADS_PER_FRAME = 2;
const MAX_DOWNLOADS = 6;
// The outgoing screen keeps drawing its covers while it fades.
const FADE_MS = 750;

// The menu kit borrows handles; only this graphics device's cache destroys them.
export function menuCovers(menu, imageFor, refresh, { capBytes = COVER_CACHE_BYTES } = {}) {
  const { app, context: { pc } } = menu;
  const device = app.graphicsDevice;
  const supported = device && pc?.basisInitialize && globalThis.Worker && globalThis.WebAssembly &&
    (device.extCompressedTextureASTC || device.extCompressedTextureS3TC || device.extCompressedTextureETC);
  // Map order is recency: the first entry is the least recently used.
  const entries = new Map(), queue = [], uploads = [];
  const counts = { downloads: 0, hits: 0, evictions: 0, maxFrameUploadBytes: 0 };
  let active = 0, bytes = 0, disposed = false, changed = false, frame, fade;
  let heroUrl, settle, route = 0, shown = 0, heroRoute;
  // Window frames can pause in immersive XR. Batch on the game's own clock.
  function schedule() { frame ??= app.once('update', tick); }
  function tick() {
    frame = null;
    let sent = 0, published = 0;
    while (uploads.length && published < UPLOADS_PER_FRAME) {
      const { entry, cover } = uploads[0];
      if (sent && sent + cover.bytes > UPLOAD_BYTES_PER_FRAME) break;
      uploads.shift();
      // Creating the texture uploads it, so it is complete before any tile can sample it.
      let texture;
      try { texture = cover.create(); } catch { /* Fall back to the image below. */ }
      changed = true;
      if (texture?.width !== entry.size || texture.height !== entry.size || !texture._compressed) {
        entry.failed = true;
        texture?.destroy();
      } else {
        const size = texture.gpuSize ?? cover.bytes;
        sent += cover.bytes;
        published++;
        bytes += size;
        entry.bytes = size;
        entry.handle = { coverTexture: texture, width: entry.size, height: entry.size };
      }
      entry.resolve?.();
    }
    counts.maxFrameUploadBytes = Math.max(counts.maxFrameUploadBytes, sent);
    if (uploads.length) schedule();
    pump();
    evict();
    if (changed) { changed = false; refresh(); }
  }
  // Never touch what the shown page (or the one being built) has asked for.
  const inUse = entry => entry.held || entry.route >= shown || entry.workoutRoute >= shown || entry.url === heroUrl;
  function evict() {
    if (fade) return;
    for (const entry of entries.values()) {
      if (bytes <= capBytes) return;
      if (!entry.handle || inUse(entry)) continue;
      entries.delete(entry.url);
      bytes -= entry.bytes;
      counts.evictions++;
      entry.handle.coverTexture.destroy();
    }
  }
  // The outgoing page is gone: skip its unstarted downloads, let its failures retry later, apply the cap.
  function sweep() {
    fade = null;
    for (const entry of entries.values()) {
      if (inUse(entry) || entry.loading || entry.handle || (entry.done && !entry.failed)) continue;
      entries.delete(entry.url);
      entry.resolve?.();
    }
    evict();
  }
  menu.onDestroy(() => {
    disposed = true;
    frame?.off();
    clearTimeout(settle);
    clearTimeout(fade);
    queue.length = 0;
    uploads.length = 0;
    for (const entry of entries.values()) {
      clearTimeout(entry.timer);
      entry.resolve?.();
      entry.handle?.coverTexture.destroy();
    }
    entries.clear();
    bytes = 0;
  });
  function pump() {
    while (!disposed && active < MAX_DOWNLOADS && queue.length) {
      const entry = queue.shift();
      if (entries.get(entry.url) === entry) load(entry);
    }
  }
  function load(entry) {
    const { url, size } = entry;
    active++;
    counts.downloads++;
    entry.loading = true;
    function finish(error, cover, timedOut = false) {
      if (!timedOut) entry.loading = false;
      if (entry.done || disposed) return;
      entry.done = true;
      clearTimeout(entry.timer);
      active--;
      if (entries.get(url) !== entry || error || !cover) {
        entry.failed = true;
        entry.resolve?.();
        changed = true;
      } else uploads.push({ entry, cover });
      schedule();
    }
    // A missing worker module or malformed header can leave the callback pending.
    entry.timer = setTimeout(() => finish(true, null, true), 6000);
    try {
      fetchKtx2(app, pc, url, (error, cover) => finish(error, cover));
    } catch { finish(true); }
  }
  function claim(entry) {
    if (entry.route !== route) {
      entry.route = route;
      if (entry.handle) counts.hits++;
    }
    entries.delete(entry.url);
    entries.set(entry.url, entry);
    return entry;
  }
  function request(url, size) {
    if (entries.has(url)) return claim(entries.get(url));
    const entry = { url, size, route, handle: null, failed: false, done: false, bytes: 0 };
    entries.set(url, entry);
    if (size === 512) queue.unshift(entry);
    else queue.push(entry);
    pump();
    return entry;
  }
  return {
    /** Pin what the shown page asked for while a hidden screen keeps drawing it; `false` releases. */
    hold(on) { for (const entry of entries.values()) entry.held = Boolean(on) && (entry.held || entry.route >= shown); },
    // Build the next view first: a failed host.show keeps the previous page.
    beginRoute() {
      const next = ++route;
      return () => {
        if (route !== next) return;
        if (heroRoute !== route) this.select(null);
        shown = next;
        clearTimeout(fade);
        fade = setTimeout(sweep, FADE_MS);
      };
    },
    // Pin both artwork sizes across song changes; the next menu route may evict them.
    prepareWorkout(maps) {
      const pending = [];
      for (const { cover, coverVariants: variants } of maps) {
        if (!supported || !variants?.ktx256) {
          this.small(cover, variants);
          continue;
        }
        for (const size of [256, 512]) {
          const url = variants[`ktx${size}`];
          if (!url) continue;
          const entry = request(url, size);
          entry.workoutRoute = route;
          if (!entry.handle && !entry.failed) pending.push(entry.ready ??= new Promise(resolve => { entry.resolve = resolve; }));
        }
      }
      return Promise.all(pending);
    },
    small(original, variants) {
      if (supported && variants?.ktx256) {
        const entry = request(variants.ktx256, 256);
        if (!entry.failed) return entry.handle;
      }
      return variants?.png ? imageFor(variants.png, original) : imageFor(original);
    },
    select(variants) {
      const url = supported && variants?.ktx512;
      heroRoute = route;
      if (url === heroUrl) {
        if (entries.has(url)) claim(entries.get(url));
        return;
      }
      clearTimeout(settle);
      heroUrl = url;
      if (entries.has(url)) claim(entries.get(url));
      if (url) settle = setTimeout(() => { if (request(url, 512).handle) refresh(); }, 100);
    },
    hero(variants) {
      if (heroUrl && heroUrl === variants?.ktx512) {
        heroRoute = route;
        return entries.get(heroUrl)?.handle;
      }
    },
    stats: () => ({ ...counts, bytes, capBytes, covers: entries.size }),
  };
}
