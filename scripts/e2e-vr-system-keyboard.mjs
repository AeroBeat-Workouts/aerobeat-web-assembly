// @ts-check
// Focused IWER check for the Quest system keyboard in VR Search (gtj6w).
// Quest opens its system keyboard only for focus() inside the XR "select" event
// (trigger release) and then delivers text as input events with no key events.
// IWER reports isSystemKeyboardSupported=false, so this patches XRSession to
// report true, then drives the real built page with the emulated controller:
//   press trigger on the Search field -> input must NOT be focused yet
//   release -> visible input is document.activeElement
//   native value setter + input events (no keys), then the session goes
//   visible-blurred -> visible (Quest keyboard Done) -> one search with the final text.
//
// Usage: AEROBEAT_E2E_BROWSER_WS=ws://... node scripts/e2e-vr-system-keyboard.mjs <built integration URL>
//   Optional: --query="linkin park" --dismiss=visibility|blur
// The URL must be served at localhost:5173 (API CORS). Screenshots go to .tmp/vr-system-keyboard/<stamp>/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const url = args.find((a) => !a.startsWith('--')) ?? process.env.AEROBEAT_E2E_URL;
const query = flag('query') ?? 'linkin park';
const dismiss = flag('dismiss') ?? 'visibility';
if (!url || !process.env.AEROBEAT_E2E_BROWSER_WS) throw new Error('Requires a built URL and AEROBEAT_E2E_BROWSER_WS');
if (!['visibility', 'blur'].includes(dismiss)) throw new Error('--dismiss must be visibility or blur');
const iwerPath = process.env.AEROBEAT_IWER ?? path.join(repo, '..', 'aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
const outDir = path.join(repo, '.tmp/vr-system-keyboard', new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15) + '-' + dismiss);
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
  const d = new IWER.XRDevice(IWER.metaQuest2); d.installRuntime({ forceInstall: true }); window.__xrDevice = d;
  // Quest Browser reports the system keyboard; IWER does not.
  Object.defineProperty(XRSession.prototype, 'isSystemKeyboardSupported', { get: () => true, configurable: true });
  window.__selectEvents = [];
  // Observe text the menu paints into its world-space canvases (the VR Search field is one).
  window.__drawn = [];
  const fillText = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) {
    if (window.__drawn.length > 4000) window.__drawn.splice(0, 2000);
    window.__drawn.push({ t: String(t), ms: performance.now() });
    return fillText.call(this, t, ...rest);
  };
  const request = navigator.xr.requestSession.bind(navigator.xr);
  navigator.xr.requestSession = async (...a) => {
    const s = await request(...a);
    for (const type of ['selectstart', 'select', 'selectend']) s.addEventListener(type, (e) => {
      const input = document.getElementById('search-v2-input');
      window.__selectEvents.push({ type, hand: e.inputSource.handedness, ms: performance.now(), inputFocused: Boolean(input && document.activeElement === input) });
    });
    return s;
  };
})();` });

const part = (key) => ev((key) => {
  const p = [...(window.__integration?.round5.kit?.items ?? [])].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
  return p ? p.id : null;
}, key);
const ready = (key, timeout = 20000) => until((key) => {
  const x = window.__integration, p = [...(x?.round5.kit?.items ?? [])].find((p) => p.key === key && p.alive && !p.removing && !p.hidden);
  return Boolean(p && p.show >= 0.99 && p.want === 1 && !x.menu.moving && !p.disabled && (typeof p.onSelect !== 'function' || p.target?.live === true));
}, key, timeout);
const route = (id, timeout = 20000) => until((id) => window.__integration?.round5.route === id && !window.__integration.menu.moving, id, timeout);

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
  const id = await part(key);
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

let failure = null;
try {
  await page.goto(url, { waitUntil: 'load' });
  must('built page reaches Setup', await route('setup', 60000));
  const build = await ev(() => window.__integration.build);
  console.log('build', JSON.stringify({ assembly: build?.['@aerobeat/web-assembly'], ui: build?.['@aerobeat/web-ui'] }));
  await click('setup-vr');
  must('SetupVR', await route('setup-vr'));
  if (!await ev(() => window.__integration.menu.xr.active)) await click('enter-vr');
  must('IWER session entered', await until(() => window.__integration.menu.xr.active));
  must('patched session reports the system keyboard', await ev(() => window.__integration.menu.app.xr.session.isSystemKeyboardSupported === true));
  await ev(() => { const d = window.__xrDevice; d.position.set(0, 1.6, 0); d.quaternion.set(0, 0, 0, 1); });
  // Controller T-pose, then hold both grips (the on-screen instruction).
  await ev(() => {
    const d = window.__xrDevice;
    d.controllers.left.position.set(-0.8, 1.4, -0.05); d.controllers.right.position.set(0.8, 1.4, -0.05);
    d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1);
  });
  await sleep(500);
  await ev(() => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', 1); });
  // Holding both grips measures the T-pose; first-run VR setup then returns Home by itself.
  const measured = await until(() => {
    const x = window.__integration, s = x.game.getBodyCalibrationSnapshot();
    return (s.source === 'xr' && s.status === 'measured' && s.fresh === true && s.tracking === true && Boolean(s.calibrationId))
      || (x.round5.route === 'home' && s.source === 'xr' && s.status === 'measured');
  }, undefined, 30000);
  await sleep(300);
  await ev(() => { for (const h of ['left', 'right']) window.__xrDevice.controllers[h].updateButtonValue('squeeze', 0); });
  must('controller T-pose measured', measured, JSON.stringify(await ev(() => ({ route: window.__integration.round5.route, ...window.__integration.game.getBodyCalibrationSnapshot() }))));
  await sleep(1200);
  if (await ev(() => window.__integration.round5.route === 'setup-vr')) await vrSelect('enter-vr');
  must('Home in VR', await route('home', 30000));
  await vrSelect('v2-nav-search');
  must('Search route', await route('search'));
  must('initial Search results loaded', await until(() => [...window.__integration.round5.kit.items].some((p) => p.key === 'search-result-0' && p.alive && !p.removing), undefined, 30000));
  await sleep(1500);
  const before = searches.length;

  // Press on the Search field: menu selects on selectstart, but focus must wait for release.
  await aim('search-field');
  await ev(() => { window.__selectEvents.length = 0; });
  await trigger(1);
  must('Search field consumes the press (input created)', await until(() => Boolean(document.getElementById('search-v2-input')), undefined, 3000));
  await sleep(300);
  const held = await ev(() => {
    const i = document.getElementById('search-v2-input');
    return { exists: Boolean(i), focused: document.activeElement === i, type: i?.type, events: window.__selectEvents.map((e) => e.type) };
  });
  must('input is not focused while the trigger is held', held.exists && !held.focused, JSON.stringify(held));
  await trigger(0);
  must('input becomes document.activeElement after release', await until(() => document.activeElement === document.getElementById('search-v2-input'), undefined, 3000));
  const released = await ev(() => {
    const i = document.getElementById('search-v2-input'), r = i.getBoundingClientRect(), cs = getComputedStyle(i);
    return { type: i.type, w: r.width, h: r.height, opacity: cs.opacity, display: cs.display, visibility: cs.visibility, events: window.__selectEvents.map((e) => ({ type: e.type, focused: e.inputFocused })) };
  });
  must('focused input is a visible text field', released.type === 'text' && released.w >= 100 && released.h >= 20 && released.opacity === '1' && released.display !== 'none' && released.visibility === 'visible', JSON.stringify(released));
  must('focus happened in the XR select event (after selectstart)', released.events.some((e) => e.type === 'selectstart' && !e.focused) && released.events.some((e) => e.type === 'select'), JSON.stringify(released.events));

  // Quest system keyboard: session goes visible-blurred while the keyboard is up.
  await ev(() => window.__xrDevice.updateVisibilityState('visible-blurred'));
  must('session visible-blurred while keyboard is shown', await until(() => window.__integration.menu.app.xr.session.visibilityState === 'visible-blurred', undefined, 3000));
  // Text arrives via the native value setter + input events only; no key events at all.
  const keyEvents = await ev(() => {
    const i = document.getElementById('search-v2-input'); window.__keyEvents = 0;
    for (const t of ['keydown', 'keyup', 'keypress']) document.addEventListener(t, () => window.__keyEvents++, true);
    return window.__keyEvents;
  });
  const setter = async (value) => ev((value) => {
    const i = document.getElementById('search-v2-input');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, value);
    i.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value.slice(-1) }));
  }, value);
  await ev(() => { window.__typingAt = performance.now(); });
  for (let n = 1; n <= query.length; n++) { await setter(query.slice(0, n)); await sleep(60); }
  await sleep(150);
  must('VR search field paints the draft while the keyboard is up', await until((q) => window.__drawn.some((d) => d.ms >= window.__typingAt && d.t.includes(q)), query, 3000));
  const draft = await ev(() => ({ value: document.getElementById('search-v2-input')?.value, keys: window.__keyEvents }));
  must('draft reached the input with zero key events', draft.value === query && draft.keys === 0 && keyEvents === 0, JSON.stringify(draft));
  await page.screenshot({ path: path.join(outDir, 'vr-search-system-keyboard-draft.png') });

  // Keyboard Done: Quest returns the session to visible (and/or blurs the input).
  await ev(() => { window.__dismissAt = performance.now(); });
  if (dismiss === 'visibility') await ev(() => window.__xrDevice.updateVisibilityState('visible'));
  else await ev(() => document.getElementById('search-v2-input').blur());
  must('keyboard dismissal closes the input', await until(() => !document.getElementById('search-v2-input'), undefined, 5000));
  must('VR search field paints the final query', await until((q) => window.__drawn.some((d) => d.ms >= window.__dismissAt && d.t.includes(q)), query, 5000));
  must('results for the final query render', await until(() => [...window.__integration.round5.kit.items].some((p) => p.key === 'search-result-0' && p.alive && !p.removing && !p.hidden && p.show >= 0.99), undefined, 30000));
  await sleep(2500); // let any stray debounced or duplicate request surface
  const sent = searches.slice(before).map((s) => s.q);
  must('exactly one search request, with the final value', sent.length === 1 && sent[0] === query, JSON.stringify(sent));
  const shown = await ev(() => {
    const x = window.__integration;
    const rows = [...x.round5.kit.items].filter((p) => p.alive && !p.removing && /^search-result-\d+$/.test(p.key));
    return { route: x.round5.route, rows: rows.slice(0, 6).map((p) => p.readPlaylist?.().name ?? null) };
  });
  const titles = provider.get(query) ?? [];
  must('VR Search lists the provider results for the final query', shown.route === 'search' && titles.length > 0 && titles.slice(0, 3).every((t) => shown.rows.some((r) => String(r).trim() === t)), JSON.stringify({ shown: shown.rows, provider: titles.slice(0, 5) }));
  await page.screenshot({ path: path.join(outDir, 'vr-search-system-keyboard-results.png') });
  must('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
} catch (e) {
  failure = e;
  await page.screenshot({ path: path.join(outDir, 'failure.png') }).catch(() => {});
} finally {
  writeFileSync(path.join(outDir, 'result.json'), JSON.stringify({ url, query, dismiss, results, searches, errors, failure: failure ? String(failure) : null }, null, 2));
  await context.close().catch(() => {}); await browser.close().catch(() => {});
}
const ok = !failure && results.every((r) => r.pass);
console.log(`ORACLE vr-system-keyboard ${ok ? 'PASS' : 'FAIL'} (${results.filter((r) => r.pass).length}/${results.length}; dismiss ${dismiss}; out ${path.relative(repo, outDir)})`);
process.exit(ok ? 0 : 1);
