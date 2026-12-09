// @ts-check
// Actual native service boundary; controlled adapter/DOM ports, not browser/inference proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLockedProductionCvService} from '../src/production-cv-service.js';

const priorVideo=Object.getOwnPropertyDescriptor(globalThis,'HTMLVideoElement');
class VideoElement {}
Object.defineProperty(globalThis,'HTMLVideoElement',{configurable:true,writable:true,value:VideoElement});
test.after(()=>{if(priorVideo)Object.defineProperty(globalThis,'HTMLVideoElement',priorVideo);else delete globalThis.HTMLVideoElement;});
const source={kind:'live-camera',sourceId:'real-selection',mirrored:true,frameSource:new VideoElement(),getTimestampMs:()=>1,
  isFrameAvailable:()=>false,frameWidth:()=>640,frameHeight:()=>480};
function deferred(){let resolve,reject;const promise=new Promise((done,fail)=>{resolve=done;reject=fail;});return {promise,resolve,reject};}
function port({gate=null,error=null}={}) {
  const entered=deferred();const calls={load:0,dispose:0,estimate:0};let status='idle',progress=null;
  return {calls,entered, get status(){return status;}, set progress(value){progress=value;},vendorId:'mediapipe',
    async load(){calls.load++;if(status==='failed')throw error;if(status==='ready')return;status='loading';entered.resolve();await gate?.promise;if(error){status='failed';throw error;}status='ready';},
    async dispose(){calls.dispose++;status='disposed';},
    async estimateNormalizedPoseFrame(){calls.estimate++;throw Error('preparation must not estimate frames');},
    getExecutionTelemetry:()=>({location:'worker',provider:'wasm',fallback:false}),getModelDownloadProgress:()=>progress};
}

 test('cold status is read-only and never starts adapter, source or camera',async()=>{
  let imports=0;const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;throw Error('cold import');}});
  assert.deepEqual(cv.getPreparationStatus(),{state:'idle',progress:null,error:null});
  assert.equal(Object.isFrozen(cv.getPreparationStatus()),true);cv.submitFrame();
  await cv.stop();await cv.dispose();assert.equal(imports,0);assert.equal(cv.getPreparationStatus().state,'idle');
});

test('explicit preparation loads actual adapter without frames, shows genuine progress, and is cached across start/stop',async()=>{
  const gate=deferred(),adapter=port({gate});let imports=0;
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;return adapter;}});
  const pending=cv.prepare();assert.equal(cv.prepare(),pending);await adapter.entered.promise;
  assert.equal(cv.getStatus().lifecycleState,'idle');assert.equal(cv.running,false);
  assert.deepEqual(cv.getPreparationStatus(),{state:'loading',progress:null,error:null});
  adapter.progress={receivedBytes:4,totalBytes:12,verified:false};
  const snapshot=cv.getPreparationStatus();assert.deepEqual(snapshot.progress,{receivedBytes:4,totalBytes:12,verified:true});
  assert.ok(Object.isFrozen(snapshot)&&Object.isFrozen(snapshot.progress));
  for(const progress of [{receivedBytes:NaN,totalBytes:12},{receivedBytes:-1,totalBytes:12},{receivedBytes:13,totalBytes:12},{receivedBytes:1,totalBytes:0}]){
    adapter.progress=progress;assert.equal(cv.getPreparationStatus().progress,null);
  }
  adapter.progress={receivedBytes:6,totalBytes:12,verified:false,modelVerified:true};
  assert.equal(cv.getPreparationStatus().progress.modelVerified,true);
  assert.deepEqual(adapter.calls,{load:1,dispose:0,estimate:0});gate.resolve();await pending;
  assert.deepEqual(cv.getPreparationStatus(),{state:'ready',progress:null,error:null});
  assert.equal(cv.getStatus().lifecycleState,'idle');await cv.prepare({retry:true});
  await cv.start(source);assert.equal(cv.running,true);await cv.stop();assert.equal(cv.getPreparationStatus().state,'ready');
  await cv.prepare();await cv.start(source);assert.equal(imports,1);assert.equal(adapter.calls.load,1);assert.equal(adapter.calls.estimate,0);
  await cv.dispose();assert.equal(adapter.calls.dispose,1);assert.equal(cv.getPreparationStatus().state,'idle');
});

for(const prepareFirst of [true,false])test(`prepare and start join one model load (${prepareFirst?'prepare':'start'} first)`,async()=>{
  const gate=deferred(),adapter=port({gate});const cv=createLockedProductionCvService({createPoseAdapter:async()=>adapter});
  const first=prepareFirst?cv.prepare():cv.start(source);await adapter.entered.promise;
  const second=prepareFirst?cv.start(source):cv.prepare();
  assert.equal(cv.running,false);assert.equal(cv.getPreparationStatus().state,'loading');gate.resolve();await Promise.all([first,second]);
  assert.equal(adapter.calls.load,1);assert.equal(cv.getPreparationStatus().state,'ready');assert.equal(cv.running,true);await cv.dispose();
});

test('failed task never pretends to recover; explicit Retry disposes it and creates a fresh adapter',async()=>{
  const bad=port({error:Error('actual model load failure')}),good=port();let imports=0;
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>++imports===1?bad:good});
  await assert.rejects(cv.prepare(),/actual model load failure/);
  assert.deepEqual(cv.getPreparationStatus(),{state:'failed',progress:null,error:'actual model load failure'});
  await assert.rejects(cv.prepare(),/actual model load failure/);assert.equal(bad.calls.load,1);assert.equal(imports,1);
  await assert.rejects(cv.start(source),/actual model load failure/);assert.equal(imports,1);assert.equal(bad.calls.dispose,0);
  const retry=cv.prepare({retry:true});assert.equal(cv.getPreparationStatus().state,'loading');await retry;
  assert.equal(imports,2);assert.equal(bad.calls.dispose,1);assert.equal(good.calls.load,1);
  assert.deepEqual(cv.getPreparationStatus(),{state:'ready',progress:null,error:null});await cv.start(source);
  assert.equal(good.calls.load,1);await cv.dispose();assert.equal(good.calls.dispose,1);
});

test('failed import is genuine failure and explicit Retry can re-import without a second pipeline',async()=>{
  let imports=0;const adapter=port();const cv=createLockedProductionCvService({createPoseAdapter:async()=>{if(++imports===1)throw Error('module import failed');return adapter;}});
  await assert.rejects(cv.prepare(),/module import failed/);await assert.rejects(cv.prepare(),/module import failed/);assert.equal(imports,1);
  await cv.prepare({retry:true});assert.equal(imports,2);await cv.dispose();
});

test('an injected terminal adapter cannot be silently replaced without its factory',async()=>{
  const adapter=port({error:Error('terminal')});const cv=createLockedProductionCvService({poseAdapter:adapter});
  await assert.rejects(cv.prepare(),/terminal/);await assert.rejects(cv.prepare({retry:true}),/requires an adapter factory/);
  assert.equal(adapter.calls.dispose,0);await cv.dispose();assert.equal(cv.getPreparationStatus().state,'idle');
});

for(const fails of [false,true])for(const when of ['import','load'])for(const action of ['stop','dispose','abort'])test(`${action} during ${when} cannot publish late ${fails?'failure':'ready'} or orphan a rejection`,async()=>{
  const gate=deferred(),entered=deferred(),adapter=port({gate:when==='load'?gate:null,error:fails?Error('canceled model failure'):null}),controller=new AbortController();
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{entered.resolve();if(when==='import')await gate.promise;return adapter;}});
  const pending=cv.prepare({signal:controller.signal});const canceled=assert.rejects(pending,error=>error.name==='AbortError');
  await (when==='import'?entered.promise:adapter.entered.promise);
  const cleanup=action==='abort'?(controller.abort(),Promise.resolve()):cv[action]();
  await canceled;assert.equal(cv.getPreparationStatus().state,'idle');assert.equal(cv.running,false);
  gate.resolve();await cleanup;await new Promise(resolve=>setImmediate(resolve));
  assert.equal(cv.getPreparationStatus().state,'idle');assert.equal(cv.getPreparationStatus().progress,null);
  if(when==='import')assert.equal(adapter.calls.load,0);
  await cv.dispose();assert.equal(adapter.calls.dispose,1);
});

test('a coalesced explicit preparation honors its AbortSignal and cannot late-ready',async()=>{
  const gate=deferred(),adapter=port({gate}),controller=new AbortController();
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>adapter});
  const first=cv.prepare();const canceledFirst=assert.rejects(first,error=>error.name==='AbortError');await adapter.entered.promise;
  const second=cv.prepare({signal:controller.signal});const canceledSecond=assert.rejects(second,error=>error.name==='AbortError');
  controller.abort();await Promise.all([canceledFirst,canceledSecond]);assert.equal(cv.getPreparationStatus().state,'idle');
  gate.resolve();await cv.dispose();assert.equal(cv.getPreparationStatus().state,'idle');assert.equal(adapter.calls.load,1);
});

test('cached preparation never bypasses the existing locked execution validation on start',async()=>{
  const adapter=port();let contradiction=false;adapter.getExecutionTelemetry=()=>({location:'worker',provider:contradiction?'webgl':'wasm',fallback:false});
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>adapter});await cv.prepare();contradiction=true;
  await assert.rejects(cv.start(source),/locked CPU-WASM/);assert.equal(cv.running,false);assert.equal(cv.getPreparationStatus().state,'failed');await cv.dispose();
});

test('an already-aborted explicit selection never imports a model',async()=>{
  let imports=0;const controller=new AbortController();controller.abort();
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;return port();}});
  await assert.rejects(cv.prepare({signal:controller.signal}),error=>error.name==='AbortError');assert.equal(imports,0);await cv.dispose();
  await assert.rejects(cv.prepare(),/disposed/);
});

test('new explicit selection after cancellation waits for serialized old work without stale readiness',async()=>{
  const gate=deferred(),adapter=port({gate}),controller=new AbortController();let imports=0;
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;return adapter;}});
  const old=cv.prepare({signal:controller.signal});const canceled=assert.rejects(old,error=>error.name==='AbortError');
  await adapter.entered.promise;controller.abort();await canceled;
  const next=cv.prepare();assert.equal(cv.getPreparationStatus().state,'loading');gate.resolve();await next;
  assert.equal(imports,1);assert.equal(cv.getPreparationStatus().state,'ready');await cv.dispose();
});

test('synchronous host Retry may fire-and-observe the genuine failed state without unhandled promises',async()=>{
  const adapter=port({error:Error('visible failure')});const cv=createLockedProductionCvService({createPoseAdapter:async()=>adapter});
  cv.prepare();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(cv.getPreparationStatus().state,'failed');assert.equal(cv.getPreparationStatus().error,'visible failure');await cv.dispose();
});
