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
import { createWristConfirm, mountScrollInput } from '@aerobeat/web-ui/menu-kit';
import theme from '@aerobeat/theme-aqua';
import { loadBrandFonts } from '@aerobeat/web-ui/brand';
import { NARROW, createKit, createTextEntry, getScrollRegions, isNarrow, palette, setPalette, TOKEN_SETS, T as kitT, rr as kitRr } from '@aerobeat/web-ui/menu-kit';
import { mouseRoute, rememberedInput } from './input-policy.js';
import { MOUSE_WORKOUT_NOTICE } from '@aerobeat/web-ui/screens';
import { state, INPUT_MODE_KEY } from './data.js';
import { screens, playlistById } from './screens.js';
import { gameplay } from './gameplay.js';
import { multiplayerState, multiplayerAgeBand, multiplayerPreferences, MULTIPLAYER_KEYS, resetMultiplayerRegistration } from './screens-account.js';
import { feedbackState, syncReviewSession } from './screens-feedback.js';
import { workoutSettingsState } from './screens-settings-workout.js';
import { socialSettingsState } from './screens-settings-social.js';
import { formSettingsState } from './screens-settings-form.js';
import { createDemoPicker, registerDemoStates } from './demo-picker.js';
import { homeV2State, libraryPlaylist, homePlaylistIds, homeV2Activity, homeV2ActivityEvent, attachHomeV2, buildHomeV2Bars, refreshHomeV2Bars, NAV_OPTIONS, navMore } from './screens-home-v2.js';
import { searchV2State, searchV2Results, searchV2FilterItems, SEARCH_TIME_BUCKETS, SEARCH_CATALOG, searchScrollBusy } from './screens-search-v2.js';
import { weeklyGoalState } from './screens-weekly-goal.js';
import { homeV2UtilityScreens } from './screens-home-v2-utilities.js';
import { previewV2Screens, previewModifiers, previewV2State, previewShuffled, previewV2Model } from './screens-preview-v2.js';
import { themeV2Screens, themeV2State } from './screens-theme-v2.js';
import { infoV2Screens } from './screens-info-v2.js';
import { createV2Screens, createV2State, resetCreateV2, mixedDraftV2, ALLOW_BEATSAVER_MIX } from './screens-create-v2.js';
import { recordingsV2Screens, recordingsV2State, resetRecordingsV2 } from './screens-recordings-v2.js';
import { iconV2Screens } from './screens-icon-v2.js';
import { avatarV2Screens, avatarV2State, resetAvatarV2, AVATAR_ICONS } from './screens-avatar-v2.js';
import { under13Screens, familyRouteAllowed, u13State, resetU13, becomeChild, becomeParent, parentAllows, childAccount, SAMPLE_GRANTS, CHILD_MARKETS } from './screens-under13.js';
import { applyTheme, bindThemeRefresh, themeRows } from './theme-seam.js';
import { attachFitFraming, FRAME_MARGIN } from './framing-fit.js';
import { syncTokens, CENTRE } from './tokens.js';
import { savedCalibration, clearSavedCalibration, CALIBRATION_VR_COPY, SAVED_CALIBRATION_KEY, PROFILE_CALIBRATION_KEY } from './mock-calibration.js';
import { resetTracking } from './mock-tracking.js';
import { dailyReady, liveDaily, dailyById, loadSharedDaily } from './daily.js';
Object.assign(screens, homeV2UtilityScreens, previewV2Screens, themeV2Screens, infoV2Screens, createV2Screens, recordingsV2Screens, avatarV2Screens, iconV2Screens, under13Screens);
// The shared Home is the only menu family, including the ordinary no-query entry.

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
    pc, canvas, theme, coverUrl: () => null, nativePixelRatio: true,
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
// Only the SDK handles desktop gestures. The native XR host shares its live regions.
const scrollEnabled = () => !menu.destroyed && !menu.hidden && !gameplayModal
  && !demo.isOpen && !reviewBars.isMoreOpen();
const unmountScroll = mountScrollInput(menu, {
  canvas, enabled: () => !menu.xr.active && scrollEnabled(),
  toDesign(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return menu.screenToDesign(clientX - rect.left, clientY - rect.top);
  },
});
menu.xr.setScrollRegions(() => scrollEnabled() ? getScrollRegions(menu) : []);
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
// Playlist Complete supplies its own Home action. Partial Results still use the menu bars.
const reviewMenu = (id, params) => !(id === 'results' && params?.completed) &&
  !['play', 'pause', 'pause-calibration', 'between', 'confirm'].includes(id) && !onboardingRoute(id, params);
// Pause (0.1.4): only the shared top bar stays, so its mode utility is the ONE Fullscreen / Exit VR
// action. Calibrate/Sound utilities and footer navigation hide (Pause owns Recalibrate and Audio).
// Critic r1 186/257: the bar keeps its normal look — the account shows (inert: no leaving a paused run) and
// the mode utility moves into the rightmost utility slot instead of floating off-centre.
const pauseBarsRoute = id => ['pause', 'pause-calibration'].includes(id);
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
const registered = id => typeof id === 'string' && Object.hasOwn(screens, id) && typeof screens[id].build === 'function';
const nav = {
  current: null, params: {},
  get gameplayOverlay() { return Boolean(gameplayModal); },
  /** Goes to a screen: what is shown sinks into the sea, the new screen bubbles up. */
  go(id, params = {}) {
    id = mouseRoute(state.input, id);
    if (id === 'mouse-notice') {
      if (!nav.current) return nav.home();
      if (gameplayModal) return false;
      return nav.go('confirm', { mouseNotice: true, title: 'Mouse', body: MOUSE_WORKOUT_NOTICE,
        yes: 'OK', onYes: () => nav.back() });
    }
    if (!registered(id)) { id = returningPlayer() ? 'home-v2' : 'setup'; params = {}; }
    if (!params || typeof params !== 'object' || Array.isArray(params)) params = {};
    if (state.account === 'guest' && ['account-data-download', 'account-data-delete'].includes(id)) {
      id = 'settings-data'; params = {};
    }
    const friendsRoute = id === 'settings-friends' || (params.origin === 'settings-friends' && ['safety-confirm', 'safety-report'].includes(id));
    if (!familyRouteAllowed(id, params) || (friendsRoute && (state.account === 'guest' || !['adult', 'teen'].includes(state.age)))) {
      id = 'home-v2'; params = { panel: 'settings' };
    }
    // An existing immersive session needs calibration, not another Enter VR screen.
    // This does not change the saved-calibration policy or start an XR session itself.
    if (id === 'setup-vr' && menu.xr.active) id = 'tpose';
    if (id.startsWith('settings-') || id === 'home-v2-audio' || id === 'home-v2-calibration') homeV2State.panel = 'settings';
    // A stale daily share must not resolve to the fixture fallback after rollover.
    if (liveDaily && id === 'home-v2-preview' && /^daily(?:-|$)/.test(params.id)) {
      const daily = dailyById(params.id) ?? libraryPlaylist(params.id);
      if (daily) params.id = daily.id;
      else { id = 'home-v2'; params = { panel: 'home' }; }
    }
    // Never substitute a different workout for a retired discovery link.
    if (typeof params.id === 'string' && params.id.startsWith('discovery-')) {
      id = returningPlayer() ? 'home-v2' : 'setup'; params = {};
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
    const overlay = id === 'confirm' && (params.mouseNotice === true ||
      (params.retainGameplayView === true && ['pause', 'between'].includes(nav.current)));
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
    publishRoute(id);
    return true;
  },
  /** The screen's own back target (default home). */
  backTarget() { return gameplayModal ? [gameplayModal.id, gameplayModal.params] : screens[nav.current]?.back?.(nav.params, state) ?? ['home-v2', { panel: 'home' }]; },
  back() { const [id, params] = nav.backTarget(); nav.go(id, params ?? {}); },
  /** Re-renders the current screen (only for changes that alter the layout). */
  refresh() { if (nav.current) nav.go(nav.current, nav.params); },
  home() { nav.go('home-v2', { panel: 'home' }); },
};
window.__screenLog = [];
const adopted = [];
// The shared screens own their scroll tweens and expose no busy flag, so the e2e settle hook watches their parts:
// Slow XR frames can exceed 80 ms. Require two unchanged updates as well as the quiet interval.
let sharedMovedAt = 0, quietUpdates = 0;
{
  const last = new WeakMap();
  menu.app.on('update', () => {
    let moved = false;
    for (const screen of adopted) for (const it of screen.parts) {
      if (!it.alive || it.removing) continue;
      const was = last.get(it);
      if (was && (was[0] !== it.x || was[1] !== it.y)) moved = true;
      last.set(it, [it.x, it.y]);
    }
    if (moved) sharedMovedAt = performance.now();
    quietUpdates = moved ? 0 : quietUpdates + 1;
  });
}
const sharedScrollBusy = () => quietUpdates < 2 || performance.now() - sharedMovedAt < 80;

// Home v2 bars are shared entities, not recreated for each menu body.
const reviewBars = (() => {
  let parts = [], geometry = null;
  return {
    isMoreOpen: () => Boolean(parts.isMoreOpen?.()),
    sync(on, buildContext, pauseOnly = false) {
      const narrow = isNarrow(menu);
      // Bars rebuild when the kit profile/layout changes (narrow boundary, XR enter/exit, resize, vrScale)
      // and when Demo → Navigation switches the bottom-nav option.
      const l = kit.layout ?? {};
      const nextGeometry = [narrow, kit.profile, l.width, l.height, l.headerY, l.footerY, l.centre?.w, l.centre?.h].join(':');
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
// The shared Home bars own the account and mode controls on every menu.
// ---------------------------------------------------------------------------------------------
menu.xr.onChange(() => {
  // Entering/leaving XR switches the kit profile (VR ↔ flat): rebuild the current menu at the new sizes.
  const profileChanged = syncTokens(kit);
  syncReviewBars(); framePrompt.sync(); screens[nav.current]?.onXr?.({ kit, nav, state, menu });
  if (profileChanged && nav.current && !['play', 'pause', 'pause-calibration', 'between', 'confirm'].includes(nav.current) && nav.params?.typing !== true) nav.refresh();
});
document.addEventListener('fullscreenchange', () => { syncReviewBars(); });
kit.onUpgrade = () => nav.go('upgrade');
state.chrome = { rebuild: syncReviewBars };

// ---------------------------------------------------------------------------------------------
// Flat input. Mouse, touch and VR select on an ordinary click, tap or trigger press (hands.js);
// hold-to-activate is for the webcam only (Quest 3 review rule 6). Demo → Selection can make the
// mouse (or a touch drag) stand in for two webcam wrists, so the webcam hold, its fill stroke and
// the bump before the click can be reviewed without a camera. Selection always goes through the
// runtime and kit's guarded callbacks, never the scratch __ml.select hook.
// ---------------------------------------------------------------------------------------------
let simulateWebcam = false, previewLook = null;
const flat = () => !menu.xr.active;
const canvasPoint = (e) => {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};
// The demo has one pointer: after dwell, park the primary wrist and move the other
// to Confirm. Leaving the canvas or lifting the touch cancels both wrists.
const confirmPill = createWristConfirm(kit);
let parked = null;
function primaryHand() {
  if (!simulateWebcam || !flat()) return null;
  const mode = state.prefs.cameraControls;
  return mode === 'wrist-confirm-left' ? 0 : mode === 'wrist-confirm-right' ? 1 : null;
}
function simulatedWrists(p) {
  const hand = primaryHand();
  if (hand == null) return [{ x: p.x - WRIST_SPREAD / 2, y: p.y }, { x: p.x + WRIST_SPREAD / 2, y: p.y }];
  return hand === 0 ? [parked ?? p, p] : [p, parked ?? p];
}
menu.hands.setWristConfirm({
  primary: primaryHand,
  clear() { parked = null; confirmPill.remove(); },
  show(hand, wrists) {
    const other = wrists[1 - hand];
    if (!other) return null;
    parked = wrists[hand];
    const { width, height } = canvas.getBoundingClientRect();
    const project = (x, y) => menu.designProject(ctx.camera.camera.screenToWorld(x, y, 1));
    const a = project(0, 0), b = project(width, height), p = project(other.x, other.y);
    const region = confirmPill.update({ primary: hand === 0 ? 'left' : 'right', filled: true, bounds: {
      left: Math.max(0, a.x), top: Math.max(0, a.y), right: Math.min(kit.layout.width, b.x), bottom: Math.min(kit.layout.height, b.y),
    } });
    return region && p.x >= region.left && p.x <= region.right && p.y >= region.top && p.y <= region.bottom;
  },
});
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
  formSettingsState.account = account === 'premium' ? 'paid' : account;
  for (const feature of [socialSettingsState.themes, socialSettingsState.ghosts]) {
    feature.tier = account === 'premium' ? 'paid' : account;
    feature.account = account === 'guest' ? null : 'fixture-owner';
  }
}
const demo = createDemoPicker({ kit, menu, nav, state,
  backToPreShell() {
    // Empty means explicitly unset; missing keys can still migrate legacy calibration.
    try { localStorage.setItem(INPUT_MODE_KEY, ''); } catch { /* Session only. */ }
    const url = new URL(location.href);
    for (const key of ['returning', 'screen', 'params']) url.searchParams.delete(key);
    history.replaceState(history.state, '', url);
    state.input = null;
    state.calibrated = false;
    resetTracking();
    nav.go('setup');
  },
  getWebcamHold: () => simulateWebcam,
  setWebcamHold: value => { simulateWebcam = value; syncInputMode(); },
  setAccount,
});
// Calibration is one-time (Derrick 16:53): the Webcam/VR choice and calibration happen on first
// run or from Settings > Recalibrate. A returning player (input chosen and calibrated) starts at Home.
const returningPlayer = () => state.inputReady;
/** Review fixture for a player who finished first run earlier: webcam, calibrated, birthday and country. */
function markReturningPlayer() {
  Object.assign(state, { input: 'webcam', calibrated: true, birthday: state.birthday ?? { y: 1994, m: 4, d: 1 }, age: state.age ?? 'adult',
    country: state.country ?? { code: 'US', name: 'United States' } });
}
// Replays the first run from the Webcam/VR choice as a new guest. The preshell is camera + calibration
// only (Derrick Dec 7 12:22): camera → calibration → Home. It also forgets the saved calibration.
registerDemoStates('*', () => [
  ['played', 'Played previously — last and best scores', 'sample-morning-mix'],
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
  onSelect: () => { markReturningPlayer(); homeV2State.panel = 'home'; nav.go('home-v2', { panel: 'home' }); } },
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
  unmountScroll();
  menu.xr.setScrollRegions(null);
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
// Choose the browser's current mode before checking its separate calibration.
// Legacy single-mode records supply a default only until a mode has been chosen.
else {
  try {
    state.input = menu.xr.active ? 'vr' : rememberedInput(localStorage.getItem(INPUT_MODE_KEY), localStorage,
      [SAVED_CALIBRATION_KEY, PROFILE_CALIBRATION_KEY]);
  } catch { /* Storage unavailable: retain the ordinary first-run choice. */ }
  const saved = savedCalibration(state);
  state.calibrated = Boolean(saved);
  if (saved) state.input = saved.input;
}
// Cold links have neither a workout to resume nor a pending action to confirm.
const requested = Q.get('screen');
const start = ['play', 'pause', 'pause-calibration', 'between', 'results', 'confirm'].includes(requested) ? null : requested;
const detachHomeV2 = attachHomeV2(menu, nav);
// One continuous flat framing rule for every menu at every aspect (framing-fit.js). VR is untouched.
const framing = attachFitFraming(menu, kit, nav);
let startParams = {};
if (registered(start) && Q.has('params')) {
  try { startParams = JSON.parse(Q.get('params')); } catch { /* Use screen defaults. */ }
}
await dailyReady;
if (liveDaily && start === 'home-v2-preview') await loadSharedDaily(startParams?.id);
nav.go(start, startParams);

// Probe hooks for shots.mjs and e2e.mjs
window.__ml = {
  nav, kit, menu, state, feedbackState, workoutSettingsState, socialSettingsState, formSettingsState, screens: Object.keys(screens),
  demo, registerDemoStates, homeV2State, homePlaylistIds, homeV2Activity, homeV2ActivityEvent, weeklyGoalState, NAV_OPTIONS, navMore,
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
  if (state.input === 'mouse') return nav.go('play');
  const p = playlistById(id); gameplay.start(p, 'flow'); gameplay.run.song = 1; gameplay.run.t = p.songs[1].sec * 0.4; gameplay.run.score = 18420; gameplay.run.combo = 3;
  if (!paused) nav.go('play', { id }); else { gameplay.run.paused = true; nav.go('play', { id }); }
};
window.__mlReady = true;
