// Common UI kit look for the retained next-review Settings pages (Workout options, Themes, Ghosts,
// Form & Record) that the Home v2 review reaches (Derrick Dec 6 16:46). These keep their original
// geometry, keys and item fields (label, sub, accent, disabled, icon) that tools/e2e.mjs reads, but
// paint through the shared kit: part() panels filled with fillPanel and noMat plates on palette tokens,
// never glass pills, corner pills or heading plates.
import { FONT, T, rr, glyph, part, palette, TEXT_MIN } from '@aerobeat/web-ui/menu-kit';

/** Palette ink for a role: 'text' (default), 'muted' or 'highlight'. */
export const ink = (role = 'text') => role === 'muted' ? palette.mutedText : role === 'highlight' ? palette.highlight : palette.text;

/** An informational kit panel (fillPanel + draw). Extra kit.add fields pass through. */
export function nkPanel(kit, name, x, y, w, h, draw, extra = {}) {
  return part(kit, name, x, y, w, h, draw, undefined, { depth: 1.8, ...extra });
}

/** A heading on a kit panel sized to its text (replaces screens.js heading()). Key stays 'heading'. */
export function nkHeading(kit, x, y, title, sub, maxW = 1100, name = 'heading') {
  const m = document.createElement('canvas').getContext('2d');
  m.font = `700 38px ${FONT}`; const tw = m.measureText(title).width;
  m.font = `400 ${TEXT_MIN}px ${FONT}`; const sw = sub ? m.measureText(sub).width : 0;
  const w = Math.min(maxW, Math.max(tw, sw) + 72), h = sub ? 110 : 72;
  return nkPanel(kit, name, x, y, w, h, (g, W) => {
    T(g, title, W / 2, sub ? 50 : 50, { size: 38, align: 'center', color: palette.text, max: W - 40 });
    if (sub) T(g, sub, W / 2, 90, { size: TEXT_MIN, weight: 400, align: 'center', color: palette.mutedText, max: W - 40 });
  }, { depth: 1.9 });
}

/** A selectable kit plate with the legacy pill fields: label, sub (reason), icon, accent (selected/CTA),
 * disabled and size. Selected/accent uses the CTA fill; disabled keeps legible muted ink. */
export function nkButton(kit, { name, x, y, w, h = 62, label, sub, icon, accent = false, disabled = false, size, onSelect, depth = 1.72, ...extra }) {
  const it = kit.add({ kind: 'plate', noMat: true, name, x, y, w, h, depth, label, sub, icon, accent, disabled, size, ...extra,
    draw: (g, W, H, item) => {
      item.fade = item.disabled ? 1 / 0.45 : 1;
      const on = item.accent && !item.disabled;
      rr(g, 0, 0, W, H, Math.min(H / 2, 20)); g.fillStyle = on ? palette.cta : palette.rowFill; g.fill();
      if (item.disabled) { rr(g, 1, 1, W - 2, H - 2, Math.min(H / 2, 20) - 1); g.strokeStyle = palette.disabled; g.lineWidth = 2; g.stroke(); }
      const c = on ? palette.ctaText : item.disabled ? palette.mutedText : palette.text;
      const s = item.size ?? Math.max(TEXT_MIN, Math.round(Math.min(34, H * 0.34)));
      const subSize = Math.max(14, Math.round(s * 0.7)), cy = item.sub ? H / 2 - subSize * 0.55 : H / 2;
      g.font = `700 ${s}px ${FONT}`;
      const tw = Math.min(W - 32, g.measureText(item.label ?? '').width), iw = item.icon ? s * 1.1 + 10 : 0;
      const x0 = (W - tw - iw) / 2;
      if (item.icon) glyph(g, item.icon, x0 + s * 0.55, cy, s * 0.42, c);
      T(g, item.label ?? '', x0 + iw, cy + s * 0.36, { size: s, color: c, max: W - 32 - iw });
      if (item.sub) T(g, item.sub, W / 2, cy + s * 0.36 + subSize * 1.3, { size: subSize, weight: 400, align: 'center', color: on ? palette.ctaText : palette.mutedText, max: W - 24 });
    },
    onSelect: onSelect ? (...a) => { if (!it.disabled) onSelect(...a); } : undefined });
  return it;
}
