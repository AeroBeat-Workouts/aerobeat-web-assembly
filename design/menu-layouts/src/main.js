// AeroBeat menu layouts: interactive mockup of every screen in .plans/2026-12-01-menu-design.md,
// in the frutiger-aqua theme only. Design work, not game code. See ../README.md.
//
// One scene: the shared menu runtime runs the frutiger-aqua place (sky, sea, glass shapes) for the
// whole session. Screens are sets of glass parts (kit.js) that bubble up out of the sea and sink
// back; gameplay and results happen in the same place. Nothing changes scene.
import './bind-theme.js'; // first: binds the theme before any screen module evaluates
import * as pc from 'playcanvas';
import { createMenu, WRIST_SPREAD } from '@aerobeat/menu';
import { mountPreviewLook } from '@aerobeat/menu/preview-look';
import { mountScrollInput } from '../../../src/menu/scroll-input.js';
import theme from '@aerobeat/theme-aqua';
import { loadBrandFonts } from '@aerobeat/web-ui/brand';
import { NARROW, createKit, createTextEntry, getScrollRegions, isNarrow, palette, setPalette, TOKEN_SETS, glyph as kitGlyph, crown as kitCrown, T as kitT, rr as kitRr } from '@aerobeat/web-ui/menu-kit';
import { state } from './data.js';
import { screens, playlistById } from './screens.js';
import { gameplay } from './gameplay.js';
import { drawMockAvatar, multiplayerState, multiplayerAgeBand, multiplayerPreferences, MULTIPLAYER_KEYS, resetMultiplayerRegistration } from './screens-account.js';
import { discoveryState, discoveryPlaylists } from './screens-discovery.js';
import { feedbackState, syncReviewSession } from './screens-feedback.js';
import { nextHomeState } from './screens-next-home.js';
import { nextSocialState } from './screens-next-social.js';
import { nextOptionsState } from './screens-next-options.js';
import { nextFormState } from './screens-next-form.js';
import { createDemoPicker, registerDemoStates } from './demo-picker.js';
import { homeV2State, homeV2Activity, homeV2ActivityEvent, attachHomeV2, buildHomeV2Bars, refreshHomeV2Bars, NAV_OPTIONS, navMore } from './screens-home-v2.js';
import { searchV2State, searchV2Results, searchV2FilterItems, SEARCH_TIME_BUCKETS, SEARCH_CATALOG, searchScrollBusy } from './screens-search-v2.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { homeV2UtilityScreens } from './screens-home-v2-utilities.js';
import { previewV2Screens, previewModifiers, previewV2State, previewShuffled, previewV2Model } from './screens-preview-v2.js';
import { themeV2Screens, themeV2State } from './screens-theme-v2.js';
import { infoV2Screens } from './screens-info-v2.js';
import { createV2Screens, createV2State, resetCreateV2, mixedDraftV2, ALLOW_BEATSAVER_MIX } from './screens-create-v2.js';
import { recordingsV2Screens, recordingsV2State, resetRecordingsV2 } from './screens-recordings-v2.js';
import { avatarV2Screens, avatarV2State, resetAvatarV2, AVATAR_ICONS } from './screens-avatar-v2.js';
import { under13Screens, u13State, resetU13, becomeChild, becomeParent, parentAllows, childAccount, SAMPLE_GRANTS, CHILD_MARKETS } from './screens-under13.js';
import { applyTheme, bindThemeRefresh, themeRows } from './theme-seam.js';
import { attachFitFraming, FRAME_MARGIN } from './framing-fit.js';
import { syncTokens, CENTRE } from './tokens.js';
import { savedCalibration, clearSavedCalibration, CALIBRATION_VR_COPY } from './mock-calibration.js';
import { resetTracking } from './mock-tracking.js';
Object.assign(screens, homeV2UtilityScreens, previewV2Screens, themeV2Screens, infoV2Screens, createV2Screens, recordingsV2Screens, avatarV2Screens, under13Screens);
const homeV2Review = location.pathname.includes('/home-v2/') || new URLSearchParams(location.search).get('review') === 'home-v2';
const nextReview = location.pathname.includes('/home-round5/') || new URLSearchParams(location.search).get('review') === 'next';

const canvas = document.getElementById('c');
const progressEl = document.getElementById('progress');
const setProgress = (k, label) => { progressEl.querySelector('i').style.width = `${Math.round(k * 100)}%`; if (label) progressEl.querySelector('span').textContent = label; };
setProgress(0.15, 'Loading theme');
// Brand roles must be loaded before any native screen measures or paints text.
await loadBrandFonts();

// The runtime needs its prototype content shape; its own targets stay hidden (our screens replace them).
const blank = (name) => ({ name, owner: '', cover: null, maps: [{ name: 'x', songName: 'x', cover: null }] });
let menu;
try {
  menu = await createMenu({
    pc, canvas, theme, coverUrl: () => null,
    content: { playlistOfTheDay: blank('a'), recommended: [blank('b'), blank('c'), blank('d')] },
  });
} catch (error) {
  // No WebGL device (PlayCanvas throws 'WebGL not supported'): replace the loading screen instead of hanging on it.
  progressEl.innerHTML = '<p id="webgl-error" role="alert" style="max-width:440px;margin:0;text-align:center">Can\'t start 3D graphics (WebGL). Try restarting the browser or enabling hardware acceleration.</p>'
    + '<button id="webgl-retry" type="button" style="padding:12px 28px;font:600 16px system-ui,sans-serif;color:#0B4566;background:#fff;border:2px solid #0B4566;border-radius:24px;cursor:pointer">Retry</button>';
  progressEl.querySelector('#webgl-retry').addEventListener('click', () => location.reload());
  throw error;
}
setProgress(0.7, 'Warming up…');
const ctx = menu.context;
// Hide the runtime's own targets and its Exit VR pill every frame (the system strip replaces it).
const exitVrHandle = menu.hands.targets.find((t) => t.name === 'exit-vr');
menu.app.on('update', () => {
  for (const o of menu.targets) { o.root.enabled = false; o.handle.disabled = true; }
  menu.exitVr.enabled = false; if (exitVrHandle) exitVrHandle.disabled = true;
});
const kit = createKit(menu, pc);
// One host input router; kit scrollMotion owns all movement and region lifetimes.
mountScrollInput(menu, getScrollRegions);
// Kit 59573b8 draws every menu part on its own UI layer after World. The runtime's wrist / VR ray
// cursor markers (World, drawOrder 200, no depth test) would now sit under the menu, so move them to a
// host-owned foreground layer directly after kit.uiLayer on the same camera (no extra camera pass).
const cursorLayer = new pc.Layer({ name: 'AeroBeat Menu Cursor', opaqueSortMode: pc.SORTMODE_MANUAL, transparentSortMode: pc.SORTMODE_MANUAL });
{
  const layers = menu.app.scene.layers, camera = ctx.camera.camera;
  layers.insert(cursorLayer, layers.layerList.lastIndexOf(kit.uiLayer) + 1);
  camera.layers = [...camera.layers, cursorLayer.id];
  for (const marker of menu.app.root.find(e => e.name === 'wrist' && e.render)) marker.render.layers = [cursorLayer.id];
}
// Live profile tokens (src/tokens.js): screens read MOBILE / DESKTOP / VR sizes and the live centre from kit.metrics/layout.
syncTokens(kit);
// ONE shared query entry for this kit (hidden DOM input flat, world keyboard in XR); screens get it as ctx.textEntry.
const textEntry = createTextEntry(kit, menu);
menu.app.on('update', (dt) => gameplay.tick(kit, nav, Math.min(0.1, dt)));

// ---------------------------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------------------------
// No history: each screen names its own back target (`back(params, state) => [id, params]`),
// so Back always goes to the same place however the athlete arrived.
// Gameplay-owned HUD, pause, countdown and stop confirmation retain their controls.
// Every other canvas menu in this review shares the same persistent bars.
// First-run onboarding routes (screen `onboarding: true | (params) => boolean`) replace the
// shared bars with their own step tracker and Back/Next bars (src/onboarding-shell.js).
const onboardingRoute = (id, params = {}) => { const o = screens[id]?.onboarding; return typeof o === 'function' ? o(params) : Boolean(o); };
const reviewMenu = (id, params) => homeV2Review && !['play', 'pause', 'pause-calibration', 'between', 'confirm'].includes(id) && !onboardingRoute(id, params);
// Pause (0.1.4): only the shared top bar stays, so its mode utility is the ONE Fullscreen / Exit VR
// action. Calibrate/Sound utilities and footer navigation hide (Pause owns Recalibrate and Audio).
// Critic r1 186/257: the bar keeps its normal look — the account shows (inert: no leaving a paused run) and
// the mode utility moves into the rightmost utility slot instead of floating off-centre.
const pauseBarsRoute = id => homeV2Review && ['pause', 'pause-calibration'].includes(id);
const PAUSE_BAR_KEYS = new Set(['v2-header-bg', 'v2-top-bar', 'v2-utility-mode']);
const PAUSE_INERT_KEYS = new Set(['v2-top-bar']);
/** Move a persistent bar part to design x (its world base follows), e.g. the mode utility during Pause. */
function placeBarPart(it, x) {
  if (!it || it.x === x) return;
  it.x = x; it.base.copy(ctx.worldAt(x, it.y, it.depth ?? 1.8)); it.root.setPosition(it.base);
}
function disableReviewTarget(it, disabled) {
  it.disabled = disabled;
  const target = menu.hands.targets.find(t => t.name === it.id);
  if (target) target.disabled = disabled;
  if (disabled && it.target) { it.target.hover = false; it.target.arm = 0; }
}
function frameReviewContent(parts) {
  const content = parts.filter(it => !it.removing && Number.isFinite(it.y));
  if (!content.length) return;
  const top = Math.min(...content.map(it => it.y - (it.h ?? it.w) / 2 - (it.kind === 'panel' ? 12 : 0)));
  const bottom = Math.max(...content.map(it => it.y + (it.h ?? it.w) / 2 + (it.kind === 'panel' ? 12 : 0)));
  // Fit the existing full-width composition between the bars (the live kit.layout.centre, which carries the
  // kit's gap to both bars), preserving aspect, type and its own panel structure instead of squeezing it
  // into Home's column. Never a fixed offset: the band moves with the viewport and profile (rules 2 and 4).
  const scale = Math.min(1, CENTRE.h / Math.max(1, bottom - top));
  const centre = (top + bottom) / 2;
  for (const it of content) {
    const x = 800 + (it.x - 800) * scale, y = CENTRE.y + (it.y - centre) * scale;
    it.base.copy(ctx.worldAt(x, y, it.depth ?? 1.75));
    it.root.setLocalScale(it.px * scale, it.px * scale, it.px * scale);
  }
}
let gameplayModal = null;
function publishRoute(id) {
  window.__screen = id;
  window.__screenLog.push(id);
  document.body.dataset.screen = id;
}
const nav = {
  current: null, params: {},
  get gameplayOverlay() { return Boolean(gameplayModal); },
  /** Goes to a screen: what is shown sinks into the sea, the new screen bubbles up. */
  go(id, params = {}) {
    if (homeV2Review && id === 'home') { id = 'home-v2'; params = { panel: 'home' }; }
    else if (homeV2Review && id === 'settings') { id = 'home-v2'; params = { panel: 'settings' }; }
    else if (nextReview && id === 'home') id = 'next-home';
    else if (nextReview && id === 'settings') id = 'next-settings';
    // The legacy light playlist previews (screens.js 'playlist', next-release 'next-preview') are not part of the
    // Home v2 review: every playlist opens the current kit Playlist preview, returning to its Home v2 panel.
    if (homeV2Review && (id === 'playlist' || id === 'next-preview')) {
      const own = String(params.from ?? '').startsWith('home-v2');
      params = { id: params.id, from: own ? params.from : 'home-v2', fromParams: own ? params.fromParams ?? { panel: 'home' } : { panel: 'home' } };
      id = 'home-v2-preview';
    }
    if (homeV2Review && id === 'settings-audio') id = 'home-v2-audio';
    if (homeV2Review && id === 'tpose' && params.then === 'settings-input') id = 'home-v2-calibration';
    if (homeV2Review && (id.startsWith('settings-') || id === 'home-v2-audio' || id === 'home-v2-calibration')) homeV2State.panel = 'settings';
    if (!screens[id]) { console.warn('no screen', id); return false; }
    // Legacy playlist/options/play aliases must obey the same Community entry rules.
    const communityPlaylist = discoveryPlaylists.find(p => p.id === params.id && p.source === 'community');
    if (communityPlaylist && state.account !== 'premium') { id = 'community'; params = {}; }
    else if (communityPlaylist && !discoveryState.acceptedWarning) {
      params = { next: 'discovery-preview', nextParams: { ...params, id: communityPlaylist.id } };
      id = 'community-warning';
    }
    // Gameplay Exit is a modal over the existing body, not a new view. Cancel restores
    // the exact handles/parts; other destinations still use ordinary route teardown.
    if (gameplayModal) {
      const prior = gameplayModal;
      for (const screen of adopted.splice(prior.adoptedCount)) screen.remove();
      for (const it of kit.items) if (!prior.parts.has(it) && !it.keep) kit.remove(it);
      for (const [it, disabled] of prior.disabled) disableReviewTarget(it, disabled);
      gameplayModal = null;
      if (id === prior.id) {
        nav.current = prior.id; nav.params = prior.params;
        publishRoute(prior.id);
        return true;
      }
    }
    const overlay = homeV2Review && id === 'confirm' && params.retainGameplayView === true && ['pause', 'between'].includes(nav.current);
    if (overlay) {
      gameplayModal = { id: nav.current, params: nav.params, adoptedCount: adopted.length,
        parts: new Set(kit.items), disabled: [...kit.items].filter(it => it.alive && !it.removing).map(it => [it, it.disabled]) };
      for (const [it] of gameplayModal.disabled) disableReviewTarget(it, true);
    }
    syncReviewSession();
    syncTokens(kit);
    demo.close();
    // Shared @aerobeat/web-ui/screens handles adopted by the previous route: remove them (listeners, text entry,
    // tickers) before the kit clears, so a body never outlives its route.
    if (!overlay) {
      for (const screen of adopted.splice(0)) screen.remove();
      kit.clear();
    }
    nav.current = id; nav.params = params;
    const sharedBars = reviewMenu(id, params);
    // adopt(screen): a route keeps its shared-screen handle; it is revealed through the handle and removed on leave.
    const buildContext = { kit, nav, ctx, menu, state, params, pc, sharedBars, textEntry, adopt: screen => { adopted.push(screen); for (const it of screen.parts) it.v2Centre = true; return screen; } };
    if (!overlay) demo.begin(buildContext);
    const before = new Set(kit.items);
    screens[id].build(buildContext);
    if (nav.current !== id) return true;
    if (sharedBars) {
      const content = [...kit.items].filter(it => !before.has(it) && !it.keep);
      for (const it of content) {
        if (it.label === 'Back' || it.label === 'Home' || /(?:^|-)(back|home)$/.test(it.key ?? '')) {
          it.hidden = true; disableReviewTarget(it, true);
          kit.remove(it);
        }
      }
      // Bodies already authored on the Home centre frame (onboardingPanel) need no refit.
      if (id !== 'home-v2' && !content.some(it => it.v2Centre)) frameReviewContent(content);
    }
    if (!overlay) reviewBars.sync(sharedBars || pauseBarsRoute(id), buildContext, pauseBarsRoute(id));
    if (!overlay) framePrompt.sync();
    if (!overlay) demo.ready();
    // Include interiors omitted from a screen's return array as well as its
    // visible panels. Group after framing; keep:true shared bars stay invariant.
    const reveal = { delay: instantReveal ? 0 : 0.3 };
    for (const screen of adopted.slice(overlay ? gameplayModal.adoptedCount : 0)) screen.reveal(reveal); // never replay the retained background
    const shared = new Set(adopted.flatMap(screen => screen.parts));
    kit.reveal([...kit.items].filter(it => !before.has(it) && !it.keep && !it.removing && !shared.has(it)), reveal);
    chrome.sync(!homeV2Review && screens[id].strip !== false);
    publishRoute(id);
    return true;
  },
  /** The screen's own back target (default home). */
  backTarget() { return gameplayModal ? [gameplayModal.id, gameplayModal.params] : screens[nav.current]?.back?.(nav.params, state) ?? ['home', {}]; },
  back() { const [id, params] = nav.backTarget(); nav.go(id, params ?? {}); },
  /** Re-renders the current screen (only for changes that alter the layout). */
  refresh() { if (nav.current) nav.go(nav.current, nav.params); },
  home() { nav.go('home', {}); },
};
window.__screenLog = [];
const adopted = [];
// The shared screens own their scroll tweens and expose no busy flag, so the e2e settle hook watches their parts:
// a shared body is "scrolling" while any of its live parts moved within the last 80 ms.
let sharedMovedAt = 0;
{
  const last = new WeakMap();
  menu.app.on('update', () => {
    for (const screen of adopted) for (const it of screen.parts) {
      if (!it.alive || it.removing) continue;
      const was = last.get(it);
      if (was && (was[0] !== it.x || was[1] !== it.y)) sharedMovedAt = performance.now();
      last.set(it, [it.x, it.y]);
    }
  });
}
const sharedScrollBusy = () => performance.now() - sharedMovedAt < 80;

// Home v2 bars are shared entities, not recreated for each menu body.
const reviewBars = (() => {
  let parts = [], geometry = null;
  return {
    sync(on, buildContext, pauseOnly = false) {
      if (!homeV2Review) return;
      const narrow = isNarrow(menu);
      // Bars rebuild when the kit profile/layout changes (narrow boundary, XR enter/exit, resize, vrScale)
      // and when Demo → Navigation switches the bottom-nav option.
      const l = kit.layout ?? {};
      const nextGeometry = [narrow, kit.profile, l.width, l.height, l.headerY, l.footerY, l.centre?.w, l.centre?.h, homeV2State.navOption].join(':');
      if (on && (!parts.length || geometry !== nextGeometry)) {
        parts.dispose?.();   // kit bars: close the More modal and release its dispose hook first
        for (const it of parts) { it.hidden = true; disableReviewTarget(it, true); kit.remove(it); }
        parts = buildHomeV2Bars(buildContext);
        for (const it of parts) it.keep = true;
        geometry = nextGeometry;
        kit.reveal(parts, { delay: 0, stagger: 0.04 });
      }
      for (const it of parts) {
        const show = on && (!pauseOnly || PAUSE_BAR_KEYS.has(it.key));
        const inert = show && pauseOnly && PAUSE_INERT_KEYS.has(it.key);
        it.hidden = !show; disableReviewTarget(it, !show || inert);
        // Inert is not unavailable: cancel the kit's 45% disabled fade so the account reads normally.
        if (PAUSE_INERT_KEYS.has(it.key)) it.fade = inert ? 1 / 0.45 : 1;
      }
      const mode = parts.find(it => it.key === 'v2-utility-mode'), last = parts.find(it => it.key === 'v2-utility-sound');
      if (mode) { mode.homeX ??= mode.x; placeBarPart(mode, pauseOnly && last ? last.x : mode.homeX); }
      if (on) refreshHomeV2Bars(parts, buildContext);
    },
  };
})();
const syncReviewBars = () => {
  if (nav.current) reviewBars.sync(reviewMenu(nav.current, nav.params) || pauseBarsRoute(nav.current), { kit, nav, ctx, menu, state, params: nav.params, pc, sharedBars: true }, pauseBarsRoute(nav.current));
};
window.addEventListener('resize', syncReviewBars);
// Live resize (Derrick Dec 7 18:46 rule 3): after the window settles (~100 ms), re-sync the live tokens from
// kit.metrics/kit.layout and, when they changed, rebuild the current menu at the new layout (shared bars rebuild
// inside nav.go, keyed on the layout). Screen state lives in its state objects/params, so it is preserved.
// Gameplay keeps its own full-frame composition; an XR query keyboard is left alone while typing.
const LIVE_RESIZE_SKIP = new Set(['play', 'pause', 'pause-calibration', 'between', 'confirm']);
let resizeTimer = 0, instantReveal = false;
function onLiveResize() {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!nav.current || menu.xr.active || LIVE_RESIZE_SKIP.has(nav.current) || nav.params?.typing === true) { syncReviewBars(); return; }
    if (!syncTokens(kit)) { syncReviewBars(); return; }
    instantReveal = true;
    try { nav.refresh(); } finally { instantReveal = false; }
    framing.snap?.();
  }, 100);
}
window.addEventListener('resize', onLiveResize);

// Webcam only (Derrick 16:53): when framing fails, a light "Step back into frame" pill near
// the top centre instead of a calibration screen. Review flag state.outOfFrame (Demo).
// No target: it never intercepts selection. keep:true so it stays put across screens.
const FRAME_PROMPT_SCREENS = new Set(['home-v2', 'home-v2-preview', 'play', 'between']);
const framePrompt = (() => {
  let part = null, xr = null, at = '';
  // Home and the Playlist preview: over the empty right side of the centre panel's heading line (critic r1 184: it
  // covered "For You"), from the live centre. Gameplay keeps the top-centre spot.
  const place = () => !isNarrow(menu) && ['home-v2', 'home-v2-preview'].includes(nav.current)
    ? { x: CENTRE.x + 100, y: CENTRE.top + 44, w: 360, h: 52 } : { x: 800, y: 190, w: 400, h: 64 };
  return {
    sync() {
      const on = Boolean(state.outOfFrame) && state.input === 'webcam' && FRAME_PROMPT_SCREENS.has(nav.current);
      const p = place(), key = JSON.stringify(p);
      if (part && (xr !== menu.xr.active || (on && at !== key))) { kit.remove(part); part = null; }
      if (on && !part) {
        xr = menu.xr.active; at = key;
        part = kit.add({ kind: 'plate', noMat: true, name: 'frame-prompt', ...p, depth: 1.2, order: 450, keep: true,
          draw: (g, W, H) => {
            kitRr(g, 0, 0, W, H, H / 2); g.fillStyle = palette.tooltipFill; g.fill();
            kitRr(g, 1, 1, W - 2, H - 2, H / 2 - 1); g.strokeStyle = palette.tooltipOutline; g.lineWidth = 2; g.stroke();
            kitT(g, 'Step back into frame', W / 2, H / 2 + 9, { size: 25, align: 'center', color: palette.tooltipText, max: W - 32 });
          } });
        kit.reveal([part], { delay: 0 });
      } else if (part) { part.hidden = !on; if (on) part.redraw(); }
    },
  };
})();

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
          kitGlyph(g, 'account', 44, H / 2, 15);
          kitT(g, 'Guest Athlete', 74, H / 2 + 8, { size: 22, max: W - 110 });
        } else {
          // The mat is a capsule, not a rectangle: inset the top circles and the end
          // day stamps so all content keeps breathing room around its curved corners.
          drawMockAvatar(g, 48, 43, 22);
          kitT(g, state.handle.split('#')[0], 80, 34, { size: 20, max: W - 170 });
          kitT(g, state.account === 'premium' ? (nextReview ? 'Pro' : 'Premium') : 'Free', 80, 56, { size: 14, weight: 400, color: palette.kitSubText });
          g.beginPath(); g.arc(W - 50, 43, 24, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2EC9CF'; g.stroke();
          kitT(g, String(state.score), W - 50, 51, { size: 22, align: 'center' });
          const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
          const worked = [true, true, false, true, true, false, false]; // mock workout-day stamps
          days.forEach((day, i) => {
            const x = 56 + i * (W - 112) / 6;
            kitT(g, day, x, 86, { size: 11, weight: 400, align: 'center', max: 32 });
            g.beginPath(); g.arc(x, 103, 9, 0, Math.PI * 2); g.fillStyle = worked[i] ? '#2EC9CF' : '#E8F0F4'; g.fill();
            if (worked[i]) kitGlyph(g, 'check', x, 103, 5);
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
menu.xr.onChange(() => {
  // Entering/leaving XR switches the kit profile (VR ↔ flat): rebuild the current menu at the new sizes.
  const profileChanged = syncTokens(kit);
  chrome.rebuild(); syncReviewBars(); framePrompt.sync(); screens[nav.current]?.onXr?.({ kit, nav, state, menu });
  if (profileChanged && nav.current && !['play', 'pause', 'pause-calibration', 'between', 'confirm'].includes(nav.current) && nav.params?.typing !== true) nav.refresh();
});
document.addEventListener('fullscreenchange', () => { chrome.rebuild(); syncReviewBars(); });
kit.onUpgrade = () => nav.go('upgrade');
state.chrome = chrome;

// ---------------------------------------------------------------------------------------------
// The flat Enter VR button (like vr-visual-test): shown only where immersive VR is available
// ---------------------------------------------------------------------------------------------
const vrBtn = document.getElementById('vr');
// Home v2 already exposes VR in its shared top bar. Keep the floating control
// only for the retained reviews; genuine first-run setup and XR guards are unchanged.
const syncVr = () => { vrBtn.hidden = homeV2Review || (!menu.xr.available && !menu.xr.active); vrBtn.textContent = menu.xr.active ? 'Exit VR' : 'Enter VR'; };
vrBtn.addEventListener('click', (e) => { e.stopPropagation(); (menu.xr.active ? menu.xr.exit() : menu.xr.enter()).catch((err) => console.warn('VR:', err.message)); });
menu.xr.onChange(syncVr); syncVr();

// ---------------------------------------------------------------------------------------------
// Flat input. Mouse, touch and VR select on an ordinary click, tap or trigger press (hands.js);
// hold-to-activate is for the webcam only (Quest 3 review rule 6). Demo → Selection can make the
// mouse (or a touch drag) stand in for two webcam wrists, so the webcam hold, its fill stroke and
// the bump before the click can be reviewed without a camera. Selection always goes through the
// runtime and kit's guarded callbacks, never the scratch __ml.select hook.
// ---------------------------------------------------------------------------------------------
const demoBtn = document.getElementById('demo');
let simulateWebcam = false, previewLook = null;
const flat = () => !menu.xr.active;
const canvasPoint = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
/** Two simulated webcam wrists WRIST_SPREAD apart, centred on a canvas point. */
const simulatedWrists = (p) => [{ x: p.x - WRIST_SPREAD / 2, y: p.y }, { x: p.x + WRIST_SPREAD / 2, y: p.y }];
function onFlatClick(e) {
  // Simulated webcam: a click must not select, so only the wrist hold does.
  if (flat() && simulateWebcam) { e.stopImmediatePropagation(); e.preventDefault(); }
}
function onFlatMove(e) {
  if (!flat() || !simulateWebcam || e.target !== canvas) return;
  if (e.pointerType === 'touch' && !e.buttons) return;
  menu.hands.setWrists(simulatedWrists(canvasPoint(e)));
}
function onFlatLeave() {
  if (flat() && simulateWebcam) menu.hands.setWrists([null, null]);
}
function onTouchDown(e) {
  if (!flat() || !simulateWebcam || e.pointerType !== 'touch' || !e.isPrimary) return;
  menu.hands.setWrists(simulatedWrists(canvasPoint(e)));
}
function onTouchEnd(e) {
  if (flat() && simulateWebcam && e.pointerType === 'touch') menu.hands.setWrists([null, null]);
}
function syncInputMode() {
  menu.hands.setPointer(null);
  // Simulated webcam owns the wrists (hands.tracking) until switched back; null returns to the mouse.
  menu.hands.setWrists(simulateWebcam && flat() ? [null, null] : null);
  previewLook?.dispose(); previewLook = null;
  // Always mount the shared helper before the click gate: it suppresses the tap generated
  // after a camera drag before that tap can reach any actual menu target.
  canvas.removeEventListener('click', onFlatClick, true);
  if (!simulateWebcam && flat()) previewLook = mountPreviewLook(menu);
  canvas.addEventListener('click', onFlatClick, true);
}
function setAccount(account) {
  state.account = account;
  nextFormState.account = account === 'premium' ? 'paid' : account;
  for (const feature of [nextSocialState.themes, nextSocialState.ghosts]) {
    feature.tier = account === 'premium' ? 'paid' : account;
    feature.account = account === 'guest' ? null : 'fixture-owner';
  }
}
const demo = createDemoPicker({ kit, menu, nav, state, button: demoBtn,
  getWebcamHold: () => simulateWebcam,
  setWebcamHold: value => { simulateWebcam = value; syncInputMode(); },
  setAccount,
});
// Calibration is one-time (Derrick 16:53): the Webcam/VR choice and calibration happen on first
// run or from Settings > Recalibrate. A returning player (input chosen and calibrated) starts at Home.
const returningPlayer = () => Boolean(state.input && state.calibrated);
/** Review fixture for a player who finished first run earlier: webcam, calibrated, birthday and country. */
function markReturningPlayer() {
  Object.assign(state, { input: 'webcam', calibrated: true, birthday: state.birthday ?? { y: 1994, m: 4, d: 1 }, age: state.age ?? 'adult',
    country: state.country ?? { code: 'US', name: 'United States' } });
}
// Replays the first run from the Webcam/VR choice as a new guest. The preshell is camera + calibration
// only (Derrick Dec 7 12:22): camera → calibration → Home. It also forgets the saved calibration.
// Bottom-nav comparison (Derrick 08:46): Nav A / Nav B, review-local; the shared bars rebuild on change.
if (homeV2Review) registerDemoStates('*', () => Object.entries(NAV_OPTIONS).map(([key, o]) => ({ name: `nav-${key}`, group: 'Navigation',
  label: () => `${o.label}: ${o.items.filter(i => i.key !== 'more').map(i => i.label).join(' · ')} · More${homeV2State.navOption === key ? ' · selected' : ''}`,
  onSelect: () => { homeV2State.navOption = key; nav.refresh(); } })));
if (homeV2Review) registerDemoStates('*', () => [
  ['played', 'Played previously — last and best scores', 'daily'],
  ['unplayed', 'Not played yet', 'recommended'],
].map(([name, label, id]) => ({ name: `preview-progress-${name}`, group: 'Workout history', label,
  onSelect: () => {
    if (state.account === 'guest') setAccount('free');
    if (!returningPlayer()) markReturningPlayer();
    nav.go('home-v2-preview', { id, from: 'home-v2', fromParams: { panel: 'home' } });
  } })));
registerDemoStates('*', () => [{ name: 'onboarding-start', group: 'Onboarding', label: 'Start first-run setup',
  onSelect: () => {
    Object.assign(state, { input: null, calibrated: false, birthday: null, age: null, country: null });
    clearSavedCalibration(); resetTracking(); resetMultiplayerRegistration(); setAccount('guest'); state.chrome?.rebuild();
    nav.go('setup', {});
  } },
{ name: 'onboarding-return', group: 'Onboarding', label: 'Return as calibrated player',
  onSelect: () => { markReturningPlayer(); homeV2State.panel = 'home'; nav.go('home', {}); } },
{ name: 'webcam-out-of-frame', group: 'Onboarding', label: () => `Webcam: out of frame${state.outOfFrame ? ' · on' : ' · off'}`,
  onSelect: () => { state.outOfFrame = !state.outOfFrame; framePrompt.sync(); } }]);
// Review-only style token set. Screens read palette values at draw time: persistent
// (keep) parts such as the shared bars and tooltip redraw in place, then the screen rebuilds.
function applyPalette(name) {
  if (!setPalette(name)) return false;
  for (const it of kit.items) if (it.keep && it.alive && !it.removing) it.redraw();
  nav.refresh();
  return true;
}
// Settings > Theme switches through the theme seam (kit setTheme reskins every part in place);
// the current screen then rebuilds for its own state (e.g. Current theme labels).
bindThemeRefresh(() => nav.refresh());
registerDemoStates('*', () => Object.entries(TOKEN_SETS).map(([name, set]) => ({ name: `palette-${name}`, group: 'Colours',
  label: `Colours: ${set.label}${palette.name === name ? ' · selected' : ''}`,
  onSelect: () => applyPalette(name) })));
canvas.addEventListener('pointerdown', onTouchDown);
canvas.addEventListener('pointerleave', onFlatLeave);
window.addEventListener('blur', onFlatLeave);
window.addEventListener('pointermove', onFlatMove);
window.addEventListener('pointerup', onTouchEnd);
window.addEventListener('pointercancel', onTouchEnd);
const offTestXr = menu.xr.onChange(syncInputMode);
syncInputMode();
// Dispose before the runtime destroys the canvas/camera.
const destroyMenu = menu.destroy.bind(menu);
menu.destroy = () => {
  detachHomeV2();
  framing();
  textEntry.dispose();
  previewLook?.dispose(); previewLook = null;
  offTestXr();
  demo.destroy();
  window.removeEventListener('resize', syncReviewBars);
  window.removeEventListener('resize', onLiveResize); clearTimeout(resizeTimer);
  canvas.removeEventListener('click', onFlatClick, true);
  canvas.removeEventListener('pointerdown', onTouchDown);
  canvas.removeEventListener('pointerleave', onFlatLeave);
  window.removeEventListener('blur', onFlatLeave);
  window.removeEventListener('pointermove', onFlatMove);
  window.removeEventListener('pointerup', onTouchEnd);
  window.removeEventListener('pointercancel', onTouchEnd);
  ctx.camera.camera.layers = ctx.camera.camera.layers.filter(id => id !== cursorLayer.id);
  menu.app.scene.layers.remove(cursorLayer);
  destroyMenu();
};

// ---------------------------------------------------------------------------------------------
// Start: the loading screen, then first-run setup (or straight Home for a returning player)
// ---------------------------------------------------------------------------------------------
setProgress(1, 'Ready');
setTimeout(() => progressEl.classList.add('done'), 250);
const Q = new URLSearchParams(location.search);
if (Q.get('account')) state.account = Q.get('account');
if (Q.get('returning') === '1') markReturningPlayer();
// Returning athletes with a saved calibration skip the preshell (Derrick Dec 7 12:22): guests by the
// device flag, accounts by their (mock) profile. Their input comes back with it.
else { const saved = savedCalibration(state); if (saved) Object.assign(state, { input: saved.input, calibrated: true }); }
const start = Q.get('screen');
const detachHomeV2 = attachHomeV2(menu, nav);
// One continuous flat framing rule for every menu at every aspect (framing-fit.js). VR is untouched.
const framing = attachFitFraming(menu, kit, nav);
nav.go(start && screens[start] ? start : homeV2Review ? (returningPlayer() ? 'home' : 'setup') : nextReview ? 'next-home' : 'setup', Q.get('params') ? JSON.parse(Q.get('params')) : {});

// Probe hooks for shots.mjs and e2e.mjs
window.__ml = {
  nav, kit, menu, state, discoveryState, feedbackState, discoveryPlaylists, nextHomeState, nextSocialState, nextOptionsState, nextFormState, screens: Object.keys(screens),
  demo, registerDemoStates, homeV2State, homeV2Activity, homeV2ActivityEvent, weeklyGoalState, NAV_OPTIONS, navMore,
  multiplayerState, multiplayerAgeBand, multiplayerPreferences, MULTIPLAYER_KEYS, resetMultiplayerRegistration,
  searchV2State, searchV2Results, searchV2FilterItems, SEARCH_TIME_BUCKETS, SEARCH_CATALOG, previewModifiers, previewV2State, previewShuffled, previewV2Model,
  /** True while a list/row scroll tween runs (e2e waits for it to land before the next click). */
  scrollBusy: () => searchScrollBusy() || sharedScrollBusy(),
  /** Demo → Selection: whether the mouse simulates webcam wrists (hold to select). */
  get simulateWebcam() { return simulateWebcam; },
  /** Continuous flat framing: snap(), rects() and the fitted visible half-height (design px). */
  framing, FRAME_MARGIN,
  /** The kit's narrow (phone) composition decision for the current viewport. */
  isNarrow: () => isNarrow(menu),
  narrowBreakpoint: NARROW.breakpoint,
  /** The kit's coloured-inner panel padding (design px), for the layout-rule probes. */
  innerPad: NARROW.inner,
  /** Read-only copy of the current review colour scheme. */
  get palette() { return { ...palette }; }, applyPalette,
  /** Settings > Theme: the single theme seam (theme-seam.js) and its review-local list state. */
  applyTheme, themeV2State, themeRows,
  /** Home v2 CREATE / RECORDINGS discussion mockups (review-local fixtures). */
  createV2State, resetCreateV2, mixedDraftV2, ALLOW_BEATSAVER_MIX, recordingsV2State, resetRecordingsV2,
  /** Home v2 Settings > Avatar discussion mockup (review-local). */
  avatarV2State, resetAvatarV2, AVATAR_ICONS,
  /** Under-13 child accounts with parental consent (review-local mockup, no provider or service). */
  u13State, resetU13, becomeChild, becomeParent, parentAllows, childAccount, SAMPLE_GRANTS, CHILD_MARKETS,
  /** Preshell (camera + calibration) skip for returning athletes, and the VR calibration copy. */
  savedCalibration: () => savedCalibration(state), clearSavedCalibration, CALIBRATION_VR_COPY,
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
