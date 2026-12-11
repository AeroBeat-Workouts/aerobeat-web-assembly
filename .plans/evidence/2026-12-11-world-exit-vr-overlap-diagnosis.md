# Legacy world Exit VR overlaps the shared calibration footer

## Exact observed failure
C4 confirms the layout defect reported by872. Parent directly viewed `/tmp/review-latest/game-vr-entered.png`: Root36c20/UIbc862, a white world-space Exit VR pill partly behind the shared Back/Continue footer. This is not the separate shadow-DOM bottom-right helper; earlier final Home DOM probes found that helper hidden. The screenshot does not establish physical Quest behavior.

## Expected behavior
The production shared-screen host owns its controls. Legacy standalone menu controls must not appear or intercept input behind the shared footer. Preserve standalone menu exit behavior and the shared host's normal Back/header/system exit routes.

## Execution path
`src/integration/app.js:221` calls `createMenu` with existing `stockUi:false`. `src/menu/runtime.js:1216–1233` correctly omits legacy cards for that mode. However lines939–975 unconditionally construct/register the standalone world Exit VR pill. `updateExitVr` at976–980 enables both its visual and picking target whenever XR is active and the old screen is not hidden. It ignores stockUi. The shared calibration footer and this old control therefore coexist.

## Most likely root cause
An omitted existing ownership predicate in the legacy Exit VR visibility update. The screenshot matches its centered white rounded visual and position below the old design frame. Source directly proves the production caller disables stock UI while this one control ignores that flag.

## Alternative hypotheses
1. SDK footer depth/layout error: less likely; it does not explain why the old standalone control remains alive despite stockUi:false.
2. Native shadow-DOM VR button: contradicted by the centered world-space visual and the matching runtime canvas artwork; prior DOM evidence is separate and must not be generalized.
3. Future UI B regression: unproved. The Root control predates B; no SDK change is required to honor the existing ownership contract.

## Why previous fixes failed
No fix for this specific world-space control was attempted. Earlier DOM-helper diagnostics inspected a different control and could not detect this one.

## Unknowns
Need a new built-page screenshot after the source correction, including active calibration and Home. Physical Quest and full fidelity are not inferred. The frozen P0 candidate remains unchanged.

## Minimal reproduction
Use the production host (stockUi:false), enter actual XR and show shared VR calibration. The old screen remains non-hidden, so the legacy exit control becomes enabled behind the footer. Standalone stockUi:true should continue showing its own exit in XR.

## Proposed verification
Execute the actual extracted updateExitVr function with stockUi:false/true, active/inactive XR and hidden/visible screen. Assert both entity.enabled and target.disabled, including transitions and standalone hover scaling. Run the existing menu-kit suite. Then rebuild a new candidate and inspect actual pixels/target state; never pass from removal or source tests alone.

## Recommended fix
Reuse stockUi in the existing updateExitVr on predicate. No new flag/API, layout/depth/picker change, per-frame workaround or SDK edit. Existing entity/target updates then suppress the obsolete host control while preserving standalone behavior.

## Debugging record
Problem: legacy native world Exit VR overlaps shared calibration footer.
Observed symptom: partial white centered pill behind Back/Continue in actual latest screenshot.
Root cause: existing stockUi:false ownership mask omitted from updateExitVr.
Evidence: viewed Root36/UIbc screenshot; app221; runtime939–980 and1216–1233.
Failed approaches: none for this control; DOM-only checks concern a different helper.
Corrective action: reuse existing stockUi predicate; preserve standalone exit.
Verification test: actual function visibility/picking regression; new-byte screenshot still required.
Related files/components: src/menu/runtime.js; production createMenu caller; shared footer.
Remaining uncertainty: actual corrected pixels/physical headset/full fidelity.
