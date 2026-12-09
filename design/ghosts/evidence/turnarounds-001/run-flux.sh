#!/usr/bin/env bash
# Contained image-only pass. Attempt001 used the original version in0194864.
set -euo pipefail
pass=${1:?Supply explicit attempt ID, such as002}
[[ $pass =~ ^[0-9]{3}$ ]]
host=dgx-spark-b.tail613fcb.ts.net
root=/home/derrick/aerobeat-equipment-turnarounds-$pass
here=design/ghosts/evidence/turnarounds-001
ssh_opts=(-o BatchMode=yes -o ConnectTimeout=10)
ssh "${ssh_opts[@]}" "$host" "taskset -c 8-15 python3 - '$root'" <<'PY'
import json,socket,subprocess,sys
from pathlib import Path
assert socket.gethostname()=='dgx-spark-b'
assert not Path(sys.argv[1]).exists(), 'Owned attempt root must be fresh'
assert Path('/home/derrick/aerobeat-remix/klein-4b/model_index.json').is_file()
mem={k:int(v.split()[0])*1024 for k,v in (line.split(':',1) for line in Path('/proc/meminfo').read_text().splitlines())}
assert mem['MemAvailable'] >= 72*2**30
assert not subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip()
for unit in ['turnarounds-001-api.service','turnarounds-001-generate.service']:
 p=subprocess.run(['systemctl','--user','show',unit,'-p','LoadState','-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
 assert 'ActiveState=inactive' in p.stdout and 'MainPID=0' in p.stdout, (unit,p.stdout,p.stderr)
print(json.dumps({'host':socket.gethostname(),'availableBytes':mem['MemAvailable'],'gpuEmpty':True,'freshRoot':True}))
PY
ssh "${ssh_opts[@]}" "$host" "mkdir -p '$root/references'"
scp -q "${ssh_opts[@]}" scripts/generate-equipment-turnarounds.py "$here/generation-$pass.json" "$host:$root/"
scp -q "${ssh_opts[@]}" "$here/references/saber-front.png" "$here/references/glove-front.png" "$host:$root/references/"
if [[ -d "$here/layout-$pass" ]]; then
  scp -qr "${ssh_opts[@]}" "$here/layout-$pass" "$host:$root/"
fi
set +e
systemd-run --user --quiet --wait --pipe --collect --unit=turnarounds-001-driver \
  -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=8G -p MemorySwapMax=0 \
  -p RuntimeMaxSec=330s -p TimeoutStopSec=10s -p KillMode=control-group \
  ssh "${ssh_opts[@]}" "$host" \
  "systemd-run --user --quiet --wait --pipe --collect --unit=turnarounds-001-generate \
    -p AllowedCPUs=8-15 -p CPUAffinity=8-15 -p MemoryMax=64G -p MemorySwapMax=0 \
    -p RuntimeMaxSec=300s -p TimeoutStopSec=10s -p KillMode=control-group \
    --setenv=OMP_NUM_THREADS=8 --setenv=MKL_NUM_THREADS=8 --setenv=OPENBLAS_NUM_THREADS=8 \
    --setenv=TOKENIZERS_PARALLELISM=false --setenv=HF_HUB_OFFLINE=1 --setenv=TRANSFORMERS_OFFLINE=1 \
    /home/derrick/aerobeat-remix/venv/bin/python '$root/generate-equipment-turnarounds.py' \
    '$root/generation-$pass.json' '$root/raw-$pass'" 2>&1 | tee "$here/run-$pass.log"
run_exit=${PIPESTATUS[0]}
set -e
printf 'ACTUAL_GENERATION_EXIT=%s\n' "$run_exit"
ssh "${ssh_opts[@]}" "$host" "taskset -c 8-15 python3 - '$root' '$pass'" <<'PY'
import json,socket,subprocess,sys,time
from pathlib import Path
root=Path(sys.argv[1]);attempt=sys.argv[2]
audit=json.loads((root/f'raw-{attempt}/containment.json').read_text())
pids=[int(p) for p in audit['seen']];tids=sorted({tid for ts in audit['seen'].values() for tid in ts})
alivePids=[p for p in pids if Path('/proc',str(p)).exists()]
aliveTids=[t for t in tids if Path('/proc',str(t)).exists()]
p=subprocess.run(['systemctl','--user','show','turnarounds-001-generate.service','-p','LoadState','-p','ActiveState','-p','MainPID'],text=True,capture_output=True)
gpu=subprocess.check_output(['nvidia-smi','--query-compute-apps=pid','--format=csv,noheader'],text=True).strip()
scope=Path('/sys/fs/cgroup'+audit['group']).exists()
ok=not alivePids and not aliveTids and not scope and not gpu and 'MainPID=0' in p.stdout and 'ActiveState=inactive' in p.stdout
result={'recordedAt':time.time(),'host':socket.gethostname(),'physicalReturn':ok,'unit':p.stdout,'observedPids':pids,'observedTidCount':len(tids),'alivePids':alivePids,'aliveTids':aliveTids,'scopeExists':scope,'gpuProcesses':gpu,'generationError':audit['error'],'memoryPeakBytes':audit.get('memoryPeakBytes'),'results':audit.get('results')}
(root/f'physical-return-{attempt}.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result));assert ok
PY
scp -q "${ssh_opts[@]}" "$host:$root/physical-return-$pass.json" "$here/"
scp -qr "${ssh_opts[@]}" "$host:$root/raw-$pass" "$here/"
systemctl --user show turnarounds-001-driver.service -p LoadState -p ActiveState -p MainPID || test "$?" = 1
printf 'FULL_REMOTE_RETURN_RECORDED; LOCAL_DRIVER_COLLECTED; NO_IMAGE_ANALYSIS_IN_THIS_CONTROLLER\n'
exit "$run_exit"
