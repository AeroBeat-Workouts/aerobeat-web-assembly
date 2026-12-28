# Re-measure missing arms before camera play (wl3i1)

**3:23 PM ET — accepted on Latest, #2528 closed in Beads.** Integration replayed both fixes unchanged through a478cd636. DjdE9J5y passed both staged starts. Fresh QA reviewed seven screenshots and two traces and found no actionable issue. Installed Guest portrait Flow passed 2/2: Left restored silently, while two-handed requested both arms only during fresh measurement. Both reached countdown and play without a checklist or page error. Evidence: `wl3-stage-DjdE9J5y` and `wl3-DjdE9J5y` under `.review/webcam27`, row `webcam-mismatch-installed`. Held fake camera pose and silent synthetic chart; not a test with arms down. Integration cleared. Next: wign9.

**1:10 PM ET — corrected queue.** bb75 confirmed wl3i1 goes before Early Spawn, not after it. Notified 81cf. Latest still served CosVPlMQ at the preflight. All seven local traces also passed the stricter check: no cue at all outside fresh mismatched measurement. Installed checks await the new pin. Then wign9, dqwve and the revised 6mp gallery.

**1:01 PM ET — fresh review GO.** Reviewer checked all seven traces, four measurement screenshots, seven countdowns and seven playing states. No actionable changes. At 1:02 PM ET bb75 approved both commits for 81cf after e7ixq, caret and Early Spawn. Sent the integration handoff. A pin-only restack needs staged checks and fresh QA; return any changed diff to bb75. Verify Left→Left and Left→two Flow on Latest. Held pose only; no arms-down or installed claim.

**12:59 PM ET — local build passed, awaiting review.** BbQgBnXm (9a130c7a7) passed all seven portrait Guest starts with a held test pose. Four mismatches showed the required pose and cleared it by countdown. Three matching selections restored silently. No checklist. Inspected `wl3-BbQgBnXm/left-two-measurement.png`, `left-right-measurement.png` and `left-two-countdown.png`. Fresh reviewer 240a022c-6232-418f-8d06-364b133d3c9e verified running to check traces, real screenshots and scope before GO. No installed claim.

**12:20 PM ET — do not install yet.** bb75 confirmed: use the existing webcam instruction only while a new pose is needed before play. Keep the checklist off. Next: verify visible wording, dismissal at countdown and matched starts on the revised build, then fresh review. Installed row `webcam-mismatch-installed` follows GO.

### Missing instruction diagnosis

- Observed / expected: BLYATkMV Guest → Webcam Left → default Flow shows only the camera at 650 ms into measurement, not the two-arm instruction. See `wl3-BLYATkMV/left-two-measurement.png` and JSON.
- Path / cause: `restoreBodyCalibrationForPlay` declines the incomplete profile. Input requests fresh measurement. `transientCue` always returns empty for hosted calibration. The shell also provides no pose instruction here. A missed detector is unlikely: the held pose reaches countdown. A late overlay cannot explain the empty cue throughout the recorded calibration.
- Prior fix: rejecting reuse corrected the span error but a continuously held test pose concealed the missing guidance. Whether an athlete with arms down waits indefinitely was not directly measured.
- Verify first: compare session `calibrating`, fresh flag and empty cue in the trace against the camera capture. Then reuse the webcam wording for the workout hand during fresh hosted camera calibration only. Verify readable portrait rendering, no residual instruction at countdown, no checklist or matching-hand repeat.

Dec 28, 11:43 AM ET. Owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275, tracker keys webcam-mismatch and left-start. bb75 approved this P1 after Guest Latest CosVPlMQ measured Left, started default two-handed Flow and stalled on Up next. The saved workout was also two-handed, so the old check sent a one-arm profile to input. Native input rejected the missing span.

Keep Preview choices independent. Reuse a half T-pose only for that arm. Otherwise follow the existing fresh measurement path. README updated. Four failing cases reproduced the native error before the change; all 94 facade tests passed afterward. Next: run actual built Guest starts with both mismatches and matched controls, inspect countdown and calibration prompts, independent review, bb75 GO, 81cf Latest, repeat installed checks. No release promotion.
