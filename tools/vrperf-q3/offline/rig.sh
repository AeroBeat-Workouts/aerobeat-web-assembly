#!/usr/bin/env bash
cd ~/aerobeat-songprep2/vrperf-q3
export PATH="$HOME/aerobeat-review/node/bin:$PATH" CUDA_VISIBLE_DEVICES="" PLAYWRIGHT_BROWSERS_PATH=$HOME/aerobeat-review/ms-playwright AEROBEAT_IWER=$HOME/aerobeat-latest/iwer.min.js
export VRPERF_PLAYWRIGHT=$HOME/aerobeat-songprep2/wa-wky7j-latest/node_modules/playwright/index.mjs
mkdir -p rig-out; rm -rf "rig-out/$1"
$HOME/aerobeat-review/bin/browser-slot -w 3600 -- timeout ${RIG_TIMEOUT:-1500} nice -n 5 node offline/rig.mjs "$@" > "rig-out/$1.log" 2>&1
echo "rig exit $?" >> "rig-out/$1.log"; grep -E "RIG|REFUSED|STOP|rig athlete|run . |INVALID|Error|theme|rig exit" "rig-out/$1.log" | cut -c1-400
