import subprocess as sp,os,json,time,socket
from pathlib import Path
root=Path('/home/derrick/aerobeat-equipment-guides-003');out=root/'out';out.mkdir(exist_ok=True)
assert socket.gethostname()=='dgx-spark-b'
unit='turnarounds-003-guides';seenp=set();seent=set();groups=set();admitted=False;error=None
image='sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555'
def query(cmd):return sp.run(cmd,text=True,capture_output=True,timeout=8).stdout.strip()
def mem():return {l.split(':')[0]:int(l.split()[1])*1024 for l in Path('/proc/meminfo').read_text().splitlines()}
assert mem()['MemAvailable']>72*2**30
assert not query(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'])
assert query(['docker','image','inspect',image,'--format','{{.Id}}'])==image
assert not query(['docker','ps','-aq','--filter','name=^/'+unit+'$'])
cmd=['systemd-run','--user','--pipe','--wait','--collect','--unit='+unit,'-p','AllowedCPUs=8-15','-p','CPUAffinity=8-15','-p','MemoryMax=64G','-p','MemorySwapMax=0','-p','RuntimeMaxSec=300s','-p','TimeoutStopSec=10s','-p','KillMode=control-group','docker','run','--rm','--pull=never','--network=none','--name',unit,'--cpuset-cpus=8-15','--cpus=8','--memory=64g','--memory-swap=64g','--shm-size=1g','--user',str(os.getuid())+':'+str(os.getgid()),'-e','OMP_NUM_THREADS=8','-e','OPENBLAS_NUM_THREADS=8','-e','MKL_NUM_THREADS=8','-e','CUDA_VISIBLE_DEVICES=','-v',str(root)+':/w','-w','/w',image,'timeout','--signal=TERM','--kill-after=5s','290s','bash','-c','while [ ! -f /w/out/admitted ]; do sleep 0.1; done; exec blender -b -t 8 --python-exit-code 1 --python /w/render.py']
(out/'command.json').write_text(json.dumps(cmd,indent=2));log=(out/'run.log').open('w');start=time.monotonic();proc=sp.Popen(cmd,stdout=log,stderr=sp.STDOUT)
containerid=None
try:
 with (out/'live.jsonl').open('w') as f:
  while proc.poll() is None:
   row={'time':time.time(),'mem':mem(),'groups':[]}
   native=query(['systemctl','--user','show',unit,'-p','ControlGroup','--value'])
   pid=query(['docker','inspect','--format','{{.State.Pid}}',unit])
   candidates=[('native',native)]
   if pid and int(pid)>0:
    containerid=query(['docker','inspect','--format','{{.Id}}',unit]);candidates.append(('container',Path('/proc/'+pid+'/cgroup').read_text().split('0::')[1].strip()))
   for kind,cg in candidates:
    p=Path('/sys/fs/cgroup'+cg)
    if not cg or not p.exists():continue
    lim={n:(p/n).read_text().strip() for n in ['cpuset.cpus.effective','memory.max','memory.swap.max','memory.current','memory.swap.current']}
    assert lim['cpuset.cpus.effective']=='8-15' and lim['memory.max']==str(64*2**30) and lim['memory.swap.max']=='0' and lim['memory.swap.current']=='0',lim
    ps={int(v) for q in p.rglob('cgroup.procs') for v in q.read_text().split()};ts={int(v) for q in p.rglob('cgroup.threads') for v in q.read_text().split()};aff={}
    for t in ts:
     try:aff[t]=sorted(os.sched_getaffinity(t));assert set(aff[t])<=set(range(8,16))
     except ProcessLookupError:pass
    seenp.update(ps);seent.update(aff);groups.add(cg);row['groups'].append({'kind':kind,'path':cg,'limits':lim,'pids':sorted(ps),'affinity':aff})
   f.write(json.dumps(row)+'\n');f.flush()
   if not admitted and {g['kind'] for g in row['groups']}=={'native','container'}:
    assert all(g['affinity'] for g in row['groups']);(out/'admitted').write_text(str(time.time()));admitted=True
   assert time.monotonic()-start<295,'controller deadline'
   assert mem()['MemAvailable']>8*2**30
   time.sleep(.5)
except BaseException as e:error=repr(e)
finally:
 if proc.poll() is None:
  sp.run(['docker','stop','--time','5',unit],capture_output=True,timeout=12)
  sp.run(['docker','kill',unit],capture_output=True,timeout=8)
  sp.run(['systemctl','--user','stop',unit],capture_output=True,timeout=12)
  proc.wait(timeout=15)
 log.close()
 state=query(['systemctl','--user','show',unit,'-p','LoadState','-p','ActiveState','-p','MainPID'])
 alivep=[p for p in seenp if Path('/proc/'+str(p)).exists()];alivet=[t for t in seent if Path('/proc/'+str(t)).exists()];left=[g for g in groups if Path('/sys/fs/cgroup'+g).exists()]
 remains=bool(query(['docker','ps','-aq','--filter','name=^/'+unit+'$']));gpu=query(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'])
 ok=not alivep and not alivet and not left and not remains and not gpu and 'MainPID=0' in state and 'ActiveState=inactive' in state
 r={'physicalReturn':ok,'admittedBeforeBlender':admitted,'exitCode':proc.returncode,'error':error,'seconds':time.monotonic()-start,'containerID':containerid,'containerRemains':remains,'unit':state,'observedPids':sorted(seenp),'observedTids':sorted(seent),'alivePids':alivep,'aliveTids':alivet,'remainingCgroups':left,'gpuProcesses':gpu}
 (out/'physical-return.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
 assert ok and admitted and not error and proc.returncode==0,r
