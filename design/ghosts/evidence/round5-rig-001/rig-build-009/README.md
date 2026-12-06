#009 — corrected neutral lower-leg and foot axes

Use this pair for the next unchanged production-GPU review. It fixes the observed inward lower legs without changing the native rig, pose, camera, masks or reference. It is not a claim that full-body silhouette IoU now exceeds.90.

## Delivery and actual checks

- high.glb:150,178 triangles /75,466 vertices /5,128,268 bytes.
- low.glb:5,990 triangles /2,982 vertices /172,760 bytes.
- Both PASS existing actual renderer importer/bone-stream validation. Zero maps. Four weights. Exact16 binds/IBMs/joints/weights AND indices are bit-identical to007.
- Only lower-leg X/Z changed:23,913 high/882 low vertices. All Y values unchanged. Zero changed arm/hand vertices. Zero changed vertices at y>=1.20, including the accepted neutral pelvis. Maximum vertex displacement.26345WU.
- Actual high/low rest front04 and side02 were inspected. Actual009 low Flow/Boxing front+side clay were inspected. Knees/lower legs now lead to the intended ankle roots rather than collapsing inward. All eight rest azimuths per resolution and high/low Flow/Boxing front+side renders are retained.

## Root cause and numeric result

The original approximate offline source bones assumed ankle depth0 and foot neutral yaw0, but actual generated anatomy retained posterior ankle offsets. The existing yawed native palette rotated those offsets inward. Independently reconstructed native palette equals every value of the actual uploaded005 Flow palette exactly; it was not a runtime error.

Topology section centers at y=.08 were left XZ(-.16366,+.16356), right(+.12880,+.20873), versus native axes(±.2,0). They are now(-.20058,+.00454)/(+.19920,+.00394). Native posed section-axis error falls from.16755/.22054 to.004574/.004021WU in BOTH unchanged Flow and Boxing poses. Original sole yaw+20.4946/-18.1766deg is now within.000001deg of neutral0. These are explicit surface-section proxies, not certified internal anatomy landmarks.

See preservation-alignment.json and rig-validation.json here. Full before/after sections and actual native palettes are in ../../round5-foot-fit-001/{before-valid,after009}.json; diagnosis.md there records the causal trace and alternatives. before.json there is a retained INVALID exploratory mixed-engine diagnostic, not acceptance evidence.

## Reproduction

Owning scripts: scripts/ghosts-r5-foot-fit.mjs and scripts/ghosts-r5-foot-align-blender.py. First run the Node script on007 low with the actual retained005 uploaded-mesh.json to write before-valid.json. Run the Blender script through the same existing CPU/memory/timeout wrapper and pinned image as the parent README. Arguments after Blender's `--` are the rig helper script,007/rig.blend,template.json,before-valid.json,and a fresh output directory. No original files are overwritten.

008 is retained but not promoted: its height-only selector also nudged hanging fingertips <=.00130WU.009 excludes all arm/hand skin chains and repeats the same leg correction from untouched007. Final009 leg coordinates are exactly equal to008; only the unintended hand change is removed. All prior trials remain.

## Remaining limits

The prior neutral pelvis remains unchanged. The fixed poses still expose an existing groin fold/ledge and upper-arm/elbow/shoulder deformation ridges, especially Boxing; those are present in before007 and outside this foot correction. The high mesh also retains generated holes/seams. Source foot shape/length is preserved rather than forced to the procedural foot-volume centroid, so Flow surface foot means remain outward of affine foot centers by about.051/.075WU. Ankle-axis alignment, not equality of a surface centroid to a bone-volume center, is the corrected invariant. Tiny held-floor residuals are <=.0041WU in the checked low poses. The offline thigh-top1.38 versus native1.36 discrepancy is unchanged and was not the cause of the inward ankle error.

Lead owns actual WebGL motion, final anatomy review and fixed full-person silhouette. CPU Blender lane is clear; no GPU/model/browser/install used. No staging or commits.
