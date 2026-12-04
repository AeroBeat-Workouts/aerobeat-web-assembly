# Genuine Boxing XR review recording

Recorded December 4, 2026 using the actual production build `.tmp/ghosts-dist-4abecada` (runtime4abecada, renderer eaf4d05), served only on loopback. This is IWER Meta Quest2 controller input, not a physical athlete or physical Quest measurement.

## Ready fixture

- `xr-completed-numeric.abxc.gz`: actual completed capture exported through `ghostCompletedRun.exportBlob()` before restart/seek/Clear.
- `fixture.json`: exact current ghost key, score, metadata and compatibility identity, extracted from actual retained best. Consume its complete `key`; do not replace or shorten settings/hash fields.
- `capture-validation.json`: actual byte decode and controller movement ranges.
- Bad Hatter, BeatSaver1dcf4 / ebcf0c8780551bfe0feb96fbc255accad548798b, Easy.
- Package `ab-songpkg-bad-hatter-ebcf0c878055-easy`; chart/variant `ab-chart-bad-hatter-boxing-collider-vr-easy`; ruleset `boxing_collider_vr_v1`; source `xr`; mode `boxing`.
- Score141600;193 judgements;2919 controller XR frames; song0–176028.229ms; complete:true, finalState:completed.
- 169149 compressed bytes; SHA256 `2fae1ead9adf3d973b2bdde06d07c6277a49c3e65dbcd55a0a9f79f5acdc75b2`.
- Each hand has approximately0.60m depth travel in the recorded numeric frames. Both controllers are present in all2919 frames.

The QA driver follows the existing4m/s minimum-jerk Boxing trajectories in `scripts/vr-boxing-kinematics.js`, with actual T-pose calibration and the existing frame-interval compensation from `e2e-vr-visual-test.mjs`. Scores come only from the real input/equipment/judge. No score injection, synthetic completion, capture relabeling, song seek or clock acceleration occurred during recording. The runner's later practice seek is after export and must not be confused with recording.

## Actual QA results

The initial `xr-result.json` truthfully says FAIL. Natural completion, positive score, IndexedDB retention, actual export, restart compatibility, Boxing ghost rendering, recorder-cleanup durability, pause/frozen pose, resume and Ghost Off all passed. A later Start before the practice-seek check timed out because the existing runner attempted an HTML menu click while its IWER immersive canvas still owned input. Reload/Clear were not reached in that initial run.

Diagnosis: `start()` calls `menu(true)` before leaving a previous XR session; after Ghost Off the previous session remains immersive. Playwright observed the IWER canvas intercepting the pointer. This is not failed recording, missing controls or a score defect. Earlier starts worked because callers had already exited XR. No earlier fix was attempted. The smallest driver-only correction exits through the existing real `g.exitVr()` lifecycle before HTML menu interaction. It does not force clicks or alter product input. Verification is the same entire runner, including the previously unreached seek/reload/Clear checks, in `lifecycle-recheck/`; original fixture/evidence are preserved unchanged. The recheck completed with `ORACLE ghost-play-xr PASS` (exit0): natural scoring/export, restart, actual PB rendering, pause/resume, Off, real practice seek/ineligibility, graph/audio/score/camera/scene ownership, unchanged saved bytes, page reload, actual Clear and zero unapproved errors all passed. Its complete actual runner result and screenshots are in `lifecycle-recheck/`. The original root fixture remains the ready asset specified above; the recheck capture is separate.

Focused existing source regressions: `node --test test/ghost-playback.test.js test/ghost-session.test.js test/ghost-best-store.test.js`:22passed,1existing browser-gated skip,0failed. Driver `node --check` and `git diff --check` pass. Flow swing timing, mapping and orientation remain unchanged; no new whole-song Flow run is claimed.

## Reproduce

From the owning repository, serve `.tmp/ghosts-dist-4abecada` with an isolated loopback HTTP server on a free port. Never replace another owner's process. Then:

```sh
flock -n /home/derrick/.dsh/projects/aerobeat/.browser.lock env AEROBEAT_QA_REPO=/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly node scripts/e2e-ghost-play.mjs --url=http://localhost:5173/ --source=xr --mode=boxing --out=<new-evidence-directory> --timeout=600000
```

Next integration step: load these exact bytes through the existing XR ghost source/store boundary using `fixture.json`'s exact key/score/metadata; exercise the fresh-profile private review bootstrap. This recording does not by itself prove that later private review build or published URL.
