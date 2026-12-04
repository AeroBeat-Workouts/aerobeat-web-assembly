# Corrected paid Preview replay: resource admission stopped before the case

Owner: menu integration Lead4672642e. Bead3.32; related closed build repair3.33. Dec4 2026,11:25 ET. Candidate35 remains frozen; this is platform setup, not a product or SDK failure.

## Exact observed failure

After C4's ACTUAL11:23:02 release, parent first read `.tmp/013-paid35-capture.log` at11:25. The read-only resource check failed at Python line18:

```text
AssertionError: (2774397, '2774416', [0, 1, 2, 3, 4, 5, 6, 7])
```

Owned PID2774397/TID2774416 was on CPUs0–7 rather than allocated8–15. The SSH check returned1; Node's `execFileSync` propagated it from admission helper line26 through private adapter line17. No admission log was created and no product driver spawned. The two original contexts did not run. No screenshot or functional result exists for candidate35.

## Expected behavior

All threads of all processes belonging to the exact owned browser cgroup must be on8–15, with16GiB memory cap and zero swap, before EACH serial case. This is Center/C4 resource admission, not a new product acceptance rule. An out-of-allocation thread must prevent context creation.

## Execution path

Center GO → C4 native claim6a44871730474e39a46c1d2393c2f5f1 and full assignment → window start → exact retained neutral/helper hashes → `systemd-run` own paid35 unit with AllowedCPUs8–15/MemoryMax16G/MemorySwapMax0 → `taskset -c8-15` starts the retained Node browser owner → private transports → existing Pico-only free/paid token preparation → newly approved per-case read-only checker → measured out-of-allocation TID → uncaught error → wrapper exit1 BEFORE unchanged product driver spawn.

## Most likely root cause

The launcher applied startup affinity, but the existing mandatory post-launch ALL-owned-thread repin/final-read step was omitted. Startup `taskset` did not establish the required final affinity for every actual Chrome thread. The measured mask directly contradicts that assumption. The checker correctly stopped the run; relaxing it would not repair the allocation violation.

Why this particular Chrome thread obtained0–7 is NOT established. An internal thread-affinity reset is plausible; the process was stopped before diagnosis, so its thread name and reset origin were not captured. This does not change the missing operational step or authorize a browser/SDK change.

## Alternatives and why previous attempts failed

1. Startup affinity is insufficient for some Chrome threads: directly supported by measured0–7 despite launch8–15. Restore the already-required ALL-thread repin, then final read.
2. A cgroup cpuset may not be enforcing the requested AllowedCPUs property: not independently measured because the checker stopped at the first TID. Inspect actual effective cpuset and per-thread masks in the next allocated slot; do not claim enforcement from a property alone.
3. Authentication failed: contradicted by reaching the later admission call after the existing free/paid token loop. No credential or account change is justified.
4. Product/SDK/artwork failure: not tested; the driver never spawned. Candidate35's independently verified18 frozen suppliers and exact JPG bytes remain valid built evidence.

No attempt retried this failure. The first new diagnostic34 artifact had a different, repaired supplier-freeze defect; it was rejected, not used. Applying only parent-process `taskset` treated startup as sufficient and omitted the old explicit final ALL-thread operation.

## Minimal reproduction and proposed verification

The observed sequence is one real owner launch followed by the read-only all-thread check before any context. In a NEW Center/C4 allocation, collect exact cgroup/PIDs/TIDs, restore the existing all-owned-thread affinity operation, then independently reread EVERY owned thread plus full memory/swap/effective-cpuset state immediately before each original case. The checker must still reject any non8–15 thread. This distinguishes successful operational pinning from a fake pass, and exposes any recurring affinity reset. Do not reproduce on an unclaimed Spark or add contexts.

## Recommended smallest fix

Restore the existing scoped ALL-owned-PID/thread repin before the unchanged read-only final admission at each case boundary. Keep the original token path, two-case loop, guards, product driver, browser helper, neutral fixture and frozen35 build unchanged. C4 confirmed the writable resource-control restoration at11:29 ET. The new local36 boundary restores scoped taskset-all → reread → repin-stragglers, then calls an unchanged final read-only check; JS and embedded-Python syntax pass. The read-only Python exactly equals35 except its new unit name. Center granted NEW11:35–11:55; NEW native claim/full assignment/start are still required. Local preparation is not a successful real-resource verification. This is no product code change, install, SDK intake or new validation framework.

## Return and preservation

Stop11:19:48; truthful failed/ExecMain143/MainPID0 retained, no reset-failed. Jobs22/23/28 collected143/0/1. Independent11:22:31 proof: all6exact PIDs, cgroup, actual profile directories, remote39595/5173, local43931/5301 and privateqa35 socket absent. The first overstrict empty-temp-root check encountered a regular file dated08:16:29Z; inspection identified it as pre-window, not a current profile, and it was retained. C4 actually released11:23:02 BEFORE the first log read. No retry/carryover or new Spark query follows.

## Debugging record

Problem: Corrected paid Preview replay never reached a product context.
Observed symptom: PID2774397/TID2774416 measured affinity0–7; resource admission returned1.
Root cause: Existing post-launch ALL-owned-thread repin/final-read step omitted; startup affinity was insufficient.
Evidence: Actual capture log lines1–59, private adapter line17, admission helper line18, exact launch/return records.
Failed approaches: Startup taskset alone; no retry or checker relaxation.
Corrective action: Restore the already-required scoped repin before unchanged final read-only admission, subject to C4 confirmation/new allocation.
Verification test: Every actual owned PID/TID8–15 plus16GiB/swap0/effective cpuset before each original case; then actual two paid flows and original-reference comparison.
Related files/components: Frozen build35; temporary private adapter/admission helper; retained browser owner; Bead3.32.
Remaining uncertainty: Which browser thread changed affinity and why; actual effective cpuset; corrected product and visual outcomes not exercised.

## Second attempt: optional CPU-set metadata became a fatal dependency

### Observed failure and expected behavior

C4 actually released claimc76c19bf8a85404ab0d36572910c8a72 at11:42:23. First log read was11:43:39, after release. `.tmp/013-paid36-capture.log` reports:

```text
FileNotFoundError: [Errno 2] No such file or directory: '/sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-round5-4672642e-paid36.service/cpuset.cpus.effective'
```

The standard repin DID work: actual resource-only record16:37:44.588Z shows71owned threads, initially mixed0–7/8–15, finally ALL8–15, with no stragglers. The next checker passed its actual service/16GiB/zero-swap/all-thread-mask assertions, then crashed while constructing JSON for an additional CPU-set diagnostic field. Neither product driver/context ran.

### Causal path and root cause

Private adapter → restored scoped repin → unchanged final checker → mandatory memory/swap and ALLthread assertions → unconditional read of optional `cpuset.cpus.effective` in the final print → FileNotFoundError → checker/boundary/adapter exit1. The user service does not expose that file. The exact controller-delegation reason is unknown and does not justify shared system changes. The helper incorrectly made diagnostic metadata availability a condition of running the product. The actual allocation obligations are still16GiB/zero swap and every owned thread8–15, not inventing an exposed CPU-set file.

### Alternatives, previous fix and unknowns

The previous missing-repin defect was repaired, proven by the actual71-thread final read. Authentication, product behavior and supplier/artwork correctness are not the cause of this exception. This is not evidence that CPU8–15 or the memory/swap checks failed: their assertions precede the missing-file read. No relaxation of those checks is warranted. Effective CPU-set metadata is unavailable, not an invented value; the precise controller setup and actual corrected product outcomes remain unknown.

### Minimal reproduction and verification before another booking

The exact checker program completes all mandatory checks against an owned unit whose CPU-set metadata file is absent, then fails on its output field. C4 instructed: keep the next fix minimal and verify the FULL local wrapper path before another booking. Execute the actual private adapter → scoped pin wrapper → final checker → two original driver intents using clearly labeled local control-test doubles, not a browser or product-acceptance simulation. Cover absent and present optional CPU metadata, and ensure out-of-range affinity and invalid memory/swap still prevent driver spawn. This is control-harness source proof ONLY; actual Spark admission and product flows remain necessary.

### Smallest corrective action

Make only the diagnostic CPU-set read conditional on file existence; record JSONnull when absent, never fabricate8–15 or claim enforcement. Preserve every mandatory service/ownership/16GiB/swap0/ALLthread assertion, original private RAM token path and two-case loop, driver, fixture, browser helper and frozen35 product. Preserve failed35/36 helper identities/logs; prepare unique37 control files only after the diagnosis. No new validation framework, installs, shared controller changes, extra contexts or further booking before full local control-path verification.

### Exact return

Paid36 invocation18ceebba67ec4565a7f5a0c371ba39fd stopped11:41:17; failed143/MainPID0 retained. Jobs46/47/48 collected143/0/1. Fresh independent11:41:44 proof: all6exact PIDs2779325/337/339/340/355/361 gone, CG/profileDIRS gone, remote38005/5173 and local43931/5301 closed, qa36 socket absent. Historical regular temporary file retained; control-exit255 correctly means already absent. C4 owner release11:42:23 preceded all diagnosis; no retry under that allocation.

Problem: Second paid Preview attempt also stopped before product context.
Observed symptom: Missing optional cpuset.cpus.effective during JSON output.
Root cause: Unconditional diagnostic read introduced an unsupported platform-file dependency.
Evidence: Actual81-line log and actual71-thread repin record; mandatory assertions precede failing output read.
Failed approaches: Restoring repin repaired the first defect but did not exercise the later optional-metadata path locally.
Corrective action: Conditional diagnostic read only, null when absent; mandatory checks unchanged.
Verification test: Full actual local wrapper control chain with absence/presence and rejecting negative cases, then actual allocated two-case flow.
Remaining uncertainty: Underlying controller setup, new actual admission and product/visual outcomes.
