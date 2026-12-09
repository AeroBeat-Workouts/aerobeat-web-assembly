#!/usr/bin/env bash
# ONE cleanup005 PREPARED ONLY; Dec9 source pass1; separate parent GO and prior heavy FULL return required.
set -euo pipefail
[[ $(hostname -s) == dgx-spark-b ]]
taskset -pc 0-7 $$ >/dev/null
ROOT=/home/derrick/aerobeat-asset-pilot
JOB="$ROOT/reference-glove-cleanup-005"
UNIT=aerobeat-reference-glove-cleanup-005
[[ ! -e "$JOB/results" && ! -e "$JOB/cleanup-005" ]]
[[ -z $(docker ps -q) ]]
[[ -z $(nvidia-smi --query-compute-apps=pid --format=csv,noheader) ]]
[[ $(date +%s) -ge $(date -d '2026-12-09T13:00:00Z' +%s) ]]
(( $(date -d '2026-12-10T04:00:00Z' +%s)-$(date +%s) > 360 ))
mkdir "$JOB/results"
cp "$0" "$JOB/results/executed-launch.sh"
cp "$JOB/scripts/ghosts-r7-reference-glove.py" "$JOB/results/executed-source.py"
sha256sum "$JOB/scripts/ghosts-r7-reference-glove.py" "$JOB/scripts/fist-posed-hand-design-envelope.json" "$ROOT/reference-glove-inspect-002/raw-views/glove-source.blend" "$ROOT/reference-glove-001/shape-001/master.ply" >"$JOB/results/identities.sha256"
ss -ltnp >"$JOB/results/ports-before.txt"
cleanup() {
 docker stop --time 5 "$UNIT" >/dev/null 2>&1 || true
 systemctl --user stop "$UNIT" >/dev/null 2>&1 || true
 ss -ltnp >"$JOB/results/ports-after.txt"
}
trap cleanup EXIT
python3 - "$JOB" "$UNIT" <<'PY'
import json,os,re,subprocess,sys,time,traceback
from pathlib import Path
job=Path(sys.argv[1]);unit=sys.argv[2];out=job/'results';limit=64*2**30

def query(cmd):
 p=subprocess.run(cmd,text=True,capture_output=True,timeout=4)
 return p.stdout.strip()
def mem():
 m={s.split(':')[0]:int(s.split()[1])*1024 for s in Path('/proc/meminfo').read_text().splitlines()}
 return {'available':m['MemAvailable'],'swapUsed':m['SwapTotal']-m['SwapFree']}
baseline=mem();assert baseline['available']>limit+8*2**30
(out/'baseline.json').write_text(json.dumps({'time':time.time(),**baseline,'maxAvailableDrop':limit},indent=2)+'\n')
# Actual renderer Cycles CPU/four threads; GPU visible, not a GPU render claim.
command=['systemd-run','--user','--pipe','--wait','--unit='+unit,
 '-p','AllowedCPUs=0-7','-p','CPUAffinity=0-7','-p','CPUQuota=800%',
 '-p','MemoryMax=64G','-p','MemorySwapMax=0','-p','KillMode=control-group',
 '-p','TimeoutStopSec=10s','-p','RuntimeMaxSec=300s',
 'docker','run','--rm','--pull=never','--network=none','--name',unit,
 '--gpus','all','--memory=64g','--memory-swap=64g','--cpuset-cpus=0-7','--cpus=8',
 '--shm-size=1g','-e','OMP_NUM_THREADS=4','-e','OPENBLAS_NUM_THREADS=4','-e','MKL_NUM_THREADS=4',
 '-e','CUDA_VISIBLE_DEVICES=0','-e','NVIDIA_VISIBLE_DEVICES=all',
 '-v','/home/derrick/aerobeat-asset-pilot:/w','-w','/w',
 'sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555',
 'bash','-c','while [ ! -f /w/reference-glove-cleanup-005/results/admitted ]; do sleep 0.1; done; exec blender -b -t 4 --python-exit-code 1 --python /w/reference-glove-cleanup-005/scripts/ghosts-r7-reference-glove.py -- cleanup --source /w/reference-glove-inspect-002/raw-views/glove-source.blend --envelope /w/reference-glove-cleanup-005/scripts/fist-posed-hand-design-envelope.json --cuff-variants --output /w/reference-glove-cleanup-005/cleanup-005']
(out/'command.json').write_text(json.dumps(command,indent=2)+'\n')
log=(out/'run.log').open('w');start=time.monotonic();start_wall=time.time()
proc=subprocess.Popen(command,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
seen_tids=set();seen_pids=set();groups=set();admitted=False;stop=None
failure=None;read_failure=None;terminal_races=[]
native_owned='/user.slice/user-1000.slice/user@1000.service/app.slice/'+unit+'.service'
class TerminalReadRace(Exception):
 pass

def owned_read(path, *, label, cg=None, pid=None):
 # Only these read_text operations can recognize terminal ENOENT. Neither query
 # failures nor missing controller files in an existing root are excused.
 global read_failure
 path=Path(path)
 try:
  return path.read_text()
 except FileNotFoundError as exc:
  record={'attemptedPath':str(path),'exceptionPath':exc.filename,
          'exception':repr(exc),'traceback':traceback.format_exc(),
          'kind':label,'cgroup':cg,'pid':pid,'elapsed':time.monotonic()-start}
  root=Path('/sys/fs/cgroup'+cg) if cg is not None else Path('/proc/'+str(pid))
  path_owned=(cg in groups and path.is_relative_to(root) and
              path.name in {'memory.max','memory.swap.max','memory.current',
                            'memory.swap.current','cpuset.cpus.effective','cpu.max',
                            'cgroup.threads','cgroup.procs'}) if cg is not None else (
              pid in seen_pids and path==root/'cgroup')
  filename_matches=exc.filename is not None and Path(exc.filename)==path
  rc=proc.poll()
  if path_owned and filename_matches and not root.exists() and rc is None:
   try:rc=proc.wait(timeout=.5)
   except subprocess.TimeoutExpired:rc=None
  vanished=not root.exists()
  recognized=bool(path_owned and filename_matches and rc is not None and vanished)
  record.update(launcherExitCode=rc,targetRoot=str(root),targetVanished=vanished,
                recognizedTerminalRace=recognized)
  with (out/'read-errors.jsonl').open('a') as errors:
   errors.write(json.dumps(record)+'\n');errors.flush()
  if recognized:
   terminal_races.append(record)
   raise TerminalReadRace() from exc
  read_failure=record
  raise

def inspect_group(label,cg):
 # Native root is exact; Docker root comes only from the owned container PID.
 assert (cg==native_owned if label=='native' else
         re.fullmatch(r'/system.slice/docker-[0-9a-f]{64}\.scope',cg))
 groups.add(cg)  # Retain even a partially inspected group for final return.
 root=Path('/sys/fs/cgroup'+cg)
 names=('memory.max','memory.swap.max','memory.current','memory.swap.current','cpuset.cpus.effective','cpu.max')
 limits={n:owned_read(root/n,label=label,cg=cg).strip() for n in names}
 tids=set()
 for f in root.rglob('cgroup.threads'):
  found={int(t) for t in owned_read(f,label=label,cg=cg).split()}
  tids.update(found);seen_tids.update(found)
 affinities={}
 for tid in tids:
  try:affinities[tid]=sorted(os.sched_getaffinity(tid))
  except ProcessLookupError:pass
 pids=set()
 for f in root.rglob('cgroup.procs'):
  found={int(t) for t in owned_read(f,label=label,cg=cg).split()}
  pids.update(found);seen_pids.update(found)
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
   # Enforce even if this sampling pass subsequently loses an owned read.
   if sample['availableDrop']>limit:raise RuntimeError('64GiB host MemAvailable drop hard stop')
   if sample['elapsed']>=270:raise RuntimeError('270 second watchdog')
   sample['gpu']=query(['nvidia-smi','--query-compute-apps=pid,process_name,used_memory','--format=csv,noheader'])
   sample['groups']=[]
   try:
    native=query(['systemctl','--user','show',unit,'-p','ControlGroup','--value'])
    if native:
     assert native==native_owned
     groups.add(native)
     if Path('/sys/fs/cgroup'+native).exists():sample['groups'].append(inspect_group('native',native))
    pid=query(['docker','inspect','--format','{{.State.Pid}}',unit])
    if pid and int(pid)>0:
     pid=int(pid);seen_pids.add(pid)
     cg=owned_read(Path('/proc/'+str(pid)+'/cgroup'),label='docker-process',pid=pid).split('0::',1)[1].strip()
     sample['groups'].append(inspect_group('docker',cg))
   except TerminalReadRace:
    break  # Never write an incomplete sample or use it for admission.
   live.write(json.dumps(sample)+'\n');live.flush()
   if sample['availableDrop']>limit:raise RuntimeError('64GiB host MemAvailable drop hard stop')
   if sample['elapsed']>=270:raise RuntimeError('270 second watchdog')
   if not admitted and {g['kind'] for g in sample['groups']}=={'native','docker'}:
    assert all(g['threadAffinities'] for g in sample['groups'])
    (out/'admitted').write_text(str(time.time())+'\n');admitted=True
   time.sleep(.5)
except BaseException as exc:
 stop=repr(exc)
 failure={'exception':stop,'exceptionPath':getattr(exc,'filename',None),
          'traceback':traceback.format_exc(),'elapsed':time.monotonic()-start,
          'ownedRead':read_failure}
finally:
 if proc.poll() is None:
  subprocess.run(['docker','stop','--time','5',unit],capture_output=True)
  subprocess.run(['systemctl','--user','stop',unit],capture_output=True)
  try:proc.wait(timeout=15)
  except subprocess.TimeoutExpired:
   os.killpg(proc.pid,9);proc.wait()
 log.close()
 subprocess.run(['systemctl','--user','stop',unit],capture_output=True)
 state=query(['systemctl','--user','show',unit,'-p','ActiveState','-p','SubState','-p','MainPID','-p','Result','-p','ControlGroup'])
 (out/'unit-after.txt').write_text(state+'\n')
 gpu=query(['nvidia-smi','--query-compute-apps=pid,process_name,used_memory','--format=csv,noheader'])
 container=subprocess.run(['docker','inspect',unit],capture_output=True).returncode==0
 live_tids=[t for t in seen_tids if Path('/proc/'+str(t)).exists()]
 live_pids=[p for p in seen_pids if Path('/proc/'+str(p)).exists()]
 remaining=[g for g in groups if Path('/sys/fs/cgroup'+g).exists()]
 physical=admitted and not container and not gpu and not live_tids and not live_pids and not remaining
 result={'startTime':start_wall,'endTime':time.time(),'seconds':time.monotonic()-start,'exitCode':proc.returncode,'stopReason':stop,'failure':failure,'recognizedTerminalReadRaces':terminal_races,'admittedBeforeBlender':admitted,'observedTIDs':len(seen_tids),'liveTIDs':live_tids,'livePIDs':live_pids,'remainingCgroups':remaining,'containerRemains':container,'gpuAfter':gpu,'physicalReturn':physical,'memoryAfter':mem()}
 (out/'result.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
 if not physical:raise SystemExit('Physical return incomplete')
 if stop:raise SystemExit(stop)
 raise SystemExit(proc.returncode)
PY
