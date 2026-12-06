// Settings, account, sign-in (device code in VR, hosted login flat), payment prompts, first sign-in
// (age, handle) and friends. Fake state only; "Mock" pills stand in for what the APIs would do.
//
// Contracts (main.js): no history. Each screen names its own Back target (`back(params, state)`);
// a setting that changes re-renders only its own part (`it.redraw()`), never the whole screen.
// Text always sits on a mat or panel and always fits its part (`T(..., { max })`).
import { C, SOFT, T, fitText, glyph, crown, hairline, sunPill, toggle, rr, wrapLines, coverRect, buildOnboarding,
  onboardingPanel, onboardingButton, onboardingGeometry, setOnboardingEnabled, palette, homeV2Chevron, keyboard,
  FONT, TEXT_MIN, BODY, H3, TARGET_MIN, TARGET_GAP } from '@aerobeat/web-ui/menu-kit';
import { state, THEMES, FRIENDS, FEED, REACTIONS, REQUESTS, isPaid, signedIn } from './data.js';
import { buildOnboardingNav } from './onboarding-nav.js';
import { heading, mockPill } from './screens.js';
import qrcode from './vendor/qrcode.js';
import { demoAction } from './demo-picker.js';
import { multiplayerScreens, multiplayerPreferences, restrictMultiplayer, resetMultiplayerRegistration } from './screens-multiplayer.js';
import { country } from './screens-country.js';
export { multiplayerState, multiplayerAgeBand, multiplayerPreferences, MULTIPLAYER_KEYS, resetMultiplayerRegistration } from './screens-multiplayer.js';

const backCorner = (kit, nav, sub = null) => kit.add({ kind: 'pill', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
const val = (v) => (typeof v === 'function' ? v() : v);
function qr(g, text, x, y, size) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = size / (n + 4);
  g.fillStyle = '#fff'; g.fillRect(x, y, size, size); g.fillStyle = C.ink;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 2) * m, y + (r + 2) * m, Math.ceil(m), Math.ceil(m));
}
/** A one-line text panel (text never floats free over the sky). */
function note(kit, x, y, w, text, { h = 56, size = 18, weight = 400, color = C.ink, name, depth = 1.8 } = {}) {
  return kit.add({ kind: 'panel', x, y, w, h, depth, name, draw: (g, W, H) => T(g, val(text), W / 2, H / 2 + size * 0.36, { size, weight, color, align: 'center', max: W - 40 }) });
}
/**
 * A settings row: label, sub, a toggle or value. `on`, `sub` and `value` may be functions of the
 * current state, so `onSelect(it)` can change the state and call `it.redraw()` (only this row redraws).
 */
function row(kit, x, y, w, { name, label, sub, value, on, locked, lockLabel, onSelect }) {
  return kit.add({ kind: 'pill', x, y, w, h: 66, depth: 1.75, name, locked: locked === 'crown', onSelect, draw: (g, W, H) => {
    const s = val(sub), v = val(value), o = val(on);
    // the right side first (toggle, lock pill or value), then the label gets whatever width is left
    let right = 30;
    if (o !== undefined) { toggle(g, W - 82, H / 2 - 15, o, { locked: Boolean(lockLabel) }); right = 100; }
    if (lockLabel) right = 104 + sunPill(g, lockLabel, W - 96, H / 2 - 13, 13, { align: 'right' }) + 12;
    else if (o === undefined && v !== undefined && v !== '') right = 30 + T(g, v, W - 30, H / 2 + 7, { size: 18, weight: 400, align: 'right', color: SOFT, max: Math.min(220, W * 0.4) }) + 16;
    T(g, label, 28, s ? H / 2 - 2 : H / 2 + 7, { size: 20, max: W - 28 - right });
    if (s) T(g, s, 28, H / 2 + 20, { size: 14, weight: 400, color: SOFT, max: W - 28 - right });
  } });
}
// Token-sized layout helpers for the centre-panel screens (VR legibility, Dec 6).
let measureG = null;
function measure() { return (measureG ??= document.createElement('canvas').getContext('2d')); }
/** The largest token size in `sizes` whose single line fits `room` (else the smallest). */
export function fitSize(text, room, { sizes = [BODY, 34, 30, TEXT_MIN], weight = 700 } = {}) {
  const g = measure();
  for (const size of sizes) { g.font = `${weight} ${size}px ${FONT}`; if (g.measureText(text).width <= room) return size; }
  return sizes[sizes.length - 1];
}
/** Word-wrapped lines measured off-screen (layout decides heights before drawing). */
export function measureLines(text, maxW, opts) { return wrapLines(measure(), text, maxW, opts); }
/** A TARGET_MIN-tall onboarding button whose label uses the largest size that fits. */
function obBtn(kit, name, x, y, w, label, onSelect, opts = {}) {
  return onboardingButton(kit, name, x, y, w, TARGET_MIN, label, onSelect, { labelSize: fitSize(label, w - (opts.icon ? 76 : 24)), ...opts });
}
/** Centre-panel frame numbers: top edge, inner width (24px padding) and a half column. */
function centre(menu) {
  const geo = onboardingGeometry(menu), inner = geo.w - 48;
  return { ...geo, top: geo.panelY - geo.panelH / 2, inner, half: (inner - TARGET_GAP) / 2 };
}
/** Legacy (non-Home v2) Back corner, clear of the 760-wide centre panel. */
const panelBackCorner = (kit, nav, sub = null) => kit.add({ kind: 'pill', corner: true, x: 220, y: 830, w: 300, h: 120, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
/** Flips a boolean in `obj` and redraws only the selected row. */
const flipRow = (obj, k) => (it) => { obj[k] = !obj[k]; it.redraw(); };

// ---------------------------------------------------------------------------------------------
// Settings: group bubbles; each group is its own page (more than 4 items per page)
// ---------------------------------------------------------------------------------------------
const GROUPS = [
  ['theme', 'Personal theme', 'crown'], ['account', 'Account', 'account'], ['comfort', 'Comfort', 'recenter'],
  ['audio', 'Audio', 'volume'], ['input', 'Input', 'calibrate'],
  ['multiplayer', 'Multiplayer', 'friends'], ['safety', 'Safety', 'account'], ['data', 'Privacy & data', 'account'],
];
function settings({ kit, nav }) {
  const parts = [heading(kit, 800, 120, 'Settings')];
  if (state.dev || state.account === 'premium') demoAction({ kit, name: 'settings-dev', label: 'Advanced controls', onSelect: () => nav.go('settings-dev') });
  const groups = GROUPS;
  groups.forEach(([id, label, icon], i) => {
    const col = i % 4, rowI = Math.floor(i / 4);
    parts.push(kit.add({ kind: 'bubble', x: 380 + col * 280, y: 330 + rowI * 270, w: 220, icon, label, name: 'settings-' + id,
      onSelect: () => nav.go(id === 'account' ? 'account' : 'settings-' + id) }));
  });
  parts.push(backCorner(kit, nav, 'Home'));
  return parts;
}
/** Theme cards: the preview fills the top; the name has its own line at the bottom; the crown and
 *  "Current" sit in the top-right corner over the image, so neither cuts the name. */
function themePicker({ kit, nav }) {
  const paid = isPaid();
  const parts = [heading(kit, 800, 110, 'Personal theme', 'Used on home and menus, and for playlists when their theme toggle is off.')];
  THEMES.forEach((t, i) => {
    const col = i % 2, r = Math.floor(i / 2), locked = !paid && !t.free, chosen = state.personalTheme === t.id;
    const img = new Image(); img.src = t.preview;
    const it = kit.add({ kind: 'panel', x: 610 + col * 380, y: 335 + r * 255, w: 340, h: 240, depth: 1.8, name: 'theme-' + t.id, locked, accent: chosen,
      onSelect: () => { state.personalTheme = t.id; nav.go('theme-swap', { id: t.id }); },
      draw: (g, W, H) => {
        const iw = W - 28, ih = iw * 9 / 16;
        coverRect(g, img.complete ? img : null, 14, 14, iw, ih, 14);
        T(g, t.name, W / 2, H - 20, { size: 21, align: 'center', max: W - 40 });
        // the kit draws the locked crown badge in the top-right corner; "Current" goes left of it
        if (chosen) sunPill(g, 'Current', W - (locked ? 58 : 24), 24, 13, { align: 'right' });
      } });
    img.onload = () => it.alive && it.redraw();
    parts.push(it);
  });
  parts.push(backCorner(kit, nav, 'Settings'));
  return parts;
}
/** The theme swap: in VR a fade to black; flat, a crossfade (the mockup has one theme, so it returns). */
function themeSwap({ kit, nav, params, menu }) {
  const t = THEMES.find((x) => x.id === params.id);
  const fade = document.getElementById('fade');
  fade.classList.add('on');
  setTimeout(() => { fade.classList.remove('on'); if (nav.current === 'theme-swap') nav.go('settings-theme', {}, { push: false }); }, 1300);
  return [kit.add({ kind: 'panel', x: 800, y: 470, w: 900, h: 120, depth: 1.5, name: 'theme-swap-note', draw: (g, W) => {
    T(g, menu.xr.active ? 'Fade to black, then the new theme' : 'Crossfade to the new theme', W / 2, 52, { size: 30, align: 'center', max: W - 40 });
    T(g, t?.name ?? '', W / 2, 92, { size: 20, weight: 400, align: 'center', max: W - 40 }); } })];
}
function comfort({ kit, nav }) {
  const c = state.comfort;
  return [heading(kit, 800, 120, 'Comfort'),
    row(kit, 800, 280, 620, { name: 'comfort-seated', label: 'Seated mode', sub: 'Notes stay within seated reach', on: () => c.seated, onSelect: flipRow(c, 'seated') }),
    row(kit, 800, 370, 620, { name: 'comfort-reduced', label: 'Reduced motion', sub: 'Still sea, shorter effects', on: () => c.reducedMotion, onSelect: flipRow(c, 'reducedMotion') }),
    row(kit, 800, 460, 620, { name: 'comfort-recenter', label: 'Recenter', sub: 'VR: face the menu again', value: 'Recenter ›', onSelect: () => {} }),
    backCorner(kit, nav, 'Settings')];
}
function audio({ kit, nav }) {
  const a = state.audio;
  const bar = (key) => (g, W, H) => { T(g, key === 'music' ? 'Music' : 'Sound effects', 28, H / 2 + 7, { size: 20, max: W - 340 });
    for (let k = 0; k < 10; k++) { rr(g, W - 300 + k * 26, H / 2 - 11, 18, 22, 5); g.fillStyle = k < a[key] ? C.lagoon : 'rgba(11,69,102,0.15)'; g.fill(); } };
  const step = (key) => (it) => { a[key] = (a[key] + 2) % 12; it.redraw(); };
  return [heading(kit, 800, 120, 'Audio'),
    kit.add({ kind: 'pill', x: 800, y: 300, w: 620, h: 70, name: 'audio-music', draw: bar('music'), onSelect: step('music') }),
    kit.add({ kind: 'pill', x: 800, y: 400, w: 620, h: 70, name: 'audio-sfx', draw: bar('sfx'), onSelect: step('sfx') }),
    backCorner(kit, nav, 'Settings')];
}
function input({ kit, nav }) {
  return [heading(kit, 800, 120, 'Input', `Playing with ${state.input === 'vr' ? 'a VR headset' : 'a webcam'}`),
    row(kit, 800, 290, 620, { name: 'input-recalibrate', label: 'Recalibrate', sub: 'Hold a T-pose again', value: 'Start ›', onSelect: () => nav.go('tpose', { then: 'settings-input' }) }),
    row(kit, 800, 380, 620, { name: 'input-setup', label: 'Camera or VR setup', sub: 'Switch input', value: 'Open ›', onSelect: () => nav.go('setup') }),
    row(kit, 800, 470, 620, { name: 'input-camera-framing', label: 'Camera framing', sub: 'Upper body only · head, shoulders and playing arms', value: 'Open ›', onSelect: () => nav.go('setup-webcam', { step: 'framing', from: 'settings-input' }) }),
    note(kit, 800, 580, 840, 'Knees are not tracked. Knee strikes become an overhead two-hand grab.', { name: 'input-camera-note', size: 18 }),
    backCorner(kit, nav, 'Settings')];
}
const devFlags = { fps: false, research: false };
function dev({ kit, nav }) {
  demoAction({ kit, name: 'dev-fps', label: `${devFlags.fps ? 'Hide' : 'Show'} frame rate`,
    onSelect: () => { devFlags.fps = !devFlags.fps; nav.refresh(); } });
  demoAction({ kit, name: 'dev-tier', label: 'Change account tier',
    onSelect: () => { state.account = { guest: 'free', free: 'premium', premium: 'guest' }[state.account]; state.chrome.rebuild(); nav.refresh(); } });
  demoAction({ kit, name: 'dev-research', label: `${devFlags.research ? 'Hide' : 'Show'} research items`,
    onSelect: () => { devFlags.research = !devFlags.research; nav.refresh(); } });
  return [heading(kit, 800, 120, 'Settings'), backCorner(kit, nav, 'Settings')];
}

// ---------------------------------------------------------------------------------------------
// Account: sign in/out, tier, handle, friend code, subscription, privacy, notifications, friends
// ---------------------------------------------------------------------------------------------
function account({ kit, nav }) {
  if (!signedIn()) {
    return [heading(kit, 800, 140, 'Account', 'You are playing as a guest.'),
      kit.add({ kind: 'pill', x: 800, y: 330, w: 420, h: 80, accent: true, icon: 'account', label: 'Sign in', name: 'account-signin', onSelect: () => nav.go('signin', { from: 'account' }) }),
      kit.add({ kind: 'panel', x: 800, y: 470, w: 640, h: 110, depth: 1.8, draw: (g, W) => {
        T(g, 'Signing in keeps your athlete score, streak and', W / 2, 46, { size: 19, weight: 400, align: 'center', max: W - 40 });
        T(g, 'progress, and lets you add friends.', W / 2, 74, { size: 19, weight: 400, align: 'center', max: W - 40 }); } }),
      backCorner(kit, nav, 'Home')];
  }
  const paid = isPaid();
  return [heading(kit, 800, 110, 'Account'),
    kit.add({ kind: 'panel', x: 800, y: 250, w: 760, h: 120, depth: 1.8, name: 'account-card', draw: (g, W) => {
      if (state.avatar) avatarArt(g, state.avatar, 70, 60);
      else { g.beginPath(); g.arc(70, 60, 38, 0, 7); g.fillStyle = C.lagoon; g.fill(); T(g, state.handle[0].toUpperCase(), 70, 74, { size: 38, align: 'center', color: '#fff', max: 60 }); }
      const sw = T(g, `Athlete score ${state.age === 'teen' ? 'from 18' : state.score}`, W - 30, 52, { size: 20, align: 'right', max: 220 });
      T(g, state.handle, 130, 52, { size: 28, max: W - 190 - sw });
      T(g, `${paid ? 'Premium' : 'Free'} · friend code K7QM-2P${state.age === 'teen' ? ' · teen account' : ''}`, 130, 84, { size: 18, weight: 400, max: W - 160 }); } }),
    row(kit, 600, 400, 360, { name: 'account-friends', label: 'Friends', sub: `${FRIENDS.length} friends · 2 requests`, value: '›', onSelect: () => nav.go('friends') }),
    row(kit, 1000, 400, 360, { name: 'account-subscription', label: 'Subscription', sub: paid ? 'Premium, renews monthly' : 'Free', value: paid ? 'Manage ›' : 'Upgrade ›', onSelect: () => nav.go(paid ? 'manage' : 'upgrade') }),
    row(kit, 600, 490, 360, { name: 'account-privacy', label: 'Privacy', sub: 'Sharing, capture, search', value: '›', onSelect: () => nav.go('privacy') }),
    row(kit, 1000, 490, 360, { name: 'account-notifications', label: 'Notifications', sub: 'Email, SMS, time zone', value: '›', onSelect: () => nav.go('notifications') }),
    row(kit, 600, 580, 360, { name: 'account-theme', label: 'Personal theme', sub: THEMES.find((t) => t.id === state.personalTheme)?.name, value: '›', locked: paid ? undefined : 'crown', onSelect: () => nav.go('settings-theme') }),
    row(kit, 1000, 580, 360, { name: 'account-signout', label: 'Sign out', value: '', onSelect: () => { state.account = 'guest'; state.chrome.rebuild(); nav.home(); } }),
    kit.add({ kind: 'panel', x: 800, y: 690, w: 760, h: 130, depth: 1.8, name: 'account-progress', onSelect: () => nav.go('friends', { sec: 'you' }), draw: (g, W) => {
      T(g, 'Your progress', 28, 32, { size: 22, max: 390 });
      T(g, `${state.streak}-day streak · ${state.weekStreak ?? 3}-week streak`, 28, 66, { size: 19, weight: 400, max: 390 });
      T(g, `${state.totalHours ?? 24} total hours · ${state.weekMinutes} min this week`, 28, 100, { size: 18, weight: 400, max: 390 });
      T(g, 'Athlete score trend', W - 28, 30, { size: 17, align: 'right', max: 270 });
      rr(g, W - 300, 44, 272, 64, 10); g.fillStyle = 'rgba(46,201,207,0.10)'; g.fill();
      if (paid) {
        g.beginPath();
        for (let i = 0; i < 26; i++) { const x = W - 290 + i * 10, y = 96 - (Math.sin(i * 0.5) * 0.3 + i / 26 * 0.6 + 0.1) * 44; i ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.strokeStyle = C.lagoon; g.lineWidth = 3; g.stroke();
      } else { crown(g, W - 270, 76, 12); T(g, 'Premium trends', W - 240, 83, { size: 18, max: 190 }); }
    } }),
    row(kit, 1000, 800, 360, { name: 'account-birthday', label: 'Birthday', value: 'Edit ›', onSelect: () => nav.go('age', { edit: true }) }),
    backCorner(kit, nav, 'Home')];
}
function privacy({ kit, nav }) {
  const p = state.privacy, teen = state.age === 'teen';
  const L = [
    ['capture', 'Share my play data', 'Movement recordings help improve tracking'], ['friends', 'Friends', 'Turn friends on or off'],
    ['shareWorkouts', 'Share workouts'], ['shareStreak', 'Share streak'], ['shareMinutes', 'Share weekly minutes'], ['shareBests', 'Share playlist bests'],
    ['shareScore', 'Share athlete score', null, teen], ['handleSearch', 'Find me by handle', null, teen], ['country', 'Count toward my country', 'Adds your workouts to your country'],
  ];
  const parts = [heading(kit, 800, 100, 'Privacy')];
  L.forEach(([k, label, sub, lock], i) => parts.push(row(kit, 560 + (i % 2) * 480, 220 + Math.floor(i / 2) * 84, 440,
    { name: 'privacy-' + k, label, sub, on: lock ? false : () => p[k], lockLabel: lock ? '18+' : null, onSelect: lock ? () => {} : flipRow(p, k) })));
  // the teen/adult mock changes which rows are locked: a layout change, so the screen re-renders
  mockPill(kit, 1300, 860, teen ? 'Adult account' : 'Teen account', () => { state.age = teen ? 'adult' : 'teen'; nav.refresh(); });
  parts.push(backCorner(kit, nav, 'Account'));
  return parts;
}
function notifications({ kit, nav, params }) {
  const n = state.notify, step = params.sms ?? null;
  const parts = [heading(kit, 800, 100, 'Notifications')];
  [['requests', 'Friend requests'], ['reactions', 'Reactions'], ['beaten', 'A friend beats your best'], ['weekly', 'Weekly summary']].forEach(([k, label], i) =>
    parts.push(row(kit, 560, 230 + i * 84, 440, { name: 'email-' + k, label, sub: 'Email', on: () => n.email[k], onSelect: flipRow(n.email, k) })));
  parts.push(row(kit, 1040, 230, 440, { name: 'notify-tz', label: 'Time zone', value: 'New York', onSelect: () => {} }));
  if (state.age === 'teen') parts.push(row(kit, 1040, 314, 440, { name: 'sms', label: 'Text messages', lockLabel: '18+', on: false, onSelect: () => {} }));
  else if (!step) parts.push(row(kit, 1040, 314, 440, { name: 'sms', label: 'Text messages', sub: n.sms ? '+1 ••• ••• 4821' : 'Off', on: n.sms,
    onSelect: () => nav.go('notifications', { sms: n.sms ? null : 'phone' }) }));
  if (step === 'phone') {
    parts.push(kit.add({ kind: 'panel', x: 1040, y: 470, w: 440, h: 250, depth: 1.75, name: 'sms-consent', draw: (g, W) => {
      T(g, 'Phone number', 26, 40, { size: 18, max: W - 52 }); rr(g, 26, 54, W - 52, 46, 12); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke();
      T(g, '+1 (555) 010-4821', 42, 85, { size: 20, weight: 400, max: W - 84 });
      rr(g, 26, 122, 22, 22, 5); g.lineWidth = 1.6; g.strokeStyle = C.ink; g.stroke();
      wrapLines(g, 'Text me AeroBeat friend alerts. Up to 3 msgs/week. Msg & data rates may apply. Reply STOP to cancel, HELP for help. Consent is not required to use AeroBeat.', W - 90, { size: 14 })
        .forEach((l, i) => T(g, l, 60, 138 + i * 19, { size: 14, weight: 400, max: W - 86 }));
    } }));
    parts.push(kit.add({ kind: 'pill', x: 1040, y: 640, w: 260, h: 56, accent: true, label: 'Send code', name: 'sms-send', onSelect: () => nav.go('notifications', { sms: 'code' }) }));
  } else if (step === 'code') {
    parts.push(kit.add({ kind: 'panel', x: 1040, y: 450, w: 440, h: 150, depth: 1.75, draw: (g, W) => {
      T(g, 'Enter the 6-digit code we texted', 26, 40, { size: 18, max: W - 52 });
      for (let k = 0; k < 6; k++) { rr(g, 26 + k * 66, 62, 54, 62, 10); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); if (k < 3) T(g, '418'[k], 53 + k * 66, 106, { size: 30, align: 'center', max: 44 }); }
    } }));
    mockPill(kit, 1040, 580, 'Code accepted', () => { n.sms = true; nav.go('notifications', {}); });
  }
  parts.push(backCorner(kit, nav, 'Account'));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Sign in: flat = hosted login page; VR = device code + QR, "Open in browser" as the second way.
// Back respects calibration; params.from/fromParams name the successful hosted-return destination.
// Hosted authentication is simulated here: only an explicit new-account return enters registration.
// ---------------------------------------------------------------------------------------------
function signin({ kit, nav, menu, params }) {
  const vr = menu.xr.active || params.vr;
  const status = params.status ?? 'waiting';
  const again = (patch) => nav.go('signin', { ...params, ...patch });
  const complete = () => nav.go('signin-done', { ...params });
  const hostedLabel = () => params.newAccount === true ? 'Continue to sign up' : 'Continue to sign in';
  demoAction({ kit, name: 'signin-account-path', label: params.newAccount === true ? 'Returning account' : 'New account',
    onSelect: () => again({ newAccount: params.newAccount !== true }) });
  const geo = centre(menu), { top, inner, half } = geo;
  const privacy = (x, y, w) => obBtn(kit, 'signin-privacy', x, y, w, 'Privacy policy', () => nav.go('privacy-policy', { from: 'signin', fromParams: params }));
  if (!vr) {
    const panel = onboardingPanel(kit, 'signin-panel', (g, W) => {
      wrapLines(g, 'AeroBeat opens its sign-in page in your browser.', W - 80, { size: TEXT_MIN, weight: 400 }).slice(0, 2)
        .forEach((line, i) => T(g, line, W / 2, 560 + i * 32, { size: TEXT_MIN, weight: 400, align: 'center', color: palette.mutedText, max: W - 80 }));
    }, { title: 'Sign in', subtitle: 'Keep your athlete score, streak and friends.' });
    const hosted = obBtn(kit, 'signin-flat', 800, top + 220, inner, hostedLabel(), complete, { primary: true, icon: 'browser' });
    hosted.label = hostedLabel();
    const code = obBtn(kit, 'signin-code', 800, top + 330, inner, 'Use a code instead', () => again({ vr: true }));
    const policy = privacy(800, top + 440, inner);
    return [panel, hosted, code, policy, panelBackCorner(kit, nav)];
  }
  const code = 'K7QM', narrow = geo.narrow;
  const bw = narrow ? 70 : 84, bh = narrow ? 90 : 104, q = narrow ? 160 : 200, boxY = 222;
  const statusY = narrow ? boxY + q + 14 : boxY + bh + 18, row1 = narrow ? 485 : 470, row2 = narrow ? 585 : 570;
  const parts = [onboardingPanel(kit, 'signin-panel', null, { title: 'Sign in' })];
  parts.push(kit.add({ kind: 'plate', noMat: true, x: 800, y: top + 325, w: geo.w, h: 650, depth: 1.75, name: 'device-code', draw: (g, W) => {
    const url = 'aerobeat-workouts.com/link';
    T(g, 'On your phone or computer, go to', 40, 112, { size: TEXT_MIN, weight: 400, color: palette.text, max: W - 80 });
    fitText(g, url, 40, 160, { size: BODY, color: palette.text, max: W - 80 });
    T(g, 'and enter this code', 40, 202, { size: TEXT_MIN, weight: 400, color: palette.text, max: W - 80 });
    for (let k = 0; k < 4; k++) {
      rr(g, 40 + k * (bw + 12), boxY, bw, bh, 16); g.fillStyle = status === 'expired' ? '#EEF2F4' : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.lagoon; g.stroke();
      T(g, code[k], 40 + k * (bw + 12) + bw / 2, boxY + bh / 2 + 22, { size: narrow ? 56 : 64, align: 'center', color: status === 'expired' ? SOFT : C.ink, max: bw - 8 });
    }
    const msg = { waiting: 'Waiting for you to approve…', expired: 'This code expired. Get a new one.', done: 'Signed in' }[status];
    if (status === 'waiting') sunPill(g, msg, 40, statusY, TEXT_MIN);
    else T(g, msg, 40, statusY + 32, { size: TEXT_MIN, color: palette.text, max: W - 80 });
    qr(g, `https://aerobeat-workouts.com/link?code=${code}`, W - 40 - q, boxY, q);
  } }));
  const left = 800 - half / 2 - TARGET_GAP / 2, right = 800 + half / 2 + TARGET_GAP / 2;
  parts.push(obBtn(kit, 'signin-open-browser', left, top + row1, half, 'Open in browser', () => nav.go('leave-vr', { why: 'sign in', from: 'signin', fromParams: { ...params } }), narrow ? {} : { icon: 'browser' }));
  parts.push(privacy(right, top + row1, half));
  if (status === 'expired') parts.push(obBtn(kit, 'signin-new-code', 800, top + row2, half, 'New code', () => again({ status: 'waiting' }), { primary: true }));
  mockPill(kit, 1180, 860, 'Approved on phone', complete);
  mockPill(kit, 1180, 800, 'Code expires', () => again({ status: 'expired' }));
  parts.push(panelBackCorner(kit, nav));
  return parts;
}
function leaveVr({ kit, nav, params, menu }) {
  return [heading(kit, 800, 300, `Leaving VR to ${params.why}`, 'The Quest Browser opens it in a new tab. Come back to this tab when you are done.'),
    kit.add({ kind: 'pill', x: 800, y: 480, w: 320, h: 66, accent: true, label: 'Continue', name: 'leave-vr-continue', onSelect: () => { if (menu.xr.active) menu.xr.exit().catch(() => {}); nav.back(); } }),
    kit.add({ kind: 'pill', x: 800, y: 570, w: 320, h: 60, label: 'Stay in VR', name: 'leave-vr-cancel', onSelect: () => nav.back() })];
}
/** Simulated hosted return: returning skips registration; sign-up explicitly starts it. */
function signinDone({ nav, params }) {
  if (!signedIn()) state.account = 'free';
  state.chrome.rebuild();
  setTimeout(() => {
    if (nav.current !== 'signin-done' || nav.params !== params) return;
    if (params.newAccount === true) {
      state.birthday = null; state.age = null; state.country = null; resetMultiplayerRegistration();
      nav.go('handle', { from: params.from, fromParams: params.fromParams });
    }
    else { const [id, p] = signinReturn(params); nav.go(id, p); }
  }, 30);
  return [];
}
const signinReturn = (params) => !state.input || !state.calibrated ? ['setup', {}] : [params.from ?? 'home', params.fromParams ?? {}];
// Birthday remains editable from Account. Gregorian day limits include century leap-year rules.
const daysInMonth = (m, y) => m === 1 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : [3, 5, 8, 10].includes(m) ? 30 : 31;
const clampDay = (p) => { p.d = Math.max(1, Math.min(p.d, daysInMonth(p.m, p.y))); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const signinBack = () => [state.input && state.calibrated ? 'home' : 'setup', {}];
const creationBack = () => { state.account = 'guest'; state.chrome.rebuild(); return signinBack(); };
// Derrick 21:01: every date is confirmed inline. Derrick 15:56: today's date reads just "Happy Birthday!".
const birthdayYears = (p) => { const t = new Date(), before = p.m > t.getMonth() || (p.m === t.getMonth() && p.d > t.getDate()); return t.getFullYear() - p.y - (before ? 1 : 0); };
const birthdayPrompt = (p) => { const t = new Date(); return p.m === t.getMonth() && p.d === t.getDate() ? 'Happy Birthday!' : `Is this date correct? ${MONTHS[p.m]} ${p.d}, ${p.y}`; };
function commitBirthday(nav, params) {
  state.birthday = { m: params.m, d: params.d, y: params.y };
  const years = birthdayYears(params);
  if (years < 13) {
    restrictMultiplayer(); state.age = 'under13'; state.account = 'guest'; state.chrome.rebuild();
    // Under-13 accounts need a parent (Dec 5): the same Country step as everyone, then Ask a parent
    // in US/CA/GB/EU markets. An Account birthday edit still stops here.
    if (params.edit) { nav.go('age', { result: 'under13' }); return; }
    const [next, nextParams] = signinReturn(params);
    nav.go('country', { ageParams: { ...params, confirm: false }, next, nextParams, firstRun: params.firstRun }); return;
  }
  state.age = years < 18 ? 'teen' : 'adult'; state.chrome.rebuild();
  multiplayerPreferences();
  if (params.edit) nav.go('account', {});
  else { const [next, nextParams] = signinReturn(params); nav.go('country', { ageParams: { ...params, confirm: false }, next, nextParams, firstRun: params.firstRun }); } // Country Back reopens the editable picker
}
/** Under-13 signup stop, inside the onboarding centre panel (no step tracker: signup ended). */
function under13Notice(ctx) {
  const { kit, nav, menu } = ctx;
  const { top, inner } = centre(menu);
  const leave = () => { const [id, p] = creationBack(); nav.go(id, p); };
  // From Country (a country without child accounts yet) or an Account birthday edit.
  const where = ctx.params.country;
  const headline = where ? `Accounts for kids under 13 aren't ready in ${where} yet.` : 'You need to be 13 or older to have an AeroBeat account.';
  const panel = onboardingPanel(kit, 'ob-panel', (g, W) => {
    const lines = wrapLines(g, headline, W - 80, { size: H3, weight: 700 });
    lines.forEach((line, i) => T(g, line, W / 2, 190 + i * 52, { size: H3, align: 'center', color: palette.text, max: W - 80 }));
    const sub = wrapLines(g, 'You can keep playing as a guest.', W - 80, { size: 30, weight: 400 });
    sub.forEach((line, i) => T(g, line, W / 2, 190 + lines.length * 52 + 30 + i * 40, { size: 30, weight: 400, align: 'center', color: palette.mutedText, max: W - 80 }));
  });
  return [panel, obBtn(kit, 'age-guest-continue', 800, top + 500, Math.min(inner, 420), 'Continue as guest', leave, { primary: true }),
    ...buildOnboardingNav(ctx, { step: null, nextLabel: null, onBack: () => nav.back() }).parts];
}
/** Signup Birthday step: pickers and the inline confirmation live in the onboarding centre panel. */
function signupBirthday(ctx) {
  const { kit, nav, params, menu } = ctx;
  const { narrow, inner, top } = centre(menu), confirming = Boolean(params.confirm);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: "When's your birthday?" })];
  // Month / Year / Day: equal 260px values with TARGET_MIN chevrons TARGET_GAP outside them.
  // Wide: ±10 years sit outside the Year chevrons on the same row. Narrow (600) has no room for
  // that, so ±10 get their own row under Year (still left/right of the Year chevrons).
  const VALUE_W = 260, CHEV = VALUE_W / 2 + TARGET_GAP + TARGET_MIN / 2;
  const ROWS = narrow ? { month: top + 120, year: top + 220, ten: top + 320, day: top + 420, card: top + 500, actions: top + 588 }
    : { month: top + 132, year: top + 232, ten: top + 232, day: top + 332, card: top + 432, actions: top + 547 };
  const TEN_W = narrow ? 150 : inner / 2 - CHEV - TARGET_MIN / 2 - TARGET_GAP - 4;
  const TEN = narrow ? inner / 2 - TEN_W / 2 : CHEV + TARGET_MIN / 2 + TARGET_GAP + TEN_W / 2;
  const value = (name, text) => kit.add({ kind: 'plate', noMat: true, name, x: 800, y: ROWS[name], w: VALUE_W, h: TARGET_MIN, depth: 1.7,
    draw: (g, W, H) => { rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill(); T(g, text(), W / 2, H / 2 + 13, { size: BODY, align: 'center', color: palette.text, max: W - 24 }); } });
  const month = value('month', () => MONTHS[params.m]), year = value('year', () => String(params.y)), day = value('day', () => String(params.d));
  const adjustDay = () => { const before = params.d; clampDay(params); if (before !== params.d) day.redraw(); };
  const setM = (d) => () => { params.m = (params.m + d + 12) % 12; month.redraw(); adjustDay(); };
  const setY = (d) => () => { params.y += d; year.redraw(); adjustDay(); };
  const setD = (d) => () => { params.d = (params.d - 1 + d + daysInMonth(params.m, params.y)) % daysInMonth(params.m, params.y) + 1; day.redraw(); };
  const chev = (name, row, dir, fn) => homeV2Chevron({ kit, menu }, name, dir === 'left' ? 800 - CHEV : 800 + CHEV, ROWS[row], dir, confirming, fn);
  const ten = (name, dir, label, fn) => {
    const size = fitSize(label, TEN_W - 16, { sizes: [BODY, 30, TEXT_MIN] });
    const it = kit.add({ kind: 'plate', noMat: true, name, x: 800 + dir * TEN, y: ROWS.ten, w: TEN_W, h: TARGET_MIN, depth: 1.69,
      draw: (g, W, H, item) => { rr(g, 0, 0, W, H, 16); g.fillStyle = palette.rowFill; g.fill();
        T(g, label, W / 2, H / 2 + size * 0.36, { size, align: 'center', color: item.disabled ? palette.disabled : palette.text, max: W - 16 }); },
      onSelect: () => { if (!it.disabled) fn(); } });
    setOnboardingEnabled(kit, it, !confirming);
    return it;
  };
  parts.push(chev('month-prev', 'month', 'left', setM(-1)), month, chev('month-next', 'month', 'right', setM(1)),
    ten('year-dec', -1, '−10', setY(-10)), chev('year-prev', 'year', 'left', setY(-1)), year,
    chev('year-next', 'year', 'right', setY(1)), ten('year-inc', 1, '+10', setY(10)),
    chev('day-prev', 'day', 'left', setD(-1)), day, chev('day-next', 'day', 'right', setD(1)));
  if (confirming) {
    const prompt = birthdayPrompt(params), room = inner - 32;
    const size = fitSize(prompt, room, { sizes: [BODY, 30, TEXT_MIN] }), weight = measureFits(prompt, room, size, 700) ? 700 : 400;
    const half = (inner - TARGET_GAP) / 2;
    parts.push(kit.add({ kind: 'plate', noMat: true, name: 'age-confirm-card', x: 800, y: ROWS.card, w: inner, h: narrow ? 52 : 64, depth: 1.7,
      draw: (g, W, H) => { rr(g, 0, 0, W, H, 16); g.fillStyle = palette.selectedFill; g.fill();
        T(g, prompt, W / 2, H / 2 + size * 0.36, { size, weight, align: 'center', color: palette.text, max: W - 24 }); } }),
      obBtn(kit, 'age-change', 800 - half / 2 - TARGET_GAP / 2, ROWS.actions, half, 'Change', () => nav.go('age', { ...params, confirm: false })),
      obBtn(kit, 'age-yes', 800 + half / 2 + TARGET_GAP / 2, ROWS.actions, half, 'Yes', () => commitBirthday(nav, params), { primary: true }));
  }
  // A date is always set, so Next is enabled except while the inline confirmation is open.
  parts.push(...buildOnboardingNav(ctx, { step: 'birthday', canNext: !confirming, onBack: () => nav.back(),
    onNext: () => nav.go('age', { ...params, confirm: true }) }).parts);
  return parts;
}
function measureFits(text, room, size, weight) { const g = measure(); g.font = `${weight} ${size}px ${FONT}`; return g.measureText(text).width <= room; }
function age(ctx) {
  const { kit, nav, params } = ctx;
  params.m ??= state.birthday?.m ?? 4; params.y ??= state.birthday?.y ?? 1994;
  params.d ??= state.birthday?.d ?? 1; clampDay(params);
  if (params.result === 'under13') return under13Notice(ctx);
  if (!params.edit) return signupBirthday(ctx);
  const parts = [];
  // Derrick 21:01: Save shows an inline "Is this date correct?" (Yes / Change) for every date.
  const commit = () => commitBirthday(nav, params);
  {
    parts.push(heading(kit, 800, 120, 'When\'s your birthday?'));
    const month = kit.add({ kind: 'panel', x: 800, y: 300, w: 260, h: 90, depth: 1.8, name: 'month', draw: (g, W, H) => T(g, MONTHS[params.m], W / 2, H / 2 + 12, { size: 34, align: 'center', max: W - 24 }) });
    const year = kit.add({ kind: 'panel', x: 800, y: 420, w: 260, h: 90, depth: 1.8, name: 'year', draw: (g, W, H) => T(g, String(params.y), W / 2, H / 2 + 12, { size: 34, align: 'center', max: W - 24 }) });
    const day = kit.add({ kind: 'panel', x: 800, y: 540, w: 260, h: 90, depth: 1.8, name: 'day', draw: (g, W, H) => T(g, String(params.d), W / 2, H / 2 + 12, { size: 34, align: 'center', max: W - 24 }) });
    const adjustDay = () => { const before = params.d; clampDay(params); if (before !== params.d) day.redraw(); };
    const setM = (d) => () => { params.m = (params.m + d + 12) % 12; month.redraw(); adjustDay(); };
    const setY = (d) => () => { params.y += d; year.redraw(); adjustDay(); };
    const setD = (d) => () => { params.d = (params.d - 1 + d + daysInMonth(params.m, params.y)) % daysInMonth(params.m, params.y) + 1; day.redraw(); };
    parts.push(kit.add({ kind: 'pill', x: 600, y: 300, w: 80, h: 80, icon: 'back', name: 'month-prev', onSelect: setM(-1) }), month,
      kit.add({ kind: 'pill', x: 1000, y: 300, w: 80, h: 80, icon: 'next', name: 'month-next', onSelect: setM(1) }),
      kit.add({ kind: 'pill', x: 440, y: 420, w: 120, h: 60, label: '-10 y', size: 18, name: 'year-dec', onSelect: setY(-10) }),
      kit.add({ kind: 'pill', x: 600, y: 420, w: 80, h: 80, icon: 'back', name: 'year-prev', onSelect: setY(-1) }), year,
      kit.add({ kind: 'pill', x: 1000, y: 420, w: 80, h: 80, icon: 'next', name: 'year-next', onSelect: setY(1) }),
      kit.add({ kind: 'pill', x: 1160, y: 420, w: 120, h: 60, label: '+10 y', size: 18, name: 'year-inc', onSelect: setY(10) }),
      kit.add({ kind: 'pill', x: 600, y: 540, w: 80, h: 80, icon: 'back', name: 'day-prev', onSelect: setD(-1) }), day,
      kit.add({ kind: 'pill', x: 1000, y: 540, w: 80, h: 80, icon: 'next', name: 'day-next', onSelect: setD(1) }),
      kit.add({ kind: 'pill', x: 800, y: 640, w: 300, h: 70, accent: true, label: 'Save', name: 'age-save', onSelect: () => nav.go('age', { ...params, confirm: true }), hidden: !!params.confirm }));
    if (params.confirm) {
      // Pickers stay visible but locked while the inline confirmation is open.
      for (const it of parts) if (/^(month|year|day)(-|$)/.test(it.key ?? '')) it.disabled = true;
      parts.push(kit.add({ kind: 'panel', x: 800, y: 640, w: 620, h: 76, depth: 1.7, name: 'age-confirm-card',
        // Same wording as signup: today's date reads just "Happy Birthday!".
        draw: (g, W, H) => T(g, birthdayPrompt(params), W / 2, H / 2 + 9, { size: 24, align: 'center', max: W - 48 }) }),
        kit.add({ kind: 'pill', x: 680, y: 720, w: 220, h: 62, label: 'Change', name: 'age-change', onSelect: () => nav.go('age', { ...params, confirm: false }) }),
        kit.add({ kind: 'pill', x: 920, y: 720, w: 220, h: 62, accent: true, label: 'Yes', name: 'age-yes', onSelect: commit }));
    }
  }
  parts.push(backCorner(kit, nav, params.edit ? 'Account' : 'Keep playing as a guest'));
  return parts;
}
// New account, step 1: handle. Suggestions in every mode. Flat/webcam: the world-space keyboard and
// Speak (dictation). VR: the Quest system keyboard and Speak. Typing redraws only the field.
// Fixed mock suggestions, not availability checks. The bad/rude substring refusal below is a
// demonstration only, not production moderation; Speak and Quest typing also use canned values.
const SUGGEST = ['tidal_fox', 'glass_kite', 'sunny_wave', 'blue_otter_7'];
const REFUSED = "That handle isn't allowed; please choose another";
// Text entry (flat): the kit's shared entry in name mode (ctx.textEntry.requestName), a hidden DOM input focused by
// tapping the drawn field, like Search and Country. VR: Keyboard (Quest system keyboard) and Speak.
let handleTyping = null;
function stopHandleTyping() { handleTyping?.(); handleTyping = null; }
function handle(ctx) {
  const { kit, nav, params, menu, textEntry } = ctx;
  const vr = menu.xr.active || params.vr;
  stopHandleTyping();
  params.name ??= '';
  const valid = () => /^[A-Za-z0-9_]{3,16}$/.test(params.name);
  const { top, inner, half } = centre(menu);
  const panel = onboardingPanel(kit, 'ob-panel', null, { title: 'Pick a handle', subtitle: 'Friends see you as name#4821. 3–16 letters, digits or _.' });
  const field = kit.add({ kind: 'plate', noMat: true, x: 800, y: top + 205, w: inner, h: TARGET_MIN + 5, depth: 1.7, name: 'handle-field', draw: (g, W, H) => {
    rr(g, 1, 1, W - 2, H - 2, 16); g.fillStyle = palette.rowFill; g.fill();
    g.strokeStyle = handleTyping ? palette.highlight : palette.mutedText; g.lineWidth = 2; g.stroke();
    const tw = T(g, '#4821', W - 24, H / 2 + 11, { size: 30, weight: 400, align: 'right', color: palette.mutedText, max: 100 });
    const nw = T(g, params.name || (vr ? 'Type, speak or pick one' : 'Tap to type, or pick one'), 24, H / 2 + 13,
      { size: params.name ? BODY : TEXT_MIN, weight: params.name ? 700 : 400, color: params.name ? palette.text : palette.mutedText, max: W - 72 - tw });
    if (handleTyping) { g.fillStyle = palette.highlight; g.fillRect(24 + (params.name ? nw : 0) + 3, H / 2 - 16, 3, 32); }
  }, onSelect: vr ? undefined : () => {
    stopHandleTyping();
    const end = () => { handleTyping = null; if (field.alive && !field.removing) field.redraw(); };
    // Kit name mode: literal '_' is kept (VR key and desktop typing); spaces still map to '_'.
    handleTyping = textEntry.requestName({ value: params.name, label: 'Handle', maxLength: 16,
      onChange: (value) => { if (field.alive && !field.removing) setName(value.replace(/\s+/g, '_')); }, onSubmit: end, onCancel: end });
    field.redraw();
  } });
  // Birthday is collected later, so do not infer a new athlete's age from the previous account.
  const statusText = () => params.err ?? (params.heard ? `Heard: “${params.heard}”` : '');
  const status = kit.add({ kind: 'plate', noMat: true, x: 800, y: top + 272, w: inner, h: 40, depth: 1.7, name: 'handle-status', draw: (g, W, H) =>
    T(g, statusText(), W / 2, H / 2 + 9, { size: TEXT_MIN, weight: params.err ? 700 : 400, align: 'center', color: params.err ? '#B3261E' : palette.text, max: W - 24 }) });
  status.hidden = !statusText();
  const third = (inner - 2 * TARGET_GAP) / 3, actionsY = top + 547;
  const saveW = vr ? third : half, saveX = 800 + inner / 2 - saveW / 2;
  const save = obBtn(kit, 'handle-save', saveX, actionsY, saveW, 'Save handle', () => {
    if (/bad|rude/i.test(params.name)) setName(params.name, { err: REFUSED });
    else { stopHandleTyping(); state.handle = params.name + '#4821'; state.chrome.rebuild(); nav.go('avatar', { from: params.from, fromParams: params.fromParams }); }
  }, { primary: true, enabled: valid() });
  function setName(name, { err = null, heard = null } = {}) {
    params.name = name.slice(0, 16); params.err = err; params.heard = heard;
    field.redraw(); status.redraw(); status.hidden = !statusText();
    setOnboardingEnabled(kit, save, valid());
  }
  const parts = [panel, field, status];
  // Suggestions: a 2×2 grid of TARGET_MIN buttons, TARGET_GAP apart.
  SUGGEST.forEach((s, i) => parts.push(obBtn(kit, 'suggest-' + i, 800 + (i % 2 ? 1 : -1) * (half + TARGET_GAP) / 2, top + 347 + Math.floor(i / 2) * (TARGET_MIN + TARGET_GAP), half, s, () => setName(s))));
  // dictation (canned): the athlete says "glass kite"; spaces become underscores
  const speak = (x, w) => obBtn(kit, 'handle-mic', x, actionsY, w, 'Speak', () => { const heard = 'glass kite'; setName(heard.trim().replace(/\s+/g, '_'), { heard }); }, { icon: 'mic' });
  const left = 800 - inner / 2;
  if (vr) parts.push(obBtn(kit, 'handle-system-keyboard', left + third / 2, actionsY, third, 'Keyboard', () => setName('tidal_fox')), speak(800, third));
  else parts.push(speak(left + half / 2, half));
  parts.push(save);
  mockPill(kit, 1250, 860, 'Handle refused', () => setName('rude_word', { err: REFUSED }));
  parts.push(...buildOnboardingNav(ctx, { step: null, nextLabel: null, onBack: () => { stopHandleTyping(); nav.back(); } }).parts);
  return parts;
}

// New account, step 2: premade placeholder art only. No photo, upload, or generated-image path.
const AVATARS = [
  ['pets', 'Pets', [['cat', 'Cat'], ['dog', 'Pup']]],
  ['icons', 'Icons', [['bolt', 'Bolt'], ['star', 'Star']]],
  ['shapes', 'Shapes', [['orb', 'Orb'], ['diamond', 'Gem']]],
  ['nature', 'Nature', [['leaf', 'Leaf'], ['flower', 'Bloom']]],
];
function avatarArt(g, id, x, y) {
  g.save(); g.translate(x, y); g.fillStyle = C.lagoon; g.strokeStyle = C.ink; g.lineWidth = 3;
  const polygon = (points) => { g.beginPath(); points.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); g.fill(); g.stroke(); };
  if (id === 'cat' || id === 'dog') {
    g.beginPath(); g.arc(0, 4, 27, 0, Math.PI * 2); g.fill(); g.stroke();
    if (id === 'cat') { polygon([[-24, -8], [-24, -33], [-5, -21]]); polygon([[24, -8], [24, -33], [5, -21]]); }
    else { g.beginPath(); g.ellipse(-29, 2, 10, 23, 0.3, 0, 7); g.ellipse(29, 2, 10, 23, -0.3, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = C.ink; for (const dx of [-10, 10]) { g.beginPath(); g.arc(dx, 0, 3, 0, 7); g.fill(); }
    g.beginPath(); g.arc(0, 13, 4, 0, 7); g.fill();
  } else if (id === 'bolt') polygon([[5, -34], [-22, 6], [-2, 6], [-8, 34], [24, -9], [3, -9]]);
  else if (id === 'star') polygon(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 15 : 34; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  else if (id === 'diamond') polygon([[0, -34], [32, 0], [0, 34], [-32, 0]]);
  else if (id === 'leaf') { g.beginPath(); g.ellipse(0, 0, 19, 34, 0.6, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-18, 29); g.lineTo(17, -26); g.stroke(); }
  else if (id === 'flower') {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.arc(Math.cos(a) * 22, Math.sin(a) * 22, 12, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = C.sun; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.stroke();
  } else { g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-10, -11, 9, 0, 7); g.fill(); }
  g.restore();
}
/** Shared placeholder avatar painter. Geometry fits radius r; unknown/unset ids use the orb. */
export function drawMockAvatar(g, cx, cy, r, avatar = state.avatar) {
  g.save(); g.translate(cx, cy); g.scale(r / 40, r / 40);
  avatarArt(g, avatar, 0, 0);
  g.restore();
}
function avatar(ctx) {
  const { kit, nav, params, menu } = ctx;
  params.avatar ??= 'cat';
  const { top, inner } = centre(menu);
  const parts = [onboardingPanel(kit, 'ob-panel', null, { title: 'Pick an avatar' })];
  const choices = new Map();
  // Four category columns, two tiles each; columns TARGET_GAP apart inside the 24px padding.
  const colW = (inner - 3 * TARGET_GAP) / 4, tileH = 150;
  AVATARS.forEach(([category, label, options], col) => {
    const x = 800 - inner / 2 + colW / 2 + col * (colW + TARGET_GAP);
    const size = fitSize(label, colW - 8, { sizes: [30, TEXT_MIN] });
    parts.push(kit.add({ kind: 'plate', noMat: true, x, y: top + 112, w: colW, h: 44, depth: 1.7, name: 'avatar-category-' + category,
      draw: (g, W, H) => T(g, label, W / 2, H / 2 + size * 0.36, { size, align: 'center', color: palette.mutedText, max: W - 4 }) }));
    options.forEach(([id, name], i) => {
      const it = kit.add({ kind: 'plate', noMat: true, x, y: top + 214 + i * (tileH + TARGET_GAP), w: colW, h: tileH, depth: 1.7, name: 'avatar-' + id, selected: params.avatar === id,
        draw: (g, W, H, item) => {
          rr(g, 0, 0, W, H, 18); g.fillStyle = item.selected ? palette.selectedFill : palette.rowFill; g.fill();
          if (item.selected) { rr(g, 1.5, 1.5, W - 3, H - 3, 17); g.strokeStyle = palette.highlight; g.lineWidth = 3; g.stroke(); }
          avatarArt(g, id, W / 2, 58);
          fitText(g, name, W / 2, H - 20, { size: 30, align: 'center', color: palette.text, max: W - 16 });
        },
        onSelect: () => { const previous = params.avatar; params.avatar = id; choices.get(previous)?.set({ selected: false, accent: false }); it.set({ selected: true, accent: true }); } });
      it.accent = params.avatar === id;
      choices.set(id, it); parts.push(it);
    });
  });
  parts.push(obBtn(kit, 'avatar-continue', 800, top + 567, Math.min(inner, 360), 'Continue', () => {
    state.avatar = params.avatar; state.chrome.rebuild(); nav.go('age', { from: params.from, fromParams: params.fromParams });
  }, { primary: true }));
  parts.push(...buildOnboardingNav(ctx, { step: null, nextLabel: null, onBack: () => nav.back() }).parts);
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Payment: Upgrade. Flat: Stripe Checkout popup. VR: Open in browser, or Send me a link (+ QR)
// ---------------------------------------------------------------------------------------------
function upgrade({ kit, nav, menu, params }) {
  const vr = menu.xr.active || params.vr;
  const parts = [heading(kit, 800, 110, 'AeroBeat Premium', 'Every playlist, your Library, For You, personal themes and trends.')];
  if (!signedIn()) {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 330, w: 420, h: 76, accent: true, icon: 'account', label: 'Sign in to upgrade', name: 'upgrade-signin', onSelect: () => nav.go('signin', { from: 'upgrade' }) }));
  } else if (!vr) {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 330, w: 460, h: 80, accent: true, icon: 'crown', label: 'Upgrade with Stripe', name: 'upgrade-checkout', onSelect: () => nav.go('upgrade-done') }));
    parts.push(note(kit, 800, 450, 720, 'Opens Stripe Checkout in a popup. Card details never touch AeroBeat.', { h: 70, size: 17 }));
    demoAction({ kit, name: 'upgrade-vr', label: 'VR upgrade screen', onSelect: () => nav.go('upgrade', { vr: true }) });
  } else if (params.link) {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 420, w: 760, h: 360, depth: 1.75, name: 'payment-link', draw: (g, W) => {
      const tw = W - 360;
      T(g, 'We sent a link to s•••@example.com', 40, 64, { size: 22, max: tw });
      T(g, 'Or open it on your phone:', 40, 110, { size: 20, weight: 400, max: tw });
      T(g, 'aerobeat-workouts.com/pay/K7QM', 40, 150, { size: 22, max: tw });
      sunPill(g, 'Waiting for payment…', 40, 190, 17);
      wrapLines(g, 'Your tier updates here as soon as you pay.', tw, { size: 18 }).slice(0, 2).forEach((l, i) => T(g, l, 40, 270 + i * 24, { size: 18, weight: 400, max: tw }));
      qr(g, 'https://aerobeat-workouts.com/pay/K7QM', W - 300, 50, 260);
    } }));
    mockPill(kit, 1180, 860, 'Paid on phone', () => nav.go('upgrade-done'));
  } else {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 300, w: 760, h: 110, depth: 1.8, draw: (g, W) => {
      T(g, "Card entry can't be shown inside VR.", W / 2, 46, { size: 22, align: 'center', max: W - 40 });
      T(g, 'Finish in the Quest Browser, or on your phone.', W / 2, 80, { size: 19, weight: 400, align: 'center', max: W - 40 }); } }));
    parts.push(kit.add({ kind: 'pill', x: 620, y: 470, w: 340, h: 76, accent: true, icon: 'browser', label: 'Open in browser', name: 'pay-open-browser',
      onSelect: () => nav.go('leave-vr', { why: 'pay with Stripe', from: 'upgrade', fromParams: { vr: true } }) }));
    parts.push(kit.add({ kind: 'pill', x: 980, y: 470, w: 340, h: 76, icon: 'phone', label: 'Send me a link', name: 'pay-send-link', onSelect: () => nav.go('upgrade', { vr: true, link: true }) }));
  }
  parts.push(backCorner(kit, nav, 'Home'));
  return parts;
}
function upgradeDone({ kit, nav }) {
  state.account = 'premium'; state.chrome.rebuild();
  return [heading(kit, 800, 280, 'Welcome to Premium', 'For You, Library, personal themes and trends are unlocked.'),
    kit.add({ kind: 'pill', x: 800, y: 460, w: 300, h: 70, accent: true, label: 'Home', name: 'upgrade-home', onSelect: () => nav.home() })];
}
function manage({ kit, nav }) {
  return [heading(kit, 800, 200, 'Manage subscription', 'Opens the Stripe customer portal (in the browser; in VR, Open in browser).'),
    kit.add({ kind: 'pill', x: 800, y: 380, w: 360, h: 70, icon: 'browser', label: 'Open portal', name: 'manage-portal',
      onSelect: () => nav.go('leave-vr', { why: 'manage your subscription', from: 'manage', fromParams: {} }) }),
    backCorner(kit, nav, 'Account')];
}

// ---------------------------------------------------------------------------------------------
// Friends: Activity (you and your friends, newest first), You (your streaks), code, add, requests,
// list, referrals. Times are only ever "today", "this week" or "earlier".
// ---------------------------------------------------------------------------------------------
const SECTIONS = [['activity', 'Activity'], ['you', 'You'], ['code', 'Your code'], ['add', 'Add friend'], ['requests', 'Requests'], ['list', 'Friend list'], ['referrals', 'Referrals']];
const WHEN_ORDER = { today: 0, 'this week': 1, earlier: 2 };
const newestFirst = (list) => [...list].sort((a, b) => (WHEN_ORDER[a.when] ?? 3) - (WHEN_ORDER[b.when] ?? 3));
/** Your own workouts for the You tab (fake). */
const YOUR_ACTIVITY = [
  { who: 'you', what: 'finished Morning Mix · 24 min', when: 'today', reactions: { '🔥': 2 }, reactedBy: ['sam#4821', 'rio_k#1093'] },
  ...FEED.filter((f) => f.who === 'you'),
  { who: 'you', what: 'finished Cloud Steps · 19 min', when: 'earlier', reactions: {}, reactedBy: [] },
];
const reactionLine = (f) => Object.entries(f.reactions).map(([e, n]) => `${e} ${n}`).join('  ');
/** One activity row on a panel: who and when on top, what and reactions below. */
function activityRow(kit, x, y, w, f, name) {
  return kit.add({ kind: 'panel', x, y, w, h: 84, depth: 1.8, name, draw: (g, W) => {
    const ww = T(g, f.when, W - 26, 32, { size: 15, weight: 400, align: 'right', color: SOFT, max: 110 });
    T(g, f.who === 'you' ? 'You' : f.who, 26, 32, { size: 20, max: W - 70 - ww });
    const react = f.who === 'you' ? [reactionLine(f), (f.reactedBy ?? []).join(', ')].filter(Boolean).join(' · ') || 'No reactions yet' : reactionLine(f);
    const whatW = T(g, f.what, 26, 62, { size: 18, weight: 400, max: react ? W * 0.55 : W - 52 });
    if (react) T(g, react, W - 26, 62, { size: 15, weight: 400, align: 'right', color: SOFT, max: W - 52 - whatW - 20 });
  } });
}
function friends({ kit, nav, params }) {
  const sec = params.sec ?? 'activity';
  if (!signedIn()) return [heading(kit, 800, 260, 'Friends', 'Sign in to add friends.'),
    kit.add({ kind: 'pill', x: 800, y: 420, w: 320, h: 70, accent: true, label: 'Sign in', name: 'friends-signin', onSelect: () => nav.go('signin', { from: 'friends' }) }), backCorner(kit, nav, 'Home')];
  const parts = [heading(kit, 800, 80, 'Friends')];
  SECTIONS.forEach(([id, label], i) => parts.push(kit.add({ kind: 'pill', x: 260, y: 170 + i * 74, w: 260, h: 58, label, size: 20, accent: id === sec, name: 'friends-' + id,
    onSelect: () => nav.go('friends', { sec: id }) })));
  const X = 960, W = 900;
  const panel = (h, draw, name = 'friends-panel', y = 150) => kit.add({ kind: 'panel', x: X, y: y + h / 2, w: W, h, depth: 1.8, name, draw });
  if (sec === 'activity') {
    parts.push(panel(56, (g, Wd, H) => T(g, `You and your friends moved ${state.weekMinutes + FRIENDS.reduce((a, f) => a + f.minutes, 0)} minutes this week`, Wd / 2, H / 2 + 7, { size: 19, align: 'center', max: Wd - 40 }), 'activity-summary', 140));
    newestFirst(FEED).forEach((f, i) => {
      const y = 250 + i * 98;
      parts.push(activityRow(kit, X - 130, y, 640, f, 'activity-' + i));
      if (f.who !== 'you') REACTIONS.forEach((e, k) => parts.push(kit.add({ kind: 'bubble', x: X + 230 + k * 52, y, w: 48, depth: 1.75, name: `react-${i}-${k}`, label: e, onSelect: () => {} })));
    });
  } else if (sec === 'you') {
    const days = [1, 1, 0, 1, 1, 1, 1];          // the last 7 days, today last
    parts.push(panel(230, (g, Wd) => {
      T(g, `${state.streak}-day streak`, 36, 58, { size: 34, max: Wd / 2 - 50 });
      T(g, `${state.weekStreak ?? 3}-week streak`, Wd / 2, 58, { size: 34, max: Wd / 2 - 36 });
      T(g, `${state.weekMinutes} minutes this week`, 36, 100, { size: 20, weight: 400, max: Wd - 72 });
      hairline(g, 32, 122, Wd - 64);
      T(g, 'Last 7 days', 36, 158, { size: 16, weight: 400, color: SOFT, max: 140 });
      days.forEach((on, k) => {
        const cx = 220 + k * 64;
        g.beginPath(); g.arc(cx, 152, 18, 0, 7); g.fillStyle = on ? C.sun : 'rgba(11,69,102,0.10)'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(11,69,102,0.5)'; g.stroke();
        if (on) glyph(g, 'check', cx, 152, 9);
      });
      T(g, 'today', 220 + 6 * 64, 200, { size: 14, weight: 400, align: 'center', color: SOFT, max: 60 });
    }, 'you-streaks', 140));
    YOUR_ACTIVITY.forEach((f, i) => parts.push(activityRow(kit, X, 430 + i * 98, W, f, 'you-activity-' + i)));
  } else if (sec === 'code') {
    parts.push(panel(240, (g) => { T(g, 'Your friend code', 36, 56, { size: 22, weight: 400, max: W - 300 }); T(g, 'K7QM-2P', 36, 130, { size: 70, max: W - 300 });
      T(g, 'Share it, or let a friend scan the QR.', 36, 190, { size: 18, weight: 400, color: SOFT, max: W - 300 }); qr(g, 'https://aerobeat-workouts.com/f/K7QM2P', W - 220, 20, 200); }));
    parts.push(kit.add({ kind: 'pill', x: X - 150, y: 470, w: 260, h: 64, accent: true, icon: 'link', label: 'Invite', name: 'friends-invite', onSelect: () => nav.go('invite') }));
    parts.push(kit.add({ kind: 'pill', x: X + 150, y: 470, w: 260, h: 64, label: 'New code', name: 'friends-new-code', onSelect: () => {} }));
  } else if (sec === 'add') {
    params.code ??= '';
    const codePanel = panel(140, (g) => { T(g, 'Enter a friend code', 36, 50, { size: 20, weight: 400, max: W - 72 });
      for (let k = 0; k < 6; k++) { const bx = 36 + k * 70 + (k > 3 ? 20 : 0); rr(g, bx, 66, 60, 60, 10); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke();
        if (params.code[k]) T(g, params.code[k], bx + 30, 110, { size: 32, align: 'center', max: 50 }); }
      T(g, '-', 36 + 4 * 70 + 4, 106, { size: 30, max: 16 }); }, 'friend-code-field');
    parts.push(codePanel);
    // the VR keypad: 31 characters (no 0/O, 1/I/L), six keys at a time, pages
    const SET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', page = params.kp ?? 0, keys = SET.slice(page * 6, page * 6 + 6);
    let send = null;
    const typed = () => { codePanel.redraw(); send.set({ accent: params.code.length === 6, disabled: params.code.length < 6 }); };
    [...keys].forEach((ch, i) => parts.push(kit.add({ kind: 'bubble', x: X - 300 + i * 120, y: 400, w: 100, label: ch, name: 'kp-' + ch,
      onSelect: () => { if (params.code.length < 6) { params.code += ch; typed(); } } })));
    parts.push(kit.add({ kind: 'pill', x: X - 220, y: 500, w: 200, h: 56, label: `Keys ${page + 1}/6 ›`, size: 18, name: 'kp-page', onSelect: () => nav.go('friends', { sec, code: params.code, kp: (page + 1) % 6 }) }));
    parts.push(kit.add({ kind: 'pill', x: X, y: 500, w: 140, h: 56, label: '⌫', size: 22, name: 'kp-back', onSelect: () => { params.code = params.code.slice(0, -1); typed(); } }));
    send = kit.add({ kind: 'pill', x: X + 220, y: 500, w: 220, h: 56, accent: params.code.length === 6, disabled: params.code.length < 6, label: 'Send request', size: 18, name: 'kp-send', onSelect: () => {} });
    parts.push(send);
    if (state.age === 'adult') parts.push(kit.add({ kind: 'pill', x: X, y: 600, w: 420, h: 60, icon: 'search', label: 'Find by handle', size: 20, name: 'friends-find-handle', onSelect: () => {} }));
  } else if (sec === 'requests') {
    REQUESTS.forEach((r, i) => {
      parts.push(kit.add({ kind: 'panel', x: X - 140, y: 210 + i * 100, w: 600, h: 80, depth: 1.8, draw: (g, Wd, H) => T(g, `${r.handle} wants to be friends`, 30, H / 2 + 8, { size: 21, max: Wd - 60 }) }));
      parts.push(kit.add({ kind: 'pill', x: X + 260, y: 210 + i * 100, w: 150, h: 56, accent: true, label: 'Accept', size: 18, name: 'req-accept-' + i, onSelect: () => {} }));
      parts.push(kit.add({ kind: 'pill', x: X + 400, y: 210 + i * 100, w: 120, h: 56, label: 'Decline', size: 16, name: 'req-decline-' + i, onSelect: () => {} }));
    });
  } else if (sec === 'list') {
    const toList = () => nav.go('friends', { sec: 'list' });
    FRIENDS.forEach((f, i) => {
      parts.push(kit.add({ kind: 'panel', x: X - 200, y: 200 + i * 92, w: 480, h: 74, depth: 1.8, draw: (g, Wd, H) => {
        const lw = T(g, `played ${f.last}`, Wd - 26, H / 2 + 6, { size: 15, weight: 400, align: 'right', color: SOFT, max: 160 });
        T(g, f.handle, 26, H / 2 + 7, { size: 21, max: Wd - 72 - lw }); } }));
      [['Remove', 120], ['Block', 240], ['Report', 360]].forEach(([l, dx]) => parts.push(kit.add({ kind: 'pill', x: X + 60 + dx, y: 200 + i * 92, w: 110, h: 50, label: l, size: 16, name: `friend-${l.toLowerCase()}-${i}`,
        onSelect: () => l === 'Report' ? nav.go('safety-report', { handle: f.handle })
          : l === 'Block' ? nav.go('safety-confirm', { handle: f.handle, action: 'block' })
          : nav.go('confirm', { title: `${l} ${f.handle}?`, body: 'You stop seeing each other’s workouts.', yes: l,
            onYes: toList, onNo: toList, backTo: ['friends', { sec: 'list' }] }) })));
    });
  } else if (sec === 'referrals') {
    parts.push(panel(240, (g) => { crown(g, 60, 70, 26); T(g, 'You have a free month waiting', 100, 82, { size: 30, max: W - 136 });
      wrapLines(g, 'pax#3307 joined with your code. Invite more: each friend who joins gets 30 days of Premium.', W - 72, { size: 18 }).slice(0, 3)
        .forEach((l, i) => T(g, l, 36, 140 + i * 26, { size: 18, weight: 400, max: W - 72 })); }));
  }
  parts.push(backCorner(kit, nav, 'Account'));
  return parts;
}
function report({ kit, nav, params }) {
  const done = () => nav.go('friends', { sec: 'list' });
  return [heading(kit, 800, 150, `Report ${params.handle}`, 'Why are you reporting them?'),
    ...['Offensive handle', 'Harassment', 'Cheating'].map((r, i) => kit.add({ kind: 'pill', x: 800, y: 300 + i * 90, w: 420, h: 66, label: r, name: 'report-' + i, onSelect: done })),
    backCorner(kit, nav, 'Friends')];
}
function invite({ kit, nav }) {
  return [heading(kit, 800, 110, 'Invite a friend'),
    kit.add({ kind: 'panel', x: 800, y: 400, w: 820, h: 380, depth: 1.7, name: 'invite-card', draw: (g, W) => {
      const tw = W - 380;
      T(g, 'Your code', 40, 70, { size: 22, weight: 400, max: tw }); T(g, 'K7QM-2P', 40, 160, { size: 76, max: tw });
      T(g, 'aerobeat-workouts.com/f/K7QM2P', 40, 220, { size: 20, max: tw });
      T(g, 'They get 30 days of Premium;', 40, 280, { size: 18, weight: 400, max: tw }); T(g, 'you get a free month when they join.', 40, 306, { size: 18, weight: 400, max: tw });
      qr(g, 'https://aerobeat-workouts.com/f/K7QM2P', W - 320, 50, 280); } }),
    backCorner(kit, nav, 'Friends')];
}

const to = (id, params = {}) => () => [id, params];
export const accountScreens = {
  ...multiplayerScreens,
  settings: { build: settings, back: to('home') },
  'settings-theme': { build: themePicker, back: to('settings') },
  'theme-swap': { build: themeSwap, strip: false, transient: true, back: to('settings-theme') },
  'settings-comfort': { build: comfort, back: to('settings') },
  'settings-audio': { build: audio, back: to('settings') },
  'settings-input': { build: input, back: to('settings') },
  'settings-dev': { build: dev, back: to('settings') },
  account: { build: account, back: to('home') },
  privacy: { build: privacy, back: to('account') },
  notifications: { build: notifications, back: to('account') },
  signin: { build: signin, back: signinBack },
  'signin-done': { build: signinDone, transient: true, strip: false, back: (p) => p.newAccount === true ? creationBack() : signinBack() },
  'leave-vr': { build: leaveVr, strip: false, back: (p) => [p.from ?? 'home', p.fromParams ?? {}] },
  // Signup Birthday/Country use the onboarding shell; the Account birthday edit keeps the shared bars.
  // First-run Birthday (params.firstRun, from calibration) stays a guest; its Back returns to calibration.
  age: { build: age, strip: false, onboarding: (p) => !p.edit, back: (p) => p.edit ? ['account', {}] : p.countryParams ? ['country', p.countryParams] : p.firstRun && !p.result ? ['tpose', {}] : creationBack() },
  // Signup only: Birthday → Country → Multiplayer Options.
  country: { build: country, strip: false, onboarding: true, back: (p) => ['age', p.ageParams || {}], onXr: ({ nav }) => { nav.params.typing = false; nav.refresh(); } },
  // Signup Handle/Avatar use the onboarding shell (centre panel + Back bar, no step tracker).
  handle: { build: handle, strip: false, onboarding: true, back: creationBack, onXr: ({ nav }) => nav.refresh() },
  avatar: { build: avatar, strip: false, onboarding: true, back: creationBack },
  upgrade: { build: upgrade, back: to('home') },
  'upgrade-done': { build: upgradeDone, back: to('home') },
  manage: { build: manage, back: to('account') },
  friends: { build: friends, back: to('account') },
  report: { build: report, back: to('friends', { sec: 'list' }) },
  invite: { build: invite, back: to('friends', { sec: 'code' }) },
};
