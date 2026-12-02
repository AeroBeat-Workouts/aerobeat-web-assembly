#!/bin/bash
# Hourly Beads -> GitHub board sync. Safe to rerun; never deletes Beads.
# Runs sync.py from a private clean worktree at origin/main, so the shared
# checkout is never pulled and releases.json edits on main apply next run.
set -u
base=/home/derrick/.dsh/projects/aerobeat
repo="$base/aerobeat-web-assembly"
state="${TICKET_BOARD_STATE:-$base/.ticket-board}"
runner="$state/runner"; logdir="$state/logs"
mkdir -p "$logdir"
exec 9>"$logdir/.lock"; flock -n 9 || { echo "sync already running"; exit 0; }
git -C "$repo" -c gc.auto=0 fetch -q origin main
if [ -d "$runner" ]; then git -C "$runner" checkout -q --detach origin/main
else git -C "$repo" worktree add -q --detach "$runner" origin/main; fi
log="$logdir/sync-$(date +%Y%m%dT%H%M).log"
python3 "$runner/scripts/ticket-board/sync.py" sync "$@" >"$log" 2>&1
rc=$?; tail -2 "$log"; ls -1t "$logdir"/sync-*.log | tail -n +49 | xargs -r rm -f; exit $rc
