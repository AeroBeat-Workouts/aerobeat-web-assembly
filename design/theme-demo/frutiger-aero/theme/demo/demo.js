// Demo: the shared AeroBeat menu runtime running the frutiger-aero theme.
// The page's import map resolves "playcanvas", "@aerobeat/menu" (aerobeat-web-assembly
// src/menu), "@aerobeat/web-contracts/menu-theme-contracts" and "@aerobeat/theme-frutiger-aero".
// Content: the prototype playlists (window.AEROBEAT_PROTOTYPE from design/hand-ui/assets/data.js);
// the page's <meta name="aerobeat-covers"> gives the folder their cover paths are relative to.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton } from '@aerobeat/menu';
import theme from '@aerobeat/theme-frutiger-aero';
import { mountDragLook } from './look.js';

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
// Drag on open sky to look around (flat page, mouse and touch); double-click or "Reset view" returns.
window.__look = mountDragLook(menu);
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
// The terrarium splat was retired with the orb (theme 0.2.0, glass panels); kept as 'off' for older probes.
window.__splat = { state: 'off', splats: 0, error: null };
Object.defineProperty(window, '__screen', { get: () => menu.screen.id });
window.__compReady = true;
