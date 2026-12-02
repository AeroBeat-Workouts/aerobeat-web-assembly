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
/** A heading plate (no glass, no input). */
export function heading(kit, x, y, text, sub, w = 700) {
  return kit.add({ kind: 'plate', x, y, w, h: sub ? 96 : 64, depth: 1.9, noMat: true,
    draw: (g, W, H) => {
      g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 10;
      T(g, text, W / 2, 44, { size: 40, align: 'center' });
      if (sub) T(g, sub, W / 2, 82, { size: 22, weight: 400, align: 'center' });
      g.restore();
    } });
}
const backDome = (kit, nav, sub = null) => kit.add({ kind: 'dome', x: 300, y: 830, w: 320, h: 160, label: 'Back', sub, icon: 'back', name: 'back', onSelect: () => nav.back() });

// ---------------------------------------------------------------------------------------------
// 1. Loading and setup
// ---------------------------------------------------------------------------------------------
function setup({ kit, nav, state: st }) {
  if (st.returning && st.input) { setTimeout(() => nav.go(st.input === 'vr' ? 'setup-vr' : 'tpose'), 50); return []; }
  return [
    heading(kit, 800, 190, 'How are you playing?', 'AeroBeat is a workout: you need a webcam or a VR headset.', 900),
    kit.add({ kind: 'bubble', x: 590, y: 470, w: 260, icon: 'webcam', label: 'Webcam', sub: 'On a screen', name: 'setup-webcam', onSelect: () => { st.input = 'webcam'; nav.go('setup-webcam'); } }),
    kit.add({ kind: 'bubble', x: 1010, y: 470, w: 260, icon: 'headset', label: 'VR headset', sub: 'Quest browser', name: 'setup-vr', onSelect: () => { st.input = 'vr'; nav.go('setup-vr'); } }),
    kit.add({ kind: 'panel', x: 800, y: 700, w: 760, h: 74, depth: 1.8,
      draw: (g, W, H) => T(g, 'Mouse, touch and keyboard work as pointers alongside your webcam.', W / 2, H / 2 + 7, { size: 19, weight: 400, align: 'center' }) }),
    kit.add({ kind: 'pill', x: 800, y: 800, w: 300, h: 56, label: 'I have neither', size: 20, name: 'setup-none', onSelect: () => nav.go('setup-none') }),
  ];
}
function setupNone({ kit, nav }) {
  return [
    heading(kit, 800, 220, 'AeroBeat needs a webcam or VR', null, 900),
    kit.add({ kind: 'panel', x: 800, y: 450, w: 760, h: 250, depth: 1.8, draw: (g, W) => {
      const lines = ['AeroBeat is a workout: it watches your movement.', '• A laptop or USB webcam on a computer, or', '• A Meta Quest headset in its browser.', 'There is no mouse-only mode. Mouse, touch and', 'keyboard work as menu pointers next to a webcam.'];
      lines.forEach((l, i) => T(g, l, 44, 60 + i * 40, { size: 22, weight: i ? 400 : 700 }));
    } }),
    kit.add({ kind: 'pill', x: 800, y: 680, w: 320, h: 64, label: 'Try again', icon: 'back', name: 'setup-retry', onSelect: () => nav.go('setup') }),
  ];
}
function setupWebcam({ kit, nav, params }) {
  const step = params.step ?? 'permission';
  const parts = [heading(kit, 800, 150, 'Webcam setup', ['1 Camera  ·  2 Framing  ·  3 T-pose'][0], 900)];
  const preview = kit.add({ kind: 'panel', x: 800, y: 440, w: 560, h: 330, depth: 1.8, name: 'camera-preview', draw: (g, W, H) => {
    if (step === 'permission') {
      glyph(g, 'webcam', W / 2, 110, 44);
      T(g, 'AeroBeat needs your camera', W / 2, 205, { size: 24, align: 'center' });
      T(g, 'Video stays on this device. Nothing is recorded.', W / 2, 240, { size: 18, weight: 400, align: 'center', color: SOFT });
      return;
    }
    // a mirrored camera stand-in with the framing box and a body outline
    rr(g, 20, 20, W - 40, H - 40, 18); g.fillStyle = '#3C5A6B'; g.fill();
    g.save(); g.translate(W / 2, H / 2 + 20); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -95, 22, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(0, -70); g.lineTo(0, 20); g.moveTo(-60, -40); g.lineTo(0, -55); g.lineTo(60, -40); g.moveTo(0, 20); g.lineTo(-30, 100); g.moveTo(0, 20); g.lineTo(30, 100); g.stroke(); g.restore();
    g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = step === 'framing-ok' ? '#3FDDB0' : C.sun; rr(g, W / 2 - 140, 40, 280, H - 80, 14); g.stroke(); g.setLineDash([]);
    sunPill(g, step === 'framing-ok' ? 'Good: head to knees in view' : 'Step back until your knees are in view', W / 2, H - 70, 16, { align: 'center', fill: step === 'framing-ok' ? '#BFF3E3' : C.sun });
  } });
  parts.push(preview);
  if (step === 'permission') {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 690, w: 320, h: 66, accent: true, label: 'Allow camera', icon: 'webcam', name: 'allow-camera', onSelect: () => nav.go('setup-webcam', { step: 'framing' }, { push: false }) }));
    parts.push(mockPill(kit, 800, 790, 'camera blocked', () => nav.go('setup-webcam', { step: 'blocked' }, { push: false })));
  } else if (step === 'blocked') {
    parts.push(kit.add({ kind: 'panel', x: 800, y: 690, w: 700, h: 110, depth: 1.75, draw: (g, W) => {
      T(g, 'The camera is blocked', 30, 44, { size: 22 }); T(g, 'Allow it in the browser’s address bar, then try again.', 30, 80, { size: 18, weight: 400 }); } }));
    parts.push(kit.add({ kind: 'pill', x: 800, y: 800, w: 260, h: 60, label: 'Try again', name: 'camera-retry', onSelect: () => nav.go('setup-webcam', { step: 'permission' }, { push: false }) }));
  } else if (step === 'framing') {
    parts.push(mockPill(kit, 800, 690, 'athlete steps back', () => nav.go('setup-webcam', { step: 'framing-ok' }, { push: false }), 300));
  } else {
    parts.push(kit.add({ kind: 'pill', x: 800, y: 700, w: 320, h: 66, accent: true, label: 'Next: T-pose', name: 'to-tpose', onSelect: () => nav.go('tpose') }));
  }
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
const setupVrScreen = { build: setupVr, strip: false, onXr: ({ nav, menu }) => { if (menu.xr.active) nav.go('tpose', {}, { push: false }); } };

/** T-pose calibration: hold the pose; a band of sunlight fills the ring; then home. */
function tpose({ kit, nav, state: st, params }) {
  const ring = kit.add({ kind: 'ring', x: 800, y: 450, w: 480, name: 'tpose-ring', draw: (g, W, H, it) => {
    const r = W / 2;
    g.save(); g.translate(r, r + 10); g.strokeStyle = C.ink; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.arc(0, -82, 20, 0, 7); g.fillStyle = C.ink; g.fill();
    g.beginPath(); g.moveTo(-105, -45); g.lineTo(105, -45); g.moveTo(0, -58); g.lineTo(0, 25); g.moveTo(0, 25); g.lineTo(-38, 100); g.moveTo(0, 25); g.lineTo(38, 100); g.stroke(); g.restore();
    T(g, it.done ? 'Calibrated' : 'Hold a T-pose', r, W - 46, { size: 24, align: 'center' });
  } });
  ring.accent = false;
  const parts = [heading(kit, 800, 120, 'Calibration', 'Arms out to the sides. This happens once per session.', 900), ring];
  let k = 0;
  const tick = setInterval(() => {
    if (!ring.alive || ring.removing) { clearInterval(tick); return; }
    k += 0.05 / 3;     // 3 s
    for (const m of ring.glassMats) m.setParameter('uProg', Math.min(1, k));
    ring.armSm = 0;
    if (k >= 1) {
      clearInterval(tick); ring.done = true; ring.redraw();
      setTimeout(() => { st.calibrated = true; st.returning = true; if (params.then === 'back') nav.back(); else nav.home(); }, 700);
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
  parts.push(kit.add({ kind: 'plate', x: 1190, y: 200, w: 640, h: 50, depth: 1.9, noMat: true, draw: (g, W) => {
    g.save(); g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 8; T(g, 'For You', 20, 36, { size: 30 }); if (!paid) crown(g, 150, 25, 13); g.restore(); } }));
  [['recommended', 950], ['popular', 1190], ['newToYou', 1430]].forEach(([id, x]) => {
    const p = PLAYLISTS[id];
    parts.push(kit.add({ kind: 'bubble', x, y: 340, w: 210, name: 'foryou-' + id, locked: !paid, onSelect: () => nav.go('playlist', { id }), draw: (g, W) => {
      const r = W / 2;
      coverDisc(g, cover(p.cover), r, 62, 36);
      T(g, p.name, r, 128, { size: 24, align: 'center', max: W * 0.78 });
      T(g, p.kind, r, 154, { size: 17, weight: 400, align: 'center', color: SOFT, max: W * 0.74 });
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
  parts.push(kit.add({ kind: 'dome', x: 300, y: 830, w: 320, h: 160, label: 'Library', sub: 'Your playlists', name: 'library', locked: !paid, onSelect: () => nav.go('library') }));
  parts.push(kit.add({ kind: 'dome', x: 1300, y: 830, w: 320, h: 160, label: 'Search', sub: 'Coming later', icon: 'search', name: 'search', locked: !paid, onSelect: () => nav.go('search') }));
  if (!signedIn()) parts.push(mockPill(kit, 800, 860, 'sign in as Premium', () => { st.account = 'premium'; st.chrome.rebuild(); nav.refresh(); }, 260));
  return parts;
}

function library({ kit, nav, params }) {
  const page = params.page ?? 0, per = 4, list = LIBRARY.slice(page * per, page * per + per);
  const parts = [heading(kit, 800, 120, 'Library', `${LIBRARY.length} playlists · page ${page + 1} of ${Math.ceil(LIBRARY.length / per)}`)];
  list.forEach((p, i) => parts.push(kit.add({ kind: 'bubble', x: 440 + i * 240, y: 430, w: 210, name: 'lib-' + p.id, onSelect: () => nav.go('playlist', { id: p.id }), draw: (g, W) => {
    const r = W / 2; coverDisc(g, cover(p.cover), r, 62, 36);
    T(g, p.name, r, 128, { size: 23, align: 'center', max: W * 0.78 }); T(g, `${p.songs.length} songs`, r, 154, { size: 17, weight: 400, align: 'center', color: SOFT });
  } })));
  if ((page + 1) * per < LIBRARY.length) parts.push(kit.add({ kind: 'pill', x: 1100, y: 640, w: 220, h: 60, label: 'More', icon: 'next', name: 'lib-next', onSelect: () => nav.go('library', { page: page + 1 }, { push: false }) }));
  if (page > 0) parts.push(kit.add({ kind: 'pill', x: 500, y: 640, w: 220, h: 60, label: 'Previous', icon: 'back', name: 'lib-prev', onSelect: () => nav.go('library', { page: page - 1 }, { push: false }) }));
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
  const mode = st.modes[p.id] ?? 'flow';
  const themeOn = st.themeToggle[p.id] ?? true;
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
    parts.push(kit.add({ kind: 'pill', x: 190, y: 715, w: 180, h: 50, label: page > 0 ? 'Up' : 'Top', size: 18, name: 'songs-up', disabled: page === 0, onSelect: () => nav.go('playlist', { ...params, page: page - 1 }, { push: false }) }));
    parts.push(kit.add({ kind: 'pill', x: 390, y: 715, w: 180, h: 50, label: `More (${page + 1}/${pages})`, size: 18, name: 'songs-down', disabled: page >= pages - 1, onSelect: () => nav.go('playlist', { ...params, page: page + 1 }, { push: false }) }));
  }
  // centre: the art as a backdrop (not interactive), Flow or Boxing, Options, the theme toggle
  parts.push(kit.add({ kind: 'plate', x: 800, y: 250, w: 380, h: 300, depth: 2.1, noMat: true, draw: (g, W, H) => {
    g.save(); g.globalAlpha = 0.95; coverRect(g, cover(p.cover), 0, 0, W, H - 60, 26); g.restore();
    g.save(); g.shadowColor = 'rgba(255,255,255,0.95)'; g.shadowBlur = 10; T(g, p.name, W / 2, H - 18, { size: 34, align: 'center', max: W }); g.restore();
  } }));
  for (const [m, x, label] of [['flow', 700, 'Flow'], ['boxing', 900, 'Boxing']]) {
    parts.push(kit.add({ kind: 'pill', x, y: 470, w: 180, h: 62, label, icon: m, accent: mode === m, name: 'mode-' + m,
      onSelect: () => { st.modes[p.id] = m; nav.refresh(); } }));
  }
  parts.push(kit.add({ kind: 'pill', x: 800, y: 580, w: 400, h: 86, name: 'theme-toggle', locked: !paid, onSelect: () => { st.themeToggle[p.id] = !themeOn; nav.refresh(); }, draw: (g, W, H) => {
    const img = previewImg(p.theme, () => nav.current === 'playlist' && parts.forEach((it) => it.key === 'theme-toggle' && it.redraw()));
    coverRect(g, img, 18, 14, 104, 58, 10);
    T(g, "Play in this playlist's theme", 136, 36, { size: 16, max: 200 });
    T(g, p.themeName, 136, 60, { size: 15, weight: 400, color: SOFT, max: 180 });
    toggle(g, W - 76, H / 2 - 15, paid ? themeOn : true, { locked: !paid });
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
  parts.push(kit.add({ kind: 'dome', x: 1300, y: 830, w: 340, h: 170, label: 'Play', sub: mode === 'boxing' ? 'Boxing' : 'Flow', icon: 'play', accent: true, name: 'play',
    locked: !p.free && !paid && PLAYLISTS[p.id] && p.id !== 'daily',
    onSelect: () => { gameplay.start(p, mode); nav.go('play', { id: p.id }); } }));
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
  const o = st.options;
  const parts = [heading(kit, 800, 170, 'Options', 'No difficulty setting: your athlete score sets it.')];
  [['obstaclesOff', 'Obstacles off'], ['oneHanded', 'One-handed'], ['seated', 'Seated']].forEach(([k, label], i) =>
    parts.push(kit.add({ kind: 'pill', x: 800, y: 330 + i * 110, w: 460, h: 80, name: 'opt-' + k, onSelect: () => { o[k] = !o[k]; nav.refresh(); },
      draw: (g, W, H) => { T(g, label, 34, H / 2 + 8, { size: 24 }); toggle(g, W - 90, H / 2 - 15, o[k]); } })));
  parts.push(kit.add({ kind: 'pill', x: 800, y: 700, w: 260, h: 64, label: 'Done', accent: true, name: 'opt-done', onSelect: () => nav.back() }));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// 4-5. Gameplay, pause, results (gameplay.js owns the stand-in highway and the panels)
// ---------------------------------------------------------------------------------------------
export const screens = {
  setup: { build: setup, strip: false },
  'setup-none': { build: setupNone, strip: false },
  'setup-webcam': { build: setupWebcam, strip: false },
  'setup-vr': setupVrScreen,
  tpose: { build: tpose, strip: false },
  home: { build: home },
  library: { build: library },
  search: { build: search },
  playlist: { build: playlist },
  options: { build: options },
  ...gameplay.screens,
  ...accountScreens,
};
