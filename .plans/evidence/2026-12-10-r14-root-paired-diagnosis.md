# R14: keep the hidden-authoring work reduction; startup and frame targets remain unmet

December 10, 2026. Owner: Lead467; Coordinator: C4. Bounded Bead: `aerobeat-web-assembly-fz8cg.26`. Parent decision: **KEEP** the small Root change after the same frozen build ran on both actual Quests. The matched activation task is14%/8% shorter, and the exact unnecessary hidden-control work disappears on both. This is not a near1s startup, every-frame-under50ms, human-controller, pixel, audible or publication pass.

## What changed and what was tested

`src/index.js` changes only `syncDebugCameraPresentation()`: omit environment, test-presentation and equipment input refreshes while their actual authoring panel is hidden. Visible/open/reopen refreshes still use current state. Configuration, validation, camera/input/pose ownership, picker retirement and metadata synchronization remain unchanged. Hidden DOM values may be stale until the next visible refresh; public state/getters/events are unchanged. No new gate, serializer, validator, trust path or Preview wait was added.

One coder pass, one Parent review, four new source regressions and the two normal supplier tests pass. Worker statics pass; broader selected cases are297/299, with two reproduced existing fixture failures, not waived. The equipment browser oracle cannot boot because its old asset inventory expects11 rather than14. Follow-up `aerobeat-web-assembly-ibzaw` records all three gaps; no browser-oracle pass is claimed. The real build and both native flows below are separate evidence. Screenshot N/A for this nonvisual CPU correction; no golden rows are newly accepted.

Frozen source Root `914950c0c2a7ed86cfc69a3232dbe8327447ac5c`, tree `1a0ce207051d58a1e53e105cba1adb649bad97c6`, pushed on menu-integration. All20 supplier pins exactly match measured R12: Content03970872803eaf646d7440ec1719a0e78868e696/treeb0443022476272ba3dcd0904efb5fc88a0af0026; Renderer8f1c9c7127e6f2924fcaa9d14c1d4b82e3377934/tree4f34bb6b04b45cedefe4b4d43b2d73d74d0a5b47; Audio3a90 unchanged. R13b1 bookkeeping was dropped and is NOT this comparison's baseline.

Normal build65 passes1550 modules, frozen as `dist-dec10-preview-r14`. Never overwrite it or older candidates.
- Entry SHA256: d071a74bb00763b9b30f376d7bea34faac9617dc11ff6e54bdf21ad4ce09bfbd.
- Main: integration-BpPP-RZb.js; SHA256 cd540a5a99fc13cb04a3164192b3d5aae94e58c1a18ed3169ace32ffce56dbf5.
- Worker: content-preparation-worker-Ctuo42VE.js; SHA256 b07d5324168f1ea695f1aa3b17df07e2ac7b5046623dccd873312d69e3ad8960, identical to R12.

## The actual work reduction

One run/device supports this bounded work-removal decision, not general statistical latency claims. Parent confirms the four exact task durations directly in original traces. Analyst495 performs one read-only paired comparison and stops. Values below are milliseconds, R12→R14; sampled inclusive values are nested, NOT additive savings.

| Matched main activation | Quest2 | Quest3 |
|---|---:|---:|
| RunMicrotasks whole task |220.989→189.373|179.883→165.884|
| renderPresenters, sampled inclusive |76.786→47.263|55.185→38.297|
| syncDebugCameraPresentation, sampled inclusive |22.598→1.511|18.144→0.927|
| Three targeted control subtrees, sampled union |19.620→0|15.150→0|

Q2 main26253 task R14 starts141344.304ms; Q3 main30447 starts114210.534ms. No targeted subtree frames are sampled anywhere in R14 loading; R12 loading unions are22.967/17.846ms. Camera/metadata synchronization still executes. The actual conditional, removed subtrees and smaller parent/enclosing task reproduce on both devices, unlike R13 moving work between callbacks. Sampling cannot assign every31.616/13.999ms of task difference causally; roughly20/15ms of directly targeted work is genuinely absent.

## Real startup clocks, without hiding the held gesture

Existing native entry/calibration/Daily→Boxing→Workout drivers run with SCRIPTED input and genuine two-view XR callbacks. Q2 boot72/native75 and Q3 boot81/native83 exit0. No extra Preview dwell or fake readiness is introduced. Milliseconds:

| Clock | Quest2 | Quest3 |
|---|---:|---:|
| Ordinary press |139018.9|110653.5|
| Action consumption |139562.6|111185.4|
| Embedded countdown |141570.7|114407.6|
| First observed countdown |141798.2|114585.2|
| Native playing |144597.7|117422.0|
| Press→embedded, R12→R14 |2549.7→2551.8|3109.1→3754.1|
| Action→embedded, R12→R14 |2013.3→2008.1|2551.6→3222.2|
| Press→observed |2779.3|3931.7|
| Action→observed |2235.6|3399.8|

The intentional countdown3027.0/3014.4ms is excluded from startup. Q2 overall startup is flat; Q3 is later. The Root work win must NOT be presented as faster overall startup.

Q2 whole Worker4064.538→3901.374ms; preparation starts40.008ms less ahead of action, while Worker-end→countdown grows117.956ms. Reconciliation:40.008−163.164+117.956=−5.200ms action startup. Q3 whole Worker3224.429→3447.534ms; preparation lead drops1472.986→820.852ms (652.134ms less), while remaining join/activation shrinks204.639ms. Reconciliation:652.134+223.105−204.639=670.600ms later action startup. The larger upstream waits are separate from the smaller Root task. No release mark attributes an entire join interval to GPU, promises or scheduler.

Actual graph sender work remains1679.576/1342.949ms versus R12 1701.242/1256.157ms. Freeze91.199/83.901ms versus90.849/81.449ms is unchanged in kind. No validation or graph-throughput win is claimed. These remain substantial blockers, alongside the residual189/166ms Root task and native shader/program finalization.

## Every50ms requirement still fails

Gap endpoint count above50ms / maximum milliseconds, R14:

| Endpoint interval | Quest2 | Quest3 |
|---|---:|---:|
| Preview/pre-action |8 /470.5|6 /378.6|
| Action→embedded countdown |2 /228.5|3 /201.5|
| Countdown→playing |2 /268.2|1 /215.9|
| First native5s of playing |9 /93.1|9 /93.4|

The frame observer covers the full first5s. A gap crossing a boundary is bucketed by endpoint, not assigned wholly to that phase. CPU profiles cover only2164.947/2097.545ms of those5s: captured program710.482/719.133ms and GC67.584/64.399ms are NOT full5s totals. Unchanged Renderer8f countdown native getProgramParameter140.314/74.474ms remains; this Root correction does not fix shaders. All latency/frame requirements, including Preview and the existing120s deadline, remain binding.

## One final decode, memory activation, cache after start

Both use incoming OGG SHA256647ff106179a1dcad8ea9c82bcf55a6c668643a4830de84790b7af8f5ac772b8,5,694,704B, exactly once. Native Q2 decode136796.4→138677.1=1880.7ms finishes885.5ms before action. Q3 decode110306→111880.9=1574.9ms finishes695.5ms after action. Observer completion differs0.1/0.2ms. Decode overlaps Worker work; do not add it as a serial startup interval. Initial entry audio belongs to other songs, not duplicate647. Separate642a0d81…/4,914,567B next-song decodes start after playing148223.3/120341.8; their completions are absent from the artifacts.

First playing confirms the same collection8632ab7b17a1eb4fa26456b5c511c2b4bf94fdf966e3d6562695326079aff854, all five Stay Gold difficulty packages, contentHandlePresent=true, containsActivePackage=true, cacheState=pending. Persistence is not the Start gate. No headset encoder is used.

## Cleanup and continuation

All12 original synthetic actors are deleted; normal keeper74/82 exits0 with auth cleared and existing full absence/revoked-JWT checks. Native/audio/input are stopped, context suspended, lease released, helper detached—all five checks pass on both. Q2's first observation incorrectly called audio.getSnapshot after stop/exitVr/detach had already succeeded; a read-only getStatus recheck passes. This observer error is not a product failure.

Fresh originals are restored: both Asleep/stayon0/timeouts86400000,-1/originalreverse5173→5195/no forwards, Q2guardian0 and Q3guardianEMPTY explicitly restored after helperoff. Mute untouched. Tunnels69/77 and server68 killed/collected; watchers70/78 expected normal --off exit1 collected; actual owned endpoints absent. Q2claim4b7eb703afbb4c2b923cdf1da543b3b8 released13:36:59.948477ET; Q3claim2aaab6d4015a4d588881df7157503b0c released13:46:31.611535ET. No live owned actors, native sessions or services remain. Raw originals/cleanup/performance/trace/selection artifacts retain exact details under `.tmp/quest{2,3}-native-r14-admin-boxing*`.

Close only bounded.26 as a measured work reduction; residual.24/.25 and all143 acceptance requirements remain open. Public private0.1.4 stays Derrick-approved frozen R10. UI5f595de/Ghost source handoffs are separate and NOT intaken. C4 owns the next bounded architecture slice and any integration/publication decision; do not stack another bookkeeping microfix or claim this completes P0.
