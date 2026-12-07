# TRELLIS hand replacement and proper31 rig integration (.8)

## Proper31 rig source ready — NO native/staging authority

Actual002 is accepted as an adequate GAMEHAND candidate to proceed, not unconditional art approval. Parent opened eight new views and sent C4 four-view milestone edb4dee9 at23:34ET. No further hand/clay loop. The completed002 GO is consumed; this new pass is SOURCE ONLY.

`--input-hands` is now the only rig mode. It loads the accepted002 saved TRELLIS high/low and R6Rig once; it never imports PLY, cuts, regenerates hands or renders16 neutral views. The old rebuild-with-`--rig` route is REMOVED and that flag is rejected (no prefix abbreviation).

- HIGH saved `wrist_Left`/`wrist_Right` anchors drive one shared31 rig. Per side, translate Wrist/Hand heads+tails by oldWrist→actualanchor; keep ForeArm/Elbow heads, split ForeArm→ForeArmTwist at the midpoint to actualwrist, set Elbow tail to that midpoint. Exactly10 bones allowed; all31 names/parents and the other21 rest matrices preserved. Changed shafts retain their old front-facing roll reference projected onto the new axis. No fingers/feet/whole-body refit.
- Reuse frozen R6 skin_mesh with actual heatComplete/heatError reporting, plus existing AST-extracted hinge weights. A small post-field corrects ONLY distal ForeArm/ForeArmTwist/Wrist/Hand shares along actual3D shafts: smooth elbow entry, shaft→Wrist over the final half-Wrist-length, Wrist→Hand over the actual Wrist segment. Other fields retained, max4 pruned/normalized. No old fixed1.42 distal field or posed vertex payload.
- Native guards preserve exact raw vertices/faces/material slots/world transforms, closed topology, high<=120000/low<6000/zeroMaps, sharedRig, no unweighted vertices/max4/sum tolerance1e-5, neutral identity bone bases/no action. Camera/clay/scene are not touched. Output: fresh `rigged.blend`, `result.json` (heat outcome/actual weights/allowed before-after rest), `source.py`, actual loaded fitted `rig-contract.json`. No GLB/pose/export. Pose adapter stays parked/unchanged; its actual-rig contract convention is compatible.

Diagnosis completed BEFORE edits and real source-check results: `design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-002/source-rig-001.md`. Actual production fit/field functions + real002 metadata/input, unchanged hand-generator self-check, --help/compile/strict rejected --rig and original body003 --check-inputs PASS; bpyLoaded=false. Native heat/roll/geometry/weights remain UNTESTED.

Future minimal layout, ONLY after parent review/checkpoint and SEPARATE actual rig GO: same old four ROOT files listed below PLUS `scripts/ghosts-r6-standard-blender.py` (AST hinge extraction only; never run its main). ROOT remains RO. Bind actual002 `neutral-002/hands.blend` RO at `/input/hands.blend`; native needs ONLY that input file, no metadata sidecar. Local source-only checks use its adjacent actual result.json. Bind a NEW empty results parent RW; `/results/rig-001` must not exist. Keep the same pinned CPU image, standing claim/fresh admission, native+Docker32GiB/noSwap/CPUs0–7/all-TID proof/threads4/env4/runtime300/watch270/prestarted observer/headroom/physical cleanup. Fresh unit/deadline/results must come with the later GO; no launch/staging performed now.

```sh
# Future INNER deliverable command, NOT execution permission:
blender -b -t 4 --python-exit-code 1 \
  --python /repo/scripts/ghosts-r7-trellis-hands-rig.py -- \
  --input-hands /input/hands.blend --out /results/rig-001
# Local source-only checks, no bpy or output creation:
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --self-check \
  --input-hands design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-002/neutral-002/hands.blend
```

## Actual002 completed — this GO is consumed

ONE actual hands-neutral002 exited0 in42.034sec; physical cleanup23:21:47ET on2026-12-06. Actual high112084tri/low5508tri, each one closed manifold component, zero boundary/nonmanifold/degenerate/inconsistent-winding counts/maps. All16 actual views personally compared pairwise with001. Contrast is substantially clearer, palms narrower and fingers blunter. Residuals: high cuff ridges/folds, angular palm/heel panels, flat-ended low-poly fingertips and thin pointed thumb silhouettes. **Not an unconditional art PASS:** parent/C4 review remains. Full actual counts, BOTH-LOD comparisons, review state and resources: `design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-002/README.md`.

No second native/probe/source fix/rig/pose/export/scoring followed. Both actual cgroups were physically absent and all47 observed TIDs exited AFTER collection; claim retained. The002 unit/results command below is historical and MUST NOT be reused as authority. Parent checkpoint/C4 milestone precedes any later separately approved rig-fit work.

## Source002 checkpoint history — subsequently exercised once

The single approved source correction follows the ACTUAL001 failed-art diagnosis, completed before edits: `design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-001/diagnosis-002.md`.

- Existing hand vertices now form an oval wrist, narrower rounded heel/knuckle arch, blunted tips and a less splayed thumb. Four straight adjacent fingers and the398-triangle/open16-edge hand topology remain.
- ONE new ring matches every actual cut vertex at0.018distal distance, blending toward an oval, then reuses the existing bridge into the oval hand root at0.050. Retained source-body vertices are NOT moved. No global smoothing/remesh/decimation/refit.
- Conditional budget projection:112084high/5508low (+304/+66 from001), leaving492low triangles; NOT native results. Actual runtime guards enforce high<=120000/low<6000 and closed topology.
- Diagnostic review now explicitly sets zero-map gray0.45clay, fresh non-node world.color0.25, Standard/None/exposure−0.7/gamma1/sRGB/no curve mapping/no denoising. Actual configured values print BEFORE rendering and enter result.review.64samples, lights, full-body768²/ORTHO4.15 and512²closeups/camera directions are unchanged. Main renderer453d94aa/scorer/originalB/.90 are untouched.

Actual revised generator/self-check, --help, compile and REALbody003 --check-inputs PASS, sourceOnly=true/bpyLoaded=false. Checks protect the single open wrist/closed interior, one connected disk, finite/nondegenerate faces, four straight separated fingers, blunt caps/thumb and frozen31-joint source contract. At this source checkpoint, native attachment/002appearance were UNTESTED; actual002 results above now supersede that state. Source passes alone are not art acceptance.

After parent review/checkpoint and a SEPARATE GO with fresh slot/resource checks and NEW absolute deadline ONLY, use NEW remote results parent `/home/derrick/aerobeat-asset-pilot/ghosts-r7-001/trellis-hands-results-002` and unit/container `aerobeat-r7-trellis-hands-neutral-002` (both must be fresh). Keep the same approved immutable CPU image, four-file ROOT layout and RO input/source mounts. Required native+Docker32GiB/noSwap/CPUs0–7/ALL-TID0–7 proof, threads4/env4, runtime300/watch270, same-shell observer BEFORE the call, host headroom guard and complete physical cleanup remain. The following records the subsequently consumed002 INNER command. It is NOT rerun authority; its unit/results paths are no longer fresh:

```sh
blender -b -t 4 --python-exit-code 1 \
  --python /repo/scripts/ghosts-r7-trellis-hands-rig.py -- \
  --body-dir /input --left-cut-x 1.300137 --right-cut-x -1.290137 \
  --out /results/neutral-002
```

--rig remains OFF. At this source-only checkpoint no remote/staging/native/Docker/model/rig/pose/export/publication/dependency/GPU action had been taken. The separately approved actual002 call above has now occurred and ALL16 same-view inspections were completed. No additional call/source-fix/auditor loop is authorized.

## Actual first call completed — this GO is consumed

ONE actual hands-neutral call exited0 in40.037sec, physical cleanup22:38:08ET on2026-12-06. High111780tri/low5442tri, one closed manifold component/LOD, zero maps; all16actual views inspected. **Art is NOT qualified:** angular palms/fingertips, high-wrist fan pinching and washed-out diagnostic shading remain. Full results/resource proof/defects: `design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-001/README.md`. No further native call followed under that first GO. The later source correction and separately approved actual002 call are recorded above; no rig/pose/export followed. The templates below record the first-call layout, not fresh execution authority. Parent must inspect/send the four requested views before any later approved rig work.

The unexecuted procedural Boolean prototype is discarded. Its builder/launcher/laneREADME are restored exactly to847da6fc. Actual003/raw diagnoses remain untouched; no procedural004 call.

## Canonical .9 handoff

Consume only the actual successful .9 outputs after parent checkpoint, separate GO and .9 physical cleanup:

- Qualified `BODY_DIRECTORY`: remote `/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001/trellis-body-003/`, not failed001/002.
- Actual local directory: `design/ghosts/evidence/round7-trellis-prep-001/trellis-body-003/`.
- Files: `high-body.ply`, `low-body.ply`, `geometry.json`.

They are ALREADY +Y-up/−Z-front, rotation(-x,z,y), uniformly registered height3.42/floor0. **No second rotation, scale or independent normalization.** Native PLY import uses identity I/O axes/global_scale1/no vertex merging; actual imported counts and bounds must match the appropriate JSON stage. The Y-forward/Z-up importer settings are identity numeric I/O, not a second semantic registration.

Actual body003 is high59993vertices/119998triangles and low2494vertices/5000triangles. Derived bounds remain as supplied (including nonzero reconstruction-floor extrema); no renormalization. .8 owns actual wrist-cut measurements, removal of old curled hands and new geometry. Explicit signed X cuts are positive Left/negative Right, measured from valid canonical retopo geometry—not raw-review pixels or012 framing. The helper computes LOD-specific loops; no reused high/low vertex indices. .9 is not assigned hand work or extra landmark artifacts.

## Owned helper behavior

`scripts/ghosts-r7-trellis-hands-rig.py` removes all geometry distal to the selected wrist planes, builds shared-root flat palm/four straight adjacent fingers/relaxed thumb, then bridges each surviving wrist loop. Palms lieXZ/normal−Y; no extra finger bones. Proximal body vertices are not refit, remeshed or normalized. Body material slots are cleared, then explicit zero-map gray clay is assigned for review.

The actual pure-Python generator creates398triangles per unattached hand and one16-edge wrist opening, without extra boundary/nonmanifold edge incidence in its source check. Wrist bridges also consume triangles. First native cut/bridge and attached counts PASS the reported topology/budgets; art is NOT qualified and triangle self-intersections were not independently exhaustively tested. Stop on invalid attachment or final low>=6000. Counts are not an art PASS.

Default: four body views perLOD, high/low dorsal/palmar hand closeups, `hands.blend`, source and `result.json`. Camera positions/768²/ORTHO4.15 unchanged; no unregistered overlay. These actual hand/body views precede rigging.

Rigging is a separate explicit `--input-hands` mode described above. The optional rebuild-with-`--rig` route no longer exists. It consumes saved accepted geometry, fits only the affected distal rest/weights, and saves a new actual31 rest contract and rigged.blend; no pose/export/scoring/publication.

Hand-only mode reports wrist-loop center versus frozen Wrist and toe-tail bounds without moving bones/body. The observed~.17wrist mismatch is corrected only in the explicit rig-only mode. A frozen toe tail outside body bounds alone is NOT a reason for a feet gate/refit; no foot, whole-body or whole-skeleton changes are part of this pass.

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

## Historical hands-only remote layout (rig-only adds the hinge source above)

Reuse remote `ROOT=/home/derrick/aerobeat-asset-pilot/ghosts-r7-001`. At a later GO, verify/stage ONLY these four regular files with exactly these relative paths:

- `scripts/ghosts-r7-trellis-hands-rig.py` — actual entry point.
- `scripts/ghosts-r7-reference-blender.py` — imports parameter/camera data and rig_module only; NEVER its procedural build/main.
- `design/ghosts/evidence/round6-standard-001/rigged-006/rig-stage-005.py`.
- `design/ghosts/evidence/round6-standard-001/rigged-006/character.blend`.

Bind ROOT read-only at `/repo`: entry point `/repo/scripts/...` gives BOTH modules' `__file__.parents[1] == /repo`; rig_module and character.blend therefore resolve the exact frozen006 paths. Bind the successful BODY_DIRECTORY read-only at `/input`, and a new empty results PARENT at `/results`; `/results/neutral-001` must NOT exist (the helper creates it).

Existing remote watchdog remains `/home/derrick/aerobeat-asset-pilot/ghosts-r5-001/ghosts-r5-run-stage.py`. No entire repo/dist/private outputs, approved012 image, rig-contract, hand library, R5 body/rig driver or baseline GLBs are required for this first native call. Remote `--self-check` WOULD require baseline high.glb/low.glb; do not copy them just to repeat the already-passed local check. The new separately approved --input-hands rig-only mode additionally needs `scripts/ghosts-r6-standard-blender.py` for AST extraction only; the old --rig flag is removed. Use the existing immutable CPU image (actual body001 identified Blender4.0.2), no install/pull/GPU flag or replacement executable.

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
