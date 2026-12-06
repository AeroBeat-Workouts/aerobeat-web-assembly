# Actual12 Flow startup diagnosis — source read-only

December6,11:02ET. Owner4dd; Bead aerobeat-web-assembly-zffk.3.69.23 claimed in_progress. Plan014. No product/test/control or consumed artifact edits, no live calls or source execution.

## Exact observed failure

Search mapping repair worked in the real build: consumed12 reaches Preview with `beatsaver:7A@9229bf2250abc36c0601c3fed485a17b8626e5a1`, same app/root/camera/rig/theme/game, and native Flow/Workout target IDs consumed. The terminal result is `failedStage`/`failedWaitLabel: genuine native Flow playing with real audio clock`, `failure: Error: genuine native Flow playing with real audio clock`, pageErrorCount0, networkViolations[] (result7854–7893).

I personally inspected `.tmp/m14s12/product/99-failure-canvas.png`. It shows the genuine **Up next / Song1of1 / Derezzed** Between screen, **Couldn't load the next song.**, and enabled Retry / Skip song / Exit workout. This is a caught preparation/startup failure, not just a strict playing predicate overlooking successful gameplay. No Retry/Skip was performed.

Preview sample34767.7ms is menu/Preview, guest, stale native tracking. The final unique route transition at39715.3ms is Between with cv.runningfalse,42submitted/41pose/122dropped; failure at160074.3ms remains Between/game, same identities, same stopped capture counters (result3258–3390,7577–7670). Native body state remains calibrated/countdown with stale>=750ms evidence; no new native playing/audio observation was saved. The history is route/calibration/capture data, NOT audio/session/package/preparation history. Unique relevant states are Preview→Between, and no Playing state. Earlier measured/restored Home and tracking-loss/recovery remain genuine, but do not prove workout readiness.

Correction to a relayed summary: vendorTelemetryBlocked is NOT empty in this file. It contains one expected blocked odml.pa.googleapis.com POST at7860–7866. Network violations remain empty. There is no evidence that telemetry blocking caused the workout failure.

## Expected behavior

Normal free Flow must obtain a real playable package, start normal hosted native Play in the same world, establish fresh native tracking through the existing criteria, reach actual session/audio playing, and advance actual audio over one second in the same session. Keep750ms freshness,2second holds, all native readiness and identity checks unchanged. A failure must remain actionable; current Retry/Skip/Exit recovery is actually visible.

## Execution path and causal boundary

1. Preview Workout calls ordinary startRun (`src/integration/app.js:1330–1347`). It captures immutable choices, admits free baseline Flow, closes completed setup through `game.cancelBodyCalibration`, applies normal playlist theme policy, creates run and calls playSong. It did pass the initial setup/menu gate: observed mode is game with Between.
2. `playSong:1371–1390` creates the owned preparation, sets modegame, stops the menu camera and immediately mounts genuine Between during all awaits. Thus cv.runningfalse after this boundary is **expected handoff behavior**, not proof that the calibration algorithm broke.
3. Baseline Flow/lanesOff uses no selected generation extension (`run-recipe.js:26–32`). `nextSong.take` invokes app100–110: ordinary API package preparation if applicable, then actual `game.prepareBeatSaverById(map.id, options)` fallback if no package. Guest normal path skips POST picks (`api-content.js:388–411`). Errors/denials must not be invented from an empty networkViolations list: ordinary GET status/body were not retained.
4. Once a selection exists, app1430–1440 applies the native authored selector (baseline clears it), then calls actual `game.playInHosted(...,{purpose:'play',awaitReady:true,signal,onProgress})`.
5. Native `src/index.js:3431–3484` attaches host, selects actual package, settles playable selection, calls startSession, and awaits countdown/playing via awaitHostedGameplayReady3491–3520. Normal startSession944–1127 can wait on adaptive/library/audio/configuration/knee-content/media operations BEFORE it starts CV at1093. Therefore no resumed CV does not uniquely identify package failure vs a pre-CV native startup wait/error.
6. All of this shares `createSongPreparation`'s120000ms whole-operation deadline (`song-preparation.js:5,29–49`). Any ordinary rejection aborts its operation with the actual error as `signal.reason`; a deadline abort uses TimeoutError("Song preparation timed out").
7. App1417–1422 catches an owned error, marks preparation.status='error', and displays **Couldn't load the next song.** (refreshSongPreparation371–384). That exact error view is observed. The caught error details are not rendered; they remain in operation.signal.reason, and native errors may also be in game.getSnapshot().error.
8. Driver340–345 only saves readWorkout when the strict playing predicate succeeds. It failed its initial120000ms wait. Catch360–362 saves readStatus, screenshot and calibration/click witnesses, **not readWorkout, run.preparation.phase, operation.signal.reason, native error or authoring result**. Thus the consumed artifact cannot locate the exact throwing/stalled substage.

## Most likely root cause / conclusion

**Established causal boundary: the real owned song preparation/native-start operation rejected (or was aborted) before completing hosted readiness. The app caught it and entered actual Between recovery.** This is not a pageerror, Search mapping regression, free-music UI gate, successful Flow hidden by a route-only driver bug, or an evidenced need to weaken calibration.

**The exact underlying cause is NOT established from retained12 evidence.** The screenshot proves error status, but neither its phase nor abort reason was saved. The approximately120second interval from entering Between to failure is consistent with the whole-operation timeout, but does not prove timeout: an earlier ordinary error could leave the same screen while the driver waits out its own120seconds. Both deadlines are120seconds. Do not claim the observed failure proves a timeout or package denial.

## Ranked hypotheses

1. An ordinary package/import/native-start operation failed or stalled and was caught by playSong. High confidence at this broad boundary; exact substage unknown. The real error recovery canvas and modegame support it. Model/gameplay asset reads at local HTTP log59–74 show conversion workers and further models were requested around10:53:10–14; they do not prove import/package success or native start commit.
2. Whole-operation120second deadline expired in a pre-CV native/library/audio/selection stage. Timing is consistent and final capture never resumed. Missing phase/reason prevents distinguishing this from an earlier rejection.
3. Package acquisition/conversion/import rejection or stale lifecycle ownership. Possible through ordinary API/fallback/import chain; no actual external GET status, authoring error or operation abort reason retained. networkViolations[] does NOT mean package GET succeeded.
4. Native camera/model/readiness failure. Possible if it started and rolled back before the sparse witness captured it. Final CVfalse alone does not prove it; menu calibration cancellation intentionally stops it. No actual playback input/session snapshot retained.
5. Sustained slow inference preventing750ms freshness. Recorded inference/estimate near640/710ms is relevant performance context but insufficient: native capture was stopped, and exact startup phase is missing. Do not change freshness/hold/calibration thresholds based on this.
6. Driver's realPlaying conjunction alone is wrong. Contradicted as sole cause by actual preparation error screen. A later identity/predicate issue remains possible only after the preparation failure is corrected.

## Why prior fixes did not solve this

The .69.21 normalized Search mapping fix did solve its actual boundary; consumed12 proves Preview, correct canonical IDs and same world. It was not designed to fix song preparation. The prior saved-return same-sample driver fix also precedes this stage and genuinely passed. Neither should be reverted or described as an ineffective attempt at this new failure. Existing source tests prove synthetic paths, not real package/media readiness in this runtime.

## Unknowns and precise missing diagnostic

The most valuable missing observation is a **single bounded failure snapshot from existing getters**, not more repeated calibration frames:

- `state.run.preparation`: status, phase, loadedBytes/totalBytes; operation.signal.aborted and bounded signal.reason name/message/code, without private URLs/tokens.
- `game.getSnapshot().error` and bounded public services.authoring state/errorCode/errorMessage, content package/selectedVariant identity, gameplay session state/purpose/package and audio state. The existing public getSnapshot implementation is index2407–2428; it already aggregates these owners. Do not dump the whole object or raw profiles.
- Existing driver readWorkout105–125 at failure: exact package/contentPackage equality, native mode/ruleset, sessionStartRequested/hosted truth, session state and real audio clock. Currently invoked repeatedly but no nonpassing observations are retained.

A phase of package/audio/import vs Applying prepared chart vs host-attach/selection-settling/session-start/camera-acquisition/video-readiness/tracking-model/body-readiness would immediately distinguish the hypotheses. TimeoutError versus an ordinary import/content/native error would identify the error owner. These values were not saved in12 and cannot be recovered by rereading its duplicated scalar frames. Do not reconnect to recover them; consumed12 is immutable.

## Minimal reproduction

Existing observed reproduction is the consumed12 genuine guest journey: saved-return native Home→real Daft Punk Search→map7A/latest version→Preview→baseline Flow Workout→Between error instead of playing. Exact deterministic local failure conditions are unknown without the missing phase/error. A synthetic test injecting a preparation failure would only reconfirm existing recovery logic; it would not reproduce this actual cause and is not useful as another proof layer.

## Proposed distinguishing verification

No source counterexample or runtime call has been executed. Before a product repair, Root should obtain/authorize the minimal bounded failure capture above in a separately approved NEXT driver; leave12 unchanged. First check any already-retained native/public error payload outside this result if Root has one. If none exists, there is no sound targeted product fix yet. Capture last nonplaying state only when phase/state changes or at failure, not every frame. Keep strict playing/audio/native identity checks exactly as-is.

- Timeout at session-start with CV never restarted: inspect the exact native awaited lifecycle/configuration/content/audio owner.
- Package/import error with concrete code: fix that actual producer/consumer boundary, preserving server admission and fallback rules.
- Body-readiness after CV restart with concrete input states: investigate native input scheduling/ownership, not numerical threshold relaxation.

## Recommended smallest fix

**No product edit recommended yet.** There is insufficient causal evidence for a specific safe repair. The smallest justified next change, if Root approves, is to retain a bounded existing-owner failure observation in the future driver, not a new product framework/guard or another blind live retry. Root owns source13/next window decision; no promise to meet latest11:15 without a demonstrated repair. No claim of a new window if that time is missed.

## Debugging record

```text
Problem: actual12 guest baseline Flow did not reach native playing/audio.
Observed symptom: native Workout consumed; actual Between canvas says Couldn't load the next song with Retry/Skip/Exit; pageerror0, forbidden-network0.
Root cause: owned preparation/native-start rejection established; underlying stage/error unknown because failure payload was not retained.
Evidence: result3258–3390,7577–7670,7854–7893; actual99-failure-canvas; app1371–1422; song-preparation29–49; driver340–362.
Failed approaches: none for this new error; previous Search/saved-return repairs actually passed their own boundaries.
Corrective action: no product edit; obtain bounded existing phase/signal reason/native error/authoring/content/session/audio observation in a separately approved future driver.
Verification test: distinguish package/import vs pre-CV native startup vs actual body-readiness using exact owner error and last phase; retain strict actual playing/audio acceptance.
Related files/components: app.js, api-content.js, next-song.js, song-preparation.js, run-recipe.js, native src/index.js, future driver.
Remaining uncertainty: exact caught error, last preparation phase, native session/package/audio state, external GET/import result, whether timeout occurred.
```

Only this requested diagnosis was written. No source/test/control/build/backend/consumed4–12 changes, browser/reconnect/SDKlive/network/SSH/API/account/Git operation, test execution or threshold weakening occurred.

## Actual13 resolves the missing cause — December6,11:59ET, before product edits

Actual13 `.tmp/m14s13/product/014-smoke13-result.json:2342–2371` retains: preparation error at **host-attach**, actual operation signal Error **Downloaded difficulty is unavailable**, native same message/code assembly_error, authoring complete without authoring error, hostedfalse, no content/package, audioidle/false/zero. This is an ordinary exact-selection failure, not a timeout or an observed CV readiness failure. Product8a was unchanged; the approved getter capture revealed the error. Earlier actual12 could not distinguish this; no speculative repair was attempted then.

### Proven consumer contract violation

- This exact error occurs only at native `requestLibrarySelection`, index5523–5526, when `librarySelectionTarget(this.libraryView.collections, exactCollectionId, exactPackageId)` cannot find the requested downloaded pair. The guard is correct and must remain.
- Native `prepareBeatSaverById`2146–2168 passes `deferSelection:true` to conversion. `convertAcquired`2639–2643 validates the actual persisted default package/provenance and RETURNS WITHOUT refreshing/publishing the library. It intentionally leaves active/outgoing content untouched. Its returned pair is real persisted identity, not an instruction to choose another package.
- App100–110 uses this native fallback after a baseline API package miss. `createNextSongPreparation.take`97–111 calls the consume/refresh callback ONLY if `current.background` is true. A first foreground Workout creates current.backgroundfalse at89; the foreground fallback therefore never refreshes the library.
- App's API package importer normally refreshes foreground imports (package-import-client29); native fallback intentionally does not. This difference is the missed integration contract. Background fallback already works through app111–112's consume callback; selected generation must not fall back at all.
- `playInHosted`3441 treats the returned pair as `wanted`; its library refresh3461 is ONLY inside the `if(map)` import branch, not the wanted branch. It attaches the host, emits host-attach, then immediately calls requestLibrarySelection3465 against the old visible library. The actual13 phase/error match this path exactly. Authoring can be complete and storage valid while the visible library is stale. Host failure then rolls back, leaving no session package/audio and the app's normal Between error UI.

Ownership: app fallback consumer and native facade are owned source; no supplier/backend defect is needed. Keep all SDK persistence validation and exact downloaded-pair guard. Do not refresh/select during background preparation, silently choose any difficulty, change provider/version, retry, extend deadlines, or change calibration.

### Focused RED verification before repair

Extend the existing real-SDK fixture in `test/native-continuation-feedback.test.js` (existing retained local archive, actual inspect/hash/authoring/memory persistence/profile). Execute the actual app nextSong binding, actual deferred native preparation, actual unselected library refresh and exact native requestLibrarySelection guard. Initial library is empty/outgoing. With old app, foreground fallback returns a genuinely persisted pair but the native guard rejects **Downloaded difficulty is unavailable**. The same test must pass after the smallest app repair, with the returned exact collection/package unchanged and wrong package/difficulty still rejected. Controlled vendor acquisition and terminal selection ports are source-test boundaries, not live/installed acceptance. Record the observed RED result below before editing app.js.

### Observed RED, before product edit —12:00ET

Command: `node --test --test-name-pattern='native fallback prepares the actual persisted identity' test/native-continuation-feedback.test.js`. Actual EXIT1,0pass/1fail/0skip,3471.982856ms; test body3379.050569ms. Failure is precisely **Downloaded difficulty is unavailable** from the ACTUAL extracted native requestLibrarySelection method, after actual SDK authoring persisted the same collection/package and the old app foreground binding returned it without refreshing. Log `.tmp/014-flow23-red.log`. This distinguishes stale consumer publication from missing/corrupt producer output or calibration/media. No product source edits had been made at this RED.

### Recommended minimal product repair

Only after RED: in app's native fallback branch await `prepareBeatSaverById`, then for `!options.background` await the existing `refreshLibrary(undefined,{autoSelect:false,preparedSelection:selection})` before returning that same selection. Background retains its existing consume-time refresh; API foreground importer is unchanged. No new framework or API. Next genuine native Flow/audio case remains Root-owned.

### Repair and verification —12:02ET

Product diff is ONLY `src/integration/app.js` native fallback: store actual prepared pair, foreground-only unselected refresh using that pair, return it unchanged. Background and API paths are unchanged. Native exact-pair guard, provider/version/difficulty selection, conversion/persistence/provenance validation, all calibration/clock/native deadlines and scene ownership are unchanged. App SHA256 `89684f5c6721e0f79653f1e3068c9f862066665702cc86ac4a51a3a2cf4d1d6e`.

- Same focused real-SDK regression GREEN:1pass/0fail/0skip,3695.911578ms; actual native guard accepts the unchanged persisted pair after publication and still rejects wrong package and wrong collection. `.tmp/014-flow23-green.log`.
- Actual app foreground baseline unit coverage added for both knees choices; existing background tests require no outgoing publication and one consume refresh. Existing selected-workout tests retain no-fallback behavior. The real-SDK fixture executes production native refresh/readback/normalization and production requestLibrarySelection guard; its final activation port is controlled and is NOT an installed workout proof.
- Syntax app/test passed. Affected command `node --test test/native-continuation-feedback.test.js test/integration-next-song.test.js test/integration-next-song-recipe.test.js test/integration-run-recipe.test.js test/integration-song-preparation.test.js test/integration-package-import-worker.test.js test/integration-search-app.test.js`:199pass/0fail/0skip/0cancel,8007.034186ms, EXIT0. `.tmp/014-menu-flow23-tests.log`.
- Normal owned build `./node_modules/.bin/vite build --config vite.integration.config.js --outDir .tmp/014-menu-flow23-dist`: EXIT0,1500modules,4.02seconds. Entry `assets/integration-DXaO1TUq.js`; `.tmp/014-menu-flow23-build.log`. Existing browser-external worker_threads/chunk-size warnings only. This is a fresh owned local build, NOT a change/rebuild of frozen13 or installed/native Flow acceptance.
- Changed existing tests: `test/native-continuation-feedback.test.js` extends its retained actual SDK/archive fixture through the actual app foreground composition and native exact-pair guard; `test/integration-next-song-recipe.test.js` covers both baseline knees choices.
- No supplier/package/backend/accounts/control/helper/old-proof/pin/frozen4–13 changes or live SDK/API/browser/native call. No extra worker/auditor/framework. Both local jobs1936/1937 collected EXIT0. No outstanding jobs. Root owns QA, new case14, ResourceGO and native invocation.

```text
Problem: actual13 ordinary foreground Flow failed after host attachment.
Observed symptom: Error Downloaded difficulty is unavailable; authoring complete; no package/audio startup.
Root cause: native fallback deliberately defers library publication, but app refreshed only background consumption, not first foreground fallback. Hosted exact-selection guard sees stale visible library.
Evidence: actual13 owner2342–2371; app100–112; next-song89–110; index2146–2168,2643,3441–3465,5523–5526; real SDK RED exact same error.
Failed approaches: no speculative product repairs;13 getter capture correctly resolved12's diagnostic gap.
Corrective action: foreground-only publish exact prepared pair before hosted Play; unchanged background/API paths and native guards.
Verification test: real SDK focused RED0/1→GREEN1/1;199 affected tests pass; fresh normal owned build EXIT0.
Related files/components: app.js; native-continuation-feedback.test.js; integration-next-song-recipe.test.js; existing next-song/native SDK contract.
Remaining uncertainty: actual native Flow/audio after this source repair remains unverified; Root case14 required. No release/golden/physical claim.
```
