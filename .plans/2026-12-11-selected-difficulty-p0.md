# P0 selected difficulty diagnosis (.23)

Parent plan: `.plans/2026-12-11-shared-screens-release-candidate.md`. Bead `aerobeat-web-assembly-0ruxr.23`; session-a841a042-9424-4e8c-8318-91e274d87cd0. Parent467 owns integration/movie/latest-game acceptance; app.js belongs9f and index.js belongs a6. This record does not close the Bead or duplicate its acceptance tracker.

## Exact observed failure and expected behavior

Derrick's relayed Quest3 latest-game17:17 report: every mode/modifier plays Easy even when Expert+ is selected. This lane has not personally reproduced that runtime. A captured manual value5 must select the genuine ExpertPlus package/events for the incoming song. Missing requested difficulty must fail, never silently substitute Easy; original audio and all normal validation stay unchanged.

## Execution path and demonstrated cause

Frozen source190ff7b6: public Preview emits auto/1..5; preview-v2 forwards the value into vertical.difficulty. workoutPreparationSnapshot freezes it; playSong1676 calls setAthleteDifficulty, whose existing mapping is5→fixed ExpertPlus. No paid coercion occurs.

However app.js114 does not pass that captured difficulty into API/native preparation. prepareConvertedSong chooses entries[0].packageId, not the fixed entry. The original-audio worker preserves bundle order. applyRunAuthoredSelection binds that incoming package for Mixed/lane90/360. Native startSession1034 intentionally skips adaptive planning when the authored package matches; configureAuthoredTransitionGameplay binds that package's actual resolved events. Therefore an Easy-first family deterministically serves Easy for these authored profiles. This is an actual selection hole, not merely a stale HUD label. The relevant source bodies remained unchanged between190ff and the concurrently observed c72aa772; other owners are editing app/index and line numbers can move.

## Alternatives and unknowns

Ordinary Flow/Boxing+lanesOff clears authored selection and does run prepareAdaptiveSong. Its fixed plan selects the exact difficulty or throws fixed_difficulty_unavailable; selectLibraryPackage loads the requested memory entry. No ordinary-Off overwrite or downgrade has been demonstrated. Real frozen settings, incoming difficulty/package bindings, native session.packageId/content.packageId and served difficulty/events must discriminate: wrong upstream value, wrong-labeled actual package, or different actual profile/runtime. Do not claim the authored defect explains every reported case. A post-capture setAthleteApi(null) race is possible in principle but no actual caller/race was found; forced runner override defaults null. Neither is an established cause.

## Previous fixes and minimal reproduction

No .23 product fix has previously been attempted in this lane. Existing free-manual regression stops after facade/frozen settings, before incoming package/native authored selection. Minimal source reproduction: capture5, prepare an Easy-first five-ID family, bind Mixed/lane authored selection, inspect the returned/current native package. Current code returns/binds first Easy regardless of5. Ordinary fixed planning is the contrasting path, not a proven reproduction.

## Proposed verification and smallest correction

Exercise the actual captured settings/preparation DTO and initial family selection, then authored binding. Values1..5 must select exactly their own distinct IDs; auto retains its existing policy; missing ExpertPlus rejects. Keep full family order, complete Content validation, original bytes/hash and after-playing-only cache. Confirm actual native judge/render package/events on Parent's new build, with real IWER movie, fresh review and latest E2E before DONE.

App owner9f must forward difficulty:run.settings?.difficulty in preparation and resolve cached/library starts against the same captured fixed choice. Index ownera6 must choose initial family.packageId from exact entries[].difficultyId before warming/returning/binding it. Do not remove the authored adaptive-skip safety or enable adaptive chart splices for authored profiles. This lane can own the minimal shared difficulty resolver/regression; no app/index edit without explicit handoff. No backend selector, modifier refactor, source/audio rewrite or fallback is needed.

## Owner integration bindings (index applied after explicit handoff; app remains9f)

In app.js import `effectiveAthleteDifficulty` and `initialPreparedDifficulty` from `../athlete-adaptive.js`. Replace only the preparation callback's cached early return with:

```js
if (map.library) {
  const difficulty = run.settings?.difficulty;
  if (effectiveAthleteDifficulty(difficulty).mode !== 'fixed') return map.library;
  const song = (game.libraryView?.songs ?? []).find(song => song.collectionId === map.library.collectionId);
  return Object.freeze({ ...map.library, packageId: initialPreparedDifficulty(song?.difficulties ?? [], difficulty).packageId });
}
```

Add `difficulty: run.settings?.difficulty` alongside `recipe` in the API preparation options. This keeps Auto's current cached selection, while a missing fixed library chart throws rather than selecting a substitute.

In index.js add the resolver to the existing athlete-adaptive import and, immediately after normalized entries are created:

```js
const initialEntry = initialPreparedDifficulty(entries, options.difficulty);
const family = { packageId: initialEntry.packageId, entries, bundle, song, source,
  // retain the existing remaining fields
};
```

Use `initialEntry.wrapper.package.song` instead of `entries[0].wrapper.package.song` in the existing warm-audio input. Do not reorder the family or encoded JSON; only bind the requested entry and its own song descriptor. Keep all current validation/hash/deadline/cache controls.

## Current source checks and handoff

Owned changes: resolver in athlete-adaptive.js; focused actual capture/host/API/Root/public-Content regression added to the existing integration-next-song test. It covers manual1..5, ordinary Flow/Boxing, Mixed, lanes90/360, cached fixed/Auto, immutable settings, exact public Content package, missing requested chart, unchanged received bytes/family and no pre-playing cache. It does not run a native hosted session or establish genuine original-provider playback.

Parent explicitly released SDK Node imports/focused tests and handed off only the index difficulty import/initial-entry/family-package/warm-song fields at18:04. Those narrow index changes are applied; a6's terminal, Ghost, calibration and cleanup work is unchanged.9f independently supplied the app DTO and cached-library bindings; this lane did not edit or stage app.js.

Counterfactual before app binding: actual frozen5→outgoing undefined assertion failed; the first SDK-focused run was11/12 with that sole missing-app-binding failure. After integration, focused actual SDK checks pass13/13 (`Root manual initial|captured manual difficulty|Root original next|Root adaptive memory|native.*memory`). They check all five actual receiving package IDs/hashes, matching warm source ID/hash/bytes, immutable captured settings across mode/lane DTOs, cached fixed/Auto selection, missing-chart refusal, original-source Audio token/control and cache exclusions. Existing free-manual, athlete-adaptive and hosted-HUD suites pass63/63. Source-only total76 passing checks; none establish installed/native movie acceptance. A temporary invalid test metadata experiment was rejected by Content and removed; current tests use the existing valid fixture unchanged.

No Vite/config/archive/build/browser/actors/cloud/model/pin staging was run. Parent still owns genuine runtime capture: compare chosen packet/Info difficulty and package/map hash, actual content/session package IDs, selected variant/map hash, served difficulty and HUD level in the same run. Ordinary-Off behavior remains an explicit evidence gap. Actual IWER video, fresh artifact review and latest E2E remain mandatory before closing .23.

## Debugging record

Problem: captured fixed difficulty is omitted from initial preparation selection.
Observed symptom: relayed all-mode Easy report; source-proven authored first-package selection.
Root cause: preparation defaults to first entry while authored starts bypass the later fixed planner.
Evidence: app114/1676; index initial-family selection/startSession1034; run-recipe authored binding; actual native configuration path.
Failed approaches: none; no speculative product edits.
Corrective action: preserve captured fixed difficulty through DTO and exact initial entry selection.
Verification test: actual DTO/five-ID family/authored binding plus missing-chart refusal; Parent native movie and latest E2E still required.
Related components: preview-v2, app, API preparation, athlete-adaptive, prepareConvertedSong, authored native start.
Remaining uncertainty: ordinary-Off report and actual failing packet/profile/runtime; no installed acceptance from source tests.
