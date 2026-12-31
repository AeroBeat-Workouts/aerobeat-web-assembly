// @ts-check
// Source-only exact Root facade methods + real input/XR native implementations.
// Controlled video/CV/host poses are not browser/device or persisted-account proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createAeroBodyGridService, isBodyMetricsProfile } from '@aerobeat/web-input';
import { captureXrBodyMetrics, isXrBodyMetrics, restoreXrBodyMetrics } from '../src/xr-body-metrics.js';
import { xrTposeCalibration, xrModeCalibration, xrRendererRig, xrEquipmentFrame, xrRenderEquipmentPoses, xrGloveScale } from '../src/xr-equipment-source.js';
import { xrGloveMetresPerModelUnit } from '@aerobeat/web-renderer';
import { authoredFrameSongMs } from '../src/authored-transition-runtime.js';
import { createSongFever } from '../src/song-fever.js';
import { activeWorkoutHand, defaultWorkoutModifiers } from '../src/workout-modifiers.js';
import { AeroGameMediaLeaseCoordinator } from '../src/media-lease-coordinator.js';
import { createBrowserVideoMediaFacade, createLiveCameraSourceDescriptor } from '@aerobeat/web-video';
import { createLockedVideoFrameSource, createLockedProductionCvService } from '../src/production-cv-service.js';
import { createCalibrationProfile } from '../src/integration/calibration-profile.js';
import { createAeroGameServiceGraph } from '../src/service-graph.js';

const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
function method(name, imports) {
  imports = { mediaPipeDefaultModelSizeBytes: Number(source.match(/const mediaPipeDefaultModelSizeBytes = (\d+);/)[1]), ...imports };
  const start = [source.indexOf(`\n  ${name}(`), source.indexOf(`\n  async ${name}(`)].find(i => i >= 0);
  assert.ok(start >= 0, name);
  // The real attach/identity helpers are adjacent without a JSDoc separator.
  const sibling = source.slice(start + 1).search(/\n  (?:async )?[\w$]+\(/);
  const end = Math.min(...[source.indexOf('\n  /**', start + 1), sibling < 0 ? -1 : start + 1 + sibling].filter(i => i >= 0));
  return Function(...Object.keys(imports), `return ({${source.slice(start, end).trim()}}).${name}`)(...Object.values(imports));
}
function frame(timestampMs, {tpose = false, full = false, sourceId = 'camera', mirrored = true} = {}) {
  const points = {nose:[.5,.3],left_shoulder:[.6,.4],right_shoulder:[.4,.4],
    left_elbow:[tpose?.7:.61,tpose?.4:.52],right_elbow:[tpose?.3:.39,tpose?.4:.52],
    left_wrist:[tpose?.8:.56,tpose?.4:.55],right_wrist:[tpose?.2:.44,tpose?.4:.55],
    ...(full?{left_hip:[.6,.6],right_hip:[.4,.6],left_knee:[.6,.75],right_knee:[.4,.75],left_ankle:[.6,.95],right_ankle:[.4,.95]}:{})};
  return {timestampMs,sourceId,mirrored,landmarks:Object.entries(points).map(([name,[x,y]])=>({name,x,y,confidence:.95}))};
}
function webcamProfile() {
  const service = createAeroBodyGridService();
  for(let n=0;n<=2000;n+=250) service.processPoseSample(frame(n,{tpose:true}));
  const profile=service.captureBodyMetrics(); service.destroy(); assert.ok(profile); return profile;
}
const Q={x:0,y:0,z:0,w:1};
const pose=(x,y,z)=>({position:{x,y,z},orientation:Q});
const tpose={head:pose(0,1.7,0),grips:{left:pose(-.8,1.45,0),right:pose(.8,1.45,0)}};
function xrProfile() {
  return captureXrBodyMetrics({...tpose,calibration:xrTposeCalibration(tpose.grips,tpose.head),committed:true,calibrationId:'actual-source-commit'});
}
function harness(t, { cold = false, audioOnly = false } = {}) {
  const lease=new AeroGameMediaLeaseCoordinator(), input=createAeroBodyGridService();
  const callbacks=new Map(), updates=new Map(); let seq=0, now=0, latest=null, started=0, stopped=0;
  const doc={hidden:false};
  // Only the browser video element/stream are controlled ports. Native video
  // surface identity and Root attach/update helpers below are the actual code.
  class VideoElement extends EventTarget {
    videoWidth=cold?0:640; videoHeight=cold?0:480; readyState=cold?0:2; currentTime=0;
    async play(){this.videoWidth=640;this.videoHeight=480;this.readyState=2;this.dispatchEvent(new Event('loadedmetadata'));}
    pause(){} removeAttribute(){} load(){}
  }
  const previousVideo=Object.getOwnPropertyDescriptor(globalThis,'HTMLVideoElement');
  Object.defineProperty(globalThis,'HTMLVideoElement',{configurable:true,writable:true,value:VideoElement});
  t.after(()=>{if(previousVideo)Object.defineProperty(globalThis,'HTMLVideoElement',previousVideo);else delete globalThis.HTMLVideoElement;});
  const videoElement=new VideoElement(), video=createBrowserVideoMediaFacade({document:null});
  const tracks=[{kind:'video',readyState:'live',stop(){}}];
  video.injectCameraStream({getVideoTracks:()=>tracks,getTracks:()=>tracks},{source:createLiveCameraSourceDescriptor({sourceId:'camera',mirrored:true})});
  const participant={instanceId:'pre-song',pauseForLease(){},activateLease(context){assert.deepEqual(context.resources,audioOnly?['audio']:['camera','audio']);},releaseLease(){}};
  const unregister=lease.register(participant);
  const graph={input,video,cv:{running:false,async start(){started++;this.running=true;},async stop(){stopped++;this.running=false;},getLatestPoseFrame:()=>latest}};
  for(const name of ['audio','content','gameplay']) Object.defineProperty(graph,name,{configurable:true,get(){assert.fail(`pre-song flow touched ${name}`);}});
  const app={xr:{active:true,session:{},views:{list:[{}]},input:{inputSources:[]}},on:(event,callback)=>updates.set(event,callback),off:(event)=>updates.delete(event)};
  let current=structuredClone(tpose);
  const host={app,camera:{getLocalPosition:()=>current.head?.position,getLocalRotation:()=>current.head?.orientation}};
  // PlayCanvas XrInput retains each source object until inputsourceschange removes
  // it, and updates that object's poses per frame; new frame data is not a source.
  const xrSources=new Map();
  function xr(value){
    current=value;
    for(const side of ['left','right']){
      if(!value.grips[side]){xrSources.delete(side);continue;}
      if(!xrSources.has(side))xrSources.set(side,{handedness:side,grip:true,selecting:false,squeezing:false,getLocalPosition:()=>current.grips[side]?.position,getLocalRotation:()=>current.grips[side]?.orientation});
    }
    app.xr.input.inputSources=['left','right'].filter(side=>xrSources.has(side)).map(side=>xrSources.get(side));
  }
  xr(current);
  const game={instanceId:'pre-song',graph,workoutModifiers:defaultWorkoutModifiers,leaseParticipant:participant,lastCameraIdentity:'',activeCvSource:null,activeAbort:new AbortController(),
    assertConnected(){},videoElement:()=>videoElement,
    isLifecycleIntentOwner:()=>true,enqueueLifecycleIntent:(_,work)=>work({graph})};
  const imports={isBodyMetricsProfile,captureXrBodyMetrics,isXrBodyMetrics,restoreXrBodyMetrics,xrTposeCalibration,xrModeCalibration,xrRendererRig,defaultWorkoutModifiers,createLiveCameraSourceDescriptor,createLockedVideoFrameSource,
    aeroGameMediaLeaseCoordinator:lease,document:doc,performance:{now:()=>now},XR_LOSS_PAUSE_MS:300,XR_TPOSE_HOLD_MS:1000,
    requestAnimationFrame:callback=>{callbacks.set(++seq,callback);return seq;},cancelAnimationFrame:id=>callbacks.delete(id)};
  for(const name of ['setWebcamCalibrationCaptureEnabled','attachRetainedCamera','updateCameraIdentity','getBodyCalibrationSnapshot','captureBodyMetrics','getBodyFramingSnapshot','observeBodyFeed','cancelBodyTracking','cancelBodyCalibration','restoreBodyCalibrationForPlay','requestBodyCalibration','runBodyCalibrationFrame','canRequestPausedBodyCalibration','isPausedBodyCalibrationCurrent','requestPausedBodyCalibration','advancePausedBodyCalibration','cancelPausedBodyCalibration']) game[name]=method(name,imports);
  const tick=(time,sample)=>{now=time;if(sample!==undefined)latest=sample;game.runBodyCalibrationFrame(game.bodyCalibration,now);};
  t.after(async()=>{await game.cancelBodyCalibration();input.destroy();unregister();});
  const pump=(time,sample)=>{
    now=time;latest=sample;
    const [id,callback]=callbacks.entries().next().value;
    callbacks.delete(id);callback(time);
  };
  const buttons=(left=null,right=left)=>{for(const controller of app.xr.input.inputSources){
    const held=controller.handedness==='left'?left:right;
    controller.selecting=held==='trigger'||held==='both';controller.squeezing=held==='grip'||held==='both';
  }};
  return {game,input,lease,doc,video,videoElement,host,tick,pump,xr,buttons,imports,clock:time=>{now=time;},
    pausedTick(time,sample){now=time;if(sample!==undefined)latest=sample;return game.advancePausedBodyCalibration();},
    callbacks,updates,get started(){return started;},get stopped(){return stopped;}};
}

test('desired webcam capture permission survives real service graph recreation before any pose measurement',async t=>{
  // Execute the exact connection-time graph creation/application block, without
  // constructing browser UI or claiming a full DOM disconnect/reconnect journey.
  const start=source.indexOf('      this.graph = this.serviceGraphFactory(');
  const end=source.indexOf('      if (typeof graph.renderer.setDebugCameraAuthoringInputEnabled',start);
  assert.ok(start>=0&&end>start);
  const connectGraph=Function(source.slice(start,end));
  const game={graph:null,instanceId:'capture-permission',serviceGraphFactory:createAeroGameServiceGraph};
  game.setWebcamCalibrationCaptureEnabled=method('setWebcamCalibrationCaptureEnabled',{});
  assert.match(source,/this\.webcamCalibrationCaptureEnabled = true;/,'new Root defaults to existing SDK behavior');
  game.setWebcamCalibrationCaptureEnabled(false);
  const graphs=[];
  t.after(async()=>{for(const graph of graphs){
    for(const service of ['content','authoring','input','profiles','gameplay','renderer','video'])graph[service].destroy();
    await graph.cv.dispose();await graph.audio.destroy();
  }});
  for(let generation=1;generation<=2;generation++){
    game.connectedGeneration=generation;connectGraph.call(game);graphs.push(game.graph);
    const input=game.graph.input;
    if(generation===2)assert.notEqual(input,graphs[0].input,'new real graph owns a different native input');
    for(let n=0;n<=2500;n+=250)input.processPoseSample(frame(n,{tpose:true}));
    assert.equal(input.captureBodyMetrics(),null,'stored false reaches fresh input before the first hold');
    assert.equal(input.getSnapshot().calibration.calibrationId,null);
    game.setWebcamCalibrationCaptureEnabled(true);
    for(let n=2750;n<=5000;n+=250)input.processPoseSample(frame(n,{tpose:true}));
    assert.ok(input.captureBodyMetrics(),'explicit permission enables genuine native measurement');
    game.setWebcamCalibrationCaptureEnabled(false);game.graph=null;
  }
  assert.throws(()=>game.setWebcamCalibrationCaptureEnabled('false'),TypeError);
  assert.equal(game.webcamCalibrationCaptureEnabled,false);
});

for(const restored of [false,true])test(`cold webcam metadata preserves the first native owner through ${restored?'restore':'measurement'}`,async t=>{
  const h=harness(t,{cold:true}), saved=restored?webcamProfile():null;
  assert.equal(h.video.describeSurface(h.videoElement).sourceAspectRatio,undefined);
  await h.game.requestBodyCalibration({source:'webcam',...(restored?{profile:saved}:{})});
  const owner=h.game.bodyCalibration, cvSource=h.game.activeCvSource;
  assert.equal(cvSource.frameSource,h.videoElement);
  assert.equal(cvSource.frameWidth(),640);assert.equal(cvSource.frameHeight(),480,'locked source reads current intrinsic geometry, not cold attach dimensions');
  h.pump(0,frame(0,{tpose:!restored,full:true}));
  assert.equal(owner.running,true,'first real metadata must not cancel the pre-song owner');
  assert.equal(h.game.bodyCalibration,owner);
  for(let n=250;n<=2000;n+=250){
    h.pump(n,frame(n,{tpose:!restored,full:true}));
    if(!restored && n===1000)assert.equal(h.game.getBodyCalibrationSnapshot().progress,0.5);
  }
  if(!restored)assert.equal(h.game.getBodyCalibrationSnapshot().progress,1);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,restored?'restored':'measured');
  assert.equal(h.game.getBodyCalibrationSnapshot().tracking,true);
  assert.equal(h.game.captureBodyMetrics('webcam')!==null,!restored);
  assert.equal(h.started,1);assert.equal(h.stopped,0);assert.equal(h.callbacks.size,1);
});

test('pre-song webcam measures native T-pose without content/gameplay/audio or Home gating fiction',async t=>{
  const h=harness(t); h.game.setWebcamCalibrationCaptureEnabled(false);
  const result=await h.game.requestBodyCalibration({source:'webcam'});
  assert.equal(h.game.webcamCalibrationCaptureEnabled,true,'explicit normal entry enables new native measurements');
  assert.equal(result.status,'pending');assert.equal(result.calibrationId,null);assert.equal(h.started,1);
  for(let n=0;n<=2000;n+=250)h.tick(n,frame(n,{tpose:true,full:true}));
  const snapshot=h.game.getBodyCalibrationSnapshot();
  assert.equal(snapshot.status,'measured');assert.ok(snapshot.calibrationId);assert.ok(isBodyMetricsProfile(snapshot.measuredProfile));
  assert.deepEqual(snapshot.measuredProfile,h.input.captureBodyMetrics());
  assert.equal(h.input.getCalibrationModel().calibrationMethod,'measured_t_pose');
  assert.equal(h.game.getBodyFramingSnapshot().fullBodyVisible,true);
  assert.ok(Object.isFrozen(h.game.getBodyFramingSnapshot().visible));
  await h.game.cancelBodyCalibration();
  assert.equal(h.game.webcamCalibrationCaptureEnabled,false,'ending calibration disables only new capture');
  assert.equal(h.game.restoreBodyCalibrationForPlay(),true);
  assert.equal(h.input.getCalibrationModel().freshCalibrationRequired,true);
  h.input.processPoseSample(frame(2100),{sourceAspectRatio:4/3,sourceChangeId:h.game.lastCameraIdentity});
  assert.equal(h.input.getCalibrationModel().calibrationMethod,'restored_profile');
  assert.notEqual(h.input.getCalibrationModel().calibrationId,snapshot.calibrationId);
  h.input.advanceTime(2900);h.tick(2900,null);assert.deepEqual(h.game.captureBodyMetrics('webcam'),snapshot.measuredProfile,'proven genuine measurement survives loss independently of current readiness');
  assert.equal(h.game.getBodyCalibrationSnapshot().tracking,false);assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured');assert.equal(h.game.getBodyFramingSnapshot().fresh,false);
});

for(const activeHand of ['left','right'])test(`explicit webcam ${activeHand} half T-pose stays current independently of workout choice`,async t=>{
  const h=harness(t),other=activeHand==='left'?'right':'left';
  h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:other};
  await h.game.requestBodyCalibration({source:'webcam',activeHand});
  assert.equal(h.game.bodyCalibration.activeHand,activeHand);
  for(let n=0;n<=2000;n+=250){
    const sample=frame(n,{tpose:true});
    sample.landmarks=sample.landmarks.filter(point=>![`${other}_elbow`,`${other}_wrist`].includes(point.name));
    h.tick(n,sample);
  }
  const measured=h.game.getBodyCalibrationSnapshot();
  assert.equal(measured.status,'measured');assert.equal(measured.tracking,true);assert.equal(measured.fresh,true);
  assert.ok(isBodyMetricsProfile(measured.measuredProfile));assert.equal(h.game.workoutModifiers.oneHanded,other);
  await h.game.cancelBodyCalibration();
  h.input.setActiveHand(other);
  assert.equal(h.game.restoreBodyCalibrationForPlay(),false,'the other arm was not measured');
});

for (const hand of ['left','right']) test(`Preview ${hand} can use the same arm measured before selecting the workout`,async t=>{
  const {game,input,tick}=harness(t);
  await game.requestBodyCalibration({source:'webcam',activeHand:hand});
  for(let n=0;n<=2000;n+=250)tick(n,frame(n,{tpose:true,full:true}));
  assert.equal(game.getBodyCalibrationSnapshot().status,'measured');
  await game.cancelBodyCalibration();
  input.setActiveHand(null);
  assert.equal(game.restoreBodyCalibrationForPlay(),false,'two-handed Play needs both arms');
  game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:hand};
  input.setActiveHand(hand);
  assert.equal(game.restoreBodyCalibrationForPlay(),true);
  assert.equal(input.getCalibrationModel().freshCalibrationRequired,true);
  input.processPoseSample(frame(2100),{sourceAspectRatio:4/3,sourceChangeId:game.lastCameraIdentity});
  assert.equal(input.getCalibrationModel().calibrationMethod,'restored_profile');
});

for (const hand of ['left','right',null]) test(`camera Play measures after rejected ${hand ?? 'Seated'} change and closes on commit or stop`,async t=>{
  const {game,input,tick,imports}=harness(t);
  await game.requestBodyCalibration({source:'webcam'});
  for(let n=0;n<=2000;n+=250)tick(n,frame(n,{tpose:true,full:true}));
  await game.cancelBodyCalibration();
  const prior=input.getCalibrationModel().calibrationId;
  assert.ok(prior);
  game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:hand,seated:hand===null};
  if(hand)input.setActiveHand(hand);else input.resetCalibration('explicit_reset');
  assert.equal(game.restoreBodyCalibrationForPlay(),false);
  Object.assign(game,{hostedFlat:{},sessionGeneration:1,stopPrivatePlayEquipmentCounts(){},stopFpsCounter(){},authoredTransitionsForContent(){return null;},
    startFrameLoop:method('startFrameLoop',imports),stopFrameLoop:method('stopFrameLoop',imports)});
  // Execute the camera decision, ownership commit and native pose block from Play.
  const decision=source.slice(source.indexOf('          needsWebcamMeasurement ='),source.indexOf('          options.onProgress?.({ phase: "tracking-model"'));
  const commit=source.slice(source.indexOf('        sessionCommitted = true;'),source.indexOf('        if (adaptivePlan && adaptiveSiblings) this.beginAdaptiveSong'));
  Function('sessionGeneration','purpose','createSongFever',`let needsWebcamMeasurement=false, sessionCommitted=false; ${decision} ${commit}`).call(game,game.sessionGeneration,'play',createSongFever);
  const block=source.indexOf('          if (!this.menuOpen) {',source.indexOf('  runDisplayFrame('));
  const end=source.indexOf('        } else if (!this.menuOpen && frameNow',block);
  assert.ok(block>0&&end>block);
  const consume=Function('graph','frame','surface',`let freshPlayPose; ${source.slice(block,end)}`);
  game.startFrameLoop();
  assert.equal(game.webcamCalibrationCaptureEnabled,true);
  game.stopFrameLoop();
  assert.equal(game.webcamCalibrationCaptureEnabled,false);
  game.startFrameLoop();
  for(let n=2250;n<=4250;n+=250){
    consume.call(game,game.graph,frame(n,{tpose:true,full:true}),{sourceAspectRatio:4/3});
    if(n===2500)assert.equal(game.webcamCalibrationCaptureEnabled,true);
  }
  const model=input.getCalibrationModel();
  assert.equal(model.freshCalibrationRequired,false);
  assert.equal(model.calibrationMethod,'measured_t_pose');
  assert.notEqual(model.calibrationId,prior);
  assert.equal(game.webcamCalibrationCaptureEnabled,false);
  game.startFrameLoop();
  assert.equal(game.webcamCalibrationCaptureEnabled,false);
});

test('webcam reload restore queues until new native torso/arms; no T-pose or restored recapture',async t=>{
  const h=harness(t), profile=webcamProfile();
  await h.game.requestBodyCalibration({source:'webcam',profile});
  assert.equal(h.input.getCalibrationModel().calibrationId,null);
  h.tick(100,null);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.tick(110,frame(110));
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'restored');
  assert.equal(h.input.getCalibrationModel().calibrationMethod,'restored_profile');
  assert.equal(h.game.captureBodyMetrics('webcam'),null);
  assert.equal(h.game.getBodyFramingSnapshot().fullBodyVisible,false,'framing is not an upper-body restore gate');
  const oldId=h.input.getCalibrationModel().calibrationId;
  await h.game.requestBodyCalibration({source:'webcam'});
  assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,null);
  assert.equal(h.input.getCalibrationModel().freshCalibrationRequired,true,'native reset retains invalid old identity, not readiness');
  for(let n=250;n<=2250;n+=250)h.tick(n,frame(n,{tpose:true}));
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured');
  assert.notEqual(h.input.getCalibrationModel().calibrationId,oldId);
});

for(const changed of ['media','aspect','hand','seated','lease','pose','mirror'])test(`pending webcam restore cancels on ${changed} change and needs explicit request`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'webcam',profile:webcamProfile()});
  if(changed==='media')h.video.injectCameraStream(h.video.getRetainedCameraStream(),{source:createLiveCameraSourceDescriptor({sourceId:'replacement',mirrored:true})});
  if(changed==='aspect')h.videoElement.videoWidth=1280;
  if(changed==='hand')h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:'left'};
  if(changed==='seated')h.game.workoutModifiers={...defaultWorkoutModifiers,seated:true};
  if(changed==='lease')await h.lease.releaseOwnedGeneration(h.game.leaseParticipant,h.game.bodyCalibration.leaseGeneration);
  if(changed==='pose'||changed==='mirror'){
    h.tick(0,{...frame(0),landmarks:[]});
    h.tick(10,frame(10,{sourceId:changed==='pose'?'replacement':'camera',mirrored:changed!=='mirror'}));
  }else h.tick(0,frame(0));
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'cancelled');
  assert.equal(h.input.getCalibrationModel().freshCalibrationRequired,true);
  h.tick(50,frame(50));assert.equal(h.input.getCalibrationModel().calibrationId,null);
});

for(const [left,right] of [['trigger','trigger'],['grip','grip'],['trigger','grip'],['grip','trigger']])
test(`XR real one-second T-pose requires both controllers: ${left}/${right}`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});
  h.tick(0);h.tick(2000);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending','pose alone is not measurement');
  h.buttons(left,right);h.tick(2100);h.tick(2600);
  let snapshot=h.game.getBodyCalibrationSnapshot();assert.equal(snapshot.status,'pending');assert.equal(snapshot.progress,.5);
  h.tick(3099);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.tick(3100);snapshot=h.game.getBodyCalibrationSnapshot();
  assert.equal(snapshot.status,'measured');assert.equal(snapshot.progress,1);assert.ok(isXrBodyMetrics(snapshot.measuredProfile));
  const id=snapshot.calibrationId;h.tick(6500);assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,id,'continuous held buttons cannot recapture');
  assert.equal(h.game.sessionStartRequested,undefined,'native measurement never starts or advances gameplay');
});

for(const [left,right] of [[null,null],['trigger',null],[null,'grip']])
test(`XR only ${left??'no left'}/${right??'no right'} held cannot measure`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons(left,right);
  h.tick(0);h.tick(3000);const snapshot=h.game.getBodyCalibrationSnapshot();
  assert.equal(snapshot.status,'pending');assert.equal(snapshot.progress,0);assert.equal(snapshot.measuredProfile,null);
});

test('XR releasing either controller before completion resets the actual timer and ring',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('trigger','grip');
  h.tick(0);h.tick(700);assert.equal(h.game.getBodyCalibrationSnapshot().progress,.7);
  h.buttons('trigger',null);h.tick(800);assert.equal(h.game.getBodyCalibrationSnapshot().progress,0);
  h.buttons('grip','trigger');h.tick(900);h.tick(1899);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending','old hold time cannot carry over');
  h.tick(1900);assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured');
});

test('XR held buttons without genuine T-pose cannot fill ring or capture',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('grip');
  h.xr({head:tpose.head,grips:{left:pose(-.2,.9,0),right:pose(.2,.9,0)}});h.tick(0);h.tick(4000);
  assert.equal(h.game.getBodyCalibrationSnapshot().progress,0);assert.equal(h.game.captureBodyMetrics('xr'),null);
  h.xr(structuredClone(tpose));h.tick(4100);h.tick(5099);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.tick(5100);assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured');
});

test('returning VR setup closes before first XR update without dropping proportions or granting readiness',async t=>{
  const h=harness(t),saved=xrProfile();
  const pending=await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:saved});
  assert.equal(pending.status,'pending');assert.equal(pending.tracking,false);
  await h.game.cancelBodyCalibration(); // pre-shell auto-continue before any host tick
  const kept=h.game.hostedVrCalibration;
  assert.equal(kept?.bodyMetricsProfile,saved);
  assert.equal(kept.session,h.host.app.xr.session);
  assert.equal(kept.body,null);assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,null);
});

test('XR release/rehold replaces saved and then measured geometry only after each new genuine capture',async t=>{
  const h=harness(t),saved=xrProfile();await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:saved});h.tick(0);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'restored');
  const wider={head:tpose.head,grips:{left:pose(-1,1.45,0),right:pose(1,1.45,0)}};
  h.xr(wider);h.buttons('grip');h.tick(100);h.tick(600);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'restored','prior genuine saved geometry remains usable during an unfinished replacement');
  assert.equal(h.game.bodyCalibration.profile,saved);assert.equal(h.game.hostedVrCalibration.bodyMetricsProfile,saved);
  h.buttons();h.tick(700);assert.equal(h.game.getBodyCalibrationSnapshot().status,'restored');
  assert.equal(h.game.captureBodyMetrics('xr'),null,'aborted rehold never manufactures a measured replacement');
  h.buttons('trigger','grip');h.tick(800);h.tick(1800);
  const first=h.game.captureBodyMetrics('xr');assert.equal(first.armSpanM,xrTposeCalibration(wider.grips,wider.head).armSpanM);assert.equal(h.game.bodyCalibration.profile,null);
  assert.equal(h.game.hostedVrCalibration.bodyMetricsProfile,first);const firstId=h.game.getBodyCalibrationSnapshot().calibrationId;
  const widest={head:tpose.head,grips:{left:pose(-1.2,1.45,0),right:pose(1.2,1.45,0)}};
  h.buttons();h.tick(1900);h.xr(widest);
  h.buttons('grip','trigger');h.tick(2000);h.tick(2999);
  assert.equal(h.game.captureBodyMetrics('xr'),first,'partial replacement retains previous genuine candidate');
  assert.equal(h.game.hostedVrCalibration.bodyMetricsProfile,first);
  h.tick(3000);const second=h.game.getBodyCalibrationSnapshot();assert.equal(second.status,'measured');
  assert.notEqual(second.calibrationId,firstId);assert.equal(second.measuredProfile.armSpanM,xrTposeCalibration(widest.grips,widest.head).armSpanM);
});

for(const returning of [false,true])test(`XR relaxed mixed-button Continue and aborted rehold retain the real ${returning?'restored':'measured'} commit`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('grip');h.tick(0);h.tick(1000);
  const profile=h.game.captureBodyMetrics('xr');h.buttons();
  const relaxed={head:pose(4,1.1,-2),grips:{left:pose(3.8,.8,-2),right:pose(4.2,.8,-2)}};
  assert.equal(xrTposeCalibration(relaxed.grips,relaxed.head),null);h.xr(relaxed);
  if(returning)await h.game.requestBodyCalibration({source:'xr',host:h.host,profile});
  h.tick(1100);const before=h.game.getBodyCalibrationSnapshot(),kept=h.game.hostedVrCalibration,seq=h.game.bodyCalibrationSequence;
  assert.equal(before.status,returning?'restored':'measured');assert.equal(before.fresh,true);assert.equal(before.tracking,true);
  h.buttons('grip','trigger');h.tick(1200);
  const selected=h.game.getBodyCalibrationSnapshot();
  assert.equal(selected.status,before.status,'a normal relaxed Continue press cannot invalidate genuine readiness');
  assert.equal(selected.fresh,true);assert.equal(selected.tracking,true);assert.equal(selected.calibrationId,before.calibrationId);
  assert.equal(selected.measuredProfile,before.measuredProfile);assert.equal(selected.progress,0);
  h.tick(3200);assert.equal(h.game.getBodyCalibrationSnapshot().status,before.status);
  assert.equal(h.game.hostedVrCalibration,kept);assert.equal(h.game.bodyCalibrationSequence,seq,'no eligible T-pose means no new capture');
  h.xr(tpose);h.tick(3300);h.tick(3800);const partial=h.game.getBodyCalibrationSnapshot();
  assert.equal(partial.status,before.status,'prior genuine commit remains usable during replacement attempt');assert.equal(partial.progress,.5);assert.equal(partial.tracking,true);
  h.xr(relaxed);h.tick(3900);assert.equal(h.game.getBodyCalibrationSnapshot().status,before.status,'aborted rehold cannot erase prior genuine completion while still held');
  assert.equal(h.game.getBodyCalibrationSnapshot().progress,0);assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,before.calibrationId);
  h.buttons();h.tick(4000);assert.equal(h.game.getBodyCalibrationSnapshot().status,before.status);
  h.host.camera.getLocalPosition=()=>null;h.buttons('grip','trigger');h.tick(4100);
  assert.equal(h.game.getBodyCalibrationSnapshot().tracking,false,'committed readiness never pretends missing actual head tracking is live');
  assert.equal(h.game.getBodyCalibrationSnapshot().status,before.status);assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,null);
});

test('existing XR cancellation stops Home recapture while keeping genuine metrics and hosted Play geometry',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('trigger');h.tick(0);h.tick(1000);
  const owner=h.game.bodyCalibration,first=h.game.getBodyCalibrationSnapshot(),kept=h.game.hostedVrCalibration,seq=h.game.bodyCalibrationSequence;
  await h.game.cancelBodyCalibration();assert.equal(owner.running,false);assert.equal(h.updates.size,0);
  h.buttons();h.tick(1100);h.xr({head:tpose.head,grips:{left:pose(-1,1.45,0),right:pose(1,1.45,0)}});
  h.buttons('grip','trigger');h.tick(1200);h.tick(5200);
  assert.equal(h.game.bodyCalibrationSequence,seq,'cancelled Home owner cannot recapture');
  assert.equal(h.game.captureBodyMetrics('xr'),first.measuredProfile);assert.equal(h.game.hostedVrCalibration,kept);
  assert.equal(kept.session,h.host.app.xr.session);assert.equal(kept.bodyMetricsProfile,first.measuredProfile);
  await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:first.measuredProfile});
  h.tick(6000);h.tick(6999);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.tick(7000);assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured');
  assert.notEqual(h.game.getBodyCalibrationSnapshot().calibrationId,first.calibrationId);
});

for(const activeHand of ['left','right'])test(`${activeHand}-hand gameplay: explicit two-handed calibration replaces old both profile through normal browser-local saveMeasured`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('trigger');h.tick(0);h.tick(1000);
  const old=h.game.captureBodyMetrics('xr');assert.equal(old.spanMeasurement,'both');
  const data=new Map();
  const profile=createCalibrationProfile({storage:{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)},native:{webcam:isBodyMetricsProfile,xr:isXrBodyMetrics}});
  profile.setInputMode('vr');await profile.saveMeasured({schemaVersion:1,profiles:{xr:old}},{calibrationMethod:'measured_t_pose'});
  h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:activeHand};h.buttons();
  await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:old,activeHand:null});h.tick(1100);
  const wider={head:tpose.head,grips:{left:pose(-1,1.45,0),right:pose(1.1,1.45,0)}};
  h.xr(wider);h.buttons('trigger','grip');h.tick(1200);h.tick(1700);
  assert.deepEqual(profile.metrics().profiles.xr,old,'partial rehold preserves persisted geometry');
  h.tick(2200);const measured=h.game.getBodyCalibrationSnapshot();
  assert.equal(measured.status,'measured');assert.equal(measured.measuredProfile.spanMeasurement,'both');
  assert.equal(measured.measuredProfile.armSpanM,xrTposeCalibration(wider.grips,wider.head).armSpanM);
  assert.equal(h.game.bodyCalibration.activeHand,null,'explicit null selects two-handed independently of gameplay');
  assert.equal(h.game.workoutModifiers.oneHanded,activeHand,'gameplay choice remains unchanged');
  await profile.saveMeasured({schemaVersion:1,profiles:{xr:measured.measuredProfile}},{calibrationMethod:'measured_t_pose'});
  assert.deepEqual(profile.metrics().profiles.xr,measured.measuredProfile);assert.notDeepEqual(profile.metrics().profiles.xr,old);
  assert.equal(profile.setup({activeHand}).needsCalibration,false,'valid saved current mode is independent of transient native tracking');
});

for(const activeHand of ['left','right'])test(`${activeHand}-hand gameplay still needs both controllers for explicit two-handed calibration`,async t=>{
  const h=harness(t);h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:activeHand};
  h.xr({head:tpose.head,grips:{[activeHand]:tpose.grips[activeHand]}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand:null});h.buttons('trigger');h.tick(0);h.tick(2000);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');assert.equal(h.game.captureBodyMetrics('xr'),null);
  const other=activeHand==='left'?'right':'left';
  h.xr({head:tpose.head,grips:{[activeHand]:tpose.grips[activeHand],[other]:pose(other==='left'?-.2:.2,.2,0)}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand:null});h.buttons('grip');h.tick(2100);h.tick(4100);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');assert.equal(h.game.captureBodyMetrics('xr'),null);
});

for(const activeHand of ['left','right'])test(`omitted calibration hand retains ${activeHand} workout-derived native behavior`,async t=>{
  const h=harness(t);h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:activeHand};
  h.xr({head:tpose.head,grips:{[activeHand]:tpose.grips[activeHand]}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('grip');h.tick(0);h.tick(1000);
  assert.equal(h.game.bodyCalibration.activeHand,activeHand);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured');
  assert.equal(h.game.captureBodyMetrics('xr').spanMeasurement,`${activeHand}-derived`);
});

for(const activeHand of ['left','right'])for(const button of ['trigger','grip'])
test(`XR selected ${activeHand} ${button} measures full reach with no opposite controller and independent workout choice`,async t=>{
  const h=harness(t),other=activeHand==='left'?'right':'left';
  h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:other};
  h.xr({head:tpose.head,grips:{[activeHand]:tpose.grips[activeHand]}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand});
  h.tick(0);h.tick(2000);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending','pose alone cannot capture');
  h.buttons(button);h.tick(2100);h.tick(2600);
  assert.equal(h.game.getBodyCalibrationSnapshot().progress,.5);
  h.tick(3099);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.tick(3100);const measured=h.game.getBodyCalibrationSnapshot(),body=h.game.hostedVrCalibration.body;
  assert.equal(measured.status,'measured');assert.equal(measured.measuredProfile.spanMeasurement,`${activeHand}-derived`);
  assert.equal(body.armSpanM,1.6,'selected .8 m half-span produces the full symmetric span');
  assert.equal(body.cellMetres,body.armSpanM/4,'four-column grid is not collapsed');
  assert.equal(h.game.bodyCalibration.activeHand,activeHand);assert.equal(h.game.workoutModifiers.oneHanded,other);
  assert.equal(h.game.hostedVrCalibration.activeHand,other,'hosted song-change compatibility follows workout, not measurement arm');
  const id=measured.calibrationId;h.tick(5000);assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,id,'continuous hold captures once');
  h.buttons();h.xr({head:pose(3,1.5,-2),grips:{[activeHand]:pose(3,.8,-2)}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand,profile:measured.measuredProfile});
  h.tick(5100);const restored=h.game.getBodyCalibrationSnapshot();
  assert.equal(restored.status,'restored');assert.equal(restored.tracking,true);assert.equal(restored.measuredProfile,null);
  assert.equal(h.game.hostedVrCalibration.body.armSpanM,1.6,'relaxed selected controller restores measured reach');
  assert.notEqual(restored.calibrationId,id);
});

for(const activeHand of ['left','right'])test(`XR selected ${activeHand} ignores opposite controller but requires its own button and valid pose`,async t=>{
  const h=harness(t),other=activeHand==='left'?'right':'left';
  h.xr({head:tpose.head,grips:{[activeHand]:tpose.grips[activeHand],[other]:pose(0,.2,0)}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand});
  h.buttons(activeHand==='left'?null:'grip',activeHand==='right'?null:'grip');
  h.tick(0);h.tick(2000);assert.equal(h.game.getBodyCalibrationSnapshot().progress,0,'opposite button cannot start a hold');
  h.buttons(activeHand==='left'?'trigger':null,activeHand==='right'?'grip':null);
  h.tick(2100);h.tick(2800);assert.equal(h.game.getBodyCalibrationSnapshot().progress,.7);
  h.buttons();h.tick(2900);assert.equal(h.game.getBodyCalibrationSnapshot().progress,0,'selected release resets hold');
  h.xr({head:tpose.head,grips:{[activeHand]:pose(0,.2,0),[other]:tpose.grips[other]}});h.buttons('trigger');
  h.tick(3000);h.tick(5000);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending','opposite T-pose cannot replace selected pose');
  h.xr({head:tpose.head,grips:{[activeHand]:tpose.grips[activeHand]}});
  h.buttons('grip');h.tick(5100);h.tick(6099);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.tick(6100);assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured','opposite source removal never cancels selected hold');
  h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:other};h.tick(6200);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'cancelled','existing workout-change invalidation stays enforced');
});

for(const activeHand of ['left','right'])for(const missing of ['head','selected-controller'])
test(`XR selected ${activeHand} cannot measure without current ${missing}`,async t=>{
  const h=harness(t),other=activeHand==='left'?'right':'left';
  h.xr({head:missing==='head'?null:tpose.head,grips:missing==='selected-controller'?{[other]:tpose.grips[other]}:{[activeHand]:tpose.grips[activeHand]}});
  await h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand});h.buttons('trigger');h.tick(0);h.tick(2000);
  const snapshot=h.game.getBodyCalibrationSnapshot();
  assert.equal(snapshot.status,'pending');assert.equal(snapshot.progress,0);assert.equal(snapshot.tracking,false);assert.equal(snapshot.measuredProfile,null);
});

test('invalid calibration hand rejects without replacing the native owner',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});const owner=h.game.bodyCalibration;
  for(const activeHand of ['both','other',false])await assert.rejects(h.game.requestBodyCalibration({source:'xr',host:h.host,activeHand}),TypeError);
  assert.equal(h.game.bodyCalibration,owner);
});

for(const loss of ['views','pose','source','session','hidden'])test(`XR ${loss} loss cannot finish an interrupted button/pose hold`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('trigger');h.tick(0);h.tick(600);
  if(loss==='views')h.host.app.xr.views.list=[];
  if(loss==='pose')h.host.camera.getLocalPosition=()=>null;
  if(loss==='source')h.host.app.xr.input.inputSources=[];
  if(loss==='session')h.host.app.xr.session={};
  if(loss==='hidden')h.doc.hidden=true;
  h.tick(1600);const snapshot=h.game.getBodyCalibrationSnapshot();
  assert.notEqual(snapshot.status,'measured');assert.equal(snapshot.progress,0);assert.equal(snapshot.measuredProfile,null);
  if(loss==='views'){
    h.host.app.xr.views.list=[{}];h.tick(1700);h.tick(2699);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
    h.tick(2700);assert.equal(h.game.getBodyCalibrationSnapshot().status,'measured','recovered pose needs a fresh full second');
  }
});

test('XR first-run commits actual same-frame native T-pose only after hold; fresh restore cannot recapture',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host});h.buttons('trigger');
  assert.equal(h.updates.size,1);assert.equal(h.started,0);
  const actualSource=h.host.app.xr.input.inputSources[0];
  h.xr(structuredClone(tpose));h.tick(0);h.xr(structuredClone(tpose));h.tick(999);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.xr(structuredClone(tpose));h.tick(1000);const first=h.game.getBodyCalibrationSnapshot();
  assert.equal(h.host.app.xr.input.inputSources[0],actualSource,'actual per-frame poses retain device source identity');
  assert.equal(first.status,'measured');assert.deepEqual(first.measuredProfile,xrProfile());
  assert.ok(h.game.hostedVrCalibration.bodyMetricsProfile);
  h.buttons();
  await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:JSON.parse(JSON.stringify(first.measuredProfile))});
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  assert.deepEqual(h.game.hostedVrCalibration.bodyMetricsProfile,first.measuredProfile);
  assert.equal(h.game.hostedVrCalibration.body,null,'no previous placement before live tracking');
  const relaxed={head:pose(4,1.1,-2),grips:{left:pose(3.8,.8,-2),right:pose(4.2,.8,-2)}};
  assert.equal(xrTposeCalibration(relaxed.grips,relaxed.head),null);h.xr(relaxed);h.tick(1100);
  const returned=h.game.getBodyCalibrationSnapshot();
  assert.equal(returned.status,'restored');assert.notEqual(returned.calibrationId,first.calibrationId);
  assert.equal(returned.measuredProfile,null);assert.equal(h.game.captureBodyMetrics('xr'),null);
  assert.equal(h.game.hostedVrCalibration.body.shoulderHeightM,relaxed.head.position.y-first.measuredProfile.eyeToShoulderM);
});

test('XR restore needs actual current views/head/required grips, and cancels on session or hand change',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:xrProfile()});
  h.host.app.xr.views.list=[];h.tick(0);assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.host.app.xr.views.list=[{}];h.xr({head:tpose.head,grips:{left:tpose.grips.left,right:null}});h.tick(10);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
  h.game.workoutModifiers={...defaultWorkoutModifiers,oneHanded:'left'};h.tick(20);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'cancelled');assert.equal(h.game.hostedVrCalibration,null);
  await h.game.requestBodyCalibration({source:'xr',host:h.host,profile:xrProfile()});
  h.host.app.xr.session={};h.tick(30);assert.equal(h.game.getBodyCalibrationSnapshot().status,'cancelled');
});

for(const restored of [false,true])test(`explicit webcam owner retains ${restored?'restored':'measured'} commit through native T-pose abort and publishes a genuine replacement`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'webcam',...(restored?{profile:webcamProfile()}:{})});
  for(let n=0;n<=2000;n+=250)h.tick(n,frame(n,{tpose:!restored,full:true}));
  const first=h.game.getBodyCalibrationSnapshot(),old=h.game.bodyCalibration.nativeProfile;
  for(let n=2250;n<=4000;n+=250)h.tick(n,frame(n,{full:true}));
  h.tick(4500,frame(4500,{tpose:true,full:true}));h.tick(4750,frame(4750,{tpose:true,full:true}));
  assert.equal(h.game.getBodyCalibrationSnapshot().status,first.status,'native partial hold must retain actual prior completion');
  h.tick(5000,frame(5000,{full:true}));assert.equal(h.game.getBodyCalibrationSnapshot().status,first.status);
  assert.deepEqual(h.game.bodyCalibration.nativeProfile,old,'aborted native T-pose cannot replace geometry');
  for(let n=5500;n<=7500;n+=250){
    const sample=frame(n,{tpose:true,full:true});
    for(const point of sample.landmarks){const x={left_shoulder:.58,right_shoulder:.42,left_elbow:.68,right_elbow:.32,left_wrist:.78,right_wrist:.22}[point.name];if(x!==undefined)point.x=x;}
    h.tick(n,sample);
  }
  const actual=h.input.captureBodyMetrics(),model=h.input.getCalibrationModel(),replacement=h.game.getBodyCalibrationSnapshot();
  assert.notEqual(model.calibrationId,first.calibrationId,'actual existing SDK committed a new native hold');
  assert.equal(model.calibrationMethod,'measured_t_pose');assert.ok(actual);assert.notDeepEqual(actual,old);
  assert.equal(replacement.status,'measured');assert.deepEqual(replacement.measuredProfile,actual);
  assert.deepEqual(h.game.bodyCalibration.nativeProfile,actual);assert.equal(h.game.bodyCalibration.profile,null);
  h.clock(8500);const stale=h.game.getBodyCalibrationSnapshot();
  assert.equal(stale.fresh,false);assert.equal(stale.tracking,false);assert.equal(stale.status,'measured');assert.deepEqual(stale.measuredProfile,actual);
});

for (const restored of [false,true]) test(`scheduled webcam pump stays live on Home after ${restored?'restored':'measured'} commit without another camera/CV start`,async t=>{
  const h=harness(t), saved=webcamProfile();
  await h.game.requestBodyCalibration({source:'webcam',...(restored?{profile:saved}:{})});
  for(let n=0;n<=2000;n+=250)h.pump(n,frame(n,{tpose:!restored,full:true}));
  const committed=h.game.getBodyCalibrationSnapshot();
  assert.equal(committed.status,restored?'restored':'measured');
  h.game.setWebcamCalibrationCaptureEnabled(false);
  const nativeId=h.input.getCalibrationModel().calibrationId, nativeMetrics=h.input.captureBodyMetrics();
  for(let n=2250;n<=5000;n+=250)h.pump(n,frame(n,{tpose:true,full:true}));
  assert.equal(h.input.getCalibrationModel().calibrationId,nativeId,'Home T-pose cannot replace the actual native commit');
  assert.deepEqual(h.input.captureBodyMetrics(),nativeMetrics);
  for(let n=5250;n<=6000;n+=250)h.pump(n,frame(n,{full:true}));
  const framing=h.game.getBodyFramingSnapshot();
  assert.equal(framing.measuredAt,6000,'framing uses new actual relaxed pose samples, not the commit frame');
  assert.equal(framing.fresh,true);assert.equal(framing.fullBodyVisible,true);
  assert.equal(h.game.getBodyCalibrationSnapshot().status,committed.status);
  assert.equal(h.game.getBodyCalibrationSnapshot().calibrationId,committed.calibrationId);
  assert.equal(h.started,1);assert.equal(h.stopped,0);assert.equal(h.callbacks.size,1);
  assert.equal(h.lease.snapshot().ownerInstanceId,h.game.instanceId);
  if(restored)assert.equal(h.game.captureBodyMetrics('webcam'),null,'ongoing framing never recaptures restored proportions');
  const before=h.game.bodyCalibration.nativeProfile;
  await h.game.cancelBodyCalibration();
  assert.equal(h.callbacks.size,0);assert.equal(h.stopped,1);assert.equal(h.lease.snapshot().ownerInstanceId,null);
  assert.deepEqual(h.game.bodyCalibration.nativeProfile,before,'cancel preserves saved source profile');
  assert.equal(h.game.restoreBodyCalibrationForPlay(),true,'current-source Play requests fresh native restoration');
});

for(const restored of [false,true])test(`XR committed ${restored?'restored':'measured'} status is independent of honest current tracking/freshness`,async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'xr',host:h.host,...(restored?{profile:xrProfile()}:{})});
  if(!restored)h.buttons('trigger');h.tick(0);h.tick(1000);
  const committed=h.game.getBodyCalibrationSnapshot(),candidate=committed.measuredProfile,kept=h.game.hostedVrCalibration;
  assert.equal(committed.tracking,true);assert.equal(committed.fresh,true);assert.equal(candidate!==null,!restored);
  const readHead=h.host.camera.getLocalPosition;h.host.camera.getLocalPosition=()=>null;h.tick(1010);
  let current=h.game.getBodyCalibrationSnapshot();
  assert.equal(current.tracking,false);assert.equal(current.status,committed.status);assert.equal(current.calibrationId,null);
  assert.deepEqual(current.measuredProfile,candidate);h.tick(1400);assert.equal(h.game.getBodyCalibrationSnapshot().fresh,false);
  assert.equal(h.game.hostedVrCalibration,kept,'tracking loss does not discard genuine proportions');
  h.host.camera.getLocalPosition=readHead;
  h.host.app.xr.input.inputSources.forEach(input=>{input.getLocalPosition=()=>({x:input.handedness==='left'?-.2:.2,y:.9,z:0});});
  h.tick(1500);current=h.game.getBodyCalibrationSnapshot();
  assert.equal(current.tracking,true);assert.equal(current.fresh,true);assert.equal(current.status,committed.status);
  assert.equal(current.calibrationId,committed.calibrationId);assert.deepEqual(current.measuredProfile,candidate);
  h.clock(2000);current=h.game.getBodyCalibrationSnapshot();
  assert.equal(current.fresh,false);assert.equal(current.tracking,false);assert.equal(current.status,committed.status);
  assert.deepEqual(current.measuredProfile,candidate);
});

test('invalid/cross-source profiles reject without replacing a pending native owner',async t=>{
  const h=harness(t);await h.game.requestBodyCalibration({source:'webcam'});const state=h.game.bodyCalibration;
  await assert.rejects(h.game.requestBodyCalibration({source:'webcam',profile:xrProfile()}),TypeError);
  await assert.rejects(h.game.requestBodyCalibration({source:'xr',profile:webcamProfile(),host:h.host}),TypeError);
  assert.equal(h.game.bodyCalibration,state);
});

// Actual Root paused methods + real public input/XR geometry. The already-paused
// transport/host and camera are controlled ports, NOT browser/physical proof.
async function pausedHarness(t,{xr=false}={}) {
  const h=harness(t,{audioOnly:xr}),game=h.game;
  const session={purpose:'play',state:'paused_manual',timelinePositionMs:12340};
  Object.defineProperty(game.graph,'gameplay',{value:{getSnapshot:()=>({session})},configurable:true});
  game.graph.renderer={rigs:[],setXrRig(rig){this.rigs.push(rig);}};
  Object.assign(game,{sessionStartRequested:true,activeSessionAction:'start',sessionGeneration:7,connectedGeneration:2,
    sessionInputKind:xr?'xr':'camera',hostedVr:xr?h.host:null,hostedFlat:xr?null:h.host,
    xrPresentation:xr?{playCalibrationId:'old-play',playCalibrationSeq:1,bodyMetricsProfile:xrProfile(),keptCalibration:true}:null,
    isCurrent:(generation,graph)=>generation===game.connectedGeneration&&graph===game.graph,
    isSessionCurrent:(sg,cg,graph)=>sg===game.sessionGeneration&&cg===game.connectedGeneration&&graph===game.graph,
    equipmentModeForSession:()=> 'boxing',detachPrivateCameraPresentation(){},
  });
  if(!xr)await h.lease.requestActionResources(game.leaseParticipant,Object.freeze(['camera','audio']));
  return Object.assign(h,{session});
}

test('paused webcam publishes decoded frames only for the current paused session',async t=>{
  const h=await pausedHarness(t), {game,videoElement}=h;
  for(const name of ['getBodyTrackingSnapshot','isBodyTrackingCurrent'])game[name]=method(name,h.imports);
  game.graph.cv.getPreparationStatus=()=>({state:'ready',error:null,progress:null});
  let present;
  videoElement.requestVideoFrameCallback=fn=>{present=fn;return 1;};
  videoElement.cancelVideoFrameCallback=()=>{present=null;};
  await game.requestPausedBodyCalibration();
  assert.equal(game.getBodyTrackingSnapshot().feed,null);
  for(const presentedFrames of [14,15]){
    present(0,{presentedFrames});
    const {feed}=game.getBodyTrackingSnapshot();
    assert.equal(feed.source,videoElement);
    assert.equal(feed.frameVersion,presentedFrames);
  }
  game.sessionGeneration++;
  assert.equal(game.getBodyTrackingSnapshot().feed,null);
  await game.cancelPausedBodyCalibration();
  assert.equal(present,null);
});

test('paused webcam requests a NEW native hold on existing resources, remains paused and creates no pump',async t=>{
  const h=await pausedHarness(t),game=h.game,lease=h.lease.snapshot();
  for(let n=0;n<=2000;n+=250)h.input.processPoseSample(frame(n,{tpose:true}));
  const old=h.input.getCalibrationModel().calibrationId;
  game.setWebcamCalibrationCaptureEnabled(false);
  h.clock(2100);await game.requestPausedBodyCalibration();
  assert.equal(game.webcamCalibrationCaptureEnabled,true,'explicit paused entry enables new native measurements');
  assert.equal(h.input.captureBodyMetrics(),null,'old measured capture cannot complete recalibration');
  h.pausedTick(2250,frame(2250,{full:true}));assert.equal(game.getBodyCalibrationSnapshot().status,'pending');
  for(let n=2500;n<4500;n+=250)h.pausedTick(n,frame(n,{tpose:true,full:true}));
  assert.equal(game.getBodyCalibrationSnapshot().status,'pending','original native2000ms hold is mandatory');
  const done=h.pausedTick(4500,frame(4500,{tpose:true,full:true}));
  assert.equal(done.status,'measured');assert.equal(done.fresh,true);assert.equal(done.tracking,true);
  assert.notEqual(done.calibrationId,old);assert.ok(isBodyMetricsProfile(done.measuredProfile));
  assert.equal(h.session.state,'paused_manual');assert.equal(h.session.timelinePositionMs,12340);
  assert.equal(h.callbacks.size,0);assert.equal(h.updates.size,0);assert.deepEqual(h.lease.snapshot(),lease);
  h.clock(5250);assert.equal(game.getBodyCalibrationSnapshot().fresh,false,'unchanged750ms freshness');
  const calls=installExplicitResumePorts(h,false);
  await game.cancelPausedBodyCalibration();assert.equal(game.webcamCalibrationCaptureEnabled,false);
  assert.equal(game.graph.cv.running,true,'Pause still needs live wrist frames');
  assert.equal(h.stopped,0);assert.deepEqual(h.lease.snapshot(),lease,'borrowed lease is never released');
  assert.equal(h.session.state,'paused_manual');assert.deepEqual(calls,[]);
  await game.resume();assert.deepEqual(calls,['resume','audio','loop']);
});

test('fresh pre-play webcam pose follows the requested workout hand and clears at countdown',()=>{
  const start=source.indexOf('function transientCue(');
  const cue=Function(`return ${source.slice(start,source.indexOf('\n}',start)+2)}`)();
  const prompt=(hand,state='calibrating',fresh=true)=>cue(false,true,{state},{},{tracking:{freshCalibrationRequired:fresh}},true,hand);
  assert.equal(prompt(null),'Hold a T-pose with both arms out.');
  for(const hand of ['left','right'])assert.equal(prompt(hand),`Extend your ${hand} arm sideways.`);
  assert.equal(prompt(undefined),'');
  assert.equal(prompt(null,'calibrating',false),'');
  assert.equal(prompt(null,'countdown'),'');
});

test('hosted webcam cooldown never overlays Pause or Resume with legacy Release',()=>{
  const start=source.indexOf('function transientCue(');
  const cue=Function(`return ${source.slice(start,source.indexOf('\n}',start)+2)}`)();
  const input={calibration:{state:'cooldown'}};
  for(const state of ['paused_manual','playing']){
    assert.equal(cue(false,true,{state},{},input,true),'');
    assert.equal(cue(false,true,{state},{},input,false),'Release');
  }
});

test('paused XR uses only current native host poses/hold and applies to SAME presentation/world without any camera call',async t=>{
  const h=await pausedHarness(t,{xr:true}),game=h.game,presentation=game.xrPresentation,host=game.hostedVr;
  for(const key of ['video','cv'])Object.defineProperty(game.graph,key,{get(){assert.fail(`XR touched ${key}`);},configurable:true});
  presentation.replaceBody=presentation.spaceReset=true; // y3oqh: the headset was off or recentred before this measurement.
  await game.requestPausedBodyCalibration();h.buttons('trigger');assert.equal(presentation.playCalibrationId,null);
  h.xr({head:tpose.head,grips:{left:pose(-.2,.9,0),right:pose(.2,.9,0)}});h.pausedTick(0);
  assert.equal(game.getBodyCalibrationSnapshot().status,'pending');
  h.xr(structuredClone(tpose));h.pausedTick(100);h.pausedTick(1099);
  assert.equal(game.getBodyCalibrationSnapshot().status,'pending','native XR1000ms hold remains mandatory');
  const done=h.pausedTick(1100);
  assert.equal(done.status,'measured');assert.equal(done.fresh,true);assert.equal(done.tracking,true);
  assert.ok(isXrBodyMetrics(done.measuredProfile));assert.notEqual(presentation.playCalibrationId,'old-play');
  assert.equal(presentation.replaceBody,false,'Resume keeps the body just measured');assert.equal(presentation.spaceReset,false);
  assert.equal(game.hostedVr,host);assert.equal(game.xrPresentation,presentation);assert.equal(presentation.mode,'boxing');
  assert.equal(game.graph.renderer.rigs.length,1);assert.equal(h.started,0);assert.equal(h.callbacks.size,0);assert.equal(h.updates.size,0);
  assert.equal(h.session.state,'paused_manual');assert.equal(h.session.timelinePositionMs,12340);
  const readHead=h.host.camera.getLocalPosition;
  h.host.camera.getLocalPosition=()=>null;h.pausedTick(1500);
  assert.equal(game.getBodyCalibrationSnapshot().tracking,false);
  h.host.camera.getLocalPosition=readHead;
  h.xr({head:tpose.head,grips:{left:pose(-.2,.9,0),right:pose(.2,.9,0)}});
  const recovered=h.pausedTick(1600);
  assert.equal(recovered.status,done.status);assert.equal(recovered.tracking,true);
  assert.equal(recovered.measuredProfile,done.measuredProfile,'recovery retains only THIS request genuine measured candidate');
  assert.equal(game.graph.renderer.rigs.length,1,'tracking recovery does not replace the committed geometry');assert.equal(game.xrPresentation,presentation);
  await game.cancelPausedBodyCalibration();assert.equal(game.hostedVr,host);
});

for(const change of ['run','host','mode','xr-session','resume','hidden'])test(`paused XR ${change} invalidates old completion without camera or rig mutation`,async t=>{
  const h=await pausedHarness(t,{xr:true}),game=h.game;
  await game.requestPausedBodyCalibration();h.pausedTick(0);
  if(change==='run')game.sessionGeneration++;
  if(change==='host')game.hostedVr={...h.host};
  if(change==='mode')game.sessionInputKind='webcam';
  if(change==='xr-session')h.host.app.xr.session={};
  if(change==='resume')h.session.state='playing';
  if(change==='hidden')h.doc.hidden=true;
  const stale=h.pausedTick(1500);
  assert.equal(stale.status,'cancelled');assert.equal(stale.tracking,false);assert.equal(stale.fresh,false);
  assert.equal(game.graph.renderer.rigs.length,0);assert.equal(h.started,0);
});

test('paused camera delayed start cannot commit or clean up a newer run',async t=>{
  const h=await pausedHarness(t),game=h.game;let finish;
  game.graph.cv.start=()=>new Promise(resolve=>{finish=resolve;});
  const pending=game.requestPausedBodyCalibration();await Promise.resolve();await Promise.resolve();
  assert.equal(typeof finish,'function');game.sessionGeneration++;
  finish();await pending;
  assert.equal(game.getBodyCalibrationSnapshot().tracking,false);
  assert.equal(h.stopped,0,'stale owner does not stop replacement run CV');
  assert.equal(h.pausedTick(3000,frame(3000,{tpose:true})).status,'cancelled');
});

test('paused cancellation is not completion and a retry requires a new complete native hold',async t=>{
  const h=await pausedHarness(t);await h.game.requestPausedBodyCalibration();
  h.pausedTick(0,frame(0,{tpose:true}));h.pausedTick(1000,frame(1000,{tpose:true}));
  await h.game.cancelPausedBodyCalibration();assert.equal(h.game.getBodyCalibrationSnapshot().status,'cancelled');
  assert.equal(h.game.canRequestPausedBodyCalibration(),true);
  await h.game.requestPausedBodyCalibration();h.pausedTick(1250,frame(1250,{tpose:true}));h.pausedTick(2250,frame(2250,{tpose:true}));
  assert.equal(h.game.getBodyCalibrationSnapshot().status,'pending');
});

test('native Resume cannot run transport while an owned paused hold is active',async t=>{
  const h=await pausedHarness(t,{xr:true});await h.game.requestPausedBodyCalibration();
  const resume=method('resume',{});
  await assert.rejects(resume.call(h.game),/Finish or cancel paused calibration/);
  assert.equal(h.session.state,'paused_manual');assert.equal(h.session.timelinePositionMs,12340);
});

function installExplicitResumePorts(h,xr) {
  const game=h.game,graph=game.graph,calls=[];
  // Actual Root Resume/startCv and native input/geometry; transport/render loop
  // ports are controlled so this source regression creates no browser or timers.
  Object.assign(graph.gameplay,{setLeaseSnapshot(){},resume(){calls.push('resume');h.session.state='playing';}});
  Object.assign(game,{getSnapshot:()=>({services:{gameplay:{session:h.session}}}),
    syncAudioForGameplay(){calls.push('audio');},startFrameLoop(){calls.push('loop');},syncContentPlayback(){},publish(){},
    rollbackUncommittedMediaAction(){assert.fail('native Resume unexpectedly rolled back');}});
  game.startCv=method('startCv',h.imports);game.resume=method('resume',h.imports);
  if(xr){
    Object.defineProperty(graph,'content',{configurable:true,value:{getSnapshot:()=>({selectedVariant:{modifierIds:[]}})}});
    graph.renderer.getXrViewerPose=()=>{
      const position=h.host.camera.getLocalPosition(),orientation=h.host.camera.getLocalRotation();
      return position&&orientation?{position,orientation}:null;
    };
    Object.assign(game,{menuOpen:false,equipmentConfigIdentity:{schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:'c'.repeat(64)},
      visualTestEvidenceTimestampMs:-1,visualTestEvidenceFrameSequence:0,
      xrInputPoses:()=>Object.fromEntries(h.host.app.xr.input.inputSources.map(input=>[input.handedness,{position:input.getLocalPosition(),orientation:input.getLocalRotation()}])),
      authoredXrCalibrationForFrame:()=>game.xrPresentation.calibration});
    game.xrGloveFrameOptions=method('xrGloveFrameOptions',{xrGloveScale,xrGloveMetresPerModelUnit});
    game.xrPlayFrame=method('xrPlayFrame',{...h.imports,activeWorkoutHand,authoredFrameSongMs,xrEquipmentFrame,xrRenderEquipmentPoses});
  }
  return calls;
}

for(const xr of [false,true])test(`${xr?'XR':'webcam'} prior genuine CURRENT-run profile survives new paused recalibration Back then explicit Resume with fresh RELAXED poses`,async t=>{
  const h=await pausedHarness(t,{xr}),game=h.game,calls=installExplicitResumePorts(h,xr);
  await game.requestPausedBodyCalibration();if(xr)h.buttons('trigger');
  for(let n=0;n<=2000;n+=250)h.pausedTick(n,xr?undefined:frame(n,{tpose:true,full:true}));
  const committed=game.getBodyCalibrationSnapshot();assert.equal(committed.status,'measured');
  const prior=committed.measuredProfile;
  const oldId=xr?game.xrPresentation.playCalibrationId:h.input.getCalibrationModel().calibrationId;
  await game.cancelPausedBodyCalibration();
  h.clock(2100);await game.requestPausedBodyCalibration();
  if(xr)h.xr({head:tpose.head,grips:{left:pose(-.2,.9,0),right:pose(.2,.9,0)}});
  h.pausedTick(2200,xr?undefined:frame(2200,{full:true}));
  assert.equal(game.getBodyCalibrationSnapshot().status,'pending','new request never accepts prior geometry as a NEW hold');
  await game.cancelPausedBodyCalibration();
  assert.equal(game.getBodyCalibrationSnapshot().status,'cancelled');assert.equal(game.getBodyCalibrationSnapshot().tracking,false);
  assert.equal(game.captureBodyMetrics(xr?'xr':'webcam'),null,'Back cannot persist a replacement measurement');
  assert.equal(h.session.state,'paused_manual');assert.equal(h.session.timelinePositionMs,12340);assert.deepEqual(calls,[],'Back never resumes or starts transport');
  h.clock(3000);await game.resume();assert.deepEqual(calls,['resume','audio','loop']);
  if(xr){
    // Missing CURRENT required controllers cannot resurrect old ready/poses.
    h.xr({head:tpose.head,grips:{}});
    assert.equal(game.xrPlayFrame(game.graph,h.session,3010).input.calibration.readiness,'calibration_required');
    h.xr({head:pose(.3,1.75,.1),grips:{left:pose(.1,.9,-.1),right:pose(.5,.9,-.1)}});
    const current=game.xrPlayFrame(game.graph,h.session,3050);
    assert.notEqual(current.input.calibration.readiness,'calibration_required','Back must reuse prior proportions through CURRENT relaxed native poses, without another T-pose');
    assert.notEqual(game.xrPresentation.playCalibrationId,oldId,'native current-pose restore generates its own fresh commit, never old ID reuse');
    assert.deepEqual(game.xrPresentation.bodyMetricsProfile,prior);assert.equal(h.started,0,'XR Resume never starts camera/CV');
  }else{
    h.input.advanceTime(3010);assert.equal(h.input.captureBodyMetrics(),null,'no cached ready before a CURRENT frame');
    const surface=h.video.describeSurface(h.videoElement);
    h.input.processPoseSample(frame(3050,{full:true}),{sourceAspectRatio:surface.sourceAspectRatio,sourceChangeId:game.lastCameraIdentity});
    const current=h.input.getCalibrationModel();
    assert.equal(current.calibrationMethod,'restored_profile','Back must queue prior proportions for CURRENT relaxed native frames, without another T-pose');
    assert.equal(current.freshCalibrationRequired,false);assert.notEqual(current.calibrationId,oldId);
    assert.deepEqual(h.input.captureBodyMetrics(),prior);
  }
  assert.equal(h.session.timelinePositionMs,12340);assert.equal(h.callbacks.size,0);assert.equal(h.updates.size,0);
});

// New tracking cases reuse the actual facade, native video/input and lease above,
// plus the actual production CV service. Only adapter load/DOM frame delivery are ports.
function deferred(){let resolve,reject;const promise=new Promise((done,fail)=>{resolve=done;reject=fail;});return {promise,resolve,reject};}
async function flushTracking(){for(let n=0;n<30;n++)await Promise.resolve();}
function trackingHarness(t,{gate=null,failFirst=false,failInferenceFirst=false,frameFactory=null}={}){
  const h=harness(t),game=h.game,frames=new Map();let sequence=0,imports=0,loads=0,disposed=0,estimates=0,resets=0;
  const reset=h.input.resetCalibration.bind(h.input);h.input.resetCalibration=(...args)=>{resets++;return reset(...args);};
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{
    const attempt=imports++;let status='idle';
    return {vendorId:'mediapipe',getModelDownloadProgress:()=>gate?.progress??null,get status(){return status;},async load(){loads++;await gate?.promise;if(failFirst&&attempt===0){status='failed';throw new Error('real controlled model failure');}status='ready';},
      async dispose(){disposed++;},async estimateNormalizedPoseFrame(video,facts){estimates++;if(failInferenceFirst&&attempt===0){status='failed';throw new Error('real controlled inference failure');}return frameFactory?.(video,facts)??null;},
      getExecutionTelemetry:()=>({location:'worker',provider:'wasm',fallback:false})};
  }});
  game.graph.cv=cv;Object.assign(game,{lifecycle:'connected',connectedGeneration:1,lifecycleIntentGeneration:0,
    lifecycleIntentActiveGeneration:0,lifecycleIntentTail:Promise.resolve(),getSnapshot:()=>null});
  for(const name of ['assertConnected','isCurrent','enqueueLifecycleIntent','isLifecycleIntentOwner','prepareBodyTracking','isBodyTrackingCurrent','getBodyTrackingSnapshot','cancelBodyTracking'])
    game[name]=method(name,{...h.imports,errorMessage:error=>error.message});
  h.videoElement.requestVideoFrameCallback=callback=>{frames.set(++sequence,callback);return sequence;};
  h.videoElement.cancelVideoFrameCallback=id=>frames.delete(id);
  t.after(async()=>{gate?.resolve();await game.cancelBodyTracking();await cv.dispose();});
  return {...h,methodImports:h.imports,cv,frames,present(version){const [id,callback]=frames.entries().next().value;frames.delete(id);callback(0,{presentedFrames:version});},
    get imports(){return imports;},get loads(){return loads;},get disposed(){return disposed;},get estimates(){return estimates;},get resets(){return resets;}};
}

for (const name of ['NotAllowedError','NotFoundError','NotReadableError','SecurityError']) test(`native tracking preserves camera rejection ${name} across Retry`,async t=>{
  const h=trackingHarness(t);let requests=0;
  h.game.graph.video=createBrowserVideoMediaFacade({document:null,mediaDevices:{async getUserMedia(){requests++;throw new DOMException('camera failure',name);}}});
  await assert.rejects(h.game.prepareBodyTracking(),{name});
  await assert.rejects(h.game.prepareBodyTracking({retry:true}),{name});
  assert.equal(requests,2);
});

for (const cache of ['hit','504','rejected']) test(`native tracking separates model cache ${cache} from worker warmup`,async t=>{
  const gate=deferred(),h=trackingHarness(t,{gate}),requests=[];
  h.game.prepareBodyTracking=method('prepareBodyTracking',{...h.methodImports,__AEROBEAT_PAGE_MEDIAPIPE__:true,
    document:{hidden:false,baseURI:'https://example.test/review/game/'},fetch:async(url,options)=>{
      requests.push({url:url.href,mode:options.mode,cache:options.cache});
      if(cache==='rejected')throw new TypeError('cache miss');
      return {status:cache==='hit'?200:504};
    }});
  const pending=h.game.prepareBodyTracking();await flushTracking();
  assert.deepEqual(requests,[{url:'https://example.test/review/game/assets/mediapipe/pose_landmarker_lite.task',mode:'same-origin',cache:'only-if-cached'}]);
  gate.progress={receivedBytes:2,totalBytes:12};
  assert.equal(h.game.getBodyTrackingSnapshot().downloading,cache!=='hit');
  gate.progress={receivedBytes:2888873,totalBytes:17858077};
  assert.deepEqual(h.game.getBodyTrackingSnapshot().progress,{receivedBytes:2888873,totalBytes:5777746,verified:true},'half of the model, not half of the combined model and WASM');
  gate.progress={receivedBytes:6,totalBytes:12,modelVerified:true};
  assert.equal(h.game.getBodyTrackingSnapshot().state,'loading');
  assert.equal(h.game.getBodyTrackingSnapshot().downloading,false);
  gate.resolve();await pending;
  assert.equal(h.game.getBodyTrackingSnapshot().downloading,false);
});

test('actual native tracking cold reads are inert; loading plays the native feed before model ready without resetting a profile',async t=>{
  const gate=deferred(),h=trackingHarness(t,{gate});
  assert.equal(h.game.getBodyTrackingSnapshot().state,'idle');assert.equal(h.imports,0);assert.equal(h.lease.snapshot().ownerInstanceId,null);
  const pending=h.game.prepareBodyTracking();await flushTracking();
  assert.equal(h.game.getBodyTrackingSnapshot().state,'loading');assert.equal(h.frames.size,1,'live native video observation starts while model loading');
  assert.equal(h.game.getBodyTrackingSnapshot().feed,null,'no invented first frame');h.present(7);
  const first=h.game.getBodyTrackingSnapshot();assert.equal(first.feed.source,h.videoElement);assert.equal(first.feed.frameVersion,7);
  assert.equal(h.game.getBodyTrackingSnapshot().feed.frameVersion,7,'equal real facts stay equal');
  assert.equal(h.resets,0);assert.equal(h.estimates,0);assert.equal(h.callbacks.size,0,'no native calibration loop');
  assert.equal(h.game.bodyCalibration,undefined);gate.resolve();await pending;
  assert.equal(h.game.getBodyTrackingSnapshot().state,'ready');assert.equal(h.resets,0);assert.equal(h.callbacks.size,0);
});

test('only webcam calibration borrows fresh unmirrored landmarks without driving measurement',async t=>{
  let lost=false;
  const h=trackingHarness(t,{frameFactory:(_video,facts)=>{
    const sample=frame(facts.timestampMs,{...facts,tpose:true});
    if(lost)sample.landmarks=[];
    return sample;
  }});
  const points=()=>h.game.getBodyTrackingSnapshot().feed.landmarks;
  await h.game.prepareBodyTracking();h.present(1);
  h.clock((await h.cv.nextPoseFrame()).timestampMs);
  assert.equal(points(),undefined,'preparation feed stays video-only');
  await h.game.requestBodyCalibration({source:'webcam'});h.present(2);
  const measured=await h.cv.nextPoseFrame();h.clock(measured.timestampMs);
  const model=h.input.getCalibrationModel(),estimates=h.estimates;
  assert.deepEqual(points().find(p=>p.name==='left_wrist'),{name:'left_wrist',x:.8,y:.4,confidence:.95});
  assert.deepEqual(points(),measured.landmarks);
  assert.notEqual(points()[0],measured.landmarks[0]);
  assert.equal(h.estimates,estimates);assert.deepEqual(h.input.getCalibrationModel(),model);
  h.clock(measured.timestampMs+model.interpretation.calibrationDefaults.trackingLossPauseMs);
  assert.equal(points(),undefined,'expired even without a new video frame');
  lost=true;h.clock((await h.cv.nextPoseFrame()).timestampMs);
  assert.equal(points(),undefined,'no retained points on tracking loss');
  await h.game.cancelBodyCalibration();
});

test('actual native Next handoff retains one camera/task and removes only the owned feed callback before T-pose',async t=>{
  const h=trackingHarness(t);await h.game.prepareBodyTracking();h.present(3);
  const stale=[...h.frames.values()][0],generation=h.lease.snapshot().generation;
  await h.game.requestBodyCalibration({source:'webcam'});
  assert.equal(h.frames.size,1);assert.equal(h.callbacks.size,1);assert.equal(h.cv.running,true);
  assert.equal(h.loads,1);assert.equal(h.imports,1);assert.ok(h.resets>0,'only actual calibration resets native input');
  assert.ok(h.lease.snapshot().generation>generation);assert.equal(h.lease.snapshot().ownerInstanceId,h.game.instanceId);
  stale(0,{presentedFrames:99});assert.equal(h.frames.size,1);assert.equal(h.game.getBodyTrackingSnapshot().feed,null);
  h.present(4);
  assert.deepEqual(h.game.getBodyTrackingSnapshot().feed,{source:h.videoElement,frameVersion:4,width:640,height:480});
  h.present(5);assert.equal(h.game.getBodyTrackingSnapshot().feed.frameVersion,5);
  const late=[...h.frames.values()][0];
  await h.game.cancelBodyCalibration();late(0,{presentedFrames:100});
  assert.equal(h.frames.size,0);assert.equal(h.game.getBodyTrackingSnapshot().feed,null);
  await h.game.requestBodyCalibration({source:'xr',host:h.host});
  assert.equal(h.frames.size,0);assert.equal(h.game.getBodyTrackingSnapshot().feed,null);
  await h.game.cancelBodyCalibration();
});

for(const fails of [false,true])test(`actual cancel during camera/model preparation prevents late feed/calibration (${fails?'failure':'success'})`,async t=>{
  const gate=deferred(),camera=deferred(),h=trackingHarness(t,{gate,failFirst:fails});
  h.video.releaseLease({releaseStream:true});let attached=0;
  h.video.requestCamera=async()=>camera.promise;h.video.attachCameraStream=()=>{attached++;};
  const pending=h.game.prepareBodyTracking();const rejected=assert.rejects(pending,error=>error.name==='AbortError');
  await flushTracking();await h.game.cancelBodyTracking();await rejected;
  camera.resolve({status:'granted'});gate.resolve();await flushTracking();
  assert.equal(attached,0);assert.equal(h.frames.size,0);assert.equal(h.callbacks.size,0);assert.equal(h.resets,0);
  assert.equal(h.game.getBodyTrackingSnapshot().feed,null);assert.equal(h.cv.getPreparationStatus().state,'idle');
  assert.equal(h.lease.snapshot().ownerInstanceId,null);
});

for(const afterFrame of [false,true])test(`explicit model Retry replaces failed adapter and keeps one camera observer (after frame: ${afterFrame})`,async t=>{
  const gate=afterFrame?deferred():null,h=trackingHarness(t,{gate,failFirst:true});
  const failed=assert.rejects(h.game.prepareBodyTracking(),/real controlled model failure/);
  if(gate){
    await flushTracking();h.present(1);
    assert.equal(h.game.getBodyTrackingSnapshot().feed?.source,h.videoElement,'camera is showing frames before model failure');
    gate.resolve();
  }
  await failed;await flushTracking();
  assert.equal(h.game.getBodyTrackingSnapshot().state,'failed');assert.equal(h.frames.size,1);
  await assert.rejects(h.game.prepareBodyTracking(),/real controlled model failure/);assert.equal(h.imports,1);
  await h.game.prepareBodyTracking({retry:true});assert.equal(h.imports,2);assert.equal(h.loads,2);assert.equal(h.disposed,1);
  assert.equal(h.frames.size,1);assert.equal(h.game.getBodyTrackingSnapshot().state,'ready');assert.equal(h.resets,0);
});

test('actual model ready + permission pending → Next → Back cannot start a queued calibration or second camera',async t=>{
  const camera=deferred(),h=trackingHarness(t);h.video.releaseLease({releaseStream:true});let requests=0;
  h.video.requestCamera=async()=>{requests++;return camera.promise;};
  const preparing=h.game.prepareBodyTracking();preparing.catch(()=>{});await flushTracking();
  assert.equal(h.cv.getPreparationStatus().state,'ready','model really loaded before permission');
  assert.equal(h.game.getBodyTrackingSnapshot().state,'loading','model alone cannot enable host Next');
  assert.equal(h.game.getBodyTrackingSnapshot().framing,null);assert.equal(h.cv.running,false);assert.equal(h.estimates,0);
  assert.equal(h.game.bodyCalibration,undefined);
  const next=h.game.requestBodyCalibration({source:'webcam'});next.catch(()=>{});
  await h.game.cancelBodyTracking();await h.game.cancelBodyCalibration();
  camera.resolve({status:'granted'});await Promise.allSettled([preparing,next]);
  assert.equal(requests,1);assert.equal(h.game.bodyCalibration?.running??false,false);
  assert.equal(h.cv.running,false);assert.equal(h.frames.size,0);assert.equal(h.callbacks.size,0);assert.equal(h.resets,0);
});

test('actual feed fallback uses only decoded quality counts and positive native geometry',async t=>{
  const h=trackingHarness(t);delete h.videoElement.requestVideoFrameCallback;
  let frames=8;h.videoElement.getVideoPlaybackQuality=()=>({totalVideoFrames:frames});await h.game.prepareBodyTracking();
  assert.equal(h.game.getBodyTrackingSnapshot().feed.frameVersion,8);assert.equal(h.game.getBodyTrackingSnapshot().feed.frameVersion,8);
  frames=9;assert.equal(h.game.getBodyTrackingSnapshot().feed.frameVersion,9);
  h.videoElement.videoWidth=0;assert.equal(h.game.getBodyTrackingSnapshot().feed,null);
  h.videoElement.videoWidth=640;h.videoElement.readyState=0;assert.equal(h.game.getBodyTrackingSnapshot().feed,null);
});

for(const granted of[false,true])test(`actual model ready waits for native permission then ${granted?'starts informational inference':'exposes genuine denial'}`,async t=>{
  const camera=deferred(),h=trackingHarness(t),stream=h.video.getRetainedCameraStream();h.video.releaseLease({releaseStream:true});
  h.video.requestCamera=async()=>{const result=await camera.promise;if(granted)h.video.injectCameraStream(stream,{source:createLiveCameraSourceDescriptor({sourceId:'camera',mirrored:true})});return result;};
  const preparing=h.game.prepareBodyTracking();preparing.catch(()=>{});await flushTracking();
  assert.equal(h.cv.getPreparationStatus().state,'ready');
  assert.equal(h.game.getBodyTrackingSnapshot().state,'loading');assert.equal(h.game.getBodyTrackingSnapshot().framing,null);
  assert.equal(h.estimates,0);assert.equal(h.cv.running,false);assert.equal(h.resets,0);
  if(granted){
    camera.resolve({status:'granted'});await preparing;
    assert.equal(h.game.getBodyTrackingSnapshot().state,'ready');assert.equal(h.cv.running,true);
    assert.equal(h.game.getBodyTrackingSnapshot().framing.inFrame,null,'permission/model success alone proves no body facts');
    assert.equal(h.resets,0);assert.equal(h.callbacks.size,0);assert.equal(h.game.bodyCalibration,undefined);
  }else{
    camera.resolve({status:'denied',message:'actual controlled permission denial'});
    await assert.rejects(preparing,/actual controlled permission denial/);
    const failed=h.game.getBodyTrackingSnapshot();assert.equal(failed.state,'failed');assert.match(failed.error,/permission denial/);
    assert.equal(failed.framing,null);assert.equal(h.cv.running,false);assert.equal(h.estimates,0);assert.equal(h.resets,0);
  }
});

test('actual ready native CV frames update only soft upper-body facts and never reset or advance saved calibration',async t=>{
  let missing=false;
  const h=trackingHarness(t,{frameFactory:(_video,facts)=>{
    const sample=frame(facts.timestampMs,{tpose:true,sourceId:facts.sourceId,mirrored:facts.mirrored});
    if(missing)sample.landmarks.find(point=>point.name==='right_wrist').confidence=.1;
    return sample;
  }});
  for(let time=0;time<=2000;time+=250)h.input.processPoseSample(frame(time,{tpose:true}));
  const profile=h.input.captureBodyMetrics(),model=h.input.getCalibrationModel();assert.ok(profile);
  let processed=0;const process=h.input.processPoseSample.bind(h.input);h.input.processPoseSample=(...args)=>{processed++;return process(...args);};
  await h.game.prepareBodyTracking();
  assert.equal(h.cv.running,true);assert.equal(h.game.getBodyTrackingSnapshot().state,'ready');
  assert.deepEqual(h.game.getBodyTrackingSnapshot().framing,{inFrame:null,measuredAt:null},'ready is not pose evidence');
  let measured=await h.cv.nextPoseFrame();h.clock(measured.timestampMs);
  assert.deepEqual(h.game.getBodyTrackingSnapshot().framing,{inFrame:true,measuredAt:measured.timestampMs},'knees are not an upper-body requirement');
  missing=true;measured=await h.cv.nextPoseFrame();h.clock(measured.timestampMs);
  assert.equal(h.game.getBodyTrackingSnapshot().framing.inFrame,false,'real low-confidence wrist changes advice');
  assert.equal(h.game.getBodyTrackingSnapshot().state,'ready','negative soft framing never gates readiness');
  h.clock(measured.timestampMs+model.interpretation.calibrationDefaults.trackingLossPauseMs+1);
  assert.equal(h.game.getBodyTrackingSnapshot().framing.inFrame,null,'stale facts are not a passing check');
  assert.equal(h.game.getBodyTrackingSnapshot().state,'ready','unknown soft framing never gates readiness');
  assert.equal(processed,0);assert.equal(h.resets,0);assert.equal(h.callbacks.size,0);assert.equal(h.game.bodyCalibration,undefined);
  assert.deepEqual(h.input.captureBodyMetrics(),profile);assert.deepEqual(h.input.getCalibrationModel(),model);
  assert.equal(h.loads,1);assert.equal(h.imports,1);assert.equal(h.estimates,2);
  await h.game.cancelBodyTracking();assert.equal(h.cv.running,false);assert.equal(h.frames.size,0);
  assert.deepEqual(h.input.captureBodyMetrics(),profile);
});

test('actual inference failure Retry restarts the same native service/video with a fresh adapter and no calibration',async t=>{
  const h=trackingHarness(t,{failInferenceFirst:true,frameFactory:(_video,facts)=>frame(facts.timestampMs,{sourceId:facts.sourceId,mirrored:facts.mirrored})});
  await h.game.prepareBodyTracking();const callback=[...h.frames.values()][0],video=h.game.bodyTracking.video;
  await assert.rejects(h.cv.nextPoseFrame(),/real controlled inference failure/);
  assert.equal(h.game.getBodyTrackingSnapshot().state,'failed');assert.equal(h.cv.running,false);
  await h.game.prepareBodyTracking({retry:true});
  assert.equal(h.game.getBodyTrackingSnapshot().state,'ready');assert.equal(h.cv.running,true);
  assert.equal(h.game.bodyTracking.video,video);assert.equal([...h.frames.values()][0],callback,'keep the live native feed observer');
  const measured=await h.cv.nextPoseFrame();h.clock(measured.timestampMs);
  assert.equal(h.game.getBodyTrackingSnapshot().framing.inFrame,true);
  assert.equal(h.imports,2);assert.equal(h.loads,2);assert.equal(h.disposed,1);assert.equal(h.estimates,2);
  assert.equal(h.resets,0);assert.equal(h.callbacks.size,0);assert.equal(h.game.bodyCalibration,undefined);
});

test('actual visibility return and generic display frames cannot reset or calibrate the active soft observer',async t=>{
  const h=trackingHarness(t);
  Object.defineProperty(h.game.graph,'audio',{configurable:true,value:{async setDocumentHidden(){}}});
  Object.assign(h.game,{visibilityGeneration:0,observeEnvironmentLoad(){},measureContainer(){},publish(){},
    syncKneeCalibrationRequirement(){assert.fail('Tracking must not run the gameplay/calibration frame');},handleError(error){throw error;}});
  h.game.applyVisibility=method('applyVisibility',h.methodImports);h.game.runDisplayFrame=method('runDisplayFrame',h.methodImports);
  for(let time=0;time<=2000;time+=250)h.input.processPoseSample(frame(time,{tpose:true}));
  const profile=h.input.captureBodyMetrics(),model=h.input.getCalibrationModel();assert.ok(profile);
  await h.game.prepareBodyTracking();h.game.runDisplayFrame();
  h.doc.hidden=true;await h.game.applyVisibility();assert.equal(h.cv.running,false);assert.equal(h.game.getBodyTrackingSnapshot().state,'loading');
  h.doc.hidden=false;await h.game.applyVisibility();await flushTracking();
  assert.equal(h.cv.running,true);assert.equal(h.game.getBodyTrackingSnapshot().state,'ready');h.game.runDisplayFrame();
  assert.equal(h.loads,1);assert.equal(h.imports,1);assert.equal(h.resets,0);assert.equal(h.callbacks.size,0);
  assert.equal(h.game.bodyCalibration,undefined);assert.deepEqual(h.input.captureBodyMetrics(),profile);assert.deepEqual(h.input.getCalibrationModel(),model);
});
