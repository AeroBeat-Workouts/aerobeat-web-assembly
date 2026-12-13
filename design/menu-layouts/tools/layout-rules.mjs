// Layout-rule probes (Derrick Dec 7 18:46) for tools/e2e.mjs checkLayoutRules. Read-only: they observe the live
// kit layout and parts; e2e drives the viewport and fixtures. Sizes come from the kit (no hard-coded profile values).
//   (3) live resize: after a window resize (no navigation) the bars and centre panels reflow to kit.layout.
//   (4)/(2) centre panels lie inside kit.layout.centre, and their DRAWN frame rims keep at least the kit gap to the
//       drawn top and bottom bars (measured from the rendered meshes, so a kit rim wider than w/h is caught).
//   (5) scroll lists: chevrons absent when every item fits, present otherwise; when a list scrolls, its rows
//       fill the panel (no unused band taller than one row pitch below the list and its chevrons).

// In-page: every live menu panel's item bounds (part root scale and position, projected) and its DRAWN outline
// (the front face of every mesh under the part root, frame rim included, projected to design px). No constants:
// the rim is whatever the kit actually draws.
const PANEL_RECTS = `(() => {
  const ml = window.__ml, menu = ml.menu, V = menu.context.camera.getPosition().constructor;
  const proj = v => menu.designProject(v, new V());
  return [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.kind === 'panel' && i.root.enabled && (i.depth ?? 1.75) <= 2.5).map(it => {
    // Each mesh's front-face corners [tl, tr, bl, br] in design px; the outline is their union.
    const quads = [];
    const walk = e => {
      for (const mi of (e.render?.meshInstances ?? [])) {
        const a = mi.mesh.aabb, c = a.center, h = a.halfExtents, M = mi.node.getWorldTransform(), w = new V();
        const z = [-1, 1].map(sz => { M.transformPoint(new V(c.x, c.y, c.z + sz * h.z), w); return proj(w).z; }), f = z[0] < z[1] ? -1 : 1;
        quads.push([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sy]) => { M.transformPoint(new V(c.x + sx * h.x, c.y + sy * h.y, c.z + f * h.z), w); const q = proj(w); return [q.x, q.y]; }));
      }
      for (const ch of e.children) walk(ch);
    };
    walk(it.root);
    const s = it.root.getLocalScale().x / it.px, c = proj(it.base);
    // Yawed (the kit turns VR side panels toward the viewer): its left and right edges draw at different heights.
    const edgeH = q => [Math.abs(q[2][1] - q[0][1]), Math.abs(q[3][1] - q[1][1])];
    const yawed = quads.some(q => Math.abs(edgeH(q)[0] - edgeH(q)[1]) > 1);
    // In XR the bar rotates about its inner edge, not its center. Measure both
    // ends of the nominal face there; decorative rims remain in quads above.
    let hinge;
    const sign = it.key === 'v2-header-bg' ? 1 : it.key === 'v2-nav-bg' ? -1 : 0;
    if (menu.xr.active && sign) {
      const l = ml.kit.layout, ctx = menu.context, M = it.root.getWorldTransform();
      const wantY = sign > 0 ? l.headerY + l.headerH / 2 : l.footerY - l.footerH / 2;
      const inv = ctx.cameraRotation.clone().invert();
      const up = inv.transformVector(M.transformVector(new V(0, 1, 0), new V()), new V());
      const pitch = Math.atan2(up.z, up.y) * 180 / Math.PI;
      const ends = [-1, 1].map(side => {
        const p = M.transformPoint(new V(side * it.w / 2, -sign * it.h / 2, 0), new V());
        const offset = inv.transformVector(p.sub(ctx.worldAt(800, wantY, it.depth)), new V());
        return { y: wantY - offset.y / ctx.pxAt(it.depth), depthError: offset.z / ctx.pxAt(it.depth) };
      });
      hinge = { ends, wantY, pitch, wantPitch: sign * 45 };
    }
    return { key: it.key, hinge, keep: Boolean(it.keep), w: it.w, h: it.h, top: c.y - it.h * s / 2, bottom: c.y + it.h * s / 2, quads, yawed,
      left: Math.min(...quads.flat().map(q => q[0])), right: Math.max(...quads.flat().map(q => q[0])),
      rimTop: Math.min(...quads.flat().map(q => q[1])), rimBottom: Math.max(...quads.flat().map(q => q[1])) };
  });
})()`;
/** Drawn edge of a panel over the x-range it shares with a bar: the panel's top (or bottom) edge is a straight line
 * per mesh (a yawed VR side panel slopes), so its extreme over the overlap is at an end of that range. */
function edgeOver(panel, bar, side) {
  const lo = Math.max(panel.left, bar.left), hi = Math.min(panel.right, bar.right);
  if (hi <= lo) return null;
  let best = side === 'top' ? Infinity : -Infinity;
  for (const [tl, tr, bl, br] of panel.quads) {
    const [a, b] = side === 'top' ? [tl, tr] : [bl, br];
    for (const x of [lo, hi]) {
      const t = b[0] === a[0] ? 0 : Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))), y = a[1] + (b[1] - a[1]) * t;
      best = side === 'top' ? Math.min(best, y) : Math.max(best, y);
    }
  }
  return best;
}
/** Live layout facts plus every centre panel's item bounds and drawn rim (header/footer bars included). */
export function layoutFacts(page) {
  return page.evaluate(src => {
    const ml = window.__ml, l = ml.kit.layout, rects = (0, eval)(src);
    return { screen: window.__screen, xr: ml.menu.xr.active, profile: l.profile, gap: l.gap,
      headerY: l.headerY, footerY: l.footerY, centre: { top: l.centre.top, bottom: l.centre.bottom },
      header: rects.find(r => r.key === 'v2-header-bg'), footer: rects.find(r => r.key === 'v2-nav-bg'),
      panels: rects.filter(r => !r.keep && r.w >= 300 && r.h >= 100) };
  }, PANEL_RECTS);
}
/** Rules 4 and 2: [] when the bars sit on kit.layout, every centre panel's bounds lie inside kit.layout.centre, and
 * the DRAWN rims keep at least the kit gap to both bars (so frames never touch or draw over a bar). Rim findings on
 * a yawed panel carry kitGap: the host bounds are inside the centre, the kit's VR side-panel yaw draws past them. */
function barAligned(r, y, xr, tol = 0.5) {
  if (!r) return false;
  if (!xr) return Math.abs((r.top + r.bottom) / 2 - y) <= tol;
  const h = r.hinge;
  return h?.ends.length === 2 && Math.abs(h.pitch - h.wantPitch) <= 0.5
    && h.ends.every(p => Math.abs(p.y - h.wantY) <= tol && Math.abs(p.depthError) <= tol);
}
export function panelViolations(f, tol = 0.5) {
  const out = [];
  for (const [key, r, y] of [['v2-header-bg', f.header, f.headerY], ['v2-nav-bg', f.footer, f.footerY]]) {
    if (!barAligned(r, y, f.xr, tol)) out.push(f.xr ? { bar: key, hinge: r?.hinge ?? null }
      : { bar: key, y: r && (r.top + r.bottom) / 2, want: y });
  }
  for (const p of f.panels) {
    if (p.top < f.centre.top - tol || p.bottom > f.centre.bottom + tol) out.push({ panel: p.key, bounds: [Math.round(p.top), Math.round(p.bottom)], centre: [Math.round(f.centre.top), Math.round(f.centre.bottom)] });
    const top = f.header && edgeOver(p, f.header, 'top'), bottom = f.footer && edgeOver(p, f.footer, 'bottom');
    const above = top == null ? Infinity : top - f.header.rimBottom, below = bottom == null ? Infinity : f.footer.rimTop - bottom;
    if (above < f.gap - 1 || below < f.gap - 1) out.push({ panel: p.key, rimGap: [Math.round(above), Math.round(below)], want: f.gap, ...(p.yawed ? { kitGap: true } : {}) });
  }
  return out;
}

/** Rule 3: resize the viewport WITHOUT navigating and time (from the page's own resize event) until the
 * bars sit on the new kit.layout and every centre panel is back inside kit.layout.centre. Returns ms (Infinity
 * if never within 3 s) and the final state. */
export async function resizeReflow(page, size) {
  await page.evaluate(() => {
    window.__mlResizeAt = null;
    addEventListener('resize', () => { window.__mlResizeAt ??= performance.now(); }, { once: true });
  });
  await page.setViewportSize(size);
  return page.evaluate(([size, src, alignedSrc]) => new Promise(done => {
    const aligned = (0, eval)(alignedSrc), t0 = performance.now();
    const check = () => {
      const l = window.__ml.kit.layout, rects = (0, eval)(src);
      const bar = (key, y) => rects.some(r => r.key === key && aligned(r, y, window.__ml.menu.xr.active));
      const panels = rects.filter(r => !r.keep && r.w >= 300 && r.h >= 100);
      const out = panels.filter(r => r.top < l.centre.top - 0.5 || r.bottom > l.centre.bottom + 0.5);
      const resized = innerWidth === size.width && innerHeight === size.height && window.__mlResizeAt !== null;
      const ready = resized && bar('v2-header-bg', l.headerY) && bar('v2-nav-bg', l.footerY) && panels.length > 0 && !out.length;
      if (ready) return done({ ms: performance.now() - window.__mlResizeAt, screen: window.__screen });
      if (performance.now() - t0 > 3000) return done({ ms: Infinity, screen: window.__screen, resized, bars: [bar('v2-header-bg', l.headerY), bar('v2-nav-bg', l.footerY)],
        out: out.map(r => [r.key, Math.round(r.top), Math.round(r.bottom)]), centre: [Math.round(l.centre.top), Math.round(l.centre.bottom)] });
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  }), [size, PANEL_RECTS, `(${barAligned})`]);
}

/** Rule 5: every clipped scroll list on screen (rows tagged by the host's scroll registry with it.scrollList).
 * Returns one record per list with its verdict. */
export function scrollLists(page) {
  return page.evaluate(() => {
    const INNER = window.__ml.innerPad; // the kit's coloured-inner padding (NARROW.inner), read from the running build
    const ml = window.__ml, live = [...ml.kit.items].filter(i => i.alive && !i.removing);
    const lists = new Map();
    for (const i of live) {
      if (!i.scrollViewports || !i.scrollList || i.scrollAbsent) continue;
      (lists.get(i.scrollList) ?? lists.set(i.scrollList, []).get(i.scrollList)).push(i);
    }
    const out = [];
    for (const [id, rows] of lists) {
      const v = rows[0].scrollViewports[0];
      // The shared Search screen names its lists ('filters'/'results'/'songs') without tagging their chevrons:
      // associate those by the list's chevron key prefix.
      const named = { filters: 'search-filter', results: 'search-results', songs: 'search-songs' }[id];
      const arrows = live.filter(i => !i.scrollViewports && /-(up|down|prev|next)$/.test(i.key ?? '') && (i.scrollList === id || (named && i.key.startsWith(`${named}-`))));
      const shownArrows = arrows.filter(a => !a.hidden);
      // Content extent from the rows' current positions (scrolling preserves their spacing).
      const top = Math.min(...rows.map(r => r.y - r.h / 2)), bottom = Math.max(...rows.map(r => r.y + r.h / 2));
      const fits = bottom - top <= v.h + 0.5;
      const ys = [...new Set(rows.map(r => Math.round(r.y)))].sort((a, b) => a - b);
      const pitch = ys.length > 1 ? Math.min(...ys.slice(1).map((y, k) => y - ys[k]).filter(d => d > 1)) : rows[0].h;
      // The owning panel: the smallest centre panel containing the viewport's centre.
      const owner = live.filter(p => p.kind === 'panel' && !p.keep && !p.hidden && Math.abs(p.x - (v.x + v.w / 2)) <= p.w / 2 && Math.abs(p.y - (v.y + v.h / 2)) <= p.h / 2)
        .sort((a, b) => a.w * a.h - b.w * b.h)[0];
      const usedBottom = Math.max(v.y + v.h, ...shownArrows.map(a => a.y + a.h / 2));
      const unused = owner ? owner.y + owner.h / 2 - INNER - usedBottom : null;
      const chevronsOk = fits ? shownArrows.length === 0 : arrows.length > 0 && shownArrows.length === arrows.length;
      const fillOk = fits || unused === null || unused < pitch - 0.5;
      out.push({ list: rows[0].key.replace(/-?\d+$|-[a-z0-9]+$/, ''), owner: owner?.key, items: rows.length, fits, arrows: arrows.map(a => a.key), shown: shownArrows.length,
        viewH: Math.round(v.h), pitch: Math.round(pitch), unused: unused === null ? null : Math.round(unused), ok: chevronsOk && fillOk, chevronsOk, fillOk });
    }
    return out;
  });
}

/** Derrick Dec 8 10:53: every vertical list's Up/Down chevrons are a centred pair BENEATH the list (never beside or
 * above it). For each scrolling vertical list (rows + arrows sharing it.scrollList): both arrows visible, on one row
 * below the clip window's bottom, symmetric about the window's centre x. Lists whose items all fit show no arrows. */
export function chevronsBeneath(page, keyFilter = null) {
  return page.evaluate(source => {
    const only = source ? new RegExp(source) : null;
    const live = [...window.__ml.kit.items].filter(i => i.alive && !i.removing);
    const lists = new Map();
    for (const i of live) if (i.scrollViewports && i.scrollList && !i.scrollAbsent) (lists.get(i.scrollList) ?? lists.set(i.scrollList, []).get(i.scrollList)).push(i);
    const out = [];
    for (const [id, rows] of lists) {
      const named = { filters: 'search-filter', results: 'search-results', songs: 'search-songs' }[id];
      const arrows = live.filter(i => !i.scrollViewports && /-(up|down)$/.test(i.key ?? '') && !i.hidden && (i.scrollList === id || (named && i.key.startsWith(`${named}-`))));
      if (!arrows.length || (only && !arrows.some(a => only.test(a.key)))) continue;
      const v = rows[0].scrollViewports[0], cx = v.x + v.w / 2, bottom = v.y + v.h;
      const [up, down] = ['up', 'down'].map(d => arrows.find(a => a.key.endsWith(`-${d}`)));
      const ok = Boolean(up && down) && Math.abs(up.y - down.y) < 0.5 && up.y - up.h / 2 >= bottom - 0.5
        && Math.abs((up.x + down.x) / 2 - cx) <= 1 && up.x < down.x;
      out.push({ list: up?.key.replace(/-up$/, '') ?? arrows[0].key, ok, window: { x: Math.round(v.x), y: Math.round(v.y), w: Math.round(v.w), h: Math.round(v.h) },
        up: up && [Math.round(up.x), Math.round(up.y)], down: down && [Math.round(down.x), Math.round(down.y)] });
    }
    return out;
  }, keyFilter);
}
