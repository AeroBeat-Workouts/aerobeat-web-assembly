# Latest-game Ea E2E failure diagnosis — existing traces only

## Exact observed failure and expected behavior

Run `/home/derrick/.cache/aerobeat-latest/runs/20261211-195532-game` has six existing attempts: game-vr[-retry], game-flat[-retry], game-webcam[-retry]. All metrics identify Root ea08992b+, UI8f16fa5 and test ea08992b. Both VR attempts fail `round5-first-vertical native part daily is ready`; all four camera attempts fail `exact-generation native Continue reaches Home`. No new run, browser, SDK import, build or code edit was used for this diagnosis. Current driver and checkpoint witness have no Git diff from ea08992b.

Expected: native measured calibration, exact-generation trusted consumption and real visible Home; then activate the exact current API Daily tile via its real native target. A route string alone is insufficient. Existing failure PNGs for all six attempts were inspected: every one visibly renders common Home with Heavy Metal Friday. No video exists, and these observations do not establish later Workout or physical calibration acceptance.

## Execution path and leading causes

### Four camera failures: strict observer schema mismatch

Driver e2e-integration.mjs3916–3939 captures Next camera-continue#23 and a different final Continue camera-continue#32. The passive measured record has actual source=webcam/status=measured/fresh=true/tracking=true and native calibrationId. Native JSON shows a trusted native-canvas click on #32 with live=true, blocked=false, disabled=false, show=1, want=1, consumed=null, followed by the NEXT native state frame with consumed=#32, route=home and the same still-live/nonblocked/nondisabled retiring part (want0/removing=true/flash1). This is native input evidence plus pixels, not a Home-route inference.

Exact click→consumption pairs (ms/frame) from each rayEvents array:

| Attempt | Trusted click | Native consumed #32/Home |
|---|---|---|
| game-flat |13384/frame152|13434/frame153|
| game-flat-retry |12761/frame139|12805/frame140|
| game-webcam |13802/frame150|13854/frame151|
| game-webcam-retry |13598/frame151|13646/frame152|

All click/native part records omit `hidden`: the runtime property is undefined, not false. Driver3733 requires `part.hidden === false` to latch clickPress. Consequently clickPress never latches; onState3827 records input:null, and attempt.consumed remains false even though nativeConsumption.currentHold.consumedTargetId is #32. Witness round5-checkpoint-witness.mjs12/23 independently requires hidden===false, and its click-consumed branch17 requires input=click, so it cannot accept these traces. Runtime selection uses !p.hidden elsewhere; this observer alone incorrectly treats an optional absent hidden flag as hidden/unknown despite the part being actually eligible and consumed.

Actual product path is hands.js314–323: native canvas click hit → state.consumed=hit → hit.onSelect('click') → emit(). App finishCalibrationSetup958–975 checks complete/not busy and real saved geometry, disables capture and shows Home. The evidence is consistent with that real callback and not a failed calibration/Continue path. Do NOT weaken app calibration or generation gates.

### Two VR failures: retired target key

VR logs explicitly pass genuine L/R squeeze measurement/release, trigger Continue, real Home/content and same app/camera/root/rig/theme. They then call the general first-vertical selector at driver4179 with literal `daily`. Current common Home uses public playlist tiles, not the legacy ring named daily in round5-primary.js79. The common Home tile is v2-hero with its actual playlist object; home-v2.js59–62 resolves its openPlaylist callback by exact playlist id.

This is already recognized in the SAME driver: daily journey3454–3462 locates the actual live part by `p.playlist.id === content.playlistOfTheDay.id`, records key/id/disabled, validates it against the served API Daily identity, then calls the ordinary native select(key). General first-vertical still uses the retired key. Visible Heavy Metal Friday Home in both VR failure PNGs corroborates selector mismatch, not absent content or failed Continue. Native JSON does not enumerate all Home parts, so the precise served part id is not claimed from the PNG alone.

## Alternatives, earlier attempts and unknowns

1. Product calibration/save/Continue failure: contradicted for these attempts by measured native record, exact same-generation consumption, flash/retirement, Home pixels and VR real-content check. Sticky/lowered-arms policy is not a reason to remove strict test measurement requirements.
2. Input dispatch timing: less likely as the primary cause. hands emits synchronously after callback and the exact dispatch/next-state pair survives; a known failed hidden check already explains the absent click latch. Check with an actual observer regression after boolean normalization before changing timing logic.
3. Missing Daily/network problem: contradicted by both VR real-content passes and Heavy Metal Friday pixels. No alternate content/audio is justified.
4. The existing retry repeats deterministic driver assumptions; it is not corrective product evidence. No fix was attempted in this lane.

Unknowns: corrected-driver downstream first-vertical paths may expose other obsolete keys; this report does not certify them. No fresh candidate/UIc5 browser proof or physical headset evidence follows. The served UI8f source tree was not independently rehydrated while Parent prepares snapshots; current local Home source plus the driver's pre-existing exact-Daily selector support the targeted diagnosis.

## Minimal reproduction, verification and recommended fix

No new reproduction needed: the six existing traces reproduce both failures twice per journey. Parent can first add an SDK-free regression that replays the existing four native JSON traces through the witness and tests the actual click-latch eligibility predicate. Match the native Part optional-hidden contract at observer ingress: record `hidden: Boolean(p.hidden)` consistently for click and state parts, before both click eligibility and witness. Keep witness hidden===false, exact generation, trusted canvas, eligible pre-click, subsequent same-id native consumption, monotonic frame/time and retirement rules strict. Do not simply accept route=home or set input=click in recorded traces. Negative cases must reject hidden=true, wrong id, disabled/blocked, untrusted click and no native consumption. Include a real dispatcher/optional-hidden regression to prove clickPress and resulting input:click are produced, not only a manually decorated event array.

For Daily, reuse the existing3454–3462 exact-API-playlist native target lookup in first-vertical4179; no product alias or private callback invocation. Preserve its readiness/release/hold/dwell guards. Fail if no matching enabled real tile exists. Then Parent's next authorized normal latest-game pipeline exercises real native activation; no retry or browser action is authorized by this diagnosis itself.

## Debugging record

Problem: latest Ea pipeline has three repeated journey failures.
Observed symptom: four camera witness failures and two VR Daily-key readiness failures despite visible Home.
Root cause: optional hidden field rejected by strict observer, and first-vertical retains retired daily key.
Evidence: six native JSON/metrics/log/PNG sets in the run root; driver3733/3827/3939/4179; witness12/17; existing exact-Daily lookup3454–3462; native hands314–323.
Failed approaches: existing retries repeated unchanged observer/selector; no new fix attempted.
Corrective action: Parent approved driver-only repair at20:59. Canonical boolean observer field plus exact current API tile selection implemented; no product readiness changes.
Verification test: SDK-free real trace/dispatcher regressions with negative cases, then Parent-authorized real candidate pipeline.
Related files/components: scripts/e2e-integration.mjs, scripts/round5-checkpoint-witness.mjs, src/menu/hands.js, src/integration/home-v2.js, native JSON and failure PNGs.
Remaining uncertainty: next candidate's actual downstream E2E and physical acceptance remain open.

## Approved driver-only repair result

Two observer ingress fields now serialize hidden as Boolean(p.hidden), matching the native optional flag. Strict witness source is unchanged. First-vertical Daily selection now resolves the live nonhidden nonretiring actual tile by the current API playlist id and requires an enabled tile before ordinary native select; the recommendation branch remains unchanged. No public/product/native input callbacks or readiness logic changed.

The new regression executes the actual unmodified native hands onClick body and actual driver observer in a Node VM with explicit source-boundary doubles. It failed before the ingress repair (false instead of true), then passes. No manual input:click rows are manufactured: the actual dispatcher assigns consumed, invokes its callback, emits its native state, and the actual observer derives attribution. Negative cases cover hidden=true, disabled, blocked, untrusted, foreign canvas, wrong clicked/consumed generation, missing native emission and Home without consumption. Separate actual-driver Daily lookup cases reject absent/hidden/retiring/disabled/wrong-identity tiles and distinguish the exact public tile from the legacy key and a wrong recommendation. These are source tests, not new browser acceptance or physical input.

`node --test test/round5-checkpoint-witness.test.mjs`:187 PASS,0 FAIL,0 SKIP; syntax and scoped diff checks PASS. All checks ENDED. Original six raw traces/screenshots remain private and unmodified; no raw traces or screenshots are committed and no old failed trace is relabeled PASS. No SDK import, build, archive, pin, auth, actor creation, browser or retry. Parent/872 next: authorized normal candidate latest-game E2E with this driver, retaining genuine native generation/measurement/hold/dwell and strict pulse guards. Source repair does not predict downstream legacy-key results or close .31/P0.

## Pipeline211645 diagnosis BEFORE code edits: public Preview contract boundary

### Exact observed failure and expected behavior

Run `/home/derrick/.cache/aerobeat-latest/runs/20261211-211645-game` identifies Root/driver4e58ffc6 and actual override UI687f01a3, NOT normal Root UIc5 pin. All six game-{vr,flat,webcam}[-retry] metrics/native JSON/failure PNGs were inspected. Every attempt fails `native part mode-flow is ready`. All final probes are real Preview/menu/idle. Enabled native parts are `preview-mode-flow#95` (VR) or `preview-mode-flow#109` (flat/webcam); no mode-flow exists. All PNGs show selected Flow, real Daily songs and Workout. Four camera exact-generation Continue checks now PASS. These failed traces remain failed/private/unmodified.

Expected: select the actual public native mode through real input, observe the genuine selected Preview view, and verify applied ruleset at its real application boundary. Never accept key existence or route alone.

### Execution path and root cause

Daily native selection reaches Preview at driver4191. Standard journeys have vrSmoke=false even in VR, so4192 requests legacy mode-flow. Native readiness cannot find it and fails BEFORE mode input. UI687 preview.js453 creates preview-mode-${id};465–479 invokes actions.selectMode with native part/input. Root preview-v2.js15 forwards to app1137–1141; app1140 explicitly says mode is a view choice and only Workout applies it. The standard path is incompletely migrated from legacy to shared Preview.

Read-only Git mirror comparison verified exact actual UI687 preview.js and preview-content.js match prepared files inspected here, SHA256408426b324bde5954002f9e8ae29b5eedce3874df211bf46e34f966f5b89c29e and b2a2db8de03eb624415f8bcb1321bb9ac16c8d93d1ff712d8c7b1849dc14038c. Driver has no diff from recorded4e58ffc6.

### Alternatives and previous fixes

Mode callback failure is contradicted by failure before any dispatch. Missing/disabled rendering is contradicted by six enabled exact public native parts and pixels. Prior4fd fixed earlier actual observer/Daily failures; this actual pipeline advances through both. It did not claim downstream success. No new repair has been attempted.

### Entire remaining standard path inspection and explicit STOP boundary

Read4192–4550, distinguishing optional smoke/startup branches. Direct migration mismatches:

-4195–4199 still checks legacy accent plus immediate lastGameplayRulesetId. Shared UI paints view.modes selected state; app defers applied ruleset until Workout. Merely changing the prefix would retain the wrong assertion. Current round5 QA surface exposes no Preview model snapshot; renderPreviewV2 does not forward the presenter's snapshot. No private callback/state workaround is authorized.
-4203–4232 full standard journey (not startup) requires positioned playlist-issue and old issue-back/category route. All SIX raw final probes instead contain preview-report DISABLED=true and no playlist-issue. Exact UI687 preview-content55–74 requires reportOptions and reportPlaylist, then opens a nested playlist-report presentation overlay. Root1355–1373 supplies neither public report callback/options; its legacy issue action is not mapped by preview-v2. Renaming the key would select a disabled action and cannot establish required website handoff. This is the explicit user-specified STOP boundary: different nested modal/product action contract.
-4296–4323 demands old Options route/opt-* disabled accessibility controls. Public Preview integrates modifiers/settings. Raw preview-mod-oneHanded/seated are enabled; obstacles is premium-locked. A rename would silently alter interaction and entitlement coverage, not fix an equivalent selector.
-4336 standard/startup chooses nonexistent play; all raw probes contain enabled preview-workout-cta, created by UI687 preview-content204. This simple entry mismatch is confirmed, but fixing it alone cannot solve preceding modal/selected-view contracts.
-4338–4354 expects fresh Play-time calibration despite saved setup policy. These attempts do not reach gameplay; record as unknown, not an observed failure or permission to weaken calibration.
-Later Pause/Between/Results were read. No post-Workout raw parts exist here, so no speculative key/timing changes are proposed. Optional smoke daily re-entry4469 still has daily but was not traversed; no scope expansion.

### Minimal reproduction, unknowns, verification and recommendation

Existing six attempts reproduce Setup→exact native Continue→actual Daily→public Preview→obsolete mode-flow readiness failure. No new run is needed or authorized for diagnosis. Before implementation, Parent must settle the intended genuine public Report/Options contract and selected-view observation. A new production binding or read-only observation seam is outside this driver-only assignment. After approval, test the actual driver lookup against exact native identities with wrongidentity/hidden/disabled/dead/removing negatives. Verify real mode selection after native consumption, then the ruleset at actual Workout (not before). Preserve input/generation/pulse/dwell/timing/admission. Parent/872 owns the next normal actual E2E.

Per explicit nested-modal STOP instruction, NO driver/test/product/UI code was edited; only this report appended. No aliases/skips, private callback, SDK import, build, pin, actor, browser or rerun. All read/JSON/Git calls ended; no jobs.

### Debugging record

Problem: next actual4e58/UI687 run reaches shared Preview then obsolete standard-path selectors.
Observed symptom: six mode-flow readiness failures with enabled preview-mode-flow95/109.
Root cause: incomplete legacy/shared migration, including retired pre-Workout assertion policy.
Evidence: six native/log/metric/PNG sets; exact UI687 Git objects; driver4192/4195 and public453–479, Root1137–1141.
Failed approaches: prior4fd fixed earlier boundaries only; no new repair attempted.
Corrective action: STOP at actual disabled Report/different nested-modal contract; no speculative prefix-only patch.
Verification test: settle public action/view contract; focused actual lookup guards, then Parent normal real E2E.
Related files/components: driver4192–4336, public Preview presenter/content, Root Preview bindings/selectMode.
Remaining uncertainty: approved Report/Options coverage, genuine selected-view observation and later gameplay/saved-calibration boundary.
