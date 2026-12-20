# Quest startup — m4ah9 under cj4my
Approved performance slice via bb75. Owner c5fe; maximum safe integer rounds. Next check: populated cache, zero startup package reads. No design change or new gate.

## Diagnosis and references
Problem: Quest 3 VR menu drops to 0 then 2–15 fps; goal steady 90.
Observed symptom: 0b3d measured DiDfHWtk, 295 packages twice, 12.155 seconds synchronous result reads vs 5 ms for 70 collections.
Root cause: startup refresh lists packages and collections concurrently, each fetching and validating the entire store. Provenance opens members again.
Evidence: Game 21081f0a src/index.js and authoring a937b99f src/persistence.js, cj4my. Shader stalls may also contribute but cannot explain IndexedDB timings.
Failed approaches: cooperative validation cannot split result deserialization. No earlier attempted fix here.
Verification test: warm reload with saved packages and enter Home; compare package reads against baseline, then request lists and open a selected item. Verify corrupt and stale handling. No delayed scan.
Corrective action: defer refresh until needed; list metadata only, retain validation on use.
Related files/components: assembly index, SDK persistence, regression tests and documentation.
Remaining uncertainty: physical time to steady 90; 0b3d measures on Quest 3.

## Tasks (m4ah9)
1. c5fe: stop eager refresh and provenance rereads, preserve prepared selection.
2. SDK worker: metadata-only lists, retain legacy data and validation on open. Update SDK docs and tests.
3. c5fe: Spark-D build and populated browser check, independent review. Nonvisual counters, not screenshot comparisons, establish payload reads.
4. Document results here, push both branches and pass pins to 0b3d and 81cf. No deployment by this lane.

## Candidate and checks
- Game 4a24cb0f (base 21081f0a) defers listing until Library navigation or a visible standalone drawer. The metadata request neither selects a song nor opens its source. Focused selection/race regression passed.
- Authoring worker 22a4701f-bff8-4b77-a45e-fd59dd03c60a (launch verified, result collected) pushed 9104760 atop a937b99f. Use both branches library/m4ah9 with UI dd8d560. Sent all pins to 81cf and 0b3d. BkPeZKKI uses the old SDK for startup comparison only, not for Library.
- Keep database version 8. An upgrade would lock older shared-origin clients out. Use the existing metadata store for new summaries. Older grouped songs already have the needed titles and difficulties. Only older standalone songs missing metadata need one individual read on first Library use. No chart checks until opening. Older clients changing content under an identical key can leave display details stale, not bypass validation.
- SDK worker ran five focused Node checks including callback bounds, legacy, selection and persistence. Standalone SDK type check lacked sibling dependencies; real ZIP reimport lacked the 54510 fixture.
- Spark-D paired integration bundle 6TN9uUVn: Guest setup and Home with 295 cached chart records had zero authoring store reads. Opening Library produced 295 song entries using collection, metadata and key reads only. Corrected the synthetic asset byteLength. A title edit alone was not rejected by the storage read, which checks record shape rather than recomputing the content hash. With a malformed hash field and a legacy orientation, targeted SDK opens accepted valid data and rejected both bad records. No gameplay was started. Paired navigation and next-song suites passed 152/152.
- Fresh reviewer 8b800ad2-39c1-4f16-8502-06e2287ea33e verified the built flow, counts, screenshots and source tests. No demonstrated blocker. Evidence under /home/derrick/.dsh/projects/aerobeat/.review/m4ah9: browser-final.log, nav-final.log, flow.cjs and results/desktop-guest-{home,recent}.{json,png}. The 295 count is internal, not Guest Recent tiles. Standalone recovery has source coverage. Follow-up 3sz5f: consider sharing the two small metadata reads if measured, and clarify legacy counts in the Game comment.
- Handed off to 0b3d for Quest 3 performance and 81cf for integration. Neither deployment nor steady 90 fps is claimed by this lane.
