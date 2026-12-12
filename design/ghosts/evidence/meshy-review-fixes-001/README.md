# Current equipment and clothed-avatar review

**Current integration candidate, not approved art or Quest acceptance.** Use the two bodies and all six garments from `fitted/` together. Do not pair these bodies with the older remesh garments. The male and female bodies have 4,916 and 4,857 triangles, 31 joints and both hand targets. Shirts follow the neutral body, shorts sit at the hips, shoes follow Foot, elbows use the half-bend helpers, and the masks retain exposed skin. The four 384-triangle knee guards now use Leg and UpLeg on the shared palette; the other ten props remain rigid. Glove linings are fitted to the clenched fists. Art 710ec1af was captured in both flat and emulated XR with renderer a72ab61. Start at `inspection/equipped-motion-013/README.md` for labeled motion and views. These are not physical Quest results.

Run `python3 tools/check_fitted_props.py` here to verify actual prop budgets, cuff dimensions, lining presence and skinned pad weights. `tools/author_reels.py` and `tools/reel_timeline.py` generate authored review motion, not tracked gameplay. Editable work remains on Spark-B in the persistent Blender workspace, not in the older adjacent source snapshots.

## Historical rejected pass (3f6aa61c)

The remaining notes and adjacent source snapshots below describe the previous pass only. No artist handoff was started.

## What to look at

`inspection/dressed-equipped-pass1/` contains both sexes in Flow grip with sabers/pads and Boxing fist with gloves/helmet/pads. Each has front, three-quarter and side views plus a12s/120frame/10fps640square `{sex}-{mode}.mp4`, visibly labeled authoring preview/not game footage. They use actual separate shirt/shorts/shoes GLBs, the exact native clothing coverage and ox93x31-joint recorded-retarget poses. These are Blender authoring previews of IWER-scripted XR motion, **not game footage or physical tracking evidence**.

Two visible faults remain:
- **Hand contact:** fit4 corrects the cuff, but paired16-image QA proves its GLOBAL translation/depth change materially worsens distal opaque-plate crossings on all four hands. Smaller contacts were already present in fit3. Do not assign the new broad crossings to body targets. v46kl.6 remains active: restrict the measured prop correction locally while preserving the cuff, then recheck. Intended palm openings are not clipping; no complete fit pass.
- **Clothing coverage, v46kl.8:** existing metadata hides exposed arms/thighs under short sleeves/shorts. Compare `male-flow/front.png` with `coverage-diagnostic-unmasked-male-flow.png`. Disabling the mask restores the limbs in the same pose. Final review views retain the real native mask; the diagnostic is not a preview-only fix.

## Preserve the body sources

`fitted/ghost-{male,female}-meshy-001.glb` and `fitted/source/` remain be752977: nude4000triangles,31joints, initially-zero dense POSITION/NORMAL `grip`/`fist` targets. Neutral shape/binds remain compatible with separate garments. These are not approved hand art.

`artist-redo/ghost-{male,female}-web-redo.blend` isolates the restored5 nude ring mesh/rig,4916male/4857female triangles, both targets initially zero. Exact apex/face IDs and31joints were verified. Package38b309c6 removes failed7 fairing, not the original pointed web. No5K GLB or production pin. The≤5K hand-ring allowance remains conditional on physical Quest performance.

`inspection/web-peak-localization.json` proves the failed fairing replay with0.0 residual in8cases. It introduced short-edge/seam stretching; restoring5 removes that regression. Numeric improvement did not approve the remaining art. Do not resume guessed body algorithms.

## Actual props:14 static meshes, editable sources adjacent

- `fitted/saber/`:1755triangles,0.75WU, seamless gray background/direct canonical wrist-trace01 mark,1024RGBA/emission/MR atlas. Opaque hilt/core1601triangles precede154 translucent blade triangles. Grip not thinned.
- `fitted/gloves/`:2000triangles, API topology/UV preserved, canonical disc/cuff marks and forward AEROBEAT ink. Measured fit4 shifts the PROP to the actual wrist and changes its body-Z depth about the cuff center. Nude wrist/Basis untouched. Expected affine POSITION delta≤4.5e-7WU; UVs/decoded indices exact. Geometry/normals intentionally differ from fit3; do not repeat the earlier zero-delta claim after this fit.
- `fitted/gear/`:1200triangle helmets,384triangle pads. Local rear crown flap offset≤0.015WU clears hair tips without body/hair edits. Rear pad bands fit actual shin/thigh surfaces; front caps unchanged.

Each is one static mesh/primitive/material with UV0/NORMAL, no skin/morph, identity object transform and exact body/joint/scale/modes tags. Gloves/gear use body scale; sabers equipment scale, preview ratio≈2.784 about Hand. Helmet Boxing-only; pads both modes.

## Checks and remaining gates

- `tools/check_fitted_props.py` passes all14 actual GLBs, triangle budgets, body/scale tags and every embedded image512–1024. All current images are1024square. It checks exact supported glove positions/UVs/indices and unit normals; inverse-normal deltas are reported, not falsely called bitwise parity after Blender split-normal re-encoding.
- The earlier60582866 glove base maps were actually2048 despite old max1024 notes. Actual material images are now capped before packing; retained source images/UVs remain untouched. The old claim was wrong, not waived.
- Focused reviewer3b009d0c opened20 fit4 views: all four wrist entries/forward words clean; distal opaque-plate contacts remain. Actual cuff sections align within3.6e-7WU with zero body outer-bound violations. This is cuff-only success.
- Focused helmet/pad final multiview QA is clean. Old8-prop flat/IWER checks (0errors/2equipmentdraws) predate these10 updated exports. Renderer2746a27 fixed gear overwritten by morph updates;13ab599 fixed side mapping/continuity. Those are not acceptance of this new asset set.
- Raw/FIN/API/current20-view comparison attributes the old projecting disc/dirty underside to FIN, not API geometry. See checkpoint b0e55a1d; do not restore the2490triangle FIN mesh.

**Still required:** Derrick's hand disposition, actual complete contact/coverage corrections, two consecutive fresh clean whole-art critics, actual Flow/Boxing flat+VR game movies, physical Quest/performance. Audit839aed8b owns C6/C7/live tracker. No duplicate matrix here.

## Reproduce without touching the original body

One Lead owns persistent Blender4.0.2 on Spark-B, CPUs8–11/four threads/≤24GB/noGPU. Root `/home/derrick/aerobeat-solo-equipment-001`, unit `aerobeat-v46kl-bpy`. Original helpers/inputs at9eb6650b; one sequential modeling owner.

After body probe/restored5: prop sequence `inspect_props.py`, `paint_saber_logo.py`, `atlas_saber.py`, `paint_glove_branding.py`, `fit_hand_props.py`, `fit_gear.py`. `inspect_exported_glove_fit.py` reopens actual exports; `probe_cuff_aperture.py` measures inner depth. Do not export rejected5K bodies.

For dressed review, `prepare_dressed_inputs.py` gathers real garment GLBs from Git and the exact coverage from checked4K bodies. It reads ox93x3729804 clips in the renderer worktree. Upload to `dressed-inputs/`; run `render_clothed_equipped_review.py`, then `render_dressed_stills.py` and `render_dressed_loops.py`. Preview-only copies preserve original meshes/rigs; local quaternions/skin matrices are converted exactly, with a per-frame pose residual check. No fixture clothing or invented movement.
