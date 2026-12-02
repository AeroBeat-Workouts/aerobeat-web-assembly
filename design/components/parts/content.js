// Generic gallery content: made-up playlist and song names and procedural cover art, so gallery
// screenshots show no real band, game or song names and no third-party cover art. The hidden menu
// runtime gets the same playlists (with no covers).
// (no imports: the kit's own preview page uses this too, with its own import map)
function makeCanvas(w, h, draw, S = 2) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * S); c.height = Math.ceil(h * S);
  const g = c.getContext('2d'); g.scale(S, S); draw(g);
  return c;
}

const SONGS = ['Sunrise Run', 'Blue Horizon', 'Glass Garden', 'Cloud Steps', 'Tidal Drift', 'Paper Comet', 'Lantern Bay', 'Soft Static',
  'Orbit Lane', 'Morning Signal', 'Silver Tide', 'Open Water', 'Bright Meadow', 'Long Echo', 'Northern Glow', 'High Tide',
  'Little Thunder', 'Neon Fern', 'Quiet Engine', 'Last Light'];
const playlist = (name, owner, n, k) => ({
  name, owner, cover: null,
  maps: Array.from({ length: n }, (_, i) => ({ name: SONGS[(i + k) % SONGS.length], songName: SONGS[(i + k) % SONGS.length], cover: null })),
});
/** The menu content shape ({ playlistOfTheDay, recommended[3] }) with generic names and no covers. */
export const GENERIC_CONTENT = {
  playlistOfTheDay: playlist('Morning Mix', 'AeroBeat', 20, 0),
  recommended: [playlist('Lagoon Drive', 'Studio A', 14, 5), playlist('Cloud Steps', 'Studio B', 12, 9), playlist('Night Lights', 'Studio C', 16, 13)],
};

const HUES = [[205, 190], [165, 140], [40, 18], [280, 220], [120, 180], [330, 20]];
/** Procedural cover art (512 px): a soft two-colour gradient, a sun disc and a few waves. */
export function genericCover(seed) {
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const [h1, h2] = HUES[seed % HUES.length];
  return makeCanvas(512, 512, (g) => {
    const lg = g.createLinearGradient(0, 0, 512, 512);
    lg.addColorStop(0, `hsl(${h1} 85% 62%)`); lg.addColorStop(1, `hsl(${h2} 80% 38%)`);
    g.fillStyle = lg; g.fillRect(0, 0, 512, 512);
    const cx = 140 + rnd() * 230, cy = 120 + rnd() * 150, r = 60 + rnd() * 50;
    const rg = g.createRadialGradient(cx, cy, 4, cx, cy, r);
    rg.addColorStop(0, 'rgba(255,255,240,0.95)'); rg.addColorStop(1, 'rgba(255,255,240,0.15)');
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    for (let k = 0; k < 3; k++) {
      const y0 = 300 + k * 60 + rnd() * 20, a = 14 + rnd() * 16, f = 0.012 + rnd() * 0.01;
      g.beginPath(); g.moveTo(0, 512);
      for (let x = 0; x <= 512; x += 8) g.lineTo(x, y0 + Math.sin(x * f + k) * a);
      g.lineTo(512, 512); g.closePath();
      g.fillStyle = `hsla(${h2 + k * 12} 70% ${30 + k * 6}% / 0.55)`; g.fill();
    }
  }, 1);
}
