# Actual paused XR transport bridge fix

Bead: aerobeat-web-assembly-vzbl.10.1. Base: assembly0d5cbdfc. Owner: session-c67f02cd-450e-4777-8e3e-ad35e950413b. Approved bounded correction; no browser launch, renderer weakening, source data, SDK, private bootstrap, pins or parent plan edits.

## Diagnostic report (before code)

**Observed:** Actual normal VR Start now works with original212.91s audio and all five cues. Pause→seek after first Flow→Boxing cut136630.435ms causes repeated `xr frame failed: TypeError: Equipment collider poses are invalid`; stack normalizeColliderPoses→renderGameplayScene→renderGameplay→runXrFrame. Old Flow sabers and BOXING sign remain. Parent evidence is direction-plan .plans/evidence/2026-12-04-engine-native-start.md,15:20 follow-up; result .tmp/engine-review-0d5cbdfc/result.json.

**Expected:** Native absolute mode/heading, calibration, tracked controller poses and visible gear agree after both paused seek directions and live cuts. Strict renderer rejection remains. Paused redraw must not score or advance the session.

**Execution:** Transport stops frame loop(index1219), awaits audio seek, calls native seekTo1226, then directly renderGameplay1236. While paused, runXrFrame3321 takes its render-only branch. Fresh XR play samples occur only inside runDisplayFrame2581–2586. Thus neither path runs authoredSessionAt or xrPlayFrame. runXrFrame3312–3313 rebases calibration by new mode, but does not reconstruct the old cached equipment. renderGameplay3874 then blindly prefers cached two-pose renderPoses. Renderer correctly rejects their old mode against current Boxing frame before updating signs.

**Root cause:** Cache lifetime spans a transport state discontinuity while the only cache-refresh path is stopped. A related live-cut tracking-loss branch can retain old xrEquipment when xrPlayFrame returns input:null. authoredSessionAt293 currently clears only webcam lastValidEquipmentPoses, not XR/current cached poses. Heading-only discontinuities have the same coordinate lifetime problem even when mode matches.

**Alternatives:** Bad original controller poses are less likely: Start and warning render already work, and mode mismatch is deterministic at the cut. Bad source plans are contradicted by all-five/native Start passing. Renderer bug is contradicted by its documented exact-mode invariant. Source inspection confirms the missing paused refresh independently of those hypotheses.

**Previous fixes:** SDK7a8 resolved closed duration/route admission; it did not touch this assembly cache path. No correction attempted for this second observed defect.

**Unknowns:** Actual post-fix browser/headset behavior; parent owns same private driver and fresh build. HUD readability is a separate capture matter, not a product change.

**Minimal reproduction:** Valid XR cache in Flow; stop frame loop by normal pause; native seek across mode cut; immediate render or paused XR callback. Current renderer receives old Flow equipment with Boxing presentation. Heading seek repeats stale-coordinate case. Playing loop normally samples first, except invalid current tracking can preserve the prior mode cache.

**Verification:** Focused production-method regression must prime valid Flow cache, pause/seek to Boxing and back, invoke actual render bridge with real native XR pose projection, and assert two correct-mode poses, absolute headed calibration and no SDK advancement. Live prospective cut plus tracking-loss checks must prove no previous-mode cache survives. Existing native/binary/runtime, timeline and XR projection tests stay green. Parent reruns same actual private5/native.

**Smallest fix:** On authored mode/heading key changes invalidate all assembly pose caches. At the shared render entry, when authored native XR is render-only, sample existing xrPlayFrame at the committed paused song time before selecting equipment; disregard old equipmentOverride for that refreshed path. Reuse existing calibration/pose builder, never fabricate gear or advance native judgement. Preserve normal prospective live path and renderer gate.

## Debugging record
Problem: paused authored XR cut.
Observed symptom: strict equipment mode rejection freezes render/sign.
Root cause: paused renderer reuses cache whose producer frame loop was stopped.
Evidence: transport1219–1236, sample2581–2586, render-only3321, cache selection3874.
Failed approaches: none for this defect.
Corrective action: invalidate discontinuous cache and refresh real XR pose at committed render-only state.
Verification test: paused forward/backward and heading seeks; live cut/tracking-loss; existing native/XR checks.
Related files/components: src/index.js, existing authored runtime regression, strict renderer boundary unchanged.
Remaining uncertainty: parent actual private browser/headset rerun.

## Tasks
1. Diagnosis COMPLETE.
2. Minimal bridge fix COMPLETE:16 added lines in index.js; all caches clear on authored coordinate-key change. Shared normal-XR render samples the existing native pose builder at committed time when render-only or when an immediate playing seek changed the key before the next display sample. Valid continuous frames do not resample; Visual Test and ordinary songs keep their old path.
3. COMPLETE: new test/authored-xr-transport.test.js executes exact seven production class methods with actual native SDK and XR pose/calibration functions. Three cases protect paused forward/backward mode/heading seeks with stale override; live key-change/tracking-loss invalidation; immediate playing seeks and no duplicate continuous sampling. Both real gears, fixed body/head/calibrationID, absolute projection, unchanged paused native snapshot/judgements and fixed-world rig are asserted. Test is registered in existing test:unit command; no dependency/pin changes. Final owning run PASS56/56, skip0 across this regression and existing runtime/timeline/XR/capture/menu cases, including unchanged genuine binary. Syntax/JSDoc/import/component/docs and git diff --check PASS. An earlier expanded command also selected recorded-test-source.test.js, which could not import absent local @aerobeat/web-input (not an observed normal-XR product failure). No dependency setup or gates weakened; no console/browser gate launched because parent explicitly owns browser.
4. COMPLETE. Product fix a6730e0c12b9c2ff39e757584e645d08ac050e64 was pushed and included in tested assembly060eb93c with SDK7a8d3a92. Parent confirmed affected-boundary QA PASS on Pico and assigned Spark: normal Start with original15e09 audio, all five cues, Flow↔Boxing,12→11→12, two correct tools, held body calibration, pause/seek/play, stop, existing VR exit, visible menu and restart; no renderer/page/console/HTTP errors. Evidence: /home/derrick/.dsh/projects/aerobeat/.mixed-direction-plan/.ui-fidelity/evidence/engine-v6-native-060eb93c/README.md. Native structural fidelity passed at the declared tier. Physical Quest, original six requirements, full-song scoring and performance remain separate—not claimed by this closure. Existing worker226 and all owned jobs are complete. Close owned Bead aerobeat-web-assembly-vzbl.10.1; parent owns publication of the exact tested private artifact through6364. Final follow-through is notes only: no more product changes or rebuild.
