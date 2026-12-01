// snow-draw-surface: a clean snow ground at y = 0 that the athlete can draw in (theme kit component).
//
// One draw call: an opaque disc of real geometry at y = 0 with a snow shader. The draw area is a
// square from 1 to 4 m in front of the athlete (north, -Z), 3 m wide, registered with the runtime's
// `draw` verb (ctx.verbs.draw). The runtime owns the input (mouse drag, touch drag, VR trigger or
// pinch, a webcam wrist held still) and its rules: menu targets win and the menu band never starts
// or continues a stroke. The component only draws the result.
//
// Stroke texture (RGBA8, 256 x 256, about 1.2 cm a texel): R = groove depth, G = the second it was
// pressed (mod 256). The shader fades each groove over `fade` seconds from its own stamp, so fading
// runs on the GPU; the CPU writes texels only while a stroke moves (one upload per frame at most)
// and zeroes expired texels every few seconds so a stamp never wraps. Grooves are shaded as furrows:
// darker and bluish at the floor, sides lit from the south-west, a slight bright rim on the lip.
//
// States:
//   clean              no strokes
//   with-demo-strokes  synthetic strokes (a spiral, a star, a wave and a heart) pressed at staggered
//                      times, so the gallery shows fresh and half-faded grooves without input
import { createOwner, resolvePalette, rgb, shaderMaterial, geometryCost } from './common.js';

export const DRAW_STATES = Object.freeze(['clean', 'with-demo-strokes']);
/** The draw area: centre (x, z), width (east-west) and depth (north-south) in metres. */
export const DRAW_AREA = Object.freeze({ cx: 0, cz: -2.5, w: 3, d: 3 });
const TEX = 256;
const GROOVE = 0.03;          // groove radius (m)

const VS = `
attribute vec3 aPosition;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec3 vWorld;
void main(){ vec4 w = matrix_model * vec4(aPosition, 1.0); vWorld = w.xyz; gl_Position = matrix_viewProjection * w; }`;
const FS = `
uniform sampler2D uStroke; uniform vec4 uArea; uniform float uNow, uFade, uRadius;
uniform vec3 uSnow, uShadow, uGroove, uRim, uLight, uFar;
uniform vec3 view_position;
varying vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), f.x), f.y); }
// groove depth at a stroke uv, faded by its own age (G = second stamp, mod 256)
float groove(vec2 uv){
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 0.0;
  vec4 s = texture2D(uStroke, uv);
  float age = mod(uNow - s.g * 255.0, 256.0);
  return s.r * (1.0 - clamp(age / uFade, 0.0, 1.0));
}
void main(){
  vec2 p = vWorld.xz;
  float t = length(vWorld - view_position);
  // even snow: gentle drifts, faint sparkle near the athlete
  float drift = vnoise(p * 0.21) * 0.6 + vnoise(p * 0.73 + 3.1) * 0.4;
  vec3 col = mix(uShadow, uSnow, 0.78 + 0.16 * (drift - 0.5));
  // round glints, a few millimetres across, only near the athlete
  vec2 cell = p * 40.0, fc = fract(cell) - 0.5;
  float sp = hash(floor(cell));
  float dot_ = 1.0 - smoothstep(0.06, 0.14, length(fc - (vec2(hash(floor(cell) + 7.1), hash(floor(cell) + 3.3)) - 0.5) * 0.6));
  col += vec3(0.9, 0.95, 1.0) * step(0.985, sp) * dot_ * 0.45 * (1.0 - smoothstep(1.5, 6.0, t));
  // grooves
  vec2 suv = vec2((p.x - uArea.x) / uArea.z + 0.5, -(p.y - uArea.y) / uArea.w + 0.5);
  if (suv.x > -0.01 && suv.y > -0.01 && suv.x < 1.01 && suv.y < 1.01) {
    float e = 1.0 / ${TEX}.0;
    float g = groove(suv);
    float gx = groove(suv + vec2(e, 0.0)) - groove(suv - vec2(e, 0.0));
    float gz = groove(suv + vec2(0.0, e)) - groove(suv - vec2(0.0, e));
    if (g + abs(gx) + abs(gz) > 0.002) {
      vec3 N = normalize(vec3(gx * 2.2, 1.0, -gz * 2.2));
      vec3 L = normalize(vec3(-0.55, 0.65, 0.5));
      float lit = dot(N, L) - dot(vec3(0.0, 1.0, 0.0), L);
      col = mix(col, uGroove, 0.55 * g);                       // darker, bluish floor
      col *= 1.0 + 0.9 * lit;                                    // lit and shaded sides
      float lip = clamp(length(vec2(gx, gz)) * 3.0, 0.0, 1.0) * (1.0 - smoothstep(0.05, 0.45, g));
      col = mix(col, uRim, 0.35 * lip * max(lit + 0.2, 0.0));   // slight rim highlight on the lip
    }
  }
  // far: into the haze
  col = mix(col, uFar, smoothstep(18.0, uRadius, t));
  gl_FragColor = vec4(col, 1.0);
}`;

/** An XZ disc at y = 0 (radius R metres, rings and segments). */
function discMesh(ctx, R) {
  const P = [0, 0, 0], N = [0, 1, 0], U = [0.5, 0.5], I = [];
  const rings = [1.5, 5, 12, 25, R], SEG = 48;
  for (const r of rings) for (let j = 0; j < SEG; j++) {
    const a = j / SEG * Math.PI * 2;
    P.push(Math.sin(a) * r, 0, -Math.cos(a) * r); N.push(0, 1, 0); U.push(0.5 + Math.sin(a) * r / R / 2, 0.5 - Math.cos(a) * r / R / 2);
  }
  for (let j = 0; j < SEG; j++) I.push(0, 1 + j, 1 + (j + 1) % SEG);
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < SEG; j++) {
    const a = 1 + k * SEG + j, b = 1 + k * SEG + (j + 1) % SEG, c = a + SEG, d = b + SEG;
    I.push(a, c, b, b, c, d);
  }
  return ctx.mesh(P, N, U, I);
}

/**
 * @param {object} ctx menu theme context (needs ctx.verbs.draw for input; without it the surface still shows strokes from setState/stroke)
 * @param {{palette?: string | object, radius?: number, fade?: number, order?: number, state?: string, far?: string}} [options]
 *   radius: ground disc radius (m), default 60; fade: seconds a groove takes to fade, default 60 (20 with reduced motion);
 *   far: the colour the ground fades into at its edge (match the theme's horizon).
 */
export function buildSnowDrawSurface(ctx, options = {}) {
  const { pc } = ctx;
  const pal = resolvePalette(options.palette, 'winter-holidays');
  const R = options.radius ?? 60;
  const fade = options.fade ?? (ctx.reduced ? 20 : 60);
  const own = createOwner(ctx, 'kit-snow-draw-surface');

  const tex = own.texture(new pc.Texture(ctx.device ?? ctx.app.graphicsDevice, {
    width: TEX, height: TEX, format: pc.PIXELFORMAT_RGBA8, mipmaps: false,
    minFilter: pc.FILTER_LINEAR, magFilter: pc.FILTER_LINEAR, addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE,
  }));
  const depth = new Float32Array(TEX * TEX);       // groove depth as pressed (0..1)
  const stamp = new Float32Array(TEX * TEX);       // when it was pressed (component clock, s)
  const A = DRAW_AREA;
  const mat = own.material(shaderMaterial(ctx, 'snow-draw-surface', VS, FS, {
    blend: false,
    params: {
      uStroke: tex, uArea: [A.cx, A.cz, A.w, A.d], uNow: 0, uFade: fade, uRadius: R,
      uSnow: rgb(pal.snow), uShadow: rgb(pal.snowShadow), uGroove: rgb(pal.groove), uRim: rgb(pal.rim),
      uLight: rgb(pal.light), uFar: rgb(options.far ?? pal.snowShadow),
    },
  }));
  mat.depthWrite = true; mat.update();
  const ground = ctx.entity('kit-snow-ground', own.root);
  ctx.addRender(ground, own.mesh(discMesh(ctx, R)), mat, options.order ?? 2);

  // the component clock starts at 100 s so demo strokes can be stamped "seconds ago"
  let now = 100, dirty = true, last = null, strokes = 0, sweepT = 0, version = 0;
  const live = (i) => depth[i] * (1 - Math.min(1, (now - stamp[i]) / fade));

  function upload() {
    const data = tex.lock();
    for (let i = 0, k = 0; i < depth.length; i++, k += 4) {
      data[k] = Math.round(depth[i] * 255);
      data[k + 1] = Math.floor(stamp[i]) & 255;
      data[k + 2] = 0; data[k + 3] = 255;
    }
    tex.unlock();
    dirty = false; version++;
  }
  /** Presses a groove from the last point to (u, v) on the area (0..1, v north), at time `at`. */
  function stampTo(u, v, at = now) {
    const x = u * TEX, y = v * TEX, rad = GROOVE / A.w * TEX;
    const fx = last ? last[0] : x, fy = last ? last[1] : y;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - fx, y - fy) / (rad * 0.4)));
    for (let s = 1; s <= steps; s++) {
      const k = s / steps, cx = fx + (x - fx) * k, cy = fy + (y - fy) * k;
      const x0 = Math.max(0, Math.floor(cx - rad - 2)), x1 = Math.min(TEX - 1, Math.ceil(cx + rad + 2));
      const y0 = Math.max(0, Math.floor(cy - rad - 2)), y1 = Math.min(TEX - 1, Math.ceil(cy + rad + 2));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const idx = j * TEX + i, r = Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / rad;
        const cur = live(idx);
        // a soft U-shaped furrow; texels just outside it get the same stamp so filtering stays clean
        const g = r >= 1 ? 0 : 1 - Math.max(0, (r - 0.3) / 0.7) ** 2;
        if (g > cur) { depth[idx] = g; stamp[idx] = at; } else if (cur <= 0.001) { depth[idx] = 0; stamp[idx] = at; }
      }
    }
    if (last) { last[0] = x; last[1] = y; } else last = [x, y];
    dirty = true;
  }
  const endStroke = () => { last = null; };

  // the draw verb (on when the runtime offers it)
  const area = ctx.entity('kit-snow-draw-area', own.root);
  area.setPosition(A.cx, 0, A.cz);
  const handle = own.handle(typeof ctx.verbs?.draw === 'function' ? ctx.verbs.draw(area, {
    plane: { point: [A.cx, 0, A.cz], normal: [0, 1, 0] },
    extent: [A.w, A.d],
    onStroke: ({ phase, uv }) => {
      if (phase === 'start') { strokes++; last = null; }
      stampTo(uv[0], uv[1]);
      if (phase === 'end') endStroke();
    },
  }) : null);

  own.onFrame((dt) => {
    now += dt;
    mat.setParameter('uNow', now);
    sweepT += dt;
    if (sweepT > 4) {
      // forget expired grooves so the 8-bit second stamp never wraps onto them
      sweepT = 0;
      for (let i = 0; i < depth.length; i++) if (depth[i] > 0 && now - stamp[i] >= fade) { depth[i] = 0; dirty = true; }
    }
    if (dirty) upload();
  });

  // Synthetic strokes for the gallery: each is a list of (u, v) points and how many seconds ago it was drawn.
  function demoStrokes() {
    const list = [];
    const spiral = []; for (let k = 0; k <= 90; k++) { const a = k / 90 * Math.PI * 5, r = 0.02 + k / 90 * 0.17; spiral.push([0.27 + Math.cos(a) * r, 0.70 + Math.sin(a) * r]); }
    list.push({ pts: spiral, ago: 2 });
    const star = []; for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 + k * 4 * Math.PI / 5; star.push([0.73 + Math.cos(a) * 0.17, 0.70 + Math.sin(a) * 0.17]); }
    list.push({ pts: star, ago: 12 });
    const wave = []; for (let k = 0; k <= 60; k++) { const u = 0.1 + k / 60 * 0.8; wave.push([u, 0.38 + Math.sin(u * Math.PI * 4) * 0.05]); }
    list.push({ pts: wave, ago: 30 });
    const heart = []; for (let k = 0; k <= 80; k++) { const t = k / 80 * Math.PI * 2; heart.push([0.5 + 0.009 * 16 * Math.sin(t) ** 3, 0.17 + 0.009 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
    list.push({ pts: heart, ago: 45 });
    return list;
  }
  function clear() { depth.fill(0); stamp.fill(0); last = null; dirty = true; }

  let state = 'clean';
  function setState(s) {
    if (!DRAW_STATES.includes(s)) throw new RangeError(`snow-draw-surface: unknown state ${s}`);
    state = s;
    clear();
    if (s === 'with-demo-strokes') {
      for (const { pts, ago } of demoStrokes()) {
        last = null;
        for (const [u, v] of pts) stampTo(u, v, Math.max(0, now - ago * fade / 60));
        last = null;
      }
    }
    if (handle) handle.enabled = true;
  }
  setState(options.state ?? 'clean');

  return {
    root: own.root,
    setState,
    get state() { return state; },
    /** Presses a stroke through surface points [[u, v], ...] as the draw verb would (tests). */
    stroke(points) { last = null; for (const [u, v] of points) stampTo(u, v); last = null; strokes++; },
    /** Probe hooks: strokes recorded, the texture's upload version, and a checksum of the live grooves. */
    get strokes() { return strokes; },
    get version() { return version; },
    ink() { let s = 0; for (let i = 0; i < depth.length; i++) if (depth[i] > 0) s += live(i); return s; },
    get drawEnabled() { return Boolean(handle?.enabled); },
    area: DRAW_AREA,
    cost: () => geometryCost(own.root),
    dispose: () => own.dispose(),
  };
}

export default {
  id: 'snow-draw-surface', name: 'Snow you can draw in', theme: 'winter-holidays', group: 'ground',
  states: DRAW_STATES, view: { pitch: -42 },
  build: (ctx, options) => buildSnowDrawSurface(ctx, options),
};
