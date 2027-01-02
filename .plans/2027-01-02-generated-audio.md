# Generated playback without a Standard source chart

Approved by bb75 January 2 at 8:17 AM ET. Owner session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-4e7lb (#2723), review/4e7lb-audio. Source ready: assembly 3d75728c6 and vendor 9cc5a6e pushed together for integration. Installed Latest 13fe398 (BWwGTQW1) passed 10/10 on 21910. Generated Flow played nine notes through completed Results and the short-song hint appeared. Fresh independent QA reviewed evidence/21910-013/lead-21910.json and preview, playing and results screenshots. No actionable feedback, no page or HTTP errors. One console cache miss, no observed impact. No claim of an uncached download or audible output. bb75 approved closure. No Live action. Backend3 found 275 of 16,013 checked map IDs (1.72%) without a Standard difficulty. This measures metadata, not playback failures. No UI changes.

## Diagnosis and scope

Problem: Workout on 21910 stopped on Latest 056fe26.
Observed symptom: download error “BeatSaver archive has no supported Standard difficulties”.
Root cause: renderSongAssets → beatSaverAudio → extractSourceAudio → importLocalArchive → buildSourceManifest requires a playable source chart before resolving audio. Generated charts already exist.
Evidence: Chip lead-21910.json; ZIP digest passed before import. Backend3 confirmed 412e54aa Info v2.0.0 has only ExpertLawless.dat, Lawless Expert. No failing HTTP status. Filename and timing are downstream of the exception.
Failed approaches: none; no server change needed.
Corrective action: vendor inspection dedicated to generated playback; preserve archive limits, Info selection, ordered map hash, declared path and encoded audio checks. No relaxed normal imports.
Verification test: same ZIP through both paths; reject wrong digests, version and entry. Then installed Workout through Results.
Related files/components: vendor src/archive.js and service.js at 8aa9fe7; assembly src/integration/beatsaver-source-worker.js at 012ee369c. See generated chart service API December 12 decisions, verification standard and release process.
Remaining uncertainty: actual playback unverified. Version-matched retained Info.dat showed 270 of 15,966 main-list maps without Standard; another 106,680 of 122,646 remain unknown. Separate shorts: 5 of 47, all Lawless-only (21910, 10fe4, 1697f, 1a53c, 1146c). Easy-only Standard counts as Standard. Backend3 checked every Info.dat for nine exceptional archives. No audio or new downloads.

## Delivery

1. Implement and document vendor inspection; wire assembly and test synthetic bytes only. Vendor coder 186c41d6-ca50-4552-a685-dee89bc583f1 verified running, then finished the scoped service, docs and tests. Vendor npm test passed offline. Parent reviewed the diff, reran vendor service validation and passed 18/18 focused assembly checks at the pushed pins. Parent reproduced the exact Standard rejection at archive.js:376 via buildSongPackages using v2.0.0 Lawless Expert in test/integration-api-content.test.js before changing the worker. Combined source check (nonvisual): 242/244 passed across integration-api-content, integration-preview-acquisition and integration-song-preparation, including the Lawless-only regression and all digest, entry, version and archive controls. Wrong-audio research check also passed. Both Preview failures (eligibility and saved choices) reproduced separately on unmodified 012ee369c + 8aa9fe7. Follow-up aerobeat-web-assembly-mj0cy: reconcile those tests separately; no evidence of a playback regression. Logs in .review/audio02/{combined,baseline}.log under the project root.
2. After Theme locks, 81cf stages current Latest. 47a2 owns real 21910 play. Installed target 0/1 pending build, logs, screenshot and fresh review. Separate GO via bb75; no Live.
3. Record count, test outcomes, commits and review here and in Beads. Native tracker reserved for unrelated scope.
