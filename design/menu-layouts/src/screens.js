// Screens: each builds its glass parts for the kit and returns them (main.js reveals them).
// Layout is on the 1600x1000 design frame. The system strip sits bottom centre (y 930-990) and the
// account chip top right; screens keep clear of both.
import { C, SOFT, T, glyph, crown, crownBadge, coverDisc, coverRect, hairline, sunPill, toggle, wrapLines, rr, mat } from './kit.js';
import { PLAYLISTS, LIBRARY, MUSIC, FRIENDS, state, isPaid, signedIn } from './data.js';
import { cover } from './data.js';
import { gameplay } from './gameplay.js';
import { accountScreens } from './screens-account.js';
import { musicScreens } from './screens-music.js';
import { discoveryScreens, discoveryPlaylists, discoveryState } from './screens-discovery.js';
import { feedbackScreens } from './screens-feedback.js';
import { nextHomeScreens } from './screens-next-home.js';
import { nextSocialScreens } from './screens-next-social.js';
import { nextOptionsScreens, nextOptionsState } from './screens-next-options.js';
import { nextFormScreens } from './screens-next-form.js';
import { demoAction } from './demo-picker.js';
import { homeV2Screens } from './screens-home-v2.js';
import { hoverTip } from './v2-common.js';
import { weeklyGoalScreens } from './screens-weekly-goal.js';
import { palette } from './palette.js';
import { buildOnboarding, onboardingPanel, onboardingButton, onboardingChoice, onboardingGeometry, calibrationPanel, firstRunOnly } from './onboarding-shell.js';

const allPlaylists = () => ({ ...PLAYLISTS, ...Object.fromEntries([...LIBRARY, ...MUSIC.playlists, ...MUSIC.shared, ...discoveryPlaylists].map((p) => [p.id, p])) });
export const playlistById = (id) => allPlaylists()[id] ?? PLAYLISTS.daily;
const fmtScore = (n) => n.toLocaleString('en-US');
/** Compatibility hook for existing simulation callers; the shared Demo owns its presentation. */
export function mockPill(kit, x, y, label, onSelect, w = 230) {
  return demoAction({ kit, name: 'mock-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label, onSelect });
}
/** A heading on a glass panel sized to its text (text never floats free over the sky). */
export function heading(kit, x, y, text, sub, maxW = 1100) {
  const m = document.createElement('canvas').getContext('2d');
  m.font = `700 38px Aqua Sans`; const tw = m.measureText(text).width;
  m.font = `400 21px Aqua Sans`; const sw = sub ? m.measureText(sub).width : 0;
  const w = Math.min(maxW, Math.max(tw, sw) + 72), h = sub ? 104 : 70;
  return kit.add({ kind: 'panel', x, y, w, h, depth: 1.9, name: 'heading',
    draw: (g, W) => {
      T(g, text, W / 2, sub ? 50 : 48, { size: 38, align: 'center', max: W - 40 });
      if (sub) T(g, sub, W / 2, 84, { size: 21, weight: 400, align: 'center', max: W - 40 });
    } });
}
const backCorner = (kit, nav, sub = null) => kit.add({ kind: 'pill', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });

// ---------------------------------------------------------------------------------------------
// 1. Loading and setup: the onboarding shell (common Home v2 panel kit, palette tokens)
// ---------------------------------------------------------------------------------------------
// First run shows the step tracker and Back/Next bars instead of the Home shared bars. Re-entry
// from Settings/pause (params.from / params.then) keeps the owning page's chrome: Home v2 shared
// bars when present, otherwise a Back-only shell bar. Sign-in is not offered here: it happens
// after calibration from the main menu.
function setup(ctx) {
  const { kit, nav, state: st } = ctx;
  if (st.returning && st.input) { setTimeout(() => nav.go(st.input === 'vr' ? 'setup-vr' : 'tpose'), 50); return []; }
  const known = st.account !== 'guest', geo = onboardingGeometry(ctx.menu);
  const panel = onboardingPanel(kit, 'ob-panel', null, { title: known ? `Welcome Back, ${st.handle.split('#')[0]}` : 'Welcome To AeroBeat', subtitle: 'How are you working out today?' });
  const ob = buildOnboarding(ctx, { step: 'camera', canNext: Boolean(st.input),
    // Back exists only when re-choosing input after calibration (Settings > Input).
    onBack: st.input && st.calibrated ? () => nav.back() : null,
    onNext: () => { if (st.input) nav.go(st.input === 'vr' ? 'setup-vr' : 'setup-webcam'); } });
  const tileW = (geo.w - 72) / 2, dx = tileW / 2 + 12, tiles = [];
  const choose = (input) => { st.input = input; for (const t of tiles) t.set({ selected: t.input === input }); ob.setCanNext(true); };
  for (const [input, x, icon, label, sub] of [['webcam', 800 - dx, 'webcam', 'Webcam', 'Play with your camera'], ['vr', 800 + dx, 'headset', 'VR', 'Play in your headset']]) {
    const tile = onboardingChoice(kit, `setup-${input}`, x, 588, tileW, 360, { icon, label, sub, selected: st.input === input, onSelect: () => choose(input) });
    tile.input = input; tiles.push(tile);
  }
  return [panel, ...tiles, ...ob.parts];
}
function setupWebcam(ctx) {
  const { kit, nav, params, state: st } = ctx;
  // Old torso links now open the single upper-body framing flow, not a second play mode.
  const step = params.step === 'torso' ? 'framing' : params.step ?? 'permission';
  const again = (step) => nav.go('setup-webcam', { ...params, step });
  const firstRun = firstRunOnly(params), geo = onboardingGeometry(ctx.menu);
  const ok = step === 'framing-ok';
  const toTpose = () => { st.input = 'webcam'; nav.go('tpose', { then: params.from, thenParams: params.fromParams ?? {} }); };
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'Webcam setup', subtitle: 'Upper body only · camera, framing, then a T-pose' })];
  const preview = kit.add({ kind: 'plate', noMat: true, x: 800, y: 476, w: Math.min(560, geo.w - 48), h: 290, depth: 1.75, name: 'camera-preview', draw: (g, W, H) => {
    if (step === 'permission' || step === 'blocked') {
      glyph(g, 'webcam', W / 2, 90, 44, palette.text);
      T(g, step === 'blocked' ? 'The camera is blocked' : 'AeroBeat needs your camera', W / 2, 190, { size: 24, align: 'center', color: palette.text, max: W - 40 });
      T(g, step === 'blocked' ? 'Allow it in the address bar, then try again.' : 'Tracking stays local; recording is a separate opt-in.', W / 2, 226, { size: 18, weight: 400, align: 'center', color: palette.mutedText, max: W - 40 });
      return;
    }
    // Upper-body UI schematic, not theme content or a real camera/detection result.
    rr(g, 20, 20, W - 40, H - 96, 18); g.fillStyle = '#3C5A6B'; g.fill();
    const guide = { x: W / 2 - 160, y: 34, w: 320, h: H - 124 }, margin = 16, guideStroke = 3;
    // Include the head radius and round stroke caps in the actual drawing's fit.
    const top = -120, bottom = 23, halfWidth = 123;
    const scale = Math.min(0.85, (guide.w - guideStroke - margin * 2) / (halfWidth * 2), (guide.h - guideStroke - margin * 2) / (bottom - top));
    g.save(); g.beginPath(); g.rect(20, 20, W - 40, H - 96); g.clip();
    g.translate(guide.x + guide.w / 2, guide.y + guide.h / 2 - (top + bottom) / 2 * scale); g.scale(scale, scale);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -95, 22, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(0, -70); g.lineTo(0, 20);
    g.moveTo(-120, -55); g.lineTo(-80, -55); g.lineTo(-40, -55); g.lineTo(40, -55); g.lineTo(80, -55); g.lineTo(120, -55);
    g.stroke(); g.restore();
    g.setLineDash([10, 8]); g.lineWidth = guideStroke; g.strokeStyle = ok ? '#3FDDB0' : C.sun; rr(g, guide.x, guide.y, guide.w, guide.h, 14); g.stroke(); g.setLineDash([]);
    // the status line sits on its own pill, below the camera picture
    const msg = ok ? 'Upper body in view: starting T-pose' : 'Keep your head and arms inside the guide';
    sunPill(g, msg, W / 2, H - 62, 17, { align: 'center', fill: ok ? '#BFF3E3' : C.sun });
  } });
  parts.push(preview);
  if (step === 'permission') {
    parts.push(onboardingButton(kit, 'allow-camera', 800, 700, 320, 64, 'Allow camera', () => again('framing'), { primary: true, icon: 'webcam' }));
    mockPill(kit, 800, 790, 'Camera blocked', () => again('blocked'));
  } else if (step === 'blocked') {
    parts.push(onboardingButton(kit, 'camera-retry', 800, 700, 280, 64, 'Try again', () => again('permission')));
  } else {
    parts.push(kit.add({ kind: 'plate', noMat: true, x: 800, y: 712, w: geo.w - 48, h: 148, depth: 1.75, name: 'camera-framing-help', draw: (g, W, H) => {
      rr(g, 0, 0, W, H, 14); g.fillStyle = palette.rowFill; g.fill();
      const arm = (params.from === 'next-settings' || params.from === 'home-v2') ? nextOptionsState.oneHanded : st.prefs.options.oneHanded ? 'selected' : 'off';
      const armHelp = arm === 'left' ? 'Left elbow and wrist required; right arm optional.' : arm === 'right' ? 'Right elbow and wrist required; left arm optional.' : 'One-handed: only the selected arm is required; the other arm is optional.';
      const lines = ['Show your nose/head, both shoulders, and playing elbows and wrists.', arm !== 'off' ? armHelp : 'Two-handed: keep both elbows and both wrists in view.', 'Knees are not tracked. Knee strikes become an overhead two-hand grab.']
        .flatMap((text) => wrapLines(g, text, W - 48, { size: 18, weight: 400 })).slice(0, 6);
      const y0 = H / 2 - (lines.length - 1) * 11 + 6;
      lines.forEach((line, i) => T(g, line, W / 2, y0 + i * 22, { size: 18, weight: 400, align: 'center', color: palette.text, max: W - 40 }));
    } }));
    if (step === 'framing') mockPill(kit, 800, 760, 'Upper body in view', () => again('framing-ok'), 320);
    // Existing design: the T-pose starts on its own once the body is in view; Next is also live.
    if (ok) setTimeout(() => { if (nav.current === 'setup-webcam' && nav.params === params) toTpose(); }, 1600);
  }
  if (!ctx.sharedBars) parts.push(...buildOnboarding(ctx, { step: firstRun ? 'camera' : null, canNext: ok, onBack: () => nav.back(), onNext: toTpose }).parts);
  return parts;
}
function setupVr(ctx) {
  const { kit, nav, menu, params } = ctx;
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'VR setup', subtitle: menu.xr.active ? 'You are in VR. Choose Next to calibrate.' : 'Put on your headset and press Enter VR.' })];
  if (!menu.xr.active) {
    parts.push(onboardingChoice(kit, 'enter-vr', 800, 560, 360, 300, { icon: 'headset', label: 'Enter VR', sub: menu.xr.available ? 'Start your headset session' : 'Connect a headset to continue',
      onSelect: () => (menu.xr.available ? menu.xr.enter().catch(() => {}) : nav.go('tpose')) }));
    demoAction({ kit, name: 'setup-vr-calibrate', label: 'Continue to calibration', onSelect: () => nav.go('tpose') });
  }
  if (!ctx.sharedBars) parts.push(...buildOnboarding(ctx, { step: firstRunOnly(params) ? 'camera' : null, canNext: menu.xr.active, onBack: () => nav.back(), onNext: () => nav.go('tpose') }).parts);
  return parts;
}
const setupVrScreen = { build: setupVr, strip: false, onboarding: firstRunOnly, onXr: ({ nav, menu }) => { if (menu.xr.active) nav.go('tpose', {}); } };

/** T-pose calibration: the shared calibration centre panel (also Settings > Calibrate).
 * First run: lock → short celebration → Next enabled → Home (guest or signed in).
 * Re-entry (params.then from Settings/pause): lock → celebration → back to its owner. */
export function tpose(ctx) {
  const { nav, state: st, params } = ctx;
  const firstRun = firstRunOnly(params);
  let ob = null;
  const calibration = calibrationPanel(ctx, { title: 'Calibrate', onLock: () => {
    if (nav.current !== 'tpose' || nav.params !== params) return;
    st.calibrated = true; st.returning = true;
    if (firstRun) ob?.setCanNext(true);
    else nav.go(params.then, params.thenParams ?? {});
  } });
  if (!ctx.sharedBars) ob = buildOnboarding(ctx, { step: firstRun ? 'calibrate' : null, canNext: false, onBack: () => nav.back(),
    onNext: () => nav.home(), nextLabel: firstRun ? 'Next' : null });
  return [...calibration.parts, ...(ob?.parts ?? [])];
}

// ---------------------------------------------------------------------------------------------
// 2. Home
// ---------------------------------------------------------------------------------------------
function home({ kit, nav, menu, state: st }) {
  const d = PLAYLISTS.daily, paid = isPaid();
  const parts = [];
  // The original daily hero and three playlist cards remain. Only the For You heading
  // is removed; Mon–Sun stamps live in the account chip rather than a separate Home panel.
  parts.push(kit.add({ kind: 'ring', x: 430, y: 420, w: 500, name: 'daily', onSelect: () => nav.go('playlist', { id: 'daily' }), draw: (g, W) => {
    const r = W / 2;
    coverDisc(g, cover(d.cover), r, 108, 74);
    T(g, d.name, r, 228, { size: 40, align: 'center', max: W - 60 });
    T(g, "Today's playlist", r, 266, { size: 24, weight: 400, align: 'center', max: W - 80 });
    T(g, `${d.songs.length} songs · ${d.total}`, r, 300, { size: 22, weight: 400, align: 'center', color: SOFT, max: W - 80 });
  } }));
  // Restore the original three cards, without the separate For You header control.
  [['recommended', 950], ['popular', 1190], ['newToYou', 1430]].forEach(([id, x]) => {
    const p = PLAYLISTS[id];
    const card = kit.add({ kind: 'bubble', x, y: 340, w: 210, name: 'foryou-' + id, locked: !paid,
      onSelect: () => nav.go('playlist', { id }), draw: (g, W) => {
        const r = W / 2;
        coverDisc(g, cover(p.cover), r, 46, 28);
        const lines = wrapLines(g, p.name, W * 0.66, { size: 20, weight: 700 }).slice(0, 2);
        lines.forEach((l, i) => T(g, l, r, 102 + i * 22, { size: 20, align: 'center', max: W * 0.68 }));
        T(g, p.kind, r, 104 + lines.length * 22, { size: 14, weight: 400, align: 'center', color: SOFT, max: W * 0.56 });
      } });
    // The sphere's projected 3D box extends beyond its visible disc off-axis.
    // Use the existing hands inset, not a second hit controller or a visual-layout change.
    menu.hands.targets.find((t) => t.name === card.id).inset = 32;
    parts.push(card);
  });
  // Library = My Music (screens-music.js): Premium gets it all; a signed-in free athlete gets it for
  // playlists friends shared ("Shared with me"); a guest sees the crown. Search (later).
  parts.push(kit.add({ kind: 'bubble', x: 300, y: 820, w: 210, label: 'Library', icon: 'library', name: 'library', locked: !signedIn(), onSelect: () => nav.go('library') }));
  parts.push(kit.add({ kind: 'bubble', x: 1300, y: 820, w: 210, label: 'Search', icon: 'search', name: 'search', locked: !paid, onSelect: () => nav.go('search') }));
  parts.push(kit.add({ kind: 'pill', x: 650, y: 755, w: 230, h: 60, label: 'Official', name: 'discovery-official', onSelect: () => nav.go('official') }));
  parts.push(kit.add({ kind: 'pill', x: 950, y: 755, w: 230, h: 60, label: 'Community', name: 'discovery-community', locked: !paid, onSelect: () => nav.go('community') }));
  if (!signedIn()) mockPill(kit, 800, 860, 'Sign in as Pro', () => { st.account = 'premium'; st.chrome.rebuild(); nav.refresh(); }, 260);
  return parts;
}

function search({ kit, nav }) {
  return [heading(kit, 800, 300, 'Search', 'Coming later: find any song or playlist.'), backCorner(kit, nav, 'Home')];
}

// ---------------------------------------------------------------------------------------------
// 3. Playlist detail
// ---------------------------------------------------------------------------------------------
export function playlist({ kit, nav, state: st, params }) {
  const p = playlistById(params.id), page = params.page ?? 0, per = 9, paid = isPaid();
  // per athlete: the last choices carry over to the next playlist as preferences
  const pref = st.prefs;
  const parts = [];
  // left: songs, each song's length, total time, one-line theme note
  const pages = Math.ceil(p.songs.length / per);
  parts.push(kit.add({ kind: 'panel', x: 290, y: 390, w: 440, h: 560, depth: 1.8, name: 'songs', draw: (g, W, H) => {
    T(g, 'Songs', 28, 44, { size: 26 }); T(g, `${p.songs.length} songs · ${p.total}`, W - 28, 44, { size: 18, weight: 400, align: 'right', color: SOFT });
    hairline(g, 24, 60, W - 48);
    p.songs.slice(page * per, page * per + per).forEach((s, i) => {
      const y = 92 + i * 46;
      T(g, String(page * per + i + 1), 40, y + 6, { size: 15, weight: 400, align: 'center', color: SOFT });
      coverDisc(g, cover(s.cover), 76, y, 16);
      T(g, s.title, 102, y + 1, { size: 18, max: 250 }); T(g, s.artist, 102, y + 18, { size: 13, weight: 400, color: SOFT, max: 250 });
      T(g, s.length, W - 28, y + 7, { size: 16, weight: 400, align: 'right', color: SOFT });
    });
    hairline(g, 24, H - 76, W - 48);
    wrapLines(g, p.themeNote, W - 56, { size: 17 }).slice(0, 2).forEach((l, i) => T(g, l, 28, H - 46 + i * 22, { size: 17, weight: 400 }));
  } }));
  if (pages > 1) {
    parts.push(kit.add({ kind: 'pill', x: 190, y: 715, w: 180, h: 50, label: page > 0 ? 'Up' : 'Top', size: 18, name: 'songs-up', disabled: page === 0, onSelect: () => nav.go(params.previewRoute ?? 'playlist', { ...params, page: page - 1 }) }));
    parts.push(kit.add({ kind: 'pill', x: 390, y: 715, w: 180, h: 50, label: `More (${page + 1}/${pages})`, size: 18, name: 'songs-down', disabled: page >= pages - 1, onSelect: () => nav.go(params.previewRoute ?? 'playlist', { ...params, page: page + 1 }) }));
  }
  // centre: the art as a backdrop (not interactive), Flow or Boxing, Options, the theme toggle
  parts.push(kit.add({ kind: 'plate', x: 800, y: 250, w: 380, h: 300, depth: 2.1, draw: (g, W, H) => {
    coverRect(g, cover(p.cover), 10, 10, W - 20, H - 76, 20);
    T(g, p.name, W / 2, H - 24, { size: 32, align: 'center', max: W - 30 });
  } }));
  // Flow or Boxing: changing it redraws only these two and Play, not the whole screen
  // Mixed Mode mockup (C4/Derrick): Mixed switches between Flow and Boxing within a song.
  const modeLabel = () => ({ flow: 'Flow', boxing: 'Boxing', mixed: 'Mixed' })[pref.mode];
  const modePills = [], redrawMode = () => { for (const it of modePills) it.set({ accent: pref.mode === it.mode }); play.set({ sub: modeLabel() }); if (pref.turnsPlacement === 'mixed') nav.refresh(); };
  for (const [m, x, label, icon] of [['flow', 610, 'Flow', 'flow'], ['boxing', 800, 'Boxing', 'boxing'], ['mixed', 990, 'Mixed', null]]) {
    const it = kit.add({ kind: 'pill', x, y: 470, w: 170, h: 62, label, icon, mode: m, accent: pref.mode === m, name: 'mode-' + m,
      onSelect: () => { pref.mode = m; redrawMode(); } });
    modePills.push(it); parts.push(it);
  }
  // Placement B: Turns as a sub-toggle directly under Mixed (only while Mixed is selected).
  turnsPlacementDemo(nav);
  const turnsSub = pref.turnsPlacement === 'mixed' && pref.mode === 'mixed';
  // Sits directly below the mode row (clear of Your progress); Theme and Options move down to make room.
  if (turnsSub) parts.push(turnsControl(kit, 800, 548, 400, 56, 'preview-turns'));
  parts.push(kit.add({ kind: 'pill', x: 800, y: turnsSub ? 640 : 580, w: 400, h: 86, name: 'theme-toggle', locked: !paid, onSelect: (it) => { pref.useTheme = !pref.useTheme; it.redraw(); }, draw: (g, W, H, it) => {
    const img = previewImg(p.theme, () => it.alive && it.redraw());
    coverRect(g, img, 18, 14, 104, 58, 10);
    T(g, 'Use Theme', 136, 38, { size: 20, max: W - 230 });
    T(g, p.themeName, 136, 62, { size: 15, weight: 400, color: SOFT, max: W - 230 });
    // the real preference, coloured when on and grey when off; Premium is marked by the crown, not by
    // greying the switch (kit.toggle's locked style greys the track even when it is on)
    toggle(g, W - 76, H / 2 - 15, pref.useTheme);
  } }));
  parts.push(kit.add({ kind: 'pill', x: 800, y: turnsSub ? 735 : 680, w: 180, h: 52, label: 'Options', icon: 'options', size: 18, name: 'options', onSelect: () => nav.go('options', { ...params, id: p.id }) }));
  // right: your progress and the community line
  // clear of the account chip above it (chip bottom about y 107; this panel's glass starts at y 208)
  parts.push(kit.add({ kind: 'panel', x: 1310, y: 450, w: 420, h: 460, depth: 1.8, name: 'your-progress', draw: (g, W, H) => {
    T(g, 'Your progress', 28, 44, { size: 26 }); hairline(g, 24, 60, W - 48);
    if (!signedIn()) {
      T(g, 'Guests: this run is not kept.', 28, 100, { size: 19, weight: 400 });
      sunPill(g, 'Sign in to keep your athlete score', 28, 120, 15);
    } else if (!p.last) {
      T(g, 'Not played yet.', 28, 100, { size: 20, weight: 400 });
    } else {
      T(g, 'Last', 28, 100, { size: 16, weight: 400, color: SOFT }); T(g, fmtScore(p.last.score), 28, 132, { size: 30 }); T(g, `${p.last.accuracy}% · ${p.last.when}`, 28, 156, { size: 16, weight: 400 });
      T(g, 'Best', 220, 100, { size: 16, weight: 400, color: SOFT }); T(g, fmtScore(p.best.score), 220, 132, { size: 30 }); T(g, `${p.best.accuracy}% · ${p.best.when}`, 220, 156, { size: 16, weight: 400 });
    }
    if (signedIn() && st.friends === 'some') {
      hairline(g, 24, 190, W - 48);
      T(g, 'Friends', 28, 224, { size: 20 });
      FRIENDS.slice(0, 3).forEach((f, i) => T(g, `${f.handle.split('#')[0]}  ${fmtScore(f.best)} · ${f.when}`, 28, 254 + i * 26, { size: 17, weight: 400, max: W - 56 }));
      T(g, `+${FRIENDS.length - 3} more`, 28, 254 + 3 * 26, { size: 16, weight: 400, color: SOFT });
    }
    hairline(g, 24, H - 100, W - 48);
    T(g, 'This week', 28, H - 70, { size: 16, weight: 400, color: SOFT });
    wrapLines(g, p.community, W - 56, { size: 19 }).slice(0, 2).forEach((l, i) => T(g, l, 28, H - 42 + i * 24, { size: 19, max: W - 56 }));
  } }));
  // Back and Play stay where they are today: Back is the left corner pill, Play the right one
  parts.push(backCorner(kit, nav, params.from === 'library' ? 'My Music' : params.from === 'official' ? 'Official' : String(params.from).startsWith('community') ? 'Community' : 'Home'));
  const play = kit.add({ kind: 'pill', corner: true, x: 1300, y: 830, w: 340, h: 120, label: 'Play', sub: modeLabel(), icon: 'play', accent: true, name: 'play', disabled: !p.songs.length,
    locked: !p.free && !paid && PLAYLISTS[p.id] && p.id !== 'daily',
    onSelect: () => { if (p.source === 'official' || p.source === 'community') discoveryState.replay.add(p.id); gameplay.start(p, pref.mode); nav.go('play', { id: p.id }); } });
  parts.push(play);
  return parts;
}
const previews = new Map();
export function previewImg(themeId, onload) {
  const t = { 'frutiger-aqua': 1, 'frutiger-aero': 1, 'winter-holidays': 1, 'new-years': 1 }[themeId] ? themeId : 'frutiger-aqua';
  if (previews.has(t)) return previews.get(t).complete ? previews.get(t) : null;
  const img = new Image(); img.src = `./previews/${t}.jpg`; img.onload = () => onload?.(); previews.set(t, img);
  return null;
}
// Lane changes ("Turns"): Off / Gradual (30° steps, full circle). Webcam can't follow a player turning
// away, so it is unavailable there: greyed out, with a tooltip saying why.
function turnsControl(kit, x, y, w, h, name) {
  const pref = state.prefs, webcam = state.input !== 'vr';
  // Greyed (not kit-disabled) on webcam, so the hover tooltip can still explain why; presses do nothing.
  const it = kit.add({ kind: 'pill', x, y, w, h, name, greyed: webcam, fade: webcam ? 0.5 : 1,
    onSelect: (p) => { if (webcam) return; pref.turns = pref.turns === 'off' ? 'gradual' : 'off'; p.redraw(); },
    draw: (g, W, H) => {
      const small = H < 60;
      T(g, 'Lane changes', small ? 20 : 34, H / 2 + (small ? 6 : -2), { size: small ? 17 : 24, max: W * 0.5 });
      if (!small) T(g, webcam ? 'VR only' : pref.turns === 'gradual' ? '30° steps, full circle' : 'Facing forward', 34, H / 2 + 22, { size: 15, weight: 400, color: SOFT, max: W * 0.5 });
      T(g, webcam ? 'Off' : pref.turns === 'gradual' ? 'Gradual' : 'Off', W - (small ? 20 : 34), H / 2 + 7, { size: small ? 16 : 20, align: 'right', max: W * 0.35 });
    } });
  if (webcam) hoverTip(kit, it, 'Lane changes need VR. A webcam can\'t follow you when you turn away.', { width: 460, height: 72 });
  return it;
}
// Review-only: compare the two Turns placements for Derrick (registered per screen build).
function turnsPlacementDemo(nav) {
  demoAction({ name: 'turns-in-options', group: 'Mixed Mode', label: () => `Turns in Options${state.prefs.turnsPlacement === 'options' ? ' · selected' : ''}`, onSelect: () => { state.prefs.turnsPlacement = 'options'; nav.refresh(); } });
  demoAction({ name: 'turns-under-mixed', group: 'Mixed Mode', label: () => `Turns under Mixed${state.prefs.turnsPlacement === 'mixed' ? ' · selected' : ''}`, onSelect: () => { state.prefs.turnsPlacement = 'mixed'; state.prefs.mode = 'mixed'; nav.refresh(); } });
}
function options({ kit, nav, state: st }) {
  const o = st.prefs.options, paid = isPaid();
  o.difficulty ??= 'auto';          // per athlete: 'auto' (default) or a fixed level 1-5 (Premium)
  const parts = [heading(kit, 800, 150, 'Options', 'Automatic difficulty follows your athlete score.')];
  // Difficulty: tap to step Automatic -> Level 1 -> ... -> Level 5 -> Automatic. Free athletes always
  // play Automatic; the row carries the crown and shows the Premium tip.
  const level = () => (paid && o.difficulty !== 'auto' ? o.difficulty : null);
  parts.push(kit.add({ kind: 'pill', x: 800, y: 290, w: 520, h: 84, name: 'opt-difficulty', locked: !paid,
    onSelect: (it) => { o.difficulty = o.difficulty === 'auto' ? 1 : o.difficulty >= 5 ? 'auto' : o.difficulty + 1; it.redraw(); },
    draw: (g, W, H) => {
      T(g, 'Difficulty', 34, H / 2 - 4, { size: 24, max: 180 });
      T(g, level() ? 'Fixed level' : 'Automatic', 34, H / 2 + 20, { size: 15, weight: 400, color: SOFT, max: 180 });
      const lv = level();
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(W - 240 + k * 24, H / 2, 9, 0, 7); if (lv && k < lv) { g.fillStyle = C.sun; g.fill(); } g.lineWidth = 1.3; g.strokeStyle = lv ? 'rgba(11,69,102,0.6)' : 'rgba(11,69,102,0.25)'; g.stroke(); }
      // left label x 34..214, dots x W-249..W-135, value right-aligned at W-24 within 85 px (starts >= W-109): >= 26 px gaps
      // free: the left 'Automatic' and the crown say it all (the crown sits where the value would)
      if (paid) T(g, lv ? `Level ${lv}` : 'Auto', W - 24, H / 2 + 6, { size: 17, align: 'right', max: 85 });
    } }));
  [['obstaclesOff', 'Obstacles off'], ['oneHanded', 'One-handed'], ['seated', 'Seated']].forEach(([k, label], i) =>
    parts.push(kit.add({ kind: 'pill', x: 800, y: 400 + i * 100, w: 460, h: 80, name: 'opt-' + k, onSelect: (it) => { o[k] = !o[k]; it.redraw(); },
      draw: (g, W, H) => { T(g, label, 34, H / 2 + 8, { size: 24, max: W - 160 }); toggle(g, W - 90, H / 2 - 15, o[k]); } })));
  turnsPlacementDemo(nav);
  if (st.prefs.turnsPlacement === 'options') parts.push(turnsControl(kit, 800, 700, 460, 80, 'opt-turns'));
  parts.push(kit.add({ kind: 'pill', x: 800, y: st.prefs.turnsPlacement === 'options' ? 800 : 720, w: 260, h: 64, label: 'Done', accent: true, name: 'opt-done', onSelect: () => nav.back() }));
  parts.push(backCorner(kit, nav));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// 4-5. Gameplay, pause, results (gameplay.js owns the stand-in highway and the panels)
// ---------------------------------------------------------------------------------------------
export const screens = {
  setup: { build: setup, strip: false, onboarding: true },
  'setup-webcam': { build: setupWebcam, strip: false, onboarding: firstRunOnly, back: (p) => [p.from ?? 'setup', p.fromParams ?? {}] },
  'setup-vr': { ...setupVrScreen, back: () => ['setup', {}] },
  tpose: { build: tpose, strip: false, onboarding: firstRunOnly, back: (p) => p.then ? [p.then, p.thenParams ?? {}] : state.input === 'vr' ? ['setup-vr', {}] : ['setup-webcam', { step: 'framing' }] },
  home: { build: home },
  search: { build: search, back: () => ['home', {}] },
  playlist: { build: playlist, back: (p) => [p.from ?? 'home', p.fromParams ?? {}] },
  options: { build: options, back: (p) => [p.previewRoute ?? 'playlist', { ...p }] },
  ...gameplay.screens,
  ...accountScreens,
  ...musicScreens,
  ...discoveryScreens,
  ...feedbackScreens,
  ...nextHomeScreens,
  ...nextSocialScreens,
  ...nextOptionsScreens,
  ...nextFormScreens,
  ...weeklyGoalScreens,
  ...homeV2Screens,
};
