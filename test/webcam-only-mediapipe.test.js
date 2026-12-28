// @ts-check
// Source/module regression, not actual installed browser request proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mediaPipeDefaultModelSizeBytes} from '@aerobeat/web-vendor-mediapipe';
import {createLockedProductionCvService} from '../src/production-cv-service.js';

// Only the DOM video port is controlled; the production service/lifecycle is actual source.
const previousVideo=Object.getOwnPropertyDescriptor(globalThis,'HTMLVideoElement');
class VideoElement {}
Object.defineProperty(globalThis,'HTMLVideoElement',{configurable:true,writable:true,value:VideoElement});
test.after(()=>{if(previousVideo)Object.defineProperty(globalThis,'HTMLVideoElement',previousVideo);else delete globalThis.HTMLVideoElement;});
const source={kind:'live-camera',sourceId:'chosen-webcam',mirrored:true,frameSource:new VideoElement(),getTimestampMs:()=>0,
  isFrameAvailable:()=>false,frameWidth:()=>640,frameHeight:()=>480};
function adapter(calls){return {vendorId:'mediapipe',async load(){calls.push('load');},async dispose(){calls.push('dispose');},
  getExecutionTelemetry:()=>({location:'worker',provider:'wasm',fallback:false}),getModelDownloadProgress:()=>null};}
const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};

test('cold controller/VR service graph inspection, stop and dispose never create/import the webcam adapter',async()=>{
  let imports=0;
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;throw Error('controller path imported MediaPipe');}});
  assert.equal(cv.running,false);assert.equal(cv.getStatus().selectedVendorId,null);
  assert.equal(cv.getLatestPoseFrame(),undefined);assert.equal(cv.getPerformanceSample().running,false);
  assert.equal(cv.getModelDownloadProgress(),null);cv.submitFrame();
  await cv.stop();await cv.dispose();assert.equal(imports,0);
});

test('invalid source cannot trigger webcam import',async()=>{
  let imports=0;const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;}});
  await assert.rejects(cv.start({kind:'xr'}),/source/);assert.equal(imports,0);await cv.dispose();
});

test('explicit webcam start imports/loads once; stop/restart retains the real adapter',async()=>{
  const calls=[];let imports=0;
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;return adapter(calls);}});
  await cv.start(source);assert.equal(cv.running,true);assert.equal(imports,1);assert.deepEqual(calls,['load']);
  await cv.stop();assert.equal(cv.getPreparationStatus().state,'ready');await cv.start(source);assert.equal(imports,1);assert.deepEqual(calls,['load'],'cached ready task is not initialized twice');
  await cv.dispose();assert.deepEqual(calls,['load','dispose']);assert.equal(cv.running,false);
});

for(const operation of ['stop','dispose'])test(`${operation} during dynamic import cannot initialize tracking afterward`,async()=>{
  const entered=deferred(),gate=deferred(),calls=[];
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{entered.resolve();await gate.promise;return adapter(calls);}});
  const pending=cv.start(source);await entered.promise;
  const cleanup=cv[operation]();gate.resolve();await Promise.all([pending,cleanup]);
  assert.equal(cv.running,false);assert.equal(calls.includes('load'),false);
  await cv.dispose();assert.deepEqual(calls,['dispose']);
});

test('stop before queued webcam start prevents even the import',async()=>{
  let imports=0;const cv=createLockedProductionCvService({createPoseAdapter:async()=>{imports++;return adapter([]);}});
  const pending=cv.start(source);await cv.stop();await pending;assert.equal(imports,0);await cv.dispose();
});

test('failed dynamic import is a genuine recoverable webcam error, not a fake running source',async()=>{
  let attempts=0;const calls=[];
  const cv=createLockedProductionCvService({createPoseAdapter:async()=>{if(++attempts===1)throw Error('webcam module unavailable');return adapter(calls);}});
  await assert.rejects(cv.start(source),/webcam module unavailable/);
  assert.equal(cv.getStatus().lifecycleState,'error');assert.equal(cv.running,false);assert.deepEqual(calls,[]);
  await cv.start(source);assert.equal(cv.running,true);assert.equal(attempts,2);await cv.dispose();
});

test('all actual root/menu static paths keep vendor constants/adapters out of the eager graph',async()=>{
  const paths=['index.js','service-graph.js','private-gameplay-cv.js','menu/webcam.js'];
  const texts=await Promise.all(paths.map(path=>readFile(new URL(`../src/${path}`,import.meta.url),'utf8')));
  for(let i=0;i<paths.length;i++){
    assert.doesNotMatch(texts[i],/^import\s[^\n]*["']@aerobeat\/web-vendor-mediapipe["']/m,paths[i]);
    assert.doesNotMatch(texts[i],/^export\s[^\n]*from\s*["']@aerobeat\/web-vendor-mediapipe["']/m,paths[i]);
  }
  const [root,graph,candidate,menu]=texts;
  assert.ok(graph.includes('createLockedProductionCvService({ ...(cvExperiment.enabled ? { cvEdge: cvExperiment.edge } : {}), createPoseAdapter: () => createLockedProductionPoseAdapter()'));
  assert.match(graph,/return import\("@aerobeat\/web-vendor-mediapipe"\)/);
  assert.ok(menu.indexOf('await navigator.mediaDevices.getUserMedia(')<menu.indexOf('await import("@aerobeat/web-vendor-mediapipe")'));
  assert.ok(candidate.indexOf('start(source)')<candidate.indexOf('await import("@aerobeat/web-vendor-mediapipe")'));
  assert.equal(Number(root.match(/const mediaPipeDefaultModelSizeBytes = (\d+);/)[1]),mediaPipeDefaultModelSizeBytes,'progress-only metadata remains pinned without a static vendor dependency');
  // Actual source-specific behavior is exercised by body-calibration-facade.test.js.
  assert.match(root,/if \(source === "webcam"\) \{/);
  assert.match(root,/if \(purpose === "play" && !xrInput\) \{/);
});
