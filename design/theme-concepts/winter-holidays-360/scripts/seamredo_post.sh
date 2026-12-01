#!/bin/bash
# After seamredo.py gen: merge each candidate, unroll, seam sheet at the original joint (raw orientation, joint at S).
# usage: seamredo_post.sh <half_width> <gen1.png> [gen2.png ...]   (run in ~/theme-kit-pano/seamredo)
P=~/aerobeat-splat-pilot/venv/bin/python; hw=$1; shift
for g in "$@"; do b=$(basename $g .png); b=${b#g_}
  $P seamredo.py merge in/W4s16_raw.png $g out/m_$b.png $hw
  $P seamcheck.py out/m_$b.png out/m_${b}_genjoint.jpg > out/m_${b}_genjoint.txt
done
