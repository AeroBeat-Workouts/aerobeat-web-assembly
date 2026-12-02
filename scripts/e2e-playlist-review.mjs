// @ts-check
// Playlist review: play the songs of an AeroBeat playlist in the real published game.
// Binding rules: .plans/2026-11-30-aerobeat-verification-standard.md (real user journeys on the deployed
// build, real network, no mocks). Helpers (IWER Quest 3 setup, BeatSaver search/import, swing driver,
// Play-in-VR T-pose calibration, Boxing real punches) are copied from scripts/e2e-vr-visual-test.mjs.
//
// Per song:
//   api     GET /v1/maps/beatsaver/<mapId>/package (admin token): HTTP 200, schema
//           aerobeat/generated-converted-charts, a flow and a boxing chart for EVERY difficulty.
//   full    the hardest difficulty both the API package and the in-game library offer, played FULL LENGTH
//           at 1x realtime in each mode until the gameplay session reaches 'completed'
//           (timeout: song duration + 60 s).
//   sample  every other difficulty the in-game library offers (a BeatSaver import carries the map's own
//           difficulties), --sample-seconds of real playing time in each mode, >= 1 scored hit. Difficulties only
//           the API package has (generated charts) are reported as INFO: verified by the package check, not
//           playable via the current user path.
// Each run is a fresh browser context: open the page, search BeatSaver in the in-game menu, pick the result
// card by map id, Download, select the difficulty in the library, choose the mode radio, "Play in VR",
// controller T-pose -> countdown -> playing, then swing (Flow) / punch (Boxing) at upcoming real targets.
// The clock is never fast-forwarded. Element state is read only for assertions and for aiming.
//
// Usage:
//   node scripts/e2e-playlist-review.mjs --playlist=<id>          songs from the live admin API
//   node scripts/e2e-playlist-review.mjs --maps=1dcf4,abcd        explicit BeatSaver map ids
// Options: --modes=flow,boxing (default both)  --sample-seconds=30  --url=<page>  --headed
// Output: PASS/FAIL per step, a final "ORACLE playlist-review PASS|FAIL ..." line, exit 1 on failure.
// Screenshots and summary.json: .tmp/playlist-review/<playlist-id|adhoc>/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const flag = (name) => { const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`)); return hit === undefined ? undefined : hit.includes('=') ? hit.slice(hit.indexOf('=') + 1) : true; };
const PUBLIC_URL = 'https://www.aerobeat-workouts.com/review/vr-visual-test/index.html';
const API = 'https://api.aerobeat-workouts.com';
const url = typeof flag('url') === 'string' ? String(flag('url')) : PUBLIC_URL;
const playlistId = typeof flag('playlist') === 'string' ? String(flag('playlist')) : null;
const mapsArg = typeof flag('maps') === 'string' ? String(flag('maps')).split(',').map((m) => m.trim().toLowerCase()).filter(Boolean) : null;
const modes = String(flag('modes') ?? 'flow,boxing').split(',').map((m) => m.trim().toLowerCase()).filter(Boolean);
const sampleSeconds = Number(flag('sample-seconds') ?? 30);
const STANDARD = ['Easy', 'Normal', 'Hard', 'Expert', 'ExpertPlus'];
const RULESET = { flow: 'flow_colliders_v1', boxing: 'boxing_collider_v1' };
const RULESET_RE = { flow: /^flow_colliders/u, boxing: /^boxing_collider/u };
const viewport = { width: 1280, height: 720 };

if (!playlistId && !mapsArg?.length) { console.log('FAIL setup :: give --playlist=<id> or --maps=<id,id>'); process.exit(1); }
if (!modes.length || !modes.every((m) => m in RULESET)) { console.log(`FAIL setup :: --modes must list flow and/or boxing (got ${flag('modes')})`); process.exit(1); }
if (!(sampleSeconds > 0)) { console.log('FAIL setup :: --sample-seconds must be > 0'); process.exit(1); }

// ---------- reporting ----------
const results = [];
const step = (name, pass, detail = '', sink = null) => { results.push({ name, pass }); sink?.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); return pass; };
/** Informational line: printed and recorded, never counted as a step. */
const info = (text, sink = null) => { sink?.push({ name: text, info: true }); console.log(`INFO ${text}`); };
class StepFailure extends Error {}
const must = (name, pass, detail = '', sink = null) => { if (!step(name, pass, detail, sink)) throw new StepFailure(name); };
const ts = () => new Date().toISOString().slice(11, 19);
const log = (msg) => console.log(`  [${ts()}] ${msg}`);
const norm = (d) => String(d ?? '').toLowerCase().replace(/\+/gu, 'plus').replace(/[^a-z]/gu, '');
const standardName = (d) => STANDARD.find((s) => norm(s) === norm(d)) ?? String(d);

// ---------- admin API (token never printed or written) ----------
let adminToken = null;
function token() {
  if (adminToken) return adminToken;
  try {
    adminToken = execFileSync('aws', ['secretsmanager', 'get-secret-value', '--secret-id', 'aerobeat-admin-token', '--region', 'us-east-1', '--query', 'SecretString', '--output', 'text'], { env: { ...process.env, AWS_PROFILE: 'aerobeat' }, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  } catch (error) { throw new Error(`could not read the admin token from Secrets Manager (aws exit ${/** @type {any} */ (error).status ?? '?'})`); }
  if (!adminToken) throw new Error('admin token is empty');
  return adminToken;
}
const adminGet = (p) => fetch(`${API}${p}`, { headers: { authorization: `Bearer ${token()}`, 'x-aerobeat-actor': 'reviewer' } });

async function playlistSongs(id) {
  const r = await adminGet('/v1/admin/playlists');
  if (!r.ok) throw new Error(`GET /v1/admin/playlists -> HTTP ${r.status}`);
  const body = await r.json();
  const pl = (body.playlists ?? []).find((p) => p.id === id);
  if (!pl) throw new Error(`playlist ${id} not found (have: ${(body.playlists ?? []).map((p) => p.id).join(', ')})`);
  return { title: pl.title ?? null, theme: pl.theme ?? null, status: pl.status ?? null, songs: (pl.songs ?? []).map((s) => ({ provider: s.provider, mapId: String(s.mapId).toLowerCase(), title: s.title ?? null, seconds: s.seconds ?? null })) };
}

// --api-results=<file>: API package results computed elsewhere (`--api-only` on a machine with the admin token),
// so the browser part can run where the token is not available. --api-only writes them and exits.
const apiResultsFile = typeof flag('api-results') === 'string' ? String(flag('api-results')) : null;
const apiResults = apiResultsFile && existsSync(apiResultsFile) ? JSON.parse(readFileSync(apiResultsFile, 'utf8')) : null;
async function apiPackageCheck(mapId, sink) {
  if (apiResults) {
    const out = apiResults[mapId] ?? { pass: false, error: `no API result for ${mapId} in ${apiResultsFile}` };
    step(`${mapId} api package: HTTP 200, generated-converted-charts, flow + boxing chart for every difficulty`, out.pass, `${JSON.stringify(out)} (from ${path.basename(apiResultsFile)})`, sink);
    return out;
  }
  const out = { pass: false, status: null, schema: null, difficulties: [], missingCharts: [] };
  try {
    const r = await adminGet(`/v1/maps/beatsaver/${encodeURIComponent(mapId)}/package`);
    out.status = r.status;
    const body = r.ok ? await r.json() : null;
    out.schema = body?.schema ?? null;
    for (const p of body?.packages ?? []) {
      const charts = (p.package?.charts ?? []).map((c) => c.mode);
      out.difficulties.push(standardName(p.difficulty));
      for (const mode of ['flow', 'boxing']) if (!charts.includes(mode)) out.missingCharts.push(`${p.difficulty}:${mode}`);
    }
    out.pass = r.status === 200 && out.schema === 'aerobeat/generated-converted-charts' && out.difficulties.length > 0 && out.missingCharts.length === 0;
  } catch (error) { out.error = error instanceof Error ? error.message : String(error); }
  step(`${mapId} api package: HTTP 200, generated-converted-charts, flow + boxing chart for every difficulty`, out.pass, JSON.stringify(out), sink);
  return out;
}

// ---------- browser setup ----------
const iwerPath = process.env.AEROBEAT_IWER ?? path.resolve(repo, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js');
if (!existsSync(iwerPath)) { console.log(`FAIL setup :: IWER emulator not found at ${iwerPath} (set AEROBEAT_IWER)`); process.exit(1); }
const iwer = readFileSync(iwerPath, 'utf8');
const outDir = path.join(repo, '.tmp/playlist-review', playlistId ?? 'adhoc');
mkdirSync(outDir, { recursive: true });
const rel = (p) => path.relative(repo, p);

/** Diagnostics only (runs in the page after IWER): every navigator.xr.requestSession with its result and every trusted click target. */
function recordXrActivation() {
  const rec = { calls: [], clicks: [] };
  /** @type {any} */ (window).__xrActivation = rec;
  const xr = navigator.xr;
  if (xr) {
    const request = xr.requestSession.bind(xr);
    xr.requestSession = (mode, options) => {
      const call = { t: Math.round(performance.now()), mode, userActivationActive: navigator.userActivation?.isActive ?? null, result: 'pending' };
      rec.calls.push(call);
      const promise = request(mode, options);
      promise.then(() => { call.result = 'resolved'; }, (error) => { call.result = `rejected ${error?.name ?? ''}: ${error?.message ?? error}`; });
      return promise;
    };
  }
  window.addEventListener('click', (event) => { if (!event.isTrusted) return; const path = event.composedPath(), el = /** @type {Element} */ (path[0]); rec.clicks.push({ t: Math.round(performance.now()), target: el?.tagName ?? null, role: el?.getAttribute?.('data-role') ?? null, intent: el?.getAttribute?.('data-intent') ?? null, text: (el?.textContent ?? '').trim().slice(0, 30) }); }, true);
}

/** One fresh browser context per run (empty library, fresh emulated Meta Quest 3). */
async function openRun(browser, label) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  const pageErrors = [], consoleErrors = [];
  page.on('pageerror', (e) => pageErrors.push(`${e.message}${e.stack ? ` @ ${e.stack.split('\n').slice(1, 3).map((l) => l.trim()).join(' < ')}` : ''}`));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)); });
  await page.addInitScript({ content: `${iwer}\n;(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xrDevice = d; })();\n;(${recordXrActivation.toString()})();` });
  const sleep = (ms) => page.waitForTimeout(ms);
  const game = page.locator('aero-game');
  const shot = async (file) => {
    let buf = Buffer.alloc(0);
    for (let i = 0; i < 20; i++) { buf = await page.screenshot(); if (buf.length > 15000) break; await sleep(150); }
    const p = path.join(outDir, file); writeFileSync(p, buf); return rel(p);
  };
  return { context, page, game, sleep, shot, j: label, pageErrors, consoleErrors };
}

const actionsEnabled = (page, timeout = 20000) => page.waitForFunction(() => { const r = document.querySelector('aero-game')?.shadowRoot?.querySelector('aero-session-actions')?.shadowRoot; const t = r?.querySelector("button[data-intent='session-test']"), st = r?.querySelector("button[data-intent='session-start']"); return t instanceof HTMLButtonElement && st instanceof HTMLButtonElement && !t.disabled && !st.disabled; }, null, { timeout }).then(() => true, () => false);

/** In-game library difficulties of the selected song: [{difficultyId, packageId, label}]. */
const libraryDifficulties = (game) => game.evaluate((g) => {
  const lv = g.libraryView, col = (lv.collections ?? []).find((c) => c.collectionId === lv.selectedCollectionId) ?? lv.collections?.[0];
  const sel = g.shadowRoot.querySelector('aero-content-library')?.shadowRoot?.querySelector("select[data-intent='library-difficulty-select']");
  const opts = sel instanceof HTMLSelectElement ? [...sel.options].map((o) => ({ packageId: o.value, label: (o.textContent ?? '').trim() })) : [];
  return { collectionId: col?.collectionId ?? null, songName: col?.songName ?? null, selectedPackageId: lv.selectedPackageId ?? null, hasSelect: sel instanceof HTMLSelectElement, entries: (col?.difficulties ?? []).map((d) => ({ difficultyId: d.difficultyId ?? null, packageId: d.packageId ?? null, label: d.label ?? opts.find((o) => o.packageId === d.packageId)?.label ?? null })) };
});

/** Open the page, BeatSaver search in the in-game menu, pick the card by map id, Download, wait for the library. */
async function openAndImport(R, song, sink) {
  const { page, game, sleep, j } = R;
  const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await game.waitFor({ timeout: 30000 });
  await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return Boolean(/** @type {any} */ (g)?.graph && g?.shadowRoot?.querySelector('aero-beatsaver-browser')); }, null, { timeout: 60000 });
  const releaseProof = await page.evaluate(() => fetch(new URL('version.json', location.href)).then((r) => (r.ok ? r.json() : null)).then((v) => v?.product ?? null).catch(() => null)).catch(() => null);
  must(`${j} 1 open page`, response?.ok() === true, `HTTP ${response?.status()} version ${releaseProof}`, sink);

  const menuButton = game.locator('[data-role="menu-button"]');
  if ((await menuButton.getAttribute('data-menu-state')) !== 'open') await menuButton.click();
  const beatsaver = game.locator('aero-beatsaver-browser');
  let resultCard = null, tried = [];
  for (const query of song.queries) {
    tried.push(query);
    await beatsaver.locator("input[data-field='query']").fill(query);
    await beatsaver.getByRole('button', { name: 'Search', exact: true }).click();
    await sleep(300);
    await page.waitForFunction(() => { const b = document.querySelector('aero-game')?.shadowRoot?.querySelector('aero-beatsaver-browser'); const s = b?.shadowRoot?.querySelector('p[role="status"]')?.textContent ?? ''; return !/Loading/u.test(s) && s !== '' && s !== 'Search or browse latest maps.'; }, null, { timeout: 30000 }).catch(() => {});
    const card = beatsaver.locator('label[part="result"]').filter({ hasText: new RegExp(`\\b${song.mapId}\\b`, 'iu') });
    if ((await card.locator("input[data-intent='beatsaver-select-map']").count()) === 1) { resultCard = card; break; }
  }
  const status = ((await beatsaver.locator('p[role="status"]').first().textContent().catch(() => '')) ?? '').trim();
  must(`${j} 2a BeatSaver search lists map ${song.mapId}`, resultCard !== null, `queries ${JSON.stringify(tried)}; ${status}`, sink);
  await resultCard.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await resultCard.locator("input[data-intent='beatsaver-select-map']").check();
  const detail = beatsaver.locator('[part="detail"]');
  await detail.waitFor({ timeout: 15000 });
  const versionSelect = beatsaver.locator("select[data-intent='beatsaver-version-select']");
  if (await versionSelect.count()) await versionSelect.selectOption({ index: 0 });
  const importStart = Date.now();
  await beatsaver.locator("button[data-intent='beatsaver-import']").click();
  await page.waitForFunction(() => {
    const g = document.querySelector('aero-game')?.shadowRoot; const p = g?.querySelector('aero-content-import-progress')?.shadowRoot?.textContent ?? '';
    return /Complete|Failed|failed/u.test(p) && (/Failed|failed/u.test(p) || Boolean(g?.querySelector('aero-content-library')?.shadowRoot?.querySelector("input[data-intent='library-select']:checked")));
  }, null, { timeout: 300000 }).catch(() => {});
  const progressText = ((await game.locator('aero-content-import-progress').evaluate((e) => e.shadowRoot?.querySelector('section')?.textContent ?? '').catch(() => '')) || '').replace(/\s+/gu, ' ').trim();
  const selectedSong = await game.locator("aero-content-library input[data-intent='library-select']:checked").getAttribute('aria-label').catch(() => null);
  must(`${j} 2b import completes and the song is selected in the library`, /Complete/u.test(progressText) && selectedSong !== null, `${selectedSong} in ${((Date.now() - importStart) / 1000).toFixed(1)} s; progress "${progressText.slice(0, 100)}"`, sink);
  return { releaseProof };
}

/** Select a difficulty in the library (by package id), then the mode radio; Start/Test enabled. */
async function chooseDifficultyAndMode(R, entry, mode, sink) {
  const { page, game, sleep, j } = R;
  const library = game.locator('aero-content-library');
  const select = library.locator("select[data-intent='library-difficulty-select']");
  // Change the difficulty only when it differs (a person does not re-pick the one already shown; re-picking it
  // starts a pending re-selection during which Play in VR silently does nothing).
  // Since adaptive difficulty (5f8faeb) the library has no difficulty select; the game exposes a test hook
  // (e8898d5) that forces one chart and turns adaptive switching off. Older builds still have the select.
  const hasHook = await game.evaluate((g) => 'forcedDifficultyPackageId' in g);
  if (hasHook) await game.evaluate((g, id) => { g.forcedDifficultyPackageId = id; }, entry.packageId);
  else if (await select.count() && (await select.inputValue()) !== entry.packageId) await select.selectOption(entry.packageId);
  if (!hasHook) await page.waitForFunction((pkg) => { const g = /** @type {any} */ (document.querySelector('aero-game')), c = g.graph.content.getSnapshot(); return c.packageId === pkg && (c.resolvedEvents?.length ?? 0) > 0; }, entry.packageId, { timeout: 60000 }).catch(() => {});
  await sleep(500);
  const radio = game.locator(`aero-prototype-selector input[data-intent='gameplay-mode-select'][value='${RULESET[mode]}']`);
  const radioCount = await radio.count();
  if (radioCount) await radio.check();
  // With the hook the forced chart loads on Play (checked in step 4e), so only the mode is checked here.
  const wantPkg = hasHook ? null : entry.packageId;
  await page.waitForFunction(([pkg, re]) => { const g = /** @type {any} */ (document.querySelector('aero-game')), c = g.graph.content.getSnapshot(); return (pkg === null || c.packageId === pkg) && new RegExp(re, 'u').test(c.selectedVariant?.rulesetId ?? '') && (c.resolvedEvents?.length ?? 0) > 0; }, [wantPkg, RULESET_RE[mode].source], { timeout: 30000 }).catch(() => {});
  const chosen = await game.evaluate((g) => { const c = g.graph.content.getSnapshot(), lib = g.shadowRoot.querySelector('aero-content-library')?.shadowRoot?.querySelector('[part="difficulty-select"]'); return { packageId: c.packageId, rulesetId: c.selectedVariant?.rulesetId ?? null, events: c.resolvedEvents?.length ?? 0, label: ((lib instanceof HTMLSelectElement ? lib.selectedOptions[0]?.textContent : lib?.textContent) ?? '').replace(/\s+/gu, ' ').trim(), variants: (c.variants ?? []).map((v) => v.rulesetId), error: g.lastError?.message ?? null }; });
  must(`${j} 3a difficulty ${entry.label ?? entry.difficultyId} ${hasHook ? 'forced via test hook' : 'selected'} and ${mode} mode selected (radio ${radioCount ? 'present' : 'MISSING'})`, (hasHook || chosen.packageId === entry.packageId) && RULESET_RE[mode].test(chosen.rulesetId ?? '') && chosen.events > 0, JSON.stringify(chosen), sink);
  must(`${j} 3b Start and Test enabled (song playable)`, await actionsEnabled(page), '', sink);
  // Wait like a person for the menu to settle: the library selection and mode change are queued intents, and
  // "Play in VR" stays visible but silently does nothing while one is still pending (seen under heavy load).
  // Settled = ready on 4 consecutive checks 300 ms apart.
  const ready = () => game.evaluate((g) => !g.pendingLibrarySelection && g.downloadedPlayable() && !g.shadowRoot.querySelector('[data-role="vr-play-button"]')?.hidden);
  let settled = false;
  for (let streak = 0, t0 = Date.now(); Date.now() - t0 < 60000;) { streak = (await ready()) ? streak + 1 : 0; if (streak >= 4) { settled = true; break; } await sleep(300); }
  must(`${j} 3c selection settled (no pending library selection, song playable, Play in VR shown)`, settled, settled ? '' : JSON.stringify(await game.evaluate((g) => ({ pending: Boolean(g.pendingLibrarySelection), playable: g.downloadedPlayable(), playHidden: g.shadowRoot.querySelector('[data-role="vr-play-button"]')?.hidden ?? null }))), sink);
  return chosen;
}

/**
 * Page-side controller driver, copied from scripts/e2e-vr-visual-test.mjs (installSwingDriver): judge space
 * column c centre x = c, row r centre y = 2 - r (Flow); Boxing row heights follow element.boxingHeightTuning.
 * Flow swings hold the blade pitched 60 degrees up through the note along its cut direction; Boxing punches
 * are real 3D motions (straight / hook / uppercut) through the target to ~0.3 m past the hit plane, started
 * one emulated XR frame early. A 4 ms timer follows the audio clock.
 */
async function installSwingDriver(game, input = 'controllers') {
  await game.evaluate((g, inputKind) => {
    const w = /** @type {any} */ (window);
    w.__pulses = []; const r = g.graph.renderer, original = r.pulseXrHaptics.bind(r);
    r.pulseXrHaptics = (hand, intensity, ms) => { w.__pulses.push({ hand, intensity, ms }); return original(hand, intensity, ms); };
    const DIRS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0], 'up-left': [-Math.SQRT1_2, Math.SQRT1_2], 'up-right': [Math.SQRT1_2, Math.SQRT1_2], 'down-left': [-Math.SQRT1_2, -Math.SQRT1_2], 'down-right': [Math.SQRT1_2, -Math.SQRT1_2] };
    const NAMES = ['up', 'down', 'left', 'right', 'up-left', 'up-right', 'down-left', 'down-right'];
    const yawQ = (yaw) => [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const pitchQ = (deg) => { const h = deg * Math.PI / 360; return [Math.sin(h), 0, 0, Math.cos(h)]; };
    w.__swing = {
      input: inputKind, plan: null,
      toMetres(c, jx, jy, depthM = 0) { const right = (jx - 1.5) * c.cellMetres, up = c.shoulderHeightM + (jy - 1) * c.cellMetres, f = c.hitPlaneDistanceM + depthM, s = Math.sin(c.facingYawRad), co = Math.cos(c.facingYawRad); return [c.bodyCentreM.x + right * co - f * s, up, c.bodyCentreM.z - right * s - f * co]; },
      pose(hand, jx, jy, pitchDeg, depthM = 0) {
        const c = g.xrPresentation.calibration, p = this.toMetres(c, jx, jy, depthM), q = mul(yawQ(c.facingYawRad), pitchQ(pitchDeg));
        if (this.input === 'hands') { w.__xrDevice.hands[hand].setPin({ anchor: 'middle-finger-metacarpal', target: p, wristRotation: q }); return; }
        const d = w.__xrDevice.controllers[hand]; d.position.set(...p); d.quaternion.set(...q);
      },
      rest() { this.pose('left', -0.6, -0.7, 0); this.pose('right', 3.6, -0.7, 0); },
      hold() { this.pose('left', 1, 1, 0); this.pose('right', 2, 1, 0); },
      direction(beat) { const name = typeof beat.direction === 'number' ? NAMES[beat.direction] : beat.direction; return DIRS[name] ?? DIRS.down; },
      frameMs: 0, lastPoses: null, lastPoseMs: null,
      watchFrames() {
        const poses = g.currentEquipmentPoses; if (!poses || poses === this.lastPoses) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (this.lastPoseMs !== null && now > this.lastPoseMs && now - this.lastPoseMs < 400) this.frameMs = this.frameMs ? this.frameMs * 0.9 + (now - this.lastPoseMs) * 0.1 : now - this.lastPoseMs;
        this.lastPoses = poses; this.lastPoseMs = now;
      },
      followPath(p, now) {
        const t = Math.max(0, Math.min(1, (now - p.startMs) / p.durationMs)), e = t * t * (3 - 2 * t);
        const pts = [p.from, p.through, p.to], m = g.xrPresentation.calibration.cellMetres;
        const len = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, (b.d - a.d) / m), l1 = len(pts[0], pts[1]), l2 = len(pts[1], pts[2]), total = l1 + l2 || 1;
        const [a, b, f] = e * total <= l1 ? [pts[0], pts[1], l1 ? e * total / l1 : 1] : [pts[1], pts[2], l2 ? (e * total - l1) / l2 : 1];
        this.pose(p.hand, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0, a.d + (b.d - a.d) * f);
      },
      tick() {
        this.watchFrames();
        const p = this.plan; if (!p || !g.xrPresentation) return;
        const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000;
        if (p.kind === 'punch' || p.kind === 'held') this.followPath(p, now);
        else { const t = Math.max(0, Math.min(1, (now - (p.atMs - p.durationMs / 2)) / p.durationMs)), s = (t - 0.5) * p.lengthCells; this.pose(p.hand, p.jx + p.dir[0] * s, p.jy + p.dir[1] * s, 60); }
        this.pose(p.hand === 'left' ? 'right' : 'left', p.hand === 'left' ? 3.6 : -0.6, -0.7, 0);
      },
      targets() {
        return g.graph.content.getSnapshot().resolvedEvents.flatMap((e) => {
          const b = e.authoredBeat;
          if (b?.type === 'note' && (b.hand === 'left' || b.hand === 'right') && Number.isInteger(b.placement)) return [{ event: e, hand: b.hand, kind: 'swing' }];
          if (/^(straight|hook|uppercut)_(left|right)$/u.test(b?.type ?? '') && Number.isInteger(e.spatialTarget?.targetCell ?? b?.spatialTarget?.targetCell)) return [{ event: e, hand: b.type.endsWith('_left') ? 'left' : 'right', kind: 'punch' }];
          return [];
        });
      },
      punchTarget(target) {
        const e = target.event, b = e.authoredBeat, cell = e.spatialTarget?.targetCell ?? b.spatialTarget.targetCell, row = Math.floor(cell / 4), family = b.type.slice(0, b.type.indexOf('_'));
        const tuning = typeof g.boxingHeightTuning === 'function' ? g.boxingHeightTuning(g.graph) : null, setup = g.activeSessionSetup ?? g.desiredGameSetup ?? {};
        const jy = tuning ? tuning.shoulderWorldY + (tuning.offsets?.[family] ?? 0) : row === 0 ? 1 + (setup.topRowReachWU ?? 0.25) : row === 2 ? 1 - (setup.bottomRowReachWU ?? 0.25) : 1;
        return { jx: cell % 4, jy, family };
      },
      aim(target, held = false) {
        const e = target.event, b = e.authoredBeat;
        if (target.kind === 'punch') {
          const { jx, jy, family } = this.punchTarget(target), m = (metres) => metres / g.xrPresentation.calibration.cellMetres, out = target.hand === 'left' ? -1 : 1;
          const through = { x: jx, y: jy, d: held || family === 'straight' ? 0 : -0.04 };
          const [from, to] = held ? [through, through]
            : family === 'hook' ? [{ x: jx + out * m(0.6), y: jy, d: -0.1 }, { x: jx - out * m(0.35), y: jy, d: 0.3 }]
            : family === 'uppercut' ? [{ x: jx, y: jy - m(0.5), d: -0.08 }, { x: jx, y: jy + m(0.3), d: 0.3 }]
            : [{ x: jx, y: jy, d: -0.25 }, { x: jx, y: jy, d: 0.3 }];
          const cl = g.xrPresentation.calibration.cellMetres, dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, (b.d - a.d) / cl), share = dist(from, through) / (dist(from, through) + dist(through, to) || 1);
          let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (mid * mid * (3 - 2 * mid) < share) lo = mid; else hi = mid; }
          const durationMs = 160, leadMs = Math.min(150, this.frameMs);
          this.plan = { kind: held ? 'held' : 'punch', family, eventId: e.eventId, hand: target.hand, from, through, to, atMs: e.centerTimestampMs, durationMs, leadMs: +leadMs.toFixed(1), startMs: e.centerTimestampMs - lo * durationMs - leadMs };
        } else {
          const col = b.placement % 4, row = Math.floor(b.placement / 4);
          this.plan = { kind: 'swing', eventId: e.eventId, hand: b.hand, jx: col, jy: 2 - row, dir: this.direction(b), atMs: e.centerTimestampMs, durationMs: 360, lengthCells: 2.4 };
        }
        this.tick(); return this.plan;
      }
    };
    clearInterval(w.__swingTimer);
    w.__swingTimer = setInterval(() => w.__swing.tick(), 4);
  }, input);
}

/**
 * Autopilot for whole-song play: in the page, as soon as the previous swing / punch has finished, aim at the
 * next real target far enough ahead for a full motion (swing starts 180 ms before the note; a punch up to
 * ~310 ms before). Targets too close behind the previous motion are skipped (a person drops notes too).
 */
async function startAutopilot(game) {
  await game.evaluate((g) => {
    const w = /** @type {any} */ (window), s = w.__swing;
    const all = s.targets().slice().sort((a, b) => a.event.centerTimestampMs - b.event.centerTimestampMs);
    w.__auto = { aimed: 0, total: all.length, idx: 0 };
    clearInterval(w.__autoTimer);
    w.__autoTimer = setInterval(() => {
      const a = w.__auto; if (!g.xrPresentation?.calibration) return;
      const now = g.graph.audio.getClockSnapshot().positionSeconds * 1000, p = s.plan;
      if (p) { const end = p.kind === 'swing' ? p.atMs + p.durationMs / 2 : p.startMs + p.durationMs; if (now < end + 40) return; s.plan = null; s.rest(); }
      while (a.idx < all.length && all[a.idx].event.centerTimestampMs - (all[a.idx].kind === 'swing' ? 220 : 340) <= now) a.idx++;
      const t = all[a.idx]; if (!t) return;
      a.idx++; a.aimed++; s.aim(t);
    }, 8);
  });
}

const runStats = (game) => game.evaluate((g) => {
  const s = g.graph.gameplay.getSnapshot(), c = g.graph.audio.getClockSnapshot(), js = g.graph.gameplay.getJudgements().filter((x) => !x.shadow), counts = {};
  for (const x of js) counts[x.result] = (counts[x.result] ?? 0) + 1;
  const hits = js.filter((x) => x.result !== 'miss' && x.result !== 'ignored').length, misses = js.filter((x) => x.result === 'miss').length;
  return { state: s.session?.state ?? null, reason: s.session?.pauseReason ?? s.pauseReason ?? null, pos: +Number(c.positionSeconds ?? 0).toFixed(2), playing: c.playing ?? null, ended: c.ended ?? null, score: s.scorePartitions.reduce((sum, p) => sum + Number(p.score ?? 0), 0), xrScore: s.scorePartitions.filter((p) => String(p.partitionId).endsWith('|input:xr')).reduce((sum, p) => sum + Number(p.score ?? 0), 0), hits, misses, judged: js.length, counts, events: g.graph.content.getSnapshot().resolvedEvents?.length ?? 0, aimed: /** @type {any} */ (window).__auto?.aimed ?? 0, targets: /** @type {any} */ (window).__auto?.total ?? 0, hud: [...(g.graph.renderer.describe().xr.hud?.lines ?? [])].slice(0, 3), presenting: g.graph.renderer.describe().xr.presenting, error: g.lastError?.message ?? null };
});

/** Play in VR -> T-pose -> countdown -> playing, then drive the whole song (full) or sampleSeconds (sample). */
async function playInVr(R, song, mode, kind, sink, run) {
  const { page, game, sleep, shot, j } = R;
  const grips = (left, right) => page.evaluate(([l, r]) => { const d = /** @type {any} */ (window).__xrDevice; d.controllers.left.position.set(...l); d.controllers.right.position.set(...r); d.controllers.left.quaternion.set(0, 0, 0, 1); d.controllers.right.quaternion.set(0, 0, 0, 1); }, [left, right]);
  const playState = () => game.evaluate((g) => { const s = g.graph.gameplay.getSnapshot(), xr = g.graph.renderer.describe().xr; return { state: s.session?.state ?? null, purpose: s.session?.purpose ?? null, presenting: xr.presenting, hud: [...(xr.hud?.lines ?? [])], variant: g.graph.content.getSnapshot().selectedVariant?.rulesetId ?? null, input: g.sessionInputKind }; });

  const playButton = game.locator('[data-role="vr-play-button"]');
  await playButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  must(`${j} 4a Play in VR shown in the menu`, await playButton.isVisible(), (await playButton.textContent().catch(() => '')) ?? '', sink);
  await grips([-0.2, 1.0, -0.2], [0.2, 1.0, -0.2]);
  await playButton.click();
  await page.waitForFunction(() => { const g = /** @type {any} */ (document.querySelector('aero-game')); return g.graph.renderer.describe().xr.presenting && g.graph.gameplay.getSnapshot().session?.state === 'calibrating' && g.graph.renderer.describe().xr.hud.lines.length > 0; }, null, { timeout: 30000 }).catch(() => {});
  await sleep(500);
  let s = await playState();
  const calibratingOk = s.presenting && s.purpose === 'play' && s.input === 'xr' && RULESET_RE[mode].test(s.variant ?? '') && s.state === 'calibrating' && s.hud.join(' ').includes('T-pose');
  // On failure, say why: the XR session requests and their results, the clicked elements, the element's state.
  const diag = calibratingOk ? null : await game.evaluate((g) => ({ xr: /** @type {any} */ (window).__xrActivation, lastError: g.lastError ? { code: g.lastError.code ?? null, message: g.lastError.message ?? String(g.lastError) } : null, sessionStartRequested: g.sessionStartRequested ?? null, activeSessionAction: g.activeSessionAction ?? null, xrPresentation: Boolean(g.xrPresentation), menuOpen: g.menuOpen ?? null, lease: [...(g.leaseSnapshotForGameplay?.()?.resources ?? [])], status: (g.shadowRoot.querySelector('.status')?.textContent ?? '').trim().slice(0, 200) })).catch((e) => ({ diagError: String(e) }));
  if (diag) run.diagnostics = diag;
  must(`${j} 4b Play in VR (XR input) waits in calibrating with the T-pose prompt`, calibratingOk, JSON.stringify(s) + (diag ? ` diagnostics ${JSON.stringify(diag)}` : ''), sink);

  // Controller T-pose (IWER head at 1.6 m): arms out at 1.4 m, 1.6 m apart.
  await grips([-0.8, 1.4, -0.05], [0.8, 1.4, -0.05]);
  await page.waitForFunction(() => ['countdown', 'playing'].includes((/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state), null, { timeout: 10000 }).catch(() => {});
  s = await playState();
  must(`${j} 4c T-pose held: countdown`, s.state === 'countdown' || s.state === 'playing', JSON.stringify({ state: s.state, hud: s.hud }), sink);
  await installSwingDriver(game);
  await game.evaluate(() => /** @type {any} */ (window).__swing.rest());
  await page.waitForFunction(() => (/** @type {any} */ (document.querySelector('aero-game'))).graph.gameplay.getSnapshot().session?.state === 'playing', null, { timeout: 15000 }).catch(() => {});
  s = await playState();
  must(`${j} 4d playing with the in-world Score HUD`, s.state === 'playing' && /^Score/u.test(s.hud[0] ?? ''), JSON.stringify({ state: s.state, hud: s.hud }), sink);
  const forced = await game.evaluate((g) => ('forcedDifficultyPackageId' in g) ? { forced: g.forcedDifficultyPackageId, playing: g.graph.content.getSnapshot().packageId, note: g.adaptiveNote ?? null } : null);
  if (forced) must(`${j} 4e playing the forced chart (adaptive off)`, forced.forced != null && forced.playing === forced.forced, JSON.stringify(forced), sink);
  await startAutopilot(game);

  // Drive and watch. Full: until 'completed' (timeout duration + 60 s). Sample: sampleSeconds of song time.
  const startWall = Date.now(), startStats = await runStats(game);
  const durationS = song.durationSeconds ?? 600;
  const limitMs = kind === 'full' ? (durationS + 60) * 1000 : (sampleSeconds + 60) * 1000;
  let st = startStats, lastLog = 0, lastPos = st.pos, lastAdvanceWall = Date.now(), playingShot = null;
  while (Date.now() - startWall < limitMs) {
    await sleep(2000);
    st = await runStats(game);
    if (st.pos > lastPos + 0.05) { lastPos = st.pos; lastAdvanceWall = Date.now(); }
    if (!playingShot && st.state === 'playing' && st.pos - startStats.pos >= Math.min(10, sampleSeconds / 2)) playingShot = await shot(`${song.mapId}-${run.difficulty}-${mode}-playing.png`);
    if (Date.now() - lastLog >= 15000) { lastLog = Date.now(); log(`${j} t=${((Date.now() - startWall) / 1000).toFixed(0)}s song ${st.pos.toFixed(1)}/${durationS}s state ${st.state}${st.reason ? `(${st.reason})` : ''} score ${st.score} hits ${st.hits} misses ${st.misses} judged ${st.judged}/${st.events} aimed ${st.aimed}/${st.targets}`); }
    if (st.state === 'completed') break;
    if (kind === 'sample' && st.pos - startStats.pos >= sampleSeconds) break;
    if (st.state !== 'playing' && st.state !== 'countdown') { log(`${j} session left playing: ${JSON.stringify({ state: st.state, reason: st.reason, pos: st.pos, hud: st.hud, presenting: st.presenting, error: st.error })}`); break; }
    if (Date.now() - lastAdvanceWall > 30000) { log(`${j} song clock stuck at ${st.pos}s for 30 s: ${JSON.stringify(st)}`); break; }
  }
  await game.evaluate(() => { const w = /** @type {any} */ (window); clearInterval(w.__autoTimer); if (w.__swing) { w.__swing.plan = null; w.__swing.rest(); } }).catch(() => {});
  if (!playingShot) playingShot = await shot(`${song.mapId}-${run.difficulty}-${mode}-playing.png`).catch(() => null);
  await sleep(kind === 'full' ? 1500 : 300);
  st = await runStats(game);
  run.screenshots.push(playingShot);
  if (kind === 'full') run.screenshots.push(await shot(`${song.mapId}-${run.difficulty}-${mode}-end.png`));
  Object.assign(run, { score: st.score, xrScore: st.xrScore, hits: st.hits, misses: st.misses, judged: st.judged, events: st.events, judgementCounts: st.counts, aimed: st.aimed, targets: st.targets, finalState: st.state, finalReason: st.reason, songSeconds: +(st.pos - startStats.pos).toFixed(1), songEndPosition: st.pos, playWallSeconds: +((Date.now() - startWall) / 1000).toFixed(1), finalHud: st.hud });
  const summaryLine = JSON.stringify({ state: st.state, reason: st.reason, pos: st.pos, score: st.score, hits: st.hits, misses: st.misses, judged: `${st.judged}/${st.events}`, counts: st.counts });
  if (kind === 'full') must(`${j} 5a full song reaches session.state 'completed' at 1x realtime`, st.state === 'completed', `${summaryLine} after ${run.playWallSeconds} s`, sink);
  else must(`${j} 5a played ${sampleSeconds} s of real playing time`, st.pos - startStats.pos >= sampleSeconds - 0.5 && (st.state === 'playing' || st.state === 'completed'), `${summaryLine} after ${run.playWallSeconds} s`, sink);
  must(`${j} 5b at least one scored hit and score > 0`, st.hits >= 1 && st.score > 0, `hits ${st.hits} misses ${st.misses} score ${st.score} (xr ${st.xrScore})`, sink);
}

// ---------- main ----------
const runStartedAt = new Date();
const summary = { target: url, playlist: playlistId, maps: mapsArg, modes, sampleSeconds, startedAt: runStartedAt.toISOString(), finishedAt: null, oracle: null, playlistInfo: null, songs: [] };
const summaryPath = path.join(outDir, 'summary.json');
const saveSummary = () => writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + '\n');
console.log(`target ${url}; ${playlistId ? `playlist ${playlistId}` : `maps ${mapsArg?.join(',')}`}; modes ${modes.join(',')}; sample ${sampleSeconds} s; out ${rel(outDir)}`);

let songList = [];
try {
  if (playlistId) { const pl = await playlistSongs(playlistId); summary.playlistInfo = { title: pl.title, theme: pl.theme, status: pl.status }; songList = pl.songs; step(`playlist ${playlistId} read from the admin API`, pl.songs.length > 0, `${pl.songs.length} songs: ${pl.songs.map((s) => `${s.mapId} ${s.title ?? ''}`).join(' | ')}`); }
  else songList = mapsArg.map((mapId) => ({ provider: 'beatsaver', mapId, title: null, seconds: null }));
} catch (error) { step('setup playlist', false, error instanceof Error ? error.message : String(error)); }

if (flag('api-only') !== undefined) {
  // Light, network-only: write the API package check per map for a later --api-results run on another machine.
  const outFile = typeof flag('api-only') === 'string' ? String(flag('api-only')) : path.join(outDir, 'api-results.json');
  const results = {};
  for (const entry of songList) results[entry.mapId] = await apiPackageCheck(entry.mapId, []);
  writeFileSync(outFile, `${JSON.stringify(results, null, 2)}\n`);
  console.log(`ORACLE playlist-review-api ${Object.values(results).every((r) => r.pass) ? 'PASS' : 'FAIL'} (${Object.keys(results).length} maps; ${outFile})`);
  process.exit(Object.values(results).every((r) => r.pass) ? 0 : 1);
}
const browser = await chromium.launch({ headless: flag('headed') !== true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
try {
  for (const [songIndex, entry] of songList.entries()) {
    const song = { mapId: entry.mapId, provider: entry.provider, title: entry.title, name: null, durationSeconds: entry.seconds ?? null, queries: [], apiCheck: null, inGameDifficulties: null, hardest: null, steps: [], runs: [] };
    summary.songs.push(song);
    console.log(`=== song ${songIndex + 1}/${songList.length}: ${song.mapId} ${song.title ?? ''} ===`);
    if (song.provider && song.provider !== 'beatsaver') { step(`${song.mapId} provider is beatsaver`, false, String(song.provider), song.steps); saveSummary(); continue; }
    // BeatSaver metadata (real network): name for the in-game search and the song duration.
    try {
      const meta = await (await fetch(`https://api.beatsaver.com/maps/id/${song.mapId}`)).json();
      song.name = meta.name ?? null; song.durationSeconds = meta.metadata?.duration ?? song.durationSeconds;
      const md = meta.metadata ?? {};
      song.queries = [...new Set([md.songName, md.songAuthorName && md.songName ? `${md.songAuthorName} ${md.songName}` : null, meta.name, song.mapId].filter(Boolean))];
      step(`${song.mapId} BeatSaver metadata`, Boolean(song.name), `${song.name}; ${song.durationSeconds} s; queries ${JSON.stringify(song.queries)}`, song.steps);
    } catch (error) { song.queries = [song.title, song.mapId].filter(Boolean); step(`${song.mapId} BeatSaver metadata`, false, error instanceof Error ? error.message : String(error), song.steps); }

    song.apiCheck = await apiPackageCheck(song.mapId, song.steps);
    saveSummary();

    // Run plan: the hardest first (resolved after the first import), full in each mode; then samples.
    const planned = modes.map((mode) => ({ difficulty: 'HARDEST', mode, kind: 'full' }));
    for (let i = 0; i < planned.length; i++) {
      const p = planned[i];
      const t0 = Date.now();
      const run = { difficulty: p.difficulty, mode: p.mode, kind: p.kind, pass: false, steps: [], screenshots: [], score: null, hits: null, misses: null, wallSeconds: null, pageErrors: [], consoleErrors: [] };
      const R = await openRun(browser, `${song.mapId} ${p.difficulty} ${p.mode}`);
      const failsBefore = results.filter((r) => !r.pass).length;
      try {
        await openAndImport(R, song, run.steps);
        const lib = await libraryDifficulties(R.game);
        const inGame = lib.entries.map((e) => ({ ...e, name: standardName(e.difficultyId ?? e.label) }));
        if (!song.inGameDifficulties) {
          song.inGameDifficulties = inGame.map((e) => e.name);
          const apiList = song.apiCheck?.difficulties?.length ? song.apiCheck.difficulties : song.inGameDifficulties;
          const both = STANDARD.filter((d) => apiList.includes(d) && song.inGameDifficulties.includes(d));
          song.hardest = both[both.length - 1] ?? null;
          log(`${song.mapId} difficulties: api ${JSON.stringify(song.apiCheck?.difficulties)} in-game ${JSON.stringify(inGame.map((e) => `${e.name}(${e.difficultyId}|${e.label})`))} -> hardest ${song.hardest}`);
          must(`${song.mapId} hardest difficulty offered by both the API package and the in-game library`, song.hardest !== null, `api ${JSON.stringify(apiList)} in-game ${JSON.stringify(song.inGameDifficulties)}`, song.steps);
          // Samples: the difficulties the in-game BeatSaver import offers (the map's own), other than the hardest.
          // API-only difficulties are generated charts the package check verified; no user path plays them today.
          song.apiOnlyDifficulties = apiList.filter((d) => !song.inGameDifficulties.includes(d));
          for (const d of song.apiOnlyDifficulties) info(`${song.mapId} ${d}: api-only, verified by the package check, not playable via the current user path`, song.steps);
          for (const d of STANDARD.filter((x) => song.inGameDifficulties.includes(x))) if (d !== song.hardest) for (const mode of modes) planned.push({ difficulty: d, mode, kind: 'sample' });
        }
        if (p.difficulty === 'HARDEST') p.difficulty = song.hardest;
        run.difficulty = p.difficulty;
        R.j = `${song.mapId} ${p.difficulty} ${p.mode} ${p.kind}`;
        console.log(`--- run ${i + 1}/${planned.length}: ${R.j} ---`);
        const entryLib = inGame.find((e) => e.name === p.difficulty);
        must(`${R.j} 2c difficulty ${p.difficulty} offered in the in-game library`, Boolean(entryLib), JSON.stringify(inGame.map((e) => e.name)), run.steps);
        await chooseDifficultyAndMode(R, entryLib, p.mode, run.steps);
        await playInVr(R, song, p.mode, p.kind, run.steps, run);
        step(`${R.j} 6 no page errors`, R.pageErrors.length === 0, R.pageErrors.slice(0, 3).join(' | '), run.steps);
      } catch (error) {
        if (!(error instanceof StepFailure)) step(`${R.j} unexpected error`, false, error instanceof Error ? error.stack?.split('\n').slice(0, 3).join(' | ') : String(error), run.steps);
        await R.shot(`${song.mapId}-${run.difficulty}-${p.mode}-failure.png`).then((s) => run.screenshots.push(s), () => {});
        if (song.hardest === null && p.difficulty === 'HARDEST' && i === 0) log(`${song.mapId} could not resolve the in-game difficulties on the first run; the next run retries`);
      } finally {
        run.pageErrors = R.pageErrors.slice(0, 20); run.consoleErrors = R.consoleErrors.slice(0, 20);
        if (R.consoleErrors.length) log(`${R.j} console errors (${R.consoleErrors.length}): ${R.consoleErrors.slice(0, 2).join(' | ')}`);
        await R.page.evaluate(() => { const w = /** @type {any} */ (window); clearInterval(w.__swingTimer); clearInterval(w.__autoTimer); }).catch(() => {});
        await R.context.close();
        run.wallSeconds = +((Date.now() - t0) / 1000).toFixed(1);
        run.pass = results.filter((r) => !r.pass).length === failsBefore;
        song.runs.push(run);
        console.log(`  run ${R.j}: ${run.pass ? 'PASS' : 'FAIL'} in ${run.wallSeconds} s (score ${run.score}, hits ${run.hits}, misses ${run.misses}, song ${run.songSeconds ?? '?'} s)`);
        saveSummary();
      }
    }
  }
} finally {
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  const runs = summary.songs.flatMap((s) => s.runs);
  const oracle = `ORACLE playlist-review ${failed.length === 0 && runs.length > 0 ? 'PASS' : 'FAIL'} (${results.length - failed.length}/${results.length} steps; ${summary.songs.length} songs; ${runs.filter((r) => r.pass).length}/${runs.length} runs; ${playlistId ? `playlist ${playlistId}` : `maps ${mapsArg?.join(',')}`}; modes ${modes.join(',')}; target ${url}; ${((Date.now() - runStartedAt.getTime()) / 60000).toFixed(1)} min${failed.length ? `; failed: ${failed.map((r) => r.name).slice(0, 12).join(', ')}${failed.length > 12 ? ', ...' : ''}` : ''})`;
  summary.finishedAt = new Date().toISOString(); summary.oracle = oracle;
  saveSummary();
  console.log(`summary ${rel(summaryPath)}`);
  console.log(oracle);
  process.exit(failed.length === 0 && runs.length > 0 ? 0 : 1);
}
