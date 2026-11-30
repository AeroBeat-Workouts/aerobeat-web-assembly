// @ts-check
// End-to-end test of the real "VR Visual Test" review-page journey (Bead aerobeat-web-assembly-m5ix.3).
// Binding rules: .plans/2026-11-30-aerobeat-verification-standard.md.
//
// What a human does, driven only through the page UI on the BUILT page (design/vr-visual-test):
//   1. open the page;
//   2. Music: search BeatSaver (real network, no mocks), pick a result, Download, wait for the
//      import and the song selected in the library, choose an Easy difficulty;
//   3. choose Flow, click Test, click Enter VR (emulated Meta Quest 3 via IWER);
//   4. swing the emulated controller through real upcoming notes of the imported song until one
//      scores a hit; check the score and the haptic pulse;
//   5. Exit VR, check the flat view is restored;
//   6. screenshots at stable states, compared with goldens (5% of pixels may differ).
// Element state is read only for assertions and for aiming the swing; every action goes through the UI.
//
// Usage:
//   node scripts/e2e-vr-visual-test.mjs                       the published page (primary target)
//   node scripts/e2e-vr-visual-test.mjs <url>                 any other deployment (or AEROBEAT_E2E_URL=<url>)
//   node scripts/e2e-vr-visual-test.mjs --local               local static server for design/, fixed public CSP (BeatSaver allowed)
//   node scripts/e2e-vr-visual-test.mjs --csp=current         local server with the pre-fix public CSP (reproduces "Failed to fetch")
// Other options: --query="Bad Hatter" --map=1dcf4 --update-candidates (rewrite candidate goldens) --headed
// Output: PASS/FAIL per step, a final ORACLE line, exit 1 on failure. Diffs + metrics: .tmp/vr-e2e/<run>/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const flag = (name) => { const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? undefined : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true; };
const PUBLIC_URL = 'https://www.aerobeat-workouts.com/review/vr-visual-test/index.html';
const cspMode = flag('csp') === 'current' ? 'current' : 'fixed';
const local = flag('local') === true || flag('csp') !== undefined;
const urlArg = local ? '' : args.find((a) => !a.startsWith('--')) ?? process.env.AEROBEAT_E2E_URL ?? PUBLIC_URL;
const query = String(flag('query') ?? 'Bad Hatter');
const mapId = String(flag('map') ?? '1dcf4').toLowerCase();
const updateCandidates = flag('update-candidates') === true;
const viewport = { width: 1280, height: 720 };
const goldensDir = path.join(repo, 'design/vr-visual-test-goldens');
const BUILD = 'c96323a'; // HEAD commit that produced design/vr-visual-test (see design/REVIEW.md)

// The public /review/ header before the BeatSaver fix (2026-11-30, reproduces "Failed to fetch"), and the
// header deployed after the fix (read from the live site 2026-11-30 15:29): BeatSaver API, CDNs and previews allowed.
const CURRENT_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob: data: https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
const FIXED_CSP = "default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://eu.cdn.beatsaver.com https://na.cdn.beatsaver.com; font-src 'self'; connect-src 'self' blob: data: https://api.beatsaver.com https://r2cdn.beatsaver.com https://cfcdn.beatsaver.com https://api.aerobeat-workouts.com https://cdn.jsdelivr.net https://storage.googleapis.com; media-src 'self' blob: https://cfcdn.beatsaver.com https://r2cdn.beatsaver.com; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";

// ---------- reporting ----------
const results = [];
const step = (name, pass, detail = '') => { results.push({ name, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); return pass; };
class StepFailure extends Error {}
const must = (name, pass, detail = '') => { if (!step(name, pass, detail)) throw new StepFailure(name); };

// ---------- local static server: design/ under /review/ with a CSP header ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.ply': 'application/octet-stream', '.task': 'application/octet-stream', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
async function startServer(csp) {
  const root = path.join(repo, 'design');
  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://local');
    const file = path.normalize(path.join(root, decodeURIComponent(pathname.replace(/^\/review\//u, ''))));
    if (!pathname.startsWith('/review/') || !file.startsWith(root + path.sep)) { res.writeHead(404); res.end(); return; }
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': csp, 'cache-control': 'no-cache' }); res.end(body); }
    catch { res.writeHead(404, { 'content-security-policy': csp }); res.end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const address = /** @type {import('node:net').AddressInfo} */ (server.address());
  return { server, url: `http://127.0.0.1:${address.port}/review/vr-visual-test/index.html` };
}

// ---------- golden comparison (decoded in the browser; no extra npm deps) ----------
// strict: full-resolution pixel compare, masked rectangles excluded.
// loose:  both images box-averaged to 1/8 resolution first, so moving notes/sabers and the
//         song position blur out while layout, environment, track and HUD placement still count.
// A pixel differs when any channel differs by > 25 (0..255). Fail when > 5% of compared pixels differ.
const DIFF_THRESHOLD = 25, MAX_DIFF_RATIO = 0.05;
const STATES = {
  'menu-search-results': { compare: 'strict', masks: [{ x: 270, y: 0, w: 70, h: 45, why: 'fps counter' }], what: 'Menu open, Music section scrolled to the BeatSaver results for the query (UI only; results come from the live BeatSaver API, so a changed catalogue shows up as a diff)' },
  'test-running-flat': { compare: 'loose', masks: [{ x: 270, y: 0, w: 70, h: 45, why: 'fps counter' }], what: 'Visual Test running, menu closed, flat view: environment, track, HUD and the Enter VR button; notes move, so compared loosely' },
  'vr-entered': { compare: 'loose', masks: [{ x: 430, y: 520, w: 460, h: 200, why: 'near track lane: notes pass close to the headset at song-dependent times' }], what: 'Just after Enter VR: headset view of the environment and track at standing height (emulated Quest 3 left eye)' },
  'vr-sabers': { compare: 'loose', masks: [{ x: 430, y: 520, w: 460, h: 200, why: 'near track lane: notes pass close to the headset at song-dependent times' }], what: 'Both controllers held in front of the shoulders: both sabers visible in the headset view' },
  'vr-after-hit': { compare: 'loose', masks: [{ x: 430, y: 520, w: 460, h: 200, why: 'near track lane: notes pass close to the headset at song-dependent times' }], what: 'Right after the first scored controller hit, both sabers held in front again (score registered; the sliced note has passed)' },
  'flat-after-exit': { compare: 'loose', masks: [{ x: 270, y: 0, w: 70, h: 45, why: 'fps counter' }], what: 'After Exit VR: flat camera and canvas restored, Enter VR button back' }
};

async function compareImages(browser, actualPng, goldenPng, spec) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ({ a, g, mode, masks, threshold }) => {
      const load = async (b64) => createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
      const [ia, ig] = await Promise.all([load(a), load(g)]);
      if (ia.width !== ig.width || ia.height !== ig.height) return { ratio: 1, differing: -1, compared: 0, note: `size ${ia.width}x${ia.height} vs golden ${ig.width}x${ig.height}`, diffPng: null };
      const f = mode === 'loose' ? 8 : 1, w = Math.ceil(ia.width / f), h = Math.ceil(ia.height / f);
      const pixels = (img) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      const pa = pixels(ia), pg = pixels(ig);
      const masked = (px, py) => masks.some((m) => px * f + f > m.x && px * f < m.x + m.w && py * f + f > m.y && py * f < m.y + m.h);
      const out = new OffscreenCanvas(w, h), ox = out.getContext('2d'), od = ox.createImageData(w, h);
      let differing = 0, compared = 0;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const i = (py * w + px) * 4, grey = (pa[i] + pa[i + 1] + pa[i + 2]) / 6;
        if (masked(px, py)) { od.data.set([40, 40, 160, 255], i); continue; }
        compared++;
        const d = Math.max(Math.abs(pa[i] - pg[i]), Math.abs(pa[i + 1] - pg[i + 1]), Math.abs(pa[i + 2] - pg[i + 2]));
        if (d > threshold) { differing++; od.data.set([255, 0, 0, 255], i); } else od.data.set([grey, grey, grey, 255], i);
      }
      ox.putImageData(od, 0, 0);
      const blob = await out.convertToBlob({ type: 'image/png' });
      const bytes = new Uint8Array(await blob.arrayBuffer()); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return { ratio: compared ? differing / compared : 1, differing, compared, note: `${mode} ${w}x${h}`, diffPng: btoa(bin) };
    }, { a: actualPng.toString('base64'), g: goldenPng.toString('base64'), mode: spec.compare, masks: spec.masks, threshold: DIFF_THRESHOLD });
  } finally { await page.close(); }
}

// ---------- main ----------
const runLabel = urlArg ? 'public' : `local-${cspMode}`;
const outDir = path.join(repo, '.tmp/vr-e2e', runLabel);
mkdirSync(outDir, { recursive: true });
mkdirSync(path.join(goldensDir, 'candidates'), { recursive: true });
const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
if (!existsSync(iwerPath)) { console.log(`FAIL setup :: IWER emulator not found at ${iwerPath} (set AEROBEAT_IWER)`); process.exit(1); }
const iwer = readFileSync(iwerPath, 'utf8');

let server = null;
let url = urlArg;
if (!url) { const started = await startServer(cspMode === 'current' ? CURRENT_CSP : FIXED_CSP); server = started.server; url = started.url; }
console.log(`target ${url}${server ? ` (local static server, CSP: ${cspMode === 'current' ? 'pre-fix public header (no BeatSaver)' : 'fixed public header (BeatSaver allowed)'})` : ''}`);

const browser = await chromium.launch({ headless: flag('headed') !== true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const captures = [];
const pageErrors = [], cspViolations = [];
let releaseProof = null;
try {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('console', (m) => { const t = m.text(); if (/Content Security Policy/iu.test(t)) cspViolations.push(t.slice(0, 300)); else if (m.type() === 'error') pageErrors.push(t.slice(0, 300)); });
  await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();` });
  const sleep = (ms) => page.waitForTimeout(ms);
  const game = page.locator('aero-game');
  const shot = async (state) => {
    let buf = Buffer.alloc(0);
    for (let i = 0; i < 8; i++) { buf = await page.screenshot(); if (buf.length > 15000) break; await sleep(100); }
    writeFileSync(path.join(outDir, `${state}.png`), buf);
    captures.push({ state, buf });
  };

  // 1. Open the page.
  const response = await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await game.waitFor({ timeout: 30000 });
  await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return Boolean(g?.graph && g.shadowRoot?.querySelector('aero-beatsaver-browser')); }, null, { timeout: 60000 });
  releaseProof = await page.locator('meta[name="aerobeat-release-proof"]').getAttribute('content').catch(() => null);
  must('1 open page', response?.ok() === true, `HTTP ${response?.status()} release-proof ${releaseProof}`);

  // 2. Music: open the menu if needed, search BeatSaver, pick the map, Download, wait for the library.
  const menuButton = game.locator('[data-role="menu-button"]');
  if ((await menuButton.getAttribute('data-menu-state')) !== 'open') await menuButton.click();
  const beatsaver = game.locator('aero-beatsaver-browser');
  await beatsaver.locator("input[data-field='query']").fill(query);
  await beatsaver.getByRole('button', { name: 'Search', exact: true }).click();
  const status = beatsaver.locator('p[role="status"]').first();
  await page.waitForFunction(() => { const b = document.querySelector('aero-game')?.shadowRoot?.querySelector('aero-beatsaver-browser'); const s = b?.shadowRoot?.querySelector('p[role="status"]')?.textContent ?? ''; return !/Loading/u.test(s) && s !== '' && s !== 'Search or browse latest maps.'; }, null, { timeout: 30000 }).catch(() => {});
  const statusText = (await status.textContent())?.trim() ?? '';
  const resultCount = await beatsaver.locator("input[data-intent='beatsaver-select-map']").count();
  must('2a BeatSaver search returns results', resultCount > 0, `"${query}": ${statusText}${cspViolations.length ? ` | CSP: ${cspViolations[0]}` : ''}`);
  const resultCard = beatsaver.locator('label[part="result"]').filter({ hasText: new RegExp(`\\b${mapId}\\b`, 'iu') });
  const result = resultCard.locator("input[data-intent='beatsaver-select-map']");
  must('2b map is in the results', (await result.count()) === 1, `map ${mapId}`);
  await resultCard.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await sleep(500);
  await shot('menu-search-results');
  await result.check();
  const detail = beatsaver.locator('[part="detail"]');
  await detail.waitFor({ timeout: 15000 });
  const detailName = (await detail.locator('h3').textContent())?.trim() ?? '';
  // Version: a select when the map has several versions (pick the newest = first), else a fixed field.
  const versionSelect = beatsaver.locator("select[data-intent='beatsaver-version-select']");
  if (await versionSelect.count()) await versionSelect.selectOption({ index: 0 });
  // Difficulty: the full presenter has a select; the compact menu imports every difficulty and the choice is made in the library.
  const difficultySelect = beatsaver.locator("select[data-intent='beatsaver-difficulty-select']");
  if (await difficultySelect.count()) await difficultySelect.selectOption('Easy').catch(() => difficultySelect.selectOption({ index: 0 }));
  must('2c map selected with a version', detailName !== '' && detailName !== 'Selected map', `${detailName}; version ${await detail.locator('output[aria-label="Version"], select[aria-label="Version"]').first().evaluate((e) => /** @type {HTMLOutputElement} */ (e).value || e.textContent).catch(() => '?')}`);
  const importStart = Date.now();
  await beatsaver.locator("button[data-intent='beatsaver-import']").click();
  const progress = game.locator('aero-content-import-progress');
  const library = game.locator('aero-content-library');
  await page.waitForFunction(() => {
    const g = document.querySelector('aero-game')?.shadowRoot; const p = g?.querySelector('aero-content-import-progress')?.shadowRoot?.textContent ?? '';
    return /Complete/u.test(p) && Boolean(g?.querySelector('aero-content-library')?.shadowRoot?.querySelector("input[data-intent='library-select']:checked"));
  }, null, { timeout: 120000 }).catch(() => {});
  const progressText = ((await progress.evaluate((e) => e.shadowRoot?.querySelector('section')?.textContent ?? '')) || '').replace(/\s+/gu, ' ').trim();
  const selectedSong = await library.locator("input[data-intent='library-select']:checked").getAttribute('aria-label').catch(() => null);
  must('2d import completes and the song is selected in the library', /Complete/u.test(progressText) && selectedSong !== null, `${selectedSong} in ${((Date.now() - importStart) / 1000).toFixed(1)} s; progress "${progressText.slice(0, 80)}"`);
  const libDifficulty = library.locator("select[data-intent='library-difficulty-select']");
  if (await libDifficulty.count()) {
    const easy = await libDifficulty.locator('option').evaluateAll((options) => options.find((o) => /easy/iu.test(o.textContent ?? ''))?.getAttribute('value') ?? null);
    if (easy) await libDifficulty.selectOption(easy);
    await sleep(800);
  }
  const difficultyLabel = await library.locator('[part="difficulty-select"]').first().evaluate((e) => (e instanceof HTMLSelectElement ? e.selectedOptions[0]?.textContent : e.textContent) ?? '').catch(() => '');
  step('2e Easy difficulty chosen', /easy/iu.test(difficultyLabel), difficultyLabel.replace(/\s+/gu, ' ').trim());

  // 2f. Start and Test enable once the imported song is selected and playable (no camera needed).
  // Both stay disabled while !element.downloadedPlayable(); if they do, capture why, then select the
  // song in the library as a person would and check again.
  const actionsEnabled = () => page.waitForFunction(() => { const r = document.querySelector('aero-game')?.shadowRoot?.querySelector('aero-session-actions')?.shadowRoot; const t = r?.querySelector("button[data-intent='session-test']"), st = r?.querySelector("button[data-intent='session-start']"); return t instanceof HTMLButtonElement && st instanceof HTMLButtonElement && !t.disabled && !st.disabled; }, null, { timeout: 20000 }).then(() => true, () => false);
  const playableState = () => game.evaluate((g) => {
    const c = g.graph.content.getSnapshot(), lv = g.libraryView, r = g.shadowRoot.querySelector('aero-session-actions').shadowRoot;
    const btn = (i) => { const b = r.querySelector(`button[data-intent='${i}']`); return b ? { disabled: b.disabled, busy: b.getAttribute('aria-busy') } : null; };
    return {
      downloadedPlayable: g.downloadedPlayable(), selectedDownloadedContentPlayable: g.selectedDownloadedContentPlayable(), pendingLibrarySelection: Boolean(g.pendingLibrarySelection),
      start: btn('session-start'), test: btn('session-test'), prerequisite: r.querySelector('#session-actions-prerequisite')?.textContent ?? null,
      libraryView: { selectedCollectionId: lv.selectedCollectionId, selectedPackageId: lv.selectedPackageId, collections: (lv.collections ?? []).map((x) => ({ collectionId: x.collectionId, activePackageId: x.activePackageId, songName: x.songName, difficulties: (x.difficulties ?? []).map((d) => `${d.difficultyId}:${d.packageId}`) })), state: lv.state, error: lv.errorMessage ?? null },
      content: { state: c.state, packageId: c.packageId, selectedVariant: c.selectedVariant ? { variantId: c.selectedVariant.variantId, mode: c.selectedVariant.mode, rulesetId: c.selectedVariant.rulesetId } : null, events: c.resolvedEvents?.length ?? 0, error: c.error ?? null },
      libraryUi: (g.shadowRoot.querySelector('aero-content-library')?.shadowRoot?.textContent ?? '').replace(/\s+/gu, ' ').trim().slice(0, 240),
      lastError: g.lastError?.message ?? null
    };
  });
  let enabled = await actionsEnabled();
  if (!enabled) {
    const before = await playableState();
    console.log(`  Start/Test still disabled 20 s after import; state: ${JSON.stringify(before)}`);
    await shot('diagnostic-actions-disabled');
    const songRadio = library.locator("input[data-intent='library-select']").first();
    if (await songRadio.count()) { await songRadio.check({ force: true }); await sleep(1500); }
    enabled = await actionsEnabled();
    console.log(`  after selecting the song in the library (Test ${enabled ? 'enabled' : 'still disabled'}): ${JSON.stringify(await playableState())}`);
  }
  const ready = await playableState();
  must('2f Start and Test enable after import (song playable, no camera)', enabled && ready.downloadedPlayable === true, JSON.stringify({ downloadedPlayable: ready.downloadedPlayable, pending: ready.pendingLibrarySelection, start: ready.start, test: ready.test, content: ready.content.state, package: ready.content.packageId, variant: ready.content.selectedVariant?.variantId }));

  // 3. Flow mode, Test, Enter VR.
  await game.locator("aero-prototype-selector input[data-intent='gameplay-mode-select'][value='flow_colliders_v1']").check();
  const testButton = game.locator("aero-session-actions button[data-intent='session-test']");
  const flowReady = await actionsEnabled();
  must('3 Flow chosen; Test still enabled', flowReady, flowReady ? '' : JSON.stringify(await playableState()));
  await testButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); const s = g?.graph?.gameplay.getSnapshot().session; return s?.purpose === 'visual_test' && s?.state === 'playing' && g.graph.audio.getClockSnapshot().playing === true; }, null, { timeout: 60000 }).catch(() => {});
  const testState = await game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(); return { purpose: s.session?.purpose, state: s.session?.state, mode: g.graph.content.getSnapshot().selectedVariant?.mode ?? null, events: g.graph.content.getSnapshot().resolvedEvents?.length ?? 0, clock: g.graph.audio.getClockSnapshot().positionSeconds, error: g.lastError?.message ?? null }; });
  must('3a Test starts a Flow Visual Test with the imported song', testState.purpose === 'visual_test' && testState.state === 'playing' && testState.events > 0, JSON.stringify(testState));
  const vrButton = game.locator('[data-role="vr-button"]');
  await vrButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  must('3b Enter VR button shown in Visual Test', await vrButton.isVisible(), (await vrButton.textContent()) ?? '');
  await sleep(1500);
  await shot('test-running-flat');
  const flat = await game.evaluate((g) => { const c = g.canvasElement(), cam = g.graph.renderer.cameraEntity; return { w: c.width, h: c.height, loop: Boolean(g.frameLoop), parent: cam.parent?.name ?? null }; });
  await vrButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.xrPresentation?.recentred === true; }, null, { timeout: 15000 }).catch(() => {});
  const xr = await game.evaluate((g) => ({ ...g.graph.renderer.describe().xr, feedback: g.testAutomaticFeedbackEnabled, calibration: g.xrPresentation?.calibration ?? null, label: g.shadowRoot.querySelector('[data-role="vr-button"]').textContent }));
  must('3c Enter VR presents an immersive session (automatic feedback off)', xr.presenting === true && xr.feedback === false && xr.calibration !== null && xr.label === 'Exit VR', JSON.stringify({ presenting: xr.presenting, space: xr.space, feedback: xr.feedback, label: xr.label }));
  await sleep(800);
  await shot('vr-entered');

  // 4. Hit a real note of the imported song with the emulated controllers.
  // Judge space: column c centre x = c, row r centre y = 2 - r. Calibration maps metres:
  // judge x = 1.5 + right / cellMetres, judge y = 1 + (height - shoulderHeightM) / cellMetres, hit plane at hitPlaneDistanceM ahead.
  await game.evaluate((g) => {
    const w = /** @type {any} */ (window);
    w.__pulses = []; const r = g.graph.renderer, original = r.pulseXrHaptics.bind(r);
    r.pulseXrHaptics = (hand, intensity, ms) => { w.__pulses.push({ hand, intensity, ms }); return original(hand, intensity, ms); };
    // Page-side controller driver: poses follow the live audio clock every 4 ms (no Node round trip in the swing).
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const pitchQ = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    w.__swing = {
      plan: null,
      toMetres(c, jx, jy) { const right = (jx - 1.5) * c.cellMetres, up = c.shoulderHeightM + (jy - 1) * c.cellMetres, f = c.hitPlaneDistanceM, s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad); return [c.bodyCentreM.x + right * co - f * s, up, c.bodyCentreM.z - right * s - f * co]; },
      pose(hand, jx, jy, pitchDeg) { const c = g.xrPresentation.calibration, d = w.__xrDevice.controllers[hand]; d.position.set(...this.toMetres(c, jx, jy)); d.quaternion.set(...mul(yawQ(c.facingYawRad), pitchQ(pitchDeg))); },
      rest() { this.pose('left', -0.6, -0.7, 0); this.pose('right', 3.6, -0.7, 0); },
      hold() { this.pose('left', 1, 1, 0); this.pose('right', 2, 1, 0); },
      direction(beat) { const name = typeof beat.direction === 'number' ? NAMES[beat.direction] : beat.direction; return DIRS[name] ?? DIRS.down; },
      tick() {
        const p = this.plan; if (!p || !g.xrPresentation) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        const t = Math.max(0, Math.min(1, (now - (p.atMs - p.durationMs / 2)) / p.durationMs));
        const s = (t - 0.5) * p.lengthCells;
        this.pose(p.hand, p.jx + p.dir[0] * s, p.jy + p.dir[1] * s, 60);
        this.pose(p.hand === 'left' ? 'right' : 'left', p.hand === 'left' ? 3.6 : -0.6, -0.7, 0);
      },
      aim(event) { const b = event.authoredBeat, col = b.placement % 4, row = Math.floor(b.placement / 4); this.plan = { eventId: event.eventId, hand: b.hand, jx: col, jy: 2 - row, dir: this.direction(b), atMs: event.centerTimestampMs, durationMs: 360, lengthCells: 2.4 }; this.tick(); return this.plan; }
    };
    w.__swing.timer = setInterval(() => w.__swing.tick(), 4);
  });
  // Both sabers in front of the shoulders, visible in the headset.
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await sleep(600);
  const held = await game.evaluate((g) => ({ poses: g.currentEquipmentPoses.map((p) => ({ role: p.role, mode: p.mode, x: +p.anchor.x.toFixed(2), y: +p.anchor.y.toFixed(2) })), staged: g.graph.renderer.describe().equipment }));
  const L = held.poses.find((p) => p.role === 'left_wrist'), R = held.poses.find((p) => p.role === 'right_wrist');
  step('4a both sabers follow the controllers in VR', Boolean(L && R) && Math.abs(L.x - 1) < 0.1 && Math.abs(R.x - 2) < 0.1 && held.staged.instanceCount === 2, JSON.stringify(held.poses));
  await shot('vr-sabers');

  const deadline = Date.now() + 90000;
  const tried = new Set();
  let hit = null, attempts = 0;
  while (!hit && attempts < 12 && Date.now() < deadline) {
    const next = await game.evaluate((g, triedIds) => {
      const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
      const notes = g.graph.content.getSnapshot().resolvedEvents.filter((e) => e.authoredBeat?.type === 'note' && (e.authoredBeat.hand === 'left' || e.authoredBeat.hand === 'right') && Number.isInteger(e.authoredBeat.placement));
      // Next note at least 0.9 s ahead whose same-hand neighbours are >= 0.45 s away (room for one clean swing).
      const pick = notes.find((e, i) => e.centerTimestampMs > now + 900 && !triedIds.includes(e.eventId) && !notes.some((o, j) => j !== i && o.authoredBeat.hand === e.authoredBeat.hand && Math.abs(o.centerTimestampMs - e.centerTimestampMs) < 450));
      if (!pick) return { now, pick: null };
      return { now, pick: { eventId: pick.eventId, centerTimestampMs: pick.centerTimestampMs, authoredBeat: pick.authoredBeat }, plan: /** @type {any} */ (window).__swing.aim(pick) };
    }, [...tried]);
    if (!next.pick) { await sleep(1000); attempts++; continue; }
    attempts++; tried.add(next.pick.eventId);
    const b = next.pick.authoredBeat;
    const waitMs = next.pick.centerTimestampMs - next.now + 700;
    await sleep(Math.max(0, waitMs));
    const judgement = await game.evaluate((g, id) => g.graph.gameplay.getJudgements().find((j) => j.eventId === id && !j.shadow) ?? null, next.pick.eventId);
    const result = judgement ? `${judgement.result}${judgement.diagnostics?.length ? ' ' + judgement.diagnostics.join(',') : ''}` : 'not judged yet';
    console.log(`  attempt ${attempts}: ${b.hand} note ${next.pick.eventId} at ${(next.pick.centerTimestampMs / 1000).toFixed(2)} s, placement ${b.placement} (col ${b.placement % 4}, row ${Math.floor(b.placement / 4)}), direction ${b.direction} -> ${result}`);
    if (judgement && judgement.result !== 'miss' && judgement.result !== 'ignored') hit = { ...judgement, hand: b.hand };
  }
  await game.evaluate(() => { const w = /** @type {any} */ (window); w.__swing.plan = null; });
  const after = await game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(); return { partitions: s.scorePartitions, pulses: /** @type {any} */ (window).__pulses, judged: g.graph.gameplay.getJudgements().filter((j) => !j.shadow).map((j) => j.result) }; });
  const score = after.partitions.reduce((sum, p) => sum + Number(p.score ?? 0), 0);
  must('4b a controller swing scores a real hit on the imported song', hit !== null, hit ? `${hit.eventId} ${hit.result} after ${attempts} attempt(s)` : `no hit in ${attempts} attempts; judgements ${JSON.stringify(after.judged.slice(-12))}`);
  await game.evaluate(() => /** @type {any} */ (window).__swing.hold());
  await sleep(500);
  await shot('vr-after-hit');
  step('4c score partition score > 0', score > 0, JSON.stringify(after.partitions.map((p) => ({ partition: String(p.partitionId).split('|').slice(0, 4).join('|'), score: p.score, combo: p.combo }))));
  step('4d haptic pulse requested on the hitting hand', after.pulses.some((p) => p.hand === hit?.hand && p.intensity > 0), JSON.stringify(after.pulses.slice(0, 6)));

  // 5. Exit VR.
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  // Click the Exit VR button element. While presenting, IWER shows the emulated headset view by
  // moving the canvas into a full-page overlay in <body>, so a pointer click at the button's spot
  // lands on that overlay (an emulator artifact: on a desktop headset the page stays clickable; on
  // Quest the system button ends the session through the same onEnd path checked below).
  await vrButton.dispatchEvent('click');
  await page.waitForFunction(() => !(/** @type {any} */ (document.querySelector('aero-game'))).graph.renderer.describe().xr.presenting, null, { timeout: 10000 }).catch(() => {});
  await sleep(600);
  const exited = await game.evaluate((g) => { const c = g.canvasElement(), cam = g.graph.renderer.cameraEntity; return { presenting: g.graph.renderer.describe().xr.presenting, w: c.width, h: c.height, loop: Boolean(g.frameLoop), parent: cam.parent?.name ?? null, label: g.shadowRoot.querySelector('[data-role="vr-button"]').textContent, feedback: g.testAutomaticFeedbackEnabled }; });
  must('5 Exit VR restores the flat view', !exited.presenting && exited.label === 'Enter VR' && exited.loop === flat.loop && exited.parent === flat.parent && exited.w === flat.w && exited.h === flat.h, JSON.stringify({ exited, flat }));
  await shot('flat-after-exit');
  await game.evaluate(() => clearInterval(/** @type {any} */ (window).__swing.timer));
} catch (error) {
  if (!(error instanceof StepFailure)) step('unexpected error', false, error instanceof Error ? error.stack?.split('\n').slice(0, 3).join(' | ') : String(error));
} finally {
  // 6. Goldens: compare every capture (accepted golden if present, else candidate); first run writes candidates.
  const manifestPath = path.join(goldensDir, 'manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { description: 'VR Visual Test review page journey goldens. Written by scripts/e2e-vr-visual-test.mjs. A pixel differs when any channel differs by more than 25; a state fails when more than 5% of compared pixels differ. strict = full resolution with masks; loose = both images box-averaged to 1/8 resolution first (moving notes blur out). Candidates become accepted only when Derrick approves them (move to accepted/ and set status).', threshold: DIFF_THRESHOLD, maxDiffRatio: MAX_DIFF_RATIO, states: [] };
  const metrics = [];
  let manifestChanged = false;
  for (const { state, buf } of captures) {
    const spec = STATES[state];
    if (!spec) { console.log(`  diagnostic screenshot .tmp/vr-e2e/${runLabel}/${state}.png (not a golden state)`); continue; }
    const accepted = path.join(goldensDir, 'accepted', `${state}.png`), candidate = path.join(goldensDir, 'candidates', `${state}.png`);
    const golden = existsSync(accepted) ? accepted : existsSync(candidate) && !updateCandidates ? candidate : null;
    const entry = { state, viewport: `${viewport.width}x${viewport.height}`, build: BUILD, releaseProof, date: new Date().toISOString().slice(0, 10), status: existsSync(accepted) ? 'accepted' : 'candidate', compare: spec.compare, masks: spec.masks, what: spec.what, source: runLabel };
    if (!golden) {
      if (cspMode === 'fixed') {
        writeFileSync(candidate, buf);
        manifest.states = manifest.states.filter((s) => s.state !== state).concat(entry); manifestChanged = true;
        step(`6 golden ${state}`, true, `new candidate written (${spec.compare}); no golden to compare yet`);
        metrics.push({ state, golden: null, ratio: null, note: 'candidate written' });
      } else step(`6 golden ${state}`, true, 'no golden yet; not writing candidates from a --csp=current run');
      continue;
    }
    const m = await compareImages(browser, buf, readFileSync(golden), spec);
    if (m.diffPng) writeFileSync(path.join(outDir, `${state}-diff.png`), Buffer.from(m.diffPng, 'base64'));
    metrics.push({ state, golden: path.relative(repo, golden), compare: spec.compare, ratio: +m.ratio.toFixed(4), differing: m.differing, compared: m.compared, note: m.note });
    step(`6 golden ${state}`, m.ratio <= MAX_DIFF_RATIO, `${(m.ratio * 100).toFixed(2)}% differ (${m.differing}/${m.compared}, ${m.note}) vs ${path.relative(repo, golden)}; diff .tmp/vr-e2e/${runLabel}/${state}-diff.png`);
  }
  if (manifestChanged) { manifest.states.sort((a, b) => Object.keys(STATES).indexOf(a.state) - Object.keys(STATES).indexOf(b.state)); writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n'); }
  writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify({ url, cspMode: server ? cspMode : 'target', date: new Date().toISOString(), metrics, pageErrors, cspViolations: cspViolations.slice(0, 10) }, null, 2));
  if (cspViolations.length) console.log(`  CSP violations (${cspViolations.length}): ${cspViolations[0]}`);
  if (pageErrors.length) console.log(`  page errors (${pageErrors.length}): ${pageErrors.slice(0, 3).join(' | ')}`);
  await browser.close();
  server?.close();
}
const failedSteps = results.filter((r) => !r.pass);
const head = (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repo }).toString().trim(); } catch { return '?'; } })();
console.log(`ORACLE vr-visual-test-e2e ${failedSteps.length === 0 && results.length > 0 ? 'PASS' : 'FAIL'} (${results.length - failedSteps.length}/${results.length} steps; target ${runLabel}; test @${head}${failedSteps.length ? `; failed: ${failedSteps.map((r) => r.name).join(', ')}` : ''})`);
process.exit(failedSteps.length === 0 && results.length > 0 ? 0 : 1);
