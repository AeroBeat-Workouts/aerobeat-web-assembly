#!/usr/bin/env bash
# Runs a command only while the NVIDIA GPU is free of other compute work (panorama jobs run as python),
# so frame-time numbers are not shared with a diffusion run. Use it on the GPU machine the Coordinator
# assigned. Waits and retries until free for 3 checks in a row (panorama rounds come in batches with gaps);
# gives up after MAX_WAIT s. Afterwards it checks again: if a python job appeared during the run, the
# result is discarded (exit 75).
# GPU_LOCK (required, no default): the lock file every GPU job on that machine takes (flock "$GPU_LOCK" ...).
# Agree it with the Coordinator when the GPU is assigned. The run holds it, so no panorama job starts
# while it measures.
#   GPU_LOCK=<lock file> design/theme-pipeline/gpu-free-run.sh node design/theme-pipeline/quest2-frame.mjs <target> --out f.json
set -u
if [ -z "${GPU_LOCK:-}" ]; then
  echo "gpu-free-run: set GPU_LOCK to the GPU lock file for this machine (agree it with the Coordinator)" >&2; exit 2
fi
MAX_WAIT=${MAX_WAIT:-7200}
busy() { nvidia-smi --query-compute-apps=pid,name --format=csv,noheader 2>/dev/null | grep -q python; }
waited=0; free=0
while [ "$free" -lt 3 ]; do
  if busy; then free=0; echo "gpu-free-run: GPU busy (python compute app), waiting ($waited s)" >&2; sleep 20; waited=$((waited + 20))
  else free=$((free + 1)); sleep 5; waited=$((waited + 5)); fi
  if [ "$waited" -ge "$MAX_WAIT" ]; then echo "gpu-free-run: GPU still busy after $MAX_WAIT s" >&2; exit 74; fi
done
mkdir -p "$(dirname "$GPU_LOCK")"
flock "$GPU_LOCK" "$@"; status=$?
if busy; then echo "gpu-free-run: a python GPU job started during the run; result discarded" >&2; exit 75; fi
exit $status
