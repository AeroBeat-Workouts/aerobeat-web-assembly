#!/usr/bin/env bash
# HELD. Run ONLY after explicit parent bounded Meshy GO + fitted files + fresh registry.
set -euo pipefail
cd /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate
control=design/ghosts/evidence/meshy-trial-001/runtime-fit-001/control
remote=/home/derrick/meshy-runtime-fit-001
: "${AEROBEAT_COMPUTE_START_AT:?Assigned window start required}"
: "${AEROBEAT_COMPUTE_STOP_AT:?Assigned window stop required}"
: "${AEROBEAT_MESHY_FAKE_VIDEO:?Existing local Y4M fixture required for D host path}"
test -s "$AEROBEAT_MESHY_FAKE_VIDEO"
launch_attempted=0
startup_exit(){
 code=$?
 trap - EXIT
 if [ "$code" -ne 0 ] && [ "$launch_attempted" -eq 1 ]; then
  # A failed readiness/launch must not leave our D workload behind until timeout.
  set +e
  ssh -o BatchMode=yes dgx-spark-d systemctl --user stop meshy-runtime-fit-001.service
  rsync -a --include='*.json' --include='*.log' --include='browser-endpoint.txt' --exclude='*' "dgx-spark-d:$remote/" "$control/"
 fi
 exit "$code"
}
trap startup_exit EXIT
sha256sum -c "$control/build-sha256.txt"
# Fresh root/unit/ports + actual memory/disk/GPU admission AT LOAD, never a replay.
ssh -o BatchMode=yes dgx-spark-d 'taskset -c 0-7 python3 -' > "$control/admission-at-load.json" <<'PY'
import datetime,json,pathlib,shutil,socket,subprocess
assert socket.gethostname() == 'dgx-spark-d'
root=pathlib.Path('/home/derrick/meshy-runtime-fit-001')
assert not root.exists()
mem={k:int(v.split()[0])*1024 for k,v in (l.split(':',1) for l in pathlib.Path('/proc/meminfo').read_text().splitlines()) if k in ('MemAvailable','SwapFree','SwapTotal')}
assert mem['MemAvailable'] >= 8589934592
assert shutil.disk_usage('/home/derrick').free > 1073741824
ports={}
for port in (37891,37892):
 s=socket.socket();s.settimeout(.2);ports[str(port)]=s.connect_ex(('127.0.0.1',port));s.close();assert ports[str(port)] != 0
unit=subprocess.run(['systemctl','--user','show','meshy-runtime-fit-001.service','-p','LoadState','--value'],capture_output=True,text=True)
assert unit.stdout.strip() == 'not-found'
gpu=subprocess.run(['nvidia-smi','--query-compute-apps=pid,process_name','--format=csv,noheader'],capture_output=True,text=True)
assert gpu.returncode == 0 and not gpu.stdout.strip()
root.mkdir()
print(json.dumps({'host':socket.gethostname(),'recordedAt':datetime.datetime.now().astimezone().isoformat(),'memory':mem,'freeDiskBytes':shutil.disk_usage('/home/derrick').free,'ports':ports,'gpuProcesses':gpu.stdout,'gpuQueryExit':gpu.returncode,'unitLoadState':unit.stdout.strip(),'rootWasAbsent':True}))
PY
scp -q -o BatchMode=yes "$control/browser.cjs" "$control/snapshot.py" "dgx-spark-d:$remote/"
scp -q -o BatchMode=yes "$AEROBEAT_MESHY_FAKE_VIDEO" "dgx-spark-d:$remote/whole-640x360.y4m"
ssh -o BatchMode=yes dgx-spark-d "taskset -c 0-7 sha256sum '$remote/whole-640x360.y4m'; stat -c %s '$remote/whole-640x360.y4m'" > "$control/remote-y4m-byte-match.txt"
python3 - "$control/remote-y4m-byte-match.txt" <<'PY'
import pathlib,sys
lines=pathlib.Path(sys.argv[1]).read_text().splitlines()
assert lines[0].split()[0]=='260c86797bb819550d0755462f6d5e971828da67848a5b2d6aed8207e34c1696'
assert lines[1]=='724044648'
PY
rsync -a --no-owner --no-group dist-meshy-runtime-fit-001/ "dgx-spark-d:$remote/review/"
ssh -o BatchMode=yes dgx-spark-d "cd '$remote/review' && sha256sum -c -" < <(sed -n 's@  dist-meshy-runtime-fit-001/@  @p' "$control/build-sha256.txt") > "$control/remote-build-byte-match.txt"
# Same210s reserve covers launch + native caps + stop/physical return before hard23ET.
python3 - <<'PY'
import datetime,os,time
start=datetime.datetime.fromisoformat(os.environ['AEROBEAT_COMPUTE_START_AT']).timestamp()
stop=datetime.datetime.fromisoformat(os.environ['AEROBEAT_COMPUTE_STOP_AT']).timestamp()
assert datetime.datetime.fromisoformat('2026-12-09T08:00:00-05:00').timestamp() <= start <= time.time() and time.time()+210 < stop
assert stop <= datetime.datetime.fromisoformat('2026-12-09T23:00:00-05:00').timestamp()
PY
launch_attempted=1
ssh -o BatchMode=yes dgx-spark-d systemd-run --user --unit=meshy-runtime-fit-001.service \
 -p RuntimeMaxSec=180 -p TimeoutStopSec=10 -p KillMode=control-group \
 -p MemoryAccounting=yes -p MemoryMax=8G -p MemorySwapMax=0 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 \
 --setenv=AEROBEAT_SPARK_CLAIM_ID=91ba2be1e2f84cefb56bcd9f3097fe83 \
 "--setenv=AEROBEAT_COMPUTE_START_AT=$AEROBEAT_COMPUTE_START_AT" \
 "--setenv=AEROBEAT_COMPUTE_STOP_AT=$AEROBEAT_COMPUTE_STOP_AT" \
 /home/derrick/aerobeat-menu-layouts-round4/node/bin/node "$remote/browser.cjs" "$remote"
# Single bounded readiness wait, never a browser/job retry.
ssh -o BatchMode=yes dgx-spark-d 'taskset -c 0-7 python3 -' <<'PY'
import pathlib,time
endpoint=pathlib.Path('/home/derrick/meshy-runtime-fit-001/browser-endpoint.txt')
for attempt in range(75):
 if endpoint.exists():
  assert endpoint.read_text().strip().startswith('ws://127.0.0.1:37892/')
  break
 time.sleep(.2)
else:
 raise RuntimeError('Single Meshy browser did not become ready within15s; no retry authorized')
PY
