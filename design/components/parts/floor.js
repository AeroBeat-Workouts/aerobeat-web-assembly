// Floors under the athlete. They stand at the world origin (y = 0), not on the stage, so they use the
// world-placed entry format (`view: { pitch }`): the flat camera and the VR screenshots look down at them.
//
// frutiger-aqua: the theme's own floor module (theme/src/floor.js, theme commits ccfba6f and d61f665),
// a still clear-glass disc 1.0 m in radius, its top at about the sea, with a bright rim. It is loaded
// with a dynamic import, so a review copy without it (or half regenerated) shows a notice card instead
// of breaking the gallery.
// frutiger-aero: TODO, built later by another worker. A placeholder card stands where it will go.
import { lib, aquaMat, plainMat, makeCanvas } from './lib.js';

let aquaFloor = null, aquaFloorError = null;
try { aquaFloor = await import('@aerobeat/theme-aqua/floor.js'); }
catch (e) { aquaFloorError = e.message; }

/** A notice card on the ground (placeholder entries and load failures). */
function groundCard(g, title, lines, colour) {
  const root = g.entity('cg-floor-card');
  const c = makeCanvas(600, 300, (x) => {
    x.beginPath(); x.roundRect(6, 6, 588, 288, 36); x.fillStyle = 'rgba(255,255,255,0.88)'; x.fill();
    x.lineWidth = 6; x.setLineDash([22, 14]); x.strokeStyle = colour; x.stroke(); x.setLineDash([]);
    x.fillStyle = '#0B3470'; x.textAlign = 'center';
    x.font = '700 46px system-ui, sans-serif'; x.fillText(title, 300, 92);
    x.font = '500 30px system-ui, sans-serif'; lines.forEach((l, i) => x.fillText(l, 300, 160 + i * 44, 560));
  }, 1);
  const e = g.entity('cg-floor-card-quad', root);
  g.addRender(e, g.quad, plainMat(g.texture(c)), 19);
  e.setLocalEulerAngles(-90, 0, 0);          // flat on the ground, readable from the athlete
  e.setLocalScale(1.6, 0.8, 1);
  e.setLocalPosition(0, 0.02, -0.2);
  return root;
}

export const FLOOR_STATES = ['still'];
/** frutiger-aqua floor: the theme's floor.build with the theme's material setup (sky textures bound). */
export function aquaFloorEntry(g) {
  if (!aquaFloor) {
    const root = groundCard(g, 'Aqua floor', ['Review copy incomplete:', 'regenerate design/theme-demo/frutiger-aqua'], '#C0392B');
    return { root, setState() {}, dispose() { root.destroy(); }, error: aquaFloorError };
  }
  // the aqua backdrop already has the theme's floor (its environment.build): hide it while this one shows
  const theirs = g.app.root.find((e) => e.name === 'aqf-floor' && e.enabled);
  for (const e of theirs) e.enabled = false;
  const F = aquaFloor.build(g, { material: (_ctx, name, fs, o) => aquaMat(name, fs, o) }, aquaFloor.FLOOR_STYLE);
  return { root: F.root, setState() {}, dispose() { F.root.destroy(); for (const e of theirs) e.enabled = true; }, floor: aquaFloor.FLOOR };
}
/** frutiger-aero floor: TODO (another worker builds it); a placeholder card where it will stand. */
export function aeroFloorPlaceholder(g) {
  const root = groundCard(g, 'Frutiger aero floor', ['TODO: built by another worker', 'placeholder only'], '#1E5BD6');
  return { root, setState() {}, dispose() { root.destroy(); } };
}
export const aquaFloorStatus = () => (aquaFloor ? 'ok' : aquaFloorError);
