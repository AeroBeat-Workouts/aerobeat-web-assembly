#!/usr/bin/env bash
# PREPARED ONLY. Parent must explicitly supply final driver + GO before invocation.
set -euo pipefail
[ "${1:-}" = --go ] && [ -f "${2:-}" ] && [ -n "${ENGINE_REVIEW_BUILD:-}" ] || { echo 'Requires parent GO: ENGINE_REVIEW_BUILD=... bash GO-after-parent.sh --go FINAL_DRIVER'; exit 2; }
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
DRIVER=$(realpath "$2")
RUN=$(date -u +%Y%m%dT%H%M%SZ)-$$
UNIT=aerobeat-engine-signs-71-$RUN
REMOTE=/home/derrick/$UNIT
LOCAL=$HERE/$RUN
mkdir "$LOCAL"
printf '%s\n' "$REMOTE" > "$LOCAL/remote-root.txt"
printf '%s\n' "$UNIT" > "$LOCAL/unit.txt"
# Final source is read only now. Never adapt an early snapshot or modify its owning source.
node "$HERE/prepare-driver.mjs" "$DRIVER" "$LOCAL/driver.mjs" "$REMOTE"
node "$HERE/prepare-fidelity.mjs" "$DRIVER" "$LOCAL" "$REMOTE"
for script in "$LOCAL"/*.mjs; do node --check "$script"; done
cp "$HERE"/pin-owned.mjs "$HERE"/launch-signs.mjs "$HERE"/driver-preflight.mjs "$HERE"/serve-signs.mjs "$HERE"/run-signs.sh "$HERE"/cleanup-owned.sh "$LOCAL/"
# Reference HTML is frozen at the run root ONLY, never put in dist or published assets.
cp /home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.plans/mockups/transition-cue-v6.html "$LOCAL/transition-cue-v6.html"
# Read-only final dist in this new review lane. Do not change the build tree.
tar -C "$HERE/../build/aerobeat-web-assembly" -chf "$LOCAL/dist.tar" dist
(cd "$LOCAL" && sha256sum dist.tar *.mjs run-signs.sh cleanup-owned.sh transition-cue-v6.html > frozen.sha256)
ssh dgx-spark-d "set -eu; test \"\$(hostname)\" = dgx-spark-d; test \"\$(uname -m)\" = aarch64; test \"\$(id -un)\" = derrick; test -z \"\$(ss -H -ltn '( sport = :14967 or sport = :14968 )')\"; test ! -e '$REMOTE'; mkdir '$REMOTE'"
scp "$LOCAL"/dist.tar "$LOCAL"/*.mjs "$LOCAL"/*.sh "$LOCAL"/transition-cue-v6.html "$LOCAL"/frozen.sha256 "dgx-spark-d:$REMOTE/"
ssh dgx-spark-d "set -eu; cd '$REMOTE'; sha256sum -c frozen.sha256; tar -xf dist.tar; mkdir native reference fidelity; cp /home/derrick/aerobeat-layouts-home-v2-round3-20261204/iwer.min.js ./iwer.min.js"
# Always inspect/stop ONLY this exact owned service/timer; retain all output locally.
finish(){
 local result=$?
 trap - EXIT INT TERM
 ssh dgx-spark-d "bash '$REMOTE/cleanup-owned.sh' '$REMOTE' '$UNIT'" > "$LOCAL/cleanup-command.log" 2>&1 || { echo 'OWN CLEANUP INCOMPLETE: inspect cleanup-command.log; never touch foreign processes'; result=1; }
 scp -r "dgx-spark-d:$REMOTE/native" "dgx-spark-d:$REMOTE/reference" "dgx-spark-d:$REMOTE/fidelity" "dgx-spark-d:$REMOTE/transition-cue-v6.html" "dgx-spark-d:$REMOTE/launch-state.json" "dgx-spark-d:$REMOTE/ready.json" "dgx-spark-d:$REMOTE/pre-context-proof.json" "dgx-spark-d:$REMOTE/affinity-latest.json" "dgx-spark-d:$REMOTE/cleanup-proof.json" "dgx-spark-d:$REMOTE/cleanup-inspect.log" "dgx-spark-d:$REMOTE/frozen-check.log" "dgx-spark-d:$REMOTE/native.log" "dgx-spark-d:$REMOTE/reference.log" "dgx-spark-d:$REMOTE/fidelity.log" "dgx-spark-d:$REMOTE/browser.log" "dgx-spark-d:$REMOTE/static.log" "$LOCAL/" || result=1
 exit "$result"
}
trap finish EXIT
trap 'exit 143' INT TERM
# Both deadlines remain fresh/relative. No stale Layouts window or new claim.
ssh dgx-spark-d bash -s -- "$REMOTE" "$UNIT" "$ENGINE_REVIEW_BUILD" "${ENGINE_REVIEW_URL:-http://127.0.0.1:14968/}" <<'REMOTE'
set -euo pipefail
ROOT=$1 UNIT=$2 BUILD=$3 URL=$4
STOP=$(( $(date +%s) + 2250 ))
systemd-run --user --unit="$UNIT-stop" --on-active=39m --collect /usr/bin/systemctl --user stop "$UNIT.service"
systemd-run --user --unit="$UNIT" --collect --service-type=exec --wait \
 --property=MemoryMax=8G --property=CPUQuota=800% --property='CPUAffinity=8 9 10 11 12 13 14 15' \
 --property=KillMode=control-group --property=TimeoutStopSec=5 --property=RuntimeMaxSec=2300 \
 --working-directory="$ROOT" --setenv="SIGNS_ROOT=$ROOT" --setenv="SIGNS_UNIT=$UNIT" \
 --setenv="SIGNS_STOP_EPOCH=$STOP" --setenv="ENGINE_REVIEW_BUILD=$BUILD" --setenv="ENGINE_REVIEW_URL=$URL" /bin/bash "$ROOT/run-signs.sh"
REMOTE
