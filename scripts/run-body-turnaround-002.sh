#!/usr/bin/env bash
# CPU-only drawing from an EXISTING frozen GLB; no modeling, export or GPU import.
set -euo pipefail
pass=${1:?Supply fresh attempt ID}
[[ $pass =~ ^[0-9]{3}$ ]]
host=dgx-spark-b.tail613fcb.ts.net
root=/home/derrick/aerobeat-body-turnaround-$pass
unit=body-turnaround-$pass
p=design/ghosts/evidence/turnarounds-002-body
opts=(-o BatchMode=yes -o ConnectTimeout=10)
ssh "${opts[@]}" "$host" "taskset -c 8-15 python3 - '$root'" <<'PY'
import json,os,socket,sys
from pathlib import Path
assert socket.gethostname()=='dgx-spark-b'
assert not Path(sys.argv[1]).exists(), 'Fresh owned root required'
mem={k:int(v.split()[0])*1024 for k,v in (l.split(':',1) for l in Path('/proc/meminfo').read_text().splitlines())}
assert mem['MemAvailable']>=16*2**30
print(json.dumps({'host':socket.gethostname(),'availableBytes':mem['MemAvailable'],'cpus':sorted(os.sched_getaffinity(0))}))
PY
ssh "${opts[@]}" "$host" "mkdir '$root'"
scp -q "${opts[@]}" scripts/draw-body-turnaround-002.py "$host:$root/"
scp -q "${opts[@]}" design/ghosts/evidence/opus-single-agent-002/frozen-b72/b72-high.glb "$host:$root/source-guide.glb"
set +e
systemd-run --user --quiet --wait --pipe --collect --unit="$unit-driver" \
  -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=1G -p MemorySwapMax=0 \
  -p RuntimeMaxSec=330s -p TimeoutStopSec=10s -p KillMode=control-group \
  ssh "${opts[@]}" "$host" \
  "systemd-run --user --quiet --wait --pipe --collect --unit='$unit' \
    -p AllowedCPUs=8-15 -p CPUAffinity=8-15 -p MemoryMax=8G -p MemorySwapMax=0 \
    -p RuntimeMaxSec=300s -p TimeoutStopSec=10s -p KillMode=control-group \
    --setenv=OMP_NUM_THREADS=8 --setenv=OPENBLAS_NUM_THREADS=8 \
    /home/derrick/aerobeat-remix/venv/bin/python '$root/draw-body-turnaround-002.py' \
    --source '$root/source-guide.glb' --output '$root/out'" 2>&1 | tee "$p/run-$pass.log"
run_exit=${PIPESTATUS[0]}
set -e
printf 'ACTUAL_DRAW_EXIT=%s\n' "$run_exit"
ssh "${opts[@]}" "$host" "taskset -c 8-15 python3 - '$root' '$unit'" <<'PY'
import json,subprocess,sys,time
from pathlib import Path
root,unit=Path(sys.argv[1]),sys.argv[2]
a=json.loads((root/'out/containment.json').read_text())
pids=[int(p) for p in a['seen']];tids=sorted({t for ts in a['seen'].values() for t in ts})
p=subprocess.run(['systemctl','--user','show',unit+'.service','-p','LoadState','-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
alive_p=[p for p in pids if Path('/proc',str(p)).exists()]
alive_t=[t for t in tids if Path('/proc',str(t)).exists()]
gpu=subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip()
scope=Path(a['group']).exists()
ok=not alive_p and not alive_t and not scope and not gpu and 'MainPID=0' in p.stdout and 'ActiveState=inactive' in p.stdout
r={'recordedAt':time.time(),'physicalReturn':ok,'unit':p.stdout,'seenPids':pids,'seenTidCount':len(tids),'alivePids':alive_p,'aliveTids':alive_t,'scopeExists':scope,'gpuProcesses':gpu,'drawingError':a['error'],'seconds':a['seconds'],'peakRSSKiB':a['peakRSSKiB']}
(root/'out/physical-return.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r));assert ok
PY
scp -qr "${opts[@]}" "$host:$root/out" "$p/render-$pass"
systemctl --user show "$unit-driver.service" -p LoadState -p ActiveState -p MainPID || test "$?" = 1
printf 'FULL_REMOTE_RETURN_RECORDED; LOCAL_DRIVER_COLLECTED; NO_IMAGE_ANALYSIS_IN_CONTROLLER\n'
exit "$run_exit"
