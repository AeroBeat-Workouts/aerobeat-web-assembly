#!/bin/bash
# Hourly Beads -> GitHub board sync from an independent, dedicated clone.
# Never pulls, resets or checks out files in an active Lead checkout.
set -uo pipefail
base=/home/derrick/.dsh/projects/aerobeat
state="${TICKET_BOARD_STATE:-$base/.ticket-board}"
source="$state/source"; logdir="$state/logs"
mkdir -p "$logdir" || exit 1
exec 9>"$logdir/.lock"
flock -n 9 || { echo "sync already running"; exit 0; }
log="$logdir/sync-$(date +%Y%m%dT%H%M%S).log"
(
  set -e
  trap 'rc=$?; echo "! hourly runner failed (exit $rc); no stale-source fallback" >&2; exit "$rc"' ERR
  if [ ! -d "$source" ]; then
    git -c gc.auto=0 clone --single-branch --branch main \
      git@github.com:AeroBeat-Workouts/aerobeat-web-assembly.git "$source"
  fi
  # Refuse tracked edits rather than overwrite work, including our own unpublished edits.
  test -z "$(git -C "$source" status --porcelain --untracked-files=no)"
  git -C "$source" -c gc.auto=0 fetch origin +refs/heads/main:refs/remotes/origin/main
  git -C "$source" checkout --detach origin/main
  echo "source $(git -C "$source" rev-parse HEAD)"
  PYTHONDONTWRITEBYTECODE=1 python3 "$source/scripts/ticket-board/sync.py" sync "$@"
) >"$log" 2>&1
rc=$?
# sync.py historically exits zero even when one repository fails. Surface that failure.
if [ "$rc" -eq 0 ] && ! python3 - "$log" <<'PY'
import json, sys
from pathlib import Path
summaries = []
for line in Path(sys.argv[1]).read_text().splitlines():
    try:
        value = json.loads(line)
    except ValueError:
        continue
    if isinstance(value, dict) and 'mirrored' in value:
        summaries.append(value)
sys.exit(0 if summaries and not summaries[-1].get('errors') else 1)
PY
then
  echo '! sync missing successful summary or reported repository errors' >>"$log"
  rc=1
fi
tail -4 "$log"
# Retain 48 runs; failure logs have the same retention as successes.
ls -1t "$logdir"/sync-*.log | tail -n +49 | xargs -r rm -f
exit "$rc"
