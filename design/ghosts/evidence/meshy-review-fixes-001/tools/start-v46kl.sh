#!/usr/bin/env bash
# v46kl live authoring session. CPU/RAM split agreed with Spark-B prebake owner.
set -euo pipefail
R=$HOME/aerobeat-solo-equipment-001
p=$R/blender-pinned
if systemctl --user is-active --quiet aerobeat-v46kl-bpy.service; then
  echo 'Owned v46kl Blender session is already active'
  exit 0
fi
systemd-run --user --collect --unit=aerobeat-v46kl-bpy \
  -p AllowedCPUs=8-11 -p CPUAffinity=8-11 -p MemoryMax=24G -p MemorySwapMax=0 \
  -p KillMode=control-group -p TimeoutStopSec=10s -p RuntimeMaxSec=8h \
  --working-directory="$R" \
  /usr/bin/env SOLO_Q="$R/queue" \
  "LD_LIBRARY_PATH=$p/usr/lib:$p/usr/lib/aarch64-linux-gnu:$p/usr/lib/aarch64-linux-gnu/pulseaudio:$p/usr/lib/aarch64-linux-gnu/blas:$p/usr/lib/aarch64-linux-gnu/lapack" \
  "PYTHONPATH=$p/usr/lib/python3/dist-packages" \
  "BLENDER_SYSTEM_SCRIPTS=$p/usr/share/blender/scripts" \
  "BLENDER_SYSTEM_DATAFILES=$p/usr/share/blender/datafiles" \
  OMP_NUM_THREADS=4 CUDA_VISIBLE_DEVICES= \
  "$p/usr/bin/blender" -b -t 4 --factory-startup --python "$R/bpyserver.py"
