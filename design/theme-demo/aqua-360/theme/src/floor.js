// The floor under the athlete: a still, clear-glass platform standing in the shallow sea, in the same
// glass shader and style as the Trapper Keeper shapes (src/surroundings.js). It does not move or turn.
//   - "disc" (chosen): a shallow glass disc, 1.0 m radius and 10 cm thick, its top just above the sea
//     (y = 0.012, about 0), with a bright rim tube round its edge at the waterline.
//   - "dome" (compared, not used): a low bubble dome (soap-film shader), 1.0 m radius at the sea and
//     12 cm high, with the same rim.
// The playfield track meets it at north (-z), 1.2 m wide (FLOOR.join); the gameplay renderer ramps the
// track onto the floor's edge, so the theme builds no join piece.
// Flat screens never see it (it is 53 degrees or more below the design view); VR sees it underfoot.
import { FS_GLASS, FS_BUBBLE, FS_EDGE } from './shaders.js';
import { latheMesh, torusMesh } from './geometry.js';

// Agreed numbers: radius >= 0.9 m (1.0), top at about the sea (0.012), track 1.2 m wide at north.
export const FLOOR = Object.freeze({ radius: 1.0, top: 0.012, join: Object.freeze({ bearing: 'north', width: 1.2, z: -1.0 }) });
export const FLOOR_STYLE = 'disc';
const ORDER_FLOOR = 19;   // after the sea, ripples and reflections (1-15), before the glass shapes (20+)

let F = null;

/** Builds the floor in `style` ("disc" or "dome"); `material(ctx, name, fs, opts)` is the theme's helper. */
export function build(ctx, { material }, style = FLOOR_STYLE) {
  const { pc } = ctx, R = FLOOR.radius;
  const root = ctx.entity('aqf-floor');
  const mats = [];
  if (style === 'dome') {
    // a spherical cap: base radius R at y = -0.02, apex 0.12 above the sea
    const h = 0.14, Rs = (R * R + h * h) / (2 * h), cy = 0.12 - Rs, th = Math.asin(R / Rs), prof = [];
    for (let k = 0; k <= 24; k++) { const a = (k / 24) * th, nr = Math.sin(a), ny = Math.cos(a); prof.push([Rs * nr, cy + Rs * ny, nr, ny]); }
    const m = material(ctx, 'floor-dome', FS_BUBBLE, { cull: pc.CULLFACE_BACK, params: { uPopT: -1, uPopDir: [1, 0, 0], uSeed: 0.35 } });
    ctx.addRender(ctx.entity('aqf-dome', root), latheMesh(ctx.mesh, prof, 128), m, ORDER_FLOOR);
    mats.push([m, 1]);
  } else {
    // a shallow disc with a rounded edge: top at FLOOR.top, bottom 10 cm down (under the sea)
    const top = FLOOR.top, bot = top - 0.1, e = 0.03, prof = [[0, top, 0, 1], [R - e, top, 0, 1]];
    for (let k = 1; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; prof.push([R - e + e * Math.sin(a), top - e + e * Math.cos(a), Math.sin(a), Math.cos(a)]); }
    prof.push([R, bot, 1, 0], [R, bot, 0, -1], [0, bot, 0, -1]);
    const m = material(ctx, 'floor-glass', FS_GLASS, { depthWrite: false, cull: pc.CULLFACE_BACK,
      params: { uTube: 1, uBand: 0, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: 1, uRefl: 0, uBase: 0.22, uPx: 0.004, uSink: 0.25, uFloor: 0 } });
    ctx.addRender(ctx.entity('aqf-disc', root), latheMesh(ctx.mesh, prof, 128), m, ORDER_FLOOR);
    mats.push([m, 1]);
  }
  // the bright rim: a thin tube round the edge at the waterline (the torus mesh stands in XY: lay it flat)
  const rim = ctx.entity('aqf-rim', root);
  rim.setLocalEulerAngles(90, 0, 0);
  const rm = material(ctx, 'floor-rim', FS_EDGE, { params: { uColor: [0.82, 1.0, 1.0], uRefl: 0, uAlpha: 0.95 } });
  ctx.addRender(rim, torusMesh(ctx.mesh, R, 0.022, 160, 10), rm, ORDER_FLOOR + 0.5);
  rim.setLocalPosition(0, style === 'dome' ? 0.004 : FLOOR.top - 0.012, 0);
  mats.push([rm, 0.95]);
  F = { root, mats, style };
  return F;
}

/** Removes the floor (probe: switch styles for screenshots). */
export function destroy() { F?.root.destroy(); F = null; }

/** Draws the floor's materials once, invisibly, during the runtime's warm-up (it is off screen on flat views). */
export function warmUp(ctx, on) {
  if (!F) return;
  if (on) { F.home = F.root.getPosition().clone(); F.root.setPosition(ctx.worldAt(800, 700, 5)); for (const [m] of F.mats) m.setParameter('uAlpha', 0); }
  else { if (F.home) F.root.setPosition(F.home); for (const [m, a] of F.mats) m.setParameter('uAlpha', a); }
}

export const probe = { style: () => F?.style ?? null, floor: FLOOR };
