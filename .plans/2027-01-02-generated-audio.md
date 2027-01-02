# Generated playback without a Standard source chart

Approved by bb75 January 2 at 8:17 AM ET. Owner session-4e2252c4-e0db-4ca7-acbe-f683be732275, aerobeat-web-assembly-4e7lb (#2723), review/4e7lb-audio. Source ready: assembly 3d75728c6 and vendor 9cc5a6e pushed together for integration. Next: 81cf stages after Theme locks. Backend3 catalog count pending. No UI changes.

## Diagnosis and scope

Problem: Workout on 21910 stopped on Latest 056fe26.
Observed symptom: download error “BeatSaver archive has no supported Standard difficulties”.
Root cause: renderSongAssets → beatSaverAudio → extractSourceAudio → importLocalArchive → buildSourceManifest requires a playable source chart before resolving audio. Generated charts already exist.
Evidence: Chip lead-21910.json; ZIP digest passed before import. Backend3 confirmed 412e54aa Info v2.0.0 has only ExpertLawless.dat, Lawless Expert. No failing HTTP status. Filename and timing are downstream of the exception.
Failed approaches: none; no server change needed.
Corrective action: vendor inspection dedicated to generated playback; preserve archive limits, Info selection, ordered map hash, declared path and encoded audio checks. No relaxed normal imports.
Verification test: same ZIP through both paths; reject wrong digests, version and entry. Then installed Workout through Results.
Related files/components: vendor src/archive.js and service.js at 8aa9fe7; assembly src/integration/beatsaver-source-worker.js at 012ee369c. See generated chart service API December 12 decisions, verification standard and release process.
Remaining uncertainty: Backend3 catalog count requested; actual playback unverified.

## Delivery

1. Implement and document vendor inspection; wire assembly and test synthetic bytes only. Vendor coder 186c41d6-ca50-4552-a685-dee89bc583f1 verified running, then finished the scoped service, docs and tests. Vendor npm test passed offline. Parent reviewed the diff, reran vendor service validation and passed 18/18 focused assembly checks at the pushed pins. Parent reproduced the exact Standard rejection at archive.js:376 via buildSongPackages using v2.0.0 Lawless Expert in test/integration-api-content.test.js before changing the worker. Combined source check (nonvisual): 242/244 passed across integration-api-content, integration-preview-acquisition and integration-song-preparation, including the Lawless-only regression and all digest, entry, version and archive controls. Wrong-audio research check also passed. Both Preview failures (eligibility and saved choices) reproduced separately on unmodified 012ee369c + 8aa9fe7. Follow-up aerobeat-web-assembly-mj0cy: reconcile those tests separately; no evidence of a playback regression. Logs in .review/audio02/{combined,baseline}.log under the project root.
2. After Theme locks, 81cf stages current Latest. 47a2 owns real 21910 play. Installed target 0/1 pending build, logs, screenshot and fresh review. Separate GO via bb75; no Live.
3. Record count, test outcomes, commits and review here and in Beads. Native tracker reserved for unrelated scope.
