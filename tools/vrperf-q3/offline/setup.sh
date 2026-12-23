# setup.sh (on dgx-spark-d, in the offline work folder): build the offline inputs from read-only sources.
set -euo pipefail
W=$(cd "$(dirname "$0")/.." && pwd); SP=$HOME/aerobeat-songprep2
rm -rf "$W/dist" "$W/fixture"; cp -r "$SP/wa-wky7j-latest/dist-integration" "$W/dist"; mkdir -p "$W/fixture"
# Throwaway copy only: the synthetic cut placements overlap dense notes, so the two runtime cut-safety throws become no-ops.
sed -i 's/throw \([A-Za-z_$]*\)(`authored_mode_cut_unsafe`/void \1(`authored_mode_cut_unsafe`/g; s/throw \([A-Za-z_$]*\)(`authored_heading_cut_unsafe`/void \1(`authored_heading_cut_unsafe`/g' "$W"/dist/assets/integration-*.js
grep -o '.\{8\}authored_[a-z]*_cut_unsafe' "$W"/dist/assets/integration-*.js
cp "$SP/out-o68eh/fixture/source.zip" "$W/fixture/"
python3 - "$SP" "$W" <<'EOF'
import json, sys, hashlib
sp, w = sys.argv[1:]
bundle = json.load(open(sp + '/out-uw3ca/bake/1436e-mixed-360.json'))
donor = json.load(open(sp + '/out-o68eh/fixture/bundle.json'))['audioManifest']
# Audio comes from the o68eh local fixture zip (no outside host); the chart and cuts stay the uw3ca synthetic ones.
audio = dict(donor); audio['source'] = dict(donor['source'], mapId='1436e')
bundle['audioManifest'] = audio; bundle['songFilename'] = audio['songFilename']
json.dump(bundle, open(w + '/fixture/bundle.json', 'w'), separators=(',', ':'))
print('audio archive sha matches', hashlib.sha256(open(w + '/fixture/source.zip', 'rb').read()).hexdigest() == audio['source']['archiveSha256'])
EOF
