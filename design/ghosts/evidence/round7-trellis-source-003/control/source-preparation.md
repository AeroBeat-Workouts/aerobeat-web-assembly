# Sampler-order repair — source preparation only

Assignment: aerobeat-web-assembly-yddvd.12.2. No workload, admission, claim, build, QA or scoring is authorized by these files. Parent retains SDK/morph ownership. All capturers and old evidence stay unchanged.

## Diagnosis before editing

- **Observed failure:** SCORE002 README line61 states that `actual-during.json` was taken after capture. Its `driver-during.txt` reads `MemoryMax=infinity`, `MemorySwapMax=infinity`, `ActiveState=inactive` after the transient unit unloaded.
- **Expected:** observe actual browser and local driver kernel threads and cgroup limits while both workloads are running, with CPU0–7,8GiB,noSwap.
- **Execution path:** contained C browser publishes endpoint → local systemd scorer runs unchanged capturer → scorer exits/unit unloads → separately issued metadata commands run too late. Browser remains alive, so its otherwise valid snapshot does not establish active-capture overlap.
- **Root cause:** observation was ordered after a foreground capture invocation. Live systemctl defaults after unload cannot substitute for kernel observations during that invocation.
- **Alternatives:** an actual confinement escape is not demonstrated; incorrect systemctl defaults alone do not prove one. The retained browser startup snapshot confirms its limits. A limit-setting bug remains distinguishable by reading live cgroup files, not inferred from launch arguments.
- **Previous approach:** the002 identifier-only reuse preserved startup/final browser checks but did not move the independent observation ahead of capture completion. No earlier source repair is claimed.
- **Unknowns:** the ephemeral original outer shell command was not retained as a source file. The retained44-line browser helper, actual-during JSON schema and systemctl text are available. Actual future scheduling/SSH/cgroup behavior is untested.
- **Minimal reproduction:** run a short transient foreground driver, then query its unit and snapshot the still-live browser. The driver's properties may be gone although its launch specified limits.
- **Verification:** source regression checks enforce observer-before-spawn order, live-child bracketing of both snapshots, actual ALLTID/cgroup reads and unchanged capturer files. Later integration must run the real approved capture once and inspect actual samples; source checks are not that acceptance.
- **Smallest fix:** wrap the existing local driver command inside its existing bounded systemd unit. Arm the sampler before spawning the unchanged command, poll both live cgroups while the child runs until the first complete overlapping sample, retain that sample, and wait for sampling before allowing the wrapper/unit to exit. Reuse the retained browser `owned`/`proof` enumeration and existing snapshot fields. Do not edit app/capturer/metrics or backfill002.

Problem: .11 late resource sampling.
Observed symptom: postcapture browser snapshot; unloaded local unit defaults.
Root cause: sampler runs after blocking driver completion.
Evidence: SCORE002 README61 and control/driver-during.txt.
Failed approaches: identifier-only reuse did not change outer ordering.
Corrective action: prearmed observer, child-live bracket, wrapper waits for observer.
Verification test: syntax and focused source regression only, then separately authorized actual003 integration.
Related files/components: retained browser.cjs owned/proof; actual-during.json; local transient driver unit.
Remaining uncertainty: no actual003 workload has run.
