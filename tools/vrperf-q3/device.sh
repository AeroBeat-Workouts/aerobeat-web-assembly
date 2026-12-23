# device.sh CLAIM_ID OWNER_SESSION <script> [args]: claim check, stay-awake, DevTools forward (+ ssh tunnel), cleanup.
# DEVICE=quest3 (default, port 39223) or DEVICE=quest2 (port 29222). The parent host comes from the
# hardware registry; adb forwards listen on that parent, so we tunnel to it. Ctrl-C still restores
# the stay-awake and forward settings. KEEP=1 leaves them in place.
set -euo pipefail
CLAIM=${1:?claim_id from hardware_claims}; OWNER=${2:?owner session id, e.g. session-...}; shift 2
DEVICE=${DEVICE:-quest3}
case $DEVICE in quest2) PORT=29222; SERIAL=1WMHH810H80431;; quest3) PORT=39223; SERIAL=2G0YC1ZG2Q0362;; *) echo "DEVICE must be quest2 or quest3" >&2; exit 2;; esac
PARENT=$(dsh-hardware list --json | jq -r --arg m "$DEVICE" '.machines[]|select(.machine==$m)|.device.parent')
[[ -n $PARENT && $PARENT != null ]] || { echo "no parent host for $DEVICE in the registry" >&2; exit 4; }
owned(){ dsh-hardware list --json | jq -e --arg m "$DEVICE" --arg c "$CLAIM" --arg o "$OWNER" '.machines[]|select(.machine==$m)|.claims[]|select(.claim_id==$c and .owner.session_id==$o)|.claim_id' >/dev/null; }
owned || { echo "$DEVICE claim $CLAIM is not held by $OWNER" >&2; exit 4; }
q(){ quest-device --device "$DEVICE" "$@"; }
LOCAL=${QUEST_DEVICE_HOST:-$(cat "$HOME"/.dsh/*.env 2>/dev/null | sed -n 's/^DSH_AGENT_NAME=//p' | head -n1 | tr -d "\"'")}
PARENT_OS=$(dsh-hardware list --json | jq -r --arg m "$DEVICE" '.machines[]|select(.machine==$m)|.os')
ADB="adb -s $SERIAL"; ADB_SSH=
if [[ $PARENT != "$LOCAL" ]]; then
  if [[ $PARENT_OS == windows ]]; then ADB_SSH=$PARENT; else ADB="ssh -o BatchMode=yes $PARENT $ADB"; fi
fi
export VRPERF_DEVICE=$DEVICE VRPERF_PORT=$PORT VRPERF_ADB=${VRPERF_ADB:-$ADB} VRPERF_ADB_SSH=$ADB_SSH
q status
cleanup(){ trap '' INT TERM HUP; set +e; if [[ -n ${tunnel:-} ]];then kill "$tunnel";wait "$tunnel";fi; [[ ${KEEP:-} == 1 ]] && return 0; owned || { echo "claim lost: headset settings NOT restored" >&2; return 1; }; q devtools --remove --port "$PORT"; q stay-awake --off; q status; }
trap cleanup EXIT
trap 'exit 130' INT TERM HUP
q stay-awake
q devtools --port "$PORT"
if [[ $PARENT != "$LOCAL" ]]; then ssh -o ExitOnForwardFailure=yes -N -L "$PORT:127.0.0.1:$PORT" "$PARENT" & tunnel=$!; fi
curl --retry 4 --retry-connrefused -fsS "http://127.0.0.1:$PORT/json/version" >/dev/null
owned
node "$@"
