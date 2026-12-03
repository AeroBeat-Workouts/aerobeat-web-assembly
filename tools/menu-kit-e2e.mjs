#!/usr/bin/env node
// Library-boundary QA only. Uses the existing review page and genuine native menu inputs.
// No server, product DOM, mock menu or alternate input controller is created.
// node tools/menu-kit-e2e.mjs --preflight
// node tools/menu-kit-e2e.mjs --mode neutral --out /scratch/neutral-recheck
// node tools/menu-kit-e2e.mjs --offline-visibility <saved-QA53-results-directory>
// --mode (alias --theme): all | aqua (includes reference) | neutral | reference | aero.
// all retains the historical Aqua/reference/neutral desktop scope.
// --mode aero --xr: actual IWER Quest3 session,1280x800 mirror; --iwer <installed build> optional.
// XR is a representative five-kind/corner capture + real controller select/disposal, NOT72appstates.
// AEROBEAT_ROOT=/scratch/aerobeat node tools/menu-kit-e2e.mjs --out /scratch/evidence
// Optional: --url https://.../review/theme-demo/aqua-360/ --source-root /scratch/aerobeat
// Source root contains sibling assembly, contracts, Aqua, and menu-layouts repositories.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

// Regression diagnosis (QA53/55eaaf5): a background-only neutral PNG passed the
// whole-frame diversity guard. Textures/entities existed, but were not rendered.
// The guard tested scene health, not kit visibility. No prior correction attempted.
// Production shader cause remains parent-owned; compare actual projected content
// pixels plus a same-load parts-hidden capture, not source strings or entity flags.
// Saved-PNG regression below is detection proof, NOT a corrected-build acceptance.
function visibleContent({ width, height, pixels, background, parts }) {
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return parts.filter(p => !p.decorative).map(p => {
    const cloud = rgb(p.cloud), ink = rgb(p.ink);
    let samples = 0, mat = 0, glyph = 0, changed = 0;
    const [tl, tr, bl, br] = p.quad;
    const bounds = { left: Math.min(...p.quad.map(v => v[0])), right: Math.max(...p.quad.map(v => v[0])), top: Math.min(...p.quad.map(v => v[1])), bottom: Math.max(...p.quad.map(v => v[1])) };
    // Sample central content, excluding glass rims/rounded corners and any world
    // outside the actual content plane. At least hundreds of pixels per part.
    for (let v = 0.14; v <= 0.86; v += 0.012) for (let u = 0.14; u <= 0.86; u += 0.012) {
      if (p.round && Math.hypot(u - 0.5, v - 0.5) > 0.35) continue;
      const weights=[(1-u)*(1-v)*(tl[2]??1),u*(1-v)*(tr[2]??1),(1-u)*v*(bl[2]??1),u*v*(br[2]??1)], denominator=weights.reduce((a,b)=>a+b,0);
      const x = Math.round(p.quad.reduce((sum,q,j)=>sum+q[0]*weights[j],0)/denominator);
      const y = Math.round(p.quad.reduce((sum,q,j)=>sum+q[1]*weights[j],0)/denominator);
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const i = (y * width + x) * 4;
      samples++;
      if (cloud.every((c,k) => Math.abs(c-pixels[i+k]) <= 48)) mat++;
      if (ink.every((c,k) => Math.abs(c-pixels[i+k]) <= 48)) glyph++;
      if (background && Math.max(...[0,1,2].map(k => Math.abs(pixels[i+k]-background[i+k]))) > 40) changed++;
    }
    const matFraction = mat / samples, inkFraction = glyph / samples, changedFraction = background ? changed / samples : null;
    const pass = samples >= 100 && matFraction >= 0.65 && (!p.label || (glyph >= 8 && inkFraction >= 0.002)) && (!background || changedFraction >= 0.45);
    return { name: p.name, pass, bounds, samples, matFraction, inkFraction, changedFraction,
      thresholds: { matFraction: 0.65, minInkSamplesForLabel: 8, minInkFractionForLabel: 0.002, changedFraction: background ? 0.45 : null },
      signal: pass ? 'visible-content' : 'missing rendered mat/label pixels in projected content region' };
  });
}

// QA53/995dcba regression: visible labels were vertically reflected despite
// presence14/14. Compare actual screenshot ink with the actual caller canvas,
// not OCR/a typed expected font. Both hypotheses use the SAME source pixels.
function labelOrientation({ width, height, pixels, labels }) {
  return labels.map(label => {
    const ink = [1,3,5].map(i => parseInt(label.ink.slice(i,i+2),16));
    const isInk = (data, i) => data[i+3] > 200 && ink.every((c,k) => Math.abs(c-data[i+k]) <= 64);
    const [tl,tr,bl,br] = label.quad;
    const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
    const w = Math.max(1,Math.round((distance(tl,tr)+distance(bl,br))/2));
    const h = Math.max(1,Math.round((distance(tl,bl)+distance(tr,br))/2));
    const upright = new Uint8Array(w*h), observed = new Uint8Array(w*h), reflected = new Uint8Array(w*h);
    const source = label.source;
    let left=w, right=-1, top=h, bottom=-1, sourceInk=0, observedInk=0;
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      const u=(x+0.5)/w, v=(y+0.5)/h, at=y*w+x;
      const sx=Math.min(source.width-1,Math.floor(u*source.width)), sy=Math.min(source.height-1,Math.floor(v*source.height));
      if (isInk(source.pixels,(sy*source.width+sx)*4)) {
        upright[at]=1; sourceInk++; left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
      }
      const weights=[(1-u)*(1-v)*(tl[2]??1),u*(1-v)*(tr[2]??1),(1-u)*v*(bl[2]??1),u*v*(br[2]??1)], denominator=weights.reduce((a,b)=>a+b,0);
      const px=Math.round(label.quad.reduce((sum,q,j)=>sum+q[0]*weights[j],0)/denominator);
      const py=Math.round(label.quad.reduce((sum,q,j)=>sum+q[1]*weights[j],0)/denominator);
      if (px>=0 && py>=0 && px<width && py<height && isInk(pixels,(py*width+px)*4)) observed[at]=1;
    }
    // Restrict to glyph area plus its reflected location: no glass rim/world ink.
    const y0=Math.max(0,Math.min(top,h-1-bottom)-4), y1=Math.min(h-1,Math.max(bottom,h-1-top)+4);
    const x0=Math.max(0,left-4), x1=Math.min(w-1,right+4);
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) reflected[y*w+x]=upright[(h-1-y)*w+x];
    const near = (mask,x,y) => {
      // One projected-pixel neighborhood tolerates AA/filtering without matching
      // a globally reflected glyph. No exact color/pixel-golden assertion here.
      for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) if (x+dx>=0 && y+dy>=0 && x+dx<w && y+dy<h && mask[(y+dy)*w+x+dx]) return true;
      return false;
    };
    const score = expected => {
      let a=0,b=0,hitA=0,hitB=0;
      for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
        const i=y*w+x;
        if (expected[i]) { a++; if (near(observed,x,y)) hitA++; }
        if (observed[i]) { b++; if (near(expected,x,y)) hitB++; }
      }
      const recall=a?hitA/a:0, precision=b?hitB/b:0;
      observedInk=b;
      return { f1: recall+precision ? 2*recall*precision/(recall+precision) : 0, precision, recall };
    };
    const up=score(upright), flip=score(reflected), margin=up.f1-flip.f1;
    const pass=sourceInk>=20 && observedInk>=20 && up.f1>=0.60 && margin>=0.08;
    return { name: label.name, pass, grid: { width:w,height:h }, sourceInk, observedInk,
      upright:up, reflected:flip, margin, tolerance: { colorChannel:64, neighborhoodPixels:1, minUprightF1:0.60, minMargin:0.08 },
      signal: pass ? 'upright source-canvas ink confirmed' : flip.f1>up.f1 ? 'vertically reflected source-canvas ink matches better' : 'upright orientation not demonstrated' };
  });
}

// One canonical primitive registry, unchanged from the accepted desktop captures.
const DESCRIPTORS = [
  { name:'panel', kind:'panel', x:400, y:300, w:300, h:140 },
  { name:'pill', kind:'pill', x:1200, y:300, w:300, h:80, label:'Select', inset:32 },
  { name:'bubble', kind:'bubble', x:400, y:600, w:180, label:'Aqua' },
  { name:'ring', kind:'ring', x:1200, y:600, w:240, label:'Play' },
  { name:'plate', kind:'plate', x:800, y:470, w:240, h:110 },
  { name:'empty', kind:'bubble', x:800, y:720, w:100 },
  { name:'back', kind:'pill', x:180, y:880, w:320, h:120, corner:true, label:'Back' },
  { name:'play', kind:'pill', x:1420, y:880, w:320, h:120, corner:true, label:'Play', icon:'play' },
];
const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const option = (key, fallback) => { const i = argv.indexOf(key); if (i < 0) return fallback; if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw Error(`${key} requires a value`); return argv[i + 1]; };
const selection = option('--mode', option('--theme', 'all'));
const xrMode = argv.includes('--xr');
if (xrMode && !['aqua','neutral','aero'].includes(selection)) throw Error('--xr requires --mode aqua, neutral or aero; no flat reference comparison is relabeled VR');
const VIEW = xrMode ? { width:1280,height:800 } : { width:1600,height:1000 };
if (!['all', 'aqua', 'neutral', 'reference', 'aero'].includes(selection)) throw Error('--mode/--theme must be all, aqua, neutral, reference or aero');
// Offline only: reuse installed Pillow to decode saved PNGs, then run the SAME
// pixel classifier as the browser path. No browser/server/dependency installation.
if (argv.includes('--offline-visibility')) {
  const dir = resolve(option('--offline-visibility'));
  const old = JSON.parse(await readFile(join(dir, 'report.json'), 'utf8'));
  const centers = Object.fromEntries(DESCRIPTORS.map(d => [d.name,[d.x,d.y]]));
  const results = [];
  for (const mode of ['aqua', 'neutral']) {
    const state = old.states.find(s => s.state === mode + '-kit-primitives');
    const decoded = execFileSync('python3', ['-c', 'from PIL import Image; import sys,struct; i=Image.open(sys.argv[1]).convert("RGBA"); sys.stdout.buffer.write(struct.pack(">II",*i.size)+i.tobytes())', join(dir, mode + '.png')], { maxBuffer: 32 * 1024 * 1024 });
    const parts = state.facts.parts.map(p => {
      const [x,y] = centers[p.name], [w,h] = p.plateSize;
      return { name: p.name, decorative: p.name === 'empty', round: ['bubble','ring'].includes(p.kind), label: ['pill','bubble','ring','back','play'].includes(p.name), cloud: state.facts.tokens.palette.cloud, ink: state.facts.tokens.palette.ink,
        quad: [[x-w/2,y-h/2],[x+w/2,y-h/2],[x-w/2,y+h/2],[x+w/2,y+h/2]] };
    });
    const rows = visibleContent({ width: decoded.readUInt32BE(0), height: decoded.readUInt32BE(4), pixels: decoded.subarray(8), parts });
    results.push({ mode, geometry: 'Legacy report lacks projected quads: canonical unchanged1600x1000 descriptor projection. Offline detection regression only, not new acceptance; no parts-hidden PNG existed.', rows });
  }
  console.log(JSON.stringify(results, null, 2));
  console.log('Orientation NOT CHECKED offline: legacy captures lack saved actual caller canvases; no expected font raster is invented. Next live capture writes five source-canvas PNGs.');
  const good = results[0].rows.every(r => r.pass), bad = results[1].rows.every(r => !r.pass);
  console.log(`${good && bad ? 'REGRESSION DETECTED' : 'REGRESSION CHECK FAILED'}: saved Aqua ${results[0].rows.filter(r=>r.pass).length}/7 visible; saved bad neutral ${results[1].rows.filter(r=>r.pass).length}/7 visible. No browser launched.`);
  process.exit(good && bad ? 0 : 1);
}
const root = resolve(option('--source-root', process.env.AEROBEAT_ROOT ?? join(here, '../..')));
const assembly = join(root, 'aerobeat-web-assembly');
const aqua = join(root, 'aerobeat-theme-frutiger-aqua');
const contracts = join(root, 'aerobeat-web-contracts');
const reference = join(root, 'aerobeat-web-assembly-menu-layouts/design/menu-layouts/src/kit.js');
const out = resolve(option('--out', process.env.MENU_KIT_OUTPUT ?? join(assembly, '.ui-fidelity/evidence/menu-kit-j1w4')));
const provider = selection === 'aero' ? 'aero' : 'aqua';
const themeRoot = provider === 'aero' ? join(root,'aerobeat-theme-frutiger-aero') : aqua;
const url = new URL(option('--url', process.env.MENU_KIT_URL ?? `https://www.aerobeat-workouts.com/review/theme-demo/${provider}-360/`));
if (!url.pathname.endsWith('/')) throw Error('--url must name the existing aqua-360/ directory');
const base = url.pathname;
const PIN = 'fa016e5964c3b2751db6d864144b80d37be7b0ae';
const report = { schema: 'menu-kit-boundary/v1', generated_at: new Date().toISOString(), evidence_level: 'local-built',
  scope: 'Source-module candidate on real review createMenu/runtime; NOT installed Integration screen acceptance',
  source_root: root, url: url.href, reference: { commit: '810b438a658032a76ecb5c4f4aae176bb31f3aec', blob: PIN },
  viewport: { width: 1600, height: 1000, deviceScaleFactor: 1 }, checks: [], states: [], residual_deltas: [],
  unrun: ['Integration screen journeys', 'Aero appearance', 'IWER1280x800', 'XR/hand controllers', 'performance', 'physical touch/webcam'] };
const check = (pass, label, actual) => { report.checks.push({ label, pass: Boolean(pass), actual }); console.log(`${pass ? 'OK  ' : 'FAIL'} ${label}${actual === undefined ? '' : ': ' + JSON.stringify(actual)}`); };
report.mode = selection; report.xr = xrMode;
report.viewport = { ...VIEW, deviceScaleFactor:1 };
if (selection==='aero') report.unrun=report.unrun.filter(s=>s!=='Aero appearance');
if (xrMode) { report.unrun=report.unrun.filter(s=>!['IWER1280x800','XR/hand controllers'].includes(s)); report.unrun.push('Physical headset/hands; XR full native journey cross-product; Quest performance'); }
if (selection==='aero') report.unrun.push('Aqua/reference/neutral (not selected)');
if (selection === 'neutral') report.unrun.push('Aqua/reference (not selected in this run)');
if (selection === 'reference' || selection === 'aqua') report.unrun.push('Neutral (not selected in this run)');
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
await modules(join(themeRoot, 'src'), base + 'theme/src/');
// webcam.js imports three actual assembly siblings. Keep all other vendor/engine/assets on HTTPS.
for (const name of ['production-cv-service.js', 'production-cv-profile.js', 'phone-cv-marker-window.js']) {
  const file = join(assembly, 'src', name); routes.set(base + 'lib/' + name, { file, body: await readFile(file, 'utf8') });
}
const refBytes = await readFile(reference);
const refBlob = createHash('sha1').update(`blob ${refBytes.length}\0`).update(refBytes).digest('hex');
if (refBlob !== PIN) throw Error(`Reference worktree is not approved810b438: blob ${refBlob}, expected ${PIN}`);
const refPath = base + '__menu-kit-reference.js';
routes.set(refPath, { file: reference, body: refBytes.toString().replaceAll('@aerobeat/theme-aqua/', new URL('theme/src/', url).href) });
for (const path of ['lib/menu/index.js', 'lib/menu/kit/index.js', 'lib/contracts/menu-theme-contracts.js', 'theme/src/index.js', provider === 'aero' ? 'theme/src/kit-parts.js' : 'theme/src/parts.js']) {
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
let iwerCode, iwerFile;
if (xrMode) {
  const specified=option('--iwer',process.env.IWER);
  for (const path of specified ? [specified] : [join(themeRoot,'node_modules/iwer/build/iwer.min.js'),join(aqua,'node_modules/iwer/build/iwer.min.js')]) {
    try { iwerCode=await readFile(path,'utf8'); iwerFile=path; break; } catch(error) { if (specified) throw error; }
  }
  if (!iwerCode) throw Error('IWER unavailable: --iwer /actual/installed/iwer/build/iwer.min.js required; no emulator is installed automatically');
  report.iwer={ file:iwerFile,sha256:sha(iwerCode), device:'metaQuest3', mirror:'actual XR eye viewport(s),1280x800 screenshot' };
}
if (argv.includes('--preflight')) {
  console.log(`PREFLIGHT OK: ${routes.size} candidate routes, approved reference blob ${refBlob}; Playwright loaded. NO browser launched.`);
  console.log(`Review import map: ./lib/menu/index.js, ./lib/contracts/menu-theme-contracts.js, ./theme/src/index.js; assets/engine remain at ${url.origin}`);
  console.log(`Provider: ${provider}; existing review URL: ${url.href}; viewport ${VIEW.width}x${VIEW.height}.`);
  if (xrMode) console.log(`IWER source loaded: ${iwerFile}. Actual session/eye projection/controller journey UNRUN in preflight.`);
  process.exit(0);
}
await mkdir(out, { recursive: true });
const cpuArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await pw.chromium.launch({ headless: !argv.includes('--headed'), args: process.env.MENU_KIT_GPU_ARGS ? JSON.parse(process.env.MENU_KIT_GPU_ARGS) : cpuArgs });
let lastPage;

async function boot(mode) {
  const context = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block' });
  if (xrMode) await context.addInitScript({ content:iwerCode+`;(() => { const d=new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({forceInstall:true}); window.__xrDevice=d; })();` });
  const p = await context.newPage(); lastPage = p;
  const errors = [], warnings = [], used = new Map(), routeErrors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => {
    if (m.type() === 'error') errors.push(m.text());
    if (m.type() === 'warning') warnings.push({ text: m.text(), location: m.location(), renderer: /shader|renderer|webgl|linkprogram|compile|varying|precision/i.test(m.text()) });
  });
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
  if (xrMode) {
    await p.waitForFunction(()=>window.__menu.xr.available,null,{timeout:15000});
    await p.locator('button.aerobeat-vr-button').click();
    await p.waitForFunction(()=>window.__menu.xr.active&&window.__menu.app.xr.views.list.some(v=>v.viewport.z>0),null,{timeout:20000});
    await p.evaluate(()=>{ const p=-6*Math.PI/360; window.__xrDevice.quaternion.set(Math.sin(p),0,0,Math.cos(p)); });
    await p.waitForTimeout(600);
    check(await p.evaluate(()=>window.__menu.xr.active),'real IWER session entered (not a CSS resize)');
  }
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
  await p.evaluate(async ({ mode, refPath, descriptors }) => {
    await document.fonts.ready;
    const menu = window.__menu, pc = menu.context.pc;
    const xrView = () => menu.app.xr.views.list.filter(v=>v.viewport.z>0&&v.viewport.w>0).sort((a,b)=>b.viewport.z-a.viewport.z)[0];
    const projectWorld = point => {
      if (!menu.xr.active) return menu.context.camera.camera.worldToScreen(point);
      // Use the actual rendered XR eye's world-offset view/projection and actual
      // framebuffer viewport. Design-space hands rectangles are NOT mirror pixels.
      const view=xrView(), matrix=view?.projViewOffMat?.data, vp=view?.viewport;
      if (!matrix||!vp) throw Error('XR mirror projection unavailable: no actual rendered eye matrix/viewport; no flat-camera fallback');
      const rect=menu.app.graphicsDevice.canvas.getBoundingClientRect(), canvas=menu.app.graphicsDevice.canvas;
      const x=point.x,y=point.y,z=point.z,m=matrix, cw=m[3]*x+m[7]*y+m[11]*z+m[15];
      if (!(cw>0)) throw Error('Kit content is behind actual XR eye');
      const nx=(m[0]*x+m[4]*y+m[8]*z+m[12])/cw, ny=(m[1]*x+m[5]*y+m[9]*z+m[13])/cw;
      return new pc.Vec3(rect.left+(vp.x+(nx+1)*vp.z/2)*rect.width/canvas.width,rect.top+(canvas.height-vp.y-(ny+1)*vp.w/2)*rect.height/canvas.height,cw);
    };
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

    const calls = [];
    const parts = descriptors.map(d => kit.add({ ...d, onSelect: d.name === 'empty' ? undefined : () => calls.push('old:' + d.name) }));
    // Native geometry/content observation, not expected values assigned to an observation store.
    const facts = () => ({
      tokens: kit.tokens ?? { palette: mod.C, typeface: mod.FONT, soft: mod.SOFT, hairline: 'rgba(11,69,102,0.55)', lockedOverlay: 'rgba(0,20,35,0.28)' },
      fonts: [...document.fonts].map(f => ({ family: f.family, status: f.status })),
      fontCheck: document.fonts.check('20px ' + (kit.tokens?.typeface ?? mod.FONT)),
      themeId: menu.theme.id, supplierTokens: menu.theme.parts?.tokens,
      xr: menu.xr.active ? { active:true, space:menu.xr.space, eye:xrView().eye, viewport:[xrView().viewport.x,xrView().viewport.y,xrView().viewport.z,xrView().viewport.w],
        projection:'actual rendered eye projViewOffMat; GL viewport mapped through actual canvas rect; quad third coordinate is clipW for perspective-correct normalized sampling',
        matrix:[...xrView().projViewOffMat.data],
        mirrorRect:(()=>{const v=xrView().viewport,c=menu.app.graphicsDevice.canvas,r=c.getBoundingClientRect();return{left:r.left+v.x*r.width/c.width,right:r.left+(v.x+v.z)*r.width/c.width,top:r.top+(c.height-v.y-v.w)*r.height/c.height,bottom:r.top+(c.height-v.y)*r.height/c.height};})(),
        nativeBounds:parts.filter(it=>it.target).map(it=>{
          const target=menu.hands.targets.find(t=>t.name===it.id), aabb=new pc.BoundingBox(); let first=true;
          for (const r of target.entity.findComponents('render')) if (r.enabled&&r.entity.enabled) for (const mi of r.meshInstances) { if(first){aabb.copy(mi.aabb);first=false;}else aabb.add(mi.aabb); }
          const lo=aabb.getMin(),hi=aabb.getMax(),points=Array.from({length:8},(_,i)=>projectWorld(new pc.Vec3(i&1?hi.x:lo.x,i&2?hi.y:lo.y,i&4?hi.z:lo.z)));
          return { name:it.key, id:it.id, projectedNativeVisualAABB:{left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))},
            nativeDesignRect:menu.hands.targetsOnScreen()[it.id], inset:target.inset??0 };
        }), limits:'Native hit rectangles/insets remain runtime design-space values, NOT mirror pixels. Projected native visual AABB uses real eye; no exact mirror-inset claim. One rendered eye checked; no physical headset claim.' } : null,
      parts: parts.map(it => ({ name: it.key, id: it.id, kind: it.kind, plateSize: it.plateSize, canvasSize: it.canvasSize,
        position: [it.root.getPosition().x, it.root.getPosition().y, it.root.getPosition().z],
        projectedCenter: (() => { const s=projectWorld(it.root.getPosition()); return [s.x,s.y]; })(),
        contentRegion: (() => {
          // Find the actual texture-bearing entity; neutral deliberately has a
          // different entity name. Never infer its screen region from a descriptor.
          const render = it.inner.findComponents('render').find(r => r.meshInstances.some(mi => mi.material.getParameter('uTex')?.data === it.tex));
          if (!render) return null;
          const matrix = render.entity.getWorldTransform(), camera = menu.context.camera.camera;
          const quad = [[-0.5,0.5],[0.5,0.5],[-0.5,-0.5],[0.5,-0.5]].map(([x,y]) => {
            const s = projectWorld(matrix.transformPoint(new pc.Vec3(x,y,0))); return [s.x,s.y,menu.xr.active?s.z:1];
          });
          const palette = kit.tokens?.palette ?? mod.C;
          return { name: it.key, quad, decorative: it.kind === 'bubble' && !it.label && !it.icon && !it.draw,
            round: ['bubble','ring'].includes(it.kind), label: Boolean(it.label || it.icon), cloud: palette.cloud, ink: palette.ink };
        })(),
        plateScale: (() => { const v = it.inner.findByName('plate')?.getLocalScale(); return v && [v.x, v.y, v.z]; })(),
        contentSample: (() => { const c = it.canvas, g = c.getContext('2d'); return [...g.getImageData(Math.floor(c.width / 2), Math.floor(c.height * 0.12), 1, 1).data]; })(),
        geometry: it.inner.findComponents('render').map(r => ({ name: r.entity.name, scale: (() => { const s = r.entity.getLocalScale(); return [s.x, s.y, s.z]; })(),
          shaders: r.meshInstances.flatMap(mi => [...mi.material.variants.values()].map(s => ({ name: s.name, ready: s.ready, failed: s.failed,
            programLog: s.impl?.glProgram ? menu.app.graphicsDevice.gl.getProgramInfoLog(s.impl.glProgram) : null,
            vertex: s.failed ? s.definition.vshader : undefined, fragment: s.failed ? s.definition.fshader : undefined }))),
          bounds: r.meshInstances.map(mi => { const a = mi.mesh.aabb; return { center: [a.center.x, a.center.y, a.center.z], halfExtents: [a.halfExtents.x, a.halfExtents.y, a.halfExtents.z] }; }) })),
        enabled: it.root.enabled, shown: it.show, alive: it.alive })),
      textBounds: kit.textBounds(), overflow: kit.diagnostics?.overflow ?? window.__mlOverflow ?? [],
      targets: menu.hands.targets.map(t => ({ name: t.name, disabled: !!t.disabled, inset: t.inset ?? 0 })),
      updates: updateCount(), destroyListeners: lifecycle.destroyListeners, pendingTimers: lifecycle.pending.size,
    });
    window.__kitQA = { menu, pc, mod, kit, parts, calls, lifecycle, baseline, updateCount, facts };
  }, { mode, refPath, descriptors:DESCRIPTORS });
  await p.mouse.move(20, 20);
  await p.waitForFunction(() => window.__kitQA.parts.every(it => it.show === 1 && it.root.enabled), null, { timeout: 20000 });
  await p.waitForTimeout(350);
  return { p, context, errors, warnings, used, routeErrors, mode };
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
  // A healthy water/sky is not proof of kit content. Capture a same-load
  // parts-hidden frame to reject coincidentally matching world colors as well.
  const backgroundPath = join(out, `${mode}-without-parts.png`);
  let backgroundBytes;
  try {
    await p.evaluate(() => { const q = window.__kitQA; q.hideForCapture = () => { for (const it of q.parts) it.root.enabled = false; }; q.menu.app.on('update', q.hideForCapture); q.hideForCapture(); });
    await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    backgroundBytes = await p.screenshot({ path: backgroundPath });
  } finally {
    await p.evaluate(() => { const q = window.__kitQA; q.menu.app.off('update', q.hideForCapture); delete q.hideForCapture; for (const it of q.parts) it.root.enabled = it.show > 0.001 && !it.hidden; });
  }
  const decoded = await p.evaluateHandle(async ([actual, background]) => {
    const decode = async b64 => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = new OffscreenCanvas(i.width,i.height), g = c.getContext('2d'); g.drawImage(i,0,0); return { width: i.width, height: i.height, pixels: g.getImageData(0,0,i.width,i.height).data }; };
    const a = await decode(actual), b = await decode(background);
    if (a.width !== b.width || a.height !== b.height) throw Error('Parts-hidden screenshot dimensions changed');
    return { ...a, background: b.pixels };
  }, [bytes.toString('base64'), backgroundBytes.toString('base64')]);
  const regions = facts.parts.map(part => part.contentRegion);
  const input = await p.evaluateHandle(({ decoded, parts }) => ({ ...decoded, parts }), { decoded, parts: regions });
  const visibility = regions.every(Boolean) ? await p.evaluate(visibleContent, input) : [];
  // Keep source ImageData and captured PNG pixels inside page handles. The report
  // carries scores only; five small caller-canvas PNGs make failures inspectable.
  const orientationInput = await p.evaluateHandle(({ decoded, regions }) => ({
    ...decoded,
    labels: regions.filter(r => r?.label).map(region => {
      const it = window.__kitQA.parts.find(part => part.key === region.name), c = it.canvas;
      return { ...region, source: { width:c.width, height:c.height, pixels:c.getContext('2d').getImageData(0,0,c.width,c.height).data } };
    }),
  }), { decoded, regions });
  const orientation = await p.evaluate(labelOrientation, orientationInput);
  await orientationInput.dispose(); await input.dispose(); await decoded.dispose();
  const sourcePNGs = await p.evaluate(() => window.__kitQA.parts.filter(it => it.label || it.icon).map(it => ({ name:it.key, png:it.canvas.toDataURL('image/png').split(',')[1] })));
  const sourceArtifacts = [];
  for (const source of sourcePNGs) {
    const path = join(out, `${mode}-source-${source.name}.png`);
    await writeFile(path, Buffer.from(source.png,'base64')); sourceArtifacts.push({ name:source.name, path });
  }
  check(orientation.length === 5 && orientation.every(row => row.pass), `${mode}: five labels upright versus actual caller canvas`, orientation);
  check(regions.every(Boolean) && visibility.length === 7 && visibility.every(row => row.pass), `${mode}: seven content-bearing parts visibly rendered in PNG`, visibility.length ? visibility : { missingProjectedRegions: facts.parts.filter(p => !p.contentRegion).map(p => p.name) });
  const entry = { state: `${mode}-kit-primitives${xrMode?'-IWER1280x800':''}`, tier: mode === 'neutral' ? 'freeform' : 'structural', screenshot, background_screenshot: backgroundPath,
    facts, blank_guard: guard, visible_content: visibility, visible_content_pass: visibility.length === 7 && visibility.every(row => row.pass),
    label_orientation: orientation, label_orientation_pass: orientation.length === 5 && orientation.every(row => row.pass), source_canvas_artifacts: sourceArtifacts,
    errors: run.errors, warnings: run.warnings, renderer_warnings: run.warnings.filter(w => w.renderer), route_errors: run.routeErrors, routes_used: [...run.used.keys()] };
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
async function xrBehavior(run) {
  const p=run.p, tag=`${run.mode} IWER`;
  const trigger=value=>p.evaluate(value=>window.__xrDevice.controllers.right.updateButtonValue('trigger',value),value);
  const aim=index=>p.evaluate(index=>{
    const q=window.__kitQA, dev=window.__xrDevice,c=dev.controllers.right,R=q.menu.context.camera.parent.getPosition(),head=dev.position;
    c.position.set(head.x+0.18,head.y-0.35,head.z-0.25);
    const t=q.parts[index].root.getPosition(),x=t.x-R.x-c.position.x,y=t.y-R.y-c.position.y,z=t.z-R.z-c.position.z,L=Math.hypot(x,y,z);
    let quat=[y/L,-x/L,0,1-z/L],n=Math.hypot(...quat); quat=quat.map(v=>v/n); c.quaternion.set(...quat);
  },index);
  await p.evaluate(()=>{const q=window.__kitQA;q.parts[1].set({onSelect:()=>q.calls.push('xr-current')});});
  await aim(1);
  await p.waitForFunction(()=>{const q=window.__kitQA;return q.menu.hands.targets.find(t=>t.name===q.parts[1].id)?.hovered;},null,{timeout:15000});
  check(await p.evaluate(()=>window.__kitQA.calls.length===0),`${tag}: genuine controller ray hovers without selecting`);
  await trigger(1);
  await p.waitForFunction(()=>window.__kitQA.calls.includes('xr-current'),null,{timeout:15000});
  await p.waitForTimeout(400);
  check(await p.evaluate(()=>window.__kitQA.calls.filter(x=>x==='xr-current').length===1),`${tag}: genuine trigger-hold selects current callback exactly once`);
  await trigger(0); await p.waitForTimeout(150);
  const cleanup=await p.evaluate(()=>{const q=window.__kitQA;q.kit.dispose();return{targets:q.menu.hands.targets.length===q.baseline.targets,updates:q.updateCount()===q.baseline.updates,destroy:q.lifecycle.destroyListeners===q.baseline.destroyListeners,timers:q.lifecycle.pending.size};});
  check(cleanup.targets&&cleanup.updates&&cleanup.destroy&&cleanup.timers===0,`${tag}: disposal restores actual native baseline`,cleanup);
  await p.evaluate(()=>{const q=window.__kitQA;q.kit=q.mod.createKit(q.menu,q.pc);q.parts=[q.kit.add({name:'repeat-xr',kind:'pill',x:800,y:500,w:300,h:80,label:'Again',onSelect:()=>q.calls.push('xr-repeat')})];});
  await p.waitForFunction(()=>window.__kitQA.parts[0].show===1,null,{timeout:10000});
  await aim(0); await trigger(1);
  await p.waitForFunction(()=>window.__kitQA.calls.includes('xr-repeat'),null,{timeout:15000});
  await trigger(0);
  check(await p.evaluate(()=>window.__kitQA.calls.filter(x=>x==='xr-repeat').length===1),`${tag}: repeat kit receives genuine XR selection`);
  await p.evaluate(()=>{const q=window.__kitQA;q.kit.dispose();q.menu.xr.end();});
  await p.waitForFunction(()=>!window.__kitQA.menu.xr.active,null,{timeout:10000});
  check(await p.evaluate(()=>{const q=window.__kitQA;return q.menu.hands.targets.length===q.baseline.targets&&q.updateCount()===q.baseline.updates&&q.lifecycle.pending.size===0;}),`${tag}: repeat disposal and actual session exit restore baseline`);
  await p.evaluate(()=>window.__kitQA.menu.destroy());
  check(await p.evaluate(()=>window.__kitQA.menu.hands.targets.length===0),`${tag}: actual menu destruction clears native targets`);
}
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
  let ref;
  if (xrMode) {
    const firstCheck=report.checks.length, run=await boot(selection), state=await capture(run);
    state.residual_deltas=[{class:'intentional-view-delta',description:'Actual IWER Quest3 eye projection at1280x800; not desktop/Aqua pixel parity. Seven content regions and five source-canvas ink orientations use actual XR eye plus homogeneous quad coordinates.'}];
    const native=state.facts.xr;
    check(native?.active===true && native.nativeBounds.length===7,'IWER: actual eye projection and seven native registered bounds',native);
    check(native?.nativeBounds.every(r=>r.nativeDesignRect&&Object.values(r.projectedNativeVisualAABB).every(Number.isFinite)),'IWER: finite actual-eye native visual bounds; native design hit rectangles reported separately');
    const regions=state.facts.parts.map(p=>p.contentRegion).filter(p=>p&&!p.decorative);
    const rect=native?.mirrorRect;
    check(regions.length===7&&rect&&regions.every(r=>r.quad.every(p=>p[0]>=Math.max(0,rect.left)&&p[1]>=Math.max(0,rect.top)&&p[0]<Math.min(VIEW.width,rect.right)&&p[1]<Math.min(VIEW.height,rect.bottom))),'IWER: all seven content quads inside actual rendered eye viewport in1280x800 mirror',regions);
    if (selection==='aero') {
      const expected=state.facts.supplierTokens;
      state.tokens=Object.entries(expected.palette).map(([property,value])=>({part:'Aero own palette',property,expected:value,actual:state.facts.tokens.palette[property],pass:value===state.facts.tokens.palette[property]}));
      for (const key of ['typeface','soft','hairline','lockedOverlay']) state.tokens.push({part:'Aero own tokens',property:key,expected:expected[key],actual:state.facts.tokens[key],pass:expected[key]===state.facts.tokens[key]});
      check(state.facts.themeId==='frutiger-aero'&&run.used.has(base+'theme/src/kit-parts.js')&&state.tokens.every(r=>r.pass),'IWER Aero: own actual descriptor/supplier and own tokens');
    }
    try { await xrBehavior(run); } catch(error) { check(false,'IWER: genuine native selection/disposal journey completed',error.message); state.behavior_error=error.stack; }
    check(!run.errors.length&&!run.routeErrors.length,'IWER: no page/module errors',run.errors);
    state.verdict=report.checks.slice(firstCheck).every(r=>r.pass)?'PASS':'FAIL';
    await run.context.close();
  }
  if (!xrMode && !['neutral','aero'].includes(selection)) {
  const refRun = await boot('reference'); ref = await capture(refRun);
  check(refRun.errors.length === 0 && refRun.routeErrors.length === 0, 'reference: no console/module errors', refRun.errors);
  check(refRun.used.has(refPath), 'reference: approved renderer route actually used');
  ref.verdict = refRun.errors.length ? 'INVALID' : ref.visible_content_pass && ref.label_orientation_pass ? 'PASS' : 'FAIL';
  await refRun.context.close();
  }
  if (!xrMode && ['all', 'aqua'].includes(selection)) {
  const realRun = await boot('aqua'), real = await capture(realRun);
  for (const name of ['lib/menu/runtime.js', 'lib/menu/kit/index.js', 'lib/menu/kit/neutral.js', 'lib/contracts/menu-theme-contracts.js', 'theme/src/index.js', provider === 'aero' ? 'theme/src/kit-parts.js' : 'theme/src/parts.js']) check(realRun.used.has(base + name), `aqua: candidate route used ${name}`);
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
  real.verdict = realRun.errors.length ? 'INVALID' : real.visible_content_pass && real.label_orientation_pass && real.tokens.every(t => t.pass) ? 'PASS' : 'FAIL';
  await realRun.context.close();
  }
  if (!xrMode && selection === 'aero') {
    const firstCheck=report.checks.length, run=await boot('aero'), state=await capture(run), rows=[];
    const add=(part,property,expected,actual,tolerance=0) => rows.push({ part,property,expected,actual,tolerance,pass: typeof expected==='number' ? Math.abs(expected-actual)<=tolerance : JSON.stringify(expected)===JSON.stringify(actual) });
    for (const [key,value] of Object.entries(state.facts.supplierTokens.palette)) add('Aero own palette',key,value,state.facts.tokens.palette[key]);
    for (const key of ['typeface','soft','hairline','lockedOverlay']) add('Aero own tokens',key,state.facts.supplierTokens[key],state.facts.tokens[key]);
    // Approved round5 plate/layout contract; Aero's frost/soap shell is NOT an
    // Aqua sphere-mesh/pixel reference. Keep identical canonical descriptors.
    for (const d of DESCRIPTORS) {
      const actual=state.facts.parts.find(p=>p.name===d.name), pw=d.kind==='bubble'?d.w*0.86:d.kind==='ring'?d.w*0.7:d.w;
      const ph=['bubble','ring'].includes(d.kind)?pw:d.h??d.w;
      add(d.name,'plateWidth',pw,actual.plateSize[0],1); add(d.name,'plateHeight',ph,actual.plateSize[1],1);
      add(d.name,'kind',d.kind,actual.kind);
      add(d.name,'designCenterX',d.x,actual.projectedCenter[0],1); add(d.name,'designCenterY',d.y,actual.projectedCenter[1],1);
    }
    state.tokens=rows; state.structural_reference={ commit:report.reference.commit, blob:PIN, scope:'canonical design centers, five kinds, round content ratios and h120 corners; ±1px' };
    state.residual_deltas=[{ class:'intentional-theme-delta', description:'Aero supplier uses its own Selawik/typeface, own palette, frost/soap materials and shader-built shells. No Aqua color, sphere-mesh or appearance pixel golden is applied.' }];
    if (!state.facts.fontCheck) state.residual_deltas.push({class:'capture-issue',description:'Aero Selawik font unavailable; actual source-canvas fallback is compared for orientation only. See font facts; no Selawik glyph appearance PASS inferred.'});
    const geometry=rows.filter(r=>typeof r.expected==='number');
    state.structural_metric={ compared:rows.length, mismatches:rows.filter(r=>!r.pass).length, max_geometry_delta_px:Math.max(0,...geometry.map(r=>Math.abs(r.actual-r.expected))), pixel_appearance_comparison:false };
    const diffPath=join(out,'aero-structural-diff.json');
    await writeFile(diffPath,JSON.stringify({ reference:state.structural_reference, actual:state.screenshot, metric:state.structural_metric, deltas:rows.map(r=>({...r,delta:typeof r.expected==='number'?r.actual-r.expected:null})), intentional_deltas:state.residual_deltas },null,2)+'\n');
    state.artifacts={ reference:state.structural_reference, real:state.screenshot, diff:diffPath, metric:state.structural_metric };
    check(state.facts.themeId==='frutiger-aero','aero: actual own theme descriptor',state.facts.themeId);
    for (const path of ['lib/menu/runtime.js','lib/menu/kit/index.js','theme/src/index.js','theme/src/kit-parts.js']) check(run.used.has(base+path),`aero: own candidate route used ${path}`);
    check(rows.every(r=>r.pass),'aero: own-token and round5 structural contract',rows.filter(r=>!r.pass));
    try { await behavior(run); } catch(error) { check(false,'aero: native journey completed',error.message); state.behavior_error=error.stack; }
    check(!run.errors.length&&!run.routeErrors.length,'aero: no console/module errors',run.errors);
    state.verdict=run.errors.length?'INVALID':report.checks.slice(firstCheck).every(r=>r.pass)?'PASS':'FAIL';
    await run.context.close();
  }
  if (!xrMode && ['all', 'neutral'].includes(selection)) {
  const neutralRun = await boot('neutral'), neutral = await capture(neutralRun);
  try { await behavior(neutralRun); }
  catch (error) { check(false, 'neutral: native behavior journey completed', error.message); neutral.behavior_error = error.stack; }
  check(neutralRun.errors.length === 0 && neutralRun.routeErrors.length === 0, 'neutral: no console/module errors', neutralRun.errors);
  neutral.verdict = neutralRun.errors.length ? 'INVALID' : neutral.visible_content_pass && neutral.label_orientation_pass ? 'PASS' : 'FAIL';
  // Source-module boundary only, not the canonical installed journey.
  await neutralRun.context.close();
  }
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
