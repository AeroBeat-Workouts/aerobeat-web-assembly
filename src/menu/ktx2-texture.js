// Basis is a PlayCanvas singleton. Covers and themes use the same shipped
// decoder whichever loads first. Callers own timeout, fallback and cache lifetime.
const initialized = new WeakSet();

function initialize(pc) {
  if (!initialized.has(pc.basisInitialize)) {
    const glueUrl = new URL('assets/rock/basis/basis.wasm.js', document.baseURI).href;
    pc.basisInitialize({ numWorkers: 1, glueUrl, fallbackUrl: glueUrl,
      wasmUrl: new URL('assets/rock/basis/basis.wasm.wasm', document.baseURI).href,
      rgbPriority: ['etc2', 'dxt', 'etc1'], rgbaPriority: ['astc', 'dxt', 'etc2'] });
    initialized.add(pc.basisInitialize);
  }
}

export function loadKtx2Texture(app, pc, url, callback) {
  initialize(pc);
  app.loader.load(url, 'texture', callback);
}

// PlayCanvas uploads a texture to the GPU as soon as it creates it. Fetch and
// transcode only, so the caller chooses the frame that pays for the upload.
export function fetchKtx2(app, pc, url, callback) {
  initialize(pc);
  const handler = app.loader.getHandler('texture');
  handler.load({ load: url, original: url }, (error, data) =>
    callback(error, data && { bytes: data.levels.reduce((sum, level) => sum + level.byteLength, 0),
      create: () => handler.open(url, data) }));
}
