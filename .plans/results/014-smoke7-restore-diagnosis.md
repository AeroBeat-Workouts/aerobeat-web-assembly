# Smoke7: first-run works; asynchronous saved-profile restore stalls

## Exact observed failure

The one fresh native7 run on December6,04:11:50–04:15:27 ET ended FAIL. Genuine first-run measured calibration, both trusted native clicks and the approved same-returned-sample Home/current check passed. The original90-second reload wait failed: `restored current native tracking without another T-pose`. Search and Preview were not reached.

After reload the common Webcam setup says it is checking position using saved calibration. It displays `step back into frame` with Continue disabled. Native observations remain `invalidated` / `calibration_required`, with `freshCalibrationRequired:true`, no current calibration ID and no measured profile. The reason is deliberately reduced to `[other]`; the recorded run does not expose its exact internal clock comparison. Camera frames remain640×360, fresh under750ms, with required anchors visible; later samples even have a qualified T-pose. No new input choice or newly measured calibration is reported. Page errors: zero.

Evidence: `.tmp/m14s7/product/014-smoke7-result.json`, failure canvas and viewport. First genuine measured/current observation is26,315.9ms on the first page. The later retained Home observation at30,654.3ms catches transient loss; it is not the earlier same-sample assertion object and does not undo that PASS. No golden or physical verdict is inferred.

## Expected behavior

A genuine saved profile supplies proportions, not tracking or readiness. On reload it must restore once onto an accepted, genuinely current relaxed body measurement. No second T-pose, timestamp restamping, clock rewind or relaxed freshness limit is permitted. Explicit Recalibrate must retain the genuine native hold.

## Execution path

1. The app reads a validated, source-compatible saved profile when setup is not explicit Recalibrate.
2. `requestBodyCalibration(profile)` acquires the camera, awaits video metadata/play, selects the active hand and resets the native input.
3. The adapter queues public `restoreBodyMetrics(profile)` once, starts actual computer vision and feeds genuine measurements. Idle ticks also call `advanceTime(now)`.
4. Production capture timestamps each frame before asynchronous inference. Its accepted measurement therefore commonly arrives after a later native clock tick.
5. Public input's body-grid service advances its monotonic clock in `advanceTime` at1187–1191. `processPoseSample` at608 uses the maximum of that clock and the actual measurement timestamp.
6. Pending restore at663–667 requires those timestamps to be exactly equal. A fresh delayed measurement cannot satisfy it. Pending restore remains set, so the ordinary calibration branch at693–694 is also skipped.

These source paths and line numbers refer to public input `45f53c2`, installed when7 was diagnosed. The normal successor is now installed at the same snapshot path, so its corrected lines differ. No vendor file was patched.

## Demonstrated root cause and limits

The exact public SDK contract defect is restore starvation after an idle clock advance overtakes asynchronous inference. Worker000c and its read-only child independently reproduced it using the real public SDK and a genuinely SDK-captured donor profile. This explains the recorded invalidated state, visible fresh anchors, qualified-but-uncommitted T-pose and missing calibration generation. The reduced native7 log does not independently reveal the exact internal equality failure; that causal detail comes from the real-SDK counterexample, not invented runtime telemetry.

## Minimal reproduction and distinguishing controls

- Obtain a donor profile through the SDK's genuine normal T-pose hold and `captureBodyMetrics`.
- New service: `restoreBodyMetrics(donor)`; `advanceTime(1000)`; process a relaxed measured frame timestamped900 with unchanged source context.
- Actual result: `invalidated/body_metrics_restore`, fresh calibration required, no calibration ID/profile, although the measurement is only100ms old and required anchors are visible.
- Repeated qualifying frames timestamped100ms behind the clock every250ms through3500 still never commit.
- Control: the same donor and relaxed900 measurement without the prior future clock advance restores as `restored_profile`; a subsequent clock1000 keeps it genuinely fresh.
- Control: explicit reset cancels pending restore; identical delayed qualifying frames over the original2000ms hold commit `measured_t_pose`.
- A genuine source/mirror/aspect change after queuing cancels restore, but first-ever context initialization does not. Thus simply restoring before the first context is not the demonstrated cause.

The final direct Node reproduction and all assertions passed. These are controlled source measurements, not installed-camera acceptance. Existing synchronous facade/profile/app/Continue/XR source tests pass79/79 and do not cover this asynchronous ordering defect.

## Alternatives

1. Invalid saved proportions: contradicted by the successful same-donor relaxed control.
2. Missing body anchors or a new T-pose requirement: contradicted by fresh complete anchors and later qualified samples; pending restore itself skips ordinary calibration.
3. Source-context cancellation: possible in other cases, but its distinguishing control differs from this starvation case.
4. Home drawing or Continue regression: the actual native7 first-run and same-sample Home checks passed. Do not revert those fixes.
5. Google telemetry or a page exception: one vendor request was blocked and no page exception occurred; neither explains the exact real-SDK clock counterexample.

## Previous changes

Saved Continue intent resolves the earlier transient-loss problem. Change-only Home painting improves the observed5→6 capture stall. The approved7 same-sample predicate fixes the driver's separate-read false negative. All three target earlier boundaries; none corrects native pending restore's clock equality.7 is consumed, not an invitation to rerun it.

## Proposed verification and recommended correction

C4 has received the exact public-contract failure for routing to the input producer. The producer should compose pending restore with the existing accepted-measurement freshness policy instead of exact clock equality. Preserve actual measurement timestamps and native monotonic time. Protect fresh delayed restore, stale age at/above750ms, missing anchors, duplicate/out-of-order samples, source changes and unchanged genuine Recalibrate. There is no safe consumer-only public API to rewind native time or restore an already accepted frame; suppressing `advanceTime` or restamping would violate the approved contract.

No product fix is claimed. After the producer's normal public successor intake: rerun affected source checks, build a new artifact8, then exercise the original genuine saved-return case with its unchanged750ms policy and90-second wait. Also verify explicit Recalibrate. Never reconnect, rerun or rebuild7.

## Independent return reviewed before product reads

Parent collected the original native controller, then personally reviewed the unchanged full269/269 return:19 local,195 remote,9 source comparisons,44 source4/5/6/7 hashes and2 frozen build hashes. All24 lifecycle records and actual source files match. Parent independently derived all10 remote PIDs,60 TIDs and60 recorded owner pairs, plus local controller154100/HTTP154634/SSH154636, both HTTP threads154634/154635 and their two owner pairs. Actual ports42029/44147/45147/46147 are absent in TCP and TCP6 ALL states.

Local invocation `10f3594638024b91a5854ad0129976be` exited1; remote invocation `c436d837b1b5453e8b0e9eef3d0fa926` exited143. Both stopped with MainPID0 and no cgroup. Runtime3m36.172s; CPU6.568s; memory852.1M; swap0. Full return passed04:23:20–22; Parent's exhaustive source/hash and independently derived identity review passed before the first product read at04:32.

Initial268/269 failure and full classifiers remain retained. Parent authorized only no-follow unlink of the two exact closed Singleton nodes, then removal of their same empty parent, after fresh full-union/native/port/source/hash/identity checks. Cleanup occurred04:22:29: parent dev66306/inode11304341, cookie symlink11304344, socket11304345. Ancestor tmp11304333 was preserved. Visible FD scan293; inaccessible process FD directories482/484 initially and485 at the final postcheck are explicitly recorded, not hidden. No kernel UNIX or visible open-path association was found. Full procedure repeated afterward. Proof: `.tmp/014-menu-smoke7-independent-absence.json`. Claim9d6 stays held.

## Blocked vendor telemetry and future8 source state

One fetch POST to Google `odml.pa.googleapis.com` was blocked by the unchanged no-write guard. C4 approved keeping it blocked while reporting those attempts separately as vendor telemetry in fresh8; all AeroBeat account/generation/write violations still fail. Non-blocking privacy follow-up `.69.14.13` must identify the sender and disable it in the owning source. No outbound allowance or body/URL logging is granted.

Source8 separately includes the normally intaken public renderer864df607, Aero8e615775 and Aqua276a1ef. The renderer's public presentation-only feedback-text toggle is now present; actual shared-HUD visibility still needs the affected build. App84 remains the common Playing/Pause/Between owner. None of that source is in7.

## Repair verified at the actual guest webcam boundary

Public input `d030218` was normally intaken without a vendor patch or clock workaround. Actual8 genuinely restores current tracking at Home11.58s after reload, with zero new input-choice or T-pose requests. First measured calibration, trusted Continue/Home and observed loss/recovery also pass. Parent reviewed the complete original280/280 return before reading that result. The remaining8 failure is the intentional guest Search paid gate; see `014-smoke8-calibration-pass-search-gate.md`. XR/account/per-playlist/Recalibrate acceptance remains open. The original7 failure below is preserved, not retried or rewritten.

## Debugging record (original7 diagnosis)

Problem: saved calibration never becomes current after reload.
Observed symptom: native7 times out90s with invalidated input despite fresh complete body frames; first-run and Home pass.
Root cause: real public SDK pending restore demands exact measurement/monotonic-clock equality and starves both restore and ordinary calibration after asynchronous inference delay.
Evidence: actual7 reduced observations plus independently verified genuine-donor public-SDK counterexample and controls; Bead `.69.14.12`.
Failed approaches: earlier Continue/Home fixes correctly solve different boundaries; no unsafe restore workaround attempted.
Corrective action: producer-owned freshness composition repair, normal public intake only.
Verification test: fresh delayed restore and unchanged stale/missing/duplicate/order/source/Recalibrate guards, then genuine artifact8 return.
Related components: input body-grid service, production CV timestamps, body calibration adapter and persistent-profile setup.
Remaining uncertainty: exact unrecorded native7 internal timestamp pair, future producer fix and actual8 outcome; signed-in/XR/physical coverage remains open.
