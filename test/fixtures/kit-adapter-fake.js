// @ts-check
// A recording stand-in for src/integration/kit/adapter.js in Node tests (no WebGL, no theme package).
// Text is measured with a fixed advance (0.56 em bold, 0.5 em regular), roughly Aqua Sans, so a
// label that would be cut or that runs past its part is recorded in `overflow`. Athlete-supplied text
// (`userText: true`: titles, artists, handles) may be ellipsised but must still sit inside its part.

/** @type {{part: string, text: string, cut: boolean}[]} */
export const overflow = [];
/** Every label drawn, by part name. @type {Map<string, string[]>} */
export const texts = new Map();
export const C = { ink: "#0B4566", sun: "#FFD978", lagoon: "#2EC9CF", cloud: "#F4FAFC" };
export const SOFT = "#4E7A93";
export const FONT = 'Aqua Sans, sans-serif';
/** The part being drawn. @type {{name: string, w: number, h: number} | null} */
let box = null;
/** @param {{name: string, w: number, h: number} | null} b */
export const setBox = (b) => { box = b; };

/** @param {string} font @param {string} s */
export function measure(font, s) {
  const m = /(\d+)\s+(\d+(?:\.\d+)?)px/u.exec(font ?? ""); const weight = m ? Number(m[1]) : 400, size = m ? Number(m[2]) : 20;
  return [...String(s)].length * size * (weight >= 600 ? 0.56 : 0.5);
}
/** A 2D context that records nothing but text metrics. @returns {CanvasRenderingContext2D} */
export function fakeContext() {
  /** @type {Record<string | symbol, unknown>} */ const state = { font: "400 20px Aqua Sans" };
  return /** @type {CanvasRenderingContext2D} */ (/** @type {unknown} */ (new Proxy(state, {
    get(t, k) { if (k === "measureText") return (/** @type {string} */ s) => ({ width: measure(String(t.font), s) }); if (k in t) return t[k]; return () => {}; },
    set(t, k, v) { t[k] = v; return true; },
  })));
}

/**
 * @param {CanvasRenderingContext2D} g @param {string} s @param {number} x @param {number} y
 * @param {{size?: number, weight?: number, align?: string, max?: number, color?: string, userText?: boolean}} [o]
 */
export function T(g, s, x, y, { size = 20, weight = 700, align = "left", max = 9999, userText = false } = {}) {
  const full = measure(`${weight} ${size}px`, s), w = Math.min(full, max);
  const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  if (box) {
    (texts.get(box.name) ?? texts.set(box.name, []).get(box.name))?.push(String(s));
    if ((full > max + 0.5 && !userText) || left < -0.5 || left + w > box.w + 0.5 || y - size * 0.8 < -0.5 || y + size * 0.25 > box.h + 0.5) overflow.push({ part: box.name, text: String(s), cut: full > max + 0.5 && !userText });
  }
  return w;
}
/** @param {CanvasRenderingContext2D} _g @param {number} _x @param {number} _y @param {number} _w @param {number} _h @param {number} _r */
export const rr = (_g, _x, _y, _w, _h, _r) => {};
/** @param {CanvasRenderingContext2D} _g @param {number} _x @param {number} _y @param {number} _u */
export const crown = (_g, _x, _y, _u) => {};
/** @param {CanvasRenderingContext2D} _g @param {string} text @returns {string[]} */
export const wrapLines = (_g, text) => [text];
/** @param {CanvasRenderingContext2D} _g @param {string} _t @param {number} _x @param {number} _y @param {number} _s */
export const qr = (_g, _t, _x, _y, _s) => {};

/**
 * A kit host that builds screens on a recording kit: each part's draw runs once at add, measured.
 * @returns {{show: (build: (a: {kit: Record<string, unknown>, host: unknown}) => unknown[]) => void, refresh: () => void, close: () => void, open: boolean, parts: Record<string, any>[], part: (name: string) => Record<string, any> | undefined, closed: number}}
 */
export function createFakeHost() {
  /** @type {null | ((a: {kit: Record<string, unknown>, host: unknown}) => unknown[])} */ let current = null;
  const kit = {
    /** @param {Record<string, any>} o */
    add(o) {
      const it = { ...o, key: o.name ?? null };
      if (typeof o.draw === "function") {
        const w = o.kind === "dome" ? o.w * 0.9 : o.w, h = o.kind === "dome" ? o.h * 0.9 : (o.h ?? o.w);
        setBox({ name: o.name ?? o.kind, w, h }); o.draw(fakeContext(), w, h, it); setBox(null);
      } else if (o.label) {
        // default pill/dome label: must fit the part (label size given or 26 px)
        setBox({ name: o.name ?? o.kind, w: o.w, h: o.h ?? o.w }); T(fakeContext(), o.label, o.w / 2, (o.h ?? o.w) / 2 + 8, { size: o.size ?? 26, align: "center", max: o.w - 24 - (o.icon ? (o.size ?? 26) * 1.5 : 0) }); setBox(null);
      }
      return it;
    },
  };
  const host = {
    open: false, closed: 0, /** @type {Record<string, any>[]} */ parts: [],
    /** @param {(a: {kit: Record<string, unknown>, host: unknown}) => unknown[]} build */
    show(build) { current = build; host.open = true; texts.clear(); host.parts = /** @type {Record<string, any>[]} */ (build({ kit, host }) ?? []); },
    refresh() { if (current) host.show(current); },
    close() { current = null; host.open = false; host.parts = []; host.closed++; },
    /** @param {string} name */
    part(name) { return host.parts.find((p) => p.key === name); },
  };
  return host;
}
