// Source/metadata regression only: runs the actual review attachment/state functions.
// No browser, graphics device, rendering, screenshot or acceptance claim.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as pc from 'playcanvas';
import {importGhostBodyGlb} from '../../../../../../.ghosts-renderer/src/ghost-body-import.js';
import {standardSkinPalette} from '../../../../../../.ghosts-renderer/src/ghost-standard-skin.js';
import {equipmentConfigDefaults} from '../../../../../src/equipment-config-defaults.js';
import {canonicalEquipmentConfigIdentityInput} from '../../../../../src/equipment-config.js';
import {createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry,isResolvedEquipmentPose} from '@aerobeat/web-contracts';
const source=await readFile('src/review/ghosts-r5.js','utf8');
const code=source.slice(source.indexOf('function posedJoint('),source.indexOf('async function setVariant('));
const equipmentConfigIdentity={schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:createHash('sha256').update(canonicalEquipmentConfigIdentityInput(equipmentConfigDefaults)).digest('hex')};
let cases=0;
for(const lod of ['low','high'])for(const mode of ['flow','boxing']){
 const surface=importGhostBodyGlb(new Uint8Array(await readFile(`design/ghosts/evidence/round7-hands-loop-001/pass-011/actual/${lod}.glb`)));
 const clip=mode==='flow'?'Flow':'Boxing';
 const world=new pc.Mat4().setTranslate(...surface.standardRig.clipRootTranslations[clip]);
 const body={surface,palette:standardSkinPalette(surface.standardRig,surface.inverseBindMatrices,clip).palette,entity:{getWorldTransform:()=>world}};
 const calls=[];
 const gameEquipment={stageGameplayEquipment(records){assert.ok(records.every(isResolvedEquipmentPose));calls.push(records);this.equipmentDiagnostics={assetMode:records.length?'glb':'none'};}};
 const run=new Function('pc','body','gameEquipment','mode','equipmentConfigDefaults','equipmentConfigIdentity','createResolvedEquipmentPose','saberCapsuleGeometry','gloveObbGeometry',`let equipmentEnabled=true;${code};return {stageGameEquipment,setEnabled:v=>equipmentEnabled=v};`)(pc,body,gameEquipment,mode,equipmentConfigDefaults,equipmentConfigIdentity,createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry);
 const before=body.palette.slice();
 run.stageGameEquipment();assert.equal(calls.at(-1).length,2);
 for(const pose of calls.at(-1)){
  assert.equal(pose.mode,mode);assert.equal(pose.scale,equipmentConfigDefaults[mode].perHand[pose.role.startsWith('left')?'left':'right'].scale);
  assert.ok(Object.values(pose.anchor).every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(...Object.values(pose.orientation))-1)<1e-6);
  if(mode==='flow')assert.ok(new pc.Quat(pose.orientation.x,pose.orientation.y,pose.orientation.z,pose.orientation.w).transformVector(pc.Vec3.RIGHT).y>.9,'Both unchanged 011 grip axes point upward');
 }
 run.setEnabled(false);run.stageGameEquipment();assert.equal(calls.at(-1).length,0,'Off clears both equipment roles');
 run.setEnabled(true);run.stageGameEquipment();assert.equal(calls.at(-1).length,2,'On restores both roles without pose mutation');
 assert.deepEqual(body.palette,before);cases++;
}
console.log(JSON.stringify({result:'PASS',cases,evidenceLevel:'source-only; actual011 rig/palette and actual review functions; no renderer/browser',checks:'two valid exact-contract equipment records per state; game scales; finite normalized attachments; upward Flow axes; off/on clears/restores both roles; palette unchanged'}));
