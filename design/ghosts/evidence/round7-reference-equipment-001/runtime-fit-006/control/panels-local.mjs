// ONE approved offline panels invocation; existing build containment pattern; no browser/SSH/build.
import fs from 'node:fs';import cp from 'node:child_process';
const root='design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-006/control',unit='aerobeat-r7-reference-fit-panels-006.service',output=root.replace('/control','/production-equipment');
const snapshot=fs.readFileSync(root+'/snapshot.py','utf8').replaceAll('aerobeat-r7-reference-fit-driver-006.service',unit);
let index=0,failure=null;
function observe(){const data=cp.execFileSync('python3',['-',unit],{input:snapshot,encoding:'utf8',timeout:5000});fs.writeFileSync(`${root}/panels-local-${String(index++).padStart(3,'0')}.json`,data+'\n');}
observe();
const input=fs.openSync(output+'/result.json','r');
const child=cp.spawn('python3',['scripts/ghosts-r7-equipment-panels.py',output],{stdio:[input,'inherit','inherit']});fs.closeSync(input);
const done=new Promise(resolve=>child.once('exit',(code,signal)=>resolve(code??(signal?1:0))));
try{observe();}catch(error){failure=error;child.kill('SIGTERM');}
const timer=setInterval(()=>{try{observe();}catch(error){failure??=error;child.kill('SIGTERM');}},2500);
const code=await done;clearInterval(timer);fs.writeFileSync(root+'/panels-helper-exit.txt',String(code)+'\n');
try{observe();}catch(error){failure??=error;}
if(failure)console.error(failure.stack);process.exitCode=failure?1:code;
