// Text / icon / plate overlap check (Derrick Dec 7 18:55: "icon images are drawn ON TOP of the button text").
// Used by legibility.mjs (fixture × viewport sweep + IWER VR) and e2e.mjs (--home-v2-only).
// An init hook records, per canvas, the device-pixel box of every drawn ink run: fillText/strokeText (measureText
// actual bounds), drawImage, fillRect/strokeRect and every fill()/stroke() of the current path or a Path2D (the
// path's bounds, arcs sampled, strokes widened by their line width), all clipped to the active clip() and canvas.
// That covers kit glyph()/crown()/coverRect() and host-drawn icons without wrapping the kit's functions.
// Per live kit item: (1) a text run that crosses another ink box drawn on the same canvas (an icon, image, divider,
// other text) unless that box fully contains the text (its plate/background); (2) across items in design-frame
// space: two parts whose ink extents partly overlap (neither contains the other: not parent/child), and a part's
// text crossed by another part's ink. Intentional overlays are listed in ALLOW with a reason.

/** Explicit intentional overlays. Each entry matches finding fields by regex; keep reasons concrete. */
export const ALLOW = [
  // Settings > Avatar ghost: one articulated figure built from overlapping limb/joint plates (screens-avatar-v2.js
  // pill()/ball()); the segments are meant to meet and overlap at the joints. No text is drawn on them.
  { kind: '^part-part$', part: '^avatar-fig-', other: '^avatar-fig-', reason: 'avatar ghost figure: limb plates overlap at joints by design' },
  // Kit celebrationBurst (onboarding-shell.js): a ~1 s non-interactive ring/sparkle that plays once over the badge and
  // fades out across nearby copy; it is hidden at rest, so only a mid-animation read sees it.
  { part: '-celebrate$', reason: 'kit celebration burst: transient fading overlay, hidden at rest' },
  { kind: '^text-part$', other: '-celebrate$', reason: 'kit celebration burst: transient fading overlay, hidden at rest' },
  // Kit ParentApproved draws its heading/feature copy on their own parts, so a mid-burst read reports part-part.
  { kind: '^part-part$', other: '-celebrate$', reason: 'kit celebration burst: transient fading overlay, hidden at rest' },
  // Home playlist hover card (Derrick Dec 8 item 8): a transient informational overlay above the tiles, shown only
  // while the pointer/ray rests on a tile and hidden at rest.
  { part: '^v2-playlist-card$', reason: 'playlist hover card: transient overlay above the tiles, hidden at rest' },
  { other: '^v2-playlist-card$', reason: 'playlist hover card: transient overlay above the tiles, hidden at rest' },
];

/** Record ink boxes per canvas (device px of that canvas). Chains existing wrappers; installs once per page. */
export async function installOverlapHooks(page) {
  await page.addInitScript(() => {
    if (window.__mlInk) return;
    const P = CanvasRenderingContext2D.prototype, ink = window.__mlInk = new WeakMap(), states = new WeakMap(), p2Box = new WeakMap();
    const st = g => { let s = states.get(g); if (!s) states.set(g, s = { path: null, pts: [], clip: null, stack: [] }); return s; };
    const grow = (b, x, y) => { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; };
    // pts: the current path as device-px polylines (NaN breaks subpaths), for stroke-segment tests.
    const addPts = (g, pts, move = false) => {
      const s = st(g), t = g.getTransform(); s.path ??= [Infinity, Infinity, -Infinity, -Infinity];
      if (move && s.pts.length) s.pts.push(NaN, NaN);
      for (let i = 0; i < pts.length; i += 2) {
        const x = t.a * pts[i] + t.c * pts[i + 1] + t.e, y = t.b * pts[i] + t.d * pts[i + 1] + t.f;
        grow(s.path, x, y); if (s.pts.length < 4000) s.pts.push(x, y);
      }
    };
    const boxOf = (g, pts) => { const t = g.getTransform(), b = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < pts.length; i += 2) grow(b, t.a * pts[i] + t.c * pts[i + 1] + t.e, t.b * pts[i] + t.d * pts[i + 1] + t.f); return b; };
    const TAU = Math.PI * 2;
    const arcPts = (x, y, rx, ry, rot, a0, a1, ccw) => {
      let d;
      if (!ccw) d = a1 - a0 >= TAU ? TAU : ((a1 - a0) % TAU + TAU) % TAU;
      else d = a0 - a1 >= TAU ? -TAU : -(((a0 - a1) % TAU + TAU) % TAU);
      const out = [], n = 32, c = Math.cos(rot), s = Math.sin(rot);
      for (let i = 0; i <= n; i++) { const a = a0 + d * i / n, ex = rx * Math.cos(a), ey = ry * Math.sin(a); out.push(x + ex * c - ey * s, y + ex * s + ey * c); }
      return out;
    };
    const wrap = (name, before) => { const f = P[name]; P[name] = function (...a) { before(this, a); return f.apply(this, a); }; };
    wrap('beginPath', g => { const s = st(g); s.path = null; s.pts = []; });
    wrap('moveTo', (g, a) => addPts(g, a.slice(0, 2), true));
    wrap('lineTo', (g, a) => addPts(g, a.slice(0, 2)));
    wrap('quadraticCurveTo', (g, a) => addPts(g, a.slice(0, 4)));
    wrap('bezierCurveTo', (g, a) => addPts(g, a.slice(0, 6)));
    wrap('arcTo', (g, a) => addPts(g, a.slice(0, 4)));
    wrap('rect', (g, [x, y, w, h]) => addPts(g, [x, y, x + w, y, x + w, y + h, x, y + h, x, y], true));
    wrap('roundRect', (g, [x, y, w, h]) => addPts(g, [x, y, x + w, y, x + w, y + h, x, y + h, x, y], true));
    wrap('arc', (g, [x, y, r, a0, a1, ccw]) => addPts(g, arcPts(x, y, r, r, 0, a0, a1, ccw)));
    wrap('ellipse', (g, [x, y, rx, ry, rot, a0, a1, ccw]) => addPts(g, arcPts(x, y, rx, ry, rot, a0, a1, ccw)));
    wrap('save', g => { const s = st(g); s.stack.push(s.clip); });
    wrap('restore', g => { const s = st(g); if (s.stack.length) s.clip = s.stack.pop(); });
    // Path2D bounds: rasterise once (path units -2048..2048 at 1/4 resolution) on an unwrapped OffscreenCanvas.
    const path2dBox = p => {
      let b = p2Box.get(p); if (b) return b;
      const N = 1024, oc = new OffscreenCanvas(N, N), o = oc.getContext('2d', { willReadFrequently: true });
      o.setTransform(0.25, 0, 0, 0.25, N / 2, N / 2); o.fill(p); o.lineWidth = 4; o.stroke(p);
      const d = o.getImageData(0, 0, N, N).data; b = [Infinity, Infinity, -Infinity, -Infinity];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3]) grow(b, (x - N / 2) * 4, (y - N / 2) * 4), grow(b, (x + 1 - N / 2) * 4, (y + 1 - N / 2) * 4);
      p2Box.set(p, b); return b;
    };
    const p2Device = (g, p) => { const b = path2dBox(p); return b[0] > b[2] ? null : boxOf(g, [b[0], b[1], b[2], b[1], b[0], b[3], b[2], b[3]]); };
    wrap('clip', (g, a) => {
      const s = st(g), b = a[0] instanceof Path2D ? p2Device(g, a[0]) : s.path;
      const c = b ? [...b] : [0, 0, 0, 0];
      s.clip = s.clip ? [Math.max(s.clip[0], c[0]), Math.max(s.clip[1], c[1]), Math.min(s.clip[2], c[2]), Math.min(s.clip[3], c[3])] : c;
    });
    const clear = style => typeof style === 'string' && (/^transparent$/i.test(style) || /^(rgba|hsla)\([^)]*[,/]\s*0(\.0+)?\s*\)$/i.test(style.replace(/\s+/g, ' ')));
    const emit = (g, rec, style) => {
      if (!(g.globalAlpha > 0.02) || !['source-over', 'source-atop'].includes(g.globalCompositeOperation) || clear(style)) return;
      const s = st(g), b = rec.b, c = s.clip ?? [0, 0, g.canvas.width, g.canvas.height];
      rec.b = [Math.max(b[0], c[0], 0), Math.max(b[1], c[1], 0), Math.min(b[2], c[2], g.canvas.width), Math.min(b[3], c[3], g.canvas.height)];
      if (!(rec.b[2] - rec.b[0] > 0.5 && rec.b[3] - rec.b[1] > 0.5)) return;
      rec.clip = [Math.max(c[0], 0), Math.max(c[1], 0), Math.min(c[2], g.canvas.width), Math.min(c[3], g.canvas.height)];
      const rows = ink.get(g.canvas) ?? []; if (rows.length < 4000) rows.push(rec); ink.set(g.canvas, rows);
    };
    const scale = g => { const t = g.getTransform(); return Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)); };
    const fillOrStroke = (op) => (g, a) => {
      const p2 = a[0] instanceof Path2D, b = p2 ? p2Device(g, a[0]) : st(g).path;
      if (!b || !(b[0] <= b[2])) return;
      const w = op === 'stroke' ? g.lineWidth * scale(g) / 2 : 0;
      // A stroked current path keeps its polyline and half width: ink lies only along it (a ring around text is clear).
      emit(g, { op, b: [b[0] - w, b[1] - w, b[2] + w, b[3] + w], ...(op === 'stroke' && !p2 ? { pts: [...st(g).pts], hw: w } : {}) }, op === 'stroke' ? g.strokeStyle : g.fillStyle);
    };
    wrap('fill', fillOrStroke('fill'));
    wrap('stroke', fillOrStroke('stroke'));
    wrap('fillRect', (g, [x, y, w, h]) => emit(g, { op: 'rect', b: boxOf(g, [x, y, x + w, y, x, y + h, x + w, y + h]) }, g.fillStyle));
    wrap('strokeRect', (g, [x, y, w, h]) => { const k = g.lineWidth * scale(g) / 2, b = boxOf(g, [x, y, x + w, y, x, y + h, x + w, y + h]);
      emit(g, { op: 'stroke', b: [b[0] - k, b[1] - k, b[2] + k, b[3] + k] }, g.strokeStyle); });
    wrap('drawImage', (g, a) => {
      const img = a[0];
      if (img instanceof HTMLImageElement && !(img.complete && img.naturalWidth)) return;
      const [x, y, w, h] = a.length >= 9 ? a.slice(5, 9) : a.length >= 5 ? a.slice(1, 5) : [a[1], a[2], img.width, img.height];
      emit(g, { op: 'image', b: boxOf(g, [x, y, x + w, y, x, y + h, x + w, y + h]) }, null);
    });
    for (const op of ['fillText', 'strokeText']) wrap(op, (g, [text, x, y]) => {
      const m = g.measureText(String(text));
      emit(g, { op: 'text', text: String(text), b: boxOf(g, [x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y - m.actualBoundingBoxAscent,
        x - m.actualBoundingBoxLeft, y + m.actualBoundingBoxDescent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]) }, op === 'fillText' ? g.fillStyle : g.strokeStyle);
    });
  });
}

// Parts that never define the review layout: the Demo picker and the premium tip overlay (as legibility.mjs).
const IGNORE = '^(demo-|premium-)';

/** Current-screen overlap findings (before ALLOW). Boxes are design-frame px for cross-part findings and the
 * part's own design px for same-canvas findings. */
export function overlapRaw(page) {
  return page.evaluate(IGNORE => {
    const ml = window.__ml, menu = ml.menu, xr = menu.xr.active, ignore = new RegExp(IGNORE), INK = window.__mlInk;
    const TOL = 2, CONTAIN = 1;
    const live = [...ml.kit.items].filter(i => i.alive && !i.removing && !i.hidden && i.want === 1 && i.canvas && !ignore.test(i.key ?? ''));
    const letters = t => /[\p{L}\p{N}]/u.test(t);
    const inter = (A, B) => [Math.min(A[2], B[2]) - Math.max(A[0], B[0]), Math.min(A[3], B[3]) - Math.max(A[1], B[1])];
    const contains = (A, B, tol = CONTAIN) => A[0] <= B[0] + tol && A[1] <= B[1] + tol && A[2] >= B[2] - tol && A[3] >= B[3] - tol;
    const r1 = v => Math.round(v * 10) / 10, rb = b => b.map(r1);
    // Does a stroke polyline (half width hw, limited to clip) put ink inside box T (shrunk by TOL)? Liang–Barsky per segment.
    const strokeHits = (pts, hw, clip, T) => {
      let R = [T[0] + TOL - hw, T[1] + TOL - hw, T[2] - TOL + hw, T[3] - TOL + hw];
      if (clip) R = [Math.max(R[0], clip[0]), Math.max(R[1], clip[1]), Math.min(R[2], clip[2]), Math.min(R[3], clip[3])];
      if (!(R[0] < R[2] && R[1] < R[3])) return false;
      for (let k = 0; k + 3 < pts.length; k += 2) {
        const x0 = pts[k], y0 = pts[k + 1], x1 = pts[k + 2], y1 = pts[k + 3];
        if ([x0, y0, x1, y1].some(Number.isNaN)) continue;
        let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
        const ok = [[-dx, x0 - R[0]], [dx, R[2] - x0], [-dy, y0 - R[1]], [dy, R[3] - y0]].every(([p, q]) => {
          if (p === 0) return q >= 0;
          const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
          return true;
        });
        if (ok && t0 <= t1) return true;
      }
      return false;
    };
    const panels = new Set(live.map(i => i.containingPanel).filter(Boolean));
    const findings = [], seen = new Set();
    const push = f => { const k = `${f.kind}|${f.part}|${f.other ?? ''}|${f.text ?? ''}`; if (!seen.has(k)) { seen.add(k); findings.push(f); } };
    const parts = live.map(i => {
      const [pw, ph] = i.plateSize ?? [i.w, i.h ?? i.w], Sx = i.canvas.width / pw, Sy = i.canvas.height / ph;
      const recs = (INK?.get(i.canvas) ?? []).map(r => ({ ...r, b: [r.b[0] / Sx, r.b[1] / Sy, r.b[2] / Sx, r.b[3] / Sy],
        clip: r.clip && [r.clip[0] / Sx, r.clip[1] / Sy, r.clip[2] / Sx, r.clip[3] / Sy], pts: r.pts?.map((v, k) => v / (k % 2 ? Sy : Sx)), hw: r.hw && r.hw / Sx }));
      // Design-frame placement (as the legibility lint): VR panel controls in their panel's authored plane.
      let cx, cy, s;
      if (xr && (i.panelProjected || panels.has(i))) { cx = i.x; cy = i.y; s = 1; }
      else { const p = menu.designProject(i.base); cx = p.x; cy = p.y; s = i.root.getLocalScale().x / i.px; }
      const toFrame = b => [cx + (b[0] - pw / 2) * s, cy + (b[1] - ph / 2) * s, cx + (b[2] - pw / 2) * s, cy + (b[3] - ph / 2) * s];
      const frameRecs = recs.map(r => ({ ...r, f: toFrame(r.b), fclip: r.clip && toFrame(r.clip), fpts: r.pts?.map((v, k) => k % 2 ? cy + (v - ph / 2) * s : cx + (v - pw / 2) * s), fhw: r.hw && r.hw * s }));
      const inkBox = frameRecs.reduce((b, r) => [Math.min(b[0], r.f[0]), Math.min(b[1], r.f[1]), Math.max(b[2], r.f[2]), Math.max(b[3], r.f[3])], [Infinity, Infinity, -Infinity, -Infinity]);
      return { i, key: i.key ?? i.id, recs: frameRecs, inkBox, s };
    }).filter(p => p.recs.length);
    // (1) Same canvas: text vs any other ink that does not fully contain it.
    for (const p of parts) {
      const texts = p.recs.filter(r => r.op === 'text' && letters(r.text));
      for (const T of texts) for (const X of p.recs) {
        if (X === T) continue;
        const [ix, iy] = inter(T.b, X.b);
        if (!(ix > TOL && iy > TOL)) continue;
        // A stroked path is judged only by its line (a ring around text is clear, a stroke across it is not);
        // its bounding box neither proves nor excuses overlap (Home goal ring: partial arc vs DAYS, Dec 8).
        if (X.pts ? !strokeHits(X.pts, X.hw, X.clip, T.b) : contains(X.b, T.b)) continue;
        if (X.op === 'text' && X.text === T.text && Math.abs(X.b[0] - T.b[0]) < 1 && Math.abs(X.b[1] - T.b[1]) < 1) continue; // outline + fill of one label
        if (X.op === 'text' && letters(X.text)) { if (texts.indexOf(X) < texts.indexOf(T)) continue; }
        const kind = X.op === 'text' ? (letters(X.text) ? 'text-text' : 'text-glyph') : X.op === 'image' ? 'text-image' : 'text-icon';
        push({ kind, part: p.key, text: T.text.slice(0, 40), other: X.op === 'text' ? X.text.slice(0, 20) : X.op, overlap: [r1(ix), r1(iy)], textBox: rb(T.b), otherBox: rb(X.b) });
      }
    }
    // (2) Across parts in the design frame.
    for (let a = 0; a < parts.length; a++) for (let b = 0; b < parts.length; b++) {
      if (a === b) continue;
      const A = parts[a], B = parts[b], [ix, iy] = inter(A.inkBox, B.inkBox);
      if (!(ix > TOL && iy > TOL)) continue;
      if (a < b && !contains(A.inkBox, B.inkBox) && !contains(B.inkBox, A.inkBox))
        push({ kind: 'part-part', part: A.key, other: B.key, overlap: [r1(ix), r1(iy)], box: rb(A.inkBox), otherBox: rb(B.inkBox) });
      for (const T of A.recs) {
        if (T.op !== 'text' || !letters(T.text)) continue;
        for (const X of B.recs) {
          const [jx, jy] = inter(T.f, X.f);
          if (!(jx > TOL && jy > TOL)) continue;
          if (X.fpts ? !strokeHits(X.fpts, X.fhw, X.fclip, T.f) : contains(X.f, T.f)) continue;
          push({ kind: 'text-part', part: A.key, text: T.text.slice(0, 40), other: B.key, otherOp: X.op === 'text' ? X.text.slice(0, 20) : X.op, overlap: [r1(jx), r1(jy)], textBox: rb(T.f), otherBox: rb(X.f) });
          break;
        }
      }
    }
    return { screen: window.__screen, profile: ml.kit.metrics?.id ?? 'vr', xr, parts: parts.length, findings };
  }, IGNORE);
}

const allowedBy = f => ALLOW.find(a => ['kind', 'part', 'other', 'text'].every(k => !a[k] || (f[k] != null && new RegExp(a[k]).test(f[k]))));
/** Findings split into { findings, allowed } (allowed carry their ALLOW reason). */
export async function overlap(page) {
  const r = await overlapRaw(page), findings = [], allowed = [];
  for (const f of r.findings) { const a = allowedBy(f); if (a) allowed.push({ ...f, reason: a.reason }); else findings.push(f); }
  return { ...r, findings, allowed };
}
export const overlapClean = r => r.parts > 0 && !r.findings.length;
export const overlapSummary = r => JSON.stringify(r.findings.slice(0, 6).map(f => [f.kind, f.part, f.text ?? '', f.other, f.overlap, f.box ?? f.textBox, f.otherBox]))
  + (r.findings.length > 6 ? ` +${r.findings.length - 6}` : '');
