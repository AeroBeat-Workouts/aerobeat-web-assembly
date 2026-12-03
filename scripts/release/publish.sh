#!/usr/bin/env bash
# Publish an AeroBeat release to https://www.aerobeat-workouts.com. Dry run unless --apply.
#
#   scripts/release/publish.sh stage          <v> [--apply]  candidate -> /review/release/<v>/ (public E2E before release)
#   scripts/release/publish.sh release        <v> [--apply]  scheduled release: /review/latest/ + immutable /releases/<v>/ + GitHub Release v<v>
#   scripts/release/publish.sh verify         <v> [--apply]  /review/latest/version.json == <v>, then public gates there
#   scripts/release/publish.sh promote-stable <v> --apply --stable-approved
#                                                 /releases/<v>/ -> site root (aerobeat-website/ops/deploy.sh). Never automatic:
#                                                 only when Derrick and the Coordinator decide. Rollback = promote-stable an older version.
#   scripts/release/publish.sh verify-stable  <v> [--apply]  root version.json == <v>, then public gates on the root
#
# Build dir: releases/<v>/build (written by scripts/release/gates.mjs). Tuple: releases/<v>/tuple.json.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

CMD="${1:-}"; V="${2:-}"; APPLY=0; STABLE_OK=0
for arg in "${@:3}"; do [ "$arg" = --apply ] && APPLY=1; [ "$arg" = --stable-approved ] && STABLE_OK=1; done
[[ "$CMD" =~ ^(stage|release|verify|promote-stable|verify-stable)$ && "$V" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || {
  sed -n '2,12p' "$0" >&2; exit 2; }

AWS="${AWS:-$HOME/.local/bin/aws}"
P=(--profile aerobeat)
BUCKET=s3://aerobeat-site-843645575621
DIST=E3OZ36G08CUEF8
SITE=https://www.aerobeat-workouts.com
WEBSITE="${WEBSITE:-$ROOT/../aerobeat-website}"
GH_REPO=AeroBeat-Workouts/aerobeat-web-assembly
REL="releases/$V"
BUILD="$REL/build"
TYPES=(wasm:application/wasm task:application/octet-stream glb:model/gltf-binary woff2:font/woff2 otf:font/otf)

# Print a command; run it only with --apply.
run() { printf '+'; printf ' %q' "$@"; printf '\n'; if [ "$APPLY" = 1 ]; then "$@"; fi; }
die() { echo "publish: $*" >&2; exit 1; }
need_build() {
  [ -f "$BUILD/index.html" ] && return
  [ "$APPLY" = 1 ] && die "$BUILD/index.html missing: build the candidate with scripts/release/gates.mjs first"
  echo "# note: $BUILD/index.html missing (fine for a dry run)"
}
# S3 guesses these content types wrong; wasm streaming refuses the wrong type.
fix_types() { # <s3 prefix>
  local spec f
  for spec in "${TYPES[@]}"; do
    if [ -d "$BUILD" ]; then
      find "$BUILD" -name "*.${spec%%:*}" -printf '%P\n' | while read -r f; do
        run "$AWS" "${P[@]}" s3 cp "$1/$f" "$1/$f" --content-type "${spec#*:}" --metadata-directive REPLACE --cache-control no-cache --only-show-errors
      done
    else
      echo "# would set content type ${spec#*:} on every *.${spec%%:*} under $1"
    fi
  done
}
invalidate() { run "$AWS" "${P[@]}" cloudfront create-invalidation --distribution-id "$DIST" --paths "$@"; }
release_exists() { "$AWS" "${P[@]}" s3 ls "$BUCKET/releases/$V/index.html" >/dev/null 2>&1; }

[ "$APPLY" = 1 ] || echo "# dry run: commands are printed, not run (add --apply)"

case "$CMD" in
  stage)
    need_build
    run "$AWS" "${P[@]}" s3 sync "$BUILD" "$BUCKET/review/release/$V/" --delete --cache-control no-cache --only-show-errors
    fix_types "$BUCKET/review/release/$V"
    invalidate "/review/release/$V/*"
    echo "Staged: $SITE/review/release/$V/"
    echo "Next: node scripts/release/gates.mjs --version=$V --url=$SITE/review/release/$V/"
    ;;
  release)
    need_build
    [ -f "$REL/tuple.json" ] || [ "$APPLY" = 0 ] || die "$REL/tuple.json missing: run scripts/release/tuple.js write"
    if [ "$APPLY" = 1 ] && release_exists; then die "$BUCKET/releases/$V/ already exists; releases are immutable (ship a new patch)"; fi
    echo "# refuses if $BUCKET/releases/$V/index.html already exists"
    run "$AWS" "${P[@]}" s3 sync "$BUILD" "$BUCKET/releases/$V/" --cache-control no-cache --only-show-errors
    fix_types "$BUCKET/releases/$V"
    run "$AWS" "${P[@]}" s3 sync "$BUILD" "$BUCKET/review/latest/" --delete --cache-control no-cache --only-show-errors
    fix_types "$BUCKET/review/latest"
    invalidate "/releases/$V/*" "/review/latest/*"
    ZIP="$REL/aerobeat-$V-web.zip"
    NOTES="$REL/release-notes.md"
    run rm -f "$ZIP"
    run bash -c "cd '$BUILD' && zip -qr '$ROOT/$ZIP' ."
    run node scripts/release/notes.js --version="$V" --out="$NOTES"
    TARGET="${TARGET:-$( [ -f "$REL/tuple.json" ] && node -p "require('./$REL/tuple.json').assembly.commit" || echo '<assembly commit from tuple>')}"
    run gh release create "v$V" --repo "$GH_REPO" --target "$TARGET" --title "AeroBeat $V" --notes-file "$NOTES" "$ZIP" "$REL/tuple.json"
    echo "Released: $SITE/releases/$V/ and $SITE/review/latest/ (the site root is unchanged; see promote-stable)"
    echo "Next: scripts/release/publish.sh verify $V --apply"
    ;;
  promote-stable)
    [ "$APPLY" = 0 ] || [ "$STABLE_OK" = 1 ] || die "promote-stable changes the public site root; it needs --stable-approved (Derrick and the Coordinator decided)"
    if [ "$APPLY" = 1 ]; then release_exists || die "$BUCKET/releases/$V/ does not exist; only kept releases can be promoted"; fi
    echo "# requires $BUCKET/releases/$V/index.html to exist"
    [ -x "$WEBSITE/ops/deploy.sh" ] || die "$WEBSITE/ops/deploy.sh not found (set WEBSITE=<aerobeat-website checkout>)"
    TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
    run "$AWS" "${P[@]}" s3 sync "$BUCKET/releases/$V/" "$TMP" --only-show-errors
    run env AWS_PROFILE=aerobeat AWS="$AWS" "$WEBSITE/ops/deploy.sh" "$TMP"
    # Downloaded kept files retain old times. Force non-assets even when sync
    # skips older same-size files. Website deployment already handles immutable
    # hashed assets; do not replace their long-cache headers with kept no-cache.
    run "$AWS" "${P[@]}" s3 cp "$BUCKET/releases/$V/" "$BUCKET/" --recursive --exclude "assets/*" --only-show-errors
    invalidate "/*"
    run curl -fsS -o "$TMP/live-version.json" "$SITE/version.json?ts=$(date +%s)"
    run node --input-type=module -e '
      import { readFileSync } from "node:fs";
      const [dir, wanted] = process.argv.slice(1);
      const kept = JSON.parse(readFileSync(`${dir}/version.json`, "utf8"));
      const live = JSON.parse(readFileSync(`${dir}/live-version.json`, "utf8"));
      if (kept.product !== wanted || live.product !== wanted ||
          !kept.commit || live.commit !== kept.commit) {
        throw new Error(`promoted version mismatch: wanted ${wanted}/${kept.commit}, got ${live.product}/${live.commit}`);
      }
      console.log(`Verified promoted root: ${live.product} @${live.commit}`);
    ' "$TMP" "$V"
    echo "Promoted $V to $SITE/ (run: scripts/release/publish.sh verify-stable $V --apply)"
    ;;
  verify|verify-stable)
    BASE="$SITE/review/latest/"; [ "$CMD" = verify-stable ] && BASE="$SITE/"
    printf '+ curl -fsS %sversion.json  # product must equal %s
' "$BASE" "$V"
    if [ "$APPLY" = 1 ]; then
      LIVE="$(curl -fsS "${BASE}version.json?ts=$(date +%s)" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).product))')"
      [ "$LIVE" = "$V" ] || die "version at $BASE is '$LIVE', expected $V"
      echo "version.json at $BASE: $LIVE"
    fi
    [ -f scripts/release/gates.mjs ] || [ "$APPLY" = 0 ] || die "scripts/release/gates.mjs not found: cannot run public gates"
    run node scripts/release/gates.mjs --version="$V" --url="$BASE"
    ;;
esac
