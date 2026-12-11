# Search first-row profile containment (child aerobeat-web-assembly-65u41)

## Exact Observed Failure
Retained R18b diagnosis records real row0 centre298, height75, viewport top270, disabledtrue; row1 centre370 is enabled. Its top260.5 is outside the viewport. This task does not rerun that browser.

## Expected Behavior
The first row and every settled visible slot must fit fully inside its viewport. Offscreen, moving, loading and focused rows must remain disabled. Normal chevrons must reach the final provider row.

## Execution Path
Root `src/integration/search-v2.js` imports desktop TARGET_MIN56/TARGET_GAP16, calculates rowAt270 =298 and stride72, and passes selectable plates to native kit.add. Native menu-kit/kit.js add enforces the active profile minimum (VR75). Public movingPart then compares actual height75 with viewport270 and correctly disables the cropped target. The same arithmetic is used for versions/tags and arrow spacing.

## Most Likely Root Cause
Layout uses static desktop metrics rather than the owning kit's active metrics. The native selectable floor and full-containment gate are correct. Public menuMetrics and kit.metrics already expose the needed dimensions; no supplier repair or force-enable is needed.

## Alternative Hypotheses
1. Loading/focus: contradicted by retained row1 enabled and stable row0 geometry.
2. Wrong result identity: contradicted by retained native row0 identity and exact bounds.
3. Scroll animation: cannot explain the settled initial centre calculated directly by rowAt.

## Why Previous Fixes Failed
Keyboard/disabled bridge changes fix entry/readiness propagation, not the layout dimensions. Existing source fixture copies authored dimensions without native kit.add's selectable floor, hiding the crop. Its stale 5948 geometry also assumes global75 where the current supplier exports desktop56.

## Unknowns
Actual new RC pixels, native pointer eligibility, genuine Linkin Park selection and downstream Play remain Parent's real-build E2E responsibility. No browser/API/hardware is used here.

## Minimal Reproduction
Render Root Search in XR with provider results. Use actual kit profile75 and observe the initial first row's top against270. A source fixture with the public profile floor distinguishes this defect without pretending to establish installed acceptance.

## Proposed Verification
Use existing Search fixture with real public menuMetrics/menuLayout and native selectable dimension floor. Assert desktop56/mobile75/VR75, first and last visible slot containment and profile gap, next row disabled, tween targets disabled, normal arrows eventually reach final row and return to row0. Run existing controller/app/native profile cases. Persist this diagnosis before code edits.

## Recommended Fix
Resolve the screen's TARGET_MIN, TARGET_GAP and TEXT_MIN from kit.metrics (public menuMetrics fallback); calculate existing pitch, centres, capacity and filter spacing in that same render scope. Keep panel bounds, viewport anchors, actions and scrollMotion/movingPart unchanged. This is the existing layout using its actual native sizes, not a new layout or guard change.

## Debugging Record
Problem: first Search result clipped and disabled.
Observed symptom: real centre298/height75/top260.5 outside viewport270.
Root cause: static desktop56 layout versus native active75 selectable floor.
Evidence: retained R18b capture description; Root rowAt; public kit.add and movingPart.
Failed approaches: unrelated keyboard changes; source double omitted native dimension floor.
Corrective action: use public active kit metrics for the existing layout arithmetic.
Verification test: focused Search/native profile suite and Parent's actual RC E2E.
Related files/components: src/integration/search-v2.js; test/integration-search-v2.test.js; public kit metrics/add/scroll.
Remaining uncertainty: actual built/installed selection, pixels and playback pending Parent.

## Source validation result
The fix uses the public active metrics in the owning render scope. VR now authors row0 centre307.5/height75/top270 and stride100, five whole rows ending745 inside the viewport. Desktop remains centre298/height56/stride72 (seven whole rows); mobile uses75/91 (five whole rows). Version/tag rows and chevron pairs use the same profile dimensions. No native guard, selection action or scroll implementation changed.

The existing fixture now applies the inspected production createKit.add selectable floor and uses public menuMetrics/menuLayout. This is a source double, not a real GPU/native kit build. Regression asserts actual resulting fixture dimensions against explicit desktop56/mobile75/VR75 values, first/last visible rows, disabled next/offscreen rows, genuine scrollMotion tween exclusion, final-row reachability, return to row0, loading/focus exclusion, and version/tag first-row containment. Existing controller/native picker tests run unchanged.

Final command: `node --test test/integration-search-v2.test.js test/integration-search-controller.test.js test/integration-search-app.test.js test/menu-kit-core.test.js test/review-native-xr-input.test.mjs` —69/69 pass, zero skips. Search renderer alone supplies24 of those cases. Source output retained in `.tmp/search-profile-focused.tap`.

`npm run check:jsdoc`, `npm run check:imports`, `npm run check:components`, and `git diff --check` pass. No counterfactual run, live browser/API, build, hardware, screenshot or installed acceptance claimed. Parent must run the fresh RC through actual native space-key Linkin Park entry, row0 containment/enabled selection and downstream Option A flow. Parent-owned supplier pin files, supplier expectation, E2E, README and plan are untouched by this child.

## Fresh process after Parent UI5eb staging
At Parent's explicit follow-up, reran the exact five-file command above in a new Node process after Parent completed normal staging of UI `5ebed6be2b1828132486ed02f91fb6ff7a4ce88c` / tree `04db71f1ed0ea345dda225ccfaa013586759b5d9`. All69/69 pass again, zero skips (778ms). Output: `.tmp/search-profile-focused-ui5eb.tap`. No source change was needed. This avoids relying on any process retaining previous supplier imports. Parent owns actual native kit/profile and final RC validation; source-only limits remain unchanged.

## Baseline before edits
`node --test test/integration-search-v2.test.js`: 21 cases, 13 pass, 8 fail. Existing stale header/tab geometry, missing Path2D canvas double, desktop capacity expectation, XR/mobile arrow spacing account for these failures. Update only this owned focused fixture to current public contracts; do not alter supplier expectations or E2E.
