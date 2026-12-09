#!/usr/bin/env bash
# FUTURE command only, same ONE parent-authorized check; no browser launch or retry here.
set -euo pipefail
cd /home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate
control=design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-001/control
remote=/home/derrick/aerobeat-r7-reference-runtime-fit-001
node=$(command -v node)
# ALWAYS stop our named C service on exit, including driver/source/browser failure.
finish(){
 code=$?
 trap - EXIT
 set +e
 ssh -o BatchMode=yes dgx-spark-c systemctl --user stop aerobeat-r7-reference-fit-001.service
 stop_code=$?
 rsync -a --include='*.json' --include='*.log' --include='browser-endpoint.txt' --exclude='*' "dgx-spark-c:$remote/" "$control/"
 copy_code=$?
 "$node" "$control/collect-return.mjs" "$control" > "$control/physical-return-command.log" 2>&1
 return_code=$?
 printf 'driverExit=%s\nstopExit=%s\ncopyExit=%s\nreturnExit=%s\n' "$code" "$stop_code" "$copy_code" "$return_code" > "$control/controller-exits.txt"
 # Preserve an actual capture error; never turn a favicon failure into success.
 if [ "$code" -ne 0 ]; then exit "$code"; fi
 if [ "$stop_code" -ne 0 ] || [ "$copy_code" -ne 0 ] || [ "$return_code" -ne 0 ]; then exit 1; fi
 exit 0
}
trap finish EXIT
sha256sum -c "$control/build-sha256.txt"
# Do not collide with any existing local listener or replay an output directory.
python3 - <<'PY'
import pathlib,socket
assert not pathlib.Path('design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-001/production-equipment').exists()
for port in (37641,37642):
 with socket.socket() as s:
  s.settimeout(.2);assert s.connect_ex(('127.0.0.1',port)) != 0
PY
ssh -o BatchMode=yes dgx-spark-c "test -s '$remote/browser-endpoint.txt'"
systemd-run --user --unit=aerobeat-r7-reference-fit-driver-001.service --wait --pipe \
 -p RuntimeMaxSec=150 -p TimeoutStopSec=10 -p KillMode=control-group \
 -p MemoryAccounting=yes -p MemoryMax=8G -p MemorySwapMax=0 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 \
 "-pWorkingDirectory=$PWD" \
 --setenv=AEROBEAT_R7_REFERENCE_PROTOTYPES_ONLY=1 --setenv=AEROBEAT_R7_EQUIPMENT_MODES=flow \
 "--setenv=AEROBEAT_R6_ENDPOINT_FILE=$PWD/$control/browser-endpoint.txt" \
 --setenv=AEROBEAT_R6_QA_URL=http://127.0.0.1:37641/ghosts-r5.html \
 "--setenv=AEROBEAT_R7_EQUIPMENT_OUT=$PWD/design/ghosts/evidence/round7-reference-equipment-001/runtime-fit-001/production-equipment" \
 "--setenv=AEROBEAT_R7_EQUIPMENT_REFERENCES=$PWD/dist-ghosts-r7-reference-saber-001/references" \
 "$node" "$PWD/$control/driver.mjs"
