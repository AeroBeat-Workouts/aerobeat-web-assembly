// Copied from aerobeat-web-assembly design/components/kit/fireworks.js (branch theme-kit-components,
// commit 97f61be, theme kit component gallery, Bead aerobeat-web-assembly-tq9k), with one addition
// (proposed upstream): options.elevation [min, max] degrees for the background loop's burst centres,
// default [18, 38] as before. The New Year's theme builds it with palette 'new-years' and elevation
// [8, 26], so the flat 40-degree view (top edge about 18.7 degrees up) sees the loop above the menu.

// fireworks: GPU particle fireworks (theme kit component).
//
// Real geometry, never the skybox: one merged mesh of streak quads, SLOTS bursts x K particles, one
// draw call. Every particle's flight (rise, explosion with drag, gravity, flicker, fade) runs in the
// vertex and fragment shaders from per-burst uniforms (centre and start time, colours); JS only
// writes those few numbers into preallocated arrays when a burst starts. No per-frame allocation.
//
// Background loop: a burst about every 1.5 s at a random spot over N, NE or NW (bearings -60 to 60
// degrees), 150-400 m away, centre 18-38 degrees up. The `launch` verb (ctx.verbs.launch: click or
// tap open sky, VR trigger or pinch at the sky, a webcam wrist raised and held) fires the athlete's
// own burst toward the launched direction, 220 m out. Rate limited (one per 0.5 s); at most SLOTS
// (6) bursts live at once: a new burst takes a free slot, else the oldest one.
//
// States:
//   loop             background bursts only (launch off)
//   loop+launch      background bursts and the athlete's launches
//   reduced-motion   fewer particles, slower flight, a burst every 3.5 s; launch stays on (verbs keep
//                    working with reduced motion; the effect is shortened)
import { createOwner, resolvePalette, rgb, rng, dirAt, shaderMaterial, geometryCost } from './common.js';

export const FIREWORK_STATES = Object.freeze(['loop', 'loop+launch', 'reduced-motion']);
export const SLOTS = 6;
const K = 160;                  // particles a burst (the first RISE_P draw the rising rocket)
const RISE_P = 6;
const RISE = 1.1, LIFE = 2.8;   // seconds: rocket rise, then explosion life

const VS = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_viewProjection; uniform vec3 view_position;
uniform vec4 uBurst[${SLOTS}];   // centre xyz, start time
uniform vec4 uShape[${SLOTS}];   // radius (m), launch base y, size (m), unused
uniform vec3 uColA[${SLOTS}];
uniform vec3 uColB[${SLOTS}];
uniform float uTime, uDensity;
varying vec2 vUv; varying vec3 vCol; varying float vA;
void main(){
  int slot = int(aUv0.x + 0.5);
  vec4 B = uBurst[slot]; vec4 S = uShape[slot];
  float rank = aUv0.y, seed = aNormal.z;
  float age = uTime - B.w;
  vec3 c = B.xyz;
  vec3 p; vec3 vel; float a; float size = S.z;
  bool rocket = rank * ${K}.0 < ${RISE_P}.0;
  if (age < 0.0 || age > ${RISE + LIFE} || (!rocket && rank > uDensity)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vCol = vec3(0.0); vA = 0.0; return; }
  if (rocket) {
    // the rocket: a short trail rising from the base to the centre, gone at the explosion
    float k = clamp(age / ${RISE}, 0.0, 1.0);
    float e = 1.0 - (1.0 - k) * (1.0 - k);
    float lag = rank * ${K}.0 * 0.035;
    float ke = max(e - lag, 0.0);
    p = vec3(c.x, mix(S.y, c.y, ke), c.z);
    vel = vec3(0.0, 1.0, 0.0);
    a = step(age, ${RISE}) * (1.0 - lag * 3.0) * 0.9;
    size *= 0.8;
    vCol = mix(vec3(1.0, 0.85, 0.6), uColA[slot], 0.3);
  } else {
    float t = age - ${RISE};
    if (t < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vCol = vec3(0.0); vA = 0.0; return; }
    // explosion: speed falls off with drag k (reach = radius), gravity pulls down; streaks follow velocity
    float drag = 1.9, sp = S.x * drag * (0.75 + 0.25 * fract(seed * 5.3));
    float g = S.x * 0.22;
    vec3 dir = aPosition;
    float ex = exp(-drag * t);
    p = c + dir * sp * (1.0 - ex) / drag - vec3(0.0, 0.5 * g * t * t, 0.0);
    vel = dir * sp * ex - vec3(0.0, g * t, 0.0);
    float life = ${LIFE} * (0.7 + 0.3 * fract(seed * 9.1));
    float flick = 0.65 + 0.35 * sin(t * 30.0 + seed * 60.0);
    a = (1.0 - smoothstep(life * 0.55, life, t)) * mix(1.0, flick, smoothstep(0.6, 1.4, t)) * (1.0 + 1.5 * (1.0 - smoothstep(0.0, 0.15, t)));
    vCol = mix(uColA[slot], uColB[slot], step(0.5, fract(seed * 3.3)));
    vCol = mix(vec3(1.0), vCol, smoothstep(0.0, 0.25, t));      // white-hot at the start
  }
  vec3 toC = view_position - p;
  vec3 fwd = vel - dot(vel, normalize(toC)) * normalize(toC);
  float fl = length(fwd);
  fwd = fl > 1e-4 ? fwd / fl : normalize(cross(vec3(1.0, 0.0, 0.0), toC));
  vec3 side = normalize(cross(fwd, toC));
  float stretch = 1.0 + min(fl / max(S.x, 1.0), 1.5) * 3.0;
  p += side * aNormal.x * size + fwd * aNormal.y * size * stretch;
  vUv = vec2(aNormal.x, aNormal.y) * 0.5 + 0.5;
  vA = a;
  gl_Position = matrix_viewProjection * vec4(p, 1.0);
}`;
const FS = `
uniform float uAlpha;
varying vec2 vUv; varying vec3 vCol; varying float vA;
void main(){
  float r = length((vUv - 0.5) * 2.0); if (r > 1.0) discard;
  float core = 1.0 - smoothstep(0.0, 1.0, r);
  float a = core * core * vA * uAlpha;
  gl_FragColor = vec4(vCol * a, 0.0);     // additive
}`;

/**
 * @param {object} ctx menu theme context (ctx.verbs.launch for the athlete's own bursts)
 * @param {{palette?: string | object, order?: number, state?: string, interval?: number, seed?: number, elevation?: [number, number]}} [options]
 *   interval: seconds between background bursts, default 1.5.
 *   elevation: [min, max] degrees above the horizon for background burst centres, default [18, 38].
 */
export function buildFireworks(ctx, options = {}) {
  const pal = resolvePalette(options.palette, 'new-years');
  const own = createOwner(ctx, 'kit-fireworks');
  const rand = rng(options.seed ?? 31);
  const cols = pal.fireworks.map(rgb);

  // particles: aPosition = unit explosion direction, aNormal = (corner x, corner y, seed), aUv0 = (slot, rank).
  // Ranks 0..RISE_P/K are the rocket trail; explosion ranks are shuffled so a density cut keeps an even sphere.
  const P = [], N = [], U = [], I = [];
  for (let s = 0; s < SLOTS; s++) for (let k = 0; k < K; k++) {
    // even directions on a sphere (golden spiral) with a little jitter
    const z = 1 - 2 * (k + 0.5) / K, r = Math.sqrt(1 - z * z), ph = k * 2.399963 + rand() * 0.3;
    const d = [r * Math.cos(ph), z, r * Math.sin(ph)], seed = rand();
    const rank = k < RISE_P ? (k + 0.25) / K : (RISE_P + ((k * 37) % (K - RISE_P)) + 0.5) / K;
    const v0 = P.length / 3;
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...d); N.push(cx, cy, seed); U.push(s, rank); }
    I.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  }

  const burst = new Float32Array(SLOTS * 4).fill(-1000);
  const shape = new Float32Array(SLOTS * 4);
  const colA = new Float32Array(SLOTS * 3), colB = new Float32Array(SLOTS * 3);
  const mat = own.material(shaderMaterial(ctx, 'fireworks', VS, FS, { params: { uTime: 0, uDensity: 1, uAlpha: 1 } }));
  const push = () => {
    mat.setParameter('uBurst[0]', burst); mat.setParameter('uShape[0]', shape);
    mat.setParameter('uColA[0]', colA); mat.setParameter('uColB[0]', colB);
  };
  push();
  const mi = ctx.addRender(own.root, own.mesh(ctx.mesh(P, N, U, I)), mat, options.order ?? 5);
  mi.cull = false;

  let now = 0, nextLoop = 0.3, state = options.state ?? 'loop', spawned = 0, launched = 0, lastLaunch = -10;
  const reduced = () => state === 'reduced-motion' || ctx.reduced;
  const liveAt = (s) => now - burst[s * 4 + 3] < RISE + LIFE;

  /** Starts a burst: centre (x, y, z), base height of its rocket. Returns the slot. */
  function spawn(x, y, z, baseY) {
    let slot = -1, oldest = Infinity;
    for (let s = 0; s < SLOTS; s++) {
      if (!liveAt(s)) { slot = s; break; }
      if (burst[s * 4 + 3] < oldest) { oldest = burst[s * 4 + 3]; slot = s; }
    }
    const dist = Math.hypot(x, y - 1.6, z);
    burst[slot * 4] = x; burst[slot * 4 + 1] = y; burst[slot * 4 + 2] = z; burst[slot * 4 + 3] = now;
    shape[slot * 4] = dist * (0.09 + rand() * 0.05);     // burst radius about 5-8 degrees across
    shape[slot * 4 + 1] = baseY;
    shape[slot * 4 + 2] = dist * 0.0028;                 // particle size (angular, so far bursts read)
    const a = Math.floor(rand() * cols.length), b = (a + 1 + Math.floor(rand() * (cols.length - 1))) % cols.length;
    colA.set(cols[a], slot * 3); colB.set(cols[b], slot * 3);
    push();
    spawned++;
    return slot;
  }
  function loopBurst() {
    const [e0, e1] = options.elevation ?? [18, 38];
    const bearing = -60 + rand() * 120, dist = 150 + rand() * 250, elev = e0 + rand() * (e1 - e0);
    const [dx, dy, dz] = dirAt(bearing, elev);
    const k = dist / Math.hypot(dx, dz);
    return spawn(dx * k, 1.6 + dy * k, dz * k, dist * 0.02);
  }

  const handle = own.handle(typeof ctx.verbs?.launch === 'function' ? ctx.verbs.launch({
    minElevationDeg: 12, rateLimitMs: 500,
    onLaunch: ({ direction }) => {
      if (now - lastLaunch < 0.5) return;
      lastLaunch = now;
      // toward the launched direction, 220 m out, its centre at least 12 degrees up
      const d = 220, y = Math.max(direction.y, 0.21);
      const h = Math.hypot(direction.x, direction.z) || 1;
      const s = Math.sqrt(1 - y * y) / h;
      spawn(direction.x * s * d, 1.6 + y * d, direction.z * s * d, 2);
      launched++;
    },
  }) : null);

  own.onFrame((dt) => {
    now += dt * (reduced() ? 0.55 : 1);
    if (now >= nextLoop) { loopBurst(); nextLoop = now + (reduced() ? 3.5 : (options.interval ?? 1.5)) * (0.7 + rand() * 0.6); }
    mat.setParameter('uTime', now);
  });

  function setState(s) {
    if (!FIREWORK_STATES.includes(s)) throw new RangeError(`fireworks: unknown state ${s}`);
    state = s;
    mat.setParameter('uDensity', s === 'reduced-motion' ? 0.4 : 1);
    if (handle) handle.enabled = s !== 'loop';
  }
  setState(state);

  return {
    root: own.root,
    setState,
    get state() { return state; },
    /** Probe hooks: bursts started (loop and launch), launches, bursts in the air now. */
    get spawned() { return spawned; },
    get launched() { return launched; },
    get live() { let n = 0; for (let s = 0; s < SLOTS; s++) if (liveAt(s)) n++; return n; },
    get launchEnabled() { return Boolean(handle?.enabled); },
    /** Fills the sky with bursts at staggered ages (screenshots). */
    burstAll() { for (let s = 0; s < SLOTS; s++) { const slot = loopBurst(); burst[slot * 4 + 3] = now - RISE - 0.15 - s * 0.2; } push(); },
    cost: () => geometryCost(own.root),
    dispose: () => own.dispose(),
  };
}

export default {
  id: 'fireworks', name: 'Fireworks', theme: 'new-years', group: 'sky',
  states: FIREWORK_STATES, view: { pitch: 16 },
  build: (ctx, options) => buildFireworks(ctx, options),
};
