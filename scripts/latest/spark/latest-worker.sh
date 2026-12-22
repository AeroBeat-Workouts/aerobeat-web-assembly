#!/usr/bin/env bash
# Spark-D side of the "latest" pipeline: build the latest game or UI mock, or run its e2e set.
# Called over SSH by scripts/latest/watch.sh on pico. Nothing here publishes; pico holds the AWS profile.
#
#   latest-worker.sh build-game <game-sha> <ui-sha>   -> ~/aerobeat-latest/out/game  (integration.html at root)
#   latest-worker.sh build-mock <mock-sha> <renderer-sha> <ui-sha>   -> ~/aerobeat-latest/out/mock  (index.html at root)
#   latest-worker.sh test-game <url> <outdir> <sha>   per-journey logs + metrics.json (driver at <sha>)
#   latest-worker.sh test-mock <url> <outdir> <sha>   per-mode logs (driver at <sha>)
#
# Every command runs inside a user systemd unit on CPUs 16-19, nice 10, MemoryMax 8G (C4 allocation on
# Spark-D claim 91ba2be1). Browsers additionally take the shared host lock ~/.aerobeat-sparkrun.lock so they
# never overlap 813/f68 browser runs.
set -euo pipefail
L=$HOME/aerobeat-latest
NODE_BIN=$HOME/aerobeat-review/node/bin
export PATH=$NODE_BIN:$PATH npm_config_cache=$HOME/aerobeat-review/npm-cache
export PLAYWRIGHT_BROWSERS_PATH=$HOME/aerobeat-review/ms-playwright
CHROME=$PLAYWRIGHT_BROWSERS_PATH/chromium-1234/chrome-linux/chrome
LOCK=$HOME/.aerobeat-sparkrun.lock
CPUS=16-19; AFF="16 17 18 19"

boxed() { # <name> <cmd...>: run inside the CPU/memory box; exit code passes through
  local name=$1; shift
  systemd-run --user --wait --collect --quiet --pipe --unit="aerobeat-latest-$name-$$" --nice=10 \
    --property=MemoryMax=8G --property=AllowedCPUs=$CPUS "--property=CPUAffinity=$AFF" \
    --property=KillMode=control-group --property=RuntimeMaxSec=3600 \
    --setenv=PATH="$PATH" --setenv=npm_config_cache="$npm_config_cache" --setenv=PLAYWRIGHT_BROWSERS_PATH="$PLAYWRIGHT_BROWSERS_PATH" \
    --setenv=HOME="$HOME" --working-directory="$PWD" -- "$@"
}

fetch_all() { # update every mirror's working clone in <dir>
  local dir=$1 r
  for r in "$dir"/aerobeat-*; do git -C "$r" fetch -q origin '+refs/heads/*:refs/remotes/origin/*'; done
}

checkout() { git -C "$1" checkout -q -f --detach "$2"; git -C "$1" clean -qfdx -e node_modules; }

case "${1:-}" in
  build-game)
    GAME=$2 UI=$3 G=$L/game A=$L/game/aerobeat-web-assembly
    fetch_all "$G"
    checkout "$A" "$GAME"
    git -C "$G/aerobeat-web-ui" checkout -q -f --detach "$UI"
    # Latest UI instead of the branch's frozen UI pin: rewrite only the web-ui commit/tree of the pin list
    # in this throwaway clone. The game branch's own pins are unchanged in Git.
    TREE=$(git -C "$G/aerobeat-web-ui" rev-parse "$UI^{tree}")
    sed -i -E "s#(name: \"@aerobeat/web-ui\", directory: \"aerobeat-web-ui\", commit: \")[0-9a-f]{40}(\", tree: \")[0-9a-f]{40}#\1$UI\2$TREE#" "$A/scripts/release-fingerprint.js"
    grep -q "commit: \"$UI\"" "$A/scripts/release-fingerprint.js" || { echo "web-ui pin rewrite failed" >&2; exit 3; }
    cd "$A"
    exec 8>"$L/game.lock"; flock 8
    boxed build-game bash -c 'npm run -s install:integration-suppliers >/dev/null && npx vite build --config vite.integration.config.js --logLevel warn'
    rm -rf "$L/out/game"; mkdir -p "$L/out"; cp -a dist-integration "$L/out/game"
    git -C "$A" checkout -q -- scripts/release-fingerprint.js
    echo "built game $GAME ui $UI -> $L/out/game"
    ;;
  build-mock)
    MOCK=$2 RENDERER=$3 UI=$4 M=$L/mock A=$L/mock/aerobeat-web-assembly
    [[ $RENDERER =~ ^[0-9a-f]{40}$ ]] || exit 3
    exec 8>"$L/mock.lock"; flock 8
    fetch_all "$M"
    # Don't move the fallback sibling checkout: the old worker can still use it on rollback.
    preview=$(mktemp -d "$M/.renderer.XXXXXXXX")
    trap 'rm -rf -- "$preview"' EXIT
    git -C "$L/mirrors/aerobeat-web-renderer.git" archive "$RENDERER" | tar -x -C "$preview"
    test -f "$preview/src/avatar/preview.js"
    checkout "$A" "$MOCK"
    checkout "$M/aerobeat-web-ui" "$UI"
    cd "$A"
    boxed build-mock env AEROBEAT_WEB_RENDERER_ROOT="$preview" bash -ec '[ -d node_modules ] || npm install -s --ignore-scripts --no-audit --no-fund; (cd ../aerobeat-web-ui && [ -d node_modules ] || npm install -s --ignore-scripts --no-audit --no-fund); AEROBEAT_WEB_UI_ROOT=$PWD/../aerobeat-web-ui node design/menu-layouts/build.mjs'
    # Publish only what the existing review publisher publishes (design/publish-review.sh excludes).
    rm -rf "$L/out/mock"; mkdir -p "$L/out/mock"
    rsync -a --exclude 'src/' --exclude 'tools/' --exclude build.mjs --exclude 'shots/' --exclude .gitignore --exclude README.md design/menu-layouts/ "$L/out/mock/"
    echo "built mock $MOCK renderer $RENDERER ui $UI -> $L/out/mock"
    ;;
  test-game|test-mock)
    URL=$2 OUT=$3; case $OUT in /*) ;; *) OUT=$HOME/$OUT;; esac; mkdir -p "$OUT"
    WS=$L/run/$$; rm -rf "$WS"; mkdir -p "$WS"
    cat > "$WS/launch.mjs" <<'EOF'
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const s = await chromium.launchServer({ executablePath: process.env.CHROME, headless: true, host: '127.0.0.1',
  args: ['--enable-automation', '--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--renderer-process-limit=2',
    '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
    `--use-file-for-fake-video-capture=${process.env.Y4M}`] });
writeFileSync(process.env.READY, s.wsEndpoint());
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, async () => { await s.close(); process.exit(0); });
EOF
    # Tests run from their OWN checkout at the tested commit (never the build checkout, which the
    # deploy loop rewrites), with a dereferenced copy of the build's dependencies.
    SHA=${4:?tested commit required}; P=${1#test-}; SRC=$L/$P/aerobeat-web-assembly; REPO=$L/test-$P/aerobeat-web-assembly
    [ -d "$REPO/.git" ] || git clone -q "$L/mirrors/aerobeat-web-assembly.git" "$REPO"
    git -C "$REPO" fetch -q origin '+refs/heads/*:refs/remotes/origin/*'
    git -C "$REPO" checkout -q -f --detach "$SHA"; git -C "$REPO" clean -qfdx -e node_modules
    ( flock 8; rsync -aL --delete "$SRC/node_modules/" "$REPO/node_modules/" ) 8>"$L/$P.lock"
    ln -sfn "$REPO/node_modules" "$WS/node_modules"
    cat > "$WS/run.sh" <<EOF
#!/usr/bin/env bash
set -uo pipefail
export CHROME='$CHROME' Y4M='$L/held-tpose.y4m' READY='$WS/ready'
node '$WS/launch.mjs' > '$OUT/browser.log' 2>&1 & B=\$!
trap 'kill -TERM \$B 2>/dev/null; wait \$B 2>/dev/null' EXIT
for i in \$(seq 1 120); do [ -s '$WS/ready' ] && break; sleep 0.25; done
[ -s '$WS/ready' ] || { echo 'browser did not start' > '$OUT/error'; exit 91; }
WSURL=\$(cat '$WS/ready')
run() { # <label> <cmd...>
  local label=\$1; shift
  echo "== \$label" ; timeout 1200 "\$@" > "$OUT/\$label.log" 2>&1; echo \$? > "$OUT/\$label.exit"
}
EOF
    if [ "$1" = test-game ]; then
      cat >> "$WS/run.sh" <<EOF
cd '$REPO'
export AEROBEAT_E2E_BROWSER_WS=\$WSURL AEROBEAT_IWER='$L/iwer.min.js' AEROBEAT_E2E_CAMERA_Y4M='$L/held-tpose.y4m' AEROBEAT_E2E_BROWSER_CAMERA_Y4M='$L/held-tpose.y4m'
for j in vr flat webcam; do
  case \$j in
    vr) args='--journey=round5-first-vertical --round5-mode=vr --round5-play-mode=flow';;
    flat) args='--journey=round5-first-vertical --round5-mode=flat --round5-play-mode=flow --round5-input=mouse';;
    webcam) args='--journey=round5-startup --round5-mode=flat --round5-play-mode=flow --round5-input=mouse';;
  esac
  for try in '' -retry; do
    rm -rf .tmp/integration-e2e/public-*
    run game-\$j\$try node scripts/e2e-integration.mjs '$URL' \$args
    m=\$(ls -d .tmp/integration-e2e/public-* 2>/dev/null | tail -1); [ -n "\$m" ] && cp -a "\$m" '$OUT/game-'\$j\$try
    [ "\$(cat '$OUT/game-'\$j\$try.exit)" = 0 ] && break   # flaky guard: a failure must repeat once
  done
done
git checkout -q -- design/integration-goldens 2>/dev/null; git clean -qfd design/integration-goldens 2>/dev/null
EOF
    else
      cat >> "$WS/run.sh" <<EOF
cd '$REPO'
mkdir -p design/components
sed -e "s#'/home/derrick/aerobeat-menu-layouts-round4/aerobeat-web-assembly-release-candidate/node_modules/playwright/index.js'#'$REPO/node_modules/playwright/index.js'#" -e "s#resolve(root, '../iwer.min.js')#'$L/iwer.min.js'#" '$HOME/aerobeat-latest/serve-spark.mjs' > design/components/serve.mjs
export BROWSER_WS=\$WSURL SHOTS_OUT='$OUT/shots'
for mode in exit-camera-only preview35-home-only preview35-content-only preview37-motion text-audit34-only; do
  case \$mode in preview37-motion) f='--preview37-only --preview37-motion-only';; *) f=--\$mode;; esac
  run mock-\$mode node design/menu-layouts/tools/e2e.mjs '$URL' \$f
  [ "\$(cat '$OUT/mock-'\$mode.exit)" = 0 ] || run mock-\$mode-retry node design/menu-layouts/tools/e2e.mjs '$URL' \$f
done
# Pipeline-owned guard checks (scripts/latest/checks/mock-*.mjs, copied beside this worker).
for c in \$HOME/aerobeat-latest/bin/checks/mock-*.mjs; do
  [ -f "\$c" ] || continue; n=\$(basename "\$c" .mjs)
  cp "\$c" "./.latest-\$n.mjs"; run \$n node "./.latest-\$n.mjs" '$URL'
  [ "\$(cat '$OUT/'\$n.exit)" = 0 ] || run \$n-retry node "./.latest-\$n.mjs" '$URL'; rm -f "./.latest-\$n.mjs"
done
git checkout -q -- design/components 2>/dev/null
EOF
    fi
    chmod +x "$WS/run.sh"
    flock "$LOCK" bash -c "$(declare -f boxed); CPUS=$CPUS AFF='$AFF'; boxed test-${1#test-} '$WS/run.sh'"
    rm -rf "$WS"
    ls "$OUT"
    ;;
  *) sed -n 2,12p "$0" >&2; exit 2;;
esac
