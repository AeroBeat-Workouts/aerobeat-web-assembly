// Import-only private build: native controls + real IWER input, never seeded PBs.
// Parent owns the URL, BrowserServer, build and hardware. This script never launches.
// R9 job813: chooser timed out after entering XR (flat HTML click unreachable),
// and its unobserved promise escaped catch. Keep HTML actions flat + pair promises.
// Native browser execution of this repaired order remains the parent's next check.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { installGhostXrRecordingDriver, exportCurrentGhostRecording } from './ghosts-recording-driver.mjs';
import { installGhostFrameObserver, summarizeGhostReplayVisibility } from './ghosts-frame-observer.mjs';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning, isExpectedColliderOverlayVertexWarning } from './readpixels-console-policy.js';

const arg = name => {
 const i = process.argv.indexOf(`--${name}`);
 return process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? (i < 0 ? undefined : process.argv[i + 1]);
};
if (process.argv.includes('--help')) {
 console.log('AEROBEAT_E2E_BROWSER_WS=<assigned Playwright BrowserServer WS> node scripts/e2e-ghosts-private.mjs --url=<import-only-private-build> --out=<evidence-directory> --mode=flow|boxing');
 console.log('Generates an owned 12s Beat Saber ZIP (Python3 stdlib), uploads via real file chooser, completes native XR Play and replays its real saved PB. No browser/server launch, seed/store writes, forced score, auth override or runtime start. Software IWER is NOT physical Quest proof. Optional AEROBEAT_QA_REPO and AEROBEAT_IWER select existing installed dependencies.');
 process.exit(0);
}
const url = arg('url'), mode = arg('mode') ?? 'flow';
assert.ok(url && /^https?:\/\//u.test(url), 'Supply --url=<actual private build>');
assert.ok(['flow', 'boxing'].includes(mode), '--mode=flow|boxing');
const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
assert.ok(ws, 'Assigned AEROBEAT_E2E_BROWSER_WS required; never launch a browser');
const out = path.resolve(arg('out') ?? `.tmp/ghosts-private-${mode}`);
mkdirSync(out, { recursive: true });
const result = { pass: false, url, mode, input: 'xr', startedAt: new Date().toISOString(), checks: [], snapshots: [], screenshots: [], errors: [], expectedConsole: [], limitation: 'Software IWER Meta Quest 2; not physical Quest, hardware GPU, anatomical silhouette or performance acceptance.' };
const check = (name, pass, detail = null) => { result.checks.push({ name, pass: Boolean(pass), detail }); assert.ok(pass, name); console.log(`PASS ${name}`); };
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
let browser, context, page, game;
const snap = async name => {
 const value = await game.evaluate(g => {
  const s = g.graph.gameplay.getSnapshot(), r = g.graph.renderer, a = r.ghostActor, d = window.__xrDevice;
  const v = p => p ? { x: p.x, y: p.y, z: p.z, ...('w' in p ? { w: p.w } : {}) } : null;
  const entity = p => ({ name: p.name, p: v(p.getLocalPosition()), q: v(p.getLocalRotation()) });
  return { ghostFrameTrace: window.__ghostFrameObservation?.trace ?? [], ghostFrameObservationCalls: window.__ghostFrameObservation?.calls ?? 0, state: s.session.state, purpose: s.session.purpose, songMs: s.session.timelinePositionMs, clock: g.graph.audio.getClockSnapshot(), score: s.scorePartitions?.[0]?.score ?? null, judgements: s.judgements.length, input: g.sessionInputKind, packageId: g.graph.content.getSnapshot().packageId, variant: g.graph.content.getSnapshot().selectedVariant, key: g.ghostRunKey, eligible: g.ghostRunEligible, dirty: g.adaptiveContentDirty, setup: g.activeSessionSetup, ghostMode: g.ghost.mode, ghostStatus: g.ghost.status, ghost: a?.describe(), wrists: a?.wrists?.map(entity), head: a?.parts?.filter(p => p.name === 'ghost-head').map(entity), equipment: g.currentEquipmentPoses, device: { head: { p: v(d.position), q: v(d.quaternion) }, hands: Object.fromEntries(['left', 'right'].map(h => [h, { p: v(d.controllers[h].position), q: v(d.controllers[h].quaternion) }])) }, lastError: g.lastError?.message ?? null, route: window.__integration.round5.route, screen: window.__integration.menu.screen.id };
 });
 result.snapshots.push({ name, ...value }); return value;
};
const shot = async name => { const file = path.join(out, `${name}.png`); await page.screenshot({ path: file, animations: 'disabled' }); result.screenshots.push(file); };
const stateIs = async state => page.waitForFunction(s => document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state === s, state, { timeout: 90000 });
// Same native kit projection/dwell and XR ray+trigger as e2e-ghosts-ingame.
// Legacy Library/results use their real hit planes, never callbacks or route writes.
const select = async (key, legacy = false) => {
 await page.waitForFunction(({ key, legacy }) => {
  const x = window.__integration, m = x?.menu;
  if (!m || m.moving) return false;
  if (legacy) return m.targets.some(p => p.name === key && p.visible && !p.handle?.disabled);
  return [...(x.round5.kit?.items ?? [])].some(p => p.key === key && p.alive && !p.removing && !p.hidden && p.show >= .99 && p.want === 1 && !p.disabled && (typeof p.onSelect !== 'function' || p.target?.live === true));
 }, { key, legacy });
 const target = await page.evaluate(({ key, legacy }) => {
  const x = window.__integration, m = x.menu;
  const p = legacy ? m.targets.find(p => p.name === key) : [...x.round5.kit.items].find(p => p.key === key && p.alive && !p.removing && !p.hidden);
  const node = legacy ? p.hit : p.root, pos = node.getPosition(), c = m.app.graphicsDevice.canvas, b = c.getBoundingClientRect(), v = m.context.camera.camera.worldToScreen(pos);
  return { id: legacy ? key : p.id, vr: m.xr.active, pos: { x: pos.x, y: pos.y, z: pos.z }, x: b.left + v.x * b.width / c.width, y: b.top + v.y * b.height / c.height };
 }, { key, legacy });
 if (!target.vr) {
  assert.ok(target.x > 0 && target.y > 0 && target.x < 1440 && target.y < 1200, `Native ${key} must be in viewport`);
  await page.mouse.move(target.x, target.y);
  await page.waitForFunction(({ id, legacy }) => {
   const x = window.__integration;
   const p = legacy ? x.menu.targets.find(p => p.name === id) : [...x.round5.kit.items].find(p => p.id === id);
   return !p || (legacy ? !p.visible || p.flash > 0 : p.removing || p.flash > 0);
  }, { id: target.id, legacy }, { timeout: 6000 });
  await page.mouse.move(20, 20);
 } else {
  await page.evaluate(() => { const c = window.__xrDevice.controllers.right; c.updateButtonValue('trigger', 0); c.quaternion.set(0, 1, 0, 0); });
  await page.waitForTimeout(200);
  await page.evaluate(t => {
   const m = window.__integration.menu, d = window.__xrDevice, c = d.controllers.right, R = m.context.camera.parent.getPosition(), h = d.position;
   c.position.set(h.x + .18, h.y - .35, h.z - .25);
   const dx = t.pos.x - R.x - c.position.x, dy = t.pos.y - R.y - c.position.y, dz = t.pos.z - R.z - c.position.z, L = Math.hypot(dx, dy, dz), q = [dy / L, -dx / L, 0, 1 - dz / L], n = Math.hypot(...q);
   c.quaternion.set(...q.map(v => v / n));
  }, target);
  await page.waitForFunction(id => window.__integration.menu.hands.targets.find(t => t.name === id)?.hovered === true, target.id);
  await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 1));
  try { await page.waitForTimeout(750); }
  finally { await page.evaluate(() => window.__xrDevice.controllers.right.updateButtonValue('trigger', 0)); }
 }
 await page.waitForTimeout(350);
};
const button = async name => {
 await page.evaluate(n => window.__xrDevice.controllers.right.updateButtonValue(n, 1), name);
 await page.waitForTimeout(250);
 await page.evaluate(n => window.__xrDevice.controllers.right.updateButtonValue(n, 0), name);
};
const tpose = async () => page.evaluate(mode => {
 const d = window.__xrDevice;
 if (mode === 'boxing') {
  const poses = window.__vrBoxing.tposeGrips(window.__vrBoxing.athlete(d.position.y / .936));
  for (const h of ['left', 'right']) { const p = poses[h].position; d.controllers[h].position.set(d.position.x + p.x, p.y, d.position.z + .08 + p.z); d.controllers[h].quaternion.set(0, 0, 0, 1); }
 } else { d.controllers.left.position.set(-.8, 1.4, -.05); d.controllers.right.position.set(.8, 1.4, -.05); for (const h of ['left', 'right']) d.controllers[h].quaternion.set(0, 0, 0, 1); }
}, mode);
// Read only the real normal-game IndexedDB record. No schema creation or writes.
const storedPB = async key => page.evaluate(async key => {
 const db = await new Promise((resolve, reject) => { const r = indexedDB.open('aerobeat-ghost-best-v1'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); r.onupgradeneeded = () => { r.transaction.abort(); reject(Error('Normal game never created PB storage')); }; });
 try {
  const record = await new Promise((resolve, reject) => { const tx = db.transaction('bests', 'readonly'), r = tx.objectStore('bests').get(key); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  if (!record) return null;
  const bytes = await record.blob.arrayBuffer(), sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(v => v.toString(16).padStart(2, '0')).join('');
  return { key: record.key, score: record.score, metadata: record.metadata, bytes: bytes.byteLength, sha256: sha };
 } finally { db.close(); }
}, key);

try {
 // All synthetic music/chart bytes are local test input, never product assets.
 const zip = path.join(out, 'owned-ghosts-12s.zip');
 execFileSync('python3', ['-c', `import io,json,math,struct,wave,zipfile,sys,zlib
rate=22050; duration=12
b=io.BytesIO()
with wave.open(b,'wb') as w:
 w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
 w.writeframes(b''.join(struct.pack('<h',int(3500*math.sin(2*math.pi*220*i/rate)*min(1,i/1000,(duration*rate-i)/1000))) for i in range(duration*rate)))
info={'_version':'2.0.0','_songName':'Owned Ghosts 12s','_songSubName':'Synthetic test input','_songAuthorName':'AeroBeat QA','_levelAuthorName':'AeroBeat QA','_beatsPerMinute':120,'_songTimeOffset':0,'_shuffle':0,'_shufflePeriod':0.5,'_previewStartTime':0,'_previewDuration':12,'_songFilename':'tone.wav','_coverImageFilename':'cover.png','_environmentName':'DefaultEnvironment','_difficultyBeatmapSets':[{'_beatmapCharacteristicName':'Standard','_difficultyBeatmaps':[{'_difficulty':'Easy','_difficultyRank':1,'_beatmapFilename':'Easy.dat','_noteJumpMovementSpeed':10,'_noteJumpStartBeatOffset':0}]}]}
chart={'_version':'2.0.0','_notes':[{'_time':t,'_lineIndex':1+(i%2),'_lineLayer':1,'_type':i%2,'_cutDirection':1} for i,t in enumerate(range(4,19,2))],'_obstacles':[],'_events':[]}
def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
png=b'\\x89PNG\\r\\n\\x1a\\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1,1,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b'\\x00\\x00\\xcc\\xdd'))+chunk(b'IEND',b'')
with zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED) as z:
 z.writestr('Info.dat',json.dumps(info)); z.writestr('Easy.dat',json.dumps(chart)); z.writestr('tone.wav',b.getvalue()); z.writestr('cover.png',png)
`, zip], { stdio: 'pipe' });
 result.inputZip = { path: zip, sha256: digest(readFileSync(zip)), durationSeconds: 12, authoredSyntheticAudio: true };
 const qa = process.env.AEROBEAT_QA_REPO ?? '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly';
 const require = createRequire(path.join(qa, 'package.json')), { chromium } = require('playwright');
 const iwer = readFileSync(process.env.AEROBEAT_IWER ?? path.resolve(qa, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'), 'utf8');
 const kin = readFileSync(new URL('./vr-boxing-kinematics.js', import.meta.url), 'utf8').replace(/^export /gmu, '');
 browser = await chromium.connect(ws);
 context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
 page = await context.newPage(); page.setDefaultTimeout(30000); game = page.locator('aero-game');
 page.on('pageerror', e => result.errors.push({ type: 'pageerror', message: e.message }));
 page.on('requestfailed', r => result.errors.push({ type: 'requestfailed', url: r.url(), reason: r.failure()?.errorText }));
 page.on('response', r => { if (r.status() >= 400) result.errors.push({ type: 'http', url: r.url(), status: r.status() }); });
 page.on('console', m => {
  if (!['warning', 'error'].includes(m.type())) return;
  const l = m.location(), row = { type: m.type(), text: m.text(), location: l };
  // Reuse the exact local-assets Canvas2D performance advisory classification
   // already used by e2e-ghost-play and e2e-ghosts-ingame. Keep it in the report.
   const canvasReadbackHint = m.type() === 'warning' && m.text() === 'Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true. See: https://html.spec.whatwg.org/multipage/canvas.html#concept-canvas-will-read-frequently' && l.url.startsWith(new URL('assets/', url).href);
   const expected = canvasReadbackHint || isExpectedReadPixelsWarning(m.type(), m.text(), l.url, l.lineNumber, l.columnNumber, url) || isExpectedPlaycanvasMeshWarning(m.type(), m.text()) || isExpectedColliderOverlayVertexWarning(m.type(), m.text(), l.url);
  (expected ? result.expectedConsole : result.errors).push(row);
 });
 await page.addInitScript({ content: `${iwer};window.__xrDevice=new IWER.XRDevice(IWER.metaQuest2);window.__xrDevice.installRuntime({forceInstall:true});window.__vrBoxing=(()=>{${kin};return{athlete,tposeGrips,punchMotion,bodyToGrip};})();` });
 const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
 check('actual private entry HTTP success', response?.ok());
 await page.waitForFunction(() => window.__integration?.game?.graph && !document.querySelector('[data-role=ghost-review-import]')?.disabled, null, { timeout: 180000 });
 result.build = await page.evaluate(() => ({ build: window.__integration.build, theme: window.__integration.registry.current().id, modules: [...document.querySelectorAll('script[type=module][src]')].map(e => e.src) }));
 check('normal shared Aqua host and default personal best, no bundled library', await game.evaluate(g => g.ghost.mode === 'personal_best' && g.libraryView.collections.length === 0) && result.build.theme === 'frutiger-aqua', result.build);
 check('passive facade and actor observers installed before native Play', await game.evaluate(installGhostFrameObserver));
 await shot('private-ready');
 // HTML controls are user-reachable only while flat, never in immersive XR.
 check('flat page controls before XR', await page.evaluate(() => !window.__integration.menu.xr.active));
 const surfaceButton = page.getByRole('button', { name: /^Ghost surface:/ });
 for (const [label, pressed] of [['Shader', 'true'], ['Particles', 'false']]) {
  await surfaceButton.click();
  check(`flat visible page button reversibly selects ${label}`, await surfaceButton.getAttribute('aria-pressed') === pressed && (await surfaceButton.textContent()).includes(label));
  await shot(`flat-page-${label.toLowerCase()}`);
 }
 // Observe both promises immediately so either failure reaches catch/finally.
 const [chooser] = await Promise.all([
  page.waitForEvent('filechooser'),
  page.getByRole('button', { name: 'Import local ZIP', exact: true }).click()
 ]);
 await chooser.element().setInputFiles(zip);
 await page.waitForFunction(() => document.querySelector('#ghost-review-controls output')?.textContent.startsWith('Imported.') || document.querySelector('#ghost-review-controls output')?.textContent.startsWith('Import failed:'), null, { timeout: 180000 });
 const importStatus = await page.locator('#ghost-review-controls output').textContent();
 check('real local ZIP picker and importer succeeded', importStatus.startsWith('Imported.'), importStatus);
 const item = await page.evaluate(() => window.__integration.libraryPlace().items.findIndex(i => i.title === 'Owned Ghosts 12s' && i.collectionId));
 check('owned imported chart in native Library', item >= 0, item); await shot('imported-setup');
 check('actual flat import preserves normal Setup layer', await page.evaluate(() => !window.__integration.menu.xr.active && window.__integration.round5.route === 'setup'));
 await select('setup-vr'); await select('enter-vr');
 await page.waitForFunction(() => window.__integration.menu.xr.active);
 await page.evaluate(() => { window.__xrDevice.position.set(0, 1.6, 0); window.__xrDevice.quaternion.set(0, 0, 0, 1); });
 await page.waitForTimeout(1200); await select('enter-vr');
 await page.waitForFunction(() => window.__integration.round5.route === 'home' && !window.__integration.menu.moving);
 await select('daily'); await select(`mode-${mode}`); await select('back');
 check('mode selected through native preview', await game.evaluate((g, mode) => g.lastGameplayRulesetId?.startsWith(mode === 'boxing' ? 'boxing_' : 'flow_'), mode));
 // Home Library requires sign-in. Use the existing normal guest route.
 await select('strip-settings'); await select('settings-more'); await select('more-library');
 await page.waitForFunction(() => window.__integration.menu.screen.id === 'library' && !window.__integration.menu.moving);
 await select(`bubble-${item + 1}`, true);
 await page.waitForFunction(() => document.querySelector('aero-game').sessionInputKind === 'xr' && document.querySelector('aero-game').graph.renderer.describe().xr.presenting);
 await tpose();
 await page.waitForFunction(() => ['countdown', 'playing'].includes(document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state), null, { timeout: 60000 });
 await installGhostXrRecordingDriver(game); await stateIs('playing');
 const first = await snap('first-playing');
 check('first Play input/mode and strict eligible key', first.purpose === 'play' && first.input === 'xr' && first.variant?.mode === mode && first.key && first.eligible && !first.dirty, first);
 await page.waitForFunction(() => document.querySelector('aero-game').ghost.status === 'No matching personal best yet');
 const absent = await snap('first-no-ghost');
 check('no matching ghost on first genuine run', !absent.ghost?.visible && absent.ghostStatus === 'No matching personal best yet'); await shot('first-no-matching-ghost');
 const began = Date.now();
 await page.waitForFunction(() => window.__integration.state.lastResult?.end === 'completed', null, { timeout: 90000 });
 await game.evaluate(g => g.ghost.saveTail);
 const exported = await exportCurrentGhostRecording(game), completed = await snap('first-completed'), retained = await storedPB(first.key);
 const bytes = Buffer.from(exported.bytes); writeFileSync(path.join(out, 'actual-first-run.abxc.gz'), bytes);
 result.completed = { score: exported.score, compatibleIdentity: exported.compatibleIdentity, recordingBytes: bytes.length, sha256: digest(bytes), retained, wallMs: Date.now() - began };
 check('real completed result retains actual score including genuine zero', Number.isFinite(exported.score) && exported.score >= 0 && retained?.score === exported.score && completed.score === exported.score && retained.metadata?.completed === true, result.completed);
 check('normal PB bytes equal actual first completed recording', retained.key === first.key && retained.bytes === bytes.length && retained.sha256 === digest(bytes), result.completed);
 await shot('first-completed-results');
 await page.waitForFunction(() => window.__integration.menu.screen.id === 'results' && !window.__integration.menu.moving);
 await select('bubble-1', true); await tpose(); await stateIs('playing');
 // Stop only the emulated motion producer; keep actual device poses held for input invariance.
 await page.evaluate(() => clearInterval(window.__ghostSwingTimer));
 await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return g.ghost.status === 'Personal best ready' && g.graph.renderer.ghostActor?.visible; }, null, { timeout: 30000 });
 const replay = await snap('replay');
 check('same-key replay uses the real recorded PB', replay.key === first.key && replay.packageId === first.packageId && replay.variant.mode === mode && replay.input === 'xr' && replay.eligible && !replay.dirty && JSON.stringify(replay.setup) === JSON.stringify(first.setup) && replay.ghostStatus === 'Personal best ready', replay);
 // Retain references only for identity observation, never replace an actor or frame.
 await game.evaluate(g => { window.__privateGhostIdentity = { actor: g.graph.renderer.ghostActor, surface: g.graph.renderer.ghostActor.surface }; });
 const style = async (next, via, paused) => {
  const before = await snap(`${paused ? 'paused' : 'playing'}-${via}-${next}-before`);
  // In immersive XR only actual controller axes are user-reachable. The flat
  // page button was exercised before import; never force-click it through XR.
  await page.evaluate(x => window.__xrDevice.controllers.left.updateAxes('thumbstick', x, 0), next === 'shader' ? 1 : -1);
  try {
   await page.waitForFunction(next => document.querySelector('aero-game').graph.renderer.ghostActor.describe().style === next, next, { timeout: 5000 });
  } finally { await page.evaluate(() => window.__xrDevice.controllers.left.updateAxes('thumbstick', 0, 0)); }
  const after = await snap(`${paused ? 'paused' : 'playing'}-${via}-${next}`);
  check(`${paused ? 'paused' : 'playing'} ${via} selects ${next} on actual shared skin`, await game.evaluate(g => { const o = window.__privateGhostIdentity, a = g.graph.renderer.ghostActor; return a === o.actor && a.surface === o.surface; }) && after.ghost.visible && after.ghost.style === next && after.ghost.bodyDrawCalls === 1 && after.ghost.bodyBoneCount > 0 && after.ghost.bodyTextureCount === 0, after.ghost);
  check(`${paused ? 'paused' : 'playing'} ${via} raw hands/head unchanged`, JSON.stringify(before.device) === JSON.stringify(after.device) && JSON.stringify(before.equipment) === JSON.stringify(after.equipment));
  if (paused) check(`paused ${via} song clock and recorded tool/head pose freeze`, Math.abs(after.songMs - before.songMs) < 1 && !after.clock.playing && JSON.stringify(before.wrists) === JSON.stringify(after.wrists) && JSON.stringify(before.head) === JSON.stringify(after.head));
  await shot(`${paused ? 'paused' : 'playing'}-${via}-${next}`);
 };
 await style('shader', 'axes', false); await style('particles', 'axes', false);
 await button('b-button'); await stateIs('paused_manual');
 check('normal B pauses', (await snap('paused')).state === 'paused_manual');
 await page.waitForTimeout(400);
 await style('shader', 'axes', true); await style('particles', 'axes', true);
 const freeze = await snap('freeze-start'); await page.waitForTimeout(600); const frozen = await snap('freeze-end');
 check('pause song-clock freeze across wall time', Math.abs(freeze.songMs - frozen.songMs) < 1 && !frozen.clock.playing);
 await button('a-button'); await stateIs('playing'); check('normal A resumes', true);
 await button('b-button'); await stateIs('paused_manual');
 await button('thumbstick');
 await page.waitForFunction(() => { const g = document.querySelector('aero-game'); return ['paused_tracking', 'calibrating'].includes(g.graph.gameplay.getSnapshot().session.state) && g.graph.renderer.describe().xr.hud.lines.join(' ').includes('T-pose'); }, null, { timeout: 10000 });
 check('normal stick press requests recalibration, not a style action', true);
 await tpose(); await stateIs('playing');
 const final = await snap('final');
 check('retained first PB remains unchanged during replay', JSON.stringify(await storedPB(first.key)) === JSON.stringify(retained));
 check('no actual game/browser errors', result.errors.length === 0 && !final.lastError, result.errors);
 result.replayVisibility = summarizeGhostReplayVisibility(result.snapshots);
 check('retained real replay calls have no unexpected playing-null or invisible frame after first visibility', result.replayVisibility.replayPlayingRows > 0 && result.replayVisibility.unexpected.length === 0, result.replayVisibility);
 result.pass = true;
} catch (error) {
 result.failure = { message: error.message, stack: error.stack }; process.exitCode = 1;
 console.error(`FAIL ${error.message}`);
 if (page) {
  // A pre-Play entry failure has no actor frame yet; retain native route/state.
  try { result.failure.nativeEntry = await page.evaluate(() => { const i=window.__integration,g=document.querySelector('aero-game');return {route:i?.round5?.route,screen:i?.menu?.screen?.id,moving:i?.menu?.moving,menuXr:i?.menu?.xr?.active,input:g?.sessionInputKind,session:g?.graph?.gameplay?.getSnapshot()?.session,rendererXr:g?.graph?.renderer?.describe()?.xr,lastError:g?.lastError?.message??null}; }); } catch(e) { result.failure.nativeEntryError=e.message; }
  try { result.failure.ghostFrameTrace = await page.evaluate(() => window.__ghostFrameObservation?.trace ?? []); } catch {}
  try { if (game) await snap('failure'); await shot('failure'); } catch {}
 }
} finally {
 if (page) await page.evaluate(() => clearInterval(window.__ghostSwingTimer)).catch(() => {});
 if (context) await context.close();
 if (browser) await browser.close(); // disconnect from parent BrowserServer, never stop it
 result.finishedAt = new Date().toISOString();
 writeFileSync(path.join(out, 'result.json'), JSON.stringify(result, null, 2) + '\n');
}
