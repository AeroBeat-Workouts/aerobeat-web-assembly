// Settings, account, sign-in (device code in VR, hosted login flat), payment prompts, first sign-in
// (age, handle) and friends. Fake state only; "Mock" pills stand in for what the APIs would do.
import { C, SOFT, T, glyph, crown, crownBadge, hairline, sunPill, toggle, rr, wrapLines, coverRect } from './kit.js';
import { state, THEMES, FRIENDS, FEED, REACTIONS, REQUESTS, isPaid, signedIn } from './data.js';
import qrcode from './vendor/qrcode.js';

// helpers shared with screens.js (kept local to avoid an import cycle)
function heading(kit, x, y, text, sub, w = 760) {
  return kit.add({ kind: 'plate', x, y, w, h: sub ? 96 : 64, depth: 1.9, noMat: true, draw: (g, W) => {
    g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 10;
    T(g, text, W / 2, 44, { size: 40, align: 'center', max: W }); if (sub) T(g, sub, W / 2, 82, { size: 22, weight: 400, align: 'center', max: W });
    g.restore(); } });
}
function mockPill(kit, x, y, label, onSelect, w = 240) {
  return kit.add({ kind: 'pill', x, y, w, h: 46, depth: 1.9, name: 'mock-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), noMat: true, onSelect,
    draw: (g, W, H) => { rr(g, 2, 2, W - 4, H - 4, H / 2); g.fillStyle = '#E4ECF1'; g.fill(); g.setLineDash([5, 4]); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); g.setLineDash([]);
      T(g, 'Mock · ' + label, W / 2, H / 2 + 6, { size: 16, align: 'center', color: SOFT, max: W - 20 }); } });
}
const backDome = (kit, nav, sub = null) => kit.add({ kind: 'dome', x: 300, y: 830, w: 320, h: 160, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });
function qr(g, text, x, y, size) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = size / (n + 4);
  g.fillStyle = '#fff'; g.fillRect(x, y, size, size); g.fillStyle = C.ink;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + 2) * m, y + (r + 2) * m, Math.ceil(m), Math.ceil(m));
}
/** A settings row: label, sub, a toggle or value; selecting flips it. */
function row(kit, x, y, w, { name, label, sub, value, on, locked, lockLabel, onSelect }) {
  return kit.add({ kind: 'pill', x, y, w, h: 66, depth: 1.75, name, locked: locked === 'crown', onSelect, draw: (g, W, H) => {
    T(g, label, 28, sub ? H / 2 - 2 : H / 2 + 7, { size: 20, max: W - 160 });
    if (sub) T(g, sub, 28, H / 2 + 20, { size: 14, weight: 400, color: SOFT, max: W - 160 });
    if (lockLabel) sunPill(g, lockLabel, W - 96, H / 2 - 13, 13, { align: 'right' });
    if (on !== undefined) toggle(g, W - 82, H / 2 - 15, on, { locked: Boolean(lockLabel) });
    else if (value !== undefined) T(g, value, W - 30, H / 2 + 7, { size: 18, weight: 400, align: 'right', color: SOFT, max: 220 });
  } });
}

// ---------------------------------------------------------------------------------------------
// Settings: group bubbles; each group is its own page (more than 4 items per page)
// ---------------------------------------------------------------------------------------------
const GROUPS = [
  ['theme', 'Personal theme', 'crown'], ['account', 'Account', 'account'], ['comfort', 'Comfort', 'recenter'],
  ['audio', 'Audio', 'volume'], ['input', 'Input', 'calibrate'],
];
function settings({ kit, nav }) {
  const parts = [heading(kit, 800, 120, 'Settings')];
  const groups = state.dev || state.account === 'premium' ? [...GROUPS, ['dev', 'Dev mode', 'settings']] : GROUPS;
  groups.forEach(([id, label, icon], i) => {
    const col = i % 3, rowI = Math.floor(i / 3);
    parts.push(kit.add({ kind: 'bubble', x: 520 + col * 280, y: 330 + rowI * 270, w: 220, icon, label, name: 'settings-' + id,
      onSelect: () => nav.go(id === 'account' ? 'account' : 'settings-' + id) }));
  });
  parts.push(backDome(kit, nav, 'Home'));
  return parts;
}
function themePicker({ kit, nav }) {
  const paid = isPaid();
  const parts = [heading(kit, 800, 110, 'Personal theme', 'Used on home and menus, and for playlists when their theme toggle is off.', 1000)];
  THEMES.forEach((t, i) => {
    const col = i % 2, r = Math.floor(i / 2), locked = !paid && !t.free, chosen = state.personalTheme === t.id;
    const img = new Image(); img.src = t.preview;
    const it = kit.add({ kind: 'pill', x: 610 + col * 380, y: 330 + r * 250, w: 340, h: 220, depth: 1.8, name: 'theme-' + t.id, locked, accent: chosen,
      onSelect: () => { state.personalTheme = t.id; nav.go('theme-swap', { id: t.id }); },
      draw: (g, W) => {
        coverRect(g, img.complete ? img : null, 14, 14, W - 28, (W - 28) * 9 / 16, 14);
        T(g, t.name, 18, 206, { size: 20, max: W - 120 });
        if (chosen) sunPill(g, 'Current', W - 18, 186, 13, { align: 'right' });
        if (locked) crownBadge(g, W - 34, 34, 18);
      } });
    img.onload = () => it.alive && it.redraw();
    parts.push(it);
  });
  parts.push(backDome(kit, nav, 'Settings'));
  return parts;
}
/** The theme swap: in VR a fade to black; flat, a crossfade (the mockup has one theme, so it returns). */
function themeSwap({ kit, nav, params, menu }) {
  const t = THEMES.find((x) => x.id === params.id);
  const fade = document.getElementById('fade');
  fade.classList.add('on');
  setTimeout(() => { fade.classList.remove('on'); nav.back(); }, 1300);
  return [kit.add({ kind: 'plate', x: 800, y: 470, w: 900, h: 120, depth: 1.5, noMat: true, draw: (g, W) => {
    T(g, menu.xr.active ? 'Fade to black, then the new theme' : 'Crossfade to the new theme', W / 2, 50, { size: 30, align: 'center', color: '#fff' });
    T(g, `${t?.name ?? ''} (only Frutiger Aqua is built in this mockup)`, W / 2, 92, { size: 20, weight: 400, align: 'center', color: '#fff' }); } })];
}
function comfort({ kit, nav }) {
  const c = state.comfort;
  return [heading(kit, 800, 120, 'Comfort'),
    row(kit, 800, 280, 620, { name: 'comfort-seated', label: 'Seated mode', sub: 'Notes stay within seated reach', on: c.seated, onSelect: () => { c.seated = !c.seated; nav.refresh(); } }),
    row(kit, 800, 370, 620, { name: 'comfort-reduced', label: 'Reduced motion', sub: 'Still sea, shorter effects', on: c.reducedMotion, onSelect: () => { c.reducedMotion = !c.reducedMotion; nav.refresh(); } }),
    row(kit, 800, 460, 620, { name: 'comfort-recenter', label: 'Recenter', sub: 'VR: face the menu again', value: 'Recenter ›', onSelect: () => {} }),
    backDome(kit, nav, 'Settings')];
}
function audio({ kit, nav }) {
  const a = state.audio;
  const bar = (key) => (g, W, H) => { T(g, key === 'music' ? 'Music' : 'Sound effects', 28, H / 2 + 7, { size: 20 });
    for (let k = 0; k < 10; k++) { rr(g, W - 300 + k * 26, H / 2 - 11, 18, 22, 5); g.fillStyle = k < a[key] ? C.lagoon : 'rgba(11,69,102,0.15)'; g.fill(); } };
  return [heading(kit, 800, 120, 'Audio'),
    kit.add({ kind: 'pill', x: 800, y: 300, w: 620, h: 70, name: 'audio-music', draw: bar('music'), onSelect: () => { a.music = (a.music + 2) % 12; nav.refresh(); } }),
    kit.add({ kind: 'pill', x: 800, y: 400, w: 620, h: 70, name: 'audio-sfx', draw: bar('sfx'), onSelect: () => { a.sfx = (a.sfx + 2) % 12; nav.refresh(); } }),
    backDome(kit, nav, 'Settings')];
}
function input({ kit, nav }) {
  return [heading(kit, 800, 120, 'Input', `Playing with ${state.input === 'vr' ? 'a VR headset' : 'a webcam'}`),
    row(kit, 800, 290, 620, { name: 'input-recalibrate', label: 'Recalibrate', sub: 'Hold a T-pose again', value: 'Start ›', onSelect: () => nav.go('tpose', { then: 'back' }) }),
    row(kit, 800, 380, 620, { name: 'input-setup', label: 'Camera or VR setup', sub: 'Switch input or reframe the camera', value: 'Open ›', onSelect: () => nav.go('setup') }),
    backDome(kit, nav, 'Settings')];
}
function dev({ kit, nav }) {
  return [heading(kit, 800, 120, 'Dev mode', 'Admin and dev accounts only'),
    row(kit, 800, 280, 620, { name: 'dev-fps', label: 'Show frame rate', on: false, onSelect: () => {} }),
    row(kit, 800, 370, 620, { name: 'dev-tier', label: 'Pretend tier', value: state.account, onSelect: () => { state.account = { guest: 'free', free: 'premium', premium: 'guest' }[state.account]; state.chrome.rebuild(); nav.refresh(); } }),
    row(kit, 800, 460, 620, { name: 'dev-research', label: 'Research items in Library', on: false, onSelect: () => {} }),
    backDome(kit, nav, 'Settings')];
}

// ---------------------------------------------------------------------------------------------
// Account: sign in/out, tier, handle, friend code, subscription, privacy, notifications, friends
// ---------------------------------------------------------------------------------------------
function account({ kit, nav }) {
  if (!signedIn()) {
    return [heading(kit, 800, 140, 'Account', 'You are playing as a guest.'),
      kit.add({ kind: 'pill', x: 800, y: 330, w: 420, h: 80, accent: true, icon: 'account', label: 'Sign in', name: 'account-signin', onSelect: () => nav.go('signin') }),
      kit.add({ kind: 'panel', x: 800, y: 470, w: 640, h: 110, depth: 1.8, draw: (g, W) => {
        T(g, 'Signing in keeps your athlete score, streak and', W / 2, 46, { size: 19, weight: 400, align: 'center' }); T(g, 'progress, and lets you add friends.', W / 2, 74, { size: 19, weight: 400, align: 'center' }); } }),
      backDome(kit, nav)];
  }
  const paid = isPaid();
  return [heading(kit, 800, 110, 'Account'),
    kit.add({ kind: 'panel', x: 800, y: 250, w: 760, h: 120, depth: 1.8, name: 'account-card', draw: (g, W) => {
      g.beginPath(); g.arc(70, 60, 38, 0, 7); g.fillStyle = C.lagoon; g.fill(); T(g, state.handle[0].toUpperCase(), 70, 74, { size: 38, align: 'center', color: '#fff' });
      T(g, state.handle, 130, 52, { size: 28 }); T(g, `${paid ? 'Premium' : 'Free'} · friend code K7QM-2P${state.age === 'teen' ? ' · teen account' : ''}`, 130, 84, { size: 18, weight: 400 });
      T(g, `Athlete score ${state.age === 'teen' ? 'from 18' : state.score}`, W - 30, 52, { size: 20, align: 'right' }); } }),
    row(kit, 600, 400, 360, { name: 'account-friends', label: 'Friends', sub: `${FRIENDS.length} friends · 2 requests`, value: '›', onSelect: () => nav.go('friends') }),
    row(kit, 1000, 400, 360, { name: 'account-subscription', label: 'Subscription', sub: paid ? 'Premium, renews monthly' : 'Free', value: paid ? 'Manage ›' : 'Upgrade ›', onSelect: () => nav.go(paid ? 'manage' : 'upgrade') }),
    row(kit, 600, 490, 360, { name: 'account-privacy', label: 'Privacy', sub: 'Sharing, capture, search', value: '›', onSelect: () => nav.go('privacy') }),
    row(kit, 1000, 490, 360, { name: 'account-notifications', label: 'Notifications', sub: 'Email, SMS, time zone', value: '›', onSelect: () => nav.go('notifications') }),
    row(kit, 600, 580, 360, { name: 'account-theme', label: 'Personal theme', sub: THEMES.find((t) => t.id === state.personalTheme)?.name, value: '›', locked: paid ? undefined : 'crown', onSelect: () => nav.go('settings-theme') }),
    row(kit, 1000, 580, 360, { name: 'account-signout', label: 'Sign out', value: '', onSelect: () => { state.account = 'guest'; state.chrome.rebuild(); nav.home(); } }),
    backDome(kit, nav)];
}
function privacy({ kit, nav }) {
  const p = state.privacy, teen = state.age === 'teen';
  const flip = (k) => () => { p[k] = !p[k]; nav.refresh(); };
  const L = [
    ['capture', 'Share my play data', 'Movement recordings help improve tracking'], ['friends', 'Friends', 'Turn friends on or off'],
    ['shareWorkouts', 'Share workouts'], ['shareStreak', 'Share streak'], ['shareMinutes', 'Share weekly minutes'], ['shareBests', 'Share playlist bests'],
    ['shareScore', 'Share athlete score', null, teen], ['handleSearch', 'Find me by handle', null, teen], ['country', 'Count my workouts toward my country'],
  ];
  const parts = [heading(kit, 800, 100, 'Privacy')];
  L.forEach(([k, label, sub, lock], i) => parts.push(row(kit, 560 + (i % 2) * 480, 220 + Math.floor(i / 2) * 84, 440,
    { name: 'privacy-' + k, label, sub, on: lock ? false : p[k], lockLabel: lock ? '18+' : null, onSelect: lock ? () => {} : flip(k) })));
  parts.push(mockPill(kit, 1300, 860, teen ? 'adult account' : 'teen account', () => { state.age = teen ? 'adult' : 'teen'; nav.refresh(); }));
  parts.push(backDome(kit, nav, 'Account'));
  return parts;
}
function notifications({ kit, nav, params }) {
  const n = state.notify, step = params.sms ?? null;
  const parts = [heading(kit, 800, 100, 'Notifications')];
  [['requests', 'Friend requests'], ['reactions', 'Reactions'], ['beaten', 'A friend beats your best'], ['weekly', 'Weekly summary']].forEach(([k, label], i) =>
    parts.push(row(kit, 560, 230 + i * 84, 440, { name: 'email-' + k, label, sub: 'Email', on: n.email[k], onSelect: () => { n.email[k] = !n.email[k]; nav.refresh(); } })));
  parts.push(row(kit, 1040, 230, 440, { name: 'notify-tz', label: 'Time zone', value: 'New York', onSelect: () => {} }));
  if (state.age === 'teen') parts.push(row(kit, 1040, 314, 440, { name: 'sms', label: 'Text messages', lockLabel: '18+', on: false, onSelect: () => {} }));
  else if (!step) parts.push(row(kit, 1040, 314, 440, { name: 'sms', label: 'Text messages', sub: n.sms ? '+1 ••• ••• 4821' : 'Off', on: n.sms, onSelect: () => nav.go('notifications', { sms: n.sms ? null : 'phone' }, { push: false }) }));
  if (step === 'phone') {
    parts.push(kit.add({ kind: 'panel', x: 1040, y: 470, w: 440, h: 250, depth: 1.75, name: 'sms-consent', draw: (g, W) => {
      T(g, 'Phone number', 26, 40, { size: 18 }); rr(g, 26, 54, W - 52, 46, 12); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); T(g, '+1 (555) 010-4821', 42, 85, { size: 20, weight: 400 });
      rr(g, 26, 122, 22, 22, 5); g.lineWidth = 1.6; g.strokeStyle = C.ink; g.stroke();
      wrapLines(g, 'I agree to receive AeroBeat texts about my friends and workouts. Up to 4 a week. Reply STOP to stop. Message and data rates may apply.', W - 90, { size: 14 })
        .forEach((l, i) => T(g, l, 60, 138 + i * 19, { size: 14, weight: 400 }));
    } }));
    parts.push(kit.add({ kind: 'pill', x: 1040, y: 640, w: 260, h: 56, accent: true, label: 'Send code', name: 'sms-send', onSelect: () => nav.go('notifications', { sms: 'code' }, { push: false }) }));
  } else if (step === 'code') {
    parts.push(kit.add({ kind: 'panel', x: 1040, y: 450, w: 440, h: 150, depth: 1.75, draw: (g, W) => {
      T(g, 'Enter the 6-digit code we texted', 26, 40, { size: 18 });
      for (let k = 0; k < 6; k++) { rr(g, 26 + k * 66, 62, 54, 62, 10); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); if (k < 3) T(g, '418'[k], 53 + k * 66, 106, { size: 30, align: 'center' }); }
    } }));
    parts.push(mockPill(kit, 1040, 580, 'code accepted', () => { n.sms = true; nav.go('notifications', {}, { push: false }); }));
  }
  parts.push(backDome(kit, nav, 'Account'));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Sign in: flat = hosted login page; VR = device code + QR, "Open in browser" as the second way
// ---------------------------------------------------------------------------------------------
function signin({ kit, nav, menu, params }) {
  const vr = menu.xr.active || params.vr;
  const status = params.status ?? 'waiting';
  if (!vr) {
    return [heading(kit, 800, 150, 'Sign in', 'Opens the AeroBeat login page in a popup.'),
      kit.add({ kind: 'pill', x: 800, y: 330, w: 420, h: 80, accent: true, icon: 'browser', label: 'Continue to sign in', name: 'signin-flat', onSelect: () => nav.go('signin-done') }),
      kit.add({ kind: 'pill', x: 800, y: 440, w: 420, h: 64, label: 'Use a code instead', name: 'signin-code', onSelect: () => nav.go('signin', { vr: true }, { push: false }) }),
      backDome(kit, nav)];
  }
  const code = 'K7QM';
  const parts = [heading(kit, 800, 110, 'Sign in', null)];
  parts.push(kit.add({ kind: 'panel', x: 800, y: 400, w: 820, h: 400, depth: 1.75, name: 'device-code', draw: (g, W) => {
    T(g, 'On your phone or computer, go to', 40, 64, { size: 22, weight: 400 });
    T(g, 'aerobeat-workouts.com/link', 40, 104, { size: 30 });
    T(g, 'and enter', 40, 150, { size: 22, weight: 400 });
    for (let k = 0; k < 4; k++) { rr(g, 40 + k * 96, 172, 84, 104, 16); g.fillStyle = status === 'expired' ? '#EEF2F4' : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.lagoon; g.stroke();
      T(g, code[k], 82 + k * 96, 248, { size: 64, align: 'center', color: status === 'expired' ? SOFT : C.ink }); }
    const msg = { waiting: 'Waiting for you to approve…', expired: 'This code expired. Get a new one.', done: 'Signed in' }[status];
    if (status === 'waiting') sunPill(g, msg, 40, 312, 17); else T(g, msg, 40, 336, { size: 20 });
    qr(g, `https://aerobeat-workouts.com/link?code=${code}`, W - 300, 60, 260);
    T(g, 'Or scan with your phone', W - 170, 350, { size: 16, weight: 400, align: 'center', color: SOFT });
  } }));
  parts.push(kit.add({ kind: 'pill', x: 640, y: 680, w: 360, h: 66, icon: 'browser', label: 'Open in browser', name: 'signin-open-browser', onSelect: () => nav.go('leave-vr', { why: 'sign in' }) }));
  if (status === 'expired') parts.push(kit.add({ kind: 'pill', x: 1000, y: 680, w: 280, h: 66, accent: true, label: 'New code', name: 'signin-new-code', onSelect: () => nav.go('signin', { vr: true }, { push: false }) }));
  parts.push(mockPill(kit, 1180, 860, 'approved on phone', () => nav.go('signin-done', {}, { push: false })));
  parts.push(mockPill(kit, 1180, 800, 'code expires', () => nav.go('signin', { vr: true, status: 'expired' }, { push: false })));
  parts.push(backDome(kit, nav));
  return parts;
}
function leaveVr({ kit, nav, params, menu }) {
  return [heading(kit, 800, 300, `Leaving VR to ${params.why}`, 'The Quest Browser opens it in a new tab. Come back to this tab when you are done.', 1100),
    kit.add({ kind: 'pill', x: 800, y: 480, w: 320, h: 66, accent: true, label: 'Continue', name: 'leave-vr-continue', onSelect: () => { if (menu.xr.active) menu.xr.exit().catch(() => {}); nav.back(); } }),
    kit.add({ kind: 'pill', x: 800, y: 570, w: 320, h: 60, label: 'Stay in VR', name: 'leave-vr-cancel', onSelect: () => nav.back() })];
}
/** After sign-in: first time goes through age and handle; returning goes home. */
function signinDone({ nav }) {
  state.account = 'free'; state.chrome.rebuild();
  setTimeout(() => nav.go('age', {}, { push: false }), 30);
  return [];
}
// First sign-in, step 1: birth month and year (set once, so it confirms)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function age({ kit, nav, params }) {
  const m = params.m ?? 4, y = params.y ?? 1994, confirm = params.confirm;
  const set = (patch) => nav.go('age', { m, y, ...patch }, { push: false });
  const parts = [heading(kit, 800, 120, 'When were you born?', 'Month and year only. You can set this once.')];
  if (params.result === 'under13') {
    return [heading(kit, 800, 260, 'AeroBeat accounts are for 13 and over', 'You can keep playing as a guest.', 1000),
      kit.add({ kind: 'pill', x: 800, y: 460, w: 380, h: 70, accent: true, label: 'Keep playing as a guest', name: 'age-guest', onSelect: () => { state.account = 'guest'; state.chrome.rebuild(); nav.home(); } })];
  }
  parts.push(kit.add({ kind: 'pill', x: 620, y: 300, w: 80, h: 80, icon: 'back', name: 'month-prev', onSelect: () => set({ m: (m + 11) % 12 }) }));
  parts.push(kit.add({ kind: 'panel', x: 760, y: 300, w: 160, h: 90, depth: 1.8, name: 'month', draw: (g, W, H) => T(g, MONTHS[m], W / 2, H / 2 + 12, { size: 34, align: 'center' }) }));
  parts.push(kit.add({ kind: 'pill', x: 900, y: 300, w: 80, h: 80, icon: 'next', name: 'month-next', onSelect: () => set({ m: (m + 1) % 12 }) }));
  parts.push(kit.add({ kind: 'pill', x: 620, y: 420, w: 80, h: 80, icon: 'back', name: 'year-prev', onSelect: () => set({ y: y - 1 }) }));
  parts.push(kit.add({ kind: 'panel', x: 760, y: 420, w: 160, h: 90, depth: 1.8, name: 'year', draw: (g, W, H) => T(g, String(y), W / 2, H / 2 + 12, { size: 34, align: 'center' }) }));
  parts.push(kit.add({ kind: 'pill', x: 900, y: 420, w: 80, h: 80, icon: 'next', name: 'year-next', onSelect: () => set({ y: y + 1 }) }));
  parts.push(kit.add({ kind: 'pill', x: 1060, y: 420, w: 120, h: 60, label: '−10 y', size: 18, name: 'year-dec', onSelect: () => set({ y: y - 10 }) }));
  if (!confirm) parts.push(kit.add({ kind: 'pill', x: 800, y: 570, w: 300, h: 70, accent: true, label: 'Continue', name: 'age-continue', onSelect: () => set({ confirm: true }) }));
  else {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 580, w: 640, h: 90, depth: 1.7, draw: (g, W) => T(g, `${MONTHS[m]} ${y}: is that right? You can't change it later.`, W / 2, 54, { size: 21, align: 'center' }) }));
    parts.push(kit.add({ kind: 'pill', x: 680, y: 690, w: 220, h: 62, label: 'Change', name: 'age-change', onSelect: () => set({ confirm: false }) }));
    parts.push(kit.add({ kind: 'pill', x: 920, y: 690, w: 220, h: 62, accent: true, label: 'Confirm', name: 'age-confirm', onSelect: () => {
      const years = 2026 - y - (m > 10 ? 1 : 0);
      if (years < 13) nav.go('age', { result: 'under13' }, { push: false });
      else { state.age = years < 18 ? 'teen' : 'adult'; nav.go('handle', {}, { push: false }); }
    } }));
  }
  return parts;
}
// First sign-in, step 2: handle. Flat: typed; webcam-only and VR: suggestions + an on-screen keyboard.
const SUGGEST = ['tidal_fox', 'glass_kite', 'sunny_wave', 'blue_otter_7'];
function handle({ kit, nav, params }) {
  const name = params.name ?? '', err = params.err ?? null, teen = state.age === 'teen';
  const valid = /^[A-Za-z0-9_]{3,16}$/.test(name);
  const set = (patch) => nav.go('handle', { name, err: null, ...patch }, { push: false });
  const parts = [heading(kit, 800, 100, 'Pick a handle', `Friends see you as ${name || 'name'}#4821. 3–16 letters, digits or _.`, 1000)];
  parts.push(kit.add({ kind: 'panel', x: 800, y: 220, w: 560, h: 80, depth: 1.75, name: 'handle-field', draw: (g, W, H) => {
    T(g, name || 'Type or pick one', 28, H / 2 + 10, { size: 30, weight: name ? 700 : 400, color: name ? C.ink : SOFT });
    T(g, '#4821', W - 28, H / 2 + 10, { size: 26, weight: 400, align: 'right', color: SOFT }); } }));
  if (err) parts.push(kit.add({ kind: 'plate', x: 800, y: 285, w: 700, h: 40, depth: 1.75, noMat: true, draw: (g, W) => T(g, err, W / 2, 28, { size: 19, align: 'center', color: '#B3261E' }) }));
  if (teen) parts.push(kit.add({ kind: 'plate', x: 800, y: 285, w: 760, h: 40, depth: 1.75, noMat: true, draw: (g, W) => T(g, 'Teen accounts: handle search and athlete score start at 18.', W / 2, 28, { size: 17, weight: 400, align: 'center' }) }));
  SUGGEST.forEach((s, i) => parts.push(kit.add({ kind: 'pill', x: 470 + i * 220, y: 350, w: 200, h: 52, label: s, size: 18, name: 'suggest-' + i, onSelect: () => set({ name: s }) })));
  // on-screen keyboard: big keys for wrists and rays
  const rows = ['qwertyuiop', 'asdfghjkl_', 'zxcvbnm'];
  rows.forEach((r, ri) => [...r].forEach((ch, ci) => parts.push(kit.add({ kind: 'pill', x: 800 - (r.length - 1) * 33 + ci * 66, y: 440 + ri * 70, w: 58, h: 58, label: ch, size: 24, name: 'key-' + ch, depth: 1.7,
    onSelect: () => set({ name: (name + ch).slice(0, 16) }) }))));
  parts.push(kit.add({ kind: 'pill', x: 1120, y: 580, w: 120, h: 58, label: '⌫', size: 24, name: 'key-back', depth: 1.7, onSelect: () => set({ name: name.slice(0, -1) }) }));
  parts.push(kit.add({ kind: 'pill', x: 1190, y: 650, w: 140, h: 58, label: '123', size: 20, name: 'key-digits', depth: 1.7, onSelect: () => set({ name: (name + '7').slice(0, 16) }) }));
  parts.push(kit.add({ kind: 'pill', x: 800, y: 700, w: 300, h: 66, accent: valid, disabled: !valid, label: 'Save handle', name: 'handle-save', onSelect: () => {
    if (/bad|rude/i.test(name)) set({ err: "That handle isn't allowed; please choose another" });
    else { state.handle = name + '#4821'; state.chrome.rebuild(); nav.home(); }
  } }));
  parts.push(mockPill(kit, 1250, 860, 'refused name', () => set({ name: 'rude_word', err: "That handle isn't allowed; please choose another" })));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Payment: Upgrade. Flat: Stripe Checkout popup. VR: Open in browser, or Send me a link (+ QR)
// ---------------------------------------------------------------------------------------------
function upgrade({ kit, nav, menu, params }) {
  const vr = menu.xr.active || params.vr;
  const parts = [heading(kit, 800, 110, 'AeroBeat Premium', 'Every playlist, your Library, For You, personal themes and trends.', 1100)];
  if (!signedIn()) {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 330, w: 420, h: 76, accent: true, icon: 'account', label: 'Sign in to upgrade', name: 'upgrade-signin', onSelect: () => nav.go('signin') }));
  } else if (!vr) {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 330, w: 460, h: 80, accent: true, icon: 'crown', label: 'Upgrade with Stripe', name: 'upgrade-checkout', onSelect: () => nav.go('upgrade-done') }));
    parts.push(kit.add({ kind: 'panel', x: 800, y: 450, w: 600, h: 70, depth: 1.8, draw: (g, W, H) => T(g, 'Opens Stripe Checkout in a popup. Card details never touch AeroBeat.', W / 2, H / 2 + 7, { size: 17, weight: 400, align: 'center' }) }));
    parts.push(kit.add({ kind: 'pill', x: 800, y: 540, w: 320, h: 56, label: 'Show the VR version', size: 18, name: 'upgrade-vr', onSelect: () => nav.go('upgrade', { vr: true }, { push: false }) }));
  } else if (params.link) {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 420, w: 760, h: 360, depth: 1.75, name: 'payment-link', draw: (g, W) => {
      T(g, 'We sent a link to s•••@example.com', 40, 64, { size: 24 });
      T(g, 'Or open it on your phone:', 40, 110, { size: 20, weight: 400 });
      T(g, 'aerobeat-workouts.com/pay/K7QM', 40, 150, { size: 24 });
      sunPill(g, 'Waiting for payment…', 40, 190, 17);
      T(g, 'Your tier updates here as soon as you pay.', 40, 270, { size: 18, weight: 400, max: 400 });
      qr(g, 'https://aerobeat-workouts.com/pay/K7QM', W - 300, 50, 260);
    } }));
    parts.push(mockPill(kit, 1180, 860, 'paid on phone', () => nav.go('upgrade-done', {}, { push: false })));
  } else {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 300, w: 760, h: 110, depth: 1.8, draw: (g, W) => {
      T(g, "Card entry can't be shown inside VR.", W / 2, 46, { size: 22, align: 'center' }); T(g, 'Finish in the Quest Browser, or on your phone.', W / 2, 80, { size: 19, weight: 400, align: 'center' }); } }));
    parts.push(kit.add({ kind: 'pill', x: 620, y: 470, w: 340, h: 76, accent: true, icon: 'browser', label: 'Open in browser', name: 'pay-open-browser', onSelect: () => nav.go('leave-vr', { why: 'pay with Stripe' }) }));
    parts.push(kit.add({ kind: 'pill', x: 980, y: 470, w: 340, h: 76, icon: 'phone', label: 'Send me a link', name: 'pay-send-link', onSelect: () => nav.go('upgrade', { vr: true, link: true }, { push: false }) }));
  }
  parts.push(backDome(kit, nav));
  return parts;
}
function upgradeDone({ kit, nav }) {
  state.account = 'premium'; state.chrome.rebuild();
  return [heading(kit, 800, 280, 'Welcome to Premium', 'For You, Library, personal themes and trends are unlocked.'),
    kit.add({ kind: 'pill', x: 800, y: 460, w: 300, h: 70, accent: true, label: 'Home', name: 'upgrade-home', onSelect: () => nav.home() })];
}
function manage({ kit, nav }) {
  return [heading(kit, 800, 200, 'Manage subscription', 'Opens the Stripe customer portal (in the browser; in VR, Open in browser).', 1100),
    kit.add({ kind: 'pill', x: 800, y: 380, w: 360, h: 70, icon: 'browser', label: 'Open portal', name: 'manage-portal', onSelect: () => nav.go('leave-vr', { why: 'manage your subscription' }) }),
    backDome(kit, nav)];
}

// ---------------------------------------------------------------------------------------------
// Friends (the friends Lead's screens): tab with sections, invite overlay, keypad
// ---------------------------------------------------------------------------------------------
const SECTIONS = [['code', 'Your code'], ['add', 'Add friend'], ['requests', 'Requests'], ['feed', 'Feed'], ['week', 'This week'], ['list', 'Friend list'], ['referrals', 'Referrals']];
function friends({ kit, nav, params }) {
  const sec = params.sec ?? 'feed';
  if (!signedIn()) return [heading(kit, 800, 260, 'Friends', 'Sign in to add friends.'), kit.add({ kind: 'pill', x: 800, y: 420, w: 320, h: 70, accent: true, label: 'Sign in', name: 'friends-signin', onSelect: () => nav.go('signin') }), backDome(kit, nav)];
  const parts = [heading(kit, 800, 80, 'Friends')];
  SECTIONS.forEach(([id, label], i) => parts.push(kit.add({ kind: 'pill', x: 260, y: 170 + i * 76, w: 260, h: 60, label, size: 20, accent: id === sec, name: 'friends-' + id,
    onSelect: () => nav.go('friends', { sec: id }, { push: false }) })));
  const X = 960, W = 900;
  const panel = (h, draw, name = 'friends-panel') => kit.add({ kind: 'panel', x: X, y: 150 + h / 2, w: W, h, depth: 1.8, name, draw });
  if (sec === 'code') {
    parts.push(panel(240, (g) => { T(g, 'Your friend code', 36, 56, { size: 22, weight: 400 }); T(g, 'K7QM-2P', 36, 130, { size: 70 }); T(g, 'Share it, or let a friend scan the QR.', 36, 190, { size: 18, weight: 400, color: SOFT }); qr(g, 'https://aerobeat-workouts.com/f/K7QM2P', W - 220, 20, 200); }));
    parts.push(kit.add({ kind: 'pill', x: X - 150, y: 470, w: 260, h: 64, accent: true, icon: 'link', label: 'Invite', name: 'friends-invite', onSelect: () => nav.go('invite') }));
    parts.push(kit.add({ kind: 'pill', x: X + 150, y: 470, w: 260, h: 64, label: 'New code', name: 'friends-new-code', onSelect: () => {} }));
  } else if (sec === 'add') {
    const code = params.code ?? '';
    parts.push(panel(140, (g) => { T(g, 'Enter a friend code', 36, 50, { size: 20, weight: 400 });
      for (let k = 0; k < 6; k++) { rr(g, 36 + k * 70 + (k > 3 ? 20 : 0), 66, 60, 60, 10); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); if (code[k]) T(g, code[k], 66 + k * 70 + (k > 3 ? 20 : 0), 110, { size: 32, align: 'center' }); }
      T(g, '-', 36 + 4 * 70 + 4, 106, { size: 30 }); }));
    // the VR keypad: 31 characters (no 0/O, 1/I/L), six keys at a time, pages
    const SET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', page = params.kp ?? 0, keys = SET.slice(page * 6, page * 6 + 6);
    [...keys].forEach((ch, i) => parts.push(kit.add({ kind: 'bubble', x: X - 300 + i * 120, y: 400, w: 100, label: ch, name: 'kp-' + ch, onSelect: () => code.length < 6 && nav.go('friends', { sec, code: code + ch, kp: page }, { push: false }) })));
    parts.push(kit.add({ kind: 'pill', x: X - 220, y: 500, w: 200, h: 56, label: `Keys ${page + 1}/6 ›`, size: 18, name: 'kp-page', onSelect: () => nav.go('friends', { sec, code, kp: (page + 1) % 6 }, { push: false }) }));
    parts.push(kit.add({ kind: 'pill', x: X, y: 500, w: 140, h: 56, label: '⌫', size: 22, name: 'kp-back', onSelect: () => nav.go('friends', { sec, code: code.slice(0, -1), kp: page }, { push: false }) }));
    parts.push(kit.add({ kind: 'pill', x: X + 220, y: 500, w: 220, h: 56, accent: code.length === 6, disabled: code.length < 6, label: 'Send request', size: 18, name: 'kp-send', onSelect: () => {} }));
    if (state.age === 'adult') parts.push(kit.add({ kind: 'pill', x: X, y: 600, w: 420, h: 60, icon: 'search', label: 'Find by handle', size: 20, name: 'friends-find-handle', onSelect: () => nav.go('handle', { name: 'sam' }) }));
  } else if (sec === 'requests') {
    REQUESTS.forEach((r, i) => {
      parts.push(kit.add({ kind: 'panel', x: X - 140, y: 210 + i * 100, w: 600, h: 80, depth: 1.8, draw: (g, Wd, H) => T(g, `${r.handle} wants to be friends`, 30, H / 2 + 8, { size: 21 }) }));
      parts.push(kit.add({ kind: 'pill', x: X + 260, y: 210 + i * 100, w: 150, h: 56, accent: true, label: 'Accept', size: 18, name: 'req-accept-' + i, onSelect: () => {} }));
      parts.push(kit.add({ kind: 'pill', x: X + 400, y: 210 + i * 100, w: 120, h: 56, label: 'Decline', size: 16, name: 'req-decline-' + i, onSelect: () => {} }));
    });
  } else if (sec === 'feed') {
    FEED.forEach((f, i) => {
      parts.push(kit.add({ kind: 'panel', x: X - 130, y: 200 + i * 112, w: 640, h: 92, depth: 1.8, name: 'feed-' + i, draw: (g, Wd) => {
        T(g, f.who === 'you' ? 'You' : f.who, 26, 36, { size: 20 }); T(g, f.when, Wd - 26, 36, { size: 15, weight: 400, align: 'right', color: SOFT });
        T(g, f.what, 26, 66, { size: 18, weight: 400, max: Wd - 200 });
        const r = Object.entries(f.reactions).map(([e, n]) => `${e} ${n}`).join('  ');
        T(g, f.reactedBy ? `${r} · ${f.reactedBy.join(', ')}` : r, Wd - 26, 66, { size: 16, weight: 400, align: 'right', max: 260 });
      } }));
      if (f.who !== 'you') REACTIONS.forEach((e, k) => parts.push(kit.add({ kind: 'bubble', x: X + 230 + k * 52, y: 200 + i * 112, w: 48, depth: 1.75, name: `react-${i}-${k}`, label: e, onSelect: () => {} })));
    });
  } else if (sec === 'week') {
    parts.push(panel(520, (g) => {
      T(g, 'This week', 36, 50, { size: 24 });
      [['You', state.weekMinutes, 'today'], ...FRIENDS.filter((f) => f.minutes).map((f) => [f.handle, f.minutes, f.last])].forEach(([h, m, when], i) => {
        const y = 100 + i * 66; T(g, h, 36, y + 6, { size: 20 }); rr(g, 280, y - 12, (m / 120) * 420, 24, 12); g.fillStyle = i ? C.lagoon : C.sun; g.fill();
        T(g, `${m} min`, W - 160, y + 6, { size: 18, weight: 400 }); T(g, when, W - 36, y + 6, { size: 15, weight: 400, align: 'right', color: SOFT }); });
    }));
  } else if (sec === 'list') {
    FRIENDS.forEach((f, i) => {
      parts.push(kit.add({ kind: 'panel', x: X - 200, y: 200 + i * 92, w: 480, h: 74, depth: 1.8, draw: (g, Wd, H) => { T(g, f.handle, 26, H / 2 + 7, { size: 21 }); T(g, `played ${f.last}`, Wd - 26, H / 2 + 6, { size: 15, weight: 400, align: 'right', color: SOFT }); } }));
      [['Remove', 120], ['Block', 240], ['Report', 360]].forEach(([l, dx]) => parts.push(kit.add({ kind: 'pill', x: X + 60 + dx, y: 200 + i * 92, w: 110, h: 50, label: l, size: 16, name: `friend-${l.toLowerCase()}-${i}`,
        onSelect: () => l === 'Report' ? nav.go('report', { handle: f.handle }) : nav.go('confirm', { title: `${l} ${f.handle}?`, body: l === 'Block' ? 'They can’t see you or send requests.' : 'You stop seeing each other’s workouts.', yes: l, onYes: () => nav.back() }) })));
    });
  } else if (sec === 'referrals') {
    parts.push(panel(240, (g) => { crown(g, 60, 70, 26); T(g, 'You have a free month waiting', 100, 82, { size: 30 }); T(g, 'pax#3307 joined with your code. Invite more: each friend who joins gets 30 days of Premium.', 36, 150, { size: 18, weight: 400, max: W - 72 }); }));
  }
  parts.push(backDome(kit, nav));
  return parts;
}
function report({ kit, nav, params }) {
  return [heading(kit, 800, 150, `Report ${params.handle}`, 'Why are you reporting them?'),
    ...['Offensive handle', 'Harassment', 'Cheating'].map((r, i) => kit.add({ kind: 'pill', x: 800, y: 300 + i * 90, w: 420, h: 66, label: r, name: 'report-' + i, onSelect: () => nav.back() })),
    backDome(kit, nav)];
}
function invite({ kit, nav }) {
  return [heading(kit, 800, 110, 'Invite a friend'),
    kit.add({ kind: 'panel', x: 800, y: 400, w: 820, h: 380, depth: 1.7, name: 'invite-card', draw: (g, W) => {
      T(g, 'Your code', 40, 70, { size: 22, weight: 400 }); T(g, 'K7QM-2P', 40, 160, { size: 84 });
      T(g, 'aerobeat-workouts.com/f/K7QM2P', 40, 220, { size: 22 });
      T(g, 'They get 30 days of Premium;', 40, 280, { size: 18, weight: 400 }); T(g, 'you get a free month when they join.', 40, 306, { size: 18, weight: 400 });
      qr(g, 'https://aerobeat-workouts.com/f/K7QM2P', W - 320, 50, 280); } }),
    backDome(kit, nav)];
}

export const accountScreens = {
  settings: { build: settings },
  'settings-theme': { build: themePicker },
  'theme-swap': { build: themeSwap, strip: false, transient: true },
  'settings-comfort': { build: comfort }, 'settings-audio': { build: audio }, 'settings-input': { build: input }, 'settings-dev': { build: dev },
  account: { build: account }, privacy: { build: privacy }, notifications: { build: notifications },
  signin: { build: signin }, 'signin-done': { build: signinDone, transient: true, strip: false }, 'leave-vr': { build: leaveVr, strip: false },
  age: { build: age, strip: false }, handle: { build: handle, strip: false },
  upgrade: { build: upgrade }, 'upgrade-done': { build: upgradeDone }, manage: { build: manage },
  friends: { build: friends }, report: { build: report }, invite: { build: invite },
};
