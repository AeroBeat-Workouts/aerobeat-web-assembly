// frutiger-aero components: the frosted-glass panel set (the theme's own FS_PANEL shader and its
// art.js content drawings) and the gameplay HUD parts (the same glass, drawn in the style of
// design/gameplay-hud-proposal; the theme has no HUD parts of its own yet).
//
// The theme builds its panels inside its menu target code (index.js buildPanel/updatePanel), which
// is not exported, so this is a thin wrapper: the same shader and the same uniforms, driven by the
// gallery's states instead of the runtime's hold rules.
import { infoCanvas, recCanvas, songCanvas, actionCanvas, PANEL } from '@aerobeat/theme-aero/art.js';
import * as SHX from '@aerobeat/theme-aero/shaders.js';
import { C as CA } from '@aerobeat/theme-aero/palette.js';
import { lib, aeroMat, makeCanvas, approach, clamp01 } from './lib.js';

const MARGIN = 60;                 // quad margin around a panel (design px), as the theme's
const PANEL_EDGE = SHX.PANEL_EDGE ?? '#062A6E';
const FONT = () => lib.aero.font;

/** Real size of one design px for a target laid out at design (cx, ground) (the runtime's menuPlace). */
const pxFor = (g, cx, ground) => g.theme.menuPlace(cx, ground).px;

/**
 * One frosted-glass panel: { e, m, set(state uniforms) }. `w, h` design px, `px` metres per px.
 * The quad faces +Z (the athlete). Content: a canvas (or null for plain glass).
 */
export function glassPanel(g, parent, { w, h, px, radius, accent = false, canvas = null, margin = MARGIN, order = 40 }) {
  const e = new lib.pc.Entity('cg-panel'); parent.addChild(e);
  const tex = canvas ? g.theme.texture(canvas) : g.theme.texture(makeCanvas(4, 4, () => {}, 1), { mips: false });
  const m = aeroMat('panel', lib.aero.SH.FS_PANEL, { params: {
    uTex: tex, uSize: [w, h], uMargin: margin, uRadius: radius, uAlpha: 1, uHover: 0, uProg: 0, uHead: 0, uBand: 1,
    uGlow: 0, uAccent: accent ? 1 : 0, uCAlpha: 1, uCOff: 0,
  } });
  g.theme.addRender(e, g.theme.quad, m, order);
  e.setLocalScale((w + 2 * margin) * px, (h + 2 * margin) * px, 1);
  return {
    e, m, w, h, px, margin,
    content(c) { m.setParameter('uTex', g.theme.texture(c)); },
  };
}

/**
 * Interaction states shared by every glass panel, as the theme renders the runtime's target state:
 * hover lifts the panel toward the eye and brightens its rim; a hold runs the light band round the
 * rim (uProg); a select presses it back and glows. "disabled" is not in the theme contract yet: a
 * dimmed stand-in (no hover, alpha 0.45).
 */
export const PANEL_STATES = ['idle', 'hover', 'holding 50%', 'selected', 'disabled'];
function panelStates(panels, { onState } = {}) {
  let st = 'idle', hover = 0, selT = -1, alpha = 1;
  return {
    setState(s) { st = s; if (s === 'selected') selT = 0; onState?.(s); },
    update(dt) {
      hover = approach(hover, st === 'hover' || st === 'holding 50%' ? 1 : 0, dt, 10);
      alpha = approach(alpha, st === 'disabled' ? 0.45 : 1, dt, 8);
      if (selT >= 0) selT += dt;
      const press = selT >= 0 ? Math.sin(Math.min(1, selT / 0.22) * Math.PI) * Math.max(0, 1 - selT * 0.5) : 0;
      // the theme's select glow decays (exp(-2.2 t)); the gallery holds a little of it so "selected" stays readable
      const glow = selT >= 0 ? Math.max(Math.exp(-selT * 2.2) * Math.min(1, selT / 0.06), 0.35) : 0;
      for (const p of panels) {
        p.m.setParameter('uHover', hover + glow * 0.5);
        p.m.setParameter('uProg', st === 'holding 50%' ? 0.5 : 0);
        p.m.setParameter('uGlow', glow);
        p.m.setParameter('uAlpha', alpha);
        const k = 1 - press * 0.03;
        p.e.setLocalScale((p.w + 2 * p.margin) * p.px * k, (p.h + 2 * p.margin) * p.px * k, 1);
        const base = p.e.__y ?? 0;
        p.e.setLocalPosition(p.e.__x ?? 0, base + hover * 0.01, hover * 0.06 - press * 0.035);
      }
    },
  };
}

/** A gallery entry builder for a set of panels; `make(g, root)` returns the panels. */
function panelEntry(make, opts = {}) {
  return (g) => {
    const root = new lib.pc.Entity('cg-aero');
    const panels = make(g, root);
    const s = panelStates(panels, { onState: (st) => opts.onState?.(panels, st) });
    return { root, setState: s.setState, update: s.update, dispose() {} };
  };
}

// --- the menu panel set (frutiger-aero 360, theme index.js layout) ---------------------------
const C = () => lib.content;
const heroContent = (cue) => {
  const p = C().lists[0];
  return infoCanvas({ art: C().art[0], title: p.name, lines: [cue ? 'Keep holding' : "Today's playlist", `${p.songCount} songs`], cue: cue ? 0 : -1,
    owner: p.owner, songCount: p.songCount, songs: p.songs.map((s, j) => ({ art: C().songs[j], title: s.title })) });
};

export const heroPanel = panelEntry((g, root) => {
  const px = pxFor(g, 430, 700);
  return [glassPanel(g, root, { ...PANEL.info, px, radius: Math.min(PANEL.info.w, PANEL.info.h) * 0.13, canvas: heroContent(false) })];
}, {
  // the runtime shows the "Keep holding" cue once the hero's hold passes 45%
  onState: ([p], st) => p.content(heroContent(st === 'holding 50%')),
});

export const recommendationCard = panelEntry((g, root) => {
  const px = pxFor(g, 920, 600), p = C().lists[1];
  return [glassPanel(g, root, { ...PANEL.recommendation, px, radius: PANEL.recommendation.w * 0.13,
    canvas: recCanvas({ art: C().art[1], title: p.name, songCount: p.songCount }) })];
});

export const songCard = panelEntry((g, root) => {
  const px = pxFor(g, 290, 610), s = C().lists[0].songs[0];
  return [glassPanel(g, root, { ...PANEL.song, px, radius: PANEL.song.h * 0.13, canvas: songCanvas({ art: C().songs[0], title: s.title }) })];
});

/** Library, More and Back, stacked (on the menu they are side by side at the bottom, Back on a sub-screen). */
export const barSet = panelEntry((g, root) => {
  const px = pxFor(g, 340, 940), { w, h } = PANEL.action;
  const bars = [['library', 'Library', 'Search and playlists'], ['more', 'More', 'Settings and help'], ['back', 'Back', 'Home']];
  return bars.map(([id, title, sub], i) => {
    const p = glassPanel(g, root, { w, h, px, radius: h * 0.27, canvas: actionCanvas({ id, title, sub }) });
    p.e.__y = (1 - i) * (h + 24) * px;
    return p;
  });
});

export const playGel = panelEntry((g, root) => {
  const px = pxFor(g, 1340, 940), { w, h } = PANEL.action;
  return [glassPanel(g, root, { w, h, px, radius: h * 0.27, accent: true, canvas: actionCanvas({ id: 'play', title: 'Play', sub: C().lists[0].name }) })];
});

// --- HUD parts (gameplay HUD proposal, design/gameplay-hud-proposal/hud.js) ------------------
// The proposal places the HUD panel 0.52 m wide for its 440 design px in VR.
const HUD_PX = 0.52 / 440;
const SOFT = '#CFE6FF', SOFTER = '#A9CCF4', SH = 'rgba(0,28,96,0.42)', INK_ON_WHITE = '#0A4FB8';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function text(g, s, x, y, { size = 18, weight = 700, color = '#FFFFFF', align = 'left', max = 9999, shadow = SH } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${FONT()}`;
  let t = s;
  if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; }
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  if (shadow) { g.shadowColor = shadow; g.shadowBlur = 6; g.shadowOffsetY = 1.5; }
  g.fillText(t, x, y);
  g.restore();
}
function coverSquare(g, img, x, y, s, r) {
  g.save(); rr(g, x, y, s, s, r); g.clip();
  if (img) { const k = Math.max(s / img.width, s / img.height); g.drawImage(img, x + (s - img.width * k) / 2, y + (s - img.height * k) / 2, img.width * k, img.height * k); }
  else { g.fillStyle = CA.lagoon; g.fillRect(x, y, s, s); }
  const lg = g.createLinearGradient(0, y, 0, y + s * 0.5); lg.addColorStop(0, 'rgba(255,255,255,0.30)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = lg; g.fillRect(x, y, s, s * 0.5);
  g.restore();
  rr(g, x + 0.75, y + 0.75, s - 1.5, s - 1.5, r); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.stroke();
}
function pauseGlyph(g, cx, cy, u, ink) {
  g.fillStyle = ink;
  rr(g, cx - u * 0.78, cy - u, u * 0.55, u * 2, u * 0.16); g.fill();
  rr(g, cx + u * 0.23, cy - u, u * 0.55, u * 2, u * 0.16); g.fill();
}

export const hudPlainPanel = panelEntry((g, root) => [glassPanel(g, root, { w: 440, h: 260, px: HUD_PX, radius: 28, margin: 40 })]);

export const hudButton = panelEntry((g, root) => {
  const bw = 104, bh = 88;
  const c = makeCanvas(bw, bh, (x) => {
    const cx = bw / 2, cy = 34, R = 22;
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2);
    const rg = x.createLinearGradient(0, cy - R, 0, cy + R); rg.addColorStop(0, 'rgba(255,255,255,0.34)'); rg.addColorStop(1, 'rgba(255,255,255,0.08)');
    x.fillStyle = rg; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 2; x.stroke(); x.restore();
    pauseGlyph(x, cx, cy, 10, '#FFFFFF');
    text(x, 'Pause', cx, 76, { size: 15, weight: 600, align: 'center' });
  });
  return [glassPanel(g, root, { w: bw, h: bh, px: HUD_PX, radius: bh * 0.27, margin: 40, canvas: c })];
});

/** A song row of the HUD list: idle and hover rows are plain; "current" is the lighter inset with the timeline. */
function rowCanvas(kind) {
  const W = 440, H = kind === 'current' ? 150 : 56, s = lib.content.lists[0].songs[1], img = lib.content.songs[1];
  return makeCanvas(W, H, (g) => {
    if (kind === 'current') {
      const y = 6, h = 138;
      rr(g, 22, y, W - 44, h, 16); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fill();
      rr(g, 22, y, W - 44, h, 16); g.strokeStyle = 'rgba(255,255,255,0.78)'; g.lineWidth = 1.5; g.stroke();
      coverSquare(g, img, 36, y + 12, 56, 10);
      text(g, s.title, 106, y + 36, { size: 22, max: 296 });
      text(g, 'Song 2 of 4', 106, y + 58, { size: 15, weight: 600, color: SOFT });
      timeline(g, 36, y + 80, W - 72, 0.45, true);
      text(g, '1:38 / 3:38', W - 36, y + 122, { size: 15, weight: 600, color: SOFT, align: 'right' });
      return;
    }
    if (kind === 'hover') { rr(g, 22, 4, W - 44, H - 8, 14); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill(); }
    text(g, '3', 44, 34, { size: 16, color: SOFT, align: 'center' });
    coverSquare(g, img, 64, 13, 30, 7);
    text(g, s.title, 106, 27, { size: 18, weight: 600, max: 230 });
    text(g, 'Song 3 of 4', 106, 44, { size: 13, weight: 600, color: SOFTER });
    text(g, '2:51', 412, 34, { size: 15, weight: 600, color: SOFTER, align: 'right' });
  });
}
export const LIST_ROW_STATES = ['idle', 'hover', 'current'];
export function hudListRow(g) {
  const root = new lib.pc.Entity('cg-hud-row');
  let panel = null;
  return {
    root,
    setState(st) {
      panel?.e.destroy();
      const c = rowCanvas(st);
      panel = glassPanel(g, root, { w: 440, h: c.height / 2, px: HUD_PX, radius: 20, margin: 40, canvas: c });
    },
    dispose() {},
  };
}

/** The timeline: a navy track with a white rim, the cobalt gel fill and a white head (glowing while playing). */
function timeline(g, tx, ty, tw, progress, playing) {
  const th = 12, fx = tx + tw * progress;
  rr(g, tx, ty, tw, th, th / 2); g.fillStyle = PANEL_EDGE; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.2; g.stroke();
  if (progress > 0.01) {
    const fg = g.createLinearGradient(0, ty, 0, ty + th); fg.addColorStop(0, '#5FD4FF'); fg.addColorStop(0.5, '#1E8BFF'); fg.addColorStop(1, '#0B5BE0');
    rr(g, tx + 1.5, ty + 1.5, Math.max(th - 3, fx - tx - 1.5), th - 3, (th - 3) / 2); g.fillStyle = fg; g.fill();
    rr(g, tx + 4, ty + 2.5, Math.max(0, fx - tx - 8), 3, 1.5); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
  }
  g.save(); if (playing) { g.shadowColor = 'rgba(150,240,255,0.95)'; g.shadowBlur = 10; }
  g.beginPath(); g.arc(fx, ty + th / 2, 9, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
}
export const TIMELINE_STATES = ['0%', 'playing 45%', 'paused 45%', '100%'];
export function hudTimeline(g) {
  const root = new lib.pc.Entity('cg-hud-timeline');
  const W = 440, H = 64;
  const draw = (p, playing) => makeCanvas(W, H, (x) => {
    timeline(x, 36, 18, W - 72, p, playing);
    text(x, `${playing ? '' : 'Paused  ·  '}${Math.floor(p * 218 / 60)}:${String(Math.round(p * 218) % 60).padStart(2, '0')} / 3:38`, W - 36, 54, { size: 14, weight: 600, color: SOFT, align: 'right' });
  });
  const panel = glassPanel(g, root, { w: W, h: H, px: HUD_PX, radius: 22, margin: 40, canvas: draw(0, true) });
  return {
    root,
    setState(st) { panel.content(draw(st === '0%' ? 0 : st === '100%' ? 1 : 0.45, !st.startsWith('paused'))); },
    dispose() {},
  };
}

/** The level pips: five gel steps (no names); reached ones are sun gold; a fresh step-up glows. */
export const PIP_STATES = ['level 0', 'level 1', 'level 3', 'level 5', 'step up to 3'];
export function hudPips(g) {
  const root = new lib.pc.Entity('cg-hud-pips');
  const W = 240, H = 64, PIP = { x0: 92, dx: 26, r: 9 };
  const draw = (level, fresh) => makeCanvas(W, H, (x) => {
    text(x, 'Level', 24, 38, { size: 15, weight: 600, color: SOFT });
    for (let k = 0; k < 5; k++) {
      const cx = PIP.x0 + k * PIP.dx, cy = 33, on = k < level, f = fresh && k === level - 1;
      if (f) {
        const hg = x.createRadialGradient(cx, cy, 4, cx, cy, 26); hg.addColorStop(0, 'rgba(170,250,255,0.95)'); hg.addColorStop(1, 'rgba(170,250,255,0)');
        x.fillStyle = hg; x.beginPath(); x.arc(cx, cy, 26, 0, 7); x.fill();
      }
      x.beginPath(); x.arc(cx, cy, PIP.r, 0, 7);
      if (on) {
        const pg = x.createRadialGradient(cx - 2, cy - 3, 1, cx, cy, PIP.r); pg.addColorStop(0, '#FFF2B0'); pg.addColorStop(1, '#FFC21A');
        x.fillStyle = pg; x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = f ? 2.5 : 1.5; x.stroke();
        x.beginPath(); x.ellipse(cx, cy - 4, 5, 2.4, 0, 0, 7); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fill();
      } else { x.fillStyle = 'rgba(255,255,255,0.10)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2; x.stroke(); }
    }
  });
  const panel = glassPanel(g, root, { w: W, h: H, px: HUD_PX, radius: 22, margin: 40, canvas: draw(0, false) });
  return {
    root,
    setState(st) {
      const fresh = st.startsWith('step');
      panel.content(draw(+st.match(/\d/)[0], fresh));
      panel.m.setParameter('uGlow', fresh ? 0.45 : 0);
    },
    dispose() {},
  };
}
export { clamp01 };
