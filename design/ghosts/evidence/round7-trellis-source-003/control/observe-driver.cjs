// Run INSIDE the existing bounded local003 driver unit; never launches a browser.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {promisify}=require('node:util');
const execFile=promisify(cp.execFile);

// Same owned()/proof() enumeration as the retained002 browser helper, with the
// existing actual-during.json fields. Read kernel limits, never unloaded defaults.
function snapshot(group){
 const cg='/sys/fs/cgroup'+group,mine='0::'+group+'\n';
 function owned(){
  const table=cp.execFileSync('ps',['-e','-o','pid=,ppid='],{encoding:'utf8'}).trim().split('\n').map(s=>s.trim().split(/\s+/).map(Number));
  const ids=new Set(fs.readFileSync(cg+'/cgroup.procs','utf8').trim().split(/\s+/).filter(Boolean).map(Number));
  let changed=true;while(changed){changed=false;for(const [pid,ppid]of table)if(ids.has(ppid)&&!ids.has(pid)){ids.add(pid);changed=true;}}
  return [...ids].filter(pid=>fs.existsSync('/proc/'+pid));
 }
 function proof(){return owned().map(pid=>{
  const actual=fs.readFileSync(`/proc/${pid}/cgroup`,'utf8');
  if(actual!==mine)throw Error('An owned descendant escaped full memory cgroup');
  const tasks=fs.readdirSync(`/proc/${pid}/task`).flatMap(tid=>{const dir=`/proc/${pid}/task/${tid}`;try{const status=fs.readFileSync(dir+'/status','utf8');return[{tid:Number(tid),mask:status.match(/^Cpus_allowed_list:\s*(.*)$/m)?.[1]}];}catch(error){if(error.code==='ENOENT'&&!fs.existsSync(dir))return[];throw error;}});
  return{pid,tasks,cgroup:actual};
 });}
 const processes=proof(),memory=Object.fromEntries(['memory.max','memory.swap.max','memory.current','memory.peak'].map(n=>[n,fs.readFileSync(cg+'/'+n,'utf8').trim()]));
 if(!processes.length||!processes.every(p=>p.tasks.length&&p.tasks.every(t=>t.mask==='0-7')))throw Error('Missing actual threads or mask outside0–7');
 if(memory['memory.max']!=='8589934592'||memory['memory.swap.max']!=='0')throw Error('Actual8GiB/noSwap containment missing');
 return{at:Date.now()/1000,processes,memory,hostMeminfo:fs.readFileSync('/proc/meminfo','utf8')};
}
function live(pid){
 try{return !/^State:\s*[ZX]/m.test(fs.readFileSync(`/proc/${pid}/status`,'utf8'));}
 catch(error){if(error.code==='ENOENT')return false;throw error;}
}
async function main(){
 const [out,unit,...command]=process.argv.slice(2),host=process.env.AEROBEAT_R7_BROWSER_HOST,remoteGroup=process.env.AEROBEAT_R7_BROWSER_CGROUP;
 if(!out||!unit?.endsWith('-003.service')||!command.length||!host||!remoteGroup?.endsWith('-003.service'))throw Error('Usage: node observe-driver.cjs OUT LOCAL003.service COMMAND [ARGS...]; require AEROBEAT_R7_BROWSER_HOST and AEROBEAT_R7_BROWSER_CGROUP');
 const group=fs.readFileSync('/proc/self/cgroup','utf8').trim().split(':').at(-1);
 if(!group.endsWith('/'+unit))throw Error('Launch wrapper inside the named bounded local driver unit');
 fs.mkdirSync(out,{recursive:true});
 // A fresh local snapshot before capture; the old browser startup/final mechanism stays intact.
 fs.writeFileSync(path.join(out,'driver-before.json'),JSON.stringify(snapshot(group),null,2)+'\n');
 let child,finished=false,sampled=false;
 const pause=()=>new Promise(r=>setTimeout(r,250));
 // Arm the observer BEFORE starting capture, not after awaiting its exit.
 const observer=(async()=>{
  while(!finished&&!sampled){
   if(child&&live(child.pid)){
    const local=snapshot(group);
    // Remote Node uses the SAME snapshot function; no remote helper installation.
    const source=`const fs=require('node:fs'),cp=require('node:child_process');const live=${live.toString()};const s=(${snapshot.toString()})(${JSON.stringify(remoteGroup)});const rendering=s.processes.some(p=>{try{return live(p.pid)&&fs.readFileSync('/proc/'+p.pid+'/cmdline','utf8').includes('--type=renderer');}catch(e){if(e.code==='ENOENT')return false;throw e;}});console.log(JSON.stringify(rendering?s:null));`;
    const {stdout}=await new Promise((resolve,reject)=>{
     const ssh=cp.execFile('ssh',['-o','BatchMode=yes',host,'/home/derrick/aerobeat-menu-int/node/bin/node -'],{timeout:10000,maxBuffer:4*1024*1024},(error,stdout)=>error?reject(error):resolve({stdout}));
     ssh.stdin.on('error',()=>{});ssh.stdin.end(source);
    });
    const remote=JSON.parse(stdout);
    if(remote&&live(child.pid)&&!finished){
     const after=snapshot(group);
     if(!local.processes.some(p=>p.pid===child.pid)||!after.processes.some(p=>p.pid===child.pid))throw Error('Driver left sampled cgroup');
     const {stdout:properties}=await execFile('systemctl',['--user','show',unit,'-p','MemoryPeak','-p','MemorySwapPeak','-p','EffectiveCPUs','-p','MemoryMax','-p','MemorySwapMax','-p','CPUAffinity','-p','ActiveState']);
     if(live(child.pid)&&!finished&&!sampled){
      fs.writeFileSync(path.join(out,'actual-during.json'),JSON.stringify(remote,null,2)+'\n');
      fs.writeFileSync(path.join(out,'driver-actual-during.json'),JSON.stringify(local,null,2)+'\n');
      fs.writeFileSync(path.join(out,'driver-during.txt'),properties);
      sampled=true;
     }
    }
   }
   await pause();
  }
 })();
 child=cp.spawn(command[0],command.slice(1),{stdio:'inherit'});
 const forward=signal=>{if(live(child.pid))child.kill(signal);};
 const term=()=>forward('SIGTERM'),interrupt=()=>forward('SIGINT');
 process.on('SIGTERM',term);process.on('SIGINT',interrupt);
 // Observer errors terminate the driver; retain the failure instead of fabricating overlap.
 let observerError;
 observer.catch(error=>{observerError=error;forward('SIGTERM');});
 const result=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>resolve({code,signal}));}).finally(()=>{finished=true;});
 await observer;
 fs.writeFileSync(path.join(out,'driver-final.json'),JSON.stringify(snapshot(group),null,2)+'\n');
 process.removeListener('SIGTERM',term);process.removeListener('SIGINT',interrupt);
 if(observerError)throw observerError;
 if(!sampled)throw Error('No complete overlapping live driver/browser sample; do not relabel post-exit data');
 process.exitCode=result.code??1;
}
if(require.main===module)main().catch(error=>{console.error(error.stack);process.exitCode=1;});
module.exports={snapshot,live};
