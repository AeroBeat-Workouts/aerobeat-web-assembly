# Integration VR entry repair

Owner: Lead467 Root entry child `9f4bb0a7-ac0d-42fd-b597-9ead90eae6ab`; umbrella `aerobeat-web-assembly-0ruxr`.
Plan: `.plans/2026-12-11-shared-screens-release-candidate.md`.

## Observed defects and bounded repair

Derrick's physical Quest3 rc2 check reported double entry and an extra bottom VR button. Source inspection confirms both defects: choosing preshell VR only navigated to setup-vr, while its second action alone requested XR; integration also explicitly mounted the standalone menu VR toolbar. The existing integration game-control suppression omitted the game component's own VR buttons.

The integration app now invokes explicit `menu.xr.enter("vr")` directly from the same input-choice callback without awaiting cancellation, account loading or setup. It begins native calibration only after the existing native startup promise resolves, and only if the calibration generation and setup-vr route still own that request. Back/cancellation prevents late calibration and ends only the pending/native session created by that setup. It also releases that owned entry on switching to Webcam; an unrelated or pre-existing native session is not ended. Successful calibration hands the owned session to the normal menu. Retry/Continue reuses the same handler. Genuine tracking, measurement and saved-profile checks are unchanged. The first independent source reviewer identified the missing native-entry cancellation. The corrected flow passed a new independent source review (`b16ac705-f3ea-46fe-9aef-8269d8975000`): no actionable source feedback. That review covers activation, pending entry, exact-session cleanup, borrowed sessions, ownership transfer and integration-only controls; it is not physical Quest acceptance.

Integration no longer mounts the standalone menu toolbar. Its existing game shadow-root stylesheet hides `.vr-button` alongside other standalone controls. Standalone menu and game component sources/behavior remain unchanged. No index.js or Audio consumer edits are part of this repair.

## VR versus AR: facts, not attribution

After C19's AR support, actual `src/menu/xr.js` still defaults `enter(wanted = 'vr')` and maps that mode to `camera.startXr(pc.XRTYPE_VR, ...)`. It validates the started native mode and rejects mismatches. AR requires explicit `ar` and alpha-blend support. Integration calibration now explicitly requests `vr` rather than relying on the default.

There is no source evidence that normal calibration requests AR. Permission-time passthrough/system Home followed by VR Home is a physical observation, not a diagnosed AR bug. Ec4 owns actual requested-mode/session/controller observation on the next artifact. This lane performs no device commands and does not claim opaque VR, controller or permission-flow acceptance from source tests.

## Source validation

- Final app calibration hooks, real shared onboarding binding, integration host, friends/theme lifecycle tests: 184/184 pass, zero skipped, `.tmp/root-vr-entry-final-tests.tap`.
- Actual mode/startup/prewarm tests: 46/46 pass, zero skipped, `.tmp/root-vr-entry-native-mode-tests.tap`. These execute the real menu XR controller against native boundary doubles, not real Quest sessions.
- Regression checks assert synchronous explicit VR request before input-choice returns, no calibration before XR startup, Back invalidating late permission completion and ending setup-owned entry/session, preservation of a borrowed native session, and integration-only toolbar suppression.
- JSDoc, public-import and component validators plus `git diff --check` pass.
- Native mode/startup and theme-lifecycle results and fresh source review are collected in the Parent completion report.

The frozen rc2 artifact is untouched. Parent must cut a new candidate and ec4 must verify one-choice native permission → genuine VR calibration with real controllers and no duplicate external button. Source/IWER results are not physical acceptance.
