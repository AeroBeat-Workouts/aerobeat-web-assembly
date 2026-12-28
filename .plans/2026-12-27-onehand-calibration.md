# Remembered one-handed calibration

Status: implementation in progress on current Latest parent; screenshots required before install
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733
Coordinator: pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1
Bead: aerobeat-web-assembly-l13tb
External issue: https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/issues/2475 (steward confirmed December27, 5:51 PM ET)

## Current decision and next acceptance check
Derrick approved this follow-on through the Coordinator at 4:57 PM ET on December 27, 2026. First finish real full-grid chosen-hand chart proof (aerobeat-web-content-umq). Then implement the smallest change on the current integrated parent. Do not replace current supplier pins with older calibration prototypes.

The next calibration check is native bottom-nav selection followed by webcam half T-pose or VR chosen-controller-only completion. Two-handed remains the default. Send real desktop and stereo screenshots to the Coordinator for Derrick before installation.

## Approved behavior
- Add Two-handed, One-handed Left and One-handed Right at the bottom of webcam and VR calibration.
- Remember the choice using existing calibration storage. A new device defaults to Two-handed.
- Prompt and illustration show the selected arm. Webcam one-handed calibration needs only the selected arm, not the opposite elbow or wrist. VR needs only the selected controller.
- Skip the corner check. Preserve full-grid calibrated reach; no lane collapse or grid shrink.
- Preserve 4e22's large webcam feed, progress ring, download feedback and return to Home.
- Keep gameplay one-handed modifiers and calibration selection distinct unless the existing integration explicitly needs their shared selected-hand value. Do not invent a new settings system.

## Tasks
1. Complete: merged current integration cbf88a0de and pushed checkpoint 210750e24. Preserve current supplier pins; publisher separately restacks full-grid content. Bead claimed by 06f3. 4e22 confirmed no file conflicts at 7:16 PM ET; held redesign is reference only and must not be introduced if absent.
2. In progress: parent owns Assembly app, adapter and remembered choice. Ordinary coder 35cda110-7fde-4d86-8c6d-0b7555f287bb owns index.js selected-controller request/capture and focused XR tests. Ordinary coder 59ad7664-075f-4b64-bb87-03d9b5aea5b4 owns UI selector/prompt/art in isolated .06f3-calibration-ui based on current pin 6522241. Both launches verified running. Contract is activeHand null/left/right and selectHand action. Remember arm choice only; webcam measures fresh before play. Parent integrates and runs built proof.
3. Source checks complete: 212/212 facade, profile, host calibration and onboarding tests pass with final UI c69721adeb4f2a0f1b26b3c9e89fb00364548381 staged. The footer remains selectable while native measurement waits; only saving/completion locks it. Manual VR retains its existing body/progress instance. Installed full-grid verification also passed all four LEFT/RIGHT webcam/IWER journeys (14/14 checks each) against Latest f01c8ee/Content86808. These are separate from pending calibration built acceptance. Tests pass after normal exact-supplier snapshot staging. The earlier sole facade failure was stale Gameplay rejecting flowSaberGripSlide through the linked .iv6ki tree, not a calibration defect. The host suite's stale VM doubles were refreshed without weakening assertions. Build and real Two-handed, LEFT and RIGHT journeys remain pending. Child 35cda110 now owns only the existing e2e-radio-local runner's calibration journey; parent owns host/build integration.
4. Pending: capture actual desktop and genuine stereo IWER states; fresh independent review checks requirements and concrete avoidable complexity. Fix demonstrated in-scope defects, rebuild and repeat affected checks.
5. Pending: send screenshots to bb75 for Derrick. Installation waits for this review; Seated's sight-unseen approval does not apply.
6. Pending: publisher integrates approved pins; verify the actual Latest Game flow, update READMEs/docs and Beads, commit/push and report supported completion.

## Dependencies and source ownership
4e2252c4 owns webcam redesign changes in Assembly src/index.js and src/integration/{app,onboarding-v2}.js, plus UI src/menu-kit/onboarding-shell.js and src/screens/menu/calibration{,-contracts}.js. Coordinate isolated patches rather than editing their live tree. Earlier handoff pins Assembly f1cbe4f3db45afc7a74f0c32befba444841323f3 and UI 9a8619d103bb441eeb9432aabdce6de34e00c697 predate Latest and are reference-only, not install pins.

## Validation and gates
Use existing production calibration helpers, storage and shared screen components. No new proof framework, standalone mockup, settings registry or speculative reach planner. Relevant gates are existing focused tests, actual local built webcam/stereo flow, fresh artifact review, requested screenshot review and installed Latest verification. IWER is emulation, not physical Quest or body-comfort evidence. No music fetch/playback is needed.

The native acceptance tracker owned by this session holds calibration-webcam, calibration-stereo and calibration-installed, alongside fullgrid-webcam, fullgrid-stereo and fullgrid-installed. Historical evidence stays unchanged. New rows are pending; no source or installed pass is claimed.

## References
- Full-grid plan in ../.06f3-full-grid-content/.plans/2026-12-27-full-grid-onehand.md
- Assembly README.md and existing onboarding/calibration tests
- 4e22 Beads aerobeat-web-assembly-thfqw and aerobeat-web-assembly-41lzj
