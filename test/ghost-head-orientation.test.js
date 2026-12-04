// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import {recordedCameraHeadOrientation,createWebcamGhostSource} from '../src/ghost-playback.js';
import {createPlayMovementRecorder} from '../src/play-movement-recording.js';
import {createUnitMovementStore} from './movement-store-unit-fixture.js';
const p=(name,x,y,z=0,confidence=.95)=>({name,x,y,z,confidence});
const face=(extra={})=>({mirrored:false,landmarks:[p('left_eye',.4,.2),p('right_eye',.6,.2),p('mouth_left',.45,.3),p('mouth_right',.55,.3)],...extra});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test('original neutral face gives neutral unit rotation without changing landmarks',()=>{const raw=face(),before=structuredClone(raw),q=recordedCameraHeadOrientation(raw);near(q.x,0);near(q.y,0);near(q.z,0);near(q.w,1);assert.deepEqual(raw,before);});
test('recorded eye-line roll changes rotation and selfie mirroring reverses it',()=>{const raw=face();raw.landmarks[1].y=.25;const q=recordedCameraHeadOrientation(raw),mirror=recordedCameraHeadOrientation({...raw,mirrored:true});assert.ok(q.z<0);assert.ok(mirror.z>0);near(Math.hypot(...Object.values(q)),1);});
test('recorded relative facial depth drives yaw and pitch rather than song time',()=>{const yaw=face();yaw.landmarks[0].z=-.03;yaw.landmarks[1].z=.03;assert.ok(Math.abs(recordedCameraHeadOrientation(yaw).y)>.01);const pitch=face();pitch.landmarks[0].z=-.05;pitch.landmarks[1].z=-.05;assert.ok(Math.abs(recordedCameraHeadOrientation(pitch).x)>.01);assert.deepEqual(recordedCameraHeadOrientation(pitch),recordedCameraHeadOrientation(pitch));});
test('legacy/no-face/low-confidence/degenerate data supplies no invented orientation',()=>{for(const raw of [null,{landmarks:[p('nose',.5,.2)]},face({landmarks:[p('left_eye',.4,.2,0,.1),p('right_eye',.6,.2)]}),face({landmarks:[p('left_eye',.5,.2),p('right_eye',.5,.2)]})])assert.equal(recordedCameraHeadOrientation(raw),undefined);});
test('eyes without mouth or depth still preserve measured 2D roll',()=>{const raw={mirrored:false,landmarks:[{name:'left_eye',x:.4,y:.2,confidence:.9},{name:'right_eye',x:.6,y:.25,confidence:.9}]};const q=recordedCameraHeadOrientation(raw);assert.ok(q.z<0);near(q.x,0);near(q.y,0);near(Math.hypot(...Object.values(q)),1);});
test('actual recorder face rows drive bounded song-time playback, interpolation and paused repeat',async()=>{
 const unit=createUnitMovementStore(),recorder=createPlayMovementRecorder({store:unit.store});
 const identity={schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:'a'.repeat(64)};
 for(let i=0;i<2;i++){
  const time=1000+i*100,wall=10000+i*100,raw=face();raw.landmarks[1].y+=i*.05;
  const poses=['left_wrist','right_wrist'].map((role,j)=>({role,mode:'flow',geometryIdentity:'aerobeat/saber_capsule_v1',configIdentity:identity,anchor:{x:j?1:-1,y:1,z:-2},scale:1,orientation:{x:0,y:0,z:0,w:1}}));
  assert.equal(recorder.record({timestampMs:wall,clock:{contextTimeSeconds:wall/1000,positionSeconds:time/1000,playing:true},renderTimelineMs:time,sessionState:'playing',input:{sourceIdentity:'camera',anchors:[{anchor:'nose',x:.5,y:.2,valid:true,confidence:.95}]},rawPose:{...raw,sourceId:'camera',timestampMs:wall},equipmentPoses:poses,modelKey:['same'],configurationKey:['same'],getCalibrationModel:()=>({calibrationId:'same'}),getConfiguration:()=>({identity})}),true);
 }
 recorder.finish('completed');await recorder.flush();
 const reads=[],source=createWebcamGhostSource({getCounts:()=>unit.store.getCounts(),readRows:async(table,start,count)=>{reads.push({table,count});return recorder.readRows(table,start,count);}});
 try{const first=await source.sample(1000),middle=await source.sample(1050),last=await source.sample(1100);near(first.head.orientation.z,0);assert.ok(middle.head.orientation.z<0);assert.ok(Math.abs(middle.head.orientation.z)<Math.abs(last.head.orientation.z));near(Math.hypot(...Object.values(middle.head.orientation)),1);assert.deepEqual(await source.sample(1050),middle);assert.deepEqual(await source.sample(1000),first);assert.ok(reads.some(r=>r.table==='rawPoses'));assert.ok(reads.every(r=>r.count<=32));}finally{await recorder.dispose();}
});
