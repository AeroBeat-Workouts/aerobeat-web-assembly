# Webcam escape — aerobeat-web-assembly-i1b00

Owner: phone calibration worker. Scope: Assembly feature branch and unit checks only. Coordinator must review desktop and VR visuals before merge.

Problem: first-run Webcam → Next with black video should allow recovery without calibration.
Observed symptom: Latest C9vGzcWi reportedly stayed at “Hold a T-pose to calibrate.” for over 80 seconds on both phone orientations.
Root cause: chooseCalibrationInput sets autoReturn. continueCameraSetup enters framing. renderOnboardingV2 then suppresses navigation for the entire automatic measurement. Without a saved measurement there is no automatic exit.
Evidence: buildChrome returns before creating Back. The shared calibration body owns no buttons. A layout issue is less likely because controls are absent by construction; permission errors use separate retry UI.
Failed approaches: none reported.
Verification test: advance the existing onboarding fixture through 20 seconds without a pose, press Back, and check progress, completion and XR separately. Before the fix Back should be absent even after the deadline.
Corrective action: use existing refreshes to expose only Back and camera guidance after a stalled webcam measurement. Preserve normal save, cancellation and automatic return. Document placement and review steps in the phone handoff.
Related files/components: src/integration/onboarding-v2.js, test/integration-onboarding-v2.test.js, app.js setup actions.
Source results: the new regression failed with “back exists” before the fix. With UI 332fb29, onboarding passed 33/33 and the five focused app cancellation, capture and return tests passed. The wider calibration suites passed 72/93, with the same 21 failing names on unmodified c480f087b. Source reviewer aa5716af-8532-4ce3-a323-de1422f6fd4c launched and confirmed running to inspect the diff and action wiring.

Remaining uncertainty: real-build placement and camera release need Coordinator QA. No browser, Chip, deployment or merge in this assignment.

Dec 27, 9:46 AM ET: Derrick (9:32 AM ET, via bb75) asked for the common bottom-nav panel behind the stalled Back, as wide as the camera centre panel, shown only before webcam calibration completes. 802c4bd92 builds the shared `ob-nav` shell with no tracker and no Next behind Back in the stalled state. Source: onboarding-v2 35/35 at 1600×1000, 412×810 and 850×390; the new test fails at all three without the fix. Reviewer dd17872d: GO. Staged escape27i ButtjGd2 (Assembly 552875a10 = 802c4bd92, UI 7332d18) vs DzUbiRsC on Spark B passed 6/6 (phone-proof-driver/escape06.md). Next: bb75 GO, 81cf installs, installed Webcam check.
