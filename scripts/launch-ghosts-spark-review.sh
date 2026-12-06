#!/usr/bin/env bash
# C4 standing AeroBeat claim; this Lead owns CPU0–7, C19 owns8–15.
# No per-window Center GO. Clean each run physically; only C4 releases the claim.
set -euo pipefail
: "${AEROBEAT_SPARK_CLAIM_ID:?Standing C4 claim ID required}"
[[ "$AEROBEAT_SPARK_CLAIM_ID" == f54952b6c61c43f79c91ed2b1958f83a ]] || { echo 'Wrong standing C4 claim; no remote work'; exit 77; }
: "${AEROBEAT_COMPUTE_START_AT:?Per-run offset start required}"
: "${AEROBEAT_COMPUTE_STOP_AT:?Future absolute per-run watchdog stop required}"
start=$(date -d "$AEROBEAT_COMPUTE_START_AT" +%s)
stop=$(date -d "$AEROBEAT_COMPUTE_STOP_AT" +%s)
now=$(date +%s)
# Caller sets start to launch time and a future absolute stop (e.g.45min).
(( now >= start && now < stop - 180 )) || { echo 'Invalid per-run start/stop or insufficient remaining time; no remote work'; exit 77; }
host=dgx-spark-c.tail613fcb.ts.net
root=/home/derrick/aerobeat-ghosts-ofpsj-20261205-r13
helpers=$(dirname "${BASH_SOURCE[0]}")
ssh -o BatchMode=yes "$host" 'test "$(hostname -s)" = dgx-spark-c && mkdir -p /home/derrick/aerobeat-ghosts-ofpsj-20261205-r13 && /home/derrick/aerobeat-menu-int/node/bin/node --version && test -x /home/derrick/aerobeat-menu-int/.cache/ms-playwright/chromium-1234/chrome-linux/chrome'
scp -q -o BatchMode=yes "$helpers/spark-ghosts-review-browser.cjs" "$host:$root/browser.cjs"
remaining=$(( stop - $(date +%s) - 5 ))
printf -v command 'systemd-run --user --pipe --wait --collect --unit=aerobeat-ghosts-ofpsj-round4-r13 --property=AllowedCPUs=0-7 --property=MemoryMax=8589934592 --property=MemorySwapMax=0 --property=KillMode=control-group --property=RuntimeMaxSec=%ss --setenv=PATH=/home/derrick/aerobeat-menu-int/node/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin --setenv=DBUS_SESSION_BUS_ADDRESS=disabled --setenv=AEROBEAT_SPARK_CLAIM_ID=%q --setenv=AEROBEAT_COMPUTE_START_AT=%q --setenv=AEROBEAT_COMPUTE_STOP_AT=%q taskset -c 0-7 /home/derrick/aerobeat-menu-int/node/bin/node %q %q' "$remaining" "$AEROBEAT_SPARK_CLAIM_ID" "$AEROBEAT_COMPUTE_START_AT" "$AEROBEAT_COMPUTE_STOP_AT" "$root/browser.cjs" "$root"
ssh -o BatchMode=yes "$host" "$command"
