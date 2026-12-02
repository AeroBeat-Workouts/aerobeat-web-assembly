// GLSL for the winter-holidays theme. All unlit and cheap (Quest 2): the 360-degree sky (the
// generated panorama when PANORAMA is set, otherwise a procedural blue-hour sky with stars and a
// dark treeline), the snow ground ray-cast on y = 0 with the athlete's drawing grooves, the aurora
// band, the snowfall, the snowflake ornaments and their pop, the frosted panels (frutiger-aero's
// panel system, recoloured deep blue, white and warm gold) and the wrist marker. View directions
// use PlayCanvas's per-eye view_position, so VR stereo is right.
import { C, glv } from './palette.js';

/** The panel frost (sRGB): tint at the top and bottom, and how much of it covers the sky behind. */
export const PANEL_TOP = '#1A4CA6', PANEL_BOTTOM = '#0F3680', PANEL_TINT = 0.88;
/** The panel's edge: a navy band just inside a white rim line, so the outline reads over bright snow (navy) and dark sky or trees (white). */
export const PANEL_EDGE = '#071740';
/** Where the procedural sky's afterglow sits (bearing, degrees clockwise from north): west-south-west. */
export const GLOW_BEARING = 250;

export function makeShaders() {
  const VS = `
  attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
  uniform mat4 matrix_model; uniform mat4 matrix_viewProjection; uniform mat3 matrix_normal;
  varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal;
  void main(){
    vec4 w = matrix_model * vec4(aPosition, 1.0);
    vWorld = w.xyz; vLocal = aPosition; vUv = aUv0;
    vNormal = normalize(matrix_normal * aNormal);
    gl_Position = matrix_viewProjection * w;
  }`;

  const COMMON = `
  uniform float uTime; uniform vec3 view_position;
  #define uCamPos view_position
  uniform sampler2D uPano; uniform float uHasPano; uniform vec3 uEye0; uniform float uPanoYaw; uniform float uPanoTilt;
  const vec3 ZEN = ${glv(C.zenith)}; const vec3 HIGH = ${glv(C.high)}; const vec3 MID = ${glv(C.mid)};
  const vec3 HORIZ = ${glv(C.horizon)}; const vec3 GLOWC = ${glv(C.glow)}; const vec3 TREES = ${glv(C.trees)};
  const vec3 RIDGE = ${glv(C.ridge)}; const vec3 SNOWL = ${glv(C.snowLit)}; const vec3 SNOWS = ${glv(C.snowShade)};
  const vec3 HAZE = ${glv(C.haze)}; const vec3 GOLD = ${glv(C.gold)}; const vec3 INK = ${glv(C.ink)}; const vec3 ICE = ${glv(C.ice)};
  const float GLOW_AZ = ${(GLOW_BEARING * Math.PI / 180).toFixed(5)};
  float sq(float x){ return x * x; }
  float hash1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  /** Equirect lookup: north (-Z) at the image centre, east to the right, zenith at the top. */
  vec2 panoUv(vec3 d){ return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5 + uPanoYaw, acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
  /** The sky as seen along d; the probe can lower it by uPanoTilt (0 normally; 1 = 180 deg) for the contrast sweep. */
  vec2 skyUv(vec3 d){ vec2 uv = panoUv(d); uv.y = clamp(uv.y - uPanoTilt, 0.001, 0.999); return uv; }
  /** Ground point -> its panorama texel, seen from the design eye, so the ground is pinned in the world. */
  vec2 groundUv(vec3 w){ return panoUv(normalize(vec3(w.x, 0.0, w.z) - uEye0)); }

  // ---- the procedural blue-hour sky (until the generated panorama lands) ----
  // Bearing az (radians, clockwise from north) and elevation el (radians) come from skyUv, so the
  // contrast probe's turn and tilt move it exactly as they move a panorama.
  /** The near forest's top elevation (degrees) at bearing azd (degrees 0..360): spruce spires on a low ridge, lower in the north. */
  float forestTop(float azd){
    float c = 360.0 / 640.0;
    float i0 = floor(azd / c);
    float north = smoothstep(18.0, 60.0, min(azd, 360.0 - azd));
    float top = 0.55 + 0.25 * sin(radians(azd) * 3.0) + 0.15 * sin(radians(azd) * 7.0 + 1.0);
    for (int k = -2; k <= 2; k++) {
      float i = mod(i0 + float(k), 640.0);
      float cx = (i0 + float(k) + 0.2 + 0.6 * hash1(i + 17.0)) * c;
      float h = hash1(i);
      float H = (1.3 + 3.2 * h * h) * mix(0.62, 1.0, north);
      float dx = abs(azd - cx);
      float notch = 0.12 * H * fract((H - dx * 4.2) * 2.2 / H);
      top = max(top, H - dx * 4.2 - notch);
    }
    return top;
  }
  vec3 skyProc(vec2 uv, bool detail){
    float az = (uv.x - 0.5) * 6.2831853;              // -pi..pi, 0 = north
    float el = 1.5707963 - uv.y * 3.14159265;          // radians
    float h = max(el, 0.0);
    vec3 c = mix(HORIZ, MID, smoothstep(0.0, 0.16, h));
    c = mix(c, HIGH, smoothstep(0.12, 0.55, h));
    c = mix(c, ZEN, smoothstep(0.5, 1.3, h));
    // the last of the afterglow, low in the west-south-west
    float da = abs(mod(az - GLOW_AZ + 3.14159265, 6.2831853) - 3.14159265);
    c = mix(c, GLOWC, exp(-sq(da / 0.75)) * exp(-h * 9.0) * 0.55);
    if (!detail) return c;
    // stars: one candidate per cell of the unit sphere, steady (no twinkle: the sky does not move)
    vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
    vec3 p = d * 150.0, cell = floor(p);
    float s = hash2(cell.xy + cell.z * 7.31);
    if (s > 0.965) {
      vec3 sp = cell + vec3(hash1(s * 91.0), hash1(s * 37.0), hash1(s * 53.0));
      float r = length(p - sp);
      float b = (1.0 - smoothstep(0.05, 0.2, r)) * (0.35 + 0.65 * hash1(s * 13.0));
      c += vec3(0.85, 0.9, 1.0) * b * smoothstep(0.08, 0.3, h);
    }
    // the treeline: a far ridge, then the near spruce forest, dark against the sky
    float azd = mod(degrees(az), 360.0), eld = degrees(el);
    float ridge = 1.15 + 0.55 * vnoise(vec2(azd * 0.06, 3.0)) + 0.3 * vnoise(vec2(azd * 0.2, 7.0));
    c = mix(c, mix(RIDGE, HORIZ, 0.25), 1.0 - smoothstep(ridge - 0.04, ridge + 0.04, eld));
    float top = forestTop(azd);
    vec3 tree = mix(TREES, RIDGE * 0.7, smoothstep(top * 0.2, top, eld) * 0.35);
    c = mix(c, tree, 1.0 - smoothstep(top - 0.05, top + 0.05, eld));
    return c;
  }
  /** The sky along d: the panorama when there is one, else the procedural sky. */
  vec3 skyAt(vec3 d){
    vec2 su = skyUv(d);
    if (uHasPano > 0.5) return texture2D(uPano, su).rgb;
    return skyProc(su, true);
  }
  `;

  // The 360-degree place: the sky above the horizon; below it the ground is ray-cast onto the
  // y = 0 plane (so it stays put in VR): the panorama's painted snow (or, with the procedural sky,
  // one clean, even snowfield that fades into haze), with faint sparkles near the athlete and the
  // drawing grooves (uStroke, a depth map over the draw area uDraw = centre x, z, width, depth in
  // metres). Used by the sky sphere and the near ground disc, so they meet without a seam.
  // The draw area is a finite rectangle (x +-2 m, 1-6 m north), and the flat view sees past its
  // sides and far end. A groove therefore fades out over DRAW_EDGE metres inside every edge of the
  // area, instead of stopping at a straight line where the stroke texture ends (Bead umps). The fade
  // is only evaluated on groove pixels; the snow everywhere else is untouched.
  const FS_BG = COMMON + `
  uniform sampler2D uStroke; uniform vec4 uDraw; uniform vec2 uStrokeTexel;
  varying vec3 vWorld;
  float strokeAt(vec2 uv){ return (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) ? 0.0 : texture2D(uStroke, uv).r; }
  const float DRAW_EDGE = 0.45;
  float drawEdge(vec2 uv){
    vec2 f = DRAW_EDGE / uDraw.zw;
    vec2 e = smoothstep(vec2(0.0), f, uv) * smoothstep(vec2(0.0), f, 1.0 - uv);
    return e.x * e.y;
  }
  void main(){
    vec3 d = normalize(vWorld - uCamPos);
    // the head under the snow (VR): a dim blue, light above
    if (uCamPos.y < 0.0) {
      gl_FragColor = vec4(mix(SNOWS * 0.55, SNOWL * 0.8, smoothstep(-0.5, 0.9, d.y)), 1.0); return;
    }
    vec2 su = skyUv(d);
    if (su.y <= 0.5) { gl_FragColor = vec4(skyAt(d), 1.0); return; }
    float t = -uCamPos.y / min(d.y, -1e-4);
    vec3 P = vec3(uCamPos.x + d.x * t, 0.0, uCamPos.z + d.z * t);
    vec2 p = P.xz;
    vec2 toGlow = vec2(sin(GLOW_AZ), -cos(GLOW_AZ));
    vec3 col;
    if (uHasPano > 0.5) {
      // the painted snow, pinned in the world (seen from the design eye it is the panorama itself, so
      // the tree's foot, the pond, the lantern posts and the village windows below the horizon stay)
      col = texture2D(uPano, groundUv(P)).rgb;
    } else {
      // even snow: very gentle drifts, a little brighter toward the afterglow
      float drift = vnoise(p * 0.18) * 0.6 + vnoise(p * 0.55 + 3.1) * 0.4;
      col = mix(SNOWS, SNOWL, 0.72 + 0.12 * (drift - 0.5) * (1.0 - smoothstep(10.0, 40.0, t)));
      col += GOLD * 0.05 * max(dot(normalize(p + 1e-4), toGlow), 0.0) * smoothstep(3.0, 30.0, t);
    }
    // the drawing grooves: shade the groove's sides by the light from the west-south-west, darken its floor
    vec2 suv = vec2((P.x - uDraw.x) / uDraw.z + 0.5, -(P.z - uDraw.y) / uDraw.w + 0.5);
    float g = strokeAt(suv);
    if (g > 0.003 || strokeAt(suv + vec2(uStrokeTexel.x, 0.0)) + strokeAt(suv + vec2(0.0, uStrokeTexel.y)) > 0.003) {
      vec3 snow = col;
      float gx = strokeAt(suv + vec2(uStrokeTexel.x, 0.0)) - strokeAt(suv - vec2(uStrokeTexel.x, 0.0));
      float gz = strokeAt(suv + vec2(0.0, uStrokeTexel.y)) - strokeAt(suv - vec2(0.0, uStrokeTexel.y));
      vec3 N = normalize(vec3(gx * 1.6, 1.0, -gz * 1.6));
      vec3 L = normalize(vec3(toGlow.x, 0.6, toGlow.y));
      col *= 1.0 - 0.30 * g;
      col *= 0.9 + 0.35 * (dot(N, L) - dot(vec3(0.0, 1.0, 0.0), L));
      col = mix(col, ICE * 0.55, g * 0.25);
      col = mix(snow, col, drawEdge(suv));      // the whole groove look fades to plain snow at the area's edges
    }
    // sparkles near the athlete: tiny ice glints that turn on and off as the eye moves
    vec2 cell = floor(p * 45.0);
    float sp = hash2(cell);
    float glint = step(0.993, sp) * step(0.6, fract(sp * 97.0 + dot(d.xz, vec2(9.0, 7.0))));
    col += vec3(0.9, 0.95, 1.0) * glint * 0.45 * (1.0 - smoothstep(3.0, 9.0, t));
    // far (procedural sky only): blue haze into the treeline
    if (uHasPano < 0.5) col = mix(col, mix(HAZE, HORIZ, 0.35), smoothstep(25.0, 160.0, t));
    gl_FragColor = vec4(col, 1.0);
  }`;

  // The aurora: a faint curtain low in the north sky, its own layer in front of the sky (a curved
  // band mesh about 180 m away, built in index.js). Slow drifting rays, green at the foot, violet
  // above, additive and faint; fades at its ends. Over the panorama it shows only on open sky.
  const FS_AURORA = COMMON + `
  uniform float uAlpha;
  varying vec2 vUv; varying vec3 vWorld;
  float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  void main(){
    float x = vUv.x, y = vUv.y;
    float fold = 0.07 * sin(x * 9.0 + uTime * 0.05) + 0.04 * sin(x * 23.0 - uTime * 0.08);
    float yy = y - 0.12 - fold;
    float foot = smoothstep(-0.02, 0.06, yy) * (1.0 - smoothstep(0.08, 0.85, yy));
    float rays = 0.55 + 0.45 * n1(x * 140.0 + uTime * 0.6) * n1(x * 37.0 - uTime * 0.25);
    float ends = smoothstep(0.0, 0.22, x) * (1.0 - smoothstep(0.78, 1.0, x));
    float a = foot * rays * ends * uAlpha;
    // with the panorama: only where the painting is open sky (blue well above red), so the band
    // passes behind the forest, the houses and the lit tree
    if (uHasPano > 0.5) { vec3 s = texture2D(uPano, skyUv(normalize(vWorld - uCamPos))).rgb; a *= smoothstep(0.12, 0.30, s.b - s.r); }
    vec3 col = mix(vec3(0.20, 1.0, 0.62), vec3(0.55, 0.32, 0.95), smoothstep(0.1, 0.7, yy));
    gl_FragColor = vec4(col * a, 0.0);
  }`;

  // Snowfall: one merged mesh of camera-facing quads (one draw call). aPosition is the flake's
  // home (x, start height, z), aNormal its quad corner (x, y) and seed; it falls and wraps over
  // 0..H metres, sways a little, and fades near the ground and the top. With horizontal distance
  // from the eye, the near set fades out over 7-11 m while the far set (seed + 10, spread 6-18 m)
  // fades in over 6-8.5 m and out over 10-18 m: the snowfall thins out with no visible edge.
  const VS_SNOW = `
  attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
  uniform mat4 matrix_viewProjection; uniform vec3 view_position; uniform float uTime;
  varying vec2 vUv; varying float vA;
  void main(){
    float far = step(5.0, aNormal.z), seed = aNormal.z - 10.0 * far, H = 8.0;
    float speed = 0.32 + 0.30 * fract(seed * 7.13);
    float y = mod(aPosition.y - uTime * speed, H);
    vec3 p = vec3(aPosition.x + sin(uTime * 0.55 + seed * 20.0) * 0.12, y, aPosition.z + cos(uTime * 0.43 + seed * 13.0) * 0.12);
    vec3 toC = view_position - p;
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toC));
    vec3 up = normalize(cross(toC, right));
    float s = 0.010 + 0.014 * fract(seed * 3.7);
    p += (right * aNormal.x + up * aNormal.y) * s;
    vUv = aUv0;
    float d = length(toC.xz);
    float dist = mix(1.0 - smoothstep(7.0, 11.0, d), smoothstep(6.0, 8.5, d) * (1.0 - smoothstep(10.0, 18.0, d)), far);
    vA = smoothstep(0.0, 0.3, y) * (1.0 - smoothstep(H - 1.0, H, y)) * dist;
    gl_Position = matrix_viewProjection * vec4(p, 1.0);
  }`;
  const FS_SNOW = `
  uniform float uAlpha;
  varying vec2 vUv; varying float vA;
  void main(){
    float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
    float a = (1.0 - smoothstep(0.25, 1.0, r)) * vA * 0.85 * uAlpha;
    gl_FragColor = vec4(vec3(0.93, 0.96, 1.0) * a, a);
  }`;

  // A snowflake ornament on a camera-facing quad: a six-armed crystal with side branches, white
  // ice body, warm-gold edge and a soft gold glow; uSpin turns it. uPopT >= 0 runs the pop: the
  // arms shatter outward into pieces and fade (0-120 ms); index.js adds the ice shards and ring.
  const FS_ORN = `
  uniform float uAlpha, uSeed, uPopT, uSpin;
  varying vec2 vUv;
  const vec3 GOLD = ${glv(C.gold)}; const vec3 SNOW = ${glv(C.snow)};
  float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
  void main(){
    vec2 q = (vUv - 0.5) * 2.0;
    float k = uPopT >= 0.0 ? clamp(uPopT / 0.12, 0.0, 1.0) : 0.0;
    q /= 1.0 + k * 0.7;
    float r = length(q); if (r > 1.0) discard;
    float sec = 1.0471976;
    float a = atan(q.y, q.x) + uSpin;
    float idx = floor((a + sec * 0.5) / sec);
    float af = a - idx * sec;
    vec2 p = vec2(cos(af), sin(af)) * r; p.y = abs(p.y);
    float sd = seg(p, vec2(0.0), vec2(0.86, 0.0)) - mix(0.075, 0.035, p.x / 0.86);
    sd = min(sd, seg(p, vec2(0.42, 0.0), vec2(0.42, 0.0) + vec2(0.5, 0.866) * 0.26) - 0.035);
    sd = min(sd, seg(p, vec2(0.64, 0.0), vec2(0.64, 0.0) + vec2(0.5, 0.866) * 0.17) - 0.03);
    sd = min(sd, r - 0.17);
    float fill = 1.0 - smoothstep(-0.01, 0.015, sd);
    vec3 col = mix(SNOW, GOLD, smoothstep(-0.05, -0.012, sd));
    col += vec3(1.0) * exp(-r / 0.08) * 0.5;
    float halo = exp(-max(sd, 0.0) / 0.06) * 0.18 * (1.0 - smoothstep(0.85, 1.0, r));
    float al = max(fill, halo);
    col = mix(GOLD * 1.1, col, fill / max(al, 1e-3));
    if (uPopT >= 0.0) {
      float piece = step(k * 0.95, hash(idx * 7.0 + floor(r * 6.0) + uSeed * 31.0));
      al *= piece * (1.0 - k);
      if (uPopT > 0.12) discard;
    }
    gl_FragColor = vec4(col * al, al) * uAlpha;
  }`.replace('void main', 'float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }\n  void main');

  // A frosted panel (frutiger-aero's panel system, recoloured). One quad covers the panel plus a
  // margin (its contact shadow and glow); p = position in design px from the panel centre, y up.
  // The glass shows the sky behind it, softened (the pre-blurred panorama uBlur, or the procedural
  // sky without stars and trees), under a deep winter-blue tint dense enough that white type
  // passes WCAG AA (tools/contrast.mjs). A soft gloss over the top, the navy band and white rim
  // edge, the content (uTex), the warm-gold band of light running clockwise round the rim as hold
  // progress (uProg; uHead = the bright lap head), and the select glow (uGlow). uAccent = 1 is the
  // Play bar: warm gold with a glossy lens and navy type.
  const FS_PANEL = COMMON + `
  uniform sampler2D uBlur; uniform sampler2D uTex;
  uniform vec2 uSize; uniform float uMargin; uniform float uRadius;
  uniform float uAlpha, uHover, uProg, uHead, uBand, uGlow, uAccent, uCAlpha, uCOff;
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
    vec3 bg = uHasPano > 0.5 ? texture2D(uBlur, skyUv(V)).rgb : skyProc(skyUv(V), false);
    float lum = dot(bg, vec3(0.3, 0.59, 0.11));
    // the deep winter-blue frost: bright backdrops (snow, afterglow) are pulled further toward the tint
    vec3 tint = mix(${glv(PANEL_TOP)}, ${glv(PANEL_BOTTOM)}, ty);
    vec3 g = mix(bg, tint, clamp(${PANEL_TINT.toFixed(3)} + smoothstep(0.30, 0.80, lum) * 0.12, 0.0, 1.0));
    // gloss: a soft lens over the top, brightest in its top few pixels (kept faint over the type)
    float sheenLine = h.y * 0.62 - (p.x * p.x) / (h.x * h.x) * h.y * 0.10;
    float sheen = smoothstep(-2.0, 2.0, p.y - sheenLine) * mix(0.02, 0.07, smoothstep(sheenLine, h.y, p.y));
    sheen += exp(-(h.y - p.y - 9.0) / 4.0) * 0.10 * step(p.y, h.y - 9.0) * (1.0 - uAccent);
    g += sheen * vec3(0.85, 0.92, 1.0);
    // Play: the one accent, a warm-gold bar, mostly opaque, glossy top lens and a deeper foot
    vec3 top = vec3(1.0, 0.86, 0.50), mid = vec3(0.96, 0.72, 0.27), bot = vec3(0.86, 0.58, 0.18);
    vec3 gel = ty < 0.5 ? mix(top, mid, ty * 2.0) : mix(mid, bot, (ty - 0.5) * 2.0);
    float lens = sdRR(p - vec2(0.0, h.y * 0.60), vec2(h.x - 14.0, h.y * 0.30), uRadius * 0.7);
    gel += (1.0 - smoothstep(-1.0, 1.0, lens)) * mix(0.0, 0.16, smoothstep(h.y * 0.55, h.y * 0.95, p.y));
    g = mix(g, min(gel, vec3(1.0)), uAccent);
    // the edge: a navy band inside (it separates the panel from bright snow), a light line where it
    // meets the body (brighter on hover), and a white rim line outermost (it separates the panel
    // from the dark sky and trees; 5-6 px wide so it survives VR pixel density). No type sits within
    // 24 px of the edge.
    g = mix(g, ${glv(PANEL_EDGE)}, smoothstep(-17.0, -10.0, d));
    g += exp(-pow((d + 17.0) / 2.2, 2.0)) * (0.10 + 0.28 * uHover + 0.08 * uAccent) * vec3(0.95, 0.95, 1.0);
    float fres = 1.0 - abs(dot(V, normalize(vNormal)));
    float rimA = mix(0.88, 1.0, smoothstep(-h.y, h.y, p.y)) + fres * 0.1;
    g = mix(g, vec3(1.0), clamp(smoothstep(-6.0, -5.0, d) * rimA, 0.0, 1.0));
    // content: cover art and text (canvas 2D), which can drift and fade while the hero swaps it
    vec2 cuv = (p + h - vec2(0.0, uCOff)) / uSize;
    vec4 c = texture2D(uTex, vec2(cuv.x, 1.0 - cuv.y));
    c.a *= uCAlpha * step(0.0, cuv.y) * step(cuv.y, 1.0);
    g = mix(g, c.rgb, c.a);

    // compose, premultiplied: contact shadow, glass, then light (hold band, select glow)
    float sd = sdRR(p + vec2(0.0, 16.0), h - 6.0, uRadius);
    float sh = (1.0 - smoothstep(-uRadius * 0.5, uRadius * 1.3, sd)) * 0.18 * (1.0 - inside);
    // edge halo: a soft navy shade hugging the outline (60% at the edge, gone 26 px out), so the white
    // rim reads against bright snow and sky as well as the dark trees (panel edges 3:1 in VR too)
    sh = max(sh, (1.0 - smoothstep(6.0, 26.0, d)) * 0.6 * (1.0 - inside));
    vec4 o = vec4(vec3(0.0, 0.03, 0.12) * sh, sh);
    float ga = inside * 0.985;
    o = vec4(g, 1.0) * ga + o * (1.0 - ga);
    float L; float s = perim(p, h, uRadius, L);
    float on = step(0.001, uProg) * uBand * (1.0 - smoothstep(uProg - 0.0005, uProg + 0.002, s));
    float core = exp(-pow((d + 2.5) / 2.2, 2.0));
    float halo = exp(-max(-(d + 2.5), 0.0) / 1.2 - max(d + 2.5, 0.0) / 12.0);
    float head = exp(-max(uProg - s, 0.0) * L / 60.0) * on * step(uProg, 0.995);
    float lap = step(0.001, uHead) * exp(-pow((s - uHead) * L / 50.0, 2.0)) * uBand;
    float track = step(0.001, uProg) * uBand * core * 0.22;
    float band = on * (core * 1.2 + halo * 0.55) + (head + lap) * (core * 1.2 + halo * 1.3) + track;
    o.rgb += mix(vec3(1.0, 0.80, 0.42), vec3(1.0), core) * band;
    o.a = max(o.a, clamp(band, 0.0, 1.0));
    // select: a soft warm-white glow around the panel and along its inner edge (never under the type)
    float glow = uGlow * (exp(-max(d, 0.0) / 24.0) * (1.0 - inside) * 0.85 + inside * exp(d / 2.0) * 0.5);
    o.rgb += vec3(1.0, 0.90, 0.66) * glow;
    o.a = max(o.a, clamp(glow, 0.0, 1.0));
    gl_FragColor = o * uAlpha;
  }`;

  // The floor under the athlete (src/geometry.js floorMesh, one opaque draw): packed snow, a little
  // brighter and smoother than the snowfield, even and matte (no rings, no centre spot), a few ice
  // glints; round it a low timber rim (dark warm planks, a dusting of snow on top) that stops short of
  // north, where the playfield track ramps onto the disc. Lit by the blue-hour sky from above and the
  // afterglow from the west-south-west. vUv.x: 0 snow, 1 timber; vUv.y: the rim's bearing (degrees).
  const FS_FLOOR = COMMON + `
  uniform float uAlpha; uniform sampler2D uBlur;
  varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv;
  void main(){
    vec3 N = normalize(vNormal);
    vec2 toGlow = vec2(sin(GLOW_AZ), -cos(GLOW_AZ));
    vec3 L = normalize(vec3(toGlow.x, 0.35, toGlow.y));
    float sky = 0.55 + 0.45 * N.y, sun = max(dot(N, L), 0.0);
    vec3 col;
    if (vUv.x < 0.5) {
      // Even, matte packed snow. Its tone is one colour for the whole disc: the blurred panorama's
      // snow 3 m out, averaged over four bearings. (Sampling the panorama under each pixel looked
      // straight down into its nadir pole, which drew a hotspot and rings at the centre.)
      float r = length(vWorld.xz);
      vec3 base = SNOWL;
      if (uHasPano > 0.5) base = 0.25 * (texture2D(uBlur, groundUv(vec3(3.0, 0.0, 0.0))).rgb + texture2D(uBlur, groundUv(vec3(-3.0, 0.0, 0.0))).rgb
                                       + texture2D(uBlur, groundUv(vec3(0.0, 0.0, 3.0))).rgb + texture2D(uBlur, groundUv(vec3(0.0, 0.0, -3.0))).rgb);
      vec3 snow = mix(base, vec3(0.86, 0.91, 1.0), 0.25);
      snow *= 0.985 + 0.03 * (vnoise(vWorld.xz * 6.0) - 0.5);                           // faint uneven grain, no pattern
      snow *= 1.0 - 0.10 * smoothstep(0.80, 0.93, r);                                   // shade under the rim
      vec2 cell = floor(vWorld.xz * 45.0);
      float sp = hash2(cell);
      vec3 d = normalize(vWorld - uCamPos);
      snow += vec3(0.9, 0.95, 1.0) * step(0.995, sp) * step(0.6, fract(sp * 97.0 + dot(d.xz, vec2(9.0, 7.0)))) * 0.2;
      col = snow + GOLD * 0.03 * (0.5 + 0.5 * clamp(dot(vWorld.xz, toGlow), -1.0, 1.0));   // afterglow side a touch warmer (linear, no centre point)
    } else {
      // planks along the ring, about 18 cm long, alternating tone, dark seams
      float plank = vUv.y / 10.0, k = floor(plank);
      vec3 wood = mix(vec3(0.24, 0.14, 0.08), vec3(0.33, 0.20, 0.11), hash1(k + 3.0));
      wood *= 0.92 + 0.08 * sin(vUv.y * 7.0 + vWorld.y * 220.0);
      wood *= 1.0 - 0.45 * smoothstep(0.88, 0.97, abs(fract(plank) - 0.5) * 2.0);
      col = wood * (0.95 * sky + 0.55 * sun) + GLOWC * 0.12 * sun;
      float dust = smoothstep(0.45, 0.8, vnoise(vec2(vUv.y * 0.9, vWorld.x * 30.0 + vWorld.z * 30.0)));
      col = mix(col, SNOWL * 0.95, smoothstep(0.6, 0.95, N.y) * dust * 0.6);           // patchy snow on top
    }
    gl_FragColor = vec4(col * uAlpha, uAlpha);
  }`;

  // Chimney smoke over the panorama's painted chimneys: one merged mesh of quads (index.js
  // buildPanoEffects), every puff animated here. aPosition is its chimney top (about 120 m out, at
  // the measured bearing and elevation); aNormal = (corner x, corner y, seed); aUv0.x = metres per
  // degree there. A puff rises about 5 degrees over 9 s, drifts east with the breeze, swells and fades.
  const VS_SMOKE = `
  attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
  uniform mat4 matrix_viewProjection; uniform vec3 uEye0; uniform float uTime;
  varying vec2 vUv; varying float vA; varying float vK;
  void main(){
    float seed = aNormal.z, k = fract(uTime / 9.0 + seed);
    vec3 d = normalize(aPosition - uEye0);
    vec3 right = normalize(vec3(-d.z, 0.0, d.x)), up = cross(right, d);
    float deg = aUv0.x;
    float rise = k * 5.0, drift = pow(k, 1.6) * 1.8 + sin(uTime * 0.7 + seed * 40.0) * 0.12 * k;
    float size = 0.30 + 1.0 * k;
    vec3 p = aPosition + (right * (drift + aNormal.x * size) + up * (rise + aNormal.y * size)) * deg;
    vUv = aNormal.xy * 0.5 + 0.5; vK = k;
    vA = smoothstep(0.0, 0.10, k) * (1.0 - smoothstep(0.45, 1.0, k));
    gl_Position = matrix_viewProjection * vec4(p, 1.0);
  }`;
  const FS_SMOKE = `
  uniform float uAlpha;
  varying vec2 vUv; varying float vA; varying float vK;
  void main(){
    float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
    float a = (1.0 - smoothstep(0.2, 1.0, r)) * vA * 0.50 * uAlpha;
    vec3 col = mix(vec3(0.80, 0.72, 0.66), vec3(0.70, 0.77, 0.88), smoothstep(0.0, 0.4, vK));   // warm over the chimney, sky-grey above
    gl_FragColor = vec4(col * a, a);
  }`;
  // Window twinkle over the panorama's painted windows: one merged mesh of soft warm quads at the
  // measured bearings (index.js); each one's glow breathes slowly and now and then flickers, additive.
  // vUv: quad 0..1; vSeed from aNormal.z.
  const VS_TWINKLE = `
  attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
  uniform mat4 matrix_viewProjection;
  varying vec2 vUv; varying float vSeed;
  void main(){ vUv = aUv0; vSeed = aNormal.z; gl_Position = matrix_viewProjection * vec4(aPosition, 1.0); }`;
  const FS_TWINKLE = `
  uniform float uTime; uniform float uAlpha;
  varying vec2 vUv; varying float vSeed;
  float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
  float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
  void main(){
    vec2 q = (vUv - 0.5) * 2.0; float r = dot(q, q); if (r > 1.0) discard;
    float t = uTime + vSeed * 97.0;
    float b = 0.55 + 0.45 * n1(t * 0.35) * n1(t * 1.7 + 5.0);       // slow breathing, a quicker flicker on top
    float a = exp(-r * 3.0) * b * 0.22 * uAlpha;
    gl_FragColor = vec4(vec3(1.0, 0.74, 0.38) * a, 0.0);
  }`;

  // A pop shard (ice blue, gold or white, white core) and the faint expanding gold ring.
  const FS_DROP = `
  uniform float uAlpha; uniform vec3 uColor;
  varying vec2 vUv;
  void main(){
    vec2 q = abs(vUv - 0.5) * 2.0; float r = q.x + q.y; if (r > 1.0) discard;   // a small diamond: an ice shard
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
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.55) * a, a);
  }`;

  // The wrist marker: an ice drop with a navy rim (the hit disc) that turns warm gold while a hold runs.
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
    vec3 body = mix(vec3(0.95, 0.98, 1.0), ICE, gy);
    float hl = 1.0 - smoothstep(0.0, 0.20, length(q - vec2(-0.30, 0.32)));
    body = mix(body, vec3(1.0), hl);
    float dotc = 1.0 - smoothstep(0.075, 0.075 + aa, d);          // the exact wrist point
    vec3 rimC = mix(INK, GOLD, uActive);
    vec3 col = mix(vec3(1.0), rimC, rim);
    col = mix(col, body, inner);
    col = mix(col, INK, dotc * inner);
    float a = mix(halo * 0.92, 1.0, rim);
    a = mix(a, 0.62, inner); a = max(a, max(hl * inner, dotc * 0.9));
    a *= uAlpha;
    gl_FragColor = vec4(col * a, a);
  }`;

  return { VS, VS_SNOW, FS_BG, FS_AURORA, FS_SNOW, FS_ORN, FS_PANEL, FS_DROP, FS_RING, FS_WRIST, FS_FLOOR, VS_SMOKE, FS_SMOKE, VS_TWINKLE, FS_TWINKLE };
}
