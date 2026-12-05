// Onboarding shell: first-run setup drawn with the SAME common panel kit as Home v2
// (fillPanel + palette tokens, read at draw time), so themes and Light/Dark apply
// automatically. One retired visual set: no older setup glass pills/headings here.
//
// Layout reuses the Home v2 frames (screens-home-v2.js):
//   top step tracker   = v2-header-bg  760x102 at (800,114); narrow 600 wide at y -53
//   one centre panel   = Home centre   760x650 at (800,523); narrow 600 wide
//   bottom Back/Next   = v2-nav-bg     760x124 at (800,915); narrow 600 wide at y 958
// No side panels. Screens opt in with `onboarding: true | (params) => boolean` on their
// screen definition; main.js then hides the Home shared bars for that route.
import { C, T, rr, glyph, sunPill, wrapLines } from './kit.js';
import { palette, fillPanel } from './palette.js';

export const ONBOARDING_STEPS = Object.freeze([
  { id: 'camera', label: 'Camera' },
  { id: 'calibrate', label: 'Calibrate' },
  { id: 'birthday', label: 'Birthday' },
  { id: 'country', label: 'Country' },
  { id: 'multiplayer', label: 'Multiplayer' },
]);
/** First-run only: Settings/gameplay re-entry passes `from` or `then` and keeps its own chrome. */
export const firstRunOnly = (params = {}) => !params.from && !params.then;

const INNER = 24; // shared coloured-inner minimum padding
/** Shell frames for the current view (flat narrow phones use the Home v2 mobile frames). */
export function onboardingGeometry(menu) {
  const narrow = !menu.xr.active && innerWidth / innerHeight < 1.05;
  return { narrow, w: narrow ? 600 : 760, trackerY: narrow ? -53 : 114, panelY: 523, panelH: 650, navY: narrow ? 958 : 915 };
}

function surface(kit, name, x, y, w, h, draw, extra = {}) {
  return kit.add({ kind: 'panel', name, x, y, w, h, depth: 1.8, draw: (g, W, H, it) => { fillPanel(g, W, H); draw?.(g, W, H, it); }, ...extra });
}
/** Enable/disable a selectable part on both the kit and the native hit target. */
export function setOnboardingEnabled(kit, it, enabled) {
  it.disabled = !enabled;
  const target = kit.menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = !enabled;
  if (!enabled && it.target) { it.target.hover = false; it.target.arm = 0; }
  if (enabled && !it.enabledAt) it.enabledAt = performance.now();
  it.redraw();
}
/** A shell action: translucent row backing, or the filled call-to-action when primary. */
export function onboardingButton(kit, name, x, y, w, h, label, onSelect, { primary = false, icon = null, iconSide = 'left', enabled = true, depth = 1.69 } = {}) {
  const it = kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth, obLabel: label,
    draw: (g, W, H, item) => {
      const filled = primary && !item.disabled;
      rr(g, 0, 0, W, H, 16); g.fillStyle = filled ? palette.cta : palette.rowFill; g.fill();
      const ink = filled ? palette.ctaText : item.disabled ? palette.disabled : palette.text;
      const shift = icon ? (iconSide === 'left' ? 10 : -10) : 0;
      if (icon) glyph(g, icon, iconSide === 'left' ? 30 : W - 30, H / 2, 9, ink);
      T(g, item.obLabel, W / 2 + shift, H / 2 + 8, { size: 22, align: 'center', color: ink, max: W - 76 });
    },
    onSelect: () => { if (!it.disabled) onSelect?.(it); } });
  setOnboardingEnabled(kit, it, enabled);
  return it;
}

function tracker(kit, geo, step) {
  const { w, trackerY: y } = geo, n = ONBOARDING_STEPS.length;
  const index = ONBOARDING_STEPS.findIndex(s => s.id === step);
  const cell = (w - INNER * 2) / n, left = 800 - w / 2 + INNER, cy = 38;
  const bar = surface(kit, 'ob-tracker', 800, y, w, 102, (g) => {
    g.lineWidth = 2; g.lineCap = 'round';
    for (let i = 0; i < n - 1; i++) {
      g.beginPath(); g.moveTo(INNER + cell * (i + 0.5) + 20, cy); g.lineTo(INNER + cell * (i + 1.5) - 20, cy);
      g.strokeStyle = i < index ? palette.highlight : palette.divider; g.stroke();
    }
  });
  const steps = ONBOARDING_STEPS.map((s, i) => {
    const stepState = i < index ? 'done' : i === index ? 'current' : 'todo';
    return kit.add({ kind: 'plate', noMat: true, name: `ob-step-${s.id}`, x: left + cell * (i + 0.5), y, w: cell, h: 102, depth: 1.78, stepState,
      draw: (g, W) => {
        const cx = W / 2;
        g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2);
        if (stepState === 'done') {
          g.fillStyle = palette.highlight; g.fill();
          g.strokeStyle = palette.panelFill; g.lineWidth = 2.5; g.lineCap = 'round'; g.lineJoin = 'round';
          g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx - 1, cy + 4); g.lineTo(cx + 6, cy - 5); g.stroke();
        } else {
          g.lineWidth = 2.5; g.strokeStyle = stepState === 'current' ? palette.highlight : palette.disabled; g.stroke();
          T(g, String(i + 1), cx, cy + 5, { size: 13, align: 'center', color: stepState === 'current' ? palette.highlight : palette.mutedText });
        }
        T(g, s.label, cx, 72, { size: geo.narrow ? 14 : 16, align: 'center', max: W - 8,
          color: stepState === 'current' ? palette.highlight : stepState === 'done' ? palette.text : palette.mutedText });
      } });
  });
  return [bar, ...steps];
}

/**
 * Builds the onboarding chrome: top step tracker plus a bottom bar with ONLY Back and Next.
 * @param {object} ctx screen build context ({ kit, menu, ... })
 * @param {object} o
 * @param {string|null} o.step one of ONBOARDING_STEPS ids; earlier steps draw as completed.
 *   null omits the tracker (re-entry from Settings/pause outside the Home shared bars).
 * @param {boolean} [o.canNext=false] Next starts disabled until true (see setCanNext)
 * @param {Function|null} [o.onBack] null disables Back (nothing before this step)
 * @param {Function|null} [o.onNext]
 * @param {string|null} [o.nextLabel='Next'] null omits Next (Back-only bar)
 * @param {string} [o.backLabel='Back']
 * @returns {{ parts: object[], tracker: object|null, back: object, next: object|null, geometry: object, setCanNext: (enabled: boolean) => void }}
 */
export function buildOnboarding(ctx, { step, canNext = false, onBack = null, onNext = null, nextLabel = 'Next', backLabel = 'Back' } = {}) {
  const { kit } = ctx, geo = onboardingGeometry(ctx.menu);
  const top = step ? tracker(kit, geo, step) : [];
  const bw = geo.narrow ? 200 : 220, bh = 64, dx = geo.w / 2 - INNER - bw / 2;
  const bar = surface(kit, 'ob-nav', 800, geo.navY, geo.w, 124);
  const back = onboardingButton(kit, 'ob-back', 800 - dx, geo.navY, bw, bh, backLabel, () => onBack?.(), { icon: 'back', iconSide: 'left', enabled: Boolean(onBack) });
  const next = nextLabel === null ? null
    : onboardingButton(kit, 'ob-next', 800 + dx, geo.navY, bw, bh, nextLabel, () => onNext?.(), { icon: 'next', iconSide: 'right', primary: true, enabled: Boolean(canNext) });
  return {
    parts: [...top, bar, back, ...(next ? [next] : [])], tracker: top[0] ?? null, back, next, geometry: geo,
    setCanNext(enabled) { if (next?.alive && !next.removing && next.disabled === Boolean(enabled)) setOnboardingEnabled(kit, next, Boolean(enabled)); },
  };
}

/** A large selectable tile for an onboarding choice (e.g. Webcam / VR) inside the centre panel. */
export function onboardingChoice(kit, name, x, y, w, h, { icon, label, sub, selected = false, onSelect }) {
  return kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth: 1.7, selected,
    draw: (g, W, H, it) => {
      rr(g, 0, 0, W, H, 20); g.fillStyle = it.selected ? palette.selectedFill : palette.rowFill; g.fill();
      if (it.selected) { rr(g, 1.5, 1.5, W - 3, H - 3, 19); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
      if (icon) glyph(g, icon, W / 2, H * 0.38, 34, it.selected ? palette.highlight : palette.text);
      T(g, label, W / 2, H * 0.38 + 92, { size: 30, align: 'center', color: palette.text, max: W - 48 });
      if (sub) T(g, sub, W / 2, H * 0.38 + 126, { size: 18, weight: 400, align: 'center', color: palette.mutedText, max: W - 48 });
    }, onSelect });
}

/**
 * The ONE large centre panel (Home centre frame). Optional title/subtitle sit on its
 * coloured inner background; `draw` paints any further content after them.
 * `v2Centre` tells main.js the panel already uses the Home frame (no proportional refit).
 */
export function onboardingPanel(kit, name, draw, { title, subtitle } = {}) {
  const { w, panelY, panelH } = onboardingGeometry(kit.menu);
  return kit.add({ kind: 'panel', name, x: 800, y: panelY, w, h: panelH, depth: 1.8, v2Centre: true,
    draw: (g, W, H, it) => {
      fillPanel(g, W, H);
      if (title) T(g, title, 40, 62, { size: 32, color: palette.text, max: W - 80 });
      if (subtitle) wrapLines(g, subtitle, W - 80, { size: 20, weight: 400 }).slice(0, 2)
        .forEach((line, i) => T(g, line, 40, 100 + i * 26, { size: 20, weight: 400, color: palette.mutedText, max: W - 80 }));
      draw?.(g, W, H, it);
    } });
}

function sparkle(g, x, y, s, color) {
  g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s);
  g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fillStyle = color; g.fill();
}
/** Short (~0.8s) celebration: ring pulse, sparkles and a brief label badge. Hidden until play(). */
export function celebrationBurst(kit, name, x, y, label) {
  const burst = kit.add({ kind: 'plate', noMat: true, name, x, y, w: 400, h: 400, depth: 1.66, hidden: true, burst: 0,
    draw: (g, W, H, it) => {
      const p = it.burst, cx = W / 2, cy = H / 2, ease = 1 - (1 - p) ** 3;
      g.save(); g.globalAlpha = 1 - p;
      g.strokeStyle = palette.highlight; g.lineWidth = 2 + 6 * (1 - p);
      g.beginPath(); g.arc(cx, cy, 140 + 50 * ease, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + 0.3, r = 112 + 72 * ease;
        sparkle(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9 * (1 - p * 0.6), i % 2 ? palette.highlight : palette.cta);
      }
      g.restore();
      g.save(); g.globalAlpha = Math.min(1, p * 4) * (p > 0.8 ? (1 - p) / 0.2 : 1);
      sunPill(g, label, cx, 12, 22, { align: 'center', fill: palette.cta }); g.restore();
    } });
  burst.play = (onDone) => {
    burst.hidden = false; burst.celebratedAt = performance.now();
    const start = performance.now();
    const anim = setInterval(() => {
      if (!burst.alive || burst.removing) { clearInterval(anim); return; }
      const p = Math.min(1, (performance.now() - start) / 800);
      burst.burst = p; burst.redraw();
      if (p >= 1) { clearInterval(anim); burst.hidden = true; onDone?.(); }
    }, 33);
  };
  return burst;
}

/**
 * Calibration centre panel shared by first-run calibration (tpose) and Settings > Recalibrate.
 * The existing 3s T-pose ring fills; on lock the ring flashes, a short "Locked!" burst plays,
 * then onLock() runs (first run: enable Next; Settings: mark calibrated and return to Settings).
 * @returns {{ parts: object[], panel: object, ring: object, burst: object }}
 */
export function calibrationPanel(ctx, { name = 'ob-panel', title = 'Calibrate', subtitle, onLock } = {}) {
  const { kit, state: st } = ctx;
  subtitle ??= st.input === 'vr' ? 'Arms out to the sides. You only need to do this once.' : 'Upper body only. Head, both shoulders and playing arms in view.';
  const panel = onboardingPanel(kit, name, null, { title, subtitle });
  panel.calibrationPanel = true;
  const ringY = 548;
  const ring = kit.add({ kind: 'ring', x: 800, y: ringY, w: 340, name: 'tpose-ring', draw: (g, W, H, it) => {
    const r = W / 2;
    // The ring keeps the kit's white contrast disc in every token set, so its ink is fixed.
    g.save(); g.translate(r, r - 28); g.scale(0.82, 0.82); g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -82, 20, 0, 7); g.fillStyle = C.ink; g.fill();
    g.beginPath(); g.moveTo(-105, -45); g.lineTo(105, -45); g.moveTo(0, -58); g.lineTo(0, 25); g.stroke(); g.restore();
    T(g, it.done ? 'Calibrated' : 'Hold a T-pose', r, W - 56, { size: 22, align: 'center', max: W * 0.68 });
  } });
  ring.accent = false;
  // The kit drives uProg from the hold; this ring is a progress display instead.
  ring.manualProg = true;
  const burst = celebrationBurst(kit, 'ob-celebrate', 800, ringY, 'Locked!');
  let k = 0;
  const tick = setInterval(() => {
    if (!ring.alive || ring.removing) { clearInterval(tick); return; }
    k += 0.05 / 3; // 3 s
    for (const m of ring.glassMats) m.setParameter('uProg', Math.min(1, k));
    ring.armSm = 0;
    if (k >= 1) {
      clearInterval(tick); ring.done = true; ring.redraw(); ring.flash = 1;
      burst.play(() => { if (ring.alive && !ring.removing) onLock?.(); });
    }
  }, 50);
  return { parts: [panel, ring, burst], panel, ring, burst };
}

/**
 * "You're ready" finish panel (celebration + Continue) for the end of onboarding/signup.
 * Keys: `name` (default ob-panel), ob-ready-badge, ob-ready-celebrate, ob-ready-continue.
 * @returns {{ parts: object[], panel: object, badge: object, burst: object, continue: object }}
 */
export function readyPanel(ctx, { name = 'ob-panel', title = "You're ready", subtitle = 'Your setup is complete. Time to move.', continueLabel = 'Continue', onContinue } = {}) {
  const { kit } = ctx;
  const panel = onboardingPanel(kit, name, null, { title, subtitle });
  const badge = kit.add({ kind: 'plate', noMat: true, name: 'ob-ready-badge', x: 800, y: 520, w: 200, h: 200, depth: 1.72, draw: (g, W, H) => {
    g.beginPath(); g.arc(W / 2, H / 2, 88, 0, Math.PI * 2); g.fillStyle = palette.highlight; g.fill();
    g.strokeStyle = palette.panelFill; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(W / 2 - 38, H / 2 + 2); g.lineTo(W / 2 - 10, H / 2 + 30); g.lineTo(W / 2 + 42, H / 2 - 28); g.stroke();
  } });
  const burst = celebrationBurst(kit, 'ob-ready-celebrate', 800, 520, 'All set!');
  setTimeout(() => { if (burst.alive && !burst.removing) { badge.flash = 1; burst.play(); } }, 450);
  const go = onboardingButton(kit, 'ob-ready-continue', 800, 770, 300, 64, continueLabel, () => onContinue?.(), { primary: true, icon: 'next', iconSide: 'right' });
  return { parts: [panel, badge, burst, go], panel, badge, burst, continue: go };
}
