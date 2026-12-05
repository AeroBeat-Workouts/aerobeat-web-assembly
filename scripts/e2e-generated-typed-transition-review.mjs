import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from '/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/node_modules/playwright/index.mjs';
const profile=process.env.ENGINE_REVIEW_PROFILE??'mixed-ninety';
const profiles={
 'mixed-ninety':{mode:'mixed',direction:'ninety',baseMode:'flow'},
 'mixed-forward':{mode:'mixed',direction:null,baseMode:'flow'},
 'boxing-ninety':{mode:null,direction:'ninety',baseMode:'boxing'},
 'mixed-camera':{mode:'mixed',direction:null,baseMode:'flow'},
 'full-circle-prototype':{mode:null,direction:'full-circle',baseMode:'flow'},
 'mixed-angle-prototype':{mode:null,direction:'lane-turns',baseMode:'flow'},
};
assert.ok(Object.hasOwn(profiles,profile),'Unknown ENGINE_REVIEW_PROFILE: '+profile);
const {mode,direction}=profiles[profile];
const baseMode=profile==='mixed-angle-prototype'?(process.env.ENGINE_REVIEW_NATIVE_MODE??'flow'):profiles[profile].baseMode;
assert.ok(['flow','boxing'].includes(baseMode),'ENGINE_REVIEW_NATIVE_MODE must be flow or boxing');
const camera=profile==='mixed-camera';
const prototype=profile==='full-circle-prototype';
const mixedAngle=profile==='mixed-angle-prototype',fileChooser=prototype||mixedAngle;
if(mixedAngle){
 assert.ok(process.env.ENGINE_REVIEW_PACKAGE,'mixed-angle-prototype requires the actual ENGINE_REVIEW_PACKAGE');
 assert.match(process.env.ENGINE_REVIEW_SHA256??'',/^[a-f0-9]{64}$/,'mixed-angle-prototype requires supplier ENGINE_REVIEW_SHA256');
}
// Read-only adaptation of the raw observer in e2e-accessibility-modifiers.mjs349–459.
// Install BEFORE Start so calibration's held video can establish the cut anchor.
const beginCameraMotion=game=>game.evaluate(g=>{
 const started=performance.now(),result={observer:'synchronous gameplay.subscribe + RVFC80x45',beforeScore:0,afterScore:0,observations:[],pixelAnchors:[],continuousMotionHit:null,pixelError:null,observerError:null,phaseLimitation:'No stable-pixels-to-motion cut observed.',last:null};
 let finished=false,unsubscribe=()=>{},callbackId=null,rafId=null,video=null,anchor=null,lastFrame=null,lastPixels=null,stableSince=null,resolve;
 const promise=new Promise(r=>{resolve=r;});
 const finish=()=>{if(finished)return;finished=true;clearTimeout(timeout);unsubscribe();if(rafId!==null)cancelAnimationFrame(rafId);if(callbackId!==null&&video)video.cancelVideoFrameCallback(callbackId);result.elapsedMs=performance.now()-started;resolve(result);};
 const timeout=setTimeout(finish,45000);
 window.__engineReviewCameraMotion={promise,finish};
 const score=s=>s.scorePartitions.filter(p=>!String(p.partitionId).endsWith('|input:xr')).reduce((n,p)=>n+Number(p.score??0),0);
 const before=g.graph.gameplay.getSnapshot(),seen=new Set(before.judgements.filter(j=>!j.shadow).map(j=>`${j.eventId}:${j.result}`));
 result.beforeScore=result.afterScore=score(before);
 const attach=()=>{if(finished)return;try{
  const surface=g.getCameraPreviewSurface?.();video=surface instanceof HTMLVideoElement?surface:surface?.videoElement??surface?.video??g.videoElement?.();
  if(!(video instanceof HTMLVideoElement)||video.readyState<2){rafId=requestAnimationFrame(attach);return;}
  if(typeof video.requestVideoFrameCallback!=='function')throw Error('Actual video frame callback unavailable');
  const canvas=new OffscreenCanvas(80,45),pixels=canvas.getContext('2d',{willReadFrequently:true});if(!pixels)throw Error('Raw pixel readback unavailable');pixels.imageSmoothingEnabled=false;
  const onFrame=(now,metadata)=>{if(finished)return;try{
   pixels.drawImage(video,0,0,80,45);const data=pixels.getImageData(0,0,80,45).data,mediaTime=metadata.mediaTime;
   const gap=lastFrame?mediaTime-lastFrame.mediaTime:null,dense=lastFrame&&gap>0&&gap<=.5&&now-lastFrame.observedAtMs<=500;
   const same=dense&&lastPixels&&data.every((value,index)=>value===lastPixels[index]);
   if(!dense){stableSince=mediaTime;anchor=null;result.phaseLimitation='Video callback gap/rollback invalidated cut phase.';}
   else if(same)stableSince??=lastFrame.mediaTime;
   else{if(stableSince!==null&&lastFrame.mediaTime-stableSince>=1.5){anchor={mediaTime,observedAtMs:now,stableSeconds:lastFrame.mediaTime-stableSince,transitionUncertaintySeconds:gap};result.pixelAnchors.push(anchor);result.phaseLimitation='Measured cut; no qualifying native authored hit in .75–4.5s window.';}stableSince=null;}
   lastPixels=data;lastFrame={mediaTime,observedAtMs:now,presentedFrames:metadata.presentedFrames};callbackId=video.requestVideoFrameCallback(onFrame);
  }catch(error){result.pixelError=String(error);anchor=null;finish();}};
  callbackId=video.requestVideoFrameCallback(onFrame);
 }catch(error){result.pixelError=String(error);finish();}};
 attach();
 try{unsubscribe=g.graph.gameplay.subscribe(state=>{if(finished)return;try{
  const now=performance.now(),previousScore=result.afterScore,currentScore=score(state),input=g.graph.input.getSnapshot(),cv={status:g.graph.cv.getStatus(),frame:g.graph.cv.getLatestPoseFrame()},clock=g.graph.audio.getClockSnapshot(),rate=g.getWorkoutModifiersSnapshot().speed;
  result.afterScore=currentScore;
  const secondsSinceObservedCut=anchor&&lastFrame?lastFrame.mediaTime-anchor.mediaTime:null;
  const media={sourceKind:video?.srcObject?'MediaStream (file-loop offset unknown)':'unavailable',lastVideoFrame:lastFrame?{...lastFrame}:null,pixelCutAnchor:anchor?{...anchor}:null,secondsSinceObservedCut,safePhase:Boolean(anchor&&lastFrame&&now-lastFrame.observedAtMs<=500&&secondsSinceObservedCut>=.75&&secondsSinceObservedCut<=4.5)};
  result.last={session:state.session,media,score:currentScore,cv};
  for(const judgement of state.judgements.filter(j=>!j.shadow)){
   const key=`${judgement.eventId}:${judgement.result}`;if(seen.has(key))continue;seen.add(key);
   // Mixed keeps both native streams in the prepared content; the ordinary content
   // snapshot is restored to the initial stream and cannot identify Boxing hits.
   const segment=g.authoredTransitionsForContent()?.segments.find(s=>s.content.selectedVariant.variantId===state.selectedVariant?.variantId&&s.content.resolvedEvents.some(e=>e.eventId===judgement.eventId));
   const event=segment?.content.resolvedEvents.find(e=>e.eventId===judgement.eventId);
   const evidenceAgeMs=Number.isFinite(judgement.evidenceTimestampMs)?now-judgement.evidenceTimestampMs:null;
   const committedAgeMs=Number.isFinite(judgement.committedTimelinePositionMs)&&rate>0?(state.session.timelinePositionMs-judgement.committedTimelinePositionMs)/rate:null;
   const fresh=evidenceAgeMs!==null&&evidenceAgeMs>=0&&evidenceAgeMs<=500&&committedAgeMs!==null&&committedAgeMs>=0&&committedAgeMs<=500;
   const observation=structuredClone({judgement,event:event??null,mode:state.selectedVariant?.mode,variant:state.selectedVariant,firstSeenAtMs:now,evidenceAgeMs,committedAgeMs,fresh,media,score:currentScore,previousScore});result.observations.push(observation);
   if(judgement.result==='hit'){
    observation.hitEvidence=structuredClone({cv,input,equipment:g.currentEquipmentPoses,session:state.session,clock});
    if(event?.authoredBeat&&fresh&&media.safePhase&&input.latestEvidence?.provenance==='measured'&&state.session.purpose==='play'&&state.session.state==='playing'&&clock.playing&&currentScore>0&&currentScore>previousScore){result.continuousMotionHit=observation;result.phaseLimitation=null;finish();}
   }
  }
 }catch(error){result.observerError=String(error);finish();}});if(finished)unsubscribe();
 }catch(error){result.observerError=String(error);finish();}
});
// Controller-only adaptation of installSwingDriver/aim/toMetres in e2e-vr-visual-test.
// Runs on the real audio clock and native XR input; never writes body, score or judgements.
const installPreparationDriver=(game,preparation)=>game.evaluate((g,preparation)=>{
 const d=window.__engineReviewXr;
 const pose=(hand,jx,jy,pitch,depth=0)=>{
  const base=g.xrPresentation.calibration,lane=g.graph.renderer.gameplayLaneRoot.getLocalTransform().data,c={...base,facingYawRad:base.facingYawRad+Math.atan2(lane[8],lane[10])},right=(jx-1.5)*c.cellMetres,up=c.shoulderHeightM+(jy-1)*c.cellMetres,f=c.hitPlaneDistanceM+depth,s=Math.sin(c.facingYawRad),co=Math.cos(c.facingYawRad),a=c.facingYawRad/2,b=pitch*Math.PI/360;
  d.controllers[hand].position.set(c.bodyCentreM.x+right*co-f*s,up,c.bodyCentreM.z-right*s-f*co);
  d.controllers[hand].quaternion.set(Math.cos(a)*Math.sin(b),Math.sin(a)*Math.cos(b),-Math.sin(a)*Math.sin(b),Math.cos(a)*Math.cos(b));
 };
 const tick=()=>{
  if(!g.xrPresentation||g.graph.gameplay.getSnapshot().session.state!=='playing')return;
  const now=g.graph.audio.getClockSnapshot().positionSeconds*1000;
  for(const hand of ['left','right']){
   const e=preparation.find(e=>e.hand===hand&&now>=e.centerTimestampMs-500&&now<=e.centerTimestampMs+500);
   if(!e){pose(hand,hand==='left'?-.6:3.6,-.7,0);continue;}
   const b=e.authoredBeat;
   if(b.type==='note'){
    const t=Math.max(0,Math.min(1,(now-(e.centerTimestampMs-180))/360)),s=(t-.5)*2.4;
    pose(hand,b.placement%4+(b.direction==='left'||b.direction===2?-s:s),2-Math.floor(b.placement/4),60);
   }else{
    // Established canonical inward hook path: outside -> target -> inside.
    const cell=e.spatialTarget?.targetCell??b.spatialTarget?.targetCell,row=Math.floor(cell/4),setup=g.activeSessionSetup,
     tuning=typeof g.boxingHeightTuning==='function'?g.boxingHeightTuning(g.graph):null,
     y=tuning?tuning.shoulderWorldY+(tuning.offsets?.hook??0):row===0?1+(setup.topRowReachWU??.25):row===2?1-(setup.bottomRowReachWU??.25):1,
     m=g.xrPresentation.calibration.cellMetres,out=hand==='left'?-1:1,
     from={x:cell%4+out*.6/m,d:-.1},through={x:cell%4,d:-.04},to={x:cell%4-out*.35/m,d:.3},
     dist=(a,b)=>Math.hypot(b.x-a.x,(b.d-a.d)/m),l1=dist(from,through),l2=dist(through,to),share=l1/(l1+l2);
    let lo=0,hi=1;for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(mid*mid*(3-2*mid)<share)lo=mid;else hi=mid;}
    const t=Math.max(0,Math.min(1,(now-(e.centerTimestampMs-lo*160))/160)),travel=t*t*(3-2*t)*(l1+l2),[a,end,f]=travel<=l1?[from,through,travel/l1]:[through,to,(travel-l1)/l2];
    pose(hand,a.x+(end.x-a.x)*f,y,0,a.d+(end.d-a.d)*f);
   }
  }
 };
 clearInterval(window.__engineReviewSwingTimer);window.__engineReviewSwingTimer=setInterval(tick,4);
 const score=s=>s.scorePartitions.reduce((n,p)=>n+Number(p.score??0),0),initial=g.graph.gameplay.getSnapshot(),seen=new Set(initial.judgements.map(j=>JSON.stringify(j)));
 let previousScore=score(initial);const outcomes=[];
 // Read the actual gameplay-camera draw candidates after native stereo frustum culling.
 // Model alpha alone includes allocated, offscreen sky-prelude targets.
 window.__engineReviewRenderedTarget=object=>{
  const r=g.graph.renderer,camera=r.cameraEntity?.camera,layer=r.gameplayTargetLayer;
  if(!camera?.enabled||!camera.camera||!layer?.enabled||!camera.layers.includes(layer.id))throw Error('Actual gameplay target camera/layer unavailable');
  const roots=(r.assetPools.get(object.assetId)??[]).filter(e=>e.enabled&&e.name===object.id);
  if(roots.length!==1)throw Error('Actual current target root missing/ambiguous: '+object.id);
  const components=roots[0].findComponents('render').filter(c=>c.enabled&&c.entity.enabled),meshes=components.flatMap(c=>c.meshInstances);
  if(!meshes.length)throw Error('Actual target meshes unavailable: '+object.id);
  const culled=layer.getCulledInstances(camera.camera);
  if(!Array.isArray(culled?.opaque)||!Array.isArray(culled?.transparent))throw Error('Actual camera culled draw lists unavailable');
  const visible=meshes.some(mi=>mi.visible&&mi.material.opacity>0&&(culled.opaque.includes(mi)||culled.transparent.includes(mi)));
  const worldAabbs=meshes.map(mi=>{const b=mi.aabb;return{center:{x:b.center.x,y:b.center.y,z:b.center.z},halfExtents:{x:b.halfExtents.x,y:b.halfExtents.y,z:b.halfExtents.z}};});
  return{visible,worldAabbs};
 };
 const rendered=[];const onFrame=()=>{try{const r=g.graph.renderer,now=r.lastModel?.nowMs;for(const e of preparation){if(rendered.some(f=>f.eventId===e.eventId)||now<e.centerTimestampMs-500||now>=e.centerTimestampMs)continue;const object=r.lastModel.objects.find(o=>o.kind==='icon'&&o.targetId===e.eventId&&o.alpha>0);if(object&&window.__engineReviewRenderedTarget(object).visible)rendered.push(structuredClone({eventId:e.eventId,nowMs:now,object}));}}catch(error){window.__engineReviewVisibilityError=String(error);}};
 g.graph.renderer.app.on('postrender',onFrame);window.__engineReviewPreparationFrameCleanup=()=>g.graph.renderer.app.off('postrender',onFrame);
 window.__engineReviewNativeHits={outcomes,rendered,beforeScore:previousScore};
 window.__engineReviewNativeHitUnsubscribe=g.graph.gameplay.subscribe(s=>{
  const currentScore=score(s);
  for(const j of s.judgements){const key=JSON.stringify(j);if(seen.has(key))continue;seen.add(key);
   if(!j.shadow&&preparation.some(e=>e.eventId===j.eventId))outcomes.push(structuredClone({judgement:j,session:s.session,audio:g.graph.audio.getClockSnapshot(),observedAtMs:performance.now(),previousScore,score:currentScore}));
  }
  previousScore=currentScore;
 });
},preparation);

const tag=process.argv[2]??(profile==='mixed-ninety'?'generated-typed-private-6b55-hard':`generated-typed-private-6b55-hard-${profile}`);
const out=mixedAngle?new URL(`../.tmp/engine-review-${tag}`,import.meta.url).pathname:`/home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.tmp/engine-review-${tag}`;
await mkdir(out,{recursive:true});
const fixture=process.env.ENGINE_REVIEW_PACKAGE??(prototype?'/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/choreography-prototype-6b55-30-r2/final/lane-change-choreography-30-6b55-hard.aeropkg':'/home/derrick/.dsh/projects/aerobeat/aerobeat-bsgen-service/.tmp/typed-knee-priority-6b55-Hard/typed-knee-priority-6b55-hard-v3.aeropkg');
// Actual producer handoff/converted/chart binding identity, NOT the bootstrap song ID.
let expectedPackageId=mixedAngle?null:prototype?'prototype-local-choreo30-58cad46e99bc-ab-songpkg-the-wall-f3bb30361fa0-hard':'ab-songpkg-the-wall-f3bb30361fa0-hard';
const expectedSha256=mixedAngle?process.env.ENGINE_REVIEW_SHA256:prototype?'39474c59151bd44882d26032801dca158262917bd334d0bdd2bc9fccbb5c7c49':'958670ecb0f07232f95e81b93c4843cf94f1ce13a9e62ebd5d8d0041b61aebf6';
const report={build:process.env.ENGINE_REVIEW_BUILD??'UNSPECIFIED actual build (parent must supply coherent tuple)',
 profile,
 evidence:`PRIVATE approved6b55Hard typed-v3 LOCAL partial consumer proof (${profile}, selected actual typed windows/cuts). Closed service binary import + normal visible VR Start after normal web BeatSaver/manual bootstrap. Original audio/native transport and playing GPU frames under IWER. Not UI package-file import, installed original-row acceptance, scoring/results, physical Quest/knees/C19, webcam, full-circle positive or V6 fidelity.`,
 kneeScope:'Three producer knee profiles are alternatives, not simultaneous actions. Observe metadata only; native knees remain OFF. No physical knee proof.',
 expectedPackageId,expectedSha256,errors:[],warnings:[],requests:[],failedResponses:[],failedRequests:[],captures:[],status:'running'};
if(camera)report.evidence='PRIVATE genuine typed958670ec Mixed-only raw-camera local check. Closed binary import + normal Camera Start, actual MediaPipe, original audio and native GPU frames. Not physical, normal-menu, installed or both-mode scoring/results proof; original six rows remain0/6.';
if(prototype)report.evidence='Actual corrected producerR2/final39474c59 REAL30-degree prototype. Local UI package-file import + normal VR Start, replaced charts/original audio,24 real native cue/cuts/two circles and final12hold. Native cut-clearance may retain1.4–2.0s dense-note gaps; not zero-pause/comfort proof. IWER input is emulated, not physical Quest, true90/biggesture/grace, knees or original-six acceptance.';
let browser,page;
try{
 const bytes=await readFile(fixture);
 report.fixture={path:fixture,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 if(!mixedAngle)assert.equal(bytes.length,prototype?11708041:11731430);assert.equal(report.fixture.sha256,expectedSha256);
 if(mixedAngle)report.evidence='Actual supplier SHA-bound v4 package, visible closed file chooser and normal VR Play; literal signed30/60/90 native cues, preparation judgements and rendered approach-free grace. IWER controllers are emulated input, not physical Quest comfort or original-six acceptance.';
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1280,height:720}});page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.stack??e.message));
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());else if(m.type()==='warning'&&report.warnings.length<100)report.warnings.push(m.text());});
 page.on('request',r=>{if(report.requests.length<1000)report.requests.push({url:r.url(),method:r.method(),type:r.resourceType()});});
 page.on('response',r=>{if(r.status()>=400)report.failedResponses.push({status:r.status(),url:r.url()});});
 page.on('requestfailed',r=>report.failedRequests.push({url:r.url(),failure:r.failure()}));
 if(!camera){
 const iwer=await readFile('/home/derrick/.dsh/projects/aerobeat/aerobeat-theme-frutiger-aero/node_modules/iwer/build/iwer.min.js','utf8');
 await page.addInitScript({content:`${iwer}\n;(()=>{const d=new IWER.XRDevice(IWER.metaQuest2);d.installRuntime({forceInstall:true});d.position.set(0,1.7,0);d.controllers.left.position.set(-.75,1.45,-.05);d.controllers.right.position.set(.75,1.45,-.05);window.__engineReviewXr=d;})();`});
 }
 await page.goto(mixedAngle?(process.env.ENGINE_REVIEW_URL??'http://127.0.0.1:4187/'):'http://127.0.0.1:4187/',{waitUntil:'load',timeout:60000});
 const game=page.locator('aero-game');
 if(fileChooser){
  await page.locator('.lane-change-review input[type="file"]').setInputFiles(fixture);
  await page.waitForFunction(()=>document.querySelector('.lane-change-review [role="status"]')?.textContent.startsWith('Ready:'),null,{timeout:60000});
  report.bootstrap=await game.evaluate(g=>({lastError:g.lastError,selection:g.authoredTransitionSelection,schemaVersion:g.graph.content.getMusicalVariants()?.schemaVersion,status:document.querySelector('.lane-change-review [role="status"]').textContent}));
  assert.equal(report.bootstrap.lastError,null);assert.equal(report.bootstrap.schemaVersion,mixedAngle?4:3);
  if(mixedAngle){expectedPackageId=report.bootstrap.selection?.packageId;assert.ok(expectedPackageId);report.expectedPackageId=expectedPackageId;}
  assert.deepEqual(report.bootstrap.selection,{packageId:expectedPackageId,mode:null,direction});
  if(mixedAngle&&baseMode==='boxing')await game.evaluate(async g=>{const c=g.graph.content.getSnapshot(),v=c.variants.find(v=>v.mode==='boxing'&&v.rulesetId==='boxing_collider_vr_v1'&&!v.modifierIds.length);if(!v)throw Error('Actual package lacks native VR Boxing stream');await g.selectVariant(v.variantId);});
  report.packageImport=await game.evaluate(g=>{const c=g.graph.content.getSnapshot();return{boundary:'actual visible local file chooser + closed import + normal library binding',packageId:c.packageId,selectedVariant:c.selectedVariant};});
 }else{
 await page.waitForFunction(()=>Boolean(document.querySelector('aero-game')?.authoredTransitionSelection)||Boolean(document.querySelector('aero-game')?.lastError),null,{timeout:120000});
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
 }
 await page.waitForFunction(id=>{const g=document.querySelector('aero-game'),c=g?.graph.content.getSnapshot();return Boolean(g?.lastError)||(c?.state==='ready'&&c.packageId===id);},expectedPackageId,{timeout:60000});
 report.loaded=await game.evaluate(g=>{const c=g.graph.content.getSnapshot();return{lastError:g.lastError,packageId:c.packageId,generation:c.generation,selected:c.selectedVariant,events:c.resolvedEvents.length,annotations:g.graph.content.getMusicalVariants()};});
 const annotations=report.loaded.annotations;
 assert.equal(report.loaded.lastError,null);assert.equal(report.loaded.packageId,expectedPackageId);
 assert.equal(report.loaded.selected.mode,baseMode);assert.equal(report.loaded.selected.rulesetId,report.packageImport.selectedVariant.rulesetId);
  assert.equal(report.loaded.selected.variantId,report.packageImport.selectedVariant.variantId);
 assert.deepEqual(report.loaded.selected.modifierIds,[]);if(fileChooser)assert.ok(report.loaded.events>0);else assert.equal(report.loaded.events,baseMode==='boxing'?280:449);
 assert.equal(annotations.schema,'aerobeat.musical-variants');assert.equal(annotations.schemaVersion,mixedAngle?4:3);assert.equal(annotations.plannerVersion,mixedAngle?'4.0.0':'3.0.0');if(!mixedAngle)assert.equal(annotations.durationMs,259000);
 assert.ok(annotations.chartBindings.some(binding=>binding.packageId===expectedPackageId&&(mixedAngle?binding.chartIds.length>0:binding.chartIds.includes(prototype?'prototype-local-choreo30-58cad46e99bc-ab-chart-the-wall-flow-hard':'ab-chart-the-wall-flow-hard'))));
 const mixed=annotations.plans.find(p=>p.variant==='mixed'),ninety=annotations.plans.find(p=>p.variant==='ninety'),fullCircle=annotations.plans.find(p=>p.variant==='full-circle'),laneTurns=annotations.plans.find(p=>p.variant==='lane-turns');
 if(mixedAngle){
  assert.deepEqual(annotations.plans.map(p=>p.variant),mixed?['mixed','lane-turns']:['lane-turns']);
  assert.deepEqual(Object.keys(laneTurns).sort(),['initialState','transitions','variant']);
  assert.deepEqual(Object.keys(annotations.policy).sort(),['beatStep','maximumShiftMs','minimumSpacingMs','recoveryMs']);
  assert.deepEqual(laneTurns.initialState,{clockPosition:12,headingDegrees:0});
  let previous=laneTurns.initialState,previousEnd=0;const angles=[];
  for(const cut of laneTurns.transitions){
   assert.deepEqual(Object.keys(cut).sort(),['authoredBeat','cueTimeMs','cutTimeMs','id','sourceCandidateId','sourceCandidateKind','state']);
   assert.ok(Number.isFinite(cut.cueTimeMs)&&cut.cueTimeMs>=previousEnd&&cut.cutTimeMs>cut.cueTimeMs&&cut.cutTimeMs<annotations.durationMs,'Chronological independently positive warning: '+cut.id);
   assert.equal(cut.state.headingDegrees,(cut.state.clockPosition%12)*30);assert.ok(Number.isInteger(cut.state.clockPosition)&&cut.state.clockPosition>=1&&cut.state.clockPosition<=12);
   const delta=(cut.state.headingDegrees-previous.headingDegrees+540)%360-180;assert.ok([30,60,90].includes(Math.abs(delta)));angles.push(delta);previous=cut.state;previousEnd=cut.cutTimeMs;
  }
  assert.deepEqual([...new Set(angles)].sort((a,b)=>a-b),[-90,-60,-30,30,60,90],'Actual positive export must contain all six literal signed angles');
  assert.deepEqual(previous,{clockPosition:12,headingDegrees:0});
  report.mixedAngle={angles,warningsMs:laneTurns.transitions.map(c=>c.cutTimeMs-c.cueTimeMs),preparation:[],limitations:[]};
 }else if(prototype){
  assert.equal(fullCircle.transitions.length,24);assert.equal(fullCircle.cueDurationMs,600);assert.equal(annotations.policy.cueLeadMs,600);
  for(const [index,cut] of fullCircle.transitions.entries()){assert.equal(cut.state.clockPosition,(index+1)%12||12);assert.equal(cut.state.headingDegrees,((index+1)%12)*30);assert.ok(Math.abs(cut.cutTimeMs-cut.cueTimeMs-600)<.01);assert.ok(cut.cutTimeMs<annotations.durationMs);}
  assert.ok(Math.abs(fullCircle.transitions[11].cutTimeMs-123924.41860465116)<.01);
  assert.ok(Math.abs(fullCircle.transitions.at(-1).cutTimeMs-214534.88372093023)<.01);
  const native=await page.locator('aero-game').evaluate(g=>({audioDurationMs:g.graph.audio.getClockSnapshot().durationSeconds*1000,denseContacts:g.graph.content.getSnapshot().resolvedEvents.filter(e=>e.authoredBeat?.type==='note'&&[124186.04651162791,124534.88372093023].some(t=>Math.abs(e.centerTimestampMs-t)<.01)).map(e=>({id:e.eventId,hand:e.authoredBeat.hand,centerTimestampMs:e.centerTimestampMs}))}));
   for(const t of [124186.04651162791,124534.88372093023])assert.ok(native.denseContacts.some(e=>Math.abs(e.centerTimestampMs-t)<.01),'R2 real native Flow retains the observed original dense pair');
   report.prototype={turns:24,circuits:2,firstCircuitEndMs:fullCircle.transitions[11].cutTimeMs,finalCutMs:fullCircle.transitions.at(-1).cutTimeMs,authoredDurationMs:annotations.durationMs,authoredFinalForwardHoldMs:annotations.durationMs-fullCircle.transitions.at(-1).cutTimeMs,...native,audioFinalForwardHoldMs:native.audioDurationMs-fullCircle.transitions.at(-1).cutTimeMs,bigGestureOrGraceProof:false};
 }else{
 assert.equal(mixed.transitions.length,8);assert.equal(ninety.transitions.length,8);
 assert.equal(annotations.plans.find(p=>p.variant==='full-circle').transitions.length,0);assert.deepEqual(annotations.stanceActions,[]);
 assert.equal(mixed.cueDurationMs,2400);assert.equal(ninety.cueDurationMs,600);
 assert.deepEqual(annotations.kneePlans.map(p=>p.hands),[['left'],['left','right'],['right']]);
 for(const [plan,duration] of [[mixed,2400],[ninety,600]])for(const cut of plan.transitions){assert.ok(Math.abs(cut.cutTimeMs-cut.cueTimeMs-duration)<.01);assert.ok(cut.cutTimeMs<annotations.durationMs);}
 assert.equal(ninety.transitions.at(-1).state.clockPosition,12);assert.equal(ninety.transitions.at(-1).state.headingDegrees,0);
 }
 // Derive windows/state only from selected ACTUAL loaded plans.
 const modePlan=mode===null?null:mixed,headingPlan=direction===null?null:direction==='lane-turns'?laneTurns:direction==='full-circle'?fullCircle:ninety;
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
 if(camera)await game.evaluate(g=>{window.__engineReviewCameraMedia=()=>({inputKind:g.sessionInputKind,purpose:g.graph.gameplay.getSnapshot().session.purpose,calibration:g.graph.input.getSnapshot().calibration,evidence:g.graph.input.getSnapshot().latestEvidence,cv:g.graph.cv.getStatus(),frame:g.graph.cv.getLatestPoseFrame(),tracks:g.graph.video.getRetainedCameraStream()?.getVideoTracks().map(t=>({id:t.id,state:t.readyState})),lease:g.leaseSnapshotForGameplay(),videoPaused:g.videoElement()?.paused,xr:Boolean(g.xrPresentation),audioSource:g.graph.audio.getSource()?.id});});
  const startVisible=async()=>{
  const menu=game.locator('[data-role="menu-button"]');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
  if(camera&&!report.cameraMotion)await beginCameraMotion(game);
  const start=camera?game.locator('aero-session-actions').getByRole('button',{name:'Start',exact:true}):game.locator('[data-role="vr-play-button"]');assert.equal(await start.isVisible(),true);await start.click();
  if(camera)await page.waitForFunction(()=>{const g=document.querySelector('aero-game');return Boolean(g?.lastError)||(g?.graph.cv.getStatus().running&&g.videoElement?.()?.readyState>=2);},null,{timeout:45000});
  await page.waitForFunction(()=>{const g=document.querySelector('aero-game');if(g?.lastError)return true;if(!(g?.graph.gameplay.getSnapshot().session.state==='playing'&&g.graph.audio.getClockSnapshot().playing))return false;if(g.sessionInputKind==='camera'){const c=window.__engineReviewCameraMedia();if(c.evidence?.provenance!=='measured')return false;window.__engineReviewMeasuredCameraStart=c;}return true;},null,{timeout:camera?45000:90000});
 };
 const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const pause=()=>game.evaluate(async g=>{g.enqueueVisualTestPause();await g.transportIntentTail;});
 const play=()=>game.evaluate(async g=>{g.enqueueVisualTestPlay();await g.transportIntentTail;});
 const audioPlaying=()=>page.waitForFunction(()=>{const g=document.querySelector('aero-game');return g?.graph.gameplay.getSnapshot().session.state==='playing'&&g.graph.audio.getClockSnapshot().playing;});
 const seek=async ms=>{await game.evaluate(async(g,ms)=>{g.enqueueVisualTestSeek(ms);await g.transportIntentTail;},ms);await settle();};
 const observe=()=>game.evaluate(g=>{const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),sign=r.transitionSign;return{lastError:g.lastError,session:s.session,mode:s.authoredModePlan,heading:s.authoredHeadingPlan,selectedVariant:s.selectedVariant,audio:g.graph.audio.getClockSnapshot(),modelNowMs:r.lastModel?.nowMs,presentation:r.lastModel?.presentation,equipmentModes:g.currentEquipmentPoses?.map(p=>p.mode),laneYaw:r.gameplayLaneRoot?Math.atan2(r.gameplayLaneRoot.getLocalTransform().data[8],r.gameplayLaneRoot.getLocalTransform().data[10])*180/Math.PI:undefined,body:JSON.stringify(g.xrPresentation?.body),sign:sign?{enabled:sign.root.enabled,active:sign.active,parent:sign.root.parent?.name}:null};});
 await startVisible();
 report.start=await game.evaluate(g=>({lastError:g.lastError,session:g.graph.gameplay.getSnapshot().session,audio:g.graph.audio.getClockSnapshot(),setup:g.activeSessionSetup,timeline:g.authoredTransitionsForContent()?.timeline,body:JSON.stringify(g.xrPresentation?.body)}));
 assert.equal(report.start.lastError,null);assert.equal(report.start.session.state,'playing');assert.equal(report.start.audio.playing,true);
 const cameraMedia=()=>page.evaluate(()=>window.__engineReviewCameraMedia());
 if(camera){
  report.cameraStart=await page.evaluate(()=>window.__engineReviewMeasuredCameraStart);const c=report.cameraStart;
  assert.equal(c.inputKind,'camera');assert.equal(c.purpose,'play');assert.equal(c.xr,false);assert.ok(c.calibration.calibrationId);assert.equal(c.evidence.provenance,'measured');
  assert.equal(c.cv.running,true);assert.equal(c.cv.selectedBackendId,'mediapipe');assert.equal(c.cv.gameplaySource,'measured');assert.ok(c.cv.poseFrameCount>0&&c.frame);assert.ok(c.tracks?.length&&c.tracks.every(t=>t.state==='live'));assert.ok(c.lease.resources.includes('camera')&&c.lease.resources.includes('audio'));assert.equal(c.audioSource,`${expectedPackageId}:audio`);
  // The intro offers only2 native Flow targets; use the existing dense final Flow segment.
   const scoreStartMs=Math.ceil(modeCuts.filter(c=>c.state.mode==='flow').at(-1).cutTimeMs/1000)*1000;
   await pause();await seek(scoreStartMs);await play();await audioPlaying();
   report.cameraScoringStart={requestedMs:scoreStartMs,snapshot:await observe()};
   report.cameraMotion=await page.evaluate(()=>window.__engineReviewCameraMotion.promise);
  // Keep collecting all native windows even if this raw fixture cannot hit this chart.
  report.cameraScoringGap=report.cameraMotion.continuousMotionHit?null:'No qualifying fresh authored hit with rising native score .75–4.5s after a pixel-observed cut within45s.';
 }
 assert.equal(report.start.setup.spawnDistanceOverride.enabled,false);assert.equal(report.start.setup.kneeStrikesEnabled,false);
 assert.ok(Math.abs(report.start.audio.durationSeconds-270.759456)<.15);
 assert.deepEqual(report.start.timeline.cues,expectedCues);assert.equal(report.start.timeline.modeTransitions.length,modeCuts.length);assert.equal(report.start.timeline.headingTransitions.length,headingCuts.length);assert.deepEqual(report.start.timeline.stanceActions,[]);
 const lastCut=Math.max(...expectedCues.map(c=>c.endMs));
 assert.ok(lastCut<annotations.durationMs&&lastCut<report.start.audio.durationSeconds*1000);
 report.selectionLock=await game.evaluate(async g=>{try{await g.setAuthoredTransitionSelection(null);return'not locked';}catch(e){return e.message;}});assert.match(report.selectionLock,/locked/);
 // Same controlled IWER head/controller input as approved native-five. This does NOT
 // assign XR body/calibration, renderer lane/rig, gameplay heading, or world/camera state.
 const followHeading=async ms=>{
  if(camera)return;
  const heading=stateAt(ms).headingDegrees,yaw=heading>180?360-heading:-heading;
  await page.evaluate(({yaw,p})=>{const d=window.__engineReviewXr,a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);d.position.set(p.x-p.x*c-p.z*s,1.7,p.z+p.x*s-p.z*c);d.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));for(const[hand,x]of[['left',-.75],['right',.75]]){d.controllers[hand].position.set(p.x+(x-p.x)*c+(-.05-p.z)*s,1.45,p.z-(x-p.x)*s+(-.05-p.z)*c);d.controllers[hand].quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));}},{yaw,p:JSON.parse(report.start.body).bodyCentreM});
 };
 // SDK snapshots expose absent authored plans as null; ordinary mode comes from selectedVariant.
 const verifyPlans=(snapshot,expected)=>{
  assert.equal(snapshot.selectedVariant.mode,expected.mode);
  if(camera)assert.equal(snapshot.selectedVariant.rulesetId,expected.mode==='boxing'?'boxing_collider_v1':'flow_colliders_v1');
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

  // Normal camera Play hides measured equipment while paused; XR retains grips.
   assert.deepEqual(snapshot.equipmentModes,camera&&snapshot.session.state==='paused_manual'?[]:[expected.mode,expected.mode]);assert.equal(snapshot.presentation,expected.mode==='boxing'?'boxing_collider':'flow');
  const yaw=expected.headingDegrees>180?360-expected.headingDegrees:-expected.headingDegrees;
  assert.ok(Math.abs(((snapshot.laneYaw-yaw+540)%360)-180)<.01);
  if(mixedAngle&&snapshot.laneForward){const radians=yaw*Math.PI/180;for(const [i,want]of [Math.sin(radians),0,Math.cos(radians)].entries())assert.ok(Math.abs(snapshot.laneForward[i]-want)<.01,'Actual GPU frame lane forward basis');assert.equal(snapshot.laneEnabled,true);assert.ok(snapshot.laneObjects.some(o=>o.alpha>0),'Actual new-lane geometry absent');}
  if(!camera)assert.equal(snapshot.body,report.start.body,'Held committed calibration/body changed');
  if(expected.cue){
   assert.equal(snapshot.sign?.enabled,true);assert.equal(snapshot.sign.active.cue.id,expected.cue.id);assert.equal(snapshot.sign.active.cue.kind,expected.cue.kind);
   assert.equal(snapshot.sign.parent,'aero-gameplay-lane');
   const duration=['boxing','flow'].includes(expected.cue.kind)?2400:600;
   assert.ok(Math.abs(snapshot.sign.active.elapsedMs-(ms-expected.cue.startMs))<2);
   // Renderer animation runs once and holds; authored cue visibility is independent.
   const phase=snapshot.sign.active.elapsedMs/duration;
   assert.ok(Math.abs(snapshot.sign.active.phase-(mixedAngle?Math.min(1,phase):phase))<1e-8);
  }else assert.equal(snapshot.sign?.enabled??false,false);
 };
 await pause();
 const captureGpu=id=>game.evaluate(async(g,{id,camera:cameraInput,mixedAngle})=>{
   const r=g.graph.renderer,app=r.app;
   return await new Promise((resolve,reject)=>{
    let timer,done=false,frames=0,first=null,last=null,transport='not enqueued',lastSignature=null;const transitions=[],gateCounts={pending:0,unaligned:0,unsafeInput:0},finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);app.off('postrender',capture);error?reject(error):resolve(value);};
    const capture=()=>{
     const s=g.graph.gameplay.getSnapshot(),audio=g.graph.audio.getClockSnapshot();
     frames++;last={state:s.session.state,audio,modelNowMs:r.lastModel?.nowMs,cueId:r.transitionSign.active?.cue.id,enabled:r.transitionSign.root.enabled,sameApp:app===g.graph.renderer.app};first??=last;
      if(cameraInput){
       const input=g.graph.input.getSnapshot(),pending=Boolean(g.audioSyncPending),aligned=audio.playing===false&&Number(audio.positionSeconds)*1000===Number(s.session.timelinePositionMs??0),unsafe=Boolean(input.tracking.gameplayPaused||input.tracking.freshCalibrationRequired||input.countdownFrozen);
       if(s.session.state==='countdown'){if(pending)gateCounts.pending++;if(!aligned)gateCounts.unaligned++;if(unsafe)gateCounts.unsafeInput++;}
       const signature=JSON.stringify([s.session.state,s.countdown.state,s.countdown.reason,input.calibration.calibrationId,input.calibration.readiness,input.calibration.releaseRequired,input.tracking.gameplayPaused,input.tracking.anchorsFrozen,pending,aligned]);
       if(signature!==lastSignature){lastSignature=signature;if(transitions.length<32)transitions.push({wallNowMs:performance.now(),session:s.session,countdown:s.countdown,audio,pending,aligned,deltaMs:Number(audio.positionSeconds)*1000-Number(s.session.timelinePositionMs??0),inputTimestampMs:input.timestampMs,calibration:input.calibration,tracking:input.tracking,countdownFrozen:input.countdownFrozen,cv:g.graph.cv.getStatus()});}
      }
     // Both native states must be admitted; session.playing alone races audio resume.
     if(s.session.state!=='playing'||!audio.playing||(id===null?r.transitionSign.root.enabled:r.transitionSign.active?.cue.id!==id))return;
     try{
      const gl=app.graphicsDevice.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);
      const oldRead=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),oldDraw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),oldRb=gl.getParameter(gl.RENDERBUFFER_BINDING),fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();
      try{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldDraw);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);}finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,oldRead);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,oldDraw);gl.bindRenderbuffer(gl.RENDERBUFFER,oldRb);gl.deleteRenderbuffer(rb);gl.deleteFramebuffer(fb);}
      if(pixels[3]===0)throw Error('Native framebuffer capture is empty');
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h);
      for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);ctx.putImageData(image,0,0);
      // .15: bind readability to this actual native frame, not DOM or a second scene.
       let hudProof=null,signBounds=null;
        if(cameraInput||mixedAngle&&id!==null){
         const box=r.transitionSign.frame.render.meshInstances[0].aabb,min=box.getMin(),max=box.getMax(),points=[];
         for(const x of[min.x,max.x])for(const y of[min.y,max.y])for(const z of[min.z,max.z]){
          const p=r.cameraEntity.camera.camera.worldToScreen(new r.playcanvas.Vec3(x,y,z),w,h);points.push({x:p.x,y:p.y});
         }
         signBounds={left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y)),viewport:{width:w,height:h}};
        }
       if(!cameraInput){
       const hud=r.xrHud?.entity,camera=r.cameraEntity?.camera,pc=r.playcanvas,viewport={width:w,height:h};
       if(!hud||!camera)throw Error('Playing native score HUD missing');
       const corners=[[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]].map(([x,z])=>{const p=camera.camera.worldToScreen(hud.getWorldTransform().transformPoint(new pc.Vec3(x,0,z)),w,h);return{x:p.x,y:p.y};});
       hudProof={enabled:Boolean(hud.enabled&&hud.render?.enabled),parent:hud.parent?.name,text:r.xrHud.drawnKey,viewport:{width:viewport.width,height:viewport.height},bounds:{left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))},facingCamera:hud.up.dot(new pc.Vec3().sub2(r.cameraEntity.getPosition(),hud.getPosition()))};
       }
       finish(null,{diagnostics:cameraInput?{frames,gateCounts,transitions}:null,width:w,height:h,png:canvas.toDataURL('image/png'),snapshot:{lastError:g.lastError,session:s.session,mode:s.authoredModePlan,heading:s.authoredHeadingPlan,selectedVariant:s.selectedVariant,audio,modelNowMs:r.lastModel.nowMs,presentation:r.lastModel.presentation,equipmentModes:g.currentEquipmentPoses.map(p=>p.mode),laneYaw:Math.atan2(r.gameplayLaneRoot.getLocalTransform().data[8],r.gameplayLaneRoot.getLocalTransform().data[10])*180/Math.PI,body:JSON.stringify(g.xrPresentation?.body),...(mixedAngle?{laneForward:Array.from(r.gameplayLaneRoot.getLocalTransform().data).slice(8,11),laneEnabled:r.gameplayLaneRoot.enabled,laneObjects:r.lastModel.objects.filter(o=>['track','lane','cell'].includes(o.kind)).map(o=>({kind:o.kind,position:o.position,alpha:o.alpha}))}:{}),hud:hudProof,signBounds,sign:{enabled:r.transitionSign.root.enabled,active:r.transitionSign.active,parent:r.transitionSign.root.parent?.name}}});
     }catch(error){finish(error);}
    };
    app.on('postrender',capture);timer=setTimeout(()=>{const current=g.graph.renderer;finish(new Error('No actual playing native GPU frame for '+id+' '+JSON.stringify({frames,transport,first,last,gateCounts,transitions,fresh:{session:g.graph.gameplay.getSnapshot().session,countdown:g.graph.gameplay.getSnapshot().countdown,state:g.graph.gameplay.getSnapshot().session.state,audio:g.graph.audio.getClockSnapshot(),modelNowMs:current.lastModel?.nowMs,cueId:current.transitionSign?.active?.cue.id,enabled:current.transitionSign?.root.enabled,sameApp:app===current.app,xrPresent:Boolean(g.xrPresentation),input:g.graph.input.getSnapshot(),cv:g.graph.cv.getStatus(),wallNowMs:performance.now(),lastFreshPoseAtMs:g.lastFreshPoseAtMs,audioSyncPending:g.audioSyncPending}})));},15000);
    g.enqueueVisualTestPlay();transport='pending';g.transportIntentTail.then(()=>{transport='resolved';},error=>{transport='rejected';finish(error);});
   });
  },{id,camera,mixedAngle});
 for(const [index,cue]of expectedCues.entries()){
  const target=(cue.startMs+cue.endMs)/2;await followHeading(target);await seek(target);
  const snapshot=await observe();verify(snapshot,target);assert.equal(snapshot.session.state,'paused_manual');assert.equal(snapshot.audio.playing,false);
  const capture={index,cue,target,snapshot};report.captures.push(capture);
  const live=await captureGpu(cue.id);
  const {png,...proof}=live;capture.live=proof;
  capture.png=`${out}/${String(index+1).padStart(2,'0')}-${cue.kind}-playing-gpu.png`;await writeFile(capture.png,Buffer.from(png.split(',')[1],'base64'));
   if(camera||mixedAngle){
    const b=live.snapshot.signBounds;
    assert.ok([b.left,b.right,b.top,b.bottom].every(Number.isFinite));
    assert.ok(b.left>=0&&b.right<=b.viewport.width&&b.top>=0&&b.bottom<=b.viewport.height&&b.right>b.left&&b.bottom>b.top,'Native camera cue clipped: '+cue.id+' '+JSON.stringify(b));
   }
  if(!camera){
  const hud=live.snapshot.hud,bounds=hud.bounds,hudLabel=`${cue.id} clock${headingPlan?live.snapshot.heading.currentState.clockPosition:12} ${JSON.stringify(hud)}`;
   assert.equal(hud.enabled,true,hudLabel);assert.ok(hud.text.startsWith('normal')&&hud.text.includes('Score '),hudLabel);assert.ok(hud.facingCamera>0,hudLabel);
   assert.ok(Object.values(bounds).every(Number.isFinite)&&hud.viewport.width>0&&hud.viewport.height>0,hudLabel);
   assert.ok(bounds.left>=0&&bounds.right<=hud.viewport.width&&bounds.top>=0&&bounds.bottom<=hud.viewport.height&&bounds.right>bounds.left&&bounds.bottom>bounds.top,'Native score HUD clipped: '+hudLabel);
   }
   verify(live.snapshot,live.snapshot.modelNowMs);assert.equal(live.snapshot.session.state,'playing');assert.equal(live.snapshot.audio.playing,true);assert.equal(live.snapshot.sign.active.cue.id,cue.id);
  assert.ok(live.snapshot.modelNowMs>=cue.startMs&&live.snapshot.modelNowMs<cue.endMs);
  await pause();await followHeading(cue.endMs+1);await seek(cue.endMs+1);
  capture.after=await observe();verify(capture.after,cue.endMs+1);
  if(mixedAngle){
   const after=await captureGpu(null),{png,...proof}=after;capture.postCutGpu=proof;
   capture.postCutPng=`${out}/${String(index+1).padStart(2,'0')}-post-cut-playing-gpu.png`;await writeFile(capture.postCutPng,Buffer.from(png.split(',')[1],'base64'));
   verify(after.snapshot,after.snapshot.modelNowMs);assert.equal(after.snapshot.sign.enabled,false);
   await pause();
  }
 }
 report.paused=await observe();await settle();report.pauseHeld=await observe();
 assert.equal(report.pauseHeld.audio.playing,false);assert.ok(Math.abs(report.pauseHeld.audio.positionSeconds-report.paused.audio.positionSeconds)<.001);
 await play();await audioPlaying();report.resumed=await observe();assert.equal(report.resumed.session.state,'playing');assert.equal(report.resumed.audio.playing,true);verify(report.resumed,report.resumed.modelNowMs);
 await pause();
 let preparation=[],nativeEvents=[];
 if(mixedAngle){
  assert.equal(report.start.session.purpose,'play');
  assert.equal(await game.evaluate(g=>g.getWorkoutModifiersSnapshot().speed),1,'Grace proof is speed1 only');
  nativeEvents=await game.evaluate(g=>g.graph.content.getSnapshot().resolvedEvents);
  for(const [index,cut]of headingCuts.entries()){
   const delta=report.mixedAngle.angles[index];if(Math.abs(delta)===30)continue;
   const candidates=nativeEvents.filter(e=>e.centerTimestampMs-180>=cut.cueTimeMs&&e.centerTimestampMs+1000<=cut.cutTimeMs);
   let picked;
   if(baseMode==='flow'){
    picked=candidates.filter(e=>e.authoredBeat?.type==='note').sort((a,b)=>a.centerTimestampMs-b.centerTimestampMs||a.authoredBeat.hand.localeCompare(b.authoredBeat.hand)).slice(-8);
    assert.equal(picked.length,8,'Four real preparation pairs in warning: '+cut.id);
    const pairs=delta<0?[[6,10],[5,9],[6,10],[5,9]]:[[11,7],[12,8],[11,7],[12,8]];
    for(let i=0;i<4;i++){
     const pair=picked.slice(i*2,i*2+2);assert.ok(Math.abs(pair[0].centerTimestampMs-pair[1].centerTimestampMs)<.01,'Simultaneous pair');
     for(const [j,hand]of ['left','right'].entries()){const b=pair[j].authoredBeat;assert.equal(b.hand,hand);assert.equal(b.placement+1,pairs[i][j]);assert.ok([delta<0?'left':'right',delta<0?2:3].includes(b.direction),'Literal preparation arrow');}
    }
   }else{
    const type=delta>0?'hook_left':'hook_right';picked=candidates.filter(e=>e.authoredBeat?.type===type).slice(-1);assert.equal(picked.length,1,'Canonical native preparation hook: '+cut.id);
    const hook=picked[0],spatial=hook.spatialTarget??hook.authoredBeat.spatialTarget;
    assert.equal(spatial.targetCell%4,delta>0?1:2);assert.equal(spatial.entryDirection,delta>0?'right':'left');assert.equal(spatial.sourceCell,-1);
    assert.equal(nativeEvents.filter(e=>e.eventId!==hook.eventId&&e.centerTimestampMs>=hook.centerTimestampMs-600&&e.centerTimestampMs<hook.centerTimestampMs).length,0,'600ms note-free Boxing breath');
   }
   const entries=picked.map(e=>({...e,hand:e.authoredBeat.type==='note'?e.authoredBeat.hand:e.authoredBeat.type.endsWith('_left')?'left':'right'}));
   preparation.push(...entries);report.mixedAngle.preparation.push({cutId:cut.id,delta,eventIds:entries.map(e=>e.eventId)});
  }
  assert.ok(preparation.length,'Actual native preparation targets required');
 }
 const naturalStartMs=Math.max(0,expectedCues[0].startMs-1000),naturalEndMs=lastCut+(mixedAngle?3000:500);
 const timeoutMs=Math.ceil(naturalEndMs-naturalStartMs+60000);
 report.naturalSpan={startMs:naturalStartMs,endMs:naturalEndMs,timeoutMs};
 await followHeading(naturalStartMs);await seek(naturalStartMs);verify(await observe(),naturalStartMs);
 // Admit audio BEFORE installing natural sampler; keep every after-start check strict.
 if(mixedAngle)await installPreparationDriver(game,preparation);
 await play();await audioPlaying();
 report.naturalTrace=await game.evaluate(async(g,{modePlan,headingPlan,initialMode,selectedVariant,cues,endMs,timeoutMs,heldBody,camera,mixedAngle,angles,nativeEvents})=>{
  const graceFrames=[],offscreenCuts=new Set(),app=g.graph.renderer.app,d=window.__engineReviewXr,p=camera?null:JSON.parse(heldBody).bodyCentreM,rows=[],seen=new Set();let frames=0,lastKey='',lastYaw=null;
  return await new Promise((resolve,reject)=>{
   let timer,done=false;const finish=error=>{if(done)return;done=true;clearTimeout(timer);app.off('postrender',sample);error?reject(error):resolve({frames,seen:[...seen],rows,...(mixedAngle?{graceFrames}:{}),audioEnd:g.graph.audio.getClockSnapshot()});};
   const sample=()=>{try{
    const r=g.graph.renderer,s=g.graph.gameplay.getSnapshot(),now=r.lastModel.nowMs,audio=g.graph.audio.getClockSnapshot(),mode=s.selectedVariant.mode,heading=s.authoredHeadingPlan?.currentState??null;
    const equipmentModes=g.currentEquipmentPoses.map(x=>x.mode),body=JSON.stringify(g.xrPresentation?.body),laneYaw=Math.atan2(r.gameplayLaneRoot.getLocalTransform().data[8],r.gameplayLaneRoot.getLocalTransform().data[10])*180/Math.PI,presentation=r.lastModel.presentation;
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
    if(Math.abs(((laneYaw-yaw+540)%360)-180)>.01||!camera&&body!==heldBody)throw Error('Natural common lane/held calibration-body mismatch');
    if(camera&&s.selectedVariant.rulesetId!==(mode==='boxing'?'boxing_collider_v1':'flow_colliders_v1'))throw Error('Camera selected a non-camera collider variant');
    if((cue?.id??null)!==(expectedCue?.id??null))throw Error('Natural typed cue visibility mismatch at '+now);
    if(cue){
     seen.add(cue.id);const animation=['boxing','flow'].includes(cue.kind)?2400:600,active=r.transitionSign.active,phase=active.elapsedMs/animation;
     if(cue.kind!==expectedCue.kind||Math.abs(active.elapsedMs-(now-cue.startMs))>2||Math.abs(active.phase-(mixedAngle?Math.min(1,phase):phase))>1e-8)throw Error('Natural typed cue animation mismatch');
    }
    if(mixedAngle){
     if(window.__engineReviewVisibilityError)throw Error(window.__engineReviewVisibilityError);
     for(const [i,cut]of headingPlan.transitions.entries()){
      const grace=Math.abs(angles[i])===90?2500:Math.abs(angles[i])===60?1500:0;
      if(grace&&now>=cut.cutTimeMs&&now<cut.cutTimeMs+grace){
       const objects=r.lastModel.objects;if(!Array.isArray(objects))throw Error('Actual native scene objects unavailable for grace');
       const candidates=objects.filter(o=>o.targetId&&['icon','obstacle','knee_pad'].includes(o.kind)&&o.alpha>0&&nativeEvents.some(e=>e.eventId===o.targetId&&e.centerTimestampMs>=cut.cutTimeMs));
       const tested=candidates.map(object=>({object,...window.__engineReviewRenderedTarget(object)})),incoming=tested.filter(t=>t.visible);
       if(incoming.length)throw Error('Incoming visible approach inside producer-baked grace '+cut.id+' at '+now+' '+JSON.stringify({candidateCount:candidates.length,incomingCount:incoming.length,incoming}));
       if(!objects.some(o=>o.kind==='track'))throw Error('New lane track absent during grace');
       let offscreenSample;
       if(!offscreenCuts.has(cut.id)&&tested.length){const t=tested[0];offscreenSample={id:t.object.id,position:t.object.position,worldAabbs:t.worldAabbs};offscreenCuts.add(cut.id);}
       graceFrames.push({cutId:cut.id,nowMs:now,graceMs:grace,laneForward:Array.from(r.gameplayLaneRoot.getLocalTransform().data).slice(8,11),candidateCount:candidates.length,incomingCount:incoming.length,...(offscreenSample?{offscreenSample}:{})});
      }
     }
    }
    const key=JSON.stringify([cue?.id??null,mode,heading,equipmentModes]);
    if(key!==lastKey||now>=endMs){rows.push({nowMs:now,cue:cue??null,mode,heading,presentation,equipmentModes,laneYaw,body,audio});lastKey=key;}
    // Controlled IWER headset/controller input only, exactly the existing native-five follow.
    if(!camera&&yaw!==lastYaw){const a=yaw*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);d.position.set(p.x-p.x*c-p.z*sn,1.7,p.z+p.x*sn-p.z*c);d.quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));for(const[hand,x]of[['left',-.75],['right',.75]]){d.controllers[hand].position.set(p.x+(x-p.x)*c+(-.05-p.z)*sn,1.45,p.z-(x-p.x)*sn+(-.05-p.z)*c);d.controllers[hand].quaternion.set(0,Math.sin(a/2),0,Math.cos(a/2));}lastYaw=yaw;}
    if(now>=endMs)finish();
   }catch(error){finish(error);}};
   app.on('postrender',sample);timer=setTimeout(()=>finish(new Error('Actual original-audio typed passage exceeded derived timeout '+timeoutMs)),timeoutMs);
  });
 },{modePlan,headingPlan,initialMode,selectedVariant:report.loaded.selected,cues:expectedCues,endMs:naturalEndMs,timeoutMs,heldBody:report.start.body,camera,mixedAngle,angles:report.mixedAngle?.angles??[],nativeEvents});
 if(mixedAngle){
  report.mixedAngle.nativeHits=await game.evaluate(g=>{clearInterval(window.__engineReviewSwingTimer);window.__engineReviewNativeHitUnsubscribe();window.__engineReviewPreparationFrameCleanup();return{...window.__engineReviewNativeHits,afterScore:g.graph.gameplay.getSnapshot().scorePartitions.reduce((n,p)=>n+Number(p.score??0),0)};});
  const hits=report.mixedAngle.nativeHits;
  assert.ok(hits.afterScore>hits.beforeScore,'Real native score must rise on preparation sweeps');
  for(const e of preparation){
   const rendered=hits.rendered.find(f=>f.eventId===e.eventId);assert.ok(rendered,'Actual rendered preparation frame unavailable: '+e.eventId);assert.equal(rendered.object.role,e.hand);
   const expectedArrow=e.authoredBeat.type==='note'?(e.authoredBeat.direction==='left'||e.authoredBeat.direction===2?'left':'right'):(e.spatialTarget??e.authoredBeat.spatialTarget).entryDirection;
   assert.ok(Math.abs(rendered.object.rotationZRad-(expectedArrow==='left'?Math.PI/2:-Math.PI/2))<.01,'Actual rendered preparation arrow');
   const outcome=hits.outcomes.find(o=>o.judgement.eventId===e.eventId&&o.judgement.result==='hit'&&o.session.state==='playing'&&o.session.purpose==='play'&&o.audio.playing&&o.score>o.previousScore);
   assert.ok(outcome,'No fresh native preparation hit/score increase: '+e.eventId);
   assert.ok(outcome.observedAtMs-outcome.judgement.evidenceTimestampMs>=0&&outcome.observedAtMs-outcome.judgement.evidenceTimestampMs<=500,'Fresh actual input evidence');
   assert.ok(Number.isFinite(outcome.judgement.timingOffsetMs)&&outcome.judgement.timingOffsetMs>=-180&&outcome.judgement.timingOffsetMs<=1000,'Unchanged native contact early/late bounds');
  }
  for(const [i,cut]of headingCuts.entries())if(Math.abs(report.mixedAngle.angles[i])>=60)assert.ok(report.naturalTrace.graceFrames.some(f=>f.cutId===cut.id),'Missing actual rendered grace frames: '+cut.id);
 }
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
 await game.evaluate(async(g,camera)=>{await g.stop();if(!camera)await g.exitVr();},camera);await page.waitForFunction(()=>!document.querySelector('aero-game')?.xrPresentation);
 report.stopped=await observe();assert.equal(report.stopped.audio.playing,false);
 if(camera){report.cameraStopped=await cameraMedia();assert.equal(report.cameraStopped.cv.running,false);assert.equal(report.cameraStopped.videoPaused,true);assert.deepEqual(report.cameraStopped.lease.resources,[]);}
 // Last genuine turn ends forward; no world/body/camera reset is injected for restart.
 // Preparation sweeps park physical IWER hands low; standalone re-entry needs
 // an ordinary controller T-pose again, never injected product calibration.
 const restartInput=mixedAngle?()=>game.evaluate(g=>{
  const d=window.__engineReviewXr,p=g.xrPresentation,s=g.graph.gameplay.getSnapshot();
  return{head:{x:d.position.x,y:d.position.y,z:d.position.z},grips:Object.fromEntries(['left','right'].map(hand=>{const v=d.controllers[hand].position;return[hand,{x:v.x,y:v.y,z:v.z}];})),nativeGrips:g.graph.renderer.getXrGripPoses(),session:s.session,inputCalibration:g.graph.input.getSnapshot().calibration,playCalibrationId:p?.playCalibrationId??null,tposeSinceMs:p?.tposeSinceMs??null};
 }):null;
 if(mixedAngle){
  report.mixedAngle.restartInput={before:await restartInput()};
  await game.evaluate(()=>{const d=window.__engineReviewXr;d.controllers.left.position.set(-.75,1.45,-.05);d.controllers.right.position.set(.75,1.45,-.05);});
 }
 if(mixedAngle){try{await startVisible();}finally{report.mixedAngle.restartInput.after=await restartInput();}}
 else await startVisible();
 report.restarted=await observe();
 assert.equal(report.restarted.lastError,null);assert.equal(report.restarted.session.state,'playing');assert.equal(report.restarted.audio.playing,true);
 if(camera){report.cameraRestarted=await page.evaluate(()=>window.__engineReviewMeasuredCameraStart);assert.equal(report.cameraRestarted.cv.running,true);assert.equal(report.cameraRestarted.evidence.provenance,'measured');assert.equal(report.cameraRestarted.inputKind,'camera');assert.equal(report.cameraRestarted.purpose,'play');assert.ok(report.cameraRestarted.lease.resources.includes('camera'));assert.ok(report.cameraRestarted.tracks?.every(t=>t.state==='live'));}
 assert.ok(report.restarted.session.timelinePositionMs<expectedCues[0].endMs);verifyPlans(report.restarted,{mode:initialMode,...(headingPlan?.initialState??forward)});
 assert.deepEqual(report.restarted.equipmentModes,[initialMode,initialMode]);assert.equal(report.restarted.presentation,initialMode==='boxing'?'boxing_collider':'flow');
  if(headingPlan){assert.equal(report.restarted.heading.currentState.clockPosition,12);assert.equal(report.restarted.heading.currentState.headingDegrees,0);}else assert.equal(report.restarted.heading,null);
  assert.ok(Math.abs(report.restarted.laneYaw)<.01);
 // The first genuine MODE window starts41.86ms into this chart; it can legitimately
 // be visible during restart. Compare it to the real clock instead of requiring no sign.
 const restartedCue=expectedCues.find(c=>c.startMs<=report.restarted.modelNowMs&&report.restarted.modelNowMs<c.endMs);
 assert.equal(report.restarted.sign?.enabled??false,Boolean(restartedCue));if(restartedCue)assert.equal(report.restarted.sign.active.cue.id,restartedCue.id);
 await game.evaluate(async(g,camera)=>{await g.stop();if(!camera)await g.exitVr();},camera);await page.waitForFunction(()=>!document.querySelector('aero-game')?.xrPresentation);
 const menu=game.locator('[data-role="menu-button"]');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();assert.equal(await (camera?game.locator('aero-session-actions').getByRole('button',{name:'Start',exact:true}):game.locator('[data-role="vr-play-button"]')).isVisible(),true);
 report.signoff=await observe();assert.equal(report.signoff.audio.playing,false);assert.equal(report.signoff.sign?.enabled??false,false);
 const origin=new URL(page.url()).origin;assert.deepEqual(report.requests.filter(r=>{const u=new URL(r.url);return u.origin===origin&&/\.aeropkg$/i.test(u.pathname);}),[],'Private binary must remain outside static dist');
 if(camera){
  report.cameraSignoff=await cameraMedia();assert.equal(report.cameraSignoff.cv.running,false);assert.equal(report.cameraSignoff.videoPaused,true);assert.deepEqual(report.cameraSignoff.lease.resources,[]);
  // Normal Stop intentionally retains the reusable camera stream; disconnect ends tracks.
  await game.evaluate(g=>{window.__engineReviewCameraCleanup={g,graph:g.graph,tracks:g.graph.video.getRetainedCameraStream()?.getVideoTracks()??[]};g.remove();});
  await page.waitForFunction(()=>{const {g,graph,tracks}=window.__engineReviewCameraCleanup;return !graph.cv.getStatus().running&&tracks.every(t=>t.readyState==='ended')&&g.leaseSnapshotForGameplay().resources.length===0;},null,{timeout:30000});
  report.cameraDisconnected=await page.evaluate(()=>{const {g,graph,tracks}=window.__engineReviewCameraCleanup;return{cv:graph.cv.getStatus(),tracks:tracks.map(t=>({id:t.id,state:t.readyState})),lease:g.leaseSnapshotForGameplay()};});
 }
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.failedResponses,[]);assert.deepEqual(report.failedRequests,[]);
 if(camera){assert.equal(report.cameraMotion.pixelError,null);assert.equal(report.cameraMotion.observerError,null);assert.ok(report.cameraMotion.continuousMotionHit,report.cameraScoringGap);}
 report.status=mixedAngle?`generated-v4-mixed-angle-${baseMode}-prototype-local-consumer-pass`:prototype?'generated-typed-v3-real30-prototype-ui-import-twenty-four-cue-local-consumer-pass':profile==='mixed-ninety'?'generated-typed-v3-private-sixteen-cue-local-partial-consumer-pass':`generated-typed-v3-private-${profile}-eight-cue-local-partial-consumer-pass`;
}catch(error){report.status='fail';report.failure=error.stack??String(error);if(report.failure.includes('No actual playing native GPU frame')){try{const message=error.message??String(error);report.nativeFrameFailure=JSON.parse(message.slice(message.indexOf('{"frames"'),message.lastIndexOf('}')+1));}catch(parseError){report.nativeFrameFailureParseError=String(parseError);}}process.exitCode=1;if(page)await page.screenshot({path:`${out}/failure.png`,fullPage:true}).catch(e=>{report.failureScreenshotError=String(e);});}
finally{if(browser)try{await browser.close();}catch(error){report.cleanupError=error.stack??String(error);report.status='fail';process.exitCode=1;}await writeFile(`${out}/result.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
