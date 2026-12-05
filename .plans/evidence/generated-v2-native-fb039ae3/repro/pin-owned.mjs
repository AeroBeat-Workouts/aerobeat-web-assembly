// Owned signs unit only; called before context and every second by its launcher.
import {readFileSync,readdirSync,appendFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
export function pinOwned(required=[]){
 const group=readFileSync('/proc/self/cgroup','utf8').match(/^0::(.+)$/m)?.[1];
 if(!group||!group.endsWith(`/${process.env.SIGNS_UNIT}.service`))throw Error('Not inside the exact owned signs service');
 const base='/sys/fs/cgroup'+group,dirs=[base];
 for(let n=0;n<dirs.length;n++)for(const e of readdirSync(dirs[n],{withFileTypes:true}))if(e.isDirectory())dirs.push(dirs[n]+'/'+e.name);
 const memoryMax=readFileSync(base+'/memory.max','utf8').trim(),cpuMax=readFileSync(base+'/cpu.max','utf8').trim();
 const [quota,period]=cpuMax.split(/\s+/).map(Number);
 if(memoryMax!=='8589934592'||quota/period!==8)throw Error('Wrong aggregate memory/quota');
 const pids=[...new Set(dirs.flatMap(d=>readFileSync(d+'/cgroup.procs','utf8').trim().split(/\s+/).filter(Boolean).map(Number)))];
 for(const pid of required)if(!pids.includes(pid)||readFileSync(`/proc/${pid}/cgroup`,'utf8').trim()!==`0::${group}`)throw Error('Required browser/driver/launcher/server outside own cgroup: '+pid);
 // Also detect escaped descendants; never move or kill a foreign scope to pass.
 const descendants=[...required],seen=new Set();
 for(let n=0;n<descendants.length;n++){const pid=descendants[n];if(seen.has(pid))continue;seen.add(pid);let tasks;try{tasks=readdirSync(`/proc/${pid}/task`);}catch{continue;}for(const tid of tasks){let children;try{children=readFileSync(`/proc/${pid}/task/${tid}/children`,'utf8');}catch{continue;}for(const child of children.trim().split(/\s+/).filter(Boolean).map(Number)){let cg;try{cg=readFileSync(`/proc/${child}/cgroup`,'utf8').trim();}catch{continue;}if(cg!==`0::${group}`)throw Error('Owned descendant escaped cgroup: '+child);descendants.push(child);}}}
 const masks=[];
 for(const pid of pids){
  try{execFileSync('/usr/bin/taskset',['-a','-cp','8-15',String(pid)],{stdio:'pipe'});}catch(e){try{readFileSync('/proc/'+pid+'/stat');}catch{continue;}throw e;}
  let tids;try{tids=readdirSync(`/proc/${pid}/task`);}catch{continue;}
  for(const tid of tids){
   const statusPath=`/proc/${pid}/task/${tid}/status`;
   let s;try{s=readFileSync(statusPath,'utf8');}catch(e){if(['ENOENT','ESRCH'].includes(e.code))continue;throw e;}
   let cpus=s.match(/^Cpus_allowed_list:\s*(.+)$/m)?.[1].trim();
   if(cpus!=='8-15'){
    // taskset -a can miss a new thread, or that owned thread can reset its mask.
    // Reconcile ONLY this still-owned TID once, then require the same exact gate.
    try{
     if(readFileSync(`/proc/${pid}/cgroup`,'utf8').trim()!==`0::${group}`||readFileSync(`/proc/${pid}/task/${tid}/cgroup`,'utf8').trim()!==`0::${group}`)throw Error('Observed thread outside own cgroup: '+pid+'/'+tid);
     execFileSync('/usr/bin/taskset',['-cp','8-15',String(tid)],{stdio:'pipe'});
    }catch(e){try{readFileSync(statusPath,'utf8');}catch(gone){if(['ENOENT','ESRCH'].includes(gone.code))continue;throw gone;}throw e;}
    try{s=readFileSync(statusPath,'utf8');}catch(e){if(['ENOENT','ESRCH'].includes(e.code))continue;throw e;}
    cpus=s.match(/^Cpus_allowed_list:\s*(.+)$/m)?.[1].trim();
   }
   if(cpus!=='8-15')throw Error(`Wrong actual affinity ${pid}/${tid}: ${cpus}`);
   masks.push({pid,tid:Number(tid),cpus});
  }
 }
 appendFileSync('owned-observed-ids.txt',masks.map(m=>`${m.pid} ${m.tid}\n`).join(''));
 return {group,pids,masks,memoryMax,memoryCurrent:readFileSync(base+'/memory.current','utf8').trim(),cpuMax,verifiedAt:new Date().toISOString()};
}
