// aurora: a faint animated aurora band low in the north sky (theme kit component).
//
// Real geometry, not the skybox: a curved band mesh 420 m away spanning bearings -70 to 70 degrees
// (north centred) and elevations 10 to 35 degrees, drawn on the world layer just after the sky
// (draw order 3), additive and faint. One draw call, 2 x 48 x 4 triangles. The curtain (folds,
// drifting rays, green foot and violet top, fading at its ends) is all in the fragment shader; JS
// advances one phase and eases two numbers per frame. Needs the theme's view.farClip >= 450 m.
//
// States:
//   calm    dim, slow drift, soft rays
//   active  brighter, faster folds and rays, a pulse that rolls along the band
import { createOwner, resolvePalette, rgb, dirAt, shaderMaterial, geometryCost, approach } from './common.js';

export const AURORA_STATES = Object.freeze(['calm', 'active']);
/** Where the band sits: bearings and elevations (deg), distance (m). */
export const AURORA_BAND = Object.freeze({ b0: -70, b1: 70, e0: 10, e1: 35, R: 420 });

const VS = `
attribute vec3 aPosition; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec2 vUv;
void main(){ vUv = aUv0; gl_Position = matrix_viewProjection * (matrix_model * vec4(aPosition, 1.0)); }`;
const FS = `
uniform float uPhase, uAlpha, uActive;
uniform vec3 uFoot, uTop;
varying vec2 vUv;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main(){
  float x = vUv.x, y = vUv.y, t = uPhase;
  // the curtain's lower edge folds slowly; the band is a ribbon about half the mesh height
  float fold = 0.10 * sin(x * 7.0 + t * 0.35) + 0.05 * sin(x * 19.0 - t * 0.6) + 0.03 * sin(x * 41.0 + t * 1.1) * uActive;
  float yy = y - 0.08 - fold - 0.12 * (1.0 - x) * x;
  float foot = smoothstep(-0.03, 0.05, yy) * (1.0 - smoothstep(0.06, 0.75, yy));
  // vertical rays drifting along the band
  float rays = 0.45 + 0.55 * n1(x * 160.0 + t * 1.6) * n1(x * 47.0 - t * 0.7);
  rays = mix(rays, rays * rays * 1.6, uActive);
  // active: a brighter pulse rolling west to east
  float pulse = 1.0 + uActive * 0.8 * smoothstep(0.75, 1.0, sin(x * 6.2832 * 1.5 - t * 0.9) * 0.5 + 0.5);
  float ends = smoothstep(0.0, 0.2, x) * (1.0 - smoothstep(0.8, 1.0, x));
  float a = foot * rays * ends * pulse * uAlpha;
  vec3 col = mix(uFoot, uTop, smoothstep(0.05, 0.6, yy));
  gl_FragColor = vec4(col * a, 0.0);       // additive (premultiplied with alpha 0)
}`;

const TARGET = { calm: { alpha: 0.28, active: 0, speed: 0.25 }, active: { alpha: 0.55, active: 1, speed: 0.8 } };

/**
 * @param {object} ctx menu theme context
 * @param {{palette?: string | object, order?: number, state?: string}} [options]
 */
export function buildAurora(ctx, options = {}) {
  const pal = resolvePalette(options.palette, 'winter-holidays');
  const own = createOwner(ctx, 'kit-aurora');
  const { b0, b1, e0, e1, R } = AURORA_BAND;
  const NX = 48, NY = 4, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= NX; i++) {
    const s = i / NX, b = b0 + (b1 - b0) * s;
    for (let j = 0; j <= NY; j++) {
      const v = j / NY, [x, y, z] = dirAt(b, e0 + (e1 - e0) * v);
      P.push(x * R, 1.6 + y * R, z * R); N.push(-x, -y, -z); U.push(s, v);
    }
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const a = i * (NY + 1) + j, b = a + NY + 1;
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const [foot, top] = pal.aurora;
  const mat = own.material(shaderMaterial(ctx, 'aurora', VS, FS, {
    params: { uPhase: 0, uAlpha: TARGET.calm.alpha, uActive: 0, uFoot: rgb(foot), uTop: rgb(top) },
  }));
  ctx.addRender(own.root, own.mesh(ctx.mesh(P, N, U, I)), mat, options.order ?? 3);

  let state = options.state ?? 'calm';
  const cur = { ...TARGET[state] };
  let phase = 0;
  own.onFrame((dt) => {
    const t = TARGET[state];
    cur.alpha = approach(cur.alpha, t.alpha, 0.8, dt);
    cur.active = approach(cur.active, t.active, 0.8, dt);
    cur.speed = approach(cur.speed, t.speed, 0.8, dt);
    phase += dt * cur.speed * (ctx.reduced ? 0.4 : 1);
    mat.setParameter('uPhase', phase);
    mat.setParameter('uAlpha', cur.alpha);
    mat.setParameter('uActive', cur.active);
  });

  return {
    root: own.root,
    /** @param {'calm' | 'active'} s */
    setState(s) {
      if (!AURORA_STATES.includes(s)) throw new RangeError(`aurora: unknown state ${s}`);
      state = s;
    },
    settle() { Object.assign(cur, TARGET[state]); },
    get state() { return state; },
    cost: () => geometryCost(own.root),
    dispose: () => own.dispose(),
  };
}

export default {
  id: 'aurora', name: 'Aurora', theme: 'winter-holidays', group: 'sky',
  states: AURORA_STATES, view: { pitch: 18 },
  build: (ctx, options) => buildAurora(ctx, options),
};
