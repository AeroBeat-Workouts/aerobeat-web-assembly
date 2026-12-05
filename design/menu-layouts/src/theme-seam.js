// Theme seam: the ONE place the menus switch theme. Settings > Theme calls applyTheme(id).
//
// Ids are the canonical theme ids. An admin-only border variant is `<theme>--<border>`,
// e.g. frutiger-aero--aero-bevel = theme frutiger-aero with border aero-bevel. There is no
// public border picker: variants are separate admin-only rows in Settings > Theme.
//
// Today (review mockup): each theme borrows one of the existing review token sets in
// palette.js through main.js applyPalette, so the panels visibly change; state.theme
// records the chosen id. Frutiger Aqua is the current Dark look.
//
// Later: once the shared producer lands, this function calls
//   setTheme(theme, { border })   from '@aerobeat/web-ui/menu-kit'
// (theme/border split from the id below) instead of applyPalette. Panel borders and
// shaders belong to that producer: do NOT add border or shader code to this mockup.
import { state } from './data.js';

/** Canonical ids, in Settings > Theme list order. The last three are admin-only. */
export const THEME_IDS = ['frutiger-aqua', 'winter-holidays', 'new-years', 'frutiger-aero',
  'frutiger-aero--aero-bevel', 'frutiger-aero--aero-aurora', 'frutiger-aero--aero-droplets'];
// Temporary stand-in: base theme id -> existing palette.js token set name.
const STAND_IN_PALETTE = { 'frutiger-aqua': 'dark', 'winter-holidays': 'light', 'new-years': 'dark', 'frutiger-aero': 'light' };

state.theme ??= 'frutiger-aqua';
let applyPalette = null;

/** main.js passes its applyPalette (redraws persistent bars, then refreshes the screen). */
export function bindPaletteApplier(fn) { applyPalette = fn; }

/** Base theme and optional border for an id (frutiger-aero--aero-bevel → frutiger-aero / aero-bevel). */
export function splitThemeId(id) { const [theme, border = null] = String(id).split('--'); return { theme, border }; }

/** Switch the menu theme. Returns false for an unknown id (nothing changes). */
export function applyTheme(id) {
  if (!THEME_IDS.includes(id)) return false;
  const { theme } = splitThemeId(id); // border is for the future setTheme(theme, { border }) call.
  state.theme = id; // Record first: the palette refresh rebuilds the current screen.
  applyPalette?.(STAND_IN_PALETTE[theme]);
  return true;
}
