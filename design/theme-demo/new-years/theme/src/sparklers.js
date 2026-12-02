// Sparkler writing (verb draw). Derrick's pick (December 2): option B of the interaction mock in
// aerobeat-web-assembly design/theme-demo/new-years-options (878f8b3).
//
// The runtime owns the input (ctx.verbs.draw: mouse or touch press-and-drag, a VR trigger or pinch
// held and swept, a webcam wrist held still; a press on a menu target or in the menu band never
// starts a stroke and a stroke that runs into the band ends there). The draw surface is an
// invisible upright plane 4 m north of the athlete, 5 m wide, 0.5 to 2.1 m up: in front of the
// harbour and below the skyline tops. The sky above it (12 degrees and up) stays the fireworks'.
//
// A stroke leaves a sparkler trail: points stamped every STEP metres, each white-hot when laid, then
// gold, then ember red, faded out after LIFE seconds. While the stroke runs, sparks spit from its
// head. A quick tap (short and still) is a little star burst instead of a dot.
//
// Light for Quest 2: one static mesh of TRAIL + HEAD_SPARKS + STAR_SLOTS * STAR_SPARKS + 1 quads
// (257), one draw call, additive, about 105 vertex uniform vectors (under WebGL's minimum of 128).
// Every quad is placed and animated in the vertex shader from a few uniform arrays (trail points
// with their birth time, the stroke head, star burst centres); JS only writes those numbers when a
// stroke moves. No per-frame allocation. Without ctx.verbs.draw (an
// older runtime) the verb is off and nothing is drawn.
import { shaderMaterial } from './kit/common.js';

const TRAIL = 96, HEAD_SPARKS = 64, STAR_SLOTS = 4, STAR_SPARKS = 24;
const STEP = 0.045, LIFE = 2.2;                 // metres between trail points, seconds a point lives
const TAP_TRAVEL = 0.06, TAP_TIME = 0.35;       // a stroke shorter and quicker than this is a tap
/** The draw surface: an upright plane facing the athlete (normal +Z), centre and [width, height] in metres. */
export const SURFACE = Object.freeze({ centre: [0, 1.3, -4], extent: [5, 1.6] });

const VS = `
attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUv0;
uniform mat4 matrix_viewProjection; uniform vec3 view_position;
uniform vec4 uPt[${TRAIL}];          // trail point xyz, birth time
uniform vec4 uHead;                  // stroke head xyz, 1 while a stroke is drawn
uniform vec4 uStar[${STAR_SLOTS}];   // star burst centre xyz, start time
uniform float uTime, uSparks;
varying vec2 vUv; varying vec3 vCol; varying float vA;
float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec3 ageCol(float a){
  vec3 white = vec3(1.0, 0.98, 0.92), gold = vec3(1.0, 0.8, 0.43), ember = vec3(0.92, 0.43, 0.2);
  return a < 0.25 ? mix(white, gold, a / 0.25) : mix(gold, ember, clamp((a - 0.25) / 0.95, 0.0, 1.0));
}
void main(){
  int kind = int(aUv0.x + 0.5); int i = int(aUv0.y + 0.5); float seed = aNormal.z;
  vec3 p = vec3(0.0); vec3 vel = vec3(0.0); float size = 0.0; float a = 0.0; bool off = false;
  if (kind == 0) {                       // a trail point
    vec4 P = uPt[i]; float age = uTime - P.w;
    off = age < 0.0 || age > ${LIFE.toFixed(2)};
    // glow half-width 0.06 m against points 0.045 m apart: neighbours overlap so the line is continuous
    // (brightness between points about 89% of on a point; at 0.034 it dipped to 14%, a beaded line)
    p = P.xyz; size = 0.06; vCol = ageCol(age); a = 1.0 - smoothstep(${(LIFE * 0.45).toFixed(2)}, ${LIFE.toFixed(2)}, age);
  } else if (kind == 3) {                // the stroke head's glow
    off = uHead.w < 0.5;
    p = uHead.xyz; size = 0.08; vCol = vec3(1.0, 0.97, 0.88); a = 1.0;
  } else {                               // a spark: from the head while drawing, or from a star burst
    vec3 c; float t; float life;
    if (kind == 1) {
      off = uHead.w < 0.5 || uSparks < 0.5;
      life = 0.15 + 0.25 * seed; t = mod(uTime + seed * 7.3, life); c = uHead.xyz;
    } else {
      vec4 S = uStar[i / ${STAR_SPARKS}];
      life = 0.3 + 0.3 * seed; t = uTime - S.w; c = S.xyz;
      off = t < 0.0 || t > life;
    }
    float u = h(seed * 91.7) * 2.0 - 1.0, ph = h(seed * 37.1) * 6.2832, r = sqrt(1.0 - u * u);
    vec3 dir = vec3(r * cos(ph), u, r * sin(ph));
    float sp = 0.5 + 0.6 * h(seed * 13.3), k = 2.5, ex = exp(-k * t);
    p = c + dir * sp * (1.0 - ex) / k - vec3(0.0, 0.6 * t * t, 0.0);
    vel = dir * sp * ex - vec3(0.0, 1.2 * t, 0.0);
    size = 0.011; vCol = mix(vec3(1.0, 0.98, 0.92), vec3(1.0, 0.8, 0.43), h(seed * 5.1)); a = 1.0 - t / life;
  }
  if (off) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vUv = vec2(0.0); vCol = vec3(0.0); vA = 0.0; return; }
  // a camera-facing quad; sparks are streaked along their velocity
  vec3 toC = normalize(view_position - p);
  vec3 fwd = vel - dot(vel, toC) * toC; float fl = length(fwd);
  fwd = fl > 1e-4 ? fwd / fl : normalize(cross(vec3(1.0, 0.0, 0.0), toC));
  vec3 side = normalize(cross(fwd, toC));
  p += side * aNormal.x * size + fwd * aNormal.y * size * (1.0 + min(fl, 1.0) * 3.0);
  vUv = aNormal.xy * 0.5 + 0.5; vA = a;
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

let S = null;   // rebuilt by build() (a theme can load into a new menu)

/** Builds the sparkler mesh and registers the draw surface (when the runtime offers ctx.verbs.draw). */
export function build(ctx, { order }) {
  const P = [], N = [], U = [], I = [];
  const quad = (kind, i, seed) => {
    const v0 = P.length / 3;
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(0, 0, 0); N.push(cx, cy, seed); U.push(kind, i); }
    I.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  };
  for (let i = 0; i < TRAIL; i++) quad(0, i, 0);
  for (let i = 0; i < HEAD_SPARKS; i++) quad(1, i, (i + 0.5) / HEAD_SPARKS);
  for (let i = 0; i < STAR_SLOTS * STAR_SPARKS; i++) quad(2, i, (((i * 37) % 97) + 0.5) / 97);
  quad(3, 0, 0);
  const mat = shaderMaterial(ctx, 'ny-sparkler', VS, FS, { params: { uTime: 0, uSparks: 1, uAlpha: 1 } });
  const e = ctx.entity('ny-sparkler');
  const mi = ctx.addRender(e, ctx.mesh(P, N, U, I), mat, order);
  mi.cull = false;                 // the mesh's own positions are not where it draws
  S = { mat, e, pts: new Float32Array(TRAIL * 4), head: new Float32Array(4), stars: new Float32Array(STAR_SLOTS * 4),
    next: 0, nextStar: 0, now: 0, dirty: true, strokes: 0, taps: 0, drawing: false, handle: null, on: false,
    hasLast: false, lx: 0, ly: 0, lz: 0, t0: 0, travel: 0, stamped: 0 };
  clear();
  const draw = typeof ctx.verbs?.draw === 'function' ? ctx.verbs.draw : null;
  if (!draw) return;               // verb draw: fallback off
  const surface = ctx.entity('ny-sparkler-surface');
  surface.setPosition(...SURFACE.centre);
  S.handle = draw(surface, { plane: { point: SURFACE.centre, normal: [0, 0, 1] }, extent: SURFACE.extent, onStroke });
  S.on = true;
}

function clear() {
  for (let i = 0; i < TRAIL; i++) S.pts[i * 4 + 3] = -1000;
  for (let s = 0; s < STAR_SLOTS; s++) S.stars[s * 4 + 3] = -1000;
  S.head[3] = 0; S.drawing = false; S.hasLast = false; S.dirty = true;
}
function put(x, y, z) {
  const k = S.next * 4;
  S.pts[k] = x; S.pts[k + 1] = y; S.pts[k + 2] = z; S.pts[k + 3] = S.now;
  S.next = (S.next + 1) % TRAIL; S.stamped++;
  S.lx = x; S.ly = y; S.lz = z; S.hasLast = true;
}
/** Lays trail points every STEP metres from the last one to (x, y, z). */
function stampTo(x, y, z) {
  if (!S.hasLast) { put(x, y, z); return; }
  const fx = S.lx, fy = S.ly, fz = S.lz, d = Math.hypot(x - fx, y - fy, z - fz);
  S.travel += d;
  for (let k = 1, n = Math.floor(d / STEP); k <= n; k++) { const f = (k * STEP) / d; put(fx + (x - fx) * f, fy + (y - fy) * f, fz + (z - fz) * f); }
}
function star(x, y, z) {
  const k = S.nextStar * 4;
  S.stars[k] = x; S.stars[k + 1] = y; S.stars[k + 2] = z; S.stars[k + 3] = S.now;
  S.nextStar = (S.nextStar + 1) % STAR_SLOTS;
  S.taps++;
}
/** The runtime's onStroke: start, move and end with the world point on the surface. */
function onStroke({ phase, point }) {
  const { x, y, z } = point;
  if (phase === 'start') { S.strokes++; S.drawing = true; S.hasLast = false; S.t0 = S.now; S.travel = 0; S.stamped = 0; }
  stampTo(x, y, z);
  S.head[0] = x; S.head[1] = y; S.head[2] = z; S.head[3] = 1;
  if (phase === 'end') {
    S.drawing = false; S.head[3] = 0; S.hasLast = false;
    if (S.travel < TAP_TRAVEL && S.now - S.t0 < TAP_TIME) {
      // a tap: a star burst, and no dot left behind
      for (let k = 1; k <= S.stamped; k++) S.pts[((S.next - k + TRAIL) % TRAIL) * 4 + 3] = -1000;
      star(x, y, z);
    }
  }
  S.dirty = true;
}

/** Per frame (dt 0 while the probe freezes motion). Reduced motion: the trail still draws, no sparks. */
export function update(ctx, dt) {
  if (!S) return;
  S.now += dt;
  S.mat.setParameter('uTime', S.now);
  S.mat.setParameter('uSparks', ctx.reduced ? 0 : 1);
  if (S.dirty) {
    S.mat.setParameter('uPt[0]', S.pts); S.mat.setParameter('uHead', S.head); S.mat.setParameter('uStar[0]', S.stars);
    S.dirty = false;
  }
}

/** Probe: freezing clears every trail and burst so frames repeat run to run. */
export function freeze(on) { if (S && on) clear(); }

/** Probe hooks: verb on, strokes and taps so far, trail points alive now, a stroke in progress. */
export const probe = {
  state() {
    if (!S) return { on: false, strokes: 0, taps: 0, live: 0, drawing: false };
    let live = 0;
    for (let i = 0; i < TRAIL; i++) { const age = S.now - S.pts[i * 4 + 3]; if (age >= 0 && age <= LIFE) live++; }
    return { on: S.on, strokes: S.strokes, taps: S.taps, live, drawing: S.drawing };
  },
};
