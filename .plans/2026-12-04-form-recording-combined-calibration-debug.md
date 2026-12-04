# Combined recording: use a camera input that can calibrate

Status: diagnosis complete; proposed input change not yet exercised.
Owner: Task Lead session-aea0dbac-1652-439d-97e6-f016fdc9eb49.
Beads: f0hw.24.5 and f0hw.24.5.2. Parent plan: 2026-12-03-form-recording-design.md.

## Exact observed failure

Actual Spark case `local-20261204-210218`, app83b3/functional runnerca069 (documentation wrapperdb828)/API82, failed 40/41 reported steps in 180 seconds:

> FAIL workout-recording genuine calibration reaches playing, never forced ready

Explicit consent, real video/CV, upfront monthly warning, silent encoder and full playlist import passed. The failure screenshot shows normal T-pose calibration: all seven upper-body landmarks Seen, elbows straight Ready, but Arms level and Hold T-pose for 2 seconds Waiting, with 0/2 seconds. No song or run completed. The log also contains one failed chunk-declaration request; its cause and timing relative to teardown are not established.

## Expected behavior

A suitable recorded camera input must hold the real calibration pose long enough for the unmodified product to enter playing. The original four-song, 935-second workout must then finish naturally, save ordered real media and reach truthful same-world Feedback. Never force readiness or advance the game clock.

## Execution path

1. Existing `workoutCamera` selection in `scripts/e2e-integration.mjs:333–344` chooses `recording-unshifted.y4m`.
2. That file comes from the same-direction `lr6->lr12` movement recording, scaled to640x360 at15fps. Independent ffprobe reports13.8 seconds/71,540,522 bytes.
3. Native Chromium loops the recorded camera. The actual camera and MediaPipe pipeline work; the game receives real detected landmarks.
4. Consent arms one player/front device. Native Play starts MediaRecorder and imports the entire playlist.
5. The real game waits for a two-second T-pose. The existing120-second playing wait expires. The runner preserves failure evidence and exits1.

## Most likely root cause

The chosen movement input does not provide a sufficiently sustained calibration pose. This is a test-input diagnosis, not an established product regression. The waiting checklist and source input selection support it. We have not measured every landmark of every loop, so absence of a qualifying hold is not yet proven conclusively.

## Alternative hypotheses

- A camera/calibration product defect remains possible. Successful real landmarks and the expected checklist argue against a wholly broken pipeline; a known suitable input will distinguish this.
- Browser load could disrupt a brief pose hold. This may compound unsuitable input. No resource escape occurred; that does not prove inference timing was sufficient.
- Upload failure could be independent or teardown-related. Do not label the single ERR_FAILED as a transport root cause, suppress it, or change transport without evidence.

## Why the previous fix did not address this

Runnerca069 fixes actual-backend selection and monthly-pause assertions. It does not change camera input or calibration. The full paired166-step pass uses genuine IWER controller calibration, not webcam gameplay calibration. Neither source244/244 nor that paired result proves the combined camera can calibrate with this movement clip. No calibration fix or blind retry has been attempted.

## Unknowns and minimal reproduction

Known reproduction is the preserved combined flat/natural/monthly-paused command with the13.8-second movement input on app83/API82. The corresponding image and native log are in `.tmp/integration-e2e/local-20261204-210218/`. A successful genuine calibration with a known recorded T-pose would separate the leading input hypothesis from a general calibration defect. The chunk request's exact failure cause remains unknown and must not be waived in the next case.

## Proposed verification and smallest corrective action

Reuse the existing solution in `scripts/e2e-my-music.mjs:126–134`: its opposite-direction recording at second3 provides a real T-pose frame, held as a five-second15fps Y4M through native camera capture and actual CV. That script already checks advancing real gameplay/audio after natural calibration at196–200 and428. Parent viewed the existing recorded frame; both arms are horizontal, face and upper body visible.

Select this existing input using `AEROBEAT_E2E_CAMERA_Y4M`, an existing override. Do not edit product code, the original movement input, thresholds, the120-second wait, the full935-second playlist, analysis state or transport. The held frame is recorded test-camera input, not injected landmarks or game state. It validates the recording/save flow, not athlete movement quality or physical-camera coverage.

Run one fresh full combined case under the same standing claim and existing containment/cleanup rules. Require real calibration, all original songs and natural End, continuous silent recording, actual ordered uploads/final manifest/private decode and correct monthly-paused Feedback. If it fails, preserve that result and investigate the observed boundary rather than extending waits or forcing readiness. The independent required VR Front-loss case can proceed first with its original movement input; it uses controller calibration and is unaffected by this input selection.

## Failed-case resource closure

Short staging job125 was collected exit0. The independent Pico user service owned the case and SSH. First final UNMODIFIED proof at16:05:20 passed127 threads across12 native processes, all actual CPU masks within8–15 and kernel800%/8GiB. Raw case exit1 is preserved; final proof0 and cleanup/absence0. Both private profiles were retained. All12 recorded native processes, unit/scope/group/root/profile and ports are absent. Parent independently confirmed the Pico unit/group/all four recorded processes and both local ports absent AFTER exit at16:12:07. Evidence: `.tmp/qa1515-combined-case.status`, native FIRST-final/ALL-absence files and `.tmp/qa1611-parent-pico-unit-absence.json`. No native case remains running.

## Debugging record

Problem: combined natural recording cannot yet reach real gameplay.
Observed symptom: native T-pose checklist waits; playing timeout;40/41, exit1.
Root cause: likely unsuitable movement input; confirmation pending suitable-input run.
Evidence: actual failure screenshot/log, ffprobe13.8s, current fixture selection, existing My Music solution.
Failed approaches: none for calibration; backend selector fix was a different defect.
Corrective action: reuse existing recorded held-T-pose input via existing override.
Verification test: same unmodified app/API, real calibration and full935-second actual save flow.
Related components: e2e-integration fakeCamera, existing My Music input generation, normal camera/CV calibration.
Remaining uncertainty: actual suitable-input outcome and isolated chunk request failure.
