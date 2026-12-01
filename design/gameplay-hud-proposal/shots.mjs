// Screenshots of the gameplay HUD panel proposal (both themes, 2D and emulated VR, close-ups, states).
// Uses the theme repos' tooling: their static server (tools/serve.mjs, serves the side-by-side repos)
// and the IWER Quest 3 emulator their tools/xr.mjs and env-shots.mjs use (test-only dev dependency).
//   flock /home/derrick/.dsh/projects/aerobeat/.browser.lock node design/gameplay-hud-proposal/shots.mjs [only]
// Writes design/gameplay-hud-proposal/shots/*.png. Exit 1 on page errors.
import { serve, pw } from '../../../aerobeat-theme-frutiger-aero/tools/serve.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'shots');
mkdirSync(out, { recursive: true });
const iwer = readFileSync(join(here, '../../../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'), 'utf8');
const only = process.argv[2] ?? '';
const { server, url: demo } = await serve();
const base = demo.replace(/aerobeat-theme-frutiger-aero\/demo\/index\.html.*$/, 'aerobeat-web-assembly/design/gameplay-hud-proposal/index.html');
const browser = await pw.chromium.launch();
const errors = [];
console.log('renderer:', await (async () => { const p = await browser.newPage(); const r = await p.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); }); await p.close(); return r; })());

async function open(name, query, { w = 1920, h = 1080, xr = false } = {}) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${name}: ${m.text()}`); });
  if (xr) await page.addInitScript({ content: iwer + `
    ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  await page.goto(`${base}?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__hudReady === true, null, { timeout: 120000 });
  await page.mouse.move(3, 3);
  await page.waitForTimeout(1200);
  return page;
}
async function shot(page, name, clip) {
  for (let i = 0; i < 25; i++) {          // the emulator's canvas can be captured between frames (blank)
    const buf = await page.screenshot({ path: join(out, name + '.png'), clip });
    if (buf.length > 20000) break;
    await page.waitForTimeout(150);
  }
  console.log(name + '.png');
}
// yaw counter-clockwise seen from above (WebXR): +yaw looks left; pitch + looks up
const look = (page, yaw, pitch) => page.evaluate(([y, p]) => {
  const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2);
  window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);
}, [yaw, pitch]);

const want = (n) => !only || n.includes(only);
for (const [theme, q0] of [['aero', 'theme=aero&probe=1'], ['aqua', 'theme=aqua']]) {
  // 2D desktop over the gameplay stand-in
  for (const state of ['playing', 'paused']) {
    const n = `${theme}-2d-${state}-1920x1080`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=2d&state=${state}`);
    await shot(page, n);
    await page.close();
  }
  // close-ups: every state, and the VR button set
  for (const [state, set] of [['playing', '2d'], ['paused', '2d'], ['stepup', '2d'], ['hold', '2d'], ['playing', 'vr']]) {
    const n = `${theme}-closeup-${state}${set === 'vr' ? '-vrbuttons' : ''}`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=closeup&state=${state}&set=${set}`, { w: 1600, h: 1000 });
    const cw = Math.ceil(await page.evaluate(() => window.__hud.W / window.__hud.TOTAL * 900) + 90);
    const clip = { x: Math.round(800 - cw / 2), y: 20, width: cw, height: 960 };
    await shot(page, n, clip);
    await page.close();
  }
  // emulated VR (Quest 3): looking along the highway, then glancing down-left at the panel
  {
    const n = `${theme}-vr`;
    if (!want(n)) continue;
    const page = await open(n, `${q0}&mode=vr&state=playing`, { w: 1600, h: 1000, xr: true });
    await page.locator('button.aerobeat-vr-button').click();
    await page.waitForFunction(() => window.__menu.xr.active && window.__hudMode === 'vr', null, { timeout: 15000 });
    await page.waitForTimeout(800);
    for (const [yaw, pitch, name] of [[0, -8, 'forward'], [34, -26, 'glance']]) {
      await look(page, yaw, pitch);
      await page.waitForTimeout(700);
      await shot(page, `${n}-${name}`);
    }
    await page.close();
  }
}
await browser.close(); server.close();
if (errors.length) { console.error('FAIL page errors:\n' + [...new Set(errors)].join('\n')); process.exit(1); }
console.log(`written to ${out}`);
