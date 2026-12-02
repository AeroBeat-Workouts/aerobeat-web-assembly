// The athlete's platform: a round white deck under the athlete in the style of the monorail's deck
// (white, a small bevel round its edge, a thin aqua line just inside it). Its top is at y = 0 (the
// floor the athlete stands on; flush with the meadow, a few millimetres proud so it never flickers
// against the ray-cast floor). It does not turn with the head. The gameplay playfield track joins it
// at north (bearing 0), PLATFORM.trackWidth wide: the renderer ramps the track onto the platform's
// edge, so there is no join piece here.
//
// One mesh, one draw: a lathe of a short profile (top, bevel, side down into the grass), lit by a
// tiny shader (sky light from above, sun from SUNDIR, a lagoon-green bounce on the side).

/** Platform dimensions (metres). */
export const PLATFORM = { radius: 1.0, bevel: 0.05, depth: 0.12, lift: 0.006, line: [0.86, 0.025], trackWidth: 1.2 };

/** The lathe profile: [radius, height] from the centre outward and down. */
function profile() {
  const { radius: R, bevel: b, depth: D, lift: L } = PLATFORM;
  const out = [[0, L], [R - b, L]];
  for (let k = 1; k <= 4; k++) { const a = (k / 4) * Math.PI / 2; out.push([R - b + Math.sin(a) * b, L - b + Math.cos(a) * b]); }
  out.push([R, -D]);
  return out;
}

/** Builds the platform mesh (ctx.mesh) with `segs` segments round the circle. */
export function platformMesh(ctx, segs = 72) {
  const prof = profile(), P = [], N = [], U = [], I = [];
  // per profile point, the outward normal (radial, up): straight up on the flat top, round the bevel
  // the bevel's own normal, and straight out on the side. u = radius (for the aqua line), v = height
  const { radius: R, bevel: bv, lift: L } = PLATFORM;
  const norms = prof.map(([r, h]) => {
    if (r <= R - bv + 1e-6 && h >= L - 1e-6) return [0, 1];          // the flat top
    if (h <= L - bv + 1e-6) return [1, 0];                           // the side
    const nr = r - (R - bv), nh = h - (L - bv), l = Math.hypot(nr, nh) || 1;
    return [nr / l, nh / l];                                         // the bevel (a quarter circle)
  });
  for (let j = 0; j <= segs; j++) {
    const t = (j / segs) * Math.PI * 2, cx = Math.sin(t), cz = -Math.cos(t);
    prof.forEach(([r, h], i) => {
      const [nr, nh] = norms[i];
      P.push(cx * r, h, cz * r); N.push(cx * nr, nh, cz * nr); U.push(r, h);
    });
  }
  const n = prof.length;
  for (let j = 0; j < segs; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + n;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return ctx.mesh(P, N, U, I);
}

/** Fragment shader (built with the theme's COMMON block for SUNDIR, LAGOON, uCamPos). */
export const FS_PLATFORM_BODY = `
  uniform float uLineR; uniform float uLineW;
  varying vec3 vNormal; varying vec2 vUv; varying vec3 vWorld;
  void main(){
    vec3 n = normalize(vNormal);
    float sun = max(dot(n, SUNDIR), 0.0), up = n.y * 0.5 + 0.5;
    vec3 sky = mix(vec3(0.52, 0.74, 0.50), vec3(0.90, 0.95, 1.0), smoothstep(0.0, 0.8, up));   // grass bounce below, sky above
    vec3 base = vec3(0.95, 0.97, 0.98);
    // the thin aqua line just inside the bevel, on the top only
    float line = (1.0 - smoothstep(0.0, 0.004, abs(vUv.x - uLineR) - uLineW * 0.5)) * step(0.0, vUv.y);
    base = mix(base, vec3(0.16, 0.80, 0.86), line);
    vec3 c = base * (sky * 0.78 + vec3(1.0, 0.98, 0.94) * sun * 0.36);
    // a faint sheen on the top seen at a low angle
    vec3 v = normalize(uCamPos - vWorld);
    c += vec3(0.08) * pow(1.0 - max(dot(n, v), 0.0), 4.0);
    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);
  }`;
