// Style tokens for the shared panel design. Every theme uses the SAME panels,
// layout, components and motion; a theme supplies only one named token set below
// (colours, outline treatment and panel material). Screens read `palette` at draw
// time, so switching sets is a redraw: layout never changes per theme.
//
// Adding a theme: add a complete set to TOKEN_SETS defining every token name used here.
import { C } from '@aerobeat/theme-aqua/palette.js';

export const TOKEN_SETS = {
  // Current look (default).
  dark: {
    label: 'Dark',
    panelMaterial: 'glass',           // clear glass slab around the coloured inner fill
    panelFill: C.ink,                 // coloured inner background of panels
    panelOutline: null,               // inner-fill border: null = none, else stroke colour
    text: C.cloud,                    // body/title text on panel, row, card and avatar fills
    mutedText: '#B4C5CF',             // secondary text; Derrick18:30, 4.73:1 on translucent rows
    highlight: C.sun,                 // selected labels/icons, progress strokes, focus caret
    cta: C.sun,                       // filled call-to-action background
    ctaText: C.ink,                   // label on a filled call-to-action
    disabled: '#708392',              // inactive chevrons/radios (non-text)
    rowFill: 'rgba(78,122,147,0.25)', // translucent row/field backing
    selectedFill: 'rgba(255,255,255,0.14)',
    divider: 'rgba(255,255,255,0.18)',
    progressTrack: '#385360',         // goal ring track
    avatarFill: '#31596B',            // avatar disc / achievement tile
    cardFill: '#234859',              // achievement card
    badgeOff: '#A6BAC6',              // unearned achievement badge (ink tick on it)
    heart: '#FF78B0',
    tooltipFill: C.ink,
    tooltipOutline: C.sun,
    tooltipText: C.cloud,
    kitSubText: '#4E7A93',            // sub-text on the kit's white mats
  },
  // The earlier white-panel Aqua look, with muted/highlight inks darkened for WCAG AA.
  light: {
    label: 'Light',
    panelMaterial: 'glass',
    panelFill: C.cloud,
    panelOutline: 'rgba(11,69,102,0.55)', // the theme's ink hairline from the original white mats
    text: C.ink,
    mutedText: '#41657B',
    highlight: '#00687F',
    cta: C.sun,
    ctaText: C.ink,
    disabled: '#9AABB6',
    rowFill: 'rgba(78,122,147,0.14)',
    selectedFill: 'rgba(11,69,102,0.10)',
    divider: 'rgba(11,69,102,0.16)',
    progressTrack: '#D3E2EB',
    avatarFill: '#CFE0EA',
    cardFill: '#E4EDF2',
    badgeOff: '#9AABB6',
    heart: '#D6337F',
    tooltipFill: '#FFFFFF',
    tooltipOutline: C.ink,
    tooltipText: C.ink,
    kitSubText: '#41657B',
  },
};

/** The active token set (live; change it only through setPalette). */
export const palette = { name: 'dark', ...TOKEN_SETS.dark };
/** Kit sub-text colour, re-exported live by kit.js as SOFT. */
export let SOFT = palette.kitSubText;

// Cover-card text backing (Derrick 19:03): ALWAYS a translucent DARK scrim with light
// text, in every token set, so titles contrast on any cover art. Not themeable.
export const COVER_SCRIM = Object.freeze({ fill: '#0B4566', alpha: 0.75, strip: '#0B4566', text: '#F6F9FC', mutedText: '#B4C5CF', check: '#FFD978', checkOff: '#A6BAC6' });
Object.assign(palette, { cover: COVER_SCRIM });

export function setPalette(name) {
  const set = TOKEN_SETS[name];
  if (!set) return false;
  Object.assign(palette, set, { name, cover: COVER_SCRIM });
  SOFT = palette.kitSubText;
  return true;
}

/** Shared panel inner background: the active fill plus its optional outline.
 * Geometry is fixed by the caller; only colours come from the token set. */
export function fillPanel(g, W, H, r = 18) {
  g.beginPath(); g.roundRect(0, 0, W, H, r); g.fillStyle = palette.panelFill; g.fill();
  if (palette.panelOutline) {
    g.beginPath(); g.roundRect(0.8, 0.8, W - 1.6, H - 1.6, Math.max(0, r - 0.8));
    g.lineWidth = 1.6; g.strokeStyle = palette.panelOutline; g.stroke();
  }
}
