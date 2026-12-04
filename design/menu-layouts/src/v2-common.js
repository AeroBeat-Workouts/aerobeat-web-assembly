// Shared review UI artwork. No service calls or permission changes.
import { T, rr, wrapLines } from './kit.js';
import { palette } from './palette.js';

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
