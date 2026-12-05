import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { chromium } from '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/node_modules/playwright/index.mjs';
const tag=process.argv[2]??'generated-v2-service-import';
const out=`/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.tmp/engine-review-${tag}`;
await mkdir(out,{recursive:true});
const expectedPackageSha256='276b30d44ce8f68be4430342d748b528803d435767fa78f0e18440754a54cde0';
const fixture=process.env.ENGINE_REVIEW_PACKAGE??'/home/derrick/.dsh/projects/aerobeat/.mixed-generated-review-71/build/aerobeat-web-assembly/dist/transition-review.aeropkg';
const report={build:process.env.ENGINE_REVIEW_BUILD??'parent-supplied isolated generated-v2 consumer build',
 evidence:'Bounded genuine generated schema2/planner2 integration after normal browser15e09/manual3 bootstrap. Closed service binary import + normal visible VR Start; not a UI file import. Generated fixture is local QA input, not a hosted song. Original audio/native transport and actual playing postrender MSAA-resolved GPU frames under IWER. Not full scoring/results, physical Quest, installed original-row acceptance or approved 2400ms fidelity.',
 knownDefect:'This legacy fixture preserves the former500ms producer cue lead. The separately delivered typed producer fixes2400ms timing; this compatibility test neither rewrites the old fixture nor claims V6 fidelity.',
 expectedPackageSha256,errors:[],warnings:[],failedResponses:[],failedRequests:[],requests:[],captures:[],status:'running'};
let browser,page;
try {
 const fixtureBytes=await readFile(fixture);
 report.fixture={path:fixture,bytes:fixtureBytes.length,sha256:createHash('sha256').update(fixtureBytes).digest('hex')};
 assert.equal(report.fixture.sha256,expectedPackageSha256);
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1280,height:720}});
 page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.stack??e.message));
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());else if(m.type()==='warning'&&report.warnings.length<100)report.warnings.push(m.text());});
 page.on('request',r=>{if(report.requests.length<1000)report.requests.push({url:r.url(),method:r.method(),type:r.resourceType()});});
 page.on('response',r=>{if(r.status()>=400)report.failedResponses.push({status:r.status(),url:r.url()});});
 page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),failure:r.failure()}));
 const iwer=await readFile('/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js','utf8');
 await page.addInitScript({content:`${iwer}\n;(()=>{const d=new IWER.XRDevice(IWER.metaQuest2);d.installRuntime({forceInstall:true});d.position.set(0,1.7,0);d.controllers.left.position.set(-.75,1.45,-.05);d.controllers.right.position.set(.75,1.45,-.05);window.__engineReviewXr=d;})();`});
 // Read actual rendered sign text; no hidden HUD or camera/body rotation.
 await page.addInitScript(()=>{const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.width===1024&&this.canvas.height===1024&&['FLOW','BOXING'].includes(String(args[0])))this.canvas.__transitionText=String(args[0]);return fill.apply(this,args);};});
 await page.goto(process.env.ENGINE_REVIEW_URL??'http://127.0.0.1:4187/',{waitUntil:'load',timeout:60000});
 await page.waitForFunction(()=>Boolean(document.querySelector('aero-game')?.authoredTransitionSelection)||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:120000});
 const game=page.locator('aero-game');
 report.bootstrap=await game.evaluate(g=>({selection:g.authoredTransitionSelection,lastError:g.lastError,schemaVersion:g.graph.content.getMusicalVariants()?.schemaVersion,plannerVersion:g.graph.content.getMusicalVariants()?.plannerVersion}));
 assert.equal(report.bootstrap.lastError,null);assert.equal(report.bootstrap.schemaVersion,3);assert.equal(report.bootstrap.plannerVersion,'3.0.0');
 assert.equal(report.bootstrap.selection.mode,'mixed');assert.equal(report.bootstrap.selection.direction,'ninety');
 // Explicitly approved closed-service boundary, matching the real private bootstrap.
 // Pass genuine binary bytes over Playwright protocol; never host them or inject a UI/handler.
 // No ZIP reconversion, direct graph/store assignment, sidecar replacement or validator bypass.
 report.packageImport=await game.evaluate(async(g,{base64,packageId})=>{
  const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const imported=await g.graph.authoring.importPackage(bytes);
  await g.refreshLibrary(g.connectedGeneration,{preferredCollectionId:imported.collection.collectionId});
  await g.requestLibrarySelection(imported.collection.collectionId,packageId);
  const content=g.graph.content.getSnapshot();
  const flow=content.variants.find(variant=>variant.mode==='flow'&&variant.rulesetId==='flow_colliders_v1'&&!variant.modifierIds.length);
  if(!flow)throw Error('Imported genuine generated package has no normal Flow chart');
  await g.selectVariant(flow.variantId);
  return{boundary:'closed service binary import + existing library refresh/selection; not UI file import',bytes:bytes.length,collectionId:imported.collection.collectionId,packageId,flowVariantId:flow.variantId};
 },{base64:fixtureBytes.toString('base64'),packageId:report.bootstrap.selection.packageId});
 await page.waitForFunction(()=>{
  const g=document.querySelector('aero-game');return Boolean(g?.lastError)||(g?.graph.content.getSnapshot().state==='ready'&&g.graph.content.getMusicalVariants()?.schemaVersion===2);
 },null,{timeout:60000});
 report.loaded=await game.evaluate(g=>{
  const c=g.graph.content.getSnapshot(),a=g.graph.content.getMusicalVariants();
  return{lastError:g.lastError,packageId:c.packageId,generation:c.generation,selected:c.selectedVariant,events:c.resolvedEvents.length,annotations:{schema:a?.schema,schemaVersion:a?.schemaVersion,plannerVersion:a?.plannerVersion,plans:a?.plans.map(p=>({variant:p.variant,initialState:p.initialState,transitions:p.transitions})),stanceActions:a?.stanceActions??[]}};
 });
 assert.equal(report.loaded.lastError,null);assert.equal(report.loaded.annotations.schema,'aerobeat.musical-variants');
 assert.equal(report.loaded.annotations.schemaVersion,2);assert.equal(report.loaded.annotations.plannerVersion,'2.0.0');
 assert.equal(report.loaded.selected.mode,'flow');assert.equal(report.loaded.events,137);
 assert.equal(report.loaded.annotations.plans.find(p=>p.variant==='mixed')?.transitions.length,3);
 assert.equal(report.loaded.annotations.plans.find(p=>p.variant==='ninety')?.transitions.length,0);
 assert.equal(report.loaded.annotations.plans.find(p=>p.variant==='full-circle')?.transitions.length,0);
 assert.equal(report.loaded.annotations.stanceActions.length,0);
 const reviewOrigin=new URL(page.url()).origin;
 assert.deepEqual(report.requests.filter(r=>{const u=new URL(r.url);return u.origin===reviewOrigin&&/\.aeropkg$/i.test(u.pathname);}),[],'Generated fixture must never be hosted or fetched from review origin');
 // Existing closed adapter requires both plans; the genuine generated ninety plan has no turns.
 await game.evaluate(async g=>{await g.setAuthoredTransitionSelection({packageId:g.graph.content.getSnapshot().packageId,mode:'mixed',direction:'ninety'});});
 report.selection=await game.evaluate(g=>g.authoredTransitionSelection);
 assert.equal(report.selection.mode,'mixed');assert.equal(report.selection.direction,'ninety');
 const startVisible=async()=>{
  const menu=game.locator('[data-role="menu-button"]');
  if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
  const start=game.locator('[data-role="vr-play-button"]');
  assert.equal(await start.isVisible(),true);await start.click();
  await page.waitForFunction(()=>document.querySelector('aero-game')?.graph.gameplay.getSnapshot().session.state==='playing'||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:90000});
 };
 const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const pause=()=>game.evaluate(async g=>{g.enqueueVisualTestPause();await g.transportIntentTail;});
 const play=()=>game.evaluate(async g=>{g.enqueueVisualTestPlay();await g.transportIntentTail;});
 const seek=async ms=>{await game.evaluate(async(g,ms)=>{g.enqueueVisualTestSeek(ms);await g.transportIntentTail;},ms);await settle();};
 const observe=()=>game.evaluate(g=>{const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),sign=r.transitionSign;return{lastError:g.lastError,session:s.session,mode:s.authoredModePlan,heading:s.authoredHeadingPlan,audio:g.graph.audio.getClockSnapshot(),presentation:r.lastModel?.presentation,equipmentModes:g.currentEquipmentPoses?.map(p=>p.mode),modelNowMs:r.lastModel?.nowMs,laneYaw:r.gameplayLaneRoot?.getLocalEulerAngles().y,sign:sign?{enabled:sign.root.enabled,active:sign.active,parent:sign.root.parent?.name,text:sign.canvas?.__transitionText}:null,body:JSON.stringify(g.xrPresentation?.body)};});
 await startVisible();
 report.start=await game.evaluate(g=>({lastError:g.lastError,session:g.graph.gameplay.getSnapshot().session,audio:g.graph.audio.getClockSnapshot(),setup:g.activeSessionSetup,timeline:g.authoredTransitionsForContent()?.timeline,body:JSON.stringify(g.xrPresentation?.body)}));
 assert.equal(report.start.lastError,null);assert.equal(report.start.session.state,'playing');assert.equal(report.start.audio.playing,true);
 assert.ok(Math.abs(report.start.audio.durationSeconds-212.91)<.15,'Original audio duration must remain ~212.91s');
 assert.equal(report.start.setup.spawnDistanceOverride.enabled,false);assert.equal(report.start.setup.kneeStrikesEnabled,false);
 const cues=report.start.timeline.cues;
 assert.equal(cues.length,3);assert.deepEqual(cues.map(c=>c.kind),['boxing','flow','boxing']);
 const cuts=[77282.60869565218,134673.91304347827,164673.91304347827];
 for(const [index,cue] of cues.entries()){
  assert.ok(Math.abs(cue.endMs-cuts[index])<.01);assert.ok(Math.abs(cue.endMs-cue.startMs-500)<.01);
 }
 assert.equal(report.start.timeline.headingTransitions?.length??0,0);
 report.initial=await observe();
 assert.equal(report.initial.mode.currentMode,'flow');assert.ok(Math.abs(report.initial.laneYaw)<.01);
 report.selectionLock=await game.evaluate(async g=>{try{await g.setAuthoredTransitionSelection(null);return'not locked';}catch(e){return e.message;}});
 assert.match(report.selectionLock,/locked/);
 const checkCommitted=(snapshot,mode)=>{
  assert.equal(snapshot.lastError,null);assert.equal(snapshot.mode.currentMode,mode);
  assert.deepEqual(snapshot.equipmentModes,[mode,mode]);assert.equal(snapshot.presentation,mode==='boxing'?'boxing_collider':'flow');
  assert.ok(Math.abs(snapshot.laneYaw)<.01);assert.equal(snapshot.body,report.start.body);
  assert.equal(snapshot.sign?.enabled??false,false);
 };
 await pause();
 for(const [index,cue] of cues.entries()){
  const target=(cue.startMs+cue.endMs)/2;
  await seek(target);
  const snapshot=await observe();
  const capture={index,kind:cue.kind,cue,target,snapshot};report.captures.push(capture);
  assert.equal(snapshot.session.state,'paused_manual');assert.equal(snapshot.lastError,null);
  assert.equal(snapshot.sign?.enabled,true);assert.equal(snapshot.sign.active.cue.id,cue.id);assert.equal(snapshot.sign.active.cue.kind,cue.kind);
  // Animation keeps approved2400ms mode duration; this legacy cue window is only500ms.
   assert.ok(Math.abs(snapshot.sign.active.elapsedMs-(target-cue.startMs))<2);
   assert.ok(Math.abs(snapshot.sign.active.phase-snapshot.sign.active.elapsedMs/2400)<1e-8);assert.equal(snapshot.sign.parent,'aero-gameplay-lane');
  assert.equal(snapshot.sign.text,cue.kind.toUpperCase());assert.equal(snapshot.body,report.start.body);assert.ok(Math.abs(snapshot.laneYaw)<.01);
  const live=await game.evaluate(async(g,id)=>{
   const r=g.graph.renderer,app=r.app;
   return await new Promise((resolve,reject)=>{
    let timer,done=false;
    const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);app.off('postrender',capture);error?reject(error):resolve(value);};
    const capture=()=>{
     if(g.graph.gameplay.getSnapshot().session.state!=='playing'||!g.graph.audio.getClockSnapshot().playing||r.transitionSign.active?.cue.id!==id)return;
     try{
      const gl=app.graphicsDevice.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
      const oldRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),oldRb=gl.getParameter(gl.RENDERBUFFER_BINDING),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();
      try{
       gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldDraw);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
       gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);
       gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      }finally{
       gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldRead);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);gl.bindRenderbuffer(gl.RENDERBUFFER,oldRb);gl.deleteRenderbuffer(rb);gl.deleteFramebuffer(fb);
      }
      if(pixels[3]===0)throw new Error('Native framebuffer capture is empty');
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d'),image=ctx.createImageData(w,h);
      for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
      ctx.putImageData(image,0,0);
      finish(null,{state:g.graph.gameplay.getSnapshot().session.state,audio:g.graph.audio.getClockSnapshot(),modelNowMs:r.lastModel.nowMs,active:r.transitionSign.active,enabled:r.transitionSign.root.enabled,text:r.transitionSign.canvas?.__transitionText,width:w,height:h,png:c.toDataURL('image/png')});
     }catch(error){finish(error);}
    };
    app.on('postrender',capture);timer=setTimeout(()=>finish(new Error('No live native frame for generated cue '+id)),15000);
    g.enqueueVisualTestPlay();g.transportIntentTail.catch(error=>finish(error));
   });
  },cue.id);
  const {png,...liveSnapshot}=live;capture.live=liveSnapshot;
  capture.png=`${out}/${String(index+1).padStart(2,'0')}-${cue.kind}-playing-gpu.png`;
  await writeFile(capture.png,Buffer.from(png.split(',')[1],'base64'));
  assert.equal(live.state,'playing');assert.equal(live.audio.playing,true);assert.equal(live.enabled,true);
  assert.equal(live.active.cue.id,cue.id);assert.equal(live.active.cue.kind,cue.kind);assert.equal(live.text,cue.kind.toUpperCase());
  assert.ok(Math.abs(live.active.cue.endMs-live.active.cue.startMs-500)<.01);
  assert.ok(live.modelNowMs>=cue.startMs&&live.modelNowMs<cue.endMs);
  await pause();await seek(cue.endMs+1);
  capture.after=await observe();checkCommitted(capture.after,cue.kind);
 }
 report.paused=await observe();await settle();report.pauseHeld=await observe();
 assert.ok(Math.abs(report.pauseHeld.audio.positionSeconds-report.paused.audio.positionSeconds)<.001);
 assert.equal(report.pauseHeld.audio.playing,false);
 await play();await page.waitForFunction(()=>document.querySelector('aero-game')?.graph.audio.getClockSnapshot().playing===true);
 report.resumed=await observe();assert.equal(report.resumed.session.state,'playing');checkCommitted(report.resumed,'boxing');
 await pause();await seek(cues[0].startMs-1000);
 checkCommitted(await observe(),'flow');
 await play();await page.waitForFunction(()=>document.querySelector('aero-game')?.graph.audio.getClockSnapshot().playing===true);
 // One uninterrupted real-audio passage; no seek, fake clock, heading-follow or SDK advance inside it.
 report.naturalTrace=await game.evaluate(async(g,endMs)=>{
  const app=g.graph.renderer.app,rows=[],seen=new Set();let frames=0,lastKey='';
  return await new Promise((resolve,reject)=>{
   let timer,done=false;
   const finish=error=>{if(done)return;done=true;clearTimeout(timer);app.off('postrender',sample);error?reject(error):resolve({frames,seen:[...seen],rows,audioEnd:g.graph.audio.getClockSnapshot()});};
   const sample=()=>{try{
    const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),now=r.lastModel.nowMs,cue=r.transitionSign.root.enabled?r.transitionSign.active?.cue:null,mode=s.authoredModePlan.currentMode;
    const audio=g.graph.audio.getClockSnapshot(),equipmentModes=g.currentEquipmentPoses.map(p=>p.mode),body=JSON.stringify(g.xrPresentation.body),laneYaw=r.gameplayLaneRoot.getLocalEulerAngles().y,presentation=r.lastModel.presentation;
    frames++;
    if(s.session.state!=='playing'||!audio.playing)throw Error('Natural segment left native playing state');
    if(g.lastError)throw Error(String(g.lastError));
    if(cue)seen.add(cue.id);
    if(equipmentModes.length!==2||equipmentModes.some(m=>m!==mode)||Math.abs(laneYaw)>.01)throw Error('Natural committed equipment/lane mismatch');
    const key=JSON.stringify([cue?.id??null,mode,presentation,equipmentModes]);
    if(key!==lastKey){rows.push({nowMs:now,cue:cue??null,mode,presentation,equipmentModes,laneYaw,body,audio});lastKey=key;}
    if(now>=endMs)finish();
   }catch(error){finish(error);}};
   app.on('postrender',sample);timer=setTimeout(()=>finish(new Error('Natural original-audio segment did not reach last cut +500ms within 150s')),150000);
  });
 },cuts.at(-1)+500);
 assert.deepEqual(report.naturalTrace.seen.sort(),cues.map(c=>c.id).sort());
 for(const row of report.naturalTrace.rows){
  assert.equal(row.body,report.start.body);assert.equal(row.presentation,row.mode==='boxing'?'boxing_collider':'flow');
  if(row.cue)assert.ok(Math.abs(row.cue.endMs-row.cue.startMs-500)<.01);
 }
 for(const [index,cut] of cuts.entries()){
  const row=report.naturalTrace.rows.find(row=>row.nowMs>=cut&&row.nowMs<(cuts[index+1]??Infinity)&&row.mode===cues[index].kind&&row.cue===null);
  assert.ok(row,'Natural committed cut not observed: '+index);
 }
 assert.equal(report.naturalTrace.rows.at(-1).mode,'boxing');assert.equal(report.naturalTrace.rows.at(-1).cue,null);
 assert.equal(report.naturalTrace.audioEnd.playing,true);assert.ok(report.naturalTrace.audioEnd.positionSeconds*1000>=cuts.at(-1)+500-100);
 await game.evaluate(async g=>{await g.stop();await g.exitVr();});
 await page.waitForFunction(()=>!document.querySelector('aero-game')?.xrPresentation);
 report.stopped=await observe();assert.equal(report.stopped.audio.playing,false);
 await startVisible();report.restarted=await observe();
 assert.equal(report.restarted.lastError,null);assert.equal(report.restarted.session.state,'playing');assert.equal(report.restarted.audio.playing,true);
 assert.ok(report.restarted.session.timelinePositionMs<2000);assert.equal(report.restarted.mode.currentMode,'flow');
 assert.deepEqual(report.restarted.equipmentModes,['flow','flow']);assert.equal(report.restarted.presentation,'flow');assert.ok(Math.abs(report.restarted.laneYaw)<.01);assert.equal(report.restarted.sign?.enabled??false,false);
 await game.evaluate(async g=>{await g.stop();await g.exitVr();});
 await page.waitForFunction(()=>!document.querySelector('aero-game')?.xrPresentation);
 const menu=game.locator('[data-role="menu-button"]');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
 assert.equal(await game.locator('[data-role="vr-play-button"]').isVisible(),true);
 report.signoff=await observe();assert.equal(report.signoff.audio.playing,false);assert.equal(report.signoff.sign?.enabled??false,false);
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedResponses,[]);assert.deepEqual(report.failedRequests,[]);
 report.status='generated-mixed-three-cue-bounded-integration-pass';
}catch(error){
 report.status='fail';report.failure=error.stack??String(error);process.exitCode=1;
 if(page)await page.screenshot({path:`${out}/failure.png`,fullPage:true}).catch(e=>{report.failureScreenshotError=String(e);});
}finally{
 if(browser)try{await browser.close();}catch(error){report.cleanupError=error.stack??String(error);report.status='fail';process.exitCode=1;}
 await writeFile(`${out}/result.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
