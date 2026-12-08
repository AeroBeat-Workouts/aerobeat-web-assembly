// Live profile tokens for the review's screens (kit f831c22: the kit's scalar TEXT_MIN/BODY/… exports are
// fixed DESKTOP defaults; MOBILE and VR come only from kit.metrics). Screens import these names from here
// instead of the kit. They are ES live bindings: main.js calls syncTokens(kit) before every screen build and
// after any profile/layout change, so a screen built on a phone or in VR reads that profile's sizes.
// Values come straight from the kit (kit.metrics, kit.layout.centre); nothing here is a copy of kit code.
import { SIZE_PROFILES, NARROW } from '@aerobeat/web-ui/menu-kit';

const D = SIZE_PROFILES.DESKTOP;
export let TEXT_MIN = D.TEXT_MIN, BODY = D.BODY, H1 = D.H1, H2 = D.H2, H3 = D.H3;
export let TARGET_MIN = D.TARGET_MIN, TARGET_GAP = D.TARGET_GAP, TARGET_HAND = D.TARGET_HAND, STROKE_MIN = D.STROKE_MIN, ICON = D.ICON;
/** Secondary row label, between BODY and TEXT_MIN in the live profile (VR 32, desktop 21, phone 25). */
export let LABEL_SM = Math.round((D.BODY + D.TEXT_MIN) / 2);
/** The active profile id ('mobile' | 'desktop' | 'vr'). */
export let PROFILE = D.id;
/** The live centre panel between the shared bars (design px: x, y, w, h, top, bottom, left, right). */
export let CENTRE = Object.freeze({ x: 800, y: 489, w: 760, h: 702, top: 138, bottom: 840, left: 420, right: 1180 });
/** Full live layout (header/footer/centre/width/height) from the kit. */
export let LAYOUT = null;
/** Onboarding panel geometry from the LIVE kit.layout (the kit's onboardingGeometry(menu) recomputes menuLayout
 * without the host projection, so in VR it misses the kit's side-panel clearance and disagrees with onboardingPanel). */
export const liveOnboardingGeometry = () => ({ ...LAYOUT, w: LAYOUT.centre.w, trackerY: LAYOUT.headerY, panelY: LAYOUT.centre.y, panelH: LAYOUT.centre.h, navY: LAYOUT.footerY });
/** Page-panel width in VR: the live centre width (kit.layout.centre.w), clamped to a reading width of about 80 body
 * characters (40 × BODY plus the 24 px inner padding each side). Flat pages keep their authored widths. */
export let VR_PAGE_W = 760;
/** The centre band below the phone panel switcher (kit panelSwitcher: NARROW.sectionH at the centre top, then
 * the bar gap). Off phones there is no switcher, so it equals the centre band. For screens that use the switcher. */
export let SWITCHED = Object.freeze({ top: CENTRE.top, bottom: CENTRE.bottom });

const listeners = new Set();
/** Run fn(profileChanged) after every sync; module-level derived constants recompute here. Returns unsubscribe. */
export function onTokens(fn) { listeners.add(fn); fn(); return () => listeners.delete(fn); }

/** Copy the kit's live metrics and centre into the bindings above. Returns true when anything changed. */
export function syncTokens(kit) {
  const m = kit.metrics, l = kit.layout, c = l.centre;
  const key = [m.id, c.x, c.y, c.w, c.h].join(':');
  if (key === syncTokens.key) return false;
  syncTokens.key = key;
  ({ TEXT_MIN, BODY, H1, H2, H3, TARGET_MIN, TARGET_GAP, TARGET_HAND, STROKE_MIN, ICON } = m);
  LABEL_SM = Math.round((m.BODY + m.TEXT_MIN) / 2);
  PROFILE = m.id; LAYOUT = l;
  VR_PAGE_W = Math.min(c.w, 40 * m.BODY + 48);
  CENTRE = Object.freeze({ x: c.x, y: c.y, w: c.w, h: c.h, top: c.top, bottom: c.bottom, left: c.left, right: c.right });
  // The switcher → panel gap equals the kit's bar → centre gap (TARGET_GAP plus the native frame outsets the kit
  // reserves), read from the layout itself so every panel edge has the same visible gap.
  const barGap = c.top - (l.headerY + l.headerH / 2);
  SWITCHED = Object.freeze({ top: m.id === 'mobile' ? c.top + NARROW.sectionH + barGap : c.top, bottom: c.bottom });
  for (const fn of listeners) fn();
  return true;
}
