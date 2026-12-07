#003 static hand morph source preparation

**SDK source reviewed and pushed; actual model export and product checks are pending. No new native, browser, C workload, build or scoring has run.** The new approved pass uses the same31-joint rig,32-matrix/512-float shader palette and unchanged original0.90 comparisons. Renderer started clean at453d94aa; app tracked files started clean at20c2b664. Parent independently ran38 standard-skin and32 legacy-import cases and pushed SDK `1a45a04246db69e57af34d0e3fe9082f29d8eb17` to its existing review branch; exact remote and Dolt verified. These remain source/null-device checks, not GPU or art acceptance. Pre-existing untracked evidence and sibling hand-authoring work are protected.

## Product path

The real custom importer previously rejected glTF morph targets. PlayCanvas generic morph support did not reach this hand-written ghost mesh/shader. The minimal fix accepts only the two approved static targets, resolves selected mesh-space POSITION/NORMAL streams on a mode change, then lets the unchanged GPU shader apply the existing skin/cofactor-normal transform. Both triangle and point meshes receive the same selected streams; CPU bounds use those positions before skinning. No new bones, shader attributes, palette capacity, animation-weight channels or framework.

Authoring contract for both HIGH/LOW:

- `asset.extras.aerobeatRig = standard-v1`, unchanged base31 skin/rest/base geometry/indices/JOINTS/WEIGHTS.
- Exactly two `primitive.targets`, each with dense float32 VEC3 `POSITION` and `NORMAL` deltas, with base vertex count. Sparse accessors remain unsupported.
- `mesh.extras.targetNames` has exactly `grip` and `fist`, either order. Both mesh/node initial weights are absent or exactly `[0,0]`.
- Neutral is base open hand, all morph weights zero. Flow selects only grip1; Boxing selects only fist1. Position is base+delta. Normal is normalized(baseNormal+deltaNormal), then the existing bone/model cofactor transform runs. Nonfinite endpoints and zero endpoint normals reject.
- Authored review `setBodyPose(null/Flow/Boxing)` explicitly owns both bone pose and open/grip/fist choice. Explicit null is neutral authority, not absence of authority. Live actor frame mode selects grip/fist only before any explicit authored choice; it cannot override explicit neutral or either authored pose. The choice survives body replacement/context recreation; restoring a legacy surface clears that authority. Neutral→Flow→Boxing→neutral restores bit-exact base position/normal streams with no cumulative deltas.
- Legacy/no-target surfaces bypass all morph work and preserve original streams and behavior. Repeated same-mode/style/opacity/time updates do not reupload shapes.

SDK changed: `src/ghost-body-import.js`, `src/ghost-body-render.js`, `src/ghost-actor.js`, focused `scripts/validate-ghost-standard-skin.js`. Shader source including `uBones[32]` is unchanged.

App changes are stream-capability validation only: `src/review/ghosts-r5.js` compares actual uploaded position/normal arrays with an independently computed base+selected target, preserves strict joint/weight/index comparisons, and exposes optional target names/weights. `scripts/check-ghosts-r6-browser.mjs` checks these optional weights without removing any original body/rig/budget checks. Original scorer, metric library, masks, camera and thresholds remain unchanged. No UI controls or visible design added.

## Source results

- Existing `npm run check:renderer`: PASS, including all existing legacy and standard-skin source regressions.
- `npm run check:types`, `npm run check:jsdoc`, both repo `git diff --check`: PASS.
- Legacy importer regression:32cases PASS. Standard-skin regression now38cases PASS, including12 added static-morph cases. Actual NullGraphicsDevice mesh-stream readback checks both modes/neutral, positions/normals, triangle-point parity, indices/joints/weights,31-bone palette, CPU bounds, repeat-mode upload caching and legacy restoration.
- App changed scripts syntax PASS. Frozen scorer/metrics/rasterizer diff versus20c2b664 is empty.
- Sampler source regression8/8 PASS; see `control/README.md`. Observer starts inside the existing bounded driver service before spawning the unchanged capturer, brackets a live remote browser snapshot with local live-child kernel observations, and samples final before unload. It fails missing overlap instead of accepting unloaded defaults. This establishes driver/browser activity overlap, not a particular GPU instruction. Integration is still untested.

These tests use synthetic GLB/proc fixtures and NullGraphicsDevice, not authored003 assets, actual GPU pixels, art approval or installed/Quest proof. No counterfactual was run. The real authored pair is pending from the model worker. Next: parent source review/checkpoint, source-import the actual003 GLBs, then only on separate GO/fresh admission run ONE production003 build and QA001, inspect ALL24 Mesh originals plus desktop/mobile; score only after another parent review/GO.
