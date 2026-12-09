#!/usr/bin/env bash
# FUTURE command only: separate parent GO + Glove physical return + fresh registry required.
set -euo pipefail
cd /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate
control=design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-001/control
remote=/home/derrick/aerobeat-r7-reference-runtime-fit-001
: "${AEROBEAT_COMPUTE_START_AT:?Assigned window start required}"
: "${AEROBEAT_COMPUTE_STOP_AT:?Assigned window stop required}"
sha256sum -c "$control/build-sha256.txt"
# This admission runs again AT LOAD; creates only our fresh root, never reuses a unit/root.
ssh -o BatchMode=yes dgx-spark-c 'python3 -' > "$control/admission-at-load.json" <<'PY'
import datetime,json,pathlib,shutil,socket,subprocess
assert socket.gethostname() == 'dgx-spark-c'
root=pathlib.Path('/home/derrick/aerobeat-r7-reference-runtime-fit-001')
assert not root.exists()
mem={k:int(v.split()[0])*1024 for k,v in (l.split(':',1) for l in pathlib.Path('/proc/meminfo').read_text().splitlines()) if k in ('MemAvailable','SwapFree','SwapTotal')}
assert mem['MemAvailable'] >= 8589934592
assert shutil.disk_usage('/home/derrick').free > 1073741824
ports={}
for port in (37641,37642):
 s=socket.socket();s.settimeout(.2);ports[str(port)]=s.connect_ex(('127.0.0.1',port));s.close();assert ports[str(port)] != 0
unit=subprocess.run(['systemctl','--user','show','aerobeat-r7-reference-fit-001.service','-p','LoadState','--value'],capture_output=True,text=True)
assert unit.stdout.strip() == 'not-found'
gpu=subprocess.run(['nvidia-smi','--query-compute-apps=pid,process_name','--format=csv,noheader'],capture_output=True,text=True)
assert gpu.returncode == 0 and not gpu.stdout.strip()
root.mkdir()
print(json.dumps({'host':socket.gethostname(),'recordedAt':datetime.datetime.now().astimezone().isoformat(),'memory':mem,'freeDiskBytes':shutil.disk_usage('/home/derrick').free,'ports':ports,'gpuProcesses':gpu.stdout,'unitLoadState':unit.stdout.strip(),'rootWasAbsent':True}))
PY
scp -q -o BatchMode=yes "$control/browser.cjs" "$control/snapshot.py" "dgx-spark-c:$remote/"
rsync -a --no-owner --no-group dist-ghosts-r7-reference-saber-001/ "dgx-spark-c:$remote/review/"
# Actual remote bytes must equal this prepared build; no HTML/favicon/material repair.
ssh -o BatchMode=yes dgx-spark-c "cd '$remote/review' && sha256sum -c -" < <(sed -n 's@  dist-ghosts-r7-reference-saber-001/@  @p' "$control/build-sha256.txt") > "$control/remote-build-byte-match.txt"
# Reserve launch, bounded service shutdown and return time before the hard23ET stop.
python3 - <<'PY'
import datetime,os,time
start=datetime.datetime.fromisoformat(os.environ['AEROBEAT_COMPUTE_START_AT']).timestamp()
stop=datetime.datetime.fromisoformat(os.environ['AEROBEAT_COMPUTE_STOP_AT']).timestamp()
assert start <= time.time() and time.time()+210 < stop
PY
ssh -o BatchMode=yes dgx-spark-c systemd-run --user --unit=aerobeat-r7-reference-fit-001.service \
 -p RuntimeMaxSec=180 -p TimeoutStopSec=10 -p KillMode=control-group \
 -p MemoryAccounting=yes -p MemoryMax=8G -p MemorySwapMax=0 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 \
 --setenv=AEROBEAT_SPARK_CLAIM_ID=f54952b6c61c43f79c91ed2b1958f83a \
 "--setenv=AEROBEAT_COMPUTE_START_AT=$AEROBEAT_COMPUTE_START_AT" \
 "--setenv=AEROBEAT_COMPUTE_STOP_AT=$AEROBEAT_COMPUTE_STOP_AT" \
 /home/derrick/aerobeat-menu-int/node/bin/node "$remote/browser.cjs" "$remote"
# One bounded readiness wait; never relaunches the browser or service.
ssh -o BatchMode=yes dgx-spark-c 'taskset -c 0-7 python3 -' <<'PY'
import pathlib,time
endpoint=pathlib.Path('/home/derrick/aerobeat-r7-reference-runtime-fit-001/browser-endpoint.txt')
for attempt in range(75):
 if endpoint.exists():
  assert endpoint.read_text().strip().startswith('ws://127.0.0.1:37642/')
  break
 time.sleep(.2)
else:
 raise RuntimeError('Single C browser did not become ready within15s; no retry authorized')
PY
