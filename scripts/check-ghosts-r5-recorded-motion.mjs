#!/usr/bin/env node
// Private original-recording integration check. Never publish this bundle or its recordings.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json');
const {chromium}=require('playwright');
const ws=(await readFile('.tmp/round5-browser-endpoint.txt','utf8')).trim();
const url=process.env.AEROBEAT_R5_MOTION_URL??'http://127.0.0.1:37242/motion/ghosts-model.html';
const out=resolve(process.env.AEROBEAT_R5_MOTION_OUT??'design/ghosts/evidence/round5-motion009-001');
const bodyPath=resolve(process.env.AEROBEAT_R5_MOTION_BODY??'design/ghosts/evidence/round5-rig-001/rig-build-009/low.glb');
const bytes=await readFile(bodyPath),sha=b=>createHash('sha256').update(b).digest('hex');
const result={pass:false,level:'local-built actual software WebGL; not hardware GPU or Quest',body:{path:bodyPath,bytes:bytes.length,sha256:sha(bytes)},cases:[],errors:[],contextsClosed:false};
await mkdir(out,{recursive:true});
let browser,context;
const clean=e=>String(e?.message??e).replaceAll(ws,'[assigned endpoint]');
const pose=p=>p.evaluate(()=>window.__ghostModel.getPoseState());
const describe=p=>p.evaluate(()=>window.__ghostModel.describe());
async function png(page,name){const file=resolve(out,name+'.png');const b=await page.locator('#model-canvas').screenshot({path:file});return{path:file,sha256:sha(b)};}
try{
 browser=await chromium.connect(ws);
 context=await browser.newContext({viewport:{width:1200,height:1100},deviceScaleFactor:1});
 for(const source of ['xr-flow','xr-boxing','camera-flow','camera-boxing']){
  const page=await context.newPage();
  page.on('pageerror',e=>result.errors.push({source,type:'pageerror',message:clean(e)}));
  page.on('console',m=>{if(m.type()==='error')result.errors.push({source,type:'console',message:clean(m.text())});});
  page.on('response',r=>{if(r.status()>=400)result.errors.push({source,type:'response',status:r.status(),url:r.url()});});
  page.on('requestfailed',r=>result.errors.push({source,type:'requestfailed',url:r.url(),message:r.failure()?.errorText}));
  assert.equal((await page.goto(`${url}?source=${source}&style=shader&songMs=24000&width=1000&height=900`,{waitUntil:'load',timeout:60000})).status(),200);
  await page.waitForFunction(()=>window.__ghostModel&&(window.__ghostModel.ready||window.__ghostModel.error),{},{timeout:60000});
  const baseline=await describe(page);assert.equal(baseline.error,null);assert.equal(baseline.visible,true);assert.equal(baseline.source,source);
  const before=await pose(page);
  await page.evaluate(async base64=>{const b=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));await window.__ghostModel.setBodyGlb(b);},bytes.toString('base64'));
  const imported=await describe(page),after=await pose(page);
  assert.equal(imported.bodySource,'imported-glb');assert.equal(imported.bodyTriangleCount,5990);assert.equal(imported.bodyVertexCount,2982);assert.equal(imported.bodyMetrics.glbDownloadBytes,bytes.length);assert.equal(imported.bodyMetrics.drawCalls,1);assert.equal(imported.bodyTextureCount,0);
  // These are real native transforms, not a duplicate pose solver or inferred anchors.
  assert.deepEqual(after,before,'Import changed native recorded head/tool/bone/root transforms or palette');
  assert.equal(after.palette.length,256);assert.ok(after.palette.every(Number.isFinite));
  const downloaded=await page.evaluate(async()=>Array.from(new Uint8Array(await(await fetch(document.querySelector('#body-download').href)).arrayBuffer())));
  assert.deepEqual(Buffer.from(downloaded),bytes);
  const start=await png(page,source+'-shader-start');
  await page.evaluate(()=>window.__ghostModel.renderAt({songMs:24500}));
  const moved=await pose(page),end=await png(page,source+'-shader-moved');
  assert.notDeepEqual(moved.palette,after.palette,'Original recording did not move the skin palette');assert.notEqual(start.sha256,end.sha256);
  await page.evaluate(()=>window.__ghostModel.setStyle('particles'));
  const particles=await describe(page);assert.equal(particles.bodyPointCount,2982);assert.equal(particles.bodyMetrics.drawCalls,1);assert.equal(particles.bodySource,'imported-glb');assert.deepEqual(await pose(page),moved);
  await png(page,source+'-particles');
  await page.evaluate(()=>window.__ghostModel.setStyle('shader'));
  await page.locator('#play').click();await page.waitForFunction(()=>window.__ghostModel.describe().songMs>24700,{},{timeout:15000});await page.locator('#play').click();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const paused=await describe(page),pausedPose=await pose(page),pausedImage=await png(page,source+'-paused');
  await page.waitForTimeout(250);
  assert.equal((await describe(page)).songMs,paused.songMs);assert.deepEqual(await pose(page),pausedPose);assert.equal((await png(page,source+'-paused-repeat')).sha256,pausedImage.sha256);
  assert.equal((await describe(page)).error,null);
  result.cases.push({source,pass:true,baseline,imported,originalPoseUnchanged:true,paletteChanged:true,sourceDownloadParity:true,start,end,particles,paused});
  await page.close();
 }
 assert.deepEqual(result.errors,[]);result.pass=true;
}catch(e){result.failure=clean(e);throw e;}
finally{if(context)await context.close();if(browser)await browser.close();result.contextsClosed=true;await writeFile(resolve(out,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({pass:result.pass,cases:result.cases.length,errors:result.errors.length,contextsClosed:true,out}));}
