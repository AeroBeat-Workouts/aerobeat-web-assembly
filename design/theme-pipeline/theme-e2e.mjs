// Theme end-to-end test (pipeline step 8, checklist line 11), for any theme built on the menu runtime.
// It reads the theme's theme.json and exercises only the verbs the theme declares (pop, draw, launch,
// spin), with a mouse, a touch screen and an emulated VR headset (IWER, the Immersive Web Emulation
// Runtime: a fake WebXR device injected into the page before it loads):
//   - each declared verb works: mouse, touch (tap, or a touch drag for draw and spin), VR trigger
//     (VR squeeze for spin); a verb the runtime does not offer must be off (no toy registered);
//   - the theme registers no toy it does not declare;
//   - menu targets always win: pressing the centre of each home-screen target selects it, and no
//     verb fires; pressing just next to it (inside the menu band, a wrist radius around it) fires no
//     verb either; a draw stroke dragged into the band ends there;
//   - VR: enters VR, looks north, east, south and west (screenshots), checks the eye height (1.6 m),
//     the floor (at y = 0, not rotated, still at y = 0 with the head lowered) and true scale;
//   - no page errors anywhere.
// Song play is out of scope: gameplay lives in the game repo and has its own E2E.
//
//   node design/theme-pipeline/theme-e2e.mjs <theme-dir | review-copy-dir | URL> [options]
//     --manifest F     theme.json (default: <dir>/theme.json, <dir>/theme/theme.json, or fetched next to the URL)
//     --out DIR        screenshots and e2e.json (default: design/theme-pipeline/out/<theme id>/e2e)
//     --floor-entity N scene entity of the floor (default: the manifest's floor.elementId, else the first entity named *floor*)
//     --only-next      run only the flat "menu targets win" presses (over and next to each home target):
//                      the focused re-check for the band geometry, a few minutes instead of about 20
//   node design/theme-pipeline/theme-e2e.mjs --selftest   the band geometry of the next-to presses, no browser
//   Exit 0 all checks pass, 1 a check failed, 2 it could not run (bad input, no page).
// Playwright: $PLAYWRIGHT, else the fleet path (lib.mjs). IWER: $IWER, else node_modules/iwer in the
// theme or in a starting theme repo next to it (GUIDE step 0 runs npm ci there).
// Browser lock: the script runs Chromium under `flock <projects>/.browser.lock` by itself. Do not wrap it in
// flock; if it is wrapped anyway, or a tool that holds the lock runs it (BROWSER_LOCK_HELD=1), it notices and
// does not lock again (a second flock on the same file from a child would wait on its own parent forever).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pw, here, target, iwerSource, arg, positional, browserLock, browserLockHeld } from './lib.mjs';

// ---- band geometry (pure; --selftest) ----
/** The menu band's margin around each shown target (runtime: WRIST_DIAMETER / 2 = 28 px). */
export const BAND_PX = 28;
/** How far outside the target edge a next-to press sits (inside the band). */
export const NEXT_PX = 14;
/**
 * The next-to presses for target rect t: one per edge, NEXT_PX outside it. Each drag moves along its edge
 * (tangentially, `steps` moves of `step` px from the edge's middle), so every point of the press stays
 * strictly inside the band and outside the target: the press tests the band, never open scenery.
 * Returns [{edge, x, y, dx, dy}]; a click or tap uses only (x, y).
 */
export function nextPresses(t, { steps = 5, step = 4 } = {}) {
  const cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2;
  return [
    { edge: 'right', x: t.right + NEXT_PX, y: cy, dx: 0, dy: step },
    { edge: 'left', x: t.left - NEXT_PX, y: cy, dx: 0, dy: step },
    { edge: 'top', x: cx, y: t.top - NEXT_PX, dx: step, dy: 0 },
    { edge: 'bottom', x: cx, y: t.bottom + NEXT_PX, dx: step, dy: 0 },
  ].map((p) => ({ ...p, path: Array.from({ length: steps + 1 }, (_, i) => [p.x + p.dx * i, p.y + p.dy * i]) }));
}
/** Where a point sits against rect t: 'target' (on it), 'band' (within BAND_PX of it), or 'outside'. */
export function bandZone(t, x, y) {
  if (x >= t.left && x <= t.right && y >= t.top && y <= t.bottom) return 'target';
  if (x >= t.left - BAND_PX && x <= t.right + BAND_PX && y >= t.top - BAND_PX && y <= t.bottom + BAND_PX) return 'band';
  return 'outside';
}
if (process.argv.includes('--selftest')) {
  let bad = 0, n = 0;
  const check = (cond, label) => { n++; if (!cond) bad++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}`); };
  // the Spark failure: rec-3, mouse-drag from its right edge outward ended 34 px out, past the 28 px band
  const old = { x: 0 + 14, dx: 4, steps: 5 };
  check(old.x + old.dx * old.steps > BAND_PX, `regression: the old outward drag ended ${old.x + old.dx * old.steps} px out, past the ${BAND_PX} px band (why rec-3 at 1554,330 popped scenery)`);
  const rects = [{ left: 1300, top: 220, right: 1540, bottom: 440 }, { left: 0, top: 0, right: 10, bottom: 10 }, { left: 600, top: 300, right: 1000, bottom: 700 }];
  for (const t of rects) for (const p of nextPresses(t)) {
    const zones = p.path.map(([x, y]) => bandZone(t, x, y));
    check(zones.every((z) => z === 'band'), `rect ${t.left},${t.top}-${t.right},${t.bottom} ${p.edge}: all ${p.path.length} drag points in the band, none on the target (${[...new Set(zones)].join(',')})`);
  }
  check(nextPresses(rects[0]).find((p) => p.edge === 'right').x === 1554, 'a target whose right edge is at 1540 gets its right-edge press at x 1554, the Spark failure\'s start point');
  console.log(bad ? `${bad} of ${n} failed` : `all ${n} passed`);
  process.exit(bad ? 1 : 0);
}

if (!browserLockHeld() && spawnSync('sh', ['-c', 'command -v flock']).status === 0) {
  const r = spawnSync('flock', [browserLock, process.execPath, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, BROWSER_LOCK_HELD: '1' } });
  process.exit(r.status ?? 2);
}

// boolean flags: take them out of argv first (positional() treats every --flag as taking a value)
const onlyNext = process.argv.includes('--only-next');
process.argv = process.argv.filter((a) => a !== '--only-next');
const input = positional()[0];
if (!input) { console.error('usage: node theme-e2e.mjs <theme-dir | review-copy-dir | URL> [--manifest theme.json] [--out DIR] [--floor-entity NAME]'); process.exit(2); }
const die = (m) => { console.error(`theme-e2e.mjs: ${m}`); process.exit(2); };

// --- the manifest ---
let manifest = null;
const tryJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
if (arg('--manifest')) { manifest = tryJson(resolve(arg('--manifest'))); if (!manifest) die(`cannot read ${arg('--manifest')}`); }
else if (!/^https?:\/\//.test(input)) {
  for (const f of ['theme.json', 'theme/theme.json']) if (!manifest && existsSync(join(input, f))) manifest = tryJson(join(input, f));
}
let page = null, browser = null, server = null;
const { url, server: srv } = await target(input).catch((e) => die(e.message));
server = srv;
if (!manifest) {
  for (const rel of ['theme/theme.json', '../theme.json', 'theme.json']) {
    if (manifest) break;
    const r = await fetch(new URL(rel, url)).catch(() => null);
    if (r?.ok) manifest = await r.json().catch(() => null);
  }
}
if (!manifest) die('no theme.json found; pass --manifest');
const declared = (manifest.verbs ?? []).map((v) => v.name);
const outDir = resolve(arg('--out', join(here, 'out', manifest.id ?? 'theme', 'e2e')));
mkdirSync(outDir, { recursive: true });
let iwer;
try { iwer = iwerSource([resolve(input)]); } catch (e) { die(e.message); }

// --- results ---
const results = [];
const ok = (cond, label, detail = '') => {
  results.push({ ok: Boolean(cond), label, detail });
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}${detail ? ': ' + detail : ''}`);
};
const errors = [];
const sleep = (ms) => page.waitForTimeout(ms);
const shot = async (file) => {   // the emulator can be captured between frames (blank): retry
  for (let i = 0; i < 20; i++) { const b = await page.screenshot({ path: join(outDir, file) }); if (b.length > 20000) return file; await sleep(80); }
  return file;
};

// --- in-page helpers (installed after load) ---
async function install() {
  await page.evaluate(() => {
    // count every target selection (hands' records: mouse/touch click, two-wrist hold, VR ray)
    window.__e2eSel = {};
    for (const t of window.__hands.targets) {
      if (t.__e2e) continue;
      const f = t.onSelect; t.__e2e = f;
      t.onSelect = (...a) => { window.__e2eSel[t.name] = (window.__e2eSel[t.name] ?? 0) + 1; return f?.(...a); };
    }
    const m = window.__menu;
    // verbs: the runtime's probe hooks (menu.verbs); an older runtime has only poppables
    window.__e2eVerbs = () => m.verbs ?? { supported: { pop: 1 }, poppables: m.poppables ?? [], surfaces: [], skies: [], spinnables: [] };
    // a watcher that ORs what happens every frame and every 16 ms (drawing, grabbing)
    window.__e2eWatch = () => {
      const w = { drawing: false, grabbed: false };
      const tick = () => { const v = window.__e2eVerbs(); if (v.surfaces.some((s) => s.drawing)) w.drawing = true; if (v.spinnables.some((s) => s.grabbed)) w.grabbed = true; };
      const id = setInterval(tick, 16);
      const raf = () => { tick(); if (!w.done) requestAnimationFrame(raf); }; raf();
      window.__e2eW = w; w.stop = () => { w.done = true; clearInterval(id); return { drawing: w.drawing, grabbed: w.grabbed }; };
    };
    // Poppables under the pointer during a press. A theme also disables its own poppables (fading,
    // drifting off), so only one that was under the pointer path or the controller ray counts as popped.
    window.__e2eUnder = new Set();
    window.__e2eMark = (x, y) => {
      const cam = m.context.camera;
      window.__e2eVerbs().poppables.forEach((p, i) => {
        if (!p.enabled) return;
        const w = p.entity.getPosition(), c = cam.camera.worldToScreen(w), e = cam.camera.worldToScreen(w.clone().add(cam.right.clone().mulScalar(p.radius)));
        if (w.clone().sub(cam.getPosition()).dot(cam.forward) > 0 && Math.hypot(c.x - x, c.y - y) <= Math.abs(e.x - c.x) + 12) window.__e2eUnder.add(i);
      });
    };
    window.__e2eMarkRay = () => {
      const dev = window.__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition();
      const o = [R.x + c.position.x, R.y + c.position.y, R.z + c.position.z];
      const [qx, qy, qz, qw] = [c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w];
      // -Z rotated by the controller quaternion
      const d = [-(2 * (qx * qz + qw * qy)), -(2 * (qy * qz - qw * qx)), -(1 - 2 * (qx * qx + qy * qy))];
      window.__e2eVerbs().poppables.forEach((p, i) => {
        if (!p.enabled) return;
        const w = p.entity.getPosition(), v = [w.x - o[0], w.y - o[1], w.z - o[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
        if (t > 0 && Math.hypot(v[0] - t * d[0], v[1] - t * d[1], v[2] - t * d[2]) <= p.radius * 1.5 + 0.05) window.__e2eUnder.add(i);
      });
    };
    window.__e2eSnap = () => {
      const v = window.__e2eVerbs();
      return { under: [...window.__e2eUnder], pops: v.poppables.map((p) => p.enabled), skies: v.skies.map((k) => k.last), spins: v.spinnables.map((s) => Math.hypot(...s.angularVelocity)),
        sel: { ...window.__e2eSel }, screen: m.screen.id };
    };
  });
}
const snap = () => page.evaluate(() => window.__e2eSnap());
const watch = () => page.evaluate(() => { window.__e2eUnder = new Set(); window.__e2eWatch(); });
const mark = (x, y) => page.evaluate(([a, b]) => window.__e2eMark(a, b), [x, y]);
const unwatch = () => page.evaluate(() => window.__e2eW.stop());
const idle = () => page.waitForFunction(() => window.__menu.targets.every((o) => !o.visible || o.live) && !window.__menu.moving, null, { timeout: 20000 }).catch(() => {});
const rects = () => page.evaluate(() => window.__hands.targetsOnScreen());
const selCount = (s) => Object.values(s.sel).reduce((a, b) => a + b, 0);
/** What fired between two snapshots: pops (of the given poppable indices, or any), launches, spins, selections. */
function fired(a, b, w, pops = null) {
  const popped = a.pops.map((e, i) => e && !b.pops[i] && b.under.includes(i) && (!pops || pops.includes(i)) ? i : -1).filter((i) => i >= 0);
  return {
    pop: popped.length > 0, popped,
    launch: b.skies.some((t, i) => t !== a.skies[i]),
    draw: Boolean(w?.drawing),
    spin: Boolean(w?.grabbed) || b.spins.some((s, i) => s > (a.spins[i] ?? 0) + 0.05),
    select: selCount(b) - selCount(a),
  };
}
const verbsFired = (f) => ['pop', 'launch', 'draw', 'spin'].filter((k) => f[k]);
/** Back to the home screen (selects Back through the runtime, not counted). */
async function home() {
  for (let i = 0; i < 3; i++) {
    await idle();
    if (await page.evaluate(() => window.__menu.screen.id) === 'home') return;
    await page.evaluate(() => { const t = window.__hands.targets.find((x) => x.name === 'back'); (t.__e2e ?? t.onSelect)(); });
    await sleep(300);
  }
  await idle();
}

// ======================================================================================
// Flat page: mouse and touch
// ======================================================================================
const W = 1600, H = 1000;
browser = await pw.chromium.launch();
const context = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true });
page = await context.newPage();
page.on('pageerror', (e) => errors.push(`flat: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`flat: ${m.text()}`); });
const loaded = await page.goto(url, { waitUntil: 'load', timeout: 120000 }).then(() => page.waitForFunction(() => window.__compReady === true && window.__menu && window.__hands, null, { timeout: 120000 })).then(() => true, (e) => e.message);
if (loaded !== true) { await browser.close(); server?.close(); die(`${url}: the demo did not become ready (${loaded})`); }
await install();
await idle(); await sleep(600);
const cdp = await context.newCDPSession(page);
const canvasAt = await page.evaluate(() => { const r = window.__menu.app.graphicsDevice.canvas.getBoundingClientRect(); return [r.left, r.top]; });
const px = (x, y) => [x + canvasAt[0], y + canvasAt[1]];

// Declared verbs against what the theme registered and what the runtime offers.
const reg = await page.evaluate(() => { const v = window.__e2eVerbs(); return { supported: { ...v.supported }, pop: v.poppables.length, draw: v.surfaces.length, launch: v.skies.length, spin: v.spinnables.length }; });
const active = {};   // verb -> exercised (declared, supported and registered)
for (const name of ['pop', 'draw', 'launch', 'spin']) {
  const isDeclared = declared.includes(name), supported = Boolean(reg.supported[name]), n = reg[name];
  if (isDeclared && supported) { ok(n > 0, `${name}: declared in theme.json and registered with the runtime`, `${n} registered`); active[name] = n > 0; }
  else if (isDeclared) ok(n === 0, `${name}: declared, but this runtime does not offer it: off (fallback ${(manifest.verbs.find((v) => v.name === name) ?? {}).fallback})`, `${n} registered`);
  else ok(n === 0, `${name}: not declared in theme.json, and the theme registers none`, `${n} registered`);
}
console.log(`verbs exercised: ${Object.keys(active).filter((k) => active[k]).join(', ') || 'none'} (theme.json declares ${declared.join(', ') || 'none'})`);

// A parking spot for the mouse (its simulated wrists must not hold a target).
const park = async () => {
  const r = Object.values(await rects());
  const spot = [[8, H - 8], [W - 8, H - 8], [8, 8], [W - 8, 8]].find(([x, y]) => !r.some((t) => x > t.left - 80 && x < t.right + 80 && y > t.top - 80 && y < t.bottom + 80)) ?? [8, H - 8];
  await page.mouse.move(...px(...spot));
};
await park();

/** A flat-view press. kind: mouse-click, mouse-drag, tap, touch-drag. Returns what fired. */
async function press(kind, x, y, { dx = 14, dy = 0, steps = 12, pops = null } = {}) {
  const a = await snap(); await watch();
  const [X, Y] = px(x, y);
  await mark(x, y);
  for (let i = 1; i <= steps && kind.endsWith('drag'); i++) await mark(x + dx * i, y + dy * i);
  if (kind === 'mouse-click') { await page.mouse.move(X, Y); await page.mouse.down(); await sleep(40); await page.mouse.up(); }
  else if (kind === 'mouse-drag') {
    await page.mouse.move(X, Y); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { await page.mouse.move(X + dx * i, Y + dy * i); await sleep(16); }
    await page.mouse.up();
  } else if (kind === 'tap') await page.touchscreen.tap(X, Y);
  else if (kind === 'touch-drag') {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X, y: Y }] });
    for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X + dx * i, y: Y + dy * i }] }); await sleep(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await sleep(250);
  const w = await unwatch(), b = await snap();
  if (kind.startsWith('mouse')) await park();
  return fired(a, b, w, pops);
}
const fmtF = (f) => `fired: ${verbsFired(f).join(', ') || 'no verb'}${f.popped.length ? ` (popped ${f.popped.join(',')})` : ''}, selections ${f.select}`;

// Free screen points (off the menu band with a margin), for each verb.
const free = (r, x, y, m = 40) => x > 4 && x < W - 4 && y > 4 && y < H - 4 && !Object.values(r).some((t) => x > t.left - 28 - m && x < t.right + 28 + m && y > t.top - 28 - m && y < t.bottom + 28 + m);
async function poppableSpot(exclude = []) {
  for (let i = 0; i < 25; i++) {
    const p = await page.evaluate(() => {
      const m = window.__menu, cam = m.context.camera, rs = window.__hands.targetsOnScreen();
      return window.__e2eVerbs().poppables.map((p, i) => {
        const w = p.entity.getPosition(), c = cam.camera.worldToScreen(w), e = cam.camera.worldToScreen(w.clone().add(cam.right.clone().mulScalar(p.radius)));
        const inFront = w.clone().sub(cam.getPosition()).dot(cam.forward) > 0.3;
        return { i, x: c.x, y: c.y, r: Math.abs(e.x - c.x), ok: p.enabled && p.entity.enabled && inFront, rs };
      });
    });
    const r = p[0]?.rs ?? {};
    const c = p.filter((b) => b.ok && b.r > 6 && !exclude.includes(b.i) && free(r, b.x, b.y, b.r + 20)).sort((a, b) => b.r - a.r)[0];
    if (c) return c;
    await sleep(300);
  }
  return null;
}

if (onlyNext) console.log('--only-next: verb checks and VR skipped; only the flat over/next-to presses run');
// ---- pop: mouse click, touch tap ----
if (active.pop && !onlyNext) {
  const used = [];
  for (const kind of ['mouse-click', 'tap']) {
    const b = await poppableSpot(used);
    if (!b) { ok(false, `pop (${kind}): a poppable clear of the menu band, on screen`); continue; }
    used.push(b.i);
    const f = await press(kind, b.x, b.y, { pops: [b.i] });
    ok(f.popped.includes(b.i) && f.select === 0, `pop (${kind}) on a poppable clear of the menu: it pops, no target selected`, `poppable ${b.i} at ${b.x.toFixed(0)},${b.y.toFixed(0)} (r ${b.r.toFixed(0)} px); ${fmtF(f)}`);
  }
  await shot('flat-pop.png');
}

// ---- draw: mouse drag, touch drag; a drag into the menu band ends ----
let drawAt = null;
if (active.draw && !onlyNext) {
  const r = await rects();
  // candidates: the projected surface centre first, then a grid over the lower part of the view
  const centre = await page.evaluate(() => { const s = window.__e2eVerbs().surfaces.find((x) => x.enabled); if (!s) return null; const c = window.__menu.context.camera.camera.worldToScreen(s.entity.getPosition()); return [c.x, c.y]; });
  const cands = [];
  for (let y = H - 20; y > H * 0.35; y -= 40) for (let x = 60; x < W - 60; x += 80) if (free(r, x, y, 10)) cands.push([x, y]);
  if (centre) cands.sort((a, b) => Math.hypot(a[0] - centre[0], a[1] - centre[1]) - Math.hypot(b[0] - centre[0], b[1] - centre[1]));
  for (const [x, y] of cands.slice(0, 40)) {
    const f = await press('mouse-drag', x, y, { dx: 3, steps: 6 });
    if (f.draw) { drawAt = [x, y]; break; }
  }
  if (!drawAt) ok(false, 'draw (mouse-drag): no point of the view starts a stroke (tried 40 points clear of the menu band)');
  else {
    for (const kind of ['mouse-drag', 'touch-drag']) {
      const f = await press(kind, drawAt[0], drawAt[1], { dx: 10, dy: -2, steps: 14 });
      ok(f.draw && f.select === 0 && !f.launch && !f.pop, `draw (${kind}) on the draw surface: one stroke, no target selected, no other verb`, `at ${drawAt.join(',')}; ${fmtF(f)}`);
    }
    await shot('flat-draw.png');
    // drag from the surface toward the nearest target: the stroke ends inside the band
    const tgt = Object.entries(r).map(([n, t]) => ({ n, x: (t.left + t.right) / 2, y: (t.top + t.bottom) / 2, t })).sort((a, b) => Math.hypot(a.x - drawAt[0], a.y - drawAt[1]) - Math.hypot(b.x - drawAt[0], b.y - drawAt[1]))[0];
    const [X0, Y0] = px(...drawAt);
    await page.mouse.move(X0, Y0); await page.mouse.down();
    let ended = null, started = false;
    for (let i = 1; i <= 30; i++) {
      const x = drawAt[0] + (tgt.x - drawAt[0]) * i / 30, y = drawAt[1] + (tgt.y - drawAt[1]) * i / 30;
      await page.mouse.move(...px(x, y)); await sleep(20);
      const d = await page.evaluate(() => window.__e2eVerbs().surfaces.some((s) => s.drawing));
      if (d) started = true;
      const inBand = x > tgt.t.left - 28 && x < tgt.t.right + 28 && y > tgt.t.top - 28 && y < tgt.t.bottom + 28;
      if (inBand && ended === null) ended = !d;
    }
    await page.mouse.up(); await park(); await sleep(200);
    ok(started && ended === true, `draw: a stroke dragged into the menu band (toward ${tgt.n}) ends at the band`, `started ${started}, ended at the band ${ended}`);
    await home();
  }
}

// ---- launch: mouse click, touch tap on open sky ----
let skyAt = null;
if (active.launch && !onlyNext) {
  const r = await rects();
  const cands = [];
  for (let y = 10; y < H * 0.6; y += 30) for (let x = 40; x < W - 40; x += 90) if (free(r, x, y)) cands.push([x, y]);
  // highest first (most likely above the theme's minimum elevation)
  for (const [x, y] of cands.slice(0, 30)) {
    const f = await press('mouse-click', x, y);
    await sleep(500);                                // past the launch rate limit
    if (f.launch) { skyAt = [x, y]; break; }
  }
  if (!skyAt) ok(false, 'launch (mouse-click): no open sky in the view launches (tried 30 points clear of the menu band)');
  else {
    for (const kind of ['mouse-click', 'tap']) {
      const f = await press(kind, skyAt[0] + 30, skyAt[1]);
      ok(f.launch && f.select === 0, `launch (${kind}) on open sky: it launches, no target selected`, `at ${skyAt[0] + 30},${skyAt[1]}; ${fmtF(f)}`);
      await sleep(600);
    }
    await shot('flat-launch.png');
  }
}

// ---- spin: mouse drag, touch drag on a spinnable ----
if (active.spin && !onlyNext) {
  const pick = await page.evaluate(() => {
    const m = window.__menu, cam = m.context.camera, rs = window.__hands.targetsOnScreen();
    return { rs, list: window.__e2eVerbs().spinnables.map((s, i) => { const w = s.entity.getPosition(), c = cam.camera.worldToScreen(w), e = cam.camera.worldToScreen(w.clone().add(cam.right.clone().mulScalar(s.radius))); return { i, x: c.x, y: c.y, r: Math.abs(e.x - c.x), ok: s.enabled && w.clone().sub(cam.getPosition()).dot(cam.forward) > 0.3 }; }) };
  });
  const s = pick.list.filter((b) => b.ok && b.r > 8 && free(pick.rs, b.x, b.y, b.r)).sort((a, b) => b.r - a.r)[0];
  if (!s) ok(false, 'spin: a spinnable clear of the menu band, on screen');
  else for (const kind of ['mouse-drag', 'touch-drag']) {
    const f = await press(kind, s.x, s.y, { dx: Math.max(4, s.r / 6), steps: 6 });
    ok(f.spin && f.select === 0, `spin (${kind}) on a spinnable: it is grabbed and turns, no target selected`, `spinnable ${s.i} at ${s.x.toFixed(0)},${s.y.toFixed(0)}; ${fmtF(f)}`);
    await sleep(800);
  }
}

// ---- menu targets win: over and next to every home-screen target ----
await home(); await park(); await sleep(300);
const homeTargets = Object.keys(await rects());
let overOk = 0, overN = 0, nextOk = 0, nextN = 0;
const overFails = [], nextFails = [];
const kinds = ['mouse-click', 'tap', ...(active.draw || active.spin ? ['mouse-drag', 'touch-drag'] : [])];
for (const name of homeTargets) {
  for (const kind of kinds) {
    await home(); await sleep(200);
    const t = (await rects())[name]; if (!t) continue;
    const cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2;
    // over: no verb fires; a click or tap also selects the target (a drag need not: touch selects only by tap)
    const f = await press(kind, cx, cy, { dx: 4, steps: 5 });
    overN++;
    const needSelect = kind === 'mouse-click' || kind === 'tap';
    if ((!needSelect || f.select > 0) && !verbsFired(f).length) overOk++; else overFails.push(`${name} ${kind}: ${fmtF(f)}`);
    await home(); await sleep(200);
    // next to: 14 px outside each edge, inside the band (a 28 px wrist radius): no verb fires. A drag runs
    // along the edge, so its whole path stays in the band (nextPresses; checked by --selftest).
    const r2 = await rects(), t2 = r2[name];
    for (const p of nextPresses(t2)) {
      const { x, y } = p;
      if (p.path.some(([px2, py2]) => px2 < 4 || px2 > W - 4 || py2 < 4 || py2 > H - 4)) continue;
      // skip a press whose path touches another target (it would select that one: a different test)
      if (p.path.some(([px2, py2]) => Object.entries(r2).some(([n, o]) => n !== name && px2 >= o.left && px2 <= o.right && py2 >= o.top && py2 <= o.bottom))) continue;
      const g = await press(kind, x, y, { dx: p.dx, dy: p.dy, steps: p.path.length - 1 });
      nextN++;
      if (!verbsFired(g).length) nextOk++; else nextFails.push(`${name} ${kind} ${p.edge} at ${x.toFixed(0)},${y.toFixed(0)}: ${fmtF(g)}`);
      await sleep(active.launch ? 450 : 50);
      if (g.select) { await home(); await sleep(200); }
    }
  }
}
ok(overN > 0 && overOk === overN, `menu targets win (${kinds.join(', ')}): pressing the centre of each home target (${homeTargets.join(', ')}) fires no verb; a click or tap selects it`, `${overOk}/${overN}${overFails.length ? '; ' + overFails.slice(0, 4).join(' | ') : ''}`);
ok(nextN > 0 && nextOk === nextN, 'the menu band: presses just next to each target (14 px out, inside the wrist radius) fire no verb', `${nextOk}/${nextN}${nextFails.length ? '; ' + nextFails.slice(0, 4).join(' | ') : ''}`);
await home(); await shot('flat-home.png');
await context.close();

// ======================================================================================
// Emulated VR (IWER Meta Quest 3), right controller
// ======================================================================================
page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => errors.push(`vr: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`vr: ${m.text()}`); });
await page.addInitScript({ content: iwer + `
  ;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
await page.goto(url, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__compReady === true, null, { timeout: 120000 });
await install(); await idle();
await page.waitForFunction(() => window.__menu.xr.available, null, { timeout: 10000 }).catch(() => {});
const vrButton = page.locator('button.aerobeat-vr-button');
const canVr = await vrButton.isVisible().catch(() => false);
if (!onlyNext) ok(canVr, 'Enter VR button shown (immersive VR available)');
if (canVr && !onlyNext) {
  await vrButton.click();
  await page.waitForFunction(() => window.__menu.xr.active, null, { timeout: 15000 }).catch(() => {});
  ok(await page.evaluate(() => window.__menu.xr.active), 'VR session presenting');
  await sleep(600);
  const v = await page.evaluate(() => { const m = window.__menu, s = m.context.camera.parent.getScale(); return { scale: [s.x, s.y, s.z], space: m.xr.space, eye: m.context.camera.getPosition().y }; });
  ok(v.scale.every((k) => Math.abs(k - 1) < 1e-6) && v.space === 'local-floor', 'true scale: the viewer is not scaled, local-floor space', `scale ${v.scale.join(',')}, ${v.space}`);
  ok(Math.abs(v.eye - 1.6) < 0.02, 'eye 1.6 m above the floor', `${v.eye.toFixed(3)} m`);

  // look around: north, east, south, west (yaw counter-clockwise seen from above, so east is -90)
  const look = async (yaw, pitch, file) => {
    await page.evaluate(([y, p]) => {
      const r = Math.PI / 180, cy = Math.cos(y * r / 2), sy = Math.sin(y * r / 2), cp = Math.cos(p * r / 2), sp = Math.sin(p * r / 2);
      window.__xrDevice.quaternion.set(sp * cy, cp * sy, -sp * sy, cp * cy);
    }, [yaw, pitch]);
    await sleep(400);
    if (file) await shot(file);
    return page.evaluate(() => { const f = window.__menu.context.camera.forward; return [f.x, f.y, f.z]; });
  };
  const dirs = [['north', 0, (f) => f[2] < -0.9], ['east', -90, (f) => f[0] > 0.9], ['south', 180, (f) => f[2] > 0.9], ['west', 90, (f) => f[0] < -0.9]];
  for (const [n, yaw, test] of dirs) { const f = await look(yaw, 0, `vr-look-${n}.png`); ok(test(f), `VR: head ${n}, the camera faces ${n}`, `forward ${f.map((x) => x.toFixed(2)).join(',')}, vr-look-${n}.png`); }

  // the floor: at y = 0, not rotated, and still there with the head lowered
  const floorName = arg('--floor-entity') ?? manifest.floor?.elementId ?? null;
  const floorAt = async (y) => {
    await page.evaluate((hy) => { const d = window.__xrDevice, r = Math.PI / 180; d.position.set(0, hy, 0); d.quaternion.set(Math.sin(-80 * r / 2), 0, 0, Math.cos(-80 * r / 2)); }, y);
    await sleep(450);
    await shot(`vr-floor-${String(y).replace('.', '')}.png`);
    return page.evaluate((name) => {
      const root = window.__menu.app.root;
      let e = name ? root.findByName(name) : null;
      if (!e) e = root.find((x) => /floor/i.test(x.name) && (x.render || x.children.some((c) => c.render)))[0] ?? null;
      if (!e) return { name: null };
      const p = e.getPosition(), q = e.getRotation();
      return { name: e.name, y: +p.y.toFixed(4), q: [q.x, q.y, q.z, q.w].map((v) => +v.toFixed(5)), cam: +window.__menu.context.camera.getPosition().y.toFixed(3) };
    }, floorName);
  };
  // never rotates: the same rotation with the head at 1.6 m, at 0.2 m, and 1.5 s later
  let q0 = null;
  for (const y of [1.6, 0.2]) {
    const f = await floorAt(y);
    if (!q0) q0 = f.q;
    const same = f.q && f.q.every((v, i) => Math.abs(v - q0[i]) < 1e-4);
    ok(f.name && Math.abs(f.y) < 1e-3 && same && Math.abs(f.cam - y) < 0.02, `VR: looking down with the eye at ${y} m, the floor entity is at y = 0 and has not turned`, JSON.stringify(f));
  }
  await sleep(1500);
  const f2 = await floorAt(1.6);
  ok(f2.q && f2.q.every((v, i) => Math.abs(v - q0[i]) < 1e-4), 'VR: the floor does not rotate over time (1.5 s later)', JSON.stringify(f2.q));
  await page.evaluate(() => { window.__xrDevice.position.set(0, 1.6, 0); window.__xrDevice.quaternion.set(0, 0, 0, 1); });
  await sleep(400);

  const trigger = (val) => page.evaluate((x) => window.__xrDevice.controllers.right.updateButtonValue('trigger', x), val);
  const squeeze = (val) => page.evaluate((x) => window.__xrDevice.controllers.right.updateButtonValue('squeeze', x), val);
  /** Points the right controller at a world point; from beside the eye (eye) or from hand height. */
  const aimAt = (w, eye = true) => page.evaluate(([p, eyeSide]) => {
    const m = window.__menu, dev = window.__xrDevice, c = dev.controllers.right, R = m.context.camera.parent.getPosition(), head = dev.position;
    if (eyeSide) c.position.set(head.x + 0.05, head.y - 0.03, head.z); else c.position.set(head.x + 0.18, head.y - 0.35, head.z - 0.25);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    let d = { x: p[0] - o.x, y: p[1] - o.y, z: p[2] - o.z }; const L = Math.hypot(d.x, d.y, d.z); d = { x: d.x / L, y: d.y / L, z: d.z / L };
    let q = [d.y, -d.x, 0, 1 - d.z]; const qn = Math.hypot(...q); q = q.map((v) => v / qn);
    c.quaternion.set(q[0], q[1], q[2], q[3]);
  }, [w, eye]);
  /** A trigger press (held ms), with what fired. */
  const vrPress = async (holdMs = 200, pops = null) => {
    const a = await snap(); await watch();
    await page.evaluate(() => window.__e2eMarkRay());
    await trigger(1); await sleep(holdMs); await trigger(0); await sleep(300);
    const w = await unwatch(), b = await snap();
    return fired(a, b, w, pops);
  };

  // pop
  if (active.pop) {
    const p = await page.evaluate(() => {
      const m = window.__menu, rs = Object.values(m.hands.targetsOnScreen());
      return window.__e2eVerbs().poppables.map((p, i) => { const w = p.entity.getPosition(), d = m.designProject(w); return { i, w: [w.x, w.y, w.z], x: d.x, y: d.y, depth: d.depth, ok: p.enabled && p.entity.enabled }; })
        .filter((b) => b.ok && b.depth > 0.5 && b.depth < 15 && b.x > 20 && b.x < 1580 && b.y > 20 && b.y < 980 && !rs.some((t) => b.x > t.left - 70 && b.x < t.right + 70 && b.y > t.top - 70 && b.y < t.bottom + 70))
        .sort((a, b) => a.depth - b.depth)[0] ?? null;
    });
    if (!p) ok(false, 'VR pop: a poppable in front, clear of the menu band');
    else {
      await aimAt(p.w); await sleep(300);
      const f = await vrPress(200, [p.i]);
      ok(f.popped.includes(p.i) && f.select === 0, 'VR pop: controller aimed at a poppable, trigger pressed: it pops, no target selected', `poppable ${p.i}, ${p.depth.toFixed(2)} m; ${fmtF(f)}`);
      await shot('vr-pop.png');
    }
  }
  // draw: aim at the surface from hand height, hold the trigger and sweep
  if (active.draw) {
    const s = await page.evaluate(() => { const s = window.__e2eVerbs().surfaces.find((x) => x.enabled); const p = s.entity.getPosition(); return [p.x, p.y, p.z]; });
    await page.evaluate(() => { window.__xrDevice.quaternion.set(Math.sin(-0.35 / 2), 0, 0, Math.cos(-0.35 / 2)); });
    let drew = null;
    for (const off of [[0, 0], [-0.4, 0], [0.4, 0], [0, 0.4], [0, -0.4]]) {
      const a = await snap(); await watch();
      await aimAt([s[0] + off[0] - 0.4, s[1], s[2] + off[1]], false); await sleep(200);
      await trigger(1); await sleep(150);
      for (let i = 0; i <= 8; i++) { await aimAt([s[0] + off[0] - 0.4 + i * 0.1, s[1], s[2] + off[1]], false); await sleep(60); }
      await trigger(0); await sleep(250);
      const w = await unwatch(), f = fired(a, await snap(), w);
      if (f.draw) { drew = f; break; }
    }
    ok(drew && drew.select === 0, 'VR draw: trigger held and swept across the draw surface: a stroke, no target selected', drew ? fmtF(drew) : 'no stroke started (aimed at the surface entity and four offsets)');
    if (drew) await shot('vr-draw.png');
    await page.evaluate(() => window.__xrDevice.quaternion.set(0, 0, 0, 1)); await sleep(200);
  }
  // launch: open sky 40 degrees up, behind or to the side (away from the menu)
  if (active.launch) {
    let f = null;
    for (const bearing of [180, 90, -90, 30]) {
      const b = bearing * Math.PI / 180, e = 40 * Math.PI / 180;
      await page.evaluate((yaw) => { const r = Math.PI / 180, q = [0, Math.sin(-yaw * r / 2), 0, Math.cos(-yaw * r / 2)]; window.__xrDevice.quaternion.set(...q); }, bearing);
      await aimAt([Math.sin(b) * Math.cos(e) * 30, 1.6 + Math.sin(e) * 30, -Math.cos(b) * Math.cos(e) * 30]); await sleep(300);
      f = await vrPress(150);
      await sleep(500);
      if (f.launch) { await shot('vr-launch.png'); break; }
    }
    ok(f?.launch && f.select === 0, 'VR launch: controller aimed at open sky (40 degrees up), trigger pressed: it launches, no target selected', f ? fmtF(f) : '');
    await page.evaluate(() => window.__xrDevice.quaternion.set(0, 0, 0, 1)); await sleep(300);
  }
  // spin: squeeze on a spinnable, sweep, release
  if (active.spin) {
    const s = await page.evaluate(() => { const m = window.__menu, rs = Object.values(m.hands.targetsOnScreen());
      return window.__e2eVerbs().spinnables.map((s, i) => { const w = s.entity.getPosition(), d = m.designProject(w); return { i, w: [w.x, w.y, w.z], x: d.x, y: d.y, depth: d.depth, ok: s.enabled }; })
        .filter((b) => b.ok && !(b.depth > 0 && rs.some((t) => b.x > t.left - 60 && b.x < t.right + 60 && b.y > t.top - 60 && b.y < t.bottom + 60)))
        .sort((a, b) => Math.hypot(...a.w) - Math.hypot(...b.w))[0] ?? null; });
    if (!s) ok(false, 'VR spin: a spinnable clear of the menu');
    else {
      const yaw = Math.atan2(-s.w[0], -s.w[2]) * 180 / Math.PI;     // face it
      await page.evaluate((y) => { const r = Math.PI / 180; window.__xrDevice.quaternion.set(0, Math.sin(y * r / 2), 0, Math.cos(y * r / 2)); }, yaw);
      await aimAt(s.w, false); await sleep(300);
      const a = await snap(); await watch();
      await squeeze(1); await sleep(200);
      const right = [Math.cos(-yaw * Math.PI / 180), 0, Math.sin(-yaw * Math.PI / 180)];
      for (let i = 1; i <= 10; i++) { await aimAt([s.w[0] + right[0] * 0.08 * i, s.w[1], s.w[2] + right[2] * 0.08 * i], false); await sleep(30); }
      await squeeze(0); await sleep(300);
      const f = fired(a, await snap(), await unwatch());
      ok(f.spin && f.select === 0, 'VR spin: squeeze on a spinnable and sweep: it is grabbed and turns, no target selected', `spinnable ${s.i}; ${fmtF(f)}`);
      await shot('vr-spin.png');
      await page.evaluate(() => window.__xrDevice.quaternion.set(0, 0, 0, 1)); await sleep(300);
    }
  }

  // menu targets win in VR: the trigger held on each home target selects it, no verb fires;
  // a press just next to it (inside the band) fires no verb.
  await home();
  let vOver = 0, vOverN = 0, vNext = 0, vNextN = 0; const vFails = [];
  const hitAt = () => page.evaluate(() => { const h = window.__menu.xr.hit; return h ? [h.x, h.y] : null; });
  const targetWorld = (n) => page.evaluate((name) => { const p = window.__menu.targets.find((x) => x.name === name).hit.getPosition(); const r = window.__menu.context.camera.right; return { p: [p.x, p.y, p.z], right: [r.x, r.y, r.z] }; }, n);
  // the home screen's target rects on the design frame (fixed while on home; read once, a target can be
  // missing from targetsOnScreen for a moment while it rises again)
  const homeRects = await page.evaluate(() => window.__hands.targetsOnScreen());
  for (const name of Object.keys(homeRects).filter((n) => n !== 'exit-vr')) {
    await home(); await sleep(200);
    const tw = await targetWorld(name);
    await aimAt(tw.p, false); await sleep(350);
    const f = await vrPress(900);
    vOverN++;
    if (f.select > 0 && !verbsFired(f).length) vOver++; else vFails.push(`over ${name}: ${fmtF(f)}`);
    await home(); await sleep(200);
    // next to: find where 0.1 m to the right lands on the design frame, then aim 14 px past the right edge
    await idle(); await sleep(300);
    const t = homeRects[name];
    await aimAt(tw.p, false); await sleep(250); const h0 = await hitAt();
    const w1 = tw.p.map((v, i) => v + tw.right[i] * 0.1);
    await aimAt(w1, false); await sleep(250); const h1 = await hitAt();
    if (!h0 || !h1 || Math.abs(h1[0] - h0[0]) < 1) { vFails.push(`next to ${name}: could not map the ray to the menu`); vNextN++; continue; }
    const metres = (t.right + 14 - h0[0]) / ((h1[0] - h0[0]) / 0.1);
    await aimAt(tw.p.map((v, i) => v + tw.right[i] * metres), false); await sleep(300);
    const h2 = await hitAt();
    const g = await vrPress(150);
    vNextN++;
    if (!verbsFired(g).length) vNext++; else vFails.push(`next to ${name} (design ${h2?.map((x) => x.toFixed(0)).join(',')}): ${fmtF(g)}`);
    if (g.select) await home();
  }
  ok(vOverN > 0 && vOver === vOverN, 'VR: the trigger held on each home target selects it and fires no verb', `${vOver}/${vOverN}`);
  ok(vNextN > 0 && vNext === vNextN, 'VR: a trigger press just next to each target (inside the band) fires no verb', `${vNext}/${vNextN}${vFails.length ? '; ' + vFails.slice(0, 4).join(' | ') : ''}`);
  await page.evaluate(() => { const c = window.__xrDevice.controllers.right; c.position.set(0.2, 1.0, -0.1); c.quaternion.set(Math.sin(-80 * Math.PI / 360), 0, 0, Math.cos(-80 * Math.PI / 360)); });
  await look(0, 0, 'vr-home.png');
  await vrButton.dispatchEvent('click');
  await page.waitForFunction(() => !window.__menu.xr.active, null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => !window.__menu.xr.active), 'exit VR: the session ends');
}

ok(errors.length === 0, 'no page errors', errors.slice(0, 6).join(' | '));
await browser.close(); server?.close();
const failed = results.filter((r) => !r.ok);
const summary = { theme: manifest.id, url, declared, partial: onlyNext ? 'only-next' : undefined, exercised: Object.keys(active).filter((k) => active[k]), passed: results.length - failed.length, total: results.length, results, outDir, at: new Date().toISOString() };
// a focused --only-next run never overwrites the full result (checklist line 11 reads e2e.json)
const resultFile = join(outDir, onlyNext ? 'e2e-only-next.json' : 'e2e.json');
writeFileSync(resultFile, JSON.stringify(summary, null, 2));
console.log(`\n${summary.passed}/${summary.total} checks pass; ${resultFile}`);
process.exit(failed.length ? 1 : 0);
