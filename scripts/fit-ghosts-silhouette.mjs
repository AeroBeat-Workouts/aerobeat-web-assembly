#!/usr/bin/env node
// Binding IoU ALWAYS comes from the ACTUAL production GPU screenshot.
// CPU3D contact diagnostics may assist; CPU raster is NEVER an acceptance backend.
import assert from 'node:assert/strict';
import { readFile,writeFile,mkdir,stat } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { defaultProfile,defaultAnatomy } from '../src/review/ghosts-fit-fixtures.js';
const root=fileURLToPath(new URL('../',import.meta.url));
async function main(){
 const{values:v}=parseArgs({options:{url:{type:'string'},out:{type:'string'},'reference-root':{type:'string'},iterations:{type:'string',default:'29'},profile:{type:'string'},'approved-reference-masks':{type:'boolean'},help:{type:'boolean',short:'h'}}});
 if(v.help){console.log('Usage: AEROBEAT_E2E_BROWSER_WS=<assigned endpoint> node scripts/fit-ghosts-silhouette.mjs --url=<ACTUAL built ghosts-fit.html> --out=<NEW DIR> --reference-root=<segmentation attempt> [--iterations=29] [--profile=<profile/history JSON>] [--approved-reference-masks]\nONLY after ParentGO. BOTH>=.90 MUST be ACTUAL PlayCanvas/WebGL production-skin captures, never CPU raster. Shared anatomy profiles use F8production generateGhostBodySurface; mode-specific worldTRS designpose fixtures, NOT recordedmotion. Fixed1024²/DPR1 cameras; no resize/mask inflation/imagewarps. Every accepted/rejected trial retains GPU renders, original samehostrefs, binary masks,diff,overlay,numerics,uploadedmesh and CPU3D contact diagnostics. Parent mustapprove reference segmentation/camera first. No browser/server/hardware launch, sourcepin/renderer edits or publication.');return;}
 assert.ok(v.url&&v.out&&v['reference-root'],'--url/--out/--reference-root required');assert.ok(process.env.AEROBEAT_E2E_BROWSER_WS,'Assigned browser endpoint required; no CPU acceptance substitute');
 const out=resolve(v.out),refs=resolve(v['reference-root']);await assert.rejects(stat(out),{code:'ENOENT'},'New output directory required to preserve all prior iterations');
 const count=Number(v.iterations);assert.ok(Number.isInteger(count)&&count>=1&&count<=200);await mkdir(out,{recursive:true});
 const initial=v.profile?JSON.parse(await readFile(v.profile,'utf8')):{},seed=initial.bestProfile??initial;
 let best={anatomy:{...defaultAnatomy,...seed.anatomy},pose:{...defaultProfile,...seed.pose}},bestObjective=-Infinity,bestTotal=-Infinity,bestIteration=null;
 const history=[],knobs=[...Object.keys(defaultAnatomy).map(key=>['anatomy',key]),...Object.keys(defaultProfile).map(key=>['pose',key])];
 for(let iteration=0;iteration<count;iteration++){
  const p=structuredClone(best);
  if(iteration){const[group,key]=knobs[Math.floor((iteration-1)/2)%knobs.length],sign=iteration%2?1:-1,step=group==='anatomy'?.06:key.endsWith('FootYaw')?.10:.035;
   p[group][key]+=sign*step;if(group==='anatomy')p[group][key]=Math.max(.75,Math.min(['footWidth','footLength','kneeRadius','hipHeight'].includes(key)?1.6:1.4,p[group][key]));
  }
  const dir=join(out,`iteration-${String(iteration).padStart(3,'0')}`);await mkdir(dir);const profile=join(dir,'profile.json');await writeFile(profile,JSON.stringify(p,null,2)+'\n');
  const entry={iteration,profile:p,backend:'ACTUAL production GPU pipeline ONLY',referenceMasksApproved:!!v['approved-reference-masks'],cameraLock:'v2 fixed1024² canonical -Z front,30deg perspective; no camera parameters searched'};
  let capture;
  try{
   execFileSync(process.execPath,[join(root,'scripts/capture-ghosts-fit.mjs'),'--url',v.url,'--out',dir,'--reference-root',refs,'--profile',profile],{encoding:'utf8',maxBuffer:8*1024*1024});
   capture=JSON.parse(await readFile(join(dir,'capture-result.json'),'utf8'));
  }catch(error){
    entry.failure=String(error.stderr??error.message).replaceAll(process.env.AEROBEAT_E2E_BROWSER_WS,'[assigned endpoint]');entry.pass=false;
    // Grounded IK rejects nearby search poses; retain input/error, never lift
    // feet or fabricate a score. Every other actual capture failure still stops.
    entry.invalidPose=entry.failure.includes('ghost_fit_leg_unreachable');
    history.push(entry);await writeFile(join(dir,'iteration.json'),JSON.stringify(entry,null,2)+'\n');
    await writeFile(join(out,'history.json'),JSON.stringify({pass:false,bestProfile:best,bestObjective,bestIteration,history},null,2)+'\n');
    if(entry.invalidPose&&iteration>0){console.log(JSON.stringify({iteration,invalidPose:true,pass:false}));continue;}
    throw new Error(`Actual GPU iteration${iteration} failed; preserved render/error evidence, no fallback CPUacceptance. ${entry.failure}`);
   }
  entry.states=Object.fromEntries(capture.cases.map(c=>[c.mode,{iou:c.score.silhouette.whole.iou,regionErrors:c.score.silhouette.regions,contacts:c.contacts.findings,actualGpuCapture:c.capturePass,uploadedStreamParity:c.actual.streamParity,paletteMaxAbsDelta:c.paletteMaxAbsDelta}]));
  entry.objective=Math.min(entry.states.flow.iou,entry.states.boxing.iou);
  entry.noDetectedForbiddenContacts=Object.values(entry.states).every(s=>s.contacts.length===0);
  entry.numericBothIouPass=Object.values(entry.states).every(s=>s.actualGpuCapture&&s.iou>=.90);
  entry.pass=entry.referenceMasksApproved&&entry.numericBothIouPass&&entry.noDetectedForbiddenContacts;
  entry.totalIou=entry.states.flow.iou+entry.states.boxing.iou;
  // Retained loop004 trials039/042 improved one mode with the other unchanged.
  entry.acceptedAsBest=entry.objective>bestObjective||(entry.objective===bestObjective&&entry.totalIou>bestTotal);
  if(entry.acceptedAsBest){best=p;bestObjective=entry.objective;bestTotal=entry.totalIou;bestIteration=iteration;}
  history.push(entry);await writeFile(join(dir,'iteration.json'),JSON.stringify(entry,null,2)+'\n');
  await writeFile(join(out,'history.json'),JSON.stringify({pass:entry.pass,backend:'actual-production-GPU',referenceMasksApproved:entry.referenceMasksApproved,bestProfile:best,bestObjective,bestIteration,contactScope:'Actual uploaded mesh/palette CPU3D contact diagnostic; human checks intended attachment/occlusion residuals',history},null,2)+'\n');
  console.log(JSON.stringify({iteration,flow:entry.states.flow.iou,boxing:entry.states.boxing.iou,contacts:!entry.noDetectedForbiddenContacts,referenceMasksApproved:entry.referenceMasksApproved,pass:entry.pass}));
  if(entry.pass)break;
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
