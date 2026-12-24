import { loadKtx2Texture } from '../menu/ktx2-texture.js';

// The menu kit borrows handles; only this graphics device's cache destroys them.
export function menuCovers(menu, imageFor, refresh) {
  const { app, context: { pc } } = menu;
  const device = app.graphicsDevice;
  const supported = device && pc?.basisInitialize && globalThis.Worker && globalThis.WebAssembly &&
    (device.extCompressedTextureASTC || device.extCompressedTextureS3TC || device.extCompressedTextureETC);
  const entries = new Map(), queue = [];
  let active = 0, disposed = false, frame;
  function redraw() {
    frame = null;
    pump(); // Start at most two per frame, so at most two cover uploads land in one.
    refresh();
  }
  let heroUrl, settle, route = 0, heroRoute;
  function release(entry) {
    clearTimeout(entry.timer);
    clearTimeout(entry.fade);
    entry.resolve?.();
    entry.handle?.coverTexture.destroy();
  }
  function retain(entry) {
    if (entry.fade) clearTimeout(entry.fade);
    entry.fade = null;
    entry.unused = false;
    entry.route = route;
    return entry;
  }
  function retire(entry) {
    if (!entry || entry.fade || entry.unused || entry.workoutRoute === route) return;
    entry.fade = setTimeout(() => {
      entry.unused = true;
      // PlayCanvas coalesces callbacks onto the same texture. Keep the URL
      // reserved until its real callback, even if our fallback timed out.
      if (!entry.loading) {
        entries.delete(entry.url);
        release(entry);
      }
    }, 750);
  }
  menu.onDestroy(() => {
    disposed = true;
    frame?.off();
    clearTimeout(settle);
    queue.length = 0;
    for (const entry of entries.values()) release(entry);
    entries.clear();
  });
  function pump() {
    while (!disposed && active < 2 && queue.length) {
      const entry = queue.shift();
      if (entries.get(entry.url) === entry) load(entry);
    }
  }
  function load(entry) {
    const { url, size } = entry;
    active++;
    entry.loading = true;
    function finish(error, texture, timedOut = false) {
      if (!timedOut) {
        entry.loading = false;
        if (!disposed) app.loader.clearCache(url, 'texture');
        if (entry.unused) entries.delete(url);
      }
      if (entry.done || disposed) { texture?.destroy(); return; }
      entry.done = true;
      entry.resolve?.();
      clearTimeout(entry.timer);
      active--;
      if (entries.get(url) !== entry || error || texture?.width !== size || texture?.height !== size || !texture._compressed) {
        entry.failed = true;
        texture?.destroy();
      } else {
        texture.addressU = texture.addressV = pc.ADDRESS_CLAMP_TO_EDGE;
        entry.handle = { coverTexture: texture, width: size, height: size };
      }
      // Window frames can pause in immersive XR. Batch on the game's own clock.
      frame ??= app.once('update', redraw);
    }
    // A missing worker module or malformed header can leave the callback pending.
    entry.timer = setTimeout(() => finish(true, null, true), 6000);
    try {
      loadKtx2Texture(app, pc, url, (error, texture) => finish(error, texture));
    } catch { finish(true); }
  }
  function request(url, size) {
    if (entries.has(url)) return retain(entries.get(url));
    const entry = { url, size, route, handle: null, failed: false, done: false };
    entries.set(url, entry);
    if (size === 512) queue.unshift(entry);
    else queue.push(entry);
    pump();
    return entry;
  }
  return {
    // Build the next view first: a failed host.show keeps the previous page.
    beginRoute({ keepHomeTiles = false } = {}) {
      const next = ++route;
      return () => {
        if (route !== next) return;
        if (heroRoute !== route) this.select(null);
        for (const entry of entries.values()) {
          // Returning from Preview should not queue the roulette behind song artwork.
          if (keepHomeTiles && entry.size === 256 && entry.route === next - 1) continue;
          if (entry.route !== route && (entry.size === 256 || entry.workoutRoute != null)) retire(entry);
        }
      };
    },
    // Pin both artwork sizes across song changes, then retire on the next menu route.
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
          if (!entry.done) pending.push(entry.ready ??= new Promise(resolve => { entry.resolve = resolve; }));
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
        if (entries.has(url)) retain(entries.get(url));
        return;
      }
      clearTimeout(settle);
      retire(entries.get(heroUrl));
      heroUrl = url;
      if (entries.has(url)) retain(entries.get(url));
      if (url) settle = setTimeout(() => { if (request(url, 512).handle) refresh(); }, 100);
    },
    hero(variants) {
      if (heroUrl && heroUrl === variants?.ktx512) {
        heroRoute = route;
        return entries.get(heroUrl)?.handle;
      }
    }
  };
}
