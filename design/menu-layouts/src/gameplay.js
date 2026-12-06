// Gameplay, pause and results, in the same place as the menu (no scene change).
//
// The highway and notes are a STAND-IN (not the real renderer): AeroBeat's fixed note shapes
// (rounded square, white rim, arrow) in the theme's two note colours on the theme's playfield
// colour, scrolling toward the athlete. The gameplay panel follows the athlete-score Lead's HUD
// proposal with Derrick's review decisions: lower left, no "song # of #" header, song score and
// combo top right, 5 level dots. Derrick's menu review (2026-12-02): one large "Pause workout"
// button under the panel (everything else lives in the pause panel), "Exit workout" instead of
// "Quit playlist", and an interstitial between songs (Up next, progress, stats, a 10 s countdown).
import { C, SOFT, T, glyph, coverDisc, hairline, sunPill, rr, makeCanvas, wrapLines,
  FONT, palette, fillPanel, part, text, onboardingButton, setOnboardingEnabled, homeV2Chevron, disableTarget } from '@aerobeat/web-ui/menu-kit';
import { state, signedIn, isPaid, FRIENDS, PLAYLISTS } from './data.js';
import { cover } from './data.js';
import { demoAction, registerDemoStates } from './demo-picker.js';
import { mockCalibrationPanel } from './mock-calibration.js';

// Home v2 review (0.1.4, Derrick 21:37/21:43): HUD, Pause and Between/loading use the common panel kit.
const V2 = location.pathname.includes('/home-v2/') || new URLSearchParams(location.search).get('review') === 'home-v2';

const NOTE = { L: '#2EC9CF', R: '#FF8A5B' };   // theme kit fixture colours (left/right hand)
const PLAYFIELD = 'rgba(40,150,255,';
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

const run = {
  playlist: null, mode: 'flow', song: 0, t: 0, playing: false, paused: false, score: 0, combo: 1, level: 3,
  skipped: false, rewound: false, played: 0, world: null, notes: [], volume: { music: 8, sfx: 6 },
  songStartScore: 0,     // score when the current song started (Restart song returns to it)
  statsOption: 'A',      // between songs: which stats option the mockup shows (A Workout, B Streak & score, C Effort)
  between: null,         // between songs: { left (s), paused, last: { sec, moves, level } } while on the 'between' screen
};
/** A Premium athlete's fixed difficulty (Options): level 1-5, or null for Automatic (free athletes always). */
const fixedLevel = () => { const d = state.prefs?.options?.difficulty; return isPaid() && Number.isInteger(d) && d >= 1 && d <= 5 ? d : null; };
const EXIT_CONFIRM = { title: 'Exit this workout?', body: 'You go to Results. Songs you did not play are not counted.', yes: 'Exit' };

function noteCanvas(color, dir, boxing) {
  return makeCanvas(128, 128, (g) => {
    if (boxing) {
      g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fillStyle = '#16324A'; g.fill();
      g.beginPath(); g.arc(64, 64, 45, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.beginPath(); g.arc(64, 64, 38, 0, 7); g.fillStyle = color; g.fill();
      return;
    }
    rr(g, 8, 8, 112, 112, 26); g.fillStyle = '#16324A'; g.fill();
    rr(g, 14, 14, 100, 100, 22); g.fillStyle = '#FFFFFF'; g.fill();
    rr(g, 21, 21, 86, 86, 18); g.fillStyle = color; g.fill();
    g.save(); g.translate(64, 64); g.rotate({ down: 0, up: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[dir]);
    g.beginPath(); g.moveTo(-26, -8); g.lineTo(0, 22); g.lineTo(26, -8); g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#FFFFFF'; g.stroke();
    g.restore();
  }, 1);
}

/** Builds the stand-in highway once (under the menu's world), toggled per run. */
function ensureWorld(kit) {
  if (run.world) return run.world;
  const { ctx, pc } = kit;
  const VS = `attribute vec3 aPosition; attribute vec2 aUv0; uniform mat4 matrix_model; uniform mat4 matrix_viewProjection; varying vec2 vUv;
void main(){ vUv = aUv0; gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0); }`;
  const FS = `uniform sampler2D uTex; uniform float uAlpha; uniform float uScroll; varying vec2 vUv;
void main(){ vec4 t = texture2D(uTex, vec2(vUv.x, fract(1.0 - vUv.y + uScroll))); float a = t.a * uAlpha; gl_FragColor = vec4(t.rgb * a, a); }`;
  const mat = (canvas, order) => {
    const m = new pc.ShaderMaterial({ uniqueName: 'ml-standin', vertexGLSL: VS, fragmentGLSL: FS, attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
    m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
    m.setParameter('uTex', ctx.texture(canvas, { repeat: true })); m.setParameter('uAlpha', 1); m.setParameter('uScroll', 0); m.update();
    return m;
  };
  const root = new pc.Entity('ml-gameplay'); ctx.app.root.addChild(root);
  const track = makeCanvas(256, 1024, (g) => {
    const lg = g.createLinearGradient(0, 1024, 0, 0); lg.addColorStop(0, PLAYFIELD + '0.42)'); lg.addColorStop(0.75, PLAYFIELD + '0.25)'); lg.addColorStop(1, PLAYFIELD + '0.0)');
    g.fillStyle = lg; g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i <= 4; i++) { g.fillStyle = i % 4 === 0 ? 'rgba(160,250,255,0.95)' : 'rgba(200,245,255,0.55)'; g.fillRect(Math.min(252, Math.max(0, i * 64 - 2)), 0, 4, 1024); }
    for (let y = 1024; y > 0; y -= 96) { g.fillStyle = 'rgba(230,250,255,0.45)'; g.fillRect(8, y, 240, 3); }
  }, 1);
  const H = { half: 0.85, near: -1.0, far: -16 };
  const p = [-H.half, 0.014, H.near, H.half, 0.014, H.near, H.half, 0.014, H.far, -H.half, 0.014, H.far];
  const mesh = ctx.mesh(p, [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  const hw = new pc.Entity('ml-highway'); root.addChild(hw);
  const trackMat = mat(track, 17);
  mesh.incRefCount(); ctx.addRender(hw, mesh, trackMat, 17);
  const kinds = { flow: {}, boxing: {} };
  for (const [hand, c] of Object.entries(NOTE)) for (const dir of ['down', 'up', 'left', 'right']) kinds.flow[hand + dir] = mat(noteCanvas(c, dir, false));
  for (const [hand, c] of Object.entries(NOTE)) kinds.boxing[hand] = mat(noteCanvas(c, 'down', true));
  const notes = [];
  const pattern = [['L', 'down', -0.3, 1.2], ['R', 'right', 0.3, 1.45], ['L', 'left', -0.3, 1.0], ['R', 'down', 0.3, 1.25], ['L', 'up', -0.3, 1.45], ['R', 'down', 0.3, 1.0], ['L', 'right', -0.3, 1.3], ['R', 'up', 0.3, 1.15]];
  for (let i = 0; i < 8; i++) {
    const e = new pc.Entity('ml-note'); root.addChild(e);
    const [hand, dir, x, y] = pattern[i];
    ctx.addRender(e, ctx.quad, kinds.flow[hand + dir], 20);
    notes.push({ e, hand, dir, x, y, z0: -3 - i * 1.9 });
  }
  run.world = { root, notes, kinds, trackMat, farZ: H.far };
  root.enabled = false;
  return run.world;
}

function placeNotes(kit, dt) {
  const w = run.world; if (!w) return;
  const speed = run.paused ? 0 : 3.2;
  w.trackMat.setParameter('uScroll', (run.t * speed / 15) % 1);
  w.trackMat.setParameter('uAlpha', run.paused ? 0.55 : 1);
  for (const n of w.notes) {
    let z = n.z0 + ((run.t * speed) % 15.2);
    if (z > -1.2) z -= 15.2;
    n.e.setPosition(n.x, n.y, z);
    n.e.setLocalScale(0.24, 0.24, 1);
    const mi = n.e.render.meshInstances[0];
    const m = run.mode === 'boxing' ? w.kinds.boxing[n.hand] : w.kinds.flow[n.hand + n.dir];
    if (mi.material !== m) mi.material = m;
    m.setParameter('uAlpha', run.paused ? 0.45 : 1);    // the notes freeze and the world dims
  }
}

// ---------------------------------------------------------------------------------------------
// The panel (lower left). Playing: glanceable, semi-transparent until a pointer is over it.
// Paused: it expands with every control.
// ---------------------------------------------------------------------------------------------
const PANEL = { x: 260, y: 640, w: 440 };
function songRows(g, W, y0, songs, cur, progress, { rows = 4, big = true } = {}) {
  const start = Math.max(0, Math.min(cur - 1, songs.length - rows));
  let y = y0;
  for (let i = start; i < Math.min(songs.length, start + rows); i++) {
    const s = songs[i];
    if (i === cur && big) {
      rr(g, 18, y, W - 36, 128, 18); g.fillStyle = 'rgba(46,201,207,0.12)'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.lagoon; g.stroke();
      coverDisc(g, cover(s.cover), 58, y + 36, 24);
      T(g, s.title, 94, y + 32, { size: 21, max: 300 }); T(g, s.artist, 94, y + 54, { size: 14, weight: 400, max: 300 });
      const tx = 32, tw = W - 64, ty = y + 72, th = 12, fx = tx + tw * progress;
      rr(g, tx, ty, tw, th, th / 2); g.fillStyle = 'rgba(11,69,102,0.08)'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(11,69,102,0.45)'; g.stroke();
      const fg = g.createLinearGradient(0, ty, 0, ty + th); fg.addColorStop(0, '#FFF1C4'); fg.addColorStop(0.45, C.sun); fg.addColorStop(1, '#F2B640');
      rr(g, tx + 1.5, ty + 1.5, Math.max(4, fx - tx - 1.5), th - 3, (th - 3) / 2); g.fillStyle = fg; g.fill();
      g.beginPath(); g.arc(fx, ty + th / 2, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = C.ink; g.stroke();
      T(g, 'Level', 32, y + 112, { size: 15, weight: 400 });
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(92 + k * 26, y + 107, 9, 0, 7); if (k < run.level) { g.fillStyle = C.sun; g.fill(); } g.lineWidth = 1.3; g.strokeStyle = 'rgba(11,69,102,0.6)'; g.stroke(); }
      T(g, `${fmt(s.sec * progress)} / ${s.length}`, W - 32, y + 112, { size: 15, weight: 400, align: 'right' });
      y += 136;
    } else {
      const done = i < cur;
      if (done) { g.save(); g.strokeStyle = C.lagoon; g.lineWidth = 2.2; g.beginPath(); g.arc(40, y + 22, 10, 0, 7); g.stroke(); g.restore(); glyph(g, 'check', 40, y + 22, 6); }
      else T(g, String(i + 1), 40, y + 28, { size: 16, color: SOFT, align: 'center' });
      coverDisc(g, cover(s.cover), 74, y + 22, 15);
      T(g, s.title, 100, y + 21, { size: 18, color: done ? SOFT : C.ink, max: 250 }); T(g, s.artist, 100, y + 38, { size: 13, weight: 400, color: SOFT, max: 250 });
      T(g, s.length, W - 30, y + 28, { size: 15, weight: 400, color: SOFT, align: 'right' });
      y += 48;
    }
  }
  return y;
}

function buildPlaying({ kit, nav }) {
  const p = run.playlist;
  const parts = [];
  const H = 380;
  const panel = kit.add({ kind: 'panel', x: PANEL.x, y: PANEL.y, w: PANEL.w, h: H, depth: 1.6, name: 'hud-panel', fade: 0.55, glance: true, draw: (g, W) => {
    T(g, p.name, 26, 42, { size: 24, max: 230 });
    T(g, run.score.toLocaleString('en-US'), W - 26, 38, { size: 26, align: 'right' });
    sunPill(g, `×${run.combo}`, W - 26, 46, 13, { align: 'right' });
    hairline(g, 22, 72, W - 44);
    songRows(g, W, 84, p.songs, run.song, songProgress());
  } });
  parts.push(panel);
  // one large button under the panel: Pause workout (Calibrate, volume, Fullscreen/Recenter/Exit VR
  // and Exit workout are all in the pause panel)
  parts.push(kit.add({ kind: 'pill', x: PANEL.x, y: PANEL.y + H / 2 + 62, w: PANEL.w, h: 74, depth: 1.55, icon: 'pause', label: 'Pause workout', size: 26,
    name: 'hud-pause', fade: 0.6, glance: true, onSelect: () => pause(nav) }));
  // the panel redraws as the song plays
  run.redraw = () => panel.alive && panel.redraw();
  // glance: semi-transparent until the pointer is over it (VR: near-transparent until looked at)
  run.glanceParts = parts;
  // a flat "Mock" control: finish the song (Results)
  return parts;
}
function songProgress() { const s = run.playlist.songs[run.song]; return Math.min(1, run.t / s.sec); }

function pause(nav, focus = null) { run.paused = true; nav.go('pause', { focus }); }

/** A borderless inner area on the pause panel: a soft fill (the current row in lagoon), no hairline. */
function soft(g, W, H, on = false, r = 16) {
  rr(g, 1, 1, W - 2, H - 2, r); g.fillStyle = on ? 'rgba(46,201,207,0.16)' : 'rgba(11,69,102,0.05)'; g.fill();
}
function buildPaused({ kit, nav, menu, params }) {
  const p = run.playlist, vr = menu.xr.active;
  const parts = [];
  // the panel: 720 x 620 centred at (560, 470), so it spans x 200-920 and y 160-780 on the design frame
  const W = 720, H = 620, x = 560, y = 470, L = x - W / 2, TOP = y - H / 2;
  const ROWS = 5, ROW_H = 58, ROW_GAP = 8, ROW_Y0 = 262;      // panel-local y of the first row's top
  const songs = p.songs;
  const maxStart = Math.max(0, songs.length - ROWS);
  const start = Math.min(maxStart, Math.max(0, params.scroll ?? Math.min(run.song - 1, maxStart)));
  const here = (patch = {}) => nav.go('pause', { scroll: start, ...patch }, {});
  // the panel itself: header and the current song's area (title, time and timeline in one place)
  parts.push(kit.add({ kind: 'panel', x, y, w: W, h: H, depth: 1.6, name: 'pause-panel', draw: (g) => {
    const nameW = T(g, p.name, 30, 46, { size: 28, max: 380 }); sunPill(g, 'Paused', 30 + nameW + 14, 22, 15);
    T(g, run.score.toLocaleString('en-US'), W - 30, 44, { size: 26, align: 'right', max: 160 });
    const s = songs[run.song];
    g.save(); g.translate(22, 72); soft(g, W - 44, 170, true, 20); g.restore();
    coverDisc(g, cover(s.cover), 64, 118, 26);
    T(g, s.title, 104, 112, { size: 22, max: W - 290 });
    T(g, s.artist, 104, 136, { size: 15, weight: 400, max: W - 290 });
    T(g, `${fmt(run.t)} / ${s.length}`, W - 40, 120, { size: 18, weight: 400, align: 'right', max: 140 });
    const tx = 40, tw = W - 80, ty = 160;
    rr(g, tx, ty, tw, 14, 7); g.fillStyle = 'rgba(11,69,102,0.10)'; g.fill();
    rr(g, tx + 1.5, ty + 1.5, Math.max(4, tw * songProgress()), 11, 5.5); g.fillStyle = C.sun; g.fill();
    g.beginPath(); g.arc(tx + tw * songProgress(), ty + 7, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = C.ink; g.stroke();
    T(g, `Song ${run.song + 1} of ${songs.length}`, 30, ROW_Y0 - 12, { size: 15, weight: 400, color: SOFT, max: 300 });
  } }));
  // seek and rewind sit in the current song's area, under its timeline
  const seekY = TOP + 72 + 170 - 40;
  const seekPart = (o) => kit.add({ kind: 'plate', y: seekY, h: 50, depth: 1.56, noMat: true, ...o,
    draw: (g, Wd, Hd) => { soft(g, Wd, Hd, false, Hd / 2); if (o.icon) { glyph(g, o.icon, 30, Hd / 2, 9); T(g, o.label, 52, Hd / 2 + 6, { size: 17, max: Wd - 60 }); } else T(g, o.label, Wd / 2, Hd / 2 + 6, { size: 17, align: 'center', max: Wd - 16 }); } });
  parts.push(seekPart({ x: L + 40 + 70, w: 140, icon: 'rewind', label: '10 s', name: 'rewind', onSelect: () => { run.t = Math.max(0, run.t - 10); run.rewound = true; here(); } }));
  [0.25, 0.5, 0.75].forEach((k, i) => parts.push(seekPart({ x: L + 230 + 55 + i * 126, w: 110, label: `${Math.round(k * 100)}%`, name: 'seek-' + Math.round(k * 100),
    onSelect: () => { const s = songs[run.song]; if (s.sec * k < run.t) run.rewound = true; else run.skipped = true; run.t = s.sec * k; here(); } })));
  // song rows (tap to jump, with confirm): taller rows, no borders, room for the scroll buttons on the right
  const rowW = W - 44 - 96;
  for (let i = start; i < Math.min(songs.length, start + ROWS); i++) {
    const s = songs[i], cy = TOP + ROW_Y0 + (i - start) * (ROW_H + ROW_GAP) + ROW_H / 2;
    parts.push(kit.add({ kind: 'plate', x: L + 22 + rowW / 2, y: cy, w: rowW, h: ROW_H, depth: 1.56, noMat: true, name: 'jump-' + i,
      onSelect: () => { if (i !== run.song) nav.go('confirm', { title: `Jump to “${s.title}”?`, body: 'The song you skip is not counted, and this run is marked partial.', yes: 'Jump',
        onYes: () => { run.song = i; run.t = 0; run.skipped = true; nav.go('pause', {}, {}); }, onNo: () => here() }); },
      draw: (g, Wd, Hd) => {
        soft(g, Wd, Hd, i === run.song, 14);
        if (i < run.song) glyph(g, 'check', 30, Hd / 2, 7, SOFT);
        else T(g, String(i + 1), 30, Hd / 2 + 6, { size: 16, color: SOFT, align: 'center', max: 36 });
        coverDisc(g, cover(s.cover), 74, Hd / 2, 20);
        T(g, s.title, 106, Hd / 2 - 2, { size: 19, max: Wd - 200 });
        T(g, s.artist, 106, Hd / 2 + 17, { size: 13, weight: 400, color: SOFT, max: Wd - 200 });
        T(g, i === run.song ? 'Now' : i < run.song ? 'Played' : s.length, Wd - 22, Hd / 2 + 6, { size: 15, weight: 400, align: 'right', color: SOFT, max: 72 });
      } }));
  }
  // Up / Down inside the panel, beside the rows, for long playlists
  if (songs.length > ROWS) {
    const bx = L + W - 22 - 40, listTop = TOP + ROW_Y0, listH = ROWS * (ROW_H + ROW_GAP) - ROW_GAP;
    const scrollBtn = (dir) => kit.add({ kind: 'plate', x: bx, y: dir < 0 ? listTop + 44 : listTop + listH - 44, w: 76, h: 84, depth: 1.56, noMat: true,
      name: dir < 0 ? 'pause-up' : 'pause-down', disabled: dir < 0 ? start === 0 : start >= maxStart,
      onSelect: () => here({ scroll: Math.min(maxStart, Math.max(0, start + dir * ROWS)) }),
      draw: (g, Wd, Hd) => { soft(g, Wd, Hd, false, 18); g.save(); g.translate(Wd / 2, Hd / 2 - 8); g.rotate(dir < 0 ? -Math.PI / 2 : Math.PI / 2); glyph(g, 'next', 0, 0, 12); g.restore();
        T(g, dir < 0 ? 'Up' : 'Down', Wd / 2, Hd - 12, { size: 14, align: 'center', max: Wd - 8 }); } });
    parts.push(scrollBtn(-1), scrollBtn(1));
    parts.push(kit.add({ kind: 'plate', x: bx, y: listTop + listH / 2, w: 76, h: 40, depth: 1.58, noMat: true,
      draw: (g, Wd, Hd) => T(g, `${start + 1}–${Math.min(songs.length, start + ROWS)}`, Wd / 2, Hd / 2 + 6, { size: 14, weight: 400, align: 'center', color: SOFT, max: Wd - 4 }) }));
  }
  // the right column: Resume (accent), Restart song, Calibrate, Fullscreen (flat) or Recenter + Exit VR (VR),
  // Exit workout, then Music and Sound effects volume (tap to step)
  const col = [['resume', 'Resume', () => { run.paused = false; nav.go('play', {}, {}); }, true],
    ['restart', 'Restart song', () => { run.t = 0; run.paused = false; nav.go('play', {}, {}); }],
    ['calibrate', 'Calibrate', () => nav.go('tpose', { then: 'pause' })],
    ...(vr ? [['recenter', 'Recenter', () => {}], ['exitvr', 'Exit VR', () => menu.xr.exit().catch(() => {})]] : [['fullscreen', 'Fullscreen', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})]]),
    ['quit', 'Exit workout', () => nav.go('confirm', { ...EXIT_CONFIRM, onYes: () => finish(nav, true), onNo: () => here() })]];
  const COL_X = 1150, COL_Y0 = 200, STEP = 84, BH = 64;
  col.forEach(([icon, label, on, accent], i) => parts.push(kit.add({ kind: 'pill', x: COL_X, y: COL_Y0 + i * STEP, w: 300, h: BH, icon, label, accent, size: 22, name: 'pause-' + icon, onSelect: on })));
  [['music', 'Music'], ['sfx', 'Sound effects']].forEach(([key, label], j) => parts.push(kit.add({ kind: 'pill', x: COL_X, y: COL_Y0 + (col.length + j) * STEP + 12, w: 300, h: BH, depth: 1.75, name: 'vol-' + key,
    draw: (g, Wd, Hd) => {
      T(g, label, 24, Hd / 2 + 6, { size: 17, max: 120 });
      for (let k = 0; k < 10; k++) { rr(g, 150 + k * 13, Hd / 2 - 9, 9, 18, 3); g.fillStyle = k < run.volume[key] ? C.lagoon : 'rgba(11,69,102,0.15)'; g.fill(); }
    }, onSelect: () => { run.volume[key] = (run.volume[key] + 2) % 12; here(); } })));
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Between songs: Up next, playlist progress, the finished song's stats (3 mock options) and a
// 10-second countdown that starts the next song at 0. Pause holds the countdown.
// ---------------------------------------------------------------------------------------------
const BETWEEN_S = 10;
const STATS = {
  A: { name: 'Workout', rows: (b) => {
    const mins = Math.round(run.playlist.songs.slice(0, run.song).reduce((a, s) => a + s.sec, 0) / 60);
    return [['Minutes so far', String(mins)], [run.mode === 'boxing' ? 'Punches this song' : 'Swings this song', String(b.last.moves)], ['Calories (estimate)', String(Math.round(mins * 8.5))]];
  } },
  B: { name: 'Streak & score', rows: () => {
    const mins = Math.round(run.playlist.songs.slice(0, run.song).reduce((a, s) => a + s.sec, 0) / 60);
    return [['Day streak', `${state.streak + 1} days`], ['Athlete score so far', signedIn() ? '+4' : 'Sign in'], ['Minutes', String(mins)]];
  } },
  C: { name: 'Effort', rows: (b) => [['Level reached', null], ['Moves this song', String(b.last.moves)], ['Active time', fmt(Math.round(b.last.sec * 0.92))]] },
};
/** Ends the current song and opens the interstitial (or Results after the last song). */
function songDone(nav) {
  const s = run.playlist.songs[run.song];
  run.between = { left: BETWEEN_S, paused: false, ...(V2 ? betweenRecord() : {}), last: { sec: s.sec, moves: Math.round(s.sec * (run.mode === 'boxing' ? 1.1 : 0.9)), level: run.level } };
  run.t = 0; run.song++; run.level = fixedLevel() ?? Math.min(5, run.level + (run.song % 2));   // a fixed level stays put
  if (run.song >= run.playlist.songs.length) { run.song = run.playlist.songs.length - 1; run.between = null; finish(nav); return; }
  nav.go('between', {}, {});
}
function startNext(nav) { run.between = null; run.paused = false; run.songStartScore = run.score; nav.go('play', {}, {}); }

function buildBetween({ kit, nav }) {
  const p = run.playlist, b = run.between, next = p.songs[run.song];
  const parts = [];
  const W = 720, H = 460, x = 800, y = 430;
  const panel = kit.add({ kind: 'panel', x, y, w: W, h: H, depth: 1.6, name: 'between-panel', draw: (g) => {
    // up next
    T(g, 'Up next', 32, 46, { size: 18, weight: 400, color: SOFT });
    coverDisc(g, cover(next.cover), 70, 100, 36);
    T(g, next.title, 124, 94, { size: 28, max: 330 });
    T(g, `${next.artist} · ${next.length}`, 124, 122, { size: 17, weight: 400, max: 330 });
    // countdown: a big number on a sun pill, with a band of sunlight round it
    const cx = W - 104, cy = 96, r = 64, k = b.left / BETWEEN_S;
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = b.paused ? '#EEF2F4' : C.sun; g.fill();
    g.lineWidth = 8; g.strokeStyle = 'rgba(11,69,102,0.12)'; g.beginPath(); g.arc(cx, cy, r - 4, 0, 7); g.stroke();
    g.strokeStyle = C.lagoon; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.stroke(); g.lineCap = 'butt';
    T(g, String(Math.ceil(b.left)), cx, cy + 22, { size: 60, align: 'center', max: r * 1.6 });
    T(g, b.paused ? 'Paused' : 'Starts in', cx, cy + r + 24, { size: 15, weight: 400, align: 'center', color: SOFT, max: 2 * r + 30 });
    // playlist progress: song N of M and a dot per song
    hairline(g, 26, 196, W - 52);
    T(g, `Song ${run.song + 1} of ${p.songs.length}`, 32, 232, { size: 20 });
    T(g, p.name, W - 32, 232, { size: 16, weight: 400, align: 'right', color: SOFT, max: 300 });
    const n = p.songs.length, dx = Math.min(30, (W - 80) / Math.max(1, n - 1));
    for (let i = 0; i < n; i++) {
      g.beginPath(); g.arc(40 + i * dx, 256, i === run.song ? 8 : 6, 0, 7);
      g.fillStyle = i < run.song ? C.lagoon : i === run.song ? C.sun : 'rgba(11,69,102,0.12)'; g.fill();
      if (i === run.song) { g.lineWidth = 1.4; g.strokeStyle = C.ink; g.stroke(); }
    }
    // stats for the song just finished: the chosen mock option
    hairline(g, 26, 284, W - 52);
    const opt = STATS[run.statsOption];
    T(g, `Last song: ${p.songs[run.song - 1].title}`, 32, 316, { size: 17, max: W - 310 });
    T(g, opt.name, W - 32, 316, { size: 14, weight: 400, align: 'right', color: SOFT, max: 240 });
    opt.rows(b).forEach(([k, v], i) => {
      const cx2 = 32 + i * ((W - 64) / 3);
      T(g, k, cx2, 352, { size: 15, weight: 400, color: SOFT, max: (W - 64) / 3 - 16 });
      if (v === null) for (let d = 0; d < 5; d++) { g.beginPath(); g.arc(cx2 + 10 + d * 26, 386, 9, 0, 7); if (d < b.last.level) { g.fillStyle = C.sun; g.fill(); } g.lineWidth = 1.3; g.strokeStyle = 'rgba(11,69,102,0.6)'; g.stroke(); }
      else T(g, v, cx2, 398, { size: 34, max: (W - 64) / 3 - 16 });
    });
  } });
  parts.push(panel);
  // Pause/Resume (holds the countdown), Start now (accent), Exit workout (confirm → Results)
  const by = y + H / 2 + 60;
  const pauseBtn = kit.add({ kind: 'pill', x: x - 250, y: by, w: 220, h: 70, icon: b.paused ? 'resume' : 'pause', label: b.paused ? 'Resume' : 'Pause', size: 22, name: 'between-pause',
    onSelect: (it) => { b.paused = !b.paused; it.set({ icon: b.paused ? 'resume' : 'pause', label: b.paused ? 'Resume' : 'Pause' }); panel.redraw(); } });
  parts.push(pauseBtn);
  parts.push(kit.add({ kind: 'pill', x, y: by, w: 240, h: 70, icon: 'play', label: 'Start now', accent: true, size: 22, name: 'between-next', onSelect: () => startNext(nav) }));
  parts.push(kit.add({ kind: 'pill', x: x + 260, y: by, w: 240, h: 70, icon: 'quit', label: 'Exit workout', size: 22, name: 'between-exit',
    onSelect: () => { const was = b.paused; b.paused = true;
      nav.go('confirm', { ...EXIT_CONFIRM, onYes: () => { run.between = null; finish(nav, true); }, onNo: () => { b.paused = was; nav.go('between', {}, {}); } }); } }));
  [['A', 'Workout'], ['B', 'Streak & score'], ['C', 'Effort']].forEach(([option, label]) => {
    demoAction({ name: 'stats-' + option, label: `Between songs · ${label}`, onSelect: () => {
      run.statsOption = option; panel.redraw();
    } });
  });
  run.redrawBetween = () => panel.alive && panel.redraw();
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Home v2 review (0.1.4, Derrick 21:37/21:43): HUD, Pause and Between/loading in the common
// panel kit (fillPanel/palette/onboardingButton), so themes and Light/Dark colours apply.
// ---------------------------------------------------------------------------------------------
// World-space HUD plates: score and signs stand in the gameplay world BEHIND the highway's far end
// (z -16), all on one world plane (z -20). They are ordinary kit panels placed by camera depth, so
// flat view keeps the design-frame composition while VR sees large real plates ~20 m away.
// Derrick 22:58: LARGE. Plates are 900 design units wide; content scales with HUD_K.
const HUD_Z = -20, HUD_K = 1.6;
// Sign bottom stays above the horizon (y 470) so far notes (y 1.0-1.45 m, below eye height) never cover it.
const HUD = { score: { x: 800, y: 146, w: 900, h: 250 }, sign: { x: 800, y: 376, w: 900, h: 185 } };
/** Camera depth at which design point (sx, sy) lands on world plane z (default HUD_Z). */
const depthAtZ = (ctx, sx, sy, z = HUD_Z) => z / ctx.rayAt(sx, sy).z;
// Hit feedback (Derrick 23:58: too close to read in VR). Notes are judged at the hit line near the
// athlete (z -1.2, where they wrap); the words stand out in the world near the note lane's far end
// (z -14, the highway ends at -16), centred above the highway and below the sign plate. Text is
// about the sign label's angular size, outlined in the panel colour, with no plate behind it. Order 21:
// drawn after the notes (20, no depth write) so passing far notes never cover the word.
const FB = { x: 800, y: 540, w: 620, h: 130, z: -14, life: 0.5 };
const FB_SEQ = ['Perfect!', 'Great!', 'Good', 'Great!', 'Miss', 'Perfect!', 'Good', 'Great!'];
/** Notes judged so far: one note crosses the hit line every 1.9 m of travel (stand-in highway, 3.2 m/s). */
const hitCount = () => Math.max(0, Math.floor((run.t * 3.2 - 1.8) / 1.9) + 1);
const ink = { text: () => palette.text, muted: () => palette.mutedText };
/** The current sign: lane changes (VR modifier on) alternate with the mode sign. Mock schedule. */
function currentSign() {
  const t = run.t, lane = state.prefs?.modifiers?.lane;
  const mode = run.mode === 'mixed' ? (Math.floor(t / 12) % 2 ? 'Boxing' : 'Flow') : run.mode === 'boxing' ? 'Boxing' : 'Flow';
  if ((lane === '90' || lane === '360') && Math.floor(t / 6) % 2 === 1) {
    const right = Math.floor(t / 12) % 2 === 1, deg = lane === '360' ? 180 : 90;
    return { kind: 'Lane change', label: `Turn ${right ? 'right' : 'left'} ${deg}°`, dir: right ? 'right' : 'left' };
  }
  return { kind: 'Mode', label: mode, dir: null };
}
function turnArrow(g, cx, cy, dir, color, k = 1) {
  g.save(); g.translate(cx, cy); g.scale(dir === 'right' ? -k : k, k);
  g.strokeStyle = color; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(22, 26); g.lineTo(22, -2); g.quadraticCurveTo(22, -14, 10, -14); g.lineTo(-20, -14); g.stroke();
  g.beginPath(); g.moveTo(-6, -30); g.lineTo(-22, -14); g.lineTo(-6, 2); g.stroke(); g.restore();
}
function buildPlayingV2({ kit, nav }) {
  const p = run.playlist, parts = [], K = HUD_K;
  // order 16: after the sea/reflections, before the highway (17) and notes (20), which are nearer
  // and do not write depth, so they composite over the far plates in VR as they should.
  const plate = (key, name, draw) => {
    const r = HUD[key];
    return part(kit, name, r.x, r.y, r.w, r.h, draw, undefined, { depth: depthAtZ(kit.ctx, r.x, r.y), order: 16, hudPlate: true });
  };
  const score = plate('score', 'hud-score', (g, W) => {
    text(g, 'SCORE', W / 2, 40 * K, { size: 20 * K, align: 'center', color: ink.muted() });
    text(g, run.score.toLocaleString('en-US'), W / 2, 120 * K, { size: 80 * K, align: 'center', max: W - 200 * K });
    const c = `×${run.combo}`;
    g.save(); g.font = `700 ${24 * K}px ${FONT}`; const cw = g.measureText(c).width + 30 * K; g.restore();
    rr(g, W - 30 * K - cw, 88 * K, cw, 40 * K, 20 * K); g.fillStyle = palette.cta; g.fill();
    T(g, c, W - 30 * K - cw / 2, 116 * K, { size: 24 * K, align: 'center', color: palette.ctaText });
    text(g, 'Combo', W - 30 * K - cw / 2, 76 * K, { size: 15 * K, align: 'center', color: ink.muted() });
  });
  let shown = currentSign();
  const sign = plate('sign', 'hud-sign', (g, W) => {
    const s = shown;
    text(g, s.kind.toUpperCase(), W / 2, 34 * K, { size: 18 * K, align: 'center', color: ink.muted() });
    g.save(); g.font = `700 ${52 * K}px ${FONT}`; const tw = g.measureText(s.label).width; g.restore();
    const iw = s.dir ? 64 * K : 0, x0 = W / 2 - (tw + iw) / 2;
    if (s.dir) turnArrow(g, x0 + 26 * K, 78 * K, s.dir, palette.highlight, K);
    text(g, s.label, x0 + iw + tw / 2, 96 * K, { size: 52 * K, align: 'center', color: s.dir ? palette.highlight : palette.text, max: W - 40 * K });
  });
  sign.signLabel = shown.label;
  parts.push(score, sign);
  // Hit feedback: world-space words at the far end of the note lane; tick() pops and fades them.
  const feedback = part(kit, 'hud-feedback', FB.x, FB.y, FB.w, FB.h, (g, W, H, it) => {
    const label = it.feedbackLabel ?? '';
    const color = label === 'Miss' ? palette.mutedText : label === 'Good' ? palette.text : palette.highlight;
    g.save(); g.font = `800 ${84}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = palette.panelFill; g.strokeText(label, W / 2, H / 2 + 30); g.restore();
    T(g, label, W / 2, H / 2 + 30, { size: 84, weight: 800, align: 'center', color, max: W - 24 });
  }, undefined, { noMat: true, kind: 'plate', depth: depthAtZ(kit.ctx, FB.x, FB.y, FB.z), order: 21, hudPlate: true, hidden: true });
  feedback.feedbackLabel = '';
  parts.push(feedback);
  run.feedbackPart = feedback; run.hitN = hitCount(); run.fb = null;
  // Lower left: the playlist panel (current song, timeline, level) and one Pause control.
  const PX = 260, PY = 650, PW = 440, PH = 230;
  const panel = part(kit, 'hud-panel', PX, PY, PW, PH, (g, W) => {
    const s = p.songs[run.song], next = p.songs[run.song + 1], k = songProgress();
    text(g, p.name, 24, 40, { size: 22, max: W - 170 });
    text(g, `Song ${run.song + 1} of ${p.songs.length}`, W - 24, 40, { size: 15, align: 'right', color: ink.muted(), max: 130 });
    coverDisc(g, cover(s.cover), 46, 90, 22);
    text(g, s.title, 80, 86, { size: 20, max: W - 104 });
    text(g, s.artist, 80, 108, { size: 15, weight: 400, color: ink.muted(), max: W - 104 });
    rr(g, 24, 132, W - 48, 10, 5); g.fillStyle = palette.progressTrack; g.fill();
    rr(g, 24, 132, Math.max(10, (W - 48) * k), 10, 5); g.fillStyle = palette.highlight; g.fill();
    text(g, 'Level', 24, 178, { size: 15, weight: 400, color: ink.muted() });
    for (let d = 0; d < 5; d++) { g.beginPath(); g.arc(84 + d * 24, 173, 8, 0, 7); if (d < run.level) { g.fillStyle = palette.highlight; g.fill(); } g.lineWidth = 1.5; g.strokeStyle = palette.disabled; g.stroke(); }
    text(g, `${fmt(s.sec * k)} / ${s.length}`, W - 24, 178, { size: 16, weight: 400, align: 'right', color: ink.muted(), max: 140 });
    text(g, next ? `Next: ${next.title}` : 'Last song', 24, 212, { size: 15, weight: 400, color: ink.muted(), max: W - 48 });
  }, undefined, { depth: 1.6 });
  panel.fade = 0.55;
  // A glass panel (not a bare row) so the control reads over the world, in every colour set.
  const pauseBtn = part(kit, 'hud-pause', PX, PY + PH / 2 + 56, PW, 72, (g, W, H) => {
    g.save(); g.font = `700 24px ${FONT}`; const tw = g.measureText('Pause workout').width; g.restore();
    const x0 = W / 2 - (tw + 36) / 2;
    glyph(g, 'pause', x0 + 10, H / 2, 11, palette.text);
    text(g, 'Pause workout', x0 + 36, H / 2 + 8, { size: 24, max: W - 60 });
  }, () => pause(nav), { depth: 1.55 });
  pauseBtn.fade = 0.6;
  parts.push(panel, pauseBtn);
  run.redraw = () => panel.alive && panel.redraw();
  run.redrawScore = () => score.alive && score.redraw();
  run.redrawSign = () => {
    const next = currentSign();
    if (!sign.alive || next.label === shown.label) return;
    shown = next; sign.signLabel = next.label; sign.redraw();
  };
  run.glanceParts = [panel, pauseBtn];
  return parts;
}

// Pause: one centre panel on the Home frame. Only the shared top bar's mode utility stays (the one
// Fullscreen / Exit VR action; main.js hides the rest of the bars); the pause panel owns Resume,
// Restart song, Next song, Recalibrate, Audio and the one Exit workout.
const CENTRE = { x: 800, y: 523, w: 760, h: 650, top: 198, inner: 24 }, AUDIO_Y = 626;
const cellW = (CENTRE.w - CENTRE.inner * 3) / 2, colX = (i) => CENTRE.x + (i ? 1 : -1) * (cellW + CENTRE.inner) / 2;
function centrePanel(kit, name, draw) {
  return kit.add({ kind: 'panel', name, x: CENTRE.x, y: CENTRE.y, w: CENTRE.w, h: CENTRE.h, depth: 1.8, v2Centre: true,
    draw: (g, W, H, it) => { fillPanel(g, W, H); draw(g, W, H, it); } });
}
function restartSong(nav) { run.t = 0; run.score = run.songStartScore; run.combo = 1; run.paused = false; nav.go('play', {}, {}); }
function nextSong(nav) {
  run.skipped = true;
  if (run.song >= run.playlist.songs.length - 1) { finish(nav); return; }
  run.song++; run.t = 0; run.songStartScore = run.score; run.paused = false; nav.go('play', {}, {});
}
function exitConfirm(nav, back) { nav.go('confirm', { ...EXIT_CONFIRM, onYes: () => { run.between = null; finish(nav, true); }, onNo: back }); }
function buildPausedV2({ kit, nav, menu }) {
  const p = run.playlist, s = p.songs[run.song];
  const parts = [centrePanel(kit, 'pause-panel', (g, W) => {
    const nameW = text(g, p.name, 40, 62, { size: 30, max: 380 });
    g.save(); g.font = `700 16px ${FONT}`; const pw = g.measureText('Paused').width + 26; g.restore();
    rr(g, 40 + nameW + 14, 38, pw, 32, 16); g.fillStyle = palette.cta; g.fill();
    T(g, 'Paused', 40 + nameW + 14 + pw / 2, 60, { size: 16, align: 'center', color: palette.ctaText });
    text(g, run.score.toLocaleString('en-US'), W - 40, 62, { size: 28, align: 'right', max: 180 });
    rr(g, 24, 92, W - 48, 112, 16); g.fillStyle = palette.rowFill; g.fill();
    coverDisc(g, cover(s.cover), 72, 138, 24);
    text(g, s.title, 110, 132, { size: 22, max: W - 330 });
    text(g, s.artist, 110, 158, { size: 16, weight: 400, color: palette.mutedText, max: W - 330 });
    text(g, `${fmt(run.t)} / ${s.length}`, W - 48, 132, { size: 18, weight: 400, align: 'right', max: 160 });
    text(g, `Song ${run.song + 1} of ${p.songs.length}`, W - 48, 158, { size: 16, weight: 400, align: 'right', color: palette.mutedText, max: 160 });
    rr(g, 48, 180, W - 96, 8, 4); g.fillStyle = palette.progressTrack; g.fill();
    rr(g, 48, 180, Math.max(8, (W - 96) * songProgress()), 8, 4); g.fillStyle = palette.highlight; g.fill();
    // Audio: Music and Sound Effects share Settings > Audio's values (0-10, step 2)
    for (const [i, label] of ['Music', 'Sound Effects'].entries()) {
      const x0 = CENTRE.inner + i * (cellW + CENTRE.inner);
      rr(g, x0, AUDIO_Y - CENTRE.top - 36, cellW, 72, 16); g.fillStyle = palette.rowFill; g.fill();
      text(g, label, x0 + 20, AUDIO_Y - CENTRE.top + 7, { size: 19, max: 150 });
    }
    g.fillStyle = palette.divider; g.fillRect(24, 694 - CENTRE.top, W - 48, 1.5);
  })];
  const buttons = [
    ['pause-resume', 'Resume', 'resume', () => { run.paused = false; nav.go('play', {}, {}); }, true],
    ['pause-restart', 'Restart song', 'restart', () => restartSong(nav)],
    ['pause-next', 'Next song', 'skip', () => nextSong(nav)],
    ['pause-recalibrate', 'Recalibrate', 'calibrate', () => nav.go('pause-calibration', {}, {})],
  ];
  buttons.forEach(([name, label, icon, on, primary], i) => parts.push(onboardingButton(kit, name, colX(i % 2), 450 + Math.floor(i / 2) * 84, cellW, 64, label, on, { icon, primary: Boolean(primary) })));
  for (const [i, key] of ['music', 'sfx'].entries()) {
    const x0 = CENTRE.x - CENTRE.w / 2 + CENTRE.inner + i * (cellW + CENTRE.inner), y = AUDIO_Y;
    const value = kit.add({ kind: 'plate', noMat: true, name: `pause-${key}-value`, x: x0 + cellW - 86, y, w: 52, h: 48, depth: 1.7,
      draw: (g, W, H) => text(g, String(state.audio[key]), W / 2, H / 2 + 10, { size: 26, align: 'center', max: W - 4 }) });
    let prev, next;
    const step = (d) => {
      state.audio[key] = Math.max(0, Math.min(10, state.audio[key] + d)); value.redraw();
      for (const [it, off] of [[prev, state.audio[key] <= 0], [next, state.audio[key] >= 10]]) if (disableTarget(menu, it, off)) it.redraw();
    };
    prev = homeV2Chevron({ kit, menu }, `pause-${key}-prev`, x0 + cellW - 138, y, 'left', state.audio[key] <= 0, () => step(-2));
    next = homeV2Chevron({ kit, menu }, `pause-${key}-next`, x0 + cellW - 34, y, 'right', state.audio[key] >= 10, () => step(2));
    parts.push(value, prev, next);
  }
  parts.push(onboardingButton(kit, 'pause-exit', CENTRE.x, 750, cellW, 64, 'Exit workout', () => exitConfirm(nav, () => nav.go('pause', {}, {})), { icon: 'quit' }));
  return parts;
}
// Pause > Recalibrate reuses the one-time calibration panel, then returns to Pause after the lock.
function buildPauseCalibration(ctx) {
  const { nav } = ctx, owner = nav.params;
  const here = () => nav.current === 'pause-calibration' && nav.params === owner;
  const subtitle = state.input === 'vr' ? 'Hold your arms out to the sides with your controllers.' : 'Keep your head, shoulders and playing arms in view.';
  return mockCalibrationPanel(ctx, { name: 'pause-calibrate-panel', title: 'Recalibrate', subtitle,
    onLock: () => { if (here()) state.calibrated = true; },
    onCelebrated: () => { if (here()) setTimeout(() => { if (here()) nav.go('pause', {}, {}); }, 1000); } }).parts;
}

// Between / loading the next song: next title, a progress bar with percentage that fills over a few
// seconds (mock), then a short ready countdown. An error state offers Retry, Skip song and Exit.
const LOAD_S = 3, READY_S = 5;
function betweenRecord(phase = 'loading', progress = 0) { return { phase, progress, left: READY_S, hold: false }; }
function buildBetweenV2({ kit, nav }) {
  const p = run.playlist, b = run.between, next = p.songs[run.song], last = b.last, parts = [];
  parts.push(centrePanel(kit, 'between-panel', (g, W) => {
    text(g, 'Up next', 40, 62, { size: 32, max: W - 80 });
    text(g, `Song ${run.song + 1} of ${p.songs.length} · ${p.name}`, 40, 100, { size: 20, weight: 400, color: palette.mutedText, max: W - 80 });
    rr(g, 24, 124, W - 48, 132, 16); g.fillStyle = palette.rowFill; g.fill();
    coverDisc(g, cover(next.cover), 96, 190, 46);
    text(g, next.title, 168, 182, { size: 30, max: W - 210 });
    text(g, `${next.artist} · ${next.length}`, 168, 216, { size: 19, weight: 400, color: palette.mutedText, max: W - 210 });
    if (last) {
      const opt = STATS[run.statsOption], colW = (W - 80) / 3;
      text(g, `Last song: ${p.songs[run.song - 1]?.title ?? ''}`, 40, 440, { size: 17, color: palette.mutedText, max: W - 260 });
      text(g, opt.name, W - 40, 440, { size: 15, weight: 400, align: 'right', color: palette.mutedText, max: 200 });
      opt.rows(b).forEach(([k, v], i) => {
        const x = 40 + i * colW;
        text(g, k, x, 472, { size: 15, weight: 400, color: palette.mutedText, max: colW - 16 });
        if (v === null) for (let d = 0; d < 5; d++) { g.beginPath(); g.arc(x + 10 + d * 24, 498, 8, 0, 7); if (d < last.level) { g.fillStyle = palette.highlight; g.fill(); } g.lineWidth = 1.5; g.strokeStyle = palette.disabled; g.stroke(); }
        else text(g, v, x, 510, { size: 30, max: colW - 16 });
      });
    }
  }));
  const bar = kit.add({ kind: 'plate', noMat: true, name: 'between-progress', x: CENTRE.x, y: 518, w: CENTRE.w - 48, h: 104, depth: 1.7,
    draw: (g, W) => {
      const pct = Math.round(b.progress * 100), err = b.phase === 'error';
      const label = err ? 'Couldn\u2019t load the next song.' : b.phase === 'ready' ? `Ready · starting in ${Math.ceil(b.left)}` : 'Loading next song…';
      if (err) { g.beginPath(); g.arc(28, 30, 14, 0, 7); g.fillStyle = palette.cta; g.fill(); T(g, '!', 28, 38, { size: 20, align: 'center', color: palette.ctaText }); }
      text(g, label, err ? 54 : 16, 38, { size: 22, max: W - 120 });
      text(g, `${pct}%`, W - 16, 38, { size: 22, align: 'right', color: err ? palette.mutedText : palette.highlight, max: 90 });
      rr(g, 16, 58, W - 32, 16, 8); g.fillStyle = palette.progressTrack; g.fill();
      if (b.progress > 0) { rr(g, 16, 58, Math.max(16, (W - 32) * b.progress), 16, 8); g.fillStyle = err ? palette.disabled : palette.highlight; g.fill(); }
      if (err) text(g, 'Check your connection, then try again or skip this song.', 16, 98, { size: 16, weight: 400, color: palette.mutedText, max: W - 32 });
    } });
  bar.betweenPhase = b.phase;
  parts.push(bar);
  const back = () => nav.go('between', {}, {});
  if (b.phase === 'error') {
    const w3 = (CENTRE.w - CENTRE.inner * 4) / 3, x3 = (i) => CENTRE.x - CENTRE.w / 2 + CENTRE.inner + w3 / 2 + i * (w3 + CENTRE.inner);
    parts.push(onboardingButton(kit, 'between-retry', x3(0), 770, w3, 64, 'Retry', () => { Object.assign(b, betweenRecord('loading', 0)); back(); }, { icon: 'restart', primary: true }));
    parts.push(onboardingButton(kit, 'between-skip', x3(1), 770, w3, 64, 'Skip song', () => skipBetween(nav), { icon: 'skip' }));
    parts.push(onboardingButton(kit, 'between-exit', x3(2), 770, w3, 64, 'Exit workout', () => exitConfirm(nav, back), { icon: 'quit' }));
  } else {
    const start = onboardingButton(kit, 'between-next', colX(1), 770, cellW, 64, 'Start now', () => startNext(nav), { icon: 'play', primary: true, enabled: b.phase === 'ready' });
    parts.push(onboardingButton(kit, 'between-exit', colX(0), 770, cellW, 64, 'Exit workout', () => exitConfirm(nav, back), { icon: 'quit' }), start);
    run.betweenStart = start; run.betweenKit = kit;
  }
  [['A', 'Workout'], ['B', 'Streak & score'], ['C', 'Effort']].forEach(([option, label]) => demoAction({ name: 'stats-' + option, label: `Between songs · ${label}`, group: 'Workout',
    onSelect: () => { run.statsOption = option; back(); } }));
  run.redrawBetween = () => bar.alive && bar.redraw();
  return parts;
}
/** Skip the song that failed to load: load the one after it (or Results after the last). */
function skipBetween(nav) {
  run.skipped = true;
  if (run.song >= run.playlist.songs.length - 1) { run.between = null; finish(nav); return; }
  run.song++; Object.assign(run.between, betweenRecord('loading', 0)); nav.go('between', {}, {});
}
function tickBetweenV2(nav, dt) {
  const b = run.between, k = dt * (window.__mlFast ?? 1);
  if (b.phase === 'loading' && !b.hold) {
    const before = Math.round(b.progress * 100);
    b.progress = Math.min(1, b.progress + k / LOAD_S);
    if (b.progress >= 1) {
      b.phase = 'ready'; b.left = READY_S;
      if (run.betweenStart?.alive && !run.betweenStart.removing) setOnboardingEnabled(run.betweenKit, run.betweenStart, true);
      run.redrawBetween?.();
    } else if (Math.round(b.progress * 100) !== before) run.redrawBetween?.();
  } else if (b.phase === 'ready' && !b.hold) {
    const before = Math.ceil(b.left);
    b.left = Math.max(0, b.left - k);
    if (Math.ceil(b.left) !== before) run.redrawBetween?.();
    if (b.left <= 0) startNext(nav);
  }
}
/** Review hook (Demo, shots, E2E): end the current song and show Between in `phase` (loading | error). */
function showBetweenV2(nav, { phase = 'loading', progress = phase === 'error' ? 0.45 : 0, hold = false } = {}) {
  if (!run.playlist || !run.playing) gameplay.start(PLAYLISTS.daily, state.prefs?.mode ?? 'flow');
  if (run.song >= run.playlist.songs.length - 1) run.song = 0;
  run.score = Math.max(run.score, 9200); run.paused = false; run.playing = true;
  run.t = run.playlist.songs[run.song].sec;
  songDone(nav);
  if (!run.between) return;
  Object.assign(run.between, { phase, progress, hold });
  nav.go('between', {}, {});
}
if (V2) {
  registerDemoStates('*', ({ nav }) => [
    { name: 'between-loading', group: 'Workout', label: 'Between: loading', onSelect: () => showBetweenV2(nav, { phase: 'loading' }) },
    { name: 'between-error', group: 'Workout', label: 'Between: load error', onSelect: () => showBetweenV2(nav, { phase: 'error' }) },
  ]);
}
window.__mlBetweenV2 = (opts = {}) => showBetweenV2(window.__ml.nav, opts);
/** Read-only probe of the current run (shots, E2E). */
window.__mlRun = run;

/** A confirm card: question, Yes (accent) and Cancel. */
function buildConfirm({ kit, nav, params }) {
  if (V2) {
    const no = () => (params.onNo ? params.onNo() : nav.back());
    return [
      kit.add({ kind: 'panel', name: 'confirm-card', x: 800, y: 470, w: 640, h: 300, depth: 1.8, draw: (g, W, H) => {
        fillPanel(g, W, H);
        text(g, params.title, W / 2, 70, { size: 30, align: 'center', max: W - 48 });
        wrapLines(g, params.body, W - 96, { size: 20 }).slice(0, 2).forEach((l, i) => text(g, l, W / 2, 118 + i * 28, { size: 20, weight: 400, align: 'center', color: palette.mutedText, max: W - 48 }));
      } }),
      onboardingButton(kit, 'confirm-no', 800 - 146, 562, 268, 64, 'Cancel', no),
      onboardingButton(kit, 'confirm-yes', 800 + 146, 562, 268, 64, params.yes ?? 'Yes', () => params.onYes(), { primary: true }),
    ];
  }
  return [
    kit.add({ kind: 'panel', x: 800, y: 420, w: 620, h: 220, depth: 1.5, name: 'confirm-card', draw: (g, W) => {
      T(g, params.title, W / 2, 70, { size: 28, align: 'center', max: W - 40 });
      wrapLines(g, params.body, W - 80, { size: 19 }).forEach((l, i) => T(g, l, W / 2, 116 + i * 26, { size: 19, weight: 400, align: 'center' }));
    } }),
    kit.add({ kind: 'pill', x: 680, y: 610, w: 220, h: 64, label: 'Cancel', depth: 1.45, name: 'confirm-no', onSelect: () => (params.onNo ? params.onNo() : nav.back()) }),
    kit.add({ kind: 'pill', x: 920, y: 610, w: 220, h: 64, label: params.yes ?? 'Yes', accent: true, depth: 1.45, name: 'confirm-yes', onSelect: () => params.onYes() }),
  ];
}

function finish(nav, quit = false) {
  run.playing = false; run.paused = false;
  const played = run.song + (quit ? songProgress() : 1);
  nav.go('results', { quit, played: Math.max(0.3, played) });
}

function buildResults({ kit, nav, params }) {
  const p = run.playlist, partial = params.quit || run.skipped || run.rewound;
  const minutes = Math.round(p.songs.slice(0, Math.ceil(params.played)).reduce((a, s) => a + s.sec, 0) / 60 * (params.quit ? 0.8 : 1));
  const parts = [];
  parts.push(kit.add({ kind: 'ring', x: 520, y: 430, w: 520, name: 'results-ring', draw: (g, W) => {
    const r = W / 2;
    T(g, partial ? 'Partial run' : 'Playlist done', r, 92, { size: 22, weight: 400, align: 'center', color: SOFT });
    T(g, p.name, r, 132, { size: 32, align: 'center', max: W - 80 });
    T(g, run.score.toLocaleString('en-US'), r, 196, { size: 54, align: 'center' });
    if (signedIn()) { T(g, 'Athlete score', r, 238, { size: 18, weight: 400, align: 'center' }); sunPill(g, `+12 → ${state.score + 12}`, r, 250, 20, { align: 'center' }); }
    else sunPill(g, 'Sign in to keep your athlete score', r, 236, 16, { align: 'center' });
  } }));
  parts.push(kit.add({ kind: 'panel', x: 1180, y: 400, w: 560, h: 500, depth: 1.8, name: 'results-stats', draw: (g, W) => {
    const stats = [['Minutes played', String(minutes)], ['Accuracy', '91%'], ['Calories (estimate)', String(Math.round(minutes * 8.5))], ['Songs', `${Math.floor(params.played)} of ${p.songs.length}`]];
    stats.forEach(([k, v], i) => { const x = 30 + (i % 2) * 260, y = 60 + Math.floor(i / 2) * 90; T(g, k, x, y, { size: 16, weight: 400, color: SOFT }); T(g, v, x, y + 38, { size: 34 }); });
    if (partial) T(g, 'Partial: skips or rewinds. Only the sections you played count.', 30, 248, { size: 15, weight: 400, max: W - 60 });
    hairline(g, 26, 266, W - 52);
    T(g, `🔥 ${state.streak + 1}-day streak`, 30, 304, { size: 20 });
    if (signedIn() && state.friends === 'some') {
      T(g, `You beat ${FRIENDS[0].handle.split('#')[0]}'s best on ${p.name}`, 30, 340, { size: 18, weight: 400, max: W - 60 });
      T(g, 'Reactions: 👍 sam#4821', 30, 368, { size: 16, weight: 400, color: SOFT });
    }
    hairline(g, 26, 396, W - 52);
    T(g, 'This week', 30, 428, { size: 15, weight: 400, color: SOFT });
    T(g, p.community, 30, 456, { size: 18, max: W - 60 });
  } }));
  parts.push(kit.add({ kind: 'pill', corner: true, x: 300, y: 830, w: 320, h: 120, label: 'Home', icon: 'back', name: 'results-home', onSelect: () => { run.world.root.enabled = false; nav.home(); } }));
  parts.push(kit.add({ kind: 'pill', corner: true, x: 1300, y: 830, w: 340, h: 120, label: 'Play again', icon: 'play', accent: true, name: 'play-again', onSelect: () => { gameplay.start(p, run.mode); nav.go('play', {}, {}); } }));
  return parts;
}

export const gameplay = {
  run,
  start(playlist, mode) {
    Object.assign(run, { playlist, mode, song: 0, t: 0, playing: true, paused: false, score: 0, songStartScore: 0, combo: 1, level: fixedLevel() ?? 3, skipped: false, rewound: false, feedbackHold: null, fb: null });
  },
  screens: {
    play: { build: (a) => { const w = ensureWorld(a.kit); w.root.enabled = true; run.paused = false; run.playing = true; return [...(V2 ? buildPlayingV2(a) : buildPlaying(a)), finishDemo(a)]; }, strip: false, transient: true,
      onXr: ({ nav }) => nav.go('play', {}, {}) },
    pause: { build: (a) => { run.paused = true; return V2 ? buildPausedV2(a) : buildPaused(a); }, strip: false, transient: true, onXr: ({ nav }) => nav.go('pause', {}, {}) },
    'pause-calibration': { build: (a) => { run.paused = true; return buildPauseCalibration(a); }, strip: false, transient: true, back: () => ['pause', {}],
      onXr: ({ nav }) => nav.go('pause', {}, {}) },
    between: { build: (a) => { const w = ensureWorld(a.kit); w.root.enabled = true; run.paused = true; return V2 && run.between?.phase ? buildBetweenV2(a) : buildBetween(a); }, strip: false, transient: true,
      onXr: ({ nav }) => nav.go('between', {}, {}) },
    confirm: { build: buildConfirm, strip: false, back: (p) => (p.backTo ?? ['home', {}]) },
    results: { build: (a) => { run.world && (run.world.root.enabled = false); return buildResults(a); }, back: () => ['home', {}] },
  },
  /** Called every frame by main.js: the song clock, score, notes, panel redraws, glance fade. */
  tick(kit, nav, dt) {
    if (!run.world || !run.world.root.enabled) return;
    if (run.playing && !run.paused && nav.current === 'play') {
      run.t += dt * (window.__mlFast ?? 1);
      run.score += Math.round(dt * 900 * (window.__mlFast ?? 1)); run.combo = 1 + Math.floor((run.t % 20) / 5);
      const s = run.playlist.songs[run.song];
      if (run.t >= s.sec) { songDone(nav); return; }
      run.redrawT = (run.redrawT ?? 0) - dt;
      if (run.redrawT <= 0) { run.redraw?.(); run.redrawT = 0.5; }
      if (V2) {
        run.scoreT = (run.scoreT ?? 0) - dt;
        if (run.scoreT <= 0) { run.redrawScore?.(); run.scoreT = 0.25; }
        run.redrawSign?.();
        const n = hitCount();
        if (n !== run.hitN) { run.hitN = n; run.fb = { label: FB_SEQ[(n - 1 + FB_SEQ.length) % FB_SEQ.length], age: 0 }; }
      }
      // glance: the panel is semi-transparent until a pointer is over it
      const over = (run.glanceParts ?? []).some((it) => it.target?.hover);
      const fly = Boolean(window.__mlHudFocus);
      for (const it of run.glanceParts ?? []) it.fade = over || fly ? 1 : 0.5;
    }
    if (V2 && nav.current === 'play') tickFeedback(dt);
    // between songs: the countdown runs unless paused, then the next song starts
    if (nav.current === 'between' && run.between?.phase) tickBetweenV2(nav, dt);
    else if (nav.current === 'between' && run.between && !run.between.paused) {
      const before = Math.ceil(run.between.left);
      run.between.left = Math.max(0, run.between.left - dt * (window.__mlFast ?? 1));
      if (Math.ceil(run.between.left) !== before) run.redrawBetween?.();
      if (run.between.left <= 0) { startNext(nav); return; }
    }
    placeNotes(kit, dt);
  },
};
/**
 * Probe hook (shots, E2E): puts the current run in the between-songs state after song 1 (starts a
 * Morning-Mix-like run first if none is running). `opts.paused` holds the countdown; `opts.option`
 * picks stats option A, B or C.
 */
window.__mlBetween = (opts = {}) => {
  const ml = window.__ml;
  if (!run.playlist) { const id = 'daily'; window.__mlStart?.(id, true); }
  if (opts.option) run.statsOption = opts.option;
  run.song = 0; run.t = run.playlist.songs[0].sec; run.score = Math.max(run.score, 9200); run.playing = true; run.paused = false;
  songDone(ml.nav);
  if (opts.paused && run.between) { run.between.paused = true; ml.nav.go('between', {}, {}); }
};
/**
 * Hit feedback pop and fade on real time (not __mlFast): pops in over 0.12 s, holds, fades out by
 * FB.life (0.5 s). `run.feedbackHold` (shots) freezes one label fully visible.
 */
function tickFeedback(dt) {
  const it = run.feedbackPart;
  if (!it?.alive || it.removing) return;
  const hold = run.feedbackHold;
  if (hold) run.fb = { label: hold, age: 0.2 };
  else if (run.fb) run.fb.age += dt;
  const fb = run.fb, on = Boolean(fb) && fb.age < FB.life;
  it.hidden = !on;
  if (!on) { run.fb = null; it.fade = 0; return; }
  if (it.feedbackLabel !== fb.label) { it.feedbackLabel = fb.label; it.redraw(); }
  const k = Math.min(1, fb.age / 0.12), c = 1.70158;
  const pop = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);   // ease-out-back
  const s = 0.6 + 0.4 * pop;
  it.inner.setLocalScale(s, s, 1);
  it.fade = fb.age < 0.3 ? 1 : Math.max(0, 1 - (fb.age - 0.3) / (FB.life - 0.3));
}
function finishDemo({ nav }) {
  return demoAction({ name: 'finish-playlist', label: 'Workout · Playlist completed', onSelect: () => finish(nav) });
}
