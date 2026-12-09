# December 8 Quest daily P0: account loading, stalls and Home

Status: approved, in progress. Owner: Lead467, pico/session-4672642e-3b18-4eaa-b364-1df9269fb221. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8 (C4). Bead: aerobeat-web-assembly-fz8cg. Repository: aerobeat-web-assembly-menu-integration, current branch menu-integration. Goal: goal-868445a7-8a2c-4e56-881c-98c6516909c7; cap Maximum safe integer.

## Current decision and next check — December 8, 19:20 ET

The returning guest's first held Workout now starts the real daily in an actual built browser run. Nothing is republished yet. Finish the remaining entry/loading changes, then test the exact final artifact through all four songs, Home and Library before publishing private014 only.

### Verified changes
- Returning admission fix `fffbe964` preserves real active-session, paid and native readiness guards. Its source tests pass141/141. Guest diagnostic979 confirms the affected first hold after a genuine prior Play/Exit, saved local profile/preferences, reload and real restored tracking. The actual song/audio clock reached63.402086s in the same world and XR session. Result77/78 fails ONLY the intentional60s completion bound. This is not natural-completion, installed or physical-Quest acceptance. All six temporary actors were deleted and verified.
- Native Library and navigation recovery are source-ready at `a2ae14e8`:227/227 combined checks pass. Failed construction/reveal preserves the previous page and native error notice. Driver `900d208b` includes the post-natural-Home native Library/Settings/Search journey, real Library XR captures and passive shader observations. Full final navigation remains untested.
- GPU startup source `6432a0d9` passes93 affected tests. Real presentation-layer sizing happens before the first XR frame. The temporary public setter adapter preserves resize notifications while avoiding duplicate canvas writes. Renderer runtime pin stays `f1c905b`; its newer commit is documentation only.
- Content supplier `e4f42d7e99dd3c993f90b0741b34755c4833cca3` supersedes240a279 and4b3. It defers work through the Root callback, schedules private parsed-container capture, and forwards `{signal,beforeContentWork}` to persistence export. Public caller snapshots remain synchronous. Parent has updated its exact pin/test; supplier test1018 passed. The parent intake is not yet committed.

### Remaining source work and owners
1. Worker9b owns the menu/Root bridge. Hold work synchronously before the trusted XR request, without awaiting before requestSession. Release only after TWO genuine same-session XR updates plus rendering, or denial/cancel/end/dispose. Forward persistence export options unchanged to the SDK. Its small gate helper is delegated within the same worker tree.
2. Actual shader observations in979 prove menu and gameplay use different devices. Cold entry adds an exit-visual Standard shader and ImmediateLine on the first actual XR render; reload also adds ripple/wrist shaders. All were ready by first postrender. Worker9b has the real owners to prepare available programs correctly; no fake poses or claim that metadata identifies the exact physical26ms program.
3. C4 explicitly approved the uncovered SDK repair at19:03. Workerf4 owns Bead `aerobeat-web-content-authoring-2ms` in `.quest-entry-authoring-dec8`, branch `review/dec8-cooperative-export`, descended from pinned `e26ff063`. SDK export still drained its canonical generator synchronously in the old artifact. Its proposed optional API is `service.exportPackage(handle,{signal,beforeContentWork})`, also forwarded by content and Root. First focused regression confirms exact bytes/hashes on a6,476,245-byte four-chart package plus2MiB asset, host-task interleaving and cancellation; final source checks/commit/pin are pending.

The physical770.371ms task used741.511ms thread CPU. Runtime4b did NOT cover its SDK canonical walk (230.749ms inclusive) or atomic snapshots/native work. Entry's152.4ms task was different, with only46.7ms CPU;95/83ms tasks were storage clone/validation/encoding, not established runtime canonical hashing. Native clone/parse/stringify/encode/allocation/hash submission can remain indivisible. Reprofile the exact published build on Derrick's Quest; do not promise sub8ms tasks.

### Resume and runner
- R4/job939 ended at19:11:57 because its one-hour runtime limit expired, confirmed in the remote journal. No owned launcher remains. All actors and browser contexts from979 are closed. Keep WS tunnel841, candidate server864 and reverse874; start a fresh bounded browser only when the final build is ready, so the full serial run has enough lifetime.
- C4's Spark-a claim9d6 remains assigned through23ET: effective CPUs8–15,16GiB, software rendering, ONE browser/context. Browser checks are never enabled on Pico. Only the remote runner sets `AEROBEAT_BROWSER_CHECKS=1`.
- Next: collect final Root/SDK commits, verify diffs and exact supplier pins, run affected source gates, build while no candidate is active, then run default-timeout returning admin and guest all-four natural completion→Home→Library. Republish ONLY private014 and verify installed bytes/affected flows; request the physical repeat trace. Keep stable/latest/index and customer state untouched.
- Native acceptance belongs to this Lead session. Retain all prior rows; new keys are `p0-dec8-guest-returning`, `p0-dec8-native-library-navigation`, `p0-dec8-navigation-failure-recovery`, and `p0-dec8-genuine-xr-entry-performance` (latest revision1450687). The current build remains the OLD installed d3 artifact; new source/built results are not installed passes.
- AR host stash `e19a191b` and sibling92's shared-screen migration remain held until C4 releases the P0 freeze. No migration belongs in this artifact. Hourly timer stays armed; goal remains active.

## Prior decision and checkpoint — December 8, 18:29 ET

Ship the source-confirmed returning, Home and Library repairs together with C4's newly authorized real-Quest entry fixes; then run the actual final build before private014 publication. No P0 fix is published yet. The actual returning no-op is reproduced in old installed913, Home+performance922 and input-sync933, each93/94 before loading; all three six-actor sets fully deleted. None is a full-completion pass.

### Product work and owners
- Returning cached-device cause is FIXED SOURCE infffbe964: configuring cached content sets gameplay calibrating before Play, and the old unconditional modifier lock rejected app admission. Only unrequested calibrating is removed from the active lock; actual requested calibration/starting/pending/countdown/playing/paused and paid/native guards stay.141/141 source checks plus four source gates pass; faithful tests were54/57 before fix. Includes returning guest and admin after Derrick's guest repro18:07.
- Home ownership738522c0 and separate native disabled-target sync87034ccd remain intaken. The sync patch is not falsely credited as the returning cause.
- E2E79bed6ce is pushed with same branch: real returning guest local geometry/prefs (NO token/me), admin actual remote actor/profile, prior Play/Pause/Exit, same-context reload, real restored/fresh/tracking and exactly one post-reload XR session. Main still first held CTA, all four songs NATURALLY complete, then Home.47/47 driver source checks pass.
- Navigation Beadsvm61 is SOURCE READY:81a5c1d9/b46bb32f restore native Library/Archive/For You and transactional recovery; a2ae14e8 updates only three obsolete stock/dispose-first assertions.227/227 combined source checks and four static gates pass. Confirmed cause: stockUi:false plus legacyPlace removed Round5 and rendered no stock panels. Failed/unsupported/null/non-revealable transitions preserve previous page/route/input and show the existing native notice. Actual nav remains pending. E2Eccf2fa84 adds Library→Settings→Library→Search→Library→Home AFTER genuine all-four natural completion/Home, with real native part assertions, Library XR shots and one-session/no-run/audio checks.
- Content4b3b9f9 and rendererf1c905b exact pins have passed actual builds902/929 and supplier/package gate912. Parent's current pin/test/packaging edits are a coherent baseline intake, NOT the upcoming entry fixes.
- C4 added four entry/loading fixes18:22 and approved feasible boundaries18:25. Worker9b owns GPU startup in .mixed-engine-renderer plus assembly root hooks: size once on GENUINE XR session start before first XR frame (exact size is unknowable before requestSession); warm available variants before entry, XR-only variants on real session startup before readiness, never fake poses. Worker a2f owns content770ms coverage/chunking and deferring canonical/hash until first genuine XR frames. Parent relays needed scheduler/entry contracts; no global timing guesses or changes to trusted XR gesture. New pushed pins must be intaken after both workers finish.

### Real Quest evidence and acceptance
Physical Quest3 trace .incoming/quest-traces/Trace-20261208T180358.json.gz is read-only/private; exact installed integration-DcorRNvY.js/d3ddf781 match. First large XR frame task152.4ms is ~1.49s after requestSession: canvas/framebuffer resize50ms, shader program query25.9ms, layout17.1ms, GL query8.5ms. FINAL correction: separate STORED-record structuredClone/asset-validation/encoding tasks95.8/83.4ms overlap entry wait; preliminary canonical-hash attribution was wrong. The152.4ms wall task uses46.7ms thread CPU, leaving105.7ms non-executing time; exact GPU versus IPC/scheduling cause is unknown. Later770.4ms content export/clone at+9.33s is separate work, not the entry frame; no exact later Workout-click marker is established. Worker a2f final report maps old stacks to4b coverage/atomic residuals. No physical improvement is claimed until Derrick captures a real repeat AFTER republishing, as C4 explicitly requires.

Console opt-in c497b8df/o34jv is pushed,12/12 tests pass: source checks run and browser stage explicitly SKIPs unless flag exactly1. Only approved Spark launcher has AEROBEAT_BROWSER_CHECKS=1; verified actual remote process environment, never enabled on pico. Prior unauthorized local console run is excluded; correction recorded and all local browser processes closed. Parent packaging Beada6al3 is closed after exact-root gate912 passed; dist-* evidence is retained, not deleted.

### Exact continuation and active operations
R3 stopped/collected and its cgroup removed after diagnostic cleanup. Sole browser R4/job939 started18:11:57 ET, RuntimeMaxSec3600 expires19:11:57, real memory16GiB/effective CPUs8–15 verified. No actors currently live. WS forward841, candidate server864 and reverse874 remain. Retrieve CURRENT endpoint only from939 output. Do NOT begin serial full returning admin+guest unless enough lifetime remains; restart or re-bound before a healthy run if needed, retain C4 hardware claim9d6 through23 ET. Spark-only browser; no parallel context/browser or pico browser.

Next: finish navigation and GPU/content entry fixes, review exact diffs/validation and push new SDK pins; rebuild final source while no candidate is active; run real --cases=admin-on,guest --returning-prelude with DEFAULT full completion timeout and passive first-load/XR profiling, plus native Library/other-nav smoke. No short60s diagnostic can satisfy natural acceptance. Then republish ONLY private014 and repeat affected installed flows; request real Quest repeat trace. Stable/latest/index and customer accounts unchanged. AR hoststash e19a191b stays held until P0 publication; passive renderer AR APIs are expressly allowed.

## Prior decision and checkpoint — December 8, 18:02 ET

The returning no-op is now reproduced in the ACTUAL browser, not just a fixture. Old installed probe913 passes its genuine prior Play/Exit, saved knee preference and remote XR restore, then fails ONLY first held Workout activation (93/94). Native hold is consumed but no run/preparation starts; it stays Preview/menu. Six actors fully deleted. The existing60s completion limit did NOT cause this failure: it failed before loading.

Frozen Home+performance build902 (integration-BHJWKzgW.js SHA f54f62e61c379c3d3cd57dfd42fca582b78a20b7fcc7d3552b6f0156bdd6a970) repeats that exact failure in probe922 (93/94), BEFORE the Preview input patch. It sees a real held consumption AND genuine release clearing the consumed target. Logical disabled=false; target live/unblocked; public calibration restored/fresh/tracking but game session calibrating. Public start flags are false. Private busy/completion guards remain unavailable. Therefore this actual case is NOT explained by the separate stationary consumed-latch defect. All six actors from922 were deleted and verified.

Next actions:
1. Worker9b now traces this actual returning app/restore/admission guard and will add a minimal evidenced source fix/regression. Preserve all paid and genuine native readiness rules. Its separate10line input-sync fix87034ccd, with83/83 source tests and8pass/2fail counterfactual, remains valid but is NOT accepted as this symptom's cause.
2. Combined Home+performance+Preview build929 is in progress. Probe the same returning first activation with it before any full acceptance claim. Existing newest driver records native disabled/blocked/consumed/release and exposed guards without callback mutation.
3. C4 explicitly authorized permanent browser opt-in after the accidental local check. Workera2f owns existing console-validator guard/test and a discovered Bead: default npm check must visibly SKIP browser stage unless AEROBEAT_BROWSER_CHECKS=1. Parent sets that flag only in the approved remote Spark launcher. Never enable it on pico. No gate is silently waived.
4. Local Chromium incident is confirmed: worker full npm check job914 launched it once, ended17:51 and closed browser/servers. All local process checks are now clear. Its console result is invalid for this assignment; explicit allowed source-only rerun926 passes83/83 plus jsdoc/import/component/docs. Worker corrected own plan/Bead, pushed1e5111e7; C4 notified.
5. R3 browser911 is sole active browser, real16GiB/effective8–15 verified; ends about18:28. No actor is live right now. If final returning full run cannot safely fit, stop/collect r3 then launch fresh r4 BEFORE it. Keep WS841, server864 and reverse874. Do not rebuild served dist during an active candidate.

Existing supplier snapshot/package gate912 passes after updating only its two approved pins and excluding six local dist-* roots (564 review files previously leaked into npm dry-run). No evidence/artifacts deleted and exact runtime-root checks remain unchanged. Current acceptance revision1434581 marks the old installed returning CTA FAIL and Home FAIL; no P0 acceptance is claimed. Commit/push coherent parent intake/checkpoint, then continue actual diagnosis. P0 remains ahead of AR.

## Prior decision and checkpoint — December 8, 17:44 ET

C4 clarified at17:32 ET: Derrick's returning admin does NOT enter loading. The held Workout button animates, but its activation does nothing and shows no error. Mode and difficulty do not change it. Test a returning account with genuine saved preferences and a prior workout, not another cleared fresh account. Inspect hold dispatch and actual ready/disabled/busy guards; do not infer an API failure.

Home fix738522c0 is pushed. Exact content4b3b9f9641cfa1e71003f8c87f0bdfae282aa5a6/tree2ec2da84f28d3e763d13de49d8594c1ce436b404 and rendererf1c905b6b76be2ac7c2ac30f89cbc3b06a90b57d/tree7d02d0916c67aaf63536e0543722fd70bfe0560f are pushed, reviewed and intaken. Actual Home+performance Vite build902 passed. No performance improvement is accepted until the actual next profile. Existing snapshot check904 failed ONLY because its two literal approved pins were old; those literals are updated, preserving all checks. Rerun905 is active.

Fresh Flow installed baseline completed all four exact songs and failed only natural Results → Home (55/56); its six actors are fully deleted. Current second baseline889 is native fresh admin Boxing on the SAME old installed artifact. It reached genuine Boxing first-song playback and is completing naturally. It has six live owned actors until its mandatory final cleanup. Do not duplicate or cancel it; expected finish about17:45 ET.

### Active owners and dependencies
- Lead467 owns integration, sole Spark browser, genuine actor lifecycle, final candidate/installed checks and private014 publication.
- Ordinary worker9b2d29a4 completed renderer Bead spw and now owns assembly Bead ev69x, discovered from fz8cg: source returning-CTA diagnosis/fix. No production edits at17:42; edit window is now open. Confirmed native-input defect: logical part.set disabled does not disable actual hands registration; an early held CTA consumes/latches without invoking the callback, and a stationary pointer stays consumed after ready. Fix through existing pinned disableTarget, with a real hands/runtime regression, not a direct fake callback. Diagnosis .tmp/dec8-returning-admin-cta-diagnosis.md. This is NOT yet confirmed as Derrick's exact physical cause; release-click and live busy/calibration guards still need observation. Preserve all real readiness and authorization gates.
- Ordinary workera2f85f1b completed content9tu on existing .mixed-engine-content/review/mixed-engine-cues; full npm test/hash parity/cancellation and npm pack checks pass. No remaining content worker. Canonical main471902d and foreign lock remain untouched.
- Ordinary workeraddaedc1 owns only scripts/e2e-integration.mjs. Existing Flow/Boxing full-day extension is committed4bc68a48. New opt-in --returning-prelude uses same owned admin/profile: genuine native saved preference, actual prior Play→Pause→Exit, then real reload/reentry/remote profile restore without clearing state or faking OAuth/readiness. Main run still requires all four songs naturally completed and actual Home. Passive diagnostics must distinguish logical/native disabled, consumed hold and reachable guards; actual IWER ray/trigger is NOT physical Quest pinch-and-hold proof. No worker browser/cloud activity.

Next: collect889 and six-actor deletion; stop/collect r2 and create fresh bounded r3 before the longer returning candidate (r2 expires18:06, too close). Collect source and driver fixes, rebuild final candidate, then run actual returning admin and guest with real XR timing and full natural completion/Home. No publication until actual affected checks support it.

## Goal and approved scope

C4 relayed Derrick's physical Quest report at16:38 ET:
1. Today's daily failed to load as admin rapid_fox, but a guest completed it in Flow.
2. Loading still freezes the renderer despite zero conversion workers.
3. Natural completion returns to calibration instead of Home.

These take priority over AR. Repair and republish ONLY existing private0.1.4, then resume held AR. Stable/latest/review index/backend/auth/billing and customer state remain untouched. Use genuine owned Cognito/Dynamo actors with complete DELETE/me reconciliation. Never mint customer tokens, modify rapid_fox, invent entitlements or fabricate calibration readiness. Existing seven-account proof is not a substitute for today's exact daily and natural Home return.

No new design or visible widget is approved. Existing mockup references and gates remain unchanged. Diagnose before editing with debug-skill. Keep observations, causes, hypotheses and remaining gaps separate. Reuse existing test and publication tools; no parallel proof framework or speculative worker architecture.

## Executable milestones

1. COMPLETE — hold AR, claim P0 and reproduce the installed exact daily with genuine admin/native XR. All four songs complete; installed Home failure reproduced. Signed-in load failure still under investigation.
2. COMPLETE source / PENDING actual final candidate — correct calibration request ownership after Play. Source738522c0 preserves genuine saved completion without restarting setup from Results; account changes still invalidate it. New regressions were red before fix (nine failures), then90/90 focused tests and actual Vite build passed.
3. IN PROGRESS — split measured synchronous work inside existing async content validation and shader preparation. Preserve hashes, all rejection rules, immutability, cancellation, readiness and errors. Add focused parity/interleaving regressions. Commit/push each supplier and intake exact pins normally.
4. IN PROGRESS — existing real driver gains native Boxing coverage and failure diagnostics. Next actual final candidate: compare loading CPU and actual XRManager update gaps, then genuine full daily completion → Results → Home for guest/admin. Do not shorten songs or synthesize completion.
5. PENDING — republish only private014, verify deployed bytes, repeat affected installed flows, inspect actual screenshots, update README/diagnosis/native acceptance/Beads and report C4. Physical Quest timing remains a separate limitation. Intentional changes committed/pushed; completed Beads closed only when their scope is satisfied.
6. PENDING — resume AR after the urgent fixes are republished.

## Confirmed diagnosis and evidence

### Home
Play cancels the presong calibration owner but retains valid measured setup. The old Results poll clears its request key and then mistakes saved completion for a live request, starting setup again and revoking completion. The correct Home guard consequently redirects. The fix releases that request explicitly and polls only an actual requested owner outside setup; it does not make native tracking/freshness true.

Source/tests: src/integration/app.js, test/integration-calibration-app.test.js, commit738522c0. Diagnosis: .tmp/daily-home-diagnosis.md; red/green TAP files .tmp/daily-home-before.tap and daily-home-after.tap.

Installed baseline: .tmp/014-dec8-installed-admin-before-r2.log, actual run .tmp/integration-e2e/public-20261208-215519/. Exact daily daily-2026-12-08 maps5270/2e9e/26f6/4a2a. All four results say completed; native Home fails. Original XR session/world retained. Six owned actors were deleted and verified; no actor is currently live.

### Loading
Fresh exact installed initial-load profile is22.24 seconds. A real353ms product task runs content validateRuntimePackage through clone, canonical hash and private-evidence walks. Another214ms task prepares renderer pools/shaders. Those are the approved repair boundaries; outer assembly yields alone cannot split them.

The largest1174/1156ms tasks are DIFFERENT: IWER's simulated framebuffer clear calls native WebGL getParameter. Those waits consume16.828/~21.750 seconds of sampled time. They do not prove the physical Quest cause. Do not remove emulator clearing, suppress validation, or mislabel aggregate sliced work as one block. The old authoring scheduler already uses real task slices. C4 has been asked for a physical headset trace if available.

Exact mapped analysis: .tmp/daily-xr-fresh-admin-profile-findings.md. Current capture: .tmp/integration-e2e/public-20261208-215519/workout-entitlements-admin-on-vr-today-2026-12-08-loading.json and matching .cpuprofile. This first capture predates XRManager timing: its frame gaps are window RAF, NOT XR frame gaps. The newest driver separately records real app/XRManager updates and window RAF for the next spawn. Source-only driver checks47/47 passed before its small Boxing extension.

### Account loading
Authenticated map5270 package GET returned200,5.428MB and five packages. Genuine admin selected the real API daily, loaded its actual package/audio and completed all four songs in Flow. This does not explain Derrick's failure or exclude his saved choices/cache. Do not claim the account defect fixed without matching its cause or reporting the unreproduced boundary honestly.

## AR hold and approved supplier exception

AR HOST SOURCE/TESTS remain scoped-stashed at e19a191b07c66d51f6ae1e46d4e3a7579133c8a3 (Lead467 AR xp5kw held for C4 Dec8 urgent daily P0). Do not restore the stash during this P0. UI remains e4f9; no new AR controls are exposed.

C4 explicitly approved at17:10 ET a renderer warm-up fix atop C19's e04670d/714cc5d branch and intake of its passive AR APIs. Those APIs are inert without the held host wiring. This is a narrow exception to the original baseline-only supplier hold, not permission to publish AR host behavior. Retain the separate AR plan and its pending acceptance rows.

## Acceptance ownership

The live acceptance tracker belongs to this session. Keep all96 prior required rows and the three added keys p0-dec8-admin-daily, p0-dec8-xr-loading-stalls and p0-dec8-completed-home. No scope reduction. Latest revision1421076 records the installed baseline Home FAIL; admin/performance remain pending. Historical7/99 baseline passes are not acceptance of these three or held AR. Do not copy this into another live matrix.

Actual screenshots and functional results must refer to their real tested build. A built/source-only pass is not installed acceptance. Software IWER is not physical Quest performance, comfort or golden acceptance. No existing250ms or fidelity requirement is waived.

## Hardware and exact continuation

C4 Spark-a9d6 delegation lasts through23:00 ET: verified dgx-spark-a, CPUs8–15,16GiB, CPU/software, ONE browser. NEVER browser on pico. Preserve C4 claim. Use unique bounded systemd units and full owned cleanup; credentials stay on pico.

- Installed Flow858 and Boxing889 are settled/collected:55/56 and56/57, solely Home assertion. Both genuinely complete all four songs; each six-actor set fully deleted and verified. First helper850 failed before returning fixtures without an AWS default profile; use approved AWS_PROFILE=aerobeat. Never print raw tokens/SDK errors.
- Browser r1/840 and r2/888 are stopped and collected exit0; units not-found/inactive and cgroups absent. R2 actual memory17179869184 and effective CPUs8–15 were verified. No borrowed process was stopped.
- Sole browser now r3, job911, unit aerobeat-lead467-daily-dec8-r3, started17:48 ET with the same16GiB/CPUs8–15/RuntimeMaxSec2400. Its deadline is about18:28 ET. Retrieve NEW WS endpoint from911 output via existing local9239 forward841; do not reuse a stopped endpoint. Verify r3 effective cgroup before its final candidate run. Restart before any full run that cannot finish safely within its lifetime.
- Current actual job913 probes OLD installed returning-admin activation using --returning-prelude and existing --daily-completion-timeout-ms=60000. This intentionally bounds the diagnostic after observing first activation; it CANNOT pass full-natural acceptance. Six genuine owned actors are live until its finally DELETE/me. Do not create a second browser/context or conflate a timed-out song with the reported CTA no-op. Next final candidate uses default full completion timeout.
- Candidate server864 serves dist-dec8-daily-p0 on pico5187. Build902 passed with Home+content4b3+rendererf1 but BEFORE the Preview CTA patch. Rebuild final after worker9b commit. No candidate browser has opened it. Reverse forward874 maps Spark5173 to pico5187; remote exact entry HTTP200 verified. Use http://localhost:5173/review/integration/ for API CORS; preserve existing public CSP.
- Intake check904 failed old two pinned literals; updated only those literals. Check905 then exposed564 packed review files under six retained dist-* roots. Added one .npmignore dist-*/ pattern; no artifacts deleted and no runtime gate loosened. Unchanged exact-root check912 now passes. All three jobs collected.
- Native timer schedule-1 remains armed hourly; goal213 active. Memory search17:41 could not write its private audit on read-only filesystem; stopped without a workaround. Repo/Beads remain authoritative and no product decision depends on unavailable memory.
- NEVER run full npm check on pico: its check:console unconditionally launches Chromium locally. Parent interrupted worker9b17:50 after a report suggested that command and requested exact own-job/browser reconciliation; no matching local console-validator process was present17:51. Continue source-only checks; real browser/console observation belongs solely to approved Spark. This is a hardware restriction, not a waived console result.

Next: collect suppliers, inspect their scoped diffs/test results, update exact pins and snapshots, build final candidate, then run newest existing driver on the sole fresh browser. Preserve foreign .plans/2026-12-05-013-quest-check.md, :memory:.ses and retained unrelated dist outputs. Evidence cleanup freeze remains in force, including deferred height cleanup.

## References and documentation

README.md; .plans/2026-12-08-ar-surroundings-host.md; existing scripts/e2e-integration.mjs, scripts/workout-account-fixture.mjs and scripts/release/publish.sh. Supplier Beads/plans remain in their owning Git repositories. Correct behavior/limits in the README before publication; defer unrelated documentation cleanup. Report only confirmed causes, real decisions or ready/complete milestones to C4.
