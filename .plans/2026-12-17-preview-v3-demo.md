# Preview v3 Demo binding

Status: approved scoped port; implementation pending.
Parent: ../preview-v3-sdk/.plans/2026-12-17-preview-v3-port.md (7f82311).
Owner: Demo coder under session-06f3d9d1-7928-4bf7-9598-040351850733.
Ledger: hqvv / #207 transfer pending; do not claim or force.
Branch: review/06f3-preview-v3-demo, base 8d16f7e0.

## Decision and next check
Port only the Preview binding and focused existing e2e assertions from f9d66e104155f2506becd4d7604f8b49736ec051. Publish atomic difficulty/provider choices. Explicitly publish beatsaverAvailable:false on playlist and every song; reject BeatSaver callbacks until real future server assets exist. Auto and Easy remain AeroBeat-only. Preserve song override/reset and playlist isolation. SDK paints Coming-disabled.

## Scope and tasks
1. Complete: read repository README, menu-layouts README, parent plan and reference diff. Checkpoint this note before source edits.
2. Pending: update screens-preview-v2.js and Preview-only portions of tools/e2e.mjs. No Share/Report changes, SDK, game, generated bundles or shared-tree edits.
3. Pending: relevant source/node regressions, syntax and diff checks. No browser or new build outputs on Pico. Parent owns paired both-width browser/fidelity/review acceptance.
4. Pending: update this note and affected Preview documentation, commit explicit owned files, push only feature branch, report exact commits/checks/gaps and shortest existing browser command.

## Acceptance boundary
The parent owns the declared exact-tier design revision 3 and live acceptance rows. This lane supplies source-only checks, not local-built, visual, installed or Latest acceptance. No reviewers spawned in this lane per assignment. No new framework or gates. Existing Share/Report assertions remain unchanged; deferred provider behavior is not credited as working.

## References
- design/menu-layouts/README.md: existing runner and supplier override.
- design/menu-layouts/src/screens-preview-v2.js: host truth and actions.
- design/menu-layouts/tools/e2e.mjs: existing native interaction coverage.

## Results
Pending.
