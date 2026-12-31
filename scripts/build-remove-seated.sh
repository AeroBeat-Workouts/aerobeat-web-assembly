#!/bin/bash
# Build the owned commit with exact pinned suppliers in the assigned isolated Chip scratch.
set -euo pipefail
root=/mnt/dsh-volume/aerobeat-06f3-seated
cd "$root/game/aerobeat-web-assembly"
[[ $(hostname) == derrick-Surface-Pro-8 && $(cut -d. -f1 /proc/loadavg) -lt 5 ]]
export HOME=$root TMPDIR=$root/tmp npm_config_cache=$root/npm-cache npm_config_prefer_offline=true npm_config_fetch_retries=0 NODE_OPTIONS=--max-old-space-size=1450 GIT_TERMINAL_PROMPT=0
mkdir -p "$TMPDIR"
node --input-type=module <<'JS'
import {releaseDependencyPins} from './scripts/release-fingerprint.js';
import {execFileSync} from 'node:child_process';
for (const p of releaseDependencyPins) {
  const dir='../'+p.directory;
  if (execFileSync('git',['-C',dir,'remote'],{encoding:'utf8'}).trim()) throw Error('Unexpected remote '+dir);
  execFileSync('git',['-C',dir,'checkout','--detach',p.commit],{stdio:'inherit'});
}
JS
(cd ../aerobeat-web-vendor-mediapipe; npm ci --ignore-scripts --no-audit --no-fund)
npm run prepare:integration-suppliers
npm install --ignore-scripts --no-audit --no-fund --no-save --prefer-offline
# Keep failures visible while still producing the real artifact for diagnosis.
test_status=0
node --test --test-concurrency=1 test/workout-modifiers.test.js test/integration-preview-acquisition.test.js test/integration-round5-host.test.js test/integration-settings-v2.test.js test/round5-primary.test.js test/authored-transition-runtime.test.js > "$root/seated-tests.log" || test_status=$?
tail -12 "$root/seated-tests.log"
node_modules/.bin/vite build --config vite.integration.config.js --outDir dist-seated --logLevel warn
sha256sum dist-seated/integration.html dist-seated/assets/integration-????????.js
exit "$test_status"
