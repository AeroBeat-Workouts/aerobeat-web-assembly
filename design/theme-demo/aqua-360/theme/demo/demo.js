// Demo: the shared AeroBeat menu runtime running the helvetica-aqua theme.
// The page's import map resolves "playcanvas", "@aerobeat/menu" (aerobeat-web-assembly
// src/menu), "@aerobeat/web-contracts/menu-theme-contracts" and "@aerobeat/theme-helvetica-aqua".
// Content: the prototype playlists (window.AEROBEAT_PROTOTYPE from design/hand-ui/assets/data.js);
// the page's <meta name="aerobeat-covers"> gives the folder their cover paths are relative to.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '@aerobeat/menu';
import theme from '@aerobeat/theme-helvetica-aqua';

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc,
  canvas: document.getElementById('c'),
  theme,
  content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  nativePixelRatio: location.search.includes('dpr=native'),
  // ?xrscale=true: in VR, keep the world at true scale (the menu stands 5-14 m away in the sea)
  // instead of scaling the viewer so the menu band is 1.75 m away.
  xrMenuDistance: location.search.includes('xrscale=true') ? 0 : undefined,
});
// Enter VR (shown only where immersive VR is available, e.g. the Quest browser over HTTPS).
mountVrButton(menu);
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
window.__compReady = true;
