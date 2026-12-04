# Combined recording: use a camera input that can calibrate

Status: COMPLETE. Actual222956 passed61/61 in1,123 seconds using the approved real moving clip. Normal calibration, all original songs, continuous silent video, real storage and saved-video Feedback passed without any product or timing change. Both native and Pico services are fully cleaned up. C4's16:28 rejection of frozen single-frame input remains binding; none was generated or used here.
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

C4 rejected the initial My Music suggestion at16:28 because it repeats one frame for five seconds. Do not generate or use that frozen input. No such Y4M was generated or used by this lane; only its existing source frame was inspected during diagnosis.

Use Derrick's REAL moving webcam recording instead. C4 reports a genuine6.5-second T-pose and successful production calibration in Integration's local test. Integration467 owns the frame-preserving640x360 Y4M (hash prefix260c8679) on Spark-A qa-flat40/41 and its source WebM under `.tmp/013-real-capture`. Parent requested a read-only copy from exact Integration session4672642e-3b18-4eaa-b364-1df9269fb221 at16:30. Obtain the exact path/hash from that owner; preserve original frame order/timing and all real motion. Their calibration result is supporting evidence, not acceptance of this app's full recording flow.

Select that input using the existing `AEROBEAT_E2E_CAMERA_Y4M` override. Do not edit product code, the original movement input, thresholds, the120-second wait, the full935-second playlist, analysis state or transport. No frozen frames, injected landmarks, forced readiness or game-clock changes.

Run one fresh full combined case under the same standing claim and existing containment/cleanup rules. Require real calibration, all original songs and natural End, continuous silent recording, actual ordered uploads/final manifest/private decode and correct monthly-paused Feedback. If it fails, preserve that result and investigate the observed boundary rather than extending waits or forcing readiness. The independent VR Front-loss case proceeds first with its original moving input and controller calibration.

## Failed-case resource closure

Short staging job125 was collected exit0. The independent Pico user service owned the case and SSH. First final UNMODIFIED proof at16:05:20 passed127 threads across12 native processes, all actual CPU masks within8–15 and kernel800%/8GiB. Raw case exit1 is preserved; final proof0 and cleanup/absence0. Both private profiles were retained. All12 recorded native processes, unit/scope/group/root/profile and ports are absent. Parent independently confirmed the Pico unit/group/all four recorded processes and both local ports absent AFTER exit at16:12:07. Evidence: `.tmp/qa1515-combined-case.status`, native FIRST-final/ALL-absence files and `.tmp/qa1611-parent-pico-unit-absence.json`. No native case remains running.

## Debugging record

Problem: combined natural recording cannot yet reach real gameplay.
Observed symptom: native T-pose checklist waits; playing timeout;40/41, exit1.
Root cause: the original QA input was unsuitable for this calibration flow. The approved real moving clip reached playing with the unchanged product and completed the full workout. No general calibration regression was demonstrated.
Evidence: actual failure screenshot/log, ffprobe13.8s, current fixture selection, existing My Music solution.
Failed approaches: none for calibration; backend selector fix was a different defect.
Corrective action: C4 rejected frozen held input; obtain Derrick's real moving clip from Integration and use the existing override.
Verification test: same unmodified app/API, real calibration and full935-second actual save flow.
Related components: e2e-integration fakeCamera, existing My Music input generation, normal camera/CV calibration.
Verification: actual222956 passed61/61, including normal calibration, four original songs and natural End, one complete Front manifest,31,206 decoded silent VP8 frames and native refreshed saved/paused Feedback. FIRST final UNMODIFIED127-thread/12-process proof and rawcase/final/cleanup0 passed; Parent independently proved its own entire Pico service and recorded processes absent after exit at17:52:35.426. See the parent plan for evidence. The old isolated chunk-request cause remains unknown, not waived; no corresponding failure occurred in the successful case. Production integration and installed acceptance remain separate and open.
