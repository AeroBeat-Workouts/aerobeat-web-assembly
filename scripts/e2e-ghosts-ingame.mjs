// Actual private review build: normal import/mode/VR controls, bundled numeric ghosts.
// A remote browser is used only under the Coordinator's assigned Spark claim.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { isExpectedReadPixelsWarning, isExpectedPlaycanvasMeshWarning, isExpectedColliderOverlayVertexWarning } from './readpixels-console-policy.js';
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const url = arg('url'), out = path.resolve(arg('out') ?? 'design/ghosts/evidence/ingame-local');
assert.ok(url && /^https?:\/\//u.test(url), 'Supply actual --url');
const qa = process.env.AEROBEAT_QA_REPO ?? '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly';
const require = createRequire(path.join(qa, 'package.json'));
const { chromium } = require('playwright');
const iwer = readFileSync(process.env.AEROBEAT_IWER ?? path.resolve(qa, '../aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js'), 'utf8');
const kin = readFileSync(new URL('./vr-boxing-kinematics.js', import.meta.url), 'utf8').replace(/^export /gmu, '');
const ws = process.env.AEROBEAT_E2E_BROWSER_WS;
const browser = ws ? await chromium.connect(ws) : await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = false;
try {
 for (const mode of ['flow', 'boxing']) {
  const dir = path.join(out, mode); mkdirSync(dir, { recursive: true });
  const report = { pass: false, url, source: 'xr', gameplayMode: mode, checks: [], snapshots: [], captureObservations: [], errors: [], expectedConsole: [], screenshots: [], limitation: 'Real browser/IWER functional review, not physical Quest or hardware GPU throughput. No score or recording injected by the QA driver.' };
  const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
  const page = await context.newPage(); page.setDefaultTimeout(30000);
  let collecting = true;
  const check = (name, condition, detail = null) => { report.checks.push({ name, pass: Boolean(condition), detail }); assert.ok(condition, `${mode}: ${name}`); console.log(`PASS ${mode} ${name}`); };
  page.on('pageerror', error => { if (collecting) report.errors.push({ type: 'pageerror', message: error.message }); });
  page.on('console', m => {
   if (!collecting || !['error', 'warning'].includes(m.type())) return;
   const l = m.location(), hint = m.text() === 'Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true. See: https://html.spec.whatwg.org/multipage/canvas.html#concept-canvas-will-read-frequently' && l.url.startsWith(new URL('assets/', url).href);
   const row = { type: m.type(), text: m.text(), location: l };
   if (hint || isExpectedReadPixelsWarning(m.type(), m.text(), l.url, l.lineNumber, l.columnNumber, url) || isExpectedPlaycanvasMeshWarning(m.type(), m.text()) || isExpectedColliderOverlayVertexWarning(m.type(), m.text(), l.url)) report.expectedConsole.push(row); else report.errors.push(row);
  });
  page.on('requestfailed', r => { if (collecting) report.errors.push({ type: 'requestfailed', url: r.url(), reason: r.failure()?.errorText }); });
  page.on('response', r => { if (collecting && r.status() >= 400) report.errors.push({ type: 'resource', url: r.url(), status: r.status() }); });
  await page.addInitScript({ content: `${iwer};window.__xrDevice=new IWER.XRDevice(IWER.metaQuest2);window.__xrDevice.installRuntime({forceInstall:true});window.__vrBoxing=(()=>{${kin};return{athlete,tposeGrips};})();` });
  const game = page.locator('aero-game');
  const snapshot = async name => {
   const value = await game.evaluate(g => {
    const s = g.graph.gameplay.getSnapshot(), r = g.graph.renderer, a = r.ghostActor;
    const gl = r.app?.graphicsDevice?.gl;
    return { state: s.session.state, purpose: s.session.purpose, songMs: s.session.timelinePositionMs, clock: g.graph.audio.getClockSnapshot(), inputKind: g.sessionInputKind, packageId: g.graph.content.getSnapshot().packageId, variant: g.graph.content.getSnapshot().selectedVariant, ghostKey: g.ghostRunKey, ghostMode: g.ghost.mode, ghostStatus: g.ghost.status, ghost: r.describe().ghost, ghostPose: a?.parts?.map(p => { const v=p.getLocalPosition(),q=p.getLocalRotation();return{enabled:p.enabled,p:[v.x,v.y,v.z],q:[q.x,q.y,q.z,q.w]}; }), opacity: a?.material?.getParameter('u_opacity')?.data, bandSpacing:a?.material?.getParameter('u_bandSpacing')?.data, xr:r.describe().xr, viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio}, lastError:g.lastError?.message??null, glRenderer:gl?gl.getParameter(gl.RENDERER):null };
   });
   const result = { name, ...value }; report.snapshots.push(result); return result;
  };
  try {
   const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 }); check('actual review entry loads', response?.ok());
   report.moduleScripts = await page.locator('script[type=module][src]').evaluateAll(n => n.map(e=>e.src));
   await page.waitForFunction(() => { const g=document.querySelector('aero-game');return g?.graph && g.ghost?.mode==='personal_best' && g.graph.content.getSnapshot().packageId==='ab-songpkg-bad-hatter-ebcf0c878055-easy' && !g.pendingLibrarySelection; }, null, { timeout: 180000 });
   const ready = await snapshot('ready'); check('review bootstrap selects real song and existing PB mode without starting', ready.packageId==='ab-songpkg-bad-hatter-ebcf0c878055-easy' && ready.ghostMode==='personal_best' && ready.state!=='playing' && !ready.lastError, ready);
   const readyShot=path.join(dir,'review-ready.png');await page.screenshot({path:readyShot,animations:'disabled'});report.screenshots.push(readyShot);
   const menu = game.locator('[data-role=menu-button]'); if(await menu.getAttribute('data-menu-state')!=='open') await menu.click();
   await game.locator(`aero-prototype-selector input[data-intent=gameplay-mode-select][value=${mode==='boxing'?'boxing_collider_v1':'flow_colliders_v1'}]`).check();
   await page.waitForFunction(mode => document.querySelector('aero-game').graph.content.getSnapshot().selectedVariant?.mode===mode, mode);
   await page.evaluate(() => {for(const [hand,x] of [['left',-.2],['right',.2]])window.__xrDevice.controllers[hand].position.set(x,1,-.2);});
   await game.locator('[data-role=vr-play-button]').click();
   await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g.sessionInputKind==='xr'&&g.graph.renderer.describe().xr.presenting;});
   await page.evaluate(mode => { const d=window.__xrDevice;if(mode==='boxing'){const t=window.__vrBoxing.tposeGrips(window.__vrBoxing.athlete(d.position.y/.936));for(const h of ['left','right']){const p=t[h].position;d.controllers[h].position.set(d.position.x+p.x,p.y,d.position.z+.08+p.z);d.controllers[h].quaternion.set(0,0,0,1);}}else{d.controllers.left.position.set(-.8,1.4,-.05);d.controllers.right.position.set(.8,1.4,-.05);}}, mode);
   await page.waitForFunction(()=>document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state==='playing',null,{timeout:60000});
   await page.waitForFunction(()=>{const g=document.querySelector('aero-game'),r=g.graph.renderer.describe().ghost;return g.graph.gameplay.getSnapshot().session.timelinePositionMs>3000&&r.visible&&r.visiblePartCount===20;},null,{timeout:45000});
   const first=await snapshot('advancing-start'); await page.waitForTimeout(1200); const next=await snapshot('advancing-end');
   check('genuine recorded mode-correct ghost advances in actual XR Play', first.inputKind==='xr'&&next.variant.mode===mode&&next.ghost.mode===mode&&next.ghost.visible&&next.songMs>first.songMs+500&&JSON.stringify(first.ghostPose)!==JSON.stringify(next.ghostPose), {first,next});
   const deadline=Date.now()+15000;let paused=false;while(Date.now()<deadline&&!paused){paused=await game.evaluate(async g=>{if(!g.graph.renderer.describe().ghost.visible)return false;await g.pause('ghost_review_qa');return true;});if(!paused)await page.waitForTimeout(50);}check('real visible pose manually paused',paused);
   await page.waitForFunction(()=>document.querySelector('aero-game').graph.gameplay.getSnapshot().session.state==='paused_manual');
   await page.addStyleTag({content:'* { animation:none !important; transition:none !important; }'});await page.evaluate(()=>document.fonts.ready);
   const start=await snapshot('paused-start');await page.waitForTimeout(500);const end=await snapshot('paused-end');
   check('pause freezes song-clock and rendered ghost pose', Math.abs(end.songMs-start.songMs)<1&&!end.clock.playing&&JSON.stringify(start.ghostPose)===JSON.stringify(end.ghostPose));
   const screenshot=path.join(dir,'xr-paused.png');await page.screenshot({path:screenshot,animations:'disabled'});report.screenshots.push(screenshot);
   report.captureObservations.push({...end,name:'paused',screenshot,fontsReady:true,cssAnimationsFrozen:true});
   check('no actual review game error',report.errors.length===0&&!end.lastError,report.errors);report.pass=true;
  } catch(error) {failed=true;report.failure={message:error.message,stack:error.stack};console.error(`FAIL ${mode}: ${error.message}`);try{await snapshot('failure');await page.screenshot({path:path.join(dir,'failure.png')});}catch{}}
  finally {collecting=false;await context.close();writeFileSync(path.join(dir,'xr-result.json'),JSON.stringify(report,null,2)+'\n');}
 }
} finally {await browser.close();}
if(failed)process.exitCode=1;
