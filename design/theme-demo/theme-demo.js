// Theme picker review page: the shared AeroBeat menu runtime with every registered theme,
// remembered in localStorage, switched at runtime.
//
// The picker is a hand target registered with the runtime (menu.addTarget), drawn in the
// scene at the top centre of the design frame. Both wrists held on it (or a click/tap)
// switches to the next theme. It follows the menu's rules: locked while things move, and a
// picker that appears under resting wrists must be left once before it can fire again.
//
// "Enter VR" and "Use camera" are the shared runtime's buttons (xr.js, webcam.js), as on the
// aqua-360 and aero-360 pages. Each theme switch builds a new menu, so both are mounted again; a
// switch ends a running VR session or camera (enter again after the switch).
import * as pc from 'playcanvas';
import { createMenu, createThemeRegistry, createThemeSwitcher, mountVrButton, mountPreviewLook } from '@aerobeat/menu';
import frutigerAqua from '@aerobeat/theme-frutiger-aqua';
import frutigerAero from '@aerobeat/theme-frutiger-aero';

const registry = createThemeRegistry({ defaultId: frutigerAqua.id });
registry.register(frutigerAqua);
registry.register(frutigerAero);

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const nativePixelRatio = location.search.includes('dpr=native');
// MediaPipe runtime and model for "Use camera" (placed by mediapipe-assets.mjs; git-ignored).
const mediapipe = document.querySelector('meta[name="aerobeat-mediapipe"]')?.content;
const at = (f) => new URL(mediapipe + f, location.href).href;

// Pose tracking reports wrists continuously, so a fresh menu must know where they are at once.
// With the mouse standing in for both wrists, carry the last pointer over to each new menu.
let pointer = null;
addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });

// Picker placement in design pixels: top centre, clear of every menu target on every screen.
const PICK = { x: 800, y: 74, w: 400, h: 120, depth: 2 };

const VS = `
attribute vec3 aPosition; attribute vec2 aUv0;
uniform mat4 matrix_model; uniform mat4 matrix_viewProjection;
varying vec2 vUv;
void main(){ vUv = aUv0; gl_Position = matrix_viewProjection * matrix_model * vec4(aPosition, 1.0); }`;
const FS = `
uniform sampler2D uTex; uniform float uAlpha; uniform float uHover; uniform float uArm;
varying vec2 vUv;
void main(){
  vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
  vec3 c = t.rgb + uHover * 0.06;
  float fill = step(vUv.x, uArm) * 0.32;                  // hold progress sweeps left to right
  c = mix(c, vec3(0.16, 0.52, 1.0), fill);
  float a = t.a * uAlpha;
  gl_FragColor = vec4(c * a, a);
}`;

function pickerCanvas(current, next) {
  const s = 2, c = document.createElement('canvas');
  c.width = PICK.w * s; c.height = PICK.h * s;
  const g = c.getContext('2d');
  g.scale(s, s);
  const r = PICK.h / 2 - 4;
  g.beginPath(); g.roundRect(4, 4, PICK.w - 8, PICK.h - 8, r);
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.fill();
  g.lineWidth = 3; g.strokeStyle = '#18324A'; g.stroke();
  g.fillStyle = '#18324A'; g.textAlign = 'center';
  g.font = '600 15px system-ui, sans-serif'; g.fillText('THEME', PICK.w / 2, 34);
  g.font = '700 30px system-ui, sans-serif'; g.fillText(current, PICK.w / 2, 68);
  g.font = '400 17px system-ui, sans-serif'; g.fillText(`Hold or tap for ${next}`, PICK.w / 2, 96);
  return c;
}

function addPicker(menu) {
  const ctx = menu.context;
  const next = registry.get(registry.nextId());
  const mat = new pc.ShaderMaterial({ uniqueName: 'theme-picker', vertexGLSL: VS, fragmentGLSL: FS,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv0: pc.SEMANTIC_TEXCOORD0 } });
  mat.blendType = pc.BLEND_PREMULTIPLIED; mat.depthTest = false; mat.depthWrite = false; mat.cull = pc.CULLFACE_NONE;
  mat.setParameter('uTex', ctx.texture(pickerCanvas(menu.theme.name, next.name), { mips: false }));
  mat.update();
  const e = ctx.entity('theme-picker');
  ctx.addRender(e, ctx.quad, mat, 190);           // under the wrist markers (200)
  const px = ctx.pxAt(PICK.depth);
  e.setPosition(ctx.worldAt(PICK.x, PICK.y, PICK.depth));
  e.setRotation(ctx.cameraRotation);
  e.setLocalScale(PICK.w * px, PICK.h * px, 1);
  const state = menu.addTarget('theme-picker', e, { onSelect: () => { switcher.show(next.id); } });
  let hover = 0, arm = 0;
  menu.app.on('update', (dt) => {
    hover += ((state.hover && state.live && !state.blocked ? 1 : 0) - hover) * Math.min(1, dt * 10);
    arm += ((state.blocked ? 0 : state.arm) - arm) * Math.min(1, dt * 14);
    mat.setParameter('uHover', hover);
    mat.setParameter('uArm', arm);
    mat.setParameter('uAlpha', state.live ? 1 : 0.7);
  });
  return state;
}

let picker = null;
const switcher = createThemeSwitcher({
  registry,
  container: document.body,
  start: async (theme, canvas) => {
    window.__themeReady = null;
    const menu = await createMenu({
      pc, canvas, theme, nativePixelRatio,
      content: window.AEROBEAT_PROTOTYPE,
      coverUrl: (path) => new URL(path, coversBase).href,
    });
    picker = addPicker(menu);
    mountVrButton(menu);
    const look = window.__look = mountPreviewLook(menu);
    const destroy = menu.destroy.bind(menu);
    menu.destroy = () => { look.dispose(); destroy(); };
    if (mediapipe) {
      const { mountCameraButton } = await import('@aerobeat/menu/webcam');
      window.__camera = mountCameraButton(menu, {
        modelUrl: at('pose_landmarker_lite.task'), wasmRootUrl: at('wasm'), tasksVisionScriptUrl: at('vision_bundle.js'),
      });
    }
    if (pointer) menu.hands.setPointer(pointer.x, pointer.y);
    window.__themeReady = theme.id;
    return menu;
  },
});
await switcher.show();

// Hooks for review probes (the same names the theme repos' probes use).
window.__registry = registry;
window.__switcher = switcher;
Object.defineProperty(window, '__menu', { get: () => switcher.menu });
Object.defineProperty(window, '__hands', { get: () => switcher.menu?.hands });
Object.defineProperty(window, '__screen', { get: () => switcher.menu?.screen.id });
Object.defineProperty(window, '__picker', { get: () => picker });
window.__compReady = true;
