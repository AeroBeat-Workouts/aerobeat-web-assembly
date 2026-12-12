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
