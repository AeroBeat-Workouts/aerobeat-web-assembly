# Actual camera knee diagnosis

## Exact observed failure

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

**Current intermittent native MISS:** cause is not established. Cadence/sample-gap, stale evidence, a path/progress jump, incomplete sustained hold, or contact expiry under software rendering remain hypotheses. The two checkpoints prove correct wrist positions and an initial hold, not the entire downstroke. The current runner did not retain enough frames to distinguish these causes.

## Alternative hypotheses

1. Variable sample cadence or freshness during hold/descent is plausible at the observed14–17fps. Need actual frame timestamps/IDs and first sequence-phase transition.
2. Fixture motion follows the last published native song clock; its lag relative to the next coordinator update could cause a path step or late contact. Need pose/evidence time and native timeline together, not a guessed offset.
3. Safety, calibration or source identity could change later. Initial genuine calibration and hold do not prove continuity; retain those public fields.
4. Wrong transport or equipment kind is contradicted by the actual native hit and normal selected content. Timed knees consume measured named wrist evidence, not glove collider geometry.
5. The corrected score assertion cannot explain the latest miss: it fails the native hit assertion first.

## Why previous corrections were insufficient

Transport/import/storage fixes addressed earlier distinct failures and now work in the real component. The X correction closed a genuine motion-inverse defect. It did not establish cadence stability. Score-expectation corrections affect only the runner's final assertion, not native judgement. No product timing/tolerance/scoring fix or further retry is justified from current data.

## Unknowns

No frame-by-frame measured evidence or full sequence trajectory was retained. The first failed state/reason cannot be reconstructed reliably from a single hold checkpoint. Public sequence views expose phase/progress, not private reducer reason. Record public native snapshots and input evidence during the existing reservation, then replay the unchanged public reducer locally to test whether the captured frames explain the transition. Any mismatch between replay and captured native views must be reported, not silently treated as truth.

Physical comfort/reach, untouched-camera behavior, VR, other hand profiles and future/adaptive journeys remain separate pending QA.

## Minimal reproduction

The actual flatBoth case on retained da35 with corrected motion has produced both HIT/+50 and MISS on separate runs. This is intermittent, not a deterministic root-cause reproduction. The original inverse defect remains deterministically reproducible with the actual public configuration. Do not replace the current missing actual frame record with a parallel simulation.

## Proposed verification

Add a bounded, read-only subscription to the existing public GP snapshot stream. During the action's reservation retain native wall/song time, calibration/readiness, the current measured input evidence/source identity and the shared sequence view. Save this even when an assertion fails. Do not change progression, inject evidence into GP, inspect private state or advance a second clock. Use the actual trace with the same public reducer to locate the first divergence and distinguish the leading hypotheses. One newly granted real diagnostic run is the next product check; no current slot or claim may be reused.

## Latest actual attempt — 06:20 slot

Job285 never created a browser context. The actual cgroup and8GiB limit matched, but16 of99 owned thread masks were0–3 instead of assigned4–7. The new guard correctly stopped before any application case. This is a separate staging failure, not a new knee result or evidence of the intermittent knee's cause. Full containment JSON and independent cleanup are retained in `.tmp/knee-scored-play-0620/`. The0620 unit/cgroup, parent689372, browser689390, profilenRfWRp and both listeners were independently absent06:24:00. C4 released claim855a99f3700443eda1071ff0004c8b3c at06:24:36. No retry occurred.

C4 reported the same issue in integration and supplied the Form Lead's proven recipe. The next initial launcher now validates its owned cgroup and8GiB first, explicitly assigns every thread of every current owned PID to4–7 after Chromium startup, re-reads all PIDs/thread masks, and repins stragglers at most once before a final check. Any failure still aborts before a context; this is initial containment setup, not a test retry. Node syntax and diff checks pass. This uses the existing launcher, not a new framework or product behavior. It requires a NEW grant/claim. The browser driver is unchanged at67e928; the next helper is staged asqa-0635, SHA3f1f5cca1a052cbabd36e2de5443201b5fe8739044e8259b160f67c1a42343f5.

## Focused diagnostic review

Worker4f31 completed one read-only review. Normal flat GP.advance synchronously consumes the current body-grid snapshot before publishing. Other operations also publish, so these records are public publications, not automatically distinct reducer advances. Replay must deduplicate/join by native wall time and measured frame identity; no universal consumed-frame identity is being claimed.

The review found extra normal CV getter calls after pose processing. A single latest getter clock therefore cannot identify the consumed measurement. The driver now retains bounded motion-clock entries keyed by generated pose timestamp and looks up the exact consumed evidence measurement timestamp, recording null when absent. It does not call CV from the observer. The review also found that cleanup failure could skip result writing; results are now persisted before closing the context. Neither correction changes product progression or evidence. Native contact-sign→tier→points mapping was verified against2148/2307/2378/2950/3019. No second review chain is needed.

For the next assigned launch, the existing containment helper checks kernel affinity on every thread of every currently owned cgroup process (`taskset -apc`), not unsupported user-unit AllowedCPUs. It still aborts without retry before any context on containment failure.

## Recommended next change

Fixture diagnostics only: retain the public frame record and correct expected native score by actual contact timing. Keep the camera inverse, real public importer/menu guard, hands, phases, confidence, all tolerances and product/SDK code unchanged. Only after the actual failure mechanism is observed should a product correction be proposed.

## Compute disposition

Jobs260,266,275 were collected exit1. Both0540 units/cgroups, exact parents638437/640034, browsers638455/640052, profiles and listeners36926/36927 were independently absent05:52:10. C4 confirmed release of7d2c4967c0154634809b7445d40fbd6c05:53:00. Prior0510 unit was absent05:19:44 and its claim released05:20:26. Both C4 and Center received done. The one bounded same-window rerun exception is spent. No further remote compute, retry or carryover is authorized.

## Debugging record

```text
Problem: native knee hit/miss varies across the same actual controlled-camera case.
Observed symptom: one native HIT/good/+50 followed by a repeat MISS after correct positions/initial hold.
Root cause: current intermittency unknown; earlier camera inverse and score-expectation defects identified separately.
Evidence: retained actual results, inspected score50 screenshot, native hold view, exact unchanged GP policy.
Failed approaches: correcting fixture X enables a hit but does not prove stability; score assertion does not control native result.
Corrective action: bounded public frame diagnostics and exact native tier/points expectation; no speculative product fix.
Verification test: newly granted actual guarded-Start attempt with retained frame record, then local exact-reducer replay.
Related components: existing browser driver, body-grid projection, native knee reducer/coordinator.
Remaining uncertainty: first failing frame, input cadence/path/clock/safety continuity, unrun cases and physical QA.
```
