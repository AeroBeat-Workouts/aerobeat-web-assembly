#!/usr/bin/env node
// Actual native-palette and anatomical cross-section diagnosis, not GPU pixels.
import fs from 'node:fs';
// One engine module identity is essential for Quat instanceof overloads in Node.
import * as pc from '../../.ghosts-renderer/node_modules/playcanvas/build/playcanvas/src/index.js';
import {importGhostBodyGlb} from '../../.ghosts-renderer/src/ghost-body-import.js';
import {alignGhostLegFrames} from '../../.ghosts-renderer/src/ghost-actor.js';
import {solveGhostArm,solveGhostLeg} from '../../.ghosts-renderer/src/ghost-pose.js';
import {fixtureBones,skinSurface} from '../src/review/ghosts-fit-fixtures.js';
const [input,output,uploaded]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: foot-fit.mjs INPUT.glb OUTPUT.json [UPLOADED.json]');
const s=importGhostBodyGlb(fs.readFileSync(input));
function section(sign,y){
 const segments=[];
 for(let k=0;k<s.indices.length;k+=3){
  const tri=Array.from(s.indices.slice(k,k+3),i=>Array.from(s.positions.slice(i*3,i*3+3))),cut=[];
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3];
   if((a[1]<y)!==(b[1]<y)){const t=(y-a[1])/(b[1]-a[1]);cut.push([a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2])]);}
  }
  if(cut.length===2&&cut.every(p=>p[0]*sign>0))segments.push(cut);
 }
 let length=0,center=[0,0];
 for(const [a,b]of segments){const l=Math.hypot(a[0]-b[0],a[1]-b[1]);length+=l;for(let k=0;k<2;k++)center[k]+=(a[k]+b[k])*.5*l;}
 center=center.map(x=>x/length);
 const cov=[0,0,0];
 for(const [a,b]of segments){const l=Math.hypot(a[0]-b[0],a[1]-b[1]);for(const p of[a,b]){const x=p[0]-center[0],z=p[1]-center[1];cov[0]+=x*x*l*.5;cov[1]+=x*z*l*.5;cov[2]+=z*z*l*.5;}}
 const t=.5*Math.atan2(2*cov[1],cov[0]-cov[2]);let axis=[Math.cos(t),Math.sin(t)];if(axis[1]>0)axis=axis.map(x=>-x);
 return {y,segments:segments.length,centerXZ:center,majorAxisXZ:axis,yawRadians:Math.atan2(-axis[0],-axis[1])};
}
const transform=(m,p)=>[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]);
const skins={};for(const mode of['flow','boxing']){
 const bones=fixtureBones(pc,mode,{},s,solveGhostArm,solveGhostLeg);
 for(const leg of[4,7])alignGhostLegFrames(bones[leg],bones[leg+1],bones[leg+2]);
 const skin=skinSurface(pc,s,bones);
 if(!Array.from(skin.palette).every(Number.isFinite))throw Error('Nonfinite diagnostic palette');
 skins[mode]={palette:Array.from(skin.palette),bones:bones.map(b=>Array.from(b.getLocalTransform().data))};
}
const sides={};
for(const sign of[-1,1]){
 const leg=sign<0?4:7,ankle=section(sign,.08),knee=section(sign,.72),sole=section(sign,-.16);
 const poses={};
 for(const mode of['flow','boxing']){
  const {palette,bones}=skins[mode],footRoot=transform(bones[leg+2],[0,0,0]);
  const axisAtAnkle=[ankle.centerXZ[0],.08,ankle.centerXZ[1]],expectedAxis=[sign*.2,.08,0];
  const shinMatrix=palette.slice((leg+1)*16,(leg+2)*16);
  const skin=skinSurface(pc,s,fixtureFor(mode));
  let n=0,mean=[0,0,0],zCounterfactual=[0,0,0];
  for(let i=0;i<s.positions.length/3;i++){
   const v=Array.from(s.positions.slice(i*3,i*3+3));if(v[0]*sign<=0||v[1]>=.02||v[1]<-.25)continue;n++;
   for(let r=0;r<3;r++)mean[r]+=skin.positions[i*3+r];
   for(let j=0;j<4;j++){const at=i*4+j,b=s.joints[at]*16,w=s.weights[at];for(let r=0;r<3;r++)zCounterfactual[r]-=palette[b+8+r]*ankle.centerXZ[1]*w;}
  }
  poses[mode]={footRoot,shinRoot:transform(bones[leg+1],[0,0,0]),
    posedMeasuredAnkleSectionAxis:transform(shinMatrix,axisAtAnkle),posedCanonicalAnkleSectionAxis:transform(shinMatrix,expectedAxis),
    footVertices:n,footMean:mean.map(x=>x/n),isolatedRestZCorrectionDelta:zCounterfactual.map(x=>x/n)};
 }
 sides[sign<0?'left':'right']={sign,ankle,knee,sole,poses};
}
function fixtureFor(mode){const b=fixtureBones(pc,mode,{},s,solveGhostArm,solveGhostLeg);for(const leg of[4,7])alignGhostLegFrames(b[leg],b[leg+1],b[leg+2]);return b;}
let uploadedPaletteDifference=null;
if(uploaded){const p=JSON.parse(fs.readFileSync(uploaded)).palette;uploadedPaletteDifference=Math.max(...p.map((v,i)=>Math.abs(v-skins.flow.palette[i])));if(uploadedPaletteDifference>2e-6)throw Error('Native Flow palette differs from actual uploaded evidence');}
fs.writeFileSync(output,JSON.stringify({input,method:'triangle-plane contour line-integral center and principal sole axis; fixed native fixture and alignGhostLegFrames',uploadedPaletteDifference,sides,skins},null,2)+'\n');
console.log(JSON.stringify({output,uploadedPaletteDifference,sides},null,2));
