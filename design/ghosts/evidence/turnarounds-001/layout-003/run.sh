#!/usr/bin/env bash
set -euo pipefail
host=dgx-spark-b.tail613fcb.ts.net
root=/home/derrick/aerobeat-equipment-guides-003-r003
code=design/ghosts/evidence/turnarounds-001/layout-003
here=$code/attempt-003
mkdir "$here"
ssh -o BatchMode=yes "$host" "set -e; hostname; test ! -e '$root'; df -h /home/derrick; free -h; nvidia-smi --query-gpu=name --format=csv,noheader; nvidia-smi --query-compute-apps=pid --format=csv,noheader; mkdir '$root'"
scp -q "$code/render.py" "$code/controller.py" "$host:$root/"
scp -q assets/gameplay/0.0.13/flow-saber/flow-saber-v1.glb "$host:$root/saber.glb"
scp -q assets/gameplay/0.0.13/boxing-glove/boxing-glove-v1.glb "$host:$root/glove.glb"
set +e
systemd-run --user --quiet --wait --pipe --collect --unit=turnarounds-003-local-driver -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=8G -p MemorySwapMax=0 -p RuntimeMaxSec=330s -p TimeoutStopSec=10s -p KillMode=control-group ssh -o BatchMode=yes "$host" "taskset -c 8-15 python3 '$root/controller.py'" >"$here/driver.log" 2>&1
rc=$?
set -e
scp -qr "$host:$root/out" "$here/"
systemctl --user show turnarounds-003-local-driver.service -p LoadState -p ActiveState -p MainPID >"$here/local-return.txt" || test "$?" = 1
printf 'LOCAL_DRIVER_COLLECTED; run_exit=%s\n' "$rc" >>"$here/local-return.txt"
exit "$rc"
