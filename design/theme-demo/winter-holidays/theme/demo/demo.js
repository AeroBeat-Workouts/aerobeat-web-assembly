// Demo: the shared AeroBeat menu runtime running the winter-holidays theme.
// The page's import map resolves "playcanvas", "@aerobeat/menu" (aerobeat-web-assembly
// src/menu), "@aerobeat/web-contracts/menu-theme-contracts" and "@aerobeat/theme-winter-holidays".
// Content: the prototype playlists (window.AEROBEAT_PROTOTYPE from design/hand-ui/assets/data.js);
// the page's <meta name="aerobeat-covers"> gives the folder their cover paths are relative to.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton, mountPreviewLook } from '@aerobeat/menu';
import theme, { drawState } from '@aerobeat/theme-winter-holidays';

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc,
  canvas: document.getElementById('c'),
  theme,
  content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  nativePixelRatio: location.search.includes('dpr=native'),
});
// Enter VR (shown only where immersive VR is available, e.g. the Quest browser over HTTPS).
mountVrButton(menu);
// Review camera only: right-button/touch scenery drag; targets and snow drawing keep priority.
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
// The draw verb's state (on, strokes, groove depth): the flow and xr probes check drawing in the snow.
window.__themeDraw = drawState;
Object.defineProperty(window, '__screen', { get: () => menu.screen.id });
window.__compReady = true;
