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
