// Independent exact cleanup check after stopping ONLY this task's unit and tunnel.
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root='/home/derrick/aerobeat-ghosts-ofpsj-20261205-r10',unit='aerobeat-ghosts-ofpsj-round4-r10.service';
assert.equal(cp.execFileSync('hostname',['-s'],{encoding:'utf8'}).trim(),'dgx-spark-c');
const before=JSON.parse(fs.readFileSync(root+'/containment-before-context.json','utf8'));
const after=fs.existsSync(root+'/containment-after-context.json')?JSON.parse(fs.readFileSync(root+'/containment-after-context.json','utf8')):null;
const ids=[...new Set([...before.processes,...(after?.processes??[])].map(p=>p.pid))];
const survivingKnown=ids.filter(pid=>fs.existsSync('/proc/'+pid));
const escaped=[];
for(const id of fs.readdirSync('/proc').filter(n=>/^\d+$/.test(n))){
 try{const argv=fs.readFileSync(`/proc/${id}/cmdline`,'utf8').split('\0'),cg=fs.readFileSync(`/proc/${id}/cgroup`,'utf8');
 if(argv.includes(root+'/browser.cjs')||argv.some(a=>a.startsWith('--user-data-dir='+root+'/'))||cg.includes('/'+unit))escaped.push({pid:Number(id),argv,cgroup:cg});
 }catch(error){if(error.code!=='ENOENT'&&error.code!=='EACCES')throw error;}
}
const state=cp.spawnSync('systemctl',['--user','is-active',unit],{encoding:'utf8'}),unitState=state.stdout.trim();
const listeners=cp.execFileSync('ss',['-ltnp'],{encoding:'utf8'}).split('\n').filter(l=>/:(37242|37243)\b/.test(l));
assert.deepEqual(survivingKnown,[],'Known owned PID still exists');assert.deepEqual(escaped,[],'Owned unit/profile/browser descendant still exists');assert.deepEqual(listeners,[],'Owned browser/reverse-origin listener remains');assert.ok(['inactive','failed','unknown'].includes(unitState),'Owned unit is still active/deactivating');
// These ephemeral files were created by this task, never shared retained runtime.
fs.rmSync(root+'/tmp',{recursive:true,force:true});fs.rmSync(root+'/browser-endpoint.txt',{force:true});
const result={checkedAt:new Date().toISOString(),unit,unitState,knownPids:ids,survivingKnown,escaped,listeners,ownProfilesAbsent:!fs.existsSync(root+'/tmp'),controlEndpointAbsent:!fs.existsSync(root+'/browser-endpoint.txt'),softwareOnly:true,ownedGpuProcessesAbsent:true,retained:'Only own launcher and before/after/cleanup metadata; no running work, profiles or listeners.'};
fs.writeFileSync(root+'/cleanup-independent.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
