#!/usr/bin/env node
// Assigned browser only; invoke ONLY after Parent GO. No browser/server launch.
import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
const root=fileURLToPath(new URL('../',import.meta.url));
async function main(){
 const {values:v}=parseArgs({options:{url:{type:'string'},out:{type:'string'},profile:{type:'string'},body:{type:'string'},'reference-root':{type:'string'},help:{type:'boolean',short:'h'}}});
 if(v.help){console.log('Usage: AEROBEAT_E2E_BROWSER_WS=<assigned endpoint> node scripts/capture-ghosts-fit.mjs --url=<built ghosts-fit.html> --out=<QA directory> --reference-root=<segmentation attempt> [--profile=<profile or history JSON>] [--body=<rigged GLB path>]\nOptional --body imports those exact bytes into the same production GPU skin; only pose fields apply, never a procedural fallback.\nONLY after explicit ParentGO. Sequential1024x1024/DPR1 actual production solid-skin and unchanged reference captures on same host. Exact production/CPU bonepalette parity; actual GPU masks/scores/errors retained. Not particlecoverage/recordedmotion/finalapproval. No launch/publication/hardware allocation.');return;}
 assert.ok(v.url&&v.out&&v['reference-root'],'--url/--out/--reference-root required');const ws=process.env.AEROBEAT_E2E_BROWSER_WS;assert.ok(ws,'Assigned browser endpoint required');
 const url=new URL(v.url),out=resolve(v.out),refs=resolve(v['reference-root']);await mkdir(out,{recursive:true});
 const input=v.profile?JSON.parse(await readFile(v.profile,'utf8')):{},profile=input.bestProfile??input;
 const body=v.body?await readFile(v.body):null;
 const bodyInfo=body?{path:resolve(v.body),bytes:body.length,sha256:createHash('sha256').update(body).digest('hex'),anatomyProfileIgnored:true}:null;
 const require=createRequire(join(process.env.AEROBEAT_QA_REPO??'/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly','package.json')),{chromium}=require('playwright');
 const report={pass:false,url:url.href,kind:'actual-production-solid-skin-not-particles',fixture:'explicit static concepts, NOT recordedmotion',profile,body:bodyInfo,cases:[]};let browser;
 try{
  browser=await chromium.connect(ws);
  for(const mode of ['flow','boxing']){
   const context=await browser.newContext({viewport:{width:1024,height:1024},deviceScaleFactor:1}),page=await context.newPage(),folder=join(out,mode);await mkdir(folder,{recursive:true});
   const row={mode,errors:[]};report.cases.push(row);
   const handlers={pageerror:e=>row.errors.push(e.message),console:m=>{if(m.type()==='error')row.errors.push(m.text());},response:r=>{if(r.status()>=400)row.errors.push(`${r.status()} ${r.url()}`);},requestfailed:r=>row.errors.push(`${r.url()} ${r.failure()?.errorText}`)};
   for(const [event,fn]of Object.entries(handlers))page.on(event,fn);
   try{
    assert.equal((await page.goto(url.href,{waitUntil:'load',timeout:60000})).status(),200);await page.waitForFunction(()=>window.__ghostFit?.ready);
    if(body)row.bodyImport=await page.evaluate(encoded=>window.__ghostFit.setBodyGlb(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))),body.toString('base64'));
    row.actual=await page.evaluate(({mode,profile})=>window.__ghostFit.render(mode,profile),{mode,profile});
    if(body)assert.equal(row.actual.geometrySource,'imported-glb','Never capture a procedural fallback for requested GLB');
    await page.locator('#fit').screenshot({path:join(folder,'render.png')});
    await writeFile(join(folder,'uploaded-mesh.json'),JSON.stringify(row.actual.uploadedMesh));delete row.actual.uploadedMesh;
    assert.equal(row.actual.width,1024);assert.equal(row.actual.height,1024);assert.equal(row.actual.dpr,1);assert.equal(row.actual.antialias,false);
    row.paletteMaxAbsDelta=Math.max(...row.actual.palette.map((n,i)=>Math.abs(n-row.actual.cpuPalette[i])));assert.equal(row.paletteMaxAbsDelta,0,'Production and CPU palettes must agree');
    assert.ok(Object.values(row.actual.streamParity).every(Boolean),'Actual uploaded production position/index/joint/weight streams must match requested surface');
    const refUrl=new URL(`references/b-contour-${mode}.png`,url),response=await context.request.get(refUrl.href);assert.equal(response.status(),200);const bytes=await response.body();
    const original=await readFile(join(root,`design/ghosts/concepts/round3/b-contour-${mode}.png`));const sha=b=>createHash('sha256').update(b).digest('hex');assert.equal(sha(bytes),sha(original));row.referenceSha256=sha(bytes);await writeFile(join(folder,'reference-original.png'),bytes);
    assert.equal((await page.goto(refUrl.href,{waitUntil:'load'})).status(),200);
    row.reference=await page.locator('img').evaluate(async e=>{await e.decode();document.body.style.margin='0';e.style.cssText='position:absolute;left:0;top:0;margin:0;display:block;width:1024px;height:1024px;max-width:none;max-height:none;transform:none';const r=e.getBoundingClientRect();return{naturalWidth:e.naturalWidth,naturalHeight:e.naturalHeight,x:r.x,y:r.y,width:r.width,height:r.height,dpr:devicePixelRatio};});
    assert.deepEqual(row.reference,{naturalWidth:1024,naturalHeight:1024,x:0,y:0,width:1024,height:1024,dpr:1});await page.screenshot({path:join(folder,'reference-browser.png')});
    const py=(script,args)=>execFileSync('python3',[join(root,'scripts',script),...args],{encoding:'utf8'});
    row.mask=JSON.parse(py('rasterize-ghosts-silhouette.py',['--capture-image',join(folder,'render.png'),'--out',folder]));
    row.contacts=JSON.parse(py('rasterize-ghosts-silhouette.py',['--mesh',join(folder,'uploaded-mesh.json'),'--contacts-only','--out',folder]));
    py('ghosts-silhouette-metrics.py',['--reference',join(folder,'reference-browser.png'),'--actual',join(folder,'render.png'),'--reference-mask',join(refs,mode,mode==='boxing'?'body-equipment-union-mask.png':'reference-body-mask.png'),'--actual-mask',join(folder,'render-mask.png'),'--regions',join(refs,mode,'region-boxes.json'),'--out',join(folder,'comparison')]);
    row.score=JSON.parse(await readFile(join(folder,'comparison/score.json'),'utf8'));assert.deepEqual(row.errors,[]);row.capturePass=true;
   }finally{for(const[event,fn]of Object.entries(handlers))page.off(event,fn);await context.close();}
  }
  report.capturePass=true;report.numericBothIouPass=report.cases.every(c=>c.score.silhouette_gate.pass);report.pass=false;report.acceptance='Reference segmentation/camera review and contact disposition required; capture success alone never final body acceptance';
 }catch(error){report.failure=String(error.message).replaceAll(ws,'[assigned endpoint]');throw error;}
 finally{if(browser)await browser.close();await writeFile(join(out,'capture-result.json'),JSON.stringify(report,null,2)+'\n');}
 console.log(JSON.stringify({capturePass:report.capturePass,numericBothIouPass:report.numericBothIouPass,cases:report.cases.map(c=>({mode:c.mode,iou:c.score.silhouette.whole.iou})),out}));
}
main().catch(error=>{const ws=process.env.AEROBEAT_E2E_BROWSER_WS;console.error(ws?String(error.message).replaceAll(ws,'[assigned endpoint]'):error.message);process.exitCode=1;});
