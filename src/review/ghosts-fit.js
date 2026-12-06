// ACTUAL production skin/attributes/vertex+fragment shaders. Opaque diagnostic mode,
// not particle coverage. Shape generation is the production anatomical profile API.
import * as pc from 'playcanvas';
import { GhostBodyRender } from '@ghost-fit/render';
import { importGhostBodyGlb } from '@ghost-fit/import';
import { generateGhostBodySurface } from '@ghost-fit/body';
import { alignGhostLegFrames } from '@ghost-fit/actor';
import { solveGhostArm, solveGhostLeg } from '@ghost-fit/pose';
import { fixtureBones, fixtureEquipment, cameras, skinSurface } from './ghosts-fit-fixtures.js';
const canvas=document.querySelector('#fit');
const app=new pc.Application(canvas,{graphicsDeviceOptions:{alpha:false,antialias:false,preserveDrawingBuffer:true}});
app.graphicsDevice.maxPixelRatio=1;app.setCanvasResolution(pc.RESOLUTION_FIXED,1024,1024);
const camera=new pc.Entity('fit-camera');camera.addComponent('camera',{projection:pc.PROJECTION_PERSPECTIVE,fov:30,nearClip:.01,farClip:30,clearColor:new pc.Color(0,0,0,1)});app.root.addChild(camera);
const root=new pc.Entity('actual-production-skin');app.root.addChild(root);
let body=null,bones=[],equipment=[],importedSurface=null;
function setBodyGlb(bytes) {
  // Validate before mutation; imports retain the exact canonical affine binds.
  importedSurface=bytes===null?null:importGhostBodyGlb(bytes);
  return {geometrySource:importedSurface?'imported-glb':'production-anatomical-profile',
    vertices:importedSurface?.positions.length/3||null,triangles:importedSurface?.indices.length/3||null};
}
const solid=new pc.StandardMaterial();solid.diffuse=new pc.Color(0,0,0);solid.emissive=new pc.Color(1,1,1);solid.useLighting=false;solid.update();app.start();
async function render(mode,profile={anatomy:{},pose:{}}) {
  if(!cameras[mode])throw new Error('flow or boxing design fixture required');
  for(const b of bones)b.destroy();for(const e of equipment){e.entity.destroy();e.mesh.destroy();}body?.destroy();
  const surface=importedSurface??generateGhostBodySurface(profile.anatomy??{});
  bones=fixtureBones(pc,mode,profile.pose??{},surface,solveGhostArm,solveGhostLeg);for(const b of bones)root.addChild(b);
  alignGhostLegFrames(bones[4],bones[5],bones[6]);
  alignGhostLegFrames(bones[7],bones[8],bones[9]);
  body=new GhostBodyRender(app.graphicsDevice,root,app,surface);body.setSolidMask(true);
  equipment=fixtureEquipment(pc,bones,mode).map(e=>{const mesh=new pc.Mesh(app.graphicsDevice);mesh.setPositions(e.geometry.positions);mesh.setNormals(e.geometry.normals);mesh.setIndices(e.geometry.indices);mesh.update(pc.PRIMITIVE_TRIANGLES);e.entity.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,solid,e.entity)]});root.addChild(e.entity);return{entity:e.entity,mesh};});
  const c=cameras[mode];camera.setPosition(...c.position);camera.lookAt(...c.target);camera.camera.fov=c.fov;
  body.update(bones,1);app.renderNextFrame=true;await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
  // Inspect the REAL uploaded mesh, not a stand-in or assumption about buffer packing.
  const mesh=body.meshes[0],positions=[],indices=[],joints=[],weights=[];
  mesh.getPositions(positions);mesh.getIndices(indices);mesh.getVertexStream(pc.SEMANTIC_ATTR8,joints);mesh.getVertexStream(pc.SEMANTIC_ATTR9,weights);
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  const cpu=skinSurface(pc,{...surface,positions,joints,weights},bones);
  const labels=surface.anatomy?Array.from(surface.anatomy):positions.filter((_,i)=>i%3===0).map((_,i)=>{let k=0;for(let a=1;a<4;a++)if(weights[i*4+a]>weights[i*4+k])k=a;return joints[i*4+k];});
  return {mode,geometrySource:importedSurface?'imported-glb':'production-anatomical-profile',width:canvas.width,height:canvas.height,dpr:devicePixelRatio,camera:c,triangles:indices.length/3,vertices:positions.length/3,profile,kind:'actual-production-solid-skin-not-particles',designFixtureNotRecorded:true,deviceType:app.graphicsDevice.deviceType,antialias:app.graphicsDevice.gl?.getContextAttributes().antialias??null,palette:Array.from(body.palette),cpuPalette:Array.from(cpu.palette),streamParity:{positions:same(positions,surface.positions),indices:same(indices,surface.indices),joints:same(joints,surface.joints),weights:same(weights,surface.weights)},uploadedMesh:{positions,indices,joints,weights,palette:Array.from(body.palette),diagnosticSkinnedPositions:Array.from(cpu.positions),labels,camera:c,mode,profile,source:'ACTUAL browser production mesh streams+palette; CPU3D contact diagnostics ONLY; all binding IoU from GPU screenshot'}};
}
window.__ghostFit={render,setBodyGlb,ready:false};await render(new URLSearchParams(location.search).get('mode')??'flow');window.__ghostFit.ready=true;
