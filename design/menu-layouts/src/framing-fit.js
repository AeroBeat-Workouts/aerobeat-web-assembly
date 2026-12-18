// Continuous flat framing (Derrick/C4 Dec 6 00:30–00:47): ONE rule at every aspect ratio.
// The flat camera zooms (fov only: same eye, same world) so the active panel set fits the
// viewport with at least FRAME_MARGIN design px on every side. Narrow layouts (one 600px
// centre panel + switcher) therefore fill a phone's width, the three-panel layouts zoom out
// on 4:3 screens and ultra-wide screens keep the full height. There are no per-breakpoint
// camera branches. VR never changes: the headset owns the camera and parts stay world-fixed.
// The running highway ('play') keeps the runtime's full-frame fit.

/** Design px kept clear around the active panel set. */
export const FRAME_MARGIN = 24;
/** Only parts on the menu plane count; world HUD plates (z -20) do not. */
const MENU_DEPTH = 2.5;
const OVERLAY = /^(wrist-confirm$|demo-|premium-|v2-tooltip$|v2-more($|-)|frame-prompt$|ob-celebrate$|ob-ready-celebrate$|hud-)/;
const GAMEPLAY = new Set(['play']);

/** Design-frame rectangles (including glass padding) of the parts that define the frame. */
export function activeRects(kit, menu) {
  const out = [];
  for (const it of kit.items) {
    if (!it.alive || it.removing || it.hidden || it.want !== 1 || (it.depth ?? 1.75) > MENU_DEPTH) continue;
    if (OVERLAY.test(it.key ?? '') || (it.order ?? 0) >= 400) continue;
    // Scroll-cropped plates that are only partly inside their viewport are disabled by the
    // kit; their full plate extends past the clip, so they never define the frame.
    if (it.kind === 'plate' && it.disabled) continue;
    const p = menu.designProject(it.base), s = it.root.getLocalScale().x / it.px;
    const pad = it.kind === 'panel' ? 12 : it.kind === 'pill' ? 6 : 0;
    const w = (it.kind === 'bubble' || it.kind === 'ring' ? it.w : it.w) + pad * 2, h = (it.kind === 'bubble' || it.kind === 'ring' ? it.w : it.h ?? it.w) + pad * 2;
    out.push({ key: it.key, kind: it.kind, v2Centre: Boolean(it.v2Centre), left: p.x - w * s / 2, right: p.x + w * s / 2, top: p.y - h * s / 2, bottom: p.y + h * s / 2 });
  }
  return out;
}

export function attachFitFraming(menu, kit, nav, bottomClearance = () => 0) {
  const camera = menu.context.camera.camera;
  // Design-frame tan(fov/2): pxAt(d) = 2·d·TAN / 1000.
  const TAN = menu.context.pxAt(1) * 500;
  const aspect = () => innerWidth / Math.max(1, innerHeight);
  // The flat Demo button lives outside the kit. Read its CSS bounds only on layout changes.
  function demoInset() {
    const button = document.getElementById('demo');
    const gap = button && parseFloat(getComputedStyle(button).getPropertyValue('--frame-gap'));
    return gap ? button.getBoundingClientRect().bottom + gap : 0;
  }
  let inset = demoInset();
  let half = 500, target = 500;
  function measure() {
    if (GAMEPLAY.has(nav.current)) return 500 * Math.max(1, 1.6 / aspect());
    const rects = activeRects(kit, menu);
    if (!rects.length) return target;
    let dx = 0, dy = 0;
    for (const r of rects) {
      dx = Math.max(dx, Math.abs(r.left - 800), Math.abs(r.right - 800));
      dy = Math.max(dy, Math.abs(r.top - 500), Math.abs(r.bottom - 500));
    }
    // Visible design half-height covers dy + margin; half-height × aspect covers dx + margin.
    const fit = Math.max(dy + Math.max(FRAME_MARGIN, bottomClearance()), (dx + FRAME_MARGIN) / aspect());
    // Keep the projected panel edge below Demo, without adding the inset to existing sky.
    const available = Math.max(1, innerHeight - 2 * inset);
    return Math.max(fit, dy * innerHeight / available);
  }
  const apply = () => { camera.fov = 2 * Math.atan(TAN * half / 500) * 180 / Math.PI; };
  /** Jump straight to the fitted frame (resize, tests). */
  function snap() { if (menu.xr.active || nav.gameplayOverlay) return; target = measure(); half = target; apply(); }
  function tick(dt) {
    // A gameplay modal inherits the current projection, including any in-flight fit.
    if (menu.xr.active || nav.gameplayOverlay) return;
    target = measure();
    // A short ease between screens whose panel sets differ; converges well inside the reveal.
    half = Math.abs(target - half) < 0.25 ? target : half + (target - half) * Math.min(1, (dt || 0.016) * 18);
    apply();
  }
  // Rebuilding on resize, including across the narrow breakpoint (one centre panel ↔ three), belongs to main.js's
  // live resize (debounced, instant reveal); a second refresh here would replay the slow navigation reveal.
  function onResize() { inset = demoInset(); snap(); }
  menu.app.on('update', tick);
  addEventListener('resize', onResize);
  return Object.assign(() => { menu.app.off('update', tick); removeEventListener('resize', onResize); }, {
    snap, rects: () => activeRects(kit, menu), get halfHeight() { return half; },
  });
}
