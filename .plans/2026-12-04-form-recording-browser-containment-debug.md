# Headless Chromium escaped the service's resource limits

Owner: Task Lead session-aea0dbac-1652-439d-97e6-f016fdc9eb49. Bead: aerobeat-web-assembly-f0hw.13. App82f98247/driveradb4bc8b/API82decef were unchanged. This diagnosis precedes the next launcher change.

## Exact observed failure

The03:15–03:40 Spark-B attempt was ABORTED before any browser context, tunnel or product test. Independent full-width `ps` returned:

```
2213653 0::/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-fr0315b-94e8.service
2213676 0::/user.slice/user-1000.slice/user@1000.service/app.slice/app-org.chromium.Chromium-2213676.scope
```

Browser2213676 was an actual child of launcher2213653 and used the exact owned profile, but its native cgroup was a SIBLING, not a descendant. Therefore the service's8GiB/CPU8–15/runtime deadline/control-group kill did not cover it. Job161 failed exit4 before opening its tunnel. No new54/56 result exists; that is the previous product attempt.

## Expected behavior

The actual browser and all descendants must stay inside the owned service's native resource limits and independent hard stop before the first context/test. Verify the complete actual cgroup path, not a truncated display column or parent process ID alone. Do not change product behavior or disable existing checks.

## Execution path

1. C4 explicitly assigned its NEW074bba6fbd324fe69d2473c9a34c68fb claim. A fresh native list confirmed its actual owner, project,8GiB and gpu=false immediately before launch.
2. The approved Node launcher ran from a bounded transient service. It launched one real headless Chromium with zero contexts.
3. The browser process existed with the expected parent, executable and fake-camera/profile arguments.
4. An ordinary `ps` cgroup column was truncated; it could not independently establish containment.
5. Parent's full-width inspection saw the browser's separate `app-org.chromium.Chromium-2213676.scope` and refused to start forwarding or tests.
6. Parent ordered exact owned-service and escaped-scope cleanup. No retry occurred.

## Most likely root cause

Chromium can move its own PID into an application scope through the user's desktop D-Bus/systemd session. The observed scope name matches that behavior. Being spawned by `exec` from a bounded service is therefore not enough. Upstream `components/dbus/xdg/systemd.cc` constructs an application scope and calls `StartTransientUnit` with the current PID; `content/app/content_main.cc` documents a disabled session-bus address for avoiding the desktop auto-launch path. This explains the actual child-parent relationship coexisting with a sibling cgroup.

Source references: https://github.com/chromium/chromium/blob/280343bc7087b44b511a2bd0c72be7786904cc39/components/dbus/xdg/systemd.cc and https://chromium.googlesource.com/chromium/src/+/main/content/app/content_main.cc . These support the mechanism; native verification remains required on the installed Chrome151 build.

## Alternative hypotheses

1. Wrong process or a reused profile: contradicted by the exact PID/PPID, fresh root/profile, executable, args and private socket ownership.
2. The scope was nested below the service: contradicted by full paths above. Withdraw that inference for this attempt.
3. Service resource settings were absent: contradicted by native systemd readback; they were set on the service but did not apply to the escaped sibling.
4. Product/recording failure: no context or case was started, so this attempt supplies no such evidence.

## Why previous approaches failed

The wrapper correctly bounded its service and killed that control group. It incorrectly assumed every child would remain in it. A truncated cgroup column and a correct PPID cannot prove that assumption. Increasing the deadline or retrying the unchanged launcher would not address the cause. Do not add a second resource-control framework around an avoidable desktop interaction.

## Unknowns

The exact installed Chromium D-Bus call was not traced. It is not necessary to trace desktop internals before trying the smallest supported headless setting. Whether disabling the session bus keeps this binary in the service, and whether the existing fake-camera/IWER flow still runs, require one fresh authorized native attempt. No result is invented for that candidate.

## Minimal reproduction

Launch the actual headless browser from a bounded user service with the desktop session bus available. Inspect both complete cgroup paths before creating contexts. The observed attempt produced the sibling application scope despite a correct process parent. This behavior need not recur in every environment; only fresh full-path readback is authoritative.

## Proposed verification

In a NEW Center window and C4-owned assigned claim, launch once with the candidate setting. Before any context/tunnel/test, read actual full-width cgroups for launcher and browser, native service limits/deadline, exact profile/socket and actual recorded-camera argv. Both paths must match the exact owned service or a true descendant separated by `/`. If not, abort and clean exactly; do not weaken the check or retry. If containment passes, run the unchanged one paired quiet/monthly-warning/save/decode/Stop case. Verify complete group removal during cleanup.

## Recommended fix

Set `DBUS_SESSION_BUS_ADDRESS=disabled:` only in the owned headless launcher environment. Keep the existing user-service resource limits and hard stop. This prevents the browser's optional desktop session-bus self-registration rather than chasing it into another scope. It does not change the user's desktop or global environment. C4 explicitly accepted this approach at03:20–03:21 and requires fresh full-path proof before any case. No public AeroBeat source or new visible UI is needed.

## Cleanup and release

Helper verified exact ownership and cleaned03:19:36. Parent independently verified03:20:23 that PIDs2213653/2213676, BOTH service and escaped-scope cgroups, both units, owned root/profile, remote45451/5173 and local46451/45388 were absent. Both units were not-found/inactive with empty control groups; service MainPID0. Job161 was collected exit4; no tunnel started. Lifecycle1nquw closed for aborted cleanup only. Reminder12 deleted. C4 received `[spark-b done]` and confirmed actual owner release03:20:47. Parent's native registry LIST query succeeded03:22; no Lead/helper claim mutation occurred. Center received the exact early-cleanup/release result. No claim or workload remains from this attempt. No private endpoint is retained here.

## Debugging record

```text
Problem: Chromium escaped the owned user service into a sibling desktop scope.
Observed symptom: Full cgroup paths differ outside the service despite correct PPID.
Root cause: Desktop D-Bus application-scope self-registration; installed-call trace not collected.
Evidence: Actual full-width ps, service properties, exact PID/profile/socket readback.
Failed approaches: Service-only limits and parent PID do not prove browser containment.
Corrective action: Disable session bus only for this headless launch; keep native service limits.
Verification test: Fresh full-path proof BEFORE one unchanged real paired journey.
Related files/components: Scratch launcher environment and native lifecycle; not product source.
Remaining uncertainty: Candidate's installed-binary containment and genuine paired save/decode.
```

## Actual verification, Dec4 03:35–03:48 ET

The minimal service-local bus setting passed the real boundary check. Fresh launcher2217055/browser2217075 both had the complete actual cgroup `0::/user.slice/user-1000.slice/user@1000.service/app.slice/aerobeat-fr0335b-6a0d.service`. Native service readback confirmed8GiB, CPUs8–15,800% quota, control-group kill, one-second stop grace, disabled session bus and hard stop03:54:57. Parent independently verified those facts03:38:13 BEFORE opening the tunnel, contexts or test. The final native readback03:44:50 still showed both exact PIDs inside that group after the workload.

The unchanged affected paired run passed165/165 in297 seconds: product82f98247/test369a77ab/API82decef, real camera/CV/IWER/MediaRecorder/HTTP, both ordered silent videos drained, finalized and decoded493 frames each. Parent viewed the actual native status and Feedback captures. Synthetic identity and budget ledger were used; this is local-built proof, not installed billing/storage/model proof. Result directory: `.tmp/integration-e2e/local-20261204-083844`; job173 collected exit0.

Helper cleanup03:45:21 and Parent independent03:46:16 verified exact PIDs, ENTIRE service group, sibling-scope query/group, units, root/profile, forwarding SSH and four ports absent. Coordinator OWNED and actually releasedfe1f0b6bf5c24ed0908dd807bac40c2a03:46:43.862946; Parent native registry03:48:22 confirmed no B claims. Jobs172/173 collected, lifecyclei7x9s closed, reminder14 deleted and Center complete772b4773 sent. No retry or second framework was needed. Private endpoint stays only in local private logs.

The native D-Bus call itself was not traced. The before/after full-path result supports the proposed mechanism and proves this installed binary stayed bounded under the actual affected workflow. Future launches still require their own complete native readback; this result never licenses PPID-only inference.
