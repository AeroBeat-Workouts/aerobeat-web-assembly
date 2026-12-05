# Full-circle observer must measure heading, not one Euler component

Scope: vzbl.19 test-only, same frozen ac4/SDK972 product and unchanged R2/final394.

- Problem/symptom: actual second case1010/20261205T154123Z-3562550 passed import, native dense contacts, normal VR Start and the first three live cues. At clock4 SDK heading120°, the driver's Euler-y observer reports−60° and fails after the cut. No page/SDK error; this is not yet product or24-cue acceptance.
- Expected: observe the actual lane's full-circle orientation at every bearing, retaining the existing0.01° wrapped heading assertion.
- Path/cause: three observations use PlayCanvas getLocalEulerAngles().y. Euler decomposition is not a unique heading beyond90°. Actual selected PlayCanvas package reproduced all12 bearings: a pure−120° rotation gives Euler-y−60°, while its quaternion gives−120°. Old ±60° route never exposed this limitation.
- Alternatives: changing SDK/renderer/package or relaxing the tolerance would change the wrong layer. Measure the existing local forward basis instead: atan2(localMatrix[8],localMatrix[10]). It describes the actual root transform, not expected/gameplay heading.
- Previous attempts: first case's content-envelope mistake was separately fixed977d3690; actual second case now contains both real dense contacts and decoded audio duration. This distinct observer fault is not a failed product patch.
- Unknowns: remaining20live cues, natural uninterrupted timeline and final transport/cleanup assertions remain unpassed.
- Minimal fix: change all3lane-yaw reads to the local transform's forward-basis angle. No expected values, gates, assertion tolerance, runtime, IWER input or body state changes.
- Verification: actual PlayCanvas math check across12bearings, syntax/diff, commit/push test-only fix; rerun same actual product/packet through unchanged normal VR/transport path.
- Cleanup: case1010 exited/collected, launcher completed owned cleanup; no owned live background job now. Standing SparkD claim retained.
