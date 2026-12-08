#!/usr/bin/env bash
# One approved002-base reconstruction. Prior launchers and results remain read-only.
set -euo pipefail
[[ $(hostname -s) == dgx-spark-b ]]
taskset -pc 0-7 $$ >/dev/null
ROOT=/home/derrick/aerobeat-asset-pilot/ghosts-r7-001
INPUT_DIR="$ROOT/equipment-taper-001/pass-002/actual"
results="$ROOT/remodel-fit-001/pass-001"
unit=aerobeat-r7-remodel-fit-001-pass-001
now=$(date +%s)
(( now >= $(date -d '2026-12-08T19:45:00Z' +%s) ))
(( $(date -d '2026-12-09T04:00:00Z' +%s)-now > 360 ))
[[ ! -e $results ]]; [[ -z $(docker ps -q) ]]
[[ -z $(nvidia-smi --query-compute-apps=pid --format=csv,noheader) ]]
if systemctl --user is-active --quiet "$unit"; then exit 90; fi
if docker inspect "$unit" >/dev/null 2>&1; then exit 91; fi
python3 - <<'PY'
from pathlib import Path
import json,os
m={l.split(':')[0]:int(l.split()[1])*1024 for l in Path('/proc/meminfo').read_text().splitlines()}
assert m['MemTotal']-m['MemAvailable']<102*2**30 and m['MemAvailable']>=8*2**30
assert os.statvfs('/home/derrick/aerobeat-asset-pilot').f_bavail*os.statvfs('/home/derrick/aerobeat-asset-pilot').f_frsize>10*2**30
rows=[]
for p in Path('/proc').iterdir():
 if not p.name.isdigit() or int(p.name) in (os.getpid(),os.getppid()):continue
 try:cmd=(p/'cmdline').read_bytes().replace(b'\0',b' ').decode(errors='replace')
 except (FileNotFoundError,PermissionError):continue
 if any(x in cmd for x in ('blender -','ghosts-r5-run-stage.py','trellis/infer','inference.py')):rows.append((p.name,cmd))
print('FRESH_PRECALL_HELPERS',json.dumps(rows));assert not rows
print('MEMORY',json.dumps(m))
PY
mkdir -p "$ROOT/remodel-fit-001";mkdir "$results"
sha256sum "$ROOT/scripts/ghosts-r7-forearm-remodel.py" "$ROOT/scripts/ghosts-r7-forearm-taper.py" "$ROOT/scripts/ghosts-r7-trellis-pose-export.py" "$ROOT/scripts/ghosts-r7-hand-morphs.py" "$INPUT_DIR/character.blend" "$INPUT_DIR/high.glb" "$INPUT_DIR/low.glb" >"$results/identities.sha256"
cp "$ROOT/scripts/ghosts-r7-forearm-remodel.py" "$results/executed-source.py"
cp "$ROOT/scripts/ghosts-r7-trellis-pose-export.py" "$results/executed-adapter.py"
cp "$ROOT/scripts/ghosts-r7-hand-morphs.py" "$results/executed-morphs.py"
cp "$0" "$results/executed-launch.sh"
ss -ltnp >"$results/ports-before.txt"
observer=''
cleanup() {
 docker stop --time 15 "$unit" >/dev/null 2>&1 || true
 systemctl --user stop "$unit" >/dev/null 2>&1 || true
 if [[ -n $observer ]]; then kill "$observer" 2>/dev/null || true;wait "$observer" 2>/dev/null || true;fi
}
trap cleanup EXIT
observe() {
 while [[ ! -e $results/call.done ]]; do
  python3 - "$unit" >>"$results/live-threads.jsonl" <<'PY'
import json,os,subprocess,sys,time
from pathlib import Path
unit=sys.argv[1];roots=[]
def query(command):
 try:return subprocess.check_output(command,text=True,stderr=subprocess.DEVNULL,timeout=2).strip()
 except (subprocess.CalledProcessError,subprocess.TimeoutExpired):return ''
cg=query(['systemctl','--user','show',unit,'-p','ControlGroup','--value'])
if cg:roots.append(('native',cg))
pid=query(['docker','inspect','--format','{{.State.Pid}}',unit])
try:
 if pid and int(pid)>0:roots.append(('docker',Path('/proc/'+pid+'/cgroup').read_text().split('0::',1)[1].strip()))
except FileNotFoundError:pass
print(json.dumps({'time':time.time(),'rootsFound':[x[0] for x in roots]}),flush=True)
for label,cg in roots:
 root=Path('/sys/fs/cgroup'+cg);masks={};exited=[]
 try:
  limits={name:(root/name).read_text().strip() for name in ('memory.max','memory.swap.max','memory.current','memory.swap.current','cpuset.cpus.effective')}
  tids={int(t) for path in root.rglob('cgroup.threads') for t in path.read_text().split()}
 except FileNotFoundError:continue
 for tid in tids:
  try:masks[tid]=sorted(os.sched_getaffinity(tid))
  except ProcessLookupError:exited.append(tid)
 print(json.dumps({'time':time.time(),'kind':label,'cgroup':cg,'limits':limits,'threadAffinities':masks,'exitedBeforeAffinityRead':exited}),flush=True)
 if masks:
  assert all(set(mask)<=set(range(8)) for mask in masks.values())
  assert limits['memory.max']=='34359738368' and limits['memory.swap.max']=='0'
PY
  sleep .25
 done
}
observe & observer=$!
date -Iseconds >"$results/start.txt"
systemd-run --user --pipe --wait --unit="$unit" \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log "$results/memory.jsonl" --timeout 270 --container "$unit" -- \
 docker run --rm --pull=never --network=none --name "$unit" \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -e CUDA_VISIBLE_DEVICES= -e NVIDIA_VISIBLE_DEVICES=none \
 -v "$ROOT:/repo:ro" -v "$INPUT_DIR:/input:ro" -v "$results:/results" -w /repo \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /repo/scripts/ghosts-r7-forearm-remodel.py -- \
 --input /input/character.blend --out /results/actual >"$results/run.log" 2>&1 &
run=$!;status=0;wait "$run" || status=$?
printf '%s\n' "$status" >"$results/native-exit.txt";touch "$results/call.done"
wait "$observer" || true;observer='';cleanup
{
 date -Iseconds
 systemctl --user show "$unit" -p ActiveState -p SubState -p MainPID -p Result -p ControlGroup || true
 docker ps --format '{{.ID}} {{.Names}} {{.Status}}'
 if docker inspect "$unit" >/dev/null 2>&1;then printf 'OWNED_CONTAINER_REMAINS\n';else printf 'OWNED_CONTAINER_ABSENT\n';fi
 nvidia-smi --query-compute-apps=pid,process_name,used_memory --format=csv,noheader
} >"$results/cleanup.txt" 2>&1
ss -ltnp >"$results/ports-after.txt"
python3 - "$results" "$unit" <<'PY'
import json,subprocess,sys,time
from pathlib import Path
p=Path(sys.argv[1]);unit=sys.argv[2]
rows=[json.loads(s) for s in (p/'live-threads.jsonl').read_text().splitlines()]
active=[r for r in rows if r.get('threadAffinities')]
tids={int(t) for r in active for t in r['threadAffinities']}
groups={r['cgroup'] for r in active}
live=[t for t in tids if Path('/proc/'+str(t)).exists()]
cgroups=[g for g in groups if Path('/sys/fs/cgroup'+g).exists()]
def query(cmd):return subprocess.run(cmd,text=True,capture_output=True)
container=query(['docker','inspect',unit]).returncode==0
gpu=query(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader']).stdout.strip()
main=query(['systemctl','--user','show',unit,'-p','MainPID','--value']).stdout.strip()
contained=bool(active) and all(all(set(a)<=set(range(8)) for a in r['threadAffinities'].values()) and r['limits']['memory.max']=='34359738368' and r['limits']['memory.swap.max']=='0' and r['limits']['memory.swap.current']=='0' for r in active)
result={'time':time.time(),'observedTIDs':len(tids),'activeSamples':len(active),'allSamplesContained':contained,'liveObservedTIDs':live,'remainingCgroups':cgroups,'containerRemains':container,'gpuPIDs':gpu,'mainPID':main,'physicalReturn':contained and not live and not cgroups and not container and not gpu and main in ('','0')}
(p/'physical-return.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result));assert result['physicalReturn']
PY
printf 'FOREARM_NATIVE_EXIT=%s\n' "$status";tail -20 "$results/run.log";tail -12 "$results/cleanup.txt"
exit "$status"
