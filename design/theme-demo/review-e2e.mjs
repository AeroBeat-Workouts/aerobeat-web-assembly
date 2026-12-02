// End-to-end test of the published review site: the journeys a reviewer actually takes.
//   node design/theme-demo/review-e2e.mjs [baseUrl]      exit 1 on any failure
// Default baseUrl: https://www.aerobeat-workouts.com/review/ (the public site, not a local server).
//
// Journeys (each prints OK/FAIL lines):
//   1. Index page: the Frutiger Aqua 360, Aero 360 and Theme picker links are clicked and each page starts.
//   2. aqua-360 flat (1600x1000): mouse hover + hold on rec-1 opens its preview; Back returns home.
//   3. aqua-360 VR (IWER Meta Quest 3 emulation injected before the page loads): Enter VR; every
//      visible target meets the sea (view.f === 0), is enlarged (k > 1) and keeps its flat-view
//      angular size; the controller ray hovers rec-1 and a trigger hold opens its preview; Play held
//      1.6 s fires once; Exit VR returns to the design view.
//   4. aero-360 VR: enter, look N/E/S/W, controller trigger hold on rec-1 opens its preview, exit.
//   5. Theme picker page: a click on the in-scene picker target loads the other theme, the Enter VR
//      button is still there; a second click switches back.
//   6. Camera: aqua-360 with Chromium's fake webcam playing a recorded athlete; "Use camera" is
//      clicked, poses arrive and both wrists show (markers on the detected wrists).
//   7. Goldens: each meaningful state is captured and pixel-diffed against
//      design/theme-demo/goldens/<state>.png (pass at <= 5% differing pixels; a pixel differs when a
//      colour channel is off by more than 40/255, which ignores water shimmer and dithering).
//      Diff images go to goldens/diff/ (git-ignored). A missing golden is written as a candidate and
//      recorded in goldens/manifest.json with status "candidate" (Derrick accepts goldens).
//
// Rendering: Chromium with --use-angle=vulkan (on a machine without a GPU this is Mesa llvmpipe).
// The fake webcam file is built on first use with ffmpeg into design/theme-demo/.e2e-cache/
// (git-ignored). IWER comes from the frutiger-aqua theme repo's node_modules.
import pw from '/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const projects = join(here, '../../..');
const BASE = process.argv[2] ?? 'https://www.aerobeat-workouts.com/review/';
const IWER = join(projects, 'aerobeat-theme-frutiger-aqua/node_modules/iwer/build/iwer.min.js');
const FIXTURE = join(projects, 'aerobeat-input-camera-tracking/.testbed/assets/fixtures/flow/swings/left-and-right-hands/same-direction/lr6->lr12/flow_swing_lr6->lr12_repeat_04_take_01.mp4');
const CACHE = join(here, '.e2e-cache');
const Y4M = join(CACHE, 'person-shifted.y4m');
const GOLDENS = join(here, 'goldens');
const DIFFS = join(GOLDENS, 'diff');
const MANIFEST = join(GOLDENS, 'manifest.json');
const TOLERANCE = 5;          // percent of differing pixels
const CHANNEL = 40;           // per-channel difference (0-255) that counts a pixel as differing
const VIEW = { width: 1600, height: 1000 };
const page = (p) => new URL(p, BASE).href;
for (const d of [CACHE, GOLDENS, DIFFS]) mkdirSync(d, { recursive: true });

let failed = false;
const ok = (cond, label, detail = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}${detail ? ': ' + detail : ''}`); if (!cond) failed = true; return cond; };

// The fake webcam: the athlete shifted lower-left so raised wrists land on the targets (see
// aqua-360-camera-probe.mjs).
if (!existsSync(Y4M)) {
  console.log(`building ${Y4M} from the camera-tracking fixture`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', FIXTURE, '-vf', 'scale=640:360,fps=15,crop=608:240:32:0,pad=640:360:0:120:black', '-pix_fmt', 'yuv420p', Y4M]);
}

const browser = await pw.chromium.launch({
  args: ['--use-angle=vulkan', '--enable-gpu', '--ignore-gpu-blocklist',
    '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${Y4M}`],
});
const iwer = readFileSync(IWER, 'utf8');
const IWER_INIT = iwer + `
;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();`;

async function newPage({ xr = false, camera = false } = {}) {
  // Reduced motion (a real user setting both themes honour) stills ambient drift (bubbles, bob), so goldens compare the design, not the animation phase.
  const ctx = await browser.newContext({ viewport: VIEW, reducedMotion: 'reduce' });
  if (camera) await ctx.grantPermissions(['camera'], { origin: new URL(BASE).origin });
  if (xr) await ctx.addInitScript({ content: IWER_INIT });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return { ctx, p, errors };
}
const until = (p, fn, arg, timeout = 15000) => p.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
const ready = async (p) => {
  const up = await until(p, () => window.__compReady === true && window.__menu, null, 60000);
  await until(p, () => !window.__menu.moving, null, 15000);
  return up;
};
const rects = (p) => p.evaluate(() => window.__hands.targetsOnScreen());
const centre = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
// Rest the mouse (it drives both wrist markers) on the first spot outside every target.
async function rest(p) {
  const rs = Object.values(await rects(p));
  const spots = [[1560, 500], [40, 500], [800, 980], [40, 40], [1560, 40]];
  const [x, y] = spots.find(([x, y]) => rs.every((r) => x < r.left - 20 || x > r.right + 20 || y < r.top - 20 || y > r.bottom + 20)) ?? spots[0];
  await p.mouse.move(x, y, { steps: 3 });
}
const screen = (p) => p.evaluate(() => window.__menu.screen);

// ---- goldens ----
const shortSha = (repo) => { try { return execFileSync('git', ['-C', join(projects, repo), 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } };
const BUILD = { 'aerobeat-web-assembly': shortSha('aerobeat-web-assembly'), 'aerobeat-theme-frutiger-aqua': shortSha('aerobeat-theme-frutiger-aqua') };
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : { goldens: [] };
const results = [];
let differ = null;   // a blank page that decodes and compares PNGs with a canvas
async function diff(a, b) {
  if (!differ) differ = await (await browser.newContext()).newPage();
  return differ.evaluate(async ([ga, gb, th]) => {
    const load = async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); return i; };
    const [ia, ib] = await Promise.all([load(ga), load(gb)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { pct: 100, size: `${ia.width}x${ia.height} vs ${ib.width}x${ib.height}` };
    const w = ia.width, h = ia.height;
    const px = (img) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
    const A = px(ia), B = px(ib);
    const out = new OffscreenCanvas(w, h), og = out.getContext('2d'), od = og.createImageData(w, h), D = od.data;
    let n = 0;
    for (let i = 0; i < A.length; i += 4) {
      const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]));
      if (d > th) { n++; D[i] = 255; D[i + 1] = 0; D[i + 2] = 0; }
      else { const l = 170 + (0.299 * A[i] + 0.587 * A[i + 1] + 0.114 * A[i + 2]) / 3; D[i] = D[i + 1] = D[i + 2] = l; }
      D[i + 3] = 255;
    }
    og.putImageData(od, 0, 0);
    const blob = await out.convertToBlob({ type: 'image/png' });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { pct: (100 * n) / (w * h), png: btoa(s) };
  }, [a.toString('base64'), b.toString('base64'), CHANNEL]);
}
// The emulator's canvas can be captured between frames (all black): retry until a real frame lands.
async function capture(p) {
  let buf;
  for (let i = 0; i < 60; i++) { buf = await p.screenshot(); if (buf.length > 30000) return buf; await p.waitForTimeout(80); }
  return buf;
}
async function golden(p, state, url) {
  const shot = await capture(p);
  const file = join(GOLDENS, `${state}.png`);
  const entry = { state, viewport: `${VIEW.width}x${VIEW.height}`, url, build: BUILD, date: new Date().toISOString(), status: 'candidate' };
  if (!existsSync(file)) {
    writeFileSync(file, shot);
    manifest.goldens = manifest.goldens.filter((g) => g.state !== state).concat(entry);
    results.push({ state, pct: null });
    return ok(true, `golden ${state}`, `no golden yet: captured as candidate goldens/${state}.png`);
  }
  const r = await diff(readFileSync(file), shot);
  if (r.png) writeFileSync(join(DIFFS, `${state}.png`), Buffer.from(r.png, 'base64'));
  writeFileSync(join(DIFFS, `${state}.actual.png`), shot);
  results.push({ state, pct: r.pct });
  if (!manifest.goldens.some((g) => g.state === state)) manifest.goldens.push(entry);
  return ok(r.pct <= TOLERANCE, `golden ${state}`, `${r.pct.toFixed(2)}% pixels differ (<= ${TOLERANCE}%)${r.size ? ' size ' + r.size : ''}, diff goldens/diff/${state}.png`);
}
// Let the scene settle for a capture: no transition running, then a fixed pause.
// `moving` can read false for a frame between a screen change and its glide, so also wait for every
// visible target to be on screen.
const settle = async (p, ms = 900) => {
  await p.waitForTimeout(150);
  await until(p, () => { const m = window.__menu, on = m.hands.targetsOnScreen(); return !m.moving && m.targets.filter((o) => o.visible).every((o) => on[o.name]); }, null, 15000);
  await p.waitForTimeout(ms);
};

// ---- XR helpers (as the theme repo's tools/xr.mjs) ----
const head = (p, y, yawDeg, pitchDeg) => p.evaluate(([hy, yw, pt]) => {
  const d = window.__xrDevice, r = Math.PI / 180, cy = Math.cos(yw * r / 2), sy = Math.sin(yw * r / 2), cp = Math.cos(pt * r / 2), sp = Math.sin(pt * r / 2);
  d.position.set(0, hy, 0);
  d.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);   // yaw then pitch
}, [y, yawDeg, pitchDeg]);
const forward = (p) => p.evaluate(() => { const f = window.__menu.context.camera.forward; return [f.x, f.y, f.z]; });
const fmt = (v) => v.map((x) => x.toFixed(2)).join(',');
// Aim the right controller from hand height at a target's hit-plane centre.
const aim = (p, name) => p.evaluate((n) => {
  const m = window.__menu, dev = window.__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), hd = dev.position;
  c.position.set(hd.x + 0.18, hd.y - 0.35, hd.z - 0.25);
  const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
  const t = m.targets.find((x) => x.name === n).hit.getPosition();
  let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z };
  const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
  let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn);   // rotation taking -Z onto d
  c.quaternion.set(q[0], q[1], q[2], q[3]);
}, name);
const target = (p, name) => p.evaluate((n) => { const o = window.__menu.targets.find((x) => x.name === n); return { hover: o.hover, arm: o.arm, screen: window.__menu.screen, plays: window.__menu.playCount }; }, name);
const trigger = (p, v) => p.evaluate((val) => window.__xrDevice.controllers.right.updateButtonValue('trigger', val), v);
async function enterVr(p, label) {
  const button = p.locator('button.aerobeat-vr-button');
  await until(p, () => window.__menu.xr.available, null, 8000);
  ok(await button.isVisible(), `${label}: Enter VR button shown`, await button.textContent());
  await button.click();
  ok(await until(p, () => window.__menu.xr.active, null, 10000), `${label}: VR session active`);
  ok((await button.textContent()) === 'Exit VR', `${label}: button reads Exit VR`);
  await head(p, 1.6, 0, 0);
  await p.waitForTimeout(600);
}
// Ambient bubble pop (runtime ctx.addPoppable): a real click on a bubble clear of every target.
async function popOne(p, label) {
  const r = await p.evaluate(() => {
    const m = window.__menu, cam = m.context.camera.camera, rects = Object.values(m.hands.targetsOnScreen());
    const W = innerWidth, H = innerHeight;
    let best = null;
    m.poppables.forEach((b, i) => {
      if (!b.enabled || !b.entity.enabled) return;
      const c = cam.worldToScreen(b.entity.getPosition());
      if (c.z <= 0 || c.x < 30 || c.y < 30 || c.x > W - 30 || c.y > H - 30) return;
      if (rects.some((q) => c.x > q.left - 40 && c.x < q.right + 40 && c.y > q.top - 40 && c.y < q.bottom + 40)) return;
      if (!best) best = { i, x: c.x, y: c.y };
    });
    return { n: m.poppables.length, best, screen: m.screen.id };
  });
  if (!ok(r.n > 0 && r.best, `${label}: poppable bubbles registered and one is clear of the menu`, `${r.n} poppables`)) return;
  await p.mouse.click(r.best.x, r.best.y);
  await p.waitForTimeout(150);
  const after = await p.evaluate((i) => ({ enabled: window.__menu.poppables[i].enabled, screen: window.__menu.screen.id }), r.best.i);
  ok(!after.enabled && after.screen === r.screen, `${label}: a real click pops the bubble without selecting a target`, JSON.stringify({ at: [Math.round(r.best.x), Math.round(r.best.y)], ...after }));
  await p.mouse.move(1, 1);
}
// The in-VR "Exit VR" control (shared runtime, every theme): aim the controller at it and hold the
// trigger; VR ends and the flat design view returns.
async function exitVrInVr(p, label) {
  ok(await p.evaluate(() => Boolean(window.__menu.exitVr?.enabled)), `${label}: in-VR Exit VR control shown`);
  await p.evaluate(() => {
    const m = window.__menu, dev = window.__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), hd = dev.position;
    c.position.set(hd.x + 0.18, hd.y - 0.35, hd.z - 0.25);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    const t = m.exitVr.getPosition();
    let d = { x: t.x - o.x, y: t.y - o.y, z: t.z - o.z };
    const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
    let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn);
    c.quaternion.set(q[0], q[1], q[2], q[3]);
  });
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => window.__menu.hands.targets.find((t) => t.name === 'exit-vr')?.hovered === true), `${label}: controller ray hovers Exit VR`);
  await trigger(p, 1);
  const left = await until(p, () => !window.__menu.xr.active, null, 4000);
  await trigger(p, 0);
  const after = await p.evaluate(() => { const m = window.__menu, c = m.context.camera.getPosition(), P = m.context.cameraPosition; return { off: Math.hypot(c.x - P.x, c.y - P.y, c.z - P.z), label: document.querySelector('button.aerobeat-vr-button').textContent }; });
  ok(left && after.label === 'Enter VR' && after.off < 1e-6, `${label}: holding the trigger on Exit VR leaves VR; flat view back`, JSON.stringify(after));
}
async function exitVr(p, label) {
  // While presenting the emulator's view covers the page (as a headset does): press the button
  // through its own click handler, as the browser's DOM overlay or system menu would.
  await p.locator('button.aerobeat-vr-button').dispatchEvent('click');
  await until(p, () => !window.__menu.xr.active, null, 8000);
  const after = await p.evaluate(() => {
    const m = window.__menu, f = m.context.camera.forward, c = m.context.camera.getPosition(), P = m.context.cameraPosition;
    return { active: m.xr.active, off: Math.hypot(c.x - P.x, c.y - P.y, c.z - P.z), fx: f.x, label: document.querySelector('button.aerobeat-vr-button').textContent };
  });
  ok(!after.active && after.label === 'Enter VR', `${label}: Exit VR ends the session (button reads Enter VR)`);
  ok(after.off < 1e-6 && Math.abs(after.fx) < 1e-6, `${label}: camera back at the design view`, `offset ${after.off.toExponential(1)} m`);
}
// Controller ray on rec-1, trigger held: it hovers, arms and opens rec-1's preview.
async function selectRec1(p, label) {
  await aim(p, 'rec-1');
  await p.waitForTimeout(400);
  let s = await target(p, 'rec-1');
  ok(s.hover && s.screen.id === 'home', `${label}: controller ray hovers rec-1 (no trigger, still home)`, JSON.stringify(s));
  await trigger(p, 1);
  await p.waitForTimeout(250);
  s = await target(p, 'rec-1');
  ok(s.arm > 0 && s.arm < 1, `${label}: trigger held: rec-1 arms`, `arm ${s.arm.toFixed(2)}`);
  await p.waitForTimeout(700);
  await trigger(p, 0);
  await until(p, () => window.__menu.screen.id === 'preview', null, 8000);
  await settle(p, 200);
  s = await screen(p);
  ok(s.id === 'preview' && s.index === 1, `${label}: rec-1 selected: its playlist preview opens`, JSON.stringify(s));
}

// ======== 1. Index page: click through each link ========
{
  const { ctx, p, errors } = await newPage();
  const res = await p.goto(BASE, { waitUntil: 'load' });
  ok(res.ok(), `index ${BASE} loads`, `HTTP ${res.status()}`);
  for (const [text, path] of [['Frutiger Aqua 360', 'theme-demo/aqua-360/index.html'], ['Aero 360', 'theme-demo/aero-360/index.html'], ['Theme picker', 'theme-demo/index.html']]) {
    // By href: hasText matches substrings, and "Aero 360" also matches the "Frutiger aero 360° vN" concept cards.
    await p.locator(`a.card[href="${path}"]`, { hasText: text }).click();
    await p.waitForURL((u) => u.href === page(path), { timeout: 30000 }).catch(() => {});
    const started = await ready(p);
    const n = started ? Object.keys(await rects(p)).length : 0;
    ok(p.url() === page(path) && started && n >= 5, `index link "${text}" opens ${path} and the menu starts`, `${n} targets on screen`);
    await p.goBack({ waitUntil: 'load' });
  }
  ok(errors.length === 0, 'index journey: no page errors', errors.join(' | '));
  await ctx.close();
}

// ======== 2. aqua-360 flat: hover + hold on rec-1, Back ========
const AQUA = page('theme-demo/aqua-360/index.html');
{
  const { ctx, p, errors } = await newPage();
  await p.goto(AQUA, { waitUntil: 'load' });
  ok(await ready(p), 'aqua flat: menu ready');
  await rest(p); await settle(p);
  await golden(p, 'aqua-flat-home', AQUA);
  await popOne(p, 'aqua flat');
  const [x, y] = centre((await rects(p))['rec-1']);
  await p.mouse.move(x, y, { steps: 5 });
  await p.waitForTimeout(200);
  const mid = await target(p, 'rec-1');
  ok(mid.hover && mid.arm > 0 && mid.arm < 1, 'aqua flat: mouse on rec-1 hovers and the hold arms it', `arm ${mid.arm.toFixed(2)}`);
  ok(await until(p, () => window.__menu.screen.id === 'preview' && window.__menu.screen.index === 1, null, 8000), 'aqua flat: hold on rec-1 opens its playlist preview', JSON.stringify(await screen(p)));
  await settle(p, 0); await rest(p); await settle(p);
  await golden(p, 'aqua-flat-preview', AQUA);
  const [bx, by] = centre((await rects(p)).back);
  await p.mouse.move(bx, by, { steps: 5 });
  ok(await until(p, () => window.__menu.screen.id === 'home', null, 8000), 'aqua flat: hold on Back returns home');
  ok(errors.length === 0, 'aqua flat: no page errors', errors.join(' | '));
  await ctx.close();
}

// ======== 3. aqua-360 VR ========
{
  const { ctx, p, errors } = await newPage({ xr: true });
  await p.goto(AQUA, { waitUntil: 'load' });
  ok(await ready(p), 'aqua VR: menu ready (IWER Quest 3 injected)');
  await enterVr(p, 'aqua VR');
  const band = await p.evaluate(() => {
    const m = window.__menu, P = m.context.camera.getPosition(), on = m.hands.targetsOnScreen();
    return m.targets.filter((o) => o.visible).map((o) => {
      const q = o.root.getPosition(), r = on[o.name], k = o.root.getLocalScale().x, d = Math.hypot(q.x - P.x, q.y - P.y, q.z - P.z);
      const hw = r ? r.right - r.left : 0;
      return { n: o.name, k, f: o.view.f, d, ang: (hw * o.px * k) / d, flatAng: (hw * o.px) / (d / k) };
    });
  });
  ok(band.length >= 5 && band.every((b) => b.f === 0), 'aqua VR: every visible target meets the sea (view.f === 0)', band.map((b) => `${b.n} f=${b.f}`).join(', '));
  ok(band.every((b) => b.k > 1), 'aqua VR: every visible target is enlarged (k > 1)', band.map((b) => `${b.n} k=${b.k.toFixed(2)} at ${b.d.toFixed(1)} m`).join(', '));
  ok(band.every((b) => b.flatAng > 0 && Math.abs(b.ang / b.flatAng - 1) < 0.01), 'aqua VR: every visible target keeps its flat-view angular size (within 1%)', band.map((b) => `${b.n} ${(b.ang * 57.3).toFixed(1)}/${(b.flatAng * 57.3).toFixed(1)} deg`).join(', '));
  await golden(p, 'aqua-vr-north', AQUA);
  // looking down at the hero where it meets the water
  // The controller ray hitting the sea spawns wrist ripples at a random phase (they change ~5% of the
  // frame looking down). Point the controller up at the sky and let the last ripples fade (life <= 1.4 s).
  await p.evaluate(() => { const c = window.__xrDevice.controllers.right; c.position.set(0.18, 1.25, -0.25); c.quaternion.set(0.3827, 0, 0, 0.9239); });
  await head(p, 1.6, 0, -12); await p.waitForTimeout(1800);
  await golden(p, 'aqua-vr-hero-water', AQUA);
  await head(p, 1.6, 0, 0); await p.waitForTimeout(400);
  await selectRec1(p, 'aqua VR');
  await aim(p, 'play');
  await p.waitForTimeout(400);
  let s = await target(p, 'play');
  ok(s.hover, 'aqua VR: controller ray hovers Play');
  const plays0 = s.plays;
  await trigger(p, 1);
  await p.waitForTimeout(1600);
  s = await target(p, 'play');
  ok(s.plays - plays0 === 1, 'aqua VR: trigger held 1.6 s on Play fires exactly once', `${s.plays - plays0} time(s)`);
  await trigger(p, 0);
  await p.waitForTimeout(300);
  await exitVr(p, 'aqua VR');
  ok(errors.length === 0, 'aqua VR: no page errors', errors.join(' | '));
  await ctx.close();
}

// ======== 4. aero-360 VR (and its flat home golden) ========
const AERO = page('theme-demo/aero-360/index.html');
{
  const { ctx, p, errors } = await newPage({ xr: true });
  await p.goto(AERO, { waitUntil: 'load' });
  ok(await ready(p), 'aero: menu ready (IWER Quest 3 injected)');
  ok(await p.evaluate(() => window.__menu.theme.themeVersion >= '0.2.0'), 'aero: frosted glass panel theme (0.2.0+)', await p.evaluate(() => window.__menu.theme.themeVersion));
  await rest(p); await settle(p, 1500);
  await golden(p, 'aero-flat-home', AERO);
  await popOne(p, 'aero flat');
  await enterVr(p, 'aero VR');
  await golden(p, 'aero-vr-north', AERO);
  for (const [name, yaw, want] of [['north', 0, (f) => f[2] < -0.9], ['east', -90, (f) => f[0] > 0.9], ['south', 180, (f) => f[2] > 0.9], ['west', 90, (f) => f[0] < -0.9]]) {
    await head(p, 1.6, yaw, 0); await p.waitForTimeout(400);
    const f = await forward(p);
    const shot = await capture(p);
    ok(want(f) && shot.length > 30000, `aero VR: look ${name}: the camera turns and the scene renders`, `forward ${fmt(f)}, frame ${(shot.length / 1024).toFixed(0)} KB`);
  }
  await head(p, 1.6, 0, 0); await p.waitForTimeout(400);
  await selectRec1(p, 'aero VR');
  await exitVrInVr(p, 'aero VR');
  ok(errors.length === 0, 'aero VR: no page errors', errors.join(' | '));
  await ctx.close();
}

// ======== 5. Theme picker: switch by clicking the in-scene picker, and back ========
const PICKER = page('theme-demo/index.html');
{
  const { ctx, p, errors } = await newPage({ xr: true });
  await p.goto(PICKER, { waitUntil: 'load' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'load' });
  const idle = () => until(p, () => window.__themeReady && window.__menu && !window.__menu.moving && window.__picker?.live, null, 60000);
  ok(await until(p, () => window.__compReady === true && window.__themeReady, null, 60000) && await idle(), 'picker: page ready');
  const vrButton = () => p.locator('button.aerobeat-vr-button').isVisible();
  const first = await p.evaluate(() => window.__themeReady);
  ok(first === 'frutiger-aqua', 'picker: starts with frutiger-aqua', first);
  await rest(p); await settle(p);
  await golden(p, 'picker-frutiger-aqua', PICKER);
  for (const want of ['frutiger-aero', 'frutiger-aqua']) {
    const [x, y] = centre((await rects(p))['theme-picker']);
    await p.mouse.click(x, y);
    const switched = await until(p, (t) => window.__themeReady === t, want, 60000) && await idle();
    ok(switched, `picker: a click on the in-scene picker loads ${want}`, String(await p.evaluate(() => window.__themeReady)));
    await until(p, () => window.__menu.xr.available, null, 8000);
    ok(await vrButton(), `picker: Enter VR button still present after switching to ${want}`);
    await rest(p); await settle(p);
    if (want === 'frutiger-aero') await golden(p, 'picker-frutiger-aero', PICKER);
    await p.mouse.move(800, 600); await p.waitForTimeout(300);   // leave the picker before the next click
  }
  ok(errors.length === 0, 'picker: no page errors', errors.join(' | '));
  await ctx.close();
}

// ======== 6. Camera: "Use camera" with the fake webcam ========
{
  const { ctx, p, errors } = await newPage({ camera: true });
  await p.goto(AQUA, { waitUntil: 'load' });
  ok(await ready(p) && await until(p, () => window.__camera, null, 30000), 'camera: aqua-360 ready with a Use camera button');
  await p.evaluate(() => { window.__used = [null, null]; window.__hands.onState((st) => { window.__used = st.wrists.map((w) => (w ? { x: w.x, y: w.y } : null)); }); });
  await p.click('.aerobeat-camera-button');
  await p.mouse.move(1599, 999);   // off every target: the camera owns the wrists
  const t0 = Date.now();
  const poses = await until(p, () => window.__camera.session?.cv.getStatus().poseFrameCount > 3, null, 90000);
  ok(poses, 'camera: poses arrive from the real CV service', poses ? `after ${((Date.now() - t0) / 1000).toFixed(1)} s` : JSON.stringify(await p.evaluate(() => window.__camera.status)));
  let both = 0, align = 0, n = 0;
  const end = Date.now() + 20000;
  while (poses && Date.now() < end && both < 10) {
    const s = await p.evaluate(() => ({ w: window.__camera.session.wrists, used: window.__used, marks: [0, 1].map((i) => (window.__used[i] ? window.__menu.wristCentre(i) : null)) }));
    n++;
    if (s.w[0] && s.w[1]) both++;
    for (const i of [0, 1]) if (s.used[i] && s.marks[i]) align = Math.max(align, Math.hypot(s.used[i].x - s.marks[i].x, s.used[i].y - s.marks[i].y));
    await p.waitForTimeout(150);
  }
  ok(both >= 10, 'camera: both wrists detected and shown', `both wrists in ${both}/${n} samples`);
  ok(align <= 2, 'camera: wrist markers sit on the detected wrists', `${align.toFixed(2)} px`);
  ok(errors.length === 0, 'camera: no page errors', errors.join(' | '));
  await ctx.close();
}

writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
await browser.close();
console.log('golden diffs: ' + results.map((r) => `${r.state} ${r.pct === null ? 'candidate' : r.pct.toFixed(2) + '%'}`).join(', '));
console.log(failed ? 'FAILED' : 'PASSED');
process.exit(failed ? 1 : 0);
