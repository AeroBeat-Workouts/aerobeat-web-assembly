# Recording runner: wait for genuine XR hover

Status: native199/199 verification complete; bounded f0hw.21 closed Dec4 08:33 ET. See native results below. Historical source checkpoint: a647b053 was committed/pushed BEFORE code changes. Local repair was ready Dec4 07:53 ET: one existing native hover read now uses the existing six-second predicate wait. All200/400ms leave/settle delays and trigger/real-input/score/clock checks remain. Parent16/16 affected driver tests, syntax, JSDoc, imports and whitespace passed (job329 collected0). Three new tests execute the actual XR helper body: delayed hover, never hover, and unchanged disabled-target path. In-memory removal of the one-line fix fails exactly the delayed/bounded-never-hover checks; it does not modify source. These are source regressions, NOT a native hit/pause pass. Product a9ed0805/API82 are unchanged; no application rebuild is needed for a runner-only edit.

Parent owns `aerobeat-web-assembly-f0hw.21`; approved delivery plan is `2026-12-03-form-recording-design.md`. Workerafb supplied a read-only source trace. Parent independently read the source/artifacts and viewed the failure image. **Verified Dec4: the new actual native case passed199/199 in361 seconds on a9ed0805/d9f52c7e/API82. The bounded bug is closed.** The whole recording objective remains in progress. The fresh window is closed and C4 actually released3350168109684ad6b54d317e27987cf4 at08:27:20; no browser authority remains. The source-only checkpoint below is historical; native results follow it.

## Exact Observed Failure

Actual Spark-B `local-20261204-122711`, product a9ed0805 / driver bc5e15db / API82decef, failed120/123 checks in207 seconds. Job319 was collected with exit1. The first reported failure is `FAIL workout-recording ray hovers recording-back`. Front and Side then report `follows remote native scheduled start exactly once`. Failure captures for those camera actors say their page/context/browser was closed. No Play, scored hit, native pause, recording start or decoded video is proved by this case.

The actual player artifact nevertheless records genuine native Back hover afterward. In `workout-paired-player-native.json` lines1700–1765, frame228 at page96604ms/epoch1796387432404.2 has ray `(389.9999988,879.9999999)`, pressed=false, hover `recording-back#0:39`, live=true, blocked=false, show=1, want=1, disabled=false. Subsequent frames retain that same valid hover. The fixture history independently records it at96791ms. Parent viewed the native failure PNG: the ray and highlight reach the actual Back control while the recording menu remains open. This is not proof that the earlier assertion saw a hovered target; it proves the native hover eventually arrived without another click or aim.

## Expected Behavior

A genuine controller selection should wait until the native input system reports its aimed target hovered, then press/hold/release the existing trigger once. A fixed wall delay must not be treated as evidence that an XR frame processed the new aim. Back must lead to Home, then the real Daily playlist and Play. The hit/pause case must still use genuine scored publications and actual native pause events; none of those checks may be bypassed.

## Execution Path

In `scripts/e2e-integration.mjs`, paired setup foregrounds and arms the two camera pages sequentially (2650–2664), then foregrounds the player (2667). The camera-less player waits for ready cameras and checks admission/ownership/no encoder (2119–2125). It calls `select('recording-back')` (2128); Daily/Play are later2146–2147. Hit actor installation is only after accepted Play/calibrating (2152). There is no active hit-specific controller movement before Back.

`target()` (1780–1808) waits for an actual revealed/live/enabled menu part and returns its ID. `select()` (1821–1853) releases the real trigger, points away, waits200ms, aims once at that part's actual root, waits400ms, then samples `hands.targets.find(t => t.name === id)?.hovered === true` exactly once (1841–1842). `must` throws on false, BEFORE `trigger(1)` (1844). Thus this failure cannot issue Back, Daily or Play. The real observer later records the correct hover, but the actor has already aborted.

Actor catch captures the native failure before closing (2606–2609). Its rejected promise escapes `Promise.all` (2668); paired cleanup closes camera contexts (2795 onward). The shared `until()` (500) converts all wait rejections, including page closure, into false. Camera Start followers allow420000ms (2290), longer than the entire207-second journey. Their failures are consistent with cancellation during cleanup, not ordinary Start timeout.

## Most Likely Root Cause

The runner's one-shot hover assertion races the asynchronous native XR input update. The causal defect is the assumption that400ms means the new native hover is ready. Actual evidence shows a correct stable target and a later genuine hover, with no trigger/selection issued. The subsequent real ray frames are approximately355–488ms apart, so a400ms wall delay is not a reliable readiness boundary on this software-rendered run.

The exact browser task/frame at the failed assertion was not timestamped. Therefore the underlying scheduling delay is not independently identified. The supported repair is to await the SAME genuine native predicate, not to claim a physical controller, application navigation or scored-hit defect.

## Alternative Hypotheses

1. **Target replacement/layout or blocking race:** plausible in principle because ID lookup and aim are separate. Contradicted here by the preserved same Back ID, revealed/live/enabled/unblocked target, correct ray point and sustained later hover. No wrong-generation target is observed.
2. **XR visibility loss, context loss or another page stealing focus:** observed samples retain visible page/XR and contextLost=false. Source gives each setup exclusive foreground input and does not foreground cameras after player setup. No transition is demonstrated.
3. **Camera timeout causes player failure:** camera waits are420 seconds while the complete run is207 seconds. Player's hover failure precedes trigger/Play, and closed-page capture warnings fit cancellation. No accepted Start exists to follow.
4. **New hit actor changes pre-Back input:** source installation happens after Play, which was never reached. Earlier added listeners do not move controllers. This hypothesis is unsupported.
5. **Resource escape:** independent unmodified final proof passed all114 owned threads8–15, complete service groups,800% CPU and8GiB kernel bounds. There is no demonstrated resource incident. This does not prove every frame met a timing target.

## Why Previous Fixes Failed

No fix for this observed hover miss has been attempted. The quiet-save page correction addresses a different real product defect and independently passed178/178 checks in316 seconds on the same product/driver/API before this case. It must not be reverted or broadened. Earlier camera Continue and forwarding repairs protect different boundaries; neither establishes native hover readiness. Increasing global timeouts, re-clicking or bypassing input would treat this symptom without fixing the one-shot assumption.

## Unknowns

The exact failed sample time and its preceding XR task are unavailable. Existing observations establish later correct hover, not exact scheduler latency. A bounded passive native-hover wait and a new actual hit-case run distinguish readiness from a persistent wrong target. If it still fails, retain the existing native failure image/events and inspect that actual result before another change. Do not add a profiler or alter focus based on speculation.

## Minimal Reproduction

Observed once, not claimed reliably reproduced: run the existing three-context paired actual-hit/pause journey on the actual a9ed build, through native VR setup/sign-in and Back. Under the captured slow XR frame cadence, the one-shot read reports false before the actual correct hover appears. The preceding separate local-Stop case on the same pins passed the same pre-Play path. A source regression can deterministically model native hover becoming true after the first sample; that is source proof only.

## Proposed Verification

Execute the actual existing `select` helper body with controlled asynchronous native hover: initially false, then true. Verify one real aim, no trigger press before true, exactly one hold/release after true. A never-hovering case must fail without pressing. Preserve the existing native predicate, target ID, hold verification and flat/disabled paths. Run the affected account-capture driver checks and script syntax. Then request a NEW Center/C4 window for the genuine actual-hit/native3s-pause case; no old grant, endpoint or retry authority survives.

## Recommended Fix

Replace ONLY the enabled XR path's one-shot hover read with the existing `until(page, predicate, id, 6000)` using the unchanged native `hovered === true` predicate. Keep the existing200ms leave and400ms settling delays unchanged; they are not themselves proof of readiness. This also avoids shortening the established controller hold/release protocol. Six seconds matches the existing trigger-hold bound; it is passive readiness, not a re-aim/re-click retry. Preserve the disabled-target path and every trigger/focus/geometry, consent, camera, scored-hit, clock, pause, media and finalization assertion. No product code, visible control, scene, server or media change is required. Do not refactor `until` or unrelated XR paths.

## Debugging Record

```text
Problem: genuine scored-hit case stops before Play at runner Back selection.
Observed symptom: one-shot native hover false; same valid Back target genuinely hovered in later recorded frames.
Root cause: fixed wall delay is incorrectly used as native XR readiness; exact scheduler delay remains unknown.
Evidence: actual122711120/123207s; native frame228+ / fixture history / viewed failure PNG; select1841–1844; canceled420s camera followers.
Failed approaches: none for this defect; no retry performed.
Corrective action: after this diagnosis checkpoint, await existing native predicate with existing bounded until; preserve one input path.
Verification test: delayed/never-hover regression, affected source checks, then new authorized genuine native hit/pause case.
Related files/components: scripts/e2e-integration.mjs; test/integration-round5-account-capture-driver.test.js; f0hw.21.
Remaining uncertainty at this pre-code checkpoint: failed sample task/frame time and actual next-run hit/pause outcome.
```

## Native verification and closure

Actual Spark-B `local-20261204-131527` passed199/199 checks in361 seconds; job346 was collected with exit0. The actual product remained a9ed0805/API82 and the frozen runner was d9f52c7e. The genuine Back hover and trigger passed without another aim, focus override or native-input bypass. Both real cameras started once. The game published12 scored hits (five before pause, seven after resume; eight Great and four Almost), and every publication maps exactly into the accepted End timeline. Both real encoder pause/resume and handler-task bounds passed. The requested three-second hold produced native pause intervals6.4314 seconds Front and5.801 seconds Side, not fabricated exact three-second timing. This verifies reported clock/event bounds and reference consistency, not independent clock-protocol or mux accuracy.

Parent parsed all199 passing steps/229 actual backend events, read the190-line media result and hit/native bounds, and viewed actual same-world VR Feedback plus the saved Front page. Both ordered accepted silent VP8 videos decode at640×360 (1082 Front/1080 Side frames). The two-view partial result reports105.7 seconds and the exact budget-paused warning with no invented analysis. Page errors and recorded forwarding errors are zero. FFmpeg's null-output decode logged repeated-DTS warnings but returned0; no product or timing defect is inferred from that warning alone. These are built-browser/local-HTTP results with a synthetic account and budget, not deployed storage, model processing, natural completion or a physical headset.

All five fresh0810 recipes and independent proof were read before booking. C4's new claim3350168109684ad6b54d317e27987cf4 was checked live before SSH. Explicit CPUAffinity AND mandatory post-ready pinning of every own group PID/all threads preceded independent full group/kernel/argv/executable/profile/socket/environment proofs:95 threads before the tunnel and fresh before the case. The final UNMODIFIED proof verified110 threads8–15/800%/8GiB before cleanup; no after-case re-pin occurred. Actual Node22.16/PW1.62.1/Chromium151.0.7922.34; original browser environment remained unavailable honestly. Private native logs/profile/proofs were retained locally. Native cleanup08:24:40 and independent all-PID/group/unit/path/four-port absence08:26:27 preceded C4's actual release08:27:20. All stage/test/tunnel jobs are collected and no authority remains.

Parent closed f0hw.21 for this bounded observed runner bug. Exact earlier failed-task scheduling is still unknown, but it no longer blocks the next genuine playlist check. Local-only preparation f0hw.22 targets the full unmodified935-second natural playlist. All original acceptance requirements remain unchanged.
