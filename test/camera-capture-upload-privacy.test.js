// @ts-check
// Source-only: execute the production recorder, streaming export body and upload
// queue/PUT methods. Small memory/OPFS handles below are not browser-storage proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createAeroBodyGridService } from '@aerobeat/web-input';
import { createPlayMovementRecorder } from '../src/play-movement-recording.js';
import { MOVEMENT_TABLES, MOVEMENT_STREAM_FORMAT, MOVEMENT_STREAM_VERSION, MOVEMENT_MAX_RECORD_BYTES, MovementStoreError, iterateMovementFile } from '../src/movement-chunk-store.js';
import { parsePlayMovementFile } from '../src/play-movement-replay.js';
import { buildAbJudgementCapture } from '../src/ab-judgement-capture.js';
import { createCaptureSink } from '../src/capture-upload.js';
import { createUnitMovementStore } from './movement-store-unit-fixture.js';

const storeSource=readFileSync(new URL('../src/movement-chunk-store.js',import.meta.url),'utf8');
const serialization=storeSource.slice(storeSource.indexOf('function serialize(value)'),storeSource.indexOf('async function gzip('));
const exportSource=storeSource.slice(storeSource.indexOf('  async function performExport('),storeSource.indexOf('  function dispose()'));
// Run the actual production gzip streaming export with bounded row reads, swapping
// only database/OPFS handles. This deliberately does not reimplement its iterator.
function exportStore(unit){
 let calls=0,disposedFiles=0;
 return {...unit.store,get calls(){return calls;},get disposedFiles(){return disposedFiles;},exportFile(header,options={}){
  calls++;const chunks=[];
  const directory={async getFileHandle(){return{async createWritable(){return{async write(b){chunks.push(b.slice());},async close(){},async abort(){}};},async getFile(){return new Blob(chunks,{type:'application/gzip'});}};},async removeEntry(){disposedFiles++;}};
  const perform=runInNewContext(`${serialization}\n${exportSource}\nperformExport`,{counts:unit.store.getCounts(),encoder:new TextEncoder(),flush:()=>unit.store.flush(),readRows:(...args)=>unit.store.readRows(...args),check:()=>{},fail:error=>error,options:{},maxReadRows:2,directory,crypto,ReadableStream,WritableStream,CompressionStream,MOVEMENT_TABLES,MOVEMENT_STREAM_FORMAT,MOVEMENT_STREAM_VERSION,MOVEMENT_MAX_RECORD_BYTES,MovementStoreError});
  return perform(header,options.mapRow);
 }};
}
const bodyNames=['nose','left_shoulder','right_shoulder','left_elbow','right_elbow','left_wrist','right_wrist','left_hip','right_hip','left_knee','right_knee','left_ankle','right_ankle'];
const faceNames=['left_eye','right_eye','mouth_left','mouth_right'];
function fixture(){
 const input=createAeroBodyGridService(),unit=createUnitMovementStore(),store=exportStore(unit);
 const variant={variantId:'variant',chartId:'chart',mode:'flow',rulesetId:'flow_colliders_v1'};
 const content={packageId:'song',selectedVariant:variant,lineage:{sourceId:'1dcf4',sourceVersionHash:'original-hash'},song:{songName:'Private numeric fixture'}};
 const gameplay={selectedVariant:variant,session:{purpose:'play',state:'completed',sessionId:'run',ranked:false},judgements:[{eventId:'1',result:'hit',tier:'great'}]};
 const body=bodyNames.map((name,i)=>({name,x:.123456789012345+i/100,y:.2+i/100,confidence:.99}));
 const face=faceNames.map((name,i)=>({name,x:.4+i/100,y:.3+i/100,confidence:.98,z:-.123-i/100}));
 const raw={sourceId:'real-camera',timestampMs:10,mirrored:true,landmarks:[...body,...face]};
 const capture=buildAbJudgementCapture({content,gameplay,colliderSettings:{timingWindowMs:180},capturedAtMs:0});
 const recorder=createPlayMovementRecorder({store,metadata:{capture,configuration:{packageId:content.packageId,selectedVariant:variant},equipment:{schema:'aerobeat/equipment_config',version:4},equipmentIdentity:{schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:'a'.repeat(64)},initialCalibrationModel:input.getCalibrationModel()}});
 const frame={timestampMs:10,clock:{contextTimeSeconds:.01,positionSeconds:0,playing:false},renderTimelineMs:0,sessionState:'playing',input:input.getSnapshot(),rawPose:raw,equipmentPoses:null,modelKey:['model'],getCalibrationModel:()=>input.getCalibrationModel(),configurationKey:['config'],getConfiguration:()=>({gameplay:{packageId:content.packageId,selectedVariant:variant},setup:{timingWindowMs:180}})};
 recorder.record(frame);recorder.record({...frame,timestampMs:20,resultState:'completed'});
 input.destroy();return{recorder,store,unit,body,face,raw,capture,gameplay,content};
}
async function decode(file){const events=[];for await(const e of iterateMovementFile(file))events.push(e);return events;}
const rawRow=events=>events.find(e=>e.type==='row'&&e.table==='rawPoses').row;
const forbidden=events=>JSON.stringify(events).match(/left_eye|right_eye|mouth_left|mouth_right/gu);

test('upload-only streaming projection preserves original13 bytes, default17+z, counts and reader roundtrips in either export order',async()=>{
 for(const uploadFirst of[false,true]){
  const f=fixture();
  const exports=uploadFirst?[await f.recorder.exportFile(f.capture,{diagnosticUpload:true}),await f.recorder.exportFile(f.capture)]:[await f.recorder.exportFile(f.capture),await f.recorder.exportFile(f.capture,{diagnosticUpload:true})];
  const normal=exports[uploadFirst?1:0],upload=exports[uploadFirst?0:1],full=await decode(normal.file),projected=await decode(upload.file);
  assert.equal(rawRow(full).landmarks.length,17);assert.deepEqual(rawRow(full).landmarks,[...f.body,...f.face]);
  assert.equal(forbidden(projected),null);assert.equal(rawRow(projected).landmarks.length,13);
  assert.equal(JSON.stringify(rawRow(projected).landmarks),JSON.stringify(f.body),'original13 numeric objects/field order are byte-identical');
  assert.ok(rawRow(projected).landmarks.every(p=>!Object.hasOwn(p,'z')),'no newly introduced relative face depth in upload');
  assert.deepEqual(full.at(-1).counts,projected.at(-1).counts);
  assert.deepEqual(projected.filter(e=>e.type!=='row'||e.table!=='rawPoses'),full.filter(e=>e.type!=='row'||e.table!=='rawPoses'),'headers and all other tables unchanged');
  assert.deepEqual(f.unit.rows.rawPoses[0],f.raw,'stored observations untouched');
  assert.equal(await f.recorder.exportFile(f.capture),normal,'upload never poisons default export cache');assert.equal(f.store.calls,2);
  for(const exported of[normal,upload]){const destination=createUnitMovementStore();const loaded=await parsePlayMovementFile(exported.file,{createStore:()=>destination.store});assert.equal(loaded.movement.tickCount,2);assert.equal((await loaded.readRows('rawPoses',0,1))[0].landmarks.length,exported===normal?17:13);await loaded.dispose();}
  await f.recorder.dispose();
 }
});

test('actual queueWebcamCapture -> CaptureSink -> mock PUT receives projected bytes, explicit ghost export stays full',async()=>{
 const f=fixture(),saved=new Map();let id=0,uploaded,completedResolve;
 const completed=new Promise(resolve=>{completedResolve=resolve;});
 const queue={add:async c=>{saved.set(id++,c);},list:async()=>[...saved].map(([id,c])=>({id,...c})),remove:async id=>{saved.delete(id);},clear:async()=>{saved.clear();}};
 const sink=createCaptureSink({isBusy:()=>false,queue,storage:null,schedule:fn=>queueMicrotask(fn),fetchImpl:async(url,init)=>{
  if(String(url).endsWith('/v1/me'))return Response.json({capture:true});
  if(String(url).endsWith('/v1/captures'))return Response.json({captureId:'private',uploadUrl:'https://unit.invalid/put'});
  if(String(url).endsWith('/put')){uploaded=init.body;return new Response(null,{status:200});}
  if(String(url).endsWith('/complete')){completedResolve();return new Response(null,{status:201});}
  throw Error(`Unexpected request ${url}`);
 }});
 await sink.setAccount({apiBase:'https://unit.invalid',getAccessToken:()=> 'unit-only'});
 const source=readFileSync(new URL('../src/index.js',import.meta.url),'utf8');
 const method=source.slice(source.indexOf('  queueWebcamCapture(graph) {'),source.indexOf('  /** Completed, unseeked'));
 const Owner=runInNewContext(`(class {${method}})`,{buildAbJudgementCapture,appMetadata:{packageVersion:'unit',buildStamp:'unit'},getGameSetupSnapshot:()=>({}),performance:{now:()=>200},Blob});
 const owner=new Owner();Object.assign(owner,{playMovementRecorder:f.recorder,captureSink:sink,activeSessionSetup:{timingWindowMs:180},playMovementStartedAtMs:0});
 owner.queueWebcamCapture({gameplay:{getSnapshot:()=>f.gameplay},content:{getSnapshot:()=>f.content}});
 await completed;
 assert.ok(uploaded instanceof Blob);assert.equal(forbidden(await decode(uploaded)),null);
 assert.equal(JSON.stringify(rawRow(await decode(uploaded)).landmarks),JSON.stringify(f.body));
 assert.equal(f.store.disposedFiles,1,'upload-only temporary export removed after copying');
 const ghost=await f.recorder.exportFile(f.capture);assert.deepEqual(rawRow(await decode(ghost.file)).landmarks,[...f.body,...f.face]);
 await f.recorder.dispose();
});
