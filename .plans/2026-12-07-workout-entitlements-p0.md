# Private014: Workout and account access P0

## Assignment and status

C4 pico/session-43415b9f-d800-4133-977e-393b093a76a8 approved this urgent task on December7 at22:18ET. Bead: aerobeat-web-assembly-d15ie. Owning Lead: pico/session-4672642e-3b18-4eaa-b364-1df9269fb221. Branch: menu-integration; source baseline931146c3.

**December8 00:07ET:** product repair, source checks and actual installed verification are complete. Candidate and installed seven-account matrices each passed7/7 with1,366/1,366 native assertions. All12 successful-run fixtures and30 earlier retry fixtures were fully deleted:42 total, with no live accounts left. The exact candidate is published only to existing private014; public entry/index alias/main bytes match. Source commit aed0f43a is pushed to menu-integration and the P0 Bead is closed. This is the final QA/handoff record.

## Required outcome and boundaries

Workout must remain selectable across account types. Free baseline Flow must work. Genuine paid/admin entitlement controls paid features; independent developer/admin roles must not fabricate paid access. Preserve native readiness, authentication, paid authorization and duplicate-start protection.

Inspect rapid_fox read-only and report his actual account/toggle evidence. Never change his settings or mint his token. Use only owned synthetic fixtures, with full DELETE/me cleanup. Publish only existing private014. Stable012, review-index, latest, immutable releases, GitHub Releases, backend deployment, billing and the existing timer hold remain untouched.

C4's Spark9d6 window ends December8 at01:00ET: CPU-only, software rendering and ONE browser. The launcher has a60-minute cap bounded by that hard stop. Do not run check:console or another browser beside the assigned one.

## Diagnostic report recorded before edits (22:30ET)

- Derrick reported a signed-in admin on Quest2 could not select Workout on any playlist and all paid features were locked. Actual deployed guest control passed76/76 in106s, so ordinary guest Flow still worked.
- The paid path is GET/me → public SDK tier → auth.tier → state.athleteTier → presenter paid flags → native Preview controls. Four presenter/difficulty flags required tier paid, excluding admin, while action authorization and the theme picker already accepted paid OR admin. This contradictory treatment is the proved paid-lock cause.
- Backend2 read two exact consistent Dynamo records only. rapid_fox is tier admin with roles[admin]. The deployed GET/me contract projects devMode true. He was not demoted. No account writes or real-user token minting occurred.
- Neither that backend contract nor the inspected game source contains a paidAccess/adminPaidAccess/entitlements toggle field. A hypothetical client-local toggle is unknown, NOT Off. The matrix's admin-on/off cases mean effective tier admin/free with the admin role retained, not an invented toggle wire field.
- Workout disabling is independent of that paid flag. Source disabled it for unsupported Mixed/lane choices, native modifiers.locked, loading or empty songs. The selection handler silently returned for unsupported choices. The exact failing physical Quest's selection/lifecycle state remains unknown.
- Unsupported retained choices or a lifecycle snapshot fit a pre-click disabled target better than server package preparation, which begins only after selection. This is a ranking, not proof of the physical Quest's exact cause. Earlier chart-generation/Aqua repairs did not introduce the contradictory entitlement checks.
- Smallest repair: share the existing paid/admin predicate; keep a ready Workout target responsive; explain unsupported/empty/active-run selections through existing UI. Retain actual Loading duplicate protection and native authorization/lifecycle guards. Do not invent charts, readiness or a client generation fallback.

## Implemented source

- src/integration/app.js: all four paid flags use paidWorkoutAccess(); deliberate unsupported, empty or active-run selection provides existing error/notification feedback. Native guards remain.
- src/integration/preview-v2.js: ready Workout ignores stale playDisabled/playLocked/empty snapshots; actual Loading still disables duplicate selection.
- test/integration-round5-host.test.js and test/integration-preview-v2.test.js: seven effective-tier/role combinations,42 presenter states, Loading→ready stable-target regression, and admin difficulty preservation.
- scripts/e2e-integration.mjs: native workout-entitlements journey, real identity/API checks and paid actions, unsupported selections, actual free Flow/audio clock, Pause and Exit.
- scripts/workout-account-fixture.mjs: explicit parent-GO, six unique owned Cognito actors, authoritative tier/role setup, capture opt-out, sequential cases and full DELETE/me reconciliation in finally. Secrets stay in memory/environment; no charged recording smoke helper is imported.
- test/integration-workout-account-fixture.test.js is registered in the ordinary credential-free unit suite. README documents behavior, effective on/off semantics and the approved opt-in command.

Worker dbc306b1 completed the presenter slice. Worker6348ff9b completed the initial journey/helper. Parent integrated, corrected mode-specific native test handling and owns actual QA. No child launched accounts or browsers.

## Evidence and exact artifact

- Focused source suites:157/157PASS. Static JSDoc/import/component/docs checksPASS. The new fixture test's required @ts-check header is present.
- Candidate: dist-workout-account-p0/assets/integration-DcorRNvY.js.
- SHA256: d3ddf78113b929fc9727128e22783c74057f6daac0bf35d620060cb2cc6eaa56. Compiled identity truthfully931146c3+; do not relabel it.
- Initial actual built Quest2 guest smoke:76/76PASS126s; .tmp/integration-e2e/public-20261208-034119.
- Full local seven-account matrix: job396 completed0; .tmp/014-workout-account-built-matrix-attempt6.log. Guest/free/paid/dev-free/dev-paid/admin-on/admin-off all passed;1,366 native assertions. Actual advancing audio, genuine calibration/input and native Pause/Exit were checked. All six original tokens were rejected after complete owned deletion.
- Admin-on local example:225/225PASS215s; .tmp/integration-e2e/public-20261208-041509. Screenshot/native JSON support the functional result; they are not pixel-golden or physical-Quest proof.
- Five earlier driver-only attempts exposed mode guards, missed native T-pose, an offscreen theme row, expected per-account recalibration and an unreset VR lane selection. Parent corrected the driver without changing product guards. All30 earlier synthetic actors were fully deleted. No orphan actors remain from local QA.
- Publication job403 completed0 using scripts/release/publish.sh stage0.1.4 --apply. It touched only the authorized private prefix. Public byte verification job406 completed0: integration.html, index.html alias and main bundle match the tested candidate exactly; all HTTP200. Logs: .tmp/014-workout-account-publish.log and .tmp/014-workout-account-live-main.js.

## Installed verification and cleanup

- Installed matrix407 completed0 at00:04ET. All seven cases passed,1,366/1,366 native assertions. Log: .tmp/014-workout-account-installed-matrix.log. Target: https://www.aerobeat-workouts.com/review/release/0.1.4/integration.html.
- Real API identity, per-account measured XR profiles, native controllers and actual advancing audio were exercised. Admin-on passed225/225 in211s; admin-off passed174/174 in158s. Both actual ready screenshots were inspected. No physical Quest or visual-golden comparison is claimed.
- The final cleanup result reports all six actors deleted after actual DELETE/me200, private partition/alias and Cognito absence, and original-JWT401/no rebootstrap checks. With local and earlier attempts,42 actors were reconciled. No real user's settings changed.
- Browser405 and server358 were stopped and collected after cleanup. Earlier371 is also stopped/collected. No owned browser, server or live fixture remains. The assigned CPU/software window is no longer in use.

## Acceptance and remaining delivery

The acceptance_tracker in Lead467 owns all90 required rows: retain all83 prior common-kit/daily/Aqua expectations and seven installed P0 rows. P0 keys: p0-workout-guest, p0-workout-free, p0-workout-paid, p0-workout-dev-free, p0-workout-dev-paid, p0-workout-admin-on, p0-workout-admin-off. Tracker revision after installed evidence is1394340; always query latest before mutation.

Current build is private014-workout-entitlements@d3ddf78113b929fc9727128e22783c74057f6daac0bf35d620060cb2cc6eaa56. All seven installed P0 rows now pass with actual screenshot and native result evidence. Overall retained scope is7/90 current-build passing,32/90 ever-proven; the other83 rows are stale/unverified on this cut, not silently accepted. Other three-world highway visibility remains required/pending under6domu; this P0 does not close it. No physical Quest, pinned golden, full-song completion or performance-budget claim is made.

## Delivery record

Source commit aed0f43ae678ae3bbfa72fc55f9653c21aeb6fbd is pushed to menu-integration. It contains only the ten owned source/doc/test files. The P0 Bead is closed with the installed results and cleanup evidence. This final documentation follow-up does not change the tested or deployed product bytes.

No P0 implementation or QA remains. Report this exact build/source and account evidence to C4 after pushing the documentation. C4 may release the assigned hardware window. The wider83 rows, including6domu's other-world visibility checks, remain outside this completed P0. Unrelated013-plan/:memory:.ses dirt and generated dist directories are intentionally preserved. No timer hold was changed.
