// Gameplay, pause and results, in the same place as the menu (no scene change).
//
// The highway and notes are a STAND-IN (not the real renderer): AeroBeat's fixed note shapes
// (rounded square, white rim, arrow) in the theme's two note colours on the theme's playfield
// colour, scrolling toward the athlete. The gameplay panel follows the athlete-score Lead's HUD
// proposal with Derrick's review decisions: lower left, no "song # of #" header, song score and
// combo top right, 5 level dots. Derrick's menu review (2026-12-02): one large "Pause workout"
// button under the panel (everything else lives in the pause panel), "Exit workout" instead of
// "Quit playlist", and an interstitial between songs (Up next, progress, stats, a 10 s countdown).
import { C, SOFT, T, glyph, coverDisc, hairline, sunPill, rr, makeCanvas, wrapLines, FONT, palette,
  drawTransitionSign, transitionLabels, transitionIconScale, strokeWidth } from '@aerobeat/web-ui/menu-kit';
import { state, signedIn, isPaid, FRIENDS, PLAYLISTS } from './data.js';
import { cover } from './data.js';
import { demoAction, registerDemoStates } from './demo-picker.js';
import { createPauseScreen, createResultsScreen, createPlayingScreen, createBetweenScreen, createWorkoutConfirmationScreen } from '@aerobeat/web-ui/screens';
import { mountScreen } from './shared-screen.js';
import { mockCalibrationPanel, CALIBRATION_VR_COPY } from './mock-calibration.js';
import { difficultyName } from './difficulty.js';
import { songVideo } from './song-video.js';

const video = songVideo();

// The canonical Home uses the current shared HUD, Pause and Between/loading on every entry URL.
const V2 = true;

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
// Home v2 (Derrick 08:06): difficulty is free; the retained reviews keep their Premium fixed level.
const fixedLevel = () => { const d = state.prefs?.options?.difficulty; return (V2 || isPaid()) && Number.isInteger(d) && d >= 1 && d <= 5 ? d : null; };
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
    g.beginPath(); g.moveTo(-26, -8); g.lineTo(0, 22); g.lineTo(26, -8); g.lineWidth = strokeWidth(13); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#FFFFFF'; g.stroke();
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
void main(){ vec4 t = texture2D(uTex, vec2(vUv.x, uScroll == 0.0 ? 1.0 - vUv.y : fract(1.0 - vUv.y + uScroll))); float a = t.a * uAlpha; gl_FragColor = vec4(t.rgb * a, a); }`;
  const mat = (canvas, repeat = true) => {
    const m = new pc.ShaderMaterial({ uniqueName: 'ml-standin', vertexGLSL: VS, fragmentGLSL: FS, attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
    m.blendType = pc.BLEND_PREMULTIPLIED; m.depthTest = true; m.depthWrite = false; m.cull = pc.CULLFACE_NONE;
    m.setParameter('uTex', ctx.texture(canvas, { repeat })); m.setParameter('uAlpha', 1); m.setParameter('uScroll', 0); m.update();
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
  const trackMat = mat(track);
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
  // The V6 transition sign (Derrick Dec 8 19:56) is a gameplay-world object like the notes: one quad on the
  // World layer at order 16, before the highway (17) and notes (20). Notes do not write depth, so painter order
  // decides overlap: a note passing in front of the far sign always covers it (kit parts sit on kit.uiLayer,
  // which draws after World, so a kit plate would cover the notes). The kit's drawTransitionSign paints it into
  // one reused canvas every frame (see drawSign), like the V6 preview's per-frame texture update.
  const signCanvas = document.createElement('canvas'); signCanvas.width = signCanvas.height = SIGN_PX;
  const signMat = mat(signCanvas, false);
  const signE = new pc.Entity('ml-sign'); root.addChild(signE);
  ctx.addRender(signE, ctx.quad, signMat, 16);
  signE.enabled = false;
  run.world = { root, notes, kinds, trackMat, highway: H, farZ: H.far, spawnZ: -1.2 - 15.2,
    sign: { e: signE, canvas: signCanvas, g: signCanvas.getContext('2d'), tex: signMat.getParameter('uTex').data, mat: signMat, rect: null, kind: null, theme: null, drawn: null, draws: 0 } };
  root.enabled = false;
  return run.world;
}

// HUD over notes (critic r2 185): the lower-left panel, Pause and the hit word are kit parts on kit.uiLayer, which
// draws after World, so they already paint over the notes. While playing they are glance-faded (about half
// transparent), so a large near note behind them showed through and drowned their text. A note behind one of
// those HUD parts (as the viewer sees it, flat or headset) therefore fades to NOTE_UNDER_HUD; the far sign is not
// a HUD part, so notes still draw over it (tools/sign-checks.mjs).
const NOTE_UNDER_HUD = 0.12;
// v2 HUD resting (not looked-at) glance opacity: still visibly recedes, but the plate stays dark enough to read.
const GLANCE_REST = 0.85;
/** Projects world points to tangent space (x right, y up, divided by depth) from the live camera (XR: the head). */
function viewer(kit) {
  const pc = kit.pc, cam = kit.ctx.camera, eye = cam.getPosition().clone(), inv = cam.getRotation().clone().invert(), v = new pc.Vec3();
  return (p) => { v.sub2(p, eye); inv.transformVector(v, v); const z = -v.z; return z > 0.01 ? { x: v.x / z, y: v.y / z, z } : null; };
}
const fbWidths = new Map();
/** Drawn width (design px) of the hit word, outline included (buildPlayingV2's 800-weight 84 px label). */
function feedbackWidth(label) {
  if (!fbWidths.has(label)) { const g = document.createElement('canvas').getContext('2d'); g.font = `800 84px ${FONT}`; fbWidths.set(label, g.measureText(label).width + 24); }
  return fbWidths.get(label);
}
// Critic r3 185: a note just touching the hit word or the sign's label still read as "under" the text. Text
// rects are padded by about half a note so a note overlapping the ink at all fades with it.
const TEXT_PAD = 0.3;
const signLabelWidths = new Map();
/** Sign-unit width of the V6 sign label (transition-sign-art: 700 0.66u Arial, capped at 4.9u). */
function signLabelWidth(kind) {
  if (!signLabelWidths.has(kind)) { const g = document.createElement('canvas').getContext('2d'); g.font = '700 66px Arial, sans-serif';
    signLabelWidths.set(kind, Math.min(4.9, g.measureText(transitionLabels[kind] ?? '').width / 100)); }
  return signLabelWidths.get(kind);
}
/** Tangent-space rectangles of the HUD parts (and the far sign's label) that sit over the notes right now. */
function hudRects(view) {
  const out = [];
  for (const it of [...(run.glanceParts ?? []), run.feedbackPart]) {
    if (!it?.alive || it.removing || it.hidden || !it.root.enabled || (it.fade ?? 1) < 0.05) continue;
    const c = view(it.root.getPosition()); if (!c) continue;
    const s = it.root.getLocalScale().x * it.inner.getLocalScale().x / c.z, fb = it === run.feedbackPart;
    const pad = fb ? 84 * TEXT_PAD * s : 0;
    const w = (fb ? Math.min(it.w, feedbackWidth(it.feedbackLabel ?? '')) : it.w) * s / 2 + pad, h = (it.h ?? it.w) * s / 2 + pad;
    out.push({ x0: c.x - w, x1: c.x + w, y0: c.y - h, y1: c.y + h });
  }
  // The sign itself stays under the notes (a note in front of the far sign covers it: tools/sign-checks.mjs), but its
  // caption (TURN LEFT …, drawn 2u below the centre of the 8.4u art) is text: a note behind it fades like the hit word.
  const sign = run.world?.sign;
  if (sign?.e.enabled && sign.kind && sign.rect) {
    // Sign units: the art square is 8.4u; the themed icon scale shrinks the ink (label included) toward the centre.
    const u = sign.rect.size / 8.4 * transitionIconScale(sign.theme ?? 'aqua'), p = sign.e.getPosition().clone(), up = sign.e.up.clone().mulScalar(2 * u);
    const c = view(p.sub(up));
    if (c) {
      const pad = 0.5 * u / c.z, w = signLabelWidth(sign.kind) / 2 * u / c.z + pad, h = 0.4 * u / c.z + pad;
      // centre: only a note whose centre is over the caption fades; a note over the disc art stays drawn over it.
      out.push({ x0: c.x - w, x1: c.x + w, y0: c.y - h, y1: c.y + h, centre: true });
    }
  }
  return out;
}
/** Fraction (0..1) of a note quad (half size `half` m at world `p`) that lies behind one of the HUD rects. */
function hudCover(view, rects, p, half) {
  if (!rects.length) return 0;
  const c = view(p); if (!c) return 0;
  const r = half / c.z;
  let cover = 0;
  for (const q of rects) {
    if (q.centre) { if (c.x >= q.x0 && c.x <= q.x1 && c.y >= q.y0 && c.y <= q.y1) cover = 1; continue; }
    const ox = Math.max(0, Math.min(c.x + r, q.x1) - Math.max(c.x - r, q.x0)), oy = Math.max(0, Math.min(c.y + r, q.y1) - Math.max(c.y - r, q.y0));
    cover = Math.max(cover, ox * oy / (4 * r * r));
  }
  return cover;
}
function placeNotes(kit, dt) {
  const w = run.world; if (!w) return;
  const speed = run.paused ? 0 : 3.2;
  w.trackMat.setParameter('uScroll', (run.t * speed / 15) % 1);
  w.trackMat.setParameter('uAlpha', run.paused ? 0.55 : 1);
  const view = viewer(kit), hud = hudRects(view);
  for (const n of w.notes) {
    let z = n.z0 + ((run.t * speed) % 15.2);
    if (z > -1.2) z -= 15.2;
    // run.noteProbe (E2E/shots only): pins the second note (right hand, orange) at a world point, e.g. in front of the far sign.
    const probe = n === w.notes[1] ? run.noteProbe : null;
    if (probe) n.e.setPosition(probe.x, probe.y, probe.z); else n.e.setPosition(n.x, n.y, z);
    const k = probe?.size ?? 0.24; n.e.setLocalScale(k, k, 1);
    const mi = n.e.render.meshInstances[0];
    const m = run.mode === 'boxing' ? w.kinds.boxing[n.hand] : w.kinds.flow[n.hand + n.dir];
    if (mi.material !== m) mi.material = m;
    // The notes freeze and the world dims on Pause; a note behind a HUD part fades (a third covered = fully faded).
    const under = Math.min(1, hudCover(view, hud, n.e.getPosition(), k / 2) * 3);
    mi.setParameter('uAlpha', (run.paused ? 0.45 : 1) * (1 - (1 - NOTE_UNDER_HUD) * under));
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
      rr(g, 18, y, W - 36, 128, 18); g.fillStyle = 'rgba(46,201,207,0.12)'; g.fill(); g.lineWidth = strokeWidth(2); g.strokeStyle = C.lagoon; g.stroke();
      coverDisc(g, cover(s.cover), 58, y + 36, 24);
      T(g, s.title, 94, y + 32, { size: 21, max: 300 }); T(g, s.artist, 94, y + 54, { size: 14, weight: 400, max: 300 });
      const tx = 32, tw = W - 64, ty = y + 72, th = 12, fx = tx + tw * progress;
      rr(g, tx, ty, tw, th, th / 2); g.fillStyle = 'rgba(11,69,102,0.08)'; g.fill(); g.lineWidth = strokeWidth(1.2); g.strokeStyle = 'rgba(11,69,102,0.45)'; g.stroke();
      const fg = g.createLinearGradient(0, ty, 0, ty + th); fg.addColorStop(0, '#FFF1C4'); fg.addColorStop(0.45, C.sun); fg.addColorStop(1, '#F2B640');
      rr(g, tx + 1.5, ty + 1.5, Math.max(4, fx - tx - 1.5), th - 3, (th - 3) / 2); g.fillStyle = fg; g.fill();
      g.beginPath(); g.arc(fx, ty + th / 2, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = strokeWidth(1.4); g.strokeStyle = C.ink; g.stroke();
      T(g, difficultyName(run.level), 32, y + 112, { size: 13, weight: 400, max: 50 });
      for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(92 + k * 26, y + 107, 9, 0, 7); if (k < run.level) { g.fillStyle = C.sun; g.fill(); } g.lineWidth = strokeWidth(1.3); g.strokeStyle = 'rgba(11,69,102,0.6)'; g.stroke(); }
      T(g, `${fmt(s.sec * progress)} / ${s.length}`, W - 32, y + 112, { size: 15, weight: 400, align: 'right' });
      y += 136;
    } else {
      const done = i < cur;
      if (done) { g.save(); g.strokeStyle = C.lagoon; g.lineWidth = strokeWidth(2.2); g.beginPath(); g.arc(40, y + 22, 10, 0, 7); g.stroke(); g.restore(); glyph(g, 'check', 40, y + 22, 6); }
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
    g.beginPath(); g.arc(tx + tw * songProgress(), ty + 7, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = strokeWidth(1.4); g.strokeStyle = C.ink; g.stroke();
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
  C: { name: 'Effort', rows: (b) => [['Difficulty', difficultyName(b.last.level)], ['Moves this song', String(b.last.moves)], ['Active time', fmt(Math.round(b.last.sec * 0.92))]] },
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
    g.lineWidth = strokeWidth(8); g.strokeStyle = 'rgba(11,69,102,0.12)'; g.beginPath(); g.arc(cx, cy, r - 4, 0, 7); g.stroke();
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
      if (i === run.song) { g.lineWidth = strokeWidth(1.4); g.strokeStyle = C.ink; g.stroke(); }
    }
    // stats for the song just finished: the chosen mock option
    hairline(g, 26, 284, W - 52);
    const opt = STATS[run.statsOption];
    T(g, `Last song: ${p.songs[run.song - 1].title}`, 32, 316, { size: 17, max: W - 310 });
    T(g, opt.name, W - 32, 316, { size: 14, weight: 400, align: 'right', color: SOFT, max: 240 });
    opt.rows(b).forEach(([k, v], i) => {
      const cx2 = 32 + i * ((W - 64) / 3);
      T(g, k, cx2, 352, { size: 15, weight: 400, color: SOFT, max: (W - 64) / 3 - 16 });
      if (v === null) for (let d = 0; d < 5; d++) { g.beginPath(); g.arc(cx2 + 10 + d * 26, 386, 9, 0, 7); if (d < b.last.level) { g.fillStyle = C.sun; g.fill(); } g.lineWidth = strokeWidth(1.3); g.strokeStyle = 'rgba(11,69,102,0.6)'; g.stroke(); }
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
// shared kit presenters (@aerobeat/web-ui/screens), so themes and Light/Dark colours apply.
// ---------------------------------------------------------------------------------------------
// World-space HUD plates: score and signs stand in the gameplay world BEHIND the highway's far end
// (z -16), all on one world plane (z -20). They are ordinary kit panels placed by camera depth, so
// flat view keeps the design-frame composition while VR sees large real plates ~20 m away.
// Derrick 22:58: LARGE. Plates are 900 design units wide (the shared Playing presenter's score plate).
const HUD_Z = -20;
// Sign bottom stays above the horizon (y 470) so far notes (y 1.0-1.45 m, below eye height) never cover it.
const HUD = { sign: { x: 800, y: 300, w: 900, h: 250 } }; // V6 sign art fills the height; ends above the hit-feedback band
/** Camera depth at which design point (sx, sy) lands on world plane z (default HUD_Z). */
const depthAtZ = (ctx, sx, sy, z = HUD_Z) => z / ctx.rayAt(sx, sy).z;
// Hit feedback (Derrick 23:58): the shared Playing presenter places the word near the note lane's far end (z -14),
// drawn after the notes. The host keeps its timing: FB.life is the pop/hold/fade lifetime.
const FB = { life: 0.5 };
function majoritySide(xs) {
  const left = xs.filter(x => x < 0).length, right = xs.filter(x => x > 0).length;
  return left > xs.length / 2 ? 'left' : right > xs.length / 2 ? 'right' : null;
}
/** Notes judged so far: one note crosses the hit line every 1.9 m of travel (stand-in highway, 3.2 m/s). */
const hitCount = () => Math.max(0, Math.floor((run.t * 3.2 - 1.8) / 1.9) + 1);
/** The current transition-sign cue from the mock schedule (6 s slots): lane changes (Pro VR modifier on)
 * alternate left/right every other slot; Boxing (and Mixed's Boxing half) shows a switch-stance cue in one
 * slot of four; otherwise the mode sign (flow/boxing). Returns { kind, start } (start = cue start, s). */
export function signCueAt(t, { mode = 'flow', lane = 'off' } = {}) {
  const slot = Math.floor(Math.max(0, t) / 6), kind = signKindAt(slot, mode, lane);
  // A cue that continues into the next slot keeps its clock (restarting it every 6 s snapped a mid-swing
  // Flow sign back to open): start is the first slot of the run of that kind. A new kind starts at 0, as V6 does.
  let first = slot;
  while (first > 0 && signKindAt(first - 1, mode, lane) === kind) first--;
  return { kind, start: first * 6 };
}
/** The sign kind of one 6 s schedule slot. */
function signKindAt(slot, mode, lane) {
  const t = slot * 6;
  const kindMode = mode === 'mixed' ? (Math.floor(t / 12) % 2 ? 'boxing' : 'flow') : mode === 'boxing' ? 'boxing' : 'flow';
  if ((lane === '90' || lane === '360') && slot % 2 === 1) return Math.floor(t / 12) % 2 === 1 ? 'right' : 'left';
  if (kindMode === 'boxing' && slot % 4 === 2) return 'stance';
  return kindMode;
}
// Gameplay modifiers are Pro (Derrick 08:06): non-Pro plays without lane changes.
const currentSign = () => signCueAt(run.t, { mode: run.mode, lane: isPaid() ? state.prefs?.modifiers?.lane : 'off' });
/** Approved V6 sign theme for the active menu theme (variants share their base theme's sign). */
const signTheme = () => ({ 'frutiger-aqua': 'aqua', 'winter-holidays': 'winter', 'new-years': 'newyear' }[String(state.theme ?? '').split('--')[0]] ?? 'aqua');
/** Sign canvas size (px): the art is square (the V6 frame disc fills it); ~2x its flat on-screen size. */
const SIGN_PX = 512;
/** Places the world sign on the HUD plane: design rect HUD.sign, art square = its height, centre on z HUD_Z. */
function placeSign(kit) {
  // Grow upward in VR to preserve the lower rim's clearance above the notes.
  const r = kit.metrics.id === 'vr' ? { x: 800, y: 245, h: 360 } : HUD.sign;
  const s = run.world.sign, ctx = kit.ctx, d = depthAtZ(ctx, r.x, r.y), size = r.h * ctx.pxAt(d);
  s.e.setPosition(ctx.worldAt(r.x, r.y, d)); s.e.setRotation(ctx.cameraRotation); s.e.setLocalScale(size, size, 1);
  s.rect = { x: r.x, y: r.y, w: r.h, h: r.h, z: s.e.getPosition().z, size };
}
/** Paints the current cue into the reused sign canvas when its kind, theme or elapsed time changed; called every
 * frame while playing, so the motion follows the song clock continuously (run.t: Pause freezes it). */
function drawSign(force = false) {
  const s = run.world?.sign; if (!s) return;
  const cue = currentSign(), theme = signTheme(), elapsed = Math.max(0, run.t - cue.start);
  if (!force && s.drawn && s.drawn.kind === cue.kind && s.drawn.theme === theme && s.drawn.elapsed === elapsed) return;
  s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.clearRect(0, 0, SIGN_PX, SIGN_PX);
  drawTransitionSign(s.g, cue.kind, elapsed, theme, { width: SIGN_PX, height: SIGN_PX, loop: true });
  s.tex.upload();
  s.kind = cue.kind; s.theme = theme; s.drawn = { kind: cue.kind, theme, elapsed, start: cue.start, t: run.t }; s.draws++;
}
// Playing HUD body: the kit's shared Playing presenter (@aerobeat/web-ui/screens createPlayingScreen). This host keeps the
// song/score clocks, the mock hit sequence and its pop/fade (tickFeedback), glance, the world, notes and the V6 sign;
// tick() pushes the formatted facts through playingModel() and the presenter repaints only what changed.
const FB_TONE = { Miss: 'muted', Good: 'text' };
function playingModel() {
  const p = run.playlist, s = p.songs[run.song], k = songProgress(), fb = run.fbView;
  run.videoFrame = video.frame(s, run.t, run.playing && !run.paused);
  return {
    playlistId: p.id, songId: `${p.id}:${run.song}`, title: s.title, artist: s.artist ?? null,
    mode: run.mode, playfield: run.playfield, time: `${fmt(s.sec * k)} / ${s.length}`,
    artwork: cover(s.cover), videoFrame: run.videoFrame ?? null, progress: k,
    // Difficulty name (Easy … Expert+) beside the five dots (Derrick Dec 7 18:46).
    difficulty: { label: difficultyName(run.level), dots: [0, 1, 2, 3, 4].map(d => d < run.level) },
    scoreLabel: 'SCORE', score: (run.shownScore ?? run.score).toLocaleString('en-US'), comboLabel: 'Combo', combo: String(hitCount()), multiplier: `×${run.combo}`,
    feedback: fb ? { label: fb.label, side: fb.side, visible: fb.visible, tone: FB_TONE[fb.label] ?? 'highlight', opacity: fb.opacity, scale: fb.scale } : null,
    // Resting glance 0.85 (critic r4 185): at 0.55 the plate went see-through over bright water and its text was unreadable.
    glance: { panelOpacity: run.glance ?? GLANCE_REST, pauseOpacity: run.glance ?? GLANCE_REST },
    pause: { label: 'Pause workout', enabled: true, disabled: false }, busy: false, disabled: false,
  };
}
function buildPlayingV2(ctx) {
  const { kit, nav } = ctx;
  // The approved V6 transition sign (C4/Derrick 18:11), painted by the shared kit's drawTransitionSign onto the
  // gameplay world's sign quad (ensureWorld): same place and angular size as the HUD plane, behind the note
  // spawn (z -16.4), drawn before the notes. Kind comes from the mock schedule; it animates every frame with
  // the seconds elapsed since its cue started.
  placeSign(kit); drawSign(true);
  run.hitN = hitCount(); run.fb = null; run.fbView = null; run.glance = null; run.shownScore = run.score; run.playingKey = null;
  // Project the sample highway edges at the first note's approach plane.
  const half = run.world.highway.half / kit.ctx.pxAt(-run.world.notes[0].z0);
  run.playfield = { left: 800 - half, right: 800 + half };
  const screen = mountScreen(ctx, createPlayingScreen, { model: playingModel(), actions: { pause: () => pause(nav) } });
  const find = key => screen.parts.find(it => it.key === key);
  run.playingScreen = screen;
  // Note fading behind HUD panels (hudRects) and glance read the presenter's live parts.
  run.feedbackPart = find('hud-feedback');
  run.glanceParts = [find('hud-panel'), find('hud-song-panel'), find('hud-pause')].filter(Boolean);
  run.redraw = run.redrawScore = null;
  return screen.parts;
}

function restartSong(nav) { run.t = 0; run.score = run.songStartScore; run.combo = 1; run.paused = false; nav.go('play', {}, {}); }
function nextSong(nav) {
  run.skipped = true;
  if (run.song >= run.playlist.songs.length - 1) { finish(nav); return; }
  run.song++; run.t = 0; run.songStartScore = run.score; run.paused = false; nav.go('play', {}, {});
}
function exitConfirm(nav, back) { nav.go('confirm', { ...EXIT_CONFIRM, retainGameplayView: true, onYes: () => { run.between = null; finish(nav, true); }, onNo: back }); }
// Pause body: the kit's shared Pause presenter (@aerobeat/web-ui/screens createPauseScreen). This host maps the
// mock run/playlist/score/audio facts into its model and owns every outcome: Resume/Restart/Next change the run,
// Recalibrate opens Pause › Recalibrate, Exit confirms, and the audio steps (0..10, step 2, Settings › Audio's
// state.audio) are applied here before the presenter is updated. The pause top bar stays host chrome (main.js).
const AUDIO_STEP = 2, AUDIO_MAX = 10;
const PAUSE_AUDIO = [['music', 'Music'], ['sfx', 'Sound Effects']];
const pauseControl = label => ({ label, enabled: true, disabled: false });
function pauseModel() {
  const p = run.playlist, s = p.songs[run.song];
  return {
    playlist: { id: p.id, name: p.name },
    song: { id: `${p.id}:${run.song}`, title: s.title, artist: s.artist ?? null, artwork: cover(s.cover),
      time: `${fmt(run.t)} / ${s.length}`, position: `Song ${run.song + 1} of ${p.songs.length}`, progress: songProgress() },
    pausedLabel: 'Paused', score: run.score.toLocaleString('en-US'),
    controls: { resume: pauseControl('Resume'), restartSong: pauseControl('Restart song'), nextSong: pauseControl('Next song'),
      recalibrate: pauseControl('Recalibrate'), exitWorkout: pauseControl('Exit workout') },
    channels: PAUSE_AUDIO.map(([id, label]) => ({ id, label, value: String(state.audio[id]), enabled: true, disabled: false,
      canDecrease: state.audio[id] > 0, canIncrease: state.audio[id] < AUDIO_MAX })),
    busy: false, disabled: false,
  };
}
function buildPausedV2(ctx) {
  const { nav } = ctx;
  const audio = (id, d) => { state.audio[id] = Math.max(0, Math.min(AUDIO_MAX, state.audio[id] + d)); screen.update(pauseModel()); };
  const screen = mountScreen(ctx, createPauseScreen, { model: pauseModel(), actions: {
    resume: () => { run.paused = false; nav.go('play', {}, {}); },
    restartSong: () => restartSong(nav),
    nextSong: () => nextSong(nav),
    recalibrate: () => nav.go('pause-calibration', {}, {}),
    exitWorkout: () => exitConfirm(nav, () => nav.go('pause', {}, {})),
    decreaseAudio: id => audio(id, -AUDIO_STEP),
    increaseAudio: id => audio(id, AUDIO_STEP),
  } });
  return screen.parts;
}
// Pause > Recalibrate reuses the one-time calibration panel, then returns to Pause after the lock.
function buildPauseCalibration(ctx) {
  const { nav } = ctx, owner = nav.params;
  const here = () => nav.current === 'pause-calibration' && nav.params === owner;
  const subtitle = state.input === 'vr' ? CALIBRATION_VR_COPY : '';   // webcam: no subtitle (Derrick Dec 7 18:46)
  const calibration = mockCalibrationPanel(ctx, { title: 'Recalibrate', subtitle,
    onLock: () => { if (here()) state.calibrated = true; },
    onCelebrated: () => { if (here()) setTimeout(() => { if (here() && calibration.ring.done) nav.go('pause', {}, {}); }, 1000); } });
  return calibration.parts;
}

// Between / loading the next song: next title, a progress bar with percentage that fills over a few
// seconds (mock), then a short ready countdown. An error state offers Retry, Skip song and Exit.
const LOAD_S = 3, READY_S = 5;
function betweenRecord(phase = 'loading', progress = 0) { return { phase, progress, left: READY_S, hold: false }; }
/** Formatted status copy for each Between phase. */
function betweenCopy(b) {
  const error = b.phase === 'error';
  return { label: error ? 'Couldn\u2019t load the next song.' : b.phase === 'ready' ? `Ready · starting in ${Math.ceil(b.left)}` : 'Loading next song…',
    percent: `${Math.round(b.progress * 100)}%`, progress: b.progress,
    hint: error ? 'Check your connection, then try again or skip this song.' : b.phase === 'ready' ? 'Start now, or the song starts by itself.' : 'Starts by itself when the song is ready.' };
}
const betweenControl = (label, on) => ({ label, enabled: on, disabled: !on });
function betweenModel() {
  const p = run.playlist, b = run.between, next = p.songs[run.song], last = b.last, opt = STATS[run.statsOption];
  return {
    playlistId: p.id, phase: b.phase, heading: 'Up next', positionLabel: `Song ${run.song + 1} of ${p.songs.length} · ${p.name}`,
    song: { id: `${p.id}:${run.song}`, title: next.title, subtitle: `${next.artist} · ${next.length}`, artwork: cover(next.cover) },
    status: betweenCopy(b),
    lastSong: last ? { heading: `Last song: ${p.songs[run.song - 1]?.title ?? ''}`, group: opt.name,
      stats: opt.rows(b).map(([label, value], i) => ({ id: `${run.statsOption}${i}`, label, value })) } : null,
    controls: b.phase === 'error'
      ? { retry: betweenControl('Retry', true), skipSong: betweenControl('Skip song', true), exitWorkout: betweenControl('Exit workout', true) }
      : { startNow: betweenControl('Start now', b.phase === 'ready'), exitWorkout: betweenControl('Exit workout', true) },
    busy: false, disabled: false,
  };
}
// Between body: the kit's shared Between presenter (@aerobeat/web-ui/screens createBetweenScreen). The host keeps the
// mock load/ready countdown (tickBetweenV2), Retry/Skip/Start/Exit outcomes and the Demo statistics choices.
function buildBetweenV2(ctx) {
  const { nav } = ctx, b = run.between;
  const back = () => nav.go('between', {}, {});
  const screen = mountScreen(ctx, createBetweenScreen, { model: betweenModel(), actions: {
    startNow: () => startNext(nav),
    retry: () => { Object.assign(b, betweenRecord('loading', 0)); back(); },
    skipSong: () => skipBetween(nav),
    exitWorkout: () => exitConfirm(nav, back),
  } });
  [['A', 'Workout'], ['B', 'Streak & score'], ['C', 'Effort']].forEach(([option, label]) => demoAction({ name: 'stats-' + option, label: `Between songs · ${label}`, group: 'Workout',
    onSelect: () => { run.statsOption = option; back(); } }));
  run.redrawBetween = () => screen.update(betweenModel());
  return screen.parts;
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
  if (state.input === 'mouse') return nav.go('between');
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
/** Mock transition-sign schedule (e2e compares the live sign kind with it). */
window.__mlSignCueAt = signCueAt;
/** Read-only probe of the current run (shots, E2E). */
window.__mlRun = run;

/** A confirm card: question, Yes (accent) and Cancel. */
function buildConfirm({ kit, nav, params }) {
  if (V2) {
    // Confirm card (Home v2): the kit's shared Workout confirmation presenter. The route owns the operation:
    // Yes runs params.onYes, Cancel runs params.onNo (or goes back).
    const control = label => ({ label, enabled: true, disabled: false });
    // Use the existing kit overlay material policy without changing the shared presenter.
    const modalKit = nav.gameplayOverlay ? new Proxy(kit, { get(target, key) {
      if (key === 'add') return spec => target.add({ ...spec, overlay: true, order: spec.kind === 'panel' ? 450 : 451 });
      return Reflect.get(target, key);
    } }) : kit;
    return mountScreen({ ...arguments[0], kit: modalKit }, createWorkoutConfirmationScreen, {
      model: { title: params.title ?? null, body: params.body ?? null, cancel: control('Cancel'), confirm: control(params.yes ?? 'Yes'), busy: false, disabled: false },
      actions: { cancel: () => (params.onNo ? params.onNo() : nav.back()), confirm: () => params.onYes() },
    }).parts;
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

// Results body (Home v2): the kit's shared Results presenter (@aerobeat/web-ui/screens createResultsScreen). The host
// formats the mock run's stats and account/friend lines; Play again restarts the same playlist and Home leaves the
// workout. With Home v2's shared bars their Home is the way back, so the Home capability is omitted there.
function resultsModel({ params, sharedBars }) {
  const p = run.playlist, partial = params.quit || run.skipped || run.rewound;
  const minutes = Math.round(p.songs.slice(0, Math.ceil(params.played)).reduce((a, s) => a + s.sec, 0) / 60 * (params.quit ? 0.8 : 1));
  return {
    playlistId: p.id, title: p.name,
    status: partial ? 'Partial run: only the sections you played count.' : 'Playlist done. Great work!',
    stats: [
      { id: 'score', label: 'Score', value: run.score.toLocaleString('en-US'), emphasis: true },
      { id: 'minutes', label: 'Minutes', value: String(minutes) },
      { id: 'accuracy', label: 'Accuracy', value: '91%' },
      { id: 'calories', label: 'Calories (est.)', value: String(Math.round(minutes * 8.5)) },
      { id: 'songs', label: 'Songs', value: `${Math.floor(params.played)} of ${p.songs.length}` },
      { id: 'streak', label: 'Streak', value: `${state.streak + 1} days` },
    ],
    accountLine: signedIn() ? `Athlete score +12 → ${state.score + 12}` : 'Sign in to keep your athlete score',
    friendLine: signedIn() && state.friends === 'some' ? `You beat ${FRIENDS[0].handle.split('#')[0]}'s best on ${p.name}` : null,
    playAgain: { available: true },
    ...(sharedBars ? {} : { home: { available: true } }),
    busy: false, disabled: false,
  };
}
function buildResultsV2(ctx) {
  const { nav } = ctx, p = run.playlist;
  return mountScreen(ctx, createResultsScreen, { model: resultsModel(ctx), actions: {
    home: () => { run.world.root.enabled = false; nav.home(); },
    playAgain: () => { gameplay.start(p, run.mode); nav.go('play', {}, {}); },
  } }).parts;
}
function buildResults({ kit, nav, params }) {
  if (V2) return buildResultsV2(arguments[0]);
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
    if (state.input === 'mouse') return false;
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
    confirm: { build: buildConfirm, strip: false, back: (p) => (p.backTo ?? ['home-v2', { panel: 'home' }]) },
    results: { build: (a) => { run.world && (run.world.root.enabled = false); return buildResults(a); }, back: () => ['home-v2', { panel: 'home' }] },
  },
  /** Called every frame by main.js: the song clock, score, notes, panel redraws, glance fade. */
  tick(kit, nav, dt) {
    if (nav.current !== 'play' || !run.world?.root.enabled) {
      if (run.playing && run.paused && nav.current === 'pause') video.frame(run.playlist.songs[run.song], run.t, false);
      else video.release();
      run.videoFrame = null;
    }
    if (!run.world || !run.world.root.enabled) return;
    run.world.sign.e.enabled = V2 && nav.current === 'play';
    if (run.playing && !run.paused && nav.current === 'play') {
      run.t += dt * (window.__mlFast ?? 1);
      run.score += Math.round(dt * 900 * (window.__mlFast ?? 1)); run.combo = 1 + Math.floor((run.t % 20) / 5);
      const s = run.playlist.songs[run.song];
      if (run.t >= s.sec) { songDone(nav); return; }
      run.redrawT = (run.redrawT ?? 0) - dt;
      if (run.redrawT <= 0) { run.redraw?.(); run.redrawT = 0.5; }
      if (V2) {
        run.scoreT = (run.scoreT ?? 0) - dt;
        if (run.scoreT <= 0) { run.shownScore = run.score; run.scoreT = 0.25; }
        drawSign();
        const n = hitCount();
        if (n !== run.hitN) {
          run.hitN = n;
          const notes = run.world.notes, note = notes[(n - 1) % notes.length];
          // The autoplay sample lands each note on time; no scripted judgment rotation.
          run.fb = note ? { label: 'Great', side: majoritySide([note.x]), age: 0 } : null;
        }
      }
      // glance: the panel is semi-transparent until a pointer is over it
      const over = (run.glanceParts ?? []).some((it) => it.target?.hover);
      const fly = Boolean(window.__mlHudFocus);
      if (V2) run.glance = over || fly ? 1 : GLANCE_REST;
      else for (const it of run.glanceParts ?? []) it.fade = over || fly ? 1 : 0.5;
    }
    if (V2 && nav.current === 'play') {
      tickFeedback(dt);
      // Push a new Playing snapshot only when a displayed fact changed (the presenter re-measures on every update).
      const model = playingModel(), key = JSON.stringify({ ...model, artwork: run.song, videoFrame: Boolean(model.videoFrame) });
      if (model.videoFrame || key !== run.playingKey) { run.playingKey = key; run.playingScreen?.update(model); }
    }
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
 * FB.life (0.5 s). `run.feedbackHold` (shots) freezes one label fully visible. Host state only: the shared
 * Playing presenter paints run.fbView (label, visibility, opacity, scale) on the next model update.
 */
function tickFeedback(dt) {
  const hold = run.feedbackHold;
  if (['Great', 'Good', 'Almost', 'Miss'].includes(hold)) run.fb = { label: hold, side: majoritySide(run.feedbackNotes ?? []), age: 0.2 };
  else if (run.fb) run.fb.age += dt;
  const fb = run.fb, on = Boolean(fb) && fb.age < FB.life;
  if (!on) { run.fb = null; run.fbView = run.fbView && { ...run.fbView, visible: false, opacity: 0 }; return; }
  const k = Math.min(1, fb.age / 0.12), c = 1.70158;
  const pop = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);   // ease-out-back
  run.fbView = { label: fb.label, side: fb.side, visible: Boolean(fb.side), scale: 0.6 + 0.4 * pop,
    opacity: fb.age < 0.3 ? 1 : Math.max(0, 1 - (fb.age - 0.3) / (FB.life - 0.3)) };
}
function finishDemo({ nav }) {
  return demoAction({ name: 'finish-playlist', label: 'Workout · Playlist completed', onSelect: () => finish(nav) });
}
