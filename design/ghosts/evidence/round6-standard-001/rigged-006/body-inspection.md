#006: one rotation-only candidate, ready for actual-engine review

Bead aerobeat-web-assembly-pik7h; artist3af23599. This is a bounded pose refinement, not final anatomy/fidelity approval. No score was run. Parent owns actual-engine inspection, one unchanged-original score, acceptance and publication.

## What changed

Opened both original round3 conceptB PNGs before authoring, plus005's saved original-reference overlays. Authored ONE candidate, with no search/optimizer or subsequent art loop. Flow elbows move slightly out/up; hand locations remain approximately lateral as before. Knees turn outward toward the original squat instead of bending principally forward. Boxing elbows move forward/up, forearms converge toward an inside face guard, and ankle centers widen from±.60 to±.74WU. Feet retain30-degree toe-out; Flow ankle centers remain±.60WU. The pelvis, torso and head are not repositioned.

Authored left-side world directions (right side mirrors X):

| Pose | Upper arm | Forearm | Hand | Knee pole | Shaft roll L/R |
|---|---|---|---|---|---|
| Flow |(.37,−.87,−.28)|(.64,−.29,−.71)|(.10,.40,−.85)|(.75,0,−.66)|+15°/−15°|
| Boxing |(.38,−.62,−.68)|(−.48,.80,−.36)|(−.16,.96,−.23)|(.35,0,−1)|−10°/+10°|

Directions normalize before use. Existing unstretched two-link leg math solves each single authored ankle/pole target. Continuous frame transport, actual weighted shaft twist and separate half-angle elbow helpers remain. No new rig, weights, root motion, scaling or posed-vertex operations.

`build.json` records every Blender basis quaternion in WXYZ. `frozen-pair-check.json` records every actual changed export sample, before/after in glTF XYZW, for both poses/LODs. Example actual Flow LeftForeArm is(−.2356213331,.0000000364,.3086507916,.9215298891), repeated at both samples.22 decoded joints differ per clip/LOD: both sides' Arm, ArmTwist, ForeArm, ForeArmTwist, Wrist, Hand, Elbow, UpLeg, Leg, Foot and ToeBase. Some differences are only float32 roundoff near identity; not22 materially different art choices. Root, Hips, Spine, Spine1, Spine2, Neck, Head and both Shoulders are exactly unchanged.

## Actual frozen-data checks — PASS

The source loads005's editable file, clears only its two owned pose actions and authors006 rotations. It never rebuilds, reweights or changes mesh coordinates/rest bones. Actual Blender exports supply the new local quaternion samples. ONLY those used rotation payloads are replaced in005's GLB, avoiding body re-export roundoff; temporary donor exports are removed. This is animation-sample editing, never a posed-mesh patch.

The focused validator passes on actual final high/low GLBs. Decoded positions, normals, indices, all attributes/joint indices/weights,31 joint names/order/roles, hierarchy, all local rest transforms, inverse binds, materials and all non-animation document metadata are EXACTLY005. Clip channel layouts/times/static samples and rootTranslation metadata are unchanged. Root stays identity, bone translations rest, scales unit within the existing actual005 Float32 contract. No used rotation accessor/storage aliases exist. Every exported sample independently agrees with recorded rest×authored basis:248 samples total, maximum sign-equivalent component error1.44019245e−7. This small authoring-agreement tolerance does NOT weaken the exact frozen comparisons.

Both remain one primitive, zero maps: high52610 vertices/105216 triangles; low2902 vertices/5800 triangles. High neutral floor0, Flow8.94e−8, Boxing2.98e−8WU; low floors approximately4.10e−5WU. Rigid offsets remain Flow[0,−.16,0], Boxing[0,−.21,0].

## All24 original CPU images inspected individually

Artist opened each full original with read_image, not a contact sheet or metric. Neutral body remains identical in shape. All views retain continuous visible skin and limb volume; no visible hole, tear, claw, candy-wrapper wrist, zero-thickness elbow/knee or catastrophic collapse was found. No repair/re-authored candidate was needed. The following residuals remain explicit, not hidden by equipment/glow.

| Original filename | Finding/residual |
|---|---|
|high-neutral-front.png|Continuous shoulders/groin/legs; simple tapered torso and undetailed mittens.|
|high-neutral-side.png|Continuous chest/hip/knee/heel profile; shallow anatomical detail.|
|high-neutral-back.png|Continuous shoulder blades, groin and calves; very simplified posterior anatomy.|
|high-neutral-threequarter.png|Closed visible axilla/groin and feet; no detached surface.|
|low-neutral-front.png|Same connected silhouette; small shoulder/hip faceting.|
|low-neutral-side.png|Knee/ankle profile intact; mitten and foot remain simple.|
|low-neutral-back.png|No rear openings; low-detail shoulder/thigh faceting.|
|low-neutral-threequarter.png|Visible groin/shoulder continuity retained; mild silhouette angularity.|
|high-flow-front.png|Outward knee stance, nearly vertical lower legs; smooth-volume elbows, pelvis still simple/low relative to original.|
|high-flow-side.png|Elbow bend and forward palms readable; knee retains volume, ankle crease remains.|
|high-flow-back.png|Rear thigh/knee dark bands remain on bent skin; continuous silhouette, no visible opening/collapse.|
|high-flow-threequarter.png|Near elbow/wrist rounded and continuous; near mitten foreshortens, no claw; hip/knee volume retained.|
|low-flow-front.png|Same squat and hand placement; angular thigh/knee transitions but no tear.|
|low-flow-side.png|Profile remains continuous; knee and elbow facets visible, no abrupt zero-volume fold.|
|low-flow-back.png|Posterior knee bands plus faceting and small axillary creases remain; no detached skin.|
|low-flow-threequarter.png|Groin, knees and near wrist stay connected; low facets/mitten simplicity remain.|
|high-boxing-front.png|Inside face guard and wider feet; arms retain volume and no wrist candy-wrap; frozen pelvis remains too low for exact concept proportions.|
|high-boxing-side.png|Rounded outer elbow, small inner-V fold; forearm/hand continuous, knee remains rounded.|
|high-boxing-back.png|Rear shoulders closed; bent-knee/thigh shading bands remain, no visible holes.|
|high-boxing-threequarter.png|Both guards separate/readable; smooth outer elbow bulk, inner fold remains; knees and feet continuous.|
|low-boxing-front.png|Guard/stance matches high, with forearm/elbow and thigh faceting.|
|low-boxing-side.png|Inner elbow fold and angular outer elbow ridge obvious, but continuous skin and retained volume; no collapse.|
|low-boxing-back.png|Rear axilla/elbow and knee bands are more angular than high; no tear/open edge visible.|
|low-boxing-threequarter.png|Near elbow ridge/inner-V and posterior knee crease visible; limbs remain continuous/full-volume.|

## Unreachable differences within frozen005

Rotations improve the guard and stance but cannot create the reference's muscle masses, wider chest/pelvis, detailed hands or foot shapes. The fixed Hips pivot and root offsets also constrain pelvis/head height; Boxing cannot become the taller, more upright reference simply by rotating the existing fixed-length links. Actual high head tops remain Flow3.22612071/Boxing3.17612076WU. Do not translate the root/Hips, stretch limbs or widen posed vertices to conceal this limitation. No0.90/final/Quest/default claim is made.

## Resource execution and cleanup

Actual candidate generation: bash-1691 exit0,66.053s, four configured CPU render threads,33 two-second host samples, peak host used7274926080/minimum available123388239872 bytes; service peak214224896 bytes, service swap0. A live external check saw the correct command and service bounds but missed per-thread/PID-cgroup sampling before exit; that prior-run observation gap is NOT retroactively claimed as passed.

A separately authorized READ-ONLY validation of this SAME006 blend closed the actual mechanism check: bash-1695 exit0, same pinned Blender4.0.2/user service/CPUs0–7/MemoryMax32GiB/SwapMax0,60-second deadline. It rendered ONE existing neutral frame only in memory, with no saved image, pose change or candidate mutation. Actual Blender PID420144 self-read its expected executable and service cgroup. Eight stable in-render snapshots observed all23 live threads with masks exactly0–7, cpuset0–7, memory.max34359738368 and swap.max/current0. Directly observed cgroup peak191008768 bytes; final systemd summary's anomalous256KiB is not used as Blender memory. Source blend unchanged before/after.

Both runs have independent physical-absence checks: known Blender/watchdog PIDs and cgroups absent, full process/executable scan found no escaped owned process, no containers. Latest replay after memory used7043125248/available123620040704/global swap2123952128 bytes; pre-existing host swap was untouched. Read `../pose006-resource-setup.md`, raw validation stdout/memory and this directory's resource-memory.jsonl for exact before/during/after facts. Standing C4 claim14933e47ae114fcb9a5479bca18a7c0a remains held. Extracted pinned824MiB task-local executable, source, outputs and logs are deliberately retained on B for reproducibility; no service/process is left running. No model/GPU/browser workload or foreign-process termination occurred.

Main authoring/transfer jobs bash-1691 and bash-1693 were collected exit0; resource child collected bash-1695 exit0. No stage/commit/publish or parent capture/scoring-helper change. Stop after this one candidate. Parent's next step is actual006 engine import and all24 originals before one original score.
