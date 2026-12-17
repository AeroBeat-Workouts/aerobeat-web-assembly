// Home v2 Settings > Theme: the kit's shared Theme presenter (@aerobeat/web-ui/screens createThemeScreen): a
// scrolling list of themes and the selected theme's preview with Switch theme. Shared bars stay; Settings stays
// highlighted. This host supplies eligible rows, decoded previews and copy; browsing (selectTheme) only moves the
// highlight, and only Switch (switchTheme) applies a theme, through the single theme seam (theme-seam.js).
import { narrowFramedScreens } from '@aerobeat/web-ui/menu-kit';
import { createThemeScreen } from '@aerobeat/web-ui/screens';
import { state, isPaid } from './data.js';
import { homeV2State } from './screens-home-v2.js';
import { applyTheme, themeRows } from './theme-seam.js';
import { mountScreen } from './shared-screen.js';

/** Mockup-only copy and loading/fallback gradients per base theme. Rows, ids, labels, admin
 * flags and preview images come from the shared kit's themeList() via the theme seam. */
const BASE_ART = {
  // focusY: which part of a wide preview a short list row shows (0 top … 1 bottom). Aqua's centre is its pale, hazy
  // horizon, so the row shows the bright sea instead (critic r1 183: washed out).
  'frutiger-aqua': { description: 'Clear water and bright clouds over a calm sea.', gradient: ['#7CC8F0', '#2EC9CF'], focusY: 0.78 },
  'winter-holidays': { description: 'Snowy pines, cabin lights and a glowing tree.', gradient: ['#0E4C6B', '#DCEAF2'] },
  'new-years': { description: 'Fireworks over a city skyline on the night sea.', gradient: ['#141B4D', '#4A2E7A'] },
  'frutiger-aero': { description: 'Green meadows, glass towers and floating bubbles.', gradient: ['#8FD3F4', '#5DBB3F'] },
};
const FALLBACK_ART = { description: '', gradient: ['#7CC8F0', '#2EC9CF'] };
/** Themes this athlete can see: the kit rows (admin-only rows need state.admin), with local art copy. */
export const visibleThemes = () => themeRows().map(row => ({ ...row, name: row.label, ...(BASE_ART[row.baseId] ?? FALLBACK_ART) }));
/** Review-local Settings > Theme state: the browsed (highlighted) row. List offset and mobile tab are the
 * presenter's own presentation state. */
export const themeV2State = { selected: 'frutiger-aqua' };
narrowFramedScreens.add('home-v2-theme');

// ---- Preview images: decoded once per URL; the live screen updates when one arrives ----------------
const images = new Map(), waiting = new Set();
function decoded(url) {
  if (!url) return null;
  let img = images.get(url);
  if (!img) {
    img = new Image(); images.set(url, img);
    img.onload = () => { for (const fn of [...waiting]) fn(); };
    img.src = url;
  }
  return img.complete && img.naturalWidth ? img : null;
}

let shownParams = null;
function build(ctx) {
  const { params } = ctx;
  homeV2State.panel = 'settings';
  state.prefs.reactiveTheme ??= true; // host default ON (review-local preference store)
  // A fresh visit (new params) starts on params.selected or the current theme; refreshes keep
  // the selection unless it is no longer visible (admin switched off).
  const visible = () => visibleThemes();
  const fresh = params !== shownParams, themes = visible();
  if (fresh) {
    const wanted = params.selected ?? state.theme;
    themeV2State.selected = themes.some(t => t.id === wanted) ? wanted : 'frutiger-aqua';
  } else if (!themes.some(t => t.id === themeV2State.selected)) themeV2State.selected = 'frutiger-aqua';
  shownParams = params;
  // Viewing and previewing every theme is free; only Switch theme is Premium (kit crown + Premium tip). This route
  // has no playlist-defined theme, so no playlist-override restriction applies here (switchRestriction stays unset).
  const model = () => ({
    themes: visible().map(t => ({ id: t.id, label: t.label, decodedCover: decoded(t.previewImage), description: t.description,
      focusY: t.focusY, fallbackColors: t.gradient, selected: t.id === themeV2State.selected, current: t.id === state.theme })),
    switchDisabled: false, switchLocked: !isPaid(),
    // Reactive theme (kit 8da439f7): host-owned preference, default ON, stored in state.prefs.reactiveTheme.
    reactive: { value: state.prefs.reactiveTheme, enabled: true, description: 'The scene pulses to the beat.' },
  });
  const screen = mountScreen(ctx, createThemeScreen, { model: model(), actions: {
    selectTheme(id) { themeV2State.selected = id; screen.update(model()); },
    // The seam reskins every live part in place (kit setTheme); this screen keeps its handle and list position.
    switchTheme(id) { if (applyTheme(id, { refresh: false })) screen.update(model()); },
    // Store first, then publish the stored truth (the presenter never flips optimistically).
    setReactive(next) { state.prefs.reactiveTheme = Boolean(next); screen.update(model()); },
  } });
  const onImage = () => { if (screen.parts.some(it => it.alive && !it.removing)) screen.update(model()); else waiting.delete(onImage); };
  waiting.add(onImage);
  return screen.parts;
}

export const themeV2Screens = {
  'home-v2-theme': { build, back: () => ['home-v2', { panel: 'settings' }] },
};
