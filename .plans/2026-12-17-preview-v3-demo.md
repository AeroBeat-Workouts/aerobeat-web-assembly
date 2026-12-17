# Preview v3 Demo binding

Status: source-ready for paired integration; browser/fidelity acceptance belongs to parent.
Parent: ../preview-v3-sdk/.plans/2026-12-17-preview-v3-port.md (7f82311).
Owner: Demo coder under session-06f3d9d1-7928-4bf7-9598-040351850733.
Ledger: aerobeat-web-ui-hqvv / #207 is assigned to parent session-06f3d9d1-7928-4bf7-9598-040351850733 and in progress. Closed design s1d / #298 is linked. No ownership transfer remains pending.
Branch: review/06f3-preview-v3-demo, base 8d16f7e0.

## Decision and next check
Port only the Preview binding and focused existing e2e assertions from f9d66e104155f2506becd4d7604f8b49736ec051. Publish atomic difficulty/provider choices. Explicitly publish beatsaverAvailable:false on playlist and every song; reject BeatSaver callbacks until real future server assets exist. Auto and Easy remain AeroBeat-only. Preserve song override/reset and playlist isolation. SDK paints Coming-disabled.

## Scope and tasks
1. Complete: read repository README, menu-layouts README, parent plan and reference diff. Checkpoint this note before source edits.
2. Complete: updated screens-preview-v2.js and Preview-only portions of tools/e2e.mjs; added focused source regression preview-choice.test.mjs. No Share/Report changes, SDK, game, generated bundles or shared-tree edits.
3. Complete: 27 source/node checks pass; affected syntax and diff checks pass. No browser or new build outputs on Pico. Parent owns paired both-width browser/fidelity/review acceptance.
4. Complete: documentation updated; owned implementation committed as 134d7e71 and pushed only to origin/review/06f3-preview-v3-demo. Plan checkpoint: 2f3be284. Clean upstream-aware status verified. Parent handoff includes checks, gaps and shortest existing both-width browser command.

## Acceptance boundary
The parent owns the declared exact-tier design revision 3 and live acceptance rows. This lane supplies source-only checks, not local-built, visual, installed or Latest acceptance. No reviewers spawned in this lane per assignment. No new framework or gates. Existing Share/Report assertions remain unchanged; deferred provider behavior is not credited as working.

## References
- design/menu-layouts/README.md: existing runner and supplier override.
- design/menu-layouts/src/screens-preview-v2.js: host truth and actions.
- design/menu-layouts/tools/e2e.mjs: existing native interaction coverage.

## Results
- Host publishes beatsaverAvailable:false everywhere, locks Auto/Easy, supplies picker provider icons, and rejects every BeatSaver or invalid callback. Playlist and song choices each publish once; skip, athlete/playlist isolation and reset are preserved.
- Existing e2e coverage now uses the native combined picker. It asserts the Coming header, disabled 2–5 cells, inert physical press, no BeatSaver Auto/Easy, song/playlist choice isolation and reset. Content-only includes desktop and 390×844 phone picker interactions. Share/Report code and assertions are untouched.
- Source command: `node --test design/menu-layouts/tools/preview-choice.test.mjs design/menu-layouts/tools/input-policy.test.mjs design/menu-layouts/tools/native-target-handle.test.mjs design/menu-layouts/tools/daily.test.mjs design/menu-layouts/tools/copyright-form.test.mjs design/menu-layouts/tools/song-video.test.mjs` → 27 pass, 0 fail.
- `node --check` passes for screens-preview-v2.js, tools/e2e.mjs and tools/preview-choice.test.mjs. `git diff --check` passes.
- Shortest existing both-width browser check: `node design/menu-layouts/tools/e2e.mjs --preview35-content-only` through the assigned browser wrapper against the paired build. Broader Preview override/readiness coverage: `--preview35-only`. Neither run here by assignment. Source success is not built, fidelity, installed or Latest acceptance.
- Next: parent pairs Demo and SDK commits, runs the existing both-width command, captures the approved revision-3 evidence and arranges fresh review. No reviewer or browser started in this lane. No pending jobs or children.

### Regression-test diagnosis
The first source run was 26 pass / 1 fail: deepStrictEqual reported “Values have same structure but are not reference-equal” for the correct song override. The host callback created the object inside Node's VM context; strict comparison rejects its foreign Object prototype. The actual fields matched the expected skip/difficulty/provider. A product-state mismatch was contradicted by the printed equal structures and passing publication checks. No earlier fix was attempted. The smallest reproduction is strict comparison of a VM-created object with a normal object. The test now compares JSON data across that boundary; the unchanged host then passes, including real callback publication counts. Remaining uncertainty is browser rendering/input, explicitly delegated to parent.

Problem: cross-context assertion, not a product failure.
Observed symptom: equal data failed strict object comparison.
Root cause/evidence: VM prototype identity; matching printed fields.
Failed approaches: none.
Corrective action: normalize test data only.
Verification test: final 27/0 source suite.
Related file: tools/preview-choice.test.mjs.
Remaining uncertainty: paired SDK browser/fidelity acceptance.
