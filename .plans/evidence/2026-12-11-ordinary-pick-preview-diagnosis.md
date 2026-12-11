# Ordinary pick and speculative Preview submission diagnosis

Owner: session-9be69ad0-0a61-4c3e-82a4-ea47c56421a7. Parent: jwr2w. Source Beads: 4utso and u79zl. Both source fixes are pushed; no further source edits are pending in this lane.

## Current outcome and authority

- `ce0ec859` prevents a second POST within one ordinary cold preparation by retaining its first real response and Location.
- `e9ace0c7` makes speculative Preview preparation read-only at the actual app caller. Preview entry and difficulty changes cannot submit generation. Real Workout promotion can submit once; cached ordinary warm preparation remains reusable.
- API source tests pass91/91; adjacent ownership/recipe/preparation tests pass163/163. These are source-only results, not a new built or installed cold-flow pass.
- The sole browser expired at07:38:32ET. Cold93 budget is consumed. C4 explicitly requires waiting before any further93 submission. No live API, model, browser, server, build or generation job was run by this bugfix lane.
- Parent owns RC3 build, native/installed acceptance, README/active plan, and the separate pending-song fixture migration (`cxt8f`). This lane did not edit that fixture.

## Diagnostic timing

The first full diagnosis was written before the first product edit to `.tmp/ordinary-pick-diagnosis.md`. The second full diagnosis was written before the second product edit to `.tmp/preview-get-only-diagnosis.md`. Both had failing existing-suite regressions before their corresponding product changes. Those original records were ignored files, not tracked evidence. This tracked consolidation was added after the source commits when Parent explicitly requested a durable evidence file. It does not claim to have been tracked before those edits.

## Exact observed failure

The actual cached5E evidence `.tmp/integration-e2e/public-20261211-121613/beatsaver-search-workout.json` records five POST requests to `/v1/picks` alternating with five package GETs (requests484–532). Parent identifies all five responses as200/DONE for the same ordinary tuple, not five distinct generations.

The actual cold93 evidence `.tmp/integration-e2e/public-20261211-122148/beatsaver-search-workout.json` records SIX POST responses202 at records244–312 and394–406. All name provider `beatsaver`, mapId `93`, via `playlist`, queued state and the SAME returned Location `/v1/requests/32bc5afb-2b6b-4bf5-85e7-2bb5289a1123`. The requests list separately contains six POSTs, with null selector. Five initial responses precede the visible GET polling sequence; the sixth occurs after polling has begun. The run genuinely detached pending at120s and failed the exact-one-initial-POST assertion125/126. Job deduplication is not a single client submission.

The source reproduction for the first defect fails before the fix with `initial signed-in pick must not be repeated on package404`, actual2 expected1. Before the second fix, three new speculative tests fail: cached Preview sends1POST instead of0; cold Preview returns an initial POST error rather than package404; selected Preview sends1POST instead of0.

## Expected behavior

Preview and difficulty changes may read and warm existing cached data, but must never enqueue or call pick. An actual Workout may submit once for a cold ordinary song and must poll only that response's real Location. After120s detachment, Cancel/re-entry must retain GET-only observation of the same job. Cached warm families remain usable. Selected-v1 profile, native readiness, CallerAbort, genuine deadline and final identity/package validation stay intact.

## Execution path

1. `refreshRound5` calls `preparePreviewSong`. A changed difficulty/settings snapshot invalidates the old owner and clears its existing slot.
2. Preview creates an owner without `purpose` and calls `nextSong.start`, which passes `background:true` to the actual app preparation callback.
3. The old app callback forwarded preparation without distinguishing speculative Preview from authorized next-song prefetch.
4. Ordinary signed-in preparation invoked the old callback. `auth.api.request` returned status/body but dropped Location and did not forward the supplied abort signal. Its app wrapper also raced a10-second timeout.
5. `prepareApiSong` discarded that response. A package404 then entered `resolveOrdinarySong` → `resolveSongJob` → another `submitPick`.
6. Repeated Preview owners repeated the first POST independently of that per-invocation fallback duplicate.
7. Actual `startRun` promotes the SAME Preview owner by assigning `purpose:'play'`. Existing `nextSong.take` reuses successful warm work or retries a failed background attempt once in the foreground. Real next-song prefetch already belongs to a playing run with `purpose:'play'`.

## Root causes and alternatives

Confirmed client defects are two separate authority/response mistakes: discarded first response within one preparation, and undifferentiated speculative Preview write authority across multiple preparations. A double Workout gesture is not required to reproduce either. Backend deduplication or launch behavior may affect server cost, but cannot explain away the recorded client POST count. Ordinary null-selector evidence does not implicate a selected-v1 mismatch.

The first correction alone could only establish one POST per invocation; it could not establish one POST across the entire Preview→Workout journey. Any broader interpretation of that first result was incorrect.

## Smallest corrections

`ce0ec859`: BeatSaver uses existing cancellable `createApiClient.submitPick`, retains its actual status/body/Location, and passes the response to the existing job resolver on404. Initial network/denial/malformed-response failures cannot authorize resubmission. Private YouTube's historical callback and upload behavior are retained.

`e9ace0c7`: the existing app callback passes `readOnly` for background work whose owner has no actual run purpose. API preparation skips speculative picks and cache-miss submission. Selected speculative preparation waits for Workout rather than bypassing its required DONE/profile validation. Ordinary cached preparation still validates/imports into the existing warm family path. Cold Preview fails into the existing foreground retry after real Workout promotion; that actual attempt submits once and polls its exact Location. Authorized playing-run prefetch is not reclassified as Preview.

Simpler alternatives were considered: request only after404 would remove historical signed-in cached activity/preparation overlap; disabling all Preview preparation would discard useful cached warming. Neither is necessary. No new registry, cache, framework, fallback, readiness injection or extra product gate was added.

## Verification and remaining uncertainty

- `.tmp/ordinary-pick-before.log`: first focused regression FAIL2POST≠1 before first product edit.
- `.tmp/preview-get-only-before.log`:3/3 speculative source regressions fail before second product edit.
- `node --test test/integration-api-content.test.js`:91/91PASS, zero skipped, final `.tmp/preview-get-only-final.log`. The tests execute the actual extracted app preparation callback with real API client/content/nextSong ownership and synthetic transport/import ports. They prove Preview entry+difficulty refresh0POST; cached family reuse0POST/no repeated import; cold same-owner Workout promotion1POST and exactLocationGET. Existing selected/private/120s-abort/resume checks remain.
- Existing next-song, next-song-recipe, song-preparation and run-recipe suites:163/163PASS, zero skipped, `.tmp/preview-get-only-adjacent.log`.
- JSDoc, public-import and component source validators plus `git diff --check`:PASS.
- The earlier broader run was255/256, not all green: the separate pending-song fixture supplied a server-final BeatSaver manifest and expected the obsolete API-audio path. The validator correctly rejected it. Parent owns its migration; this lane did not weaken validation or claim a baseline rerun.

No corrected runtime cold-flow acceptance is available. Actual installed behavior, eventual cold93 outcome, physical Quest playback, audible correctness and performance remain outside these source results. The exact-one assertion is unchanged. Parent must retain the consumed job evidence and obtain fresh C4 authority/lease before any live follow-up.

## Debugging record

Problem: repeated ordinary pick submissions before and during Workout.
Observed symptom: cached5E fivePOST; cold93 sixPOST/sameLocation; exact-one assertion fails.
Root cause: Preview refresh can submit, plus one cold preparation discarded its initial response and submitted again.
Evidence: retained real JSON, causal source path, before-fix failing existing-suite regressions.
Failed approaches: per-call fix alone did not constrain multiple speculative calls.
Corrective action: reuse first actual response; read-only Preview intent at the actual caller/API boundary.
Verification test: actual callback entry/difficulty/promotion/warm reuse plus existing API/ownership/abort/profile tests.
Related files: src/integration/api-content.js; minimal caller src/integration/app.js; test/integration-api-content.test.js.
Remaining uncertainty: corrected built/live cold flow unrun; no further submission authorized.
