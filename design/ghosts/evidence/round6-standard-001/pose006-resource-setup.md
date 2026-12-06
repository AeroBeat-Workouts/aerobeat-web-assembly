# Pose006 Spark-B setup, generation gap and actual validation replay

Prepared December 6, 2026, 01:58 EST for Bead aerobeat-web-assembly-pik7h. Artist owns pose source; this setup changes no geometry or poses. No stage, commit, publication, claim change, sudo, global install, model, browser or Blender invocation occurred.

## Decision

Run the approved pinned Blender executable directly inside the assigned systemd user service. Do not run rootful Docker: its daemon launches the actual process outside the calling user service. Docker was used only to create a **stopped** temporary container and copy files, then remove that owned container. It was never started.

Remote task root: `/home/derrick/aerobeat-asset-pilot/ghosts-r6-001`.
Executable: `blender-pinned/usr/bin/blender` under that root.
Pinned image: `sha256:828c4b3a2cf44c99f149863c6b3ad9aac1ec4386d0ae03fb9a16fcab329ae555`.
Copied its Blender data/scripts, ARM64 libraries, Python standard library and dist-packages into `blender-pinned/usr/` (824 MiB). This is task-local extraction, not a new Blender installation. Host dynamic-loader inspection resolves every linked dependency with the launcher's library search path: **missing=0**. This is not a Blender startup/import/render pass. Extraction emitted one harmless capability-xattr warning for unused `gst-ptp-helper`; no host privileges were added.

Staged inert files on B: `launch-ghosts-r6-blender.sh` and the unchanged existing `ghosts-r5-run-stage.py`. The launcher supplies relocated Blender scripts/data, image Python packages and libraries; `-b -t 4`, OMP/OpenBLAS/MKL=4, no visible CUDA devices. Keep the authored render engine CPU-only. Its service uses AllowedCPUs=0-7, CPUAffinity=0-7, MemoryMax=32G, MemorySwapMax=0, KillMode=control-group, 20-second stop grace and an absolute watchdog deadline (maximum 1200 seconds). The existing stage monitor samples whole-host used/available/swap every two seconds and terminates the owned child on used>=102 GiB or available<8 GiB. The launcher checks headroom before Blender starts.

## Observed host and installed confinement facts

- SSH destination identified itself as `dgx-spark-b`, ARM64, user derrick/UID1000; Tailscale IPv4 `100.71.80.71`.
- Standing claim14933e47ae114fcb9a5479bca18a7c0a was confirmed still owned by C4 in the hardware registry at 01:58; untouched.
- User manager MainPID414162; DelegateControllers=`cpu cpuset io memory pids`. No manager restart or controller modification.
- A **Python metadata-only** transient service `aerobeat-r6-pik7h-resource-check.service` actually ran with the same required CPU/memory properties. PID416502 was in `/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-r6-pik7h-resource-check.service`; actual affinity `[0,1,2,3,4,5,6,7]`, `cpuset.cpus.effective=0-7`, `memory.max=34359738368`, `memory.swap.max=0`. Exit0, runtime27ms, peak512KiB, swap peak0. This proves the installed user-manager resource mechanism, **not an actual Blender process**.
- 01:58 after setup: host used7062237184 bytes, available123600928768, host swap used2124021760. Pre-existing host swap is not service swap; do not disable/clear host swap. No running Docker containers; no Blender process. Earlier full Python process metadata showed only the standing Spark proxy and sudo broker, not a model workload.
- Independent setup cleanup: probe PID416502 physically absent; probe unit not-found/inactive and cgroup directory absent. Owned extraction container absent. Extraction remains intentionally for the later authorized run. No foreign process stopped.
- Local and remote `bash -n` pass. No Blender executable invocation, including `--version`, has been made. Startup, Python imports, rendering and actual Blender cgroup/thread snapshots remain the next coordinated check.

Shared guide owner is `/home/derrick/.dsh/projects/dsh-orchestration-agent`. Its installed checkout predates the new document; fetched origin/main (f21fe56c) without changing working files, read `docs/spark-cpuset-delegation.md` through `/tmp/pik7h-spark-cpuset-delegation.md`. Guide says all four Sparks passed cpuset rollout on December5 and requires user-unit launches, not parent-only affinity. Also read `/tmp/dsh-modeling-905e107c-published.md`.

## Exact later launch (NOT executed)

First coordinate with the artist/parent for the single workload window. Recheck exact B identity, standing claim, all owned/foreign heavy process and container state, host headroom and swap immediately before launch. Use the actual pose006 script/arguments and a NEW output directory; preserve005 and all prior evidence. No separate version-test workload is necessary.

On B, after that coordination:

```sh
root=/home/derrick/aerobeat-asset-pilot/ghosts-r6-001
export AEROBEAT_COMPUTE_STOP_AT=$(( $(date +%s) + 1200 ))
export AEROBEAT_RESOURCE_LOG=$root/pose006-memory.jsonl
# Replace SCRIPT and its trailing args with the artist's actual invocation.
bash "$root/launch-ghosts-r6-blender.sh" --python "$root/SCRIPT.py" -- ARTIST_ARGS \
  > "$root/pose006-stdout.log" 2>&1
```

Run via a managed background job only once the parent authorizes executable invocation. The exact service name is `aerobeat-r6-pose006.service`. The watchdog Python and actual Blender stay in that cgroup: starting a process session is not leaving a cgroup. The guard never calls Docker because no --container argument is supplied.

## Required during/after facts for the actual run

While Blender is alive, retain these actual facts (not merely unit properties):

```sh
systemctl --user show aerobeat-r6-pose006.service \
  -p MainPID -p ControlGroup -p AllowedCPUs -p EffectiveCPUs -p MemoryMax \
  -p MemorySwapMax -p RuntimeMaxUSec -p KillMode
python3 - <<'PY'
from pathlib import Path
import subprocess
unit='aerobeat-r6-pose006.service'
cg=subprocess.check_output(['systemctl','--user','show',unit,'-p','ControlGroup','--value'],text=True).strip()
assert cg
c=Path('/sys/fs/cgroup'+cg)
print('cgroup',cg)
for name in ['cpuset.cpus.effective','memory.max','memory.current','memory.swap.max','memory.swap.current']:
    print(name,(c/name).read_text().strip())
assert (c/'cpuset.cpus.effective').read_text().strip()=='0-7'
assert (c/'memory.max').read_text().strip()==str(32*2**30)
assert (c/'memory.swap.max').read_text().strip()=='0'
blender=False
for pid in (c/'cgroup.procs').read_text().split():
    p=Path('/proc')/pid
    print('process',pid,(p/'comm').read_text().strip(),(p/'cgroup').read_text().strip())
    assert (p/'cgroup').read_text().strip()=='0::'+cg
    blender |= (p/'comm').read_text().strip()=='blender'
    for task in (p/'task').iterdir():
        mask=next(s.split(':',1)[1].strip() for s in (task/'status').read_text().splitlines() if s.startswith('Cpus_allowed_list:'))
        print('thread',pid,task.name,mask)
        assert mask=='0-7'
assert blender, 'Snapshot must contain actual Blender, not only its watchdog'
PY
```

A process vanishing during sampling is not a passing snapshot: collect a fresh live snapshot. Retain before/during/after host memory, real service properties, actual Blender PID/exe/cgroup and every thread mask. Repeat during the meaningful rendering portion, not only startup. Four configured Blender render workers does not imply four total OS threads; every OS thread still must be in0-7.

On completion collect the actual launch exit/result and stdout/memory log. Check all recorded PIDs physically absent; check `/proc/*/exe` for the extracted executable and command lines for the owned script/root to catch an escape, not only service state. Verify no owned container/Blender/watchdog remains; retain actual post-run host memory and available/swap. Stop only this owned service if necessary; never other workloads. Claim stays C4's. Resource acceptance for Blender remains pending until these actual-process checks occur.

## Actual006 runtime, 02:03–02:05 EST

Parent coordinated the sole actual invocation via bash-1691. Parent-reported preflight: exact B100.71.80.71, host used7058104320/available123605061632 bytes, existing global swap2124017664; no Blender/container/model before start and empty GPU compute list.

Independent live inspection at02:04:05 found watchdog PID417937 and Blender PID417938 (parent417937). Process-list command selected the extracted `blender-pinned/usr/bin/blender`, `-b -t4 --python-exit-code1`, actual `ghosts-r6-rotation-only-blender.py`, base005/output006. This was a command-line path, **not a read of `/proc/417938/exe`**. Service was loaded/active/running; MainPID417937, ControlGroup=`/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-r6-pose006.service`, AllowedCPUs/EffectiveCPUs=`0-7`, MemoryMax34359738368, MemorySwapMax0, MemoryCurrent184504320, MemoryPeak214224896, MemorySwapPeak0.

**Actual-process coverage gap:** the next per-PID cgroup/exe/EVERY-thread capture missed the live window. At02:04:30 the unit had already completed and been garbage-collected; capture failed FileNotFoundError rather than passing. No actual Blender per-thread masks or `/proc/PID/cgroup` were retained by this worker; no repeat during rendering was possible. Service telemetry proves configuration, but this worker does NOT claim actual Blender cgroup/all-thread acceptance. Parent notified immediately. No automatic restart or additional Blender invocation attempted.

Journal: started02:03:16, completed02:04:22; consumed4min7.168s CPU,204.3MiB service peak,0B service swap peak. Subsequently unit not-found/inactive. Parent owns bash-1691's authoritative collected exit/stdout. Inventory in rigged-006: both GLBs, editable character.blend, build.json and24PNGs; not visual/source acceptance.

Actual memory log retained on B at `pose006-memory.jsonl` (copy `/tmp/pik7h-pose006-memory.jsonl`):33 samples spanning0–64.01s at two-second intervals. Highest sampled whole-host used7274926080 bytes; lowest available123388239872; global swap constant2124017664. No sampled host-stop threshold crossed. Live service peak214224896 agrees with journal204.3MiB.

Independent physical absence at02:05:12: PID417937 absent, PID417938 absent, actual service cgroup absent, no loaded matching unit, no running Docker containers. Full `/proc` executable/command scan found no Blender and no Python/Blender command referencing this task root, including no escaped extracted executable or watchdog. No process termination performed. After memory used7039586304/available123623579648/global swap2124017664 bytes. Standing claim untouched. Rendering completed, but missed per-thread/per-PID proof remains explicit; do not rerun without parent coordination.

## Authorized read-only validation replay — PASS, 02:09–02:10 EST

Parent explicitly authorized ONE minimal actual-Blender replay to close that observation gap. No prior-run all-thread claim is made. New probe `scripts/ghosts-r6-resource-probe.py` loads existing006 character.blend, asserts existing neutral bone rotations and existing CyclesCPU/fixed4-thread settings, renders exactly one existing frame with `write_still=False`, and never saves a blend, mesh, action or render file. No art code or candidate changed. The blend's SHA256 remained `c7a5c27b07672aa32403cbd2a8ba2e0609354e82448a46cc8a811d95a81125cc` before/after.

Fresh02:09 preflight independently confirmed exact dgx-spark-b/100.71.80.71, old417937/417938 absent, no old cgroup, no Blender or model process (only proxy/broker Python), no running container. Host used7028101120/available123635064832/swap2123964416 bytes. Launcher immediately before spawn measured used7038238720/available123624927232/swap2123952128. Same approved pin/service/resources; absolute deadline60seconds, fresh `pose006-validation-memory.jsonl`, no overlap/retry. Managed job **bash-1695** completed and was collected: **exit0**. Journal start02:09:10/end02:09:14; runtime4.024s,11.193CPU seconds.

Actual Blender4.0.2 PID420144 self-read `/proc/self/exe` as the extracted pinned binary and `/proc/self/cgroup` as `0::/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-r6-pose006.service`. Actual cgroup files in every snapshot: cpuset.cpus.effective0-7, memory.max34359738368, memory.swap.max0, memory.swap.current0. Ten stable complete thread snapshots retained:21threads before, EIGHT snapshots with23threads during the2.77-second CPU render (between actual Sample0/64 and64/64 log entries),21threads after. **EVERY observed live TID mask was exactly0-7**, including Blender's metadata sampler and render workers. Enumeration was bracketed by matching complete task sets; vanished/changing sets were retried, never counted as passes. This is actual in-render Blender observation, not merely a Docker client, affinity of its parent, or unit configuration.

Actual self-read cgroup peak reached191008768 bytes (~182.2MiB); service swap remained0. The final systemd summary reported only256KiB memory peak, inconsistent with the actual live cgroup observation; retain both, use the directly observed cgroup peak rather than claiming256KiB as Blender usage. Whole-host watchdog samples: at0s used7030509568/available123632656384; at2s used7185375232/available123477790720; swap constant2123952128. No threshold crossed.

Independent02:10:01 physical absence: actual Blender420144 absent, service cgroup absent; complete `/proc` exe/command scan found NO Blender, extracted-exe escape, task-root Python/watchdog. No running Docker container. No termination performed. Host after used7043125248/available123620040704/swap2123952128 bytes. Standing claim unchanged. Raw exact PID/TID masks, cgroup/exe/limits and render progress retained in `pose006-validation-stdout.log`; host samples in `pose006-validation-memory.jsonl` beside this note. Resource check is satisfied for this explicitly authorized read-only replay; it does not fabricate missing snapshots of the earlier authored run.
