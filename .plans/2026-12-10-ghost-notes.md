# Ghost Notes modifier

Status: in progress. Bead `aerobeat-web-assembly-kd07u`. Lead session-06f3d9d1-7928-4bf7-9598-040351850733 reports to Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8.

## Approved outcome
Derrick's final content decision via C4, Dec10 12:57 ET supersedes the initial wall-fade request:
- Pro Ghost Notes, default off, available in Flow, Boxing and Mixed using the same per-section behavior.
- Ordinary notes, guards and knee-strike cues fade as they approach the athlete. Knee top rings and bottom strike targets share the fade; collision, hit and scoring phases stay unchanged.
- Walls/obstacles and bombs stay visible. Remove the earlier wall timing field and fade, not a compatibility branch.
- Preview label: `Ghost Notes`. Hint: `Notes fade as they approach.` Pro crown vertically centered.

## Current action
Renderer worker62e7c0e3 is correcting the existing isolated producer. Parent restores ordinary wall projection and forwards knee `phases.prepareStartMs` as private sequence `ghostStartMs`, with contact already absolute song-ms. The renderer clips onset to normal spawn/contact and uses the existing linear fade, finishing40% of the way from onset to contact. This remains initial timing to inspect on the actual build, not accepted comfort/fairness.

OFF HARDWARE / no live-root hold remains binding. Local isolated source tests/build are permitted; no browser/device window has been assigned. No public rollout.

## Source ownership
Integration selected Root4ceb3d6f and Renderer8f1c9c7. Work only in isolated `.ghost-notes-runtime` and `.ghost-notes-renderer`; leave liveRoot, owner worktrees, shared snapshots and frozen/public dist untouched. An isolated exact renderer pin is used by the normal build.
- Renderer worker62e7c0e3 owns model/material fade, focused existing regression, renderer README/test wiring. Same worker correcting notes-only scope.
- Runtime workeraa5bf487 completed/STOPdfb5f84; public default/strict Boolean/snapshot/lock and frame flag, no content modifier ID.
- Parent owns knee phase forwarding, obsolete wall-code removal, app admission/frozen Workout replay, integration tests, isolated intake and docs.
- Layouts813 owns bounded legacyRoot `src/integration/preview-v2.js` row + focused test. Pro correctiona0e4f567, final notes-only hintb3eaf9b7 pushed. Five affected source tests pass. Shared mock/kit remains813/92; no full adapter migration is planned by Integration.

## Task status
1. Complete: final Pro/Mixed/content scope confirmed and native acceptance rows revised.
2. In progress: notes-only renderer correction, knee fade and obsolete wall plumbing removal; retain original clocks and per-instance material/pool restoration.
3. Pending: affected source checks and exact corrected local build.
4. Pending: source-ready handoff with exact commits and STOP, then authorized real menu/webcam/VR timing/hit/collision QA and screenshots through existing project runner.
5. Pending: final consumer docs, actual acceptance, Bead closure and landing. Source readiness is not completion.

## Evidence and superseded candidate
Initial Root9921108095f43c7682601badeaea3e31082ba229/treea125f391aaf96b0505d7593898a7fa1bf5dd7157 and Renderer6fb569d26bd5c36e7b97969e73c1adad21073e2a/tree2acdf2e24ba4d36dbf31830c8cdbf0072b025c0a were pushed on ghost-notes-runtime-20261210-1241 and ghost-notes-renderer. They implement OLD wall-fade scope and are superseded for intake. Initial actual local Vite build PASS2.19s, integration-BLZovbTa.js;223/223 affected source tests,6003event/135comparison projection parity, five targeted Preview tests and renderer full npm test passed. Those counts are historical until corrected rerun. Initial full Preview18/21 retains three known responsive bar/arrow geometry failures; no assertion relaxed or waiver.

Final-scope parent preliminary check: restored original wall projection matches pre-c4b50 source exactly;6003event/135comparison projection parityPASS;5/5 actual-method frame/default/lock testsPASS including immutable knee phases and forwarded prepare/contact/trails/view. Renderer correction and exact rebuilt assembly still pending.

Native acceptance lives in this Lead's tracker, keys ghost-notes-flow and ghost-notes-boxing, required installed. Final reference: kd07u Derrick final notes-only scope Dec10 12:57 ET. Previous nine accessibility rows preserved; installed0/11. No current Ghost pixels or actual hit/collision proof. The prior dist-ghost-notes is retained untracked but stale until rebuild. All earlier jobs27/29/34/36/37/41 outputs collected; no browser/server/claim.

## References and resume
Earlier accessibility remains under `.plans/2026-12-03-accessibility-modifiers.md`; installed0/9 there is not closed by Ghost source work. Verification standard and release process are `.plans/2026-11-30-aerobeat-verification-standard.md` and `.plans/2026-12-01-release-process.md`.

Resume: collect worker62e7 notes-only patch, update isolated pin, run the affected tests/build once against that exact supplier, verify row hint and Pro/Mixed policy, push coherent files, report exact corrected tuple to C4 and Integration467. Browser/device hold prevents genuine pixels/fairness/hit QA; wait for an actual assigned handoff, not elapsed time. Do not re-run unrelated suites or build parallel proof infrastructure.
