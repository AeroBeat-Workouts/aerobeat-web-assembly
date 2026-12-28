# Re-measure missing arms before camera play (wl3i1)

**12:20 PM ET — do not install yet.** bb75 confirmed: use the existing webcam instruction only while a new pose is needed before play. Keep the checklist off. Next: verify visible wording, dismissal at countdown and matched starts on the revised build, then fresh review. Installed row `webcam-mismatch-installed` follows GO.

### Missing instruction diagnosis

- Observed / expected: BLYATkMV Guest → Webcam Left → default Flow shows only the camera at 650 ms into measurement, not the two-arm instruction. See `wl3-BLYATkMV/left-two-measurement.png` and JSON.
- Path / cause: `restoreBodyCalibrationForPlay` declines the incomplete profile. Input requests fresh measurement. `transientCue` always returns empty for hosted calibration. The shell also provides no pose instruction here. A missed detector is unlikely: the held pose reaches countdown. A late overlay cannot explain the empty cue throughout the recorded calibration.
- Prior fix: rejecting reuse corrected the span error but a continuously held test pose concealed the missing guidance. Whether an athlete with arms down waits indefinitely was not directly measured.
- Verify first: compare session `calibrating`, fresh flag and empty cue in the trace against the camera capture. Then reuse the webcam wording for the workout hand during fresh hosted camera calibration only. Verify readable portrait rendering, no residual instruction at countdown, no checklist or matching-hand repeat.

Dec 28, 11:43 AM ET. Owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275, tracker keys webcam-mismatch and left-start. bb75 approved this P1 after Guest Latest CosVPlMQ measured Left, started default two-handed Flow and stalled on Up next. The saved workout was also two-handed, so the old check sent a one-arm profile to input. Native input rejected the missing span.

Keep Preview choices independent. Reuse a half T-pose only for that arm. Otherwise follow the existing fresh measurement path. README updated. Four failing cases reproduced the native error before the change; all 94 facade tests passed afterward. Next: run actual built Guest starts with both mismatches and matched controls, inspect countdown and calibration prompts, independent review, bb75 GO, 81cf Latest, repeat installed checks. No release promotion.
