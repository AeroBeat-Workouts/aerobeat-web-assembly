// Isolated evaluation: production GPU skin, supplied GLBs, explicit design fixtures.
import * as pc from 'playcanvas';
import { GhostBodyRender } from '@ghost-r5/render';
import { importGhostBodyGlb } from '@ghost-r5/import';
import { alignGhostLegFrames } from '@ghost-r5/actor';
import { solveGhostArm, solveGhostLeg } from '@ghost-r5/pose';
import { fixtureBones, fixtureEquipment, cameras } from './ghosts-fit-fixtures.js';
import { AeroPlayCanvasRenderer } from '@ghost-r5/equipment';
import { gameplayAssets } from '@ghost-r5/game-assets';
import { equipmentConfigDefaults } from '../equipment-config-defaults.js';
import { canonicalEquipmentConfigIdentityInput } from '../equipment-config.js';
import { createResolvedEquipmentPose, saberCapsuleGeometry, gloveObbGeometry } from '@aerobeat/web-contracts';
import './ghosts-r5.css';

const $=id=>document.getElementById(id),canvas=$('model');
const beforeAssets=typeof __GHOST_R5_BEFORE_ASSETS__==='undefined'?null:__GHOST_R5_BEFORE_ASSETS__;
const referenceEquipment=typeof __GHOST_R5_REFERENCE_EQUIPMENT__==='undefined'?null:__GHOST_R5_REFERENCE_EQUIPMENT__;
const variantAssets=beforeAssets?{before:beforeAssets,after:__GHOST_R5_ASSETS__}:{before:__GHOST_R5_ASSETS__};
let variant='before',assets=variantAssets.before,surfaces=new Map();
const surfaceVariants=new Map(),equipmentCameras=new Map(),effectTimeMs=10000,standardRig=assets?.low?.rig==='standard-v1';
let gameEquipment,equipmentRoot,equipmentEnabled=false,equipmentConfigIdentity;
const poseCamera=()=>cameras[mode==='rest'?'flow':mode];
let app,camera,root,body,bones=[],equipment=[],equipmentMaterial;
let style='mesh',lod='low',mode='flow',orbiting=true,angle=0,comparison=false,disposed=false,solidMask=false;
let diagnosticHandCamera=null;
const api=window.__ghostR5={ready:false,error:null,whenReady:null,setStyle,setLod,setMode,setView,setSolidMask,setHandCloseup,setVariant,setEquipment,setEquipmentView,pause,front,setComparison,describe,getUploadedStreams};
function assertReady(){if(!api.ready)throw new Error(api.error??'R5 model not ready');}
const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
function fail(error){
  api.ready=false;api.error=error instanceof Error?error.message:String(error);orbiting=false;
  $('controls').disabled=true;$('status').textContent='Model unavailable — no fallback body is displayed.';
  $('error').hidden=false;$('error').textContent=api.error;$('metrics').textContent='No valid model evidence.';
  disposeScene();
}
function disposeScene(){
  body?.destroy();body=null;
  for(const item of equipment){item.instance.mesh=null;item.entity.destroy();item.mesh.destroy();}equipment=[];
  for(const bone of bones)bone.destroy();bones=[];
}
function renderPose(){
  // Loaded imported streams only. No generated/procedural body on missing assets.
  const surface=surfaces.get(lod).surface;
  if(standardRig){
    disposeScene();
    body=new GhostBodyRender(app.graphicsDevice,root,app,surface);
    body.setStyle(style);body.setEffectTime(effectTimeMs);body.setSolidMask(solidMask);
    // Actual exported hierarchical rotation clip, never the old affine fixture.
    body.setBodyPose(mode==='rest'?null:mode==='flow'?'Flow':'Boxing');
    body.update([],1);
    // Optional private review hook: exact production GLBs/staging, never old fixtures.
    stageGameEquipment();
    return;
  }
  const nextBones=fixtureBones(pc,mode,{},surface,solveGhostArm,solveGhostLeg);
  for(const bone of nextBones)root.addChild(bone);
  alignGhostLegFrames(nextBones[4],nextBones[5],nextBones[6]);alignGhostLegFrames(nextBones[7],nextBones[8],nextBones[9]);
  disposeScene();bones=nextBones;
  body=new GhostBodyRender(app.graphicsDevice,root,app,surface);
  body.setStyle(style);body.setEffectTime(effectTimeMs);body.setSolidMask(solidMask);body.update(bones,1);
  equipment=fixtureEquipment(pc,bones,mode).map(item=>{
    const mesh=new pc.Mesh(app.graphicsDevice);mesh.setPositions(item.geometry.positions);mesh.setNormals(item.geometry.normals);mesh.setIndices(item.geometry.indices);mesh.update(pc.PRIMITIVE_TRIANGLES);
    const instance=new pc.MeshInstance(mesh,equipmentMaterial,item.entity);instance.castShadow=false;instance.receiveShadow=false;
    item.entity.addComponent('render',{meshInstances:[instance],castShadows:false,receiveShadows:false});root.addChild(item.entity);
    return {entity:item.entity,mesh,instance};
  });
}
// Same pinned gameplay factory in this existing Application; no second scene/renderer.
function posedJoint(name){
  const i=body.surface.standardRig.names.indexOf(name);
  if(i<0)throw new Error(`Missing joint ${name}`);
  const skin=new pc.Mat4().set(body.palette.subarray(i*16,i*16+16));
  const rest=new pc.Mat4().set(body.surface.inverseBindMatrices.subarray(i*16,i*16+16)).invert();
  return new pc.Mat4().mul2(body.entity.getWorldTransform(),new pc.Mat4().mul2(skin,rest));
}
// Private static cuff variants still instantiate through the actual SDK factory.
// Keep its canonical role pool/root, so child offset and one right mirror remain SDK-owned.
function installReferenceGloveVariants(renderer,variants,getLod){
  if(!variants.length)return;
  const acquire=renderer.acquireEquipmentGlbEntity,cache=new Map();
  renderer.acquireEquipmentGlbEntity=function(poolKey,resourceId){
    if(resourceId!=='boxing-glove/boxing-glove-v1')return acquire.call(this,poolKey,resourceId);
    const hand=poolKey.endsWith(':left_wrist')?'left':poolKey.endsWith(':right_wrist')?'right':null;
    const selected=variants.find(asset=>asset.skinLod===getLod()&&asset.hand===hand);
    if(!selected)throw new Error('Missing matching reference glove cuff');
    // SDK pool destruction (including context loss) also invalidates cached entities.
    if(!this.equipmentPools.has(poolKey))for(const key of cache.keys())if(key.startsWith(poolKey+'|'))cache.delete(key);
    const key=poolKey+'|'+selected.id;
    let entity=cache.get(key);
    const previous=this.equipmentGlbEntities.get(poolKey);
    if(previous!==entity){
      if(previous)previous.enabled=false;
      if(entity)this.equipmentGlbEntities.set(poolKey,entity);else this.equipmentGlbEntities.delete(poolKey);
    }
    if(!entity){
      entity=acquire.call(this,poolKey,selected.id);
      if(!entity)throw new Error('Matching reference glove resource is unavailable');
      cache.set(key,entity);
      entity.referenceGloveVariant={id:selected.id,sha256:selected.sha256,skinLod:selected.skinLod,hand:selected.hand};
    }
    return entity;
  };
}
let equipmentPoses=[];
function stageGameEquipment(){
  if(!gameEquipment)return;
  equipmentPoses=[];
  const referenceSaber=referenceEquipment?.selected.find(asset=>asset.role==='flow-saber');
  const referenceGlove=referenceEquipment?.selected.find(asset=>asset.role==='boxing-glove');
  if(equipmentEnabled&&mode!=='rest')for(const hand of ['left','right']){
    const joint=posedJoint(hand==='left'?'LeftHand':'RightHand');
    const rotation=new pc.Quat().setFromMat4(joint),base=equipmentConfigDefaults[mode].perHand[hand];
    const anchor=joint.getTranslation(),frame=new pc.Quat();
    if(mode==='flow'){
      // Actual GLB hilt is -Z .18..0; factory child Y-90 maps it to +X.
      // Keep its midpoint compensation, but seat it distally inside the grip.
      // Original BEFORE preserves old002; reference props use the current palm
      // and the author's explicit -Z grip distance, independent of body variant.
      frame.setFromEulerAngles(base.rotationEulerDeg.x,base.rotationEulerDeg.y,base.rotationEulerDeg.z);
      // Actual posed opening recommends per-hand XY seats; g remains solely axial (-Z).
      const palm=referenceSaber?(hand==='left'?new pc.Vec3(.042,.073,0):new pc.Vec3(-.040,.0735,0)):new pc.Vec3(hand==='left'?.045:-.045,variant==='before'?-.025:.075,0);
      const grip=joint.transformVector(palm);
      anchor.add(grip);
      const axis=new pc.Quat().mul2(rotation,frame).transformVector(pc.Vec3.RIGHT);
      anchor.sub(axis.mulScalar((referenceSaber?.gripDistanceGLB??.09)*base.scale));
    }else if(referenceGlove){
      // New glove is Hand-origin, +Y distal; the old asset's base Z45 is not authored here.
      frame.setFromEulerAngles(0,hand==='left'?90:-90,0);
    }else if(variant==='before'){
      // Without a reference glove, preserve the exact old002 attachment.
      frame.mul2(new pc.Quat().setFromEulerAngles(0,hand==='left'?90:-90,0),new pc.Quat().setFromEulerAngles(base.rotationEulerDeg.x,base.rotationEulerDeg.y,base.rotationEulerDeg.z));
    }else{
      // Actual cuff is GLB +Z, not fingers. Map it to proximal hand-local -Y.
      // Factory retains +Z .05 and right-child X mirror. Map the mirrored
      // thumb toward local -Z on BOTH hands; never mirror the pose root.
      const sign=hand==='left'?1:-1;
      frame.setFromMat4(new pc.Mat4().set([0,0,-sign,0,sign,0,0,0,0,-1,0,0,0,0,0,1]));
      // Seat cuff end at the unchanged hand boundary (local Y=-.03).
      // Include actual asset cuff Z=.26 AND factory child offset=.05.
      anchor.add(joint.transformVector(new pc.Vec3(0,(.26+.05)*base.scale-.03,0)));
    }
    const q=new pc.Quat().mul2(rotation,frame).normalize();
    // Cancel only the retained factory child translation; right X mirror stays
    // child-local and is applied exactly once by stageGlove.
    if(mode==='boxing'&&referenceGlove)anchor.sub(q.transformVector(new pc.Vec3(0,0,.05*base.scale)));
    equipmentPoses.push(createResolvedEquipmentPose({role:`${hand}_wrist`,mode,anchor:{x:anchor.x+1.5,y:anchor.y,z:anchor.z},scale:base.scale,orientation:{x:q.x,y:q.y,z:q.z,w:q.w},geometryIdentity:mode==='flow'?saberCapsuleGeometry.identity:gloveObbGeometry.identity,configIdentity:equipmentConfigIdentity}));
  }
  gameEquipment.stageGameplayEquipment(equipmentPoses,{},false);
  if(equipmentEnabled&&mode!=='rest'&&gameEquipment.equipmentDiagnostics.assetMode!=='glb')throw new Error('Actual pinned equipment GLBs required; no fallback');
}
async function setVariant(value){
  assertReady();if(!surfaceVariants.has(value))throw new TypeError('Requested actual variant is unavailable');
  variant=value;assets=variantAssets[value];surfaces=surfaceVariants.get(value);renderPose();positionCamera();updateUi();await settle();return describe();
}
async function setEquipment(enabled){
  assertReady();if(enabled&&(!gameEquipment||gameEquipment.gameplayAssetLoader.describe().state!=='ready'))throw new Error('Build with --equipment and load actual pinned game assets');
  equipmentEnabled=Boolean(enabled);stageGameEquipment();await settle();return describe();
}
async function setEquipmentView(hand,view,region='hand'){
  assertReady();if(!equipmentEnabled||!['flow','boxing'].includes(mode)||!['front','side','top','threeQuarter'].includes(view)||!['hand','forearm','context'].includes(region)||(region!=='context'&&!['left','right'].includes(hand)))throw new TypeError('Invalid equipment diagnostic view');
  const key=JSON.stringify([lod,mode,hand,view,region]);
  let framing=equipmentCameras.get(key);
  if(!framing){
    if(variant!=='before')throw new Error('Frame actual002 baseline first to keep matched before/after cameras');
    let target,radius;
    if(region==='context'){
      const bounds=new pc.BoundingBox();bounds.setFromTransformedAabb(body.localBounds,body.entity.getWorldTransform());
      for(const entity of gameEquipment.equipmentGlbEntities.values())if(entity.enabled)for(const render of entity.findComponents('render'))for(const instance of render.meshInstances)bounds.add(instance.aabb);
      target=bounds.center.clone();radius=bounds.halfExtents.length();
    }else{
      await setHandCloseup(hand,'front');target=new pc.Vec3(...diagnosticHandCamera.target);radius=Math.max(diagnosticHandCamera.radius,.20);
      if(region==='forearm'){
        const elbow=posedJoint(hand==='left'?'LeftForeArm':'RightForeArm').getTranslation();
        radius=target.distance(elbow)*.75+.08;target.add(elbow).mulScalar(.5);
      }
    }
    const sign=hand==='right'?-1:1,direction=view==='front'?new pc.Vec3(0,0,-1):view==='side'?new pc.Vec3(sign,0,0):view==='top'?new pc.Vec3(0,1,0):new pc.Vec3(sign,0,-1).normalize();
    framing={position:direction.mulScalar(radius/Math.sin(Math.PI/12)*1.2).add(target).toArray(),target:target.toArray(),up:view==='top'?[0,0,1]:[0,1,0],fov:30,radius};equipmentCameras.set(key,framing);
  }
  orbiting=false;comparison=false;camera.setPosition(...framing.position);camera.lookAt(new pc.Vec3(...framing.target),new pc.Vec3(...framing.up));camera.camera.fov=framing.fov;
  diagnosticHandCamera={hand,view,region,target:[...framing.target],up:[...framing.up],radius:framing.radius,baselineFraming:true,axes:'world-space; B front only; side/top/three-quarter establish plausibility, not hidden contact'};
  updateUi();await settle();return describe();
}
function positionCamera(){
  diagnosticHandCamera=null;
  // Retain the locked front/back radius; give side-view toes perspective clearance.
  const c=poseCamera(),radius=7+Math.sin(angle)**2;camera.setPosition(radius*Math.sin(angle),c.position[1],-radius*Math.cos(angle));camera.lookAt(...c.target);camera.camera.fov=c.fov;
}
function updateUi(){
  for(const group of ['style','lod','mode'])for(const button of document.querySelectorAll(`[data-${group}]`))button.setAttribute('aria-pressed',String(button.dataset[group]===({style,lod,mode})[group]));
  $('pause').setAttribute('aria-pressed',String(!orbiting));$('pause').textContent=orbiting?'Pause orbit':'Resume orbit';
  $('reference').setAttribute('aria-pressed',String(comparison));$('reference').textContent=comparison?'Hide concept comparison':'Show concept comparison';
  $('concept-panel').hidden=!comparison;$('views').classList.toggle('comparing',comparison);
  const referenceMode=mode==='rest'?'flow':mode;
  $('concept').src=`./references/b-contour-${referenceMode}.png`;$('concept').alt=`Original concept B ${referenceMode==='flow'?'Flow':'Boxing'} illustration, separate from the actual rendered body`;
  const m=metrics();$('metrics').textContent=`${lod==='low'?'Low':'High'} / ${style} · ${m.vertices.toLocaleString()} vertices · ${m.triangleCount.toLocaleString()} mesh triangles · ${m.drawnTriangles.toLocaleString()} triangles or ${m.drawnPoints.toLocaleString()} points selected · ${m.maps} maps · ${m.bodyDraws} body draw + ${m.equipmentDraws} equipment draws · ${m.glbBytes.toLocaleString()} GLB bytes`;
  $('status').textContent=`${mode==='rest'?'Neutral rest':mode==='flow'?'Flow':'Boxing'} static design pose · ${standardRig?`${assets[lod].boneCount}-joint standard rig, bone rotations only`:'inferred rig'}, not recordings · ${orbiting?'camera orbiting':'camera paused'}${comparison?' · separate concept comparison':''}`;
}
function metrics(){
  const data=surfaces.get(lod),surface=data?.surface;
  return {vertices:surface?surface.positions.length/3:0,triangleCount:surface?surface.indices.length/3:0,drawnTriangles:surface&&style!=='particles'?surface.indices.length/3:0,drawnPoints:surface&&style==='particles'?surface.points.positions.length/3:0,maps:0,bodyDraws:body?1:0,equipmentDraws:equipment.length+(equipmentRoot?.findComponents('render').filter(c=>c.entity.enabledInHierarchy).reduce((sum,c)=>sum+c.meshInstances.length,0)??0),glbBytes:data?.bytes??0};
}
function describe(){
  return {ready:api.ready,error:api.error,style,lod,mode,orbiting,orbitRadians:angle,comparison,effectTimeMs,solidMask,designFixtureNotRecorded:true,evaluationOnly:true,
    rendererRevision:__GHOST_R5_RENDERER_REVISION__,metrics:metrics(),assets:assets??null,
    rig:standardRig?'standard-v1':'affine16-v1',bodyPoseSource:standardRig?(mode==='rest'?'gltf-rest':'authored-rotation-clip'):'design-affine-fixture',bodyPlacement:body?.entity.getLocalPosition().toArray()??null,
    variants:{available:[...surfaceVariants.keys()],current:variant},
    gameEquipment:{...(referenceEquipment?{referenceEquipment}:{}),enabled:equipmentEnabled,state:gameEquipment?.gameplayAssetLoader.describe().state??'disabled',...gameEquipment?.equipmentDiagnostics,loadedIds:gameEquipment?.gameplayAssetLoader.describe().loadedAssetIds??[],shas:Object.fromEntries((typeof gameplayAssets==='undefined'?[]:gameplayAssets).filter(a=>['flow-saber','boxing-glove'].includes(a.role)).map(a=>[a.id,a.sha256])),factory:'AeroPlayCanvasRenderer.stageGameplayEquipment → stageSaber/stageGlove; actual GLBs/materials/halo/AO',activeGloveModels:[...(gameEquipment?.equipmentGlbEntities.values()??[])].filter(entity=>entity.enabled&&entity.referenceGloveVariant).map(entity=>entity.referenceGloveVariant),poses:equipmentPoses,attachment:'posed palette × inverse bind^-1; authored palm grip frame; inferred contact, not supplied B geometry'},
    diagnosticHandCamera,
    camera:camera?{position:camera.getPosition().toArray(),target:[...(diagnosticHandCamera?.target??poseCamera().target)],fov:camera.camera.fov,lockedFront:diagnosticHandCamera===null&&angle===0}:null,
    renderSettings:{width:canvas.width,height:canvas.height,pixelRatio:1,deviceType:app?.graphicsDevice.deviceType??null,antialias:app?.graphicsDevice.gl?.getContextAttributes()?.antialias??null},
    uploadedStreamInfo:body?{triangleIndexFormat:body.meshes[0].indexBuffer[0].format,indexCount:body.surface.indices.length,vertexCount:body.surface.positions.length/3,pointCount:body.surface.points.positions.length/3,jointType:'unnormalized-uint8x4',weightType:'float32x4',boneCount:assets?.[lod]?.boneCount??16,selectedPrimitive:style==='particles'?'points':'triangles'}:null};
}
// Read the actual PlayCanvas uploads; no substitute geometry or calculated GPU pixels.
function getUploadedStreams(){
  assertReady();
  const read=mesh=>{
    const positions=[],normals=[],joints=[],weights=[],indices=[];
    mesh.getPositions(positions);mesh.getNormals(normals);mesh.getVertexStream(pc.SEMANTIC_ATTR8,joints);mesh.getVertexStream(pc.SEMANTIC_ATTR9,weights);mesh.getIndices(indices);
    return {positions,normals,joints,weights,indices};
  };
  const triangles=read(body.meshes[0]),points=read(body.meshes[1]);
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  // Validate the actual uploads against the imported static shape selected by
  // review mode, independently of the renderer's cached upload arrays.
  const targets=body.surface.morphTargets,target=targets?.find(t=>t.name===(mode==='flow'?'grip':mode==='boxing'?'fist':null));
  const original=surfaces.get(lod).original;
  const baseStreamParity=Object.fromEntries(['positions','normals','indices','joints','weights'].map(key=>[key,same(body.surface[key],original[key])]));
  if(!Object.values(baseStreamParity).every(Boolean))throw new Error('Imported original base streams changed during morph selection');
  const expected={positions:original.positions,normals:original.normals,joints:original.joints,weights:original.weights};
  if(target){
    expected.positions=expected.positions.map((v,i)=>v+target.positions[i]);
    expected.normals=expected.normals.map((v,i)=>v+target.normals[i]);
    for(let i=0;i<expected.normals.length;i+=3){const length=Math.hypot(...expected.normals.subarray(i,i+3));for(let k=0;k<3;k++)expected.normals[i+k]/=length;}
  }
  return {baseStreamParity,...(targets?{handMorph:{targetNames:targets.map(t=>t.name),weights:Array.from(body.morphWeights),weightsMatchMode:same(body.morphWeights,targets.map(t=>t===target?1:0))}}:{}),triangles,points,palette:Array.from(body.palette),modelMatrix:Array.from(body.entity.getWorldTransform().data),jointNames:body.surface.standardRig?.names??null,bindMatrices:Array.from(body.surface.bindMatrices),inverseBindMatrices:Array.from(body.surface.inverseBindMatrices),
    streamParity:Object.fromEntries(['positions','normals','joints','weights'].map(key=>[key,same(triangles[key],expected[key])&&same(points[key],expected[key])&&same(points[key],triangles[key])])),indexParity:same(triangles.indices,body.surface.indices),...describe().uploadedStreamInfo};
}
// Inspection/scoring API only: same production skin, opaque white fragment, no pose change.
async function setSolidMask(value){assertReady();if(typeof value!=='boolean'||(value&&style!=='mesh'))throw new TypeError('Solid mask requires Mesh and a boolean');solidMask=value;body.setSolidMask(value);await settle();return describe();}
async function setStyle(value){assertReady();if(!['mesh','particles','shader'].includes(value))throw new TypeError('R5 style must be mesh, particles or shader');body.setStyle(value);style=value;updateUi();await settle();return describe();}
async function setLod(value){assertReady();if(!['low','high'].includes(value))throw new TypeError('R5 detail must be low or high');if(lod!==value){lod=value;renderPose();}updateUi();await settle();return describe();}
async function setMode(value){assertReady();if(!(standardRig?['rest','flow','boxing']:['flow','boxing']).includes(value))throw new TypeError('Unsupported supplied-body pose');if(mode!==value){mode=value;renderPose();}if(mode==='rest')comparison=false;if(comparison){angle=0;orbiting=false;}positionCamera();updateUi();await settle();return describe();}
async function pause(value=true){assertReady();if(typeof value!=='boolean')throw new TypeError('R5 pause must be boolean');orbiting=!value;if(orbiting&&comparison)comparison=false;updateUi();await settle();return describe();}
async function setView(value){assertReady();const views={front:0,side:Math.PI/2,back:Math.PI,threeQuarter:Math.PI/4};if(!Object.hasOwn(views,value))throw new TypeError('View must be front, side, back or threeQuarter');angle=views[value];orbiting=false;if(value!=='front')comparison=false;positionCamera();updateUi();await settle();return describe();}
// Diagnostic camera only. CPU skin below selects a framing box, never pixels,
// geometry uploads or a second renderer. The real production body stays intact.
async function setHandCloseup(hand,view='front'){
  assertReady();
  if(hand===null){angle=0;orbiting=false;positionCamera();updateUi();await settle();return describe();}
  if(!standardRig||style!=='mesh'||!['flow','boxing'].includes(mode)||!['left','right'].includes(hand)||!['front','side','top'].includes(view))throw new TypeError('Hand closeup requires standard Mesh Flow/Boxing, left/right and front/side/top');
  const joint=body.surface.standardRig.names.indexOf(hand==='left'?'LeftHand':'RightHand');
  if(joint<0)throw new Error('Supplied rig has no requested hand');
  const {joints,weights}=body.surface,p=body.positions,m=body.palette;
  const min=new pc.Vec3(Infinity,Infinity,Infinity),max=new pc.Vec3(-Infinity,-Infinity,-Infinity),point=new pc.Vec3();
  const world=body.entity.getWorldTransform();let count=0;
  for(let i=0;i<p.length/3;i++){
    let handWeight=0;for(let k=0;k<4;k++)if(joints[i*4+k]===joint)handWeight+=weights[i*4+k];
    if(handWeight<.5)continue;
    const x=p[i*3],y=p[i*3+1],z=p[i*3+2];let px=0,py=0,pz=0;
    for(let k=0;k<4;k++){
      const n=i*4+k,b=joints[n]*16,w=weights[n];
      px+=w*(m[b]*x+m[b+4]*y+m[b+8]*z+m[b+12]);
      py+=w*(m[b+1]*x+m[b+5]*y+m[b+9]*z+m[b+13]);
      pz+=w*(m[b+2]*x+m[b+6]*y+m[b+10]*z+m[b+14]);
    }
    world.transformPoint(point.set(px,py,pz),point);min.min(point);max.max(point);count++;
  }
  if(!count)throw new Error('No hand-weighted vertices to frame');
  const target=new pc.Vec3().add2(min,max).mulScalar(.5),radius=new pc.Vec3().sub2(max,min).length()*.5;
  if(!Number.isFinite(radius)||radius<=0)throw new Error('Invalid hand framing bounds');
  // World-space front(-Z), outward side(+/-X), top(+Y). Not inferred B views.
  const direction=view==='front'?new pc.Vec3(0,0,-1):view==='side'?new pc.Vec3(target.x>=0?1:-1,0,0):new pc.Vec3(0,1,0);
  const distance=radius/Math.sin(15*Math.PI/180)*1.2;
  camera.setPosition(new pc.Vec3().copy(direction).mulScalar(distance).add(target));
  camera.lookAt(target,view==='top'?new pc.Vec3(0,0,1):new pc.Vec3(0,1,0));camera.camera.fov=30;
  orbiting=false;comparison=false;
  diagnosticHandCamera={hand,view,target:target.toArray(),radius,vertexCount:count,axes:'world-space; B reference is front only'};
  updateUi();await settle();return describe();
}
async function front(){return setView('front');}
async function setComparison(value){assertReady();if(typeof value!=='boolean')throw new TypeError('R5 comparison must be boolean');comparison=value;if(value){angle=0;orbiting=false;positionCamera();}updateUi();await settle();return describe();}
async function boot(){
  if(standardRig){
    document.title='Ghost R6 — standard-rig model evaluation';
    document.querySelector('header .eyebrow').textContent='AeroBeat · R6 evaluation';
    document.querySelector('header p:last-child').textContent='Clean neutral mesh · standard hierarchical skeleton · authored bone rotations. Not recordings or gameplay.';
    canvas.setAttribute('aria-label','Real GPU-skinned R6 standard-rig body turntable');
  }
  if(!assets?.high||!assets?.low)throw new Error('High and low R5 GLBs were not supplied. Build with --high and --low; this source-only bundle cannot display a body.');
  for(const [variantName,manifest] of Object.entries(variantAssets)){
   const loaded=new Map();
   for(const key of ['low','high']){
    const response=await fetch(manifest[key].url);if(!response.ok)throw new Error(`R5 ${variantName} ${key} GLB unavailable (${response.status})`);
    const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.byteLength!==manifest[key].bytes)throw new Error(`R5 ${key} GLB byte length differs from supplied build`);
    const surface=importGhostBodyGlb(bytes);
    if(key==='low'&&surface.indices.length/3>=6000)throw new Error('R5 low GLB must have fewer than 6000 triangles');
    // Fixture uses this one scalar rig dimension, not the old generated anatomy.
    const original=Object.fromEntries(['positions','normals','indices','joints','weights'].map(name=>[name,surface[name].slice()]));
    loaded.set(key,{surface:{...surface,profile:{headHeight:1}},original,bytes:bytes.byteLength});
   }
   surfaceVariants.set(variantName,loaded);
  }
  surfaces=surfaceVariants.get('before');
  app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:false,antialias:false,preserveDrawingBuffer:true}});
  app.graphicsDevice.maxPixelRatio=1;app.setCanvasResolution(pc.RESOLUTION_FIXED,1024,1024);
  if(referenceEquipment){
    // Lit authored PBR needs illumination; the original unlit review stays unchanged.
    app.scene.ambientLight.set(.28,.28,.28);
    for(const [name,intensity,rotation] of [['key',.85,[45,30,0]],['fill',.35,[25,-140,0]]]){
      const light=new pc.Entity(`R7-reference-${name}`);
      light.addComponent('light',{type:'directional',color:new pc.Color(1,1,1),intensity,castShadows:false});
      light.setLocalEulerAngles(...rotation);app.root.addChild(light);
    }
  }
  camera=new pc.Entity('R5-turntable-camera');camera.addComponent('camera',{projection:pc.PROJECTION_PERSPECTIVE,fov:30,nearClip:.01,farClip:30,clearColor:new pc.Color(0,0,0,1)});app.root.addChild(camera);
  // KHR transmission samples uSceneColorMap; without a grab PlayCanvas binds fallback pink.
  if(referenceEquipment)camera.camera.renderSceneColorMap=true;
  root=new pc.Entity('R5-production-skin');app.root.addChild(root);
  if(__GHOST_R5_EQUIPMENT__){
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonicalEquipmentConfigIdentityInput(equipmentConfigDefaults)));
    equipmentConfigIdentity={schema:'aerobeat/equipment_config_identity',version:1,algorithm:'sha256',value:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')};
    gameEquipment=new AeroPlayCanvasRenderer({gameplayAssetBaseUrl:new URL('./sdk/entry.js',location.href).href});
    if(referenceEquipment){
      const selectedIds=new Set(referenceEquipment.selected.map(asset=>asset.id));
      installReferenceGloveVariants(gameEquipment,referenceEquipment.selected.filter(asset=>asset.role==='boxing-glove'&&asset.skinLod),()=>lod);
      // New saber GLB owns its proportionate glow; the canonical .60-long halo is a duplicate.
      if(selectedIds.has('flow-saber/flow-saber-v1'))gameEquipment.acquireSaberGlow=()=>null;
      const originalAppearance=gameEquipment.applyEquipmentGlbAppearance;
      // Instance-only private preview adapter. Keep the real stageSaber/stageGlove
      // factories (transforms, mirror and AO), not a parallel prop renderer.
      gameEquipment.applyEquipmentGlbAppearance=function(entity,id,color,alpha){
        if(!selectedIds.has(id))return originalAppearance.call(this,entity,id,color,alpha);
        this.applyAssetAppearance(entity,id,color,alpha,false);
        // Only the saber's authored glow is hand-coloured. White shell, dark grip,
        // cyan glass and the entire glove retain authored physical materials.
        if(id==='flow-saber/flow-saber-v1')for(const record of this.assetMaterials.get(entity)??[]){
          if(record.name!=='mat/reference-glow')continue;
          const tint=new pc.Color().fromString(color),material=record.meshInstance.material;
          const diffuse=Math.max(record.diffuse.r,record.diffuse.g,record.diffuse.b),emissive=Math.max(record.emissive.r,record.emissive.g,record.emissive.b);
          material.diffuse.set(tint.r*diffuse,tint.g*diffuse,tint.b*diffuse);
          material.emissive.set(tint.r*emissive,tint.g*emissive,tint.b*emissive);material.update();
        }
      };
    }
    equipmentRoot=new pc.Entity('R7-production-equipment',app);root.addChild(equipmentRoot);
    // Equipment-only review host: reuse this app/camera, not attachHosted's full game world.
    gameEquipment.app=app;gameEquipment.hostedWorldRoot=equipmentRoot;
    const loaded=await gameEquipment.gameplayAssetLoader.preload(app);
    if(loaded.state!=='ready')throw new Error(`Actual game equipment preload failed: ${loaded.errorMessage}`);
  }
  equipmentMaterial=new pc.StandardMaterial();equipmentMaterial.diffuse=new pc.Color(.12,.85,.92);equipmentMaterial.emissive=new pc.Color(.05,.25,.28);equipmentMaterial.useLighting=false;equipmentMaterial.update();
  renderPose();positionCamera();
  app.on('update',dt=>{if(orbiting&&api.ready){angle=(angle+Math.min(dt,.1)*.35)%(Math.PI*2);positionCamera();}});
  app.graphicsDevice.on('devicelost',()=>fail(new Error('Graphics context lost — reload to evaluate the supplied model.')));
  app.start();api.ready=true;$('controls').disabled=false;updateUi();await settle();return describe();
}
for(const group of ['style','lod','mode'])for(const button of document.querySelectorAll(`[data-${group}]`))button.addEventListener('click',()=>({style:setStyle,lod:setLod,mode:setMode})[group](button.dataset[group]).catch(fail));
$('pause').addEventListener('click',()=>pause(orbiting).catch(fail));$('front').addEventListener('click',()=>front().catch(fail));$('reference').addEventListener('click',()=>setComparison(!comparison).catch(fail));
$('concept').addEventListener('error',()=>fail(new Error('Original concept reference is missing.')));
window.addEventListener('pagehide',()=>{if(disposed)return;disposed=true;api.ready=false;orbiting=false;disposeScene();gameEquipment?.destroyInstantiatedPools();gameEquipment?.gameplayAssetLoader.dispose();equipmentRoot?.destroy();equipmentMaterial?.destroy();app?.destroy();});
api.whenReady=boot().catch(error=>{fail(error);return describe();});
