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
 const entryUrl=arg('entry-url');
 if(entryUrl){
  const c=await browser.newContext({viewport:{width:1440,height:1200},deviceScaleFactor:1});
  try{const p=await c.newPage(),r=await p.goto(entryUrl,{waitUntil:'load'});assert.ok(r?.ok(),'Existing Ghosts page HTTP success');
   const link=p.getByRole('link',{name:/Play in-game ghost review/i});assert.ok(await link.isVisible(),'Clear existing-page review entry visible');assert.equal(await link.getAttribute('href').then(h=>new URL(h,entryUrl).href),new URL(url).href);
   await link.scrollIntoViewIfNeeded();await p.evaluate(()=>document.fonts.ready);mkdirSync(out,{recursive:true});const shot=path.join(out,'existing-ghosts-entry.png');await p.screenshot({path:shot,animations:'disabled'});
   let destination=p;if(await link.getAttribute('target')==='_blank'){const [opened]=await Promise.all([c.waitForEvent('page'),link.click()]);destination=opened;}else await link.click();
   await destination.waitForURL(url,{timeout:30000});writeFileSync(path.join(out,'existing-ghosts-entry.json'),JSON.stringify({pass:true,entryUrl,destination:destination.url(),label:'Play in-game ghost review',visible:true,screenshot:shot},null,2)+'\n');console.log('PASS existing Ghosts page visible link actually navigates to review');
  }finally{await c.close();}
 }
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
   await page.waitForFunction(()=>['setup','home'].includes(window.__integration?.round5.route)&&!window.__integration.menu.moving,null,{timeout:60000});
   const ready = await snapshot('ready'); check('review bootstrap selects real song and existing PB mode without starting', ready.packageId==='ab-songpkg-bad-hatter-ebcf0c878055-easy' && ready.ghostMode==='personal_best' && ready.state!=='playing' && !ready.lastError, ready);
   const shell=await page.evaluate(()=>{const x=window.__integration,g=x.game;return{integration:true,route:x.round5.route,normalTheme:x.state.theme,gameControlsRetired:g.shadowRoot.querySelector('[data-role=menu-button]')?.getBoundingClientRect().width===0||getComputedStyle(document.getElementById('game')).visibility==='hidden'};});
   check('actual normal integration host owns the review',shell.integration&&['setup','home'].includes(shell.route)&&shell.gameControlsRetired,shell);
   const readyShot=path.join(dir,'review-ready.png');await page.screenshot({path:readyShot,animations:'disabled'});report.screenshots.push(readyShot);
   // Existing Round5 E2E protocol: native part projection + real mouse or controller ray/trigger.
   const select=async key=>{
    await page.waitForFunction(key=>{const x=window.__integration,p=[...(x?.round5.kit?.items??[])].find(p=>p.key===key&&p.alive&&!p.removing&&!p.hidden);return p&&p.show>=.99&&p.want===1&&!x.menu.moving&&!p.disabled&&(typeof p.onSelect!=='function'||p.target?.live===true);},key);
    const target=await page.evaluate(key=>{const x=window.__integration,p=[...x.round5.kit.items].find(p=>p.key===key&&p.alive&&!p.removing&&!p.hidden),c=x.menu.app.graphicsDevice.canvas,b=c.getBoundingClientRect(),v=x.menu.context.camera.camera.worldToScreen(p.root.getPosition());return{id:p.id,x:b.left+v.x*b.width/c.width,y:b.top+v.y*b.height/c.height,vr:x.menu.xr.active};},key);
    if(!target.vr){await page.mouse.move(target.x,target.y);await page.waitForFunction(id=>window.__integration.menu.hands.targets.find(t=>t.name===id)?.hovered===true,target.id);await page.mouse.click(target.x,target.y,{delay:80});}
    else{
     await page.evaluate(()=>{const c=window.__xrDevice.controllers.right;c.updateButtonValue('trigger',0);c.quaternion.set(0,1,0,0);});await page.waitForTimeout(200);
     await page.evaluate(id=>{const x=window.__integration,m=x.menu,d=window.__xrDevice,c=d.controllers.right,p=[...x.round5.kit.items].find(p=>p.id===id),R=m.context.camera.parent.getPosition(),h=d.position;c.position.set(h.x+.18,h.y-.35,h.z-.25);const t=p.root.getPosition(),dx=t.x-R.x-c.position.x,dy=t.y-R.y-c.position.y,dz=t.z-R.z-c.position.z,L=Math.hypot(dx,dy,dz);let q=[dy/L,-dx/L,0,1-dz/L],n=Math.hypot(...q);c.quaternion.set(...q.map(v=>v/n));},target.id);await page.waitForTimeout(400);
     await page.waitForFunction(id=>window.__integration.menu.hands.targets.find(t=>t.name===id)?.hovered===true,target.id);
     await page.evaluate(()=>window.__xrDevice.controllers.right.updateButtonValue('trigger',1));
     try{await page.waitForFunction(id=>{const p=[...window.__integration.round5.kit.items].find(p=>p.id===id);return!p||p.removing||p.flash>0;},target.id,{timeout:6000});await page.waitForTimeout(150);}finally{await page.evaluate(()=>window.__xrDevice.controllers.right.updateButtonValue('trigger',0));}
    }await page.waitForTimeout(350);
   };
   if(shell.route==='setup'){await select('setup-vr');await select('enter-vr');}else{await page.locator('button.aerobeat-vr-button').click();}
   await page.waitForFunction(()=>window.__integration.menu.xr.active);
   await page.evaluate(()=>{window.__xrDevice.position.set(0,1.6,0);window.__xrDevice.quaternion.set(0,0,0,1);});await page.waitForTimeout(1200);
   if(shell.route==='setup')await select('enter-vr');
   await page.waitForFunction(()=>window.__integration.round5.route==='home');
   await select('daily');await select('mode-'+mode);await select('play');
   await page.evaluate(() => {for(const [hand,x] of [['left',-.2],['right',.2]])window.__xrDevice.controllers[hand].position.set(x,1,-.2);});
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
