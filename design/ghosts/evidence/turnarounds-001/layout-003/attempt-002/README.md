# Retry 002 — Saber guide rendered; Glove orientation NOT YET

The single authorized denoiser-disabled retry completed successfully. All compute returned before images were assembled or opened. The Saber sheet is a valid existing-asset proportion guide. **The Glove sheet is NOT a valid anatomically labeled turnaround: its presumed long axis was wrong. Do not feed it to FLUX as labeled geometry truth.** No additional render is authorized or launched.

## Outputs and actual review

- `saber-guide.png`: 1536 ×1536, FRONT/SIDE/BACK/TOP/3/4. Actual orthographic600-pixel long axis, fixed400px/WU, tinyTOP retained. Three-quarter camera is yaw35°/elevation20°, not a duplicate front. Hilt0.360WU/blade+tip1.140WU/total1.500WU, maximum diameter0.120WU. No strap exists or was modeled. Canonical asset is nearly rotationally symmetric, so orthographic silhouettes naturally resemble one another.
- `glove-guide.png`: 1536 ×1536, same object/fixed1500px/WU, outer0.280×0.320×0.190WU, but incorrect anatomical alignment. Actual camera−Y sees the wrist mouth; camera+Z does NOT look from closed knuckles. The image's TOP/FRONT anatomical implication is incorrect. Preserve as failed orientation evidence, not an accepted reference. Whole-root Rx(+90°) before envelope scaling would map the existing Blender+Y distal axis to+Z and existing+Z dorsal to−Y; that correction needs another explicitly approved render.
- `out/`: ten unaltered512×704 native PNGs, `cameras.json`, live kernel/thread records, command, run log and physical return. Sheets copy panels1:1 without any per-view fit/zoom. Four-sample CPU Cycles without denoising is visibly noisy/faceted: guides only, not final art/material or fit proof.

## Physical return, verified before opening images

`out/physical-return.json`: physicalReturn=true, admittedBeforeBlender=true, exitCode0, error=null, elapsed2.700592s. Four observed PIDs and46 observed TIDs absent; both actual cgroups gone; native service not-found/inactive/MainPID0; GPU compute list empty. Container `53202f5fa652f098c05c8ace2c5ef98a1257b44eba90fe93e18dd882cf15ae70` absent. `local-return.txt` confirms local driver collected/not-found/inactive/MainPID0. No workload remains. First failed attempt's raw records remain unchanged in the parent directory's `out/`.

Cached pinned image828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555, pull=never, network=none, no GPU exposure. Actual native and container cgroups checked before the admission barrier: kernelcpuset8–15,64GiB memory.max, memory.swap.max0 and swap.current0; observed TID affinity subsets8–15. Inner timeout290s TERM/5s KILL includes barrier; native300s; local330s/8GiB/noSwap/CPUs0–7. Existing host swap remained untouched.

## Input identity and transforms

Saber source `assets/gameplay/0.0.13/flow-saber/flow-saber-v1.glb`, SHA256 ed4fce456f4b665f5d3589861a2233b6c67becd86a0fcf5765bb5f48289f40d3. Import then temporary whole-root Rx90°/uniform×2; recentered with root translation approximately(0,0,−0.75). Actual bounds±0.06X/±0.06Y/±0.75Z.

Glove source `assets/gameplay/0.0.13/boxing-glove/boxing-glove-v1.glb`, SHA2561012d4677617ec41180e22771b3f8427e995e16d7a6f80b9e52b30cd0b8bcd20. Import then temporary whole-object scale(0.509090960,0.413043439,0.695652187), root translation(−0.007636376,+0.012391306,0). No source vertices, mesh topology or material assets changed. **No corrective Rx was applied to Glove**; this is the observed orientation defect.

All cameras target origin. FRONT(0,−5,0), SIDE(+5,0,0), BACK(0,+5,0), TOP(0,0,+5), 3/4(+X,−Y,+Z) with yaw35°/elevation20°. Ortho scale1.76 Saber/0.469333333 Glove, resolution512×704. `cameras.json` contains exact matrices, camera-local view frame and actual projected origin/unitX/Y/Z pixel basis. For any world point, pixel=originBasis+X*(basisX−originBasis)+Y*(basisY−originBasis)+Z*(basisZ−originBasis). On front, X/Z basis magnitudes400/399.99995 Saber and1500/1499.99995 Glove; TOP X/Y magnitudes400 and1500 respectively. Thus labels do not merely assume Blender's aspect mapping.

Bead .10.4 remains incomplete because of Glove anatomical orientation. No blend/GLB export, model creation, body/rig/SDK/default edit, stage, commit, push, installs, downloads or foreign-work manipulation. Parent has been informed of actual outcome and full return. Stop here pending parent decision.
