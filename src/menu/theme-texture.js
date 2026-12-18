import { loadKtx2Texture } from './ktx2-texture.js';

// The theme owns the result, not the loader. Never give a later visit a
// cached texture that the previous world has destroyed.
export function loadThemeTexture(app, pc, url, { repeat = false, mips = true } = {}) {
  const key = String(url);
  return new Promise((resolve, reject) => {
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      reject(new Error(`Theme texture timed out: ${key}`));
    }, 15000);
    try {
      loadKtx2Texture(app, pc, key, (error, texture) => {
        clearTimeout(timer);
        app.loader.clearCache(key, 'texture');
        if (expired || error || !texture?._compressed) {
          texture?.destroy();
          reject(error || new Error(`Expected compressed texture: ${key}`));
          return;
        }
        // The existing sky shaders sample encoded colors, like ctx.texture.
        texture.srgb = false;
        texture.mipmaps = mips;
        texture.minFilter = mips ? pc.FILTER_LINEAR_MIPMAP_NEAREST : pc.FILTER_LINEAR;
        texture.magFilter = pc.FILTER_LINEAR;
        texture.addressU = repeat ? pc.ADDRESS_REPEAT : pc.ADDRESS_CLAMP_TO_EDGE;
        texture.addressV = pc.ADDRESS_CLAMP_TO_EDGE;
        resolve(texture);
      });
    } catch (error) {
      clearTimeout(timer);
      reject(error);
    }
  });
}
