#!/usr/bin/env bash
# SOURCE PREPARATION ONLY. Same ONE separately authorized C005 check; no browser/retry here.
set -euo pipefail
cd /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate
control=design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-005/control
remote=/home/derrick/aerobeat-r7-reference-runtime-fit-005
node=$(command -v node)
finish(){
 code=$?
 trap - EXIT
 set +e
 ssh -o BatchMode=yes dgx-spark-c systemctl --user stop aerobeat-r7-reference-fit-005.service
 stop_code=$?
 rsync -a --include='*.json' --include='*.log' --include='browser-endpoint.txt' --exclude='*' "dgx-spark-c:$remote/" "$control/"
 copy_code=$?
 "$node" "$control/collect-return.mjs" "$control" > "$control/physical-return-command.log" 2>&1
 return_code=$?
 printf 'driverExit=%s\nstopExit=%s\ncopyExit=%s\nreturnExit=%s\n' "$code" "$stop_code" "$copy_code" "$return_code" > "$control/controller-exits.txt"
 # Preserve original real capture/console/favicon failures; NEVER relabel successful.
 if [ "$code" -ne 0 ]; then exit "$code"; fi
 if [ "$stop_code" -ne 0 ] || [ "$copy_code" -ne 0 ] || [ "$return_code" -ne 0 ]; then exit 1; fi
 exit 0
}
trap finish EXIT
sha256sum -c "$control/build-sha256.txt"
python3 - <<'PY'
import pathlib,socket,subprocess
assert not pathlib.Path('design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-005/production-equipment').exists()
for port in (37681,37682):
 with socket.socket() as s:
  s.settimeout(.2);assert s.connect_ex(('127.0.0.1',port)) != 0
unit=subprocess.run(['systemctl','--user','show','aerobeat-r7-reference-fit-driver-005.service','-p','LoadState','--value'],capture_output=True,text=True)
assert unit.stdout.strip() == 'not-found'
PY
ssh -o BatchMode=yes dgx-spark-c "test -s '$remote/browser-endpoint.txt'"
systemd-run --user --unit=aerobeat-r7-reference-fit-driver-005.service --wait --pipe \
 -p RuntimeMaxSec=150 -p TimeoutStopSec=10 -p KillMode=control-group \
 -p MemoryAccounting=yes -p MemoryMax=8G -p MemorySwapMax=0 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 \
 "-pWorkingDirectory=$PWD" \
 --setenv=AEROBEAT_R7_REFERENCE_PROTOTYPES_ONLY=1 --setenv=AEROBEAT_R7_EQUIPMENT_MODES=both \
 "--setenv=AEROBEAT_R6_ENDPOINT_FILE=$PWD/$control/browser-endpoint.txt" \
 --setenv=AEROBEAT_R6_QA_URL=http://127.0.0.1:37681/ghosts-r5.html \
 "--setenv=AEROBEAT_R7_EQUIPMENT_OUT=$PWD/design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-005/production-equipment" \
 "--setenv=AEROBEAT_R7_EQUIPMENT_REFERENCES=$PWD/dist-ghosts-r7-reference-equipment-005/references" \
 "$node" "$PWD/$control/driver.mjs"
