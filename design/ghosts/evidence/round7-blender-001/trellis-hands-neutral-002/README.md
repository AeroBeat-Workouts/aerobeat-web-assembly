# Actual hands-neutral002 — technically passed; visual improvement with residuals

ONE approved deliverable call, 2026-12-06, finished EXIT0 in42.034sec. Native start23:21:05ET; physical unit/container/helper/GPU cleanup23:21:47ET. Parent GO23:40ET is consumed. No second call, probe, source fix, rig, pose, export, scoring or GPU work followed. Original001 remains untouched.

## Actual geometry (not projections)

| LOD | Vertices | Triangles | Components | Boundary / nonmanifold / degenerate / inconsistent-winding | Maps |
|---|---:|---:|---:|---|---:|
| high |56044|112084|1|0 /0 /0 /0|0|
| low |2756|5508|1|0 /0 /0 /0|0|

High<=120000 and strict low<6000 PASS;492low triangles remain. Actual original/new matched cuff counts are78/74high and17/16low. Signed cuts remain+1.300137Left/−1.290137Right, canonical coordinates unchanged; no second registration. Hands are unweighted because --rig was OFF; zero influences/unweighted counts are expected here, not rig acceptance. Native001 wrist-versus-frozen-rest mismatch (~0.17world units) is later rig-fit review scope, not fitted now. Manifold statistics do NOT prove anatomical perfection or exhaustive absence of self-intersection.

## All16 same-view comparisons personally performed against001

I reopened each001/002 pair: high/low front, side, back, threequarter (768²), then Left/Right dorsal/palm (512²). No new camera, sample, resolution or scoring change.

| Compared view, BOTH LODs | Actual change / remaining issue |
|---|---|
| front | Far less blown-out: chest/abdomen/forearm form now readable. Same body silhouette and flat edge-on hands. High reconstruction ridges remain; low still lacks face/muscle detail. |
| side | Head/neck/torso shading now readable; finger ends visibly blunt rather than pointed. Foreshortening does not establish palm quality. |
| back | Back/arm contours visible instead of broad clipped white. High contour/ring artifacts are clearer, not repaired; low remains simplified. |
| threequarter | Better shoulder/chest/limb depth; same T-pose/body silhouette. High surface ridges and low detail loss persist. |
| Left dorsal | Washout substantially improved. Palm is narrower with gentler heel/knuckle outline; four separate straight fingers have blunter, still rather flat/squared caps. High cuff retains longitudinal ridges/creases; low transition is much smoother. Thumb is less splayed but still thin/fin-like. |
| Left palm | Old broad stepped paddle heel reduced. Palm still shows large angular panels/heel corners. High dense-wrist folds persist through the new cuff; low is cleaner but not a rounded anatomical heel. Thumb silhouette still tapers to a point. |
| Right dorsal | Narrower/gentler palm, blunter fingers and less splayed thumb; high wrist scalloping/crease remains. Low wrist is smoother. Tips remain low-poly/flat-ended. |
| Right palm | Narrower palm and blunter fingers; dark palm now less noisy/readable. High wrist has fan-like angular ridges, low transition is simpler. Thumb remains blade-like; angular palm planes remain. |

**Verdict:** clear contrast and palm-width/finger-tip improvement, but NOT an unconditional art PASS. Persistent high cuff folds, angular palm/heel planes and thin pointed thumb silhouettes need parent/C4 review. This is the planned actual review milestone, not a new gate or permission for another fix. No anatomical-perfection claim. No quiet retry.

Four body handoff views: neutral-002/{high-front,low-front,high-threequarter,low-threequarter}.png. The high-Left-palm and high-Right-palm closeups expose residual wrist/palm/thumb issues. All16PNGs, hands.blend, source snapshot and result.json are in neutral-002/.

## Actual configured review state

result.json and R7_TRELLIS_REVIEW_STATE in run.log record CYCLES/CPU,64samples,FIXED4threads,no denoising,sRGB,Standard,None,exposure−0.699999988079071,gamma1,worldUsesNodes=false/worldColor[.25,.25,.25],clayBaseColor[.449999988,.449999988,.449999988,1],roughness.800000012,imageTextureNodes0. State was logged before rendering. The inherited001 state was never logged and remains UNKNOWN; do not retroactively assign it values.

## Actual resources / cleanup

- Fresh23:19:28 Spark-B admission: used6.577GiB/available115.112GiB; Docker/compute GPU/load helpers empty, fixed image828c…555 present. Existing host swap1.967GiB predates this job; owned cgroups never swapped.
- Native141 and Docker139 live nonempty samples. EVERY actual sampled kernel TID had CPUs0–7; both actual cgroups memory.max34359738368/memory.swap.max0/cpuset0–7. Observed peak native17924096B/Docker235286528B; max swap.current0. Native runtime300/watch270, Docker32GiB/noSwap, CPU4/env4, no pull/network/GPU requests; CUDA hidden.
- Raw live-threads.jsonl and memory.jsonl retained. Source/frozen/input identities in identities.sha256 match all7 local files; actual helperc376ce32b4db33ab0ad08ce83b7a23625ec271d45b0a2c71ca0a2e8a5c66d52d, parent checkpointcd45dc2c6cd935a203e214b813883738d2daa125.
- cleanup.txt: inactive/dead/MainPID0/ControlGroupempty/containerabsent/helpers[]/computeGPUempty. AFTER collection, direct physical cleanup-physical.json checked BOTH actual cgroup paths absent and ALL47 unique observed TIDs exited. Standing B claim14933 retained. No protected deletion.

Next: parent inspect four body views and hand closeups/C4 milestone. Any later rig-fit/rig/pose/export requires its separate approval; no further002 execution authority remains.
