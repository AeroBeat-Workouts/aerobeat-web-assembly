#!/usr/bin/env bash
# Publish the menu-theme review pages to https://www.aerobeat-workouts.com/review/
# (public, so Derrick can open them on his Quest, which is not on the tailnet).
# Hosting set up by the "AeroBeat bsgen" session: S3 bucket + CloudFront, AWS profile `aerobeat` on pico.
# The app deploy (aerobeat-website/ops/deploy.sh) excludes review/*, so this never touches the game.
set -euo pipefail
cd "$(dirname "$0")"
AWS=${AWS:-$HOME/.local/bin/aws}
P=(--profile aerobeat)
B=s3://aerobeat-site-843645575621/review
DIST=E3OZ36G08CUEF8

# MediaPipe runtime + model are git-ignored; put them in place first.
node theme-demo/mediapipe-assets.mjs >/dev/null

"$AWS" "${P[@]}" s3 sync theme-demo "$B/theme-demo" --delete --cache-control no-cache --exclude "*-shots/*" --exclude "*probe*.mjs" --exclude "mediapipe-assets.mjs" --exclude "review-e2e.mjs" --exclude "goldens/*" --exclude ".e2e-cache/*" --exclude ".gitignore"
"$AWS" "${P[@]}" s3 sync hand-ui/assets "$B/hand-ui/assets" --delete --cache-control no-cache
"$AWS" "${P[@]}" s3 sync vr-visual-test "$B/vr-visual-test" --delete --cache-control no-cache
"$AWS" "${P[@]}" s3 sync vr-menu-handoff "$B/vr-menu-handoff" --delete --cache-control no-cache
"$AWS" "${P[@]}" s3 sync remix-tests "$B/remix-tests" --delete --cache-control no-cache --exclude "src/*"
for c in aqua-surroundings frutiger-aero-panels frutiger-aero-360 frutiger-aero-360-v2 frutiger-aero-360-v3 frutiger-aero-360-v4; do "$AWS" "${P[@]}" s3 sync "theme-concepts/$c" "$B/theme-concepts/$c" --delete --cache-control no-cache --exclude "shots.mjs" --exclude "sheets.py" --exclude "reference/*.mp4" --exclude "scripts/*" --exclude "e2e*" --exclude "*/e2e.mjs" --exclude "work/*" --exclude "*.py"; done
"$AWS" "${P[@]}" s3 sync components "$B/components" --delete --cache-control no-cache --exclude "*.mjs" --exclude "shots/*/*" --exclude ".gitignore" --exclude "kit/costs.json"
"$AWS" "${P[@]}" s3 sync gameplay-hud-proposal "$B/gameplay-hud-proposal" --delete --cache-control no-cache --exclude "shots.mjs"
"$AWS" "${P[@]}" s3 cp index.html "$B/index.html" --cache-control no-cache

# S3 guesses these content types wrong; wasm streaming refuses the wrong type.
for e in wasm:application/wasm task:application/octet-stream glb:model/gltf-binary ply:application/octet-stream; do
  for d in theme-demo vr-visual-test vr-menu-handoff; do find "$d" -name "*.${e%%:*}" -printf '%P\n' | while read -r f; do
    "$AWS" "${P[@]}" s3 cp "$B/$d/$f" "$B/$d/$f" --content-type "${e#*:}" --metadata-directive REPLACE --cache-control no-cache >/dev/null
  done; done
done

"$AWS" "${P[@]}" cloudfront create-invalidation --distribution-id "$DIST" --paths "/review/*" >/dev/null
echo "Published: https://www.aerobeat-workouts.com/review/"
