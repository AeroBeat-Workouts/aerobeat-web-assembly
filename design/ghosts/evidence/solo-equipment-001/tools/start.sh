#!/usr/bin/env bash
set -euo pipefail
R=$HOME/aerobeat-solo-equipment-001; p=$R/blender-pinned
pgrep -x blender && { echo "blender already running"; exit 1; }
systemd-run --user --unit=aerobeat-solo-equip-bpy -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=8G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=10s -p RuntimeMaxSec=4h --working-directory=$R \
 /usr/bin/env SOLO_Q=$R/queue \
 "LD_LIBRARY_PATH=$p/usr/lib:$p/usr/lib/aarch64-linux-gnu:$p/usr/lib/aarch64-linux-gnu/pulseaudio:$p/usr/lib/aarch64-linux-gnu/blas:$p/usr/lib/aarch64-linux-gnu/lapack" \
 "PYTHONPATH=$p/usr/lib/python3/dist-packages" "BLENDER_SYSTEM_SCRIPTS=$p/usr/share/blender/scripts" "BLENDER_SYSTEM_DATAFILES=$p/usr/share/blender/datafiles" \
 OMP_NUM_THREADS=8 CUDA_VISIBLE_DEVICES= \
 $p/usr/bin/blender -b -t 8 --factory-startup --python $R/bpyserver.py
