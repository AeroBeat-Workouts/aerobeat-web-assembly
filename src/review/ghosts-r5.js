// Isolated evaluation: production GPU skin, supplied GLBs, explicit design fixtures.
import * as pc from 'playcanvas';
import { GhostBodyRender } from '@ghost-r5/render';
import { importGhostBodyGlb } from '@ghost-r5/import';
import { alignGhostLegFrames } from '@ghost-r5/actor';
import { solveGhostArm, solveGhostLeg } from '@ghost-r5/pose';
import { fixtureBones, fixtureEquipment, cameras } from './ghosts-fit-fixtures.js';
import './ghosts-r5.css';

const $=id=>document.getElementById(id),canvas=$('model'),assets=__GHOST_R5_ASSETS__;
const surfaces=new Map(),effectTimeMs=10000;
let app,camera,root,body,bones=[],equipment=[],equipmentMaterial;
let style='mesh',lod='low',mode='flow',orbiting=true,angle=0,comparison=false,disposed=false;
const api=window.__ghostR5={ready:false,error:null,whenReady:null,setStyle,setLod,setMode,pause,front,setComparison,describe,getUploadedStreams};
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
  const nextBones=fixtureBones(pc,mode,{},surface,solveGhostArm,solveGhostLeg);
  for(const bone of nextBones)root.addChild(bone);
  alignGhostLegFrames(nextBones[4],nextBones[5],nextBones[6]);alignGhostLegFrames(nextBones[7],nextBones[8],nextBones[9]);
  disposeScene();bones=nextBones;
  body=new GhostBodyRender(app.graphicsDevice,root,app,surface);
  body.setStyle(style);body.setEffectTime(effectTimeMs);body.update(bones,1);
  equipment=fixtureEquipment(pc,bones,mode).map(item=>{
    const mesh=new pc.Mesh(app.graphicsDevice);mesh.setPositions(item.geometry.positions);mesh.setNormals(item.geometry.normals);mesh.setIndices(item.geometry.indices);mesh.update(pc.PRIMITIVE_TRIANGLES);
    const instance=new pc.MeshInstance(mesh,equipmentMaterial,item.entity);instance.castShadow=false;instance.receiveShadow=false;
    item.entity.addComponent('render',{meshInstances:[instance],castShadows:false,receiveShadows:false});root.addChild(item.entity);
    return {entity:item.entity,mesh,instance};
  });
}
function positionCamera(){
  // Retain the locked front/back radius; give side-view toes perspective clearance.
  const c=cameras[mode],radius=7+Math.sin(angle)**2;camera.setPosition(radius*Math.sin(angle),c.position[1],-radius*Math.cos(angle));camera.lookAt(...c.target);camera.camera.fov=c.fov;
}
function updateUi(){
  for(const group of ['style','lod','mode'])for(const button of document.querySelectorAll(`[data-${group}]`))button.setAttribute('aria-pressed',String(button.dataset[group]===({style,lod,mode})[group]));
  $('pause').setAttribute('aria-pressed',String(!orbiting));$('pause').textContent=orbiting?'Pause orbit':'Resume orbit';
  $('reference').setAttribute('aria-pressed',String(comparison));$('reference').textContent=comparison?'Hide concept comparison':'Show concept comparison';
  $('concept-panel').hidden=!comparison;$('views').classList.toggle('comparing',comparison);
  $('concept').src=`./references/b-contour-${mode}.png`;$('concept').alt=`Original concept B ${mode==='flow'?'Flow':'Boxing'} illustration, separate from the actual rendered body`;
  const m=metrics();$('metrics').textContent=`${lod==='low'?'Low':'High'} / ${style} · ${m.vertices.toLocaleString()} vertices · ${m.triangleCount.toLocaleString()} mesh triangles · ${m.drawnTriangles.toLocaleString()} triangles or ${m.drawnPoints.toLocaleString()} points selected · ${m.maps} maps · ${m.bodyDraws} body draw + ${m.equipmentDraws} Boxing equipment draws · ${m.glbBytes.toLocaleString()} GLB bytes`;
  $('status').textContent=`${mode==='flow'?'Flow':'Boxing'} static design pose · inferred rig, not recordings · ${orbiting?'camera orbiting':'camera paused'}${comparison?' · separate concept comparison':''}`;
}
function metrics(){
  const data=surfaces.get(lod),surface=data?.surface;
  return {vertices:surface?surface.positions.length/3:0,triangleCount:surface?surface.indices.length/3:0,drawnTriangles:surface&&style!=='particles'?surface.indices.length/3:0,drawnPoints:surface&&style==='particles'?surface.points.positions.length/3:0,maps:0,bodyDraws:body?1:0,equipmentDraws:equipment.length,glbBytes:data?.bytes??0};
}
function describe(){
  return {ready:api.ready,error:api.error,style,lod,mode,orbiting,orbitRadians:angle,comparison,effectTimeMs,designFixtureNotRecorded:true,evaluationOnly:true,
    rendererRevision:__GHOST_R5_RENDERER_REVISION__,metrics:metrics(),assets:assets??null,
    camera:camera?{position:camera.getPosition().toArray(),target:[...cameras[mode].target],fov:camera.camera.fov,lockedFront:angle===0}:null,
    renderSettings:{width:canvas.width,height:canvas.height,pixelRatio:1,deviceType:app?.graphicsDevice.deviceType??null,antialias:app?.graphicsDevice.gl?.getContextAttributes()?.antialias??null},
    uploadedStreamInfo:body?{triangleIndexFormat:body.meshes[0].indexBuffer[0].format,indexCount:body.surface.indices.length,vertexCount:body.surface.positions.length/3,pointCount:body.surface.points.positions.length/3,jointType:'unnormalized-uint8x4',weightType:'float32x4',boneCount:16,selectedPrimitive:style==='particles'?'points':'triangles'}:null};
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
  return {triangles,points,palette:Array.from(body.palette),bindMatrices:Array.from(body.surface.bindMatrices),inverseBindMatrices:Array.from(body.surface.inverseBindMatrices),
    streamParity:Object.fromEntries(['positions','normals','joints','weights'].map(key=>[key,same(triangles[key],body.surface[key])&&same(points[key],body.surface.points[key])&&same(points[key],triangles[key])])),indexParity:same(triangles.indices,body.surface.indices),...describe().uploadedStreamInfo};
}
async function setStyle(value){assertReady();if(!['mesh','particles','shader'].includes(value))throw new TypeError('R5 style must be mesh, particles or shader');body.setStyle(value);style=value;updateUi();await settle();return describe();}
async function setLod(value){assertReady();if(!['low','high'].includes(value))throw new TypeError('R5 detail must be low or high');if(lod!==value){lod=value;renderPose();}updateUi();await settle();return describe();}
async function setMode(value){assertReady();if(!['flow','boxing'].includes(value))throw new TypeError('R5 pose must be flow or boxing');if(mode!==value){mode=value;renderPose();}if(comparison){angle=0;orbiting=false;positionCamera();}updateUi();await settle();return describe();}
async function pause(value=true){assertReady();if(typeof value!=='boolean')throw new TypeError('R5 pause must be boolean');orbiting=!value;if(orbiting&&comparison)comparison=false;updateUi();await settle();return describe();}
async function front(){assertReady();angle=0;orbiting=false;positionCamera();updateUi();await settle();return describe();}
async function setComparison(value){assertReady();if(typeof value!=='boolean')throw new TypeError('R5 comparison must be boolean');comparison=value;if(value){angle=0;orbiting=false;positionCamera();}updateUi();await settle();return describe();}
async function boot(){
  if(!assets?.high||!assets?.low)throw new Error('High and low R5 GLBs were not supplied. Build with --high and --low; this source-only bundle cannot display a body.');
  for(const key of ['low','high']){
    const response=await fetch(assets[key].url);if(!response.ok)throw new Error(`R5 ${key} GLB unavailable (${response.status})`);
    const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.byteLength!==assets[key].bytes)throw new Error(`R5 ${key} GLB byte length differs from supplied build`);
    const surface=importGhostBodyGlb(bytes);
    if(key==='low'&&surface.indices.length/3>=6000)throw new Error('R5 low GLB must have fewer than 6000 triangles');
    // Fixture uses this one scalar rig dimension, not the old generated anatomy.
    surfaces.set(key,{surface:{...surface,profile:{headHeight:1}},bytes:bytes.byteLength});
  }
  app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:false,antialias:false,preserveDrawingBuffer:true}});
  app.graphicsDevice.maxPixelRatio=1;app.setCanvasResolution(pc.RESOLUTION_FIXED,1024,1024);
  camera=new pc.Entity('R5-turntable-camera');camera.addComponent('camera',{projection:pc.PROJECTION_PERSPECTIVE,fov:30,nearClip:.01,farClip:30,clearColor:new pc.Color(0,0,0,1)});app.root.addChild(camera);
  root=new pc.Entity('R5-production-skin');app.root.addChild(root);
  equipmentMaterial=new pc.StandardMaterial();equipmentMaterial.diffuse=new pc.Color(.12,.85,.92);equipmentMaterial.emissive=new pc.Color(.05,.25,.28);equipmentMaterial.useLighting=false;equipmentMaterial.update();
  renderPose();positionCamera();
  app.on('update',dt=>{if(orbiting&&api.ready){angle=(angle+Math.min(dt,.1)*.35)%(Math.PI*2);positionCamera();}});
  app.graphicsDevice.on('devicelost',()=>fail(new Error('Graphics context lost — reload to evaluate the supplied model.')));
  app.start();api.ready=true;$('controls').disabled=false;updateUi();await settle();return describe();
}
for(const group of ['style','lod','mode'])for(const button of document.querySelectorAll(`[data-${group}]`))button.addEventListener('click',()=>({style:setStyle,lod:setLod,mode:setMode})[group](button.dataset[group]).catch(fail));
$('pause').addEventListener('click',()=>pause(orbiting).catch(fail));$('front').addEventListener('click',()=>front().catch(fail));$('reference').addEventListener('click',()=>setComparison(!comparison).catch(fail));
$('concept').addEventListener('error',()=>fail(new Error('Original concept reference is missing.')));
window.addEventListener('pagehide',()=>{if(disposed)return;disposed=true;api.ready=false;orbiting=false;disposeScene();equipmentMaterial?.destroy();app?.destroy();});
api.whenReady=boot().catch(error=>{fail(error);return describe();});
