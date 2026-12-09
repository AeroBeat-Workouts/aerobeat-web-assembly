// One authorized local build; same existing observer/profile, no browser/SSH/native C.
import fs from 'node:fs';import cp from 'node:child_process';
const root='design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-005/control',unit='aerobeat-r7-reference-fit-build-005.service';
const snapshot=fs.readFileSync(root+'/snapshot.py','utf8').replaceAll('aerobeat-r7-reference-fit-driver-005.service',unit);
let index=0,failure=null;
function observe(){const data=cp.execFileSync('python3',['-',unit],{input:snapshot,encoding:'utf8',timeout:5000});fs.writeFileSync(`${root}/build-local-${String(index++).padStart(3,'0')}.json`,data+'\n');}
observe();
const build=cp.spawn(process.execPath,['scripts/build-ghosts-r5-review.mjs','--equipment','--reference-saber','design/ghosts/evidence/round7-reference-equipment-001/flow/cleanup-007/low.glb','--reference-saber-grip-distance','0.055404309430586905','--reference-glove-variants','design/ghosts/evidence/round7-reference-equipment-001/boxing/cleanup-004','--equipment-assets',process.cwd()+'/assets/gameplay/0.0.13','--renderer','/home/derrick/.dsh/projects/aerobeat/.ghosts-renderer','--high','dist-ghosts-r7-reference-equipment-004/assets/high.glb','--low','dist-ghosts-r7-reference-equipment-004/assets/low.glb','--out','dist-ghosts-r7-reference-equipment-005'],{stdio:'inherit'});
const done=new Promise(resolve=>build.once('exit',(code,signal)=>resolve(code??(signal?1:0))));
try{observe();}catch(error){failure=error;build.kill('SIGTERM');}
const timer=setInterval(()=>{try{observe();}catch(error){failure??=error;build.kill('SIGTERM');}},2500);
const code=await done;clearInterval(timer);
try{observe();}catch(error){failure??=error;}
if(failure)console.error(failure.stack);process.exitCode=failure?1:code;
