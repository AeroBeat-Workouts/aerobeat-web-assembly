// One-off CPU adaptation of flow-opening.mjs. No render, model edit or fit acceptance.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as pc from 'playcanvas';
import {importGhostBodyGlb} from '../../../../../../.ghosts-renderer/src/ghost-body-import.js';
import {standardSkinPalette} from '../../../../../../.ghosts-renderer/src/ghost-standard-skin.js';
import {AeroPlayCanvasRenderer} from '../../../../../../.ghosts-renderer/src/renderer-facade.js';
import {equipmentConfigDefaults} from '../../../../../src/equipment-config-defaults.js';
import {createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry} from '@aerobeat/web-contracts';
const root=new URL('../../../../../',import.meta.url),at=p=>new URL(p,root),read=p=>fs.readFileSync(at(p));
const base='design/ghosts/evidence/round7-reference-equipment-001/';
const originalBytes=read(base+'boxing/fist-hand-design-envelope.json'),original=JSON.parse(originalBytes);
const originalPoints=original.left_convention_points_before_socket;
assert.equal(originalPoints.length,1315);
const bounds=points=>[Math.min,Math.max].map(op=>[0,1,2].map(k=>op(...points.map(p=>p[k]))));
const tuple=v=>[v.x,v.y,v.z],sha=b=>createHash('sha256').update(b).digest('hex');
const capture=JSON.parse(read(base+'runtime-fit-002/production-equipment/result.json'));
const observed=capture.captures.find(r=>r.key==='boxing-low-right-top-hand').description;
const source=read('src/review/ghosts-r5.js').toString();
const stage=source.slice(source.indexOf('function stageGameEquipment(){'),source.indexOf('async function setVariant('));
const poseFromSource=new Function('pc','equipmentConfigDefaults','posedJoint','createResolvedEquipmentPose','saberCapsuleGeometry','gloveObbGeometry',`let equipmentPoses=[],equipmentEnabled=true,mode='boxing',variant='before',referenceEquipment={selected:[{role:'boxing-glove'}]},gameEquipment={stageGameplayEquipment(){},equipmentDiagnostics:{assetMode:'glb'}},equipmentConfigIdentity={schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:'0'.repeat(64)};${stage};stageGameEquipment();return equipmentPoses;`);
const points=originalPoints.map(p=>p.slice()),cases=[],posedSources=[],bodies=new Map();
for(const lod of ['high','low']){
  const path=`design/ghosts/evidence/round7-remodel-fit-001/pass-001/actual/${lod}.glb`,bytes=read(path),s=importGhostBodyGlb(new Uint8Array(bytes));
  assert.equal(sha(bytes),observed.assets[lod].sha256,'Same frozen body as actual C002');
  const target=s.morphTargets.find(t=>t.name==='fist'),p=s.positions.map((v,i)=>v+target.positions[i]);
  const palette=standardSkinPalette(s.standardRig,s.inverseBindMatrices,'Boxing').palette;
  const placement=s.standardRig.clipRootTranslations.Boxing,world=new pc.Mat4().setTranslate(...placement);
  const joints=new Map();
  for(const hand of ['left','right']){
    const index=s.standardRig.names.indexOf(hand==='left'?'LeftHand':'RightHand');
    joints.set(hand,new pc.Mat4().mul2(world,new pc.Mat4().mul2(new pc.Mat4().set(palette.subarray(index*16,index*16+16)),new pc.Mat4().set(s.inverseBindMatrices.subarray(index*16,index*16+16)).invert())));
  }
  const poses=poseFromSource(pc,equipmentConfigDefaults,name=>joints.get(name==='LeftHand'?'left':'right'),createResolvedEquipmentPose,saberCapsuleGeometry,gloveObbGeometry);
  const xyz=[];
  for(let i=0;i<p.length/3;i++){
    const v=[0,0,0];
    for(let k=0;k<4;k++){const n=i*4+k,b=s.joints[n]*16,w=s.weights[n];for(let d=0;d<3;d++)v[d]+=w*(palette[b+d]*p[i*3]+palette[b+4+d]*p[i*3+1]+palette[b+8+d]*p[i*3+2]+palette[b+12+d]);}
    xyz.push(world.transformPoint(new pc.Vec3(...v)));
  }
  const entry={path:original.sources.find(v=>v.path.endsWith(`/${lod}.glb`)).path,sha256:sha(bytes),pose:'Boxing',morph_weights:{fist:1,grip:0},sides:{}};
  for(const hand of ['left','right']){
    const label=hand==='left'?'Left':'Right',handIndex=s.standardRig.names.indexOf(label+'Hand'),wristIndex=s.standardRig.names.indexOf(label+'Wrist');
    const joint=joints.get(hand),invHand=joint.clone().invert(),pose=poses.find(p=>p.role===hand+'_wrist');
    const renderer=new AeroPlayCanvasRenderer(),parent=new pc.Entity(),model=new pc.Entity();parent.addChild(model);
    renderer.gameplayAssetLoader.describe=()=>({state:'ready'});renderer.equipmentPools.set(`equipment/boxing-glove-v1:${hand}_wrist`,[parent,model]);
    renderer.acquireEquipmentGlbEntity=()=>model;renderer.applyEquipmentGlbAppearance=()=>{};
    renderer.stageGlove(hand+'_wrist',pose,'#ffffff',1);
    const modelWorld=model.getWorldTransform().clone(),invModel=modelWorld.clone().invert(),design=[],handPoints=[],indices=[];
    assert.ok(modelWorld.transformPoint(pc.Vec3.ZERO).distance(joint.getTranslation())<2e-6,'Child +Z .05 canceled at posed Hand');
    assert.equal(model.getLocalScale().x,hand==='right'?-1:1,'Right child mirror ONCE');
    // Candidate uses corrected reference registration; frozen C002 deliberately retains old Z45 below.
    const relative=new pc.Mat4().mul2(invHand,modelWorld);
    assert.ok(relative.transformVector(pc.Vec3.UP).distance(new pc.Vec3(0,.75,0))<2e-6,'Corrected authored +Y maps to posed Hand +Y');
    assert.ok(relative.transformVector(pc.Vec3.RIGHT).distance(new pc.Vec3(0,0,-.75))<2e-6,'Both thumb axes retain exactly one right-child mirror');
    let mixed=0,maxBindToPosed=0;
    for(let i=0;i<xyz.length;i++){
      let sum=0,hw=0;for(let k=0;k<4;k++){const n=i*4+k;if([handIndex,wristIndex].includes(s.joints[n]))sum+=s.weights[n];if(s.joints[n]===handIndex)hw+=s.weights[n];}
      if(sum<=.5)continue;
      const local=invHand.transformPoint(xyz[i]),point=invModel.transformPoint(xyz[i]);
      assert.ok(modelWorld.transformPoint(point).distance(xyz[i])<2e-6,'Factory inverse round trip');
      const bind=new pc.Mat4().set(s.inverseBindMatrices.subarray(handIndex*16,handIndex*16+16)).transformPoint(new pc.Vec3(...p.subarray(i*3,i*3+3)));
      maxBindToPosed=Math.max(maxBindToPosed,bind.distance(local));if(hw<.999999)mixed++;
      handPoints.push(tuple(local));design.push(tuple(point));indices.push(i);
    }
    const start=points.length;points.push(...design);
    entry.sides[label]={count:design.length,bounds:bounds(handPoints),design_bounds:bounds(design)};
    cases.push({lod,hand,pose:'Boxing',morph_weights:{fist:1,grip:0},witness_start:start,witness_count:design.length,vertex_indices:indices,hand_frame_bounds:bounds(handPoints),design_bounds:bounds(design),actual_factory_pose:pose,model_to_world:Array.from(modelWorld.data),hand_to_world:Array.from(joint.data),mixed_hand_or_wrist_vertices:mixed,max_bind_to_posed_hand_displacement:maxBindToPosed});
    if(!bodies.has(lod))bodies.set(lod,{s,xyz,placement});
    bodies.get(lod)[hand]={modelWorld,invModel,indices};parent.destroy();
  }
  posedSources.push(entry);
}
// Same triangle/plane edge intersections as flow-opening.section; axis is GLB Y here.
// Keep the 2630 bind/posed-hand prefix; append only the observed lower cuff band.
function cuffSection(triangles,y){
  const segments=[];
  for(const tri of triangles){const hits=[];
    for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],da=a[1]-y,db=b[1]-y;
      if(da*db<0||Math.abs(da)<1e-12){const t=Math.abs(da)<1e-12?0:da/(da-db),p=[a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])];if(!hits.some(q=>Math.hypot(...p.map((v,k)=>v-q[k]))<1e-9))hits.push(p);}
    }
    if(hits.length===2)segments.push(hits);
  }
  return segments;
}
const cuffSections=[],cuffPlanes=[-.23,-.21,-.19,-.17];
assert.equal(points.length,2630);
for(const lod of ['high','low'])for(const hand of ['left','right']){
  const {s,xyz}=bodies.get(lod),{invModel}=bodies.get(lod)[hand],side=hand==='left'?'Left':'Right';
  const bones=['ForeArm','ForeArmTwist','Wrist','Hand'].map(part=>side+part),jointIds=new Set(bones.map(name=>s.standardRig.names.indexOf(name)));
  assert.ok(!jointIds.has(-1));const vertices=new Map();
  for(let i=0;i<xyz.length;i++){let influence=0;for(let k=0;k<4;k++)if(jointIds.has(s.joints[i*4+k]))influence+=s.weights[i*4+k];if(influence>.5)vertices.set(i,tuple(invModel.transformPoint(xyz[i])));}
  const triangles=[];for(let i=0;i<s.indices.length;i+=3){const ids=Array.from(s.indices.subarray(i,i+3));if(ids.every(i=>vertices.has(i)))triangles.push(ids.map(i=>vertices.get(i)));}
  for(const plane of cuffPlanes){const start=points.length,unique=new Map(),segments=[];
    for(const pair of cuffSection(triangles,plane)){const ids=pair.map(p=>{const key=p.map(v=>Math.round(v/1e-7)).join(',');if(!unique.has(key)){unique.set(key,points.length);points.push(p);}return unique.get(key);});if(ids[0]!==ids[1])segments.push(ids);}
    assert.ok(segments.length>0,`${lod}/${hand} actual cuff section at GLB Y${plane}`);
    const sectionPoints=points.slice(start);cuffSections.push({lod,hand,plane_glb_y:plane,source_bones:bones,selection:'Same-side ForeArm+ForeArmTwist+Wrist+Hand summed influence >.5 at all three triangle vertices; actual four-weight posed skin',witness_start:start,witness_count:sectionPoints.length,design_bounds:bounds(sectionPoints),segments});
  }
}
// Diagnose the observed pixel with the actual frozen body/prop triangles and saved camera.
// Double-sided CPU ray intersections distinguish protruding skin from an accent/window.
function rayHit(o,d,a,b,c){const e1=b.clone().sub(a),e2=c.clone().sub(a),h=new pc.Vec3().cross(d,e2),det=e1.dot(h);if(Math.abs(det)<1e-10)return null;const q=o.clone().sub(a),u=q.dot(h)/det;if(u<0||u>1)return null;const cross=new pc.Vec3().cross(q,e1),v=d.dot(cross)/det;if(v<0||u+v>1)return null;const t=e2.dot(cross)/det;return t>0?{t,barycentric:[1-u-v,u,v]}:null;}
function nearest(o,d,triangles){let best=null;for(const t of triangles){const hit=rayHit(o,d,...t.vertices);if(hit&&(!best||hit.t<best.t))best={...hit,...t,vertices:undefined,point:tuple(o.clone().add(d.clone().mulScalar(hit.t)))};}return best;}
const b=bodies.get('low'),bodyTriangles=[];
for(let i=0;i<b.s.indices.length;i+=3){const ids=Array.from(b.s.indices.subarray(i,i+3));bodyTriangles.push({triangle:i/3,indices:ids,vertices:ids.map(i=>b.xyz[i])});}
const gloveBytes=read(base+'boxing/cleanup-002/glove-game.glb'),gloveJSON=JSON.parse(gloveBytes.toString('utf8',20,20+gloveBytes.readUInt32LE(12))),binaryOffset=28+gloveBytes.readUInt32LE(12);
assert.equal(sha(gloveBytes),observed.gameEquipment.referenceEquipment.selected.find(a=>a.role==='boxing-glove').sha256);
function accessor(i){const a=gloveJSON.accessors[i],v=gloveJSON.bufferViews[a.bufferView],width={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type],size={5121:1,5123:2,5125:4,5126:4}[a.componentType],method={5121:'readUInt8',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'}[a.componentType],offset=binaryOffset+(v.byteOffset??0)+(a.byteOffset??0);return Array.from({length:a.count},(_,n)=>Array.from({length:width},(_,k)=>gloveBytes[method](offset+n*(v.byteStride??width*size)+k*size)));}
const gloveTriangles=[];
function walk(index,parent){const n=gloveJSON.nodes[index],local=n.matrix?new pc.Mat4().set(n.matrix):new pc.Mat4().setTRS(new pc.Vec3(...(n.translation??[0,0,0])),new pc.Quat(...(n.rotation??[0,0,0,1])),new pc.Vec3(...(n.scale??[1,1,1]))),m=new pc.Mat4().mul2(parent,local);if(n.mesh!==undefined)for(const primitive of gloveJSON.meshes[n.mesh].primitives){const p=accessor(primitive.attributes.POSITION).map(p=>m.transformPoint(new pc.Vec3(...p))),ids=accessor(primitive.indices).flat();for(let i=0;i<ids.length;i+=3)gloveTriangles.push({node:n.name,material:gloveJSON.materials[primitive.material]?.name,triangle:i/3,vertices:ids.slice(i,i+3).map(j=>p[j])});}for(const child of n.children??[])walk(child,m);}
// Preserve the observed OLD registration ray diagnosis, not a pretend corrected-camera capture.
const frozenPose=observed.gameEquipment.poses.find(p=>p.role==='right_wrist'),frozenRenderer=new AeroPlayCanvasRenderer(),frozenRoot=new pc.Entity(),frozenModel=new pc.Entity();
frozenRoot.addChild(frozenModel);frozenRenderer.gameplayAssetLoader.describe=()=>({state:'ready'});
frozenRenderer.equipmentPools.set('equipment/boxing-glove-v1:right_wrist',[frozenRoot,frozenModel]);frozenRenderer.acquireEquipmentGlbEntity=()=>frozenModel;frozenRenderer.applyEquipmentGlbAppearance=()=>{};
frozenRenderer.stageGlove('right_wrist',frozenPose,'#ffffff',1);
const frozenModelWorld=frozenModel.getWorldTransform().clone(),frozenInverse=frozenModelWorld.clone().invert();frozenRoot.destroy();
for(const node of gloveJSON.scenes[gloveJSON.scene??0].nodes)walk(node,frozenModelWorld);
const eye=new pc.Vec3(...observed.camera.position),cameraWorld=new pc.Mat4().setLookAt(eye,new pc.Vec3(...observed.camera.target),new pc.Vec3(...observed.diagnosticHandCamera.up)),tan=Math.tan(observed.camera.fov*Math.PI/360);
const pixelChecks=[];
for(const [x,y] of [[300,530],[300,550],[320,550]]){const direction=cameraWorld.transformVector(new pc.Vec3((2*(x+.5)/1024-1)*tan,(1-2*(y+.5)/1024)*tan,-1)).normalize(),bodyHit=nearest(eye,direction,bodyTriangles),gloveHit=nearest(eye,direction,gloveTriangles);if(bodyHit){bodyHit.design_point=tuple(frozenInverse.transformPoint(new pc.Vec3(...bodyHit.point)));bodyHit.weights=bodyHit.indices.map(i=>Array.from({length:4},(_,k)=>({joint:b.s.standardRig.names[b.s.joints[i*4+k]],weight:b.s.weights[i*4+k]})));}pixelChecks.push({pixel:[x,y],body:bodyHit,glove:gloveHit,nearest:bodyHit&&(!gloveHit||bodyHit.t<gloveHit.t)?'body':'glove',body_ahead_by:bodyHit&&gloveHit?gloveHit.t-bodyHit.t:null});}
const report={...original,socket_proposal:'Corrected reference-only source socket: Left Ry(+90), Right Ry(-90), WITHOUT legacy base Z45; authored +Y maps to Hand +Y. Factory uniform scale .75 and right-child X mirror ONCE remain. Root cancels rotated child +Z .05 so GLB origin is posed Hand. Witnesses use the inverse actual corrected final model transform.',frame:'Combined immutable bind witnesses PLUS actual Boxing/fist source-skinned witnesses, inverted through actual private stageGameEquipment + SDK stageGlove into the one left-convention GLB design frame',limits:'CPU source-derived design envelope only; NOT GPU readback, continuous collision or native fit acceptance. Original 1315 bind witnesses retained unchanged as prefix. Actual posed witnesses include all four skin weights, corrected reference-only Y+/-90 WITHOUT legacy base Z45, factory .75/right-child mirror ONCE/+Z.05 cancellation. Factory .05 offset, scale, child mirror and body data remain unchanged; only the reference frame is corrected.',sources:[...original.sources,...posedSources],original_bind_witness_count:originalPoints.length,original_bind_fixture_sha256:sha(originalBytes),posed_witness_count:cases.reduce((n,c)=>n+c.witness_count,0),posed_cases:cases,cuff_witness_count:points.length-2630,cuff_sections:cuffSections,existing_cuff_glb_y:-.230182812,cuff_section_purpose:'Actual posed same-side ForeArm/Wrist/Hand triangle sections in GLB Y planes for local lower-inner-cuff taper/centering. Preserve the preceding bind and posed-hand witnesses. Do not treat the cuff-section minimum Y as a new hand minimum, move the cuff mouth by another .07, or bulk the entire glove from these local samples.',left_convention_points_before_socket:points,left_convention_bounds_before_socket:bounds(points),observed_protrusion:{capture:'runtime-fit-002/production-equipment/current-boxing-low-right-top-hand.png',registration:'FROZEN C002 legacy Ry*Rz45. Rays and design_point here retain the OLD captured registration, NOT the corrected candidate fixture.',method:'Actual frozen CPU-skinned body + actual glove002 triangles, saved actual camera, source ray intersections at native pixel centers; not new rendered evidence',glove_sha256:sha(gloveBytes),pixel_checks:pixelChecks}};
assert.deepEqual(report.left_convention_points_before_socket.slice(0,1315),originalPoints);
assert.equal(report.posed_witness_count,1315);
const output=new URL('./fist-posed-hand-design-envelope.json',import.meta.url);fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output:output.pathname,original_bind:1315,posed:report.posed_witness_count,cuff:report.cuff_witness_count,total:points.length,bounds:report.left_convention_bounds_before_socket,cuff_sections:cuffSections.map(({segments,selection,...section})=>section),pixel_checks:pixelChecks.map(({pixel,nearest,body_ahead_by})=>({pixel,nearest,body_ahead_by}))},null,2));
