// AeroBeat menu layouts: interactive mockup of every screen in .plans/2026-12-01-menu-design.md,
// in the frutiger-aqua theme only. Design work, not game code. See ../README.md.
//
// One scene: the shared menu runtime runs the frutiger-aqua place (sky, sea, glass shapes) for the
// whole session. Screens are sets of glass parts (kit.js) that bubble up out of the sea and sink
// back; gameplay and results happen in the same place. Nothing changes scene.
import * as pc from 'playcanvas';
import { createMenu } from '@aerobeat/menu';
import theme from '@aerobeat/theme-aqua';
import { createKit } from './kit.js';
import { state } from './data.js';
import { screens, playlistById } from './screens.js';
import { gameplay } from './gameplay.js';
import { drawMockAvatar } from './screens-account.js';

const canvas = document.getElementById('c');
const progressEl = document.getElementById('progress');
const setProgress = (k, label) => { progressEl.querySelector('i').style.width = `${Math.round(k * 100)}%`; if (label) progressEl.querySelector('span').textContent = label; };
setProgress(0.15, 'Loading the sea and sky…');

// The runtime needs its prototype content shape; its own targets stay hidden (our screens replace them).
const blank = (name) => ({ name, owner: '', cover: null, maps: [{ name: 'x', songName: 'x', cover: null }] });
const menu = await createMenu({
  pc, canvas, theme, coverUrl: () => null,
  content: { playlistOfTheDay: blank('a'), recommended: [blank('b'), blank('c'), blank('d')] },
});
setProgress(0.7, 'Warming up…');
const ctx = menu.context;
// Hide the runtime's own targets and its Exit VR pill every frame (the system strip replaces it).
const exitVrHandle = menu.hands.targets.find((t) => t.name === 'exit-vr');
menu.app.on('update', () => {
  for (const o of menu.targets) { o.root.enabled = false; o.handle.disabled = true; }
  menu.exitVr.enabled = false; if (exitVrHandle) exitVrHandle.disabled = true;
});
const kit = createKit(menu, pc);
menu.app.on('update', (dt) => gameplay.tick(kit, nav, Math.min(0.1, dt)));

// ---------------------------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------------------------
// No history: each screen names its own back target (`back(params, state) => [id, params]`),
// so Back always goes to the same place however the athlete arrived.
const nav = {
  current: null, params: {},
  /** Goes to a screen: what is shown sinks into the sea, the new screen bubbles up. */
  go(id, params = {}) {
    if (!screens[id]) { console.warn('no screen', id); return false; }
    kit.clear();
    nav.current = id; nav.params = params;
    const built = screens[id].build({ kit, nav, ctx, menu, state, params, pc }) ?? [];
    kit.reveal(built, { delay: 0.3 });
    chrome.sync(screens[id].strip !== false);
    window.__screen = id;
    window.__screenLog.push(id);
    document.body.dataset.screen = id;
    return true;
  },
  /** The screen's own back target (default home). */
  backTarget() { return screens[nav.current]?.back?.(nav.params, state) ?? ['home', {}]; },
  back() { const [id, params] = nav.backTarget(); nav.go(id, params ?? {}); },
  /** Re-renders the current screen (only for changes that alter the layout). */
  refresh() { if (nav.current) nav.go(nav.current, nav.params); },
  home() { nav.go('home', {}); },
};
window.__screenLog = [];

// ---------------------------------------------------------------------------------------------
// Always-there chrome: the system strip (bottom centre) and the account chip (top right)
// ---------------------------------------------------------------------------------------------
const chrome = (() => {
  let parts = [];
  function build() {
    for (const p of parts) kit.remove(p);
    const vr = menu.xr.active;
    const strip = [
      vr ? { icon: 'exitvr', label: 'Exit VR', name: 'strip-exitvr', on: () => menu.xr.exit().catch(() => {}) }
        : { icon: 'fullscreen', label: document.fullscreenElement ? 'Window' : 'Fullscreen', name: 'strip-fullscreen',
          on: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}) },
      { icon: 'settings', label: 'Settings', name: 'strip-settings', on: () => nav.go('settings') },
    ];
    const w = 190, gap = 18, x0 = 800 - ((strip.length - 1) * (w + gap)) / 2;
    parts = strip.map((s, i) => kit.add({ kind: 'pill', x: x0 + i * (w + gap), y: 958, w, h: 58, depth: 1.6, icon: s.icon, label: s.label, size: 21,
      name: s.name, keep: true, onSelect: s.on }));
    // the account chip: always the same corner
    const guest = state.account === 'guest';
    parts.push(kit.add({ kind: 'pill', x: 1390, y: guest ? 66 : 96, w: 320, h: guest ? 70 : 130, depth: 1.75, name: 'account-chip', keep: true,
      onSelect: guest ? undefined : () => { if (nav.current !== 'signin') nav.go('account'); },
      draw: (g, W, H) => {
        if (guest) {
          kitGlyph(g, 'account', 40, H / 2, 15);
          kitT(g, 'Guest Athlete', 68, H / 2 + 8, { size: 22, max: W - 90 });
        } else {
          drawMockAvatar(g, 38, 35, 22);
          kitT(g, state.handle.split('#')[0], 72, 32, { size: 20, max: W - 150 });
          kitT(g, state.account === 'premium' ? 'Premium' : 'Free', 72, 54, { size: 14, weight: 400, color: '#4E7A93' });
          g.beginPath(); g.arc(W - 40, 35, 25, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2EC9CF'; g.stroke();
          kitT(g, String(state.score), W - 40, 43, { size: 22, align: 'center' });
          const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
          const worked = [true, true, false, true, true, false, false]; // mock workout-day stamps
          days.forEach((day, i) => {
            const x = 28 + i * (W - 56) / 6;
            kitT(g, day, x, 88, { size: 11, weight: 400, align: 'center', max: 34 });
            g.beginPath(); g.arc(x, 109, 10, 0, Math.PI * 2); g.fillStyle = worked[i] ? '#2EC9CF' : '#E8F0F4'; g.fill();
            if (worked[i]) kitGlyph(g, 'check', x, 109, 5);
          });
        }
      } }));
    return parts;
  }
  let shown = false;
  return {
    sync(on) {
      if (on && !shown) { kit.reveal(build(), { delay: 0.3 }); shown = true; }
      else if (!on && shown) { for (const p of parts) kit.remove(p); parts = []; shown = false; }
      const chip = parts.find((p) => p.key === 'account-chip');
      const hit = chip && menu.hands.targets.find((t) => t.name === chip.id);
      if (hit) hit.disabled = state.account === 'guest' || nav.current === 'signin';
    },
    rebuild() { if (shown) kit.reveal(build(), { delay: 0 }); },
    get parts() { return parts; },
  };
})();
import { glyph as kitGlyph, T as kitT } from './kit.js';
menu.xr.onChange(() => { chrome.rebuild(); screens[nav.current]?.onXr?.({ kit, nav, state, menu }); });
document.addEventListener('fullscreenchange', () => chrome.rebuild());
kit.onUpgrade = () => nav.go('upgrade');
state.chrome = chrome;

// ---------------------------------------------------------------------------------------------
// The flat Enter VR button (like vr-visual-test): shown only where immersive VR is available
// ---------------------------------------------------------------------------------------------
const vrBtn = document.getElementById('vr');
const syncVr = () => { vrBtn.hidden = !menu.xr.available && !menu.xr.active; vrBtn.textContent = menu.xr.active ? 'Exit VR' : 'Enter VR'; };
vrBtn.addEventListener('click', (e) => { e.stopPropagation(); (menu.xr.active ? menu.xr.exit() : menu.xr.enter()).catch((err) => console.warn('VR:', err.message)); });
menu.xr.onChange(syncVr); syncVr();

// ---------------------------------------------------------------------------------------------
// Start: the loading screen, then setup (or straight home for a returning athlete)
// ---------------------------------------------------------------------------------------------
setProgress(1, 'Ready');
setTimeout(() => progressEl.classList.add('done'), 250);
const Q = new URLSearchParams(location.search);
if (Q.get('account')) state.account = Q.get('account');
if (Q.get('returning') === '1') state.returning = true;
const start = Q.get('screen');
nav.go(start && screens[start] ? start : 'setup', Q.get('params') ? JSON.parse(Q.get('params')) : {});

// Probe hooks for shots.mjs and e2e.mjs
window.__ml = {
  nav, kit, menu, state, screens: Object.keys(screens),
  /** Every live selectable part: name, design-frame centre, size. */
  targets: () => [...kit.items].filter((it) => it.target && it.alive && !it.removing && it.want === 1).map((it) => ({ name: it.key, x: it.x, y: it.y, w: it.w, h: it.h ?? it.w, shown: it.show > 0.99 })),
  /** Selects a part by name, as a click would (hands.js rules: it must be shown and still). */
  select: (name) => { const it = [...kit.items].find((i) => i.key === name && i.alive && !i.removing); if (!it?.target) return false; it.flash = 1; it.onSelect(it); return true; },
  settled: () => [...kit.items].every((it) => it.removing || (it.want === 1 && it.show >= 1)),
};
/** Starts a run on a playlist without navigating (shots); `paused` freezes it at 40% of song 2. */
window.__mlStart = (id, paused = false) => {
  const p = playlistById(id); gameplay.start(p, 'flow'); gameplay.run.song = 1; gameplay.run.t = p.songs[1].sec * 0.4; gameplay.run.score = 18420; gameplay.run.combo = 3;
  if (!paused) nav.go('play', { id }); else { gameplay.run.paused = true; nav.go('play', { id }); }
};
window.__mlReady = true;
