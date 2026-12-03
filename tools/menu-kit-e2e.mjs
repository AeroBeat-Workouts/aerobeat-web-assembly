#!/usr/bin/env node
// Library-boundary QA only. Uses the existing review page and genuine native menu inputs.
// No server, product DOM, mock menu or alternate input controller is created.
// node tools/menu-kit-e2e.mjs --preflight
// AEROBEAT_ROOT=/scratch/aerobeat node tools/menu-kit-e2e.mjs --out /scratch/evidence
// Optional: --url https://.../review/theme-demo/aqua-360/ --source-root /scratch/aerobeat
// Source root contains sibling assembly, contracts, Aqua, and menu-layouts repositories.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const option = (key, fallback) => { const i = argv.indexOf(key); if (i < 0) return fallback; if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw Error(`${key} requires a value`); return argv[i + 1]; };
const root = resolve(option('--source-root', process.env.AEROBEAT_ROOT ?? join(here, '../..')));
const assembly = join(root, 'aerobeat-web-assembly');
const aqua = join(root, 'aerobeat-theme-frutiger-aqua');
const contracts = join(root, 'aerobeat-web-contracts');
const reference = join(root, 'aerobeat-web-assembly-menu-layouts/design/menu-layouts/src/kit.js');
const out = resolve(option('--out', process.env.MENU_KIT_OUTPUT ?? join(assembly, '.ui-fidelity/evidence/menu-kit-j1w4')));
const url = new URL(option('--url', process.env.MENU_KIT_URL ?? 'https://www.aerobeat-workouts.com/review/theme-demo/aqua-360/'));
if (!url.pathname.endsWith('/')) throw Error('--url must name the existing aqua-360/ directory');
const base = url.pathname;
const PIN = 'fa016e5964c3b2751db6d864144b80d37be7b0ae';
const report = { schema: 'menu-kit-boundary/v1', generated_at: new Date().toISOString(), evidence_level: 'local-built',
  scope: 'Source-module candidate on real review createMenu/runtime; NOT installed Integration screen acceptance',
  source_root: root, url: url.href, reference: { commit: '810b438a658032a76ecb5c4f4aae176bb31f3aec', blob: PIN },
  viewport: { width: 1600, height: 1000, deviceScaleFactor: 1 }, checks: [], states: [], residual_deltas: [],
  unrun: ['Integration screen journeys', 'Aero appearance', 'IWER1280x800', 'XR/hand controllers', 'performance', 'physical touch/webcam'] };
const check = (pass, label, actual) => { report.checks.push({ label, pass: Boolean(pass), actual }); console.log(`${pass ? 'OK  ' : 'FAIL'} ${label}${actual === undefined ? '' : ': ' + JSON.stringify(actual)}`); };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const routes = new Map();
async function modules(dir, prefix) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name), at = prefix + entry.name;
    if (entry.isDirectory()) await modules(file, at + '/');
    else if (entry.name.endsWith('.js')) routes.set(at, { file, body: await readFile(file, 'utf8') });
  }
}
await modules(join(assembly, 'src/menu'), base + 'lib/menu/');
await modules(join(contracts, 'src'), base + 'lib/contracts/');
await modules(join(aqua, 'src'), base + 'theme/src/');
// webcam.js imports three actual assembly siblings. Keep all other vendor/engine/assets on HTTPS.
for (const name of ['production-cv-service.js', 'production-cv-profile.js', 'phone-cv-marker-window.js']) {
  const file = join(assembly, 'src', name); routes.set(base + 'lib/' + name, { file, body: await readFile(file, 'utf8') });
}
const refBytes = await readFile(reference);
const refBlob = createHash('sha1').update(`blob ${refBytes.length}\0`).update(refBytes).digest('hex');
if (refBlob !== PIN) throw Error(`Reference worktree is not approved810b438: blob ${refBlob}, expected ${PIN}`);
const refPath = base + '__menu-kit-reference.js';
routes.set(refPath, { file: reference, body: refBytes.toString().replaceAll('@aerobeat/theme-aqua/', new URL('theme/src/', url).href) });
for (const path of ['lib/menu/index.js', 'lib/menu/kit/index.js', 'lib/contracts/menu-theme-contracts.js', 'theme/src/index.js', 'theme/src/parts.js']) {
  if (!routes.has(base + path)) throw Error(`Missing required candidate module ${path}`);
}
if (!routes.get(base + 'lib/menu/index.js').body.includes('createKit')) throw Error('Production menu index.js must export createKit before QA');
report.source_modules = [...routes].map(([path, x]) => ({ path, file: relative(root, x.file), sha256: sha(x.body) }));
// Resolve Playwright like the existing tools/serve.mjs; no PlayCanvas npm dependency.
let pw;
if (process.env.PLAYWRIGHT) pw = (await import(process.env.PLAYWRIGHT)).default;
else {
  const req = createRequire(join(assembly, 'package.json'));
  try { pw = (await import(pathToFileURL(req.resolve('playwright')).href)).default; }
  catch { pw = (await import('/home/derrick/.local/share/agent-orchestration-machine/npm-global/lib/node_modules/playwright/index.js')).default; }
}
if (argv.includes('--preflight')) {
  console.log(`PREFLIGHT OK: ${routes.size} candidate routes, approved reference blob ${refBlob}; Playwright loaded. NO browser launched.`);
  console.log(`Review import map: ./lib/menu/index.js, ./lib/contracts/menu-theme-contracts.js, ./theme/src/index.js; assets/engine remain at ${url.origin}`);
  process.exit(0);
}
await mkdir(out, { recursive: true });
const cpuArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await pw.chromium.launch({ headless: !argv.includes('--headed'), args: process.env.MENU_KIT_GPU_ARGS ? JSON.parse(process.env.MENU_KIT_GPU_ARGS) : cpuArgs });
let lastPage;

async function boot(mode) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const p = await context.newPage(); lastPage = p;
  const errors = [], used = new Map(), routeErrors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  // Register BEFORE navigation. Every matching module uses owning source, not generated review copies.
  await p.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin !== url.origin) return route.continue();
    const source = routes.get(u.pathname);
    if (source) { used.set(u.pathname, (used.get(u.pathname) ?? 0) + 1); return route.fulfill({ status: 200, contentType: 'text/javascript', body: source.body }); }
    if ((u.pathname.startsWith(base + 'lib/menu/') || u.pathname.startsWith(base + 'lib/contracts/') || u.pathname.startsWith(base + 'theme/src/')) && u.pathname.endsWith('.js')) {
      routeErrors.push(`Unmapped candidate module ${u.pathname}`); return route.abort('failed');
    }
    return route.continue();
  });
  await p.goto(url.href, { waitUntil: 'load', timeout: 90000 });
  await p.waitForFunction(() => window.__compReady === true && window.__menu?.context?.pc, null, { timeout: 90000 });
  await p.waitForFunction(() => !window.__menu.moving, null, { timeout: 30000 });
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  await p.evaluate(async ({ mode, refPath }) => {
    await document.fonts.ready;
    const menu = window.__menu, pc = menu.context.pc;
    // Existing approved mockup uses these actual stock handles too. Never setHidden(true).
    const stock = () => {
      for (const o of menu.targets) { o.root.enabled = false; o.handle.disabled = true; }
      if (menu.exitVr) menu.exitVr.enabled = false;
      const exit = menu.hands.targets.find(t => t.name === 'exit-vr'); if (exit) exit.disabled = true;
    };
    menu.app.on('update', stock); stock();
    if (mode === 'neutral') delete menu.theme.parts; // optional supplier absence on the genuine descriptor
    const mod = await import(mode === 'reference' ? refPath : new URL('./lib/menu/index.js', location.href).href);
    const updateCount = () => {
      const callbacks = menu.app._callbacks;
      const list = callbacks?.get?.('update');
      return Array.isArray(list) ? list.length : null;
    };
    // Test-only observation wrappers delegate to the actual public methods, including actual unsubscribe.
    const lifecycle = { destroyListeners: 0, removed: [], pending: new Set(), tracking: false };
    const originalDestroy = menu.onDestroy.bind(menu), originalRemove = menu.removeTarget.bind(menu);
    menu.onDestroy = fn => { lifecycle.destroyListeners++; const unsub = originalDestroy(fn); let active = true;
      return () => { if (active) { active = false; lifecycle.destroyListeners--; } unsub(); }; };
    menu.removeTarget = id => { const result = originalRemove(id); lifecycle.removed.push({ id, result }); return result; };
    const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
    window.setTimeout = (fn, delay, ...args) => {
      if (!lifecycle.tracking) return set(fn, delay, ...args);
      let id; id = set((...a) => { lifecycle.pending.delete(id); fn(...a); }, delay, ...args); lifecycle.pending.add(id); return id;
    };
    window.clearTimeout = id => { lifecycle.pending.delete(id); return clear(id); };
    const baseline = { targets: menu.hands.targets.length, updates: updateCount(), destroyListeners: lifecycle.destroyListeners };
    const kit = mod.createKit(menu, pc);
    const descriptors = [
      { name: 'panel', kind: 'panel', x: 400, y: 300, w: 300, h: 140 },
      { name: 'pill', kind: 'pill', x: 1200, y: 300, w: 300, h: 80, label: 'Select', inset: 32 },
      { name: 'bubble', kind: 'bubble', x: 400, y: 600, w: 180, label: 'Aqua' },
      { name: 'ring', kind: 'ring', x: 1200, y: 600, w: 240, label: 'Play' },
      { name: 'plate', kind: 'plate', x: 800, y: 470, w: 240, h: 110 },
      { name: 'empty', kind: 'bubble', x: 800, y: 720, w: 100 },
      { name: 'back', kind: 'pill', x: 180, y: 880, w: 320, h: 120, corner: true, label: 'Back' },
      { name: 'play', kind: 'pill', x: 1420, y: 880, w: 320, h: 120, corner: true, label: 'Play', icon: 'play' },
    ];
    const calls = [];
    const parts = descriptors.map(d => kit.add({ ...d, onSelect: d.name === 'empty' ? undefined : () => calls.push('old:' + d.name) }));
    // Native geometry/content observation, not expected values assigned to an observation store.
    const facts = () => ({
      tokens: kit.tokens ?? { palette: mod.C, typeface: mod.FONT, soft: mod.SOFT, hairline: 'rgba(11,69,102,0.55)', lockedOverlay: 'rgba(0,20,35,0.28)' },
      fonts: [...document.fonts].map(f => ({ family: f.family, status: f.status })),
      fontCheck: document.fonts.check('20px "Aqua Sans"'),
      parts: parts.map(it => ({ name: it.key, id: it.id, kind: it.kind, plateSize: it.plateSize, canvasSize: it.canvasSize,
        position: [it.root.getPosition().x, it.root.getPosition().y, it.root.getPosition().z],
        plateScale: (() => { const v = it.inner.findByName('plate')?.getLocalScale(); return v && [v.x, v.y, v.z]; })(),
        contentSample: (() => { const c = it.canvas, g = c.getContext('2d'); return [...g.getImageData(Math.floor(c.width / 2), Math.floor(c.height * 0.12), 1, 1).data]; })(),
        geometry: it.inner.findComponents('render').map(r => ({ name: r.entity.name, scale: (() => { const s = r.entity.getLocalScale(); return [s.x, s.y, s.z]; })(),
          bounds: r.meshInstances.map(mi => { const a = mi.mesh.aabb; return { center: [a.center.x, a.center.y, a.center.z], halfExtents: [a.halfExtents.x, a.halfExtents.y, a.halfExtents.z] }; }) })),
        enabled: it.root.enabled, shown: it.show, alive: it.alive })),
      textBounds: kit.textBounds(), overflow: kit.diagnostics?.overflow ?? window.__mlOverflow ?? [],
      targets: menu.hands.targets.map(t => ({ name: t.name, disabled: !!t.disabled, inset: t.inset ?? 0 })),
      updates: updateCount(), destroyListeners: lifecycle.destroyListeners, pendingTimers: lifecycle.pending.size,
    });
    window.__kitQA = { menu, pc, mod, kit, parts, calls, lifecycle, baseline, updateCount, facts };
  }, { mode, refPath });
  await p.mouse.move(20, 20);
  await p.waitForFunction(() => window.__kitQA.parts.every(it => it.show === 1 && it.root.enabled), null, { timeout: 20000 });
  await p.waitForTimeout(350);
  return { p, context, errors, used, routeErrors, mode };
}
async function capture(run) {
  const { p, mode } = run;
  const facts = await p.evaluate(() => window.__kitQA.facts());
  const screenshot = join(out, `${mode}.png`);
  const bytes = await p.screenshot({ path: screenshot });
  // Reject blank/black canvas by reading the captured PNG itself, never by compressed-byte heuristics.
  const guard = await p.evaluate(async b64 => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = new OffscreenCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, im.width, im.height).data, colors = new Set(); let lit = 0;
    for (let i = 0; i < d.length; i += 160) { if (d[i] + d[i + 1] + d[i + 2] > 30) lit++; colors.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); }
    return { distinctColors: colors.size, litSamples: lit, width: im.width, height: im.height };
  }, bytes.toString('base64'));
  check(guard.distinctColors > 20 && guard.litSamples > 100 && facts.parts.length === 8, `${mode}: nonblank real capture`, guard);
  check(!facts.overflow.length, `${mode}: no content overflow`, facts.overflow);
  const entry = { state: `${mode}-kit-primitives`, tier: mode === 'neutral' ? 'freeform' : 'structural', screenshot, facts, blank_guard: guard, errors: run.errors, route_errors: run.routeErrors, routes_used: [...run.used.keys()] };
  report.states.push(entry); return entry;
}
async function click(p, index, hold = false) {
  const rect = await p.evaluate(i => { const q = window.__kitQA; return q.menu.hands.targetsOnScreen()[q.parts[i].id]; }, index);
  if (!rect) throw Error(`No native projected target rectangle for part ${index}`);
  await p.mouse.move(20, 20); await p.waitForTimeout(100);
  const x = (rect.left + rect.right) / 2, y = (rect.top + rect.bottom) / 2;
  if (hold) { await p.mouse.move(x, y); await p.waitForTimeout(900); }
  else await p.mouse.click(x, y);
  await p.mouse.move(20, 20); await p.waitForTimeout(120);
  return rect;
}
async function behavior(run) {
  const p = run.p, mode = run.mode;
  const inset = await p.evaluate(() => { const q = window.__kitQA; return q.menu.hands.targets.find(t => t.name === q.parts[1].id)?.inset; });
  check(inset === 32, `${mode}: inset32 on actual native registration`, inset);
  await p.evaluate(() => { const q = window.__kitQA; q.parts[1].set({ label: 'Current', onSelect: () => q.calls.push('current') }); });
  await click(p, 1);
  let calls = await p.evaluate(() => window.__kitQA.calls.slice());
  check(calls.length === 1 && calls[0] === 'current', `${mode}: set(onSelect) uses current callback once`, calls);
  await click(p, 1, true);
  calls = await p.evaluate(() => window.__kitQA.calls.slice());
  check(calls.length === 2 && calls.every(x => x === 'current'), `${mode}: native mouse-wrist hold selects once`, calls);
  for (const state of ['disabled', 'hidden']) {
    const rect = await p.evaluate(() => { const q = window.__kitQA; return q.menu.hands.targetsOnScreen()[q.parts[1].id]; });
    await p.evaluate(state => window.__kitQA.parts[1].set({ [state]: true }), state);
    await p.waitForTimeout(150);
    await p.mouse.click((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2); await p.mouse.move(20, 20); await p.waitForTimeout(100);
    check(await p.evaluate(() => window.__kitQA.calls.length) === 2, `${mode}: ${state} does not select`);
    await p.evaluate(state => window.__kitQA.parts[1].set({ [state]: false }), state);
    await p.waitForTimeout(150);
  }
  await p.evaluate(() => window.__kitQA.parts[1].set({ locked: true }));
  await click(p, 1);
  await p.waitForFunction(() => [...window.__kitQA.kit.items].some(it => it.id.startsWith('premium-tip') && it.show === 1), null, { timeout: 5000 });
  const premium = await p.evaluate(() => ({ calls: window.__kitQA.calls.slice(), parts: [...window.__kitQA.kit.items].filter(it => it.id.startsWith('premium-')).map(it => ({ id: it.id, alive: it.alive, shown: it.show })) }));
  check(premium.calls.length === 2 && premium.parts.length === 4, `${mode}: locked native selection opens real Premium tip, not callback`, premium);
  await p.screenshot({ path: join(out, `${mode}-premium.png`) });
  await p.evaluate(() => window.__kitQA.kit.hideTip()); await p.waitForTimeout(500);
  const removeRect = await p.evaluate(() => { const q = window.__kitQA; q.parts[1].set({ locked: false }); return q.menu.hands.targetsOnScreen()[q.parts[1].id]; });
  await p.evaluate(() => window.__kitQA.kit.remove(window.__kitQA.parts[1]));
  await p.mouse.click((removeRect.left + removeRect.right) / 2, (removeRect.top + removeRect.bottom) / 2); await p.mouse.move(20, 20);
  await p.waitForTimeout(500);
  const removed = await p.evaluate(() => { const q = window.__kitQA; return { calls: q.calls.length, alive: q.parts[1].alive, registered: q.menu.hands.targets.some(t => t.name === q.parts[1].id), callsToRemove: q.lifecycle.removed }; });
  check(removed.calls === 2 && !removed.alive && !removed.registered && removed.callsToRemove.some(x => x.result), `${mode}: removing does not select; actual removeTarget runs`, removed);
  const repeat = await p.evaluate(() => {
    const q = window.__kitQA, ids = q.parts.map(it => it.id);
    const second = q.mod.createKit(q.menu, q.pc);
    const b = second.add({ name: 'pill', kind: 'pill', x: 1200, y: 300, w: 300, h: 80, onSelect: () => q.calls.push('repeat') });
    const unique = !ids.includes(b.id);
    q.lifecycle.tracking = true; q.kit.reveal([q.parts[0]], { delay: 60 }); q.lifecycle.tracking = false;
    const pendingBefore = q.lifecycle.pending.size;
    q.kit.dispose(); second.dispose(); q.kit.dispose();
    const after = { targets: q.menu.hands.targets.length, updates: q.updateCount(), destroyListeners: q.lifecycle.destroyListeners, pending: q.lifecycle.pending.size, items: q.kit.items.size };
    // A complete third mount still uses real source and will be clicked natively below.
    q.kit = q.mod.createKit(q.menu, q.pc); q.parts = [q.kit.add({ name: 'repeat', kind: 'pill', x: 800, y: 500, w: 300, h: 80, onSelect: () => q.calls.push('repeat') })];
    return { unique, pendingBefore, after, baseline: q.baseline };
  });
  check(repeat.unique && repeat.pendingBefore === 1 && repeat.after.pending === 0 && repeat.after.items === 0 && repeat.after.targets === repeat.baseline.targets && repeat.after.updates !== null && repeat.after.updates === repeat.baseline.updates && repeat.after.destroyListeners === repeat.baseline.destroyListeners,
    `${mode}: fresh IDs; disposal restores targets/listeners/timers`, repeat);
  await p.waitForFunction(() => window.__kitQA.parts[0].show === 1); await click(p, 0);
  check(await p.evaluate(() => window.__kitQA.calls.at(-1)) === 'repeat', `${mode}: repeat mount still selects natively`);
  const destroy = await p.evaluate(() => { const q = window.__kitQA; q.menu.destroy(); return { destroyed: q.menu.destroyed, items: q.kit.items.size, pending: q.lifecycle.pending.size, listeners: q.lifecycle.destroyListeners }; });
  check(destroy.destroyed && destroy.items === 0 && destroy.pending === 0 && destroy.listeners === 0, `${mode}: actual menu.destroy disposes kit and unsubscribes`, destroy);
}

// Same project-owned max-channel40 comparator as design/theme-demo/review-e2e.mjs.
// PNG decoding/diff/composite use native canvas because pngjs/pixelmatch are not installed here.
async function compare(p, ref, real) {
  const images = await Promise.all([ref, real].map(x => readFile(x)));
  const r = await p.evaluate(async ([a, b]) => {
    const load = async b64 => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); return i; };
    const [A, B] = await Promise.all([load(a), load(b)]), w = A.width, h = A.height;
    if (B.width !== w || B.height !== h) throw Error('Capture size mismatch');
    const canvas = () => new OffscreenCanvas(w, h), ca = canvas(), cb = canvas(), cd = canvas();
    ca.getContext('2d').drawImage(A, 0, 0); cb.getContext('2d').drawImage(B, 0, 0);
    const da = ca.getContext('2d').getImageData(0, 0, w, h).data, db = cb.getContext('2d').getImageData(0, 0, w, h).data;
    const g = cd.getContext('2d'), im = g.createImageData(w, h); let count = 0, left = w, top = h, right = 0, bottom = 0;
    for (let i = 0; i < da.length; i += 4) {
      const delta = Math.max(...[0, 1, 2].map(k => Math.abs(da[i + k] - db[i + k])));
      if (delta > 40) { count++; const x = (i / 4) % w, y = Math.floor(i / 4 / w); left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); im.data[i] = 255; }
      else { const gray = 170 + (da[i] + da[i + 1] + da[i + 2]) / 9; im.data[i] = im.data[i + 1] = im.data[i + 2] = gray; }
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const composite = new OffscreenCanvas(w * 3, h), cg = composite.getContext('2d'); cg.drawImage(A, 0, 0); cg.drawImage(B, w, 0); cg.drawImage(cd, w * 2, 0);
    const png = async c => { const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
    return { percent: count * 100 / (w * h), differing: count, regions: count ? [{ x: left, y: top, w: right - left + 1, h: bottom - top + 1, structural: false }] : [], diff: await png(cd), composite: await png(composite) };
  }, images.map(b => b.toString('base64')));
  await writeFile(join(out, 'aqua-diff.png'), Buffer.from(r.diff, 'base64'));
  await writeFile(join(out, 'aqua-side-by-side.png'), Buffer.from(r.composite, 'base64'));
  delete r.diff; delete r.composite; return r;
}
function parity(ref, real) {
  const rows = [], add = (selector, property, mockup, actual, tolerance = 'exact') => {
    const pass = tolerance === 'length±1px' ? Math.abs(mockup - actual) <= 1 : JSON.stringify(mockup) === JSON.stringify(actual);
    rows.push({ selector, property, mockup, real: actual, tolerance, pass });
  };
  for (const [key, value] of Object.entries(ref.facts.tokens.palette)) add('kit.tokens.palette', key, value, real.facts.tokens.palette[key]);
  for (const key of ['typeface', 'soft', 'hairline', 'lockedOverlay']) add('kit.tokens', key, ref.facts.tokens[key], real.facts.tokens[key]);
  for (const original of ref.facts.parts) {
    const actual = real.facts.parts.find(p => p.name === original.name);
    for (const field of ['plateSize', 'canvasSize', 'plateScale']) for (let i = 0; i < (original[field]?.length ?? 0); i++) add(original.name, `${field}[${i}]`, original[field][i], actual?.[field]?.[i], 'length±1px');
    add(original.name, 'contentSampleRGBA', original.contentSample, actual?.contentSample);
    add(original.name, 'meshGeometry', original.geometry, actual?.geometry);
  }
  return rows;
}
try {
  const refRun = await boot('reference'), ref = await capture(refRun);
  check(refRun.errors.length === 0 && refRun.routeErrors.length === 0, 'reference: no console/module errors', refRun.errors);
  check(refRun.used.has(refPath), 'reference: approved renderer route actually used');
  await refRun.context.close();
  const realRun = await boot('aqua'), real = await capture(realRun);
  for (const name of ['lib/menu/runtime.js', 'lib/menu/kit/index.js', 'lib/menu/kit/neutral.js', 'lib/contracts/menu-theme-contracts.js', 'theme/src/index.js', 'theme/src/parts.js']) check(realRun.used.has(base + name), `aqua: candidate route used ${name}`);
  real.tokens = parity(ref, real);
  real.pixel_diff = await compare(realRun.p, ref.screenshot, real.screenshot);
  real.artifacts = { reference: ref.screenshot, real: real.screenshot, diff: join(out, 'aqua-diff.png'), side_by_side: join(out, 'aqua-side-by-side.png') };
  real.residual_deltas = [];
  if (real.pixel_diff.differing) real.residual_deltas.push({ class: 'capture-issue', description: 'Unmasked real world (water/ambient animation) may vary between loads. Full-frame max-channel40 metric is advisory; geometry/token checks determine structural parity. No pixel fidelity PASS inferred.' });
  if (!real.facts.fontCheck) real.residual_deltas.push({ class: 'below-tier', description: 'Aqua Sans unavailable; rendered canvas fallback recorded in facts.fonts.' });
  for (const token of real.tokens.filter(t => !t.pass)) real.residual_deltas.push({ class: 'structural', description: `${token.selector}.${token.property} differs; see token table` });
  check(real.tokens.every(t => t.pass), 'Aqua reference token/geometry parity', real.tokens.filter(t => !t.pass));
  try { await behavior(realRun); }
  catch (error) { check(false, 'aqua: native behavior journey completed', error.message); real.behavior_error = error.stack; }
  check(realRun.errors.length === 0 && realRun.routeErrors.length === 0, 'aqua: no console/module errors', realRun.errors);
  await realRun.context.close();
  const neutralRun = await boot('neutral'), neutral = await capture(neutralRun);
  try { await behavior(neutralRun); }
  catch (error) { check(false, 'neutral: native behavior journey completed', error.message); neutral.behavior_error = error.stack; }
  check(neutralRun.errors.length === 0 && neutralRun.routeErrors.length === 0, 'neutral: no console/module errors', neutralRun.errors);
  neutral.verdict = neutralRun.errors.length ? 'INVALID' : neutral.blank_guard.distinctColors > 20 ? 'PASS' : 'INVALID';
  // This is structural source-module evidence only, not the canonical installed journey.
  real.verdict = realRun.errors.length ? 'INVALID' : real.tokens.every(t => t.pass) ? 'PASS' : 'FAIL';
  await neutralRun.context.close();
} catch (error) {
  report.fatal = error.stack;
  check(false, 'runner completed genuine boundary', error.message);
  report.residual_deltas.push({ class: 'capture-issue', description: error.message });
  if (lastPage && !lastPage.isClosed()) await lastPage.screenshot({ path: join(out, 'failure.png') }).catch(() => {});
} finally {
  report.success = !report.fatal && report.checks.every(x => x.pass);
  await writeFile(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  console.log(`${report.success ? 'SUCCESS' : 'FAILURE'}: ${report.checks.filter(x => x.pass).length}/${report.checks.length} checks; ${join(out, 'report.json')}`);
  process.exitCode = report.success ? 0 : 1;
}
