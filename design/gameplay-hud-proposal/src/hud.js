// Gameplay HUD panel: layout proposal mock, revision 2 (Bead aerobeat-web-assembly-3r8t.4). NOT game code.
// Applies Derrick's gameplay panel review (.plans/2026-12-01-athlete-score.md, "Gameplay panel review").
//
// The shared menu runtime runs the real theme (sky, place, surroundings), hidden as during gameplay
// (menu.setHidden(true)). On top of it this page draws:
//   - the playfield: AeroBeat's real gameplay GLBs (track, arrow, any-note, bomb, saber) pinned by
//     aerobeat-web-renderer (gameplayAssets, release 0.0.13), placed by the renderer's own scene model
//     (buildGameplaySceneModel) and tinted the way the renderer tints them (only `note_fill` takes the
//     note colour; the theme sets only the left/right note colours and the playfield colour);
//   - the gameplay panel, drawn per theme:
//       frutiger-aero: the theme's frosted panel glass (FS_PANEL) and its Aero icon buttons
//         (aeroIconButton from @aerobeat/theme-frutiger-aero/parts);
//       frutiger-aqua: the theme's own clear glass slab around a white mat, glass bubbles as buttons.
//
// Query: ?theme=aero|aqua &mode=2d|vr|closeup &state=playing|paused|stepup|results
//        &focus=auto|idle|on &layout=auto|full|compact &ui=0 (no demo bar, for screenshots)
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '../../../src/menu/index.js';
import { buildGameplaySceneModel, defaultRendererThemeTokens, defaultRendererTuning } from '../../../../aerobeat-web-renderer/src/gameplay-scene-model.js';
import { gameplayAssets, gameplayAssetReleaseVersion, gameplayAssetMaterialRole } from '../../../../aerobeat-web-renderer/src/gameplay-assets.js';
import { rr, makeCanvas } from './draw.js';

const q = new URLSearchParams(location.search);
const THEME = q.get('theme') === 'aqua' ? 'aqua' : 'aero';
const MODE = ['vr', 'closeup'].includes(q.get('mode')) ? q.get('mode') : '2d';
let STATE = ['paused', 'stepup', 'results'].includes(q.get('state')) ? q.get('state') : 'playing';
let FOCUS = ['idle', 'on'].includes(q.get('focus')) ? q.get('focus') : 'auto';
const LAYOUT_Q = q.get('layout') ?? 'auto';
const DEG = Math.PI / 180;
const BASE = new URL('./', document.baseURI);
const meta = (n, d) => document.querySelector(`meta[name="${n}"]`)?.content ?? d;

// Theme modules are separate chunks (each loads its own sky, fonts and art next to the page).
const theme = THEME === 'aqua' ? (await import('./aqua.js')) : (await import('./aero.js'));
const { FONT, C } = theme;

// ---------------------------------------------------------------------------------------------
// Sample data: playlist "Morning Mix", song 2 of 4 at 45%, level 3 of 5, live song score + combo.
// The athlete score is not shown during play; its change shows on the results card.
// ---------------------------------------------------------------------------------------------
const DATA = {
  playlist: 'Morning Mix', current: 1, progress: 0.45, level: 3, levels: 5,
  songScore: 12480, combo: 8, maxCombo: 24, levelReached: 4, athlete: { before: 47, after: 49 },
  songs: [
    { title: 'Numb', artist: 'Linkin Park', dur: '3:07', cover: 'map-linkin-park-2.jpg' },
    { title: 'Reach for the Stars', artist: 'Sonic Colors', dur: '3:38', at: '1:38', cover: 'map-sonic-18.jpg' },
    { title: 'Home Town', artist: 'Akari Kaida', dur: '2:51', cover: 'map-Mega Man-3.jpg' },
    { title: 'Castle of Glass', artist: 'Linkin Park', dur: '3:25', cover: 'map-linkin-park-12.jpg' },
  ],
};
const fmt = (n) => n.toLocaleString('en-US');

// ---------------------------------------------------------------------------------------------
// Menu runtime + theme (hidden, as during gameplay)
// ---------------------------------------------------------------------------------------------
const coversBase = new URL(meta('aerobeat-covers', 'content/covers/'), BASE);
const menu = await createMenu({
  pc, canvas: document.getElementById('c'), theme: theme.default, content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path.replace(/^covers\//, ''), coversBase).href,
});
mountVrButton(menu);
menu.setHidden(true);
const ctx = menu.context;
const app = ctx.app;
globalThis.__faProbe?.freeze(true);
await theme.ready?.(ctx);
const covers = await Promise.all(DATA.songs.map((s) => ctx.loadImage(new URL(s.cover, coversBase).href)));

// ---------------------------------------------------------------------------------------------
// Layouts (design px). full: 2D desktop and VR (VR is wider: five buttons). compact: phone portrait.
// ---------------------------------------------------------------------------------------------
const BUTTONS = { '2d': ['pause', 'calibrate', 'volume', 'fullscreen'], vr: ['pause', 'calibrate', 'volume', 'recenter', 'exitvr'], results: ['next', 'replay'] };
const LABEL = { pause: 'Pause', resume: 'Resume', calibrate: 'Calibrate', volume: 'Volume', fullscreen: 'Full screen', recenter: 'Recenter', exitvr: 'Exit VR', next: 'Next song', replay: 'Replay' };
function layout(variant, set) {
  if (variant === 'compact') {
    const W = 374, P = 16, TILE = 50;
    return { variant, set, W, P, H: 226, TILE, btnY: 126, labelY: 204, rows: null, active: { y: 8, h: 112 } };
  }
  const W = set === 'vr' ? 560 : 452, P = 26, TILE = 62;
  return { variant, set, W, P, H: 506, TILE, btnY: 382, labelY: 476,
    rows: [{ y: 78, h: 44 }, { y: 128, h: 138 }, { y: 272, h: 44 }, { y: 322, h: 44 }] };
}
/** Button centres: equal cells across the inner width, so every tile keeps the panel padding P. */
function buttonCells(L, list) {
  const cw = (L.W - 2 * L.P) / Math.max(list.length, 4);
  const x0 = L.W / 2 - cw * list.length / 2;
  return list.map((b, i) => ({ b, cx: x0 + cw * (i + 0.5), cw }));
}

// ---------------------------------------------------------------------------------------------
// Canvas helpers and the icon set
// ---------------------------------------------------------------------------------------------
function text(g, s, x, y, { size = 18, weight = 700, color = C.ink, align = 'left', max = 9999, shadow = theme.TEXT_SHADOW } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${FONT}`;
  let t = s;
  if (g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); t += '…'; }
  g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillStyle = color;
  if (shadow) { g.shadowColor = shadow; g.shadowBlur = 5; g.shadowOffsetY = 1.2; }
  g.fillText(t, x, y);
  const w = g.measureText(t).width;
  g.restore();
  return w;
}
function cover(g, img, x, y, s, r) {
  g.save(); rr(g, x, y, s, s, r); g.clip();
  if (img) { const k = Math.max(s / img.width, s / img.height); g.drawImage(img, x + (s - img.width * k) / 2, y + (s - img.height * k) / 2, img.width * k, img.height * k); }
  else { g.fillStyle = '#7FB6E8'; g.fillRect(x, y, s, s); }
  g.restore();
}
// ---------------------------------------------------------------------------------------------
// Panel content: one painter for both themes. The theme supplies colours, the frost patch (aero:
// a denser frost behind text) or mat (aqua: the theme's white mat), chips, level steps and buttons.
// ---------------------------------------------------------------------------------------------
const kindOf = (b, state) => (b === 'pause' && state === 'paused' ? 'resume' : b);
function scoreCombo(g, L, right, base, size) {
  // top right: the song's score and the combo multiplier
  const cw = theme.chip(g, `x${DATA.combo}`, right, base - size * 0.92, { size: size * 0.6, align: 'right' });
  text(g, fmt(DATA.songScore), right - cw - 10, base, { size, align: 'right' });
}
function levelSteps(g, x0, cy, state, dx = 24, r = 8) {
  for (let k = 0; k < DATA.levels; k++) theme.step(g, x0 + k * dx, cy, r, k < DATA.level, state === 'stepup' && k === DATA.level - 1);
  if (state === 'stepup') theme.chip(g, 'Level up', x0 + (DATA.levels - 1) * dx + 18, cy - 11, { size: 12, gold: true });
}
function timeline(g, x, y, w, state) { theme.timeline(g, x, y, w, 10, DATA.progress, state !== 'paused'); }

function paintFull(g, L, state) {
  const { W, P } = L;
  const T = (s, x, y, o) => text(g, s, x, y, o);
  if (state === 'results') return paintResultsFull(g, L);
  theme.patch(g, P - 8, 12, W - 2 * P + 16, 54, 16);                         // header
  const tw = T(DATA.playlist, P, 48, { size: 25 });
  if (state === 'paused') theme.chip(g, 'Paused', P + tw + 10, 30, { size: 13, gold: true });
  scoreCombo(g, L, W - P, 48, 25);
  theme.patch(g, P - 8, L.rows[0].y - 2, W - 2 * P + 16, L.rows[3].y + L.rows[3].h - L.rows[0].y + 4, 16);   // list
  DATA.songs.forEach((s, i) => {
    const { y, h } = L.rows[i];
    if (i !== DATA.current) {
      const done = i < DATA.current;
      if (done) theme.tick(g, P + 12, y + 22); else T(String(i + 1), P + 12, y + 28, { size: 15, color: C.soft, align: 'center' });
      cover(g, covers[i], P + 32, y + 7, 30, 7);
      T(s.title, P + 74, y + 21, { size: 17, color: done ? C.soft : C.ink, max: W - 2 * P - 130 });
      T(s.artist, P + 74, y + 38, { size: 12.5, weight: 600, color: C.soft, max: W - 2 * P - 130 });
      T(s.dur, W - P - 4, y + 28, { size: 14, weight: 600, color: C.soft, align: 'right' });
      return;
    }
    theme.activeRow(g, P - 6, y, W - 2 * P + 12, h);
    cover(g, covers[i], P + 8, y + 12, 56, 10);
    T(s.title, P + 76, y + 36, { size: 21, max: W - 2 * P - 90 });
    T(s.artist, P + 76, y + 58, { size: 14, weight: 600, color: C.soft, max: W - 2 * P - 90 });
    timeline(g, P + 8, y + 80, W - 2 * P - 16, state);
    T('Level', P + 8, y + 122, { size: 14, weight: 600, color: C.soft });
    levelSteps(g, P + 66, y + 117, state);
    T(`${s.at} / ${s.dur}`, W - P - 8, y + 122, { size: 14, weight: 600, color: C.soft, align: 'right' });
  });
  buttonLabels(g, L, state);
}
function paintResultsFull(g, L) {
  const { W, P } = L, s = DATA.songs[DATA.current];
  const T = (t, x, y, o) => text(g, t, x, y, o);
  theme.patch(g, P - 8, 12, W - 2 * P + 16, 54, 16);
  T('Song complete', P, 48, { size: 25 });
  scoreCombo(g, L, W - P, 48, 25);
  theme.patch(g, P - 8, 78, W - 2 * P + 16, 288, 16);
  cover(g, covers[DATA.current], P + 4, 92, 64, 10);
  T(s.title, P + 82, 118, { size: 21, max: W - 2 * P - 90 });
  T(s.artist, P + 82, 142, { size: 14, weight: 600, color: C.soft });
  const line = (label, value, y) => { T(label, P + 4, y, { size: 16, weight: 600, color: C.soft }); T(value, W - P - 4, y, { size: 18, align: 'right' }); };
  line('Song score', fmt(DATA.songScore), 190);
  line('Best combo', `x${DATA.maxCombo}`, 220);
  line('Level reached', `${DATA.levelReached} of ${DATA.levels}`, 250);
  // the athlete score change: the only place it shows around a song
  theme.activeRow(g, P - 6, 270, W - 2 * P + 12, 88);
  T('Athlete score', P + 10, 302, { size: 16, weight: 600, color: C.soft });
  T(`${DATA.athlete.before}  →  ${DATA.athlete.after}`, P + 10, 342, { size: 32 });
  theme.chip(g, `+${DATA.athlete.after - DATA.athlete.before}`, W - P - 12, 300, { size: 22, gold: true, align: 'right' });
  buttonLabels(g, L, 'results');
}
function paintCompact(g, L, state) {
  const { W, P } = L, s = DATA.songs[DATA.current];
  const T = (t, x, y, o) => text(g, t, x, y, o);
  theme.patch(g, P - 8, 8, W - 2 * P + 16, 110, 14);
  if (state === 'results') {
    T('Song complete', P, 32, { size: 18 });
    scoreCombo(g, L, W - P, 32, 18);
    T('Athlete score', P, 70, { size: 14, weight: 600, color: C.soft });
    T(`${DATA.athlete.before}  →  ${DATA.athlete.after}`, P, 102, { size: 26 });
    theme.chip(g, `+${DATA.athlete.after - DATA.athlete.before}`, W - P, 78, { size: 18, gold: true, align: 'right' });
  } else {
    cover(g, covers[DATA.current], P, 14, 42, 8);
    T(s.title, P + 52, 32, { size: 16, max: W - 2 * P - 160 });
    T(state === 'paused' ? 'Paused' : s.artist, P + 52, 50, { size: 12.5, weight: 600, color: state === 'paused' ? C.accentInk : C.soft, max: 150 });
    scoreCombo(g, L, W - P, 38, 18);
    timeline(g, P, 70, W - 2 * P, state);
    T('Level', P, 106, { size: 13, weight: 600, color: C.soft });
    levelSteps(g, P + 50, 101, state, 21, 7);
    T(`${s.at} / ${s.dur}`, W - P, 106, { size: 13, weight: 600, color: C.soft, align: 'right' });
  }
  buttonLabels(g, L, state);
}
function buttonLabels(g, L, state) {
  const list = state === 'results' ? BUTTONS.results : BUTTONS[L.set];
  for (const { b, cx } of buttonCells(L, list)) {
    const kind = kindOf(b, state);
    const size = L.variant === 'compact' ? 12 : 13.5, accent = kind === 'resume' || kind === 'next';
    if (theme.button) theme.button(g, kind, cx, L.btnY, L.TILE, LABEL[kind], size, accent);   // aero: the theme's icon button, label included
    else text(g, LABEL[kind], cx, L.labelY, { size, weight: 700, align: 'center' });            // aqua: 3D bubble buttons, label in the mat
  }
}
function paint(L, state) {
  return makeCanvas(L.W, L.H, (g) => { theme.mat?.(g, L); (L.variant === 'compact' ? paintCompact : paintFull)(g, L, state); });
}

// ---------------------------------------------------------------------------------------------
// The playfield: AeroBeat's real gameplay GLBs at the renderer's own scene-model positions
// ---------------------------------------------------------------------------------------------
const gpScene = theme.gameplay;   // { noteColors: {left, right}, playfieldColor }
const containers = {};
let gameplayLayer = null, hudLayer = null;
// Gameplay draws after the theme world on its own layer (depth cleared, as the renderer's gameplay
// layers sit after the host world); the panel draws last, over everything.
function ensureLayers() {
  if (!hudLayer) {
    gameplayLayer = new pc.Layer({ name: 'Gameplay', opaqueSortMode: pc.SORTMODE_MATERIALMESH, transparentSortMode: pc.SORTMODE_BACK2FRONT });
    gameplayLayer.clearDepthBuffer = true;
    hudLayer = new pc.Layer({ name: 'Hud', opaqueSortMode: pc.SORTMODE_MANUAL, transparentSortMode: pc.SORTMODE_MANUAL });
    hudLayer.clearDepthBuffer = true;
    app.scene.layers.push(gameplayLayer); app.scene.layers.push(hudLayer);
    ctx.camera.camera.layers = [...ctx.camera.camera.layers, gameplayLayer.id, hudLayer.id];
  }
  return { gameplay: gameplayLayer, hud: hudLayer };
}
async function loadGlb(id) {
  const a = gameplayAssets.find((x) => x.id === id);
  const url = new URL(`${gameplayAssetReleaseVersion}/${a.path}`, new URL(meta('aerobeat-gameplay-assets', 'assets/gameplay/'), BASE)).href;
  return new Promise((ok, fail) => app.assets.loadFromUrl(url, 'container', (err, asset) => (err ? fail(new Error(`${id}: ${err}`)) : ok(asset.resource))));
}
const hex3 = (h) => { const c = new pc.Color(); c.fromString(h); return c; };
function instance(id, parent, { color = null, alpha = 1, order = 20 } = {}) {
  const e = containers[id].instantiateRenderEntity({ castShadows: false, receiveShadows: false });
  parent.addChild(e);
  for (const r of e.findComponents('render')) { r.layers = [gameplayLayer.id]; }
  for (const r of e.findComponents('render')) for (const mi of r.meshInstances) {
    const src = mi.material, m = src.clone(), role = gameplayAssetMaterialRole(id, src.name);
    // the renderer's applyAssetAppearance: tintable fills take the colour (emissive 0.32x); outlines stay
    if (color && (role === 'note_fill' || role === 'guard_fill')) { const c = hex3(color); m.diffuse.copy(c); m.emissive.set(c.r * 0.32, c.g * 0.32, c.b * 0.32); }
    if (color && role === 'saber_blade_tint') { const c = hex3(color); m.diffuse.copy(c); m.emissive.copy(c); m.useLighting = false; }
    if (id === 'track/blue-glass-v1' && src.name === 'mat/blue_glass') m.diffuse.lerp(m.diffuse.clone(), hex3(gpScene.playfieldColor), 0.35);   // the theme's playfield colour
    if (alpha < 1) { m.opacity *= alpha; m.blendType = pc.BLEND_NORMAL; m.depthWrite = false; }
    m.update(); mi.material = m; mi.drawOrder = order;
  }
  return e;
}
async function buildPlayfield() {
  await Promise.all(['track/blue-glass-v1', 'directional-arrow/rounded-outline-v1', 'any-note/outlined-circle-v1', 'bomb/urchin-v1', 'flow-saber/flow-saber-v1']
    .map(async (id) => { containers[id] = await loadGlb(id); }));
  // the hosted renderer's lighting (renderer-facade attachHosted): sRGB output, ambient and a key light
  ctx.camera.camera.gammaCorrection = pc.GAMMA_SRGB;
  app.scene.ambientLight = new pc.Color(0.85, 0.88, 0.95);
  const light = new pc.Entity('gameplay-light', app);
  light.addComponent('light', { type: 'directional', color: new pc.Color(1, 1, 1), intensity: 2, castShadows: false });
  light.setEulerAngles(50, 25, 0);
  app.root.addChild(light);
  // presentation space -> metres as in hosted Flow VR (xrRendererRig with xrModeCalibration "flow":
  // 0.6 m lanes, hit plane 0.9 m ahead, shoulders 1.4 m): root scale 0.6 at (0, 0.8, -0.9)
  gameplayLayer = ensureLayers().gameplay;
  const world = new pc.Entity('gameplay-world', app);
  app.root.addChild(world);
  // flat views: the renderer's canonical flat camera (0.05, 1, 5 WU; defaultGameplayCameraPose) lands on
  // the menu's design eye (1.6 m), so the 2D framing matches the game's flat view
  const placeWorld = () => { if (menu.xr.active) world.setPosition(0, 0.8, -0.9); else world.setPosition(-0.03, 1.0, -3.0); };
  world.setLocalScale(0.6, 0.6, 0.6); placeWorld(); menu.xr.onChange(placeWorld);
  const t = (id, hand, cell, ms, direction) => ({ id, kind: 'flow', hand, family: 'flow', cell, cells: [], lane: null, beatCenterMs: ms, direction, appearanceColor: gpScene.noteColors[hand] });
  const frame = { presentation: 'flow', nowMs: 0, timingWindowBeforeMs: 120, timingWindowAfterMs: 240, targets: [
    t('n1', 'left', 5, 450, 'down'), t('n2', 'right', 6, 700, 'right'), t('n3', 'left', 9, 1050, null), t('n4', 'right', 2, 1300, 'up-left'),
    t('n5', 'left', 4, 1650, 'left'), t('n6', 'right', 7, 1900, 'down'),
    { id: 'b1', kind: 'bomb', hand: 'left', family: 'bomb', cell: 10, cells: [], lane: null, beatCenterMs: 1200, direction: null },
  ] };
  const model = buildGameplaySceneModel(frame, defaultRendererThemeTokens, defaultRendererTuning);
  for (const o of model.objects) {
    if (o.kind !== 'icon' && o.kind !== 'track') continue;
    if (!containers[o.assetId]) continue;
    const e = instance(o.assetId, world, { color: o.kind === 'icon' ? o.appearanceColor : null, order: o.kind === 'track' ? 12 : 30 });
    e.setLocalPosition(o.position.x, o.position.y, o.position.z);
    e.setLocalScale(o.scale.x, o.scale.y, o.scale.z);
    e.setLocalEulerAngles(0, 0, o.rotationZRad / DEG);
  }
  // the sabers (scale 2 as in the default Flow equipment config), held mid-swing
  for (const [hand, x, y, z, ex, ez] of [['left', -1.7, 0.4, -1.2, 70, 25], ['right', 1.7, 0.3, -1.2, 70, -25]]) {
    const s = instance('flow-saber/flow-saber-v1', world, { color: gpScene.noteColors[hand], order: 40 });
    s.setLocalPosition(x, y, z); s.setLocalScale(2, 2, 2); s.setLocalEulerAngles(ex, 0, ez);
  }
}

// ---------------------------------------------------------------------------------------------
// Panels: one root per (layout, state); switching state only toggles roots
// ---------------------------------------------------------------------------------------------
const roots = new Map();
let current = null;
function panelFor(variant, set, state) {
  const key = `${variant}/${set}/${state}`;
  if (!roots.has(key)) {
    const L = layout(variant, set);
    const root = ctx.entity('hud-' + key);
    const handle = theme.buildPanel({ pc, ctx, root, L, canvas: paint(L, state), state, buttons: buttonCells(L, state === 'results' ? BUTTONS.results : BUTTONS[set]).map((c) => ({ ...c, kind: kindOf(c.b, state) })) });
    for (const r of root.findComponents('render')) r.layers = [ensureLayers().hud.id];
    roots.set(key, { root, L, handle, key });
  }
  return roots.get(key);
}
function variantNow() {
  if (menu.xr.active) return 'full';
  if (LAYOUT_Q === 'full' || LAYOUT_Q === 'compact') return LAYOUT_Q;
  return innerWidth / innerHeight < 0.8 ? 'compact' : 'full';
}
function place(p) {
  const { root, L } = p;
  const cam = ctx.camera.camera;
  if (menu.xr.active) {
    // VR: world-locked lower-left of the athlete, turned to face the head
    const b = -55 * DEG, dist = 1.3, height = 0.95, px = 0.00115;
    const rigPos = menu.rig.getPosition();
    const pos = new pc.Vec3(rigPos.x + Math.sin(b) * dist, height, rigPos.z - Math.cos(b) * dist);
    const eye = new pc.Vec3(rigPos.x, 1.6, rigPos.z), toEye = eye.clone().sub(pos).normalize();
    root.setPosition(pos); root.lookAt(pos.clone().sub(toEye));
    root.setLocalScale(px, px, px);
    return;
  }
  // flat: screen-aligned, placed in CSS px
  const w = innerWidth, h = innerHeight, d = 1.5;
  const pxW = 2 * d * Math.tan(cam.fov / 2 * DEG) / h;       // metres per CSS px at depth d
  let k, cx, cy;
  if (MODE === 'closeup') { k = Math.min((h - 60) / L.H, (w - 40) / L.W); cx = w / 2; cy = h / 2; }
  else if (L.variant === 'compact') { k = w / (L.W + 16); cx = w / 2; cy = h - 8 * k - L.H * k / 2; }
  else { k = h / 1080 * 0.86; cx = 28 * k + L.W * k / 2; cy = h - 24 * k - L.H * k / 2; }
  root.setPosition(cam.screenToWorld(cx, cy, d));
  root.setRotation(ctx.camera.getRotation());
  root.setLocalScale(pxW * k, pxW * k, pxW * k);
  // correct the scale by the panel's measured on-screen width (any aspect, any fov fit)
  const m = root.getWorldTransform(), a = cam.worldToScreen(m.transformPoint(new pc.Vec3(-L.W / 2, 0, 0))), b = cam.worldToScreen(m.transformPoint(new pc.Vec3(L.W / 2, 0, 0)));
  const measured = Math.abs(b.x - a.x), want = L.W * k;
  if (measured > 1) { const f = pxW * k * want / measured; root.setLocalScale(f, f, f); }
}
function show() {
  const set = menu.xr.active ? 'vr' : '2d';
  const next = panelFor(variantNow(), set, STATE);
  for (const p of roots.values()) p.root.enabled = p === next;
  current = next;
  place(next);
  window.__hudKey = next.key;
}

// ---------------------------------------------------------------------------------------------
// Visibility: VR fades to ~15% unless gazed at (cone) or pointed at (controller ray);
// 2D/webcam stays at ~45% unless the cursor (or a wrist marker) is over it.
// ---------------------------------------------------------------------------------------------
const ALPHA_IDLE = { vr: 0.15, flat: 0.45 }, GAZE_CONE_DEG = 20;
let pointer = null, alpha = 1, focused = false;
addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerleave', () => { pointer = null; });
const lp = new pc.Vec3(), wp = new pc.Vec3();
function overPanel(p, sx, sy) {
  const m = p.root.getWorldTransform(), { W, H } = p.L;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]]) {
    m.transformPoint(lp.set(x, y, 0), wp);
    const s = ctx.camera.camera.worldToScreen(wp);
    x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y);
  }
  return sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1;
}
function rayHits(p, o, d) {
  const m = p.root.getWorldTransform(), c = p.root.getPosition(), n = p.root.forward;
  const den = d.dot(n); if (Math.abs(den) < 1e-5) return false;
  const t = c.clone().sub(o).dot(n) / den; if (t <= 0) return false;
  const hit = o.clone().add(d.clone().mulScalar(t));
  const inv = m.clone().invert(); inv.transformPoint(hit, lp);
  return Math.abs(lp.x) <= p.L.W / 2 && Math.abs(lp.y) <= p.L.H / 2;
}
function focusNow(p) {
  if (FOCUS !== 'auto') return FOCUS === 'on';
  if (menu.xr.active) {
    const camE = ctx.camera, f = camE.forward, to = p.root.getPosition().clone().sub(camE.getPosition()).normalize();
    if (Math.acos(Math.max(-1, Math.min(1, f.dot(to)))) / DEG < GAZE_CONE_DEG) return true;     // gaze cone
    for (const s of app.xr.input.inputSources) if (s.targetRayMode === 'tracked-pointer' && rayHits(p, s.getOrigin(), s.getDirection())) return true;   // controller ray
    return false;
  }
  return pointer ? overPanel(p, pointer.x, pointer.y) : false;
}
app.on('update', (dt) => {
  if (!current) return;
  focused = focusNow(current);
  const target = focused ? 1 : (menu.xr.active ? ALPHA_IDLE.vr : ALPHA_IDLE.flat);
  alpha = FOCUS === 'auto' ? alpha + (target - alpha) * (1 - Math.exp(-dt / 0.12)) : target;
  current.handle.setAlpha(alpha);
  window.__hudAlpha = alpha; window.__hudFocused = focused;
  if (menu.xr.active) app.renderNextFrame = true;
});
// VR: trigger while pointing at the panel steps through the demo states
const STATES = ['playing', 'paused', 'stepup', 'results'];
app.xr?.input?.on('select', (src) => {
  if (current && rayHits(current, src.getOrigin(), src.getDirection())) setState(STATES[(STATES.indexOf(STATE) + 1) % STATES.length]);
});

function setState(s) { STATE = s; show(); syncBar(); }
function setFocus(f) { FOCUS = f; syncBar(); }

// ---------------------------------------------------------------------------------------------
// Demo bar (hidden with ?ui=0): theme, state, visibility, layout. Enter VR is the runtime's button.
// ---------------------------------------------------------------------------------------------
const bar = document.getElementById('bar');
function syncBar() {
  if (!bar) return;
  for (const b of bar.querySelectorAll('button[data-state]')) b.classList.toggle('on', b.dataset.state === STATE);
  for (const b of bar.querySelectorAll('button[data-focus]')) b.classList.toggle('on', b.dataset.focus === FOCUS);
}
if (bar && q.get('ui') !== '0') {
  bar.hidden = false;
  for (const a of bar.querySelectorAll('a[data-theme]')) { const u = new URLSearchParams(location.search); u.set('theme', a.dataset.theme); a.href = '?' + u; a.classList.toggle('on', a.dataset.theme === THEME); }
  for (const a of bar.querySelectorAll('a[data-layout]')) { const u = new URLSearchParams(location.search); u.set('layout', a.dataset.layout); a.href = '?' + u; a.classList.toggle('on', a.dataset.layout === LAYOUT_Q); }
  bar.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    if (t.dataset.state) setState(t.dataset.state);
    if (t.dataset.focus) setFocus(t.dataset.focus);
  });
  syncBar();
}

if (MODE !== 'closeup') await buildPlayfield();
show();
addEventListener('resize', () => current && show());
menu.xr.onChange(() => { show(); });

window.__menu = menu;
window.__hud = { show, setState, setFocus, layout, roots, get current() { return current; } };
await new Promise((ok) => { const t = () => (menu.moving ? requestAnimationFrame(t) : ok()); t(); });
window.__hudReady = true;
