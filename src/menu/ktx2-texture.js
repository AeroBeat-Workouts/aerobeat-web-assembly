// Basis is a PlayCanvas singleton. Covers and themes use the same shipped
// decoder whichever loads first. Callers own timeout, fallback and cache lifetime.
const initialized = new WeakSet();

export function loadKtx2Texture(app, pc, url, callback) {
  if (!initialized.has(pc.basisInitialize)) {
    const glueUrl = new URL('assets/rock/basis/basis.wasm.js', document.baseURI).href;
    pc.basisInitialize({ numWorkers: 1, glueUrl, fallbackUrl: glueUrl,
      wasmUrl: new URL('assets/rock/basis/basis.wasm.wasm', document.baseURI).href,
      rgbPriority: ['etc2', 'dxt', 'etc1'], rgbaPriority: ['astc', 'dxt', 'etc2'] });
    initialized.add(pc.basisInitialize);
  }
  app.loader.load(url, 'texture', callback);
}
