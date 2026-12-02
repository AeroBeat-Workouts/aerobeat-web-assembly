// Palette and type: midnight blue, gold and champagne (theme kit pilot "New Year's").
// The glass menu is frutiger-aqua's bubble system recoloured; the roles:
//   zenith/high/mid/horizon: the night sky gradient; glow: the warm city glow low over the skyline;
//   skyline: the far shore's building silhouette; window: its lit windows (static); star: stars;
//   harbour/deep: the near and far water; ink: type and hairlines on the champagne mats;
//   champagne: the mats, rims and pop flecks; gold: progress band, cue pill, accent and the floor rim;
//   paleGold: soft highlights; floorTile/floorGrout: the terrace pavers.
export const C = {
  zenith: '#040A22', high: '#0A1640', mid: '#13245A', horizon: '#22336E',
  glow: '#B07A44', skyline: '#070B1C', window: '#F2C77A', star: '#F2EEE2',
  harbour: '#1B3270', deep: '#08112E',
  ink: '#0E1B3D', champagne: '#F7EED9', gold: '#E9B949', paleGold: '#F3E3C0',
  floorTile: '#5A5A72', floorGrout: '#2A2A3E',
};
export const FONT = 'Aqua Sans';   // TeX Gyre Heros (GUST Font License), loaded under its own family name
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const glv = (h) => `vec3(${hex(h).map((v) => v.toFixed(4)).join(',')})`;
