// Theme seam: the ONE place the menus switch theme. Settings > Theme calls applyTheme(id).
//
// The shared kit supplies the four worlds for every athlete, including Admin.
// applyTheme calls the kit's setTheme(id), which reskins every live part (including the
// persistent shared bars) in place. Panel borders and shaders belong to that producer: do NOT
// add border or shader code to this mockup.
//
// A real host enforces its account policy when saving ids.
import { setTheme, themeWorlds } from '@aerobeat/web-ui/menu-kit';
import { state } from './data.js';

state.theme ??= 'frutiger-aqua';
let refresh = null;
// This host's own no-UI preview images (public/previews, made by tools/previews.mjs). Variant
// rows inherit their base theme's preview from the kit; a missing image stays null.
const PREVIEWS = ['frutiger-aqua', 'winter-holidays', 'new-years', 'frutiger-aero']
  .map(id => ({ id, previewImage: `./previews/${id}.jpg` }));

/** main.js passes its screen refresh (the current screen rebuilds for its own labels). */
export function bindThemeRefresh(fn) { refresh = fn; }

/** World picker shared by all account tiers. */
export const themeRows = () => themeWorlds(PREVIEWS);

/** Switch the menu theme. Returns false for an unknown id (nothing changes). A caller that republishes its own
 * screen model (Settings > Theme's shared presenter) passes { refresh: false } to keep its live handle. */
export function applyTheme(id, { refresh: rebuild = true } = {}) {
  if (!setTheme(id)) return false;
  state.theme = id; // Record first: the refresh rebuilds the current screen.
  if (rebuild) refresh?.();
  return true;
}
