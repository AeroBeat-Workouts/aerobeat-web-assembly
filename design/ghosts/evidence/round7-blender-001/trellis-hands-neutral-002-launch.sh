#!/usr/bin/env bash
# ONE approved actual002 call, 2026-12-06 parent GO / deadline23:40ET.
set -euo pipefail
[[ $(hostname -s) == dgx-spark-b ]]
taskset -pc 0-7 $$ >/dev/null
ROOT=/home/derrick/aerobeat-asset-pilot/ghosts-r7-001
BODY_DIRECTORY=/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-003
results="$ROOT/trellis-hands-results-002"
unit=aerobeat-r7-trellis-hands-neutral-002
stop=$(date -d '2026-12-07T04:40:00Z' +%s)
(( stop-$(date +%s)>360 ))
[[ ! -e $results ]]; [[ -z $(docker ps -q) ]]
[[ -z $(nvidia-smi --query-compute-apps=pid --format=csv,noheader) ]]
if systemctl --user is-active --quiet "$unit"; then exit 90; fi
if docker inspect "$unit" >/dev/null 2>&1; then exit 91; fi
python3 - <<'PY'
from pathlib import Path
import json,os
m={l.split(':')[0]:int(l.split()[1])*1024 for l in Path('/proc/meminfo').read_text().splitlines()}
assert m['MemTotal']-m['MemAvailable']<102*2**30 and m['MemAvailable']>=8*2**30
rows=[]
for p in Path('/proc').iterdir():
 if not p.name.isdigit() or int(p.name) in (os.getpid(),os.getppid()):continue
 try:cmd=(p/'cmdline').read_bytes().replace(b'\0',b' ').decode(errors='replace')
 except (FileNotFoundError,PermissionError):continue
 if any(x in cmd for x in ('blender -','ghosts-r5-run-stage.py','ghosts-r7-trellis-body.py','ghosts-r7-trellis-volume','trellis/infer','inference.py')):rows.append((p.name,cmd))
print('FRESH_PRECALL_HELPERS',json.dumps(rows));assert not rows
PY
mkdir "$results"
[[ ! -e $results/neutral-002 ]]
sha256sum "$ROOT/scripts/ghosts-r7-trellis-hands-rig.py" "$ROOT/scripts/ghosts-r7-reference-blender.py" "$ROOT/design/ghosts/evidence/round6-standard-001/rigged-006/rig-stage-005.py" "$ROOT/design/ghosts/evidence/round6-standard-001/rigged-006/character.blend" "$BODY_DIRECTORY/high-body.ply" "$BODY_DIRECTORY/low-body.ply" "$BODY_DIRECTORY/geometry.json" >"$results/identities.sha256"
observer=''
cleanup() {
 docker stop --time 15 "$unit" >/dev/null 2>&1 || true
 systemctl --user stop "$unit" >/dev/null 2>&1 || true
 if [[ -n $observer ]]; then kill "$observer" 2>/dev/null || true; wait "$observer" 2>/dev/null || true; fi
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
# Start the same-shell observer BEFORE issuing the one native call.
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
 -v "$ROOT:/repo:ro" -v "$BODY_DIRECTORY:/input:ro" -v "$results:/results" -w /repo \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /repo/scripts/ghosts-r7-trellis-hands-rig.py -- \
 --body-dir /input --left-cut-x 1.300137 --right-cut-x -1.290137 \
 --out /results/neutral-002 >"$results/run.log" 2>&1 &
run=$!;status=0
wait "$run" || status=$?
printf '%s\n' "$status" >"$results/native-exit.txt"
touch "$results/call.done"
wait "$observer" || true;observer=''
cleanup
{
 date -Iseconds
 systemctl --user show "$unit" -p ActiveState -p SubState -p MainPID -p Result -p ControlGroup || true
 docker ps --format '{{.ID}} {{.Names}} {{.Status}}'
 if docker inspect "$unit" >/dev/null 2>&1; then printf 'OWNED_CONTAINER_REMAINS\n'; else printf 'OWNED_CONTAINER_ABSENT\n'; fi
 nvidia-smi --query-compute-apps=pid,process_name,used_memory --format=csv,noheader
 python3 - <<'PY'
from pathlib import Path
import json,os
rows=[]
for p in Path('/proc').iterdir():
 if not p.name.isdigit() or int(p.name) in (os.getpid(),os.getppid()):continue
 try:cmd=(p/'cmdline').read_bytes().replace(b'\0',b' ').decode(errors='replace')
 except (FileNotFoundError,PermissionError):continue
 if any(x in cmd for x in ('blender -','ghosts-r5-run-stage.py','ghosts-r7-trellis-body.py','ghosts-r7-trellis-volume','trellis/infer','inference.py')):rows.append((p.name,cmd))
print('POST_ACTUAL_LOAD_HELPERS',json.dumps(rows));assert not rows
PY
} >"$results/cleanup.txt" 2>&1
printf 'HAND_NATIVE_EXIT=%s\n' "$status"
tail -45 "$results/run.log"
printf '\nPHYSICAL_CLEANUP\n';tail -30 "$results/cleanup.txt"
exit "$status"
