#!/usr/bin/env bash
# Reuse the proven image-only wrapper/native envelope, with ORIGINAL B as its only input.
set -euo pipefail
host=dgx-spark-b.tail613fcb.ts.net
root=/home/derrick/aerobeat-rendered-turntables-003-front-001
here=design/ghosts/evidence/turntables-003
opts=(-o BatchMode=yes -o ConnectTimeout=10)
ssh "${opts[@]}" "$host" "python3 - '$root'" <<'PY'
import json,socket,subprocess,sys
from pathlib import Path
assert socket.gethostname()=='dgx-spark-b'
assert not Path(sys.argv[1]).exists(), 'Fresh attempt only; no implicit retry'
m={k:int(v.split()[0])*1024 for k,v in (s.split(':',1) for s in Path('/proc/meminfo').read_text().splitlines())}
assert m['MemAvailable']>=72*2**30
assert not subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip()
p=subprocess.run(['systemctl','--user','show','turnarounds-001-generate.service','-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
assert 'ActiveState=inactive' in p.stdout and 'MainPID=0' in p.stdout,p.stdout
print(json.dumps({'host':socket.gethostname(),'availableBytes':m['MemAvailable'],'baselineSwapBytes':m['SwapTotal']-m['SwapFree'],'gpuEmpty':True}))
PY
ssh "${opts[@]}" "$host" "mkdir -p '$root/references'"
scp -q "${opts[@]}" scripts/generate-equipment-turnarounds.py "$here/ghost-front-001.json" "$host:$root/"
scp -q "${opts[@]}" design/ghosts/concepts/round3/b-contour-flow.png "$host:$root/references/concept-b-flow.png"
set +e
systemd-run --user --quiet --wait --pipe --collect --unit=turntables-003-front-driver \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=1G -p MemorySwapMax=0 \
 -p RuntimeMaxSec=330s -p TimeoutStopSec=10s -p KillMode=control-group \
 ssh "${opts[@]}" "$host" \
 "systemd-run --user --quiet --wait --pipe --collect --unit=turnarounds-001-generate \
 -p AllowedCPUs=8-15 -p CPUAffinity=8-15 -p MemoryMax=64G -p MemorySwapMax=0 \
 -p RuntimeMaxSec=300s -p TimeoutStopSec=10s -p KillMode=control-group \
 --setenv=OMP_NUM_THREADS=8 --setenv=MKL_NUM_THREADS=8 --setenv=OPENBLAS_NUM_THREADS=8 \
 --setenv=TOKENIZERS_PARALLELISM=false --setenv=HF_HUB_OFFLINE=1 --setenv=TRANSFORMERS_OFFLINE=1 \
 /home/derrick/aerobeat-remix/venv/bin/python '$root/generate-equipment-turnarounds.py' '$root/ghost-front-001.json' '$root/raw-001'" 2>&1 | tee "$here/ghost-front-001.log"
run_exit=${PIPESTATUS[0]}
set -e
printf 'ACTUAL_GENERATION_EXIT=%s\n' "$run_exit"
ssh "${opts[@]}" "$host" "python3 - '$root'" <<'PY'
import json,socket,subprocess,sys,time
from pathlib import Path
root=Path(sys.argv[1]);a=json.loads((root/'raw-001/containment.json').read_text())
pids=[int(p) for p in a['seen']];tids=sorted({t for ts in a['seen'].values() for t in ts})
alivePids=[p for p in pids if Path('/proc',str(p)).exists()];aliveTids=[t for t in tids if Path('/proc',str(t)).exists()]
p=subprocess.run(['systemctl','--user','show','turnarounds-001-generate.service','-p','LoadState','-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
gpu=subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip();scope=Path('/sys/fs/cgroup'+a['group']).exists()
ok=not alivePids and not aliveTids and not scope and not gpu and 'MainPID=0' in p.stdout and 'ActiveState=inactive' in p.stdout
r={'recordedAt':time.time(),'host':socket.gethostname(),'physicalReturn':ok,'unit':p.stdout,'observedPids':pids,'observedTidCount':len(tids),'alivePids':alivePids,'aliveTids':aliveTids,'scopeExists':scope,'gpuProcesses':gpu,'generationError':a['error'],'memoryPeakBytes':a.get('memoryPeakBytes'),'results':a.get('results')}
(root/'physical-return.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r));assert ok
PY
scp -q "${opts[@]}" "$host:$root/physical-return.json" "$here/ghost-front-001-return.json"
scp -qr "${opts[@]}" "$host:$root/raw-001" "$here/ghost-front-001"
systemctl --user show turntables-003-front-driver.service -p LoadState -p ActiveState -p MainPID || test "$?" = 1
printf 'FULL_REMOTE_RETURN_RECORDED; LOCAL_DRIVER_COLLECTED; NO_IMAGE_ANALYSIS_IN_CONTROLLER\n'
exit "$run_exit"
