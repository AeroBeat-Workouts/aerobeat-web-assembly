// Palette and type (DESIGN.md).
export const C = {
  zenith: '#3C78BE', cloud: '#F6F9FC', lagoon: '#2EC9CF', shallow: '#3FDDB0',
  ink: '#0B4566', sun: '#FFD978', deep: '#1C9DBE',
};
export const FONT = 'Aqua Sans';   // TeX Gyre Heros (GUST Font License), loaded under its own family name
export const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const glv = (h) => `vec3(${hex(h).map((v) => v.toFixed(4)).join(',')})`;
