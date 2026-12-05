#!/usr/bin/env bash
# Executed remotely INSIDE the one owned 8GiB user service, only after parent GO.
set -euo pipefail
NODE=/home/derrick/aerobeat-menu-layouts-round4/node/bin/node
cd "$SIGNS_ROOT"
[ "$(hostname)" = dgx-spark-d ] && [ "$(uname -m)" = aarch64 ] && [ "$(id -un)" = derrick ]
[ -n "${SIGNS_UNIT:-}" ] && [ "$(date +%s)" -lt "$SIGNS_STOP_EPOCH" ]
# Disable D-Bus only in this service, never in the user's environment.
export DBUS_SESSION_BUS_ADDRESS="unix:path=$SIGNS_ROOT/no-dbus" DBUS_SYSTEM_BUS_ADDRESS="unix:path=$SIGNS_ROOT/no-dbus"
sha256sum -c frozen.sha256 > frozen-check.log
LAUNCHER= STATIC=
cleanup(){
 trap - EXIT TERM INT
 if [ -n "$LAUNCHER" ]; then kill -TERM "$LAUNCHER" 2>/dev/null || true; wait "$LAUNCHER" 2>/dev/null || true; fi
 if [ -n "$STATIC" ]; then kill -TERM "$STATIC" 2>/dev/null || true; wait "$STATIC" 2>/dev/null || true; fi
 rm -f owned-static.pid owned-driver.pid
}
trap cleanup EXIT
trap 'exit 143' TERM INT
"$NODE" serve-signs.mjs > static.log 2>&1 & STATIC=$!; printf '%s\n' "$STATIC" > owned-static.pid
"$NODE" launch-signs.mjs > browser.log 2>&1 & LAUNCHER=$!
for n in $(seq 1 120); do [ -s ready.json ] && break; kill -0 "$LAUNCHER"; kill -0 "$STATIC"; sleep .25; done
[ -s ready.json ]
export BROWSER_WS ENGINE_REVIEW_URL=http://127.0.0.1:14968/ ENGINE_REVIEW_OUT="$SIGNS_ROOT/native" ENGINE_REVIEW_IWER="$SIGNS_ROOT/iwer.min.js"
# This existing five-state fidelity driver uses the normal browser BeatSaver import.
BROWSER_WS=$("$NODE" -p "JSON.parse(require('fs').readFileSync('ready.json')).endpoint")
# The preload runs in the actual driver PID before the driver's first context.
/usr/bin/taskset -c 8-15 "$NODE" --import ./driver-preflight.mjs driver.mjs spark-directional-hud-v6-71 > native.log 2>&1
kill -0 "$LAUNCHER"
[ ! -e affinity-failure.txt ]
/usr/bin/taskset -c 8-15 "$NODE" --import ./driver-preflight.mjs reference-driver.mjs "$SIGNS_ROOT/native" > reference.log 2>&1
kill -0 "$LAUNCHER"
[ ! -e affinity-failure.txt ]
/usr/bin/taskset -c 8-15 "$NODE" --import ./driver-preflight.mjs finalizer-driver.mjs > fidelity.log 2>&1
kill -0 "$LAUNCHER"
[ ! -e affinity-failure.txt ]
printf 'NATIVE_DRIVER_FINISHED %s\n' "$(date --iso-8601=seconds)"
