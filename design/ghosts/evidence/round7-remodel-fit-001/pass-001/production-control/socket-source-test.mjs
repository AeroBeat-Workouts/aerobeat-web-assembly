// Adapted existing equipment-state-source-test: source/actual imported palette only, NOT rendered fit proof.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import cp from 'node:child_process';
import {createHash} from 'node:crypto';
import * as pc from 'playcanvas';
import {importGhostBodyGlb} from '../../../../../../../.ghosts-renderer/src/ghost-body-import.js';
import {standardSkinPalette} from '../../../../../../../.ghosts-renderer/src/ghost-standard-skin.js';
import {equipmentConfigDefaults} from '../../../../../../src/equipment-config-defaults.js';
import {canonicalEquipmentConfigIdentityInput} from '../../../../../../src/equipment-config.js';
import {createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry,isResolvedEquipmentPose} from '@aerobeat/web-contracts';
const source=fs.readFileSync('src/review/ghosts-r5.js','utf8');
const baseline=cp.execFileSync('git',['show','63225997f9f361be2b491ad8a827012f54eebbf9:src/review/ghosts-r5.js'],{encoding:'utf8'});
const extract=s=>s.slice(s.indexOf('function posedJoint('),s.indexOf('async function setVariant('));
const equipmentConfigIdentity={schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:createHash('sha256').update(canonicalEquipmentConfigIdentityInput(equipmentConfigDefaults)).digest('hex')};
let cases=0;
for(const lod of ['low','high'])for(const mode of ['flow','boxing'])for(const variant of ['before','after']){
 const root=variant==='before'?'round7-equipment-taper-001/pass-002':'round7-remodel-fit-001/pass-001';
 const surface=importGhostBodyGlb(new Uint8Array(fs.readFileSync(`design/ghosts/evidence/${root}/actual/${lod}.glb`)));
 const clip=mode==='flow'?'Flow':'Boxing',world=new pc.Mat4().setTranslate(...surface.standardRig.clipRootTranslations[clip]);
 const body={surface,palette:standardSkinPalette(surface.standardRig,surface.inverseBindMatrices,clip).palette,entity:{getWorldTransform:()=>world}};
 function run(code){const calls=[],gameEquipment={stageGameplayEquipment(records){assert.ok(records.every(isResolvedEquipmentPose));calls.push(records);this.equipmentDiagnostics={assetMode:records.length?'glb':'none'};}};
 const api=new Function('pc','body','gameEquipment','mode','variant','equipmentConfigDefaults','equipmentConfigIdentity','createResolvedEquipmentPose','saberCapsuleGeometry','gloveObbGeometry',`let equipmentEnabled=true;${code};return {stageGameEquipment,posedJoint,setEnabled:v=>equipmentEnabled=v};`)(pc,body,gameEquipment,mode,variant,equipmentConfigDefaults,equipmentConfigIdentity,createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry);
 api.stageGameEquipment();return {api,calls};}
 const saved=body.palette.slice(),{api,calls}=run(extract(source)),poses=calls.at(-1);assert.equal(poses.length,2);
 if(variant==='before')assert.deepEqual(poses,run(extract(baseline)).calls.at(-1),'BEFORE old002 exact records');
 for(const [i,hand] of ['left','right'].entries()){
  const pose=poses[i],base=equipmentConfigDefaults[mode].perHand[hand],joint=api.posedJoint(hand==='left'?'LeftHand':'RightHand'),q=new pc.Quat(pose.orientation.x,pose.orientation.y,pose.orientation.z,pose.orientation.w);
  assert.equal(pose.scale,base.scale);assert.ok(Object.values(pose.anchor).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...Object.values(pose.orientation))-1)<1e-6);
  const anchor=new pc.Vec3(pose.anchor.x-1.5,pose.anchor.y,pose.anchor.z);
  if(mode==='flow'){
   const midpoint=q.transformVector(new pc.Vec3(.09*base.scale,0,0)).add(anchor);
   assert.ok(midpoint.distance(joint.transformPoint(new pc.Vec3(hand==='left'?.045:-.045,variant==='before'?-.025:.075,0)))<1e-6);
  }else if(variant==='after'){
   const cuffDirection=q.transformVector(pc.Vec3.FORWARD.clone().mulScalar(-1)); // local +Z
   assert.ok(cuffDirection.dot(joint.transformVector(new pc.Vec3(0,-1,0)).normalize())>.99999);
   const cuff=q.transformVector(new pc.Vec3(0,0,(.26+.05)*base.scale)).add(anchor);
   assert.ok(cuff.distance(joint.transformPoint(new pc.Vec3(0,-.03,0)))<1e-6);
   const actualMirroredThumb=q.transformVector(new pc.Vec3(hand==='left'?1:-1,0,0));
   assert.ok(actualMirroredThumb.dot(joint.transformVector(new pc.Vec3(0,0,-1)).normalize())>.99999);
  }
 }
 api.setEnabled(false);api.stageGameEquipment();assert.equal(calls.at(-1).length,0);api.setEnabled(true);api.stageGameEquipment();assert.deepEqual(calls.at(-1),poses);assert.deepEqual(body.palette,saved);cases++;
}
console.log(JSON.stringify({result:'PASS',cases,evidenceLevel:'source-only; actual imported002/new rig/palette, no graphics',checks:'BEFORE exact old002 records; AFTER true hilt midpoint, proximal cuff endpoint including factory+.05 and rightchild mirror; unchanged scales/palette; on/off'}));
