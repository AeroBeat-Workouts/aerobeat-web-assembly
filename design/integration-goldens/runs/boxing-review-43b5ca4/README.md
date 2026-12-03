# Public boxing review entry — 7/7 PASS

Actual installed run, Dec3 2026 00:42–00:44 ET: review index43b5ca4 → VR-owned boxing-height-test artifact541ed65, runtime index-DSHMmGq2.js / height source2b489c3. One fresh remote Chromium context on spark-c, CPU0–3, SwiftShader, IWER Quest3. No credentials, response mocking, injected game state, fake calibration or camera.

`run.log` and `result.json` record seven passing assertions: visible first card; exact same-origin destination; built runtime and visible source/hash; genuine download/conversion of304ea/Standard Expert; exact pinned VR Boxing Play with adaptive off; existing controller T-pose reaches real playing; zero page errors. Read actual entry and playing screenshots. This is browser/IWER flow evidence, not physical Quest comfort or ShadowBoxr parity. No golden or threshold was changed. No agreed golden exists for this one new review card.

`runner.mjs` is the exact executed source copied from `.tmp/e2e-boxing-review-entry.mjs`. To reproduce, copy it back to `.tmp/` in the owning repository (its existing-helper import is relative to that location), supply a fresh owned `PW_WS_ENDPOINT`, and run from the repository root within a granted Spark CPU window. It uses existing IWER and boxing kinematics, not a new app harness. Do not reuse the expired endpoint. Future changed runtime/fixture requires its own tuple; the exact runtime assertion is intentional.

## Preserved observer failure

Sibling folder `boxing-review-43b5ca4-attempt1-observer` retains the first real run: visible card and correct destination passed, then Playwright's broad `header` selector matched both the page header and a shadow-DOM debug header. No product error was observed. The rerun scopes the same checks to `body > header` and reuses the VR owner's completed-status wait rather than an initial calibrating snapshot. No product code, expected fixture or runtime assertion changed.

## Lock diagnosis

- **Observed/expected:** subsequent20s and120s Pico flock waits returned1 before Node started (empty logs); the Spark browser itself was independently owned and ready.
- **Execution path/root cause:** Pico Node invocation → Pico-local browser mutex → unrelated live holder, not Spark Chromium. Host read-only lock metadata showed inode20221433/PID994052; sandbox PID isolation explained empty fuser/lslocks results, not a stale lock.
- **Alternatives/failed approaches:** a second bounded wait did not resolve contention. Browser failure or another UI regression was not supported because the runner never started. Holder ownership remains unknown; no process/file was killed or removed to unlock it.
- **Verification/recommended fix:** Coordinator clarified00:42 that independent remote Spark RPC checks do not take Pico's local-browser mutex. Run the existing remote invocation without that unrelated mutex, preserving the actual flow assertions. This passed7/7; no local-browser gate was weakened.
- **Record:** Problem=wrong resource mutex; symptom=pre-execution wait timeout; cause=local/remote scope confusion; evidence=empty logs plus live lock and successful remote run; action=Coordinator-approved correct remote invocation; uncertainty=unrelated holder identity, not needed for this task.

## Cleanup and later work

Returned the Center allocation early00:45, before00:50 deadline: verified own launcher PID2539902 terminated cleanly (job521 exit0), own tunnel522 stopped, remote and local19467 listeners absent. No foreign work touched. Original retained runtime unchanged; inactive task-specific launcher/PID retained for source reuse only. VR owns its next00:50–01:00 window and incoming zero-offset/bounce wrapper/runtime changes; these seven passes are NOT silently relabeled as those later builds. No root game, frozen0.1.2 or held new-menu port changed.
