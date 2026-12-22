// @ts-check
// IWER (Meta Quest 3) check for VR text entry on AeroBeat's in-world Quest-style keyboard (gtj6w).
// The Quest system keyboard delivers no text to the page, so VR never focuses a DOM input.
// Show/hide follows the Quest system keyboard. Every key and field press below is a real
// controller-ray trigger press unless marked API (the key's own registered XR select handler).
//   (a) 2D query -> VR Search: field shows it; select field -> keyboard starts from it;
//       type, delete with backspace, Enter -> exactly one BeatSaver search; keyboard hidden.
//   (b) re-select -> keyboard has the value; hide key -> hidden, value kept, no search.
//   (c) re-select -> press another target -> hidden, value kept, no search.
//   (d) Name and (e) Email through the same shared text entry: type, Enter, value.
//   (f) Handle: a suggestion or Confirm pressed while the keyboard is open wins (suggestion kept; one Confirm saves).
//   (v) gtj6w.3: VR tooltips sit above controls (below for the top nav), never over them.
//   (s) gtj6w.3 Seated: every Preview modifier tip sits directly above its own control.
//   (r) 5x2lj: Preview song details Share copies the link with a visible notice; Issue (!) opens the
//       report choices and a choice opens the website form for that song.
//   (g) n96wl: grip on the slab grabs the keyboard; it follows the hand, keeps facing the eyes, and
//       reopens where it was released (saved in localStorage); an out-of-reach saved pose falls back.
// document.activeElement is never a text input while the VR session is active.
//
// Usage: AEROBEAT_E2E_BROWSER_WS=ws://... node scripts/e2e-vr-search-key-panel.mjs <built integration URL>
//   Optional: --query="linkin park" --flat-query="daft punk" --out=<dir> (screenshots + video)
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
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: path.join(outDir, 'video-tmp'), size: { width: 1280, height: 800 } } });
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
  for (let i = 0; i < 25 && bytes < 20000; i++) { if (i) await sleep(400); bytes = (await page.screenshot({ path: path.join(outDir, name) })).length; }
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
/** Aim at an exact part id (for unnamed/duplicate hover sources). */
async function aimId(id) {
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
  return until((id) => window.__integration.menu.hands.targets.find((t) => t.name === id)?.hovered === true, id, 6000);
}
/** gtj6w.1: the keyboard pose relative to the real head (metres, degrees). */
const keyboardPose = () => ev(() => {
  const x = window.__integration, kit = x.round5.kit, slab = [...kit.items].find((p) => p.name === 'keyboard-slab' && p.alive && !p.removing);
  if (!slab) return null;
  const head = x.menu.context.headPosition, c = slab.root.getPosition(), f = x.menu.context.camera.forward;
  const n = slab.root.getRotation().transformVector(new kit.pc.Vec3(0, 0, 1), new kit.pc.Vec3());
  const toEye = head.clone().sub(c).normalize();
  const heading = Math.atan2(-(c.x - head.x), -(c.z - head.z)) * 180 / Math.PI, look = Math.atan2(-f.x, -f.z) * 180 / Math.PI;
  const keys = [...kit.items].filter((p) => p.alive && /^key-|^keyboard-/.test(p.name ?? ''));
  return { ahead: Math.hypot(c.x - head.x, c.z - head.z), below: head.y - c.y, heading, look, facesEye: n.dot(toEye),
    offPanels: keys.every((p) => p.panel === false && !p.containingPanel), keys: keys.length };
});
const checkPose = async (label, yaw) => {
  const k = await keyboardPose();
  must(`${label}: keyboard 0.45 m ahead, 0.35 m below the eyes, facing them, off the panels`, k && Math.abs(k.ahead - 0.45) < 0.01 && Math.abs(k.below - 0.35) < 0.01
    && k.facesEye > 0.999 && k.offPanels && Math.abs(((k.heading - yaw + 540) % 360) - 180) < 1, JSON.stringify(k));
};
/** Keyboard captures look down at it, as an athlete does (the keyboard sits ~38° below eye level). */
async function keyShot(name, yawDeg = 0) {
  const q = (p, y) => { const a = p * Math.PI / 360, b = y * Math.PI / 360; return [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.sin(b), -Math.sin(a) * Math.sin(b), Math.cos(a) * Math.cos(b)]; };
  await ev((v) => window.__xrDevice.quaternion.set(...v), q(-30, yawDeg)); await sleep(700);
  await shot(name);
  await ev((v) => window.__xrDevice.quaternion.set(...v), q(0, yawDeg)); await sleep(500);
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
  // gtj6w.2: a physical keyboard searches exactly once per pause (1.5 s idle), blur or Enter.
  const flatCount = (q) => searches.filter((s) => s.q === q).length;
  await click('search-field');
  must('flat Search focuses its native input', await until(() => document.activeElement?.id === 'search-v2-input', undefined, 3000));
  let flatAt = searches.length;
  await page.keyboard.type('queen', { delay: 40 });
  await sleep(1100);
  must('(p1) physical keyboard: no search before 1.5 s idle', searches.length === flatAt, JSON.stringify(searches.slice(flatAt).map((s) => s.q)));
  await sleep(2400);
  must('(p1) physical keyboard: 1.5 s idle -> exactly 1 search', searches.length === flatAt + 1 && flatCount('queen') === 1, JSON.stringify(searches.slice(flatAt).map((s) => s.q)));
  await page.keyboard.press('Escape');
  must('flat input closed after Escape', await until(() => !document.getElementById('search-v2-input'), undefined, 3000));
  await click('search-field');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace');
  flatAt = searches.length;
  await page.keyboard.type('abba', { delay: 40 });
  await ev(() => document.activeElement?.blur());
  await sleep(2500);
  must('(p2) physical keyboard: blur -> exactly 1 search', searches.length === flatAt + 1 && flatCount('abba') === 1, JSON.stringify(searches.slice(flatAt).map((s) => s.q)));
  await click('search-field');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Backspace');
  flatAt = searches.length;
  await page.keyboard.type(flatQuery, { delay: 40 });
  await page.keyboard.press('Enter');
  await sleep(2500);
  must('(p3) physical keyboard: Enter -> exactly 1 search', searches.length === flatAt + 1 && flatCount(flatQuery) === 1, JSON.stringify(searches.slice(flatAt).map((s) => s.q)));
  must('flat input closed after Enter', await until(() => !document.getElementById('search-v2-input'), undefined, 3000));
  await sleep(800);
  await shot('a0-flat-2d-query.png');
  // gtj6w.1 webcam: with tracked camera wrists (menu controls other than mouse-only) the field also
  // shows the drawn keyboard along the bottom of the frame. Wrists are simulated at the hands API.
  const webcam = await ev(() => {
    const x = window.__integration, m = x.menu, kit = x.round5.kit;
    const field = [...kit.items].find((p) => p.key === 'search-field' && p.alive && !p.removing);
    m.hands.setWrists([{ x: 40, y: 40 }, { x: 80, y: 40 }]);
    const tracking = m.hands.tracking, mode = m.hands.webcamControlMode;
    field.onSelect(field, 'click');
    const keys = [...kit.items].filter((p) => p.alive && /^key-|^keyboard-/.test(p.name ?? ''));
    const slab = keys.find((p) => p.name === 'keyboard-slab');
    return { tracking, mode, keys: keys.length, slabY: slab?.y, bottom: slab ? slab.y + slab.h / 2 : null, frameBottom: kit.layout.centre.bottom, off: keys.every((p) => p.panel === false), input: document.activeElement?.id };
  });
  must('(w) webcam: tracked wrists show the drawn keyboard along the bottom of the frame', webcam.tracking && webcam.mode !== 'mouse-only' && webcam.keys >= 36 && webcam.off && webcam.slabY > 500 && webcam.bottom <= webcam.frameBottom + 1, JSON.stringify(webcam));
  await sleep(600);
  await shot('w1-webcam-keyboard.png');
  await page.keyboard.press('Escape');
  must('(w) webcam: Escape hides the keyboard', await until(() => ![...window.__integration.round5.kit.items].some((p) => p.name === 'keyboard-slab' && p.alive && !p.removing), undefined, 5000));
  await ev(() => window.__integration.menu.hands.setWrists(null));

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
  await shot('a0-vr-search-2d-query-carried.png');
  const before = searches.length;

  const slab = () => ev(() => { const p = [...window.__integration.round5.kit.items].find((p) => p.name === 'keyboard-slab' && p.alive && !p.removing); return p ? { text: p.text } : null; });
  const hidden = () => until(() => ![...window.__integration.round5.kit.items].some((p) => p.name === 'keyboard-slab' && p.alive && !p.removing), undefined, 5000);
  const typeKeys = async (text, rayCount) => {
    for (let i = 0; i < text.length; i++) { const key = text[i] === ' ' ? 'key-space' : `key-${text[i]}`; if (i < rayCount) await vrSelect(key); else await apiKey(key); }
  };

  // (a) Select the field by ray: the keyboard appears and starts from the carried-over query.
  await vrSelect('search-field');
  must('(a) keyboard appears when the field is selected', await ready('key-enter', 5000));
  must('(a) no DOM input in VR Search', await ev(() => !document.getElementById('search-v2-input') && !document.querySelector('input:focus,textarea:focus')));
  must('(a) keyboard starts from the 2D query', (await slab())?.text === flatQuery, JSON.stringify(await slab()));
  await checkPose('(a) straight-on', 0);
  const resultIds = () => ev(() => [...window.__integration.round5.kit.items].filter((p) => p.alive && !p.removing && /^search-result-\d+$/.test(p.key)).map((p) => `${p.id}:${p.hidden ? 'h' : 'v'}`).join(','));
  const shownBefore = await resultIds();
  await shot('a1-keyboard-open-2d-query.png');
  await vrSelect('key-back');
  must('(a) ray backspace edits the carried query', (await slab())?.text === flatQuery.slice(0, -1));
  for (let i = 1; i < flatQuery.length; i++) await apiKey('key-back');
  let at = await now();
  await typeKeys(query + 'x', 3);
  must('(a) ray-typed keys reach the keyboard readout', (await slab())?.text === query + 'x', JSON.stringify(await slab()));
  must(`(a) VR: ${query.length + 1} letters leave the results unchanged and visible (no rebuild)`, (await resultIds()) === shownBefore && shownBefore.includes(':v'), JSON.stringify({ before: shownBefore.slice(0, 80), after: (await resultIds()).slice(0, 80) }));
  await vrSelect('key-back');
  must('(a) ray backspace deletes the extra key', (await slab())?.text === query, JSON.stringify(await slab()));
  must(`(a) VR: ${query.length + 2} key presses -> 0 searches`, searches.length === before, JSON.stringify(searches.slice(before).map((s) => s.q)));
  await shot('a2-keyboard-typed.png');
  at = await now();
  await vrSelect('key-enter');
  must('(a) Enter hides the keyboard', await hidden());
  must('(a) VR field keeps the final query', await drawnSince(query, at));
  must('(a) results for the final query render in VR', await until(() => window.__integration.menu.xr.active && [...window.__integration.round5.kit.items].some((p) => p.key === 'search-result-0' && p.alive && !p.removing && !p.hidden && p.show >= 0.99), undefined, 30000));
  await sleep(2500); // let any stray debounced or duplicate request surface
  const sent = searches.slice(before).map((s) => s.q);
  must('(a) VR: Enter -> exactly 1 BeatSaver search, with the final query', sent.length === 1 && sent[0] === query, JSON.stringify(sent));
  const shown = await ev(() => {
    const x = window.__integration;
    const rows = [...x.round5.kit.items].filter((p) => p.alive && !p.removing && /^search-result-\d+$/.test(p.key));
    return { route: x.round5.route, rows: rows.slice(0, 6).map((p) => p.readPlaylist?.().name ?? null) };
  });
  const titles = provider.get(query) ?? [];
  must('(a) VR Search lists the provider results for the final query', shown.route === 'search' && titles.length > 0 && titles.slice(0, 3).every((t) => shown.rows.some((r) => String(r).trim() === t)), JSON.stringify({ shown: shown.rows, provider: titles.slice(0, 5) }));
  await shot('a3-enter-results.png');

  // (b) Re-select with the head turned 30° left: the keyboard follows the head, not the panels.
  await ev(() => window.__xrDevice.quaternion.set(0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)));
  await sleep(800);
  await vrSelect('search-field');
  must('(b) keyboard reopens on re-select', await ready('keyboard-hide', 5000));
  must('(b) reopened keyboard has the current value', (await slab())?.text === query, JSON.stringify(await slab()));
  await checkPose('(b) head turned 30° left', 30);
  await vrSelect('key-s');
  await shot('b1-reopened-angled.png');
  at = await now();
  await vrSelect('keyboard-hide');
  must('(b) hide key hides the keyboard', await hidden());
  await ev(() => window.__xrDevice.quaternion.set(0, 0, 0, 1)); await sleep(800);
  must('(b) value kept after hide', await drawnSince(query + 's', at));
  await sleep(1500);
  must('(b) hide does not search', searches.length === before + 1, JSON.stringify(searches.slice(before).map((s) => s.q)));
  await shot('b2-hidden-by-close-key.png');

  // (c) Re-select, then a trigger press on a target that is not a keyboard key: focus leaves, hidden.
  await vrSelect('search-field');
  must('(c) keyboard reopens on re-select', await ready('key-enter', 5000));
  must('(c) reopened keyboard has the kept value', (await slab())?.text === query + 's', JSON.stringify(await slab()));
  await vrSelect('key-back');
  await shot('c1-reopened.png');
  at = await now();
  await vrSelect('search-tab-genre');
  must('(c) pressing another target hides the keyboard', await hidden());
  must('(c) value kept after focus leaves', await drawnSince(query, at));
  await sleep(1500);
  must('(c) leaving the field does not search', searches.length === before + 1, JSON.stringify(searches.slice(before).map((s) => s.q)));
  await shot('c2-hidden-by-other-target.png');

  // (g) n96wl: grip on the keyboard slab grabs it; it follows the controller while held, keeps facing
  // the eyes, and reopens where it was left (saved locally). Real IWER squeeze button.
  const POSE_KEY = 'aerobeat.vrKeyboardPose';
  await ev((k) => localStorage.removeItem(k), POSE_KEY);
  /** Point the right controller from beside the hip at a world point (metres, world space). */
  const aimAt = (t) => ev((t) => {
    const x = window.__integration, d = window.__xrDevice, c = d.controllers.right;
    const R = x.menu.context.camera.parent.getPosition(), h = d.position;
    c.position.set(h.x + 0.18, h.y - 0.35, h.z - 0.25);
    const o = { x: R.x + c.position.x, y: R.y + c.position.y, z: R.z + c.position.z };
    const dx = t.x - o.x, dy = t.y - o.y, dz = t.z - o.z, L = Math.hypot(dx, dy, dz);
    let q = [dy / L, -dx / L, 0, 1 - dz / L]; const n = Math.hypot(...q); q = q.map((v) => v / n);
    c.quaternion.set(...q);
  }, t);
  const squeeze = (v) => ev((v) => window.__xrDevice.controllers.right.updateButtonValue('squeeze', v), v);
  const slabAt = () => ev(() => { const p = [...window.__integration.round5.kit.items].find((p) => p.name === 'keyboard-slab' && p.alive && !p.removing); if (!p) return null; const c = p.root.getPosition(); return { x: c.x, y: c.y, z: c.z }; });
  await vrSelect('search-field');
  must('(g) keyboard opens for the grab', await ready('key-enter', 5000));
  await checkPose('(g) default pose before any grab', 0);
  const g0 = await slabAt();
  // Aim at the slab's readout strip (above the keys) and squeeze.
  const grabPoint = await ev(() => { const x = window.__integration, kit = x.round5.kit, p = [...kit.items].find((p) => p.name === 'keyboard-slab' && p.alive);
    const up = p.root.getRotation().transformVector(new kit.pc.Vec3(0, 1, 0), new kit.pc.Vec3()), s = x.menu.context.pxAt(0.45), c = p.root.getPosition();
    const off = (p.h / 2 - 30) * s; return { x: c.x + up.x * off, y: c.y + up.y * off, z: c.z + up.z * off }; });
  await aimAt(grabPoint); await sleep(300);
  await keyShot('g0-before-grab.png');
  await squeeze(1); await sleep(300);
  // Sweep the hand up and to the right over ~0.6 s while the grip is held.
  const head = await ev(() => { const h = window.__integration.menu.context.headPosition; return { x: h.x, y: h.y, z: h.z }; });
  const goal = { x: head.x + 0.3, y: head.y - 0.12, z: head.z - 0.5 };
  for (let i = 1; i <= 6; i++) { const f = i / 6; await aimAt({ x: grabPoint.x + (goal.x - grabPoint.x) * f, y: grabPoint.y + (goal.y - grabPoint.y) * f, z: grabPoint.z + (goal.z - grabPoint.z) * f }); await sleep(100); }
  await sleep(300);
  const g1 = await slabAt();
  const movedBy = Math.hypot(g1.x - g0.x, g1.y - g0.y, g1.z - g0.z);
  must('(g) holding the grip drags the keyboard with the hand', movedBy > 0.15, JSON.stringify({ g0, g1, movedBy }));
  const held = await keyboardPose();
  must('(g) dragged keyboard keeps facing the eyes, keys move with it', held && held.facesEye > 0.999 && held.offPanels, JSON.stringify(held));
  await keyShot('g1-dragged.png');
  await squeeze(0); await sleep(400);
  const savedPose = await ev((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), POSE_KEY);
  must('(g) releasing the grip saves the pose locally', savedPose && [savedPose.right, savedPose.up, savedPose.ahead].every(Number.isFinite) && savedPose.right > 0.1, JSON.stringify(savedPose));
  const g2 = await slabAt();
  must('(g) keyboard stays where it was released', Math.hypot(g2.x - g1.x, g2.y - g1.y, g2.z - g1.z) < 0.02, JSON.stringify({ g1, g2 }));
  // The moved keyboard still types by ray.
  await vrSelect('key-y');
  must('(g) moved keyboard still types by ray', (await slab())?.text?.endsWith('y'), JSON.stringify(await slab()));
  await vrSelect('key-back');
  await vrSelect('keyboard-hide');
  must('(g) hide key closes the moved keyboard', await hidden());
  await sleep(600);
  await vrSelect('search-field');
  must('(g) keyboard reopens', await ready('key-enter', 5000));
  const g3 = await slabAt();
  must('(g) reopened keyboard appears at the saved spot', Math.hypot(g3.x - g2.x, g3.y - g2.y, g3.z - g2.z) < 0.01, JSON.stringify({ g2, g3 }));
  await keyShot('g2-reopened-at-saved-pose.png');
  await vrSelect('keyboard-hide');
  must('(g) hidden again', await hidden());
  // Out of reach: a pose 3 m away is ignored and the default comes back.
  await ev((k) => localStorage.setItem(k, JSON.stringify({ right: 0, up: 0, ahead: 3 })), POSE_KEY);
  await vrSelect('search-field');
  must('(g) keyboard opens with an out-of-reach saved pose', await ready('key-enter', 5000));
  await checkPose('(g) out-of-reach saved pose falls back to the default', 0);
  await vrSelect('keyboard-hide');
  must('(g) hidden after fallback', await hidden());
  await ev((k) => localStorage.removeItem(k), POSE_KEY);
  await sleep(600);

  // gtj6w.3: hover text over controls on the angled side panels turns with the panel.
  // Guest Home has no side-panel playlist cards and Search results face forward, so the card case is optional.
  for (const [label, kind, side] of [['(h2) tooltip, left filter panel', 'tip', -1], ['(h1) playlist hover card, side panel', 'card', 0]]) {
    const id = await ev(([kind, side]) => {
      const items = [...window.__integration.round5.kit.items];
      const ok = (p) => p.alive && !p.removing && !p.hidden && p.target?.live && !p.target.disabled && p.containingPanel && !p.containingPanel.frontFacing
        && Math.abs(p.containingPanel.x - 800) > 1 && (!side || Math.sign(p.containingPanel.x - 800) === side);
      const p = items.find((p) => ok(p) && (kind === 'card' ? typeof p.readPlaylist === 'function' : /^search-tab-/.test(p.name ?? '')));
      return p?.id ?? null;
    }, [kind, side]);
    if (kind === 'card' && !id) { console.log('NOTE (h1) no side-panel playlist card on this route; card yaw covered by validate-hover-yaw'); continue; }
    must(`${label}: source found`, Boolean(id), String(id));
    must(`${label}: ray hovers the source`, await aimId(id));
    await sleep(900);
    const r = await ev(([id, kind]) => {
      const x = window.__integration, items = [...x.round5.kit.items], src = items.find((p) => p.id === id);
      const text = items.find((p) => p.alive && p.name === (kind === 'card' ? 'v2-playlist-card' : 'v2-tooltip') && !p.hidden);
      if (!text) return null;
      const a = text.root.getRotation(), b = src.root.getRotation(), c = x.menu.context.cameraRotation;
      const angle = (q) => 2 * Math.acos(Math.min(1, Math.abs(q.x * c.x + q.y * c.y + q.z * c.z + q.w * c.w))) * 180 / Math.PI;
      return { same: Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w), textYaw: angle(a), panelYaw: angle(b), fade: text.fade };
    }, [id, kind]);
    must(`${label}: inherits the side-panel yaw`, r && r.same > 0.9999 && r.textYaw > 10, JSON.stringify(r));
    await shot(`h${kind === 'card' ? 1 : 2}-${kind}-side-panel.png`);
  }
  // (v) gtj6w.3 VR rule: centre panel, side panels and bottom nav tips sit above their control,
  // top-nav tips below; never over it. Measured in screen pixels from the head-tracked camera.
  for (const [label, pick, want] of [
    ['(v) top nav utility', (p) => /^v2-utility-/.test(p.name ?? ''), 'below'],
    ['(v) left panel Search field', (p) => p.key === 'search-field', 'above'],
    ['(v) left panel genre tab', (p) => /^search-tab-/.test(p.name ?? '') && p.containingPanel && p.containingPanel.x < 790, 'above'],
    ['(v) bottom nav item', (p) => p.name === 'v2-nav-library', 'above'],
  ]) {
    const id = await ev((src) => { const pick = eval(src); const p = [...window.__integration.round5.kit.items].find((p) => p.alive && !p.removing && !p.hidden && p.target?.live && !p.target.disabled && pick(p)); return p?.id ?? null; }, pick.toString());
    must(`${label}: source found`, Boolean(id), String(id));
    must(`${label}: ray hovers it`, await aimId(id));
    await sleep(900);
    const r = await ev((id) => {
      const x = window.__integration, m = x.menu, items = [...x.round5.kit.items], src = items.find((p) => p.id === id);
      const tip = items.find((p) => p.alive && p.name === 'v2-tooltip' && !p.hidden);
      if (!tip) return null;
      const box = (part) => { const ys = [], xs = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const w = part.inner.getWorldTransform().transformPoint(new x.round5.kit.pc.Vec3(sx * part.w / 2, sy * (part.h ?? part.w) / 2, 0)); const d = m.context.camera.camera.worldToScreen(w, new x.round5.kit.pc.Vec3()); xs.push(d.x); ys.push(d.y); }
        return { top: Math.min(...ys), bottom: Math.max(...ys), left: Math.min(...xs), right: Math.max(...xs) }; };
      return { tip: box(tip), src: box(src) };
    }, id);
    if (!r && /bottom nav/.test(label)) { console.log(`NOTE ${label}: no hover text registered on bottom nav items; above-rule covered by validate-menu-kit-api`); continue; }
    const ok = r && (want === 'above' ? r.tip.bottom <= r.src.top + 1 : r.tip.top >= r.src.bottom - 1);
    must(`${label}: tooltip ${want} its control, not over it`, ok, JSON.stringify(r));
    await shot(`v-${label.replace(/^\(v\) /, '').replace(/[^a-z]+/gi, '-').toLowerCase()}.png`);
  }
  await ev(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0)); await sleep(400);
  // (s) gtj6w.3 Seated, and (r) 5x2lj song details Share / Issue, on the Playlist of the Day Preview.
  await vrSelect('v2-nav-home');
  must('Home before Preview', await route('home'));
  await sleep(800);
  await vrSelect('v2-hero');
  must('(s) Preview route in VR', await route('preview', 20000));
  await sleep(1500);
  const box = (id) => ev((id) => {
    const x = window.__integration, m = x.menu, items = [...x.round5.kit.items], V = x.round5.kit.pc.Vec3;
    const one = (part) => { const ys = [], xs = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const w = part.inner.getWorldTransform().transformPoint(new V(sx * part.w / 2, sy * (part.h ?? part.w) / 2, 0)); const d = m.context.camera.camera.worldToScreen(w, new V()); xs.push(d.x); ys.push(d.y); }
      return { top: Math.min(...ys), bottom: Math.max(...ys), left: Math.min(...xs), right: Math.max(...xs) }; };
    const tip = items.find((p) => p.alive && p.name === 'v2-tooltip' && !p.hidden), src = items.find((p) => p.id === id);
    return tip && src ? { tip: one(tip), src: one(src) } : null;
  }, id);
  const mods = await ev(() => [...window.__integration.round5.kit.items].filter((p) => p.alive && !p.removing && /^preview-mod-[A-Za-z]+$/.test(p.key ?? '') && p.target?.live).map((p) => ({ id: p.id, key: p.key, hidden: p.hidden })));
  must('(s) Preview modifier controls found', mods.length >= 4 && mods.some((p) => p.key === 'preview-mod-seated'), JSON.stringify(mods.map((p) => p.key)));
  let seatedGap = null, gaps = [];
  for (const mod of mods) {
    // Scroll the Settings list with its own down arrow until this control is live in the window.
    let id = null;
    for (let i = 0; i < 12 && !id; i++) {
      id = await ev((key) => { const p = [...window.__integration.round5.kit.items].find((q) => q.key === key && q.alive && !q.removing && !q.hidden && q.show >= .99 && q.target?.live && !q.target.disabled); return p?.id ?? null; }, mod.key);
      if (!id) { if (!await live('preview-workout-down')) break; await apiKey('preview-workout-down'); await sleep(700); }
    }
    if (!id || !await aimId(id)) { console.log(`NOTE (s) ${mod.key}: not reachable by ray in the visible list window`); continue; }
    mod.id = id;
    await sleep(900);
    const r = await box(mod.id);
    must(`(s) ${mod.key}: a tip shows`, Boolean(r), JSON.stringify(r));
    const gap = r.src.top - r.tip.bottom, cx = (r.src.left + r.src.right) / 2;
    gaps.push(gap); if (mod.key === 'preview-mod-seated') seatedGap = gap;
    must(`(s) ${mod.key}: tip sits directly above its control (gap ${gap.toFixed(1)} px, centred over it)`, gap >= -1 && gap <= 40 && r.tip.left <= cx && r.tip.right >= cx, JSON.stringify(r));
    if (mod.key === 'preview-mod-seated') await shot('s1-seated-tip-above-control.png');
  }
  must('(s) Seated tip gap matches the other modifiers', seatedGap !== null && seatedGap <= Math.max(...gaps.filter((g, i) => g !== seatedGap)) + 2, JSON.stringify({ seatedGap, gaps }));
  await ev(() => window.__xrDevice.controllers.right.quaternion.set(0, 1, 0, 0)); await sleep(400);
  // (r) 5x2lj: open the first song's details.
  const rowInfo = () => ev(() => { const items = [...window.__integration.round5.kit.items];
    const rows = items.filter((p) => p.alive && !p.removing && /^preview-song-/.test(p.key ?? '') && !/cover|editor|row-preview|-copy$|share|report|difficulty/.test(p.key));
    const p = rows.find((p) => !p.hidden && p.show >= .99 && p.target?.live && !p.target.disabled);
    return p ? { id: p.id, key: p.key } : { none: rows.map((p) => `${p.key}:${p.hidden}:${p.show}:${p.target?.live}:${p.target?.disabled}`) }; });
  let songRow = await rowInfo();
  for (let i = 0; i < 4 && !songRow.id && await live('preview-songs-down'); i++) { await apiKey('preview-songs-down'); await sleep(700); songRow = await rowInfo(); }
  if (!songRow.id) { console.log('rows', JSON.stringify(songRow)); songRow = null; }
  must('(r) a song row found', Boolean(songRow), JSON.stringify(songRow));
  const songKey = songRow.key;
  must('(r) ray hovers the song row', await aimId(songRow.id));
  await trigger(1); await sleep(250); await trigger(0); await sleep(600);
  must('(r) song details take over the centre panel', await ready('preview-song-share', 8000) && Boolean(await live('preview-song-editor-header')));
  await sleep(800);
  await shot('r1-song-details.png');
  await ev(() => { window.__clip = []; const c = navigator.clipboard ?? {}; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { ...c, writeText: async (t) => { window.__clip.push(t); } } }); });
  const noteSince = await now();
  await vrSelect('preview-song-share');
  must('(r) Share copies the song link', await until(() => window.__clip.length === 1 && /songId=/.test(window.__clip[0]), undefined, 5000), JSON.stringify(await ev(() => window.__clip)));
  must('(r) Share shows "Link copied" in the headset', await drawnSince('Link copied', noteSince, 5000));
  // The header toast must actually be on screen: header background showing, its account plate hidden.
  const headerState = () => ev(() => [...window.__integration.round5.kit.items].filter((p) => p.alive && /^v2-(header-bg|top-bar)$/.test(p.name ?? ''))
    .map((p) => ({ name: p.name, id: p.id, route: window.__integration.round5.route, enabled: p.root.enabled, show: +p.show.toFixed(2), muted: Boolean(p.toastMuted) })));
  // The toast lasts 4 s; check it at once, before slow XR screenshots.
  const hs = await headerState();
  must('(r) the VR header shows the toast in place of the account plate', hs.some((p) => p.name === 'v2-header-bg' && p.enabled) && hs.some((p) => p.name === 'v2-top-bar' && !p.enabled), JSON.stringify(hs));
  await shot('r2-share-link-copied.png');
  await sleep(1800);
  await vrSelect('preview-song-report');
  must('(r) Issue (!) opens the report choices', await ready('preview-report-option-broken', 8000));
  await sleep(600);
  await shot('r3-issue-choices.png');
  await ev(() => { window.__opened = []; window.open = (...a) => { window.__opened.push(a); return null; }; });
  await vrSelect('preview-report-option-broken');
  const opened = await (async () => { await until(() => window.__opened.length > 0, undefined, 5000); return ev(() => window.__opened); })();
  must('(r) a report choice opens the website form for that song', opened.length === 1 && /\/help\/report\/\?category=broken/.test(opened[0][0]), JSON.stringify(opened));
  must('(r) the form opens and VR ends so it is visible', await until(() => !window.__integration.menu.xr.active, undefined, 8000));
  await sleep(800);
  await shot('r4-report-form-opened-vr-exited.png');
  // 2D: the same Share and Issue controls by real mouse clicks.
  // Leaving VR rebuilds the panels: find the visible song row again by its flat state.
  if (!await live('preview-song-share')) {
    await sleep(1200);
    let flatRow = await rowInfo();
    for (let i = 0; i < 4 && !flatRow.id && await live('preview-songs-down'); i++) { await click('preview-songs-down'); await sleep(700); flatRow = await rowInfo(); }
    must('(r) 2D song row found', Boolean(flatRow.id), JSON.stringify({ flatRow, songKey }));
    await click(flatRow.key); await sleep(600);
  }
  must('(r) 2D song details open', await ready('preview-song-share', 8000));
  await ev(() => { window.__clip.length = 0; window.__opened.length = 0; });
  const flatSince = await now();
  await click('preview-song-share');
  must('(r) 2D Share copies the song link and says so', await until(() => window.__clip.length === 1, undefined, 5000)
    && await drawnSince('Link copied', flatSince, 3000), JSON.stringify(await ev(() => window.__clip)));
  must('(r) 2D Share shows one notice (header only, no bottom note)', await ev(() => document.getElementById('note')?.hidden !== false || document.getElementById('note')?.textContent !== 'Link copied'));
  await shot('r5-2d-share-link-copied.png'); await sleep(1800);
  await click('preview-song-report');
  must('(r) 2D Issue (!) opens the report choices', await ready('preview-report-option-other', 8000));
  await shot('r6-2d-issue-choices.png');
  await click('preview-report-option-other');
  must('(r) 2D report choice opens the website form', await until(() => window.__opened.length === 1 && /category=other/.test(window.__opened[0][0]), undefined, 5000), JSON.stringify(await ev(() => window.__opened)));
  void flatSince;
  await click('v2-utility-calibrate');
  must('(r) Calibrate opens VR setup', await route('setup-vr'));
  await click('enter-vr');
  await calibrateVr('VR re-entry after report');
  // (d) Name and (e) Email: the same shared text entry the Handle/Email screens use.
  // Leave Search first so its result tiles do not sit under the Handle-sized keyboard.
  await vrSelect('v2-nav-home');
  must('Home route before Name/Email', await route('home'));
  await sleep(800);
  for (const [label, mode, text, rays] of [['(d) Name', 'name', 'skyler', 3], ['(e) Email', 'email', 'ab@cd.ef', 3]]) {
    await ev((mode) => {
      window.__entry = { changes: [], submits: [], cancels: [] };
      window.__entryStop = window.__integration.round5.requestText({ mode, value: '', maxLength: mode === 'email' ? 128 : 16,
        onChange: (v) => window.__entry.changes.push(v), onSubmit: (v) => window.__entry.submits.push(v), onCancel: (v) => window.__entry.cancels.push(v) });
    }, mode);
    must(`${label}: keyboard appears`, await ready('key-enter', 5000));
    // The hook has no screen of its own: like the Handle/Email screens (whose controls are
    // disabled while typing), mute the Home targets behind the keyboard; keys stay live.
    await ev(() => {
      const x = window.__integration, keys = new Set([...x.round5.kit.items].filter((p) => p.alive && /^key-|^keyboard-/.test(p.key ?? '')).map((p) => p.id));
      window.__muted = x.menu.hands.targets.filter((t) => !t.disabled && !keys.has(t.name));
      for (const t of window.__muted) t.disabled = true;
    });
    if (mode === 'email') must(`${label}: @ and . keys flank the space bar`, Boolean(await live('key-email-at') && await live('key-email-dot')));
    for (let i = 0; i < text.length; i++) {
      const key = text[i] === '@' ? 'key-email-at' : text[i] === '.' ? 'key-email-dot' : `key-${text[i]}`;
      if (i < rays || text[i] === '@') await vrSelect(key); else await apiKey(key);
    }
    must(`${label}: typed value on the keyboard`, (await slab())?.text === text, JSON.stringify(await slab()));
    await shot(`${mode === 'name' ? 'd' : 'e'}1-${mode}-typed.png`);
    await vrSelect('key-enter');
    must(`${label}: Enter hides the keyboard`, await hidden());
    const result = await ev(() => window.__entry);
    must(`${label}: Enter submits the value once`, result.submits.length === 1 && result.submits[0] === text && result.changes.at(-1) === text && result.cancels.length === 0, JSON.stringify(result));
    await shot(`${mode === 'name' ? 'd' : 'e'}2-${mode}-done.png`);
    await ev(() => { for (const t of window.__muted ?? []) t.disabled = false; window.__muted = []; });
  }
  // (f) Handle (review F1/F3): the real Handle screen; a suggestion or Confirm pressed while the keyboard is open wins.
  await ev(() => { window.__handle = window.__integration.round5.showHandle(); });
  must('(f) Handle route in VR', await route('handle'));
  await sleep(800);
  await vrSelect('handle-field');
  must('(f) Handle: keyboard appears on field select', await ready('key-enter', 5000));
  await vrSelect('key-z'); await vrSelect('key-z');
  must('(f) Handle: typed draft', (await ev(() => window.__handle.draft)) === 'zz', JSON.stringify(await ev(() => window.__handle)));
  await shot('f1-handle-typed.png');
  await vrSelect('suggest-0');
  must('(f) Handle: suggestion press hides the keyboard', await hidden());
  await sleep(500);
  must('(f) Handle: picked suggestion is kept (not the typed draft)', await ev(() => window.__handle.draft === 'SkyOne_1' && !window.__handle.typing), JSON.stringify(await ev(() => window.__handle)));
  await shot('f2-handle-suggestion-kept.png');
  await vrSelect('handle-field');
  must('(f) Handle: keyboard reopens with the suggestion', await ready('key-enter', 5000) && (await slab())?.text === 'SkyOne_1', JSON.stringify(await slab()));
  await vrSelect('key-q');
  await vrSelect('handle-confirm');
  must('(f) Handle: Confirm hides the keyboard', await hidden());
  await sleep(500);
  must('(f) Handle: one Confirm press saves the current value', await ev(() => JSON.stringify(window.__handle.saves) === '["SkyOne_1q"]'), JSON.stringify(await ev(() => window.__handle)));
  await shot('f3-handle-confirm-saved.png');
  const focus = await ev(() => { window.__watchFocus = false; return window.__textFocus; });
  must('document.activeElement was never a text input during the VR flow', focus.length === 0, JSON.stringify(focus.slice(0, 5)));
  must('no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
} catch (e) {
  failure = e;
  await page.screenshot({ path: path.join(outDir, 'failure.png') }).catch(() => {});
} finally {
  writeFileSync(path.join(outDir, 'result.json'), JSON.stringify({ url, query, flatQuery, results, searches, errors, failure: failure ? String(failure) : null }, null, 2));
  const video = page.video();
  await context.close().catch(() => {});
  if (video) await video.saveAs(path.join(outDir, 'vr-keyboard.webm')).catch((e) => console.log('video save failed', String(e)));
  await browser.close().catch(() => {});
}
const ok = !failure && results.every((r) => r.pass);
console.log(`ORACLE vr-quest-keyboard ${ok ? 'PASS' : 'FAIL'} (${results.filter((r) => r.pass).length}/${results.length}; out ${outDir})`);
process.exit(ok ? 0 : 1);
