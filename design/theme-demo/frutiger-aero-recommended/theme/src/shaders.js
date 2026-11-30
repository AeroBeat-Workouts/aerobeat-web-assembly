// GLSL for the frutiger-aero theme, copied unchanged from
// aerobeat-web-assembly design/style-comps/frutiger-aero/index.html.
// All unlit and cheap: procedural sky, lagoon and meadow, glass/soap/gel, scenery, effects.
// Several constants are baked from the camera (sun direction, camera axes, focal length),
// so the shaders are built once in load() from the runtime's camera.
import { C, glv } from './palette.js';

const gl3 = (v) => `vec3(${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)})`;

/**
 * @param {{SUNDIR: {x:number,y:number,z:number}, FWD: object, RIGHT: object, UP: object, FOCAL: number, SUN_S: number[]}} k
 */
export function makeShaders({ SUNDIR, FWD, RIGHT, UP, FOCAL, SUN_S }) {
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
  uniform float uTime; uniform vec3 uCamPos;
  const vec3 COBALT = ${glv(C.cobalt)}; const vec3 MIDSKY = ${glv(C.midsky)}; const vec3 HORIZ = ${glv(C.horizon)};
  const vec3 LAGOON = ${glv(C.lagoon)}; const vec3 DEEP = ${glv(C.deep)}; const vec3 MEADOW = ${glv(C.meadow)};
  const vec3 MEADOWD = ${glv(C.meadowDeep)}; const vec3 SAND = ${glv(C.sand)}; const vec3 INK = ${glv(C.ink)};
  const vec3 SUNC = ${glv(C.sun)}; const vec3 CLOUDW = ${glv(C.cloud)};
  const vec3 SUNDIR = ${gl3(SUNDIR)};
  const vec3 FWDV = ${gl3(FWD)}; const vec3 RIGHTV = ${gl3(RIGHT)}; const vec3 UPV = ${gl3(UP)};
  const float FOCALPX = ${FOCAL.toFixed(4)};
  const vec2 SUN_S = vec2(${SUN_S[0].toFixed(1)}, ${SUN_S[1].toFixed(1)});
  float sq(float x){ return x * x; }
  /** Design-pixel screen position of a world point (same frame as the layout). */
  vec2 toScreen(vec3 w){
    vec3 r = w - uCamPos; float fz = max(dot(r, FWDV), 1e-4);
    return vec2(800.0 + dot(r, RIGHTV) / fz * FOCALPX, 500.0 - dot(r, UPV) / fz * FOCALPX);
  }
  float shoreY(float x){ return 598.0 + 42.0 * (x / 1600.0) + 230.0 * exp(-sq((x - 1000.0) / 260.0)) + 8.0 * sin(x * 0.013); }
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

  const FS_BG = COMMON + `
  uniform sampler2D uNoise;
  varying vec3 vWorld;
  vec3 ghost(vec2 s, float k, float rad, vec3 tint, float amt){
    vec2 c = SUN_S + (vec2(800.0, 500.0) - SUN_S) * k;
    float dd = length(s - c);
    float disc = 1.0 - smoothstep(rad * 0.82, rad, dd);
    float ring = exp(-sq((dd - rad) / (rad * 0.09 + 1.0)));
    return tint * (disc * 0.14 + ring * 0.16) * amt;
  }
  void main(){
    vec3 d = normalize(vWorld - uCamPos);
    vec2 s = toScreen(uCamPos + d);
    vec3 col;
    if (d.y >= 0.0) {
      col = skyCol(d);
      vec2 q = s - SUN_S; float r = length(q); float ang = atan(q.y, q.x);
      float rays = pow(0.5 + 0.5 * sin(ang * 11.0 + uTime * 0.035), 10.0) + 0.7 * pow(0.5 + 0.5 * sin(ang * 17.0 - uTime * 0.025 + 1.3), 14.0);
      col += vec3(1.0, 0.97, 0.86) * rays * 0.24 * exp(-r / 520.0) * smoothstep(30.0, 110.0, r);
      col += vec3(1.0, 0.96, 0.80) * exp(-r / 95.0) * 0.50;
      col = mix(col, vec3(1.0, 1.0, 0.96), 1.0 - smoothstep(30.0, 46.0, r));
    } else {
      float t = -uCamPos.y / min(d.y, -1e-4);
      vec2 p = uCamPos.xz + d.xz * t;
      float sh = shoreY(s.x);
      float dy = s.y - sh;                      // > 0 on the grass
      float fade = 1.0 / (1.0 + t * 0.07);
      vec3 w = vec3(0.0), gr = vec3(0.0);
      if (dy < 1.0) {                           // lagoon
        vec4 n1 = texture2D(uNoise, p * 0.085 + vec2(0.010, 0.006) * uTime);
        vec4 n2 = texture2D(uNoise, p * 0.19 + vec2(-0.008, 0.012) * uTime);
        vec2 g = (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.7;
        vec3 N = normalize(vec3(g.x * 0.40 * fade, 1.0, g.y * 0.40 * fade));
        vec3 R = reflect(d, N);
        float ndv = max(dot(N, -d), 0.0);
        float fr = min(0.03 + 0.97 * pow(1.0 - ndv, 5.0), 0.78);
        float shallow = clamp((sh - s.y) / max(s.y - 512.0, 8.0), 0.0, 1.0);
        vec3 body = mix(mix(SAND, LAGOON, 0.45) * 1.05, LAGOON, smoothstep(0.0, 0.40, shallow));
        body = mix(body, DEEP, smoothstep(16.0, 90.0, t) * 0.8);
        float caus = smoothstep(0.42, 0.85, n2.b * 0.55 + n1.b * 0.55);
        body += vec3(0.80, 1.0, 0.92) * caus * 0.28 * (1.0 - smoothstep(0.25, 0.9, shallow)) * (1.0 - smoothstep(8.0, 30.0, t));
        float h = max(R.y, 0.0);
        vec3 sk = mix(mix(HORIZ, MIDSKY, smoothstep(0.0, 0.13, h)), COBALT, smoothstep(0.10, 0.38, h));
        w = mix(body, sk, fr);
        float sp = smoothstep(0.45, 0.85, n2.a) * smoothstep(0.15, 0.6, n1.b + n1.a * 0.5);
        float tw = 0.45 + 0.55 * sin(uTime * 5.5 + dot(floor(p * 23.0), vec2(12.9898, 78.233)));
        w += vec3(1.0) * sp * max(tw, 0.0) * 2.0 * (0.45 + 0.55 * fade);
        w = mix(w, vec3(1.0), exp(-sq((dy + 2.2) / 2.0)) * 0.75);              // a lapping foam line
      }
      if (dy > -1.0) {                          // meadow
        vec4 m1 = texture2D(uNoise, p * 0.028);
        float lt = 0.5 + (m1.r - 0.5) * 0.9 + (m1.b - 0.5) * 0.25;
        gr = mix(MEADOWD, MEADOW * 1.08, smoothstep(0.12, 0.88, lt));
        vec3 Ng = normalize(vec3((m1.r - 0.5) * 1.1, 1.0, (m1.g - 0.5) * 1.1));
        float sh2 = pow(max(dot(reflect(d, Ng), SUNDIR), 0.0), 5.0);
        gr += vec3(0.50, 0.70, 0.18) * sh2 * 0.6;
        gr = mix(gr, vec3(0.62, 0.86, 0.34), smoothstep(10.0, 40.0, t) * 0.55);
        float bl = texture2D(uNoise, vec2(p.x * 2.6, s.y * 0.03)).r;
        gr *= 0.90 + 0.20 * bl * (1.0 - smoothstep(5.0, 18.0, t));
        float band = 3.0 + max(s.y - 520.0, 0.0) * 0.05;
        gr = mix(gr, SAND, 1.0 - smoothstep(band, band + 2.0, dy));
      }
      col = mix(w, gr, smoothstep(-0.8, 0.8, dy));
      col = mix(col, HORIZ, (1.0 - smoothstep(0.0, 12.0, s.y - 520.0)) * 0.5);
    }
    // the lens: a horizontal streak through the sun, ghosts along its axis, bokeh near it
    col += vec3(1.0, 0.95, 0.80) * exp(-abs(s.y - SUN_S.y) / 2.5) * exp(-abs(s.x - SUN_S.x) / 300.0) * 0.38;
    col += ghost(s, 0.55, 24.0, vec3(0.6, 1.0, 0.7), 1.0);
    col += ghost(s, 0.80, 12.0, vec3(1.0, 0.9, 0.5), 1.2);
    col += ghost(s, 1.25, 40.0, vec3(0.5, 0.8, 1.0), 1.0);
    col += ghost(s, 1.62, 66.0, vec3(0.8, 0.65, 1.0), 0.8);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 bc = SUN_S + vec2(-150.0 + fi * 105.0, 34.0 + sin(fi * 2.1) * 46.0);
      float br = 14.0 + fi * 5.0;
      col += vec3(1.0, 0.96, 0.82) * (1.0 - smoothstep(br * 0.7, br, length(s - bc))) * 0.10;
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

  const FS_GLASS = COMMON + `
  uniform float uProg; uniform float uHead; uniform float uHover; uniform float uFlash; uniform float uBand;
  uniform float uAlpha; uniform float uLook; uniform float uBase;
  varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;
  void main(){
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCamPos - vWorld);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = 1.0 - ndv;
    float fr = 0.05 + 0.95 * pow(rim, 3.0);
    vec3 R = reflect(-V, N);
    vec3 T = normalize(-V - (N - ndv * V) * 1.3);
    vec3 col; float a; float gloss;
    if (uLook < 0.5) {                       // terrarium glass
      col = mix(env(T) * vec3(0.92, 1.0, 1.0), env(R), fr);
      a = mix(uBase, 1.0, smoothstep(0.25, 0.95, rim));
      gloss = 0.40;
    } else if (uLook < 1.5) {                // soap film
      float th = rim * 2.3 + vLocal.y * 0.55 + sin(vLocal.x * 4.0 + uTime * 0.8) * 0.22 + uTime * 0.06;
      vec3 film = 0.58 + 0.42 * cos(6.2831 * (th + vec3(0.0, 0.33, 0.67)));
      film = mix(film, film * film * 1.25, 0.5);
      col = mix(env(R) * 0.85, film, 0.72);
      a = mix(uBase, 0.96, smoothstep(0.26, 0.93, rim));
      gloss = 0.30;
    } else {                                 // cobalt gel (Play)
      vec3 deepc = COBALT * 0.62;
      vec3 lightc = vec3(0.30, 0.78, 1.0);
      col = mix(lightc, deepc, smoothstep(-0.95, 0.35, vLocal.y));
      col = mix(col, COBALT * 0.40, smoothstep(0.55, 0.98, rim));
      col += env(R) * fr * 0.35;
      a = 0.97;
      gloss = 0.85;
    }
    // the gel highlight: a bright ellipse across the upper half
    vec2 hq = (vLocal.xy - vec2(0.0, 0.50)) / vec2(0.78, 0.42);
    float edge = uLook > 1.5 ? 0.90 : 0.62;
    float hl = (1.0 - smoothstep(edge, 1.0, length(hq))) * mix(0.25, 1.0, smoothstep(0.12, 0.85, vLocal.y)) * step(0.0, vLocal.z);
    col = mix(col, vec3(1.0), hl * gloss);
    a = max(a, hl * gloss * 0.85);

    // progress: a band of sunlight travelling around the glass silhouette
    float ang = atan(vLocal.x, vLocal.y);
    float a01 = fract(ang / 6.2831853 + 1.0);
    float mask = smoothstep(0.30, 0.42, rim) * (1.0 - smoothstep(0.62, 0.80, rim));
    float on = step(0.0001, uProg) * uBand;
    float lit = on * (1.0 - smoothstep(uProg - 0.004, uProg + 0.004, a01));
    float head = on * step(uProg, 0.985) * exp(-sq((a01 - uProg) * 28.0)) * step(a01, uProg + 0.03);
    float lap = step(0.0001, uHead) * exp(-sq((a01 - uHead) * 14.0));
    vec3 sunlit = SUNC * 1.08 + col * 0.12;
    col = mix(col, sunlit, lit * mask);
    col += SUNC * 0.16 * lit * (1.0 - mask);
    col += vec3(1.0, 0.98, 0.88) * (head * 1.3 + lap) * mask;
    col = mix(col, INK, on * (1.0 - lit) * mask * 0.12);              // the track still to fill
    a = max(a, max(lit * 0.94, on * 0.32) * mask);
    a = max(a, min(head + lap, 1.0) * mask);

    col += vec3(0.32, 0.36, 0.30) * uHover * smoothstep(0.30, 0.9, rim);
    a = max(a, uHover * 0.6 * smoothstep(0.5, 0.95, rim));
    col = mix(col, vec3(1.0, 0.98, 0.9), uFlash * 0.6);
    float sd = max(dot(R, SUNDIR), 0.0);
    float spec = pow(sd, 260.0) * 2.4 + pow(sd, 24.0) * 0.16;
    a *= uAlpha;
    gl_FragColor = vec4(col * a + vec3(spec) * uAlpha, a);
  }`;

  // Reflections on the lagoon only (discarded over grass): a rim of light and the progress band.
  const FS_REFL = COMMON + `
  uniform float uProg; uniform float uHover; uniform float uFade; uniform float uAlpha; uniform float uLook;
  varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;
  void main(){
    if (vWorld.y > 0.0 || uAlpha <= 0.0) discard;
    vec2 s = toScreen(vWorld);
    if (s.y > shoreY(s.x) - 2.0) discard;
    float fade = exp(vWorld.y / uFade);
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCamPos - vWorld);
    float rim = 1.0 - abs(dot(N, V));
    float ang = atan(vLocal.x, vLocal.y);
    float a01 = fract(ang / 6.2831853 + 1.0);
    float lit = step(0.0001, uProg) * (1.0 - step(uProg, a01));
    float band = smoothstep(0.3, 0.5, rim);
    vec3 film = 0.6 + 0.4 * cos(6.2831 * (rim * 2.0 + vec3(0.0, 0.33, 0.67)));
    vec3 col = mix(mix(vec3(0.85, 0.98, 1.0), film, uLook), SUNC, lit * band);
    float a = (smoothstep(0.2, 0.95, rim) * (0.55 + 0.35 * uHover) + lit * band * 0.28) * 0.40 * fade * uAlpha;
    gl_FragColor = vec4(col * a, a);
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

  // Painted scenery standing in the lagoon: discarded below the shoreline so it never covers the meadow.
  const FS_TEXSHORE = COMMON + `
  uniform sampler2D uTex; uniform float uAlpha;
  varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec2 s = toScreen(vWorld);
    if (s.y > shoreY(s.x) - 1.0) discard;
    vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
    float a = t.a * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(t.rgb * a, a);
  }`;

  // The far shore: painted panorama above its waterline, a wobbling mirror image below it.
  const FS_PANO = COMMON + `
  uniform sampler2D uTex; uniform float uShoreV; uniform float uRefLen;
  varying vec2 vUv; varying vec3 vWorld;
  void main(){
    float v = 1.0 - vUv.y;
    vec4 t; float a;
    if (v <= uShoreV) { t = texture2D(uTex, vec2(vUv.x, v)); a = t.a; }
    else {
      vec2 s = toScreen(vWorld);
      if (s.y > shoreY(s.x) - 2.0) discard;
      float dv = v - uShoreV;
      float wob = sin(s.y * 0.85 + uTime * 2.2) * 0.0025 + sin(s.x * 0.04 + s.y * 0.2 + uTime * 1.3) * 0.0012;
      t = texture2D(uTex, vec2(vUv.x + wob, uShoreV - dv));
      a = t.a * 0.42 * (1.0 - smoothstep(0.0, uRefLen, dv)) * (0.75 + 0.25 * sin(s.y * 1.7 + uTime * 3.0));
      t.rgb = mix(t.rgb, LAGOON, 0.35);
    }
    if (a < 0.004) discard;
    gl_FragColor = vec4(t.rgb * a, a);
  }`;

  // Fish card (tools/make-cards.mjs) on the same under-water quad: nose +x, a small tail wiggle.
  const FS_FISHTEX = COMMON + `
  uniform sampler2D uTex; uniform float uAlpha; uniform float uWig;
  varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec2 s = toScreen(vWorld);
    if (s.y > shoreY(s.x) - 4.0) discard;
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

  // The monorail mesh (src/monorail.js): glossy white, sunlit from the theme's sun, sky in its
  // fresnel. uStripe: the deck's cobalt side line; uTrain: the train's aqua window band and nose
  // glass. uRefl: the mirror image under the water (fainter, tinted, fading with depth). Both are
  // cut off below the shoreline, so the meadow stays in front, like the painted bridge.
  const FS_SOLID = COMMON + `
  uniform vec3 uColor; uniform float uGloss; uniform float uAlpha; uniform float uRefl;
  uniform float uStripe; uniform float uTrain;
  varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; varying vec2 vUv;
  void main(){
    vec2 s = toScreen(vWorld);
    if (s.y > shoreY(s.x) - 1.0) discard;
    vec3 N = normalize(vNormal);
    vec3 P = vWorld;
    if (uRefl > 0.5) { P.y = -P.y; N.y = -N.y; }
    vec3 V = normalize(uCamPos - P);
    if (dot(N, V) < 0.0) N = -N;
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float lam = max(dot(N, SUNDIR), 0.0);
    // white plastic in bright daylight: mostly ambient sky, a little sun, cool shade underneath
    vec3 col = uColor * (0.86 + 0.16 * lam) + vec3(0.08, 0.12, 0.16) * min(N.y, 0.0);
    if (uStripe > 0.5) {
      float band = smoothstep(0.50, 0.53, vUv.y) * (1.0 - smoothstep(0.66, 0.69, vUv.y));
      col = mix(col, vec3(0.30, 0.60, 0.91), band);
    }
    if (uTrain > 0.5) {
      float h = vLocal.y / 0.15;                       // 0 floor .. 1 roof
      float win = smoothstep(0.50, 0.53, h) * (1.0 - smoothstep(0.80, 0.83, h));
      vec3 glass = mix(vec3(0.06, 0.42, 0.62), vec3(0.45, 0.88, 0.98), smoothstep(0.5, 0.82, h));
      col = mix(col, glass, win);
      float stripe = smoothstep(0.30, 0.32, h) * (1.0 - smoothstep(0.38, 0.40, h));
      col = mix(col, vec3(0.17, 0.47, 0.85), stripe);
      col = mix(col, vec3(0.62, 0.80, 0.90), (1.0 - smoothstep(0.08, 0.20, h)) * 0.5);   // underside shade
    }
    vec3 R = reflect(-V, N);
    float fr = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
    col = mix(col, env(R), fr * uGloss * 0.5);
    float sd = max(dot(R, SUNDIR), 0.0);
    col += vec3(1.0, 0.98, 0.90) * (pow(sd, 80.0) * 1.2 + pow(sd, 12.0) * 0.10) * uGloss;
    float a = uAlpha;
    if (uRefl > 0.5) {
      col = mix(col, LAGOON, 0.40);
      a *= 0.30 * exp(vWorld.y / 0.5);
    }
    gl_FragColor = vec4(col * a, a);
  }`;

  // Mist at the waterfall's foot: a soft white billow that drifts up and outward.
  const FS_MIST = `
  uniform sampler2D uNoise; uniform float uTime; uniform float uAlpha;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;                         // y: -1 bottom, 1 top
    float r = length(vec2(q.x, (q.y + 0.35) * 1.45));
    float body = 1.0 - smoothstep(0.15, 1.0, r);
    if (body <= 0.0) discard;
    float n1 = texture2D(uNoise, vec2(q.x * 0.35 + sign(q.x) * uTime * 0.02, q.y * 0.30 - uTime * 0.06)).b;
    float n2 = texture2D(uNoise, vec2(q.x * 0.60 + 0.5 - uTime * 0.015, q.y * 0.55 - uTime * 0.11)).r;
    float puff = smoothstep(0.15, 0.85, n1 * 0.7 + n2 * 0.55);
    float a = body * (0.35 + 0.65 * puff) * 0.85 * uAlpha;
    gl_FragColor = vec4(vec3(1.0) * a, a);
  }`;

  const FS_FISH = COMMON + `
  uniform float uAlpha; uniform float uWig;
  varying vec3 vLocal; varying vec3 vWorld;
  void main(){
    vec2 q = vLocal.xz;                               // x: nose (+1) to tail (-1)
    vec2 s = toScreen(vWorld);
    if (s.y > shoreY(s.x) - 4.0) discard;
    q.y += sin(q.x * 3.0 + uWig) * 0.10 * (1.0 - q.x) * 0.5;
    float body = 1.0 - smoothstep(0.85, 1.0, length(vec2((q.x - 0.15) / 0.75, q.y / 0.26)));
    float tail = step(q.x, -0.55) * step(-1.0, q.x) * step(abs(q.y), (-0.55 - q.x) * 0.9 + 0.02);
    float a = max(body, tail) * uAlpha;
    if (a < 0.01) discard;
    vec3 col = mix(vec3(0.05, 0.38, 0.45), vec3(0.10, 0.50, 0.55), smoothstep(-0.2, 0.2, q.y));
    gl_FragColor = vec4(col * a * 0.55, a * 0.55);
  }`;

  const FS_SHADOW = COMMON + `
  uniform float uAlpha;
  varying vec3 vLocal; varying vec3 vWorld;
  void main(){
    float d = length(vLocal.xz);
    if (d > 1.0) discard;
    vec2 s = toScreen(vWorld);
    float onGrass = step(shoreY(s.x), s.y);
    float a = (1.0 - smoothstep(0.10, 1.0, d)) * uAlpha * mix(0.22, 0.55, onGrass);
    vec3 col = mix(vec3(0.02, 0.30, 0.38), vec3(0.04, 0.22, 0.06), onGrass);
    gl_FragColor = vec4(col * a, a);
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

  // A four-point sparkle star with a soft core.
  const FS_STAR = `
  uniform float uAlpha; uniform float uWarm;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;
    float s = exp(-abs(q.x) * 16.0) * exp(-abs(q.y) * 2.2) + exp(-abs(q.y) * 16.0) * exp(-abs(q.x) * 2.2);
    s += exp(-dot(q, q) * 22.0) * 1.2;
    float a = clamp(s, 0.0, 1.0) * uAlpha;
    vec3 col = mix(vec3(0.9, 1.0, 1.0), vec3(1.0, 0.94, 0.70), uWarm);
    gl_FragColor = vec4(col * a, a);
  }`;

  // Small background soap bubbles: rainbow rim, window highlight, otherwise clear.
  const FS_DECOB = `
  uniform float uAlpha; uniform float uTime; uniform float uSeed;
  varying vec2 vUv;
  void main(){
    vec2 q = vUv * 2.0 - 1.0;
    float d = length(q);
    if (d > 1.0) discard;
    float rim = smoothstep(0.62, 0.96, d) * (1.0 - smoothstep(0.96, 1.0, d));
    vec3 film = 0.6 + 0.4 * cos(6.2831 * (atan(q.y, q.x) * 0.16 + d * 1.6 + uTime * 0.1 + uSeed + vec3(0.0, 0.33, 0.67)));
    float hl = 1.0 - smoothstep(0.0, 0.22, length((q - vec2(-0.38, 0.42)) * vec2(1.0, 1.6)));
    float a = (rim * 0.65 + hl * 0.85 + 0.03) * uAlpha;
    vec3 col = mix(film, vec3(1.0), hl);
    gl_FragColor = vec4(col * a, a);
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

  return { VS, FS_BG, FS_GLASS, FS_REFL, FS_TEX, FS_TEXSHORE, FS_PANO, FS_FALL, FS_MIST, FS_SOLID, FS_FISH, FS_FISHTEX, FS_SHADOW, FS_RIPPLE, FS_STAR, FS_DECOB, FS_WRIST };
}
