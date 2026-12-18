// @ts-check
// IWER (Meta Quest 3) check for VR Search on AeroBeat's own key panel (gtj6w).
// The Quest system keyboard delivers no text to the page, so in VR Search must
// never focus a DOM input: the world key panel types into the VR field instead.
//   VR setup -> Home -> Exit VR -> flat Search: type a 2D query (real keyboard)
//   -> Calibrate -> Enter VR -> Home -> Search by ray: the field shows the 2D query
//   -> open the key panel by ray: it starts from that query
//   -> clear, type "linkin park" (l, i, n and Search by real ray + trigger)
//   -> exactly one BeatSaver search with the final query; results render in VR.
// document.activeElement is never a text input while the second VR session is active.
//
// Usage: AEROBEAT_E2E_BROWSER_WS=ws://... node scripts/e2e-vr-search-key-panel.mjs <built integration URL>
//   Optional: --query="linkin park" --flat-query="daft punk" --out=<screenshot dir>
// The URL must be served at localhost:5173 (API CORS). AEROBEAT_IWER points at iwer.min.js.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const url = args.find((a) => !a.startsWith('--')) ?? process.env.AEROBEAT_E2E_URL;
const query = flag('query') ?? 'linkin park';
const flatQuery = flag('flat-query') ?? 'daft punk';
if (!url || !process.env.AEROBEAT_E2E_BROWSER_WS) throw new Error('Requires a built URL and AEROBEAT_E2E_BROWSER_WS');
if (!/^[a-z ]+$/.test(query) || query.length < 4 || !query.startsWith('lin')) throw new Error('--query must be lowercase letters/spaces starting with "lin"');
const iwerPath = process.env.AEROBEAT_IWER ?? path.join(repo, '..', 'aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
const outDir = flag('out') ?? path.join(repo, '.tmp/vr-search-key-panel', new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15));
mkdirSync(outDir, { recursive: true });

const results = [];
const step = (name, pass, detail = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); return pass; };
const must = (name, pass, detail = '') => { if (!step(name, pass, detail)) throw new Error(name); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.connect(process.env.AEROBEAT_E2E_BROWSER_WS);
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const ev = (fn, arg) => page.evaluate(fn, arg);
const until = async (fn, arg, timeout = 20000) => {
  try { await page.waitForFunction(fn, arg, { timeout, polling: 100 }); return true; } catch { return false; }
};
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
// Every real BeatSaver text search the page sends, in order.
const searches = [], provider = new Map();
page.on('request', (r) => {
  const u = new URL(r.url());
  if (u.origin === 'https://api.beatsaver.com' && u.pathname.startsWith('/search/text/')) searches.push({ q: u.searchParams.get('q'), at: Date.now() });
});
page.on('response', (r) => {
  const u = new URL(r.url());
  if (u.origin !== 'https://api.beatsaver.com' || !u.pathname.startsWith('/search/text/') || r.status() !== 200) return;
  r.json().then((b) => provider.set(u.searchParams.get('q'), (b.docs ?? []).map((m) => (m.metadata?.songName?.trim() || m.name?.trim())))).catch(() => {});
});

await context.addInitScript({ content: `${readFileSync(iwerPath, 'utf8')}
;(() => {
  const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d;
  // Text the menu paints into its world-space canvases (the VR Search field is one).
  window.__drawn = [];
  const fillText = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) {
    if (window.__drawn.length > 4000) window.__drawn.splice(0, 2000);
    window.__drawn.push({ t: String(t), ms: performance.now() });
    return fillText.call(this, t, ...rest);
  };
  // Any text control that becomes document.activeElement while watching is armed.
  window.__textFocus = []; window.__watchFocus = false;
  const isText = (n) => n && (n.tagName === 'TEXTAREA' || n.tagName === 'INPUT' || n.isContentEditable);
  const note = (how) => { const a = document.activeElement; if (window.__watchFocus && isText(a)) window.__textFocus.push({ how, tag: a.tagName, id: a.id, ms: Math.round(performance.now()) }); };
  document.addEventListener('focusin', () => note('focusin'), true);
  setInterval(() => note('poll'), 50);
})();` });

const live = (key) => ev((key) => {
  const p = [...(window.__integration?.round5.kit?.items ?? [])].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
  return p ? p.id : null;
}, key);
const ready = (key, timeout = 20000) => until((key) => {
  const x = window.__integration, p = [...(x?.round5.kit?.items ?? [])].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
  return Boolean(p && p.show >= 0.99 && p.want === 1 && !x.menu.moving && !p.disabled && (typeof p.onSelect !== 'function' || p.target?.live === true));
}, key, timeout);
const route = (id, timeout = 20000) => until((id) => window.__integration?.round5.route === id && !window.__integration.menu.moving, id, timeout);
// The VR Search field paints its query as one exact fillText string.
const drawnSince = (text, since, timeout = 5000) => until(([q, at]) => window.__drawn.some((d) => d.ms >= at && d.t === q), [text, since], timeout);
const now = () => ev(() => performance.now());
/** Screenshot that retries past a blank (all-black) XR frame; a black PNG compresses to a few KB. */
async function shot(name) {
  let bytes = 0;
  for (let i = 0; i < 10 && bytes < 20000; i++) { if (i) await sleep(400); bytes = (await page.screenshot({ path: path.join(outDir, name) })).length; }
  must(`screenshot ${name} is not blank`, bytes >= 20000, `${bytes} bytes`);
}

/** Flat (pre-XR) selection: a real mouse click at the part's projected point. */
async function click(key) {
  must(`${key} ready`, await ready(key));
  const p = await ev((key) => {
    const m = window.__integration.menu, part = [...window.__integration.round5.kit.items].find((p) => p.key === key && p.alive && !p.removing);
    const canvas = m.app.graphicsDevice.canvas, b = canvas.getBoundingClientRect(), pt = m.context.camera.camera.worldToScreen(part.root.getPosition());
    return { x: b.left + pt.x * b.width / canvas.width, y: b.top + pt.y * b.height / canvas.height };
  }, key);
  await page.mouse.move(p.x, p.y); await sleep(300);
  await page.mouse.click(p.x, p.y, { delay: 80 }); await sleep(300);
}

/** Aim the right controller ray at a kit part (same math as e2e-integration.mjs select()). */
async function aim(key) {
  must(`${key} ready`, await ready(key));
  const id = await live(key);
  await ev(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0)); await sleep(250);
  await ev((id) => {
    const x = window.__integration, d = window.__xrDevice, c = d.controllers.right;
    const p = [...x.round5.kit.items].find((p) => p.id === id);
    const R = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const t = p.root.getPosition(), o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    const dx = t.x - o.x, dy = t.y - o.y, dz = t.z - o.z, L = Math.hypot(dx, dy, dz);
    let q = [dy / L, -dx / L, 0, 1 - dz / L]; const n = Math.hypot(...q); q = q.map((v) => v / n);
    c.quaternion.set(...q);
  }, id);
  must(`ray hovers ${key}`, await until((id) => window.__integration.menu.hands.targets.find((t) => t.name === id)?.hovered === true, id, 6000));
  return id;
}
const trigger = (v) => ev((v) => window.__xrDevice.controllers.right.updateButtonValue('trigger', v), v);
async function vrSelect(key) { await aim(key); await trigger(1); await sleep(250); await trigger(0); await sleep(400); }
/** Panel key through its registered XR select handler (allowed for keys not proven by ray). */
async function apiKey(key) {
  must(`${key} ready`, await ready(key, 5000));
  await ev((key) => {
    const x = window.__integration, id = [...x.round5.kit.items].find((p) => p.key === key && p.alive && !p.removing).id;
    x.menu.hands.targets.find((t) => t.name === id).onSelect('ray'); // the native target's own select path
  }, key);
  await sleep(120);
}
const panelKey = (ch) => `key-${ch === ' ' ? '_' : ch}`;
const inXr = () => ev(() => window.__integration.menu.xr.active);

/** First VR setup or recalibration: T-pose, hold both grips, return Home in VR. */
async function calibrateVr(label) {
  must(`${label}: IWER session entered`, await until(() => window.__integration.menu.xr.active));
  await ev(() => { const d = window.__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
  await ev(() => {
    const d = window.__xrDevice;
    d.controllers.left.position.set(-0.8, 1.4, -0.05); d.controllers.right.position.set(0.8, 1.4, -0.05);
    d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1);
  });
  await sleep(500);
  await ev(() => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', 1); });
  const measured = await until(() => {
    const x = window.__integration, s = x.game.getBodyCalibrationSnapshot();
    return (s.source === 'xr' && s.status === 'measured' && s.fresh === true && s.tracking === true && Boolean(s.calibrationId))
      || (x.round5.route === 'home' && s.source === 'xr' && s.status === 'measured');
  }, undefined, 30000);
  await sleep(300);
  await ev(() => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', 0); });
  must(`${label}: controller T-pose measured`, measured, JSON.stringify(await ev(() => ({ route: window.__integration.round5.route, ...window.__integration.game.getBodyCalibrationSnapshot() }))));
  await sleep(1200);
  if (await ev(() => window.__integration.round5.route === 'setup-vr')) await vrSelect('enter-vr');
  must(`${label}: Home in VR`, await route('home', 30000));
}

let failure = null;
try {
  await page.goto(url, { waitUntil: 'load' });
  must('built page reaches Setup', await route('setup', 60000));
  const build = await ev(() => window.__integration.build);
  console.log('build', JSON.stringify({ assembly: build?.['@aerobeat/web-assembly'], ui: build?.['@aerobeat/web-ui'] }));
  await click('setup-vr');
  must('SetupVR', await route('setup-vr'));
  if (!await inXr()) await click('enter-vr');
  await calibrateVr('first VR setup');

  // Leave VR and type a query in flat (2D) Search with the real keyboard.
  await vrSelect('v2-utility-mode');
  must('VR session ended', await until(() => !window.__integration.menu.xr.active, undefined, 10000));
  await sleep(800);
  await click('v2-nav-search');
  must('flat Search route', await route('search'));
  await sleep(1000);
  await click('search-field');
  must('flat Search focuses its native input', await until(() => document.activeElement?.id === 'search-v2-input', undefined, 3000));
  await page.keyboard.type(flatQuery, { delay: 40 });
  await page.keyboard.press('Enter');
  for (let i = 0; i < 100 && !searches.some((s) => s.q === flatQuery); i++) await sleep(100);
  must('flat 2D query searched', searches.some((s) => s.q === flatQuery), JSON.stringify(searches.map((s) => s.q)));
  must('flat input closed after Enter', await until(() => !document.getElementById('search-v2-input'), undefined, 3000));
  await sleep(800);
  await shot('flat-2d-query.png');

  // Re-enter VR from flat the way a player does: Calibrate -> Enter VR.
  await click('v2-utility-calibrate');
  must('Calibrate opens VR setup', await route('setup-vr'));
  await click('enter-vr');
  await ev(() => { window.__textFocus.length = 0; window.__watchFocus = true; });
  await calibrateVr('VR re-entry');
  const searchAt = await now(); // VR-only paints: flat Search drew the query before this.
  await vrSelect('v2-nav-search');
  must('Search route in VR', await route('search'));
  must('VR Search field shows the 2D query', await drawnSince(flatQuery, searchAt, 8000));
  must('initial VR Search results loaded', await until(() => [...window.__integration.round5.kit.items].some((p) => p.key === 'search-result-0' && p.alive && !p.removing), undefined, 30000));
  await sleep(1500);
  await shot('vr-search-2d-query-carried.png');
  const before = searches.length;

  // Open the key panel by real ray; it must start from the carried-over query.
  await vrSelect('search-field');
  must('key panel opens (Search key shown)', await ready('search-keyboard-done', 5000));
  must('no DOM input in VR Search', await ev(() => !document.getElementById('search-v2-input') && !document.querySelector('input:focus,textarea:focus')));
  let at = await now();
  await apiKey('key-back');
  must('key panel starts from the 2D query (Backspace edits it)', await drawnSince(flatQuery.slice(0, -1), at), JSON.stringify((await ev(() => window.__drawn.slice(-8).map((d) => d.t)))));
  for (let i = 1; i < flatQuery.length; i++) await apiKey('key-back');

  // l, i, n by real ray + trigger; the rest through the key handlers.
  for (let i = 0; i < query.length; i++) {
    const key = panelKey(query[i]);
    at = await now();
    if (i < 3) await vrSelect(key); else await apiKey(key);
    if (i < 3) must(`ray-typed "${query.slice(0, i + 1)}" shows in the VR field`, await drawnSince(query.slice(0, i + 1), at));
  }
  must('VR field shows the typed query', await drawnSince(query, at));
  must('no search while typing on the key panel', searches.length === before, JSON.stringify(searches.slice(before).map((s) => s.q)));
  await shot('vr-key-panel-open.png');

  // Search key by real ray.
  at = await now();
  await vrSelect('search-keyboard-done');
  must('key panel closes after Search', await until(() => ![...window.__integration.round5.kit.items].some((p) => p.key === 'search-keyboard-done' && p.alive && !p.removing), undefined, 5000));
  must('VR field keeps the final query', await drawnSince(query, at));
  must('results for the final query render in VR', await until(() => window.__integration.menu.xr.active && [...window.__integration.round5.kit.items].some((p) => p.key === 'search-result-0' && p.alive && !p.removing && !p.hidden && p.show >= 0.99), undefined, 30000));
  await sleep(2500); // let any stray debounced or duplicate request surface
  const sent = searches.slice(before).map((s) => s.q);
  must('exactly one search request, with the final query', sent.length === 1 && sent[0] === query, JSON.stringify(sent));
  const shown = await ev(() => {
    const x = window.__integration;
    const rows = [...x.round5.kit.items].filter((p) => p.alive && !p.removing && /^search-result-\d+$/.test(p.key));
    return { route: x.round5.route, rows: rows.slice(0, 6).map((p) => p.readPlaylist?.().name ?? null) };
  });
  const titles = provider.get(query) ?? [];
  must('VR Search lists the provider results for the final query', shown.route === 'search' && titles.length > 0 && titles.slice(0, 3).every((t) => shown.rows.some((r) => String(r).trim() === t)), JSON.stringify({ shown: shown.rows, provider: titles.slice(0, 5) }));
  await shot('vr-search-results.png');
  const focus = await ev(() => { window.__watchFocus = false; return window.__textFocus; });
  must('document.activeElement was never a text input during the VR flow', focus.length === 0, JSON.stringify(focus.slice(0, 5)));
  must('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
} catch (e) {
  failure = e;
  await page.screenshot({ path: path.join(outDir, 'failure.png') }).catch(() => {});
} finally {
  writeFileSync(path.join(outDir, 'result.json'), JSON.stringify({ url, query, flatQuery, results, searches, errors, failure: failure ? String(failure) : null }, null, 2));
  await context.close().catch(() => {}); await browser.close().catch(() => {});
}
const ok = !failure && results.every((r) => r.pass);
console.log(`ORACLE vr-search-key-panel ${ok ? 'PASS' : 'FAIL'} (${results.filter((r) => r.pass).length}/${results.length}; out ${outDir})`);
process.exit(ok ? 0 : 1);
