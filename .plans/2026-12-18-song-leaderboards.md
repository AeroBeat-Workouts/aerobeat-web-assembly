# One leaderboard per song — approved build

Dec 18, 2026 · aerobeat-web-assembly-xyquq #1933 · owner session-a6479cff-da53-4f1a-9b6c-ea32ca4227c1 for bb75 · goal cap Maximum safe integer. Derrick approved feia6 at 10:46 AM ET; approval and Create correction recorded verbatim and summarized respectively on xyquq. Build approved by bb75. Backend 2 confirmed the installed API at 5:44 PM ET: 4fcda894, revision 0e4791d8-8b6a-40bb-9e2a-5847336f332f, health 6/6 before and after. Both Latest Guest Preview and Search checks passed. Mix points and whole-song accuracy verified locally. 467 integrated 79288db6 in 878a3fc7. Next: confirm served Mix Results and capture scheduled playlist Results, reopened Personal and matching Global response/render (55fdl #1904 and 55fdl.3 #1911). Installed score retention, authorized uploads and catalog reconciliation remain open. Accuracy explained (owum2); no scoring change. Spark-D synthetic upload and score retention passed locally. No Pico builds or services tonight. Guest Search 570 completed on local Game 5bad5295 with installed reads. Review the scored flow independently before asking 467 to publish. Keep synthetic score writes on the isolated local service only. Keep playlist boards accessible. Bases from 467: Game 2609a820, SDK 4a9e8d42, Demo adb14347. Topic review/xyquq-song, Demo review/xyquq-demo. No deployment or independent shared workouts.

## Current API work — Dec 22, 12:15 AM ET

**Unblocked — 4cfzk.4.** bb75 confirmed Latest Game `B9bhYv7u` and Demo `G1-SW2b-`: Guest Homes, synthetic Game 4/4 and Demo passed. Backend 4cfzk.1 closed. Removed only the released `e4436afd` ZIP after digest verification. Retain `2e9129be`. No new signed client claim.

Next: a647 builds the version join, coverage report, nightly job and loader injection; 992441ca owns online selection and caching. Test the built job and loader with synthetic inputs on Spark D, CPU only within claim `a966179b`, then get independent review. Coders verified running: `26c5eabc-23ea-4865-8b9a-62f49dc53850` artist and genre indexes with tests; `df29b18b-b70b-43e9-aade-658474a1af4b` private gzip storage and pruning with tests. Tracker keys for this slice: `recs-coverage`, `recs-snapshot`, `recs-storage`, `recs-batch` (nonvisual).

**4cfzk.1 #2092 — signed check complete.** One login and one first-open returned 200 each. Dec 22 returned `ready`, basis `taste` rather than expected popular fallback. New ID, newest mix matched, 1,073 seconds vs 932 on Dec 21, zero repeats. Songs: Primo Victoria, Hades - The Unseen Ones, God Rest Ye Merry, Gentlemen, and The Legend of the White Tannenbaum. No approved taste reference, so live discovery remains inconclusive. No readback, retry or seeding. Pro slot 1 released and owners notified. Evidence: `.e5-recovery/daily2092/dec22-result.log`. Do not repeat. Latest confirmation received.

**Phase 1 nightly catalog (4cfzk.4).** Derrick approved Phase 1 at 11:09 PM ET. See `aerobeat-bsgen-service/.plans/2026-12-21-recommendation-engine.md` §§4, 8 and 11. a647 and 992441ca (4cfzk.5) agreed the contract at 11:19 PM ET. bb75 released offline implementation and Spark D tests after the Latest checks. Separate GO required for live reads, filling missing details, infrastructure or deployment. The Dec 22 first-open does not replace the installed client check.

- Measure unique BeatSaver map/version pairs, not chart rows. The current AWS `catalogMaps` projection lacks `sourceVersionHash`; `inputDigest` is not a substitute. Use a dedicated paginated catalog read with the base chart fields checked by `storedBeatSaverChart`. Match the cached song's exact hash, not the most recently converted chart. Count absent, incomplete and mismatched entries separately. Load details in groups of 100; skip missing rows and fail an incomplete read rather than replacing a good snapshot with a partial scan. Never fetch or write details nightly. Evaluate Dec 19 crawl coverage separately before any authorized one-time fill.
- Build a pure catalog transform in the service and a separate AWS batch entry point. Normalize tags, infer missing genre from artist frequency, rank similar artists by genre/style overlap and include collaborators. Aggregate distinct non-test finishers over 30 days; smooth popularity with provider plays and downloads. Keep absent provider counts distinct from zero. Export only public song fields, aggregate counts and indexes. Check live availability, current hash and takedowns online, not from snapshot age alone.
- Agreed private gzip JSON: `recs/snapshot-YYYY-MM-DD.json.gz` (UTC), schemaVersion 1, date, builtAt, songs keyed by `beatsaver:<lowercase id>`, artists and genres. Each song has provider, mapId, sourceVersionHash, title, artist, artistKeys, tags, genres, styles, seconds, nps, npsDifficulty, athletes, optional beatSaverPlays and beatSaverDownloads, and popularity (0–1). Each artist has genres, similar (normalized keys) and songs (IDs). Each genre lists song IDs. Keep today and yesterday. 992441ca owns online file selection and hourly caching.
- Planned service exports in `src/domain/recs-snapshot.js`: `normalizeArtistKey(name)`, `artistKeys(credit)` (all parsed credits including feat. and &, deduplicated in order), and pure `buildRecsSnapshot({date,builtAt,catalog,songInfo,athleteCounts})`. Pass a Map of unique non-test finishers keyed by song ID, default zero. Replay supplies days 1–23 only. No activity lookup inside the builder or leakage from days 24–30. The new five-minute job uses the existing nightly rule, not the 29-second API. Leave on-request popularity intact. Revisit the activity scan beyond 2.5 minutes. Document the final contract and verify version mismatches, privacy, collaboration, popularity, storage retention and failed reads offline before requesting live checks.

**Historical authorization — 4cfzk.1 #2092.** bb75 accepted the install and authorized one first-open only. That authorization is spent. The 28 built checks are offline evidence only.

**Discovery installed once under separate bb75 GO.** Backend3 paused SCORE at 11711 before conversions. Both locks held against exact 03fc8818. ZIP `7897f587` verified Active/Successful at final revision `a9be5a18-b107-491c-a151-c6b089556932`. Guest 7/7 before and after. No signed operations, retries or rollback. Released both locks and Backend3 hold. Evidence `.e5-recovery/daily2092/discovery-deployment.log`. Do not repeat. 81cf’s installed check is complete. Retain 2e9129be as predecessor. Admin validation still needs separate authority. Prior signed results belong to 2e9129be only.

**Offline preparation (10:26 PM ET).** Discovery source `edb2d2d`, module `44806aad` built against installed `1c0a254d`. Spark D passed 14 composer tests direct and 28/28 built composer, HTTP and storage cases. ZIP `7897f587400a1221af99b5ef879677b82cc6e9fb868a28c60df444137567c567` preserves assets and modes. Fresh reviewer `e60edaff-e698-4092-b8aa-997237bc2bad` verified running then finished: reviewed artifact, discovery, fallback, exclusions and saved-day evidence. No blocking changes; clarified ranking comment. Discovery uses only known signals in the 24-song pool. Evidence `.e5-recovery/daily2092/discovery{,-package}.log`. Tracker for this plan’s owner adds `daily-api`, `daily-discovery`, `admin-pro` to 37 prior rows. `readonly-map` still needs all 19 installed pairs under parent #2141. Do not reuse prior install approval.

**Discovery for newly composed Pro mixes (4cfzk.1 #2092).** Derrick approved the recommendation at 10:17 PM ET via 4cfzk. Prefer a valid workout containing an unfamiliar artist matching a favorite tag. Otherwise keep normal ranking. Do not change saved mixes or previous-song exclusions. a647 completed the composer, docs and Spark D offline tests. The separate deployment approval was used once. Keep e4436afd pending 81cf’s installed For You check. Admin account proof (czpve) still awaits authorized access.

**xyquq.5.1 API closed.** Backend3 confirmed signed 119e9 on 2e9129be: login and nine reads returned 200 without retries. The analyzed default matched the Daily pin. Package analysis 1.0.0, both selected digests, five levels in each profile and KTX 128/256/512 passed. Slot released. Removed only the hash-matched obsolete Spark C encrypted copy of 10069b4a under bb75 claim 22178482. Local copies retained. This does not certify the full conversion batch.

### Installation history

**Installed once and accepted by bb75.** ZIP `2e9129be` is Active/Successful at revision `03fc8818-8b96-4dad-9c4d-01a82f4b9f73`. Both locks held against exact c90ff8cf. Guest 6/6 before and 7/7 after, including For You 401. Locks and SCORE released. Pro test slot 1 login, first open and single readback returned 200. One four-song mix, 932 seconds, cover present, identical replay. Token unset, no token files or retries. See `.e5-recovery/daily2092/{deployment,pro-result}.log`. Notified 81cf and 992441ca. Keep rollback e4436afd for 81cf’s installed client check. Await Backend3 confirmation on the new default map and package and authorized admin proof. Do not resubmit or repeat signed operations.

**Build history.** Service `e296028` rejects the service token before private mix access. Spark D module `1c0a254d` passed 16/16, HTTP/storage 14/14 and queue 9/9. ZIP `2e9129be2ad5e0ad73c650482a85fefedec99851f5f9c59efbc0d261d8f5a0fb` matches the base assets and modes. Evidence: `.e5-recovery/daily2092/{built6,queue6,package6}.log`. Fresh QA `0a9381dd-ef4a-4c7e-bbf3-0c64d981caae` finished with no actionable changes after inspecting the athlete guard, combined routes and offline evidence. Proposed one code-only update to bb75 and notified Backend3. At 10:14 PM ET bb75 approved the single update, immediate rollback to e4436afd on failed post-health, then one Pro test-account first open and one readback only if healthy. Backend3 paused SCORE at 11701 until explicit release. Use both locks, exact pre-revision, six Guest checks before and after plus Guest For You 401 on the new build. No retries.

**Installed and accepted by bb75. Do not resubmit.** After explicit GO, one code-only update installed e4436afd, final revision `c90ff8cf-155a-4a21-bec7-dbd0f1b186a5`, Active/Successful. Both locks held for the update against exact 255de375. The transient submission revision differed from the completed revision, so the script stopped before post checks. Reacquired both locks and reconfirmed final revision and SHA before the first post checks. Guest 6/6 before and 6/6 after: Global 570 returned 200; Personal, Friends, me, me/leaderboard and library/recent returned 401. No retries, config changes or rollback. Keep the encrypted Spark C copy of 10069b4a until Backend3 passes live verification, then remove that copy only. Backend3 owns chart and cover verification. bb75 owns writer release.

**czpve — bb75 approved offline implementation and Spark D tests only.** Signed identity returns stored tier independently of the server admin role. Apply effective paid access to free-tier admins in both sign-in paths, preference checks and public appearance. Keep billing, true admin privileges, dev and ordinary free access unchanged. Verify selected picks and signed profile plus negative cases before any separate GO. At 9:38 PM ET, Pro slot 1 login and three signed GETs returned 200. Paid confirmed but no saved icon/avatar or Recent plays. No restore or count proof. Slot released without writes or retries.

**One new proposal, separate bb75 GO required.** Combine czpve with 4cfzk.1 #2092 (Pro/admin daily For You, persist per athlete at first open, exclude previous songs, first song artwork, keep seven for replay; no free weekly mix) and xyquq.5.1 #2141 (Backend3 saw 119e9 default return historical base despite nine successful reads). Prefer fresh analyzed base for default map and package, fall back to historical when absent, preserve explicit selections and recipes without new writes. At 9:48 PM ET, first-open storage and route plus both fixes are in source. Spark D passed 25/25 For You HTTP and composer cases. The separate musical pipeline suite failed nine cases on both the candidate and untouched 3446c702 (missing fake BeatSaver version, ryme7); do not weaken the cover guard. Spark D passed storage conflicts 2/2 and routes 15/15. The first offline build scoped the tier helper incorrectly. Moved it into account scope and corrected the package fixture to model the installed adapter. At 10:01 PM ET the corrected combined module `2506ccc5` passed 15/15 route and 14/14 HTTP/storage cases (`.e5-recovery/daily2092/built4.log`). Independent QA `3813143e-4584-41d9-b848-a0d58b97684e` finished and found that the new metadata row would escape account export and deletion. Do not package `2506ccc5`. Service and docs pushed `c6bab74`.

**Dec 21, 10:10 PM ET — offline only.** Vendor `04b3a92` keeps mixes in the athlete partition before dated events. Spark D rebuilt `c3728711`: 16/16 including export query, deletion and two-athlete isolation with synthetic DynamoDB responses, plus 14/14 HTTP/storage (`.e5-recovery/daily2092/built5.log`). ZIP `1c9135af` preserves all entry modes and every noncode byte of e4436afd. Fresh QA `45271d4c-1fd9-408b-a24e-9fb8b06c35c0` finished tracing the three built flows. The service admin token lacks an athlete account but could persist private mixes. Withhold `1c9135af`. Require an athlete subject, retain signed admin access, retest and review the replacement before the combined proposal to bb75 and Backend3. Keep exact Query to avoid extra permissions. Retain rollback until full live pass.

### Packaging history — Dec 21, 7:56 PM ET

**ZIP 565c2422 withdrawn. No GO.** Queue review required separate Spark and EC2 lines, background refresh, a 300 ms first wait, EC2-only startup time and no ETA for overruns. bb75 confirmed withdrawal. On Spark D, applied queue 5718a27 (vendor cb3537a) to clean 3446c70 module 0a94bf42. Passed 9/9 queue and 42/42 API including joined 19-chart reads. Worker timestamp publication is separate; until then estimates use defaults.

New `.e5-recovery/readonly-2141/v2/combined.zip` SHA256 `e4436afd5950fdea3ec7cdd4e5f24fa3e58c6c8a27932825efd784b5f3acdf67`, index `8de5a0656807741aea34c5304fb577dfba387e4e98f3ab48dab060a791619e9c`. Other bytes and modes match rollback. Fresh QA d3e9962c-6a34-4f96-ac36-8e77145efa58 (verified running, now finished) repeated 9 focused API tests and 9 queue checks against the packaged code. Both lanes started at position 1. Spark estimated 60–180 seconds; EC2 180–600 seconds. Overruns and expired snapshots returned no estimate. Background refresh returned immediately; the cold timer fired in 300.61 ms. No actionable defect. Spark D scratch removed, new pins submitted at 7:58 PM ET. bb75 accepted these pins and confirmed Backend 3 stopped its writers at 7:15 PM ET. Only Pico health clearance from Chip or Derrick remains before bb75 can issue explicit GO. Stand by without deploying. Keep Spark C rollback.

### Signed workout and profile verification — Dec 21, 8:34 PM ET

Closed 4dmr8.1 on bb75’s accepted synthetic-only scope and notified dd3b. Packaged service passed 33/33, independent review 7/7 and installed Guest checks 6/6. Latest Game 12a06968 passed desktop and emulated Quest save, rollback, restore, Friends and boards with intercepted responses. **Installed signed API behavior remains unverified.** After deployment and within authorized Pro test account access, check saved icon and avatar on reload, eligible peer display and single-workout counting (profile-prefs, profile-public, mxdix-workout). No live account changes under the current hold.

### Superseded package history — rollback remains valid

**Ready for approval, not deployed.** At 7:18 PM ET the encrypted Spark C rollback copy was read back and decrypted. SHA256 `10069b4adc1ca068c0400a06a330b1c683588750ae0284249de552f9b1c4c525` matched the local ZIP. Retain it through post-update health checks. bb75 approved only this preparation under claim 22178482. No AWS calls. Wait for explicit deployment GO; do not reuse the old installer’s process ID or submit marker.

**xyquq.5.1 / 0h53s: packaged, not deployed.** Spark D CPU-only combined service 3446c70 with queue 87a9445 and vendor f51dabf. Offline: 41/41 API, 9/9 queue and one joined API/pipeline check passed. It read 19 distinct metadata/package pairs without writes, served three KTX2 sizes, and rejected wrong versions and takedowns. Test-only fix: decode package bytes before parsing JSON. No module change. First scratch removed.

Spark D packaged index `1d539316a7446f0e99b5e87b4255231a648395cdb1a0e1c8efa89d52040638ac` into `.e5-recovery/readonly-2141/combined/combined.zip` (SHA256 `565c2422d296ba686d05cfc78c9d8dcc6c1c0b7708608fab427c79efdb43dd61`). All five modes and four other files match rollback 10069b4a. Fresh QA 5c7d3688-c77a-4ddf-bbe3-7f589bd3881b (verified running, now finished) found no actionable mismatch. Extracted ZIP checks 2/2: joined chart reads and queued/leased/terminal poll behavior. Scratch removed and absence verified. bb75 accepted the pinned proposal at 7:12 PM ET but explicitly withheld deployment GO. Wait for bb75 to confirm Pico health and the exclusive Backend 3 writer handoff before any update. Check both locks and rollback revision 255de375-9720-40cc-b153-c233f8a7e0c0. Proposed Guest checks before and after: song 570 Global 200, Personal and Friends 401, me, me/leaderboard and library/recent 401. Stop on drift. No Pico builds or tests. Backend 3 owns live verification.

Latest Guest entry pages now reference Game CwA-H4SZ and Demo DED_Zkpx (0ruxr). 4dmr8 reports flat and emulated XR icon restore, rejection rollback and peer display on this Game with intercepted preferences. nebx6 reports the earlier Czm1zIqM exercise with synthetic data. Neither proves signed service persistence or one live workout count. Keep both pending.

**Diagnosis (ryme7):** The two synthetic jobs for 5aa2 both recorded `Missing BeatSaver version for cover conversion` before reaching either GET. The harness omits sourceVersionHash, supplies conflicting archive and audio digests, and relies on an ignored ZIP absent from this checkout. The first guard, harness and helper are unchanged from e53d7c2. The missing version, not the ZIP, caused these two failures. Fix the fixture separately and run both processNext cases without relaxing production checks. Neither case counts as passing.

Offline candidate index 0a94bf42 passed 41/41 on Spark D (Node 22.23.5), including 19 handler pairs with a mock pipeline and a separate packaged pipeline test with synthetic storage. Source 8/8. First transfer lacked four suites’ Pico fixture imports; packaged friends exports and two local adapters resolved that. Added a non-creating identity lookup so verification cannot provision a new athlete. Earlier broad source run reported two processNext failures in api.test.js:122,180; investigate separately. Both coders returned. Independent reviewer f68d12c6-af83-45fa-ac40-ae29a164aad3 verified running on the packaged overlay and Spark results. Next: integrate queue if available, verify final package, clean scratch and hand off. Tracker keys `readonly-map`, `cover-128` (installed evidence pending).

bb75 assigned xyquq.5.1 under #2141. Add `readOnly=1` for BeatSaver lookup and package GETs on overlay 10069b4a without changing normal reads or access checks. Expose version-bound coverVariants on base lookup and serve 128 KTX2 when present, retaining older sets. Update service README. Coordinate queue-position changes with 10d11a53. Verify all 19 pairs, no writes, version and takedown checks and old covers offline on Spark D (bb75 CPU-only claim ac984e43928f4cf89d4912c53bfe58e7, remove ~/aerobeat-a647-2141/). Report candidate and tests to bb75 and Backend 3. No deployment before separate GO. Live verification remains Backend 3’s responsibility.

Parent owns handler and integration in song-service. Verified running: pipeline coder 429c3311-1fcf-4cd8-8e57-c5eee9e186f3 (no-write pipeline and overlay); QA coder 40970f5e-1836-4785-a471-3cf56129be9b (map and cover route tests). Nonvisual checks, screenshots N/A.

## Next checks — Dec 21, 6:03 PM ET

Derrick requires a conversion to finish the base and all 18 selections together (xyquq.5). Backend 3 owns the offline build. Requested a public output set to compare scoring metadata across all selections and both inputs against the same forward base. Keep installed verification separate. The xyquq.4 pilot stopped after three verified bases; none counts as a full conversion. The deployed API hashes lookup preset 1.2.3; the offline chart heuristic is 1.2.8. These numbers describe different things.

Integration (0ruxr) built Game d201efb9 / Ci5STGIQ on Spark D. At 5:57 PM ET Latest still served Game BKyZKd-e and UI Chn1aW6I. At 5:59 PM ET bb75 lifted the memory hold. Integration resumed Guest checks on the recovered build, one heavy step at a time. Publication is not yet confirmed. Wait for the actual published build ID, then verify one signed workout count (nebx6/kpy7a) and signed appearance restore and peer display (4dmr8) with the authorized owners.

## Offline scoring — Dec 21, 4:40 PM ET

xyquq.4: 2c761 Mixed with knees passed 20/20 offline checks across five levels, turns off and 360°, XR and camera. The service and game used the same forward base for both selections. An independent count by time interval matched every scheduled target. Expert had 1,001 forward notes. Turns off: 552 Flow + 154 Boxing + 3 knees = 709 targets. With 360°: 530 + 148 + 3 = 681. A synthetic 10,000 points became 14,118 and 14,699 respectively on both inputs. These are staged 1.2.8 charts, not installed playback or catalog coverage.

Spark C read finished at 4:39 PM ET. Shared the API converter settings with Backend 3 and bb75. Backend 3 owns the pilot. Next: compare served metadata after clearance. Await integrated Latest and authorized signed workout and profile checks below.

## Current release — profile API live, Dec 21, 4:15 PM ET

4dmr8.1: bb75 closed Up Next as a client knees issue and cleared the code-only update. Backend 3 handed over the writer. One update under both locks installed 10069b4a, revision 255de375-9720-40cc-b153-c233f8a7e0c0, Active/Successful. Encrypted rollback 6e63ed29 read back from Spark C and decrypted to the prior hash. Retain both rollback copies. Pico stayed below 4 GB RSS at all checks. Guest checks passed 5/5 before and 6/6 after. Writer returned to Backend 3. Next: dd3b5131 to identify the Latest client build and obtain authorized signed restore and peer display evidence. Also await 24cdacce and the signed single-workout count.

Packaged e53d7c2 passed 33/33 synthetic checks. Fresh reviewer 928f7b3c-4be3-48a5-846a-f1b1f938c956 verified running then settled GO: only index.mjs changed, test exports excluded, appearance 7/7 and webcam body metrics survived an icon-only save. No installed signed claim.

Test account follow-up (mxdix): worker 4adce141-ccc5-49b5-b120-766b4008182c settled source-only. The public pick route checks the stored athlete tier before lookup. An environment label or admin role alone does not unlock premium selections. Assembly confirmed free → 403 forbidden_tier on selected variants (recipe pick unknown), paid → 17/17 cache hits, package 200 and recipe pick 200 done. Identity match is unknown. Tier alone does not establish role. Check runner binding first. If the intended athlete is free, propose an authorized paid-tier grant, not a permission bypass. No account access or change here.

### Prior release — mxdix, Dec 21, 3:01 PM ET

API revision ca2c46d6-654b-4feb-8b88-71a179362df6 is Active/Successful with ZIP 6e63ed29. One code update under both locks. Pico stayed within limits. Encrypted rollback 21671267 matched prior revision 033a4c51 and decrypted readback on assigned Spark C. Retain it. Guest checks passed 5/5 before and 6/6 after, including Recent 401. bb75 recorded live verification. Writer window released. At 3:04 PM ET, nebx6 and kpy7a confirmed 9924 sent 24cdacce to 81cf behind the freeze. Await the served bundle ID. Cookie synthetic XR does not replace the authorized installed signed count check.

Catalog dependencies: at 4:14 PM ET Backend 3 reported 1,754 of 1,784 ranked songs verified and 30 held (xyquq.4). The 100 pilot candidates were still queued with zero attempts. Historical score coverage was 163,757 of 189,907 at 3:54 PM ET (xyquq.1, next offset 11601). Stored packages do not establish served scoring counts. Next compare the selected and forward targets on the same revision when authorized results arrive.

**Client integration pending:** dd3b5131 confirmed BKyZKd-e predates integration. Synthetic flat and emulated Quest review passed on Cx1EGXqb for partial saves, merged reads, six-field avatars, rejected saves, fresh-browser restore and peer/board icons. This is not installed proof.

### Up Next investigation — Dec 21, 4:00 PM ET

Assembly is running a signed Pro test with knees on. Backend 3 confirmed all 144 Daily records had the expected top-level selected profile, base chart key and base package hash. All 32 locally staged rotated Daily records and all 12 rotated records for 2c761 reported lane changes available. The remaining 64 rotated Daily flags are unknown. The signed trace must establish the actual response.

The 3:18–3:22 PM ET API logs contained 526 Lambda reports and only platform messages. No picks, poll, readiness, selector, HTTP status or error details were recoverable. Backend 3 verified 144 files for both Dailies. The generated metadata and package routes look up the exact catalog key first. An alternate must match the archive digest, generation settings, selected profile and converter fingerprint. File presence does not establish which key was served. An authorized runner should compare saved and Preview knees (default on for eligible athletes), then identify the first failed pick, poll, metadata, package or audio step and sanitized error or identity mismatch.

No rollback indicated yet. Guest generated packages for all eight Silver Screen and Saturday Dance Floor songs returned 200 with all five levels. Assembly confirmed guest playback of the first two Silver Screen songs. The release did not change readiness, picks, metadata, audio or package handling. Lambda recorded no execution errors from 3:01–3:20 PM ET; this does not exclude handled HTTP failures.

Both ZIP handlers accepted synthetic admin and paid claims for Mixed 360 knees with stubbed storage. A free tier with only the admin role got 403 on both. The installed synthetic browser blocked picks and audio, so it could not establish a signed failure. Default AeroBeat charts can still request variants: only Flow with lanes and knees off omits the selector. Next: obtain the effective tier, selector, failing request status and stage from an authorized signed run. No account access, settings changes or playback here.

Staged only 0254a67 → 830b070 → 804662a on 80a8ccf. Source matches 804662a. The first local bundle failed syntax checking because the provider already used canonicalMapId. Renamed only the incoming helper and references to workoutMapId. Candidate 6e63ed29 passed syntax and 26/26 packaged tests with synthetic sign-in. Only index.mjs changed; provider calls and ZIP metadata match. Fresh QA 67ba76de-2995-42af-8a89-a61d596b27f6 verified running then settled GO: compared the five ZIP entries and approved diff, confirmed test exports outside the package and passed 7/7 paired workout, privacy and totals tests. No real accounts.

## Profile persistence — 4dmr8.1, Dec 21, 2:34 PM ET

Service c7c204c passed 32/32 source tests. Independent QA bfc2a514-39ce-43a0-b072-fbbe9f5765d2 passed 18/18 plus synthetic checks of save/reopen, downgrade, consent, block and privacy across Global and Friends. dd3b confirmed no multiplayer roster yet. Active Friends and requests, cards, weekly rows, feed items and playlist friends are the other populated surfaces. Test coder 80d4ef37-f02a-42e0-8ece-b9a278bddff8 verified running, then settled: incoming initially lacked appearance. The same route passed with the accounts wrapper and handler integration. Parent pushed e53d7c2 with these projections, Friends leaderboard tier inversion, tests and README. Seven focused files passed 33/33. Next: independent review of the final release artifact and authorized client save/reopen and cross-athlete display. Prior Dynamo adapter merges nested prefs by read then write. No installed credit.

bb75 assigned a647 backend for dd3b5131’s 4dmr8. Derrick: “Your icon selection should be saved to your profile, same thing as when an avatar choice is made. That's part of how other athletes will see you in multiplayer”. Avatar is currently memory-only. Use signed PUT /v1/me/prefs and GET /v1/me prefs.profileIconId. Allow only the 210 canonical IDs, first three in each group free. Project only eligible fields on public athletes and leaderboard rows using subject tier, never viewer tier. Client confirmed prefs.avatar is a full object (style A/B, helmet/shoes/pads booleans, hex color and effect none/dots/wireframe). Exclude preview mode. No avatar tier gate. Track profile-prefs and profile-public with the session above. Coder 9f538414-fe11-419e-97fd-942eba87a1ff completed validation and matched all 210 UI IDs. Parent integrated. Separate release after mxdix and explicit bb75 GO. Keep 804662a frozen.

## Standalone workouts — mxdix, Dec 21, 2:12 PM ET

**Both QA checks passed. The release decision above supersedes this earlier hold.** Cookie XR DgTosSO1 connected to real 804662a with synthetic storage: song 201 counted false, summary 201 true, one shared completion ID, one Recent song, one goal day, two minutes, 9.8 calories and 6,000 points matching Best, Latest and Global #1. First parallel local writes collided on activity.json.tmp (f7dge). The passing bridge serialized local requests. Dynamo uses independent event keys, not a shared file. Neither installed concurrency nor Spider Dance persistence was tested. Client 24cdacce now waits for both responses before Home refresh and passed the combined rerun. At 2:17 PM ET bb75 required explicit “mxdix GO” after healthy Pico R7.22c restart or a changed decision if Byte fails. Early Spark C transfer allowed, deferred until prior live hash and revision can be verified. No deployment or transfer yet.

Chip requires API first as sole Pico writer. Stop at 4 GB RSS, 5 GB anonymous memory or any restart. Backend 3 knows of no intervening installs. Stop on revision or hash mismatch. After explicit “mxdix GO”, use bb75’s assigned Spark C CPU claim a783a362f8754f7c91a8687fc321441a for one encrypted rollback transfer and readback under Backend 3’s lock. Retain the copy. Existing API code only, no new resources, IAM, paid compute or game promotion.

**2:03 PM ET — source GO, deploy held.** Reviewer 698353a6 confirmed 26/26 and independently verified summary first, reverse retries, 1,140 points for two workouts, one day, 30 calories, viewer isolation and consent withdrawal. Follow-up 902sr: synthetic uppercase upload UUIDs yield two Recent items. Create uses lowercase randomUUID, so defer outside this release. Cookie 9924 replayed actual intercepted DgTosSO1 requests against 804662a: both 201, one Recent song, one day, 1,000 points, two minutes, Personal and Global 1,000. No calories supplied. Await connected browser result.

Backend 3 confirmed prior 033a4c51 package. Local levels-release/candidate.zip SHA-256 21671267d172627ee374e0160780475a67e76b4d708eba1acd7f04ef6a06a2dc matches the archive. Live revision not checked. bb75 explicitly held all deploy work pending its GO after Chip’s decision. Time alone cannot release it. Asked Backend 3 for current rollback destination and intervening installs. Do not reuse stale guarded-install.sh. Require pinned base, index-only package comparison, packaged tests, independent review, both writer locks, encrypted rollback readback, health before/after and one revision-guarded submission.

**Integration scope.** Apply only 0254a67 → 830b070 → 804662a. Sent to bb75 for serialized integration and 9924 for combined synthetic QA. Parent passed 26/26 focused API tests. No installed credit. The new required mxdix-workout row raises the tracker scope from 32 to 33.

Before 830b070 the lower-case Personal request returned no scores instead of 730 twice. Afterward both spellings returned Best 730, Latest 410, one eligible Global row and no revival after consent changed. Coder fc30ff14-2ab7-41c3-a0de-a6c9cb380e2d verified running, completed the reversed retry and historical Recent fix (804662a), 7/7 standalone tests. Fresh QA 698353a6-bd6a-4ae2-9d11-9cafa0ddc423 verified running on combined synthetic handler flow. Next: collect review and match client results before release.

**Synthetic service checks passed, not deployed.** Persistence unknown: Backend 3 confirmed the query method but no safe partition reference was supplied. Skipped as directed and reported to bb75. No account access. Service baseline e9aa346 aligns with 80a8ccf plus local server wiring. Do not deploy the topic branch wholesale. bb75 queued a647 for the next serialized backend deployment, only the three commits above. Require fresh combined GO and 9924 synthetic Cookie client PASS against 804662a first. Confirm exact deployed base and rollback with Backend 3, notify bb75 immediately before starting and with the result. Only then can 81cf ship the client to Latest. No installed verification yet.

Research 1e834b39-edc6-4787-a497-40d440f77071 confirmed retries inflated minutes and calories. Test author 0e49218d-9afb-4382-86b8-3237439878bd verified running, then reproduced four Recent entries instead of one for a retried pair. Same assertion passed after the fix. Parent ran 23/23 focused Node tests (standalone-workout, levels, leaderboard, library-recent). Three other suites import the full project runner and did not finish under node --test: missing web-hash without preserved symlinks, then timeout with them. Fresh reviewer a2de7f23-9ea5-42b6-88d0-a3b7bc218638 verified running on the real handler with synthetic identities, including reverse arrival order. Reviewer confirmed 23/23 and summary-first handling. Next: fix the two reproduced discrepancies below, review and coordinate serialized integration.

**Diagnostic record, 1:57 PM ET.** Search sent FACE1 while readiness used face1. Song records and reads use exact song#id in leaderboard.js, so different spellings address different boards. Separately, reverse-order activity reads of A730, B410, retry A returned Latest 730 instead of 410. The handler kept the first encountered row rather than the first server time. Local and inspected Dynamo reads normally run oldest first. 0254a67 addressed paired events, not case or reversed reads. Fixed charts omit mode, so Mixed validation is unlikely to explain the report. Actual persistence and UI resolution remain unknown. Verify with uppercase history plus lowercase reads across audiences, revoked consent, and newest-first retries. Normalize BeatSaver keys, retain uppercase scores and select earliest completion times without changing upload identity.

Derrick: “from the perspective of AeroBeat a workout is a workout it does not care a single song is just a playlist with one song attached to it”. Backend owner a647; client 992441ca (nebx6/kpy7a). First check persistence by a keyed activity query only if Backend 3 has an approved local reference. Otherwise skip it. No browser capture or repair. Tests use synthetic accounts only. Coordinate deployment with bb75 before release. The Create hold stays on.

**Problem and reproduction.** Signed standalone Spider Dance (Mixed, 360) ended without the expected Recent, completion, PB, Global or My Goal display. Client owner reproduced one song_play without a playlist on Cookie. No prior backend fix attempted. A missing playlist completion explains the goal gap, not necessarily the missing song: the existing Recent route already accepts completed songs. Missing persistence, failed map resolution and stale UI remain alternatives. A private activity success alone does not establish board qualification.

**Execution path and test.** POST activity normalizes and stores the event. Achievements requires a completed workout playlist_play. The playlist board requires a scheduled catalog record. Song boards use the bare map or upload ID. Recent currently emits both kinds independently. Confirm with synthetic activity through the service, then check Recent, signed progress, Personal and consent-aware Global. Include retries, partial plays, two distinct completions, upload access and unchanged scheduled playlists.

**Correction.** Both events share a unique completionId and canonical provider:song playlist key, not a versioned UI ID. No standalone start. Return one playable song in Recent. Keep song points and calories single-counted and use the existing song boards. Document in the service README. Tracker row mxdix-workout (nonvisual API). Research child 1e834b39-edc6-4787-a497-40d440f77071 verified running: trace accounting and retry behavior in 80a8ccf, read-only.

## Current dependencies — Dec 21, 1:28 PM ET

**Pico catalog work is on hold.** After the second restart at 12:36 PM ET, Backend 3 needs explicit clearance from Chip and the AeroBeat Coordinator after R7.22b and about 30 stable minutes. Elapsed time alone does not release catalog writes or the metadata scan. Spark C CPU work continues separately.

**Installed comparison unavailable.** Publisher 81cf reported HTTP 403 on Latest Guest Home (Game 2b756538, UI d890f3b9). The only request was for the selected BeatSaver 120 package, Boxing, turns off, knees on. Expert counts were unavailable, not zero. No retry, sign-in, fallback or play.

The server returned `forbidden_tier`: “Boxing and workout modifiers are part of AeroBeat Premium.” The Guest test used the wrong account tier. `requireRecipeAccess` checks selected recipes before catalog lookup (`src/api/handler.js:262–270`), ruling out a local denial or missing score data as the cause of this response. Backend 3 confirmed the stored object is intact. No code change. Guest can check Flow with turns and knees off, not this Boxing case. Await separately authorized paid/admin evidence for 831 forward, 539 XR and 404 camera. No retry.

At 1:03 PM ET Backend 3 confirmed 20,806 matching upload and serving keys on 1,195 songs: 574 eligible Daily keys on 71 songs plus 18 variants each on 1,124 popular songs. Five Daily songs were excluded and 20 ranked songs held. This is storage evidence only.

Derrick cleared Backend 3 to serve Daily first, then popular variants (23,527 songs total, xyquq.4). He lifted the 244-song playback hold at 9:23 AM ET. Individual exclusions remain. This does not authorize this Lead to access cloud services, generate variants or run workouts.

Backend 3 reported independent QA of 574 Daily keys on 71 songs, including 503 annotations and 2,515 level bindings. At 9:29 AM ET the first 14 keys for 11b49 and 120 passed storage checks before serving switched. Storage checks do not establish Latest playback, fresh Create scoring or historical coverage.

At 9:46 AM ET, Game `songScore` passed 100/100 source calculations using Backend 3’s cached Spark C counts for those two songs. Per song: five difficulties × (six shared Flow settings plus XR and camera for base Boxing and no-turn Boxing with knees). At 10,000 raw points without assists, 120 Expert Boxing with knees used 831 forward Flow targets and 539 XR or 404 camera targets, giving 15,417 or 20,569 points. This checks arithmetic, not delivery of the counts. Next: compare installed per-level metadata when supplied. Other selected Boxing settings were not cached for this check.

Backend 3 last confirmed 163,747/189,907 historical score packages at 10:56 PM ET on Dec 20 (xyquq.1 #1937, 26,160 remaining, next offset 11,591). Await separate clearance for historical work.

The Dec 21 scheduled local ledger at 4:37 AM ET lists 146,042 eligible BeatSaver songs after one takedown. All 9,726 ready bases still need variant regeneration. This is inventory, not new score or playback evidence.

Backend 3’s Dec 20 xyquq.4 snapshot (eaa9455) covered 146,000 eligible songs × 18 profiles: 715 selections recorded, 173,237 pending and 2,454,048 unconfirmed. Do not apply those profile counts to the newer inventory. Derrick wants all BeatSaver and Create variants hosted in advance; Preview reads only. Keep private uploads off Sparks.

### Dec 20 evidence

The Create check timed out before the worker started. This is invalid evidence for scoring, not a scoring defect. Backend 3’s signed headless `uploadSong` call from Game 10a648e8 completed with HTTP 200 at 9:13:03 PM ET. The 90-second guard marked the queued job failed at 9:14:37 PM ET with zero attempts. Source download began around 9:15:09 PM ET, before worker startup. No levels or Flow/Boxing XR and camera counts were available. The instance initiated shutdown at 9:18:42 PM ET; Backend 3 confirmed termination at 9:25:06 PM ET.

Backend 3 owns tobcd: test worker readiness offline before completing an upload, keeping the 90-second queue guard and cost limits. No retry or playback. A paid rerun requires fresh Derrick approval.

After the 9:30 PM ET memory restart, Backend 3 matched all 163,627 historical scores under lock. Latest 715 and one fixture are separate. Twelve smaller batches added 120 scores before the hold. The last batch verified 55 levels including the prior record, with health 5/5 before and after.

Next: reconcile the next confirmed count and look for fresh BeatSaver conversion and Create scoring evidence, not backfills. Leave Results calories (web-ui-tzgr) for Derrick’s headset session. No further headset work or replay. Installed song and upload boards, playlist Best/Last, dates and Global still need authorized workout evidence.

## Signed Quest 3 retest — Dec 20, 3:51 PM ET

**Badges passed (jonrk/igdei).** Latest had advanced to bccfa27d+ / integration-B1vL6p6s.js, a verified descendant of 24e148c9. Settings loaded achievements (200). All showed nine badges. Earned showed First Steps, Winter Visitor and Finding My Rhythm checked. Unearned showed the other six unchecked. Scrolled to the bottom of both long lists, reversed All one row and confirmed All reset after switching filters.

Independent reviewer 2a8b7e1f confirmed all 16 masked flat-browser screenshots in `/home/derrick/.dsh/projects/aerobeat/.review/a647-q3/` (jonrk-all0 through 7, jonrk-up, jonrk-earned0, jonrk-unearned0 through 4 and jonrk-reset). Reported to bb75 and 5342. Returned Home, removed forwarding, disabled stay-awake and handed Quest back to 0b3d. No play. Next: reconcile catalog (163,552/189,907 at 3:20 PM ET), await fresh worker evidence and authorized workout evidence for Results and boards.

## Earlier check — Dec 20, 2:44 PM ET

**Signed Latest Quest 3:** Badges failed. Settings showed two unchecked awards and Earned showed none. The approved signed achievements request returned three earned of nine. Notified igdei owner ddfe; retest after integration. Home passed Level 15, 5.4m points and 11 whole calories. Results (web-ui-tzgr) needs an authorized completed workout. No play, purchases or credential handling. Returned Home, removed forward, disabled stay-awake and notified bb75 and 0b3d.

- Recent (qj2ep): 26 newest-first events. First 12 tile bindings matched first distinct title positions including songs and playlists. Eight fully readable; later rows not verified. Your Workouts (ht3d8): zero owned and zero shown. Populated case remains local only.
- Flat Quest Browser 1280×670, Game 10a648e8+, integration-D-WQkFLi.js. Independent review 86d66bdf confirmed results. Account headers masked in `/home/derrick/.dsh/projects/aerobeat/.review/a647-q3/` (home, recent, authored, awards, earned PNGs; scratch driver q.mjs). Tracker keys recent, authored, calories-home, calories-results, home-progression, earned-badges. Next: reconcile catalog and Create handoffs; signed history and Results still require clearance.
- Latest Game 10a648e8 and UI e7e6508b included the Library and calorie fixes at 2:03 PM ET. Recheck the actual headset build. Results needs an existing run result; do not start a workout. Offline navigation researcher 6b4a0f15-0357-4535-9608-9a2f62aca738 was verified running and stopped when the desktop route was shelved. Lead confirmed the Results guard in the shipped source.

## Playlist checkpoint — Dec 20, 3:04 AM ET

**3vrj6 empty state accepted by bb75.** Await Derrick’s play clearance before checking installed Best and Latest with dates and matching scheduled Global (55fdl #1904). No retry of xyquq.2 #1958. Create is no longer sample-only in Game 10a648e8: app.js:2149 supplies signed music actions and create-v2.js:36 calls the library uploader.

## Generation handoff — Dec 20, 3:09 PM ET

**No fresh submission.** Backend 3 (ddfe) stopped before UI or API submission per bb75 because private jobs can start paid GPU workers. All five fresh levels remain unverified for XR and camera, Flow and Boxing. No reruns. Historical coverage on xyquq.1 #1937 was 163,506/189,907 at 2:47 PM ET; ddfe owns the next batch at 11,350.

- Source only (service 92c7e0a7): generate.js:74,175,329 calls the default score annotator before writing fresh and reconverted packages, even without variants. score-package.js:23–36 adds Flow and Boxing to base levels. original-package.js:30 annotates successful BeatSaver originals. This does not identify the deployed worker behind API 21671267.
- Installed 570 and b769 followed backfills. The standing upload went from zero to five scored levels after backfill. 56fc was a cache hit. None establishes fresh generation. Resume with existing fresh worker evidence or an explicitly authorized run; check all five levels before any backfill. Badge retest complete above. Leave Results calories open for Derrick’s headset session tonight. No more agent headset work per bb75.

3vrj6: **Daily empty Personal observed. No retry or play.** After UI92 finished and Backend 2 confirmed scope, the one signed desktop check ran under the Spark-D lock. Latest served and loaded Game bea6849e, UI 170a302a, integration-DMM0p8c2.js at both ends. Song 56fc → Playlist showed “No results yet”. Daily Personal returned 200 empty with Friends off. No Friends leaderboard read. Settings showed 12 entries including Friends on one page, so no paging interaction was possible. Privacy → top bar opened signed Account. Lock verified free. Installed populated history still requires an authorized completion.

Diagnosis: `daily.log` reported `AssertionError daily-signed.cjs:27:323` after Account. The final assertion expected only GET attempts. Of 107 route records, 106 were GETs (17 signed and 5 public successes). Line 63 was a charts readiness POST denied locally by `daily-route.cjs:25` before forwarding. Offline checks isolated this as the only failed condition, not a build swap or failed navigation. No writes reached the API. Fresh QA 23c06b9a-93b4-4ef5-8b57-2f3940790cbe confirmed the empty board, Settings and diagnosis. Original exit 1 retained. Local scratch `daily-signed.cjs` now counts attempted and forwarded non-GETs separately and accepts only the exact locally denied readiness POST record. Syntax, saved log, GET-only and five negative cases passed offline. No repeat or remote edit. Shared `../xyquq-xr/standing19/daily-proof/review.md` and both Playlist canvas paths with 467. Personal is evidenced by the request, not tab styling.

### Handoff — Dec 20, 2:23 AM ET

3vrj6: 467 handed off Latest Game 385620a3. At 2:13 AM ET bb75 cleared the existing account for one read-only check. Game 5ffecdf2 descends from that handoff and serves UI 170a302a. Three credential-free browser files staged and verified on Spark-D. Offline checks passed for three sanitized reads and seven denied requests. No login or browser launch yet. Confirm the earlier account-use restriction with Backend 2 before use. Record the manifest and script before and after the check under the browser lock. Notify UI92 as soon as the lock is free.

### Scope — 2:07 AM ET

3vrj6: bb75 approved one signed read-only Daily Preview check after 467’s Game handoff and fixture clearance. Cycle from song one to Playlist. Confirm the empty Personal board and its private response with Friends off. Include Settings paging, Friends visibility and Privacy navigation. No plays, changes or retries. QA Pulse is My Music: it has a song board but no playlist history read or completion. Do not add support pending Derrick’s decision. Use source tests for populated Best and Last for now; installed history remains pending.

### Results diagnosis — 1:51 AM ET

**No more plays until cleared by Derrick or bb75.** Offline review of both canvas captures and 118 GETs places the last confirmed screen at Easy Preview. No activity request. A missed Results screen alone is less likely, but the runner saved gameplay only after Results. No product defect established. Morning summary sent. Local scratch `../xyquq-xr/standing19/{results-diagnosis.md,observe-play.cjs,final-signed.cjs}` adds independent state, audio clock, end events and Results/timeout logging. Offline success and timeout branches passed. Not staged on Spark; all locks preserved.

3vrj6: Backend 2 reports API 5e5e6d9 live c5f7b29d, health 5/5 before and after, Guest 401 and paid Friends-off empty history 200 private no-store. Game focused Personal 1/1 and song boards 5/5 passed. SDK 18f1246 Preview assertions passed for Playlist Best, Latest and both hover dates without Friends rows. The full SDK validator still fails later on the extra HUD video target. Broader Guest host tests fail in their VM fixture before rendering (missing createSongBoards). These are source checks only.

## Earlier check — Dec 20, 1:43 AM ET

**Final authorized play consumed. No more plays.** bb75 approved one last Easy attempt after offline relay repair. Signed URL lookup and anonymous download passed offline, including six negative checks. Live preflight bytes matched the original. Latest Game SVOds-e3 reached Private QA Pulse Preview and Easy. One Play trigger, three successful audio lookup/download pairs and package reads, then a 300-second Results timeout. GETs only. No playlist score, sharing or other write. Browser lock released. Reported to bb75. The last network event was successful audio delivery; no subsequent game state was captured. Do not infer a product cause. Signed completion remains unverified. Evidence: `../xyquq-xr/standing19/{audio-diagnosis.md,final.log,final-proof/desktop-routes.jsonl}`. Preserve all locks. Next independent gate: 3vrj6 API then Game release.

## Earlier check — Dec 20, 1:26 AM ET

**Stop: one approved Play action used. Do not retry.** bb75 cleared the free lock at 1:19 AM ET. Latest Game VXCVBU0D reached the saved Private QA Pulse Preview and Easy. The Play trigger hit the intended control. Results timed out (`signed.cjs:43:13`). No activity POST, playlist score or sharing change. Browser lock released; play lock retained. Reported to bb75. Signed completion and reopened Personal remain unverified.

Diagnostic record: `../xyquq-xr/standing19/list.log` and `list-proof/desktop-{routes.jsonl,preview.json,preview-preview-results-board.png}`. Three audio GETs blocked by the test relay; package and Personal succeeded. Game `api-content.js:453–465` expects JSON from `audio?as=url`, then downloads without bearer. The relay preflight tested bare audio bytes instead. Offline replay of the **query rule only** accepted the bare path and rejected `?as=url`. The trace omits query strings, so the exact live request remains inferred. This is not evidence of an installed API defect. Any future authorized check must support both stages without exporting signed URLs, and test that contract offline first. No product change or new browser run authorized. 3vrj6 still awaits API and Game releases.

## Earlier check — Dec 20, 12:57 AM ET

xyquq.2 #1958: **no play or score write**. After UI92 released Spark-D, Latest BZ-awyOL reached paid Home and Create. Profile and music reads passed. Preview timed out because Create lists saved playlists, not standalone uploads. Signed music confirmed one ready Private fixture and zero lists. The SDK reproduced zero candidates with a song alone and one with a saved list. Evidence: `../xyquq-xr/standing19/{create-diagnosis.md,released.log,easy-proof/desktop-routes.jsonl}`. No product change.

Dec 20, 1:01 AM ET: bb75 approved the missing Private list. Checked zero existing lists, saved QA Pulse once (201), and verified the sole list (200): Private, one matching song ID, zero shares. Leave both fixtures in place. Evidence: `../xyquq-xr/standing19/playlist-readback.json`. My Music source tests passed 22/22; list preflight passed 6/6 offline. Spark-D claim confirmed and browser scripts checked. Wait for UI92’s Guest window-count check to release the slot, then run one Easy play under the browser lock. Stop and report any timeout. No replay or playlist score. Playlist Personal still depends on Backend 2 and 467.

## Earlier check — Dec 19, 11:32 PM ET

xyquq.2 #1958: **no play or score write yet**. Backend 2 completed the approved music promise, and the paid account reached Home at 10:53 PM ET. The private synthetic fixture stays in place. On Latest BZ-awyOL the browser reached the hero, but our test relay blocked the profile read before Preview. All 18 requests were GETs. The SDK adds a time zone that the plain preflight missed. Restricted the test browser and signed profile query to UTC. Offline checks passed 9/9. No product code changed.

The next bb75-authorized slot timed out waiting for the shared browser lock from 11:28:53 to 11:31:53 PM ET. No browser started in that slot. Evidence: `../xyquq-xr/standing19/{profile-diagnosis.md,browser.log,proof/desktop-routes.jsonl,easy.status,easy.log}`. Preserve both launch locks. bb75 confirmed the timeout was UI92’s Guest checks. Wait for UI92’s direct release notice, then run one private Easy play under the shared lock and compare Results with reopened Personal. Keep credentials on Pico in memory. No replay, reupload, Pro Auto or shared playlist writes.

The approved 3vrj6 follow-up adds one installed tracker row, `playlist-personal` (25 → 26 required, same owner session above). 3vrj6 source ready: Game c0555011 (focused regression failed before fix, passed 1/1), service 5e5e6d9 (11/11; Backend 2 independently passed 11/11 on f15894b). bb75 coordinates Backend 2 API release after restart, then 467 Game integration. Only after both are live, check signed Preview Best and Last with Friends off against authorized existing history. Installed acceptance pending.

## Previous check — Dec 19, 9:48 PM ET

3vrj6 in progress, owned by a647. At 9:45 PM ET bb75 confirmed playlist Personal must work independently of Friends, via a normal Latest slice with 467. No change to sharing. Backend 2 asked about an existing private read: the current `friendActivity.playlist` requires active Friends and returns only a best. Verify a signed athlete with Friends off sees their own Best and Last after a completed playlist, no other athlete’s data and no Friends request. With Friends on, preserve the existing shared rows. Check Guest, skipped or partial attempts, and switching accounts or playlists during refresh. Update docs, test and review the actual Preview before closing. The approved private workout still waits for explicit handback from bb75.

## Previous check — Dec 19, 9:45 PM ET

Spark-D is free for UI92. Wait for bb75 to reassign browser time. Backend 2 added the missing derived object. The same private upload is ready: signed package, map, audio, library and empty Personal returned 200. XR forward timing counts: 37, 168, 215, 290, 298. No signed play or completion yet. Next: one Easy completion and reopened Personal on that private song only. No replay, Pro Auto or shared playlist writes.

Closed xyquq.3 and 55fdl.3 #1911. Independent QA `678e8ce2-4957-42eb-ad95-5b4deb1f573c` verified both Results panels and isolated completion and board records below. Mix combined hits/attempts: 158/299, 211/336, 179/291, 141/191. Mean 62.7436%, D 62.7%. Flow mean 90.115%, A 90.1%. Installed playlist Global remains open on 55fdl #1904.

### Playlist Personal diagnosis — 3vrj6

- Problem and symptom: reopen either completed daily, step left to Playlist. Personal says “No results yet” despite a scored finish. Expected own history if independent of Friends.
- Root cause and evidence: both `hybrid-route.cjs:23` fixtures return Friends disabled. `src/integration/app.js:1306–1318` returns before reading the playlist Friends response that supplies `mine`. `preview-screen-model.js:57–67` then receives no Personal score. No playlist history request occurred. A storage failure cannot explain that skipped request. Song Personal uses a separate endpoint and passed.
- Failed approaches: none attempted. The package repair addressed song ranking, not playlist history.
- Remaining uncertainty and verification: confirm intended access, then compare own history with Friends off and on using isolated profiles and inspect `mine` and Last. No standing-account settings changes. Likely repeats for signed nonparticipants. Recommend a separate own-history read if approved, preserving Friends privacy. No code change in this check.

## Previous check — Dec 19, 9:29 PM ET

Both one-time Spark-D runs finished and released the browser lock. Do not replay. These are Latest Game with isolated writes and board reads (f61b4b8), not installed leaderboard acceptance. Evidence root: `/media/derrick/gambit-sdxc/aerobeat-leaderboard/xyquq-xr`. Each run has `desktop-routes.jsonl`, `desktop-results-results-workout.png` and `desktop-{personal,global}-preview-results-board.png`.

- `flow19c`: four songs and playlist accepted. Results and Global 652,600. Reopened first-song Best and Latest 200,350. Runner exit 1: the last assertion looked for a new Global request after the click. The earlier successful request and rendered rank 1 agree. Playlist Personal was empty.
- `mix19` (`integration-DMm58crh.js`): fixed Easy, four songs each with both Flow and Boxing scores. Results D, 62.7%, 369,075. Song scores 80,130 + 111,156 + 99,330 + 78,459. Reopened first-song Best and Latest 80,130. Playlist Global rank 1, 369,075. Runner exit 0.
- Private QA Pulse 120 is ready. Signed Personal returned 200 empty. Two signed default package reads returned 200 but none of the five difficulties had score metadata. Backend 2 notified. No signed workout or score sent. Keep the same private upload. Resume with a signed default read after repair, then the single approved Easy workout. Pro Auto remains held.

At 9:31 PM ET fresh QA `678e8ce2-4957-42eb-ad95-5b4deb1f573c` was verified running. Assignment: independently compare Mix and Flow Results, actor judgements, completion requests and reopened boards from these captures without replay. Backend 2 reproduced 0/5 without the missing derived score object and 5/5 with it in memory. Wait for storage confirmation before signed readback. Browser and Pico relay syntax checks passed; no browser launched for the private song.

## Previous check — Dec 19, 8:24 PM ET

Backend 2 repaired the four default packages. Fresh anonymous checks found positive Flow and Boxing counts for both XR and camera on 20/20 levels. This does not establish catalog completion. At 8:21 PM ET the one approved isolated Flow Auto run started on Spark-D and reached 6b55 gameplay. Recover the detached result from `/tmp/aerobeat-xyquq.wiyLf5B0/flow19c-input/flow19c.status`, log and matching evidence directory. Do not replay. The command releases the shared browser lock before writing status.

bb75 also approved one fixed-difficulty Mix run with isolated writes and one signed private upload completion. Pro Auto remains held. Signed Mix package reads returned 200 with transitions on all four maps. The sole exception to isolated score writes is the standing synthetic account’s own private click track, QA Pulse 120. The upload succeeded (201, audio 200, complete 200). The library showed `upload-ae169d30-68ad-44e7-b75c-dde52a095aad`, private, generating. Keep it private and in place. No signed score yet. Check readiness before playing. Keep credentials on Pico; run browsers on Spark-D only, serially under the assigned lock.

## Previous check — Dec 19, 7:18 PM ET

Flow retry finished. No replay. All four songs completed on served Game `integration-BL1-7JPR.js` with isolated service f61b4b8. Results showed A, 90.0%, 15:50. The four rows (194,350 + 180,600 + 144,900 + 102,850) matched the playlist POST 201 and reopened Daily Flow Auto Global GET 200 and display (rank 1, 622,700). This is hybrid, not installed signed proof. Evidence recovered on Pico in `/media/derrick/gambit-sdxc/aerobeat-leaderboard/xyquq-xr/flow19b` (desktop-routes.jsonl and desktop Results, Personal and Global panels).

Problem: reopened first-song Personal returned 200 with no rows. The runner failed its all-posts-201 assertion. The real default package reads at 6:27 PM ET lacked scoreMetadata on all 20 levels for 6b55, 72eb, 38eb and 6d96. Selected Flow had 20/20 but is not the default. `run-recipe.js:32` intentionally omits that selector. `hybrid-route.cjs:26–31` passes the public response body unchanged. Without counts `hosted-song-score.js:42` returns null. All four completed song posts lacked ranking and completion IDs before the local guard refused them (403, not a served API response). Correcting pick resolution restored playback, not the missing counts. Do not weaken the guard or substitute another chart.

At 7:18 PM ET bb75 confirmed that Backend 2 owns this under xyquq.1 #1937. Stand down until the base backfill covers the chosen songs and bb75 authorizes testing. The detached command finished and released its Spark-D flock before writing flow19b.status. At 7:00 PM ET Backend 2 reconciled 157,586/189,907 historical scores with 5,941 base charts still outstanding. Installed signed refresh, Create and Mix remain open. The 7:17 PM ET conditional retry applies only to a fixture-only failure, not this catalog gap.

## Previous check — Dec 19, 6:30 PM ET

The approved retry is playing on Spark-D. Do not restart it. Recover `flow19b/`, `flow19b.log` and `flow19b.status` from `/tmp/aerobeat-xyquq.wiyLf5B0/upload` on dgx-spark-d.tail613fcb.ts.net after detached PID 598776 exits. Pico job bash-19 copies these to `/media/derrick/gambit-sdxc/aerobeat-leaderboard/xyquq-xr`. If interrupted, collect the same files manually. Inspect Results and reopened Personal and Global independently of the runner exit code. Report the outcome to bb75; no further run authorized.

The first attempt stopped before playback. Default Flow omits the selector, so the selected-only fixture denied the package and returned 500 on the local pick. No activity posts. At 6:27 PM ET bb75 approved one retry. Default metadata and package GETs succeeded for all four maps. The isolated service returned matching default identities for all four picks. The served client reached `playing` for 6b55 and fetched the 72eb package. All 20 default levels lacked `scoreMetadata` at preflight, unlike selected Flow. Do not infer song ranking from playlist completion. This remains hybrid evidence only.

## Previous check — Dec 19, 6:09 PM ET

At 6:08 PM ET bb75 changed the single hybrid workout to public Flow. Served Game `integration-ChzOkviq.js` and Daily loaded. The selected Mix metadata read for 6b55 returned 403 `forbidden_tier` (not retryable). Mix stays open pending Derrick’s Pro decision. No workout started or shared writes. Public Flow with turns and knees off returned 200 cache hits and package hashes for 6b55, 72eb, 38eb and 6d96. Next: route only those public reads, isolate activity and boards, then verify Results and refresh. The synthetic service `xyquq-xr/hybrid-local.mjs` passed syntax checking only.

## Previous authorization — Dec 19, 5:35 PM ET

At 4:35 PM ET bb75 approved one hybrid Mix playlist on Spark-D after UI92 clears the browser lane. Use the served client, public read-only catalog, existing local QA Pro setting and isolated synthetic activity and boards. No shared API writes or real credentials. Check completed song and playlist points against Results, reopen Personal and verify a fresh matching Global response and render. This does not establish signed installed acceptance. Derrick’s decision on a real Pro account remains pending.

I own client routing and the run under the browser lock. Coder 343b24c4-65f1-45bb-93f3-53a6cdc3d85e (verified running) is adapting the local service fixture only. At 5:35 PM ET bb75 confirmed claim ac984e43928f4cf89d4912c53bfe58e7 and UI92 cleared. Use `flock -w 180 /tmp/aerobeat-sparkd-browser.lock` and stay under 92% memory. Spark-D reported 24 GiB available of 121 GiB. Confirm QA setting before running.

## Mix Results — Dec 19, 3:04 PM ET

Reviewer 66c97413 confirmed xr25 points but spotted Flow-only accuracy (71.9% instead of 37.3%). For xyquq.3, coder 5dcf9fa9 summed hits and misses across modes in `src/index.js` and added a regression in `test/hosted-song-score.test.js`. Pushed 79288db6; 19/19 targeted tests passed. Sent to 467 for integration, not installed acceptance.

Recovered Spark-D `xyquq-xr/xr27` after the SSH disconnect. Build `integration-CZXuB5Cc` shows 70 Flow and 28 Boxing hits across 233 targets: grade E and 42.0% twice on the Results canvas. The 29,457 points matched song, workout, one completed 201 and reopened Personal Best and Latest. Fresh QA 116f3157-3920-491c-91d0-1d089d9b14fc (verified running, then settled) independently checked judgments, both panels and HTTP. The original runner failed: it excluded 19 Almost hits and rounded instead of flooring tenths. Corrected scratch assertion replay distinguished xr25 from xr27. See `score26.log`, `xr27-diagnosis.md`, `desktop-results-panel.png` and `desktop-refreshed-personal.png`. No full-frame or green original runner claim.

Dec 19, 4:27 PM ET: Backend 2 separated 152,156 historical keys from 715 Latest keys. The 37,751 missing keys and five interrupted groups still need reconciliation (xyquq.1). These are inventory counts, not verified coverage.

Release hold cleared. Release plan 29dcc561 records 878a3fc7 pushed to Latest, local emulated Guest Home 19/19, no workout. Confirmed the `src/index.js` patch from f4a4ce77 to 878a3fc7 matches 79288db6. At 4:28 PM ET, 467 confirmed served Game 878a3fc7 (ChzOkviq), UI 7420297 and Guest startup only. Asked e5a4 and bb75 for an already-authorized scheduled playlist slot. Retain Results, posted points, reopened Personal and matching playlist Global response and render. Backend 2 confirmed no scheduled slot. Guest Flow (d9kbq #1606) finished on 0da939dd+ and cannot prove signed Mix. No replay or extra workout. Installed retention and authorized Create (xyquq.2) also remain open.

## Mix scoring — Dec 18, 9:24 PM ET

The combined local Game (`integration-1cTM621x`) scored both modes in one synthetic upload. The service scheduled Boxing at 64.066 seconds. The 82 Flow judgments preceded that cut and the 151 Boxing judgments followed it. Both partitions contributed: round((15,400 + 3,900) × 246 / 233) = 20,377. Results showed 20,377 for both song and workout. One completed song POST returned 201. Reopening Personal returned and painted 20,377 for Best and Latest.

Evidence: `xyquq-xr/score24.log` and `xyquq-xr/xr25/` beside this worktree. The browser script exited 1 on a final check of the starting configuration’s variant ID, which remained Flow. Separate assertions on actual judgments, score partitions, timing, totals and HTTP history passed. This is not an installed test. Reviewer 66c97413-2508-431c-afed-5e75008e6233 is checking the artifacts.

Worker a522f463 found that the original actor filtered non-Flow variants before recording them. After correcting observation, xr23 confirmed the original chart produced no safe changes. For xr25 only, a scratch copy omitted chart activity from 59–69 seconds on both levels. No product, planner, scoring or release changes.

## Latest Guest checks — Dec 18, 8:30 PM ET

Spark-D Playwright opened the deployed Game 1f330f5c+ (integration-BhzVzHSg.js) and Demo b16e1fa9 (index-BXjr9OrL.js). Desktop and phone Preview kept Global selected through song → Playlist → song → next song. Game returned 200 for 198ba, the Dec 18 daily, 198ba and a68b. Standalone Search had no cycle arrows; Game 570 Global returned 200. Inspected the phone captures: Game showed an empty song board and Demo showed ten playlist rows with ties. See installed1/{game,ui}-{preview,search}.log and matching captures in the leaderboard workspace. No writes or workout. The Demo check passed; installed Game score retention still needs a completion. Asked 467 to capture it during scheduled playlist verification. This is not signed Create evidence.

Backend 2 reported 126,797/189,907 historical keys reconciled through group 6723 with no missing or extra keys. Research worker a522f463-708c-49b5-8475-98e63ff93ceb verified running: trace xr21 Flow-only playback against the combined game and fixture before rerunning Mix.

## Mix and release — Dec 18, 8:26 PM ET

Spark-D xr21 on the combined synthetic upload build: Mix selected, both Results values, the single activity and refreshed Best and Latest all matched at 77,950. The actor only observed Flow Easy. This does not prove a mode transition. Inspect the actual baked transition plan before repeating. Earlier scratch attempts lacked pick forwarding, musical analysis, ffprobe and complete candidate fields respectively. All corrections were confined to test inputs and tooling. No product changes. Backend 2 reported 107,997 of 189,907 historical keys reconciled at 7:40 PM ET.

467 received the exact upload delta c88d17dc plus df6dc584 over the catalog merge. No SDK change beyond 96b71584. 467 reported Guest checks available on Latest; a subsequent read already showed different assets. Record the assets actually served in the browser. Signed upload and full playlist verification remain separate.

## Accuracy investigation — owum2, Dec 18, 7:15 PM ET

Results and activity measure different things. Replay the same Synthetic Pulse Auto completion using the recorded judgments in xyquq-xr/xr11/desktop-actor.json. Exclude four ignored events. Of 304 remaining, 192 were great, 75 almost and 37 misses. Workout Results counts almost as a hit: 267/304 = 87.8%. Adaptive activity gives almost three-quarter credit per the athlete score plan: 248.25/304 = 81.7%. Both match desktop-results-paint.json and desktop-score-http.json exactly. The HTTP capture omitted section detail; these calculations use the actual judgments instead.

The shared 101,900 points rule out a leaderboard discrepancy. Rounding alone cannot explain the percentages. No prior fix was attempted and none is needed. The adaptive and integration-workout-result suites passed 33/33. Keep workout-result.js and athlete-adaptive.js unchanged. A future decision about displaying a single metric belongs to the athlete owner.

## Current upload decision — Dec 18, 5:28 PM ET

Derrick superseded the earlier Personal-only rule. Every valid upload has Personal, Friends and Global under normal athlete consent. Changing playlist visibility never resets or hides scores. Keep one opaque AeroBeat upload ID, never the audio hash. Audio and playlist access remain unchanged. Verify this across Private → Unlisted → Public → Private. Backend 2 owns the ready ID lookup. I own score storage and integration. Game coder 65a82bf9-5d90-4384-8d3c-4e9540b0d6bd verified running to remove audience restrictions and test Preview. Use SDK 96b7158. The earlier visibility notes below are historical only.

5:35 PM ET: A viewer still needs current song access, including an opened link for unlisted listeners. This applies even to signed Global reads. No separate private score storage. Game worker finished df6dc584; I verified 5/5 tests and a clean merge with Create 3846857a. Service 8f42222 passed 10/10 handler tests. Backend 2 integrated it at f61b4b8 and reports 22 passing tests and synthetic Personal 12,345. Lambda candidate 4fcda894 is under review, not installed. Wait for health before locked Spark-D checks.

5:49 PM ET: The installed health check supersedes the earlier hold. For synthetic Create playback, staged merge tree 39daf65f (df6dc584 plus 3846857a), SDK 96b7158 and isolated service f61b4b8. The 186-second two-difficulty fixture replaces chart inference. Compare Results, the single upload activity and the refreshed Personal board. This does not prove installed uploads or live writes.

6:45 PM ET: Guest 570 Flow Expert finished at 6:06 PM ET. Reviewer c97633d4-1d52-4182-8883-ecc07b5a045f (launch verified, finished) found the screenshot caught the count-up. I extracted settled.png at 1.25 seconds from the same preview.webm in xyquq-play-1797634900220. Both totals are 164,900 at 75.2%, matching local Best and Latest. Fresh QA 3aa92293-e996-47e6-8a02-688bff04eb81 verified running, then finished. Independent frame decode matched exactly. Both displayed labels agreed and there were no score writes. The scratch runner now asserts stored Latest separately on future runs; this run asserted stored Best and captured both displayed values. Sent catalog pins to 467 for integration review. Auto and Mix remain separate checks.

Combined Create required SDK tree 88d041c6 (96b7158 plus 83c69ec), not standalone 96b7158. Game tree 39daf65f, bundle integration-1cTM621x.js. Spark-D xr8 saved all four visibility states on one upload. Owner access persisted; no Friends enrollment in that fixture. xr9 stopped at VR setup around restart without a score capture. No surviving service. Queued fresh xr10/xr11 at 6:44 PM ET with both painted totals required before leaving Results.

6:53 PM ET: 467 reports SDK and Demo merge cleanly. Catalog-only Game resolution required against caf8d03a. Coder f17eea05-a084-4e21-8046-1d8d451acd53 verified running in a detached worktree to preserve athlete fields, bookmarks and board cycling while merging 5bad5295. Review before sending to 467. No publication.

7:05 PM ET: Catalog coder finished detached merge 2ce6abd8. I reviewed all three conflict resolutions and reran 29 of 93 passing focused tests. Sent to 467 for combined SDK and build verification. Standalone SDK lacked createAuthoringScreen for bookmark host tests. Full next-song timed out; three targeted cases passed.

Synthetic upload: xyquq-xr/xr10 and xr11 (local IWER). Fresh QA 598a5dcf-644f-4ad4-81be-931ec611f780 verified running, then finished. We both inspected desktop-results.png and desktop-refreshed-personal.png. Stable private upload-9a16c440-48b1-4ba4-8717-73a9d8e63564, 3:06 completed. Both painted totals, one song_play 201 and fresh Best and Latest matched 101,900. No playlist post. All three tabs visible. Global empty, Friends 403 without enrollment. Results 87.8% versus activity 81.7% requires checking metric definitions. Do not claim accuracy parity.

Separate Spark-D retention.log: enrolled synthetic friends, real local music and board HTTP handlers. Personal, Friends and Global kept 12,345 across Private → Unlisted → Public → Private. Latest changed to 2,345 after a second play. Listener denied before opening the unlisted link and after return to private. Guest Global public only. Neither run used installed writes.

## Tasks and acceptance

1. xyquq: confirm chart metadata and API with e5a4. c5fe confirms Create is sample-only. Share the server calculation with Create; no installed proof until uploader exists.
2. xyquq: store forward Flow and scheduled selected counts for the same input, revision and served levels, including Auto spans. Use one calculation for every conversion, AeroBeat Create add/generation and CPU-only catalog backfill with e5a4. Reconcile actual coverage, including missing rows.
3. xyquq: sum Mix partitions once, apply ratio and effective additive modifiers, round once. Match Results, workout sum and posted points. Preserve privacy and unranked restrictions. Completed songs count even on later quit. Keep best and latest across playlists and chart edits by stable ID; ties 1,2,2,4. Friends consenting only, Global ten eligible opt-ins, Guest read-only.
4. xyquq: SDK Preview and Demo/Game adapters. Open on song one; cycle [Playlist, song one, …] for real playlists per bb75, no extra controls. Search only song, no arrows. Keep tab, hover date only. Shared progress.boardTitle string, progress.boardCanCycle boolean, onBoardStep(delta) callback alongside audience handler, fifth score tuple field optional formatted date. No baseline change.
5. xyquq: update README, run targeted suites and real builds; inspect Guest flow, compare goldens, review independently, check queued Search/Home conflicts. Handoff pushed ranges to 467 for repins and both Latest checks. Derrick judges on Latest.
6. aerobeat-web-assembly-55fdl #1904 and 55fdl.3 #1911 remain open until 467’s scheduled completed playlist, matching GET and rendered Global refresh.
7. Close supported work only, sync steward, push and report.

Owner tracker keys: chart-counts, conversion, create, catalog, song-score, song-api, song-desktop, song-phone, song-search, song-latest-ui, song-latest-game. Prior 12 rows preserved. Reference: feia6 design commit 2d296422 and /media/derrick/gambit-sdxc/aerobeat-leaderboard/song-leaderboards/{README,multipliers}.md. Keep verification and release process gates. No client variant generation.

## Dec 18, 3:56 PM ET — separate upload work, not a catalog release hold

Task 2b, xyquq.2: bb75 decided that private and unlisted uploads show only the athlete’s Personal board. Public uploads use normal Friends and Global consent. Each upload must have its own AeroBeat song ID, never its audio hash. Preserve these scores for Library and My Music without creating catalog playlist posts. The CPU Create retry passed both modes and inputs on every level (backend notes 265e01b). This does not prove installed playback.

The existing My Music source check drops uploaded songs. Use the same eligibility rule for Preview and Play, and enforce visibility on the server. Coordinate storage and access lookup with e5a4 and map fields with c5fe. Verify two copies of the same audio, unrelated users, visibility changes, score submission and readback. Check the SDK and Game audience controls. Update the README. Keep this change separate from the catalog pins below.

### Dec 18, 5:12 PM ET — music lookup available locally

Backend 2 pushed 2829dc4 with the upload lookup and reported 22 passing tests plus a signed retry through Personal readback of 12,345. Reviewed the resolver and fixture wiring. This was a synthetic HTTP finish, not a played song. c5fe fixed the duplicate title in 23925f18. The combined runner now checks the same upload across Private → Unlisted → Public → Private before playing it and comparing Results, one score post and refreshed Personal. Syntax checks passed; no browser run yet. Wait for Backend 2’s Lambda revision and health before using Spark-D under the shared browser lock. Use isolated loopback writes only. Pico remains reserved for Derrick.

### Dec 18, 4:20 PM ET — upload integration checks

Tracker keys upload-access and upload-preview remain pending. Service 2db469f passed 14 tests using an injected access lookup. It denies file hash requests and keeps private finishes out of Friends and Global even after publication. e5a4 needs to connect the music store. Combined source check with c5fe adapter cdbb3abb preserved separate upload IDs, Personal-only requests, public audiences and missing-ID handling. Two copies of one file showed the same title despite separate scores. Sent the example to c5fe. No installed credit. Catalog health and release remain separate.

### Dec 18, 4:11 PM ET — upload client ready for integration

Game c88d17dc routes Preview, Play and completion through the same upload ID. Missing IDs do not score. Missing visibility means Personal only. The focused Game checks passed 29/29 plus 3/3 playback regressions. SDK worker ace5cb16-7d4c-4e65-b1fd-5a861bae65b1 finished the Personal-only controls. I reviewed and pushed SDK 10263bc. The validator passed the Preview transitions and stopped at the known unrelated HUD extra video target. No installed credit. c5fe is adding the ID and visibility to maps. Next: confirm the server resolver with e5a4 and verify access, including visibility changes. The catalog release still uses the earlier pins.

## Dec 18, 3:08 PM ET — catalog handoff

The corrected local comparison covers all three structural states on Game 5bad5295, Demo 99d55229 and SDK 96b7158. Reviewer 0bf0ed30 confirmed the Playlist rings and Search behavior. All 220 position and size values match. Masked pixel differences exceed 5% in every state; this is not pixel parity. See `.ui-fidelity/evidence/xyquq/corrected/README.md` for the differences including the Home highlight on Search entry. Service 7706302d passed 12 focused tests and 23 isolated HTTP checks. No installed score evidence yet.

Pico ran out of memory during preflight after Search and before playback. Leave its browser to 467. The matching Game bundle and runner are staged on Spark-D in `/tmp/aerobeat-xyquq.wiyLf5B0` under bb75’s CPU-only claim ac984e43. After backend health, serialize the server and browser together under `flock /tmp/aerobeat-sparkd-browser.lock`. Serve `song-assembly/dist-integration` at localhost:5173 and run `READ_INSTALLED=1` with `xyquq-score570.mjs` using the shared AeroBeat review Node and Playwright runtime. Check installed Global separately. Keep Create and the scheduled playlist refresh distinct from the song release.

## Implementation checkpoint

Step 1 complete. Steps 2–4 underway. e5a4 owns pipeline, storage, CPU backfill and release. Service topic review/xyquq-song from fbd2c0e owns count export, API and local adapter. Sent c5fe exact count and reuse contract. Verified running coders: SDK selector 01718e8e-436c-41d1-adde-67605cf44f43, Demo adapter 806d37be-c909-4850-918a-141541389a12, score arithmetic 49a5631c-49f8-4cf6-9bc7-b7bf7db0d1c1, chart counts b65707a8-ad38-4cf0-88b1-603cfda8d60e, API 4a1329f4-4237-4279-b9cb-697d150a95db. Lead owns Game integration. `node --test test/song-boards.test.js` passed 2/2 source checks for shared IDs, Guest scope and stale selection. Next wire Preview and completion paths; check Auto served span changes.

### Dec 18, 11:21 AM ET

Steps 2–5 in progress. SDK and API workers stopped during context recovery. Lead inspected and preserved their changes, ran Preview source checks and 8/8 API tests, pushed UI 30b326b and service 9ccb92e. SDK validator later fails an unrelated HUD assertion reproduced on untouched 4a9e8d42. Timing worker f103d149-a082-4e2c-b200-172aede158f1 replaced interrupted helper work after confirming no pending edits. Service 231d9fd5 adds sorted timelines, including knee contact times, to count export 22b68bd. Sent e5a4 range. Demo pushed 8dd79938. Game 701a938 posts from index.js, not the menu; 12/12 arithmetic and hosted tests passed. Singleton knees and base Boxing selection still under work. Game Preview uses stable IDs and preserves playlist completion when changing boards. 140 focused tests passed. First Vite build with a temporary local UI pin succeeded; restored pin. Guest browser reached an empty Home on localhost:18483, not a scoreboard. README requires localhost:5173 for API CORS. Next check: run Guest on the registered origin and verify both arrows with actual requests. No installed claims.

### Dec 18, 1:05 PM ET

Steps 1 and 4 complete locally. Game c863deef, SDK 30b326b and Demo 8dd79938 pushed. Game passed 148 focused tests. The local Guest build on port 5173 cycled song → Playlist → song on desktop and phone, retained Global, and showed the date on desktop hover. Search 570 requested the song board without arrows. Leaderboard rows were fixtures (xyquq-game3); Demo navigation also passed at both sizes (xyquq-demo1). No installed credit.

The context-size failure cleared after compaction. Asked bb75 to restore automatic continuation because native self-resume was declined. Steps 2, 3, 5 and 6 remain open. Trace importConverted to finishAdaptiveSong next, then verify score submission and privacy. Check fidelity and independent review before handoff to 467. Await e5a4 conversion/backfill, c5fe uploader and 467 scheduled playlist proof. Step 7 pending.

Automatic continuation restored. Verified running QA workers: 4f262d48-c5b4-4918-8c25-35cdadff143b compares the three structural Preview states on Game c863deef; 84234e63-1f85-4a62-8b5f-04beec38edf2 exercises local HTTP score and consent behavior on service 231d9fd5.

At 1:11 PM ET, three focused native preparation tests and 15 scoring tests passed. For the current API play, the original bundle remains on the active family even after a successful cache write removes the lookup entry. Both cache outcomes retained the 3:2 fixture ratio (100 → 150). This does not prove a separate play reopened from storage.

### Dec 18, 1:32 PM ET

The local service initially rejected 13 requests because the dev entry point omitted the activity and leaderboard stores. Service 7706302d wires them in. Worker 84234e63 passed 23/23 HTTP requests including Best 100, Latest 60, ignored duplicate 999, mutual Friends, Guest limits, consent withdrawal and no revival. Lead confirmed a 150-point write and both Personal entries plus 12/12 focused service tests. No deployment.

Worker 4f262d48 found the historical screenshots incomparable: different states and rendering contexts, missing same-load layout measurements. All three comparisons invalid. Re-captured Game c863deef on Pico with native dimensions at screenshot time (xyquq-game4); Guest cycling and Search 570 passed. Compare to the corresponding shared menu-kit Demo on Pico next. Keep the original baseline unchanged.

### Dec 18, 2:01 PM ET

The shared Demo and Game matched all 220 native position and size values. Secondary captures (xyquq-ink-demo and xyquq-ink-game) confirmed centered bold Aqua Sans in #f6f9fc. Search used 32px on both. Game wrapped the longer daily title over two lines at 18px desktop and 22px phone. Both journeys entered via Search, but Game highlighted Home while Demo highlighted Search. Historical comparisons remain invalid. Independent QA 52da1cf8-ca41-4e83-9b03-f8f30a833f76 verified running: inspect current captures, completion indicators, privacy and Search behavior before integration.

Backend reports 25 unchanged Clarity wrappers apart from metadata and 2,280 levels checked through cached retrieval. Catalog work continues. Next: verify actual award and submission from hosted gameplay and resolve review findings before sending ranges to 467.

### Dec 18, 2:26 PM ET

Sent 467 the local integration candidate, not approval to promote. Game 57f7e592 fixed a hazard-free score of 85 instead of 100. Modifier IDs survive empty filters, so removal now checks the original beats in the served Auto and Mix spans. Reviewer 52da1cf8 resumed after a failed turn and found a missing Playlist completion ring and a redundant Search Friends playlist read. SDK 96b7158, Demo 99d55229 and Game 5bad5295 now distinguish the Playlist board explicitly, restore the ring and gate Friends reads on real playlist choices. All three pushed. Game and SDK merge checks against queued Home were clean.

148 Game and 8 Demo tests passed. SDK Preview checks passed before the same baseline HUD failure. Both rebuilt Guest journeys passed desktop, phone and Search (xyquq-ring-game and xyquq-ring-demo). Confirmed the empty Personal ring on phone. Completed fill still needs an actual completion. Fresh reviewer 0bf0ed30-159c-49c4-9f85-f4b45ac95be5 verified running on the corrected artifacts. Create pqbf #443 has started; agreed on provider upload, mapId SHA. Next check: Results to activity on a scored song, plus final review, backend readiness and both Latest surfaces.

## UI Fidelity

```yaml
ui_fidelity:
  design_truth:
    repo: aerobeat-web-ui
    files: [.plans/approved-baseline, src/screens/menu/preview.js]
    approved: 2026-12-18
    revision: 1
  viewports:
    desktop: {width: 1440, height: 900}
    mobile: {width: 390, height: 844}
    search: {width: 1600, height: 1000}
  states:
    - {state: playlist-global, tier: structural, drive: Home to Preview to Global, selectors: {board: scoreboard, tabs: audience, title: boardTitle}}
    - {state: phone-global, tier: structural, drive: mobile Home to Preview to Global, selectors: {board: scoreboard, tabs: audience, title: boardTitle}}
    - {state: search-global, tier: structural, drive: Search to Preview to Global, selectors: {board: scoreboard, tabs: audience, title: boardTitle}}
  real_app: {build: Vite integration and shared menu-kit Demo}
  human_gate: Derrick reviews Latest
```

Visual anchors: shared menu-kit at original baseline plus approved selector behavior; packet playlist.png, phone.png, search.png illustrate changes only. Edited captures and captions are not replacement goldens. Use native canvas layout facts; same-host DPR 1 captures, token parity, reference/actual/diff/composite, percent and regions, residuals in .ui-fidelity/evidence/xyquq. Mask dynamic titles, art and row text. Interaction coverage: tabs, cycling, hover, Guest gates. Explicit gaps until exercised: signed flows, installed Create and both Latest surfaces.
