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

## Third attempt: client and browser fixture paths were not distinguished

### Exact observed failure

C4 actually released claimb01355ad16e1420e8f024566565d8c8c at12:09:44. First capture-log read12:10:09 then showed:

```text
ADMISSION_PASS 2026-12-04T17:07:33.600467+00:00 ownedPIDs=6 ALLthreads=72
FAIL round5-account-capture actual browser uses recorded fake camera, never a physical fallback :: {"fakeDevice":true,"fakePermission":true,"recordedFile":false}
ORACLE integration-e2e FAIL (0/1 steps; journeys round5-account-capture; target local dist-integration; build ?; test @285ad56b; seconds {"round5-account-capture":1})
```

Only the first flat driver reached its first camera-safety assertion. The product page/build did not load; no corrected visual or functional outcome exists yet.

### Expected behavior and execution path

The Pico client uses its LOCAL copy to satisfy `fakeCamera()` at driver163–166. The browser actually runs on Spark using its REMOTE copy. The driver already supports this split at1564–1568: when a remote browser is selected, `AEROBEAT_E2E_BROWSER_CAMERA_Y4M` overrides the local client path for the actual Chrome command-line comparison. All three guards (fake device, automatic permission, exact recorded file) must remain true.

Private adapter → actual scoped pin → actual final admissionPASS72threads/16GiB/swap0 → original flat driver → real `Browser.getBrowserCommandLine` → missing dedicated remote-path variable causes fallback to Pico `y4m` → literal comparison with the Spark capture-file argument fails → first guard correctly rejects → adapter exits1 without starting IWER.

### Root cause and alternatives

The launch command omitted the EXISTING `AEROBEAT_E2E_BROWSER_CAMERA_Y4M`. It supplied only local `.tmp/013-account-neutral/account-neutral.y4m`. Actual owner helper4852 used `/home/derrick/aerobeat-release/round5-4672642e-c12a231a/.tmp/integration-e2e/cache/account-neutral-28.y4m`. The two are intentionally different paths for the same86bd5d62 recorded bytes; actual remote hash check passed before browser launch. Driver1566 selects the incorrect local fallback unless the dedicated remote-path variable is present. This is a launch-configuration omission, not a reason to weaken or rewrite the safety check.

A wrong camera byte sequence is contradicted by the actual prelaunch hash PASS. Physical fallback is contradicted by the two true fake-media flags and the exact retained helper launch source. Product, SDK, authentication and artwork defects cannot explain this pre-navigation assertion. A different browser endpoint is unlikely: the unique actual owner endpoint was used; the retained helper launch explicitly supplies the remote file. The exact local reproduction below checks the path-selection cause rather than asserting a product pass.

### Why earlier repairs did not cover this

The first repair restored all-thread affinity. The second made optional CPU metadata nullable. Both now passed on the actual machine:72threads on8–15, actual16GiB/swap0, optional CPU metadata null. The15/15 local test intentionally covered the full wrapper CONTROL chain and original driver intents, not the browser driver's downstream camera assertion. It did not claim a game pass. The manual launch still omitted an existing split-host variable. No resource-check code change is needed.

### Unknowns, minimal reproduction and verification

Actual corrected menus and screenshots remain unknown; only a new properly assigned original two-case run can resolve them. The minimal local reproduction executes the EXACT driver1566–1568 guard expression against retained helper launch arguments: omit the dedicated remote variable and recordedFile isfalse; supply the actual remote path and all three guards aretrue; supply a wrong remote path and recordedFile remainsfalse. Also verify immutable driver/helper hashes and unchanged client fixture bytes. This is a focused launch-configuration SOURCE check, with no browser/network/credentials or product acceptance.

### Smallest corrective action

Only add `AEROBEAT_E2E_BROWSER_CAMERA_Y4M=/home/derrick/aerobeat-release/round5-4672642e-c12a231a/.tmp/integration-e2e/cache/account-neutral-28.y4m` to the NEXT Pico wrapper invocation, alongside the existing local `AEROBEAT_E2E_CAMERA_Y4M`. Keep every driver guard, actual recorded camera file, private adapter, standard scoped pin/final check, frozen35 product and18approved suppliers unchanged. No rerun under the old GO, no script/auth/SDK/fixture modification, no install or extra context. Verify the local configuration selection before another request; fresh CenterGO/C4nativeclaim/fullassignment/start is still required.

### Exact return

Actual owner started12:06:49; wrapper12:07:28 before latest12:10. Mandatory admissionPASS12:07:33.600Z. Wrapper70 exit1 was announced12:08:44; no product log was read until release. Stop12:08:59 retained failed143/MainPID0. Jobs68/69/70 collected143/0/1. Independent12:09:19 verified exact6PIDs2832853/865/867/868/883/889, CG/profileDIRS, remote37689/5173, local43931/5301 and qa37socket absent. Historical regular file retained; actual mux-exit255 meant already absent. C4 release12:09:44/fallbackcancel preceded diagnosis.

Problem: First paid flat driver rejected the recording-path guard before product navigation.
Observed symptom: fakeDevice/permission true, recordedFile false;0/1steps/1second/buildunknown.
Root cause: Existing dedicated REMOTE-camera-path environment variable omitted from Pico launch.
Evidence: Driver163–166/1564–1568, unchanged helper4852 launch14, actual owner hash/fixture record and7-line capture log.
Failed approaches: Resource fixes succeeded but did not validate a downstream driver-launch configuration field.
Corrective action: Supply only the existing remote-path variable alongside the correct local-copy variable.
Verification test: Execute exact guard locally: absent=false, correct=true, wrong=false; immutable source/fixture hashes preserved.
Related files/components: Original e2e driver/private Pico invocation/retained single-browser helper; no product-code change.
Remaining uncertainty: New actual original-case flow and unchanged-reference screenshot comparison.

## Confirmed correction: original two cases now pass

The existing camera-path setting, without any driver/product/guard edit, resolved the third failure. Before the new booking, the ACTUAL sourced `.tmp/013-paid38.env` passed5/5 checks using the exact original driver's camera expression (omitted=false, correct=true, wrong=false, actual configuration and immutable-source checks). The full actual identity38 control chain independently passed15/15 in1.67seconds. These remain source-only setup checks.

The subsequent real paid run passed128/128 on unchanged build35/assembly972a9803+/all18approved old suppliers: flat52/52 in43seconds (`local-20261204-172057`), IWER76/76 in42seconds (`local-20261204-172141`). The original first flat safety check now recorded all three flags TRUE. Actual mandatory admission passed70then97threads before the two respective cases,16GiB/swap0. Both native paid flows and free-downgrade/lock/no implicit Play/shared-world/zero-error checks passed. This is local-built functional proof, not original-reference visual acceptance or whole-workout/public/headset proof. Existing7c owns the same-reference comparison.

The exact final return is recorded in the active plan: claimf4628256f7b646e7be7ba06f1462c31f/paid38 stopped12:23:34, independent seven-PID/group/profile/port/socket absence12:23:56, actual C4 release12:24:24/fallbackcancel, first product-log read12:27:58. Jobs80/82/84 collected143/0/0. No retry or additional context. All prior failures, source checks and artifacts are preserved rather than relabeled as passes.
