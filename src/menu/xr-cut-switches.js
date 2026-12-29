// @ts-check
// MEASURING BUILD ONLY (aerobeat-web-assembly-cg4q6), never installed on Latest.
// ?xrcut=drop   discard the finished 4x buffers      ?xrcut=eyes  upload both eyes' data once per frame
// ?xrcut=early  send half the drawing commands early ?xrcut=aa    headset antialiasing, foveation held at 0
// No xrcut: exactly the build these cuts sit on. Names combine with commas.
import { discardHeadsetBuffers, reuseEyeUploads } from "./xr-frame-cuts.js";

const NAMES = ["drop", "eyes", "early", "aa"];
const cuts = new Set((new URLSearchParams(globalThis.location?.search ?? "").get("xrcut") ?? "").split(",").filter(name => NAMES.includes(name)));
/** What each switch really did, for the run log. */
const counts = { frames: 0, eyeUploads: 0, copies: 0, discards: 0, early: 0, earlyAt: 0, draws: 0, samples: 0, layerAntialias: /** @type {boolean|null} */ (null), foveation: /** @type {number|null} */ (null) };
/** @type {any} */ (globalThis).__xrCut = { cuts: [...cuts], counts };

/** Before a session: the headset layer is built before XR "start". @param {any} device @returns {() => void} */
export function prepareHeadsetAntialiasing(device) {
  const Layer = /** @type {any} */ (globalThis).XRWebGLLayer;
  if (!cuts.has("aa") || !Layer) return () => {};
  const samples = device.samples;
  /** @type {any} */ (globalThis).XRWebGLLayer = class extends Layer {
    constructor(/** @type {any} */ session, /** @type {any} */ gl, /** @type {any} */ options) {
      super(session, gl, { ...options, antialias: true });
      device.samples = 1; // the engine must not add its own 4x buffers on top
      const layer = /** @type {any} */ (this);
      try { layer.fixedFoveation = 0; } catch { /* not supported */ }
      counts.layerAntialias = layer.antialias ?? null; counts.foveation = layer.fixedFoveation ?? null;
      Object.defineProperty(layer, "fixedFoveation", { configurable: true, get: () => counts.foveation, set() {} });
    }
  };
  return () => { device.samples = samples; };
}

/** Flush once per frame, after the layer that passes half of the previous frame's draws. @param {any} renderer */
function sendEarly(renderer) {
  const original = renderer.renderForwardLayer, hadOwn = Object.hasOwn(renderer, "renderForwardLayer");
  let frame = -1, start = 0, total = 0, drawn = 0, sent = false;
  const wrapper = function (/** @type {any[]} */ ...args) {
    if (this.device.renderVersion !== frame) { total = drawn; drawn = 0; frame = this.device.renderVersion; start = this._forwardDrawCalls; sent = false; }
    const result = original.apply(this, args), done = this._forwardDrawCalls - start;
    drawn = counts.draws = done;
    if (!sent && total && done >= total / 2 && done < total) { this.device.gl.flush(); sent = true; counts.early++; counts.earlyAt = done; }
    return result;
  };
  renderer.renderForwardLayer = wrapper;
  return () => { if (renderer.renderForwardLayer !== wrapper) return; if (hadOwn) renderer.renderForwardLayer = original; else delete renderer.renderForwardLayer; };
}

/** Counters sit under the cuts, so they see what really reaches the engine. @param {any} app @param {any} device */
export function startSelectedCuts(app, device) {
  const renderer = app.renderer, gl = device.gl, undo = /** @type {(() => void)[]} */ ([]);
  if (!renderer?.setupViewUniformBuffers || !gl?.invalidateFramebuffer) return () => {};
  const eyes = renderer.setupViewUniformBuffers, drop = gl.invalidateFramebuffer, blit = gl.blitFramebuffer;
  renderer.setupViewUniformBuffers = function (/** @type {any[]} */ ...a) { counts.eyeUploads++; return eyes.apply(this, a); };
  gl.invalidateFramebuffer = function (/** @type {any[]} */ ...a) { counts.discards++; return drop.apply(this, a); };
  gl.blitFramebuffer = function (/** @type {any[]} */ ...a) { counts.copies++; return blit.apply(this, a); };
  undo.push(() => { delete renderer.setupViewUniformBuffers; delete gl.invalidateFramebuffer; delete gl.blitFramebuffer; });
  const frame = () => { counts.frames++; counts.samples = device.samples; };
  app.on("postrender", frame); undo.push(() => app.off("postrender", frame));
  if (cuts.has("eyes")) undo.push(reuseEyeUploads(renderer));
  if (cuts.has("drop")) undo.push(discardHeadsetBuffers(device));
  if (cuts.has("early")) undo.push(sendEarly(renderer));
  return () => { for (const stop of undo.splice(0).reverse()) stop(); };
}
