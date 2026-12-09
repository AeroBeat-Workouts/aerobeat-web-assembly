// HELD: parent fitted-input release + explicit bounded GO required. No browser/SSH/native D.
import fs from 'node:fs';import cp from 'node:child_process';
const root='design/ghosts/evidence/meshy-trial-001/runtime-fit-001/control',unit='meshy-runtime-fit-001-build.service';
const required=name=>{if(!process.env[name])throw Error('Parent release required: '+name);return process.env[name];};
const saber=required('AEROBEAT_MESHY_FITTED_SABER'),gloves=required('AEROBEAT_MESHY_FITTED_GLOVE_VARIANTS'),grip=required('AEROBEAT_MESHY_SABER_GRIP_DISTANCE');
const snapshot=fs.readFileSync(root+'/snapshot.py','utf8').replaceAll('meshy-runtime-fit-001-driver.service',unit);
let index=0,failure=null;
function observe(){const data=cp.execFileSync('python3',['-',unit],{input:snapshot,encoding:'utf8',timeout:5000});fs.writeFileSync(`${root}/build-local-${String(index++).padStart(3,'0')}.json`,data+'\n');}
observe();
const build=cp.spawn(process.execPath,['scripts/build-ghosts-r5-review.mjs','--equipment','--reference-saber',saber,'--reference-saber-grip-distance',grip,'--reference-glove-variants',gloves,'--equipment-assets',process.cwd()+'/assets/gameplay/0.0.13','--renderer','/home/derrick/.dsh/projects/aerobeat/.ghosts-renderer','--high','dist-ghosts-r7-reference-equipment-004/assets/high.glb','--low','dist-ghosts-r7-reference-equipment-004/assets/low.glb','--out','dist-meshy-runtime-fit-001'],{stdio:'inherit'});
const done=new Promise(resolve=>build.once('exit',(code,signal)=>resolve(code??(signal?1:0))));
try{observe();}catch(error){failure=error;build.kill('SIGTERM');}
const timer=setInterval(()=>{try{observe();}catch(error){failure??=error;build.kill('SIGTERM');}},2500);
const code=await done;clearInterval(timer);
try{observe();}catch(error){failure??=error;}
if(failure)console.error(failure.stack);process.exitCode=failure?1:code;
