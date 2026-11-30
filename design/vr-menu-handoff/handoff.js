// Review page: pick a song in the VR menu and play it without leaving VR (VR slice 6,
// aerobeat-web-assembly-m5ix). The helvetica-aqua menu (shared runtime src/menu, copied to lib/menu)
// fills the screen; the built game (<aero-game>, game/) sits behind it in the same document, connected
// and full size. Play in the VR menu runs inside the WebXR select event (a user activation on Quest):
// the menu ends its own session without resetting its camera and the game starts gameplay's session
// in the same task. When gameplay's session ends, the menu comes back in the flat view.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '@aerobeat/menu';
import theme from '@aerobeat/theme-helvetica-aqua';

const game = /** @type {any} */ (document.querySelector('aero-game'));
const note = /** @type {HTMLElement} */ (document.getElementById('note'));
const say = (text, ms = 6000) => { note.textContent = text; note.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { note.hidden = true; }, ms); };
say.t = 0;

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
    // Both calls stay in this select event: requestSession must run inside the user activation.
    menu.xr.end({ restoreFlat: false });
    handOff(game.playInVr(item.playlist));
  },
});
mountVrButton(menu);

/** While the game's VR session runs, hide the menu; when it ends (or never started), bring the menu back flat. */
function handOff(started) {
  document.getElementById('c').style.visibility = 'hidden';
  let seen = false;
  const back = () => { document.getElementById('c').style.visibility = ''; void menu.xr.end(); };
  // <aero-game> fires "aerobeat-xr-change" when its VR session starts and ends.
  const onChange = (event) => { if (event.detail?.presenting) seen = true; else if (seen) { game.removeEventListener('aerobeat-xr-change', onChange); back(); } };
  game.addEventListener('aerobeat-xr-change', onChange);
  Promise.resolve(started).then(() => { if (!game.xrPresentation) back(); }, (error) => { say(`Could not start VR play: ${error?.message ?? error}`); back(); });
}

// Hooks for scripts/e2e-vr-visual-test.mjs --journey=handoff.
window.__menu = menu;
window.__game = game;
window.__compReady = true;
