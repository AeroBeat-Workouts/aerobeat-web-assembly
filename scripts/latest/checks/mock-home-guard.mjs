// Guards the published UI mock (latest-ui) against landing on the legacy menu after first-run setup.
// Opens the URL exactly as given, completes first run as a reviewer would (Webcam → camera → body tracking →
// calibration → Next) and checks that the first menu is Home v2 with no legacy home and no debug drawing.
//   node scripts/latest/checks/mock-home-guard.mjs https://www.aerobeat-workouts.com/review/latest-ui/
// BROWSER_WS=<ws endpoint> connects to an existing Playwright browser server instead of launching one.
import { chromium } from 'playwright';

const url = process.argv[2];
if (!url) { console.error('usage: mock-home-guard.mjs <url>'); process.exit(2); }
// Legacy home routes in design/menu-layouts/src: screens.js `home` (Frutiger Aqua bubbles) and the round-5
// `next-home`; main.js maps `home`/`settings` to `home-v2` only when the Home v2 review is active.
const LEGACY = ['home', 'settings', 'next-home', 'next-settings'];

const browser = process.env.BROWSER_WS
  ? await chromium.connect(process.env.BROWSER_WS)
  : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
let pass = 0, fail = 0;
const ok = (c, name, detail = '') => { if (c) pass++; else fail++; console.log(`  ${c ? 'ok  ' : 'FAIL'} ${name}${c || !detail ? '' : `: ${detail}`}`); };
const errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text()} @ ${m.location().url || '(unknown resource URL)'}`); });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__mlReady === true, null, { timeout: 90000 });
  const screen = () => page.evaluate(() => window.__screen);
  const settle = async () => { await page.waitForTimeout(250); await page.waitForFunction(() => window.__ml.settled(), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(150); };
  // Select only a real visible target, and only once it is enabled (calibration keeps Next disabled until the ring locks).
  const select = async (name) => {
    await settle();
    await page.waitForFunction((n) => {
      const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing && !i.hidden);
      return it && !it.disabled && window.__ml.targets().some((t) => t.name === n && t.shown);
    }, name, { timeout: 25000 }).catch(() => {});
    return page.evaluate((n) => {
      const it = [...window.__ml.kit.items].find((i) => i.key === n && i.alive && !i.removing && !i.hidden);
      return Boolean(it) && !it.disabled && window.__ml.targets().some((t) => t.name === n && t.shown) && window.__ml.select(n);
    }, name);
  };

  // First run. setup: choose Webcam, Next. setup-webcam: Allow (the fake camera grants it). setup-tracking: wait
  // for the mock body-tracking load, Next. tpose: the mock calibration ring locks by itself after ~3 s (no pose
  // needed, so a fake camera is enough), then Next opens the first menu.
  console.log(`First run on ${url}`);
  ok(await screen() === 'setup', 'first run starts at the Webcam/VR choice', await screen());
  ok(await select('setup-webcam'), 'choose Webcam');
  let calibratedAt = -1;
  for (let i = 0; i < 8; i++) {
    const s = await screen();
    if (s !== 'setup' && !s.startsWith('setup-') && s !== 'tpose') break;
    if (s === 'setup-tracking') await page.waitForFunction(() => window.__mlTracking?.tracking?.state === 'ready', null, { timeout: 20000 }).catch(() => {});
    if (s === 'tpose') calibratedAt = await page.evaluate(() => window.__screenLog.length);
    if (!await select('ob-next')) { ok(false, `Next on ${s}`, 'not selectable'); break; }
    await settle();
  }
  await settle();
  const end = await page.evaluate(() => ({ screen: window.__screen, log: window.__screenLog, saved: window.__ml.savedCalibration(),
    targets: window.__ml.targets().map((t) => t.name), body: document.body.dataset.screen }));
  ok(calibratedAt >= 0 && end.saved?.input === 'webcam', 'webcam calibration completed', JSON.stringify(end.log));
  const after = calibratedAt >= 0 ? end.log.slice(calibratedAt) : end.log;

  console.log('Home');
  ok(String(end.screen).startsWith('home-v2') && end.body === end.screen, 'after calibration the active screen is Home v2', `screen ${end.screen}, log ${JSON.stringify(end.log)}`);
  ok(!after.some((id) => LEGACY.includes(id)), 'legacy menu never shown after calibration', JSON.stringify(after));
  const v2 = ['v2-nav-home', 'v2-nav-settings', 'v2-top-bar'].filter((k) => end.targets.includes(k));
  ok(v2.includes('v2-nav-home'), 'Home v2 shared parts present', `found ${JSON.stringify(v2)} of v2-nav-home, v2-nav-settings, v2-top-bar`);

  // Debug helpers. The mock source (design/menu-layouts/src, src/menu, the theme demo and aerobeat-web-ui) has no
  // debug-axes/gizmo toggle to read, so this checks what any such helper would need in PlayCanvas: a Gizmo layer,
  // a gizmo/axes/debug entity, or immediate-mode lines (drawLine*; flat mode draws none,
  // only the VR controller laser uses them) over two seconds on Home.
  const dbg = await page.evaluate(async () => {
    const app = window.__ml.menu.app, calls = [], restore = [];
    for (const o of [app, app.scene]) for (const f of ['drawLine', 'drawLines', 'drawLineArrays', 'drawWireSphere', 'drawWireAlignedBox']) {
      const fn = o[f]; if (typeof fn !== 'function') continue;
      o[f] = function (...a) { calls.push(f); return fn.apply(this, a); }; restore.push(() => { o[f] = fn; });
    }
    await new Promise((r) => setTimeout(r, 2000));
    restore.forEach((r) => r());
    const named = [];
    const walk = (n) => { if (n.enabled !== false && /gizmo|axes|axis|debug/i.test(n.name)) named.push(n.name); n.children.forEach(walk); };
    walk(app.root);
    return {
      lines: calls.length, kinds: [...new Set(calls)],
      gizmoLayers: app.scene.layers.layerList.filter((l) => /gizmo/i.test(l.name) && l.enabled).map((l) => l.name),
      named: [...new Set(named)],
    };
  });
  ok(!dbg.lines && !dbg.gizmoLayers.length && !dbg.named.length, 'no debug helpers visible', JSON.stringify(dbg));
  await context.close();
} catch (e) {
  ok(false, 'check ran to completion', e.message);
} finally {
  await browser.close();
}
const uniq = [...new Set(errors)];
if (uniq.length) { console.log('PAGE ERRORS\n' + uniq.join('\n')); fail += uniq.length; }
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
