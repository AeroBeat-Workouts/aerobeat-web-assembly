#!/usr/bin/env node
// Existing exclusively lent browser only. No browser/server launch, publication or mesh edits.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const root=process.cwd(),out=resolve(process.env.AEROBEAT_R5_QA_OUT??'design/ghosts/evidence/round5-engine007-001');
const highBytes=Number(process.env.AEROBEAT_R5_QA_HIGH_BYTES??5128272);
const ws=(await readFile(resolve('.tmp/round5-browser-endpoint.txt'),'utf8')).trim();
const require=createRequire('/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/package.json');
const {chromium}=require('playwright');
const url=process.env.AEROBEAT_R5_QA_URL??'http://127.0.0.1:37242/review/ghosts-r5.html';
const result={pass:false,evidenceLevel:'local-built actual software WebGL; not hardware GPU or Quest',url,errors:[],desktop:[],mobile:null,camera:null,contextsClosed:false};
let browser,context;
const clean=e=>String(e?.message??e).replaceAll(ws,'[assigned endpoint]');
await mkdir(out,{recursive:true});
function listen(page){page.on('pageerror',e=>result.errors.push({type:'pageerror',message:clean(e)}));page.on('console',m=>{if(m.type()==='error')result.errors.push({type:'console',message:clean(m.text())});});page.on('response',r=>{if(r.status()>=400)result.errors.push({type:'response',status:r.status(),url:r.url()});});page.on('requestfailed',r=>result.errors.push({type:'requestfailed',url:r.url(),message:r.failure()?.errorText}));}
async function ready(page){assert.equal((await page.goto(url,{waitUntil:'load',timeout:60000})).status(),200);await page.waitForFunction(()=>window.__ghostR5&&(window.__ghostR5.ready||window.__ghostR5.error),{},{timeout:60000});const d=await page.evaluate(()=>window.__ghostR5.whenReady);assert.equal(d.error,null);assert.equal(d.ready,true);return d;}
async function click(page,selector,key,value){await page.locator(selector).click();await page.waitForFunction(({key,value})=>window.__ghostR5.describe()[key]===value,{key,value});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true');}
async function screenshot(page,name,full=false){const path=resolve(out,name+'.png');if(full)await page.screenshot({path,fullPage:true});else await page.locator('#model').screenshot({path});return path;}
async function pixels(page){return page.evaluate(async()=>{const c=document.querySelector('#model'),gl=c.getContext('webgl2'),p=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,p);const digest=await crypto.subtle.digest('SHA-256',p);return{sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''),nonBlackPixels:p.reduce((n,v,i)=>n+(i%4===0&&(p[i]||p[i+1]||p[i+2])?1:0),0),bottom8NonBlackPixels:p.subarray(0,c.width*8*4).reduce((n,v,i)=>n+(i%4===0&&(p[i]||p[i+1]||p[i+2])?1:0),0),state:window.__ghostR5.describe()};});}
function front(d){assert.deepEqual(d.camera.position,[0,Math.fround(1.65),-7]);assert.deepEqual(d.camera.target,[0,1.65,0]);assert.equal(d.camera.fov,30);assert.equal(d.orbiting,false);assert.equal(d.effectTimeMs,10000);}
try{
 browser=await chromium.connect(ws);
 context=await browser.newContext({viewport:{width:1440,height:1100},deviceScaleFactor:1});let page=await context.newPage();listen(page);result.initial=await ready(page);
 result.renderer=await page.evaluate(()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:e?gl.getParameter(e.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR)};});assert.match(result.renderer.renderer,/SwiftShader/i);
 // Passive GL submission counts by native draw call count/size, not declared actor counts.
 await page.evaluate(()=>{const gl=document.querySelector('#model').getContext('webgl2');window.__r5Calls=[];window.__r5LastFrame=[];for(const method of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const original=gl[method];gl[method]=function(...args){const value=Reflect.apply(original,this,args);window.__r5Calls.push({method,mode:args[0],count:method.startsWith('drawElements')?args[1]:args[2]});return value;};}function sample(){window.__r5LastFrame=window.__r5Calls;window.__r5Calls=[];requestAnimationFrame(sample);}requestAnimationFrame(sample);});
 await page.locator('#front').click();await page.waitForFunction(()=>!window.__ghostR5.describe().orbiting);
 for(const mode of ['flow','boxing'])for(const lod of ['low','high'])for(const style of ['mesh','particles','shader']){
  await click(page,`[data-mode="${mode}"]`,'mode',mode);await click(page,`[data-lod="${lod}"]`,'lod',lod);await click(page,`[data-style="${style}"]`,'style',style);
  const row=await page.evaluate(()=>{const api=window.__ghostR5,s=api.getUploadedStreams(),d=api.describe();let maxIndex=0;for(const i of s.triangles.indices)if(i>maxIndex)maxIndex=i;return{state:d,parities:s.streamParity,indexParity:s.indexParity,maxIndex,paletteLength:s.palette.length,finiteMatrices:s.palette.length===256&&s.palette.every(Number.isFinite)&&s.bindMatrices.length===256&&s.bindMatrices.every(Number.isFinite)&&s.inverseBindMatrices.length===256&&s.inverseBindMatrices.every(Number.isFinite),actualDraws:window.__r5LastFrame};});
  assert.ok(Object.values(row.parities).every(Boolean));assert.equal(row.indexParity,true);assert.equal(row.finiteMatrices,true);assert.equal(row.state.uploadedStreamInfo.triangleIndexFormat,lod==='low'?1:2);if(lod==='high')assert.ok(row.maxIndex>65535);
  assert.equal(row.state.metrics.triangleCount,lod==='low'?5990:150178);assert.equal(row.state.metrics.maps,0);assert.equal(row.state.metrics.glbBytes,lod==='low'?172760:highBytes);assert.equal(row.state.metrics.bodyDraws,1);assert.equal(row.state.metrics.equipmentDraws,mode==='boxing'?4:0);
  const count=style==='particles'?row.state.metrics.vertices:row.state.metrics.triangleCount*3;
  assert.equal(row.actualDraws.filter(c=>c.count===count).length,1,'Actual GL body submissions');assert.equal(row.actualDraws.length,mode==='boxing'?5:1,'Actual total GL submissions');
  front(row.state);assert.equal(row.state.renderSettings.width,1024);assert.equal(row.state.renderSettings.height,1024);assert.equal(row.state.renderSettings.pixelRatio,1);
  row.pixels=await pixels(page);assert.ok(row.pixels.nonBlackPixels>100);delete row.pixels.state;
  row.screenshot=await screenshot(page,`desktop-${mode}-${lod}-${style}`);result.desktop.push(row);console.log(`PASS desktop ${mode}/${lod}/${style}`);
 }
 if(process.env.AEROBEAT_R5_QA_SIDE_VIEWS==='1'){
  result.sideViews=[];
  for(const mode of ['flow','boxing'])for(const lod of ['low','high']){
   await page.evaluate(async({mode,lod})=>{const api=window.__ghostR5;await api.setStyle('mesh');await api.setMode(mode);await api.setLod(lod);await api.front();await api.pause(false);},{mode,lod});
   await page.waitForFunction(()=>window.__ghostR5.describe().orbitRadians>=Math.PI/2,undefined,{timeout:30000});
   await page.evaluate(()=>window.__ghostR5.pause(true));
   const view=await pixels(page);assert.equal(view.state.orbiting,false);assert.equal(view.state.effectTimeMs,10000);assert.ok(view.nonBlackPixels>100);assert.equal(view.bottom8NonBlackPixels,0,'Real orbit side must retain eight native black bottom rows');
   result.sideViews.push({mode,lod,...view,screenshot:await screenshot(page,`desktop-${mode}-${lod}-mesh-side`)});
  }
 }
 await page.evaluate(async()=>{await window.__ghostR5.setLod('low');await window.__ghostR5.setStyle('mesh');await window.__ghostR5.setMode('flow');await window.__ghostR5.front();});
 const a=await pixels(page);await page.locator('#pause').click();await page.waitForTimeout(1000);const b=await pixels(page);assert.equal(b.state.orbiting,true);assert.notDeepEqual(a.state.camera.position,b.state.camera.position);assert.notEqual(a.sha256,b.sha256);assert.equal(b.state.effectTimeMs,10000);
 await page.locator('#pause').click();await page.waitForTimeout(100);const c=await pixels(page);await page.waitForTimeout(500);const d=await pixels(page);assert.equal(c.state.orbiting,false);assert.deepEqual(c.state.camera,d.state.camera);assert.equal(c.sha256,d.sha256);
 await page.locator('#front').click();const e=await pixels(page);front(e.state);assert.equal(a.sha256,e.sha256);
 await page.locator('#reference').click();await page.locator('#concept').evaluate(e=>e.decode());const f=await pixels(page);front(f.state);assert.equal(f.state.comparison,true);assert.equal(e.sha256,f.sha256,'Reference panel must not paint onto model');
 const separation=await page.evaluate(()=>{const canvas=document.querySelector('#model').getBoundingClientRect(),image=document.querySelector('#concept'),r=image.getBoundingClientRect();return{separate:image.closest('section')!==document.querySelector('#model').closest('section'),visible:r.width>0&&r.height>0,natural:[image.naturalWidth,image.naturalHeight],overlap:Math.max(0,Math.min(canvas.right,r.right)-Math.max(canvas.left,r.left))*Math.max(0,Math.min(canvas.bottom,r.bottom)-Math.max(canvas.top,r.top)),url:image.src};});assert.equal(separation.separate,true);assert.equal(separation.visible,true);assert.equal(separation.overlap,0);assert.deepEqual(separation.natural,[1024,1024]);
 const ref=await context.request.get(separation.url);assert.equal(ref.status(),200);assert.deepEqual(await ref.body(),await readFile(resolve(root,'design/ghosts/concepts/round3/b-contour-flow.png')));
 result.camera={pass:true,orbitStart:a,orbitAfter:b,pauseStart:c,pauseAfter:d,front:e,comparison:f,separation,screenshot:await screenshot(page,'desktop-comparison',true)};
 await context.close();context=null;
 context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});page=await context.newPage();listen(page);await ready(page);
 await page.locator('#front').click();for(const [key,values] of [['style',['particles','shader','mesh']],['lod',['high','low']],['mode',['boxing','flow']]])for(const value of values)await click(page,`[data-${key}="${value}"]`,key,value);
 await page.locator('#reference').click();await page.locator('#concept').evaluate(e=>e.decode());
 result.mobile=await page.evaluate(()=>({state:window.__ghostR5.describe(),viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,buttons:[...document.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();return{text:e.textContent,width:r.width,height:r.height,disabled:e.disabled};}),conceptVisible:document.querySelector('#concept').getBoundingClientRect().height>0}));
 assert.ok(result.mobile.scrollWidth<=390);assert.ok(result.mobile.buttons.every(b=>b.width>=44&&b.height>=44&&!b.disabled));assert.equal(result.mobile.conceptVisible,true);front(result.mobile.state);result.mobile.screenshot=await screenshot(page,'mobile-comparison',true);result.mobile.canvasScreenshot=await screenshot(page,'mobile-flow-low-mesh');
 await page.locator('[data-mode="boxing"]').click();await page.waitForFunction(()=>window.__ghostR5.describe().mode==='boxing');await page.locator('#concept').evaluate(e=>e.decode());result.mobile.boxingScreenshot=await screenshot(page,'mobile-boxing-comparison',true);
 await context.close();context=null;assert.deepEqual(result.errors,[]);result.pass=true;
}catch(error){result.failure=clean(error);process.exitCode=1;}
finally{if(context)await context.close().catch(()=>{});if(browser)await browser.close().catch(()=>{});result.contextsClosed=true;await writeFile(resolve(out,'result.json'),JSON.stringify(result,null,2)+'\n');}
console.log(JSON.stringify({pass:result.pass,desktopCases:result.desktop.length,mobile:!!result.mobile,camera:!!result.camera,errors:result.errors,failure:result.failure??null,contextsClosed:result.contextsClosed,out}));
