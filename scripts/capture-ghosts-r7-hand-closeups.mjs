#!/usr/bin/env node
// Diagnostic only: actual production canvas, assigned browser, untouched supplied B crops.
// Run from this worktree ONLY after parent GO (no QA-directory precondition):
// AEROBEAT_R6_ENDPOINT_FILE='<assigned Playwright endpoint file>' \
// AEROBEAT_R6_QA_URL='<existing real app URL>' \
// AEROBEAT_R7_HAND_OUT='<fresh nonexistent output directory>' \
// AEROBEAT_R7_HAND_REFERENCES='<supplied concept B crop directory>' \
// node scripts/capture-ghosts-r7-hand-closeups.mjs
// References must be independently supplied, untouched front crops named
// flow-left.png, flow-right.png, boxing-left.png, boxing-right.png. Never generate them here.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,copyFile,constants} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';

const required=name=>{assert.ok(process.env[name],`Required environment: ${name}`);return process.env[name];};
const endpointFile=required('AEROBEAT_R6_ENDPOINT_FILE');
const url=required('AEROBEAT_R6_QA_URL');
const out=resolve(required('AEROBEAT_R7_HAND_OUT'));
const references=resolve(required('AEROBEAT_R7_HAND_REFERENCES'));
// mkdir without recursive deliberately refuses an existing output; never overwrite prior evidence.
await mkdir(out);
const result={diagnosticOnly:true,scoring:false,artAcceptance:false,captureComplete:false,
  scope:'Front-reference-only. Side/top anatomy inferred, not concept B ground truth. No scoring or art acceptance.',
  captures:[],restorations:[],errors:[],contextsClosed:false,browserClosed:false};
let browser,context,page,fullbodyCamera,endpoint='';
const clean=e=>{const text=String(e?.stack??e);return endpoint?text.replaceAll(endpoint,'[assigned endpoint]'):text;};
const fail=e=>{result.errors.push(clean(e));process.exitCode=1;};
const fullbody=d=>{
  assert.equal(d.diagnosticHandCamera,null);
  assert.equal(d.orbiting,false);assert.equal(d.orbitRadians,0);
  assert.equal(d.camera.position[0],0);assert.equal(d.camera.position[2],-7);
  // PlayCanvas world matrices store Y as float32; exact restoration is checked below.
  assert.ok(Math.abs(d.camera.position[1]-1.65)<1e-6);
  assert.deepEqual(d.camera.target,[0,1.65,0]);
  assert.equal(d.camera.fov,30);assert.equal(d.camera.lockedFront,true);
  if(fullbodyCamera)assert.deepEqual(d.camera,fullbodyCamera);
  else fullbodyCamera=structuredClone(d.camera);
};
const restore=async label=>{
  const row={label,pass:false};result.restorations.push(row);
  row.description=await page.evaluate(()=>window.__ghostR5.setHandCloseup(null));
  fullbody(row.description);row.pass=true;
};
// Reduce streams inside the page: never persist geometry, palettes or bind arrays.
const inspect=()=>{
  const api=window.__ghostR5,s=api.getUploadedStreams();
  return {description:api.describe(),upload:{streamParity:s.streamParity,baseStreamParity:s.baseStreamParity,
    indexParity:s.indexParity,jointCount:s.jointNames?.length,paletteLength:s.palette.length,handMorph:s.handMorph}};
};
const validate=(state,lod,mode)=>{
  const {description:d,upload:u}=state;
  assert.equal(d.error,null);assert.equal(d.rig,'standard-v1');
  assert.equal(d.rendererRevision,'1a45a04246db69e57af34d0e3fe9082f29d8eb17');
  assert.equal(d.assets[lod].boneCount,31);assert.equal(d.bodyPoseSource,'authored-rotation-clip');
  assert.equal(d.style,'mesh');assert.equal(d.lod,lod);assert.equal(d.mode,mode);
  assert.equal(d.orbiting,false);assert.equal(d.comparison,false);assert.equal(d.solidMask,false);
  assert.equal(d.renderSettings.width,1024);assert.equal(d.renderSettings.height,1024);
  assert.equal(d.renderSettings.pixelRatio,1);assert.equal(d.renderSettings.antialias,false);
  assert.equal(d.metrics.equipmentDraws,0);
  for(const key of ['positions','normals','joints','weights'])assert.equal(u.streamParity[key],true,`Upload ${key}`);
  for(const key of ['positions','normals','indices','joints','weights'])assert.equal(u.baseStreamParity[key],true,`Original base ${key}`);
  assert.equal(u.indexParity,true);assert.equal(u.jointCount,31);assert.equal(u.paletteLength,512);
  assert.equal(u.handMorph.weightsMatchMode,true);
  assert.deepEqual([...u.handMorph.targetNames].sort(),['fist','grip']);
  assert.deepEqual(u.handMorph.weights,u.handMorph.targetNames.map(n=>n===(mode==='flow'?'grip':'fist')?1:0));
};
try{
  for(const mode of ['flow','boxing'])for(const hand of ['left','right']){
    const name=`${mode}-${hand}.png`;
    await copyFile(join(references,name),join(out,name),constants.COPYFILE_EXCL);
    assert.deepEqual(await readFile(join(out,name)),await readFile(join(references,name)));
  }
  endpoint=(await readFile(endpointFile,'utf8')).trim();assert.ok(endpoint,'Empty assigned endpoint');
  const {chromium}=createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json')('playwright');
  browser=await chromium.connect(endpoint);
  context=await browser.newContext({viewport:{width:1024,height:1024},deviceScaleFactor:1});
  page=await context.newPage();
  page.on('pageerror',fail);
  page.on('console',m=>{if(m.type()==='error')fail(m.text());});
  page.on('response',r=>{if(r.status()>=400)fail(`${r.status()} ${r.url()}`);});
  page.on('requestfailed',r=>fail(`${r.url()} ${r.failure()?.errorText}`));
  assert.equal((await page.goto(url,{waitUntil:'load',timeout:60000})).status(),200);
  await page.waitForFunction(()=>window.__ghostR5?.ready||window.__ghostR5?.error);
  assert.equal(await page.evaluate(()=>window.__ghostR5.error),null);
  for(const lod of ['high','low'])for(const mode of ['flow','boxing']){
    await page.evaluate(async({lod,mode})=>{
      const a=window.__ghostR5;
      await a.setHandCloseup(null);await a.pause(true);await a.setComparison(false);
      await a.setStyle('mesh');await a.setLod(lod);await a.setMode(mode);await a.setSolidMask(false);
    },{lod,mode});
    const before=await page.evaluate(inspect);validate(before,lod,mode);fullbody(before.description);
    for(const hand of ['left','right'])for(const view of ['front','side','top']){
      const file=`${mode}-${lod}-${hand}-${view}.png`;
      const row={mode,lod,hand,view,file,reference:`${mode}-${hand}.png`,captured:false};result.captures.push(row);
      try{
        await page.evaluate(({hand,view})=>window.__ghostR5.setHandCloseup(hand,view),{hand,view});
        const state=await page.evaluate(inspect);validate(state,lod,mode);
        row.description=state.description;row.upload=state.upload;
        assert.equal(state.description.diagnosticHandCamera.hand,hand);
        assert.equal(state.description.diagnosticHandCamera.view,view);
        assert.equal(state.description.camera.lockedFront,false);
        assert.deepEqual(state.description.camera.target,state.description.diagnosticHandCamera.target);
        const canvas=await page.locator('#model').evaluate(c=>({width:c.width,height:c.height,dpr:devicePixelRatio,png:c.toDataURL('image/png')}));
        assert.deepEqual([canvas.width,canvas.height,canvas.dpr],[1024,1024,1]);
        assert.ok(canvas.png.startsWith('data:image/png;base64,'));
        await writeFile(join(out,file),Buffer.from(canvas.png.split(',')[1],'base64'),{flag:'wx'});
        row.captured=true;
      }finally{await restore(file);}
    }
  }
  result.captureComplete=result.captures.length===24&&result.captures.every(r=>r.captured);
}catch(e){fail(e);}
finally{
  if(page){try{await restore('final');}catch(e){fail(e);}}
  if(context){try{await context.close();result.contextsClosed=true;}catch(e){fail(e);}}
  if(browser){try{await browser.close();result.browserClosed=true;}catch(e){fail(e);}}
  result.restorationComplete=result.restorations.length>0&&result.restorations.every(r=>r.pass);
  result.pass=result.captureComplete&&result.restorationComplete&&result.contextsClosed&&result.browserClosed&&result.errors.length===0;
  const cards=result.captures.filter(r=>r.captured).map(r=>`<section><h2>${r.mode} ${r.lod} ${r.hand} ${r.view}</h2><div><figure><img src="${r.file}" alt="Actual ${r.mode} ${r.lod} ${r.hand} ${r.view}"><figcaption>Actual raw 1024×1024 canvas</figcaption></figure><figure><img src="${r.reference}" alt="Original concept B ${r.mode} ${r.hand} front crop"><figcaption>Untouched B crop — front-reference-only</figcaption></figure></div></section>`).join('\n');
  await writeFile(join(out,'index.html'),`<!doctype html><meta charset="utf-8"><title>Ghost hand diagnostics</title><style>body{font:16px sans-serif;background:#17191d;color:#eee;margin:24px}section{margin:32px 0}section div{display:flex;gap:16px;align-items:start}figure{margin:0;width:48%}img{width:100%;height:auto}figcaption{padding:8px 0}</style><h1>Ghost hand diagnostics</h1><p>Diagnostic only — not scoring or art acceptance. B is front-reference-only; side/top anatomy inferred. Actual raw canvases and matching untouched front crops.</p>${cards}\n`,{flag:'wx'});
  await writeFile(join(out,'result.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  if(!result.pass)process.exitCode=1;
}
