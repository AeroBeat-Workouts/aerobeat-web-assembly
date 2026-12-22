#!/usr/bin/env bash
# Offline regression: use a private state directory, local Git fixture and no network.
set -euo pipefail
watch=$(dirname "$0")/watch.sh
export LATEST_STATE=$(mktemp -d)
s=$LATEST_STATE
trap 'rm -rf -- "$s"' EXIT
repo=$s/mirrors/aerobeat-web-assembly.git
mkdir -p "$repo/scripts" "$s/out-mock" "$s/candidate"
git init -q "$repo"
source_sha=$(printf '%040d' 1); ui=$(printf '%040d' 2)
for pin in $(printf '%040d ' 3 4); do
  printf '{ name: "@aerobeat/web-renderer", directory: "aerobeat-web-renderer", commit: "%s" }\n' "$pin" > "$repo/scripts/release-fingerprint.js"
  git -C "$repo" add scripts/release-fingerprint.js
  git -C "$repo" -c user.name=test -c user.email=test@example.invalid commit -qm pin
  if [[ ! -e $s/game.deployed ]]; then
    echo "$(git -C "$repo" rev-parse HEAD) $ui" > "$s/game.deployed"
    installed=$pin
  fi
done
# Even with a newer commit available only the installed Game pin is eligible.
echo "$source_sha $ui" > "$s/mock.deployed"
echo old > "$s/out-mock/index.html"; echo '{}' > "$s/out-mock/latest.json"
echo new > "$s/candidate/index.html"; echo '{"pending":true}' > "$s/candidate/status.json"
aws_stub() { echo "$*" >> "$LATEST_STATE/calls"; }
curl() { [[ $2 == */review/latest-ui/status.json && $3 == -o ]] || return 1; echo '{"pass":5}' > "$4"; }
export -f aws_stub curl
export AWS=aws_stub
install_demo() { bash "$watch" install-mock "$s/candidate"; }
metadata() { printf '{"kind":"mock","source":"%s","ui":"%s","renderer":"%s"}\n' "$source_sha" "$ui" "$1" > "$s/candidate/latest.json"; }
metadata "$installed"
if install_demo; then exit 1; fi
date -d '+1 hour' +%s > "$s/pause-until"
if flock "$s/deploy.lock" bash "$watch" install-mock "$s/candidate"; then exit 1; fi
metadata "$pin"
if install_demo; then exit 1; fi
[[ ! -e $s/calls ]]
metadata "$installed"
install_demo
[[ $(<"$s/mock.deployed") == "$source_sha $installed $ui" && $(<"$s/out-mock/index.html") == new ]]
bash "$watch" rollback-mock
[[ $(<"$s/mock.deployed") == "$source_sha $ui" && $(<"$s/out-mock/index.html") == old ]]
jq -e '.pass==5' "$s/out-mock/status.json" >/dev/null
awk '!/review\/latest-ui\// && !/review\/latest-ui / {exit 1} /s3 cp .*index.html/ {n++} END {if(n!=2) exit 1}' "$s/calls"
echo 'PASS: pause, deploy lock, installed renderer, Demo-only install and rollback'
