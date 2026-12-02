// Review page: pick a song in the VR menu and play it in the same VR scene (VR slice 6,
// aerobeat-web-assembly-m5ix.14). The frutiger-aqua menu (shared runtime src/menu, copied to lib/menu)
// fills the screen; the built game (<aero-game>, game/) sits behind it in the same document.
//
// One PlayCanvas application and one WebXR session for menu and song (on Quest 2, ending the menu's
// session and requesting the game's own threw Derrick out of VR): Play in the VR menu hides the menu's
// targets (the sky, sea and glass surroundings stay) and the game builds its gameplay world inside the
// menu's application, under the athlete rig, driven by the menu's running session
// (game.playInHostedVr). Each completed song is followed by the playlist's next one in the same session
// (the T-pose is kept); B on the pause panel ends the run inside VR; Exit VR ends the session and the
// menu comes back, flat. Flat Play (no headset) also plays in the menu's world, seen from the menu camera
// (game.playInHosted): one scene, one PlayCanvas application, in flat and in VR (m5ix.20).
import theme from '@aerobeat/theme-frutiger-aqua';
import { createMenu, mountVrButton } from '@aerobeat/menu';

const game = /** @type {any} */ (document.querySelector('aero-game'));
const note = /** @type {HTMLElement} */ (document.getElementById('note'));
const say = (text, ms = 6000) => { note.textContent = text; note.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { note.hidden = true; }, ms); };
say.t = 0;

// Both scenes become one, so the menu is built with the game's own PlayCanvas (one engine copy).
await customElements.whenDefined('aero-game');
// The game uses the menu theme's kit (its theme.json) for note and playfield colours and, in VR,
// the glass floor the track runs onto at north (m5ix.22). Shapes stay AeroBeat's.
const themeKit = await fetch(new URL('../theme-demo/frutiger-aqua/theme/theme.json', location.href)).then((response) => { if (!response.ok) throw new Error(`theme.json: HTTP ${response.status}`); return response.json(); });
game.setThemeKit(themeKit);
const pc = await new Promise((resolve) => { const poll = () => { if (game.playcanvas) resolve(game.playcanvas); else setTimeout(poll, 50); }; poll(); });

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc,
  canvas: document.getElementById('c'),
  theme,
  content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  onPlay: (item) => {
    (window.__plays ??= []).push({ index: item.index, name: item.name, xr: item.xr, id: item.playlist?.id ?? null, firstMap: item.playlist?.maps?.[0]?.id ?? null });
    playHere(withTestMaps(item.playlist), item.xr);
  },
});
mountVrButton(menu);

// ?maps=<id>,<id> replaces the playlist's maps (short BeatSaver maps for the end-to-end test);
// ?flat=play plays flat songs with the webcam (default: Visual Test, this page ships no MediaPipe model).
const params = new URLSearchParams(location.search);
const testMaps = (params.get('maps') ?? '').split(',').filter(Boolean).map((id) => ({ id, name: id }));
const flatPurpose = params.get('flat') === 'play' ? 'play' : 'visual_test';
/** @param {any} playlist */
function withTestMaps(playlist) { return testMaps.length ? { ...playlist, maps: testMaps } : playlist; }

/**
 * Play a playlist in this scene: the menu hides its targets and every map plays in turn inside the
 * menu's PlayCanvas app (VR: in the menu's running XR session, game.playInHostedVr; flat: seen from
 * the menu camera, game.playInHosted). After each completed song the next one starts in the same
 * scene (VR keeps the T-pose); after the last, or when the run is stopped, the menu comes back.
 * @param {any} playlist @param {boolean} xr
 */
function playHere(playlist, xr) {
  const maps = (playlist?.maps ?? []).filter((m) => m?.id);
  const host = { app: menu.app, camera: menu.context.camera, parent: menu.rig };
  const run = { index: 0, songs: [] };
  window.__run = run;
  menu.setHidden(true);
  const back = () => { game.removeEventListener('aerobeat-hosted-play-end', onEnd); game.removeEventListener('aerobeat-xr-change', onXr); run.done = true; menu.setHidden(false); };
  const start = (index) => {
    run.index = index;
    const selection = { maps: [maps[index]] };
    (xr ? game.playInHostedVr(host, selection) : game.playInHosted(host, selection, { purpose: flatPurpose }))
      .catch((error) => { say(`Could not start ${xr ? 'VR ' : ''}play: ${error?.message ?? error}`); back(); });
  };
  // One song ended inside the scene: the next one, or back to the menu.
  const onEnd = (event) => {
    run.songs.push({ map: maps[run.index]?.id, ...event.detail });
    if (event.detail?.reason === 'completed' && run.index + 1 < maps.length && (!xr || menu.xr.active)) { say(`Next: ${maps[run.index + 1].name ?? maps[run.index + 1].id}`, 3000); start(run.index + 1); }
    else back();
  };
  // Leaving VR (Exit VR, system button) ends the run; the menu comes back flat.
  const onXr = (event) => { if (!event.detail?.presenting) setTimeout(() => { if (xr && !menu.xr.active && !run.done) back(); }, 0); };
  game.addEventListener('aerobeat-hosted-play-end', onEnd);
  game.addEventListener('aerobeat-xr-change', onXr);
  if (!maps.length) { say('This playlist has no maps.'); back(); return; }
  start(0);
}

window.__playHere = playHere;
window.__withTestMaps = withTestMaps;
// Hooks for scripts/e2e-vr-visual-test.mjs --journey=handoff.
window.__menu = menu;
window.__game = game;
window.__compReady = true;
