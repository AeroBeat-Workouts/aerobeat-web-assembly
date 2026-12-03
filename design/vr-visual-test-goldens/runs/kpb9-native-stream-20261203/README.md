# Native diagnostic: trace export works; one browser frame still fails

## Exact observed failure

The genuine unchanged022 daily155→849a run reports `FAIL advance 7b EVERY native XR interval throughout first live song and next preparation is <=250ms`. Overall10/11 FAIL. First-song-ready83458.2→completed matching advancing next PLAYING325498.3ms contains2434 intervals. The sole over-limit interval is113353.000→113645.200ms, **292.200ms**, about30s after readiness. Next largest238.0/234.9ms pass250. Music-EOF→PLAYING5057.4–5137.1ms passes5500; inclusive boundary129.9ms passes250. These passes are not overall clearance.

Same immutable product: assembly02219025, authoring8f345677/audio0038445, `dist-kpb9-private-reuse-phase-after`. The90ef389d runner repair is observation/export only. No product edit, screenshot, scene barrier, clock reset/freeze, mask, threshold change or favorable search occurred. Native matrix ownerC19, row `transition-kpb9`, stays FAIL.

## Expected behavior

Every inclusive whole-preparation XR interval must be at most250ms. Keep the real5500ms music-EOF→completed advancing matching PLAYING limit, native countdown and all existing world/XR/calibration/scoring guarantees. A faster transition does not excuse a failing first-song frame.

## Execution path and new task evidence

Menu→VR→actual daily first song→native XR callback→rendering/HUD JavaScript→browser layer update→next callback. The complete263860052-byte trace parses903971events. Matching daily-document `navigationStart` is4386919229340us, frame7E00079B93316C3BA07A5FEA834CE2CE. Same-document alignment is performance.now(ms)=(trace.ts−4386919229340)/1000; no wall-clock substitution.

Renderer main pid=tid1834801 has `ThreadControllerImpl::RunTask` at4387032580395us, duration283113us, threadCPU227867us, covering113351.055–113634.168ms. Exact posted-from args: src_file=`cc/trees/proxy_impl.cc`, src_func=`ScheduledActionSendBeginMainFrame`, src_line=802. This proves compositor-posted BeginMainFrame task provenance, not its native leaf.

Nested `FireAnimationFrame` id2815 lasts47451us. `FunctionCall onDeviceFrame` (script9,line2,column65224) at4387032580478 lasts47426us. Sampled JavaScript includes tick→update→runXrFrame→syncXrHud→setXrHud→upload, and tick→render→renderForward→activateShader→finalize. These explain only the initial47.4ms.

`Layerize` at4387032628261 lasts51us and ends113398.972ms. The next main-thread IntersectionObserver computation starts113634.140ms. This **235.168ms post-Layerize span** has653 CPU-profiler samples, weighted235256us, all root→(program), codeType=other/scriptId0; threadCPU delta180932us. It remains inside that BeginMainFrame task. `BlinkScheduler_OnTaskCompleted` has empty args and supplies no downstream caller.

GPU-main pid/tid1834733 has an overlapping232216us task posted from scheduler.cc:439/TryScheduleSequence, but only626us threadCPU. There is no sampled wait chain or flow link establishing causality or direction. Overlap is not proof that GPU work caused the renderer gap.

## Most likely root cause

**Not established.** The failure is now localized to native browser work inside the compositor-posted main-frame task after layer updating. There is still no defensible product-code seam. Calling the initial47ms JavaScript, prefetch, shader compilation, GPU, GC or cache work the cause would exceed the evidence.

## Alternative hypotheses

Native compositor/lifecycle work, native memory/resource handling, and instrumentation/emulation effects remain possible areas. The available stack does not support a reliable ranking among them. GPU overlap alone neither proves nor excludes a wait. Acquisition was active, so indirect effects cannot be excluded merely because the enclosing task is a frame dispatch.

The identifiable238.0ms interval contains BlobReaderClient→s.onsuccess in api-content-BQuXZmeT.js line2,column41329. The234.9ms interval contains IDBDatabaseCallbacks→r.oncomplete, column37182. They are real preparation work, but are under250 and are not the enclosing task for the292.2ms failure. Do not optimize them as a purported fix for this gap.

## Why earlier changes did not close this gate

The verified-snapshot/audio-reuse product changes reduced the actual transition to about5.1s; they did not demonstrate a fix for this separate first-song native frame. Older complete tracing showed the same HUD/render then unattributed-native pattern but lacked the enclosing task metadata. Similar duration does not prove the same hidden native leaf.

The first expanded trace could not be exported because the old writer concatenated beyond V8's string limit. Incremental existing-stream writes and22 focused source regressions repaired that observed exporter defect. This actual run confirms a complete trace is now persisted. Exporter repair is not a product frame fix.

## Unknowns and proposed verification

Missing: the native C++ stack or child-operation span during the235ms renderer segment, and a wait chain if alleging GPU causation. Also unproven: the product trigger and whether the same operation explains the older gap.

Next smallest check is native sampling of the renderer-main BeginMainFrame segment on one newly authorized genuine run. First inspect the availability, symbols and actual OS permissions of existing native profiling tools. Do not assume a sudo grant, install tools, change host policy, launch a new framework or repeat a generic JavaScript/category sweep. If permission or symbols are unavailable, report that observed dependency and ask the assigned Coordinator for the narrow next action.

## Passive readiness and cheap source follow-up,14:10 ET

Coordinator approved native readiness, but asked for cheap DOM/layer and emulator controls first. Center authorized only passive inspection while the four-host DeepSeek recipe runs. Actual13:55/14:02 inspection: perf7.0.14 and nsys2025.3.2 installed; Chromium ARM64 ELF not stripped, .symtab/.strtab present, build-id ed8ca6717738b47d7c3fd29d4bbf8b1a6cb12788. No symbol download is needed. Host perf_event_paranoid=4, uid1000, empty caller/file capabilities; Center has no established approved privileged sampling path. No perf event was opened, so this is a readiness constraint, not a tested EPERM. No sudo, installation, host-policy change, browser or profiler ran.

Existing-trace cheap check shows style elementCount16 and dirtyObjects24/total40 on the offending callback versus1/5of40 on adjacent frames. Style1.389ms/layout.884ms/paint.028ms/Layerize.051ms do not account for235ms. This is not a layer-tree diff or no-DOM-change control.

Read-only source workerc370 proved that normal XR HUD uses a detached canvas, not CanvasFont. The IWER30s release timer exists but direct-pose runner does not arm it or install DevUI. Concrete writers are ordinary DOM Flow HUD whole-shadow-subtree replacement on changed snapshots, and per-frame transport styles/attributes/time text. Style elementCount is NOT an added-element count. No exact writer or native causation at the failing callback is proven.

Coordinator approved the bounded counterfactual at14:10 ET (answer to8004400c). Coder343e2e05 started14:13 in an isolated UI worktree at exactefa45a6; canonical SDK checkout is untouched. Parent will compose exact022 with only the UI producer changed. No real-build result exists yet. The approved next cheap product counterfactual is to isolate a UI producer candidate that retains identical markup/styles/nodes and updates only score/combo/multiplier text and ring attributes. Identity/value regression plus existing UI checks, then compose same022 with only UI pin changed and repeat unchanged genuine gates. No HUD suppression, world freeze, screenshot mask or visible redesign. Canonical SDK checkout remains untouched; no publication/install authority. If native tail persists, that is evidence against this candidate, not permission to claim a fix. Do not add a large diagnostic framework before this simpler discriminating option is decided.

## Minimal reproduction

Existing hosted runner, same022 build, genuine daily155→849a, Quest2 IWER/software Chromium, CPU×4, performance-only/profile/native-task-profile, stop after next playable. No visual barriers or screenshots. Three genuine captures have observed a sole whole-run maximum292.1/280.7/292.2ms; absence conditions and a native-leaf counterfactual have not been established. Preserve all failed results.

## Recommended fix

No speculative product edit is justified yet. Obtain the missing native stack, identify an actual product seam if present, then implement only the smallest demonstrated fix and repeat the unchanged real-build gates. Do not weaken250ms or substitute source tests for actual boundary evidence.

## Resource return and retained artifacts

Actual start13:28:31 ET Dec3. Owner hardstop13:44, fresh GO13:25–13:45 honored. Independent13:36:04 known PIDs/groups1834526/1834703/1834762 and actual listeners5173/39097 absent. Transfer52 finished; exact claimdb97baf07322460abfad7542c2aa6e8c released13:38:47. Center completeeca690bc delivered13:40:29, before13:45. Reminder62 deleted. No browser/controller/server/tunnel/waiter/claim/transfer remains. No further case or future admission requested until a specific executable check is ready.

Original profile/log/owner files are retained here. Raw263MB trace is intentionally outside Git, retained locally and on the original owned Spark root under `.tmp/private-reuse-native-stream-1325/advance-trace.json`. Read-only childb8fc3bc7 parsed the full trace and returned the exact task spans above; it made no edits or hardware use. Parent independently checked actual timing/profile guards and process/listener cleanup. Detailed native attribution is evidence only, not installed or overall acceptance.

## Debugging record

```text
Problem: daily transition acceptance still fails the whole-preparation frame bound.
Observed symptom: one292.2ms XR interval; transition5.057–5.137s and boundary129.9ms pass.
Root cause: UNKNOWN; enclosing compositor-posted BeginMainFrame task proven.
Evidence: complete903971-event trace;47.4ms JS then235.168ms native(program); actual profile/logs.
Failed approaches: JS-only trace lacked native owner; first expanded export exceeded V8 string limit.
Corrective action: existing stream writer fixed; next inspect native sampler/symbol/permission readiness.
Verification test: native stack at post-Layerize segment, then unchanged actual whole/boundary/latency checks.
Related components: existing hosted observer, Chromium BeginMainFrame, current022 actual daily build.
Remaining uncertainty: downstream native leaf, causal product seam, GPU wait chain, earlier-gap identity.
```
