// @ts-check
// Thin adapter between the friends screens and the glass kit. The only file that knows where the
// kit comes from: today the vendored mockup copy (./kit.js); when the kit ships as src/menu/kit/
// (menu themes Lead), change the import below and nothing else.
//
// A kit screen takes over the menu: the runtime's own targets sink (menu.setHidden(true), the
// world stays), the screen's parts bubble up, and close() sinks them and brings the menu back.
import { createKit, T, rr, crown, SOFT, C, wrapLines } from "./kit.js";
import qrcode from "../vendor/qrcode-generator.js";

export { T, rr, crown, SOFT, C, wrapLines };
export { FONT } from './kit.js';

/** Draws a QR code of `text` into a 2D context. @param {CanvasRenderingContext2D} g @param {string} text @param {number} x @param {number} y @param {number} size */
export function qr(g, text, x, y, size) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  const n = q.getModuleCount(), cell = size / (n + 2);
  g.fillStyle = "#fff"; g.fillRect(x, y, size, size); g.fillStyle = C.ink;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 1) * cell, y + (r + 1) * cell, Math.ceil(cell), Math.ceil(cell));
}

/**
 * Screens host: `open(build)` shows a kit screen over the hidden menu; `refresh()` rebuilds it;
 * `close()` returns to the menu. `build({kit, host})` returns the parts (kit.add items).
 * @param {{menu: any, pc: any}} o
 */
export function createKitHost({ menu, pc }) {
  /** @type {Record<string, any>} */ let kit = null;
  /** @type {null | ((a: {kit: any, host: any}) => any[])} */ let current = null;
  const host = {
    get open() { return current !== null; },
    /** Theme replacement destroys the previous app. Keep this host for cached consumers,
     * but never reuse that app's kit or screen on the replacement menu.
     * @param {Record<string, any>} next
     */
    setMenu(next) { if (menu === next) return; menu = next; kit = null; current = null; },
    /** @param {(a: {kit: any, host: any}) => any[]} build */
    show(build) {
      host.ensureKit();
      if (!current) menu.setHidden(true);
      current = build;
      kit.clear();
      kit.reveal(build({ kit, host }) ?? [], { delay: current ? 0.15 : 0.3 });
    },
    refresh() { if (current) host.show(current); },
    /** Navigate once: unhiding Home and then navigating again cancels its entrance motion.
     * @param {{id: string}} [next]
     */
    close(next = { id: "home" }) { if (!current) return; current = null; kit?.clear(); menu.goTo(next); },
    /** Probe hooks for E2E: visible part names. */
    names() { return kit ? [...(kit.items ?? [])].filter((/** @type {Record<string, any>} */ it) => it.alive && it.key).map((/** @type {Record<string, any>} */ it) => it.key) : []; },
    get kit() { return kit; },
    /** The kit, created on first use (overlays on runtime screens use it without a kit screen). */
    ensureKit() { return (kit ??= createKit(menu, pc)); },
  };
  return host;
}
