# Actual camera knee diagnosis

## Current disposition — December 4, 08:26 ET

The diagnosed equal-song-clock defect is fixed in accepted gameplay18ebb. The normal application was rebuilt at assembly8d45 and all six genuine camera cases passed: Both/Left/Right in Normal and Seated, each one native hit with exact timing tier/points. All six scored screenshots were inspected. See [the actual fixed-build run](2026-12-04-knee-clock-fixed-camera-pass.md). VR and physical acceptance remain separate. The failure records below are historical and remain unchanged; they do not describe the current fixed camera result.

## Historical observed failure

The unchanged normal da35 build actually imports the binary through the authoring service, refreshes the real library, persists selection, passes `downloadedPlayable()`, starts through the menu, calibrates and renders/judges the typed action. The first controlled-CV Both attempt missed. Correcting its camera inverse then produced one native non-shadow HIT, good tier, +50, timing offset+0.333ms. A bounded repeat with identical runtime and motion missed again, despite passing the processed-wrist position check and reporting the shared hold phase at2293ms. Other profiles/cases remain unrun.

Actual artifacts, including inspected screenshots:
- `.tmp/knee-scored-play-0510/first`: original inverse defect, nativeMISS/score0.
- `.tmp/knee-scored-play-0540/first`: nativeHIT/good/+50, but old runner incorrectly required>=100. The inspected failed-assertion screenshot truthfully shows combo1/score50.
- `.tmp/knee-scored-play-0540-r2/first`: repeat nativeMISS/score0; positions and hold checkpoint passed. Failure precedes the score assertion.

These are actual local-built controlled-input observations, not untouched-camera, stable matrix or physical-device acceptance. Browser noise was empty. All attempts passed actual cgroup, kernel CPU4–7 and8GiB checks before any context.

## Expected behavior

The fixture's named measured wrists must round-trip through the genuine input service onto the bound trails, hold, descend and score once through the unchanged native route. Both hands remain required. Timing, freshness, confidence and tracking-loss gates must not be weakened to obtain a pass. A valid native score may be great100 or good50 for this isolated first-hit Boxing fixture, according to contact timing.

## Execution path

The browser driver's controlled CV-output seam supplies raw named landmarks. The real body-grid service applies `cameraPreviewToAthlete` once, BEFORE normalizing against its genuine calibration bounds. Public measured evidence reaches the normal GP coordinator. The native reducer converts anchor coordinates using x=4*anchor.x−.5 and y=2.5−3*anchor.y, checks the measured hold and path, and publishes its shared view.

GP9531 `evaluateKneeHandSequences`2138–2148 advances that reducer using wall time, authoritative song time, current measured evidence and readiness. A contact at/before center is passed to ordinary scoring as front; a later contact as back. `resolveScoringTier`2307–2316 assigns great/good respectively, and2378/3019 award100/50 times the normal combo multiplier. After contact+tolerance without success,2154–2157 commits a native miss with generic `wrong_collider` diagnostics. That diagnostic alone does not identify the reducer failure.

## Established causes and remaining hypothesis

**Confirmed and corrected fixture inverse defect:** driver rawX omitted the single camera/athlete flip. For actual bounds.05–.95, intended startX1.38/1.62 became measured1.62/1.38. Error.24WU exceeded unchanged acquisitionRadius.22, preventing the hold. The general correct inverse is `1-(bounds.left+((worldX+.5)/4)*(bounds.right-bounds.left))`. Flipping only the normalized fraction would be wrong for asymmetric bounds. Y and anatomical names stay unchanged. Parent counterfactual using the actual configuration/public reducer reproduced early_departure→hold_incomplete with the old inverse and contact3317 with the corrected inverse. Symmetric/asymmetric round-trips pass. Worker4f31 independently confirmed the actual source chain. The subsequent real native hit confirms this correction works at the actual boundary.

**Confirmed fixture score expectation defect:**>=100 wrongly rejected the valid actual late good/+50 hit. The temporary exact good/+50 expectation in5f45 is also too narrow for valid early great/+100 contact. My earlier explanation that the knee route supplied null depth was incorrect; complete inspection of GP2148 shows explicit front/back classification. This record supersedes that explanation. Correct the test to require the exact native contact-sign→tier→points mapping, not change product scoring.

**0635 native MISS — established mechanism:** the unchanged9531 reducer reproduces every phase/progress view in96 replay candidates from98 public publications (two had no active view), with zero mismatches. First failure is at song3242.666667ms: a new measured frame arrives7.1ms later with age0, but the song clock has not moved. The reducer's `songMs <= lastSongTimeMs` check labels equality `clock_rollback` and permanently fails the descent. Hold completed; safety, calibration and source stayed valid. This failure is not a missing contact sample or established software frame-rate limit. Earlier untraced failures remain unclassified. C4 explicitly identified this as a product bug and approved C19's bounded GP patch/tests, including replay of this exact trace, followed by71 integration and an actual rerun. Equal song time must award no additional hold/path/contact credit; genuine backwards time and every freshness/identity/geometry gate remain enforced.

## Alternative hypotheses

The0635 trace rules out loss, source/calibration changes, stale evidence and excessive sample gaps at its first failed frame. Its native phase/progress trajectory is reproduced exactly by the unchanged reducer; the reason is a stationary song timestamp, not a late contact sample. The actual failed screenshot shows25fps, but that number is not the diagnosed cause. Earlier untraced failures cannot be attributed retrospectively. The real camera inverse and score-expectation defects were separate, already corrected fixture issues.

## Why previous corrections were insufficient

Transport/import/storage and camera-X corrections resolved genuine earlier defects. Score-expectation changes only affect the final assertion. None changes the SDK's mistaken equality-as-rollback condition. The new frame trace finally supplied the actual measured clocks needed to identify it without changing product gates.

## Remaining unknowns

The fixed SDK has not yet been rebuilt and exercised through the real app. Earlier untraced failures, physical comfort/reach, untouched-camera behavior, VR, other hand profiles and future/adaptive journeys remain separate pending QA. The private native reason is not claimed as exposed: the exported reducer's reason is supported by96/96 matching actual public phase/progress observations.

## Minimal reproduction

The immutable0635 trace contains the original new measured frame at wall14456.7ms, song3242.666667ms, following wall14449.6ms at the same song position. The unchanged9531 reducer fails there. The approved regression replays the exact98 public observations, without retiming or changing input, and the corrected reducer preserves descent/progress at that sample then contacts once near3360ms after the clock resumes. This source replay is not a new browser or physical-device pass.

## Verification and approved correction

C4 approved a bounded SDK change. C19's private commitdfe2c3dc01a9168e142e58b8fa63723233de6426 changes five reducer diff lines: strict backward time still fails; equal song time still validates every evidence, identity, freshness/gap and geometry/early-terminal constraint, but grants no extra hold/path/terminal credit. The exact trace and focused plateau negatives are in the existing validator. Final normal `npm test` passes all four source checks,49/49 knee coordinator/sequence tests, the complete ordinary unit chain and public integration. Worker4f31 completed one focused test task; no further review chain.

71 now owns combined SDK integration. C19 then updates the pin/fingerprint, builds the normal app and obtains a NEW grant/live claim for the same affected actual journey. No tolerance, timing, confidence, scoring or physical-acceptance requirement was weakened.

## Latest actual attempt — 06:35 slot

The proven postlaunch all-owned-thread pin recipe passed in one pass; actual cgroup/8GiB and every current thread's4–7 mask were verified before context. FirstBoth again produced a native MISS, committed3445.333ms. All98 public observations, results, prepare/failed screenshots and local unchanged-source replay are retained in `.tmp/knee-scored-play-0635/`. The failed screenshot was inspected: combo0/score0/25fps, SHA770949b33fc10eb43ffb1d2d13ca59bc0017e0c23d33cd23a31efaf3673cdf44.

Job287 is collected exit1. Exact0635unit/cgroup, parent690664, browser690682, profileRshBSs and both listeners were independently absent06:37:37. C4 released912f14189cd4451b87e6ee6c6cd7b6d0 at06:38:42. No other case, retry, extension or carryover. No compute remains.

## Historical containment-only attempt — 06:20 slot

Job285 never created a browser context. The actual cgroup and8GiB limit matched, but16 of99 owned thread masks were0–3 instead of assigned4–7. The new guard correctly stopped before any application case. This is a separate staging failure, not a new knee result or evidence of the intermittent knee's cause. Full containment JSON and independent cleanup are retained in `.tmp/knee-scored-play-0620/`. The0620 unit/cgroup, parent689372, browser689390, profilenRfWRp and both listeners were independently absent06:24:00. C4 released claim855a99f3700443eda1071ff0004c8b3c at06:24:36. No retry occurred.

C4 reported the same issue in integration and supplied the Form Lead's proven recipe. The next initial launcher now validates its owned cgroup and8GiB first, explicitly assigns every thread of every current owned PID to4–7 after Chromium startup, re-reads all PIDs/thread masks, and repins stragglers at most once before a final check. Any failure still aborts before a context; this is initial containment setup, not a test retry. Node syntax and diff checks pass. This uses the existing launcher, not a new framework or product behavior. It requires a NEW grant/claim. The browser driver is unchanged at67e928; the next helper is staged asqa-0635, SHA3f1f5cca1a052cbabd36e2de5443201b5fe8739044e8259b160f67c1a42343f5.

## Focused diagnostic review

Worker4f31 completed one read-only review. Normal flat GP.advance synchronously consumes the current body-grid snapshot before publishing. Other operations also publish, so these records are public publications, not automatically distinct reducer advances. Replay must deduplicate/join by native wall time and measured frame identity; no universal consumed-frame identity is being claimed.

The review found extra normal CV getter calls after pose processing. A single latest getter clock therefore cannot identify the consumed measurement. The driver now retains bounded motion-clock entries keyed by generated pose timestamp and looks up the exact consumed evidence measurement timestamp, recording null when absent. It does not call CV from the observer. The review also found that cleanup failure could skip result writing; results are now persisted before closing the context. Neither correction changes product progression or evidence. Native contact-sign→tier→points mapping was verified against2148/2307/2378/2950/3019. No second review chain is needed.

For the next assigned launch, the existing containment helper checks kernel affinity on every thread of every currently owned cgroup process (`taskset -apc`), not unsupported user-unit AllowedCPUs. It still aborts without retry before any context on containment failure.

## Recommended next change

Consume71's accepted combined SDK pin containing C19's approved clock correction, then rebuild and run the real guarded importer/menu/calibration/native-scoring boundary. Keep the camera inverse, contact-sign score expectation, hands/phases, confidence and all tolerances unchanged. The owning source record is SDK Beadyvn and its plan; the actual app follow-up is assembly17ymz.

## Compute disposition

Jobs260,266,275 were collected exit1. Both0540 units/cgroups, exact parents638437/640034, browsers638455/640052, profiles and listeners36926/36927 were independently absent05:52:10. C4 confirmed release of7d2c4967c0154634809b7445d40fbd6c05:53:00. Prior0510 unit was absent05:19:44 and its claim released05:20:26. Both C4 and Center received done. The one bounded same-window rerun exception is spent. No further remote compute, retry or carryover is authorized.

## Debugging record

```text
Problem: native knee hit/miss varies across the same actual controlled-camera case.
Observed symptom: one native HIT/good/+50 followed by a repeat MISS after correct positions/initial hold.
Root cause:0635 new measured frame at equal song time is incorrectly classified as clock rollback; earlier untraced failures remain unclassified.
Evidence:98 actual public observations; unchanged9531 reducer matches96/96 native views; first failure newmeasurement+7.1ms/age0/songdelta0 at3242.666667ms. Inspected failed HUD0score/25fps.
Failed approaches: camera inverse and score assertion fixes addressed distinct earlier defects, not the SDK equality guard.
Corrective action: C4-approved five-line SDK correctiondfe2c3d; equal time earns no extra hold/path/contact credit while every genuine safety/identity/freshness/geometry/backwards-clock gate remains enforced.
Verification test: normal SDK npmtestPASS,49/49 knee tests including exact actual trace and plateau negatives;71 integration then actual affected app rebuild/rerun pending.
Related components: existing browser driver, body-grid projection, native knee reducer/coordinator.
Remaining uncertainty: fixed actual build, other profiles/VR/future paths and physical comfort/timing. Source replay is not built/device acceptance.
```
