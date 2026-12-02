// GLSL for the frutiger-aqua theme, copied unchanged from
// aerobeat-web-assembly design/style-comps/helvetica-aqua/index.html.
// All unlit and cheap: sky photo + analytic sea, glass, reflections, ripples, drops, wrist droplets.
//
// 360 degrees (menu theme contract v2): every view direction comes from the eye that renders it
// (PlayCanvas's per-eye view_position, so VR stereo is right), and the sky photo is mapped once
// around the full circle (one sun), from the horizon to the zenith.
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

// The sky photo is the upper half of an equirectangular panorama: u = 0..1 is one full turn,
// v = 0 the zenith and v = 1 the horizon. uYaw turns it (and slowly drifts the clouds).
export const COMMON = `
uniform float uTime; uniform vec3 view_position; uniform sampler2D uSky; uniform sampler2D uSkyLo; uniform float uYaw;
#define uCamPos view_position
const vec3 LAGOON = ${glv(C.lagoon)}; const vec3 SHALLOW = ${glv(C.shallow)};
const vec3 INK = ${glv(C.ink)}; const vec3 SUNC = ${glv(C.sun)}; const vec3 DEEP = ${glv(C.deep)};
const vec3 SUNDIR = vec3(-0.389, 0.719, 0.576);   // the photo's sun: 46 deg up, behind-left (south-west)
vec3 grade(vec3 c){
  c = pow(c, vec3(1.18));
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(l), c, 1.32);
  return c * vec3(1.06, 1.10, 1.14);
}
vec3 skyTexS(sampler2D tex, vec3 d){
  float az = atan(d.x, -d.z);
  float el = asin(clamp(d.y, 0.0, 1.0));
  float u = az / 6.2831853 + uYaw;
  float v = clamp(1.0 - el * (2.0 / 3.14159265), 0.003, 0.997);
  return grade(texture2D(tex, vec2(u, v)).rgb);
}
vec3 skyTex(vec3 d){ return skyTexS(uSky, d); }
vec3 skyLo(vec3 d){ return skyTexS(uSkyLo, d); }
// Environment for glass: the photographed sky above, analytic shallow sea below.
vec3 env(vec3 d){
  vec3 s = skyLo(vec3(d.x, max(d.y, 0.0), d.z));
  float g = clamp(-d.y, 0.0, 1.0);
  vec3 body = mix(LAGOON, SHALLOW, smoothstep(0.12, 0.6, g));
  return mix(s, body * 1.04, smoothstep(0.0, 0.09, g));
}
`;

// The sea and sky in every direction from the eye. Drawn on the runtime's sky sphere (behind
// everything) and on the near water mesh (the same shading, so they meet seamlessly).
export const FS_BG = COMMON + `
uniform sampler2D uNoise;
varying vec3 vWorld;
void main(){
  vec3 d = normalize(vWorld - uCamPos);
  // The sea is the fixed plane y = 0, ray-cast from the eye that renders it. With the head under
  // it (VR), the view is underwater: the bright surface above, the sea fading to deep below.
  if (uCamPos.y < 0.0) {
    float up = smoothstep(-0.5, 0.9, d.y);
    vec3 uw = mix(DEEP * 0.55, LAGOON * 0.9, up);
    uw += vec3(0.75, 1.0, 0.95) * pow(max(d.y, 0.0), 6.0) * 0.45;     // the light through the surface
    gl_FragColor = vec4(uw, 1.0); return;
  }
  if (d.y >= 0.0) { gl_FragColor = vec4(skyTex(d), 1.0); return; }
  float t = -uCamPos.y / min(d.y, -1e-4);
  vec2 p = uCamPos.xz + d.xz * t;
  vec4 n1 = texture2D(uNoise, p * 0.085 + vec2(0.010, 0.006) * uTime);
  vec4 n2 = texture2D(uNoise, p * 0.19 + vec2(-0.008, 0.012) * uTime);
  float fade = 1.0 / (1.0 + t * 0.07);
  vec2 g = (n1.rg - 0.5) * 0.9 + (n2.rg - 0.5) * 0.7;
  vec3 N = normalize(vec3(g.x * 0.42 * fade, 1.0, g.y * 0.42 * fade));
  vec3 R = reflect(d, N); R.y = max(R.y, 0.0);
  float ndv = max(dot(N, -d), 0.0);
  float fr = min(0.03 + 0.97 * pow(1.0 - ndv, 5.0), 0.82);
  vec3 sk = skyLo(R);
  vec3 body = mix(SHALLOW, LAGOON, smoothstep(3.5, 13.0, t));
  body = mix(body, DEEP, smoothstep(13.0, 70.0, t));
  float caus = smoothstep(0.42, 0.85, n2.b * 0.55 + n1.b * 0.55);
  body += vec3(0.70, 1.0, 0.90) * caus * 0.20 * (1.0 - smoothstep(5.0, 16.0, t));
  vec3 w = mix(body, sk * 1.02, fr);
  float sp = smoothstep(0.45, 0.85, n2.a) * smoothstep(0.15, 0.6, n1.b + n1.a * 0.5);
  float tw = 0.45 + 0.55 * sin(uTime * 5.5 + dot(floor(p * 23.0), vec2(12.9898, 78.233)));
  w += vec3(1.0) * sp * max(tw, 0.0) * 2.2 * (0.45 + 0.55 * fade);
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
  vec3 col = mix(env(T) * vec3(0.90, 1.0, 1.0), env(R), fr);
  float a = mix(uBase, 1.0, smoothstep(0.18, 0.92, rim));

  // progress: a band of sunlight travelling around the glass
  float ang = atan(vLocal.x, vLocal.y);
  float a01 = uMode > 1.5 ? clamp((ang + 1.5708) / 3.14159, 0.0, 1.0) : fract(ang / 6.2831853 + 1.0);
  float mask = uMode < 0.5 ? smoothstep(0.30, 0.62, vLocal.z / uTube) : smoothstep(0.30, 0.42, rim) * (1.0 - smoothstep(0.62, 0.80, rim));
  if (uMode > 1.5) mask *= step(0.0, vLocal.y);
  float on = step(0.0001, uProg) * uBand;
  float lit = on * (1.0 - smoothstep(uProg - 0.004, uProg + 0.004, a01));
  float head = on * step(uProg, 0.985) * exp(-pow((a01 - uProg) * 28.0, 2.0)) * step(a01, uProg + 0.03);
  float lap = step(0.0001, uHead) * exp(-pow((a01 - uHead) * 14.0, 2.0));
  // lit glass keeps its refraction, tinted and brightened like sunlight caught in the tube
  vec3 sunlit = uMode < 0.5 ? col * vec3(1.0, 0.78, 0.36) + SUNC * 0.66 : SUNC * 1.08 + col * 0.12;
  col = mix(col, sunlit, lit * mask);
  col += SUNC * 0.18 * lit * (1.0 - mask);
  col += vec3(1.0, 0.97, 0.88) * (head * 1.3 + lap) * mask;
  col = mix(col, INK, on * (1.0 - lit) * mask * 0.10);                // the track still to fill
  a = max(a, max(lit * 0.92, on * 0.30) * mask);
  a = max(a, min(head + lap, 1.0) * mask);

  col += vec3(0.30, 0.38, 0.40) * uHover * smoothstep(0.30, 0.9, rim);
  a = max(a, uHover * 0.6 * smoothstep(0.5, 0.95, rim));
  col = mix(col, vec3(1.0, 0.98, 0.9), uFlash * 0.6);
  float sd = max(dot(R, SUNDIR), 0.0);
  float spec = (pow(sd, 260.0) * 2.4 + pow(sd, 24.0) * 0.18) * (uMode > 1.5 ? smoothstep(0.55, 0.75, vLocal.y) : 1.0);

  float under = step(wy, 0.0) * (1.0 - uRefl);
  col = mix(col, mix(LAGOON * 1.06, col, 0.35), under);
  a *= mix(1.0, 0.5 * clamp(1.0 + wy / uSink, 0.0, 1.0), under);   // deeper = gone
  float men = (1.0 - uRefl) * exp(-pow(wy / (uPx * 2.2), 2.0));
  col = mix(col, vec3(1.0), men * 0.9); a = max(a, men * 0.85);
  if (uRefl > 0.5) col = mix(col, LAGOON, 0.22) * 0.94;
  a *= uAlpha;
  gl_FragColor = vec4(col * a + vec3(spec) * uAlpha * (1.0 - under) * (1.0 - uRefl * 0.6), a);
}`;

// Reflections on the water: no environment lookups, just a rim of light and the progress band.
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
  vec3 col = mix(vec3(0.80, 0.97, 1.0), SUNC, lit * band);
  float a = (smoothstep(0.2, 0.95, rim) * (0.55 + 0.35 * uHover) + lit * band * 0.28) * 0.42 * fade * uAlpha;
  gl_FragColor = vec4(col * a, a);
}`;

export const FS_TEX = `
uniform sampler2D uTex; uniform float uAlpha; uniform float uSink; uniform float uFloor;
varying vec2 vUv; varying vec3 vWorld;
void main(){
  vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
  float under = clamp((uFloor - vWorld.y) / uSink, 0.0, 1.0);          // sinking into the sea
  vec3 c = mix(t.rgb, ${glv(C.lagoon)}, min(under * 4.0, 1.0) * 0.6);
  float a = t.a * uAlpha * (1.0 - under);
  if (a < 0.01) discard;
  gl_FragColor = vec4(c * a, a);
}`;

export const FS_RIPPLE = `
uniform float uW; uniform float uAlpha;
varying vec3 vLocal;
void main(){
  float d = length(vLocal.xz);
  if (d > 1.0) discard;
  float ring = exp(-pow((d - 0.78) / uW, 2.0));
  float sh = exp(-pow((d - 0.78 + uW * 2.3) / uW, 2.0));
  float a = uAlpha;
  gl_FragColor = vec4(vec3(1.0) * ring * a * 0.95, (ring * 0.75 + sh * 0.16) * a);
}`;

export const FS_DROP = COMMON + `
uniform float uAlpha;
varying vec2 vUv;
void main(){
  vec2 q = vUv * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float edge = smoothstep(0.45, 1.0, d);
  vec3 col = mix(vec3(0.90, 1.0, 1.0), mix(LAGOON, INK, 0.45), edge * 0.85);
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
  vec3 body = mix(vec3(0.90, 1.0, 0.98), mix(LAGOON, vec3(0.80, 0.95, 1.0), 0.30), gy);
  float hl = smoothstep(0.20, 0.0, length(q - vec2(-0.30, 0.32)));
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

// ---------------------------------------------------------------------------
// What surrounds the athlete (src/surroundings.js): Trapper Keeper glass shapes and ambient bubbles
// ---------------------------------------------------------------------------
// The theme's glass with a pastel tint (white = clear); tinted glass is a little more opaque.
export const FS_GLASS_TINT = FS_GLASS.replace('void main(){', 'uniform vec3 uTint;\nvoid main(){')
  .replace('a *= uAlpha;', 'col *= uTint; a = min(1.0, a * mix(1.0, 1.6, step(dot(uTint, vec3(1.0)), 2.95))); a *= uAlpha;');

// Saturated neon edge rods (and their reflection in the sea, uRefl = 1).
export const FS_EDGE = `
uniform vec3 view_position; uniform vec3 uColor; uniform float uRefl; uniform float uAlpha;
varying vec3 vWorld; varying vec3 vNormal;
void main(){
  float wy = vWorld.y;
  if (uRefl > 0.5 && wy > 0.0) discard;
  vec3 V = normalize(view_position - vWorld);
  float ndv = abs(dot(normalize(vNormal), V));
  vec3 col = mix(uColor, vec3(1.0), 0.35 * pow(ndv, 4.0));   // saturated tube, a hot white core facing you
  float a = uAlpha;
  if (uRefl > 0.5) a *= 0.45 * exp(wy / 3.0);
  else if (wy < 0.0) a *= 0.35 * exp(wy * 1.5);                // under the sea
  gl_FragColor = vec4(col * a, a);
}`;

// An ambient bubble: a clear film with a faint aqua iridescence, a bright rim and the sun's glint.
// Under the sea it fades out (it rises out of the water). uPopT >= 0 runs the pop: the film tears
// open from the hit side (uPopDir, world space, across the view), the far side stays as a bright
// crescent with a whitened cut edge (0-0.06 s), then thins to a sliver and is gone (0.12 s).
export const FS_BUBBLE = COMMON + `
uniform float uAlpha; uniform float uPopT; uniform vec3 uPopDir; uniform float uSeed;
varying vec3 vWorld; varying vec3 vNormal;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float r = sqrt(1.0 - ndv * ndv);                       // radius across the disc you see, 0..1
  vec3 R = reflect(-V, N);
  float hue = uSeed + r * 1.3 + N.y * 0.35 + uTime * 0.05;
  vec3 iri = 0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67)));
  iri = mix(vec3(0.75, 1.0, 1.0), iri, 0.38);
  vec3 film = mix(env(R), iri, 0.5);
  float f = mix(0.04, 0.55, pow(r, 7.0));
  float rim = exp(-pow((r - 0.96) / 0.04, 2.0)) * 0.5;
  float sd = max(dot(R, SUNDIR), 0.0);
  float spec = pow(sd, 220.0) * 2.2 + pow(sd, 18.0) * 0.10;
  vec3 col = film * (f + rim) + vec3(spec);
  float a = clamp(f * 0.9 + rim + spec, 0.0, 1.0);
  if (uPopT >= 0.0) {
    float k = clamp(uPopT / 0.06, 0.0, 1.0);
    float cut = 0.4 + k * 2.2;
    vec3 Np = N - V * dot(N, V);                          // the normal across the view
    float from = acos(clamp(dot(Np / max(length(Np), 1e-4), uPopDir), -1.0, 1.0));
    float keep = smoothstep(cut - 0.08, cut + 0.08, from);
    float edge = exp(-pow((from - cut) / 0.22, 2.0));
    float thin = 1.0 - clamp((uPopT - 0.06) / 0.06, 0.0, 1.0);
    float band = exp(-pow((r - 0.93) / (0.05 + 0.07 * thin), 2.0));
    float shell = mix(band, 1.0, 0.25 * (1.0 - k));
    col = (iri * (0.5 + rim) * shell + vec3(1.0) * (edge * band * 1.2 + spec)) * keep * thin;
    a = clamp(shell * (0.45 + rim) + edge * band, 0.0, 1.0) * keep * thin;
    if (uPopT > 0.12) discard;
  }
  float wet = vWorld.y < 0.0 ? 0.3 * exp(vWorld.y * 6.0) : 1.0;
  gl_FragColor = vec4(col, a) * uAlpha * wet;
}`;

// A bubble's pop burst in one draw call: a ring of droplets laid out on the bubble's former outline
// drifts outward, sags a little, shrinks and fades; plus a faint expanding ring. Every quad is
// placed here from uT (seconds since the pop), so the CPU only sets a few uniforms per frame.
// Per quad: aPosition = (angle, start radius / R, size / diameter), aNormal = (colour, life, ring?),
// aUv0 = the quad corner. uRight/uUp span the plane facing the athlete.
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
    float k = clamp(uT / 0.22, 0.0, 1.0);
    float s = uR * mix(1.0, 1.3, 1.0 - pow(1.0 - k, 3.0)) / 0.9;
    w = uCentre + (uRight * q.x + uUp * q.y) * s;
    vA = 0.35 * (1.0 - k); vCol = vec3(1.0);
  } else {
    float ang = aPosition.x, td = uT - 0.12;
    float age = clamp(td / aNormal.y, 0.0, 1.0);
    float k = pow(1.0 - age, 3.0);
    float sp = 0.25 + 0.25 * fract(sin(ang * 91.7) * 43758.5);
    float t = max(td, 0.0);
    vec3 c = uCentre + (uRight * cos(ang) + uUp * sin(ang)) * uR * (aPosition.y + sp * t);
    c.y -= 0.4 * uR * t * t;
    w = c + (uRight * q.x + uUp * q.y) * uR * 2.0 * aPosition.z * (0.4 + 0.6 * k);
    vA = k * step(0.0, td) * step(age, 0.999);
    float ci = aNormal.x;
    vCol = ci < 0.5 ? vec3(1.0) : ci < 1.5 ? vec3(0.70, 0.98, 1.0) : ci < 2.5 ? vec3(0.62, 1.0, 0.88) : vec3(0.85, 0.95, 1.0);
  }
  gl_Position = matrix_viewProjection * vec4(w, 1.0);
}`;
export const FS_BURST = `
varying vec2 vUv; varying vec3 vCol; varying float vA; varying float vKind;
void main(){
  float r = length(vUv * 2.0 - 1.0);
  if (r > 1.0 || vA <= 0.0) discard;
  float a; vec3 c;
  if (vKind > 0.5) { a = exp(-pow((r - 0.9) / 0.03, 2.0)) * vA; c = vec3(1.0); }
  else { a = (1.0 - smoothstep(0.35, 1.0, r)) * vA; c = mix(vCol, vec3(1.0), 1.0 - smoothstep(0.0, 0.5, r)); }
  gl_FragColor = vec4(c * a, a);
}`;

// ---------------------------------------------------------------------------------------------
// Batched glass shapes (src/surroundings.js): every Trapper Keeper shape in one static mesh per
// material, so 28 shapes cost 4 draw calls (glass, its sea reflection, edges, their reflection)
// instead of about 60. Each vertex carries its shape's index (aShape.x) and per-shape values; the
// shape's world position and scale (uShapePos[i]: xyz, w = scale) and rotation (uShapeRot[i], a
// quaternion) are read every frame from the shape's entities, so the scripted tumble and the
// runtime's spin move it exactly as before. uMirror = 1 draws the reflection in the sea plane y = 0.
// ---------------------------------------------------------------------------------------------
export const SHAPES_MAX = 32;
export const VS_SHAPES = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0; attribute vec4 aShape; attribute vec4 aExtra;
uniform mat4 matrix_viewProjection;
uniform vec4 uShapePos[${SHAPES_MAX}]; uniform vec4 uShapeRot[${SHAPES_MAX}]; uniform float uMirror;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUv; varying vec3 vLocal; varying vec4 vShape; varying vec4 vExtra;
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  int i = int(aShape.x + 0.5);
  vec4 P = uShapePos[i], Q = uShapeRot[i];
  vec3 w = P.xyz + qrot(Q, aPosition * P.w), n = qrot(Q, aNormal);
  if (uMirror > 0.5) { w.y = -w.y; n.y = -n.y; }
  vWorld = w; vLocal = aPosition; vUv = aUv0; vNormal = normalize(n); vShape = aShape; vExtra = aExtra;
  gl_Position = matrix_viewProjection * vec4(w, 1.0);
}`;
// glass: aShape = (index, base, px, sink), aExtra = tint (white for clear glass: the tint shader
// then draws exactly as FS_GLASS)
export const FS_SHAPE_GLASS = FS_GLASS_TINT
  .replace('uniform float uAlpha; uniform float uMode; uniform float uRefl; uniform float uBase; uniform float uPx; uniform float uTube; uniform float uSink;',
    'uniform float uAlpha; uniform float uMode; uniform float uRefl; uniform float uTube;\nvarying vec4 vShape; varying vec4 vExtra;\n#define uBase vShape.y\n#define uPx vShape.z\n#define uSink vShape.w')
  .replace('uniform vec3 uTint;', '#define uTint vExtra.rgb');
// reflection: aShape = (index, fade, 0, 0)
export const FS_SHAPE_REFL = FS_REFL
  .replace('uniform float uFade; ', '')
  .replace('varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal;', 'varying vec3 vWorld; varying vec3 vNormal; varying vec3 vLocal; varying vec4 vShape;\n#define uFade vShape.y');
// edges: aExtra = (colour, alpha)
export const FS_SHAPE_EDGE = FS_EDGE
  .replace('uniform vec3 uColor;', 'varying vec4 vExtra;\n#define uColor vExtra.rgb\n')
  .replace('float a = uAlpha;', 'float a = uAlpha * vExtra.a;');
