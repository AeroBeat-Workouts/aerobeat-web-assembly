#!/usr/bin/env bash
# Start only after explicit Center GO and a NEW live Coordinator-owned claim.
set -euo pipefail
: "${AEROBEAT_SPARK_CLAIM_ID:?Coordinator live assigned claim ID required}"
: "${AEROBEAT_COMPUTE_START_AT:?Assigned offset start required}"
: "${AEROBEAT_COMPUTE_STOP_AT:?Assigned offset stop required}"
start=$(date -d "$AEROBEAT_COMPUTE_START_AT" +%s)
stop=$(date -d "$AEROBEAT_COMPUTE_STOP_AT" +%s)
now=$(date +%s)
(( now >= start && now < stop - 180 )) || { echo 'Outside assigned window; no remote work'; exit 77; }
host=dgx-spark-c.tail613fcb.ts.net
root=/home/derrick/aerobeat-ghosts-xke31-20261204-r2
helpers=$(dirname "${BASH_SOURCE[0]}")
ssh -o BatchMode=yes "$host" 'test "$(hostname -s)" = dgx-spark-c && mkdir -p /home/derrick/aerobeat-ghosts-xke31-20261204-r2 && /home/derrick/aerobeat-menu-int/node/bin/node --version && test -x /home/derrick/aerobeat-menu-int/.cache/ms-playwright/chromium-1234/chrome-linux/chrome'
scp -q -o BatchMode=yes "$helpers/spark-ghosts-review-browser.cjs" "$host:$root/browser.cjs"
remaining=$(( stop - $(date +%s) - 5 ))
printf -v command 'systemd-run --user --pipe --wait --collect --unit=aerobeat-ghosts-xke31-review-r2 --property=MemoryMax=8589934592 --property=MemorySwapMax=0 --property=KillMode=control-group --property=RuntimeMaxSec=%ss --setenv=PATH=/home/derrick/aerobeat-menu-int/node/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin --setenv=DBUS_SESSION_BUS_ADDRESS=disabled --setenv=AEROBEAT_COMPUTE_START_AT=%q --setenv=AEROBEAT_COMPUTE_STOP_AT=%q taskset -c 0-7 /home/derrick/aerobeat-menu-int/node/bin/node %q %q' "$remaining" "$AEROBEAT_COMPUTE_START_AT" "$AEROBEAT_COMPUTE_STOP_AT" "$root/browser.cjs" "$root"
ssh -o BatchMode=yes "$host" "$command"
