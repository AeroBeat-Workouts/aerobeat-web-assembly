#!/usr/bin/env bash
# Run ON Spark B, only after the artist/Coordinator opens the single-workload window.
# This file prepares no art; remaining arguments are ordinary Blender arguments.
set -euo pipefail
root=/home/derrick/aerobeat-asset-pilot/ghosts-r6-001
p=$root/blender-pinned
[[ $(hostname -s) == dgx-spark-b ]]
: "${AEROBEAT_COMPUTE_STOP_AT:?Set an absolute future Unix timestamp}"
: "${AEROBEAT_RESOURCE_LOG:?Set a new absolute memory-log path}"
[[ $AEROBEAT_RESOURCE_LOG == "$root/"* && ! -e $AEROBEAT_RESOURCE_LOG ]]
remaining=$((AEROBEAT_COMPUTE_STOP_AT - $(date +%s)))
(( remaining > 0 && remaining <= 1200 ))
[[ $# -gt 0 && -x $p/usr/bin/blender ]]
# No image pull/build/start. The executable and libraries were copied from this pin.
[[ $(docker image inspect --format '{{.Id}}' sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555) == sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 ]]
# Fresh measured host headroom BEFORE any Blender invocation.
/usr/bin/python3 -c 'from pathlib import Path; v={k:int(x.split()[0])*1024 for k,x in (s.split(":",1) for s in Path("/proc/meminfo").read_text().splitlines())}; print("before", {"used":v["MemTotal"]-v["MemAvailable"],"available":v["MemAvailable"],"swapUsed":v["SwapTotal"]-v["SwapFree"]},flush=True); assert v["MemTotal"]-v["MemAvailable"]<102*2**30 and v["MemAvailable"]>=8*2**30'
if pgrep -x blender; then echo 'Another Blender process exists; refuse' >&2; exit 1; fi
# Broader model/workload identity checks and claim/window coordination remain required.
exec systemd-run --user --pipe --wait --unit=aerobeat-r6-pose006 \
  -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
  -p KillMode=control-group -p TimeoutStopSec=20s -p "RuntimeMaxSec=${remaining}s" \
  --working-directory="$root" \
  /usr/bin/python3 "$root/ghosts-r5-run-stage.py" \
  --log "$AEROBEAT_RESOURCE_LOG" --timeout "$remaining" -- \
  /usr/bin/env \
  "LD_LIBRARY_PATH=$p/usr/lib:$p/usr/lib/aarch64-linux-gnu:$p/usr/lib/aarch64-linux-gnu/pulseaudio:$p/usr/lib/aarch64-linux-gnu/blas:$p/usr/lib/aarch64-linux-gnu/lapack" \
  "PYTHONPATH=$p/usr/lib/python3/dist-packages" \
  "BLENDER_SYSTEM_SCRIPTS=$p/usr/share/blender/scripts" \
  "BLENDER_SYSTEM_DATAFILES=$p/usr/share/blender/datafiles" \
  OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=4 MKL_NUM_THREADS=4 \
  CUDA_VISIBLE_DEVICES= NVIDIA_VISIBLE_DEVICES=none \
  "$p/usr/bin/blender" -b -t 4 "$@"
