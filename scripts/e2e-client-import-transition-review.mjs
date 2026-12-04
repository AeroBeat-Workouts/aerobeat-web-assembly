import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/node_modules/playwright/index.mjs';
const tag=process.argv[2]??'client-import-five';
const out=`/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.tmp/engine-review-${tag}`;
await mkdir(out,{recursive:true});
const report={build:process.env.ENGINE_REVIEW_BUILD??'parent-supplied client-import review tuple',evidence:'Actual normal browser BeatSaver15e09Easy import plus approved manual schema3 Mixed+ninety sidecar; native Start/audio/transport/SDK/PlayCanvas, controlled IWER. No generated-v2, physical Quest, full scoring/results or golden-comparison claim.',errors:[],warnings:[],failedResponses:[],captures:[],network:{requests:[],responses:[],failedRequests:[],observationErrors:[],forbiddenHostedPackages:[],metadata:[],archives:[],requestCount:0,responseCount:0}};
const versionHash='83257b769e0a8e00f607a88438ed6e4f1ae83b18';
const targetUrl=process.env.ENGINE_REVIEW_URL??'http://127.0.0.1:4187/';
const reviewOrigin=new URL(targetUrl).origin;
const pendingNetwork=[];
const retain=(rows,value)=>{if(rows.length<1000)rows.push(value);else throw Error('Bounded network observation limit exceeded');};
const isMetadata=url=>url.protocol==='https:'&&url.hostname==='api.beatsaver.com'&&/^\/maps\/id\/15e09\/?$/i.test(url.pathname);
const isArchive=url=>url.protocol==='https:'&&['cdn.beatsaver.com','r2cdn.beatsaver.com'].includes(url.hostname)&&url.pathname.toLowerCase()===`/${versionHash}.zip`;
const checkNetwork=async()=>{
 await Promise.all(pendingNetwork);
 assert.deepEqual(report.network.observationErrors,[]);
 assert.deepEqual(report.network.forbiddenHostedPackages,[],'No review-origin transition-review.aeropkg request is allowed');
 assert.ok(report.network.requests.some(r=>isMetadata(new URL(r.url))),'Normal browser must request real15e09 metadata');
 assert.ok(report.network.metadata.length>0,'Successful real15e09 metadata with exact target version and Standard/Easy is required');
 assert.ok(report.network.requests.some(r=>isArchive(new URL(r.url))),'Normal browser must request actual target version ZIP from BeatSaver CDN');
 assert.ok(report.network.archives.some(a=>a.bytes>0&&a.zipSignature),'Successful actual target ZIP response with ZIP bytes is required');
 for(const metadata of report.network.metadata){
  assert.ok(report.network.requests.some(r=>r.url===metadata.version.downloadURL),'Browser must request metadata-provided downloadURL');
 }
};
let browser,page;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1280,height:720}});page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.stack??e.message));
 page.on('console',m=>{if(m.type()==='error'){report.consoleErrorCount=(report.consoleErrorCount??0)+1;report.errors.push(m.text());}else if(m.type()==='warning'&&report.warnings.length<100)report.warnings.push(m.text());});
 // Passive observations only: no route interception, network substitution, extra downloader or hosted-song probe.
 page.on('request',request=>{try{
  const url=new URL(request.url());report.network.requestCount++;
  retain(report.network.requests,{url:request.url(),method:request.method(),resourceType:request.resourceType(),redirectedFrom:request.redirectedFrom()?.url()??null});
  if(url.origin===reviewOrigin&&/(?:^|\/)transition-review\.aeropkg$/i.test(decodeURIComponent(url.pathname)))report.network.forbiddenHostedPackages.push(request.url());
 }catch(error){report.network.observationErrors.push(String(error));}});
 page.on('requestfailed',request=>{report.network.failedRequests.push({url:request.url(),failure:request.failure()});});
 page.on('response',response=>{
  try{
   report.network.responseCount++;
   retain(report.network.responses,{url:response.url(),status:response.status(),fromServiceWorker:response.fromServiceWorker(),contentType:response.headers()['content-type']??null});
   if(response.status()>=400)report.failedResponses.push({status:response.status(),url:response.url()});
   const url=new URL(response.url());
   if(isMetadata(url)||isArchive(url))pendingNetwork.push((async()=>{
    assert.equal(response.status(),200,`Real BeatSaver response must succeed: ${response.url()}`);
    if(isMetadata(url)){
     const metadata=await response.json();assert.equal(String(metadata.id).toLowerCase(),'15e09');
     const version=metadata.versions?.find(v=>v.hash?.toLowerCase()===versionHash);
     assert.ok(version,'Metadata must contain exact approved source version');
     assert.ok(version.diffs?.some(d=>d.characteristic==='Standard'&&d.difficulty==='Easy'),'Metadata must offer Standard/Easy');
     assert.ok(isArchive(new URL(version.downloadURL)),'Actual target version downloadURL must name BeatSaver CDN ZIP');
     report.network.metadata.push({url:response.url(),id:metadata.id,name:metadata.name,version:{hash:version.hash,downloadURL:version.downloadURL,diffs:version.diffs.map(d=>({characteristic:d.characteristic,difficulty:d.difficulty}))}});
    }else{
     const body=await response.body();
     assert.ok(body.length>4&&body[0]===0x50&&body[1]===0x4b&&body[2]===3&&body[3]===4,'Actual downloaded response must be a ZIP archive');
     report.network.archives.push({url:response.url(),status:response.status(),versionHash,bytes:body.length,zipSignature:true});
    }
   })().catch(error=>{report.network.observationErrors.push(error.stack??String(error));}));
  }catch(error){report.network.observationErrors.push(error.stack??String(error));}
 });
 const iwer=await readFile('/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js','utf8');
 await page.addInitScript({content:`${iwer}\n;(()=>{const d=new IWER.XRDevice(IWER.metaQuest2);d.installRuntime({forceInstall:true});d.position.set(0,1.7,0);d.controllers.left.position.set(-.75,1.45,-.05);d.controllers.right.position.set(.75,1.45,-.05);window.__engineReviewXr=d;})();`});
 await page.addInitScript(()=>{const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(...args){if(this.canvas.width===1024&&this.canvas.height===1024&&['FLOW','BOXING','TURN LEFT','TURN RIGHT','SWITCH STANCE'].includes(String(args[0])))this.canvas.__transitionTextTokens={text:String(args[0]),font:this.font,fill:this.fillStyle,outline:this.strokeStyle,outlineWidth:this.lineWidth,align:this.textAlign,baseline:this.textBaseline,transform:Array.from(this.getTransform().toFloat64Array())};return fill.apply(this,args);};});
 await page.goto(targetUrl,{waitUntil:'load',timeout:60000});
 await page.waitForFunction(()=>Boolean(document.querySelector('aero-game')?.authoredTransitionSelection)||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:120000});
 await checkNetwork();
 const game=page.locator('aero-game');
 report.boot=await game.evaluate(g=>({selection:g.authoredTransitionSelection,lastError:g.lastError,packageId:g.graph.content.getSnapshot().packageId,selected:g.graph.content.getSnapshot().selectedVariant,events:g.graph.content.getSnapshot().resolvedEvents.length}));
 assert.equal(report.boot.lastError,null);assert.equal(report.boot.events,137);assert.equal(report.boot.selection.mode,'mixed');assert.equal(report.boot.selection.direction,'ninety');
 // Keep the approved closed Mixed+ninety bootstrap selection. Do not replace it with direction:null.
 if((await game.locator('[data-role="menu-button"]').getAttribute('aria-expanded'))!=='true')await game.locator('[data-role="menu-button"]').click();
 await game.locator('[data-role="vr-play-button"]').click();
 await page.waitForFunction(()=>document.querySelector('aero-game')?.graph.gameplay.getSnapshot().session.state==='playing'||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:90000});
 report.start=await game.evaluate(g=>({lastError:g.lastError,session:g.graph.gameplay.getSnapshot().session,audio:g.graph.audio.getClockSnapshot(),setup:g.activeSessionSetup,timeline:g.authoredTransitionsForContent()?.timeline,body:JSON.stringify(g.xrPresentation?.body)}));
 assert.equal(report.start.lastError,null);assert.equal(report.start.session.state,'playing');assert.equal(report.start.audio.playing,true);assert.equal(report.start.setup.spawnDistanceOverride.enabled,false);assert.equal(report.start.setup.kneeStrikesEnabled,false);
 assert.equal(report.start.timeline.cues.length,5);assert.deepEqual(report.start.timeline.cues.map(c=>c.kind).sort(),['boxing','flow','left','right','stance']);
 report.selectionLock=await game.evaluate(async g=>{try{await g.setAuthoredTransitionSelection(null);return'not locked';}catch(e){return e.message;}});assert.match(report.selectionLock,/locked/);
 await game.evaluate(async g=>{g.enqueueVisualTestPause();await g.transportIntentTail;});
 const seek=async ms=>{await game.evaluate(async(g,ms)=>{g.enqueueVisualTestSeek(ms);await g.transportIntentTail;},ms);};
 const observe=()=>game.evaluate(g=>{const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),sign=r.transitionSign;return{lastError:g.lastError,session:s.session,mode:s.authoredModePlan,heading:s.authoredHeadingPlan,audio:g.graph.audio.getClockSnapshot(),presentation:r.lastModel?.presentation,equipmentModes:g.currentEquipmentPoses?.map(p=>p.mode),modelNowMs:r.lastModel?.nowMs,laneYaw:r.gameplayLaneRoot?.getLocalEulerAngles().y,sign:sign?{enabled:sign.root.enabled,active:sign.active,position:sign.root.getPosition(),scale:sign.root.getLocalScale(),parent:sign.root.parent?.name}:null,body:JSON.stringify(g.xrPresentation?.body),textTokens:sign?.canvas?.__transitionTextTokens,ink:sign?.root.enabled?sign.canvas.toDataURL('image/png'):null};});
 for(const cue of report.start.timeline.cues){
  const phase=({boxing:.12,flow:.8,left:.5,right:.5,stance:.25})[cue.kind];
  const timePhase=cue.kind==='stance'?Math.acos(1-2*(cue.targetStance==='left_front'?1-phase:phase))/Math.PI:phase;
  const target=cue.startMs+(cue.endMs-cue.startMs)*timePhase;
  let heading=0;for(const cut of report.start.timeline.headingTransitions)if(cut.cutTimeMs<=target)heading=cut.headingDegrees;
  const yaw=heading>180?360-heading:-heading;
  await page.evaluate(({yaw,p})=>{const d=window.__engineReviewXr,a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);d.position.set(p.x-p.x*c-p.z*s,1.7,p.z+p.x*s-p.z*c);d.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));for(const [hand,x]of[['left',-.75],['right',.75]]){d.controllers[hand].position.set(p.x+(x-p.x)*c+(-.05-p.z)*s,1.45,p.z-(x-p.x)*s+(-.05-p.z)*c);d.controllers[hand].quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));}},{yaw,p:JSON.parse(report.start.body).bodyCentreM});
  await seek(target);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const data=await observe();const{ink,...snapshot}=data;
  report.captures.push({cue,target,phase,snapshot});
  await page.screenshot({path:`${out}/${cue.kind}-paused.png`,fullPage:true});
  const live=await game.evaluate(async(g,id)=>{
   const r=g.graph.renderer,app=r.app;
   return await new Promise((resolve,reject)=>{
    let timer;
    const finish=(error,value)=>{clearTimeout(timer);app.off('postrender',capture);error?reject(error):resolve(value);};
    const capture=()=>{
     if(g.graph.gameplay.getSnapshot().session.state!=='playing'||r.transitionSign.active?.cue.id!==id)return;
     try{
      const gl=app.graphicsDevice.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
      const oldRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),oldRb=gl.getParameter(gl.RENDERBUFFER_BINDING),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();
      try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldDraw);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);}finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldRead);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);gl.bindRenderbuffer(gl.RENDERBUFFER,oldRb);gl.deleteRenderbuffer(rb);gl.deleteFramebuffer(fb);}
      if(pixels[3]===0)throw new Error('Native framebuffer capture is empty');
      const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),image=ctx.createImageData(w,h);
      for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
      ctx.putImageData(image,0,0);
      finish(null,{state:g.graph.gameplay.getSnapshot().session.state,modelNowMs:r.lastModel.nowMs,active:r.transitionSign.active,width:w,height:h,framebufferBound:Boolean(gl.getParameter(gl.FRAMEBUFFER_BINDING)),png:c.toDataURL('image/png')});
     }catch(error){finish(error);}
    };
    app.on('postrender',capture);timer=setTimeout(()=>finish(new Error('No live native frame for cue '+id)),15000);g.enqueueVisualTestPlay();g.transportIntentTail.catch(error=>finish(error));
   });
  },cue.id);
  const livePng=live.png;delete live.png;report.captures.at(-1).live=live;
  await writeFile(`${out}/${cue.kind}.png`,Buffer.from(livePng.split(',')[1],'base64'));
  await game.evaluate(async g=>{g.enqueueVisualTestPause();await g.transportIntentTail;});
  if(ink)await writeFile(`${out}/${cue.kind}-native-ink.png`,Buffer.from(ink.split(',')[1],'base64'));
  assert.equal(snapshot.lastError,null);assert.equal(snapshot.session.state,'paused_manual');assert.equal(snapshot.sign?.enabled,true);assert.equal(snapshot.sign.active.cue.id,cue.id);assert.ok(Math.abs(snapshot.sign.active.phase-phase)<.002);assert.equal(snapshot.sign.parent,'aero-gameplay-lane');assert.ok(Math.abs(snapshot.laneYaw-yaw)<.01);assert.equal(snapshot.body,report.start.body);
  await seek(cue.endMs+1);
  const after=await observe();
  report.captures.at(-1).after=after;delete after.ink;assert.deepEqual(after.equipmentModes,[after.mode.currentMode,after.mode.currentMode]);assert.equal(after.sign?.enabled,false);
  if(['boxing','flow'].includes(cue.kind)){assert.equal(after.mode.currentMode,cue.kind);assert.equal(after.presentation,cue.kind==='boxing'?'boxing_collider':'flow');}
  if(cue.kind==='left')assert.ok(Math.abs(after.laneYaw-30)<.01);
  if(cue.kind==='right')assert.ok(Math.abs(after.laneYaw)<.01);
 }
 const paused=await observe();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.ok(Math.abs((await observe()).audio.positionSeconds-paused.audio.positionSeconds)<.001);
 await game.evaluate(async g=>{g.enqueueVisualTestPlay();await g.transportIntentTail;});
 await page.waitForFunction(()=>document.querySelector('aero-game')?.graph.audio.getClockSnapshot().playing===true);
 report.resumed=await observe();delete report.resumed.ink;assert.equal(report.resumed.session.state,'playing');assert.equal(report.resumed.mode.currentMode,'flow');assert.ok(Math.abs(report.resumed.laneYaw)<.01);
 await game.evaluate(async g=>{g.enqueueVisualTestPause();await g.transportIntentTail;});
 await seek(report.start.timeline.cues[0].startMs-1000);
 report.naturalTrace=await game.evaluate(async(g,endMs)=>{
  const app=g.graph.renderer.app,d=window.__engineReviewXr,body=g.xrPresentation.body,p=body.bodyCentreM,rows=[],seen=new Set();let frames=0,lastKey='',lastYaw=null;
  return await new Promise((resolve,reject)=>{
   const finish=error=>{clearTimeout(timer);app.off('postrender',sample);error?reject(error):resolve({frames,seen:[...seen],rows,audioEnd:g.graph.audio.getClockSnapshot()});};
   const sample=()=>{try{
    const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),now=r.lastModel.nowMs,cue=r.transitionSign.active?.cue.id??null,heading=s.authoredHeadingPlan.currentState.headingDegrees,mode=s.authoredModePlan.currentMode,equipmentModes=g.currentEquipmentPoses.map(x=>x.mode);
    frames++;if(cue)seen.add(cue);const key=JSON.stringify([cue,mode,heading,equipmentModes]);
    if(key!==lastKey){rows.push({nowMs:now,cue,mode,heading,equipmentModes,body:JSON.stringify(g.xrPresentation.body)});lastKey=key;}
    const yaw=heading>180?360-heading:-heading;
    if(yaw!==lastYaw){const a=yaw*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);d.position.set(p.x-p.x*c-p.z*sn,1.7,p.z+p.x*sn-p.z*c);d.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));for(const[hand,x]of[['left',-.75],['right',.75]]){d.controllers[hand].position.set(p.x+(x-p.x)*c+(-.05-p.z)*sn,1.45,p.z-(x-p.x)*sn+(-.05-p.z)*c);d.controllers[hand].quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));}lastYaw=yaw;}
    if(now>=endMs)finish();
   }catch(error){finish(error);}};
   app.on('postrender',sample);const timer=setTimeout(()=>finish(new Error('Natural original-audio segment did not reach end')),90000);g.enqueueVisualTestPlay();g.transportIntentTail.catch(error=>finish(error));
  });
 },report.start.timeline.cues.at(-1).endMs+500);
 assert.deepEqual(report.naturalTrace.seen.sort(),report.start.timeline.cues.map(c=>c.id).sort());for(const row of report.naturalTrace.rows){assert.deepEqual(row.equipmentModes,[row.mode,row.mode]);assert.equal(row.body,report.start.body);}assert.equal(report.naturalTrace.rows.at(-1).heading,0);assert.equal(report.naturalTrace.rows.at(-1).mode,'flow');
 await game.evaluate(async g=>{await g.stop();await g.exitVr();});
 if((await game.locator('[data-role="menu-button"]').getAttribute('aria-expanded'))!=='true')await game.locator('[data-role="menu-button"]').click();
 await game.locator('[data-role="vr-play-button"]').click();
 await page.waitForFunction(()=>document.querySelector('aero-game')?.graph.gameplay.getSnapshot().session.state==='playing'||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:90000});
 report.restarted=await observe();delete report.restarted.ink;assert.equal(report.restarted.lastError,null);assert.equal(report.restarted.mode.currentMode,'flow');assert.ok(report.restarted.session.timelinePositionMs<2000);assert.ok(Math.abs(report.restarted.laneYaw)<.01);assert.equal(report.restarted.sign?.enabled??false,false);
 await game.evaluate(async g=>{await g.stop();await g.exitVr();});
 await checkNetwork();assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedResponses,[]);assert.deepEqual(report.network.failedRequests,[]);report.status='client-import-native-five-cue-lifecycle-pass';
}catch(error){report.status='fail';report.failure=error.stack??String(error);if(page)await page.screenshot({path:`${out}/failure.png`,fullPage:true}).catch(()=>{});process.exitCode=1;}
finally{
 // Preserve observations and JSON even if the native run or browser cleanup fails.
 if(browser)try{await browser.close();}catch(error){report.cleanupError=error.stack??String(error);report.status='fail';process.exitCode=1;}
 await Promise.all(pendingNetwork);
 await writeFile(`${out}/result.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
