#!/usr/bin/env node
// Fixed original comparison of the actual standard-rig review; no fitting or browser launch.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const root=resolve('.'),out=resolve(process.env.AEROBEAT_R6_SCORE_OUT??'design/ghosts/evidence/round6-score005-001');
const url=process.env.AEROBEAT_R6_QA_URL??'http://127.0.0.1:37242/review/ghosts-r5.html';
const ws=(await readFile(process.env.AEROBEAT_R6_ENDPOINT_FILE??'.tmp/round5-browser-endpoint.txt','utf8')).trim();
const engineEvidence=resolve(process.env.AEROBEAT_R6_ENGINE_EVIDENCE??'design/ghosts/evidence/round6-engine005-001');
const disposition=JSON.parse(await readFile(join(engineEvidence,'result.json'),'utf8'));
assert.ok(disposition.pass&&disposition.captureComplete&&disposition.contextsClosed);
// Each actual candidate needs its own pre-score inspection, never a previous pair's pass.
await readFile(join(engineEvidence,'lead-disposition.md'),'utf8');
const {chromium}=createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json')('playwright');
const sha=b=>createHash('sha256').update(b).digest('hex');
const report={capturePass:false,numericAllPass:false,finalBodyApproval:false,cases:[],errors:[],contextsClosed:false,
 scope:'Actual standard-v1 production skin, original concept masks/camera, no fitting/affine16/retargeting. Software WebGL, not Quest.',
 bodyReview:`${engineEvidence}/lead-disposition.md; all24 originals inspected before this run`,
 cameraLock:{position:[0,1.65,-7],target:[0,1.65,0],fov:30,width:1024,height:1024,dpr:1,antialias:false}};
await mkdir(out);let browser,context,page;
const clean=e=>String(e?.message??e).replaceAll(ws,'[assigned endpoint]');
const py=(name,args)=>execFileSync('python3',[join(root,'scripts',name),...args],{encoding:'utf8'});
try{
 browser=await chromium.connect(ws);context=await browser.newContext({viewport:{width:1024,height:1024},deviceScaleFactor:1});page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(clean(e)));
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 page.on('response',r=>{if(r.status()>=400)report.errors.push(`${r.status()} ${r.url()}`);});
 page.on('requestfailed',r=>report.errors.push(`${r.url()} ${r.failure()?.errorText}`));
 for(const lod of ['low','high'])for(const mode of ['flow','boxing']){
  const folder=join(out,`${mode}-${lod}`);await mkdir(folder);const row={mode,lod};report.cases.push(row);
  assert.equal((await page.goto(url,{waitUntil:'load',timeout:60000})).status(),200);
  await page.waitForFunction(()=>window.__ghostR5?.ready||window.__ghostR5?.error);assert.equal(await page.evaluate(()=>window.__ghostR5.error),null);
  row.actual=await page.evaluate(async({lod,mode})=>{const a=window.__ghostR5;await a.pause(true);await a.setComparison(false);await a.setStyle('mesh');await a.setLod(lod);await a.setMode(mode);await a.setView('front');await a.setSolidMask(false);return a.describe();},{lod,mode});
  assert.equal(row.actual.rig,'standard-v1');assert.equal(row.actual.assets[lod].boneCount,31);assert.equal(row.actual.bodyPoseSource,'authored-rotation-clip');
  assert.equal(row.actual.camera.position[0],0);assert.equal(row.actual.camera.position[2],-7);assert.ok(Math.abs(row.actual.camera.position[1]-1.65)<1e-6);assert.deepEqual(row.actual.camera.target,[0,1.65,0]);assert.equal(row.actual.camera.fov,30);assert.equal(row.actual.camera.lockedFront,true);
  assert.equal(row.actual.renderSettings.width,1024);assert.equal(row.actual.renderSettings.height,1024);assert.equal(row.actual.renderSettings.antialias,false);assert.equal(row.actual.metrics.equipmentDraws,0);
  const saveCanvas=async name=>{const data=await page.locator('#model').evaluate(c=>({w:c.width,h:c.height,dpr:devicePixelRatio,png:c.toDataURL('image/png')}));assert.deepEqual([data.w,data.h,data.dpr],[1024,1024,1]);await writeFile(join(folder,name),Buffer.from(data.png.split(',')[1],'base64'));};
  await saveCanvas('render.png');row.maskState=await page.evaluate(()=>window.__ghostR5.setSolidMask(true));assert.equal(row.maskState.solidMask,true);await saveCanvas('solid-gpu.png');
  row.upload=await page.evaluate(()=>{const s=window.__ghostR5.getUploadedStreams();return {streamParity:s.streamParity,indexParity:s.indexParity,jointNames:s.jointNames,palette:s.palette,modelMatrix:s.modelMatrix};});
  assert.ok(Object.values(row.upload.streamParity).every(Boolean)&&row.upload.indexParity);assert.equal(row.upload.palette.length,512);assert.equal(row.upload.jointNames.length,31);
  row.restored=await page.evaluate(()=>window.__ghostR5.setSolidMask(false));assert.equal(row.restored.solidMask,false);
  const refUrl=new URL(`references/b-contour-${mode}.png`,url);const r=await context.request.get(refUrl.href);assert.equal(r.status(),200);const bytes=await r.body();
  assert.equal(sha(bytes),sha(await readFile(join(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`))));row.referenceSha256=sha(bytes);await writeFile(join(folder,'reference-original.png'),bytes);
  assert.equal((await page.goto(refUrl.href,{waitUntil:'load'})).status(),200);
  row.reference=await page.locator('img').evaluate(async e=>{await e.decode();document.body.style.margin='0';e.style.cssText='position:absolute;left:0;top:0;width:1024px;height:1024px;max-width:none;max-height:none;transform:none';const b=e.getBoundingClientRect();return {naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,x:b.x,y:b.y,width:b.width,height:b.height,dpr:devicePixelRatio};});
  assert.deepEqual(row.reference,{naturalWidth:1024,naturalHeight:1024,x:0,y:0,width:1024,height:1024,dpr:1});await page.screenshot({path:join(folder,'reference-browser.png')});
  const refs=join(root,'design/ghosts/evidence/round4-reference-segmentation/attempt-004',mode),mask=join(refs,mode==='flow'?'reference-body-mask.png':'body-equipment-union-mask.png');
  row.referenceMaskSha256=sha(await readFile(mask));assert.equal(row.referenceMaskSha256,sha(await readFile(join(root,'design/ghosts/evidence/round5-low009-fixed-gpu-001',mode,'comparison/reference-mask.png'))));
  row.mask=JSON.parse(py('rasterize-ghosts-silhouette.py',['--capture-image',join(folder,'solid-gpu.png'),'--out',folder]));
  py('ghosts-silhouette-metrics.py',['--reference',join(folder,'reference-browser.png'),'--actual',join(folder,'render.png'),'--reference-mask',mask,'--actual-mask',join(folder,'render-mask.png'),'--regions',join(refs,'region-boxes.json'),'--out',join(folder,'comparison')]);
  row.score=JSON.parse(await readFile(join(folder,'comparison/score.json'),'utf8'));assert.deepEqual(report.errors,[]);row.capturePass=true;
  console.log(JSON.stringify({mode,lod,iou:row.score.silhouette.whole.iou,passes090:row.score.silhouette_gate.pass}));
 }
 report.capturePass=true;report.numericAllPass=report.cases.every(c=>c.score.silhouette_gate.pass);
}catch(e){report.errors.push(clean(e));process.exitCode=1;}
finally{if(context){await context.close();report.contextsClosed=true;}await writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();}
