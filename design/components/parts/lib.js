// Shared state and small helpers for component builders. gallery.js fills `lib` at boot (after both
// themes have loaded), so a builder can use the themes' shader sets, the aqua sky textures and the
// prototype content without loading anything itself.
//
//   lib.pc                       the PlayCanvas module (the same one the themes get as ctx.pc)
//   lib.aero.SH                  frutiger-aero makeShaders() result (VS, FS_PANEL, FS_BUBBLE, FS_DROP, FS_RING, ...)
//   lib.aqua.sky / skyLo         frutiger-aqua sky photo textures (its glass shaders sample them)
//   lib.content                  { lists, art: [imgs of playlist 0, imgs of playlist 1], songs: [imgs] }
import * as AQ from '@aerobeat/theme-aqua/shaders.js';

export const lib = { pc: null, aero: { SH: null, font: 'Selawik' }, aqua: { sky: null, skyLo: null, font: 'Aqua Sans' }, content: null };

export const DEG = Math.PI / 180;
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** Moves `cur` toward `target` with a first-order lag (rate per second). */
export const approach = (cur, target, dt, rate = 10) => cur + (target - cur) * Math.min(1, dt * rate);

export function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d');
  g.scale(S, S);
  draw(g);
  return c;
}

/** A frutiger-aero material on the theme's own vertex shader (as its index.js material() does). */
export function aeroMat(name, fs, { blend = true, depthTest = true, depthWrite = false, params = {} } = {}) {
  const pc = lib.pc;
  const m = new pc.ShaderMaterial({ uniqueName: 'cg-fa-' + name, vertexGLSL: lib.aero.SH.VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = depthTest; m.depthWrite = depthWrite; m.cull = pc.CULLFACE_NONE;
  for (const [k, v] of Object.entries({ uWob: 0, uAlpha: 1, ...params })) m.setParameter(k, v);
  m.update();
  return m;
}

/** A frutiger-aqua material (as its index.js material() does, with the sky textures bound). */
export function aquaMat(name, fs, { blend = true, depthWrite = false, cull = null, params = {} } = {}) {
  const pc = lib.pc;
  const m = new pc.ShaderMaterial({ uniqueName: 'cg-ha-' + name, vertexGLSL: AQ.VS, fragmentGLSL: fs,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  if (blend) m.blendType = pc.BLEND_PREMULTIPLIED;
  m.depthTest = true; m.depthWrite = depthWrite; m.cull = cull ?? pc.CULLFACE_NONE;
  for (const [k, v] of Object.entries({ uWob: 0, uAlpha: 1, uSink: 1000, uFloor: 0, uSky: lib.aqua.sky, uSkyLo: lib.aqua.skyLo, ...params })) m.setParameter(k, v);
  m.update();
  return m;
}

// A plain textured quad (gallery VR controls, the train sprite): premultiplied, canvas v runs top-down.
const VS_PLAIN = `
attribute vec3 aPosition; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec2 vUv;
void main(){ vUv = aUv0; gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0); }`;
const FS_PLAIN = `
uniform sampler2D uTex; uniform float uAlpha; uniform float uBias;
varying vec2 vUv;
void main(){
  vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y), uBias);
  float a = t.a * uAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(t.rgb * a, a);
}`;
export function plainMat(tex, { depthTest = true, bias = 0 } = {}) {
  const pc = lib.pc;
  const m = new pc.ShaderMaterial({ uniqueName: 'cg-plain', vertexGLSL: VS_PLAIN, fragmentGLSL: FS_PLAIN,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = depthTest; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
  m.setParameter('uTex', tex); m.setParameter('uAlpha', 1); m.setParameter('uBias', bias);
  m.update();
  return m;
}

/** Turns an entity (a +Z-facing quad) to face a point, upright (no roll). */
export function faceToward(e, target) {
  const p = e.getPosition();
  e.lookAt(2 * p.x - target.x, 2 * p.y - target.y, 2 * p.z - target.z);
}
