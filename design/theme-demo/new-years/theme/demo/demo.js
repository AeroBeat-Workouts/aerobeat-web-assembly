// Demo: the shared AeroBeat menu runtime running the new-years theme.
// The page's import map resolves "playcanvas", "@aerobeat/menu" (aerobeat-web-assembly
// src/menu), "@aerobeat/web-contracts/menu-theme-contracts" and "@aerobeat/theme-new-years".
// Content: the prototype playlists (window.AEROBEAT_PROTOTYPE from design/hand-ui/assets/data.js);
// the page's <meta name="aerobeat-covers"> gives the folder their cover paths are relative to.
import * as pc from 'playcanvas';
import { createMenu, mountVrButton, mountPreviewLook } from '@aerobeat/menu';
import theme, { balloonsProbe, fireworksProbe } from '@aerobeat/theme-new-years';

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc,
  canvas: document.getElementById('c'),
  theme,
  content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  nativePixelRatio: location.search.includes('dpr=native'),
  // Play: the host's hook (gameplay would start here). Logged for the probes.
  onPlay: (item) => { (window.__plays ??= []).push({ index: item.index, name: item.name, xr: item.xr, id: item.playlist.id, active: menu.xr.active }); },
});
// Enter VR (shown only where immersive VR is available, e.g. the Quest browser over HTTPS).
mountVrButton(menu);
// Review camera only: right-button/touch scenery drag; taps still select, pop or launch.
window.__look = mountPreviewLook(menu);
// "Use camera" (webcam wrists from the real AeroBeat CV service), only in review copies that add
// the MediaPipe files and this meta tag.
const mediapipe = document.querySelector('meta[name="aerobeat-mediapipe"]')?.content;
if (mediapipe) {
  const { mountCameraButton } = await import('@aerobeat/menu/webcam');
  const at = (f) => new URL(mediapipe + f, location.href).href;
  window.__camera = mountCameraButton(menu, {
    modelUrl: at('pose_landmarker_lite.task'), wasmRootUrl: at('wasm'), tasksVisionScriptUrl: at('vision_bundle.js'),
  });
}
// Hooks for the probes in tools/ (alignment, flow, xr, goldens, contrast).
window.__menu = menu;
window.__hands = menu.hands;
Object.defineProperty(window, '__screen', { get: () => menu.screen.id });
// Balloons (verb pop): positions and a pop without input. Fireworks: bursts and launches (verb launch).
window.__nyBalloons = () => balloonsProbe.balloons();
window.__nyPop = (i = 0) => balloonsProbe.pop(menu.context, i);
window.__nyFireworks = () => ({ on: fireworksProbe.on, launchEnabled: fireworksProbe.launchEnabled, spawned: fireworksProbe.spawned, launched: fireworksProbe.launched, live: fireworksProbe.live, cost: fireworksProbe.cost() });
window.__compReady = true;
