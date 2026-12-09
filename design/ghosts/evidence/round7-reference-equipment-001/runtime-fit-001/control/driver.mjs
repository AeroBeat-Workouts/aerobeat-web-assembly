// Observer INSIDE local driver cgroup, before/every2.5s/final. No browser launch here.
import fs from 'node:fs';
import cp from 'node:child_process';
import {promisify} from 'node:util';
import net from 'node:net';
const exec=promisify(cp.execFile),root='design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-001/control';
const snapshot=fs.readFileSync(root+'/snapshot.py','utf8');
let index=0,busy=false,failure=null,inFlight;
async function observe(label){
 const remote=await exec('ssh',['-o','BatchMode=yes','dgx-spark-c','python3 /home/derrick/aerobeat-r7-reference-runtime-fit-001/snapshot.py aerobeat-r7-reference-fit-001.service'],{timeout:10000});
 const local=cp.execFileSync('python3',['-','aerobeat-r7-reference-fit-driver-001.service'],{input:snapshot,encoding:'utf8',timeout:5000});
 for(const [prefix,data] of [['actual-during',remote.stdout],['driver',local]]){
  const value=JSON.parse(data);fs.writeFileSync(`${root}/${prefix}-${label}.json`,JSON.stringify(value,null,2)+'\n');
 }
}
// Forwarder is a child INSIDE the same capped driver unit, not an unobserved outer job.
const tunnel=cp.spawn('ssh',['-o','BatchMode=yes','-o','ExitOnForwardFailure=yes','-N','-L','37641:127.0.0.1:37641','-L','37642:127.0.0.1:37642','dgx-spark-c'],{stdio:['ignore','ignore','inherit']});
const tunnelDone=new Promise(resolve=>tunnel.once('exit',resolve));
try{
 let ready=false;
 for(let attempt=0;attempt<30;attempt++){
  if(tunnel.exitCode!==null)throw Error('Owned forwarder exited; no capture');
  ready=await new Promise(resolve=>{const s=net.connect({host:'127.0.0.1',port:37642});s.setTimeout(200);s.once('connect',()=>{s.destroy();resolve(true);});s.once('error',()=>resolve(false));s.once('timeout',()=>{s.destroy();resolve(false);});});
  if(ready)break;await new Promise(resolve=>setTimeout(resolve,100));
 }
 if(!ready)throw Error('Owned forwarder not ready; no capture');
 await exec('scp',['-q','-o','BatchMode=yes','dgx-spark-c:/home/derrick/aerobeat-r7-reference-runtime-fit-001/browser-endpoint.txt',root+'/browser-endpoint.txt'],{timeout:5000});
 await observe('before');
 const capture=cp.spawn(process.execPath,['scripts/capture-ghosts-r7-equipment.mjs'],{stdio:'inherit',env:process.env});
 const observer=setInterval(()=>{
  if(busy)return;busy=true;
  inFlight=observe(String(++index).padStart(3,'0')).catch(error=>{failure=error;capture.kill('SIGTERM');}).finally(()=>{busy=false;});
 },2500);
 const code=await new Promise(resolve=>capture.once('exit',(code,signal)=>resolve(code??(signal?1:0))));
 clearInterval(observer);await inFlight;
 try{await observe('final');}catch(error){failure??=error;}
 if(failure)console.error(failure.stack);process.exitCode=failure?1:code;
}finally{tunnel.kill('SIGTERM');await tunnelDone;}
