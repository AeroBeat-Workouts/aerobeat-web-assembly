// GLSL for the frutiger-aero theme, first ported from aerobeat-web-assembly
// design/style-comps/frutiger-aero/index.html. All unlit and cheap: the 360-degree panorama with
// its ray-cast meadow and lagoon, glass/soap/gel, waterfall, effects. View directions use
// PlayCanvas's per-eye view_position, so VR stereo is right. The sun direction is baked in,
// so the shaders are built once in load().
import { C, glv } from './palette.js';

/** How many ambient bubbles the glass panels know about (uBub). */
export const NB = 24;
/** The panel frost (sRGB): tint at the top and bottom, and how much of it covers the blurred sky. */
export const PANEL_TOP = '#0552CC', PANEL_BOTTOM = '#065DC4', PANEL_TINT = 0.72;
const gl3 = (v) => `vec3(${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)})`;

/**
 * @param {{SUNDIR: {x:number,y:number,z:number}}} k
 */
export function makeShaders({ SUNDIR }) {
  const VS = `
  attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
  uniform mat4 matrix_model; uniform mat4 matrix_viewProjection; uniform mat3 matrix_normal;
  uniform float uTime; uniform float uWob;
  varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal;
  void main(){
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    w.x += sin(w.y * 16.0 + uTime * 2.3) * uWob;
    vWorld = w.xyz; vLocal = aPosition; vUv = aUv0;
    vNormal = normalize(matrix_normal * aNormal);
    gl_Position = matrix_viewProjection * w;
  }`;

  const COMMON = `
  uniform float uTime; uniform vec3 view_position;
  #define uCamPos view_position
  uniform sampler2D uPano; uniform sampler2D uMask; uniform vec3 uEye0;
  const vec3 COBALT = ${glv(C.cobalt)}; const vec3 MIDSKY = ${glv(C.midsky)}; const vec3 HORIZ = ${glv(C.horizon)};
  const vec3 LAGOON = ${glv(C.lagoon)}; const vec3 DEEP = ${glv(C.deep)}; const vec3 MEADOW = ${glv(C.meadow)};
  const vec3 MEADOWD = ${glv(C.meadowDeep)}; const vec3 SAND = ${glv(C.sand)}; const vec3 INK = ${glv(C.ink)};
  const vec3 SUNC = ${glv(C.sun)}; const vec3 CLOUDW = ${glv(C.cloud)};
  const vec3 SUNDIR = ${gl3(SUNDIR)};
  float sq(float x){ return x * x; }
  /** Equirect lookup: north (-Z) at the image centre, east to the right, zenith at the top. */
  vec2 panoUv(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
  /** Ground point -> its panorama texel, seen from the design eye, so the ground is pinned in the world. */
  vec2 groundUv(vec3 w){ return panoUv(normalize(vec3(w.x, 0.0, w.z) - uEye0)); }
  /** The pool at the cliff's foot (centre x, z; radii x, z in metres): water the panorama hides behind its rocks. */
  uniform vec4 uPool;
  float poolAt(vec3 w){ return 1.0 - smoothstep(0.75, 1.0, length((w.xz - uPool.xy) / uPool.zw)); }
  /** 1 where the floor is lagoon water at this ground point, 0 on grass. */
  float wetAt(vec3 w){ return max(texture2D(uMask, groundUv(w)).r, poolAt(w)); }
  /** wetAt for a point on a menu target's own contact plane: the ground point the design eye sees through it. */
  float wetSeen(vec3 w){ return wetAt(uEye0 + (w - uEye0) * (uEye0.y / max(uEye0.y - w.y, 1e-3))); }
  vec3 skyCol(vec3 d){
    float h = max(d.y, 0.0);
    vec3 c = mix(HORIZ, MIDSKY, smoothstep(0.0, 0.13, h));
    c = mix(c, COBALT, smoothstep(0.10, 0.38, h));
    float s = max(dot(d, SUNDIR), 0.0);
    c += vec3(1.0, 0.95, 0.80) * (pow(s, 600.0) * 3.0 + pow(s, 14.0) * 0.22);
    return c;
  }
  /** Environment for glass: sky above; meadow near, lagoon toward the horizon below. */
  vec3 env(vec3 d){
    if (d.y >= 0.0) return skyCol(d);
    float g = -d.y;
    vec3 ground = mix(LAGOON * 1.05, MEADOW * 1.05, smoothstep(0.05, 0.22, g));
    return mix(HORIZ * 0.85 + LAGOON * 0.2, ground, smoothstep(0.0, 0.05, g));
  }
  `;

  // The 360-degree place: the panorama above the horizon; below it the ground is ray-cast onto the
  // y = 0 plane (so it stays put in VR). The floor is only grass and water: a procedural meadow and
  // the animated lagoon, split by the water mask (water where the panorama shows lagoon, grass
  // everywhere else, so rocks, beaches and the monorail's feet are never smeared onto the floor).
  // Toward the horizon (45-110 m) the floor fades into the panorama's own pixels, so far things
  // that are not floor stay only in the panorama. Used by both the sky sphere and the near ground
  // disc, so they meet without a seam.
  const FS_BG = COMMON + `
  uniform sampler2D uNoise;
  varying vec3 vWorld;
  const vec3 GRASS = vec3(0.42, 0.62, 0.18); const vec3 GRASSD = vec3(0.30, 0.52, 0.13); const vec3 GRASSL = vec3(0.52, 0.66, 0.16);
  const vec3 WATERN = vec3(0.15, 0.70, 0.67); const vec3 WATERF = vec3(0.48, 0.81, 0.86);
  void main(){
    vec3 d = normalize(vWorld - uCamPos);
    // The floor is the fixed plane y = 0, ray-cast from the eye that renders it. With the head
    // under it (VR), the view is underwater (or in the ground): a dim lagoon tint, light above.
    if (uCamPos.y < 0.0) {
      vec3 uw = mix(DEEP * 0.5, LAGOON * 0.85, smoothstep(-0.5, 0.9, d.y));
      gl_FragColor = vec4(uw + vec3(0.7, 1.0, 0.9) * pow(max(d.y, 0.0), 6.0) * 0.4, 1.0); return;
    }
    if (d.y >= 0.0) { gl_FragColor = vec4(texture2D(uPano, panoUv(d)).rgb, 1.0); return; }
    float t = -uCamPos.y / min(d.y, -1e-4);
    vec3 P = vec3(uCamPos.x + d.x * t, 0.0, uCamPos.z + d.z * t);
    vec2 uv = groundUv(P);
    vec3 pano = texture2D(uPano, uv).rgb;
    float wet = wetAt(P);
    vec2 p = P.xz;
    float near = 1.0 - smoothstep(20.0, 80.0, t);
    // meadow: procedural grass, darker and lighter patches in world space, blades near the athlete
    vec4 m1 = texture2D(uNoise, p * 0.021), m2 = texture2D(uNoise, p * 0.071 + 0.31), m3 = texture2D(uNoise, p * 0.006 + 0.7);
    vec3 base = mix(GRASSD, GRASS, smoothstep(0.15, 0.85, m3.b * 0.7 + m2.r * 0.3));
    base = mix(base, GRASSL, smoothstep(0.55, 0.95, m3.r) * 0.6 + smoothstep(15.0, 60.0, t) * 0.3);
    float lt = (m1.r - 0.5) * 0.32 + (m2.g - 0.5) * 0.16;
    vec3 gr = base * (1.0 + lt * near);
    float bl = texture2D(uNoise, p * 1.9).r * 0.6 + texture2D(uNoise, p * 4.3 + 0.5).g * 0.4;
    gr *= 1.0 + (bl - 0.5) * 0.22 * (1.0 - smoothstep(2.0, 10.0, t));
    vec3 Ng = normalize(vec3((m1.r - 0.5) * 1.1, 1.0, (m1.g - 0.5) * 1.1));
    gr += vec3(0.50, 0.70, 0.18) * pow(max(dot(reflect(d, Ng), SUNDIR), 0.0), 5.0) * 0.35 * near;
    // lagoon: turquoise water, rippled, mirroring the panorama, with caustics and glints
    vec3 w = mix(WATERN, WATERF, smoothstep(8.0, 70.0, t));
    if (wet > 0.01) {
      vec3 base = w;
      vec4 n1 = texture2D(uNoise, p * 0.085 + vec2(0.010, 0.006) * uTime);
      vec4 n2 = texture2D(uNoise, p * 0.19 + vec2(-0.008, 0.012) * uTime);
      float fade = 1.0 / (1.0 + t * 0.07);
      vec2 g = (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.7;
      vec3 N = normalize(vec3(g.x * 0.40 * fade, 1.0, g.y * 0.40 * fade));
      vec3 R = reflect(d, N); R.y = max(R.y, 0.01);
      float fr = min(0.03 + 0.97 * pow(1.0 - max(dot(N, -d), 0.0), 5.0), 0.7);
      vec3 body = mix(base, LAGOON, 0.25 * near);
      float caus = smoothstep(0.42, 0.85, n2.b * 0.55 + n1.b * 0.55);
      body += vec3(0.80, 1.0, 0.92) * caus * 0.22 * (1.0 - smoothstep(6.0, 25.0, t));
      w = mix(body, texture2D(uPano, panoUv(normalize(R))).rgb, fr);
      float sp = smoothstep(0.45, 0.85, n2.a) * smoothstep(0.15, 0.6, n1.b + n1.a * 0.5);
      float tw = 0.45 + 0.55 * sin(uTime * 5.5 + dot(floor(p * 23.0), vec2(12.9898, 78.233)));
      w += vec3(1.0) * sp * max(tw, 0.0) * 1.6 * (0.45 + 0.55 * fade);
      w = mix(w, vec3(1.0), exp(-sq((wet - 0.32) / 0.07)) * 0.45 * near);    // a lapping foam line
    }
    vec3 col = mix(gr, w, smoothstep(0.30, 0.60, wet));
    col = mix(col, pano, smoothstep(45.0, 110.0, t));      // toward the horizon: exactly the panorama
    gl_FragColor = vec4(col, 1.0);
  }`;



  // A frosted-glass panel (the menu targets; see the concept aerobeat-web-assembly
  // design/theme-concepts/frutiger-aero-panels). One quad covers the panel plus a margin (its contact
  // shadow and glow); p = position in design px from the panel centre, y up. The glass shows the
  // panorama pre-blurred on the CPU (uBlur, sampled along the view ray: no screen-space blur) under a
  // deep Aero-blue tint, deep enough that white type passes WCAG AA (tools/contrast.mjs); ambient
  // bubbles behind it show as soft pale arcs (uBub). A gloss over the top, a 1 px rim (brighter on
  // top, on hover and off-axis), the content (cover art and text, uTex), a light band running
  // clockwise around the rim as hold progress (uProg; uHead = the bright lap head), and the select
  // glow (uGlow). uAccent = 1 is the Play gel: a cobalt-to-aqua bar with a glossy lens.
  const FS_PANEL = COMMON + `
  uniform sampler2D uBlur; uniform sampler2D uTex;
  uniform vec2 uSize; uniform float uMargin; uniform float uRadius;
  uniform float uAlpha, uHover, uProg, uHead, uBand, uGlow, uAccent, uCAlpha, uCOff;
  uniform vec4 uBub[${NB}];
  varying vec2 vUv; varying vec3 vWorld; varying vec3 vNormal;
  float sdRR(vec2 p, vec2 h, float r){ vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  // 0..1 position along the rim, clockwise from the top centre (by arc length: the band runs evenly)
  float perim(vec2 p, vec2 h, float r, out float L){
    float a = h.x - r, b = h.y - r, Qq = a + 1.5707963 * r + b; L = 4.0 * Qq;
    vec2 q = abs(p); float sq;
    if (q.x <= a) sq = q.x;
    else if (q.y <= b) sq = a + 1.5707963 * r + (b - q.y);
    else sq = a + r * (1.5707963 - atan(q.y - b, q.x - a));
    float s;
    if (p.x >= 0.0) s = p.y >= 0.0 ? sq : 2.0 * Qq - sq;
    else s = p.y < 0.0 ? 2.0 * Qq + sq : 4.0 * Qq - sq;
    return s / L;
  }
  void main(){
    vec2 full = uSize + 2.0 * uMargin;
    vec2 p = (vUv - 0.5) * full;
    vec2 h = uSize * 0.5;
    float d = sdRR(p, h, uRadius);
    float inside = 1.0 - smoothstep(-0.7, 0.7, d);
    float ty = clamp(0.5 - p.y / uSize.y, 0.0, 1.0);             // 0 top .. 1 bottom
    vec3 V = normalize(vWorld - uCamPos);
    float tFrag = length(vWorld - uCamPos);
    vec3 bg = texture2D(uBlur, panoUv(V)).rgb;
    float bub = 0.0;
    for (int i = 0; i < ${NB}; i++) {
      vec4 B = uBub[i];
      if (B.w <= 0.0) continue;
      vec3 w = B.xyz - uCamPos; float t = dot(w, V);
      if (t < tFrag + 0.03) continue;
      float rel = length(w - V * t) / B.w;
      float soft = 0.16 + 0.05 * (t - tFrag);
      bub += exp(-pow((rel - 0.93) / soft, 2.0)) * 0.5 + (1.0 - smoothstep(0.7, 1.0, rel)) * 0.12;
    }
    bg += vec3(0.75, 0.95, 1.0) * min(bub, 1.0) * 0.22;
    float lum = dot(bg, vec3(0.3, 0.59, 0.11));
    // the deep Aero-blue frost: bright backdrops (clouds) and grass are pulled further toward the tint
    vec3 tint = mix(${glv(PANEL_TOP)}, ${glv(PANEL_BOTTOM)}, ty);
    float green = clamp((bg.g - max(bg.r, bg.b)) * 3.0, 0.0, 1.0);
    // a clearer border (no type sits within 24 px of the edge): the sky shows through as real glass
    float edge = smoothstep(-22.0, -4.0, d) * (1.0 - uAccent);
    vec3 g = mix(bg, tint, clamp(${PANEL_TINT.toFixed(3)} + smoothstep(0.35, 0.95, lum) * 0.30 + green * 0.6 - edge * 0.38, 0.0, 1.0));
    g += edge * vec3(0.10, 0.16, 0.20);
    // Aero gloss: a lens over the top of the panel, brightest at the very top (clear of the type)
    float sheenLine = h.y * 0.62 - (p.x * p.x) / (h.x * h.x) * h.y * 0.10;
    float sheen = smoothstep(-2.0, 2.0, p.y - sheenLine) * mix(0.03, 0.15, smoothstep(sheenLine, h.y, p.y));
    sheen += exp(-(h.y - p.y) / 5.0) * 0.12 * (1.0 - uAccent);
    g += sheen * vec3(0.85, 0.95, 1.0);
    // Play: the one accent, a cobalt/aqua gel, mostly opaque, glossy top lens and a cyan glow at its foot
    vec3 top = vec3(0.30, 0.78, 1.0), mid = vec3(0.02, 0.42, 0.95), bot = vec3(0.0, 0.22, 0.72);
    vec3 gel = ty < 0.5 ? mix(top, mid, ty * 2.0) : mix(mid, bot, (ty - 0.5) * 2.0);
    gel = mix(gel, bg, 0.06);
    gel += vec3(0.20, 0.85, 1.0) * smoothstep(0.70, 1.0, ty) * 0.40 * (1.0 - pow(abs(p.x) / h.x, 2.0));
    float lens = sdRR(p - vec2(0.0, h.y * 0.60), vec2(h.x - 14.0, h.y * 0.30), uRadius * 0.7);
    gel += (1.0 - smoothstep(-1.0, 1.0, lens)) * mix(0.06, 0.42, smoothstep(h.y * 0.3, h.y * 0.9, p.y));
    g = mix(g, gel, uAccent);
    // inner edge light (brighter on hover), then a 1 px rim: brighter on top, on hover and off-axis
    float fres = 1.0 - abs(dot(V, normalize(vNormal)));
    g += exp(d / 9.0) * (0.10 + 0.16 * uHover + 0.08 * uAccent) * vec3(0.85, 0.96, 1.0);
    float rimA = mix(0.32, 0.65, smoothstep(-h.y, h.y, p.y)) + 0.35 * uHover + fres * 0.25;
    g = mix(g, vec3(1.0), clamp(exp(-pow((d + 0.9) / 0.9, 2.0)) * rimA, 0.0, 1.0));
    // content: cover art and text (canvas 2D), which can drift and fade while the hero swaps it
    vec2 cuv = (p + h - vec2(0.0, uCOff)) / uSize;
    vec4 c = texture2D(uTex, vec2(cuv.x, 1.0 - cuv.y));
    c.a *= uCAlpha * step(0.0, cuv.y) * step(cuv.y, 1.0);
    g = mix(g, c.rgb, c.a);

    // compose, premultiplied: contact shadow, glass, then light (hold band, select glow)
    float sd = sdRR(p + vec2(0.0, 16.0), h - 6.0, uRadius);
    float sh = (1.0 - smoothstep(-uRadius * 0.5, uRadius * 1.3, sd)) * 0.16 * (1.0 - inside);
    vec4 o = vec4(vec3(0.0, 0.08, 0.26) * sh, sh);
    float ga = inside * 0.985;
    o = vec4(g, 1.0) * ga + o * (1.0 - ga);
    float L; float s = perim(p, h, uRadius, L);
    float on = step(0.001, uProg) * uBand * (1.0 - smoothstep(uProg - 0.0005, uProg + 0.002, s));
    float core = exp(-pow((d + 2.0) / 3.2, 2.0));
    float halo = exp(-max(-(d + 2.0), 0.0) / 3.0 - max(d + 2.0, 0.0) / 12.0);   // sharp inside, soft glow outside
    float head = exp(-max(uProg - s, 0.0) * L / 60.0) * on * step(uProg, 0.995);
    float lap = step(0.001, uHead) * exp(-pow((s - uHead) * L / 50.0, 2.0)) * uBand;
    float track = step(0.001, uProg) * uBand * core * 0.22;
    float band = on * (core * 1.2 + halo * 0.55) + (head + lap) * (core * 1.2 + halo * 1.3) + track;
    o.rgb += mix(vec3(0.45, 0.95, 1.0), vec3(1.0), core) * band;
    o.a = max(o.a, clamp(band, 0.0, 1.0));
    // select: a soft aqua-white glow around the panel and along its inner edge (never under the type)
    float glow = uGlow * (exp(-max(d, 0.0) / 24.0) * (1.0 - inside) * 0.85 + inside * exp(d / 5.0) * 0.5);
    o.rgb += vec3(0.6, 0.97, 1.0) * glow;
    o.a = max(o.a, clamp(glow, 0.0, 1.0));
    gl_FragColor = o * uAlpha;
  }`;

  // An ambient soap bubble on a camera-facing quad: clear centre, iridescent rim, one specular dot
  // near the bottom and a soft window highlight (as in the reference). uPopT >= 0 runs the pop tear:
  // the film opens from the hit point (uPopDir) and the far side stays as a bright crescent that thins
  // to a sliver (0-60 ms tear, 60-120 ms sliver).
  const FS_BUBBLE = `
  uniform float uTime; uniform float uAlpha, uSeed, uPopT; uniform vec2 uPopDir;
  varying vec2 vUv;
  void main(){
    vec2 q = (vUv - 0.5) * 2.0 * 1.12; float r = length(q);
    if (r > 1.06) discard;
    float disc = 1.0 - smoothstep(0.985, 1.0, r);
    float ang = atan(q.y, q.x);
    float hue = uSeed + ang * 0.16 + r * 1.3 + uTime * 0.05 + q.y * 0.5;
    vec3 iri = 0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67)));
    iri = mix(vec3(0.72, 0.97, 1.0), iri, 0.42);
    iri = mix(iri, vec3(0.55, 1.0, 0.75), smoothstep(0.2, 1.0, (q.x - q.y) * 0.6) * 0.35);
    float film = mix(0.035, 0.5, pow(r, 7.0));
    float rim = exp(-pow((r - 0.955) / 0.035, 2.0)) * 0.55;
    float win = smoothstep(0.55, 0.75, r) * (1.0 - smoothstep(0.82, 0.93, r)) * smoothstep(0.55, 0.95, dot(normalize(q), normalize(vec2(-0.7, 0.7))));
    float spec = exp(-pow(length(q - vec2(0.2, -0.66)) / 0.06, 2.0));
    vec3 col = iri * (film + rim) + vec3(1.0) * (win * 0.32 + spec * 1.1);
    float a = clamp(film * 0.9 + rim + win * 0.3 + spec, 0.0, 1.0);
    if (uPopT >= 0.0) {
      float k = clamp(uPopT / 0.06, 0.0, 1.0);
      float cut = 0.4 + k * 2.2;
      float from = acos(clamp(dot(q / max(r, 1e-4), uPopDir), -1.0, 1.0));
      float keep = smoothstep(cut - 0.08, cut + 0.08, from);
      float edge = exp(-pow((from - cut) / 0.22, 2.0));
      float thin = 1.0 - clamp((uPopT - 0.06) / 0.06, 0.0, 1.0);
      float band = exp(-pow((r - 0.93) / (0.05 + 0.07 * thin), 2.0));
      float shell = mix(band, 1.0, 0.25 * (1.0 - k));
      col = (iri * (0.5 + rim) * shell + vec3(1.0) * (edge * band * 1.2 + spec)) * keep * thin;
      a = clamp(shell * (0.45 + rim) + edge * band, 0.0, 1.0) * keep * thin;
      if (uPopT > 0.12) discard;
    }
    gl_FragColor = vec4(col, a) * disc * uAlpha;
  }`;
  // A pop droplet (cyan, lime or white, white core) and the faint expanding ring.
  const FS_DROP = `
  uniform float uAlpha; uniform vec3 uColor;
  varying vec2 vUv;
  void main(){
    float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
    float a = (1.0 - smoothstep(0.35, 1.0, r)) * uAlpha;
    vec3 c = mix(uColor, vec3(1.0), 1.0 - smoothstep(0.0, 0.5, r));
    gl_FragColor = vec4(c * a, a);
  }`;
  const FS_RING = `
  uniform float uAlpha;
  varying vec2 vUv;
  void main(){
    float r = length(vUv - 0.5) * 2.0;
    float a = exp(-pow((r - 0.9) / 0.025, 2.0)) * uAlpha;
    gl_FragColor = vec4(vec3(1.0) * a, a);
  }`;

  const FS_TEX = `
  uniform sampler2D uTex; uniform float uAlpha;
  varying vec2 vUv;
  void main(){
    vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
    float a = t.a * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(t.rgb * a, a);
  }`;

  // Fish card (tools/make-cards.mjs) on the same under-water quad: nose +x, a small tail wiggle.
  const FS_FISHTEX = COMMON + `
  uniform sampler2D uTex; uniform float uAlpha; uniform float uWig;
  varying vec2 vUv; varying vec3 vWorld;
  void main(){
    if (wetAt(vWorld) < 0.5) discard;
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
    uv.y += sin(uv.x * 6.0 + uWig) * 0.04 * (1.0 - uv.x);
    vec4 t = texture2D(uTex, uv);
    float a = t.a * uAlpha * 0.7;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(t.rgb, LAGOON, 0.35) * a, a);
  }`;
  // The waterfall: a strip that narrows toward the lip (uTop = width at the top / at the foot),
  // long streaks streaming down (two noise layers, the lower water faster), churning foam at the
  // foot. uBody < 1 lets a painted waterfall (cliff card) show through the streaks.
  const FS_FALL = `
  uniform sampler2D uNoise; uniform float uTime; uniform float uTop; uniform float uBody;
  varying vec2 vUv;
  void main(){
    float x = vUv.x, y = vUv.y;                       // y: 0 bottom, 1 top
    float hw = 0.5 * mix(1.0, uTop, y);
    float dx = abs(x - 0.5) / hw;
    if (dx >= 1.0) discard;
    float edge = 1.0 - smoothstep(0.45, 1.0, dx);
    float u = (x - 0.5) / hw;                         // -1..1 across the water at this height
    float drop = 1.0 - y;                             // how far the water has fallen
    float s1 = texture2D(uNoise, vec2(u * 0.55, y * 0.22 + uTime * 0.38 + drop * drop * 0.25)).b;
    float s2 = texture2D(uNoise, vec2(u * 0.9 + 0.37, y * 0.45 + uTime * 0.72 + drop * drop * 0.4)).r;
    float streak = smoothstep(0.30, 0.85, s1 * 0.65 + s2 * 0.55);
    vec3 col = mix(vec3(0.52, 0.84, 0.94), vec3(1.0), 0.30 + 0.70 * streak);
    float a = edge * mix(0.30, 0.92, streak) * uBody * smoothstep(1.0, 0.97, y);
    float churn = texture2D(uNoise, vec2(u * 0.7 + uTime * 0.05, y * 0.9 - uTime * 0.35)).b;
    float foam = smoothstep(0.20, 0.0, y) * (0.65 + 0.35 * churn) * (1.0 - smoothstep(0.6, 1.0, dx));
    col = mix(col, vec3(1.0), foam);
    a = max(a, foam * 0.95);
    gl_FragColor = vec4(col * a, a);
  }`;

  // The cliff: a real rock mesh about 40 m west (built in index.js), textured with a cutout of the
  // panorama's own cliff (uCliff). Its UVs are laid out so that from the design eye it lines up with
  // the painted cliff, and covers it; in VR it is solid rock with depth. Lit a little by the sun for
  // relief; it fades at the left and right ends (uEdge), cross-fading with the panorama's land, and at its foot.
  const FS_CLIFF = COMMON + `
  uniform sampler2D uCliff; uniform float uEdge;
  varying vec2 vUv; varying vec3 vNormal;
  void main(){
    if (vUv.y > 1.0) discard;
    vec4 t = texture2D(uCliff, vUv);
    float a = t.a * smoothstep(0.0, uEdge, vUv.x) * (1.0 - smoothstep(1.0 - uEdge, 1.0, vUv.x)) * (1.0 - smoothstep(0.96, 1.0, vUv.y));
    if (a < 0.02) discard;
    vec3 N = normalize(vNormal);
    vec3 col = t.rgb * (0.88 + 0.24 * max(dot(N, SUNDIR), 0.0));
    gl_FragColor = vec4(col * a, a);
  }`;

  // Spray at the waterfall's foot: a soft white puff, churning slowly.
  const FS_MIST = `
  uniform sampler2D uNoise; uniform float uTime; uniform float uAlpha; uniform float uSeed;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;
    float d = length(q);
    if (d > 1.0) discard;
    float n = texture2D(uNoise, vUv * 0.6 + vec2(uSeed, uTime * 0.05)).b * 0.6 + texture2D(uNoise, vUv * 1.3 - vec2(uTime * 0.03, uSeed)).r * 0.4;
    float a = (1.0 - smoothstep(0.2, 1.0, d)) * (0.55 + 0.45 * n) * uAlpha;
    gl_FragColor = vec4(vec3(0.97, 1.0, 1.0) * a, a);
  }`;

  const FS_FISH = COMMON + `
  uniform float uAlpha; uniform float uWig;
  varying vec3 vLocal; varying vec3 vWorld;
  void main(){
    vec2 q = vLocal.xz;                               // x: nose (+1) to tail (-1)
    if (wetAt(vWorld) < 0.5) discard;
    q.y += sin(q.x * 3.0 + uWig) * 0.10 * (1.0 - q.x) * 0.5;
    float body = 1.0 - smoothstep(0.85, 1.0, length(vec2((q.x - 0.15) / 0.75, q.y / 0.26)));
    float tail = step(q.x, -0.55) * step(-1.0, q.x) * step(abs(q.y), (-0.55 - q.x) * 0.9 + 0.02);
    float a = max(body, tail) * uAlpha;
    if (a < 0.01) discard;
    vec3 col = mix(vec3(0.05, 0.38, 0.45), vec3(0.10, 0.50, 0.55), smoothstep(-0.2, 0.2, q.y));
    gl_FragColor = vec4(col * a * 0.55, a * 0.55);
  }`;


  const FS_RIPPLE = `
  uniform float uW; uniform float uAlpha;
  varying vec3 vLocal;
  void main(){
    float d = length(vLocal.xz);
    if (d > 1.0) discard;
    float ring = exp(-((d - 0.78) / uW) * ((d - 0.78) / uW));
    float a = uAlpha;
    gl_FragColor = vec4(vec3(1.0) * ring * a * 0.9, ring * 0.7 * a);
  }`;



  const FS_WRIST = COMMON + `
  uniform float uActive; uniform float uAlpha; uniform float uRim;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;
    float d = length(q);
    float aa = 0.035;
    float halo = 1.0 - smoothstep(uRim + 0.13, uRim + 0.13 + aa, d);
    if (halo <= 0.0) discard;
    float inner = 1.0 - smoothstep(uRim - 0.11 - aa, uRim - 0.11, d);
    float rim = (1.0 - smoothstep(uRim, uRim + aa, d)) * (1.0 - inner);
    float gy = clamp(0.5 - q.y * 0.6 + q.x * 0.25, 0.0, 1.0);
    vec3 body = mix(vec3(0.92, 1.0, 0.98), mix(LAGOON, vec3(0.80, 0.95, 1.0), 0.30), gy);
    float hl = 1.0 - smoothstep(0.0, 0.20, length(q - vec2(-0.30, 0.32)));
    body = mix(body, vec3(1.0), hl);
    float dotc = 1.0 - smoothstep(0.075, 0.075 + aa, d);          // the exact wrist point
    vec3 rimC = mix(INK, SUNC * 0.95, uActive);
    vec3 col = mix(vec3(1.0), rimC, rim);
    col = mix(col, body, inner);
    col = mix(col, INK, dotc * inner);
    float a = mix(halo * 0.92, 1.0, rim);
    a = mix(a, 0.62, inner); a = max(a, max(hl * inner, dotc * 0.9));
    a *= uAlpha;
    gl_FragColor = vec4(col * a, a);
  }`;

  return { VS, FS_BG, FS_PANEL, FS_BUBBLE, FS_DROP, FS_RING, FS_TEX, FS_FALL, FS_CLIFF, FS_MIST, FS_FISH, FS_FISHTEX, FS_RIPPLE, FS_WRIST };
}
