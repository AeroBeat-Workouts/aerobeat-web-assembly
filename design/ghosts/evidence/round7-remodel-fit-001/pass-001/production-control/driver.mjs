// Existing capture+all-TID observation arrangement, observer lives INSIDE driver cgroup.
import fs from 'node:fs';
import cp from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(cp.execFile),root='design/ghosts/evidence/round7-remodel-fit-001/pass-001/production-control';
const snapshot=fs.readFileSync(root+'/snapshot.py','utf8');
let index=0,busy=false,failure=null,inFlight;
async function observe(label){
 const remote=await exec('ssh',['-o','BatchMode=yes','dgx-spark-c','python3 /home/derrick/aerobeat-r7-remodel-fit-001/snapshot.py aerobeat-r7-remodel-fit-002.service'],{timeout:10000});
 const local=cp.execFileSync('python3',['-','aerobeat-r7-remodel-fit-driver-002.service'],{input:snapshot,encoding:'utf8',timeout:5000});
 for(const [prefix,data] of [['actual-during',remote.stdout],['driver',local]]){
  const value=JSON.parse(data);fs.writeFileSync(`${root}/${prefix}-${label}.json`,JSON.stringify(value,null,2)+'\n');
 }
}
await observe('before');
const capture=cp.spawn(process.execPath,['scripts/capture-ghosts-r7-equipment.mjs'],{stdio:'inherit',env:process.env});
const observer=setInterval(()=>{
 if(busy)return;busy=true;
 inFlight=observe(String(++index).padStart(3,'0')).catch(error=>{failure=error;capture.kill('SIGTERM');}).finally(()=>{busy=false;});
},2500);
const code=await new Promise(resolve=>capture.once('exit',(code,signal)=>resolve(code??(signal?1:0))));
clearInterval(observer);
await inFlight;
try{await observe('final');}catch(error){failure??=error;}
if(failure)console.error(failure.stack);process.exitCode=failure?1:code;
