// @ts-check
// Two per-frame savings while a headset is presenting. Neither changes a pixel: one skips repeat uploads of the
// same eye data, the other tells the GPU which antialiasing buffers nobody reads again.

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

/**
 * PlayCanvas draws the headset picture into its own 4x antialiased buffers and copies the result to the headset. It never
 * tells the GPU that the 4x buffers are finished with, so the GPU may write all of them out to memory every frame. Say so:
 * depth and stencil just before the copy, colour just after it. Only for a pass that cleared all three itself (the next
 * frame does the same) and that no later pass in the frame continues.
 * @param {any} device PlayCanvas WebGL device @returns {() => void} restore
 */
export function discardHeadsetBuffers(device) {
  const original = device.endRenderPass, hadOwn = Object.hasOwn(device, "endRenderPass");
  if (typeof original !== "function" || typeof device.gl?.invalidateFramebuffer !== "function") return () => {};
  let active = true;
  const wrapper = function (/** @type {any} */ pass) {
    const color = pass.colorOps, depth = pass.depthStencilOps, target = this.renderTarget;
    if (!active || !this.defaultFramebuffer || !target || target !== this.backBuffer || !(pass.samples > 1) || !target.autoResolve ||
      !color?.resolve || color.store || !color.clear || !depth.clearDepth || !depth.clearStencil || depth.storeDepth || depth.storeStencil || depth.resolveDepth)
      return original.call(this, pass);
    const gl = this.gl;
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT, gl.STENCIL_ATTACHMENT]);
    const result = original.call(this, pass);
    // The engine binds the 4x buffers again after its copy.
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]);
    return result;
  };
  device.endRenderPass = wrapper;
  return () => {
    active = false;
    if (device.endRenderPass !== wrapper) return;
    if (hadOwn) device.endRenderPass = original; else delete device.endRenderPass;
  };
}
