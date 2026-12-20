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
