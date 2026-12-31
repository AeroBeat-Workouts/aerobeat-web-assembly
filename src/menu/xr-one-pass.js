// @ts-check
// Draws both eyes in one pass in VR (aerobeat-web-assembly-cg4q6). No intended change to the picture.
//
// PlayCanvas 2.21 on WebGL draws every object twice, once per eye, into a multisampled buffer, then copies that buffer to
// the headset. Quest Browser's OCULUS_multiview draws an object once for both eyes, straight into the headset's own
// two-layer texture, with the same 4x edge smoothing. This module switches the engine to that, without shader edits:
//   - the engine's per-eye values (camera matrices, eye position) become two-entry arrays in the same uniform block;
//   - each shader gets a second version in which those names read the current eye's entry;
//   - the VR session presents a two-layer projection layer instead of one side-by-side framebuffer.
// AR, the flat screen, and browsers without the extension keep the engine's own path. `?xronepass=0` turns it off.

/** Changes the engine's shader lookup key, so an object keeps its normal and one-pass shader side by side. */
const SALT = 0x5a17e9e5;
const VIEW_GROUP = 0; // PlayCanvas BINDGROUP_VIEW

/** Engine per-eye values: floats per eye in the block, and where an XrView keeps them. @type {Record<string, {size: number, read: (view: any, out: Float32Array, at: number) => void}>} */
const EYE = {
  matrix_view: { size: 16, read: (v, out, at) => out.set(v.viewOffMat.data, at) },
  matrix_viewInverse: { size: 16, read: (v, out, at) => out.set(v.viewInvOffMat.data, at) },
  matrix_projection: { size: 16, read: (v, out, at) => out.set(v.projMat.data, at) },
  matrix_viewProjection: { size: 16, read: (v, out, at) => out.set(v.projViewOffMat.data, at) },
  // std140 pads every mat3 column to four floats.
  matrix_view3: { size: 12, read: (v, out, at) => { const m = v.viewMat3.data; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[at + c * 4 + r] = m[c * 3 + r]; } },
  view_position: { size: 4, read: (v, out, at) => { const p = v.positionData; out[at] = p[0]; out[at + 1] = p[1]; out[at + 2] = p[2]; } },
};
const PAIR = 'aeroEyes_';
/** What each engine name means in a one-pass shader. In XR the engine's skybox projection is the eye's projection. */
const ALIASES = [...Object.keys(EYE).map((name) => [name, `${PAIR}${name}[gl_ViewID_OVR]`]),
  ['matrix_projectionSkybox', `${PAIR}matrix_projection[gl_ViewID_OVR]`], ['view_index', 'gl_ViewID_OVR']];
const ALIASED = new Set(ALIASES.map(([name]) => name));

/**
 * The one-pass version of a preprocessed GLSL source. Extension lines must stay ahead of all other code.
 * @param {string} source @param {boolean} vertex @returns {string}
 */
export function onePassSource(source, vertex) {
  const lines = source.split('\n');
  let at = 0;
  lines.forEach((line, i) => { if (/^\s*#\s*(version|extension)\b/.test(line)) at = i + 1; });
  lines.splice(at, 0, '#extension GL_OVR_multiview2 : require', ...(vertex ? ['layout(num_views = 2) in;'] : []),
    ...ALIASES.map(([name, meaning]) => `#define ${name} ${meaning}`));
  return lines.join('\n');
}

/**
 * Quest Browser lists gl_ViewID_OVR among a program's inputs. PlayCanvas does not know that built-in, marks the shader
 * failed and never draws with it again. Name it only while the engine checks the linked program: naming it earlier would
 * make the engine bind a location to a built-in.
 * @param {any} impl @returns {any}
 */
export function allowEyeInput(impl) {
  const finalize = impl?.finalize;
  if (!finalize) return impl;
  impl.finalize = function (/** @type {any} */ device, /** @type {any} */ shader) {
    const inputs = shader.definition.attributes;
    inputs.gl_ViewID_OVR = 'EYE';
    try { return finalize.call(this, device, shader); } finally {
      delete inputs.gl_ViewID_OVR;
      for (const [at, name] of shader.attributes ?? []) if (name === 'gl_ViewID_OVR') shader.attributes.delete(at);
    }
  };
  return impl;
}

/** @param {string} [search] @returns {{off: boolean, foveation: boolean}} */
export function readOnePassFlags(search = globalThis.location?.search ?? '') {
  const q = new URLSearchParams(search);
  return { off: q.get('xronepass') === '0', foveation: q.has('xrfov') };
}

/**
 * @param {{pc: typeof import("playcanvas"), app: import("playcanvas").AppBase, flags?: ReturnType<typeof readOnePassFlags>}} options
 * @returns {{readonly enabled: boolean, readonly active: boolean, setEntering: (on: boolean) => void, destroy: () => void}}
 */
export function installOnePassVr({ pc, app, flags = readOnePassFlags() }) {
  const device = /** @type {any} */ (app.graphicsDevice), renderer = /** @type {any} */ (app).renderer, xr = /** @type {any} */ (app.xr), gl = device?.gl;
  const idle = { enabled: false, active: false, setEntering() {}, destroy() {} };
  if (flags.off || !device?.isWebGL2 || !renderer?.renderForwardPrepareMaterials || typeof globalThis.XRWebGLBinding !== 'function') return idle;
  const multiview = gl.getExtension('OCULUS_multiview');
  // The shader directive is named after OVR_multiview2, so ask for that as well.
  if (!multiview?.framebufferTextureMultisampleMultiviewOVR || !gl.getExtension('OVR_multiview2')) return idle;

  let enabled = true, active = false, entering = false, samples = device.samples;
  /** @type {WebGLFramebuffer | null} */ let frameBuffer = null;
  /** @type {{fb: WebGLFramebuffer, color: WebGLTexture, depth: WebGLTexture} | null} */ let warm = null;
  const attach = (/** @type {WebGLTexture} */ color, /** @type {WebGLTexture} */ depth) => {
    multiview.framebufferTextureMultisampleMultiviewOVR(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, color, 0, samples, 0, 2);
    multiview.framebufferTextureMultisampleMultiviewOVR(gl.DRAW_FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, depth, 0, samples, 0, 2);
  };
  // Raw bind plus the engine's note of it: the engine's own resolve binds behind that note.
  const bind = (/** @type {WebGLFramebuffer | null} */ fb) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); device.activeFramebuffer = fb; };
  const complete = () => gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;

  // Uniform block with both eyes, made from whichever block the engine is using (it varies with clustered lights).
  /** @type {Map<any, any>} */ const pairs = new Map();
  const pairFormats = new Set();
  /** @type {Record<string, Float32Array>} */ const eyeData = {};
  const pairOf = (/** @type {any} */ format) => {
    let pair = pairs.get(format);
    if (pair) return pair;
    const uniforms = [];
    for (const u of format.uniforms) {
      const eye = EYE[u.shortName];
      if (!eye) { if (!ALIASED.has(u.shortName)) uniforms.push(new /** @type {any} */ (pc).UniformFormat(u.shortName, u.type, u.count)); continue; }
      const both = new /** @type {any} */ (pc).UniformFormat(PAIR + u.shortName, u.type, 2);
      both.updateType = -1; // No engine converter: the values below are already laid out for the block.
      uniforms.push(both);
      device.scope.resolve(both.name).setValue(eyeData[u.shortName] ??= new Float32Array(eye.size * 2));
    }
    pair = new /** @type {any} */ (pc).UniformBufferFormat(device, uniforms);
    // The shader builder drops a shader's own declaration of every name the block provides.
    for (const name of ALIASED) if (format.get(name)) pair.map.set(name, uniforms[0]);
    pairs.set(format, pair); pairFormats.add(pair);
    return pair;
  };
  /** @type {any} */ let layerNow = null;
  const saltedLayer = { getLightHash: (/** @type {boolean} */ clustered) => ((layerNow?.getLightHash(clustered) ?? 0) ^ SALT) | 0 };

  const own = {
    createShaderImpl: device.createShaderImpl, createXrBridgeImpl: device.createXrBridgeImpl,
    setupViewUniformBuffers: renderer.setupViewUniformBuffers, renderForwardPrepareMaterials: renderer.renderForwardPrepareMaterials, renderForward: renderer.renderForward,
  };
  const wraps = {
    /** @this {any} */ createShaderImpl(/** @type {any} */ shader) {
      const d = shader.definition;
      if (!pairFormats.has(d.processingOptions?.uniformFormats[VIEW_GROUP])) return own.createShaderImpl.call(this, shader);
      d.vshader = onePassSource(d.vshader, true); d.fshader = onePassSource(d.fshader, false);
      return allowEyeInput(own.createShaderImpl.call(this, shader));
    },
    /** @this {any} */ createXrBridgeImpl(/** @type {any} */ bridge) {
      const impl = own.createXrBridgeImpl.call(this, bridge);
      return enabled && xr.type === pc.XRTYPE_VR ? presentTwoLayers(impl, bridge) : impl;
    },
    /** @this {any} */ setupViewUniformBuffers(/** @type {any} */ format, /** @type {any[] | null} */ views) {
      if (!active || !views?.length) return own.setupViewUniformBuffers.call(this, format, views);
      const pair = pairOf(format), last = views.length - 1;
      for (const name in eyeData) for (let eye = 0; eye < 2; eye++) EYE[name].read(views[Math.min(eye, last)], eyeData[name], eye * EYE[name].size);
      this.setupViewUniforms(views[last], last); // Leaves the engine's own values as its two-pass loop would.
      this.getViewUniformBuffer(pair).update(this._dynamicViewBindGroup);
      this._viewBindGroups[0] = this._dynamicViewBindGroup.bindGroup;
      this._viewBindGroupOffsets[0] = this._dynamicViewBindGroup.offsets[0];
      return undefined;
    },
    /** @this {any} */ renderForwardPrepareMaterials(/** @type {any} */ camera, /** @type {any} */ target, /** @type {any} */ calls, /** @type {any} */ lights, /** @type {any} */ layer, /** @type {any} */ pass, /** @type {any} */ format) {
      // A session has no eyes until its first headset frame; the engine draws that moment to the flat canvas.
      return active && camera.xrViews?.length ? preparePair(camera, target, calls, lights, layer, pass, format)
        : own.renderForwardPrepareMaterials.call(this, camera, target, calls, lights, layer, pass, format);
    },
    /** @this {any} */ renderForward(/** @type {any} */ camera, /** @type {any} */ target, /** @type {any} */ calls, /** @type {any} */ lights, /** @type {any} */ pass, /** @type {any} */ callback, /** @type {any} */ layer, /** @type {any} */ flip, /** @type {any} */ format) {
      own.renderForward.call(this, camera, target, calls, lights, pass, callback, layer, flip, format);
      // The game readies shaders by drawing off screen, or flat just before VR entry. Ready their one-pass versions there too.
      if (enabled && !camera.xrActive && calls.length && (entering || active || target) && xr.type !== pc.XRTYPE_AR) warmPair(camera, target, calls, lights, layer, pass, flip, format);
    },
  };
  function preparePair(/** @type {any} */ camera, /** @type {any} */ target, /** @type {any} */ calls, /** @type {any} */ lights, /** @type {any} */ layer, /** @type {any} */ pass, /** @type {any} */ format) {
    layerNow = layer;
    try { return own.renderForwardPrepareMaterials.call(renderer, camera, target, calls, lights, saltedLayer, pass, pairOf(format)); } finally { layerNow = null; }
  }

  /** A 32-pixel two-layer target; a one-pass shader cannot draw into a normal one. Also proves the browser accepts the setup. */
  function warmTarget() {
    if (warm) return warm;
    const make = (/** @type {number} */ format) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, 32, 32, 2); return t; };
    // Raw binds: put back what the engine believes is bound.
    const bound = gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY), color = make(gl.RGBA8), depth = make(gl.DEPTH24_STENCIL8);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, bound);
    const fb = gl.createFramebuffer(), before = device.activeFramebuffer;
    bind(fb); attach(color, depth);
    const ok = complete();
    bind(before);
    warm = { fb, color, depth };
    if (!ok) { enabled = false; console.warn('[vr] one-pass drawing is not usable here; both eyes are drawn separately'); }
    return warm;
  }
  /** @type {{bindGroup: any, offsets: number[]}} */ const warmGroup = { bindGroup: null, offsets: [] };
  function warmPair(/** @type {any} */ camera, /** @type {any} */ target, /** @type {any} */ calls, /** @type {any} */ lights, /** @type {any} */ layer, /** @type {any} */ pass, /** @type {any} */ flip, /** @type {any} */ format) {
    const { fb } = warmTarget();
    if (!enabled) return;
    const list = preparePair(camera, target, calls, lights, layer, pass, format);
    try {
      if (list.shaderInstances.every((/** @type {any} */ s) => s.shader.ready || s.shader.failed)) return;
      const before = device.activeFramebuffer, { vx, vy, vw, vh, sx, sy, sw, sh } = device;
      renderer.getViewUniformBuffer(pairOf(format)).update(warmGroup);
      device.setBindGroup(VIEW_GROUP, warmGroup.bindGroup, warmGroup.offsets);
      bind(fb); device.setViewport(0, 0, 32, 32); device.setScissor(0, 0, 32, 32);
      try { renderer.renderForwardInternal(camera, list, lights, pass, null, flip); }
      finally { bind(before); device.setViewport(vx, vy, vw, vh); device.setScissor(sx, sy, sw, sh); }
    } finally { list.clear(); }
  }

  /** Leave one-pass drawing: the next frame builds the engine's own multisampled buffer again. */
  function stop() {
    if (!active) return;
    active = false; device.samples = samples; device.xrCurrentViewIndex = -1; device._defaultFramebufferChanged = true;
  }

  /** Give the engine's session object a two-layer projection layer. @param {any} impl @param {any} bridge */
  function presentTwoLayers(impl, bridge) {
    /** @type {any} */ let layer = null, view = null, checked = false, options = /** @type {any} */ (null);
    const engine = { attach: impl.attachPresentation, begin: impl.beginFrame, size: impl.getFramebufferSize, viewport: impl.getViewport, destroy: impl.destroy, lost: impl.onGraphicsDeviceLost };
    const drop = () => { stop(); layer = null; view = null; if (frameBuffer) gl.deleteFramebuffer(frameBuffer); frameBuffer = null; };
    impl.attachPresentation = function (/** @type {XRSession} */ session, /** @type {any} */ o) {
      options = o;
      const features = /** @type {any} */ (session).enabledFeatures;
      if (enabled && (!features || [...features].includes('layers'))) try {
        warmTarget();
        if (!enabled) throw new Error('two-layer target refused');
        const binding = new /** @type {any} */ (globalThis).XRWebGLBinding(session, gl);
        layer = binding.createProjectionLayer({ textureType: 'texture-array', colorFormat: gl.RGBA8, depthFormat: gl.DEPTH24_STENCIL8, scaleFactor: o.framebufferScaleFactor });
        if (!(layer?.textureWidth > 0) || !(layer.textureHeight > 0)) throw new Error('projection layer has no size');
        holdFoveation(layer);
        session.updateRenderState(/** @type {any} */ ({ layers: [layer], depthNear: o.depthNear, depthFar: o.depthFar }));
        impl._graphicsBinding = binding; impl._presentationLayer = layer;
        frameBuffer = gl.createFramebuffer(); checked = false;
        // The headset layer is smoothed by the extension, so the engine's own buffer and copy are not needed.
        samples = device.samples; device.samples = 1; device.xrCurrentViewIndex = 0; device._defaultFramebufferChanged = true; active = true;
        return;
      } catch (error) { console.warn('[vr] one-pass drawing did not start; both eyes are drawn separately', error); drop(); }
      engine.attach.call(this, session, o);
    };
    impl.getFramebufferSize = function (/** @type {any} */ frame, /** @type {any} */ out) { if (layer) out.set(layer.textureWidth, layer.textureHeight); else engine.size.call(this, frame, out); };
    impl.getViewport = function (/** @type {any} */ frame, /** @type {any} */ xrView) {
      if (!layer) return engine.viewport.call(this, frame, xrView);
      if (!view || xrView.eye === 'left') view = xrView;
      return { x: 0, y: 0, width: layer.textureWidth, height: layer.textureHeight };
    };
    impl.beginFrame = function (/** @type {any} */ frame, /** @type {any} */ space) {
      if (!layer) return engine.begin.call(this, frame, space);
      const image = this._graphicsBinding.getViewSubImage(layer, view);
      view = null;
      bind(frameBuffer); attach(image.colorTexture, image.depthStencilTexture);
      if (!checked) {
        checked = true;
        if (!complete()) { // Never seen on Quest 2. Present the engine's way for the rest of this session.
          console.warn('[vr] headset layer refused one-pass drawing; both eyes are drawn separately');
          enabled = false; bind(null); drop(); engine.attach.call(this, frame.session, options);
          return engine.begin.call(this, frame, space);
        }
      }
      device.defaultFramebuffer = frameBuffer;
    };
    // After a lost context the extensions are gone, so carry on the engine's way.
    impl.onGraphicsDeviceLost = function () { enabled = false; frameBuffer = null; drop(); warm = null; engine.lost.call(this); };
    impl.destroy = function (/** @type {any} */ d) { drop(); return engine.destroy.call(this, d); };
    return impl;
  }

  /**
   * Gameplay asks for foveation 1, but the engine draws the scene at full detail into its own buffer and only copies it to
   * the headset. Here the scene is drawn into the headset layer itself, where foveation would blur the edges of the view.
   * Keep it at 0 unless the page URL asks for a level (?xrfov).
   * @param {any} layer
   */
  function holdFoveation(layer) {
    if (flags.foveation) return;
    try {
      layer.fixedFoveation = 0;
      const native = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(layer), 'fixedFoveation');
      Object.defineProperty(layer, 'fixedFoveation', { configurable: true, get() { return native?.get ? native.get.call(layer) : 0; }, set() {} });
    } catch {}
  }

  // The session's framebuffer is gone once it ends; the engine clears its reference only after its own `end` event.
  const onEnd = () => { if (active) { stop(); device.defaultFramebuffer = null; } };
  xr.on('end', onEnd);
  const onLost = () => { enabled = false; warm = null; stop(); };
  device.on('devicelost', onLost);
  for (const [target, names] of /** @type {[any, string[]][]} */ ([[device, ['createShaderImpl', 'createXrBridgeImpl']], [renderer, ['setupViewUniformBuffers', 'renderForwardPrepareMaterials', 'renderForward']]]))
    for (const name of names) target[name] = /** @type {any} */ (wraps)[name];
  return {
    get enabled() { return enabled; },
    get active() { return active; },
    setEntering(on) { entering = on; },
    destroy() {
      enabled = false; stop(); device.off('devicelost', onLost); xr.off('end', onEnd);
      for (const [target, names] of /** @type {[any, string[]][]} */ ([[device, ['createShaderImpl', 'createXrBridgeImpl']], [renderer, ['setupViewUniformBuffers', 'renderForwardPrepareMaterials', 'renderForward']]]))
        for (const name of names) if (target[name] === /** @type {any} */ (wraps)[name]) delete target[name];
      if (warm) { gl.deleteFramebuffer(warm.fb); gl.deleteTexture(warm.color); gl.deleteTexture(warm.depth); warm = null; }
    },
  };
}
