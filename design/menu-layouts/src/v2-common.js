// Shared review UI artwork. No service calls or permission changes.
//
// ---- Shared-kit API (planned move into @aerobeat/web-ui menu-kit) ----------------------------
// Everything exported here depends only on the kit part factory (`kit.add`), `T`/`rr`/`wrapLines`
// and the palette tokens, so it can move as one module.
//   hoverTip(kit, part, text | (part) => text, { width, height, depth, gap })
//       One floating, non-interactive tooltip per kit, positioned over the hovered part.
//   scrollFadeMask(g, W, H, viewport, { axis, edge, start, end })
//       Alpha-fades painted content at a clipped viewport's crossed edges (pixels only).
//   NARROW                 Phone (flat portrait) geometry, in 1600x1000 design pixels:
//       header bar y-53 h102 · switcher section y98 h104 · centre panel y523 h650 (198..848)
//       · footer y958 h124; all 600 wide at x800. Coloured surfaces keep equal 48px gaps.
//   isNarrow(menu)         true below the breakpoint: !menu.xr.active && innerWidth/innerHeight < 1.05.
//   narrowFramedScreens    Screen ids whose narrow camera frames ONE 600px panel (Home v2 adds
//       its own id; screens using panelSwitcher add theirs). Other screens keep the full frame.
//   panelSwitcher(ctx, { id, tabs: [{ key, label }], selected, onSelect(key) })
//       Returns [section, ...tabs]: themed section `<id>-tabs-bg` (600x104 at y98) and text-only
//       tab plates `<id>-tab-<key>` (highlight ink when selected). onSelect owns state + refresh.
// Rule: below the breakpoint, a screen with more than one panel shows panelSwitcher and builds
// ONLY the selected panel at the centre position (x800, 600 wide, 24px coloured-inner padding);
// single-panel screens show no switcher. Wide flat and VR layouts are unchanged.
import { T, rr, wrapLines } from './kit.js';
import { palette, fillPanel } from './palette.js';

export const NARROW = Object.freeze({
  breakpoint: 1.05, width: 600, inner: 24, x: 800,
  headerY: -53, headerH: 102,
  sectionY: 98, sectionH: 104,
  panelY: 523, panelH: 650, top: 198, bottom: 848,
  footerY: 958, footerH: 124,
});
/** Flat phone-portrait layout (never in XR). */
export function isNarrow(menu) { return !menu.xr.active && innerWidth / innerHeight < NARROW.breakpoint; }
/** Screens framed on one 600px narrow panel (see attachHomeV2 camera tick). */
export const narrowFramedScreens = new Set(['home-v2']);
/** Common mobile panel switcher between the top bar and the centre panel. */
export function panelSwitcher({ kit }, { id, tabs, selected, onSelect }) {
  const n = tabs.length;
  // Three tabs keep Home's approved 174px tabs on a 184px pitch; more tabs share the 552px inner width.
  const step = Math.min(184, (NARROW.width - NARROW.inner * 2 + 10) / n), w = step - 10;
  const section = kit.add({ kind: 'panel', name: `${id}-tabs-bg`, x: NARROW.x, y: NARROW.sectionY, w: NARROW.width, h: NARROW.sectionH,
    depth: 1.8, draw: (g, W, H) => fillPanel(g, W, H) });
  return [section, ...tabs.map(({ key, label }, i) => kit.add({ kind: 'plate', noMat: true, name: `${id}-tab-${key}`,
    x: NARROW.x + (i - (n - 1) / 2) * step, y: NARROW.sectionY, w, h: 42, depth: 1.69, switcherTab: key,
    draw: (g, W, H) => T(g, label, W / 2, H / 2 + 6, { size: 18, align: 'center', color: key === selected ? palette.highlight : palette.text, max: W - 18 }),
    onSelect: () => onSelect?.(key) }))];
}

const tooltips = new WeakMap();

/** Register hover text. One floating, non-interactive Aqua tooltip is reused per kit. */
export function hoverTip(kit, part, textOrFunction, opts = {}) {
  // Informational plates can use the same native flat/XR hover source without
  // gaining a selection action. Existing buttons retain their original target.
  if (!part.target) part.target = kit.menu.addTarget(part.id, part.root, { onSelect: () => {} });
  let tips = tooltips.get(kit);
  if (!tips) {
    tips = { entries: new Map(), alpha: 0, text: '', source: null };
    tips.part = kit.add({ kind: 'plate', name: 'v2-tooltip', x: 800, y: 500, w: 360, h: 72,
      depth: 1.1, order: 500, noMat: true, keep: true, hidden: true,
      draw: (g, W, H) => {
        rr(g, 0, 0, W, H, 16); g.fillStyle = palette.tooltipFill; g.fill();
        rr(g, 1, 1, W - 2, H - 2, 15); g.strokeStyle = palette.tooltipOutline; g.lineWidth = 2; g.stroke();
        const lines = wrapLines(g, tips.text, W - 48, { size: 18, weight: 700 }).slice(0, 2);
        lines.forEach((line, i) => T(g, line, W / 2, H / 2 + 6 + (i - (lines.length - 1) / 2) * 23,
          { size: 18, align: 'center', color: palette.tooltipText, max: W - 48 }));
      } });
    // Existing kit update runs first; this overlay then positions/fades independently
    // of panel entrances, using the same real target hover in flat and XR.
    tooltips.set(kit, tips);
    kit.menu.app.on('update', dt => updateV2Common(kit, dt));
  }
  tips.entries.set(part, { text: textOrFunction, opts });
  return part;
}

/** Automatically called once per frame after the first hoverTip registration. */
export function updateV2Common(kit, dt) {
  const tips = tooltips.get(kit);
  if (!tips) return;
  let source = null, registration = null;
  for (const [part, entry] of tips.entries) {
    if (!part.alive) { tips.entries.delete(part); continue; }
    if (!part.removing && !part.hidden && !part.disabled && part.show >= 0.99 && part.want === 1
      && part.target?.hover && part.target?.live) { source = part; registration = entry; break; }
  }
  const it = tips.part;
  if (source) {
    const { opts } = registration;
    const value = String(typeof registration.text === 'function' ? registration.text(source) : registration.text);
    const width = opts.width ?? 360, height = opts.height ?? 72;
    if (value !== tips.text || it.w !== width || it.h !== height) {
      tips.text = value; it.w = width; it.h = height;
      it.plateSize = [width, height]; it.plate.setLocalScale(width, height, 1); it.redraw();
    }
    const depth = Math.min(opts.depth ?? 1.1, (source.depth ?? 1.75) - 0.1);
    it.depth = depth; it.px = kit.ctx.pxAt(depth);
    it.root.setLocalScale(it.px, it.px, it.px);
    // Project the source's CURRENT root onto a nearer plane. This preserves
    // framing/hover/carousel movement without painting onto its owning panel.
    const eye = kit.ctx.camera.getPosition(), position = source.root.getPosition().clone();
    position.sub(eye).mulScalar(depth / (source.depth ?? 1.75)).add(eye);
    const sourceScale = source.root.getLocalScale().y / source.px;
    const above = kit.ctx.worldAt(800, 500 - (source.h ?? source.w) * sourceScale / 2 - height / 2 - (opts.gap ?? 12), depth)
      .sub(kit.ctx.worldAt(800, 500, depth));
    it.base.copy(position.add(above));
  }
  tips.source = source;
  const step = Math.max(0, Math.min(0.1, dt)) / 0.08;
  tips.alpha = source ? Math.min(1, tips.alpha + step) : Math.max(0, tips.alpha - step);
  it.show = 1; it.want = 1; it.fade = tips.alpha;
  it.hidden = tips.alpha <= 0.001; it.root.enabled = !it.hidden;
  it.root.setPosition(it.base);
  for (const material of it.mats) material.setParameter('uAlpha', tips.alpha);
}

/** Fade the painted content at a clipped viewport's LOCAL canvas edges.
 * Call after painting/clipping; this changes pixels only, never hit regions.
 * axis x = left/right, y = top/bottom; start/end can disable a limit's fade.
 */
export function scrollFadeMask(g, W, H, viewport, { axis = 'y', edge = 18, start = true, end = true } = {}) {
  if ((!start && !end) || edge <= 0) return;
  const { x, y, w, h } = viewport, length = axis === 'x' ? w : h;
  if (length <= 0) return;
  const band = Math.min(0.49, edge / length);
  const gradient = axis === 'x' ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, start ? 'rgba(0,0,0,0)' : '#000');
  gradient.addColorStop(band, '#000'); gradient.addColorStop(1 - band, '#000');
  gradient.addColorStop(1, end ? 'rgba(0,0,0,0)' : '#000');
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = gradient;
  g.fillRect(0, 0, W, H); g.restore();
}
