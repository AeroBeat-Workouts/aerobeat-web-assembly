# TRELLIS hand replacement and later R6 rig integration (.8)

## Actual first call completed — this GO is consumed

ONE actual hands-neutral call exited0 in40.037sec, physical cleanup22:38:08ET on2026-12-06. High111780tri/low5442tri, one closed manifold component/LOD, zero maps; all16actual views inspected. **Art is NOT qualified:** angular palms/fingertips, high-wrist fan pinching and washed-out diagnostic shading remain. Full results/resource proof/defects: `design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-001/README.md`. No retry/fix/rig/pose/export followed. The templates below record the first-call layout, not fresh execution authority. Parent must inspect/send the four requested views before any later approved rig work.

The unexecuted procedural Boolean prototype is discarded. Its builder/launcher/laneREADME are restored exactly to847da6fc. Actual003/raw diagnoses remain untouched; no procedural004 call.

## Canonical .9 handoff

Consume only the actual successful .9 outputs after parent checkpoint, separate GO and .9 physical cleanup:

- Qualified `BODY_DIRECTORY`: remote `/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-003/`, not failed001/002.
- Actual local directory: `design/ghosts/evidence/round7-trellis-prep-001/trellis-body-003/`.
- Files: `high-body.ply`, `low-body.ply`, `geometry.json`.

They are ALREADY +Y-up/−Z-front, rotation(-x,z,y), uniformly registered height3.42/floor0. **No second rotation, scale or independent normalization.** Native PLY import uses identity I/O axes/global_scale1/no vertex merging; actual imported counts and bounds must match the appropriate JSON stage. The Y-forward/Z-up importer settings are identity numeric I/O, not a second semantic registration.

Actual body003 is high59993vertices/119998triangles and low2494vertices/5000triangles. Derived bounds remain as supplied (including nonzero reconstruction-floor extrema); no renormalization. .8 owns actual wrist-cut measurements, removal of old curled hands and new geometry. Explicit signed X cuts are positive Left/negative Right, measured from valid canonical retopo geometry—not raw-review pixels or012 framing. The helper computes LOD-specific loops; no reused high/low vertex indices. .9 is not assigned hand work or extra landmark artifacts.

## Owned helper behavior

`scripts/ghosts-r7-trellis-hands-rig.py` removes all geometry distal to the selected wrist planes, builds shared-root flat palm/four straight adjacent fingers/relaxed thumb, then bridges each surviving wrist loop. Palms lieXZ/normal−Y; no extra finger bones. Proximal body vertices are not refit, remeshed or normalized. Body materials are cleared for zero-map clay review.

The actual pure-Python generator creates398triangles per unattached hand and one16-edge wrist opening, without extra boundary/nonmanifold edge incidence in its source check. Wrist bridges also consume triangles. First native cut/bridge and attached counts PASS the reported topology/budgets; art is NOT qualified and triangle self-intersections were not independently exhaustively tested. Stop on invalid attachment or final low>=6000. Counts are not an art PASS.

Default: four body views perLOD, high/low dorsal/palmar hand closeups, `hands.blend`, source and `result.json`. Camera positions/768²/ORTHO4.15 unchanged; no unregistered overlay. These actual hand/body views precede rigging.

Optional `--rig` requires later approval. It uses the exact00631-joint rest/hierarchy/sharedrig, existing heat/spatial/twist and extracted elbow/shaft fields plus existing Wrist/Hand blend; max4 normalized weights. Saves `rigged.blend`; no poses, clips, GLBs, maps, scores or publication authored.

The helper reports actual wrist-loop center versus frozen Wrist and actual imported body bounds versus frozen toe tails, without silently moving bones/body. Prior raw boundsZmin−.301752 versus ToeBase−.40 show≥.098248 outside the raw body's bound; this is not final retopo/foot-center registration. Other real joint mismatches still need actual-body inspection before rig qualification.

## CPU checks / later command

```sh
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --self-check
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --help
# After actual .9 output exists; check only, no Blender import:
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --check-inputs \
  --body-dir "$BODY_DIRECTORY" --left-cut-x "$LEFT_WRIST_X" \
  --right-cut-x "$RIGHT_WRIST_X" --out "$FRESH_HANDS_OUTPUT"
```

The later native call uses those arguments without `--check-inputs`. Parent raised the hand-review render to64 CPU samples because the actual12-sample body003 views are visibly grainy; geometry and cameras are unchanged. This improves inspection, not model or scoring acceptance. The separate first-call GO authorized exactly four-file staging and one bounded CPU hands-neutral run, now completed; it authorizes no further native call or rig/pose/export/GPU work. Actual body003 `--check-inputs` PASS with measured cuts: sourceOnly=true/bpyLoaded=false. This file/metadata check is separate from actual PLY cross-section measurements and is NOT a native attachment/art pass.

## Minimal future remote layout

Reuse remote `ROOT=/home/derrick/aerobeat-asset-pilot/ghosts-r7-001`. At a later GO, verify/stage ONLY these four regular files with exactly these relative paths:

- `scripts/ghosts-r7-trellis-hands-rig.py` — actual entry point.
- `scripts/ghosts-r7-reference-blender.py` — imports parameter/camera data and rig_module only; NEVER its procedural build/main.
- `design/ghosts/evidence/round6-standard-001/rigged-006/rig-stage-005.py`.
- `design/ghosts/evidence/round6-standard-001/rigged-006/character.blend`.

Bind ROOT read-only at `/repo`: entry point `/repo/scripts/...` gives BOTH modules' `__file__.parents[1] == /repo`; rig_module and character.blend therefore resolve the exact frozen006 paths. Bind the successful BODY_DIRECTORY read-only at `/input`, and a new empty results PARENT at `/results`; `/results/neutral-001` must NOT exist (the helper creates it).

Existing remote watchdog remains `/home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py`. No entire repo/dist/private outputs, approved012 image, rig-contract, hand library, R5 body/rig driver or baseline GLBs are required for this first native call. Remote `--self-check` WOULD require baseline high.glb/low.glb; do not copy them just to repeat the already-passed local check. Later approved --rig additionally needs `scripts/ghosts-r6-standard-blender.py` for AST extraction only; it is unnecessary now. Use the existing immutable CPU image (actual body001 identified Blender4.0.2), no install/pull/GPU flag or replacement executable.

## Measurement dependency BEFORE an actual hand call

Local read-only actual body003 measurement is complete: `LEFT_WRIST_X=1.300137`, `RIGHT_WRIST_X=-1.290137`. Retain Left x<=cut and Right x>=cut. Both LODs have exactly one simple degree2 intersection cycle per side (high78/74edges, low17/16). Cuts sit at measured narrow wrist necks before the distal palm flare/curl branches. Analytical clipping of original actual triangles leaves one component/two wrist boundaries/Euler0/genus0 for both LODs, removing the input genus4 curled-hand handles; this is measurement, NOT native BMesh attachment proof. Full centers/ranges and method: `design/ghosts/evidence/round7-blender-001/wrist-body003/README.md`, actual data `measurement.json`. All8 actual high/low views were inspected. No guessed1.42/raw-view/overlay measurement or model registration was used. These exact measurements were used in the one successful actual call; all four native cycle counts agree. Native art residuals are recorded above. Keep --rig OFF; parent four-view/hand-closeup review comes first.

## Historical single-shell launch template — no rerun authority

Only after successful .9 artifacts, physical cleanup, parent checkpoint and SEPARATE GO. Parent supplies BODY_DIRECTORY, measured LEFT_WRIST_X/RIGHT_WRIST_X and a fresh absolute Unix AEROBEAT_COMPUTE_STOP_AT. This dedicated shell starts the observer alongside the native call, not in a later agent turn. Run it as one managed background job and collect that job. The guard leaves at least360sec for300sec native/270sec watchdog plus cleanup.

```bash
set -euo pipefail
[[ $(hostname -s) == dgx-spark-b ]]
taskset -pc 0-7 $$ >/dev/null
ROOT=/home/derrick/aerobeat-asset-pilot/ghosts-r7-001
: "${BODY_DIRECTORY:?successful actual .9 directory}" "${LEFT_WRIST_X:?actual measurement}" "${RIGHT_WRIST_X:?actual measurement}" "${AEROBEAT_COMPUTE_STOP_AT:?fresh parent deadline}"
(( AEROBEAT_COMPUTE_STOP_AT - $(date +%s) > 360 ))
unit=aerobeat-r7-trellis-hands-neutral-001
results="$ROOT/trellis-hands-results-001"
# GO-time staging only: all four source/frozen files verified; inputs valid;
# standing claim/host/headroom/physical .9/helper/GPU cleanup checked first.
[[ ! -e $results ]]; mkdir "$results"
trap 'docker stop --time 15 "$unit" >/dev/null 2>&1 || true; systemctl --user stop "$unit" >/dev/null 2>&1 || true' EXIT
systemd-run --user --pipe --wait --unit="$unit" \
 -p AllowedCPUs=0-7 -p CPUAffinity=0-7 -p MemoryMax=32G -p MemorySwapMax=0 \
 -p KillMode=control-group -p TimeoutStopSec=20s -p RuntimeMaxSec=300s \
 /usr/bin/python3 /home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py \
 --log "$results/memory.jsonl" --timeout 270 --container "$unit" -- \
 docker run --rm --pull=never --network=none --name "$unit" \
 --memory=32g --memory-swap=32g --cpuset-cpus=0-7 \
 -e OMP_NUM_THREADS=4 -e OPENBLAS_NUM_THREADS=4 -e MKL_NUM_THREADS=4 \
 -e CUDA_VISIBLE_DEVICES= -e NVIDIA_VISIBLE_DEVICES=none \
 -v "$ROOT:/repo:ro" -v "$BODY_DIRECTORY:/input:ro" -v "$results:/results" -w /repo \
 sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555 \
 blender -b -t 4 --python-exit-code 1 --python /repo/scripts/ghosts-r7-trellis-hands-rig.py -- \
 --body-dir /input --left-cut-x "$LEFT_WRIST_X" --right-cut-x "$RIGHT_WRIST_X" \
 --out /results/neutral-001 >"$results/run.log" 2>&1 &
run=$!; status=0
while kill -0 "$run" 2>/dev/null; do
 python3 - "$unit" >>"$results/live-threads.jsonl" <<'PY' || { status=1; break; }
import json,os,subprocess,sys,time
from pathlib import Path
unit=sys.argv[1];roots=[]
def query(command):
    try:return subprocess.check_output(command,text=True,stderr=subprocess.DEVNULL,timeout=2).strip()
    except (subprocess.CalledProcessError,subprocess.TimeoutExpired):return ''
cg=query(['systemctl','--user','show',unit,'-p','ControlGroup','--value'])
if cg:roots.append(('native',cg))
pid=query(['docker','inspect','--format','{{.State.Pid}}',unit])
try:
    if pid and int(pid)>0:roots.append(('docker',Path('/proc/'+pid+'/cgroup').read_text().split('0::',1)[1].strip()))
except FileNotFoundError:pass
print(json.dumps({'time':time.time(),'rootsFound':[x[0] for x in roots]}),flush=True)
for label,cg in roots:
    root=Path('/sys/fs/cgroup'+cg);masks={};exited=[]
    try:
        limits={name:(root/name).read_text().strip() for name in ('memory.max','memory.swap.max','cpuset.cpus.effective')}
        tids={int(t) for path in root.rglob('cgroup.threads') for t in path.read_text().split()}
    except FileNotFoundError:continue
    for tid in tids:
        try:masks[tid]=sorted(os.sched_getaffinity(tid))
        except ProcessLookupError:exited.append(tid)
    print(json.dumps({'time':time.time(),'kind':label,'cgroup':cg,'limits':limits,'threadAffinities':masks,'exitedBeforeAffinityRead':exited}),flush=True)
    if masks:
        assert all(set(mask)<=set(range(8)) for mask in masks.values())
        assert limits['memory.max']=='34359738368' and limits['memory.swap.max']=='0'
PY
 sleep 1
done
if (( status )); then docker stop --time 15 "$unit" || true; systemctl --user stop "$unit" || true; fi
wait "$run" || status=$?
exit "$status"
```

The existing watchdog retains the102GiB-used/8GiB-available host stop. Docker memory-swap equal to memory means no container swap; cgroup memory.swap.max must be0. Actual live evidence must contain nonempty native AND Docker thread snapshots/limits, not startup/after-exit defaults; missing coverage is an honest gap, never a rerun. Capture physical native/container/PID/cgroup/watchdog/GPU cleanup after collection, retaining the claim and failed evidence. No cleanup or proof is claimed by this source template.
