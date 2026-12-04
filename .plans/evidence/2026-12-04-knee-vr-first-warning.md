# First real VR knee hits; console gate fails

The first IWER (emulated Quest) case successfully performed the upper-body knee in the real compiled application. It produced one native, non-shadow good hit, +50 points, at song time3360ms for center3317ms (offset+43ms). The whole case nevertheless FAILED because the final zero-unexpected-console-noise check found one Canvas2D repeated-readback performance hint. The remaining five cases were not run. No retry or case pass is claimed.

## Actual boundary and evidence

- Retained normal build: assembly8d45b215bd6b136c6df9c74fc40517e447657a4a / GP18ebb92e3b268ec8c24a45fc10f4423a8d795564, unchanged scored-play driver67e928/SHA35f9. HTML8d0fa96c / index-UoOvwKMp.js b019a47f; full build hashes are in the preceding camera run record.
- Existing project IWER bundle was copied from its verified local installation, SHA79fb12295642d3cbab36b28a2a4ba8b4a48a5053ce70057da2f249b67daa9780. No install, app change or rebuild occurred in this window.
- Job358 collectedexit1, service15.061seconds. Actual browser cgroup/8GiB and every owned startup PID/thread4–7 check passed BEFORE the context.
- Real binary import, persisted library selection, VR chart, existing knee control, real XR calibration and the actual VR Play button bound the canonical local-only/unranked action. Assertions passed for the shared native render stream, no legs/Flow ghost, real hold/path and exactly one native hit with exact timing tier/points.
- Final failure: `warning:Canvas2D: Multiple readback operations using getImageData are faster with the willReadFrequently attribute set to true.` No warning was ignored or reclassified.

All evidence is retained locally under `/home/derrick/.dsh/projects/aerobeat/.vr-height-dec3/.tmp/knee-vr-r1/`: `first/result.json`, preparation/scored/failed PNGs, `containment.json` and `absence.json`. Full stdout is `.tmp/knee-vr-r1-run.log`.

Both preparation and scored PNGs were inspected. The latter visibly shows Score50/Combo1. Preparation SHA88ed3b562aed48e949fa397b0f4e5373f9299643bc26d6e29ad6f3644884fd2e; scored SHA1d65c56a463968205843a7aec5a64d954ad53a5442b37928f6140bc7959a8fa5. This is actual built, synthetic-controller proof, not physical-device or approved-golden acceptance.

## Completed resource window

C4-owned claim3e0560cd51694420abf7f896b4f16b13 assigned spark-c08:45–08:55 ET, CPU4–7/8GiB/gpu=false/one context. All results were copied locally before done. Independent observation08:49:43 found the exact `aerobeat-c19-knee-qa-vr-r1.service` not found/inactive/MainPID0, its cgroup absent, all77 recorded startup PID/thread IDs absent (including Node797666 and browser797687), exact profileeSGQcs absent, no owned processes and no listeners36926/36927. C4 released at08:51:34. C4 and Center received done; Center received confirmed completion before08:55. No carryover or further remote work.

## Source correction in progress

C4 directed source repair, not a warning whitelist. Our renderer has an unflagged repeated-readback path: `src/renderer-facade.js` function `xrHudContext` calls `getContext("2d")`; `updateXrHud` redraws each changed HUD key and calls `getImageData` before uploading its texture. The icon-atlas path already requests `willReadFrequently:true`. The owned VR HUD is a definite repair candidate; only a rebuilt actual run can establish that no other origin remains.

Original renderer workerf19d65d0-fa02-44c6-828e-0685938fca8a was resumed and verified running at08:59:36. It owns the smallest HUD context-option/JSDoc/test repair plus the already-filed paired-face visual repaircj4yw.5. No timing, reach, native judgement, safety, UI control or console-policy change is authorized. Canonical renderer was clean atc0a94f3; frozen runtime renderer was23c17c205a3721d26ceb8958aec53318b286197c. Avoid unrelated intake.

## Bounded diagnosis before the source repair

**Expected behavior:** the normal VR action scores once with the documented tier and points, and the browser emits no unexpected noise. Both are separate assertions; a native hit alone cannot pass the complete case.

**Execution path:** normal VR Play → XR presentation requests the in-world score panel → `xrHudContext` creates its 2D canvas context without the readback option → `updateXrHud` redraws changed text and reads pixels with `getImageData` → those pixels upload to the HUD texture → Chromium reports repeated readback → the existing scored-play driver's final assertion181 fails. Actual preparation and scored images confirm this panel executed and changed from Score0 to50.

**Most likely cause:** our HUD context is not declared readback-heavy despite its repeated pixel reads. This exactly fits the browser's warning and explains why a VR-only canvas panel can warn while the six flat HTML-HUD cases did not. It is an owned renderer repair, not a reason to hide the warning.

**Alternatives, ranked:** (1) another canvas in the same page also reads repeatedly; still possible because the saved console entry has no call stack. CV creates a context without the option but has no direct `getImageData` source match. (2) a third-party readback emits the hint; less supported than the explicit owned HUD call. The icon atlas already requests the correct option. Do not alter dependencies or the console policy on these hypotheses.

**Previous fixes:** no Canvas2D fix has been tried. The accepted gameplay equal-song repair addressed an earlier native miss; this VR action now hits, so that old mechanism must not be reclassified as this console failure. No retry was made in the expired window.

**Unknowns:** whether another origin remains after repairing the owned HUD; whether the paired-face raster offset is visually clean at real camera and XR projection. Only the affected rebuilt flows resolve those questions.

**Minimal reproduction:** use the unchanged first `vr-both-normal` scored-play case on the retained normal build, entering through genuine import/calibration/VR Play. One run reached a native good hit and the final warning failure. No claim of statistical reproducibility is made from this single attempt.

**Verification before accepting a fix:** preserve every assertion and the console policy. The focused HUD source test must observe the 2D creation option while preserving pixel uploads. The next normal compiled first VR case must still score exactly once and have empty unexpected noise. If the hint remains, retain its existing listener location/call-site detail and investigate that actual origin rather than whitelist it. Then run the remaining five cases and inspect the affected paired images. Do not add a parallel simulation.

**Smallest recommended correction:** request `{ willReadFrequently: true }` at the owned HUD's first `getContext("2d")` call and update its narrow type annotation. Preserve alpha, dimensions, drawing, texture upload, public controls and scoring. Separately repair the demonstrated paired-depth conflict without moving calibrated geometry. Relevant regressions are HUD pixels/score changes, native scoring and paired/singleton material-state reset.

```text
Problem: First real VR knee case fails the final console check.
Observed symptom: One native good/+50 hit, followed by the exact Canvas2D repeated-readback hint.
Root cause: Most likely the owned VR HUD's unflagged repeated pixel readback; runtime confirmation pending.
Evidence: Real result/PNGs; xrHudContext and updateXrHud source chain; flat HTML-HUD cases clean.
Failed approaches: None for this hint; no warning whitelist or window retry attempted.
Corrective action: Set the owned HUD creation option; preserve all acceptance gates.
Verification test: Focused HUD option/upload test, then normal rebuilt first VR flow with unchanged scoring/noise assertions.
Related files/components: Renderer facade/HUD; existing scored-play driver; paired cue repair separately tracked.
Remaining uncertainty: Other canvas origins and actual repaired paired appearance, until the next affected build runs.
```

Next: collect and inspect the coherent renderer patch, update only its assembly pin, build normally, then obtain a NEW Center window/C4-owned claim for the existing six IWER cases and the affected paired camera states. Quest-ready review and physical feedback follow. Passing source checks alone cannot close VR taskcj4yw.4. Public0.1.3 remains untouched.
