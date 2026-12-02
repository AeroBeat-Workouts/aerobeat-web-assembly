// Demo: the shared AeroBeat menu runtime running the frutiger-aqua theme.
// The page's import map resolves "playcanvas", "@aerobeat/menu" (aerobeat-web-assembly
// src/menu), "@aerobeat/web-contracts/menu-theme-contracts" and "@aerobeat/theme-frutiger-aqua".
// Content: the prototype playlists (window.AEROBEAT_PROTOTYPE from design/hand-ui/assets/data.js);
// the page's <meta name="aerobeat-covers"> gives the folder their cover paths are relative to.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton, mountPreviewLook } from '@aerobeat/menu';
import theme, { surroundingsProbe, floorProbe } from '@aerobeat/theme-frutiger-aqua';

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc,
  canvas: document.getElementById('c'),
  theme,
  content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  nativePixelRatio: location.search.includes('dpr=native'),
  // Play: the host's hook (gameplay would start here). Logged for the probes; in VR it runs inside
  // the XR select event, so a host may end this session and start its own.
  onPlay: (item) => { (window.__plays ??= []).push({ index: item.index, name: item.name, xr: item.xr, id: item.playlist.id, active: menu.xr.active }); },
});
// Enter VR (shown only where immersive VR is available, e.g. the Quest browser over HTTPS).
mountVrButton(menu);
// Review camera only: right-button/touch scenery drag; targets and toys keep priority.
window.__look = mountPreviewLook(menu);
// "Use camera" (webcam wrists from the real AeroBeat CV service), only in review copies made with
// tools/review-copy.mjs --camera, which add the MediaPipe files and this meta tag.
const mediapipe = document.querySelector('meta[name="aerobeat-mediapipe"]')?.content;
if (mediapipe) {
  const { mountCameraButton } = await import('@aerobeat/menu/webcam');
  const at = (f) => new URL(mediapipe + f, location.href).href;
  window.__camera = mountCameraButton(menu, {
    modelUrl: at('pose_landmarker_lite.task'), wasmRootUrl: at('wasm'), tasksVisionScriptUrl: at('vision_bundle.js'),
  });
}
// Hooks for the probes in tools/ (alignment, flow, capture, xr).
window.__menu = menu;
window.__hands = menu.hands;
Object.defineProperty(window, '__screen', { get: () => menu.screen.id });
// Ambient bubbles: where they are, and a pop without input (bubble i, optional world hit point).
window.__aquaBubbles = () => surroundingsProbe.bubbles();
window.__aquaPop = (i = 0, point = null) => surroundingsProbe.pop(menu.context, i, point && new pc.Vec3(point.x, point.y, point.z));
// Glass shapes (spin verb): centres, grab radii, rotations, tumble state (see src/surroundings.js probe).
window.__aquaShapes = () => surroundingsProbe.shapes();
// The floor under the athlete: its style, and a swap to another style ("disc" | "dome") for screenshots.
window.__aquaFloor = (style) => { if (style) floorProbe.rebuild(menu.context, style); return floorProbe.style(); };
window.__compReady = true;
