#!/bin/bash
# usage: qwinter.sh <round> [<round> ...]: klein360w (outputs in ~/.dsh/tmp/pano-winter), then crops + tree bearing per seed.
# The GPU is shared (menu themes Lead, other panorama jobs): every GPU run is wrapped in flock on pano-v2/gpu.lock.
M=~/.dsh/tmp/pano-v2; W=~/.dsh/tmp/pano-winter; P=$M/venv/bin/python
cd $W; export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
for r in "$@"; do
  date +%s > logs/$r.start
  flock ~/.dsh/tmp/pano-v2/gpu.lock $P klein360w.py $r.json > logs/$r.log 2>&1
  for f in out/$r/pano_s*.png; do s=$(basename $f .png); $P crops.py $f out/$r/${s#pano_} >> logs/$r.crops 2>&1; $P bearing.py $f >> logs/$r.crops 2>&1; done
  date +%s > logs/$r.end
done
