import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/node_modules/playwright/index.mjs';
const profile=process.env.ENGINE_REVIEW_PROFILE??'mixed-ninety';
const profiles={
 'mixed-ninety':{mode:'mixed',direction:'ninety',baseMode:'flow'},
 'mixed-forward':{mode:'mixed',direction:null,baseMode:'flow'},
 'boxing-ninety':{mode:null,direction:'ninety',baseMode:'boxing'},
};
assert.ok(Object.hasOwn(profiles,profile),'Unknown ENGINE_REVIEW_PROFILE: '+profile);
const {mode,direction,baseMode}=profiles[profile];
const tag=process.argv[2]??(profile==='mixed-ninety'?'generated-typed-private-6b55-hard':`generated-typed-private-6b55-hard-${profile}`);
const out=`/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.tmp/engine-review-${tag}`;
await mkdir(out,{recursive:true});
const fixture=process.env.ENGINE_REVIEW_PACKAGE??'/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/typed-knee-priority-6b55-Hard/typed-knee-priority-6b55-hard-v3.aeropkg';
// Actual producer handoff/converted/chart binding identity, NOT the bootstrap song ID.
const expectedPackageId='ab-songpkg-the-wall-f3bb30361fa0-hard';
const expectedSha256='958670ecb0f07232f95e81b93c4843cf94f1ce13a9e62ebd5d8d0041b61aebf6';
const report={build:process.env.ENGINE_REVIEW_BUILD??'UNSPECIFIED actual build (parent must supply coherent tuple)',
 profile,
 evidence:`PRIVATE approved6b55Hard typed-v3 LOCAL partial consumer proof (${profile}, selected actual typed windows/cuts). Closed service binary import + normal visible VR Start after normal web BeatSaver/manual bootstrap. Original audio/native transport and playing GPU frames under IWER. Not UI package-file import, installed original-row acceptance, scoring/results, physical Quest/knees/C19, webcam, full-circle positive or V6 fidelity.`,
 kneeScope:'Three producer knee profiles are alternatives, not simultaneous actions. Observe metadata only; native knees remain OFF. No physical knee proof.',
 expectedPackageId,expectedSha256,errors:[],warnings:[],requests:[],failedResponses:[],failedRequests:[],captures:[],status:'running'};
let browser,page;
try{
 const bytes=await readFile(fixture);
 report.fixture={path:fixture,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 assert.equal(bytes.length,11731430);assert.equal(report.fixture.sha256,expectedSha256);
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1280,height:720}});page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.stack??e.message));
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());else if(m.type()==='warning'&&report.warnings.length<100)report.warnings.push(m.text());});
 page.on('request',r=>{if(report.requests.length<1000)report.requests.push({url:r.url(),method:r.method(),type:r.resourceType()});});
 page.on('response',r=>{if(r.status()>=400)report.failedResponses.push({status:r.status(),url:r.url()});});
 page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),failure:r.failure()}));
 const iwer=await readFile('/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js','utf8');
 await page.addInitScript({content:`${iwer}\n;(()=>{const d=new IWER.XRDevice(IWER.metaQuest2);d.installRuntime({forceInstall:true});d.position.set(0,1.7,0);d.controllers.left.position.set(-.75,1.45,-.05);d.controllers.right.position.set(.75,1.45,-.05);window.__engineReviewXr=d;})();`});
 await page.goto('http://127.0.0.1:4187/',{waitUntil:'load',timeout:60000});
 await page.waitForFunction(()=>Boolean(document.querySelector('aero-game')?.authoredTransitionSelection)||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:120000});
 const game=page.locator('aero-game');
 report.bootstrap=await game.evaluate(g=>({lastError:g.lastError,selection:g.authoredTransitionSelection,schemaVersion:g.graph.content.getMusicalVariants()?.schemaVersion}));
 assert.equal(report.bootstrap.lastError,null);assert.equal(report.bootstrap.schemaVersion,3);
 assert.equal(report.bootstrap.selection.mode,'mixed');assert.equal(report.bootstrap.selection.direction,'ninety');
 // Existing closed authoring binary import + existing normal library APIs. No UI injection,
 // ZIP reconversion, graph/store assignment, sidecar rewrite or hosted private binary.
 report.packageImport=await game.evaluate(async(g,{base64,packageId,baseMode})=>{
  const binary=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  const imported=await g.graph.authoring.importPackage(binary);
  await g.refreshLibrary(g.connectedGeneration,{preferredCollectionId:imported.collection.collectionId});
  await g.requestLibrarySelection(imported.collection.collectionId,packageId);
  const content=g.graph.content.getSnapshot();
  const rulesets=baseMode==='boxing'?['boxing_collider_vr_v1','boxing_collider_v1']:['flow_colliders_v1'];
  const selected=rulesets.map(id=>content.variants.find(v=>v.mode===baseMode&&v.rulesetId===id&&!v.modifierIds.length)).find(Boolean);
  if(!selected)throw Error('Actual6b55Hard package has no normal unmodified selected collider variant');
  await g.selectVariant(selected.variantId);
  return{boundary:'closed service binary import + normal library selection; not UI file import',collectionId:imported.collection.collectionId,packageId,selectedVariant:selected,bytes:binary.length};
 },{base64:bytes.toString('base64'),packageId:expectedPackageId,baseMode});
 await page.waitForFunction(id=>{const g=document.querySelector('aero-game'),c=g?.graph.content.getSnapshot();return Boolean(g?.lastError)||(c?.state==='ready'&&c.packageId===id);},expectedPackageId,{timeout:60000});
 report.loaded=await game.evaluate(g=>{const c=g.graph.content.getSnapshot();return{lastError:g.lastError,packageId:c.packageId,generation:c.generation,selected:c.selectedVariant,events:c.resolvedEvents.length,annotations:g.graph.content.getMusicalVariants()};});
 const annotations=report.loaded.annotations;
 assert.equal(report.loaded.lastError,null);assert.equal(report.loaded.packageId,expectedPackageId);
 assert.equal(report.loaded.selected.mode,baseMode);assert.equal(report.loaded.selected.rulesetId,report.packageImport.selectedVariant.rulesetId);
  assert.equal(report.loaded.selected.variantId,report.packageImport.selectedVariant.variantId);
 assert.deepEqual(report.loaded.selected.modifierIds,[]);assert.equal(report.loaded.events,baseMode==='boxing'?280:449);
 assert.equal(annotations.schema,'aerobeat.musical-variants');assert.equal(annotations.schemaVersion,3);assert.equal(annotations.plannerVersion,'3.0.0');assert.equal(annotations.durationMs,259000);
 assert.ok(annotations.chartBindings.some(binding=>binding.packageId===expectedPackageId&&binding.chartIds.includes('ab-chart-the-wall-flow-hard')));
 const mixed=annotations.plans.find(p=>p.variant==='mixed'),ninety=annotations.plans.find(p=>p.variant==='ninety');
 assert.equal(mixed.transitions.length,8);assert.equal(ninety.transitions.length,8);
 assert.equal(annotations.plans.find(p=>p.variant==='full-circle').transitions.length,0);assert.deepEqual(annotations.stanceActions,[]);
 assert.equal(mixed.cueDurationMs,2400);assert.equal(ninety.cueDurationMs,600);
 assert.deepEqual(annotations.kneePlans.map(p=>p.hands),[['left'],['left','right'],['right']]);
 for(const [plan,duration] of [[mixed,2400],[ninety,600]])for(const cut of plan.transitions){assert.ok(Math.abs(cut.cutTimeMs-cut.cueTimeMs-duration)<.01);assert.ok(cut.cutTimeMs<annotations.durationMs);}
 assert.equal(ninety.transitions.at(-1).state.clockPosition,12);assert.equal(ninety.transitions.at(-1).state.headingDegrees,0);
 // Derive windows/state only from selected ACTUAL loaded plans.
 const modePlan=mode===null?null:mixed,headingPlan=direction===null?null:ninety;
 const modeCuts=modePlan?.transitions??[],headingCuts=headingPlan?.transitions??[];
 const initialMode=modePlan?.initialState.mode??report.loaded.selected.mode;
 const forward={clockPosition:12,headingDegrees:0};
 const expectedCues=modeCuts.map(c=>({id:c.id,kind:c.state.mode,startMs:c.cueTimeMs,endMs:c.cutTimeMs}));
 let previousHeading=headingPlan?.initialState.headingDegrees??0;
 for(const c of headingCuts){const delta=(c.state.headingDegrees-previousHeading+540)%360-180;assert.notEqual(delta,0);expectedCues.push({id:c.id,kind:delta<0?'left':'right',startMs:c.cueTimeMs,endMs:c.cutTimeMs});previousHeading=c.state.headingDegrees;}
 expectedCues.sort((a,b)=>a.startMs-b.startMs);report.expectedCues=expectedCues;report.expectedWindowCount=expectedCues.length;
  report.evidence=report.evidence.replace('selected actual',`${expectedCues.length} selected actual`);
 const stateAt=ms=>{
  let mode=initialMode,heading={...(headingPlan?.initialState??forward)};
  for(const cut of modeCuts)if(cut.cutTimeMs<=ms)mode=cut.state.mode;
  for(const cut of headingCuts)if(cut.cutTimeMs<=ms)heading={...cut.state};
  return{mode,...heading,cue:expectedCues.find(c=>c.startMs<=ms&&ms<c.endMs)??null};
 };
 const selection={packageId:expectedPackageId,mode,direction};
  await game.evaluate(async(g,selection)=>{await g.setAuthoredTransitionSelection(selection);},selection);
 report.selection=await game.evaluate(g=>g.authoredTransitionSelection);
 assert.deepEqual(report.selection,selection);
 const startVisible=async()=>{
  const menu=game.locator('[data-role="menu-button"]');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
  const start=game.locator('[data-role="vr-play-button"]');assert.equal(await start.isVisible(),true);await start.click();
  await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return Boolean(g?.lastError)||(g?.graph.gameplay.getSnapshot().session.state==='playing'&&g.graph.audio.getClockSnapshot().playing);},null,{timeout:90000});
 };
 const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const pause=()=>game.evaluate(async g=>{g.enqueueVisualTestPause();await g.transportIntentTail;});
 const play=()=>game.evaluate(async g=>{g.enqueueVisualTestPlay();await g.transportIntentTail;});
 const audioPlaying=()=>page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g?.graph.gameplay.getSnapshot().session.state==='playing'&&g.graph.audio.getClockSnapshot().playing;});
 const seek=async ms=>{await game.evaluate(async(g,ms)=>{g.enqueueVisualTestSeek(ms);await g.transportIntentTail;},ms);await settle();};
 const observe=()=>game.evaluate(g=>{const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),sign=r.transitionSign;return{lastError:g.lastError,session:s.session,mode:s.authoredModePlan,heading:s.authoredHeadingPlan,selectedVariant:s.selectedVariant,audio:g.graph.audio.getClockSnapshot(),modelNowMs:r.lastModel?.nowMs,presentation:r.lastModel?.presentation,equipmentModes:g.currentEquipmentPoses?.map(p=>p.mode),laneYaw:r.gameplayLaneRoot?.getLocalEulerAngles().y,body:JSON.stringify(g.xrPresentation?.body),sign:sign?{enabled:sign.root.enabled,active:sign.active,parent:sign.root.parent?.name}:null};});
 await startVisible();
 report.start=await game.evaluate(g=>({lastError:g.lastError,session:g.graph.gameplay.getSnapshot().session,audio:g.graph.audio.getClockSnapshot(),setup:g.activeSessionSetup,timeline:g.authoredTransitionsForContent()?.timeline,body:JSON.stringify(g.xrPresentation?.body)}));
 assert.equal(report.start.lastError,null);assert.equal(report.start.session.state,'playing');assert.equal(report.start.audio.playing,true);
 assert.equal(report.start.setup.spawnDistanceOverride.enabled,false);assert.equal(report.start.setup.kneeStrikesEnabled,false);
 assert.ok(Math.abs(report.start.audio.durationSeconds-270.759456)<.15);
 assert.deepEqual(report.start.timeline.cues,expectedCues);assert.equal(report.start.timeline.modeTransitions.length,modeCuts.length);assert.equal(report.start.timeline.headingTransitions.length,headingCuts.length);assert.deepEqual(report.start.timeline.stanceActions,[]);
 const lastCut=Math.max(...expectedCues.map(c=>c.endMs));
 assert.ok(lastCut<annotations.durationMs&&lastCut<report.start.audio.durationSeconds*1000);
 report.selectionLock=await game.evaluate(async g=>{try{await g.setAuthoredTransitionSelection(null);return'not locked';}catch(e){return e.message;}});assert.match(report.selectionLock,/locked/);
 // Same controlled IWER head/controller input as approved native-five. This does NOT
 // assign XR body/calibration, renderer lane/rig, gameplay heading, or world/camera state.
 const followHeading=async ms=>{
  const heading=stateAt(ms).headingDegrees,yaw=heading>180?360-heading:-heading;
  await page.evaluate(({yaw,p})=>{const d=window.__engineReviewXr,a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);d.position.set(p.x-p.x*c-p.z*s,1.7,p.z+p.x*s-p.z*c);d.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));for(const[hand,x]of[['left',-.75],['right',.75]]){d.controllers[hand].position.set(p.x+(x-p.x)*c+(-.05-p.z)*s,1.45,p.z-(x-p.x)*s+(-.05-p.z)*c);d.controllers[hand].quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));}},{yaw,p:JSON.parse(report.start.body).bodyCentreM});
 };
 // SDK snapshots expose absent authored plans as null; ordinary mode comes from selectedVariant.
 const verifyPlans=(snapshot,expected)=>{
  assert.equal(snapshot.selectedVariant.mode,expected.mode);
  if(modePlan)assert.equal(snapshot.mode.currentMode,expected.mode);
  else{
   assert.equal(snapshot.mode,null,'Unselected SDK mode plan must be absent');
   assert.equal(snapshot.selectedVariant.variantId,report.loaded.selected.variantId);
   assert.equal(snapshot.selectedVariant.rulesetId,report.loaded.selected.rulesetId);
   assert.deepEqual(snapshot.selectedVariant.modifierIds,[]);
  }
  if(headingPlan){
   assert.equal(snapshot.heading.currentState.headingDegrees,expected.headingDegrees);
   assert.equal(snapshot.heading.currentState.clockPosition,expected.clockPosition);
  }else assert.equal(snapshot.heading,null,'Unselected SDK heading plan must be absent');
 };
 const verify=(snapshot,ms)=>{
  const expected=stateAt(ms);verifyPlans(snapshot,expected);
  assert.equal(snapshot.lastError,null);

  assert.deepEqual(snapshot.equipmentModes,[expected.mode,expected.mode]);assert.equal(snapshot.presentation,expected.mode==='boxing'?'boxing_collider':'flow');
  const yaw=expected.headingDegrees>180?360-expected.headingDegrees:-expected.headingDegrees;
  assert.ok(Math.abs(((snapshot.laneYaw-yaw+540)%360)-180)<.01);assert.equal(snapshot.body,report.start.body,'Held committed calibration/body changed');
  if(expected.cue){
   assert.equal(snapshot.sign?.enabled,true);assert.equal(snapshot.sign.active.cue.id,expected.cue.id);assert.equal(snapshot.sign.active.cue.kind,expected.cue.kind);
   assert.equal(snapshot.sign.parent,'aero-gameplay-lane');
   const duration=['boxing','flow'].includes(expected.cue.kind)?2400:600;
   assert.ok(Math.abs(snapshot.sign.active.elapsedMs-(ms-expected.cue.startMs))<2);
   assert.ok(Math.abs(snapshot.sign.active.phase-snapshot.sign.active.elapsedMs/duration)<1e-8);
  }else assert.equal(snapshot.sign?.enabled??false,false);
 };
 await pause();
 for(const [index,cue]of expectedCues.entries()){
  const target=(cue.startMs+cue.endMs)/2;await followHeading(target);await seek(target);
  const snapshot=await observe();verify(snapshot,target);assert.equal(snapshot.session.state,'paused_manual');assert.equal(snapshot.audio.playing,false);
  const capture={index,cue,target,snapshot};report.captures.push(capture);
  const live=await game.evaluate(async(g,id)=>{
   const r=g.graph.renderer,app=r.app;
   return await new Promise((resolve,reject)=>{
    let timer,done=false,frames=0,first=null,last=null,transport='not enqueued';const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);app.off('postrender',capture);error?reject(error):resolve(value);};
    const capture=()=>{
     const s=g.graph.gameplay.getSnapshot(),audio=g.graph.audio.getClockSnapshot();
     frames++;last={state:s.session.state,audio,modelNowMs:r.lastModel?.nowMs,cueId:r.transitionSign.active?.cue.id,enabled:r.transitionSign.root.enabled,sameApp:app===g.graph.renderer.app};first??=last;
     // Both native states must be admitted; session.playing alone races audio resume.
     if(s.session.state!=='playing'||!audio.playing||r.transitionSign.active?.cue.id!==id)return;
     try{
      const gl=app.graphicsDevice.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
      const oldRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),oldRb=gl.getParameter(gl.RENDERBUFFER_BINDING),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();
      try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldDraw);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);}finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldRead);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);gl.bindRenderbuffer(gl.RENDERBUFFER,oldRb);gl.deleteRenderbuffer(rb);gl.deleteFramebuffer(fb);}
      if(pixels[3]===0)throw Error('Native framebuffer capture is empty');
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
      for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);ctx.putImageData(image,0,0);
      // .15: bind readability to this actual native frame, not DOM or a second scene.
       const hud=r.xrHud?.entity,camera=r.cameraEntity?.camera,pc=r.playcanvas,viewport={width:w,height:h};
       if(!hud||!camera)throw Error('Playing native score HUD missing');
       const corners=[[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]].map(([x,z])=>{const p=camera.camera.worldToScreen(hud.getWorldTransform().transformPoint(new pc.Vec3(x,0,z)),w,h);return{x:p.x,y:p.y};});
       const hudProof={enabled:Boolean(hud.enabled&&hud.render?.enabled),parent:hud.parent?.name,text:r.xrHud.drawnKey,viewport:{width:viewport.width,height:viewport.height},bounds:{left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))},facingCamera:hud.up.dot(new pc.Vec3().sub2(r.cameraEntity.getPosition(),hud.getPosition()))};
       finish(null,{width:w,height:h,png:canvas.toDataURL('image/png'),snapshot:{lastError:g.lastError,session:s.session,mode:s.authoredModePlan,heading:s.authoredHeadingPlan,selectedVariant:s.selectedVariant,audio,modelNowMs:r.lastModel.nowMs,presentation:r.lastModel.presentation,equipmentModes:g.currentEquipmentPoses.map(p=>p.mode),laneYaw:r.gameplayLaneRoot.getLocalEulerAngles().y,body:JSON.stringify(g.xrPresentation.body),hud:hudProof,sign:{enabled:r.transitionSign.root.enabled,active:r.transitionSign.active,parent:r.transitionSign.root.parent?.name}}});
     }catch(error){finish(error);}
    };
    app.on('postrender',capture);timer=setTimeout(()=>{const current=g.graph.renderer;finish(new Error('No actual playing native GPU frame for '+id+' '+JSON.stringify({frames,transport,first,last,fresh:{state:g.graph.gameplay.getSnapshot().session.state,audio:g.graph.audio.getClockSnapshot(),modelNowMs:current.lastModel?.nowMs,cueId:current.transitionSign?.active?.cue.id,enabled:current.transitionSign?.root.enabled,sameApp:app===current.app,xrPresent:Boolean(g.xrPresentation)}})));},15000);
    g.enqueueVisualTestPlay();transport='pending';g.transportIntentTail.then(()=>{transport='resolved';},error=>{transport='rejected';finish(error);});
   });
  },cue.id);
  const {png,...proof}=live;capture.live=proof;
  capture.png=`${out}/${String(index+1).padStart(2,'0')}-${cue.kind}-playing-gpu.png`;await writeFile(capture.png,Buffer.from(png.split(',')[1],'base64'));
  const hud=live.snapshot.hud,bounds=hud.bounds,hudLabel=`${cue.id} clock${headingPlan?live.snapshot.heading.currentState.clockPosition:12} ${JSON.stringify(hud)}`;
   assert.equal(hud.enabled,true,hudLabel);assert.ok(hud.text.startsWith('normal')&&hud.text.includes('Score '),hudLabel);assert.ok(hud.facingCamera>0,hudLabel);
   assert.ok(Object.values(bounds).every(Number.isFinite)&&hud.viewport.width>0&&hud.viewport.height>0,hudLabel);
   assert.ok(bounds.left>=0&&bounds.right<=hud.viewport.width&&bounds.top>=0&&bounds.bottom<=hud.viewport.height&&bounds.right>bounds.left&&bounds.bottom>bounds.top,'Native score HUD clipped: '+hudLabel);
   verify(live.snapshot,live.snapshot.modelNowMs);assert.equal(live.snapshot.session.state,'playing');assert.equal(live.snapshot.audio.playing,true);assert.equal(live.snapshot.sign.active.cue.id,cue.id);
  assert.ok(live.snapshot.modelNowMs>=cue.startMs&&live.snapshot.modelNowMs<cue.endMs);
  await pause();await followHeading(cue.endMs+1);await seek(cue.endMs+1);
  capture.after=await observe();verify(capture.after,cue.endMs+1);
 }
 report.paused=await observe();await settle();report.pauseHeld=await observe();
 assert.equal(report.pauseHeld.audio.playing,false);assert.ok(Math.abs(report.pauseHeld.audio.positionSeconds-report.paused.audio.positionSeconds)<.001);
 await play();await audioPlaying();report.resumed=await observe();assert.equal(report.resumed.session.state,'playing');assert.equal(report.resumed.audio.playing,true);verify(report.resumed,report.resumed.modelNowMs);
 await pause();
 const naturalStartMs=Math.max(0,expectedCues[0].startMs-1000),naturalEndMs=lastCut+500;
 const timeoutMs=Math.ceil(naturalEndMs-naturalStartMs+60000);
 report.naturalSpan={startMs:naturalStartMs,endMs:naturalEndMs,timeoutMs};
 await followHeading(naturalStartMs);await seek(naturalStartMs);verify(await observe(),naturalStartMs);
 // Admit audio BEFORE installing natural sampler; keep every after-start check strict.
 await play();await audioPlaying();
 report.naturalTrace=await game.evaluate(async(g,{modePlan,headingPlan,initialMode,selectedVariant,cues,endMs,timeoutMs,heldBody})=>{
  const app=g.graph.renderer.app,d=window.__engineReviewXr,p=JSON.parse(heldBody).bodyCentreM,rows=[],seen=new Set();let frames=0,lastKey='',lastYaw=null;
  return await new Promise((resolve,reject)=>{
   let timer,done=false;const finish=error=>{if(done)return;done=true;clearTimeout(timer);app.off('postrender',sample);error?reject(error):resolve({frames,seen:[...seen],rows,audioEnd:g.graph.audio.getClockSnapshot()});};
   const sample=()=>{try{
    const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),now=r.lastModel.nowMs,audio=g.graph.audio.getClockSnapshot(),mode=s.selectedVariant.mode,heading=s.authoredHeadingPlan?.currentState??null;
    const equipmentModes=g.currentEquipmentPoses.map(x=>x.mode),body=JSON.stringify(g.xrPresentation.body),laneYaw=r.gameplayLaneRoot.getLocalEulerAngles().y,presentation=r.lastModel.presentation;
    let expectedMode=initialMode,expectedHeading=headingPlan?.initialState??{clockPosition:12,headingDegrees:0};
    for(const cut of modePlan?.transitions??[])if(cut.cutTimeMs<=now)expectedMode=cut.state.mode;
    for(const cut of headingPlan?.transitions??[])if(cut.cutTimeMs<=now)expectedHeading=cut.state;
    const expectedCue=cues.find(c=>c.startMs<=now&&now<c.endMs)??null,cue=r.transitionSign.root.enabled?r.transitionSign.active?.cue:null;
    frames++;
    if(s.session.state!=='playing'||!audio.playing)throw Error('Natural admitted segment left native playing state');
    if(g.lastError)throw Error(String(g.lastError));
    if(mode!==expectedMode)throw Error('Natural actual selected mode mismatch at '+now);
     if(modePlan){if(s.authoredModePlan?.currentMode!==expectedMode)throw Error('Natural SDK mode cut mismatch at '+now);}
     else if(s.authoredModePlan!==null||s.selectedVariant.variantId!==selectedVariant.variantId||s.selectedVariant.rulesetId!==selectedVariant.rulesetId||s.selectedVariant.modifierIds.length)throw Error('Natural ordinary variant changed or unselected mode plan active');
     if(headingPlan){if(!heading||heading.headingDegrees!==expectedHeading.headingDegrees||heading.clockPosition!==expectedHeading.clockPosition)throw Error('Natural heading/clock cut mismatch at '+now);}
     else if(s.authoredHeadingPlan!==null)throw Error('Natural unselected heading plan active');
    if(equipmentModes.length!==2||equipmentModes.some(m=>m!==mode)||presentation!==(mode==='boxing'?'boxing_collider':'flow'))throw Error('Natural two-tool/presentation mismatch');
    const yaw=expectedHeading.headingDegrees>180?360-expectedHeading.headingDegrees:-expectedHeading.headingDegrees;
    if(Math.abs(((laneYaw-yaw+540)%360)-180)>.01||body!==heldBody)throw Error('Natural common lane/held calibration-body mismatch');
    if((cue?.id??null)!==(expectedCue?.id??null))throw Error('Natural typed cue visibility mismatch at '+now);
    if(cue){
     seen.add(cue.id);const animation=['boxing','flow'].includes(cue.kind)?2400:600,active=r.transitionSign.active;
     if(cue.kind!==expectedCue.kind||Math.abs(active.elapsedMs-(now-cue.startMs))>2||Math.abs(active.phase-active.elapsedMs/animation)>1e-8)throw Error('Natural typed cue animation mismatch');
    }
    const key=JSON.stringify([cue?.id??null,mode,heading,equipmentModes]);
    if(key!==lastKey||now>=endMs){rows.push({nowMs:now,cue:cue??null,mode,heading,presentation,equipmentModes,laneYaw,body,audio});lastKey=key;}
    // Controlled IWER headset/controller input only, exactly the existing native-five follow.
    if(yaw!==lastYaw){const a=yaw*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);d.position.set(p.x-p.x*c-p.z*sn,1.7,p.z+p.x*sn-p.z*c);d.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));for(const[hand,x]of[['left',-.75],['right',.75]]){d.controllers[hand].position.set(p.x+(x-p.x)*c+(-.05-p.z)*sn,1.45,p.z-(x-p.x)*sn+(-.05-p.z)*c);d.controllers[hand].quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));}lastYaw=yaw;}
    if(now>=endMs)finish();
   }catch(error){finish(error);}};
   app.on('postrender',sample);timer=setTimeout(()=>finish(new Error('Actual original-audio typed passage exceeded derived timeout '+timeoutMs)),timeoutMs);
  });
 },{modePlan,headingPlan,initialMode,selectedVariant:report.loaded.selected,cues:expectedCues,endMs:naturalEndMs,timeoutMs,heldBody:report.start.body});
 assert.deepEqual(report.naturalTrace.seen.sort(),expectedCues.map(c=>c.id).sort());
 for(const [index,cue]of expectedCues.entries()){
  const nextStart=expectedCues[index+1]?.startMs??Infinity;
  const row=report.naturalTrace.rows.find(row=>row.nowMs>=cue.endMs&&row.nowMs<nextStart&&row.cue===null);
  assert.ok(row,'No naturally observed committed cut for '+cue.id);
  const expected=stateAt(row.nowMs);assert.equal(row.mode,expected.mode);if(headingPlan){assert.equal(row.heading.headingDegrees,expected.headingDegrees);assert.equal(row.heading.clockPosition,expected.clockPosition);}else assert.equal(row.heading,null);
 }
 const end=report.naturalTrace.rows.at(-1);
 if(headingPlan){assert.equal(end.heading.clockPosition,12);assert.equal(end.heading.headingDegrees,0);}else assert.equal(end.heading,null);
  assert.equal(end.mode,stateAt(end.nowMs).mode);assert.equal(end.cue,null);
 assert.ok(end.nowMs>=naturalEndMs&&end.nowMs<annotations.durationMs&&end.nowMs<report.start.audio.durationSeconds*1000);assert.equal(report.naturalTrace.audioEnd.playing,true);
 await game.evaluate(async g=>{await g.stop();await g.exitVr();});await page.waitForFunction(()=>!document.querySelector('aero-game')?.xrPresentation);
 report.stopped=await observe();assert.equal(report.stopped.audio.playing,false);
 // Last genuine turn ends forward; no world/body/camera reset is injected for restart.
 await startVisible();report.restarted=await observe();
 assert.equal(report.restarted.lastError,null);assert.equal(report.restarted.session.state,'playing');assert.equal(report.restarted.audio.playing,true);
 assert.ok(report.restarted.session.timelinePositionMs<expectedCues[0].endMs);verifyPlans(report.restarted,{mode:initialMode,...(headingPlan?.initialState??forward)});
 assert.deepEqual(report.restarted.equipmentModes,[initialMode,initialMode]);assert.equal(report.restarted.presentation,initialMode==='boxing'?'boxing_collider':'flow');
  if(headingPlan){assert.equal(report.restarted.heading.currentState.clockPosition,12);assert.equal(report.restarted.heading.currentState.headingDegrees,0);}else assert.equal(report.restarted.heading,null);
  assert.ok(Math.abs(report.restarted.laneYaw)<.01);
 // The first genuine MODE window starts41.86ms into this chart; it can legitimately
 // be visible during restart. Compare it to the real clock instead of requiring no sign.
 const restartedCue=expectedCues.find(c=>c.startMs<=report.restarted.modelNowMs&&report.restarted.modelNowMs<c.endMs);
 assert.equal(report.restarted.sign?.enabled??false,Boolean(restartedCue));if(restartedCue)assert.equal(report.restarted.sign.active.cue.id,restartedCue.id);
 await game.evaluate(async g=>{await g.stop();await g.exitVr();});await page.waitForFunction(()=>!document.querySelector('aero-game')?.xrPresentation);
 const menu=game.locator('[data-role="menu-button"]');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();assert.equal(await game.locator('[data-role="vr-play-button"]').isVisible(),true);
 report.signoff=await observe();assert.equal(report.signoff.audio.playing,false);assert.equal(report.signoff.sign?.enabled??false,false);
 const origin=new URL(page.url()).origin;assert.deepEqual(report.requests.filter(r=>{const u=new URL(r.url);return u.origin===origin&&/\.aeropkg$/i.test(u.pathname);}),[],'Private binary must remain outside static dist');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedResponses,[]);assert.deepEqual(report.failedRequests,[]);
 report.status=profile==='mixed-ninety'?'generated-typed-v3-private-sixteen-cue-local-partial-consumer-pass':`generated-typed-v3-private-${profile}-eight-cue-local-partial-consumer-pass`;
}catch(error){report.status='fail';report.failure=error.stack??String(error);process.exitCode=1;if(page)await page.screenshot({path:`${out}/failure.png`,fullPage:true}).catch(e=>{report.failureScreenshotError=String(e);});}
finally{if(browser)try{await browser.close();}catch(error){report.cleanupError=error.stack??String(error);report.status='fail';process.exitCode=1;}await writeFile(`${out}/result.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
