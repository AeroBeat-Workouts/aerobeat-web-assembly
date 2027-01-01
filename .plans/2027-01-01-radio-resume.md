# Radio Resume after a long pause

P1 aerobeat-web-assembly-uk9cq · session-4e2252c4-e0db-4ca7-acbe-f683be732275 · Jan 1, 4:19 PM ET. Assigned by bb75. Isolated from staged Game 1c969086f. No install or Live authority.

**Decision:** Identify the first unfinished step before changing startup. Next check: compare a707’s observations with a silent synthetic slot rollover. Do not extend the timeout or relabel the wait.

1. Reproduce and diagnose in src/index.js and the Radio integration. Record the first divergent state and a failing test in the nearest existing suite.
2. Fix only the confirmed cause. Preserve station timing, initial and changed-hand calibration, XR, and the measured Webcam clock without inventing hits (mzwvk).
3. Run affected suites, then exercise Resume and normal progression in the staged Game with silent fixtures. Get independent review. Check README guidance and record results here and in the Bead. Hand off to bb75 for an install decision.

## Diagnosis in progress

Reported: pause Radio for 5–10 minutes, then Resume. “Starting your workout” stalls near 88% and Retry repeats. Expected: rejoin the current song and keep playing. No local reproduction yet.

Resume seeks the old slot, then completion can select the current station song. The host emits session-start **before** calling startSession (src/index.js:4388), again after requesting a start (1313), and during the readiness subscription (4600). The displayed percentage alone cannot distinguish these waits. The 120-second budget runs during session-start.

First distinguish an unresolved prior audio operation (1143) or camera restart from a new live audio play (1355). If preparation has ended, inspect session state, safety.ready, pending knee bindings and station timing (4204). The clock uses measured Webcam input (4159); a missing live pose alone should not stop it. No attempted fix or confirmed root cause. See .plans/2026-12-31-webcam-start.md for the original behavior.
