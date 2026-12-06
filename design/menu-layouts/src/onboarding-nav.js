// Onboarding Back/Next bar with VR-legible contrast (Derrick/C4 Dec 6 00:30–00:47, review 09:13).
// Wraps the shared kit's buildOnboarding (same parts, keys, targets and setCanNext) and repaints
// its two buttons, both TARGET_MIN tall with BODY labels:
//  - Next: always the primary CTA fill (palette.cta / ctaText, >= 4.5:1). Disabled = the same fill at
//    50% opacity over the bar, label in whichever ink keeps >= 3:1 on that dimmed fill.
//  - Back: solid 3px outline in light ink (palette.text), label at full text colour. A step with no
//    Back action hides the button and its target (no dashed placeholder).
// Kit gap: buildOnboarding has no labelSize/outline/hide-back option, so the review repaints here.
import { buildOnboarding, rr, glyph, T, FONT, palette, BODY, TEXT_MIN, ONBOARDING_STEPS, disableTarget } from '@aerobeat/web-ui/menu-kit';

/** WCAG relative luminance / contrast for '#rgb', '#rrggbb' or 'rgb(a)(...)' colours. */
function rgb(c) {
  const s = String(c).trim();
  if (s.startsWith('#')) {
    const h = s.length === 4 ? s.slice(1).split('').map(x => x + x).join('') : s.slice(1, 7);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  const m = s.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
}
const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The disabled Next fill: palette.cta at 50% over the bar's panel colour. */
export function dimmedCta(alpha = 0.5) {
  const [a, b] = [rgb(palette.cta), rgb(palette.panelFill)];
  return `rgb(${a.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha))).join(',')})`;
}
/** Ink for the disabled Next label: the higher-contrast of ctaText and text on the dimmed fill. */
export function dimmedCtaInk() {
  const fill = dimmedCta();
  return contrast(palette.ctaText, fill) >= contrast(palette.text, fill) ? palette.ctaText : palette.text;
}

function labelFits(label, size, room) {
  const g = (labelFits.c ??= document.createElement('canvas').getContext('2d'));
  g.font = `700 ${size}px ${FONT}`;
  return g.measureText(label).width <= room;
}
/** Shared paint for the primary (Next) and secondary (Back) onboarding buttons. */
export function paintObButton(g, W, H, item, { label, primary, icon, iconSide }) {
  const disabled = Boolean(item.disabled), text = item.obLabel ?? label;
  // The kit fades disabled parts to 45%; this paint owns its dimming, so keep the plate opaque.
  item.fade = disabled ? 1 / 0.45 : 1;
  const r = Math.min(H / 2, 20);
  let ink;
  if (primary) {
    rr(g, 0, 0, W, H, r);
    g.save(); g.globalAlpha = disabled ? 0.5 : 1; g.fillStyle = palette.cta; g.fill(); g.restore();
    ink = disabled ? dimmedCtaInk() : palette.ctaText;
  } else {
    rr(g, 1.5, 1.5, W - 3, H - 3, r - 1.5); g.lineWidth = 3; g.strokeStyle = palette.text; g.stroke();
    ink = palette.text;
  }
  const showIcon = icon && labelFits(text, BODY, W - 96);
  if (showIcon) glyph(g, icon, iconSide === 'left' ? 34 : W - 34, H / 2, 10, ink);
  const shift = showIcon ? (iconSide === 'left' ? 14 : -14) : 0;
  T(g, text, W / 2 + shift, H / 2 + BODY * 0.36, { size: BODY, align: 'center', color: ink, max: W - (showIcon ? 96 : 24) });
}

const kit = ctx => ctx.kit;
/** Same contract as the kit's buildOnboarding, with the legible Back/Next paint. */
export function buildOnboardingNav(ctx, options = {}) {
  const ob = buildOnboarding(ctx, options);
  const restyle = (it, primary, icon, iconSide) => {
    if (!it) return;
    const label = it.obLabel;
    it.draw = (g, W, H, item) => paintObButton(g, W, H, item, { label, primary, icon, iconSide });
    it.redraw();
  };
  restyle(ob.back, false, 'back', 'left');
  restyle(ob.next, true, 'next', 'right');
  // No Back action: hide the button and its target instead of drawing a disabled placeholder.
  if (ob.back && !options.onBack) {
    ob.back.hidden = true; disableTarget(kit(ctx).menu, ob.back, true);
    ob.parts = ob.parts.filter(it => it !== ob.back);
  }
  if (ob.geometry.narrow && ob.tracker) phoneTracker(ob, options.steps ?? ONBOARDING_STEPS, options.step);
  return ob;
}

/** Phone tracker: five 110-wide cells cannot hold "Calibrate"/"Multiplayer" at TEXT_MIN (kit gap:
 * stepTracker clips them). Keep the kit's circles and connectors; name only the current step, once,
 * centred under them as "Step n of 5 · Label". */
function phoneTracker(ob, steps, current) {
  const index = steps.findIndex(s => s.id === current);
  const cells = ob.parts.filter(it => it.key?.startsWith('ob-step-'));
  for (const it of cells) it.redraw((g, W) => {
    const cx = W / 2, cy = 38, state = it.stepState;
    g.beginPath(); g.arc(cx, cy, 17, 0, Math.PI * 2);
    if (state === 'done') {
      g.fillStyle = palette.highlight; g.fill();
      g.strokeStyle = palette.panelFill; g.lineWidth = 2.5; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx - 1, cy + 4); g.lineTo(cx + 6, cy - 5); g.stroke();
    } else {
      g.lineWidth = 2.5; g.strokeStyle = state === 'current' ? palette.highlight : palette.disabled; g.stroke();
      T(g, String(cells.indexOf(it) + 1), cx, cy + 8, { size: TEXT_MIN, align: 'center', color: state === 'current' ? palette.highlight : palette.mutedText });
    }
  });
  if (index < 0) return;
  const bar = ob.tracker, base = bar.draw, label = `Step ${index + 1} of ${steps.length} · ${steps[index].label}`;
  bar.redraw((g, W, H, it) => { base(g, W, H, it); T(g, label, W / 2, 86, { size: TEXT_MIN, align: 'center', color: palette.highlight, max: W - 48 }); });
}
