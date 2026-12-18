// The menu kit borrows handles; only this graphics device's cache destroys them.
export function menuCovers(menu, imageFor, refresh) {
  const { app, context: { pc } } = menu;
  const device = app.graphicsDevice;
  const supported = device && pc?.basisInitialize && globalThis.Worker && globalThis.WebAssembly &&
    (device.extCompressedTextureASTC || device.extCompressedTextureS3TC || device.extCompressedTextureETC);
  const entries = new Map(), queue = [];
  let active = 0, initialized = false, disposed = false, frame = 0;
  let heroUrl, settle;
  function release(entry) {
    clearTimeout(entry.timer);
    entry.handle?.coverTexture.destroy();
  }
  menu.onDestroy(() => {
    disposed = true;
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    queue.length = 0;
    for (const entry of entries.values()) release(entry);
    entries.clear();
  });
  function pump() {
    while (!disposed && active < 4 && queue.length) {
      const entry = queue.shift();
      if (entries.get(entry.url) === entry) load(entry);
    }
  }
  function load(entry) {
    const { url, size } = entry;
    active++;
    function finish(error, texture) {
      if (!disposed) app.loader.clearCache(url, 'texture');
      if (entry.done || disposed) { texture?.destroy(); return; }
      entry.done = true;
      clearTimeout(entry.timer);
      active--;
      if (entries.get(url) !== entry || error || texture?.width !== size || texture?.height !== size || !texture._compressed) {
        entry.failed = true;
        texture?.destroy();
      } else {
        texture.addressU = texture.addressV = pc.ADDRESS_CLAMP_TO_EDGE;
        entry.handle = { coverTexture: texture, width: size, height: size };
      }
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; refresh(); });
      pump();
    }
    // A missing worker module or malformed header can leave the callback pending.
    entry.timer = setTimeout(() => finish(true), 6000);
    try {
      if (!initialized) {
        // Basis is a PlayCanvas singleton. Use the same shipped decoder and
        // target order as the Aero cliffs, whichever screen initializes first.
        const glueUrl = new URL('assets/rock/basis/basis.wasm.js', document.baseURI).href;
        pc.basisInitialize({ numWorkers: 1, glueUrl, fallbackUrl: glueUrl,
          wasmUrl: new URL('assets/rock/basis/basis.wasm.wasm', document.baseURI).href,
          rgbPriority: ['etc2', 'dxt', 'etc1'], rgbaPriority: ['astc', 'dxt', 'etc2'] });
        initialized = true;
      }
      app.loader.load(url, 'texture', finish);
    } catch { finish(true); }
  }
  function request(url, size) {
    if (entries.has(url)) return entries.get(url);
    const entry = { url, size, handle: null, failed: false, done: false };
    entries.set(url, entry);
    if (size === 512) queue.unshift(entry);
    else queue.push(entry);
    pump();
    return entry;
  }
  return {
    small(original, variants) {
      if (supported && variants?.ktx256) {
        const entry = request(variants.ktx256, 256);
        if (!entry.failed) return entry.handle;
      }
      return variants?.png ? imageFor(variants.png, original) : imageFor(original);
    },
    select(variants) {
      const url = supported && variants?.ktx512;
      if (url === heroUrl) return;
      clearTimeout(settle);
      const previous = heroUrl;
      heroUrl = url;
      // Keep borrowed artwork alive through the outgoing card's fade. Let an
      // outstanding request finish before releasing its slot and loader cache.
      if (previous) setTimeout(() => {
        const old = entries.get(previous);
        if (previous !== heroUrl && old) { entries.delete(previous); if (old.done) release(old); }
      }, 750);
      if (url) settle = setTimeout(() => { if (request(url, 512).handle) refresh(); }, 100);
    },
    hero(variants) {
      if (heroUrl && heroUrl === variants?.ktx512) return entries.get(heroUrl)?.handle;
    }
  };
}
