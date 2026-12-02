// Screens: each builds its glass parts for the kit and returns them (main.js reveals them).
// Layout is on the 1600x1000 design frame. The system strip sits bottom centre (y 930-990) and the
// account chip top right; screens keep clear of both.
import { C, SOFT, T, glyph, crown, crownBadge, coverDisc, coverRect, hairline, sunPill, toggle, wrapLines, rr, mat } from './kit.js';
import { PLAYLISTS, LIBRARY, FRIENDS, state, isPaid, signedIn } from './data.js';
import { cover } from './data.js';
import { gameplay } from './gameplay.js';
import { accountScreens } from './screens-account.js';

const allPlaylists = () => ({ ...PLAYLISTS, ...Object.fromEntries(LIBRARY.map((p) => [p.id, p])) });
export const playlistById = (id) => allPlaylists()[id] ?? PLAYLISTS.daily;
const fmtScore = (n) => n.toLocaleString('en-US');
/** In-world mockup controls (grey, labelled "Mock"): drive states the real APIs would. */
export function mockPill(kit, x, y, label, onSelect, w = 230) {
  return kit.add({ kind: 'pill', x, y, w, h: 46, depth: 1.9, name: 'mock-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), size: 16,
    draw: (g, W, H) => { rr(g, 2, 2, W - 4, H - 4, H / 2); g.fillStyle = '#E4ECF1'; g.fill(); g.setLineDash([5, 4]); g.lineWidth = 1.4; g.strokeStyle = SOFT; g.stroke(); g.setLineDash([]);
      T(g, 'Mock · ' + label, W / 2, H / 2 + 6, { size: 16, align: 'center', color: SOFT, max: W - 20 }); }, noMat: true, onSelect });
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
const backDome = (kit, nav, sub = null) => kit.add({ kind: 'dome', x: 300, y: 830, w: 320, h: 160, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });

// ---------------------------------------------------------------------------------------------
// 1. Loading and setup
// ---------------------------------------------------------------------------------------------
function setup({ kit, nav, state: st }) {
  if (st.returning && st.input) { setTimeout(() => nav.go(st.input === 'vr' ? 'setup-vr' : 'tpose'), 50); return []; }
  const known = st.account !== 'guest';
  return [
    heading(kit, 800, 190, known ? `Welcome Back, ${st.handle.split('#')[0]}` : 'Welcome To AeroBeat', 'How are you working out today?'),
    kit.add({ kind: 'bubble', x: 610, y: 480, w: 260, icon: 'webcam', label: 'Webcam', name: 'setup-webcam', onSelect: () => { st.input = 'webcam'; nav.go('setup-webcam'); } }),
    kit.add({ kind: 'bubble', x: 990, y: 480, w: 260, icon: 'headset', label: 'VR', name: 'setup-vr', onSelect: () => { st.input = 'vr'; nav.go('setup-vr'); } }),
    // one of the two places to sign in (the account chip on every menu screen is the other)
    known
      ? kit.add({ kind: 'pill', x: 800, y: 730, w: 320, h: 60, icon: 'account', label: 'Switch Account', size: 20, name: 'setup-switch', onSelect: () => nav.go('signin', { from: 'setup' }) })
      : kit.add({ kind: 'pill', x: 800, y: 730, w: 260, h: 60, icon: 'account', label: 'Sign In', size: 20, name: 'setup-signin', onSelect: () => nav.go('signin', { from: 'setup' }) }),
  ];
}
function setupWebcam({ kit, nav, params, state: st }) {
  const step = params.step ?? 'permission';
  const parts = [heading(kit, 800, 140, 'Webcam setup', 'Camera, then framing, then a T-pose')];
  const ok = step === 'framing-ok', torso = step === 'torso';
  const preview = kit.add({ kind: 'panel', x: 800, y: 440, w: 560, h: 340, depth: 1.8, name: 'camera-preview', draw: (g, W, H) => {
    if (step === 'permission' || step === 'blocked') {
      glyph(g, 'webcam', W / 2, 100, 44);
      T(g, step === 'blocked' ? 'The camera is blocked' : 'AeroBeat needs your camera', W / 2, 200, { size: 24, align: 'center', max: W - 40 });
      T(g, step === 'blocked' ? 'Allow it in the address bar, then try again.' : 'Video stays on this device. Nothing is recorded.', W / 2, 236, { size: 18, weight: 400, align: 'center', color: SOFT, max: W - 40 });
      return;
    }
    // a mirrored camera stand-in with the framing box and a body outline (knees out of view when torso-only)
    rr(g, 20, 20, W - 40, H - 96, 18); g.fillStyle = '#3C5A6B'; g.fill();
    g.save(); g.beginPath(); g.rect(20, 20, W - 40, H - 96); g.clip(); g.translate(W / 2, torso ? 150 : 120); g.scale(torso ? 1.35 : 0.85, torso ? 1.35 : 0.85);
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -95, 22, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(0, -70); g.lineTo(0, 20); g.moveTo(-60, -40); g.lineTo(0, -55); g.lineTo(60, -40); g.moveTo(0, 20); g.lineTo(-30, 100); g.moveTo(0, 20); g.lineTo(30, 100); g.stroke(); g.restore();
    g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = ok ? '#3FDDB0' : C.sun; rr(g, W / 2 - 130, 34, 260, H - 124, 14); g.stroke(); g.setLineDash([]);
    // the status line sits on the panel's own mat, below the camera picture
    const msg = ok ? 'Body in view: starting the T-pose' : torso ? 'Knees not in view: you can play torso-only' : 'Step back until your body is in view';
    sunPill(g, msg, W / 2, H - 62, 17, { align: 'center', fill: ok ? '#BFF3E3' : C.sun });
  } });
  parts.push(preview);
  if (step === 'permission') {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 690, w: 320, h: 66, accent: true, label: 'Allow camera', icon: 'webcam', name: 'allow-camera', onSelect: () => nav.go('setup-webcam', { step: 'framing' }) }));
    parts.push(mockPill(kit, 800, 790, 'camera blocked', () => nav.go('setup-webcam', { step: 'blocked' })));
  } else if (step === 'blocked') {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 690, w: 260, h: 60, label: 'Try again', name: 'camera-retry', onSelect: () => nav.go('setup-webcam', { step: 'permission' }) }));
  } else if (step === 'framing') {
    parts.push(mockPill(kit, 680, 690, 'whole body in view', () => nav.go('setup-webcam', { step: 'framing-ok' }), 290));
    parts.push(mockPill(kit, 1000, 690, 'only torso in view', () => nav.go('setup-webcam', { step: 'torso' }), 290));
  } else if (torso) {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 680, w: 640, h: 70, depth: 1.75, draw: (g, W, H) => T(g, 'Knee strikes are turned off while your knees are out of view.', W / 2, H / 2 + 7, { size: 18, weight: 400, align: 'center', max: W - 40 }) }));
    parts.push(kit.add({ kind: 'pill', x: 800, y: 780, w: 340, h: 64, accent: true, label: 'Continue torso-only', name: 'torso-continue', onSelect: () => { st.torsoOnly = true; nav.go('tpose'); } }));
  } else {
    // body in view: the T-pose starts on its own
    setTimeout(() => { if (nav.current === 'setup-webcam' && nav.params.step === 'framing-ok') { st.torsoOnly = false; nav.go('tpose'); } }, 1600);
  }
  parts.push(backDome(kit, nav));
  return parts;
}
function setupVr({ kit, nav, menu }) {
  const parts = [heading(kit, 800, 200, 'VR setup', 'Put on your headset and press Enter VR.', 900)];
  if (menu.xr.active) {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 470, w: 360, h: 70, accent: true, label: 'Next: T-pose', name: 'to-tpose', onSelect: () => nav.go('tpose') }));
  } else {
    parts.push(kit.add({ kind: 'bubble', x: 800, y: 470, w: 260, icon: 'headset', label: 'Enter VR', name: 'enter-vr', accent: true,
      onSelect: () => (menu.xr.available ? menu.xr.enter().catch(() => {}) : nav.go('tpose')) }));
    parts.push(kit.add({ kind: 'panel', x: 800, y: 680, w: 680, h: 70, depth: 1.8, draw: (g, W, H) => T(g, 'No headset here? The mockup goes on to the T-pose step.', W / 2, H / 2 + 7, { size: 18, weight: 400, align: 'center' }) }));
  }
  return parts;
}
const setupVrScreen = { build: setupVr, strip: false, onXr: ({ nav, menu }) => { if (menu.xr.active) nav.go('tpose', {}); } };

/** T-pose calibration: hold the pose; a band of sunlight fills the ring; then home. */
function tpose({ kit, nav, state: st, params }) {
  const ring = kit.add({ kind: 'ring', x: 800, y: 450, w: 480, name: 'tpose-ring', draw: (g, W, H, it) => {
    const r = W / 2;
    g.save(); g.translate(r, r + 10); g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -82, 20, 0, 7); g.fillStyle = C.ink; g.fill();
    g.beginPath(); g.moveTo(-105, -45); g.lineTo(105, -45); g.moveTo(0, -58); g.lineTo(0, 25); g.moveTo(0, 25); g.lineTo(-38, 100); g.moveTo(0, 25); g.lineTo(38, 100); g.stroke(); g.restore();
    T(g, it.done ? 'Calibrated' : 'Hold a T-pose', r, W - 56, { size: 24, align: 'center', max: W * 0.55 });
  } });
  ring.accent = false;
  const parts = [heading(kit, 800, 120, 'Calibration', 'Arms out to the sides. This happens once per session.'), ring];
  let k = 0;
  const tick = setInterval(() => {
    if (!ring.alive || ring.removing) { clearInterval(tick); return; }
    k += 0.05 / 3;     // 3 s
    for (const m of ring.glassMats) m.setParameter('uProg', Math.min(1, k));
    ring.armSm = 0;
    if (k >= 1) {
      clearInterval(tick); ring.done = true; ring.redraw();
      setTimeout(() => { st.calibrated = true; st.returning = true; if (params.then) nav.go(params.then, params.thenParams ?? {}); else nav.home(); }, 700);
    }
  }, 50);
  // the kit drives uProg from the hold; keep ours by flagging the ring as an accent-free display
  ring.manualProg = true;
  return parts;
}

// ---------------------------------------------------------------------------------------------
// 2. Home
// ---------------------------------------------------------------------------------------------
function home({ kit, nav, state: st }) {
  const d = PLAYLISTS.daily, paid = isPaid();
  const parts = [];
  // the daily playlist: the hero ring (free, guests can play it)
  parts.push(kit.add({ kind: 'ring', x: 430, y: 420, w: 500, name: 'daily', onSelect: () => nav.go('playlist', { id: 'daily' }), draw: (g, W) => {
    const r = W / 2;
    coverDisc(g, cover(d.cover), r, 108, 74);
    T(g, d.name, r, 228, { size: 40, align: 'center', max: W - 60 });
    T(g, "Today's playlist", r, 266, { size: 24, weight: 400, align: 'center' });
    T(g, `${d.songs.length} songs · ${d.total}`, r, 300, { size: 22, weight: 400, align: 'center', color: SOFT });
    sunPill(g, 'Free', r, 312, 15, { align: 'center' });
  } }));
  // For You: Recommended, Popular, New To You (crowned when locked)
  parts.push(kit.add({ kind: 'panel', x: 1190, y: 200, w: 210, h: 54, depth: 1.9, draw: (g, W, H) => {
    T(g, 'For You', paid ? W / 2 : W / 2 - 16, H / 2 + 10, { size: 28, align: 'center' }); if (!paid) crown(g, W - 34, H / 2, 12); } }));
  [['recommended', 950], ['popular', 1190], ['newToYou', 1430]].forEach(([id, x]) => {
    const p = PLAYLISTS[id];
    parts.push(kit.add({ kind: 'bubble', x, y: 340, w: 210, name: 'foryou-' + id, locked: !paid, onSelect: () => nav.go('playlist', { id }), draw: (g, W) => {
      const r = W / 2;
      // inside the white disc: cover, the name on up to two lines, the kind
      coverDisc(g, cover(p.cover), r, 46, 28);
      const lines = wrapLines(g, p.name, W * 0.66, { size: 20, weight: 700 }).slice(0, 2);
      lines.forEach((l, i) => T(g, l, r, 102 + i * 22, { size: 20, align: 'center', max: W * 0.68 }));
      T(g, p.kind, r, 104 + lines.length * 22, { size: 14, weight: 400, align: 'center', color: SOFT, max: W * 0.56 });
    } }));
  });
  // your progress + friends (signed in) or the sign-in nudge (guest), under For You
  parts.push(kit.add({ kind: 'panel', x: 1190, y: 600, w: 700, h: 210, depth: 1.8, name: 'home-progress', onSelect: () => nav.go(signedIn() ? 'friends' : 'signin'), draw: (g, W, H) => {
    if (!signedIn()) {
      T(g, 'Your progress', 30, 46, { size: 24 });
      T(g, 'Guests can play today’s playlist.', 30, 86, { size: 20, weight: 400 });
      T(g, 'Sign in to keep your athlete score, streak and friends.', 30, 116, { size: 20, weight: 400 });
      sunPill(g, 'Sign in to add friends', 30, 140, 17);
      return;
    }
    // left half: you this week, with the (paid) trend line
    T(g, 'You', 30, 42, { size: 22 });
    T(g, `Athlete score ${st.score} · ${st.streak}-day streak`, 30, 72, { size: 18, weight: 400 });
    T(g, `${st.weekMinutes} minutes this week`, 30, 98, { size: 18, weight: 400 });
    const cx = 30, cy = 120, cw = 290, ch = 62;
    rr(g, cx, cy, cw, ch, 10); g.fillStyle = 'rgba(46,201,207,0.10)'; g.fill();
    g.beginPath(); for (let i = 0; i < 26; i++) { const x = cx + 8 + i * (cw - 16) / 25, y = cy + ch - 10 - (Math.sin(i * 0.5) * 0.3 + i / 26 * 0.6 + 0.1) * (ch - 20); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.lineWidth = 2.4; g.strokeStyle = paid ? C.lagoon : 'rgba(11,69,102,0.25)'; g.stroke();
    T(g, '26 weeks', cx + cw - 8, cy + 18, { size: 13, weight: 400, align: 'right', color: SOFT });
    if (!paid) crownBadge(g, cx + cw - 20, cy + ch - 18, 14);
    // right half: friends card
    hairline(g, 345, 24, 1); g.fillStyle = 'rgba(11,69,102,0.16)'; g.fillRect(345, 24, 1.2, H - 48);
    T(g, 'Friends', 370, 42, { size: 22 });
    if (st.friends === 'none') {
      T(g, 'Invite a friend to move together.', 370, 76, { size: 18, weight: 400 });
      T(g, 'Your code: K7QM-2P', 370, 106, { size: 18 });
      sunPill(g, 'Invite', 370, 126, 16);
      return;
    }
    T(g, 'You and your friends moved', 370, 72, { size: 16, weight: 400 }); T(g, '412 minutes this week', 370, 92, { size: 16 });
    T(g, 'sam#4821 beat your best on Morning Mix', 370, 122, { size: 15, weight: 400, max: 310 });
    T(g, 'rio_k#1093 kept a 9-day streak  🙌', 370, 146, { size: 15, weight: 400, max: 310 });
    T(g, 'See all ›', W - 30, H - 22, { size: 16, align: 'right', color: SOFT });
  } }));
  // Library (crown when locked) and Search (later), the theme's domes
  parts.push(kit.add({ kind: 'dome', x: 300, y: 830, w: 320, h: 160, label: 'Library', sub: paid ? '12 new songs a day' : 'Premium', name: 'library', locked: !paid, onSelect: () => nav.go('library') }));
  parts.push(kit.add({ kind: 'dome', x: 1300, y: 830, w: 320, h: 160, label: 'Search', sub: 'Coming later', icon: 'search', name: 'search', locked: !paid, onSelect: () => nav.go('search') }));
  if (!signedIn()) parts.push(mockPill(kit, 800, 860, 'sign in as Premium', () => { st.account = 'premium'; st.chrome.rebuild(); nav.refresh(); }, 260));
  return parts;
}

function library({ kit, nav, params }) {
  const page = params.page ?? 0, per = 4, list = LIBRARY.slice(page * per, page * per + per);
  const parts = [heading(kit, 800, 120, 'Library', `Premium: 12 new songs a day · page ${page + 1} of ${Math.ceil(LIBRARY.length / per)}`)];
  list.forEach((p, i) => parts.push(kit.add({ kind: 'bubble', x: 440 + i * 240, y: 430, w: 210, name: 'lib-' + p.id, onSelect: () => nav.go('playlist', { id: p.id, from: 'library', fromParams: { page } }), draw: (g, W) => {
    const r = W / 2; coverDisc(g, cover(p.cover), r, 46, 28);
    const lines = wrapLines(g, p.name, W * 0.66, { size: 20, weight: 700 }).slice(0, 2);
    lines.forEach((l, i) => T(g, l, r, 102 + i * 22, { size: 20, align: 'center', max: W * 0.68 }));
    T(g, `${p.songs.length} songs`, r, 104 + lines.length * 22, { size: 14, weight: 400, align: 'center', color: SOFT, max: W * 0.56 });
  } })));
  if ((page + 1) * per < LIBRARY.length) parts.push(kit.add({ kind: 'pill', x: 1100, y: 640, w: 220, h: 60, label: 'More', icon: 'next', name: 'lib-next', onSelect: () => nav.go('library', { page: page + 1 }) }));
  if (page > 0) parts.push(kit.add({ kind: 'pill', x: 500, y: 640, w: 220, h: 60, label: 'Previous', icon: 'back', name: 'lib-prev', onSelect: () => nav.go('library', { page: page - 1 }) }));
  parts.push(backDome(kit, nav, 'Home'));
  return parts;
}
function search({ kit, nav }) {
  return [heading(kit, 800, 300, 'Search', 'Coming later: find any song or playlist.'), backDome(kit, nav, 'Home')];
}

// ---------------------------------------------------------------------------------------------
// 3. Playlist detail
// ---------------------------------------------------------------------------------------------
function playlist({ kit, nav, state: st, params }) {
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
    parts.push(kit.add({ kind: 'pill', x: 190, y: 715, w: 180, h: 50, label: page > 0 ? 'Up' : 'Top', size: 18, name: 'songs-up', disabled: page === 0, onSelect: () => nav.go('playlist', { ...params, page: page - 1 }) }));
    parts.push(kit.add({ kind: 'pill', x: 390, y: 715, w: 180, h: 50, label: `More (${page + 1}/${pages})`, size: 18, name: 'songs-down', disabled: page >= pages - 1, onSelect: () => nav.go('playlist', { ...params, page: page + 1 }) }));
  }
  // centre: the art as a backdrop (not interactive), Flow or Boxing, Options, the theme toggle
  parts.push(kit.add({ kind: 'plate', x: 800, y: 250, w: 380, h: 300, depth: 2.1, draw: (g, W, H) => {
    coverRect(g, cover(p.cover), 10, 10, W - 20, H - 76, 20);
    T(g, p.name, W / 2, H - 24, { size: 32, align: 'center', max: W - 30 });
  } }));
  // Flow or Boxing: changing it redraws only these two and Play, not the whole screen
  const modePills = [], redrawMode = () => { for (const it of modePills) it.set({ accent: pref.mode === it.mode }); play.set({ sub: pref.mode === 'boxing' ? 'Boxing' : 'Flow' }); };
  for (const [m, x, label] of [['flow', 700, 'Flow'], ['boxing', 900, 'Boxing']]) {
    const it = kit.add({ kind: 'pill', x, y: 470, w: 180, h: 62, label, icon: m, mode: m, accent: pref.mode === m, name: 'mode-' + m,
      onSelect: () => { pref.mode = m; redrawMode(); } });
    modePills.push(it); parts.push(it);
  }
  parts.push(kit.add({ kind: 'pill', x: 800, y: 580, w: 400, h: 86, name: 'theme-toggle', locked: !paid, onSelect: (it) => { pref.useTheme = !pref.useTheme; it.redraw(); }, draw: (g, W, H, it) => {
    const img = previewImg(p.theme, () => it.alive && it.redraw());
    coverRect(g, img, 18, 14, 104, 58, 10);
    T(g, 'Use Theme', 136, 38, { size: 20, max: W - 230 });
    T(g, p.themeName, 136, 62, { size: 15, weight: 400, color: SOFT, max: W - 230 });
    toggle(g, W - 76, H / 2 - 15, paid ? pref.useTheme : true, { locked: !paid });
  } }));
  parts.push(kit.add({ kind: 'pill', x: 800, y: 680, w: 180, h: 52, label: 'Options', icon: 'options', size: 18, name: 'options', onSelect: () => nav.go('options', { id: p.id }) }));
  // right: your progress and the community line
  parts.push(kit.add({ kind: 'panel', x: 1310, y: 390, w: 420, h: 560, depth: 1.8, name: 'your-progress', draw: (g, W, H) => {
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
      FRIENDS.slice(0, 3).forEach((f, i) => T(g, `${f.handle.split('#')[0]}  ${fmtScore(f.best)} · ${f.when}`, 28, 256 + i * 28, { size: 17, weight: 400, max: W - 56 }));
      T(g, `+${FRIENDS.length - 3} more`, 28, 256 + 3 * 28, { size: 16, weight: 400, color: SOFT });
    }
    hairline(g, 24, H - 110, W - 48);
    T(g, 'This week', 28, H - 78, { size: 16, weight: 400, color: SOFT });
    wrapLines(g, p.community, W - 56, { size: 19 }).forEach((l, i) => T(g, l, 28, H - 50 + i * 24, { size: 19, max: W - 56 }));
  } }));
  // Back and Play stay where they are today: Back on the left dome, Play on the right
  parts.push(backDome(kit, nav, 'Home'));
  const play = kit.add({ kind: 'dome', x: 1300, y: 830, w: 340, h: 170, label: 'Play', sub: pref.mode === 'boxing' ? 'Boxing' : 'Flow', icon: 'play', accent: true, name: 'play',
    locked: !p.free && !paid && PLAYLISTS[p.id] && p.id !== 'daily',
    onSelect: () => { gameplay.start(p, pref.mode); nav.go('play', { id: p.id }); } });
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
function options({ kit, nav, state: st }) {
  const o = st.prefs.options;
  const parts = [heading(kit, 800, 170, 'Options', 'No difficulty setting: your athlete score sets it.')];
  [['obstaclesOff', 'Obstacles off'], ['oneHanded', 'One-handed'], ['seated', 'Seated']].forEach(([k, label], i) =>
    parts.push(kit.add({ kind: 'pill', x: 800, y: 330 + i * 110, w: 460, h: 80, name: 'opt-' + k, onSelect: (it) => { o[k] = !o[k]; it.redraw(); },
      draw: (g, W, H) => { T(g, label, 34, H / 2 + 8, { size: 24 }); toggle(g, W - 90, H / 2 - 15, o[k]); } })));
  parts.push(kit.add({ kind: 'pill', x: 800, y: 700, w: 260, h: 64, label: 'Done', accent: true, name: 'opt-done', onSelect: () => nav.back() }));
  parts.push(backDome(kit, nav));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// 4-5. Gameplay, pause, results (gameplay.js owns the stand-in highway and the panels)
// ---------------------------------------------------------------------------------------------
export const screens = {
  setup: { build: setup, strip: false },
  'setup-webcam': { build: setupWebcam, strip: false, back: () => ['setup', {}] },
  'setup-vr': { ...setupVrScreen, back: () => ['setup', {}] },
  tpose: { build: tpose, strip: false },
  home: { build: home },
  library: { build: library, back: () => ['home', {}] },
  search: { build: search, back: () => ['home', {}] },
  playlist: { build: playlist, back: (p) => [p.from ?? 'home', p.fromParams ?? {}] },
  options: { build: options, back: (p) => ['playlist', { id: p.id }] },
  ...gameplay.screens,
  ...accountScreens,
};
