#!/usr/bin/env bash
# AeroBeat "latest" pipeline (Bead aerobeat-web-assembly-xkerj, plan .plans/2026-12-11-latest-pipeline.md).
#
# Runs on pico (the only host with the `aerobeat` AWS profile). Builds and browsers run on Spark-D
# through scripts/latest/spark/latest-worker.sh.
#
#   watch.sh deploy-loop      every 60 s: new push on web-ui main / menu-integration / menu-layouts ->
#                             build on Spark -> publish /review/latest-game/ and/or /review/latest-ui/
#   watch.sh test-loop        whenever a deployed build (or a release candidate) has not been tested yet:
#                             run the e2e set on Spark against the public URL, notify Leads on state change
#   watch.sh deploy-once [game|mock]   one forced cycle (manual use)
#   watch.sh test-once  game|mock|rc   one forced test of the current deploy (manual use)
#
# Publishes ONLY s3://…/review/latest-game/ and s3://…/review/latest-ui/ (agreed with publisher 6364 and C4,
# 2026-12-11 12:10). Never deletes: hashed assets of older builds stay so open tabs keep working.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
STATE=${LATEST_STATE:-$HOME/.cache/aerobeat-latest}
MIRRORS=$STATE/mirrors RUNS=$STATE/runs
mkdir -p "$STATE" "$RUNS"
AWS=${AWS:-$HOME/.local/bin/aws}; P=(--profile aerobeat)
BUCKET=s3://aerobeat-site-843645575621; DIST=E3OZ36G08CUEF8
SITE=https://www.aerobeat-workouts.com
SPARK=dgx-spark-d; SSH=(ssh -o BatchMode=yes -o ConnectTimeout=20 -o ServerAliveInterval=30)
ME=session-872cbe6e-160d-4704-b373-5e13d75b477b
C4=session-43415b9f-d800-4133-977e-393b093a76a8
LEAD_UI=session-92c70166-d9d1-4bfd-bc39-71e66ccde096    # aerobeat-web-ui (theme kit Lead)
LEAD_GAME=session-4672642e-3b18-4eaa-b364-1df9269fb221  # menu-integration
LEAD_MOCK=session-81394790-6fbe-47f5-96ee-ccb07274e792  # menu-layouts
LEAD_GAMEPLAY=session-c19cd218-3f85-4a64-bfcb-ac617b1fc6bc  # VR gameplay (C19)
GAME_URL=$SITE/review/latest-game/integration.html
MOCK_URL=$SITE/review/latest-ui/
NOTIFY=${LATEST_NOTIFY:-1}   # 0 = log messages instead of sending (dry runs)

log() { printf '%s %s\n' "$(date '+%F %T')" "$*"; }
gh_head() { git ls-remote "git@github.com:AeroBeat-Workouts/$1.git" "refs/heads/$2" | cut -f1; }
short() { printf '%s' "${1:0:8}"; }

send() { # <session> <text>   (every message and its delivery result go to $STATE/messages.log)
  local res
  if [ "$NOTIFY" != 1 ]; then res="dry-run"
  else
    res=$(jq -nc --arg me "$ME" --arg sid "$1" --arg msg "$2" \
      '{host:"pico", sender:{host:"pico", session_id:$me}, action:"send", args:{session_id:$sid, message:$msg, mode:"steer"}}' |
      timeout 60 node "$HOME/.dsh/plugins/dsh-peer-sessions/fleet-client.mjs" |
      jq -r 'if .ok then "delivered \(.result.message_id)" elif (.phase=="connect") then "FAILED (not delivered): \(.error)" else "UNCERTAIN (may have been delivered): \(.error)" end' 2>/dev/null || echo "FAILED: client error")
  fi
  printf '=== %s -> %s [%s]\n%s\n' "$(date '+%F %T')" "$1" "$res" "$2" >> "$STATE/messages.log"
  log "send $1: $res"
}

sync_mirrors() { # pull GitHub into pico mirrors, then copy deltas to Spark (Spark has no GitHub key for private themes)
  local m; for m in "$MIRRORS"/*.git; do git -C "$m" fetch -q --prune origin || log "fetch failed: $m"; done
  rsync -a --delete "$MIRRORS/" "$SPARK:aerobeat-latest/mirrors/"
  rsync -a "$HERE/spark/latest-worker.sh" "$SPARK:aerobeat-latest/bin/latest-worker.sh"
  [ -d "$HERE/checks" ] && rsync -a --delete "$HERE/checks/" "$SPARK:aerobeat-latest/bin/checks/"
}

banner() { # <file> <text>: small fixed label, no pointer events (CSP allows inline style)
  local html="<div id=\"aerobeat-latest-banner\" style=\"position:fixed;left:8px;bottom:8px;z-index:2147483647;pointer-events:none;padding:4px 10px;border-radius:10px;background:rgba(11,53,80,.82);color:#fff;font:600 12px/1.3 system-ui,sans-serif;max-width:60vw\">$2</div>"
  python3 - "$1" "$html" <<'EOF'
import sys; p, h = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
i = s.rfind('</body>'); s = s[:i] + h + '\n' + s[i:] if i >= 0 else s + h
open(p, 'w', encoding='utf-8').write(s)
EOF
}

publish() { # <local dir> <prefix e.g. review/latest-game> <entry html>
  local dir=$1 dest="$BUCKET/$2" entry=$3 t
  # Typed groups first (S3 guesses these wrong), then everything else, entry HTML last. No --delete.
  for t in wasm:application/wasm task:application/octet-stream glb:model/gltf-binary woff2:font/woff2 otf:font/otf ttf:font/ttf \
           js:text/javascript mjs:text/javascript json:application/json svg:image/svg+xml css:text/css; do
    "$AWS" "${P[@]}" s3 sync "$dir" "$dest" --exclude '*' --include "*.${t%%:*}" --content-type "${t#*:}" --cache-control no-cache --only-show-errors
  done
  "$AWS" "${P[@]}" s3 sync "$dir" "$dest" --exclude '*.wasm' --exclude '*.task' --exclude '*.glb' --exclude '*.woff2' --exclude '*.otf' \
    --exclude '*.ttf' --exclude '*.js' --exclude '*.mjs' --exclude '*.json' --exclude '*.svg' --exclude '*.css' --exclude '*.html' \
    --cache-control no-cache --only-show-errors
  "$AWS" "${P[@]}" s3 sync "$dir" "$dest" --exclude '*' --include '*.html' --exclude "$entry" --content-type 'text/html; charset=utf-8' --cache-control no-cache --only-show-errors
  "$AWS" "${P[@]}" s3 cp "$dir/$entry" "$dest/$entry" --content-type 'text/html; charset=utf-8' --cache-control no-cache --only-show-errors
  "$AWS" "${P[@]}" cloudfront create-invalidation --distribution-id "$DIST" --paths "/$2/*" --query Invalidation.Id --output text
}

# Follow the Game actually installed, not a newer branch head whose build might have failed.
mock_renderer() {
  local game pin
  read -r game _ < "$STATE/game.deployed" || return 1
  [[ $game =~ ^[0-9a-f]{40}$ ]] || return 1
  pin=$(git -C "$MIRRORS/aerobeat-web-assembly.git" show "$game:scripts/release-fingerprint.js" |
    sed -nE 's/.*name: "@aerobeat\/web-renderer", directory: "aerobeat-web-renderer", commit: "([0-9a-f]{40})".*/\1/p') || return 1
  [[ $pin =~ ^[0-9a-f]{40}$ ]] || return 1
  printf '%s\n' "$pin"
}

deploy() { # game|mock
  local kind=$1 ui game mock key prev out entry prefix now renderer_json='' renderer
  ui=$(gh_head aerobeat-web-ui main); now=$(date +%s)
  if [ "$kind" = game ]; then
    game=$(gh_head aerobeat-web-assembly menu-integration); key="$game $ui"; entry=integration.html; prefix=review/latest-game
  else
    renderer=$(mock_renderer) || { log 'mock: missing installed Game renderer pin'; return 1; }
    renderer_json=",\"renderer\":\"$renderer\""
    mock=$(gh_head aerobeat-web-assembly menu-layouts); key="$mock $renderer $ui"; entry=index.html; prefix=review/latest-ui
  fi
  [ -n "${ui}" ] && [ -n "${key%% *}" ] || { log "$kind: could not read heads"; return 1; }
  prev=$(cat "$STATE/$kind.deployed" 2>/dev/null || true)
  [ "${FORCE:-0}" = 1 ] || [ "$key" != "$prev" ] || return 0
  log "$kind: deploying $key (was ${prev:-none})"
  sync_mirrors
  out=$STATE/out-$kind; rm -rf "$out"
  if ! "${SSH[@]}" "$SPARK" "bash aerobeat-latest/bin/latest-worker.sh build-$kind $key" > "$STATE/$kind.build.log" 2>&1; then
    log "$kind: BUILD FAILED $key"; tail -5 "$STATE/$kind.build.log"
    build_failed "$kind" "$key"; return 1
  fi
  rsync -a "$SPARK:aerobeat-latest/out/$kind/" "$out/"
  # 2D emulated VR: ?vr=emulate loads IWER + DevUI (mouse-drag look, emulated controllers) before the app.
  [ -f "$HERE/xr-emulator/dist/xr-emulator.js" ] || (cd "$HERE/xr-emulator" && npm ci -s --no-audit --no-fund && npm run -s build)
  cp "$HERE/xr-emulator/dist/xr-emulator.js" "$HERE/xr-emulator/loader.js" "$out/"
  python3 - "$out/$entry" "$kind" <<'PY'
import sys; p, kind = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
home = ''  # mock 5630767d+ shows the shared Home unconditionally; no query injection
i = s.find('<head>') + len('<head>'); s = s[:i] + home + '\n<script src="./loader.js"></script>' + s[i:]
open(p, 'w', encoding='utf-8').write(s)
PY
  local toggle="<a href=\"?vr=emulate\" style=\"pointer-events:auto;color:#FFD978;margin-left:8px\">2D VR emulator</a>"
  banner "$out/$entry" "$toggle"
  printf '{"kind":"%s","source":"%s","ui":"%s"%s,"builtAt":"%s"}\n' "$kind" "${key%% *}" "$ui" "$renderer_json" "$(date -u -d @$now +%FT%TZ)" > "$out/latest.json"
  # Preserve machine-readable test status independently of the athlete-facing page.
  if [ "$key" = "$(cat "$STATE/$kind.tested" 2>/dev/null)" ] && curl -fsS "$SITE/$prefix/status.json" -o "$out/status.json" && grep -q '"pass"' "$out/status.json"; then :
  else printf '{"source":"%s","ui":"%s","pending":true}\n' "${key%% *}" "$ui" > "$out/status.json"; fi
  publish "$out" "$prefix" "$entry"
  # Wait for the edge to serve the new entry (no-cache + invalidation; usually < 60 s).
  local want got i; want=$(sha256sum "$out/$entry" | cut -c1-64)
  for i in $(seq 1 40); do got=$(curl -fsS "$SITE/$prefix/$entry?v=$RANDOM" | sha256sum | cut -c1-64) || true; [ "$got" = "$want" ] && break; sleep 15; done
  [ "$got" = "$want" ] || log "$kind: edge still not serving new entry after 10 min"
  echo "$key" > "$STATE/$kind.deployed"
  rm -f "$STATE/$kind.buildfail"
  log "$kind: published $SITE/$prefix/$entry (sha256 $want)"
}

build_failed() { # notify once per key that the build itself broke
  local kind=$1 key=$2 owner err
  [ "$(cat "$STATE/$kind.buildfail" 2>/dev/null)" = "$key" ] && return 0
  echo "$key" > "$STATE/$kind.buildfail"
  local logf="$RUNS/build-$kind-$(date +%Y%m%d-%H%M%S).log"; sed 's/\x1b\[[0-9;]*m//g' "$STATE/$kind.build.log" > "$logf"
  err=$(grep -E '^\[[A-Z_]+\]|^Error|error TS|is not exported|Cannot find|SyntaxError' "$logf" | head -3 | cut -c1-300)
  [ -n "$err" ] || err=$(grep -v '^ *at \|^\[plugin' "$logf" | tail -3 | cut -c1-300)
  local src=${key%% *} ui=${key##* } lastok; lastok=$(cat "$STATE/$kind.deployed" 2>/dev/null)
  if [ "$kind" = game ]; then owner=$LEAD_GAME; else owner=$LEAD_MOCK; fi
  local msg="[latest] $kind BUILD FAILED at $kind $src + UI $(short "$ui"). The page still shows the previous build ($(short "${lastok%% *}") + UI $(short "${lastok##* }")).
Error: $err
Log: $logf"
  send "$owner" "$msg"   # the page owner always hears about a broken build (once per commit pair)
  local testedui; testedui=$(awk '{print $NF}' "$STATE/$kind.tested" 2>/dev/null || true)
  [ "$ui" != "$testedui" ] && send "$LEAD_UI" "$msg"   # UI differs from the latest tested build of this page
  send "$C4" "[latest] $kind build failed at $(short "$src")/UI $(short "$ui"): $(printf '%s' "$err" | head -1 | cut -c1-160)"
}

# ---------------------------------------------------------------- tests + notifications

results_game() { # <run dir> -> lines "suite<TAB>test<TAB>pass|fail" from metrics.json, plus missing-run errors
  local d=$1 j
  for j in vr flat webcam vr-retry flat-retry webcam-retry; do
    case $j in *-retry) [ -f "$d/game-$j.log" ] || continue;; esac
    if [ -f "$d/game-$j/metrics.json" ]; then
      jq -r --arg j "$j" '.steps[] | [$j, (.name|gsub("\t";" ")), (if .pass then "pass" else "fail" end)] | @tsv' "$d/game-$j/metrics.json"
      jq -r --arg j "$j" 'if (.pageErrors|length)>0 then [$j,"page errors","fail"] else [$j,"page errors","pass"] end | @tsv' "$d/game-$j/metrics.json"
    else
      printf '%s\trunner completed\tfail\n' "$j"
    fi
  done
}
results_mock() {
  local d=$1 f m
  for f in "$d"/mock-*.log; do
    m=$(basename "$f" .log); m=${m#mock-}
    sed -n -E 's/^  (ok|FAIL) +(.*)$/\1\t\2/p' "$f" | awk -F'\t' -v m="$m" '{n=$2; if (match(n, /:? +[\{\[]/)) n=substr(n,1,RSTART-1); gsub(/ \((got [^)]*|-?[0-9.]+ ?(px|ms|%)[^)]*)\)/, "", n); if (length(n)>160) n=substr(n,1,157)"…"; print m "\t" n "\t" ($1=="ok"?"pass":"fail")}'
    grep -q -E '^[0-9]+ passed, [0-9]+ failed' "$f" && printf '%s\trunner completed\tpass\n' "$m" || printf '%s\trunner completed\tfail\n' "$m"
    awk '/^PAGE ERRORS/{e=1;next} e&&NF{print}' "$f" | grep -q . && printf '%s\tno page errors\tfail\n' "$m" || printf '%s\tno page errors\tpass\n' "$m"
  done
}

range_text() { # <repo dir-name> <from> <to>
  [ -n "$2" ] && [ "$2" != "$3" ] || { printf '%s' "$(short "$3")"; return; }
  printf '%s..%s (%s commits)' "$(short "$2")" "$(short "$3")" "$(git -C "$MIRRORS/$1.git" rev-list --count "$2..$3" 2>/dev/null || echo '?')"
}

test_kind() { # game|mock|rc [url]
  local kind=$1 url key stamp run prev cur new_fail fixed lastgood
  case $kind in
    game) url=$GAME_URL; key=$(cat "$STATE/game.deployed" 2>/dev/null) ;;
    mock) url=$MOCK_URL; key=$(cat "$STATE/mock.deployed" 2>/dev/null) ;;
    rc) url=$2; key="rc $url $(curl -fsS "$url" | sha256sum | cut -c1-16)" ;;
  esac
  # Driver commit: the deployed source commit; for an RC, the assembly commit stamped into its own bundle.
  local sha=${key%% *}
  if [ "$kind" = rc ]; then
    local js short; js=$(curl -fsS "$url" | grep -o 'assets/integration-[A-Za-z0-9_-]*\.js' | head -1)
    short=$(curl -fsS "${url%/*}/$js" | grep -o '"@aerobeat/web-assembly":[`"][0-9a-f]\{7,40\}' | head -1 | grep -o '[0-9a-f]*$')
    sha=$(git -C "$MIRRORS/aerobeat-web-assembly.git" rev-parse --verify -q "$short^{commit}" || true)
    [ -n "$sha" ] || { log "rc: cannot resolve assembly commit '$short' for $url; skipping"; return 1; }
    key="$key driver $sha"
  fi
  [ -n "$key" ] || return 0
  stamp=$(date +%Y%m%d-%H%M%S); run=$RUNS/$stamp-$kind; mkdir -p "$run"
  log "$kind: testing $url ($key) -> $run"
  local worker=test-game; [ "$kind" = mock ] && worker=test-mock
  "${SSH[@]}" "$SPARK" "bash aerobeat-latest/bin/latest-worker.sh $worker '$url' aerobeat-latest/runs/$stamp-$kind $sha" > "$run/worker.log" 2>&1 || true
  rsync -a "$SPARK:aerobeat-latest/runs/$stamp-$kind/" "$run/" && "${SSH[@]}" "$SPARK" "rm -rf aerobeat-latest/runs/$stamp-$kind"
  echo "$key" > "$run/key"
  if ! ls "$run"/*.log 2>/dev/null | grep -v -E '/(worker|browser)\.log$' | grep -q .; then
    log "$kind: runner produced no logs (infrastructure problem), see $run/worker.log"; send "$ME" "[latest] $kind test infrastructure failed; see $run/worker.log"; return 1; fi
  # A test fails only if it failed on the first try AND on the retry (flaky guard).
  if [ "$kind" = mock ]; then results_mock "$run"; else results_game "$run"; fi |
    awk -F'\t' '{s=$1; sub(/-retry$/,"",s); k=s"\t"$2; if($1!=s){r[k]=$3}else{f[k]=$3}} END{for(k in f){v=f[k]; if(v=="fail" && (k in r) && r[k]=="pass") v="pass"; if(v=="fail" && !(k in r)) v="fail"; print k"\t"v}}' | sort -u > "$run/results.tsv"
  if [ ! -s "$run/results.tsv" ]; then log "$kind: no results (infrastructure problem?), see $run/worker.log"; send "$ME" "[latest] $kind test produced no results; see $run/worker.log"; return 1; fi
  [ "$kind" = rc ] || { [ -f "$STATE/$kind.tested" ] && awk '{print $NF}' "$STATE/$kind.tested" > "$STATE/$kind.prevui"; echo "$key" > "$STATE/$kind.tested"; }
  # State change per test (suite+name). First run of a test only reports failures.
  local sf=$STATE/$kind.state.tsv; [ "$kind" = rc ] && sf=$STATE/rc-$(printf %s "$url" | md5sum | cut -c1-8).state.tsv; touch "$sf"
  new_fail=$(join -t $'\t' -a2 -e new -o 2.1,2.2,1.3,2.3 <(awk -F'\t' '{print $1"\x1f"$2"\t"$1"\t"$3}' "$sf" | sort -t $'\t' -k1,1) \
            <(awk -F'\t' '{print $1"\x1f"$2"\t"$1"\t"$3}' "$run/results.tsv" | sort -t $'\t' -k1,1) 2>/dev/null |
            awk -F'\t' '$4=="fail" && $3!="fail"' | cut -f1 | sed 's/\x1f/ · /' || true)
  fixed=$(join -t $'\t' -o 2.1,1.3,2.3 <(awk -F'\t' '{print $1"\x1f"$2"\t"$1"\t"$3}' "$sf" | sort -t $'\t' -k1,1) \
            <(awk -F'\t' '{print $1"\x1f"$2"\t"$1"\t"$3}' "$run/results.tsv" | sort -t $'\t' -k1,1) 2>/dev/null |
            awk -F'\t' '$2=="fail" && $3=="pass"' | cut -f1 | sed 's/\x1f/ · /' || true)
  cp "$run/results.tsv" "$sf"
  local npass nfail; npass=$(grep -c $'\tpass$' "$run/results.tsv" || true); nfail=$(grep -c $'\tfail$' "$run/results.tsv" || true)
  log "$kind: $npass pass, $nfail fail; new failures: $(printf '%s' "$new_fail" | grep -c . || true); fixed: $(printf '%s' "$fixed" | grep -c . || true)"
  # Publish this build's test status next to the page; the page label shows it (loader.js).
  if [ "$kind" != rc ]; then
    local prefix=review/latest-game; [ "$kind" = mock ] && prefix=review/latest-ui
    printf '{"source":"%s","ui":"%s","pass":%s,"fail":%s,"testedAt":"%s","failures":%s}\n' "${key%% *}" "${key##* }" "$npass" "$nfail" \
      "$(TZ=America/New_York date '+%b %-d, %-I:%M %p ET')" "$(awk -F'\t' '$3=="fail"{print $1" · "$2}' "$run/results.tsv" | cut -c1-140 | jq -R . | jq -sc .)" > "$run/status.json"
    "$AWS" "${P[@]}" s3 cp "$run/status.json" "$BUCKET/$prefix/status.json" --content-type application/json --cache-control no-cache --only-show-errors &&
      "$AWS" "${P[@]}" cloudfront create-invalidation --distribution-id "$DIST" --paths "/$prefix/status.json" --query Invalidation.Id --output text >/dev/null || log "$kind: status publish failed"
  fi
  [ -n "$new_fail$fixed" ] || return 0
  notify "$kind" "$key" "$url" "$run" "$new_fail" "$fixed" "$npass" "$nfail"
}

notify() { # one batched message per owner per tested build
  local kind=$1 key=$2 url=$3 run=$4 new_fail=$5 fixed=$6 npass=$7 nfail=$8 src ui lg lgsrc lgui body owners o shots
  src=${key%% *}; ui=${key##* }
  lg=$(cat "$STATE/$kind.lastgood" 2>/dev/null || true); lgsrc=${lg%% *}; lgui=${lg##* }
  [ "$nfail" = 0 ] && echo "$key" > "$STATE/$kind.lastgood"
  shots=$(ls "$run"/game-*/failure-*.png "$run"/shots 2>/dev/null | head -3 | tr '\n' ' ')
  body="[latest] $kind e2e on $url — $npass pass / $nfail fail."
  [ -n "$new_fail" ] && body+=$'\nNEW FAILURES:\n'"$(printf '%s\n' "$new_fail" | head -12 | sed 's/^/- /')"
  [ "$(printf '%s\n' "$new_fail" | grep -c .)" -gt 12 ] && body+=$'\n- … (see results.tsv)'
  [ -n "$fixed" ] && body+=$'\nFIXED:\n'"$(printf '%s\n' "$fixed" | head -12 | sed 's/^/- /')"
  local still; still=$(awk -F'\t' '$3=="fail"{print $1" · "$2}' "$run/results.tsv" | grep -vxF -f <(printf '%s\n' "$new_fail") | head -8 || true)
  [ -n "$still" ] && body+=$'\nStill failing (already reported):\n'"$(printf '%s\n' "$still" | cut -c1-160 | sed 's/^/- /')"
  body+=$'\n(A failure counts only if it repeats on an immediate retry.)'
  if [ "$kind" = rc ]; then body+=$'\n'"Release candidate (pinned build). Entry HTML sha256 $(echo "$key" | awk '{print $3}')…; test driver = the RC's own assembly commit $(short "${key##* }")."
  else
    local repo=aerobeat-web-assembly
    if [ -n "$lg" ]; then body+=$'\n'"Commits since last all-green build: $kind $(range_text $repo "$lgsrc" "$src") · UI $(range_text aerobeat-web-ui "$lgui" "$ui")"
    else body+=$'\n'"Tested: $kind $(short "$src") · UI $(short "$ui"). No all-green build yet, so no commit range."; fi
  fi
  body+=$'\n'"Logs: $run (results.tsv, *.log${shots:+, screenshots: $shots})"
  # Owners: the product's Lead always; the UI Lead when UI moved; C19 for VR gameplay failures.
  case $kind in game|rc) owners=$LEAD_GAME;; mock) owners=$LEAD_MOCK;; esac
  # UI Lead: whenever the UI commit differs from the previously tested build of this page.
  local prevui; prevui=$(cat "$STATE/$kind.prevui" 2>/dev/null || true)
  [ "$kind" != rc ] && [ "$ui" != "$prevui" ] && owners+=" $LEAD_UI"
  [ "$kind" != mock ] && printf '%s\n' "$new_fail" | grep -q '^vr · ' && owners+=" $LEAD_GAMEPLAY"
  for o in $owners; do send "$o" "$body"; done
  local what="$kind $(short "$src")/UI $(short "$ui")"; [ "$kind" = rc ] && what="RC $url (driver $(short "${key##* }"))"
  send "$C4" "[latest] $what: $npass pass/$nfail fail, $(printf '%s' "$new_fail" | grep -c . || true) new failures, $(printf '%s' "$fixed" | grep -c . || true) fixed; notified $(echo "$owners" | wc -w) Lead(s). $run"
}

rc_candidates() { # current release-candidate URLs (integration.html under /review/release/<v>/)
  "$AWS" "${P[@]}" s3 ls "$BUCKET/review/release/" | awk '/PRE [0-9]/{print $2}' | sed 's#/$##' | sort -V | tail -2 |
    while read -r v; do "$AWS" "${P[@]}" s3 ls "$BUCKET/review/release/$v/integration.html" >/dev/null 2>&1 && echo "$SITE/review/release/$v/integration.html"; done
}

# Manual conversion only: use the exact tested output without invoking the Spark worker.
manual_lock() {
  exec 9>"$STATE/deploy.lock"; flock -n 9 || { log 'stop deploy-loop first'; return 1; }
  local now; now=$(date +%s)
  [[ ! -e $STATE/hold-deploys-until || $(<"$STATE/hold-deploys-until") -le $now ]] || return 1
  [[ -s $STATE/pause-until && $(<"$STATE/pause-until") -gt $now ]] || { log 'pause test-loop first'; return 1; }
}

manual_game() {
  local dir=$2 game=$3 ui=$4 stage
  manual_lock
  [[ $game =~ ^[0-9a-f]{40}$ && $ui =~ ^[0-9a-f]{40}$ ]] || return 1
  [[ -s $dir/integration.html && -s $dir/status.json && -d $STATE/out-game ]] || return 1
  jq -e --arg g "$game" --arg u "$ui" '.kind=="game" and .source==$g and .ui==$u' "$dir/latest.json" >/dev/null
  git -C "$MIRRORS/aerobeat-web-assembly.git" cat-file -e "$game:scripts/release-fingerprint.js"
  stage=$(mktemp -d "$STATE/game-stage.XXXXXXXX")
  cp -R "$dir/." "$stage/"
  publish "$stage" review/latest-game integration.html
  mv "$STATE/out-game" "$stage.previous"
  mv "$stage" "$STATE/out-game"
  printf '%s %s\n' "$game" "$ui" > "$STATE/game.deployed"
  log "install-game: $game $ui; verify edge before installing Demo"
}

manual_mock() {
  local action=$1 dir=${2:-} old=$STATE/mock-rollback key pin current out=$STATE/out-mock game_ui
  manual_lock
  current=$(<"$STATE/mock.deployed")
  if [[ $action == install-mock ]]; then
    pin=$(mock_renderer)
    key=$(jq -er 'select(.kind=="mock") | [.source,.renderer,.ui] | join(" ")' "$dir/latest.json")
    read -r _ game_ui < "$STATE/game.deployed"
    [[ $game_ui =~ ^[0-9a-f]{40}$ && $key == "${current%% *} $pin $game_ui" && $current == "${current%% *} ${current##* }" ]] || return 1
    [[ -s $dir/index.html && -s $dir/status.json ]] || return 1
    mkdir "$old"
    cp -a "$out" "$old/out"
    curl -fsS "${MOCK_URL}status.json" -o "$old/out/status.json"
    printf '%s\n' "$current" > "$old/key"
    printf '%s\n' "$key" > "$old/replacement"
  else
    key=$(<"$old/key")
    [[ $current == "$key" || $current == "$(<"$old/replacement")" ]] || return 1
    dir=$old/out
  fi
  # Refresh mtimes so sync restores same-size mutable files as well as the entry.
  local stage; stage=$(mktemp -d "$STATE/mock-stage.XXXXXXXX")
  cp -R "$dir/." "$stage/"
  publish "$stage" review/latest-ui index.html
  mv "$out" "$stage.previous"
  mv "$stage" "$out"
  printf '%s\n' "$key" > "$STATE/mock.deployed"
  log "$action: $key; verify edge before restarting deploy-loop"
}

case "${1:-}" in
  install-game) manual_game "$@" ;;
  install-mock|rollback-mock) manual_mock "$@" ;;
  deploy-once) for k in ${2:-game mock}; do FORCE=1 deploy "$k" || true; done ;;
  test-once) test_kind "$2" "${3:-}" ;;
  deploy-loop)
    exec 9>"$STATE/deploy.lock"; flock -n 9 || { log "deploy-loop already running"; exit 0; }
    while :; do
      # Hold file: a Lead is capturing against the current pages; keep them frozen until the epoch inside it.
      if [ -f "$STATE/hold-deploys-until" ] && [ "$(date +%s)" -lt "$(cat "$STATE/hold-deploys-until")" ]; then sleep 30; continue; fi
      deploy game || true; deploy mock || true; sleep 60
    done ;;
  test-loop)
    exec 9>"$STATE/test.lock"; flock -n 9 || { log "test-loop already running"; exit 0; }
    # A restarted loop owns no remote run: stop any test left behind by the previous loop process.
    "${SSH[@]}" "$SPARK" 'systemctl --user stop "aerobeat-latest-test-*" 2>/dev/null; pkill -f "latest-worker.sh test-" || true' || true
    while :; do
      # Pause file: another team holds the Spark-D browser window until the epoch inside it.
      if [ -f "$STATE/pause-until" ] && [ "$(date +%s)" -lt "$(cat "$STATE/pause-until")" ]; then sleep 60; continue; fi
      for k in game mock; do
        [ -f "$STATE/$k.deployed" ] && [ "$(cat "$STATE/$k.deployed")" != "$(cat "$STATE/$k.tested" 2>/dev/null)" ] && { test_kind "$k" || true; }
      done
      for u in $(rc_candidates); do
        h=$(curl -fsS "$u" | sha256sum | cut -c1-16) || continue
        grep -qxF "$u $h" "$STATE/rc.tested" 2>/dev/null && continue
        test_kind rc "$u" && echo "$u $h" >> "$STATE/rc.tested"
      done
      sleep 60
    done ;;
  *) sed -n 2,16p "$0" >&2; exit 2 ;;
esac
