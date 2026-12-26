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
  app.loader.getHandler('texture').load({ load: url, original: url }, (error, data) =>
    callback(error, data && { bytes: data.levels.reduce((sum, level) => sum + level.byteLength, 0),
      // Not the handler's open(): its KTX2 parser uploads the new texture a
      // second time (the constructor already uploads any texture with levels).
      create: () => new pc.Texture(app.graphicsDevice, { name: url, width: data.width, height: data.height,
        format: data.format, levels: data.levels, mipmaps: data.levels.length > 1,
        addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE }) }));
}
