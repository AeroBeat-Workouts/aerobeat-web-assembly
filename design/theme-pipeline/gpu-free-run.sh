#!/usr/bin/env bash
# Runs a command only while the NVIDIA GPU is free of other compute work (the panorama jobs on cookie
# run as python), so frame-time numbers are not shared with a diffusion run. Waits and retries until
# free for 3 checks in a row (the panorama rounds come in batches with gaps); gives up after MAX_WAIT s.
# Afterwards it checks again: if a python job appeared during the run, the result is discarded (exit 75).
# The run holds the shared cookie GPU lock (GPU_LOCK, default ~/.dsh/tmp/pano-v2/gpu.lock), the same lock
# both Leads' panorama jobs take (flock gpu.lock ...), so no panorama job starts while it measures.
#   design/theme-pipeline/gpu-free-run.sh node design/theme-pipeline/quest2-frame.mjs <target> --out f.json
set -u
MAX_WAIT=${MAX_WAIT:-7200}
busy() { nvidia-smi --query-compute-apps=pid,name --format=csv,noheader 2>/dev/null | grep -q python; }
waited=0; free=0
while [ "$free" -lt 3 ]; do
  if busy; then free=0; echo "gpu-free-run: GPU busy (python compute app), waiting ($waited s)" >&2; sleep 20; waited=$((waited + 20))
  else free=$((free + 1)); sleep 5; waited=$((waited + 5)); fi
  if [ "$waited" -ge "$MAX_WAIT" ]; then echo "gpu-free-run: GPU still busy after $MAX_WAIT s" >&2; exit 74; fi
done
GPU_LOCK=${GPU_LOCK:-$HOME/.dsh/tmp/pano-v2/gpu.lock}
if [ -e "$GPU_LOCK" ]; then flock "$GPU_LOCK" "$@"; else "$@"; fi; status=$?
if busy; then echo "gpu-free-run: a python GPU job started during the run; result discarded" >&2; exit 75; fi
exit $status
