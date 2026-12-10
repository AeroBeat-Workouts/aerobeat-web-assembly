#!/usr/bin/env bash
# One finite original-only Qwen pose trial. Run only after public-weight preparation returns.
set -euo pipefail
host=dgx-spark-b.tail613fcb.ts.net
root=/home/derrick/aerobeat-rendered-turntables-003-qwen-front-001
here=design/ghosts/evidence/turntables-003
opts=(-o BatchMode=yes -o ConnectTimeout=10)
[[ -f "$here/qwen-model.json" ]]
ssh "${opts[@]}" "$host" "python3 - '$root'" <<'PY'
import json,socket,subprocess,sys
from pathlib import Path
assert socket.gethostname()=='dgx-spark-b'
assert not Path(sys.argv[1]).exists(), 'Fresh attempt only'
m={k:int(v.split()[0])*1024 for k,v in (s.split(':',1) for s in Path('/proc/meminfo').read_text().splitlines())}
assert m['MemAvailable']>=96*2**30
assert not subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip()
for unit in ['turntables-003-qwen-download.service','turntables-003-qwen-front.service']:
 p=subprocess.run(['systemctl','--user','show',unit,'-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
 assert 'ActiveState=inactive' in p.stdout and 'MainPID=0' in p.stdout,(unit,p.stdout)
print(json.dumps({'host':socket.gethostname(),'availableBytes':m['MemAvailable'],'baselineSwapBytes':m['SwapTotal']-m['SwapFree'],'gpuEmpty':True}))
PY
ssh "${opts[@]}" "$host" "mkdir -p '$root'"
scp -q "${opts[@]}" scripts/generate-rendered-ghost-qwen.py "$here/qwen-model.json" "$host:$root/"
scp -q "${opts[@]}" design/ghosts/concepts/round3/b-contour-flow.png "$host:$root/original-concept-b.png"
set +e
systemd-run --user --quiet --wait --pipe --collect --unit=turntables-003-qwen-front-driver \
 -p AllowedCPUs=0-3 -p CPUAffinity=0-3 -p MemoryMax=512M -p MemorySwapMax=0 \
 -p RuntimeMaxSec=930s -p TimeoutStopSec=10s -p KillMode=control-group \
 ssh "${opts[@]}" "$host" \
 "systemd-run --user --quiet --wait --pipe --collect --unit=turntables-003-qwen-front \
 -p AllowedCPUs=0-19 -p CPUAffinity=0-19 -p MemoryMax=96G -p MemorySwapMax=0 \
 -p RuntimeMaxSec=900s -p TimeoutStopSec=10s -p KillMode=control-group \
 --setenv=OMP_NUM_THREADS=20 --setenv=MKL_NUM_THREADS=20 --setenv=OPENBLAS_NUM_THREADS=20 \
 --setenv=TOKENIZERS_PARALLELISM=false --setenv=HF_HUB_OFFLINE=1 --setenv=TRANSFORMERS_OFFLINE=1 \
 /home/derrick/aerobeat-remix/venv/bin/python '$root/generate-rendered-ghost-qwen.py' '$root/qwen-model.json' '$root/original-concept-b.png' '$root/raw'" 2>&1 | tee "$here/qwen-front-001.log"
result=${PIPESTATUS[0]}
set -e
printf 'ACTUAL_QWEN_GENERATION_EXIT=%s\n' "$result"
ssh "${opts[@]}" "$host" "python3 - '$root'" <<'PY'
import json,socket,subprocess,sys,time
from pathlib import Path
root=Path(sys.argv[1]);a=json.loads((root/'raw/containment.json').read_text())
pids=[int(p) for p in a['seen']];tids=sorted({t for ts in a['seen'].values() for t in ts})
alivePids=[p for p in pids if Path('/proc',str(p)).exists()];aliveTids=[t for t in tids if Path('/proc',str(t)).exists()]
p=subprocess.run(['systemctl','--user','show','turntables-003-qwen-front.service','-p','LoadState','-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
gpu=subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip();scope=Path('/sys/fs/cgroup'+a['group']).exists()
ok=not alivePids and not aliveTids and not scope and not gpu and 'MainPID=0' in p.stdout and 'ActiveState=inactive' in p.stdout
r={'recordedAt':time.time(),'host':socket.gethostname(),'physicalReturn':ok,'unit':p.stdout,'observedPids':pids,'observedTidCount':len(tids),'alivePids':alivePids,'aliveTids':aliveTids,'scopeExists':scope,'gpuProcesses':gpu,'generationError':a['error'],'memoryPeakBytes':a.get('memoryPeakBytes'),'results':a.get('results')}
(root/'physical-return.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r));assert ok
PY
scp -q "${opts[@]}" "$host:$root/physical-return.json" "$here/qwen-front-001-return.json"
scp -qr "${opts[@]}" "$host:$root/raw" "$here/qwen-front-001"
systemctl --user show turntables-003-qwen-front-driver.service -p LoadState -p ActiveState -p MainPID
printf 'FULL_REMOTE_RETURN_RECORDED; LOCAL_DRIVER_COLLECTED; NO_IMAGE_ANALYSIS_IN_CONTROLLER\n'
exit "$result"
