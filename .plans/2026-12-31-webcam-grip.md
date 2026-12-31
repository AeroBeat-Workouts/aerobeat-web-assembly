# Keep Webcam Flow playing with the saber grip slide

**Current decision, 7:35 AM ET:** bb75 accepted the 25-frame comparison for Latest and cancelled the extra browser run. No further start. Both source suites passed (13/13). Await 81cf’s staged knee ring run on ec73425d2 and review the evidence before closure. No installed Latest claim.

P1 aerobeat-web-assembly-me91c. Owner: pico/session-4e2252c4-e0db-4ca7-acbe-f683be732275. Approved by bb75. Check default Song on Latest f6494100a, isolate the failure, preserve both equipment placement and hit rules, then verify the affected staged build through 81cf. No direct installation.

## Diagnosis — Dec 31, 7:32 AM ET

**Exact Observed Failure:** On knee branch 3830f3651, simulated Webcam hands in Knees only left gameplay at zero with audio at 10.455 s. The coordinator rejected the equipment pose because its anchor did not match the measured wrist.

**Expected Behavior:** The clock advances and the visible saber stays aligned to the fist. Unrelated anchors must still be rejected.

**Execution Path:** `src/gameplay-equipment-records.js` offsets each hilt along the blade. `src/index.js` passes those poses to advance. Gameplay 1171b283 `src/session-coordinator.js` checks the measured wrist after subtracting the configured offset. Latest `src/service-graph.js` supplies the offset. On 3830f3651, `src/knee-tuning/main.js:67` replaces that coordinator to shorten the countdown and omits the offset.

**Most Likely Root Cause:** The replacement uses the zero default instead of −0.0504 saber-local units. The same poses pass with the option restored.

**Alternative Hypotheses (ranked):** 1. A separate stale wrist could affect individual Song frames, but cannot explain the controlled difference. 2. A wrong projection formula is unlikely: the identical projected poses pass with the correct option.

**Why Previous Fixes Failed:** No prior product fix. Disabling the slide was a diagnostic control only; it changes the required placement.

**Unknowns:** Default Song throw counts and corrected knee browser result.

**Minimal Reproduction:** Use the first 55 lines of `test/recorded-test-source.test.js` through the real play loop, count only the matching anchor exceptions around `play.advance(frame)` and inspect session.timelinePositionMs. Run with and without the line 33 flowSaberGripSlide option. With the option omitted: 25/25 rejected, clock 0. Supplied: 0/25 rejected, clock 2100 ms. Gameplay, contracts, input and hash came from the Latest pins. Other shared dependencies used local snapshots.

**Proposed Verification:** Check retained Latest with a silent Webcam song and capture tap. Check the corrected knee build through contact. Report actual evidence levels separately.

**Recommended Fix:** Have knee owner 5824 pass `flowSaberGripSlide: webcamFlowSaberGripSlide` to the replacement coordinator. Do not change collision math, tolerance, projection, or Latest's existing option.

## Debugging Record

Problem: knee play freezes.

Observed symptom: advancing audio and a stationary song clock.

Root cause: omitted grip offset on the knee-specific coordinator.

Evidence: identical-frame comparison above and 81cf's zero-slide control.

Failed approaches: no production edits attempted.

Corrective action: sent the option and import source to the knee owner.

Verification test: existing recorded-test-source and webcam-held-saber-pose suites pass on the base.

Related files/components: knee tuner, service graph and gameplay coordinator above.

Remaining uncertainty: browser checks pending. The first start ended before navigation because the private kit lacked frame-probe.js. Released the lock with no browser left. The next run must wait for a new publisher slot. The private driver now includes the probe and checks it and all five cover images before launch.

**7:34 AM ET:** Inspected knee owner 5824’s ec73425d2. It adds exactly the import and coordinator option above, without changing scoring. Owner reports the build succeeds and will stage with 81cf. No Latest product patch needed for this specific omission. The glove tuner is Boxing only.
