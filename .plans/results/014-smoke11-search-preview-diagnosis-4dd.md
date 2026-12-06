# Smoke11 Search → Preview diagnosis (read-only product investigation)

Date: December 6, 2026, 10:25 ET. Owner: 4dd, frontend .69.17, plan014.

## Exact observed failure

The consumed `.tmp/m14s11/product/014-smoke11-result.json` ends with `pageErrorCount: 1`, `failedWaitLabel: "native route preview"`, `failedStage: "native input search-workout"`, and `failure: "bounded stage failed; raw errors suppressed"` (10730–10758). Network violations and blocked vendor telemetry are empty. Steps record successful native Search, result0, version0 and search-workout intended-ID consumption (141–172). Real public search/detail identify map `7a`, latest hash `9229bf2250abc36c0601c3fed485a17b8626e5a1` (10641–10728).

At `search-real-selected`, route is Search, playlistId null (3570–3608). At failure, route is still Search and playlistId null, while native calibration is restored/current again and same app/root/camera/rig/theme/game are true (3637–3683). Therefore this is not merely a delayed native calibration sample hiding an otherwise successful Preview. Preview and Flow were not reached.

No actual page-error message or stack is retained: the driver counts pageerror without recording its argument (281), and catch suppresses the error (351–353). Any TypeError wording below is a source prediction, NOT recovered runtime text. Root owns screenshot interpretation; this investigation has not inspected 07/99 images.

## Expected behavior

Selecting the real latest Search version should map the vendor's normalized detail record into a one-song playlist, set `vertical.playlist`, and show Preview without acquiring audio, generating a package, changing entitlement or requiring calibration again. Free Flow and guest access stay free. The manual-theme/automatic-playlist-theme policy is unrelated to this transition.

## Execution path

1. `src/integration/search-v2.js:153–155`: native `search-workout` (label Select) calls `request(actions.select)`. Request only checks removed/loading/focus (25); it does not catch synchronous exceptions.
2. `app.js:1054–1063`: actions.select is the actual controller.select.
3. `search-controller.js:92–103`: detail arrives from `game.graph.vendor.getMapById`, kept verbatim as the normalized map. `select():118–125` checks selected/latest version, builds selection with `mapId: map.mapId`, and synchronously calls onSelect.
4. `app.js:875–878`: onSelect is `selectSearchResult`.
5. `app.js:880–891`: latest-version comparison succeeds for the selected latest hash. The function then sets `const metadata = map.metadata` and immediately reads `metadata.songName` at888. It also uses raw `map.name`, `version.coverURL`, and metadata.bpm/duration.
6. The actual installed vendor contract is NORMALIZED, not a raw BeatSaver HTTP record. `node_modules/@aerobeat/web-vendor-beatsaver/src/normalize.js:18–63` returns frozen `{mapId, mapName, songName, songAuthorName, levelAuthorName, bpm, durationSeconds, versions, ...}`, with NO metadata/id/name property. Versions use `coverUrl`, not `coverURL` (154–165). The owning producer source has the same contract. Installed/snapshotted `service.js:68–70` getMapById calls normalizeMap.
7. Consequently the current app adapter dereferences undefined metadata before calling selectPlaylist. `selectPlaylist:893–903` never sets playlist/route. The synchronous error can escape the native callback, matching a page error and Search/null-playlist persisting.
8. `api-content.js:524–528` vendor audio acquisition is a LATER song-preparation path. No package/audio/backend generation admission is needed just to create Preview. It cannot explain an exception before selectPlaylist.

## Most likely root cause

**High confidence source defect: app Search-to-playlist adapter consumes raw HTTP map fields although its controller supplies normalized SDK fields.** The missing metadata dereference is a deterministic exception for a valid normalized map and explains the exact route/null-playlist boundary. The actual runtime stack is unavailable, so attribution of the one recorded pageerror to this line remains a strong causal diagnosis, not an observed stack trace.

Small field mapping correction needed after approval: `map.mapName`, `map.songName`, `map.songAuthorName`, `map.levelAuthorName`, `map.bpm`, `map.durationSeconds`, `version.coverUrl`; preserve mapId/versionHash/provider/latest-version policy. Do not add a fallback guard that silently substitutes empty metadata, change the vendor contract, or introduce another framework.

## Alternative hypotheses (ranked)

2. A separate synchronous Preview renderer error. Less likely: selectPlaylist assigns vertical.playlist and vertical.route before rendering; observed playlistId remains null and route Search. A stack or snapshot at callback entry would distinguish it.
3. Select ignored because loading/focus/state/error prevents request/controller admission. Possible without a controller snapshot, but less likely alongside one pageerror and successful latest-version input. These gates alone should not produce the predicted metadata exception.
4. Stale/older version rejection. Source would show a visible latest-only message and leave Search, but normally not throw; native version0 was selected and observed public detail hash is latest. Actual controller.error/versionHash were not retained.
5. Calibration loss or backend/paywall failure. Strongly contradicted for this stage: Preview selection has no calibration/admission await, and failure sample already has restored/current tracking. No music package request is needed yet. This diagnosis does not assess later free generation/server quotas or Flow audio behavior.

### Separate next-stage driver mismatch (not the observed Preview timeout)

SDK normalizeMap uppercases mapId (`7a` → `7A`, normalize.js21). Controller selects map.mapId and app uses that in playlist ID. Driver public response identity retains raw lowercase id (276), but `previewMatches` at12–13 uses exact case-sensitive equality. After the adapter fix, the legitimate playlist ID can be `beatsaver:7A@9229...` while this driver expects `beatsaver:7a@9229...`. That would fail the NEXT ID assertion after Preview, not the current native-route wait. Root should approve only a future-driver canonical provider-ID comparison, preserving strict provider/hash identity. Consumed11 must stay immutable. Its unit fixture uses lowercase both sides (381), so does not protect this case.

## Why existing green checks missed it

`test/integration-search-app.test.js:11–13` constructs raw-style `{id,name,metadata,versions:[{coverURL}]}` and directly invokes the actual app hook (25). That fixture satisfies the wrong shape the app expects. The controller tests separately instantiate the real vendor service and verify normalized records, but their onSelect only collects selections; they never connect that normalized selection to the actual app hook. Thus327 source passes did not cover this producer→consumer contract boundary. Prior guest/music/theme edits did not correct this pre-existing mapping mismatch. There was no prior approved fix attempt for this exact smoke11 failure; do not characterize it as a failed calibration fix.

## Unknowns

- Exact pageerror message/stack, timing and source line: irretrievably absent from retained11 result. Only a separately approved future run can capture a bounded name/message/stack. Do not reconstruct it as an observed error.
- Exact normalized selected record and controller gates at click: not retained. Installed contract establishes expected shape, not a dumped live object.
- Exact frozen bundle implementation equivalence: no bundle rebuild/hash or full minified-bundle inspection performed here. Root already owns final2a/b3 build provenance.
- Screenshots: Root is inspecting them; this report does not claim their contents.
- Later package readiness, audio and generation/backend admission: not reached, not assessed.

## Minimal reproduction

No execution was performed under this read-only assignment. The smallest proposed source reproduction is: produce a normalized BeatSaver detail record using the already-pinned normalizer and a local public-shaped fixture, pass that record through actual createSearchController.select into actual app selectSearchResult, using a selectPlaylist capture. Latest hash must match. Current source should throw before the capture receives a playlist. This uses no real HTTP, account, browser or SDK network call, but still requires approval before executing under the present NO-SDK boundary. Existing raw-style app fixture is the negative control that currently passes.

## Proposed distinguishing verification

After Root approves source work, replace the raw-shaped app fixture with the existing vendor normalizer's output (or its exact typed normalized fixture) and connect the actual controller to actual app hook. Assert no throw, one playable playlist, canonical mapId, exact latest hash, title/artist/mapper/BPM/duration/cover. Retain the older-version rejection test. This distinguishes the contract mismatch from native pointer targeting or Preview renderer errors without another live invocation. Then Root alone rebuilds and runs one approved affected product journey with bounded real pageerror text retained. Do not rerun or modify consumed11.

Also separately exercise the future driver's ID comparison against raw lowercase public `7a` and normalized uppercase `7A`, while still rejecting changed provider/hash/map identity. This is a narrow adjacent driver correction, not a product workaround.

## Recommended smallest fix (NOT implemented)

After explicit approval, change only app selectSearchResult's field mapping to the normalized SDK contract and correct its focused regression fixture. No new guard, API call, dependency, screen, state machine, calibration product change, theme rule or proof framework. Run focused Search app/controller/Preview tests and the existing affected suite; Root owns build/pins/live boundary. Separately authorize canonical ID comparison in the NEXT driver. Preserve all consumed4–11 artifacts.

## Debugging record

```text
Problem: Search Select never enters Preview in consumed smoke11.
Observed symptom: native search-workout intended-ID consumed; route remains Search; playlistId null; one pageerror with no retained message/stack.
Root cause: high-confidence source contract mismatch; app reads map.metadata from a normalized SDK record that has only top-level song fields.
Evidence: app880–891; controller100–125; installed vendor normalize18–63/service68–70; result3570–3683/10730–10758.
Failed approaches: existing raw-style app fixture missed normalized producer/consumer integration; no attempted product fix for this smoke11 error.
Corrective action: pending approval; remap to normalized fields, no defensive fake metadata; separately correct next-driver ID case comparison.
Verification test: normalized controller selection → actual app hook → one correct playable Preview playlist; Root-owned fresh product journey later.
Related files/components: app.js, search-controller.js, search-v2.js, integration-search-app.test.js, installed web-vendor-beatsaver normalizer, future smoke driver.
Remaining uncertainty: actual runtime error stack absent; no live/controller payload retained; later Flow/audio/backend not reached.
```

At the10:25 diagnostic milestone, only this requested report was written. No product/test/control/build/consumed artifact was edited or SDK/browser/HTTP/account/backend/Git operation executed at that stage.

## Approved implementation and source verification —10:33 ET

Root approved Bead `aerobeat-web-assembly-zffk.3.69.21`; claimed in_progress. This update supersedes the pending-approval statements in the historical diagnosis above. Only `src/integration/app.js` and existing `test/integration-search-app.test.js` were changed, plus this requested report update. No calibration/theme/entitlement or other product behavior was changed. Root owns broader affected tests, new build/pins and actual runtime.

First, replaced the existing raw-shaped fixture with the actual installed `normalizeMap` output. An in-memory vendor detail method returns that normalized object without HTTP; the actual controller highlight/selectVersion/select calls the actual app hook. The latest-version test now asserts canonical uppercase ID, exact latest hash, one playlist/one song, playlist/song titles, artist, mapper, BPM, duration and cover. Older-version rejection also travels through the actual controller and remains covered. No SDK boot or runtime/network call was made.

RED command, BEFORE product edit:

```text
node --test --test-reporter=spec test/integration-search-app.test.js
3 tests: 2 pass, 1 fail; exit1;79.23563ms
FAIL actual normalized controller selection becomes one playable Preview with complete metadata
TypeError: Cannot read properties of undefined (reading 'songName')
  at selectSearchResult (evalmachine.<anonymous>:14:40)
  at Object.select (.../src/integration/search-controller.js:125:17)
  at TestContext.<anonymous> (.../test/integration-search-app.test.js:32:30)
PASS older-version rejection; PASS one-controller lifecycle
```

This is a newly observed LOCAL SOURCE TEST stack, NOT the suppressed smoke11 runtime stack.

Then made only the normalized mapping correction in `selectSearchResult`:

```diff
-  const metadata = map.metadata;
   const selected = { id: mapId, provider, mapId, versionHash,
-    name: map.name, songName: metadata.songName, artist: metadata.songAuthorName,
-    mapper: metadata.levelAuthorName, cover: version.coverURL, bpm: metadata.bpm, seconds: metadata.duration };
+    name: map.mapName, songName: map.songName, artist: map.songAuthorName,
+    mapper: map.levelAuthorName, cover: version.coverUrl, bpm: map.bpm, seconds: map.durationSeconds };
```

GREEN command, AFTER product edit:

```text
node --test --test-reporter=spec test/integration-search-app.test.js test/integration-search-controller.test.js test/integration-search-v2.test.js test/integration-preview-v2.test.js
42 tests:42 pass,0fail/skip/cancel; exit0;137.208637ms
Breakdown: Search app3, controller11, Search V2 15, Preview V2 13.
node --check src/integration/app.js
node --check test/integration-search-app.test.js
Both syntax checks PASS, exit0.
```

The regression test was not weakened between RED and GREEN: only production field mapping changed. No fallback raw metadata, new guard/abstraction/framework, supplier/package edit, build/browser/account/backend/control/Git/realHTTP operation or consumed4–11 change. The separate future-driver canonical-ID comparison remains Root-owned and unmodified here. Actual installed Search→Preview→Flow acceptance and genuine runtime error-stack capture remain pending Root's approved fresh journey; this source verification is not installed acceptance.
