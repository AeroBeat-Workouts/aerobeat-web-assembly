// Demo: the shared AeroBeat menu runtime running the frutiger-aero theme.
// The page's import map resolves "playcanvas", "@aerobeat/menu" (aerobeat-web-assembly
// src/menu), "@aerobeat/web-contracts/menu-theme-contracts" and "@aerobeat/theme-frutiger-aero".
// Content: the prototype playlists (window.AEROBEAT_PROTOTYPE from design/hand-ui/assets/data.js);
// the page's <meta name="aerobeat-covers"> gives the folder their cover paths are relative to.
import * as pc from 'playcanvas';
import { createMenu } from '@aerobeat/menu';
import theme, { splatStatus } from '@aerobeat/theme-frutiger-aero';

const coversBase = new URL(document.querySelector('meta[name="aerobeat-covers"]').content, location.href);
const menu = await createMenu({
  pc,
  canvas: document.getElementById('c'),
  theme,
  content: window.AEROBEAT_PROTOTYPE,
  coverUrl: (path) => new URL(path, coversBase).href,
  nativePixelRatio: location.search.includes('dpr=native'),
});
// Hooks for the probes in tools/ (alignment, flow, capture).
window.__menu = menu;
window.__hands = menu.hands;
window.__splat = splatStatus;      // terrarium splat: off | loading | ready | failed
Object.defineProperty(window, '__screen', { get: () => menu.screen.id });
window.__compReady = true;
