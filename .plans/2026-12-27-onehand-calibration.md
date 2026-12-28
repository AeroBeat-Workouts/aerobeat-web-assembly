# Remembered one-handed calibration

Status: implementation in progress on current Latest parent; screenshots required before install
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733
Coordinator: pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1
Bead: aerobeat-web-assembly-l13tb
External issue: https://github.com/AeroBeat-Workouts/aerobeat-web-assembly/issues/2475 (steward confirmed December27, 5:51 PM ET)

## Current decision and next acceptance check
Derrick approved this follow-on through the Coordinator at 4:57 PM ET on December 27, 2026. First finish real full-grid chosen-hand chart proof (aerobeat-web-content-umq). Then implement the smallest change on the current integrated parent. Do not replace current supplier pins with older calibration prototypes.

Current next check: rebuild the demonstrated20second wait correction with UI58ac03d, then repeat delayed native webcam and stereo LEFT/RIGHT journeys. Initial build4c12/UIc697 passed both webcam9/9 and both stereo8/8, but fresh review found a normal wait removes the hand choice. Actual delayed reproduction bash-586 confirmed it. Preserve Back and put the selector in the vacant right footer action slot after the stalled hint; the ordinary centered selector is unchanged. Focused tests run as bash-589. Two-handed remains default. Send final real desktop/stereo screenshots to the Coordinator for Derrick before installation.

## Approved behavior
- Add Two-handed, One-handed Left and One-handed Right at the bottom of webcam and VR calibration.
- Remember the choice using existing calibration storage. A new device defaults to Two-handed.
- Prompt and illustration show the selected arm. Webcam one-handed calibration needs only the selected arm, not the opposite elbow or wrist. VR needs only the selected controller.
- Skip the corner check. Preserve full-grid calibrated reach; no lane collapse or grid shrink.
- Preserve 4e22's large webcam feed, progress ring, download feedback and return to Home.
- Keep gameplay one-handed modifiers and calibration selection distinct unless the existing integration explicitly needs their shared selected-hand value. Do not invent a new settings system.

## Tasks
1. Complete: merged current integration cbf88a0de and pushed checkpoint 210750e24. Preserve current supplier pins; publisher separately restacks full-grid content. Bead claimed by 06f3. 4e22 confirmed no file conflicts at 7:16 PM ET; held redesign is reference only and must not be introduced if absent.
2. Complete: Assembly app/storage/native capture and UI selector/prompt/art integrated in 4c12fef55 with accepted UI c69721ad. Both coding children finished; contract is activeHand null/left/right and selectHand action. Remember arm choice only; webcam measures fresh before play. Parent owns remaining actual built proof.
3. Source checks complete: 212/212 facade, profile, host calibration and onboarding tests pass with final UI c69721adeb4f2a0f1b26b3c9e89fb00364548381 staged. The footer remains selectable while native measurement waits; only saving/completion locks it. Manual VR retains its existing body/progress instance. Installed full-grid verification also passed all four LEFT/RIGHT webcam/IWER journeys (14/14 checks each) against Latest f01c8ee/Content86808. These are separate from pending calibration built acceptance. Tests pass after normal exact-supplier snapshot staging. The earlier sole facade failure was stale Gameplay rejecting flowSaberGripSlide through the linked .iv6ki tree, not a calibration defect. The host suite's stale VM doubles were refreshed without weakening assertions. Build and real Two-handed, LEFT and RIGHT journeys remain pending. Child 35cda110 now owns only the existing e2e-radio-local runner's calibration journey; parent owns host/build integration.
4. In progress: assembled checkpoint 4c12fef55 pushed with exact UI c69721ad. Chip build bash-565 reached supplier checkout, then failed before compilation because the owned scratch lacks new Latest Content86808 and Renderer aaac425 objects. All other pins exist. Diagnosis is .plans/2026-12-27-calibration-build-diagnosis.md. Genuine exact ancestry bundles repaired both missing suppliers; unchanged build bash-577 passed at 7:55 PM ET. Entry integration-D8q5ubu3.js SHA256 a2750436510ec4308320c4358787c2f5dc1b72c1a0625aadcb73fcb9de77a29a. Native webcam LEFT and RIGHT each passed nine checks in bash-578, including bottom-nav cycling, remembered choice, selected-only half T-pose, symmetric full grid, return Home, and fresh capture despite saved metrics. Artifacts copied to /mnt/dsh-volume/06f3-proof/calibration-artifacts/radio-local-20261228-005534 and005621. Fresh reviewer772557d5 is inspecting these originals. LEFT IWER captured successfully with only LEFT present but the runner's hardcoded1.6m expectation ignored native grip-space offset (actual1.611021858m). No product change: diagnosis .plans/2026-12-27-calibration-stereo-diagnosis.md. Runner now records native viewer/grip positions and compares full span/cell width with the same1mm tolerance. Both stereo journeys rerunning as bash-582; no stereo pass claimed yet. Earlier queued bash-569 exited at the absent-build precondition before browser launch. Next after build: existing e2e-radio-local.mjs --only calibration --hand left/right --dist dist-calibration, webcam and genuine stereo IWER. Capture actual states and obtain fresh artifact review. Separately, full-grid reviewer585e completed independent allJSON/twelve installedPNG review: GO with no actionable mismatch, bounded sparseFlow/emulation only.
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
