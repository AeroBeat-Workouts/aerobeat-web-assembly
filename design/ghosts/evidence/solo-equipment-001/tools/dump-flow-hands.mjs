// Dump the actual posed Flow grip hands (grip morph=1, Flow palette, inverse posed Hand)
// into the saber GLB asset frame, as OBJ, for live fitting in Blender.
// Same method as round7 runtime-fit-001/control/flow-opening.mjs. asset=(Hand-(seatX,seatY,2g))/2.
import fs from 'node:fs';
import * as pc from 'playcanvas';
import {importGhostBodyGlb} from '../../../../../../.ghosts-renderer/src/ghost-body-import.js';
import {standardSkinPalette} from '../../../../../../.ghosts-renderer/src/ghost-standard-skin.js';
const g=.055404309430586905, seats={left:[.042,.073],right:[-.040,.0735]};
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
for(const lod of ['low','high']){
 const s=importGhostBodyGlb(new Uint8Array(fs.readFileSync(`dist-ghosts-r7-reference-saber-001/assets/${lod}.glb`)));
 const target=s.morphTargets.find(t=>t.name==='grip'),p=s.positions.map((v,i)=>v+target.positions[i]);
 const palette=standardSkinPalette(s.standardRig,s.inverseBindMatrices,'Flow').palette;
 for(const hand of ['left','right']){
  const ji=s.standardRig.names.indexOf(hand==='left'?'LeftHand':'RightHand');
  const joint=new pc.Mat4().mul2(new pc.Mat4().set(palette.subarray(ji*16,ji*16+16)),new pc.Mat4().set(s.inverseBindMatrices.subarray(ji*16,ji*16+16)).invert()),inv=joint.clone().invert();
  const verts=new Map();
  for(let i=0;i<p.length/3;i++){let hw=0;for(let k=0;k<4;k++)if(s.joints[i*4+k]===ji)hw+=s.weights[i*4+k];if(hw<=.5)continue;
   const xyz=[0,0,0];for(let k=0;k<4;k++){const n=i*4+k,b=s.joints[n]*16,w=s.weights[n];for(let d=0;d<3;d++)xyz[d]+=w*(palette[b+d]*p[i*3]+palette[b+4+d]*p[i*3+1]+palette[b+8+d]*p[i*3+2]+palette[b+12+d]);}
   const v=inv.transformPoint(new pc.Vec3(...xyz)),sx=seats[hand];verts.set(i,[(v.x-sx[0])/2,(v.y-sx[1])/2,(v.z-2*g)/2]);}
  const idx=new Map();let obj='';let n=0;for(const [i,v] of verts){idx.set(i,++n);obj+=`v ${v[0]} ${v[1]} ${v[2]}\n`;}
  for(let i=0;i<s.indices.length;i+=3){const t=Array.from(s.indices.subarray(i,i+3));if(t.every(v=>verts.has(v)))obj+=`f ${t.map(v=>idx.get(v)).join(' ')}\n`;}
  fs.writeFileSync(`${out}/hand-${lod}-${hand}.obj`,obj);console.log(lod,hand,verts.size);
 }}
