#!/usr/bin/env bash
# Publish ONLY the menu integration review build (branch menu-integration) to
# https://www.aerobeat-workouts.com/review/integration/ . Same hosting as publish-review.sh
# (S3 + CloudFront, AWS profile `aerobeat` on pico); touches nothing else under /review/.
# Build first: scripts/build-integration-review.sh (writes design/integration/, git-ignored).
set -euo pipefail
cd "$(dirname "$0")"
AWS=${AWS:-$HOME/.local/bin/aws}
P=(--profile aerobeat)
B=s3://aerobeat-site-843645575621/review/integration
DIST=E3OZ36G08CUEF8
[ -f integration/index.html ] || { echo "design/integration missing: run scripts/build-integration-review.sh" >&2; exit 1; }
"$AWS" "${P[@]}" s3 sync integration "$B" --delete --cache-control no-cache
# S3 guesses these content types wrong; wasm streaming refuses the wrong type.
for e in wasm:application/wasm task:application/octet-stream glb:model/gltf-binary woff2:font/woff2 otf:font/otf; do
  find integration -name "*.${e%%:*}" -printf '%P\n' | while read -r f; do
    "$AWS" "${P[@]}" s3 cp "$B/$f" "$B/$f" --content-type "${e#*:}" --metadata-directive REPLACE --cache-control no-cache >/dev/null
  done
done
"$AWS" "${P[@]}" cloudfront create-invalidation --distribution-id "$DIST" --paths "/review/integration/*" >/dev/null
echo "Published: https://www.aerobeat-workouts.com/review/integration/"
