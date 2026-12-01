// snow-particles: snow falling around the athlete, 5-25 m out (theme kit component).
//
// One merged mesh of camera-facing quads: one draw call, two triangles a flake, every flake
// animated in the vertex shader (fall, sway, wrap over the column height, fade near the ground,
// the top and the far edge). JS only advances one fall phase per frame (no allocation), so a state
// change eases speed and density without flakes jumping.
//
// States:
//   light           a third of the flakes, gentle fall
//   heavy           every flake, bigger and a little faster
//   reduced-motion  very slow fall and almost no sway (also used automatically when ctx.reduced is set
//                   and the theme asks for `light`)
import { createOwner, resolvePalette, rgb, rng, shaderMaterial, geometryCost, approach } from './common.js';

export const SNOW_STATES = Object.freeze(['light', 'heavy', 'reduced-motion']);

const VS = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_viewProjection; uniform vec3 view_position;
uniform float uPhase, uSway, uDensity, uSize, uHeight;
varying vec2 vUv; varying float vA;
void main(){
  float seed = aNormal.z, H = uHeight;
  // density: flakes whose rank is above the density are collapsed (the mesh holds the heavy count)
  if (aUv0.y > uDensity) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vA = 0.0; return; }
  float speed = 0.55 + 0.45 * fract(seed * 7.13);
  float y = mod(aPosition.y - uPhase * speed, H);
  vec3 p = vec3(aPosition.x + sin(uPhase * 0.9 + seed * 20.0) * uSway, y, aPosition.z + cos(uPhase * 0.7 + seed * 13.0) * uSway);
  vec3 toC = view_position - p;
  float dist = length(toC);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toC));
  vec3 up = normalize(cross(toC, right));
  // far flakes are drawn a little larger so they still read at 25 m
  float s = uSize * (0.7 + 0.6 * fract(seed * 3.7)) * (1.0 + dist * 0.06);
  p += (right * (aUv0.x * 2.0 - 1.0) + up * (fract(aNormal.x) * 2.0 - 1.0)) * s;
  vUv = vec2(aUv0.x, fract(aNormal.x));
  vA = smoothstep(0.0, 0.6, y) * (1.0 - smoothstep(H - 1.5, H, y)) * (1.0 - smoothstep(22.0, 27.0, dist)) * smoothstep(3.0, 5.0, dist);
  gl_Position = matrix_viewProjection * vec4(p, 1.0);
}`;
const FS = `
uniform vec3 uColor; uniform float uAlpha;
varying vec2 vUv; varying float vA;
void main(){
  float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
  float a = (1.0 - smoothstep(0.2, 1.0, r)) * vA * uAlpha;
  gl_FragColor = vec4(uColor * a, a);
}`;

const TARGET = {
  light: { density: 0.35, speed: 0.55, sway: 0.18, size: 0.022 },
  heavy: { density: 1.0, speed: 0.85, sway: 0.28, size: 0.03 },
  'reduced-motion': { density: 0.35, speed: 0.08, sway: 0.03, size: 0.022 },
};

/**
 * @param {object} ctx menu theme context
 * @param {{palette?: string | object, count?: number, inner?: number, outer?: number, height?: number, order?: number, state?: string}} [options]
 *   count: flakes in the mesh (the heavy state), default 2400 (1200 on software GL);
 *   inner/outer: ring around the athlete (m), default 5-25; height: column height (m), default 12.
 */
export function buildSnowParticles(ctx, options = {}) {
  const pal = resolvePalette(options.palette, 'winter-holidays');
  const N = options.count ?? (ctx.software ? 1200 : 2400);
  const inner = options.inner ?? 5, outer = options.outer ?? 25, H = options.height ?? 12;
  const own = createOwner(ctx, 'kit-snow-particles');

  // Positions: each flake's home (x, start height, z) on all four corners; normal.x carries the
  // corner's v (0 or 1, as 0.0/0.999), normal.z the seed; uv.x the corner's u, uv.y the flake's rank
  // (0..1, for the density cut).
  const rand = rng(options.seed ?? 23);
  const P = new Float32Array(N * 12), Nn = new Float32Array(N * 12), U = new Float32Array(N * 8), I = new Uint32Array(N * 6);
  for (let f = 0; f < N; f++) {
    const a = rand() * Math.PI * 2;
    // uniform over the ring's area
    const r = Math.sqrt(inner * inner + rand() * (outer * outer - inner * inner));
    const x = Math.sin(a) * r, z = -Math.cos(a) * r, y = rand() * H, seed = rand(), rank = (f + 0.5) / N;
    const corners = [[0, 0], [1, 0], [1, 0.999], [0, 0.999]];
    for (let c = 0; c < 4; c++) {
      const v = f * 4 + c;
      P.set([x, y, z], v * 3); Nn.set([corners[c][1], 0, seed], v * 3); U.set([corners[c][0], rank], v * 2);
    }
    I.set([f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3], f * 6);
  }
  const mesh = own.mesh(ctx.mesh(Array.from(P), Array.from(Nn), Array.from(U), Array.from(I)));
  const mat = own.material(shaderMaterial(ctx, 'snow-particles', VS, FS, {
    params: { uColor: rgb(pal.flake), uAlpha: 0.9, uPhase: 0, uSway: 0.18, uDensity: 0.35, uSize: 0.022, uHeight: H },
  }));
  const mi = ctx.addRender(own.root, mesh, mat, options.order ?? 12);
  mi.cull = false;            // the shader moves every flake: the mesh's own bounds mean nothing

  let state = options.state ?? 'light';
  const cur = { ...TARGET[state] };
  let phase = 0;
  own.onFrame((dt) => {
    const t = TARGET[state === 'light' && ctx.reduced ? 'reduced-motion' : state];
    cur.density = approach(cur.density, t.density, 1.5, dt);
    cur.speed = approach(cur.speed, t.speed, 1.5, dt);
    cur.sway = approach(cur.sway, t.sway, 1.5, dt);
    cur.size = approach(cur.size, t.size, 1.5, dt);
    phase += dt * cur.speed;
    mat.setParameter('uPhase', phase);
    mat.setParameter('uDensity', cur.density);
    mat.setParameter('uSway', cur.sway);
    mat.setParameter('uSize', cur.size);
  });

  return {
    root: own.root,
    /** @param {'light' | 'heavy' | 'reduced-motion'} s */
    setState(s) {
      if (!SNOW_STATES.includes(s)) throw new RangeError(`snow-particles: unknown state ${s}`);
      state = s;
    },
    /** Jumps the eased values to the current state (screenshots and probes). */
    settle() { Object.assign(cur, TARGET[state]); },
    get state() { return state; },
    get flakes() { return Math.round(N * cur.density); },
    cost: () => geometryCost(own.root),
    dispose: () => own.dispose(),
  };
}

export default {
  id: 'snow-particles', name: 'Falling snow', theme: 'winter-holidays', group: 'particles',
  states: SNOW_STATES, view: { pitch: 4 },
  build: (ctx, options) => buildSnowParticles(ctx, options),
};
