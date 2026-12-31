// @ts-check
// Per-frame saving while a headset is presenting: skip repeat uploads of the same eye data. No pixel changes.

/** Floats per eye that updateViewTransforms can change: view matrix, projection matrix, position. */
const EYE_VALUES = 35;

/** @param {Float32Array} out @param {any[]} views @returns {boolean} whether any eye value changed */
function eyesChanged(out, views) {
  let changed = false, at = 0;
  for (const view of views) {
    const eye = view.viewOffMat.data, lens = view.projMat.data, spot = view.positionData;
    for (let i = 0; i < 16; i++, at++) if (out[at] !== eye[i]) { out[at] = eye[i]; changed = true; }
    for (let i = 0; i < 16; i++, at++) if (out[at] !== lens[i]) { out[at] = lens[i]; changed = true; }
    for (let i = 0; i < 3; i++, at++) if (out[at] !== spot[i]) { out[at] = spot[i]; changed = true; }
  }
  return changed;
}

/**
 * PlayCanvas uploads both eyes' view block again for every layer that draws. Within one frame the block is the same
 * unless the eyes, exposure, viewport, sky settings or light clusters changed, and the engine keeps every uploaded
 * block until the frame ends, so the next layer can use the last one.
 * @param {any} renderer PlayCanvas forward renderer @returns {() => void} restore
 */
export function reuseEyeUploads(renderer) {
  const original = renderer?.setupViewUniformBuffers, hadOwn = Boolean(original) && Object.hasOwn(renderer, "setupViewUniformBuffers");
  if (typeof original !== "function" || !renderer.device?.scope) return () => {};
  // Every set of light clusters owns its own texture, so the bound texture says which set this layer uses.
  const clusters = renderer.device.scope.resolve("clusterWorldTexture"), eyes = new Float32Array(EYE_VALUES * 2), viewport = [NaN, NaN];
  /** @type {any} */ let last = null;
  let frame = -1, exposure = NaN, sky = NaN, turn = /** @type {any} */ (null), lights = /** @type {unknown} */ (null), active = true;
  const wrapper = function (/** @type {any} */ format, /** @type {any[]|null} */ views) {
    if (!active) return original.call(this, format, views);
    if (views?.length !== 2) { last = null; return original.call(this, format, views); }
    const now = this.device.renderVersion, size = this.viewportSize, light = this.exposureId.value, glow = this.skyboxIntensityId.value,
      spin = this.cubeMapRotationMatrixId.value, cells = clusters.value;
    const same = last === format && frame === now && exposure === light && sky === glow && turn === spin && lights === cells &&
      viewport[0] === size[0] && viewport[1] === size[1];
    // Always read the eyes: this also stores them for the next layer.
    if (!eyesChanged(eyes, views) && same) return undefined;
    last = format; frame = now; exposure = light; sky = glow; turn = spin; lights = cells; viewport[0] = size[0]; viewport[1] = size[1];
    return original.call(this, format, views);
  };
  renderer.setupViewUniformBuffers = wrapper;
  return () => {
    active = false;
    if (renderer.setupViewUniformBuffers !== wrapper) return;
    if (hadOwn) renderer.setupViewUniformBuffers = original; else delete renderer.setupViewUniformBuffers;
  };
}
