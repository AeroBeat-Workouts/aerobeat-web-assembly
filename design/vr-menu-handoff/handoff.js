// Review page: pick a song in the VR menu and play it in the same VR scene (VR slice 6,
// aerobeat-web-assembly-m5ix.14). The helvetica-aqua menu (shared runtime src/menu, copied to lib/menu)
// fills the screen; the built game (<aero-game>, game/) sits behind it in the same document.
//
// One PlayCanvas application and one WebXR session for menu and song (on Quest 2, ending the menu's
// session and requesting the game's own threw Derrick out of VR): Play in the VR menu hides the menu's
// targets (the sky, sea and glass surroundings stay) and the game builds its gameplay world inside the
// menu's application, under the athlete rig, driven by the menu's running session
// (game.playInHostedVr). Exit VR (B on the pause panel, or the system button) ends that one session;
// the game returns to its own canvas and the menu comes back, flat.
import theme from '@aerobeat/theme-helvetica-aqua';
import { createMenu, mountVrButton } from '@aerobeat/menu';

const game = /** @type {any} */ (document.querySelector('aero-game'));
const note = /** @type {HTMLElement} */ (document.getElementById('note'));
const say = (text, ms = 6000) => { note.textContent = text; note.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { note.hidden = true; }, ms); };
say.t = 0;

// Both scenes become one, so the menu is built with the game's own PlayCanvas (one engine copy).
await customElements.whenDefined('aero-game');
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
    if (!item.xr) { say('Flat play is not part of this page yet: choose Enter VR, then Play the playlist in the headset.'); return; }
    playHere(item.playlist);
  },
});
mountVrButton(menu);

/** Hide the menu's targets and play the playlist's first map in this scene and this VR session. */
function playHere(playlist) {
  menu.setHidden(true);
  let seen = false;
  const back = () => { game.removeEventListener('aerobeat-xr-change', onChange); menu.setHidden(false); };
  // <aero-game> fires "aerobeat-xr-change" when its VR presentation starts and ends.
  const onChange = (event) => { if (event.detail?.presenting) seen = true; else if (seen) back(); };
  game.addEventListener('aerobeat-xr-change', onChange);
  game.playInHostedVr({ app: menu.app, camera: menu.context.camera, parent: menu.rig }, playlist)
    .then(() => { if (!game.xrPresentation) back(); }, (error) => { say(`Could not start VR play: ${error?.message ?? error}`); back(); });
}

// Hooks for scripts/e2e-vr-visual-test.mjs --journey=handoff.
window.__menu = menu;
window.__game = game;
window.__compReady = true;
