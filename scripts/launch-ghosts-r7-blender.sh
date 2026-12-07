#!/usr/bin/env bash
# Spark-B only; parent checkpoint + GO and a fresh registered window required.
# Stage the small R7 repo-relative layout, not the full repository or old outputs.
set -euo pipefail
root=/home/derrick/aerobeat-asset-pilot/ghosts-r7-001
p=/home/derrick/aerobeat-asset-pilot/ghosts-r6-001/blender-pinned
[[ $(hostname -s) == dgx-spark-b ]]
: "${AEROBEAT_COMPUTE_STOP_AT:?Set a fresh absolute future Unix timestamp}"
: "${AEROBEAT_RESOURCE_LOG:?Set a fresh absolute R7 resource-log path}"
[[ $AEROBEAT_RESOURCE_LOG == "$root/"* && ! -e $AEROBEAT_RESOURCE_LOG ]]
remaining=$((AEROBEAT_COMPUTE_STOP_AT - $(date +%s)))
(( remaining > 60 && remaining <= 1800 ))
runtime=$remaining; (( runtime <= 900 )) || runtime=900
watchdog=$((runtime-30)); (( watchdog <= 850 )) || watchdog=850
[[ -x $p/usr/bin/blender && -f $root/scripts/ghosts-r7-reference-blender.py ]]
[[ $(docker image inspect --format '{{.Id}}' sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555) == sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 ]]
# Registry/FLUX physical cleanup/window checks are done by the owner immediately
# before this launch. Retain the unchanged host-memory guard and native caps.
/usr/bin/python3 -c 'from pathlib import Path; v={k:int(x.split()[0])*1024 for k,x in (s.split(":",1) for s in Path("/proc/meminfo").read_text().splitlines())}; print("before", {"used":v["MemTotal"]-v["MemAvailable"],"available":v["MemAvailable"],"swapUsed":v["SwapTotal"]-v["SwapFree"]},flush=True); assert v["MemTotal"]-v["MemAvailable"]<102*2**30 and v["MemAvailable"]>=8*2**30'
if pgrep -x blender; then echo 'Another Blender process exists; refuse' >&2; exit 1; fi
exec systemd-run --user --pipe --wait --unit=aerobeat-r7-neutral003 \
  -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
  -p KillMode=control-group -p TimeoutStopSec=20s -p "RuntimeMaxSec=${runtime}s" \
  --working-directory="$root" \
  /usr/bin/python3 "$root/scripts/ghosts-r5-run-stage.py" \
  --log "$AEROBEAT_RESOURCE_LOG" --timeout "$watchdog" -- \
  /usr/bin/env \
  "LD_LIBRARY_PATH=$p/usr/lib:$p/usr/lib/aarch64-linux-gnu:$p/usr/lib/aarch64-linux-gnu/pulseaudio:$p/usr/lib/aarch64-linux-gnu/blas:$p/usr/lib/aarch64-linux-gnu/lapack" \
  "PYTHONPATH=$p/usr/lib/python3/dist-packages" \
  "BLENDER_SYSTEM_SCRIPTS=$p/usr/share/blender/scripts" \
  "BLENDER_SYSTEM_DATAFILES=$p/usr/share/blender/datafiles" \
  OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=4 MKL_NUM_THREADS=4 \
  CUDA_VISIBLE_DEVICES= NVIDIA_VISIBLE_DEVICES=none \
  "$p/usr/bin/blender" -b -t 4 --python-exit-code 1 \
  --python "$root/scripts/ghosts-r7-reference-blender.py" -- "$@"
