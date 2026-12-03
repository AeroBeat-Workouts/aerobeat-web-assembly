# Candidate references from genuine accepted 0.1.2, corrected capture timing

Coordinator 43415 authorized this paired capture on Dec 3, 2026 at 11:26 ET. These are candidate reference images, not newly Derrick-approved goldens. Original own-start references remain unaltered diagnostics.

Source: actual public release 0.1.2, assembly 78466004, main BPSfkvfe. Daily maps 155 → 849a. Quest 2 IWER, CPU ×4, software rendering, 1280×720. The first valid completed PLAYING native render with matching content and advancing production AudioClock at or after each song's own +1 s is the capture trigger. The existing PRESTART identity seam naturally waits for scene-accumulator targets 100 and 400 s. These are not screenshot-time targets. No clock reset, freeze, image edit, mask or post-target search was used.

Actual capture: `.tmp/accepted012-phase-reference-1150`, started 11:55:31 ET and finished 12:02:54 ET. Both barriers reached (100.0320 and 400.0419). Qualified frame scene phases were 105.7014 and 404.3101; qualified own-audio positions were 1.077333 and 1.045333 s. The first song includes the normal T-pose calibration after its barrier. Actual screenshot-before/after scene phases remain in the original clock sidecars (105.7014–106.4420; 404.3101–405.0179). The exact pixel phase inside each live asynchronous screenshot is unknown; these are not frozen or exact-instant images.

Original screenshot bytes:
- song1 SHA256 617600402a66e32d0d58bb5fefe2f7dfe68fe22c874df8cc7e707ec88c43036d
- song2 SHA256 5848fd72de90ebaf08cab6f25f633beefeff1a958d700f756329456609875e96

Parent inspected both images and the later control/candidate pairs. Independent cleanup at 12:06:13 ET found all four known owner/shell/browser/driver PIDs and process groups, plus ports 5173/37109, absent. The separate genuine0.1.2 control12:06:49–12:14 passed1.87%/1.72% with the unchanged unmasked5% matcher. Its legacy timing failure remains; overall9/10 is not an overall pass. The actual02219025 candidate's separate visual run passed2.06%/1.69%,10/10. Its natural run passed latency and boundary but failed the whole-run250ms limit with one292.1ms interval. Full results and unchanged images/logs are in `../../runs/kpb9-private-reuse-phase-20261203/`; neither visual result grants overall kpb9 clearance.

The reference-generation run intentionally compared these captures against the historical references: 9.06%/8.38% FAIL. Its old-product performance also fails 250 ms and is not new-product timing acceptance. New candidate performance is a separate natural run with no visual barriers, and unchanged 5.5 s/250 ms limits. The visual matcher remains 1/8 box average, channel difference above 25, no masks, at most 5% differing pixels.
