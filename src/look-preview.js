// @ts-check
// REVIEW PREVIEW ONLY (aerobeat-web-assembly-cg4q6), never installed on Latest.
// ?look=water  simpler water in the Aqua theme     ?look=rim  score cards without the glass rim in VR songs
// ?look=aa  the headset's own edge smoothing instead of the engine's (foveation held at 0)
// ?look=water,rim  both     ?look=nohud  no score display in VR songs (headset measuring only)
const LOOKS = Object.freeze(["water", "rim", "nohud", "aa"]);
const looks = new Set((new URLSearchParams(globalThis.location?.search ?? "").get("look") ?? "").split(",").filter(name => LOOKS.includes(name)));
/** Times each look acted, so a run can prove it took effect. */
const counts = { water: 0, rim: 0, nohud: 0, aa: 0 };
if (looks.size) /** @type {any} */ (globalThis).__look = { looks: [...looks], counts };

/** Aqua's sea shader with one noise read, a flat sky reflection and no sparkle. Other shaders pass unchanged.
 * @param {string} source */
export function simplerWater(source) {
  if (!source.includes("smoothstep(13.0, 70.0, t)") || !source.includes("vec3 sk = skyLo(R)")) return source;
  const from = source.indexOf("vec4 n1 ="), to = source.indexOf("gl_FragColor = vec4(w, 1.0);");
  if (from < 0 || to < from) return source;
  return `${source.slice(0, from)}vec4 n1 = texture2D(uNoise, p * 0.12 + vec2(0.006, 0.009) * uTime);
  float fr = min(0.03 + 0.97 * pow(1.0 + d.y, 5.0), 0.82);
  vec3 body = mix(SHALLOW, LAGOON, smoothstep(3.5, 13.0, t));
  body = mix(body, DEEP, smoothstep(13.0, 70.0, t));
  body += vec3(0.70, 1.0, 0.90) * smoothstep(0.42, 0.85, n1.b * 1.1) * 0.20 * (1.0 - smoothstep(5.0, 16.0, t));
  vec3 w = mix(body, skyLo(vec3(d.x, -d.y, d.z)) * 1.02, fr);
  ${source.slice(to)}`;
}
if (looks.has("water") && globalThis.WebGL2RenderingContext) {
  const proto = WebGL2RenderingContext.prototype, original = proto.shaderSource;
  proto.shaderSource = function (shader, source) {
    const changed = simplerWater(source);
    if (changed !== source) counts.water++;
    return original.call(this, shader, changed);
  };
}

/** Called while a VR song plays. True means the score display is off and needs no update.
 * @param {Iterable<any>} parts */
export function applyScoreLook(parts) {
  if (looks.has("nohud")) {
    for (const part of parts) if (part.root) { part.hidden = true; part.root.enabled = false; }
    counts.nohud++;
    return true;
  }
  if (looks.has("rim")) for (const part of parts) {
    if (!part.alive || part.removing || !String(part.key ?? "").startsWith("hud-")) continue;
    const rim = part.frameEntity ?? part.inner?.findByName?.("slab");
    if (rim?.enabled) { rim.enabled = false; counts.rim++; }
  }
  return false;
}

/** ?look=aa: the headset layer smooths edges itself, so the engine draws straight into it without its own 4x buffers.
 * Returns what to call when the session ends. @param {any} device */
export function useHeadsetSmoothing(device) {
  const Layer = /** @type {any} */ (globalThis).XRWebGLLayer;
  if (!looks.has("aa") || !Layer) return () => {};
  const samples = device.samples;
  /** @type {any} */ (globalThis).XRWebGLLayer = class extends Layer {
    constructor(/** @type {any} */ session, /** @type {any} */ gl, /** @type {any} */ options) {
      super(session, gl, { ...options, antialias: true });
      device.samples = 1;
      const layer = /** @type {any} */ (this);
      try { layer.fixedFoveation = 0; } catch { /* not supported */ }
      // The game asks for full foveation, which only takes effect on this path and would blur the outer view.
      Object.defineProperty(layer, "fixedFoveation", { configurable: true, get: () => 0, set() {} });
      if (layer.antialias) counts.aa++;
    }
  };
  return () => { device.samples = samples; };
}
