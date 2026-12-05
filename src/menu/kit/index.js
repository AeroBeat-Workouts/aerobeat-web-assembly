// @ts-check
// Shared menu parts extracted from the approved round-5 kit (810b438).
// Appearance belongs to the optional theme.parts supplier; content and input stay here.
import { neutralParts } from './neutral.js';
import { createDrawing } from './drawing.js';

let nextKitId = 0;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const approach = (cur, to, dt, rate = 10) => cur + (to - cur) * Math.min(1, dt * rate);
const easeOutBack = (x) => { x = clamp01(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

/** Build declarative parts on a real createMenu runtime. Dispose before replacing its theme. */
export function createKit(menu, pc) {
  const ctx = menu.context;
  const overrides = menu.theme?.parts;
  const tokens = { ...neutralParts.tokens, ...overrides?.tokens,
    palette: { ...neutralParts.tokens.palette, ...overrides?.tokens?.palette } };
  const draw = createDrawing(tokens);
  const { makeCanvas, rr, T, wrapLines, glyph, crown, crownBadge, TEXT_BOX, overflow } = draw;
  const C = tokens.palette, FONT = tokens.typeface, SOFT = tokens.soft;
  const create = overrides?.create ?? neutralParts.create;
  if (typeof create !== 'function') throw new TypeError('menu parts.create must be a function');
  const supplier = create({ ...ctx, pc, menu, app: menu.app });
  if (!supplier || typeof supplier.build !== 'function' || typeof supplier.dispose !== 'function') {
    if (typeof supplier?.dispose === 'function') supplier.dispose();
    throw new TypeError('menu parts supplier must provide build() and dispose()');
  }
  const items = new Set(), timers = new Map();
  const kitId = nextKitId++;
  let nextId = 0, tip = null, disposed = false, onUpgrade = () => {};

  const registration = (it) => menu.hands.targets.find((t) => t.name === it.id);
  function syncTarget(it) {
    if (typeof it.onSelect === 'function') {
      if (!it.target) it.target = menu.addTarget(it.id, it.root, { onSelect: (input) => {
        if (!it.alive || it.show < 0.9 || it.want < 1 || it.hidden || it.disabled || it.removing) return;
        // Upsell only on deliberate selection, never passive wrist/pointer dwell.
        if (it.locked) { if (input === 'click' || input === 'ray') showTip(it); return; }
        it.flash = 1;
        it.onSelect?.(it);
      } });
      const target = registration(it);
      if (target) {
        target.inset = it.inset ?? 0;
        const disabled = Boolean(it.disabled || it.hidden || it.removing);
        // Do not undo another kit's modal muting on every frame. Only restore a
        // registration when this part's own disabled state actually changes.
        if (disabled || it.inputDisabled) target.disabled = disabled || Boolean(tip?.muted.includes(target));
        it.inputDisabled = disabled;
      }
    } else if (it.target) {
      menu.removeTarget(it.id);
      it.target = null;
    }
  }
  function cancelReveal(it) {
    const timer = timers.get(it);
    if (timer !== undefined) clearTimeout(timer);
    timers.delete(it);
  }

  /** Add panel, pill, bubble, ring or plate at design-pixel coordinates. */
  function add(o) {
    if (disposed) throw new Error('menu kit is disposed');
    const it = { ...o, key: o.key ?? o.name ?? null,
      id: `${o.name ?? 'kit-' + o.kind}#${kitId}:${nextId++}`,
      show: 0, want: 1, hoverAmt: 0, armSm: 0, flash: 0, alive: true, nativeRevealPending: false };
    const depth = o.depth ?? 1.75, px = ctx.pxAt(depth);
    it.px = px;
    const root = new pc.Entity(it.id); menu.app.root.addChild(root);
    it.root = root;
    it.base = ctx.worldAt(o.x, o.y, depth);
    root.setPosition(it.base); root.setRotation(ctx.cameraRotation); root.setLocalScale(px, px, px);
    const inner = new pc.Entity('inner'); root.addChild(inner); it.inner = inner;
    const order = o.order ?? (o.kind === 'panel' || o.kind === 'plate' ? 150 : 160);
    const w = o.w, h = o.h ?? o.w;
    it.canvasSize = [w, h];
    try {
      it.visual = supplier.build({ inner, kind: o.kind, w, h, corner: Boolean(o.corner), order });
      const view = it.visual;
      if (!view || !Array.isArray(view.plateSize) || view.plateSize.length !== 2 ||
          !view.plateSize.every((size) => Number.isFinite(size) && size > 0) ||
          ['setTexture', 'update', 'setOverlay', 'dispose'].some((method) => typeof view[method] !== 'function')) {
        throw new TypeError('menu parts view must provide positive plateSize [w,h], setTexture(), update(), setOverlay() and dispose()');
      }
      it.plateSize = [...view.plateSize];
      it.redraw = (content = it.draw) => {
        if (!it.alive || disposed) return;
        it.draw = content;
        const [pw, ph] = it.plateSize;
        it.textBounds = [];
        for (let i = overflow.length - 1; i >= 0; i--) if (overflow[i].part === (it.key ?? it.id)) overflow.splice(i, 1);
        const previousBox = TEXT_BOX.current;
        TEXT_BOX.current = { name: it.key ?? it.id, w: pw, h: ph, round: it.kind === 'bubble' || it.kind === 'ring' };
        let canvas;
        try {
          canvas = makeCanvas(pw, ph, (g) => {
            drawContent(g, pw, ph, it);
            if (it.locked) {
              g.save(); g.globalCompositeOperation = 'source-atop';
              g.fillStyle = tokens.lockedOverlay; g.fillRect(0, 0, pw, ph); g.restore();
            }
          }, it.canvasScale ?? (it.kind === 'panel' || it.kind === 'plate' ? 2 : 3));
        } finally { TEXT_BOX.current = previousBox; }
        const texture = ctx.texture(canvas, { mips: true });
        try { it.visual.setTexture(texture); } catch (error) { texture.destroy(); throw error; }
        const old = it.tex;
        it.canvas = canvas; it.tex = texture;
        old?.destroy();
      };
      it.set = (patch) => {
        if (!it.alive || disposed) return it;
        // Identity and ownership cannot be replaced by a content patch.
        const { id, key, root: ignoredRoot, inner: ignoredInner, visual, ...state } = patch;
        Object.assign(it, state);
        syncTarget(it);
        it.redraw();
        return it;
      };
      it.redraw();
      syncTarget(it);
      root.enabled = false;
      items.add(it);
      return it;
    } catch (error) {
      if (it.target) menu.removeTarget(it.id);
      if (typeof it.visual?.dispose === 'function') it.visual.dispose();
      root.destroy(); it.tex?.destroy();
      throw error;
    }
  }

  /** Preserve the approved white mat, icon, label and crown content. */
  function drawContent(g, w, h, it) {
    const k = it.kind;
    if (k === 'bubble' || k === 'ring') {
      const r = w / 2;
      // Even custom round content gets the contrast disc. Empty bubbles remain clear.
      if (k === 'ring' || it.label || it.icon || it.draw) {
        g.beginPath(); g.arc(r, r, r - 1.5, 0, Math.PI * 2); g.fillStyle = it.accent ? C.sun : C.cloud; g.fill();
        g.lineWidth = 1.6; g.strokeStyle = tokens.hairline; g.beginPath(); g.arc(r, r, r - 2, 0, Math.PI * 2); g.stroke();
      }
      if (it.draw) it.draw(g, w, h, it);
      else {
        const hasIcon = Boolean(it.icon);
        if (hasIcon) glyph(g, it.icon, r, it.label ? r - w * 0.12 : r, w * 0.16);
        if (it.label && !hasIcon && [...it.label].length <= 2) T(g, it.label, r, r + w * 0.17, { size: Math.round(w * 0.46), align: 'center' });
        else if (it.label) {
          const lines = wrapLines(g, it.label, w * 0.76, { size: Math.round(w * 0.15), weight: 700 }).slice(0, 2);
          const y0 = hasIcon ? r + w * 0.2 : r + w * 0.06 - (lines.length - 1) * w * 0.08 - (it.sub ? w * 0.06 : 0);
          lines.forEach((l, i) => T(g, l, r, y0 + i * w * 0.16, { size: Math.round(w * 0.15), align: 'center', max: w * 0.8 }));
          if (it.sub) T(g, it.sub, r, y0 + lines.length * w * 0.16, { size: Math.round(w * 0.11), weight: 400, align: 'center', color: SOFT, max: w * 0.74 });
        }
      }
      if (it.locked) crownBadge(g, w * 0.78, w * 0.2, w * 0.12);
      return;
    }
    const r = k === 'pill' ? h / 2 : 26;
    if (!it.noMat) {
      rr(g, 2, 2, w - 4, h - 4, r); g.fillStyle = it.accent && !it.corner ? C.sun : C.cloud; g.fill();
      g.lineWidth = 1.6; g.strokeStyle = tokens.hairline; rr(g, 2.5, 2.5, w - 5, h - 5, r); g.stroke();
    }
    if (it.draw) it.draw(g, w, h, it);
    else if (k === 'pill' && it.corner) {
      const size = it.size ?? Math.round(Math.min(40, h * 0.32));
      const subSize = Math.round(size * 0.58);
      const cy = it.sub ? h / 2 - subSize * 0.65 : h / 2;
      g.font = `700 ${size}px ${FONT}`;
      const tw = g.measureText(it.label ?? '').width;
      if (it.icon) glyph(g, it.icon, w / 2 - tw / 2 - size * 0.36 - 12, cy, size * 0.36);
      const centered = (role) => it.label === 'Back' ? {
        inkCenter: true, onBounds: (bounds) => it.textBounds.push({ role, ...bounds }),
      } : {};
      T(g, it.label ?? '', w / 2, cy + size * 0.36, { size, align: 'center', max: w - 32, ...centered('label') });
      if (it.sub) T(g, it.sub, w / 2, cy + size * 0.36 + subSize * 1.35,
        { size: subSize, weight: 400, align: 'center', color: SOFT, max: w - 32, ...centered('subtitle') });
    } else if (k === 'pill') {
      const size = it.size ?? Math.round(Math.min(26, h * 0.36));
      g.font = `700 ${size}px ${FONT}`;
      const tw = it.label ? g.measureText(it.label).width : 0, iw = it.icon ? size * 1.1 : 0, gap = it.icon && it.label ? 12 : 0;
      const x0 = (w - tw - iw - gap) / 2, cy = it.sub ? h * 0.42 : h / 2;
      if (it.icon) glyph(g, it.icon, x0 + iw / 2, cy, size * 0.42);
      if (it.label) T(g, it.label, x0 + iw + gap, cy + size * 0.36, { size });
      if (it.sub) T(g, it.sub, w / 2, h * 0.42 + size * 1.25, { size: Math.round(size * 0.62), weight: 400, align: 'center', color: SOFT, max: w - 24 });
    }
    if (it.locked) crownBadge(g, w - Math.min(22, h * 0.32) - 4, Math.min(22, h * 0.32) + 4, Math.min(18, h * 0.28));
  }

  function showTip(it) {
    if (disposed || !it.alive || it.removing || it.want < 1) return;
    if (tip?.of === it) return;
    hideTip();
    const right = it.x < 1100;
    const w = 400, h = 184, x = Math.max(w / 2 + 60, Math.min(1600 - w / 2 - 60, right ? it.x + it.w / 2 + w / 2 + 10 : it.x - it.w / 2 - w / 2 - 10));
    const y = Math.max(h / 2 + 60, Math.min(1000 - h / 2 - 60, it.y));
    const dim = add({ kind: 'plate', x: 800, y: 500, w: 9600, h: 6000, canvasScale: 0.0625, depth: 1, order: 400, noMat: true, name: 'premium-dim',
      draw: (g, W, H) => { g.fillStyle = 'rgba(0,15,30,0.48)'; g.fillRect(0, 0, W, H); } });
    const panel = add({ kind: 'panel', x, y, w, h, depth: (it.depth ?? 1.75) - 0.05, order: 410, name: 'premium-tip',
      draw: (g) => { crown(g, 38, 52, 16); T(g, 'Part of AeroBeat Premium', 70, 59, { size: 21, max: w - 96 }); } });
    const close = add({ kind: 'bubble', x: x + w / 2 + 6, y: y - h / 2 - 6, w: 56, depth: (it.depth ?? 1.75) - 0.09, order: 430, icon: 'close', name: 'premium-close', onSelect: () => hideTip() });
    const btn = add({ kind: 'pill', x, y: y + 40, w: 200, h: 52, depth: (it.depth ?? 1.75) - 0.08, order: 420, accent: true, label: 'Upgrade', name: 'premium-upgrade', onSelect: () => { hideTip(); onUpgrade(it); } });
    for (const p of [dim, panel, btn, close]) p.visual.setOverlay(true);
    tip = { of: it, parts: [dim, panel, btn, close],
      muted: menu.hands.targets.filter((t) => !t.disabled && t.name !== it.id && t.name !== btn.id && t.name !== close.id) };
    for (const t of tip.muted) t.disabled = true;
  }
  function hideTip() {
    if (!tip) return;
    const old = tip; tip = null;
    for (const p of old.parts) remove(p);
    for (const t of old.muted) {
      const owner = [...items].find((it) => it.id === t.name);
      t.disabled = Boolean(owner && (owner.disabled || owner.hidden || owner.removing));
    }
  }
  function remove(it) {
    if (!items.has(it) || !it.alive) return;
    if (tip?.of === it) hideTip();
    cancelReveal(it);
    it.want = 0; it.removing = true;
    const target = registration(it);
    if (target) target.disabled = true;
  }
  function destroy(it) {
    if (!it.alive) return;
    it.alive = false; items.delete(it); cancelReveal(it);
    if (it.target) { menu.removeTarget(it.id); it.target = null; }
    it.visual.dispose();
    it.root.destroy();
    it.tex?.destroy(); it.tex = null; it.canvas = null;
    for (let i = overflow.length - 1; i >= 0; i--) if (overflow[i].part === (it.key ?? it.id)) overflow.splice(i, 1);
  }

  const tmp = new pc.Vec3();
  let lastTime = ctx.time;
  function update(dt) {
    if (disposed) return;
    // Use the runtime's elapsed animation clock, not the engine's capped delta.
    const elapsed = ctx.time - lastTime; lastTime = ctx.time;
    dt = Math.min(0.1, dt);
    for (const it of [...items]) {
      it.show = it.want > it.show ? Math.min(it.want, it.show + elapsed / 0.5) : Math.max(it.want, it.show - elapsed / 0.32);
      if (it.removing && it.show <= 0) { destroy(it); continue; }
      syncTarget(it);
      const vis = it.show > 0.001 && !it.hidden;
      const nativeReveal = it.nativeRevealPending;
      it.nativeRevealPending = vis && !it.root.enabled;
      it.root.enabled = vis;
      if (!vis) continue;
      const t = it.target;
      // Hands runs before kit: its first hit test follows root enablement by one update.
      // Preserve resting protection even when reveal jumps straight to 1 with no partial frame.
      if (t && (nativeReveal || it.show < 0.99) && t.hover) t.blocked = true;
      const hover = t && t.hover && t.live && !it.disabled ? 1 : 0;
      it.hoverAmt = approach(it.hoverAmt, hover, dt, 10);
      it.armSm = approach(it.armSm, t && !it.disabled ? t.arm : 0, dt, 12);
      it.flash = Math.max(0, it.flash - dt * 2.5);
      const s = it.want >= it.show ? easeOutBack(it.show) : it.show;
      const lift = (s - 1) * 90 + it.hoverAmt * 8 + it.armSm * 14;
      tmp.copy(it.base); it.root.setPosition(tmp.x, tmp.y + lift * it.px, tmp.z);
      it.visual.update({ alpha: clamp01(it.show * 1.4) * (it.disabled ? 0.45 : 1) * (it.fade ?? 1),
        hover: it.hoverAmt, arm: Number.isFinite(it.progress) ? it.progress : it.armSm,
        flash: it.flash, locked: Boolean(it.locked), accent: Boolean(it.accent) });
    }
  }
  menu.app.on('update', update);

  /** Live Back ink bounds, in canvas pixels and projected render-target pixels. */
  function textBounds() {
    const rows = [];
    for (const it of items) {
      if (!it.corner || it.label !== 'Back' || !it.alive || it.removing || it.hidden || it.show < 0.99 || it.want < 1) continue;
      const [w, h] = it.plateSize;
      const bubble = ctx.camera.camera.worldToScreen(it.root.getPosition());
      const matrix = it.inner.getWorldTransform();
      for (const b of it.textBounds ?? []) {
        const points = [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]].map(([x, y]) =>
          ctx.camera.camera.worldToScreen(matrix.transformPoint(new pc.Vec3(x - w / 2, h / 2 - y, 0))));
        const left = Math.min(...points.map((p) => p.x)), right = Math.max(...points.map((p) => p.x));
        rows.push({ part: it.key ?? it.id, id: it.id, role: b.role, text: b.text,
          local: { left: b.left, right: b.right, top: b.top, bottom: b.bottom,
            centerX: (b.left + b.right) / 2, bubbleCenterX: w / 2, deltaX: (b.left + b.right - w) / 2 },
          projected: { left, right, top: Math.min(...points.map((p) => p.y)), bottom: Math.max(...points.map((p) => p.y)),
            centerX: (left + right) / 2, bubbleCenterX: bubble.x, deltaX: (left + right) / 2 - bubble.x } });
      }
    }
    return rows;
  }
  let unsubscribeDestroy = menu.onDestroy(dispose);
  function dispose() {
    if (disposed) return;
    disposed = true;
    menu.app.off('update', update);
    unsubscribeDestroy?.(); unsubscribeDestroy = null;
    hideTip();
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    for (const it of [...items]) destroy(it);
    supplier.dispose();
    TEXT_BOX.current = null; overflow.length = 0; onUpgrade = () => {};
  }
  return {
    ctx, pc, tokens, draw, add, remove, items, hideTip, showTip, textBounds, dispose,
    diagnostics: { overflow, textBounds },
    set onUpgrade(fn) { onUpgrade = fn; },
    clear(filter = () => true) { hideTip(); for (const it of items) if (!it.keep && filter(it)) remove(it); },
    reveal(list, { delay = 0.12, stagger = 0.035 } = {}) {
      if (disposed) return;
      list.forEach((it, i) => {
        if (!items.has(it) || !it.alive || it.removing) return;
        cancelReveal(it); it.want = 0;
        timers.set(it, setTimeout(() => {
          timers.delete(it);
          if (!disposed && it.alive && !it.removing) it.want = 1;
        }, (delay + i * stagger) * 1000));
      });
    },
  };
}
