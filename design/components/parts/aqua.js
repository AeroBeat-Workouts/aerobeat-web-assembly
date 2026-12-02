// frutiger-aqua components: the clear-glass bubble set (ring, sphere, dome) with the theme's own
// FS_GLASS shader, meshes (torusMesh, sphereMesh) and content art (infoCanvas, recCanvas,
// domeLabelCanvas), and the spinnable Trapper Keeper glass shape (its SOLIDS, edgeMesh,
// FS_GLASS_TINT and FS_EDGE).
//
// The theme builds these inside its menu target code (index.js buildRing/buildSphere/buildDome),
// which is not exported, so this is a thin wrapper: the same constructors and uniforms, driven by
// the gallery's states. The sea is not under the stage, so the targets' own water line (uFloor) is
// moved far below, except for the dome, which keeps its water line at its centre (a dome is a
// half-sunk sphere).
import { FS_GLASS, FS_TEX, FS_GLASS_TINT, FS_EDGE } from '@aerobeat/theme-aqua/shaders.js';
import { torusMesh, sphereMesh, SOLIDS, edgeMesh } from '@aerobeat/theme-aqua/geometry.js';
import { infoCanvas, recCanvas, domeLabelCanvas } from '@aerobeat/theme-aqua/art.js';
import { lib, aquaMat, approach } from './lib.js';

const NOFLOOR = -1000;
const RING = { R: 250, tube: 34, home: [470, 430], water: 615, discD: 350 };
const REC = { cx: 928, cy: 380, R: 100, water: 620 };
const DOME = { cx: 330, water: 930, R: 200 };
const DISC_D = 172;

function glass(g, { mode, base, px, floor = NOFLOOR, sink = 1, tube = 1 }) {
  return aquaMat('glass', FS_GLASS, { depthWrite: true, cull: lib.pc.CULLFACE_BACK, params: {
    uTube: tube, uBand: 1, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: mode, uRefl: 0, uBase: base, uPx: px, uSink: sink, uFloor: floor,
  } });
}
function plate(g, parent, w, h, canvas, order, { floor = NOFLOOR, sink = 1, depthWrite = true } = {}) {
  const e = new lib.pc.Entity('cg-aqua-plate'); parent.addChild(e);
  const m = aquaMat('tex', FS_TEX, { depthWrite, params: { uTex: g.theme.texture(canvas), uSink: sink, uFloor: floor } });
  g.theme.addRender(e, g.theme.quad, m, order);
  e.setLocalScale(w, h, 1);
  return { e, m };
}

/**
 * The theme's target states on glass: hover brightens the rim and lifts the target; a hold runs the
 * band of sunlight round the glass (uProg); a select flashes it. "disabled" is not in the theme
 * contract yet: a stand-in that sinks it a little and fades it (alpha 0.45).
 */
export const GLASS_STATES = ['idle', 'hover', 'holding 50%', 'selected', 'disabled'];
function glassStates(root, mats, { lift, alphaMats = [] }) {
  let st = 'idle', hover = 0, flash = 0, alpha = 1, arm = 0;
  return {
    setState(s) { st = s; if (s === 'selected') flash = 1; },
    update(dt) {
      hover = approach(hover, st === 'hover' || st === 'holding 50%' ? 1 : 0, dt, 10);
      arm = approach(arm, st === 'holding 50%' ? 1 : 0, dt, 9);
      alpha = approach(alpha, st === 'disabled' ? 0.45 : 1, dt, 8);
      flash = st === 'selected' ? Math.max(0.25, flash - dt * 2.5) : Math.max(0, flash - dt * 2.5);
      for (const m of mats) {
        m.setParameter('uHover', hover); m.setParameter('uProg', st === 'holding 50%' ? 0.5 : 0);
        m.setParameter('uFlash', flash); m.setParameter('uAlpha', alpha);
      }
      for (const m of alphaMats) m.setParameter('uAlpha', alpha);
      // hover lifts it 12 design px, the hold up to `lift` px (index.js updateTarget)
      root.setLocalPosition(0, (hover * 12 + arm * lift) * root.__px - (st === 'disabled' ? 10 * root.__px : 0), 0);
    },
  };
}

/** The hero: a glass ring round the playlist disc (shown alone, so the whole ring is out of the water). */
export function aquaRing(g) {
  const root = new lib.pc.Entity('cg-aqua-ring'), inner = new lib.pc.Entity('cg-ring-inner'); root.addChild(inner);
  const { px } = g.theme.menuPlace(RING.home[0], RING.water);
  inner.__px = px;
  const ring = new lib.pc.Entity('cg-ring'); inner.addChild(ring);
  ring.setLocalEulerAngles(0, 14, 0);
  const gm = glass(g, { mode: 0, base: 0.45, px, tube: RING.tube * px });
  g.theme.addRender(ring, torusMesh(g.theme.mesh, (RING.R - RING.tube) * px, RING.tube * px), gm, 52);
  const p = lib.content.lists[0];
  const disc = plate(g, inner, RING.discD * px, RING.discD * px, infoCanvas(lib.content.art[0], p.name, ["Today's playlist", `${p.songCount} songs`]), 50);
  const s = glassStates(inner, [gm], { lift: 34 });
  return {
    root, update: s.update, dispose() {},
    setState(st) {
      s.setState(st);
      // the runtime's "Keep holding" cue past 45% of the hero hold
      const cue = st === 'holding 50%';
      disc.m.setParameter('uTex', g.theme.texture(infoCanvas(lib.content.art[0], p.name, [cue ? 'Keep holding' : "Today's playlist", `${p.songCount} songs`], cue ? 0 : -1)));
    },
  };
}

/** A recommendation / song bubble: a glass sphere with the white content disc inside. */
export function aquaSphere(g) {
  const root = new lib.pc.Entity('cg-aqua-sphere'), inner = new lib.pc.Entity('cg-sphere-inner'); root.addChild(inner);
  const { px } = g.theme.menuPlace(REC.cx, REC.water);
  inner.__px = px;
  const ball = new lib.pc.Entity('cg-ball'); inner.addChild(ball);
  ball.setLocalScale(REC.R * px, REC.R * px, REC.R * px);
  const gm = glass(g, { mode: 1, base: 0.07, px });
  g.theme.addRender(ball, sphereMesh(g.theme.mesh), gm, 61);
  const p = lib.content.lists[1];
  const disc = plate(g, inner, DISC_D * px, DISC_D * px, recCanvas(lib.content.art[1], p.name), 60);
  disc.e.setLocalPosition(0, 0, 0.1 * REC.R * px);
  const s = glassStates(inner, [gm], { lift: 26, alphaMats: [disc.m] });
  return { root, update: s.update, setState: s.setState, dispose() {} };
}

/** A secondary action (Library): a glass dome, half-sunk at its own water line, with its label in front. */
export function aquaDome(g) {
  const root = new lib.pc.Entity('cg-aqua-dome'), inner = new lib.pc.Entity('cg-dome-inner'); root.addChild(inner);
  const { px } = g.theme.menuPlace(DOME.cx, DOME.water);
  inner.__px = px;
  const R = DOME.R * px, floor = g.stageY - R * 0.4;           // the water line, world height
  inner.setLocalPosition(0, 0, 0);
  const ball = new lib.pc.Entity('cg-dome-ball'); inner.addChild(ball);
  ball.setLocalScale(R, R, R);
  ball.setLocalPosition(0, -R * 0.4, 0);
  // on the sea the water hides the lower half; here there is no sea under the stage, so the glass
  // and label are gone just below their water line (the theme's own sink fade, made short)
  const sink = R * 0.04;
  const gm = glass(g, { mode: 2, base: 0.2, px, floor, sink });
  g.theme.addRender(ball, sphereMesh(g.theme.mesh), gm, 71);
  const lw = DOME.R * 1.8, lh = DOME.R * 0.9;
  const label = plate(g, inner, lw * px, lh * px, domeLabelCanvas(DOME.R, 'Library', 'Search and playlists', null), 70, { floor, sink, depthWrite: false });
  label.e.setLocalPosition(0, -R * 0.4 + lh / 2 * px + 6 * px, 0.25 * R);
  const s = glassStates(inner, [gm], { lift: 40, alphaMats: [label.m] });
  return {
    root, update(dt) {
      s.update(dt);
      // the water line stays put while the dome lifts (as on the sea)
      gm.setParameter('uFloor', floor); label.m.setParameter('uFloor', floor);
    },
    setState: s.setState, dispose() {},
  };
}

// --- Spinnable Trapper Keeper glass shape ----------------------------------------------------
const PASTEL = [0.82, 0.74, 1.0], NEON = [0.2, 0.95, 1.0];
const FRICTION = 2;                // per second, the runtime's default
export const SPIN_STATES = ['at rest', 'spinning'];
/**
 * One of the theme's surroundings shapes (an octahedron of pastel glass with neon edges, 0.36 m
 * across) on the stage, registered with the runtime's real spin verb (ctx.verbs.spin, menu verbs
 * v1): mouse or touch press on it, drag and let go (the flick is the last 80 ms); a webcam wrist
 * swiping across it; a VR squeeze (grip) on it, move, let go. The runtime turns it and it slows
 * with friction. The "spinning" state and the Flick action (button, space, VR trigger) give it a
 * gallery impulse with the same friction, since the verb has no API to set a spin.
 */
export function spinnable(g) {
  const pc = lib.pc, root = new pc.Entity('cg-spinner'), body = new pc.Entity('cg-spin-body'); root.addChild(body);
  const s = 0.15, K = SOLIDS.octa(g.theme.mesh);
  const gl = new pc.Entity('cg-spin-glass'); body.addChild(gl); gl.setLocalScale(s, s, s);
  const gm = aquaMat('glass-tint', FS_GLASS_TINT, { depthWrite: true, cull: pc.CULLFACE_BACK, params: {
    uTube: 1, uBand: 0, uProg: 0, uHead: 0, uHover: 0, uFlash: 0, uMode: 1, uRefl: 0, uBase: 0.28, uPx: 0.03, uSink: 1, uFloor: NOFLOOR, uTint: PASTEL } });
  g.theme.addRender(gl, K.mesh, gm, 81);
  const ed = new pc.Entity('cg-spin-edges'); body.addChild(ed); ed.setLocalScale(s, s, s);
  g.theme.addRender(ed, edgeMesh(g.theme.mesh, K.edges, 0.06), aquaMat('edge', FS_EDGE, { params: { uColor: NEON, uRefl: 0, uAlpha: 1 } }), 81.001);
  body.setLocalEulerAngles(12, 20, 8);
  const verb = g.theme.verbs?.spin ? g.theme.verbs.spin(body, { radius: s * 1.3, axis: 'y', friction: FRICTION, onSpin: () => { kick = 0; } }) : null;
  const axis = new pc.Vec3(0, 1, 0), q = new pc.Quat(), tmp = new pc.Quat();
  let kick = 0;                                     // gallery impulse, deg/s about the vertical
  const spinBy = (deg) => { q.setFromAxisAngle(axis, deg); tmp.copy(body.getLocalRotation()); body.setLocalRotation(q.mul(tmp)); };
  return {
    root, actionLabel: 'Flick',
    setState(st) { kick = st === 'spinning' ? 540 : 0; },
    action() { kick = Math.min(687, kick + 540); },     // 687 deg/s = the runtime's 12 rad/s cap
    update(dt) {
      if (Math.abs(kick) > 0.5) { spinBy(kick * dt); kick *= Math.exp(-FRICTION * dt); } else kick = 0;
    },
    /** Probe: the runtime verb's state (grabbed, angular velocity) and the gallery impulse. */
    get spin() { return { verb: Boolean(verb), kick }; },
    dispose() { verb?.remove(); },
  };
}
