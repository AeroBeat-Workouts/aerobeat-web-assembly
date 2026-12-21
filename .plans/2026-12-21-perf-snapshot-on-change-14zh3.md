# Perf 1: publish the game-state snapshot only when it changes (aerobeat-web-assembly-14zh3)

Owner: Task Lead session-e5fecb63-0a6c-4a63-ad9a-fb5b113370d9 (aerobeat/all).
Parent Bead: aerobeat-web-assembly-7ie4y (Quest 2 gameplay 90 fps). Bead: aerobeat-web-assembly-14zh3.
Repos: fix in `aerobeat-web-gameplay` on `perf/snapshot-on-change-14zh3` off `40533a3`
(test/v992w-reset-boundary, which builds on f02ccbf). Assembly branch
`perf/snapshot-on-change-14zh3` off `d474e3c4` (the 5ba9 nlib7 pin) bumps the
`@aerobeat/web-gameplay` pin in `scripts/release-fingerprint.js` to the new gameplay commit.

## Problem (re-diagnosed)

The per-frame rebuild and broadcast is in the gameplay coordinator, not the assembly HUD getter.

- `aerobeat-web-gameplay src/session-coordinator.js` `advance()` ends with `publish(null)` on
  every frame (line 794). `publish` (2545) calls `makeSnapshot(error)` (2556), which allocates a
  new frozen coordinator snapshot and **re-copies** `judgements`, `shadowJudgements`,
  `obstacleOutcomes`, `hazardOutcomes`, `chartSwaps`, and `scorePartitions` (fresh frozen
  objects each frame), re-sorts `activeEventIds` and `judgedEventIds` every frame, and rebuilds
  `kneeHandSequenceSnapshot()` (which maps every live sequence and calls
  `getKneeHandSequenceView`, allocating per hand). `publish` then calls every subscriber
  (`notify`); the assembly subscribes via `graph.gameplay.subscribe(observe)` (index.js 4144).
- Cost grows with song length because the copies are O(judgements + outcomes + ids).
- The assembly HUD getter `getHostedGameplayHudSnapshot()` is cheap (~11 ms in the Spark-D
  profile) and `syncXrHud` is ~1 ms; the full public `getSnapshot()` is on-demand only. These
  are not the 0.7 ms/frame cost and are not changed for the primary fix.

Profile evidence (Spark-D `out-hosted/j-cand-flow-expert-1/steady.cpuprofile`): `publish` and
`makeSnapshot` are not sampled by name (the build inlines/short-names them), so the Spark-D
before/after is the measure of record; `getHostedGameplayHudSnapshot` 11 ms and `syncXrHud`
1 ms confirm the HUD path is not the hot spot.

## Fix (coordinator, share unchanged snapshot parts)

In `makeSnapshot(error)` reuse the previously published frozen sub-collections whenever the
backing mutable state has not changed since that snapshot was built; rebuild only what changed.
Public shape, field order, deep equality and `Object.freeze` stay identical; judging is
untouched, so the judge golden is unaffected.

- Declare the cache and dirty flags in the coordinator closure **before** `let snapshot =
  makeSnapshot(null)` (line 237) so the initial build never hits a temporal dead zone; start
  every flag dirty so the first build allocates everything.
- Cache per collection: `judgements`, `shadowJudgements`, `obstacleOutcomes`, `hazardOutcomes`,
  `chartSwaps`, `scorePartitions`, sorted `activeEventIds`, sorted `judgedEventIds`.
- One dirty flag per collection, set at the low-level write sites (push, sort, clear, replace):
  - `judgements`: `judgements.push` in `recordJudgementAt` (~2458), `judgements.length = 0` in
    `clearRunTruth` (~2580).
  - `shadowJudgements`: `shadowJudgements.push` in `judgeShadowEvents` (~2379) and in
    `recordJudgementAt` (~2456), `shadowJudgements.length = 0` in `clearRunTruth`.
  - `obstacleOutcomes`: pushes at ~1777 (`finalizeBoxingObstacles`) and ~1850
    (`finalizeObstacles`), the sort at ~1854, `obstacleOutcomes.length = 0` in `clearRunTruth`.
    The sort at 1854 runs on every `finalizeObstacles` call even when it pushed nothing and can
    reorder Boxing outcomes appended earlier in a Mixed run, so add an `obstacleOutcomesUnsorted`
    flag: set it at both pushes, sort only when set, clear it after the sort, and invalidate the
    cache whenever the sort runs. Sorted output is unchanged.
  - `hazardOutcomes`: pushes at ~1849, ~2070, ~2088, the sort at ~2097 when `hazardOutcomesDirty`
    was true (order changes without a push), `hazardOutcomes.length = 0` in `clearRunTruth`.
  - `activeEventIds` / `judgedEventIds`: `setActiveEventIds` (~1092), `activeIds.clear()` at
    ~466, ~519, `activeIds.clear()` in `clearRunTruth`, `judgedIds.add` in
    `recordJudgementAt` (~2459), `judgedIds.clear()` in `clearRunTruth`.
  - `scorePartitions`: inside `commitPartition` (~2508–2515, including the Mixed combo carry)
    and `partitions.clear()` in `clearRunTruth`; no other caller invalidation.
  - `chartSwaps`: `applyLiveChartSwap` push (~1073), `chartSwaps.length = 0` in `clearRunTruth`
    (~2577).
- `kneeHandSequenceSnapshot()`: do not track invalidators. Return one shared frozen empty array
  when `destroyed || kneeHandSequences.size === 0` (Flow has no sequences); otherwise rebuild
  every frame as today (it depends on timeline position, sequence state, seek boundary and
  synchronization, which change during play).
- Add an internal `Symbol.for("aerobeat.web-gameplay.internal-uncached-snapshot")` hook (like the
  existing `internal-flow-slice` hook) that builds a snapshot ignoring the cache, for the test.
- A per-frame `advance` then rebuilds only the small `session`, `countdown`, `safety`,
  `hazardContact`, `authoredModePlan`/`authoredHeadingPlan`, `saberWristHistory`, `error`
  objects plus the top-level freeze, and shares the big arrays by identity.
- `publish` keeps notifying subscribers every frame (existing contract); no consumer changes
  needed. Public getters `getJudgements()`, `getObstacleOutcomes()`, `getHazardOutcomes()`,
  `getScorePartitions()` keep returning fresh copies.

## Assembly changes (small, same branch pair)

- `src/index.js` `runDisplayFrame` (~3769): `graph.gameplay.getJudgements().length` copies the
  whole judgements array per XR frame only to compare a count. Read the already-current
  `graph.gameplay.getSnapshot().judgements.length` instead; same source as the frame.
- `src/index.js` `pulseXrHits` (~5003): `graph.gameplay.getJudgements()` is a second full copy
  every XR frame; read `graph.gameplay.getSnapshot().judgements` so before/after counts use the
  same source.
- Bump the `@aerobeat/web-gameplay` pin in `scripts/release-fingerprint.js` to the new gameplay
  commit (and tree) after the gameplay branch is pushed. Verified: at d474e3c4 the assembly
  pins gameplay in `scripts/release-fingerprint.js` (package.json/lockfile use the local
  `file:.tmp/theme-snapshots/...` path, not a commit).

## New test (public API + the internal hook)

Add a coordinator regression test. After every `advance` and every other call that publishes,
deep-equal the published snapshot to the uncached build (via the internal hook), covering all
fields including `shadowJudgements`, `chartSwaps`, `activeEventIds` (which have no public
getters); also deep-compare each snapshot field to its getter (`getJudgements()`,
`getObstacleOutcomes()`, `getHazardOutcomes()`, `getScorePartitions()`). Scenarios: Flow,
Boxing obstacles, Flow-collider walls/bombs, Mixed segment cut, knee, live swap, seek, reset;
include a Mixed scenario with Boxing obstacles followed by Flow-segment obstacles. Check that
every shared collection is frozen, and that `reset`/`seekTo` followed by the same number of
judgements still rebuilds the cache. Cheaply check that removing the 1854 change makes the test
fail.

## Consumers to check (no consumer may miss an update)

- `aerobeat-web-gameplay` service `getSnapshot()` (returns the published `snapshot`), `subscribe`
  listeners (assembly `observe` in `awaitHostedGameplayReady`; app.js `next.subscribe` →
  `syncFlatGameplay`), `getJudgements()`, `getObstacleOutcomes()`, `getHazardOutcomes()`,
  `getScorePartitions()`, `snapshotForType("session_changed"|"score_changed")` →
  `gameplayTelemetry` → `emitGameEvent` → app.js `onGameEvent` → `syncFlatGameplay`.
- Assembly `getHostedGameplayHudSnapshot()` and `syncXrHud()` (unchanged; both read the current
  `gameplay.getSnapshot()` and must see the updated score/combo each frame).
- Assembly `src/integration/app.js` `flatGameView()` / `syncFlatGameplay()` / `showFlatGameplay()`
  and `renderRuntimePresentation()` (`aero-flow-hud`).
- Contracts: `aerobeat/gameplay_coordinator_snapshot` v2 shape in aerobeat-web-contracts
  (`gameplay-contracts.js`) must stay valid; no shape change.
- Tests: gameplay `scripts/validate-gameplay-session.js` (deep-equality + frozen + generation
  assertions), `scripts/validate-judge-golden.js` (6/6), assembly
  `test/hosted-gameplay-hud.test.js` (getter reads gameplay once, frozen, no root snapshot per
  frame), `test/integration-round5-host.test.js` (frame tick reads lightweight HUD once per
  frame, Playing never reads full game snapshot).

## Validation

- Gameplay: `node scripts/validate-judge-golden.js` (6/6 identical), `test:unit`, `check` on
  Spark-D with `node` directly (node at `/home/derrick/potd-4a82-eof/node`; no npm there).
- Assembly: `test:unit` and `check` on Spark-D with `node` directly.
- Spark-D IWER hosted Flow Expert JS p50/p95 before/after using the perf90 harness in
  `~/aerobeat-songprep2/perf90`, with a `/tmp` scratch copy and browser steps wrapped in
  `flock -w 180 /tmp/aerobeat-sparkd-browser.lock`. Compare late-song frames too, since the
  old cost grows with judgement count.
- Clean up the `/tmp` scratch afterward. Never run node, builds or browsers on Pico.

## Reviews

- Fresh `subagent` (anthropic, claude-opus-5-5, foreground) adversarial PLAN review before code.
  Review 1: CHANGES-REQUIRED (misdiagnosed; fix belongs in coordinator). Review 2: CHANGES-REQUIRED
  (invalidator gaps). Review 3: CHANGES-REQUIRED (obstacleOutcomes sort gap, TDZ init, test
  visibility of cached fields). Review 4: APPROVE with coding conditions:
  (1) test asserts after the call returns (listener errors are swallowed by `notify`), via
  recorded pairs or an `onListenerError` that records failures;
  (2) Mixed scenario needs Boxing obstacle IDs whose finalize order differs from code-point
  order (e.g. `obs-10` before `obs-9`) and asserts the 1854 sort changed the order;
  (3) the uncached hook is a pure builder that never reads or writes the cache or flags;
  (4) clear `obstacleOutcomesUnsorted` in `clearRunTruth`;
  (5) add the late-haptic case to the follow-up Bead.
- Fresh `subagent` (same) RESULT review of the actual diff and test output before reporting
  complete. Apply required fixes; paste all verdicts in the final report.

## Non-goals / follow-ups

- Do not touch Latest, RC, Live, headsets, or other Beads.
- Do not change judging, scoring, visuals, or the judge golden.
- Do not merge or ship; leave the Bead open as ready for integration (5ba9 merges, 81cf ships).
- File (do not fix here) a follow-up Bead for other per-frame costs that grow with the song:
  `completedEventIds` Set rebuilt every frame (L779–783), outcome scans with `.some` at L1548,
  L1659, L2057, and an unlikely edge case where `advance` throws after recording a judgement so
  the published snapshot lags `getJudgements()` until the next publish.

## Results

- Gameplay branch `perf/snapshot-on-change-14zh3` (off 40533a3): `dd5ce6d` share unchanged
  snapshot collections; `8574be2` regression test `scripts/validate-snapshot-on-change.js` added
  to `test:unit`. Tree 6a0ea187be5cd37e4581a293dea35a9f462f1562.
- Assembly branch `perf/snapshot-on-change-14zh3` (off d474e3c4): `49836cc4` read
  `getSnapshot().judgements` in XR frames (runDisplayFrame, pulseXrHits); `482ebc47` pin
  web-gameplay 8574be2 in scripts/release-fingerprint.js.
- Spark-D (node v22, no npm): judge golden 6/6 identical; gameplay test:unit exit 0 (incl.
  698 publish checks); gameplay check:jsdoc/imports/components/console exit 0; assembly
  test:unit and check:jsdoc fail identically at base d474e3c4 (pre-existing: stale supplier
  approved map, authored-transition-runtime songBoard, tz/auth, 54 jsdoc lines) and
  hosted-gameplay-hud + integration-round5-host show the same pass/fail counts at base and
  branch; assembly final build with pinned gameplay exit 0.
- Perf90 Spark-D IWER hosted Flow Expert (20 s steady, 2 base + 3 cand runs), tick JS ms:
  base p50 7.0/7.1, p95 15.7/15.1, late p50 7.1/7.4, late p95 15.5/15.3;
  cand p50 7.0/6.8/7.1, p95 14.8/14.5/13.8, late p50 7.1/7.2/7.0, late p95 15.3/13.6/14.4.
  The 16 µs/frame snapshot rebuild is below the harness noise floor; micro-bench with 600
  judgements: cached getSnapshot 0.01 µs vs uncached rebuild 16.5 µs per call.
- Counterfactual: removing the obstacleOutcomes sort invalidation fails the new test.
- Result review 1 (Opus, fresh): CHANGES-REQUIRED on the test (missing knee, shadowJudgements,
  activeEventIds scenarios; header claimed knee) — fixed. Result review 2 (Opus, fresh):
  APPROVE, with non-blocking follow-ups (knee non-empty assertion applied; error-param for the
  uncached hook; late-song hardware timings).
- Scratch `/tmp/14zh3` on Spark-D deleted; repo temp review files deleted.

## Status

- [x] Claimed Bead aerobeat-web-assembly-14zh3; audited consumers and per-frame paths.
- [x] Plan review 1-3 (Opus, adversarial): CHANGES-REQUIRED; plan review 4: APPROVE.
- [x] Implement coordinator shared-part snapshot + assembly getJudgements/pulseXrHits reads +
  pin bump + regression test.
- [x] Validate (judge golden 6/6, test:unit, check, Spark-D IWER before/after).
- [x] Result review (Opus, fresh) twice; required test fixes applied; final APPROVE.
- [x] Commit, push branches, report complete to bb75.
