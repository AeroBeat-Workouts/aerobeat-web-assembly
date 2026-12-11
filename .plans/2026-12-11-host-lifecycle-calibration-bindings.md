# Canonical Preview Stop and current VR calibration bindings

Owner:9f4bb0a7-ac0d-42fd-b597-9ead90eae6ab; Coordinator:session-4672642e-3b18-4eaa-b364-1df9269fb221. Approved serial app-only follow-up from Parent at14:24 December11. Beads: .12 audio lifecycle and .13 calibration (native owner f324). Ghost .14 remains awaiting approved native intake; no Ghost property or renderer/native/index changes here.

## Decision and next check

Remove the host's audio part-lifetime inference now that the selected canonical public producer sends explicit outgoing-song Stop. Bind the real native VR progress and current-calibration guard to the existing host view. Focused source tests first; Parent still owns combined-build/actual audio and new physical trigger-or-grip/rehold proof. Old RC4 human passes do not prove this new behavior. Do not rebuild during Parent's Pico disk emergency or change frozen RC4.

## Pre-edit diagnosis

- Actual selected supplier in Parent-owned release-fingerprint.js is UI5047760/tree8c8487. Its actual preview.js selectPresentation177–180 sends existing setSongPreview(outgoingId,false,realPart,rawInput) before outgoing editor Close/song changes, including pending; closeSong502–504 uses that same path. This is selected source, not claimed installed proof or an owned pin change.
- The host's previewPart/checkPreviewOwner poll and app's `_part.alive/removing` predicate infer semantics from UI part lifetime. Normal public state/layout replacement can retire a part without Close/song change, so this can cancel valid media. Remove this inference, not retain a compatibility path. The controller's active identity/AbortController already protects stale source/play promises after explicit Stop.
- VR vrSetupView currently omits native progress and uses only complete&&!busy. A pending remeasure may leave the old complete flag; existing nativeCalibrationIsCurrent requires fresh tracking and measured/restored status. Reuse that guard and expose native.progress??null. Webcam and saved geometry/explicit Continue paths stay unchanged.
- Verification: actual public Close/song-change false callbacks cancel pending async source starts; layout replacement alone does not Stop; actual route/component disposal/Workout Stop still work. Test VR real host snapshot progress, pending/old-complete refusal, measured/restored readiness and busy/tracking suppression. No synthetic physical pass.

## Execution and documentation

1. Remove part observation/wrapper/predicate; keep explicit public Stop and host component/route cleanup.
2. Add only the two approved vrSetupView bindings. Do not change native capture, body, pin or webcam code.
3. Run affected public-preview/media/Host/calibration regressions and three existing validators. Parent performs the next actual combined build and real video/physical checks.
4. Record exact results, commit/push explicit owned files, report one source-ready milestone to Parent and end turn for incoming lifecycle/native intake updates. Parent owns shared README/release docs.

## Additional approved XR finish cleanup, December11 14:56

Parent's traced minimal decision supersedes the proposed capture-enable API: **do not add or call that new API**. Existing cancelBodyCalibration stops setup measurement but retains hostedVrCalibration and saved dimensions/relaxed-pose Play reuse. After finishCalibrationSetup's genuine-current guard succeeds, XR only: clear requestKey/native, call the existing cancel method with normal error handling, then Home. Clearing requestKey prevents the outside-setup poll from restarting a measurement owner after configuration changes; webcam/framing stays unchanged. Inspect actual cancellation owner behavior and add focused actual host Continue/poll regressions. Commit this app slice separately before resuming Ghost. No index/native/pin/config/build changes by this worker.

### XR cleanup source result, December11 15:08

Implemented only the approved five-line XR finish cleanup. Focused actual Continue/poll plus public onboarding:31/31 PASS, `.tmp/xr-finish-focused-tests.tap`. Includes successful XR cleanup, genuine-current/complete/busy denial, normal cancellation error reporting, no Home owner restart after configuration changes, and unchanged webcam native/framing owner. jsdoc/imports/components and owned diffcheck PASS. Source-only; no compile/browser/device result claimed. Commit this app/test/plan slice separately from the held Ghost WIP.

### Debug record: concurrently moving calibration profile contract

- **Exact failure:** broader176-test probe146 PASS/30 FAIL (`.tmp/xr-finish-owner-cleanup-tests.tap`). Examples: `ReferenceError: generation is not defined` in actual calibration-profile.js saveMeasured (then line105), `calibrationProfile.setAccount is not a function`, and two paused-profile persistence assertions.
- **Expected behavior:** this XR finish change only stops successful setup measurement; account/profile persistence must retain its separately owned contract until an approved migration is integrated.
- **Execution path:** account tests invoke app applyCalibrationAccount → profile.setAccount; measured/paused tests invoke actual profile.saveMeasured before comparing persisted dimensions. The new XR finish block is not on these failing account calls; webcam paused persistence also fails.
- **Most likely cause:** a concurrent foreign-dirty calibration-profile.js rewrite was incomplete during the test. Inspection immediately afterward shows a119-line browser-local-only interface with no setAccount and no generation variable; app still calls setAccount. Git reports that helper dirty. The source changed between execution and inspection.
- **Alternatives:** stale account tests may require intentional updates under the new local-only contract; the migration may also need the app consumer updated. Exact stable disposition belongs to that owner/Parent. A new XR cleanup regression cannot explain missing methods or the webcam save stack.
- **Previous fixes:** none attempted for this foreign contract. No compatibility shim, reverted privacy work or weakened test.
- **Unknowns:** owner, authorization and stable handoff for local-only profile migration; asked Parent. Do not edit the foreign helper or expand app account scope without assignment.
- **Minimal reproduction:** run the four affected files listed in bash-784. Isolated actual Continue/onboarding tests instead pass31/31 against this five-line patch.
- **Proposed verification:** rerun broader profile/account/paused suites only after the migration's actual helper/app contract is handed off and stable. Preserve the current failing log instead of claiming a clean baseline.
- **Recommended fix:** finish the assigned narrow XR cleanup now; coordinate the profile migration owner/remaining app consumer through Parent, not a speculative local workaround.
- **Record:** Problem=moving profile API; symptom=30 broad failures; root cause=observed API/consumer mismatch and in-progress source rewrite; evidence=stacks/current helper/git status; failed approaches=none; corrective action=Parent contract handoff; verification=31 focused pass, broader pending; components=calibration-profile/app/account/paused persistence; uncertainty=migration owner/completion.

## Source-ready result, December11 14:33

- Removed previewPart, callback wrapping, update polling and the host's part.alive/removing lifetime predicate. Removed its now-unused helper predicate parameter as well; retained actual active request identity/AbortController, native media acknowledgements, explicit Stop and component/route/Workout/dispose cleanup. No legacy part-observation path remains.
- Added exactly the approved real native progress and nativeCalibrationIsCurrent guard to vrSetupView. Webcam logic, saved geometry and explicit Continue are unchanged.
- **343/343 source tests passed**,14.12seconds, in the existing media/public-preview/held-input/acquisition/Host/next-song/API/menu/calibration-Continue/onboarding suite. Output: `.tmp/host-canonical-lifecycle-calibration-tests.tap`. New checks execute the actual selected public presenter: Close cancels pending immediately via false callback; editor song-change preserves outgoing id/actual target/raw input; genuine layout rebuild retires the clicked Play part without Stop; explicit pending Stop/dispose prevent late async media start. Actual Host view tests verify native progress and refusal of stale completion during pending replacement, with measured/restored readiness and busy/tracking suppression.
- `npm run check:jsdoc`, `npm run check:imports`, `npm run check:components` and owned-file `git diff --check` all passed. No new build, browser, installed check, fresh actual-artifact review or physical pass was run in this follow-up. Parent's next combined candidate must include the approved UI5047760 callback pin; source-only results cannot close .12/.13.
- Exact owned manifest: this plan; `.plans/2026-12-11-song-center-audio-preview.md`; `src/integration/app.js`; `src/integration/preview-v2.js`; `src/integration/song-audio-preview.js`; `test/integration-preview-v2.test.js`; `test/integration-song-audio-preview.test.js`; `test/integration-round5-host.test.js`. Native index/capture, supplier pins, renderer, onboarding-v2 and foreign docs/tests remain untouched by this worker.
- Next executable check: Parent builds the integrated canonical callback + calibration candidate and runs real pending Close/song-switch/audio and new trigger-or-grip/rehold/explicit-Continue flows. This worker separately awaits Parent's existing native Ghost intake for .14. Do not infer either gate from OLD RC4 proof or source fixtures.
