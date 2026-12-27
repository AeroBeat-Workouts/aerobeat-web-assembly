# Im Here — webcam Boxing playtest
In progress. Owner pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Coordinator bb75 requested isolated repairs; 81cf publishes after GO. Next: confirm reported ButtjGd2 against current Latest and trace visible failures. Goal cap if activated: Maximum safe integer.

1. sfwt0 explain fist circles immediately; no removal.
2. thfqw prevent legacy calibration after preshell success only. l0n3x restore visible judgments, no score or tracking change. mcouv change webcam Lane Change hover only to “Available only in VR and AR”. Diagnose first, protect current VR and layouts.
3. Run focused checks, actual Guest synthetic webcam Boxing and IWER comparisons on assigned Chip slot. Review current affected captures independently before handoff. Tracker here: cam-calibration, cam-feedback, cam-hover, cam-vr, cam-installed. No new gates.
4. Update documentation and Beads, push scoped branches for GO and verify installed surfaces. References: Assembly verification standard and release process; Dec 27 playtest. No account, deployment or headset use.

## Diagnosis before edits
- sfwt0: pinned renderer gameplay-scene-model.js 311–334 draws boxing-contact rings for unjudged guard or same-hand punch depth only, not lateral aim or score. Explained; Coordinator confirmed keep them.
- thfqw research fd7aa443-072b-4d55-876b-0b605cb53df2 (verified running, returned). Problem: after setup, pressing Play shows the old T-pose checklist. Expect no repeat after a compatible calibration; preserve manual recalibration. Evidence: src/index.js restores geometry at 1246, but only automatic transitions arm webcamSongChange, so the camera, checklist and cue can show while waiting for fresh tracking. Previous fix targeted later songs, not first start. Alternative: profile mismatch requires real measurement. Verify restore and checklist during startup, changed camera, timeout and loss. Reuse existing hold only on successful hosted restoration; never manufacture readiness. Runtime cause still to confirm.
- mcouv: preview.js builds the current lane option tip even when webcam cannot cycle lanes. Check blocked webcam vs VR with identical choices; replace only webcam hover, not control availability or drawing. No earlier fix known. Verify actual mode source before edit.
- l0n3x research 7bd1de7f-b63b-4e9b-a876-150f20523695 (verified running): trace missing judgment display.
- Latest moved to CkWnUKbb; Coordinator requests that base. Await slot 2 handoff via 81cf after Guest and VR scoring; load under 14, serial.
