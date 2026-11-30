// GLSL for the helvetica-aqua theme, copied unchanged from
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
