// Wrist markers, VR ray cursors, poppable bubbles (both themes) and the monorail sprite mover.
//
// Wrist markers come straight from each theme's contract slot (theme.wrist.build), so they are the
// themes' own. The bubbles are thin wrappers: the themes build theirs inside their ambient code
// (frutiger-aero index.js buildBubbles/popBubble, frutiger-aqua surroundings.js), not exported, so
// these use the same shaders (FS_BUBBLE, FS_DROP, FS_RING / FS_BUBBLE, VS_BURST, FS_BURST), the
// same pop timing and the same pop logic. Each registers with the runtime's ctx.addPoppable, so a
// click, a webcam wrist or a VR trigger aimed at it pops it, exactly as in the menu.
import * as AQ from '@aerobeat/theme-aqua/shaders.js';
import { sphereMesh } from '@aerobeat/theme-aqua/geometry.js';
import { lib, aeroMat, aquaMat, plainMat, makeCanvas, clamp01, lerp, faceToward } from './lib.js';

const WRIST_DIAMETER = 56;           // design px (runtime hands.js)

// --- Wrist marker and VR ray cursor ----------------------------------------------------------
export const WRIST_STATES = ['idle', 'active (holding)'];
export const CURSOR_STATES = ['aiming', 'pressed (holding)'];
/**
 * The theme's wrist marker at its real hit size. On a screen it is a 56 px disc at any distance;
 * here it stands at the stage, sized as the runtime sizes the VR ray cursor there
 * (56 design px at that depth). `ray` adds the controller ray the runtime draws to the cursor.
 */
export function wristMarker(themeId, { ray = false } = {}) {
  return (g) => {
    const pc = lib.pc, theme = lib.themes[themeId];
    const root = new pc.Entity('cg-wrist');
    const mk = theme.wrist.build(g.theme, ray ? 0 : 1);
    mk.entity.reparent(root);
    mk.entity.setLocalPosition(0, 0, 0);
    const size = (WRIST_DIAMETER / mk.rim) * g.theme.pxAt(g.distance);
    mk.entity.setLocalScale(size, size, 1);
    let active = false;
    const o = new pc.Vec3(), e = new pc.Vec3(), ON = new pc.Color(1, 1, 1);
    return {
      root,
      setState(st) { active = st !== 'idle' && st !== 'aiming'; mk.m.setParameter('uActive', active ? 1 : 0); },
      update() {
        faceToward(mk.entity, g.headPosition);
        if (!ray) return;
        // the controller ray from a right hand (lower right, in front of the eye) to the cursor
        g.stageFixed.getWorldTransform().transformPoint(o.set(0.22, -0.38, 1.35), o);
        e.copy(mk.entity.getPosition());
        g.app.drawLine(o, e, ON, false);
      },
      dispose() {},
    };
  };
}

// --- Poppable bubble: frutiger-aero (soap film on a camera-facing quad) -----------------------
const POP_A = { tear: 0.06, sliver: 0.12, regrow: 2.5 };
const DROP_COLOURS = [[1, 1, 1], [0.7, 0.98, 1], [0.78, 1, 0.7], [0.85, 0.95, 1]];
export const POP_STATES = ['idle', 'pop: tear 40 ms', 'pop: sliver 100 ms', 'pop: droplets 200 ms', 'popped'];
const popTimeOf = (st) => ({ 'pop: tear 40 ms': 0.04, 'pop: sliver 100 ms': 0.1, 'pop: droplets 200 ms': 0.2, popped: 1.5 })[st] ?? -1;

export function aeroBubble(g) {
  const pc = lib.pc, SH = lib.aero.SH, R = 0.12;
  const root = new pc.Entity('cg-aero-bubble');
  const holder = new pc.Entity('cg-bub'); root.addChild(holder);
  const m = aeroMat('bubble', SH.FS_BUBBLE, { params: { uSeed: 0.37, uPopT: -1, uPopDir: [1, 0] } });
  g.theme.addRender(holder, g.theme.quad, m, 90);
  const drops = Array.from({ length: 30 }, () => {
    const dm = aeroMat('drop', SH.FS_DROP, { depthTest: false, params: { uColor: [1, 1, 1] } });
    const e = new pc.Entity('cg-drop'); root.addChild(e); g.theme.addRender(e, g.theme.quad, dm, 95); e.enabled = false;
    return { e, m: dm, p: new pc.Vec3(), v: new pc.Vec3(), size: 0, life: 1, a: 0, r: 0 };
  });
  const ringM = aeroMat('ring', SH.FS_RING, { depthTest: false });
  const ring = new pc.Entity('cg-pop-ring'); root.addChild(ring); g.theme.addRender(ring, g.theme.quad, ringM, 95.5); ring.enabled = false;
  // seeded droplet layout (the theme randomises it per pop)
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  drops.forEach((d, k) => { d.a = (k / 30) * Math.PI * 2 + rnd() * 0.2; d.r = R * (1 + (rnd() - 0.5) * 0.12); d.sp = R * (0.25 + rnd() * 0.25);
    d.size = R * 2 * (0.03 + rnd() * 0.05 + (rnd() < 0.15 ? 0.04 : 0)); d.life = 0.42 + rnd() * 0.22; d.m.setParameter('uColor', DROP_COLOURS[k % 4]); });
  let t = -1, live = false, handle = null;
  const dir = [-0.82, 0.57];          // struck up-left of centre (the theme's default hit direction)
  const pop = () => { if (t < 0 || t > POP_A.sliver + 1) { t = 0; live = true; m.setParameter('uPopDir', dir); } };
  handle = typeof g.theme.addPoppable === 'function' ? g.theme.addPoppable(holder, { radius: R * 1.1, onPop: pop }) : null;
  const tmp = new pc.Vec3(), right = new pc.Vec3(), up = new pc.Vec3();
  function draw() {
    faceToward(holder, g.headPosition);
    holder.setLocalScale(R * 2 * 1.12 * (t >= POP_A.tear ? 1.03 : 1), R * 2 * 1.12 * (t >= POP_A.tear ? 1.03 : 1), 1);
    holder.enabled = t < POP_A.sliver || t > POP_A.regrow + POP_A.sliver;
    m.setParameter('uPopT', t >= 0 && t <= POP_A.sliver ? t : -1);
    const regrow = t > POP_A.regrow + POP_A.sliver ? clamp01((t - POP_A.regrow - POP_A.sliver) / 0.4) : 1;
    m.setParameter('uAlpha', regrow);
    if (handle) handle.enabled = t < 0 || t > POP_A.regrow + POP_A.sliver;
    // droplets from the bubble's outline after the sliver, falling a little; the faint ring for 0.2 s
    const c = holder.getPosition(); right.copy(holder.right); up.copy(holder.up);
    const td = t - POP_A.sliver;
    for (const d of drops) {
      const age = td / d.life;
      d.e.enabled = td >= 0 && age < 1;
      if (!d.e.enabled) continue;
      const k = 1 - (1 - Math.pow(1 - clamp01(age), 3)), sz = d.size * (0.4 + 0.6 * k) * 2;
      d.e.setPosition(tmp.copy(c).add(right.clone().mulScalar(Math.cos(d.a) * (d.r + d.sp * td))).add(up.clone().mulScalar(Math.sin(d.a) * (d.r + d.sp * td) - 0.06 * td * td)));
      faceToward(d.e, g.headPosition); d.e.setLocalScale(sz, sz, 1);
      d.m.setParameter('uAlpha', k);
    }
    const ra = t / 0.2;
    ring.enabled = t >= 0 && ra < 1;
    if (ring.enabled) {
      const s = R * 2 * lerp(1.0, 1.3, 1 - Math.pow(1 - ra, 3)) / 0.9;
      ring.setPosition(c); faceToward(ring, g.headPosition); ring.setLocalScale(s, s, 1); ringM.setParameter('uAlpha', 0.3 * (1 - ra));
    }
  }
  return {
    root, actionLabel: 'Pop',
    setState(st) { live = false; t = popTimeOf(st); if (t >= 0) m.setParameter('uPopDir', dir); draw(); },
    action: pop,
    update(dt) {
      if (live) { t += dt; if (t > POP_A.regrow + POP_A.sliver + 0.4) { live = false; t = -1; } }
      draw();
    },
    dispose() { handle?.remove(); },
  };
}

// --- Poppable bubble: frutiger-aqua (clear glass film on a sphere, one-draw burst) -----------
const POP_Q = { tear: 0.12, burst: 0.8, regrow: 2.5 };
export function aquaBubble(g) {
  const pc = lib.pc, R = 0.12;
  const root = new pc.Entity('cg-aqua-bubble');
  const e = new pc.Entity('cg-qbub'); root.addChild(e); e.setLocalScale(R, R, R);
  const m = aquaMat('bubble', AQ.FS_BUBBLE, { cull: pc.CULLFACE_BACK, params: { uPopT: -1, uPopDir: [1, 0, 0], uSeed: 0.42 } });
  g.theme.addRender(e, sphereMesh(g.theme.mesh, 14, 22), m, 89);
  // the burst mesh: 32 droplets on a unit ring and the faint expanding ring (surroundings.js)
  let seed = 7 + 98; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const p = [], nn = [], uv = [], idx = [];
  const quad = (pos, nrm) => { const b = p.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(...pos); nn.push(...nrm); uv.push(u, v); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (let k = 0; k < 32; k++) {
    const big = rnd() < 0.15 ? 0.04 : 0;
    quad([(k / 32) * Math.PI * 2 + rnd() * 0.2, 1 + (rnd() - 0.5) * 0.12, 0.03 + rnd() * 0.05 + big], [k % 4, 0.42 + rnd() * 0.22, 0]);
  }
  quad([0, 0, 0], [0, 1, 1]);
  const burst = new pc.Entity('cg-qburst'); root.addChild(burst);
  const bm = new pc.ShaderMaterial({ uniqueName: 'cg-ha-burst', vertexGLSL: AQ.VS_BURST, fragmentGLSL: AQ.FS_BURST,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aNormal: pc.SEMANTIC_NORMAL, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  bm.blendType = pc.BLEND_PREMULTIPLIED; bm.depthWrite = false; bm.cull = pc.CULLFACE_NONE;
  const cC = new Float32Array(3), cR = new Float32Array(3), cU = new Float32Array(3), popDir = new Float32Array(3);
  bm.setParameter('uCentre', cC); bm.setParameter('uRight', cR); bm.setParameter('uUp', cU); bm.setParameter('uR', R); bm.setParameter('uT', 10);
  bm.update();
  g.theme.addRender(burst, g.theme.mesh(p, nn, uv, idx), bm, 110).cull = false;
  burst.enabled = false;
  let t = -1, live = false;
  const pop = () => { if (t < 0) { t = 0; live = true; } };
  const handle = typeof g.theme.addPoppable === 'function' ? g.theme.addPoppable(e, { radius: R, onPop: pop }) : null;
  const f = new pc.Vec3();
  function draw() {
    // the plane facing the athlete, and the hit from up-left (surroundings.js pop())
    const c = e.getPosition();
    f.sub2(c, g.headPosition).normalize();
    let rx = -f.z, rz = f.x; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
    cR[0] = rx; cR[1] = 0; cR[2] = rz;
    cU[0] = -rz * f.y; cU[1] = rz * f.x - rx * f.z; cU[2] = rx * f.y;
    const dx = -0.6 * rx + 0.4 * cU[0], dy = 0.4 * cU[1], dz = -0.6 * rz + 0.4 * cU[2], dl = Math.hypot(dx, dy, dz);
    popDir[0] = dx / dl; popDir[1] = dy / dl; popDir[2] = dz / dl;
    cC[0] = c.x; cC[1] = c.y; cC[2] = c.z;
    m.setParameter('uPopDir', popDir);
    m.setParameter('uPopT', t >= 0 && t <= POP_Q.tear ? t : -1);
    e.enabled = t < 0 || t < POP_Q.tear || t > POP_Q.regrow;
    m.setParameter('uAlpha', t > POP_Q.regrow ? clamp01((t - POP_Q.regrow) / 0.4) : 1);
    burst.enabled = t >= 0 && t < POP_Q.burst;
    bm.setParameter('uT', Math.max(0, t)); bm.setParameter('uCentre', cC); bm.setParameter('uRight', cR); bm.setParameter('uUp', cU);
    if (handle) handle.enabled = t < 0;
  }
  return {
    root, actionLabel: 'Pop',
    setState(st) { live = false; t = popTimeOf(st); draw(); },
    action: pop,
    update(dt) {
      if (live) { t += dt; if (t > POP_Q.regrow + 0.4) { live = false; t = -1; } }
      draw();
    },
    dispose() { handle?.remove(); },
  };
}

// --- Sprite mover: the monorail train on a short straight track -------------------------------
// The train is the theme's side-view picture (frutiger-aero 360 v4, design/theme-concepts/
// frutiger-aero-360-v4/train/), drawn as the theme draws it: a ribbon that turns about the track
// axis to face the viewer (a cylindrical billboard), here on a straight 1.4 m model track.
const TRAIN_IMG = new URL('../../theme-concepts/frutiger-aero-360-v4/train/work/train_s3_bleed.png', import.meta.url).href;
const TRAIN_FALLBACK = new URL('../../theme-concepts/frutiger-aero-360-v4/train/train_s3_rgba.png', import.meta.url).href;
export const TRAIN_STATES = ['moving', 'at the city end', 'mid track', 'at the station'];
export function spriteMover(g) {
  const pc = lib.pc, LEN = 1.4, TL = 0.62, TH = TL * 110 / 1360, TRAVEL = 6, DWELL = 1;
  const root = new pc.Entity('cg-train');
  // the track: a white deck beam on three slim pylons (canvas art, two quads)
  const DH = 220;                     // canvas height: the beam on top, pylons down to the base
  const deck = makeCanvas(1400, DH, (x) => {
    for (const px of [140, 700, 1260]) {
      const pg = x.createLinearGradient(px - 16, 0, px + 16, 0); pg.addColorStop(0, '#CFE0E8'); pg.addColorStop(0.45, '#FFFFFF'); pg.addColorStop(1, '#A9C9D0');
      x.fillStyle = pg; x.beginPath(); x.moveTo(px - 11, 30); x.lineTo(px + 11, 30); x.lineTo(px + 17, DH - 6); x.lineTo(px - 17, DH - 6); x.closePath(); x.fill();
      x.fillStyle = 'rgba(43,197,201,0.55)'; x.fillRect(px - 24, DH - 8, 48, 6);
    }
    const lg = x.createLinearGradient(0, 0, 0, 40); lg.addColorStop(0, '#FFFFFF'); lg.addColorStop(0.55, '#E4EEF4'); lg.addColorStop(1, '#9FC9C2');
    x.beginPath(); x.roundRect(4, 4, 1392, 30, 12); x.fillStyle = lg; x.fill();
    x.fillStyle = '#2BC5C9'; x.fillRect(10, 26, 1380, 3);
  }, 1);
  const deckE = new pc.Entity('cg-deck'); root.addChild(deckE);
  g.theme.addRender(deckE, g.theme.quad, plainMat(g.theme.texture(deck)), 60);
  deckE.setLocalScale(LEN, LEN * DH / 1400, 1);
  const deckY = -LEN * DH / 1400 / 2 + 0.06;                       // the stage centre is just above the beam
  deckE.setLocalPosition(0, deckY, 0);
  const deckTop = deckY + LEN * DH / 1400 / 2 - LEN * 4 / 1400;
  const axle = new pc.Entity('cg-axle'); root.addChild(axle);     // the track axis (local X)
  const train = new pc.Entity('cg-train-sprite'); axle.addChild(train);
  const m = plainMat(null, { bias: 0.4 });
  g.theme.addRender(train, g.theme.quad, m, 61);
  train.setLocalScale(TL, TH, 1);
  g.theme.loadImage(TRAIN_IMG).then((img) => img ?? g.theme.loadImage(TRAIN_FALLBACK)).then((img) => { if (img) m.setParameter('uTex', g.theme.texture(img)); });
  let x = 0, t = 0, live = true, dirSign = 1;
  const half = (LEN - TL) / 2 - 0.02;
  const inv = new pc.Mat4(), h = new pc.Vec3();
  return {
    root,
    setState(st) {
      live = st === 'moving'; t = 0;
      x = st === 'at the city end' ? -half : st === 'at the station' ? half : 0;
      dirSign = st === 'at the city end' ? -1 : 1;
    },
    update(dt) {
      if (live) {
        t = (t + dt) % (2 * (TRAVEL + DWELL));
        const k = t < TRAVEL ? t / TRAVEL : t < TRAVEL + DWELL ? 1 : t < 2 * TRAVEL + DWELL ? 1 - (t - TRAVEL - DWELL) / TRAVEL : 0;
        const e = k * k * (3 - 2 * k);
        x = lerp(-half, half, e); dirSign = t < TRAVEL + DWELL ? 1 : -1;
      }
      // the sprite sits on the deck and turns about the track axis (X) to face the viewer
      inv.copy(root.getWorldTransform()).invert(); inv.transformPoint(g.headPosition, h);
      const ang = Math.atan2(-(h.y - deckTop), h.z) * 180 / Math.PI;
      axle.setLocalPosition(x, deckTop - 0.004, 0);
      axle.setLocalEulerAngles(ang, 0, 0);
      train.setLocalPosition(0, TH / 2, 0);
      train.setLocalScale(TL * dirSign, TH, 1);   // the picture faces the way it travels
    },
    dispose() {},
  };
}
