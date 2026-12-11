# Saved calibration must wait for athlete confirmation

Phase two of the shared-screen candidate; Root integration calibration flow only. VR entry repair already pushed in f03d9b85, with clean-review handoff df063158. No Audio, wrist mapping, mirrors or shoulder-anchor edits are included here.

## Exact observed failure

C4 reports Derrick's actual Pico Brave webcam R2 immediately skips calibration, likely using yesterday's saved profile. This lane has no fresh camera/video observation. Source directly confirms an unconditional returning-profile auto-forward path; its existing test explicitly expects Home when framing recovers.

## Expected behavior

Show the calibration entry and require an athlete gesture before accepting saved geometry. Offer a clear Recalibrate action that starts genuine fresh native measurement without deleting the saved profile. Continue may accept genuine restored geometry only through explicit confirmation and current native readiness. Source tests are not fresh webcam acceptance.

## Execution path

1. `showRound5('home')` redirects incomplete setup to the chosen input route.
2. Webcam preparation publishes actual tracking readiness; `continueCameraSetup` starts `beginCalibrationSetup` after the athlete chooses Next.
3. `beginCalibrationSetup` selects compatible saved source geometry unless `calibrationUi.recalibrating` is true. It sets `returning` and calls the public game `requestBodyCalibration({source, profile, host})`.
4. The actual native method in `src/index.js:1733` cancels the preceding owner, resets native calibration, and restores supplied geometry only when profile is non-null. A request without profile genuinely resets and measures; it does not secretly restore saved geometry.
5. `pollCalibrationSetup` accepts only fresh/tracking native measured/restored snapshots and computes the framing prompt.
6. At `app.js:914–915`, `complete && setupRoute && ((returning && framed) || continueIntent)` calls `finishCalibrationSetup`. The returning+framed branch requires no athlete confirmation. `finishCalibrationSetup` navigates Home.
7. Existing test `actual return restores saved profile; framing fail is prompt-only, recovery never requests T-pose` explicitly expects this automatic Home navigation.

## Most likely root cause

The host intentionally equates current restored geometry plus framing with an implicit Continue gesture. This is the concrete source cause of auto-forwarding, not an SDK presenter animation or a fabricated freshness flag. The actual public presenter contracts say Root owns skip/routing and all Next/Back chrome; neither body auto-forwards. Existing Recalibrate is only reachable later through input settings, not clearly on the restored entry screen.

## Alternative hypotheses

- Previously saved geometry explains why the returning branch is reached, but persistence itself is not defective; preserve that useful data.
- A native false-fresh/profile bug could affect tracking quality, but is not needed to explain the demonstrated unconditional host branch. Actual webcam video/native facts are required to judge that hypothesis.
- Wrist/mirror/shoulder mapping can explain opposite-side/jumpy wrists, not this host auto-navigation. That is f324's separate assignment; do not alter it here.

## Why previous fixes failed

No phase-two calibration fix has been attempted. The prior P0 fixed VR entry and standalone toolbar ownership, not saved-profile auto-forwarding. The existing passing regression codifies the now-rejected auto-forward behavior.

## Unknowns

The exact saved profile on Derrick's Brave R2, its fresh camera/tracking facts and visible movement quality remain unobserved here. Derrick's next real fresh-camera run must check the new confirmation screen, deliberate Recalibrate and genuine fresh T-pose result. Parent owns the next artifact; C4 owns the human handoff.

## Minimal reproduction

Use a compatible saved webcam profile, enter setup, finish tracking preparation, then supply a genuine restored/current native snapshot and full-body framing. Polling alone navigates Home today. Without saved geometry the returning branch is absent and fresh measurement already requires Continue.

## Proposed verification

Update the actual-hook regression to assert repeated current restored/framed polls remain on setup with Continue enabled and saved metrics unchanged. Only the actual Continue action may navigate Home. Exercise Recalibrate and assert the next public native request has no profile, no completion/freshness is manufactured, and saved geometry remains until genuine measured capture is persisted. Recheck explicit Continue recovery after temporary tracking loss, cancellation/account ownership, VR initial entry and borrowed XR session safety.

## Recommended fix

Remove only the implicit returning+framed auto-forward branch. Keep continuation of an already explicit athlete intent. Bind a clear Recalibrate control in the existing Root-owned Next/Back chrome to `requestRecalibration`, which already forces the actual public native fresh request. Public setup/calibration body contracts remain unchanged; no duplicate body or supplier API fiction is needed. Keep the saved-profile explanatory copy truthful. If a body-owned action is later required, UI92 owns that supplier extension.

## Debugging record

Problem: Saved calibration bypasses athlete confirmation.
Observed symptom: Derrick's Brave webcam calibration immediately skipped.
Root cause: Root poll auto-forwards returning+framed native restoration.
Evidence: app.js begin/poll/finish path; existing restored-profile test expects Home; public bodies own no skip policy.
Failed approaches: None in phase two; prior VR fix is separate.
Corrective action: Explicit Continue only; clear existing-host-chrome Recalibrate invokes real native reset/measurement request without profile deletion.
Verification test: Actual hooks and public presenter adapter; then Derrick fresh live-camera video on the next artifact.
Related files/components: src/integration/app.js; src/integration/onboarding-v2.js; actual native requestBodyCalibration boundary; existing calibration/onboarding tests.
Remaining uncertainty: Actual camera and movement quality; physical acceptance remains open.

## Focused source-check observations

The new narrow viewport regression exposed overlapping three-button rectangles at the previous two-button widths. Use the existing narrow confirmation-row sizing, bounded by the actual shared layout width; no new layout subsystem is needed.

The expanded existing source suite also exposed stale VM boundaries. The Continue fixture now extracts the actual P0 `releaseCalibrationVrEntry` helper. The unrelated navigation fixture lacks the current public kit's World/UI layer composition (`Cannot read properties of undefined (reading 'layers')`) and existing Preview preparation/model contracts. Its exploratory fixture changes were fully reverted to avoid expanding this source slice into a retired Preview migration. That existing suite is not reported passing; a separate follow-up is needed.

## Validation and handoff

- Final bounded app/profile/Continue/onboarding/host/native-facade suite: 231 source cases; exact collected result is in the Parent handoff and `.tmp/saved-calibration-phase2-owned-tests.tap`.
- All three source validators and `git diff --check` are run before push.
- Fresh read-only reviewer `68d73eaa-c17e-4455-9220-9b35d756bee1` found no actionable source feedback. It traced explicit confirmation, genuine native reset without profile deletion, account/cancellation preservation and host-owned chrome. No physical/pixel acceptance was claimed.
- An initial plain Vite build used the WRONG friend-release config with output `.tmp/dist-calibration-confirmation`. It failed before transforms: `Release dependency provenance drifted for @aerobeat/web-vendor-beatsaver`. Historical log: `.tmp/saved-calibration-source-build.log`. No artifact or bypass/pin/Audio change resulted. This is NOT an integration staging blocker: Parent's actual `vite.integration.config.js` build succeeded at eec3d50b with calibration85a075fa, Audio07 and A3.
- Parent's next actual candidate and Derrick's fresh live-camera/video check remain required. Check saved entry staying visible, deliberate Continue, Recalibrate followed by genuine new T-pose, and cancellation preserving saved geometry. Wrist mapping/quality remains f324's separate lane.
- Build-command correction (Parent12:30): the plain build attempt above used friend-release `vite.config.js`, not the affected integration config. Its BeatSaver HEAD provenance error is not an integration staging blocker. Parent's normal `vite.integration.config.js` build succeeded at eec3d50b with calibration85a075fa, Audio07 and A3. No bypass or unrelated repins are needed. Preserve the failed command as a historical mistake, not a current integration evidence gap.
