#!/usr/bin/env bash
# Adapted from round7-remodel-fit-001/launch-pass-001.sh; ONE released GPU call.
set -euo pipefail
[[ $(hostname -s) == dgx-spark-b ]]
taskset -pc 0-7 $$ >/dev/null
ROOT=/home/derrick/aerobeat-asset-pilot
JOB="$ROOT/reference-saber-001"
UNIT=aerobeat-reference-saber-shape-001
[[ ! -e "$JOB/results" ]]
[[ -z $(docker ps -q) ]]
[[ -z $(nvidia-smi --query-compute-apps=pid --format=csv,noheader) ]]
(( $(date -d '2026-12-09T04:00:00Z' +%s)-$(date +%s) > 360 ))
mkdir "$JOB/results"
cp "$0" "$JOB/results/executed-launch.sh"
cp "$JOB/scripts/ghosts-r5-trellis-geometry.py" "$JOB/results/executed-shape-runner.py"
cp "$JOB/scripts/ghosts-r7-reference-saber.py" "$JOB/results/executed-wrapper.py"
sha256sum "$JOB/scripts/"*.py "$JOB/input/"*.png >"$JOB/results/identities.sha256"
ss -ltnp >"$JOB/results/ports-before.txt"
cleanup() {
 docker stop --time 5 "$UNIT" >/dev/null 2>&1 || true
 systemctl --user stop "$UNIT" >/dev/null 2>&1 || true
 ss -ltnp >"$JOB/results/ports-after.txt"
}
trap cleanup EXIT
python3 - "$JOB" "$UNIT" <<'PY'
import json,os,subprocess,sys,time
from pathlib import Path
job=Path(sys.argv[1]);unit=sys.argv[2];out=job/'results'
limit=64*2**30

def query(cmd):
 p=subprocess.run(cmd,text=True,capture_output=True,timeout=4)
 return p.stdout.strip()
def mem():
 m={s.split(':')[0]:int(s.split()[1])*1024 for s in Path('/proc/meminfo').read_text().splitlines()}
 return {'available':m['MemAvailable'],'swapUsed':m['SwapTotal']-m['SwapFree']}
baseline=mem();assert baseline['available']>limit+8*2**30
(out/'baseline.json').write_text(json.dumps({'time':time.time(),**baseline,'maxAvailableDrop':limit},indent=2)+'\n')
# The container waits on a host admission file: no model import before the
# actual Docker and native cgroups/all current threads have been inspected.
command=['systemd-run','--user','--pipe','--wait','--unit='+unit,
 '-p','AllowedCPUs=0-7','-p','CPUAffinity=0-7','-p','CPUQuota=800%',
 '-p','MemoryMax=64G','-p','MemorySwapMax=0','-p','KillMode=control-group',
 '-p','TimeoutStopSec=10s','-p','RuntimeMaxSec=300s',
 'docker','run','--rm','--pull=never','--network=none','--name',unit,
 '--gpus','all','--memory=64g','--memory-swap=64g','--cpuset-cpus=0-7','--cpus=8',
 '--shm-size=1g','--ulimit','memlock=-1',
 '-e','PYTHONPATH=/w/shim:/w/pyuser','-e','HF_HOME=/w/hf',
 '-e','HF_HUB_OFFLINE=1','-e','HOME=/w/home',
 '-e','OMP_NUM_THREADS=8','-e','OPENBLAS_NUM_THREADS=8','-e','MKL_NUM_THREADS=8',
 '-e','CUDA_VISIBLE_DEVICES=0','-e','NVIDIA_VISIBLE_DEVICES=all',
 '-v','/home/derrick/aerobeat-asset-pilot:/w',
 '-v','/usr/local/cuda-13.0:/usr/local/cuda:ro','-w','/w',
 'sha256:272362ad83946ee92df8610d4f8a885d47e456314f07a457f41a337bffee2924',
 'bash','-c','while [ ! -f /w/reference-saber-001/results/admitted ]; do sleep 0.1; done; exec python /w/reference-saber-001/scripts/ghosts-r7-reference-saber.py shape /w/reference-saber-001/input/three-quarter-blue-alpha.png /w/reference-saber-001/shape-001 --root /w --seed 31']
(out/'command.json').write_text(json.dumps(command,indent=2)+'\n')
log=(out/'run.log').open('w');start=time.monotonic();start_wall=time.time()
proc=subprocess.Popen(command,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
seen_tids=set();seen_pids=set();groups=set();admitted=False;stop=None

def inspect_group(label,cg):
 root=Path('/sys/fs/cgroup'+cg)
 names=('memory.max','memory.swap.max','memory.current','memory.swap.current','cpuset.cpus.effective','cpu.max')
 limits={n:(root/n).read_text().strip() for n in names}
 tids={int(t) for f in root.rglob('cgroup.threads') for t in f.read_text().split()}
 affinities={}
 for tid in tids:
  try:affinities[tid]=sorted(os.sched_getaffinity(tid))
  except ProcessLookupError:pass
 pids={int(t) for f in root.rglob('cgroup.procs') for t in f.read_text().split()}
 seen_tids.update(affinities);seen_pids.update(pids);groups.add(cg)
 assert limits['memory.max']==str(limit) and limits['memory.swap.max']=='0'
 assert limits['memory.swap.current']=='0' and limits['cpuset.cpus.effective']=='0-7'
 assert all(set(a)<=set(range(8)) for a in affinities.values())
 assert limits['cpu.max'].split()[0]!='max'
 return {'kind':label,'cgroup':cg,'limits':limits,'threadAffinities':affinities,'pids':sorted(pids)}
try:
 with (out/'live.jsonl').open('w') as live:
  while proc.poll() is None:
   sample={'time':time.time(),'elapsed':time.monotonic()-start,**mem()}
   sample['availableDrop']=baseline['available']-sample['available']
   sample['gpu']=query(['nvidia-smi','--query-compute-apps=pid,process_name,used_memory','--format=csv,noheader'])
   sample['groups']=[]
   native=query(['systemctl','--user','show',unit,'-p','ControlGroup','--value'])
   if native and Path('/sys/fs/cgroup'+native).exists():sample['groups'].append(inspect_group('native',native))
   pid=query(['docker','inspect','--format','{{.State.Pid}}',unit])
   if pid and int(pid)>0:
    cg=Path('/proc/'+pid+'/cgroup').read_text().split('0::',1)[1].strip()
    sample['groups'].append(inspect_group('docker',cg))
   live.write(json.dumps(sample)+'\n');live.flush()
   if sample['availableDrop']>limit:raise RuntimeError('64GiB host MemAvailable drop hard stop')
   if sample['elapsed']>=270:raise RuntimeError('270 second watchdog')
   if not admitted and {g['kind'] for g in sample['groups']}=={'native','docker'}:
    assert all(g['threadAffinities'] for g in sample['groups'])
    (out/'admitted').write_text(str(time.time())+'\n');admitted=True
   time.sleep(.5)
except BaseException as exc:
 stop=repr(exc)
finally:
 if proc.poll() is None:
  subprocess.run(['docker','stop','--time','5',unit],capture_output=True)
  subprocess.run(['systemctl','--user','stop',unit],capture_output=True)
  try:proc.wait(timeout=15)
  except subprocess.TimeoutExpired:
   os.killpg(proc.pid,9);proc.wait()
 log.close()
 # Synchronous physical return before another lane can be admitted.
 subprocess.run(['systemctl','--user','stop',unit],capture_output=True)
 state=query(['systemctl','--user','show',unit,'-p','ActiveState','-p','SubState','-p','MainPID','-p','Result','-p','ControlGroup'])
 (out/'unit-after.txt').write_text(state+'\n')
 gpu=query(['nvidia-smi','--query-compute-apps=pid,process_name,used_memory','--format=csv,noheader'])
 container=subprocess.run(['docker','inspect',unit],capture_output=True).returncode==0
 live_tids=[t for t in seen_tids if Path('/proc/'+str(t)).exists()]
 live_pids=[p for p in seen_pids if Path('/proc/'+str(p)).exists()]
 remaining=[g for g in groups if Path('/sys/fs/cgroup'+g).exists()]
 physical=admitted and not container and not gpu and not live_tids and not live_pids and not remaining
 result={'startTime':start_wall,'endTime':time.time(),'seconds':time.monotonic()-start,'exitCode':proc.returncode,'stopReason':stop,'admittedBeforeModel':admitted,'observedTIDs':len(seen_tids),'liveTIDs':live_tids,'livePIDs':live_pids,'remainingCgroups':remaining,'containerRemains':container,'gpuAfter':gpu,'physicalReturn':physical,'memoryAfter':mem()}
 (out/'result.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
 if not physical:raise SystemExit('Physical return incomplete')
 if stop:raise SystemExit(stop)
 raise SystemExit(proc.returncode)
PY
status=$?
ss -ltnp >"$JOB/results/ports-after.txt"
exit "$status"
