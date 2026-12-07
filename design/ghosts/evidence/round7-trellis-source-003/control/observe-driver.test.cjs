// Source-only regression: fake proc/cgroup files, no child/browser/SSH/workload.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/observe-driver.cjs','utf8');
const group='/test/driver-003.service';
function fixture({mask='0-7',memory='8589934592',swap='0',escaped=false,state='S'}={}){
 const files={
  ['/sys/fs/cgroup'+group+'/cgroup.procs']:'42\n',
  ['/sys/fs/cgroup'+group+'/memory.max']:memory,
  ['/sys/fs/cgroup'+group+'/memory.swap.max']:swap,
  ['/sys/fs/cgroup'+group+'/memory.current']:'100',
  ['/sys/fs/cgroup'+group+'/memory.peak']:'200',
  '/proc/42/cgroup':'0::'+group+'\n','/proc/43/cgroup':'0::'+(escaped?'/foreign':group)+'\n',
  '/proc/42/task/42/status':'Cpus_allowed_list:\t'+mask+'\n',
  '/proc/42/task/421/status':'Cpus_allowed_list:\t'+mask+'\n',
  '/proc/43/task/43/status':'Cpus_allowed_list:\t'+mask+'\n',
  '/proc/42/status':'State:\t'+state+' (fixture)\n','/proc/meminfo':'fixture',
 };
 const fakeFs={readFileSync(p){if(!(p in files))throw Object.assign(Error(p),{code:'ENOENT'});return files[p];},existsSync:p=>p==='/proc/42'||p==='/proc/43',readdirSync:p=>p==='/proc/42/task'?['42','421']:['43']};
 const module={exports:{}};
 const requireMock=name=>name==='node:fs'?fakeFs:name==='node:child_process'?{execFileSync:()=> '42 1\n43 42',execFile(){}}:require(name);
 vm.runInNewContext(source,{require:requireMock,module,console,process:{},setTimeout});
 return module.exports;
}
test('existing actual-during schema contains all cgroup and descendant kernel threads',()=>{
 const s=fixture().snapshot(group);
 assert.deepEqual(Object.keys(s),['at','processes','memory','hostMeminfo']);
 assert.equal(s.processes.length,2);assert.equal(s.processes.flatMap(p=>p.tasks).length,3);
 assert.deepEqual(Object.keys(s.processes[0]),['pid','tasks','cgroup']);
 assert.equal(s.memory['memory.max'],'8589934592');
});
test('reject actual CPU violation',()=>assert.throws(()=>fixture({mask:'0-8'}).snapshot(group),/mask outside/));
test('reject infinity memory',()=>assert.throws(()=>fixture({memory:'max'}).snapshot(group),/containment missing/));
test('reject swap allowance',()=>assert.throws(()=>fixture({swap:'1'}).snapshot(group),/containment missing/));
test('reject escaped descendant',()=>assert.throws(()=>fixture({escaped:true}).snapshot(group),/escaped/));
test('exited/zombie process is not counted live',()=>{
 assert.equal(fixture({state:'Z'}).live(42),false);assert.equal(fixture().live(42),true);assert.equal(fixture().live(99),false);
});
test('observer armed before capture and awaited after child exit',()=>{
 assert.ok(source.indexOf('const observer=')<source.indexOf('child=cp.spawn('));
 assert.ok(source.indexOf('await observer;')>source.indexOf("child.once('exit'"));
 assert.match(source,/if\(remote&&live\(child.pid\)&&!finished\)/);
 assert.match(source,/if\(live\(child.pid\)&&!finished&&!sampled\)/);
 assert.match(source,/No complete overlapping live driver\/browser sample/);
});
test('no capturer import, browser launch, SDK path or replacement metrics',()=>{
 assert.doesNotMatch(source,/chromium\.launch|playwright|ghosts-silhouette-metrics|capture-ghosts-r6|\.ghosts-renderer/);
 assert.match(source,/ssh.stdin.end\(source\)/);
 assert.match(source,/--type=renderer/);
});
