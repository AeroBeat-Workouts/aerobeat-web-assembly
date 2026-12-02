// AeroBeat component gallery: one UI component at a time, at real size, for approval on a flat
// screen and in VR. NOT game code.
//
// The shared menu runtime runs the frutiger-aero theme for the place (its panorama, meadow and
// lagoon), the camera and WebXR; its menu targets, wrist markers and ambient bubbles are hidden
// every frame. The frutiger-aqua theme is loaded into the same context too, so its shaders, art,
// wrist marker and sky are available (and its sea can be the backdrop). Each component comes from
// registry.js and stands alone 1.75 m in front of a 1.6 m eye.
//
// Theme kit entries (registry entries with `view`, from kit/entries.js) are built with the runtime's
// theme context and keep their own world placement (snow around the athlete, aurora and fireworks
// in the north sky); the flat camera pitches to their view.pitch and the backdrop turns to night.
//
// Content is generic (parts/content.js): no real band, game or song names, no cover art.
//
// Query: ?id=<entry id> &state=<state> &bg=aero|aqua|night &zoom=1|2|4 &turn=1 (turntable on)
import * as pc from 'playcanvas';
import { createMenu, prepareMenuContent } from '@aerobeat/menu';
import frutigerAero from '@aerobeat/theme-frutiger-aero';
import aquaTheme from '@aerobeat/theme-aqua';
import { makeShaders, NB } from '@aerobeat/theme-aero/shaders.js';
import { lib, makeCanvas, plainMat, DEG } from './parts/lib.js';
import { registry } from './registry.js';
import { GENERIC_CONTENT, genericCover } from './parts/content.js';

const Q = new URLSearchParams(location.search);
const EYE = 1.6, DIST = 1.75;
const errors = [];
const report = (where, e) => { const msg = `${where}: ${e?.stack ?? e}`; errors.push(msg); console.error(msg); showError(msg); };

// ---------------------------------------------------------------------------------------------
// The place: the shared runtime with frutiger-aero; the menu itself is hidden every frame.
// ---------------------------------------------------------------------------------------------
const coversBase = new URL('../hand-ui/assets/', location.href);
const coverUrl = (p) => new URL(p, coversBase).href;
const canvas = document.getElementById('c');
const menu = await createMenu({ pc, canvas, theme: frutigerAero, content: GENERIC_CONTENT, coverUrl });
const designPitch = menu.context.camera.getLocalEulerAngles().x, designFar = menu.context.camera.camera.farClip;
const ctx = menu.context, app = menu.app;
const targetRoots = new Set(menu.targets.map((o) => o.root));
const keep = new Set(['athlete', 'sky', 'exit-vr']);
const runtimeWrists = app.root.children.filter((e) => e.name === 'wrist');
// everything the aero theme put in the world goes in one group, so the backdrop can switch
const aeroWorld = new pc.Entity('cg-aero-world'); app.root.addChild(aeroWorld);
for (const e of [...app.root.children]) {
  if (e === aeroWorld || keep.has(e.name) || targetRoots.has(e) || runtimeWrists.includes(e)) continue;
  e.reparent(aeroWorld);
}
const ambient = aeroWorld.children.filter((e) => ['bubble', 'drop', 'pop-ring'].includes(e.name));

// The aqua theme in the same context: its shaders, art, wrist and its place (sea and glass shapes).
const before = new Set(app.root.children);
await aquaTheme.load(ctx);
aquaTheme.environment.build(ctx);
const aquaWorld = new pc.Entity('cg-aqua-world'); app.root.addChild(aquaWorld);
for (const e of [...app.root.children]) if (!before.has(e) && e !== aquaWorld) e.reparent(aquaWorld);
aquaWorld.enabled = false;
const skyMi = app.root.findByName('sky').render.meshInstances[0];
const aeroSkyMat = skyMi.material;
const aquaSkyMat = aquaTheme.environment.sky.material(ctx);

// lib: what component builders share (parts/lib.js)
lib.pc = pc;
const sun = { bearing: 7, elev: 48 };
lib.aero.SH = makeShaders({ SUNDIR: { x: Math.sin(sun.bearing * DEG) * Math.cos(sun.elev * DEG), y: Math.sin(sun.elev * DEG), z: -Math.cos(sun.bearing * DEG) * Math.cos(sun.elev * DEG) } });
lib.aqua.sky = aquaSkyMat.getParameter('uSky')?.data ?? null;
lib.aqua.skyLo = aquaSkyMat.getParameter('uSkyLo')?.data ?? null;
lib.content = { lists: prepareMenuContent(GENERIC_CONTENT, coverUrl), art: [[genericCover(1)], [genericCover(2)]], songs: [3, 4, 5].map(genericCover) };
const THEMES = {
  [frutigerAero.id]: frutigerAero,
  [aquaTheme.id]: aquaTheme,
};
lib.themes = THEMES;
/** Theme kit palettes (no theme object loaded): name for the approval line. */
const KIT_THEMES = { 'winter-holidays': 'Winter Holidays (theme kit)', 'new-years': "New Year's (theme kit)" };

// The night backdrop for the theme kit (the kit preview's minimal night sky: gradient and stars).
const NIGHT_SKIES = {
  'winter-holidays': { zen: [0.03, 0.06, 0.18], hor: [0.13, 0.20, 0.42], ground: [0.10, 0.14, 0.27] },
  'new-years': { zen: [0.01, 0.02, 0.08], hor: [0.07, 0.09, 0.24], ground: [0.05, 0.06, 0.13] },
};
const nightSkyMat = new pc.ShaderMaterial({ uniqueName: 'cg-night-sky', attributes: { aPosition: pc.SEMANTIC_POSITION }, vertexGLSL: `
attribute vec3 aPosition;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec3 vWorld;
void main(){ vec4 w = matrix_model * vec4(aPosition, 1.0); vWorld = w.xyz; gl_Position = matrix_viewProjection * w; }`, fragmentGLSL: `
uniform vec3 view_position; uniform vec3 uZen, uHor, uGround;
varying vec3 vWorld;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(vWorld - view_position);
  if (d.y < 0.0) { gl_FragColor = vec4(mix(uHor, uGround, smoothstep(0.0, 0.2, -d.y)), 1.0); return; }
  vec3 col = mix(uHor, uZen, pow(smoothstep(0.0, 0.7, d.y), 0.7));
  vec2 g = vec2(atan(d.x, -d.z), asin(d.y)) * 160.0;
  float s = hash(floor(g));
  float star = 1.0 - smoothstep(0.08, 0.2, length(fract(g) - 0.5));
  col += vec3(0.85, 0.9, 1.0) * step(0.9965, s) * star * smoothstep(0.05, 0.3, d.y) * (0.5 + 0.5 * fract(s * 91.0));
  gl_FragColor = vec4(col, 1.0);
}` });
nightSkyMat.depthTest = false; nightSkyMat.depthWrite = false; nightSkyMat.cull = pc.CULLFACE_NONE;
function setNightPalette(name) {
  const s = NIGHT_SKIES[name] ?? NIGHT_SKIES['winter-holidays'];
  nightSkyMat.setParameter('uZen', s.zen); nightSkyMat.setParameter('uHor', s.hor); nightSkyMat.setParameter('uGround', s.ground);
  nightSkyMat.update();
}
setNightPalette('winter-holidays');

// ---------------------------------------------------------------------------------------------
// The stage: 1.75 m in front of the 1.6 m eye, +Z toward the athlete; `turn` is the turntable.
// ---------------------------------------------------------------------------------------------
const stage = new pc.Entity('cg-stage'); app.root.addChild(stage);
stage.setPosition(0, EYE, -DIST);
stage.lookAt(0, EYE, -2 * DIST);           // -Z away from the athlete, so +Z faces them
const turn = new pc.Entity('cg-turn'); stage.addChild(turn);
const gctx = {
  pc, app, lib, canvas, stage: turn,
  /** The stage itself (does not turn with the turntable). */
  stageFixed: stage,
  /** The theme context of the shared runtime (worldAt, pxAt, menuPlace, entity, addRender, mesh, quad, texture, loadImage). */
  theme: ctx,
  /** World height of the stage centre (m). */
  stageY: EYE, distance: DIST,
  get time() { return ctx.time; },
  get headPosition() { return ctx.headPosition; },
  get xr() { return ctx.xr; },
  camera: ctx.camera,
};

// ---------------------------------------------------------------------------------------------
// DOM: the list, the controls, the state buttons and the approval line
// ---------------------------------------------------------------------------------------------
const $ = (s) => document.querySelector(s);
const listEl = $('#list-items'), statesEl = $('#states'), approvalEl = $('#approval'), errEl = $('#errors');
function showError(msg) { if (!errEl) return; errEl.hidden = false; errEl.textContent += msg.split('\n')[0] + '\n'; }
const themeLabel = (id) => { const t = THEMES[id]; return t ? `${t.name} ${t.themeVersion}` : KIT_THEMES[id] ?? id; };
{
  let group = null;
  registry.forEach((e, i) => {
    if (e.group !== group) { group = e.group; const h = document.createElement('h2'); h.textContent = group; listEl.appendChild(h); }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'item'; b.dataset.id = e.id;
    b.innerHTML = `<span class="n"></span><span class="t"></span>`;
    b.querySelector('.n').textContent = e.name; b.querySelector('.t').textContent = THEMES[e.theme]?.name ?? e.theme;
    b.addEventListener('click', () => select(i));
    listEl.appendChild(b);
  });
}

// ---------------------------------------------------------------------------------------------
// Selection and states
// ---------------------------------------------------------------------------------------------
let cur = null;                          // { index, entry, inst, state }
let turntable = Q.get('turn') === '1', yaw = 0, zoom = +(Q.get('zoom') ?? 0) || 0;
function select(index, state = null) {
  index = (index + registry.length) % registry.length;
  if (cur) {
    try { cur.inst.dispose?.(); } catch (e) { report(cur.entry.id + ' dispose', e); }
    if (cur.inst.root?.parent) cur.inst.root.destroy();      // a kit component's dispose() destroys its own root
  }
  const entry = registry[index];
  yaw = 0; turn.setLocalEulerAngles(0, 0, 0);
  // a theme kit entry (it has `view`) is built with the runtime's theme context and keeps its own world placement
  const kit = Boolean(entry.view);
  if (kit) setNightPalette(entry.theme);
  applyBackdrop(entry.backdrop ?? (kit ? 'night' : null));
  ctx.camera.camera.farClip = Math.max(designFar, entry.farClip ?? 0);
  let inst;
  try {
    inst = kit ? entry.build(ctx, { palette: entry.theme }) : entry.build(gctx);
    if (!kit && inst.root.parent !== turn) { if (inst.root.parent) inst.root.reparent(turn); else turn.addChild(inst.root); }
  } catch (e) { report(entry.id + ' build', e); inst = { root: new pc.Entity('cg-broken'), setState() {}, dispose() {} }; turn.addChild(inst.root); }
  cur = { index, entry, inst, state: null };
  for (const b of listEl.querySelectorAll('.item')) b.classList.toggle('on', b.dataset.id === entry.id);
  listEl.querySelector(`.item[data-id="${entry.id}"]`)?.scrollIntoView({ block: 'nearest' });
  statesEl.textContent = '';
  for (const s of entry.states) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.dataset.state = s;
    b.addEventListener('click', () => setState(s));
    statesEl.appendChild(b);
  }
  approvalEl.innerHTML = '';
  for (const [k, v] of [['Component', entry.name], ['Theme', themeLabel(entry.theme)], ['Status', entry.status ?? 'candidate'], ...(entry.note ? [['Note', entry.note]] : [])]) {
    const s = document.createElement('span'); s.innerHTML = `<b></b> `; s.querySelector('b').textContent = k + ':'; s.append(v); approvalEl.appendChild(s);
  }
  const act = $('#action');
  act.hidden = !inst.action; act.textContent = inst.actionLabel ?? 'Action';
  setState(state && entry.states.includes(state) ? state : entry.states[0]);
  history.replaceState(null, '', `?id=${entry.id}`);
  updateVrLabel();
}
function setState(s) {
  if (!cur) return;
  try { cur.inst.setState(s); } catch (e) { report(`${cur.entry.id} setState(${s})`, e); }
  cur.state = s;
  for (const b of statesEl.querySelectorAll('button')) b.classList.toggle('on', b.dataset.state === s);
  updateVrLabel();
}
const stepState = (k) => { if (cur) { const st = cur.entry.states; setState(st[(st.indexOf(cur.state) + k + st.length) % st.length]); } };

// controls
let backdrop = 'aero', userBackdrop = 'aero';
/** Shows a backdrop: the frutiger-aero place, the frutiger-aqua sea, or the theme kit's night sky. */
function applyBackdrop(b) {
  backdrop = ['aqua', 'night'].includes(b) ? b : b === 'aero' ? 'aero' : userBackdrop;
  aeroWorld.enabled = backdrop === 'aero'; aquaWorld.enabled = backdrop === 'aqua';
  skyMi.material = backdrop === 'aqua' ? aquaSkyMat : backdrop === 'night' ? nightSkyMat : aeroSkyMat;
  for (const el of document.querySelectorAll('[data-bg]')) el.classList.toggle('on', el.dataset.bg === backdrop);
}
/** The Sky buttons: the reviewer's choice, kept across components (a kit entry still opens on night). */
function setBackdrop(b) { userBackdrop = ['aqua', 'night'].includes(b) ? b : 'aero'; applyBackdrop(userBackdrop); }
function setZoom(z) {
  zoom = z;
  for (const el of document.querySelectorAll('[data-zoom]')) el.classList.toggle('on', +el.dataset.zoom === z);
}
function setTurntable(on) { turntable = on; $('#turntable').classList.toggle('on', on); }
for (const el of document.querySelectorAll('[data-bg]')) el.addEventListener('click', () => setBackdrop(el.dataset.bg));
for (const el of document.querySelectorAll('[data-zoom]')) el.addEventListener('click', () => setZoom(+el.dataset.zoom));
$('#action').addEventListener('click', () => { try { cur?.inst.action?.(); } catch (e) { report(cur.entry.id + ' action', e); } });
$('#turntable').addEventListener('click', () => setTurntable(!turntable));
$('#turn-l').addEventListener('click', () => { setTurntable(false); yaw -= 45; });
$('#turn-r').addEventListener('click', () => { setTurntable(false); yaw += 45; });
$('#turn-0').addEventListener('click', () => { setTurntable(false); yaw = 0; });
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if (e.key === 'ArrowDown') { select(cur.index + 1); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { select(cur.index - 1); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { stepState(1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { stepState(-1); e.preventDefault(); }
  else if (e.key === ' ') { cur?.inst.action?.(); e.preventDefault(); }
});
// pointer on the canvas: components may take a click or a drag (the spinner)
canvas.addEventListener('pointerdown', (e) => {
  if (!cur?.inst.pointer) return;
  const r = canvas.getBoundingClientRect();
  cur.inst.pointer('down', e.clientX - r.left, e.clientY - r.top);
  const move = (ev) => cur?.inst.pointer?.('move', ev.clientX - r.left, ev.clientY - r.top);
  const up = (ev) => { cur?.inst.pointer?.('up', ev.clientX - r.left, ev.clientY - r.top); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
});

// Enter VR (local-floor; the runtime falls back to local). Shown only where immersive VR is available.
const vrBtn = $('#vr');
const syncVr = () => { vrBtn.hidden = !menu.xr.available && !menu.xr.active; vrBtn.textContent = menu.xr.active ? 'Exit VR' : 'Enter VR'; };
vrBtn.addEventListener('click', (e) => { e.stopPropagation(); (menu.xr.active ? menu.xr.exit() : menu.xr.enter()).catch((err) => console.warn('VR:', err.message)); });
menu.xr.onChange(syncVr); syncVr();

// ---------------------------------------------------------------------------------------------
// VR controls: side arrows step between components (trigger, or thumbstick left/right); the label
// between them shows the component and state (trigger on it, or thumbstick up/down, steps the
// state). A trigger anywhere else runs the component's action (pop, flick).
// ---------------------------------------------------------------------------------------------
const vrUi = new pc.Entity('cg-vr-ui'); stage.addChild(vrUi);
vrUi.setLocalPosition(0, -0.42, 0.05);
function uiQuad(name, w, h, x, draw, S = 3) {
  const e = new pc.Entity(name); vrUi.addChild(e);
  const c = makeCanvas(w * 1000, h * 1000, draw, S);
  const tex = ctx.texture(c, { mips: true });
  const m = plainMat(tex, { depthTest: false });
  ctx.addRender(e, ctx.quad, m, 180);
  e.setLocalScale(w, h, 1); e.setLocalPosition(x, 0, 0);
  return { e, m, tex, c, w, h, draw };
}
const disc = (dir) => (g) => {
  const r = 45;
  g.beginPath(); g.arc(50, 50, r, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
  g.lineWidth = 5; g.strokeStyle = '#0B4566'; g.stroke();
  g.beginPath(); g.moveTo(50 - dir * 12, 28); g.lineTo(50 + dir * 14, 50); g.lineTo(50 - dir * 12, 72);
  g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
};
const arrows = [uiQuad('cg-prev', 0.1, 0.1, -0.42, disc(-1)), uiQuad('cg-next', 0.1, 0.1, 0.42, disc(1))];
const label = uiQuad('cg-label', 0.62, 0.1, 0, () => {});
function updateVrLabel() {
  if (!cur) return;
  const c = label.c, g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(3, 3);
  g.beginPath(); g.roundRect(3, 3, 614, 94, 47); g.fillStyle = 'rgba(255,255,255,0.88)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#0B4566'; g.stroke();
  g.fillStyle = '#0B4566'; g.textAlign = 'center';
  g.font = '700 30px system-ui, sans-serif'; g.fillText(`${cur.entry.name}`, 310, 44, 580);
  g.font = '500 24px system-ui, sans-serif'; g.fillText(`${cur.index + 1}/${registry.length} · ${themeLabel(cur.entry.theme)} · state: ${cur.state ?? ''}`, 310, 78, 580);
  label.tex.setSource(c);
}
const inv = new pc.Mat4(), lo = new pc.Vec3(), ld = new pc.Vec3();
/** Whether a world ray (o, d) passes through a unit quad entity (with a little slack). */
function rayHits(e, o, d, pad = 1.25) {
  inv.copy(e.getWorldTransform()).invert();
  inv.transformPoint(o, lo); inv.transformVector(d, ld);
  if (Math.abs(ld.z) < 1e-6) return false;
  const t = -lo.z / ld.z;
  if (t <= 0) return false;
  const x = lo.x + ld.x * t, y = lo.y + ld.y * t;
  return Math.abs(x) <= 0.5 * pad && Math.abs(y) <= 0.5 * pad;
}
menu.xr.onPress((o, d) => {
  if (!cur || !menu.xr.active) return;
  if (rayHits(arrows[0].e, o, d)) select(cur.index - 1);
  else if (rayHits(arrows[1].e, o, d)) select(cur.index + 1);
  else if (rayHits(label.e, o, d, 1.05)) stepState(1);
  else { try { cur.inst.action?.(); } catch (e) { report(cur.entry.id + ' action', e); } }
});
const stick = { x: false, y: false };
function pollSticks() {
  let x = 0, y = 0;
  for (const s of app.xr?.input?.inputSources ?? []) {
    const ax = s.gamepad?.axes;
    if (!ax || ax.length < 4) continue;
    if (Math.abs(ax[2]) > Math.abs(x)) x = ax[2];
    if (Math.abs(ax[3]) > Math.abs(y)) y = ax[3];
  }
  if (!stick.x && Math.abs(x) > 0.6) { stick.x = true; select(cur.index + Math.sign(x)); }
  else if (stick.x && Math.abs(x) < 0.3) stick.x = false;
  if (!stick.y && Math.abs(y) > 0.6) { stick.y = true; stepState(y > 0 ? 1 : -1); }
  else if (stick.y && Math.abs(y) < 0.3) stick.y = false;
}
const hoverRay = (e) => {
  for (const s of app.xr?.input?.inputSources ?? []) if (s.targetRayMode === 'tracked-pointer' && rayHits(e, s.getOrigin(), s.getDirection())) return true;
  return false;
};

// ---------------------------------------------------------------------------------------------
// Frame: hide the menu, follow the backdrop, turntable, component update, VR controls
// ---------------------------------------------------------------------------------------------
const noBubbles = new Float32Array(NB * 4);
const uBub = ctx.device.scope.resolve('uBub[0]');
let last = performance.now();
app.on('update', () => {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
  for (const o of menu.targets) { o.root.enabled = false; o.handle.disabled = true; }
  for (const w of runtimeWrists) w.enabled = false;
  for (const b of ambient) b.enabled = false;
  uBub.setValue(noBubbles);
  if (backdrop === 'aqua') { aquaTheme.environment.update?.(ctx, dt); aquaTheme.update(ctx, dt, true); }
  if (!ctx.xr) {
    const cam = ctx.camera.camera, w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, aspect = w / Math.max(1, h);
    const base = aspect >= 1.6 ? 40 : 2 * Math.atan(Math.tan(20 * DEG) * 1.6 / aspect) / DEG;
    const z = zoom || cur?.entry.zoom || 1;
    cam.fov = 2 * Math.atan(Math.tan(base / 2 * DEG) / z) / DEG;
  }
  if (turntable) yaw += dt * 30;
  turn.setLocalEulerAngles(0, yaw, 0);
  // flat: theme kit entries frame themselves with view.pitch; everything else uses the design view
  if (!ctx.xr) ctx.camera.setLocalEulerAngles(cur?.entry.view?.pitch ?? designPitch, 0, 0);
  vrUi.enabled = Boolean(ctx.xr);
  if (ctx.xr && cur) {
    pollSticks();
    for (const a of arrows) { const k = hoverRay(a.e) ? 1.18 : 1; a.e.setLocalScale(a.w * k, a.h * k, 1); }
  }
  if (cur) { try { cur.inst.update?.(dt); } catch (e) { report(cur.entry.id + ' update', e); cur.inst.update = null; } }
});

// ---------------------------------------------------------------------------------------------
// Start, and the probe API for shots.mjs and e2e.mjs
// ---------------------------------------------------------------------------------------------
setBackdrop(Q.get('bg') ?? 'aero');
setZoom(zoom);
setTurntable(turntable);
const first = Math.max(0, registry.findIndex((e) => e.id === Q.get('id')));
select(first, Q.get('state'));
window.__gallery = {
  entries: registry.map(({ id, name, theme, group, states, zoom: z, view, status }) => ({ id, name, theme, group, states, zoom: z ?? 1, view: view ?? null, status: status ?? 'candidate' })),
  select: (id, state) => select(registry.findIndex((e) => e.id === id), state),
  setState, stepState, setBackdrop, setZoom, setTurntable,
  setYaw: (d) => { setTurntable(false); yaw = d; },
  action: () => cur?.inst.action?.(),
  current: () => cur && { id: cur.entry.id, index: cur.index, state: cur.state, backdrop, farClip: ctx.camera.camera.farClip },
  /** The current component instance (probe hooks such as the kit's strokes, launched, live). */
  instance: () => cur?.inst ?? null,
  errors, menu, stage, vr: { arrows: arrows.map((a) => a.e), label: label.e },
};
window.__galleryReady = true;
