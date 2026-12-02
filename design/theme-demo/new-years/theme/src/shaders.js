// GLSL for the new-years theme. All unlit and cheap (Quest 2). Based on frutiger-aqua's shaders
// (glass, reflections, ripples, drops, wrist droplet, burst), recoloured midnight blue, gold and
// champagne, with a procedural night sky in place of the sky photo:
//   - the sky: midnight-blue gradient, steady stars, a warm city glow low in the north, and a dark
//     generic skyline across the harbour (flat-topped blocks and plain towers, a few lit windows;
//     no real landmark). Used while PANORAMA is null; with a panorama it samples uPano instead;
//   - the harbour: ray-cast water on y = 0 in every direction, reflecting the sky and the skyline's
//     lights, with gold flecks;
//   - the terrace floor under the athlete (pavers, a subtle gold rim), the balloons and their pop.
//
// 360 degrees (menu theme contract v2): every view direction comes from the eye that renders it
// (PlayCanvas's per-eye view_position, so VR stereo is right).
import { C, glv } from './palette.js';

export const VS = `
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

/** Bearings (degrees) the skyline spans across the harbour, centred on north, and its glow. */
export const SKYLINE = { from: -115, to: 115 };

export const COMMON = `
uniform float uTime; uniform vec3 view_position;
#define uCamPos view_position
uniform sampler2D uPano; uniform float uHasPano; uniform float uPanoYaw; uniform float uPanoTilt;
const vec3 ZEN = ${glv(C.zenith)}; const vec3 HIGH = ${glv(C.high)}; const vec3 MID = ${glv(C.mid)}; const vec3 HORIZ = ${glv(C.horizon)};
const vec3 GLOWC = ${glv(C.glow)}; const vec3 SKYLINE = ${glv(C.skyline)}; const vec3 WINDOW = ${glv(C.window)}; const vec3 STAR = ${glv(C.star)};
const vec3 HARBOUR = ${glv(C.harbour)}; const vec3 DEEP = ${glv(C.deep)};
const vec3 INK = ${glv(C.ink)}; const vec3 CHAMP = ${glv(C.champagne)}; const vec3 GOLD = ${glv(C.gold)}; const vec3 PALEGOLD = ${glv(C.paleGold)};
const vec3 KEYDIR = vec3(0.30, 0.62, -0.72);   // the light the glass catches: high in the north (the fireworks)
const float SKY0 = ${(SKYLINE.from * Math.PI / 180).toFixed(5)}; const float SKY1 = ${(SKYLINE.to * Math.PI / 180).toFixed(5)};
float sq(float x){ return x * x; }
float hash1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/** How much of bearing az (radians, -pi..pi, 0 = north) is in front of the skyline (soft ends). */
float skylineMask(float az){ return smoothstep(SKY0, SKY0 + 0.25, az) * (1.0 - smoothstep(SKY1 - 0.25, SKY1, az)); }
/** The skyline's top (degrees above the horizon) at bearing azd (degrees): blocks of varying width and height. */
float skylineTop(float azd, out float cellId){
  float w = 1.6;                                  // degrees per block slot
  float i = floor(azd / w), f = fract(azd / w);
  float h = hash1(i * 1.7 + 3.0);
  float top = 0.5 + 1.6 * h * h;                   // most blocks low
  if (hash1(i * 4.1 + 9.0) > 0.86) top += 1.5 + 2.2 * hash1(i * 7.3);      // a few plain towers
  float inset = 0.08 + 0.18 * hash1(i * 2.9);       // gaps between blocks
  if (f < inset || f > 1.0 - inset * 0.5) top = 0.35 + 0.4 * hash1(i * 5.5);
  if (hash1(i * 6.7 + 1.0) > 0.7 && abs(f - 0.5) < 0.18) top += 0.45;      // a stepped roof
  cellId = i;
  return top;
}
/**
 * The night sky along d (detail 0: gradient and glow; 1: + skyline and its windows; 2: + stars).
 * The probe can turn (uPanoYaw, turns) and lower (uPanoTilt, half-turns) it for the contrast sweep.
 */
vec3 skyProc(vec3 d, int detail){
  float az = atan(d.x, -d.z) + uPanoYaw * 6.2831853;
  az = mod(az + 3.14159265, 6.2831853) - 3.14159265;
  float el = asin(clamp(d.y, -1.0, 1.0)) - uPanoTilt * 3.14159265;
  float h = max(el, 0.0);
  vec3 c = mix(HORIZ, MID, smoothstep(0.0, 0.18, h));
  c = mix(c, HIGH, smoothstep(0.14, 0.6, h));
  c = mix(c, ZEN, smoothstep(0.55, 1.35, h));
  float m = skylineMask(az);
  c = mix(c, GLOWC, exp(-h * 11.0) * 0.45 * m);
  if (detail >= 2) {
    // stars: one candidate per cell of the unit sphere, steady; fewer low in the glow
    vec3 dd = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
    vec3 p = dd * 150.0, cell = floor(p);
    float s = hash2(cell.xy + cell.z * 7.31);
    if (s > 0.962) {
      vec3 sp = cell + vec3(hash1(s * 91.0), hash1(s * 37.0), hash1(s * 53.0));
      float r = length(p - sp);
      float b = (1.0 - smoothstep(0.05, 0.2, r)) * (0.35 + 0.65 * hash1(s * 13.0));
      c += STAR * b * smoothstep(0.10, 0.35, h);
    }
  }
  if (detail >= 1 && m > 0.0) {
    float azd = degrees(az) + 180.0, eld = degrees(el), id;
    float top = skylineTop(azd, id) * m;
    float far = 0.25 + 0.15 * sin(az * 9.0);          // the far shore under the blocks
    top = max(top, far * m);
    if (eld < top && eld > -0.2) {
      vec3 b = mix(SKYLINE, HORIZ * 0.45, 0.25 * smoothstep(0.0, top, eld));
      // lit windows: a grid on each block, a few lit (static: the skyline is part of the sky)
      vec2 win = vec2(azd / 0.16, eld / 0.22);
      vec2 wi = floor(win), wf = fract(win);
      float lit = step(0.8, hash2(wi + id * 13.0)) * step(0.25, wf.x) * step(wf.x, 0.75) * step(0.3, wf.y) * step(wf.y, 0.75);
      lit *= step(0.5, eld) * step(eld, top - 0.12);
      b = mix(b, WINDOW * (0.55 + 0.45 * hash2(wi * 1.3)), lit * 0.85);
      c = b;
    }
  }
  return c;
}
/** Equirect lookup: north (-Z) at the image centre, east to the right, zenith at the top; the probe's turn and tilt. */
vec2 panoUv(vec3 d){
  return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5 + uPanoYaw, clamp(acos(clamp(d.y, -1.0, 1.0)) / 3.14159265 - uPanoTilt, 0.001, 0.999));
}
/** The design eye the panorama was painted from (theme.json viewpoint.panoramaEyeHeight). */
const vec3 EYE0 = vec3(0.0, 1.6, 0.0);
/** A point on the ground plane y = 0 -> its panorama texel seen from the design eye, so the painted terrace stays put in VR. */
vec2 groundUv(vec3 w){ vec3 d = normalize(vec3(w.x, 0.0, w.z) - EYE0); return vec2(atan(d.x, -d.z) / 6.2831853 + 0.5 + uPanoYaw, acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
/** The sky along d: the panorama when there is one, else the procedural night sky. */
vec3 skyAt(vec3 d, int detail){
  if (uHasPano > 0.5) return texture2D(uPano, panoUv(d)).rgb;
  return skyProc(d, detail);
}
// Environment for glass and balloons: the sky above (no stars, no skyline), the dark harbour below.
vec3 env(vec3 d){
  vec3 s = skyAt(vec3(d.x, max(d.y, 0.0), d.z), 0);
  float g = clamp(-d.y, 0.0, 1.0);
  vec3 body = mix(HARBOUR * 0.8, DEEP, smoothstep(0.12, 0.6, g));
  return mix(s, body, smoothstep(0.0, 0.09, g));
}
`;

// The sky and the harbour in every direction from the eye. Drawn on the runtime's sky sphere (behind
// everything) and on the near water disc (the same shading, so they meet seamlessly).
export const FS_BG = COMMON + `
uniform sampler2D uNoise;
varying vec3 vWorld;
void main(){
  vec3 d = normalize(vWorld - uCamPos);
  // With the head under the water plane (VR), a dim harbour blue.
  if (uCamPos.y < 0.0) {
    float up = smoothstep(-0.5, 0.9, d.y);
    gl_FragColor = vec4(mix(DEEP * 0.7, HARBOUR * 0.9, up), 1.0); return;
  }
  if (uHasPano > 0.5) {
    // The panorama: the sky above its horizon (the probe may tilt it); below, the painted terrace,
    // parapet and far harbour, ray-cast onto y = 0 and looked up from the design eye, so the terrace
    // is pinned in the world (seen from the design eye it is the panorama itself).
    vec2 su = panoUv(d);
    if (su.y <= 0.5 || d.y >= 0.0) { gl_FragColor = vec4(texture2D(uPano, su).rgb, 1.0); return; }
    float tp = -uCamPos.y / min(d.y, -1e-4);
    gl_FragColor = vec4(texture2D(uPano, groundUv(uCamPos + d * tp)).rgb, 1.0); return;
  }
  if (d.y >= 0.0) { gl_FragColor = vec4(skyAt(d, 2), 1.0); return; }
  float t = -uCamPos.y / min(d.y, -1e-4);
  vec2 p = uCamPos.xz + d.xz * t;
  vec4 n1 = texture2D(uNoise, p * 0.085 + vec2(0.010, 0.006) * uTime);
  vec4 n2 = texture2D(uNoise, p * 0.19 + vec2(-0.008, 0.012) * uTime);
  float fade = 1.0 / (1.0 + t * 0.07);
  vec2 g = (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.7;
  vec3 N = normalize(vec3(g.x * 0.30 * fade, 1.0, g.y * 0.30 * fade));
  vec3 R = reflect(d, N); R.y = max(R.y, 0.0);
  float ndv = max(dot(N, -d), 0.0);
  float fr = min(0.04 + 0.96 * pow(1.0 - ndv, 5.0), 0.85);
  vec3 sk = skyAt(R, 1);                          // the skyline's lights shimmer in the water
  vec3 body = mix(HARBOUR * 0.55, DEEP, smoothstep(4.0, 40.0, t));
  vec3 w = mix(body, sk * 1.05, fr);
  float sp = smoothstep(0.5, 0.88, n2.a) * smoothstep(0.15, 0.6, n1.b + n1.a * 0.5);
  float tw = 0.45 + 0.55 * sin(uTime * 4.0 + dot(floor(p * 23.0), vec2(12.9898, 78.233)));
  w += PALEGOLD * sp * max(tw, 0.0) * 0.55 * fade;   // gold flecks: the city's light on the ripples
  gl_FragColor = vec4(w, 1.0);
}`;

export const FS_GLASS = COMMON + `
uniform float uProg; uniform float uHead; uniform float uHover; uniform float uFlash; uniform float uBand;
uniform float uAlpha; uniform float uMode; uniform float uRefl; uniform float uBase; uniform float uPx; uniform float uTube; uniform float uSink;
uniform float uFloor;   // the target's own water height (its contact plane, runtime menuPlace)
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;
void main(){
  float wy = vWorld.y - uFloor;
  if (uRefl > 0.5 && wy > 0.0) discard;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float rim = 1.0 - ndv;
  float fr = 0.05 + 0.95 * pow(rim, 3.0);
  vec3 R = reflect(-V, N);
  vec3 T = normalize(-V - (N - ndv * V) * 1.35);   // ball-lens: the world seen upside down
  vec3 col = mix(env(T) * vec3(0.95, 0.95, 1.0), env(R), fr);
  // night glass: a champagne edge so the glass reads against the dark sky
  col += CHAMP * 0.55 * pow(rim, 2.2);
  float a = mix(uBase, 1.0, smoothstep(0.18, 0.92, rim));

  // progress: a band of gold light travelling around the glass
  float ang = atan(vLocal.x, vLocal.y);
  float a01 = uMode > 1.5 ? clamp((ang + 1.5708) / 3.14159, 0.0, 1.0) : fract(ang / 6.2831853 + 1.0);
  float mask = uMode < 0.5 ? smoothstep(0.30, 0.62, vLocal.z / uTube) : smoothstep(0.30, 0.42, rim) * (1.0 - smoothstep(0.62, 0.80, rim));
  if (uMode > 1.5) mask *= step(0.0, vLocal.y);
  float on = step(0.0001, uProg) * uBand;
  float lit = on * (1.0 - smoothstep(uProg - 0.004, uProg + 0.004, a01));
  float head = on * step(uProg, 0.985) * exp(-pow((a01 - uProg) * 28.0, 2.0)) * step(a01, uProg + 0.03);
  float lap = step(0.0001, uHead) * exp(-pow((a01 - uHead) * 14.0, 2.0));
  vec3 goldlit = uMode < 0.5 ? col * 0.25 + GOLD * 0.95 : GOLD * 1.05 + col * 0.12;
  col = mix(col, goldlit, lit * mask);
  col += GOLD * 0.18 * lit * (1.0 - mask);
  col += vec3(1.0, 0.95, 0.82) * (head * 1.3 + lap) * mask;
  col = mix(col, INK, on * (1.0 - lit) * mask * 0.25);                // the track still to fill
  a = max(a, max(lit * 0.92, on * 0.30) * mask);
  a = max(a, min(head + lap, 1.0) * mask);

  col += PALEGOLD * 0.45 * uHover * smoothstep(0.30, 0.9, rim);
  a = max(a, uHover * 0.6 * smoothstep(0.5, 0.95, rim));
  col = mix(col, vec3(1.0, 0.96, 0.86), uFlash * 0.6);
  float sd = max(dot(R, KEYDIR), 0.0);
  float spec = (pow(sd, 260.0) * 2.0 + pow(sd, 24.0) * 0.12) * (uMode > 1.5 ? smoothstep(0.55, 0.75, vLocal.y) : 1.0);

  float under = step(wy, 0.0) * (1.0 - uRefl);
  col = mix(col, mix(HARBOUR, col, 0.35), under);
  a *= mix(1.0, 0.5 * clamp(1.0 + wy / uSink, 0.0, 1.0), under);   // deeper = gone
  float men = (1.0 - uRefl) * exp(-pow(wy / (uPx * 2.2), 2.0));
  col = mix(col, CHAMP, men * 0.8); a = max(a, men * 0.8);
  if (uRefl > 0.5) col = mix(col, HARBOUR, 0.3) * 0.9;
  a *= uAlpha;
  gl_FragColor = vec4(col * a + PALEGOLD * spec * uAlpha * (1.0 - under) * (1.0 - uRefl * 0.6), a);
}`;

// Reflections on the water: a champagne rim of light and the gold progress band.
export const FS_REFL = COMMON + `
uniform float uProg; uniform float uMode; uniform float uHover; uniform float uFade; uniform float uAlpha; uniform float uFloor;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;
void main(){
  float wy = vWorld.y - uFloor;
  if (wy > 0.0 || uAlpha <= 0.0) discard;
  float fade = exp(wy / uFade);
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float rim = 1.0 - abs(dot(N, V));
  float ang = atan(vLocal.x, vLocal.y);
  float a01 = uMode > 1.5 ? clamp((ang + 1.5708) / 3.14159, 0.0, 1.0) : fract(ang / 6.2831853 + 1.0);
  float lit = step(0.0001, uProg) * (1.0 - step(uProg, a01));
  float band = uMode < 0.5 ? 1.0 : smoothstep(0.3, 0.5, rim);
  vec3 col = mix(CHAMP * 0.85, GOLD, lit * band);
  float a = (smoothstep(0.2, 0.95, rim) * (0.45 + 0.35 * uHover) + lit * band * 0.28) * 0.36 * fade * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;

export const FS_TEX = COMMON + `
uniform sampler2D uTex; uniform float uAlpha; uniform float uSink; uniform float uFloor;
varying vec2 vUv; varying vec3 vWorld;
void main(){
  vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
  float under = clamp((uFloor - vWorld.y) / uSink, 0.0, 1.0);          // sinking into the harbour
  vec3 c = mix(t.rgb, HARBOUR, min(under * 4.0, 1.0) * 0.6);
  float a = t.a * uAlpha * (1.0 - under);
  if (a < 0.01) discard;
  gl_FragColor = vec4(c * a, a);
}`;

export const FS_RIPPLE = COMMON + `
uniform float uW; uniform float uAlpha;
varying vec3 vLocal;
void main(){
  float d = length(vLocal.xz);
  if (d > 1.0) discard;
  float ring = exp(-pow((d - 0.78) / uW, 2.0));
  float sh = exp(-pow((d - 0.78 + uW * 2.3) / uW, 2.0));
  float a = uAlpha * 0.7;
  gl_FragColor = vec4(CHAMP * ring * a * 0.9, (ring * 0.7 + sh * 0.12) * a);
}`;

export const FS_DROP = COMMON + `
uniform float uAlpha;
varying vec2 vUv;
void main(){
  vec2 q = vUv * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float edge = smoothstep(0.45, 1.0, d);
  vec3 col = mix(CHAMP, mix(HARBOUR, GOLD, 0.35), edge * 0.8);
  float hl = smoothstep(0.38, 0.0, length(q - vec2(-0.32, 0.36)));
  col = mix(col, vec3(1.0), hl);
  float a = (0.5 + 0.5 * edge) * (1.0 - smoothstep(0.9, 1.0, d)) * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;

export const FS_WRIST = COMMON + `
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
  vec3 body = mix(CHAMP, mix(PALEGOLD, GOLD, 0.35), gy);
  float hl = smoothstep(0.20, 0.0, length(q - vec2(-0.30, 0.32)));
  body = mix(body, vec3(1.0), hl);
  float dotc = 1.0 - smoothstep(0.075, 0.075 + aa, d);          // the exact wrist point
  vec3 rimC = mix(INK, GOLD, uActive);
  vec3 col = mix(CHAMP, rimC, rim);
  col = mix(col, body, inner);
  col = mix(col, INK, dotc * inner);
  float a = mix(halo * 0.92, 1.0, rim);
  a = mix(a, 0.62, inner); a = max(a, max(hl * inner, dotc * 0.9));
  a *= uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;

// ---------------------------------------------------------------------------
// The terrace floor under the athlete: a round slab of pavers (top at y = 0, radius 1 m) with a
// subtle gold rim. It never rotates. Lit by the night sky and the warm city glow from the north.
// ---------------------------------------------------------------------------
export const FS_FLOOR = COMMON + `
varying vec3 vWorld; varying vec3 vNormal;
uniform float uRadius; uniform float uRim;
const vec3 TILE = ${glv(C.floorTile)}; const vec3 GROUT = ${glv(C.floorGrout)};
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float r = length(vWorld.xz);
  float side = 1.0 - smoothstep(0.5, 0.8, N.y);
  // pavers: rings 0.22 m wide, cut radially into roughly square stones, joints of dark grout
  float ring = r / 0.22, ri = floor(ring);
  float n = max(1.0, floor(6.2831853 * (ri + 0.5) * 0.22 / 0.26));
  float az = atan(vWorld.x, -vWorld.z) / 6.2831853 + 0.5 + hash1(ri) * 0.37;
  float si = ri < 0.5 ? 0.0 : mod(floor(az * n), n);           // stone index, continuous across the wrap
  float jr = min(fract(ring), 1.0 - fract(ring)) * 0.22, ja = min(fract(az * n), 1.0 - fract(az * n)) * 6.2831853 * r / n;
  float joint = 1.0 - smoothstep(0.004, 0.009, min(jr, ri < 0.5 ? 1.0 : ja));
  // over the panorama the pavers take the painted paving's colour just outside the slab (the
  // painting's own nadir has a swirl, so the slab keeps its own clean pavers)
  vec3 tileC = TILE, groutC = GROUT;
  if (uHasPano > 0.5) {
    vec3 pv = vec3(0.0);
    for (int k = 0; k < 6; k++) { float a = float(k) * 1.0472 + 0.5; pv += texture2D(uPano, groundUv(vec3(sin(a) * 1.3, 0.0, -cos(a) * 1.3))).rgb; }
    tileC = pv / 6.0 * 1.06; groutC = tileC * 0.55;
  }
  vec3 tile = tileC * (0.90 + 0.14 * hash2(vec2(ri, si)));
  vec3 c = mix(tile, groutC, joint * (uHasPano > 0.5 ? 0.6 : 1.0));
  // light: cool sky from above, the warm city glow from the north, a faint gold sheen from the rim
  float north = clamp(-vWorld.z / max(r, 1e-3), 0.0, 1.0);
  if (uHasPano < 0.5) c *= 0.62 + 0.25 * N.y + 0.13 * north;
  c += GOLD * 0.10 * smoothstep(uRim - 0.25, uRim, r);
  // the gold rim: a thin metal band on the top edge and down the side
  float rimBand = smoothstep(uRim - 0.006, uRim, r);
  vec3 R = reflect(-V, N);
  float sh = pow(max(dot(R, KEYDIR), 0.0), 12.0);
  vec3 gold = GOLD * (0.55 + 0.25 * max(N.y, 0.0)) + PALEGOLD * sh * 0.6;
  c = mix(c, gold, max(rimBand, side * 0.85));
  gl_FragColor = vec4(c, 1.0);
}`;

// ---------------------------------------------------------------------------
// Balloons (verb pop): abstract foil spheres in gold and champagne, no faces or markings.
// uColor is the foil colour; uPopT >= 0 runs the pop (the skin flashes and vanishes in 0.09 s).
// ---------------------------------------------------------------------------
export const FS_BALLOON = COMMON + `
uniform vec3 uColor; uniform float uAlpha; uniform float uPopT;
varying vec3 vWorld; varying vec3 vNormal;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  vec3 R = reflect(-V, N);
  float diff = 0.35 + 0.65 * max(dot(N, KEYDIR), 0.0);
  vec3 col = uColor * (0.28 + 0.55 * diff) + env(R) * uColor * 0.9;
  float sd = max(dot(R, KEYDIR), 0.0);
  col += vec3(1.0, 0.97, 0.9) * (pow(sd, 80.0) * 1.1 + pow(sd, 10.0) * 0.12);
  col += uColor * 0.35 * pow(1.0 - ndv, 3.0);                    // foil rim
  float a = uAlpha;
  if (uPopT >= 0.0) { float k = clamp(uPopT / 0.09, 0.0, 1.0); col = mix(col, vec3(1.0, 0.97, 0.9), 0.6 * (1.0 - k)); a *= 1.0 - k; }
  if (a <= 0.003) discard;
  gl_FragColor = vec4(col * a, a);
}`;

// The pop burst in one draw call (frutiger-aqua's bubble burst): confetti flecks laid out on the
// balloon's former outline drift outward, sag, shrink and fade; plus a faint expanding ring.
// Per quad: aPosition = (angle, start radius / R, size / diameter), aNormal = (colour, life, ring?).
export const VS_BURST = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_viewProjection;
uniform vec3 uCentre; uniform vec3 uRight; uniform vec3 uUp; uniform float uR; uniform float uT;
varying vec2 vUv; varying vec3 vCol; varying float vA; varying float vKind;
void main(){
  vUv = aUv0; vKind = aNormal.z;
  vec2 q = aUv0 * 2.0 - 1.0;
  vec3 w;
  if (aNormal.z > 0.5) {
    float k = clamp(uT / 0.25, 0.0, 1.0);
    float s = uR * mix(1.0, 1.5, 1.0 - pow(1.0 - k, 3.0)) / 0.9;
    w = uCentre + (uRight * q.x + uUp * q.y) * s;
    vA = 0.35 * (1.0 - k); vCol = ${glv(C.champagne)};
  } else {
    float ang = aPosition.x, td = uT - 0.05;
    float age = clamp(td / aNormal.y, 0.0, 1.0);
    float k = pow(1.0 - age, 2.0);
    float sp = 0.6 + 0.6 * fract(sin(ang * 91.7) * 43758.5);
    float t = max(td, 0.0);
    vec3 c = uCentre + (uRight * cos(ang) + uUp * sin(ang)) * uR * (aPosition.y + sp * t * 2.0);
    c.y -= 0.9 * uR * t * t;
    w = c + (uRight * q.x + uUp * q.y) * uR * 2.0 * aPosition.z * (0.5 + 0.5 * k);
    vA = k * step(0.0, td) * step(age, 0.999);
    float ci = aNormal.x;
    vCol = ci < 0.5 ? ${glv(C.gold)} : ci < 1.5 ? ${glv(C.champagne)} : ci < 2.5 ? vec3(1.0) : ${glv(C.paleGold)};
  }
  gl_Position = matrix_viewProjection * vec4(w, 1.0);
}`;
export const FS_BURST = `
varying vec2 vUv; varying vec3 vCol; varying float vA; varying float vKind;
void main(){
  vec2 q = vUv * 2.0 - 1.0;
  float r = length(q);
  if (r > 1.0 || vA <= 0.0) discard;
  float a; vec3 c;
  if (vKind > 0.5) { a = exp(-pow((r - 0.9) / 0.03, 2.0)) * vA; c = vCol; }
  else { a = (1.0 - smoothstep(0.55, 0.75, max(abs(q.x), abs(q.y) * 1.6))) * vA; c = vCol; }   // a small paper fleck
  gl_FragColor = vec4(c * a, a);
}`;

// ---------------------------------------------------------------------------
// String-light twinkle over the painted east quay (anything that moves is not in the skybox): one
// merged mesh of small warm additive glows, one over each painted festoon bulb (index.js
// QUAY_LIGHTS), each breathing and flickering on its own. Over the panorama only.
// ---------------------------------------------------------------------------
export const VS_TWINKLE = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_viewProjection;
varying vec2 vUv; varying float vSeed;
void main(){ vUv = aUv0; vSeed = aNormal.z; gl_Position = matrix_viewProjection * vec4(aPosition, 1.0); }`;
export const FS_TWINKLE = `
uniform float uTime; uniform float uAlpha;
varying vec2 vUv; varying float vSeed;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main(){
  vec2 q = (vUv - 0.5) * 2.0; float r = dot(q, q); if (r > 1.0) discard;
  float t = uTime + vSeed * 97.0;
  float b = 0.35 + 0.65 * n1(t * 0.6) * n1(t * 2.3 + 5.0);       // slow breathing, a quicker twinkle on top
  float a = (exp(-r * 4.0) - 0.0183) * b * 0.55 * uAlpha;
  gl_FragColor = vec4(vec3(1.0, 0.80, 0.45) * a, 0.0);
}`;
