// Standalone preview for the theme kit components (design/components/kit). It runs the shared menu
// runtime (from the frutiger-aqua review copy, design/theme-demo/frutiger-aqua) with its targets and a
// minimal night sky, so ctx and ctx.verbs (draw, launch) are real, and shows one component at a
// time with a state switcher, a palette choice and a camera pitch that frames the component.
// URL: preview.html?c=<id>&s=<state>&palette=<winter-holidays|new-years>&pitch=<deg>
// Probe hooks: window.__kit (see the bottom of this file).
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '@aerobeat/menu';
import aqua from '@aerobeat/theme-frutiger-aqua';
import entries, { PALETTES } from './entries.js';
import { GENERIC_CONTENT } from '../parts/content.js';   // generic names, no covers (no real bands, games or art)

const q = new URLSearchParams(location.search);
const SKIES = {
  'winter-holidays': { zen: [0.03, 0.06, 0.18], hor: [0.13, 0.20, 0.42], ground: [0.10, 0.14, 0.27] },
  'new-years': { zen: [0.01, 0.02, 0.08], hor: [0.07, 0.09, 0.24], ground: [0.05, 0.06, 0.13] },
};
let skyMat = null;
const SKY_VS = `
attribute vec3 aPosition;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec3 vWorld;
void main(){ vec4 w = matrix_model * vec4(aPosition, 1.0); vWorld = w.xyz; gl_Position = matrix_viewProjection * w; }`;
const SKY_FS = `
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
}`;
function setSky(name) {
  const s = SKIES[name] ?? SKIES['winter-holidays'];
  skyMat?.setParameter('uZen', s.zen); skyMat?.setParameter('uHor', s.hor); skyMat?.setParameter('uGround', s.ground);
}
// a minimal night theme: frutiger-aqua's targets and art, a night sky, no sea or bubbles
const theme = {
  ...aqua,
  id: 'kit-preview-night', name: 'Kit preview (night)',
  view: { ...aqua.view, clearColor: '#0B1430', farClip: 900 },
  environment: {
    sky: {
      kind: 'shader',
      material: (ctx) => {
        const m = new ctx.pc.ShaderMaterial({ uniqueName: 'kit-preview-sky', vertexGLSL: SKY_VS, fragmentGLSL: SKY_FS, attributes: { aPosition: ctx.pc.SEMANTIC_POSITION } });
        m.depthTest = false; m.depthWrite = false; m.cull = ctx.pc.CULLFACE_NONE;
        skyMat = m; setSky(q.get('palette') ?? 'winter-holidays');
        return m;
      },
    },
  },
};

const menu = await createMenu({
  pc, canvas: document.getElementById('c'), theme, content: GENERIC_CONTENT,
  coverUrl: (path) => path,
});
mountVrButton(menu);
const ctx = menu.context;
const designPitch = ctx.camera.getLocalEulerAngles().x;

// ---- UI -----------------------------------------------------------------------------------------
const ui = document.getElementById('ui');
const el = (tag, props = {}, kids = []) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const compSel = el('select', { id: 'comp' }, [el('option', { value: 'none', textContent: '(none)' }), ...entries.map((e) => el('option', { value: e.id, textContent: e.name }))]);
const palSel = el('select', { id: 'palette' }, Object.keys(PALETTES).map((p) => el('option', { value: p, textContent: p })));
const pitchIn = el('input', { id: 'pitch', type: 'range', min: -70, max: 60, step: 1 });
const states = el('div', { id: 'states' });
const info = el('div', { id: 'info' });
ui.append(el('label', {}, ['Component ', compSel]), el('label', {}, [' Palette ', palSel]), el('label', {}, [' Look ', pitchIn]), states, info);

let cur = null;   // { entry, inst, palette }
function look(pitch) {
  pitchIn.value = String(pitch);
  if (!menu.xr.active) ctx.camera.setLocalEulerAngles(pitch, 0, 0);
}
function show(id, { state, palette, pitch } = {}) {
  if (cur) { cur.inst.dispose(); cur = null; }
  const entry = entries.find((e) => e.id === id);
  states.replaceChildren();
  if (!entry) { look(pitch ?? designPitch); info.textContent = ''; return null; }
  palette ??= palSel.value || entry.theme;
  palSel.value = palette; setSky(palette);
  const inst = entry.build(ctx, { palette });
  cur = { entry, inst, palette };
  compSel.value = id;
  for (const s of entry.states) {
    const b = el('button', { type: 'button', textContent: s, onclick: () => setState(s) }); b.dataset.state = s; states.append(b);
  }
  setState(state ?? entry.states[0]);
  look(pitch ?? entry.view?.pitch ?? designPitch);
  return inst;
}
function setState(s) {
  if (!cur) return;
  cur.inst.setState(s);
  for (const b of states.children) b.classList.toggle('on', b.dataset.state === s);
  info.textContent = `${cur.entry.id}: ${s}`;
}
compSel.onchange = () => show(compSel.value, { palette: palSel.value });
palSel.onchange = () => cur && show(cur.entry.id, { state: cur.inst.state, palette: palSel.value, pitch: Number(pitchIn.value) });
pitchIn.oninput = () => look(Number(pitchIn.value));
menu.xr.onChange?.(() => { if (!menu.xr.active) look(Number(pitchIn.value)); });

const start = q.get('c') ?? entries[0].id;
show(start, { state: q.get('s') ?? undefined, palette: q.get('palette') ?? undefined, pitch: q.has('pitch') ? Number(q.get('pitch')) : undefined });

// ---- draw counter: every device.draw in the last rendered frame, and the ones that drew the
// current component's meshes (PlayCanvas's min build keeps drawCalls.total but not frame.triangles).
const device = menu.app.graphicsDevice;
const counts = { all: 0, allTris: 0, comp: 0, compTris: 0 }, last = { ...counts };
let compPrims = new Set();
const origDraw = device.draw.bind(device);
device.draw = (prim, ...rest) => {
  const tris = prim.type === pc.PRIMITIVE_TRIANGLES ? prim.count / 3 : 0;
  counts.all++; counts.allTris += tris;
  if (compPrims.has(prim)) { counts.comp++; counts.compTris += tris; }
  return origDraw(prim, ...rest);
};
// a frame end with no draws (no render that tick) keeps the last rendered frame's numbers
menu.app.on('frameend', () => { if (counts.all) Object.assign(last, counts); counts.all = counts.allTris = counts.comp = counts.compTris = 0; });
function trackComponent(root) {
  compPrims = new Set();
  root?.forEach?.((e) => { for (const mi of e.render?.meshInstances ?? []) compPrims.add(mi.mesh.primitive[0]); });
}

// ---- probe hooks --------------------------------------------------------------------------------
window.__menu = menu;
window.__kit = {
  ready: true, entries: entries.map((e) => ({ id: e.id, states: [...e.states], view: e.view })), designPitch,
  show, setState, look,
  get current() { return cur?.inst ?? null; },
  get id() { return cur?.entry.id ?? null; },
  /** PlayCanvas's own counts for the last rendered frame. */
  stats: () => ({ drawCalls: menu.app.stats.drawCalls.total, frameDraws: last.all, frameTriangles: last.allTris, componentDraws: last.comp, componentTriangles: last.compTris }),
  /** Re-reads the current component's meshes for the draw counter (call after show). */
  track: () => trackComponent(cur?.inst.root ?? null),
  /** Canvas px of a world point (for the probe's mouse). */
  toScreen: (x, y, z) => { const p = ctx.camera.camera.worldToScreen(new pc.Vec3(x, y, z)); return { x: p.x, y: p.y, z: p.z }; },
  /** Whether a canvas point is inside the menu band (a shown target plus the 28 px wrist radius). */
  inBand: (x, y) => Object.values(menu.hands.targetsOnScreen()).some((r) => x >= r.left - 28 && x <= r.right + 28 && y >= r.top - 28 && y <= r.bottom + 28),
  verbs: () => { const v = menu.verbs; return { surfaces: v.surfaces.length, skies: v.skies.length, active: v.active }; },
};
