# Free manual difficulty in the owning SDK

Approved by C4 relay of Derrick08:46 on December11. Bead aerobeat-web-assembly-h4ffs; linked context z2x0/audit839. Owner session ec4ffc73-da3c-450d-a710-224a75e27533. Source slice only: actual menu-integration SDK façade and normalizer. Parent owns Root app forcing removal; Utility owner removes freeOptions gating. Paid mode/lane/knee/modifier/theme gates must not change. No fake paid entitlement. Real build/video/hardware reviewer loop remains Parent's overall acceptance.

## Diagnosis before edits

### Exact observed failure
The reported public call setAthleteDifficulty(5,{paid:false}) returns auto. Source confirms src/index.js4497 calls effectiveAthleteDifficulty(difficulty,options), whose athlete-adaptive.js26 requires options.paid===true. Existing athlete-adaptive test191 explicitly expects free users to become automatic.

### Expected behavior and execution path
Manual difficulty1..5 is free. Public façade -> normalizer -> frozen athleteDifficulty -> startSession captures that value before async preparation -> planAdaptiveSong chooses exact fixed chart and preserves rating-neutral fixed classification. Auto/invalid choices remain automatic. Paid status must not influence difficulty or be fabricated to preserve it.

### Most likely root cause
The old premium-only fixed-chart rule remains in the owning SDK normalizer after the UI policy changed. This directly explains free options becoming auto. Canonical assembly240a does not own this current façade; the actual owning implementation is the current menu-integration branch, where these files are clean before our edits.

### Alternatives, prior fixes and unknowns
A host-only reset is also possible elsewhere, but cannot explain this direct normalizer guard; Parent separately removes its forcing. No fixes attempted in this lane. Recipe creation itself captures independent mode/lane/knees and contains no difficulty entitlement gate; source confirms startSession separately captures athleteDifficulty before its first async preparation. Actual physical behavior remains unknown until Parent's real-built run.

### Minimal reproduction and proposed verification
Call effectiveAthleteDifficulty(5,{paid:false}) and the real public façade method with the same args. Before fix both choose automatic; with true only, fixed succeeds. Regression must test1..5 with false/unknown/true paid values, invalid/auto values, captured fixed plan after later option changes, and fixed rating-neutral behavior. Retain existing paid workout/modifier tests and independent recipe tests.

### Recommended fix
Remove only the paid condition from effectiveAthleteDifficulty; retain optional paid argument for source/API compatibility but ignore it. Correct façade/normalizer comments and obsolete premium-only tests. Do not alter chart availability fallback or other entitlements. Test public method body using the existing source-only façade-test pattern, not a replacement implementation.

Problem: manual difficulty incorrectly premium-only.
Observed symptom: paid:false -> auto even for valid1..5.
Root cause: explicit paid===true guard in owning SDK normalizer.
Evidence: façade4497 -> normalizer26 and existing obsolete test191.
Failed approaches: none.
Corrective action: remove only that entitlement guard; retain strict difficulty validation.
Verification test: normalizer/public façade/immutable captured plan; existing paid modifier and recipe tests.
Related files/components: src/athlete-adaptive.js, src/index.js, test/athlete-adaptive.test.js.
Remaining uncertainty: actual integrated build, video, hardware and unavailable-provider fallback acceptance remain Parent-owned.

## Execution

1. Claim/link Bead; preserve all foreign dirty files and current branch.
2. Apply narrow normalizer/comment fix and regressions.
3. Run affected tests and normal SDK validators; document exact results.
4. Commit/push only owned source/test/plan paths, report exact handoff. Parent handles normal affected build and fresh reviewer/device loop; source tests are prerequisites, not overall acceptance.

## Source results

Implemented only the normalizer's paid-condition removal and façade/normalizer documentation. API remains setAthleteDifficulty(1..5,{paid:false}) -> same1..5; no option is required. Invalid/auto still returns auto. Other entitlement checks are unchanged. Added four real-method/normal preparation-capture source regressions and registered them in the existing unit command; updated obsolete premium-only expectations and exercised all5 fixed levels as paid:false with unchanged rating-neutral behavior.

Job361 PASS259/259 across athlete-adaptive, free-manual-difficulty-sdk, integration-run-recipe, workout-modifiers, integration-round5-host and integration-settings-v2. Covers actual public façade, normalizer, frozen recipe/settings capture and retained free tier (no fabricated paid), with existing mode/lane/knee/modifier/theme gates preserved. npm run check source gates PASS, browser-console stage explicitly SKIPPED by policy, docs coherence PASS. git diff --check PASS. No browser/build/hardware acceptance inferred.

Root9f4 began its distinct original-audio import edits in src/index.js while this slice ran. Stage only our two comment lines in that shared file, never9f4's import/audio work. Foreign README/app/pins/menu/XR/theme and other source dirty work must remain untouched. Parent Root/Utility forcing removals remain separate. Parent must perform the actual integrated build and fresh reviewer/video/hardware feedback loop before overall completion.
