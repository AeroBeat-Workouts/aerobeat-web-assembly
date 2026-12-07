// Live profile tokens for the review's screens (kit f831c22: the kit's scalar TEXT_MIN/BODY/… exports are
// fixed DESKTOP defaults; MOBILE and VR come only from kit.metrics). Screens import these names from here
// instead of the kit. They are ES live bindings: main.js calls syncTokens(kit) before every screen build and
// after any profile/layout change, so a screen built on a phone or in VR reads that profile's sizes.
// Values come straight from the kit (kit.metrics, kit.layout.centre); nothing here is a copy of kit code.
import { SIZE_PROFILES, NARROW } from '@aerobeat/web-ui/menu-kit';

const D = SIZE_PROFILES.DESKTOP;
export let TEXT_MIN = D.TEXT_MIN, BODY = D.BODY, H1 = D.H1, H2 = D.H2, H3 = D.H3;
export let TARGET_MIN = D.TARGET_MIN, TARGET_GAP = D.TARGET_GAP, TARGET_HAND = D.TARGET_HAND, STROKE_MIN = D.STROKE_MIN, ICON = D.ICON;
/** The active profile id ('mobile' | 'desktop' | 'vr'). */
export let PROFILE = D.id;
/** The live centre panel between the shared bars (design px: x, y, w, h, top, bottom, left, right). */
export let CENTRE = Object.freeze({ x: 800, y: 489, w: 760, h: 702, top: 138, bottom: 840, left: 420, right: 1180 });
/** Full live layout (header/footer/centre/width/height) from the kit. */
export let LAYOUT = null;
/** The centre band below the phone panel switcher (kit panelSwitcher: NARROW.sectionH at the centre top, then
 * TARGET_GAP). Off phones there is no switcher, so it equals the centre band. For screens that use the switcher. */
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
  PROFILE = m.id; LAYOUT = l;
  CENTRE = Object.freeze({ x: c.x, y: c.y, w: c.w, h: c.h, top: c.top, bottom: c.bottom, left: c.left, right: c.right });
  SWITCHED = Object.freeze({ top: m.id === 'mobile' ? c.top + NARROW.sectionH + m.TARGET_GAP : c.top, bottom: c.bottom });
  for (const fn of listeners) fn();
  return true;
}
