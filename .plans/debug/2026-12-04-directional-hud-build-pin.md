# Directional HUD candidate: existing release pin diagnosis

## Exact observed failure

The first .15 coherent build stopped before Vite compilation: `Error: Release dependency provenance drifted for @aerobeat/web-renderer`. No browser or remote run started. Job bash-497 exited1.

## Expected behavior and execution path

The approved new HUD renderer must build through the existing exact dependency guard. `build-authored-transition-review.js` invokes the normal build. Vite computes the release fingerprint, which calls `readReleaseDependencyProvenance`. That function compares each sibling repository's actual Git commit/tree against `releaseDependencyPins` before checking status.

## Most likely root cause

Confirmed configuration mismatch, not a rendering failure. The integration deliberately checked out renderer88dab52e3c02e6b7aa151913225c550b1e6ef1c6, tree22a00444c2d038844a2cd0ac64eaa39c3d156519. Assembly `scripts/release-fingerprint.js` line15 still pins the previous renderer475a1167195cabf7ef20cc9753e42cf945265486/tree6502712dc869e681877aabb560c4729ebbeead39. The guard correctly rejects the new source until the existing pin is updated.

## Alternative hypotheses

A wrong sibling checkout is contradicted by the independent fifteen-repository identity check. A dirty renderer is contradicted by clean status; this error also occurs before the status guard. No evidence implicates the HUD transform or browser.

## Previous fixes and unknowns

There has been one build attempt and no attempted workaround. The new renderer has passed the focused native Entity/matrix regression and relevant source checks. Actual GPU visibility/fidelity remain unknown until the affected build runs.

## Minimal reproduction and verification

With assemblye3f9d174 and renderer88dab52 in the coherent candidate, the normal review builder fails at the exact pin comparison. Read the actual renderer commit/tree to distinguish this mismatch from status or symlink errors. After repinning, run the existing provenance check and normal builder, then the existing native16 driver with direct actual-frame HUD bounds checks. Preserve the original fidelity artifact contract.

## Recommended fix

Update only the renderer commit/tree in the existing assembly pin list, commit/push, and check that exact assembly commit into the candidate. Do not disable, bypass, loosen or add a guard. Keep the other thirteen dependency identities unchanged and leave prior passed/public builds frozen.

## Debugging record

Problem: New HUD build cannot compile.
Observed symptom: Existing release dependency drift guard rejects renderer.
Root cause: Existing assembly pin still names the previous renderer.
Evidence: Guard lines74–80; exact old/new commit/tree; clean independent candidate check; job497.
Failed approaches: None; first attempt correctly stopped.
Corrective action: Repin the existing renderer entry only.
Verification test: Existing provenance check, normal build, actual native HUD direction/fidelity checks.
Related files/components: scripts/release-fingerprint.js; coherent .15 candidate.
Remaining uncertainty: Actual new GPU/browser behavior, pending those checks.

## Subsequent actual results and assertion diagnosis

The optional whole `validate-shared-hash-provenance.js` script first required direct assembly-local package aliases; those normal links were restored without installing dependencies. It then rejected the intentional frozen authoring review pin because that separate release check demands synchronization with public main. Do not promote unrelated frozen dependencies to satisfy a public-release-only check. That whole check is NOT green or the agreed private HUD gate. The normal builder's exact commit/tree/status guard is unchanged and passed:1380+28 modules and the actual new normal main bundle. No public release was attempted.

Problem: First actual native capture fails the newly added HUD enabled assertion, not the transform or build.
Observed symptom: Run20261205T023130Z-3147147/job514 captured the first playing native GPU frame, then asserted false!==true. Actual HUD bounds are527.500–752.500 by272.813–357.188 in1280×720, with normal Score0/Combo0 text, gameplay-lane parent and positive camera-facing dot2.667.
Expected behavior/execution: The actual-frame visibility assertion must read PlayCanvas's public hierarchical enabled state, then require that state and the render component to be enabled.
Root cause/evidence: The test used `hud.enabledInHierarchy`, which is not a public GraphNode property. The installed GraphNode source has only `get enabled(){return this._enabled && this._enabledInHierarchy;}` at lines118–120. Boolean(undefined&&...) falsely reports disabled for every entity. This is a parent-added measurement mistake, not evidence of a hidden HUD.
Alternatives: A genuinely disabled panel remains detectable through the correct public getter; retain the strict true assertion, bounds, text and front-facing checks. No evidence supports changing product placement again.
Failed approaches: The earlier pin correction fixed the build and is unrelated to this newly reached native assertion. No production workaround was tried.
Minimal reproduction/verification: Reading the absent property produces undefined even for an enabled node. Replace it with public `enabled`, syntax-check, then rerun the same genuine native16 driver against the same renderer and inspect affected screenshots.
Corrective action: Change only the actual-frame measurement to `hud.enabled`; do not loosen the assertion or modify product code, body, head, world or camera.
Related files: scripts/e2e-generated-typed-transition-review.mjs; installed PlayCanvas GraphNode; retained actual failed run.
Remaining uncertainty at that checkpoint: Actual nonzero-heading native readability and original fidelity checks required completion.

## Closed actual QA —21:50ET Dec4

Assembly42d57040/renderer88dab52 with other13 frozen dependencies passed the normal build and actual native16 HUD assertions at all five headings,7652 natural audio frames/end12/full lifecycle,24requests/zeroerrors. Parent inspected actual GPU screenshots at10/11/12/1/2; the clock10 defect is corrected. Fresh same-host V6 native5/reference/composer passed the complete40-PNG/40-token/diff/metric/residual contract, max ink difference0.048637% and6px baseline HUD clearance. All176 native and239 fidelity owned IDs/profiles/cgroups/listeners are gone; standing claim retained. Final retained proof is in parent plan `.plans/evidence/directional-score-hud-42d57040/README.md`. The first fidelity composition lacked the existing native-directory comparison argument; that argument and original per-driver preloads were restored before the complete passing rerun. No further product change or public deployment. .15 complete; stop its checks. Original six remain0/6, not implied by this private local partial consumer.
