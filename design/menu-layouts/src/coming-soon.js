import { C, T, rr, part, palette, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { BODY, H2 } from './tokens.js';
import { buildOnboardingNav } from './onboarding-nav.js';

/** Construction hat only: no character or additional scene content. */
function constructionHat(g, cx, cy, size) {
  g.save(); g.translate(cx, cy); g.scale(size / 100, size / 100);
  g.fillStyle = C.sun; g.strokeStyle = C.ink; g.lineWidth = strokeWidth(3);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-42, 18); g.lineTo(-42, 7);
  g.bezierCurveTo(-42, -18, -25, -36, 0, -36);
  g.bezierCurveTo(25, -36, 42, -18, 42, 7);
  g.lineTo(42, 18); g.closePath(); g.fill(); g.stroke();
  rr(g, -8, -42, 16, 57, 5); g.fill(); g.stroke();
  rr(g, -52, 13, 104, 17, 7); g.fill(); g.stroke();
  g.restore();
}

/**
 * Returns ordinary kit parts; the caller reveals them with its other screen parts.
 * Defaults form a complete screen. Set showBack:false when the caller supplies navigation.
 * Match the containing registry's back() to params.from/fromParams (or the same defaults).
 */
export function buildComingSoon({ kit, nav, params = {}, title = 'Lobby',
  message = 'Something new is on the way.', name = 'coming-soon',
  x = 800, y = 420, w = 860, h = 420, showBack = true,
  from = params.from || 'home-v2', fromParams = params.fromParams || { panel: 'home' } }) {
  // Common kit panel (part → fillPanel) with palette ink, so Light/Dark colours and themes apply.
  const out = [part(kit, `${name}-panel`, x, y, w, h, (g, W, H) => {
    T(g, title, W / 2, H * 0.15, { size: H2, align: 'center', color: palette.text, max: W - 80 });
    constructionHat(g, W / 2, H * 0.41, Math.min(130, W * 0.22, H * 0.32));
    T(g, 'COMING SOON', W / 2, H * 0.72, { size: BODY, align: 'center', color: palette.highlight, max: W - 80 });
    T(g, message, W / 2, H * 0.85, { size: 30, weight: 400, color: palette.mutedText, align: 'center', max: W - 80 });
  })];
  // The kit's Back bar where no shared bars supply navigation.
  if (showBack) out.push(...buildOnboardingNav({ kit, menu: kit.menu }, { step: null, nextLabel: null, onBack: () => nav.go(from, fromParams) }).parts);
  return out;
}
