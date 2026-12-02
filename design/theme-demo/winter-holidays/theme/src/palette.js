// Palette and type: deep blue, white and warm gold over a blue-hour snowfield.
export const C = {
  navy: '#0A1E4A',        // ink on gold and on white chips
  deep: '#123E8C',        // the frosted panel body
  blue: '#1C4A9C',        // cover tiles behind art
  ice: '#BFE3FF',         // ice blue (left hand, wrist body, cover fallback)
  snow: '#EEF4FF',
  gold: '#F2B642',        // the one warm accent: Play, the cue chip, the hold band, ornaments
  goldLight: '#FFD877',
  red: '#C8323C',
  ink: '#0A1E4A',
  // the procedural blue-hour sky (used until the real panorama lands)
  zenith: '#081332', high: '#112659', mid: '#25478A', horizon: '#5F7DB6', glow: '#E7A56A',
  trees: '#060C1A', ridge: '#1B2B52',
  // snow lit by the blue-hour sky
  snowLit: '#B9C9EA', snowShade: '#8597C4', haze: '#6E86BC',
};
export const FONT = 'Selawik';
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const glv = (h) => `vec3(${hex(h).map((v) => v.toFixed(4)).join(',')})`;
