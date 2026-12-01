#!/bin/bash
# Hourly Beads -> GitHub board sync. Safe to rerun; never deletes Beads.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
logdir="${TICKET_BOARD_LOGS:-/home/derrick/.dsh/projects/aerobeat/.ticket-board/logs}"
mkdir -p "$logdir"
exec 9>"$logdir/.lock"; flock -n 9 || { echo "sync already running"; exit 0; }
cd "$here" && git -C "$here" pull -q --ff-only 2>/dev/null
python3 "$here/sync.py" sync "$@" >"$logdir/sync-$(date +%Y%m%dT%H%M).log" 2>&1
rc=$?; ls -1t "$logdir"/sync-*.log | tail -n +49 | xargs -r rm -f; exit $rc
