# Smoke5: Continue works; Home tracking recovers late

## Exact observed failure

Native smoke5 ran once on December6,02:27:59–02:30:08 ET. Driver exit1; controller errornull. The actual failed assertion is **Home has measured/current tracking**. The recorded failedStage remains `native input camera-continue`, but that stage name is stale: both exact native input assertions passed. Continue was trusted, consumed the exact live target, unblocked, enabled, alive, show1/want1 at28.938 seconds. Home was actually reached. There were zero page errors and zero network violations.

Parent read this product evidence only after personally checking the original full independent return:244/244 rows, all24 original lifecycle records, both exact native invocations, complete10 remote PIDs/60 TIDs/60 owner pairs, local controller/HTTP/SSH owners, four actual ports44145/45145/46145/46469 in TCP+TCP6 ALL states, profiles/cgroups/closed singletons,22 current control hashes and2 immutable build hashes. Initial243/244 cleanup evidence remains retained. Only the two identity-checked, closed, owned singleton nodes and their empty parent were removed at02:41:42; full repeat and postcheck passed02:42:29–31. Claim9d6 remains held. Runtime5 is consumed: never reconnect, retry or rebuild its artifact.

## Expected behavior

A genuinely saved calibration must survive a normal menu transition and provide current relaxed tracking in Home. Native750ms freshness and the genuine calibration hold remain binding. Correction learned from6: the original driver waited up to four seconds for the Home route alone, then read a second instant freshness sample. It did not wait for route and current tracking together.5 still records no current Home sample until5.64 seconds after Continue. C4 approved checking both predicates on one returned sample within the same four-second wait for fresh7. No additional T-pose, injected profile, extra time or weaker witness is permitted.

## Execution path

1. Actual first-run native setup obtains measured/current webcam calibration at25.130 seconds.
2. The actual strict native Continue click passes at28.938 seconds. The app calls finishCalibrationSetup and showRound5(home), or resolves its same-owner queued intent on native recovery.
3. Home composition creates common bars, three panels, workout cards and cover images.
4. Native capture continues. At29.074 seconds, Home exists but the snapshot is pending/tracking-lost with its measured candidate retained.
5. The next retained sampler event is34.288 seconds: a5.2-second gap. A Home/current sample first appears at34.580, after the original check has already failed. Further current samples occur at36.041 and36.979, interleaved with stale tracking.
6. The camera stays running, readyState4,640×360, and its media time advances. The input owner and candidate have not been cancelled or replaced.

## Most likely root cause — not yet proven

Home initialization or image-driven canvas work is starving native computer-vision processing. Actual capture latency rises from roughly276/299ms runtime/estimate during setup to3320.5/3370.5ms after Home. The unchanged freshness guard correctly refuses that old result.

There is a concrete source waste path: app imageFor.onload calls refreshRound5; primaryView builds full playlist views including song covers that Home does not display. Home.update unconditionally redraws all bars, and, when its semantic signature is unchanged, redraws every body part anyway. Its signature deliberately excludes coverImage. Each unrelated image completion can therefore repaint the whole screen. Initial updateBars also repaints eagerly created public parts. A focused source regression must quantify that waste before a minimal dirty-update change. The existing data does not prove that this is the sole runtime cause.

## Alternative hypotheses

1. First Home rendering/texture/shader work, rather than repeated redraws, dominates the delay. Plausible; existing observations do not split these costs.
2. The constrained software-rendering/CV workload alone causes the slowdown. Plausible, but the setup-to-Home latency change warrants inspecting Home work before changing any constraint.
3. The camera or native owner is torn down on navigation. Contradicted by running capture, advancing video, retained candidate and later genuine Home/current recovery.
4. Continue is still disabled or its trusted input witness fails. Directly contradicted by both actual input rows passing.
5. The host's Continue-intent correction fabricated readiness. Contradicted by the strict current check refusing stale Home frames; currentness was not weakened.

## Why previous fixes did or did not work

The earlier pointer-away change did not address disabled Continue during tracking loss. The smoke4 app correction did: smoke5's exact Continue witness passes and Home is reached. This is a later, different failure. Do not roll back the saved-completion/owner-intent correction or call the whole attempt a repeated Continue failure. Its85 source regressions remain useful but never proved Home performance.

## Unknowns and minimal reproduction

The retained run cannot separate main-thread drawing, software rendering, image callbacks and CV worker scheduling. Reproduce only with a fresh, explicitly bounded identity and the complete2095-frame recording. Do not reuse5. Start clean guest setup, obtain actual native calibration, click the actual Continue once, then observe current Home within the original deadline.

## Proposed verification

First run an actual-source Home presenter test counting real public-helper paints: identical updates and unused nested-song cover completion should repaint nothing; one changed visible cover should repaint its card only. Real metadata/account/lock changes must still update correctly, and image decoding must remain visible. Confirm the existing code fails these focused expectations before changing it. Then make the smallest dirty-update fix and run the same tests. A fresh affected build must exercise the original genuine case and existing timing observations, with no deadline, model, freshness, resource, fixture or input changes.

## Source reproduction and correction,03:05 ET

The actual Home source reproduced concrete redundant drawing with the existing public-helper lifecycle double. Before the fix:52 initial paints and36 paints for each identical update, unused song-cover decode, visible card-cover decode or account-label change. After the smallest dirty-update correction:39 initial paints, zero identical/unused-cover paints, one paint for the changed visible card and one for changed account text. Initial39 includes the existing four public moving-part clip-placement paints; that lifecycle was not changed.

Home now updates only changed account text, changed nav-lock state and each visible card's changed cover identity. Real content/layout/entitlement changes still rebuild through the existing signature. There is no new timer, RAF, event, cache, private drawing or framework. Actual-source Home10 tests pass; original source fails2 of those10. Existing host/route cohort127/130 retains only the three already-known old fixture failures. Parent's affected Home/calibration/profile/facade/auth cohort95/95 and the1496-module Vite build6 pass. This proves source waste was removed, not that native Home latency is fixed. At this03:05 checkpoint6 was unused. It has since been consumed; see the actual6 update below.

Independent native read-only diagnosis confirms the capture-age mechanism: original timestamps survive inference and the public750ms guard correctly demotes late results. At34.580, genuine current tracking returns with armsLevel/qualified false, proving relaxed return does not require a new T-pose. Sparse interval opportunities as well as the3.3s worker wall time support scheduling contention, without localizing one Home function. No native/readiness change is justified.

## Recommended fix

Keep the verified visible-data dirty updates, then exercise the fresh affected6 artifact with the unchanged original case. Avoid repaints unrelated to visible data while retaining existing image, scroll, pointer and disposal behavior. No new timer, RAF, profile cache, proof framework, tracing layer or invented readiness is needed. Further changes require evidence from that regression or the next actual run.

## Debugging record

Problem: Home native tracking recovers late after successful Continue; the original assertion samples freshness separately from its four-second route wait.
Observed symptom: strict Continue passes; Home exists, but CV runtime/estimate reaches3320.5/3370.5ms and fresh Home first appears34.580s.
Root cause: not yet proven; concrete redundant image-driven whole-Home paints are the leading product-code suspect.
Evidence: actual5 result/native history and Home.update/imageFor source path; video remains live and candidate retained.
Failed approaches: pointer timing could not fix disabled Continue; the saved-intent correction works but did not address this later performance boundary.
Corrective action: quantify existing redraw waste before a minimal visible-data dirty update.
Verification test: source paint-count regression, then fresh unchanged genuine native case.
Related files/components: app.js imageFor/primaryView/finishCalibrationSetup, home-v2.js, native CV/body calibration pipeline.
Remaining uncertainty: allocation of Home initialization/rendering/canvas/CV scheduling latency and actual physical-device behavior.

## Actual6 update, December6

6's trusted Continue passed. Home was genuinely measured/current128ms later, with seven recorded current samples within four seconds. Recorded Home CV estimates were372.8–532.3ms, not5's3.37-second stall. Its driver nevertheless failed on its separate second freshness read during a brief tracking loss.6 remains FAIL/consumed; Parent personally reviewed its complete255/255 original return before reading product evidence. See `014-smoke6-home-current-diagnosis.md`. Fresh7 uses the exact affected6 application bytes and only C4's approved same-sample four-second correction; no native readiness/freshness change is inferred.
