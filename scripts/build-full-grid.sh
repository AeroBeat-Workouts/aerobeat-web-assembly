#!/bin/bash
# Assigned Chip slot 1 only; reuses this lane's isolated supplier stores.
set -euo pipefail
root=/mnt/dsh-volume/aerobeat-06f3-seated
[[ $(hostname) == derrick-Surface-Pro-8 ]]
exec 9>/mnt/dsh-volume/aerobeat-chip-browser.lock
flock -w 1800 9
# A bounded admission wait, not a second job or browser poll.
for attempt in {1..120}; do
  awk '{exit !($1 < 5)}' /proc/loadavg && break
  [[ $attempt -lt 120 ]] || { echo 'Chip load stayed above 5'; exit 75; }
  sleep 15
done
cd "$root/game/aerobeat-web-assembly"
export HOME=$root TMPDIR=$root/tmp npm_config_cache=$root/npm-cache npm_config_prefer_offline=true npm_config_fetch_retries=0 NODE_OPTIONS=--max-old-space-size=1450 GIT_TERMINAL_PROMPT=0
mkdir -p "$TMPDIR"
git fetch "$root/full-grid-assembly.bundle" HEAD
# Previous owned Seated build overlaid this same scratch's tracked source.
# Its screenshots and dist-seated remain; replace only that owned source now.
git checkout --force --detach FETCH_HEAD
git -C ../aerobeat-web-content fetch "$root/full-grid-content.bundle" refs/heads/fix/06f3-full-grid-onehand
# The original scratch predates these three integrated supplier commits.
# Fetch complete exact-branch histories without adding supplier remotes.
git -C ../aerobeat-web-audio fetch "$root/full-grid-audio.bundle" refs/heads/aq9l7-verified-next-source
git -C ../aerobeat-web-gameplay fetch "$root/full-grid-gameplay.bundle" refs/heads/fix/bwbkg-webcam-saber-grip-slide-aq9l7
git -C ../aerobeat-web-ui fetch "$root/full-grid-ui.bundle" refs/heads/phone/hbpah-portrait-hud-r2
node --input-type=module <<'JS'
import {releaseDependencyPins} from './scripts/release-fingerprint.js';
import {execFileSync} from 'node:child_process';
for (const p of releaseDependencyPins) {
  const dir='../'+p.directory;
  if (execFileSync('git',['-C',dir,'remote'],{encoding:'utf8'}).trim()) throw Error('Unexpected remote '+dir);
  execFileSync('git',['-C',dir,'checkout','--detach',p.commit],{stdio:'inherit'});
}
JS
npm run prepare:integration-suppliers
npm install --ignore-scripts --no-audit --no-fund --no-save --prefer-offline
node_modules/.bin/vite build --config vite.integration.config.js --outDir dist-full-grid --logLevel warn
sha256sum dist-full-grid/integration.html dist-full-grid/assets/integration-????????.js
