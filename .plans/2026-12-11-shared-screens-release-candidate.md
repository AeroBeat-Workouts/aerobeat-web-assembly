# Latest shared-screen release candidate

Status: in progress. Owner: Lead467, `session-4672642e-3b18-4eaa-b364-1df9269fb221`. Coordinator: `pico/session-43415b9f-d800-4133-977e-393b093a76a8`.

Repository: this worktree, branch `menu-integration`. Umbrella Bead: `aerobeat-web-assembly-0ruxr`. Goal: `goal-868445a7-8a2c-4e56-881c-98c6516909c7`, maximum safe integer rounds. Lead467's native acceptance tracker owns all 150 required rows; this plan is not a second live matrix.

## Current decision and next check

**The brief-trigger defect is resolved narrowly.** C4 relays Derrick's actual RC4 Quest3 single-click and existing calibration passes. His original recording was retrieved read-only on Cookie and independently reviewed. It shows usable calibration → explicit Continue → Home and responsive difficulty/playlist controls. This does not accept the whole release or the newly requested calibration behavior.

**Newest priority:** C4 relays an extra default bottom-right VR button and enabled-but-no-op calibration Continue in the mockup; check the latest game for the same failures. Entry must come only from preshell. Already-active XR must show calibration directly; that skip is approved. Saved-calibration skip is still undecided and must not change. Retained latest-game entry failure was a driver selecting disabled Continue before measurement, not failed XR entry. F324 is checking whether a relaxed-pose menu press incorrectly rearms capture and invalidates genuine current readiness. Root app callback and default-button paths remain under diagnosis. Do not hand index.js to Ghost until this priority is resolved.

**Build the next coherent candidate after the approved source slices finish.** Do not overwrite or promote frozen RC2/RC4. Use the actual public shared screens and truthful thin adapters. Current required acceptance remains 1/150, the RC4 compile prerequisite; two optional installed human-progress rows do not inflate that count.

- F324 owns new VR calibration, child `0ruxr.13`. Native capture and public presenter commits `db51a4ef` and `4030bdd7` are pushed. Both real controllers must each hold trigger OR grip during a genuine one-second T-pose. Release/re-hold measures again; explicit Continue remains necessary. VR Recalibrate is removed; webcam behavior and saved-profile reuse stay intact. Final native correction must measure actual both-controller span even when gameplay is one-handed, without weakening broader-profile protection.
- 9f owns app.js exclusively. Preview host `0ruxr.12` is source-ready at `ab472dc3`, with 313/313 focused checks and normal compilation. Actual audible Play/Stop, CORS, autoplay and rendered widget behavior remain unproved. It must also apply real native calibration progress, the current-owner Continue gate, and XR-only owner cleanup after successful Continue.
- Use the existing XR cleanup API, not a new capture-enable framework: after validated Continue clear `calibrationUi.requestKey` and cached native snapshot, then cancel that XR calibration owner. Native hosted calibration/saved dimensions and existing relaxed-pose Play reuse survive. Webcam framing is unchanged. This prevents a retained owner from remeasuring on Home.
- C4 explicitly approved minimal held Ghost Notes adoption at 14:06. 9f ports only required Root behavior ending at `aeaae763`, then wires the existing generic public modifier row to actual native state and genuine Pro gating (`0ruxr.14`, historical `kd07u`). Current Root does not already contain that implementation. F324 retains index.js until its final span correction, then hands that file to 9f. C19 delivered compatible renderer `af66d00cb0ed39d237eeaf893dd34f3f9b9191d6`, tree `323ffe2f9337ec36f65b2a64053c419d1e42043d`, merging held Ghost onto `0855216`. Exact full source suite passed; actual Ghost/shadow movies and fresh review remain open. No blind branch intake or new Gameplay SDK field.
- Parent has selected public UI `5047760aab540270e633de9318b66d1e2ca182e3`, tree `8c84876ec3705d164fe27adf17304707cb9665eb`. Its existing stop callback now fires before pending Close or an outgoing editor song change. Remove the temporary part-lifetime fallback; do not infer presentation actions from retired parts. No B/layout/input-driver changes are in that pin.

**Backend is ready for the next natural run.** Backend2's C4-approved cold gate passed at 14:03 ET. Same real a83b Mixed/off/knees=false returns pick/package 200 with zero new jobs/models; original raw audio, generator and all five native bindings remain. C4 now permits at least one real switch opportunity; a83b actually retains two after the shared audio-endpoint correction. Installed service `535475f`, preset `1.2.2`, memory 2048 MiB, revision `f3ef3f6f-167f-4601-a1e7-f794cbde47e8`, CodeSha `dBFzfStxovSrKrlZUmyxTaSTjY7pQbquKPe7pTvR0iQ=`; API ZIP SHA `7411737d2b71a2f4ab2ab959526cb14da4938d8ee941baae28f7bba53bd1d224`. Receipts are in `.paired-014-recordings-aws/.tmp/a83b-one-switch/installed.json` and `memory.json` in the sibling owner. Hold this tuple stable and run natural Daily Mixed 63ea/a83b/b7aa/18cc plus exact cached5E Expert on the consolidated client, using corrected byte observer `ffa58f4a`. Record any first cold 503; do not mask, skip or force EOF.

The work volume hit ENOSPC during preview development. Both coders deleted only their own unserved 67 MiB scratch outputs and checked source integrity. F324 observed 12.28 GB free at 14:17 after C4 cleanup. Parent serializes the next integration config load/build; no overlapping supplier restaging. Separate NVMe `/tmp` has about 303 GB free. Do not place the original human movie on Pico.

## Browser-local calibration store — approved .16

A6 removed account adapters/load/save/promotion and setAccount entirely. The historical local key/envelope are unchanged; genuine valid browser measurements need no migration. New synchronous `clearMode('webcam'|'xr')` removes only that profile, preserving the other mode and device input preference. Native validation, measured_t_pose provenance, broader both-profile protection, setup/metrics, local export/delete and async saveMeasured remain. Stored dimensions are not live native readiness. 9f owns all app caller/skip/current-mode policy changes; f324 owns native behavior.

Source checks pass: focused store16/16, native XR metrics11/11, syntax/diff, JSDoc/no-any, public imports, component rules and production-CV documentation guards. Fresh read-only QA child `b2d74196-077a-4c0e-8172-8e2aaf647bbd` inspected actual source/test blobs c4f57436/a656e448, independently passed16/16 and found no actionable in-scope feedback. It confirmed9f's existing app account adapter/setAccount callers still need removal and clearMode wiring before combined acceptance. No shim was added. No build/browser/device authorized; actual sign-in/out and setup-skip behavior require9f caller integration and Parent's subsequent product run. This note and the two owned source/test files are the complete .16 change scope.

## Frozen RC4 and actual human evidence

Build `single-press-rc4@329ddaff`; Root `329ddaff2d1e7b66b0e1ce431b8b5ff2818243ff`. Normal build job602 exited 0 and was collected.

- Directory: `dist-dec11-single-press-rc4`.
- HTML 2197 B, SHA256 `dceffb1bacfdb5e9880d53f81b0fcd32e67c895584bfe862cead0297858f51f1`.
- Entry `assets/integration-PXkwcwmu.js`, 4606442 B, SHA256 `9e442525913713e7a788f8a5729b4e9679012bcf1993058fe38cd6d7c80acabb`.
- Parent private server 127.0.0.1:5217, job603 remains intentionally live. Obsolete servers519/592 are stopped and collected.
- Frozen suppliers: UIb47/tree13b13c, Audio07/tree0e1b83, Authoring54e0e177, Gameplay44bcfcd7, Renderer41bd/tree740286. These identify RC4, not the pending new build.

C4 verified actual device runtime Root329ddaff+/UIb47/Audio07/Renderer41bd. Ec4 completed normal restoration at 13:33: XR already inactive, no workout touched, no owned bridge/forward/reverse/recorder jobs remained, normal settings and human tabs/video/calibration preserved.

C4 then assigned read-only retrieval under claim `ce92c4f09e6c46a9b9d213ab4004bdc1`. Retrieval finished 13:56; no device access since. C4 owns claim release. Original device file `/sdcard/Oculus/VideoShots/com.oculus.vrshell-20261211-131656-0.mp4` remains untouched. Cookie-only copy:

`/home/derrick/.dsh/projects/aerobeat/qa-quest3-singlepress-rc4-human-video-20261211/quest3-rc4-human-original.mp4`

SHA256 `c563f59282fa0927011be9aeb50d4e4c5f0e795f8fce20273b369b82241a4241`; 26,816,158 B; HEVC 1920×1080, 65.479750 s; AAC 65.451167 s. Full Cookie decode exited 0. The first null-muxer pass emitted timestamp-rounding warnings; a complete original-timebase pass exited 0 with zero stderr. This is not a listening result.

Fresh reviewer e339 independently verified media identity and inspected 65 approximately one-second timeline samples plus 11 full-resolution frames. Restored status around 8–13 s, T-pose prompt 14/16 s, completion 17 s, Continue 21.5 s, Home 22.5 s, Preview around 27 s, and manual difficulty changes 41–44 s. No demonstrated blocker. The abbreviated old Recalibrate label is a minor visible limitation; the new specification removes it. Physical trigger duration/latency, held-target transfer, saved geometry, hearing audio, workout, fidelity and performance remain unknown. New calibration/Ghost/preview/J3 requirements were not imposed on old RC4.

Report: `/tmp/aerobeat-rc4-video-review-8FpDxi/review.md`. Only 3.4 MB of labeled derived JPEGs were copied to Pico's separate NVMe `/tmp`; the movie never left Cookie.

## Bounded IWER menu check

QA2802 completed and cleaned the fresh-Guest RC4 menu-only check. Actual account null, genuine XR/fresh measurement and explicit Continue reached Home. Requested 60 ms pulse took 577.8 ms request-to-release, with 472.5 ms delivered select interval; the strict 40–80 ms test stimulus was not established. Home appeared 106.5 ms after the request and before release. This is honest partial 16/17, not a demonstrated dwell regression or a new product timing requirement. The cause of delayed delivery was not profiled. Held-transfer/Library/fresh Settings/Back were unattempted. Zero picks, POSTs, model workers and page/console errors; no retry.

Runner/helper/evidence commits `00f31197` and `e5cb62fb`; source-only helper checks 137/137. Evidence: `.plans/evidence/2026-12-11-rc4-native-brief-menu-2802.md`, actual folder `.tmp/integration-e2e/public-20261211-183310/`. JSON SHA `0d148692c41d1208fa2068e9d5b2e89b0db6941edb199c4c12e00b58aeca7ed9`; 7.675 s video-only VP8 SHA `e0afe7ce38198f57877380cf7b025c4cfee9ab4e92e2d04cfeb364ecb17d0011`. All owned units/browser/bridges/jobs are stopped and collected; zero actors created. Spark claim retained.

## Historical audio diagnostic and repairs

Root `eec3d50b93477625ee7436405422184ba0ee7c41`, `dist-dec11-corrective-p0-diagnostic`, used UIA3/Audio07 but old controller hold and none of the later HUD/renderer repairs. HTML SHA `1273da4702c5543202d693eff235ced90adb9c1ad0cc5d5571d0d802d968d846`; entry `integration-DiKJT3U1.js` SHA `77798bb04af7e3c9e93b34c42ddec262c007f4470a9ff615627f2265a67d55fd`.

Actual owned admin Mixed run `public-20261211-173304`, selected-v1/mixed/lane off/knees false, naturally completed first63ea at 252.373 s. Native 48000 Hz/stereo/12051504 decoded frames were observed. This clears that diagnostic's old 1.3 s lead abort, not independent fresh byte proof: its byte observer failed an asset-path lookup. Corrected observer `ffa58f4a` has not yet been consumed by a new playback run. Actual incoming a83b then failed server500: “Rulebook Mixed needs 2 eligible real section anchors after knee priority; found 1.” No incoming package/decode existed. Backend's later fix above does not retroactively pass this run; b7aa/18cc/5E were unattempted, overall54/55 failed.

Evidence: `.plans/evidence/2026-12-11-p0diag-admin-mixed-2802.md`, `.plans/evidence/2026-12-11-native-next-song-diagnosis.md`, `.tmp/integration-e2e/public-20261211-173304/`. JSON SHA `c0a0afe43b81e1d7a0b14610d2f0eb640c68fd64ce251d79e10ab98683c28a58`. Actual 299.160 s/3354043 B VP8 video SHA `4b028345891caa97df290140084523c5cf95924ffd09ecf9a7c445fcdc29a63e`, no audio. All six actors/browser/bridges cleaned. Do not substitute the Radio Tapok search cover for exact warm63ea: real version hash `d18d33e15faab989cc67b7a1ce0b03950295764f`, original archive SHA `800f814d9cf29ec52724e7762770985d9445992968a5b85758da80f2f50ca549`.

Other included repairs retain their stated boundaries:

- Event-only native activation `bf6ee154/6e413fdb`: 150 source cases; polling cannot invent a press after loss/reacquisition. Webcam dwell unchanged.
- Entry/saved confirmation `f03d9b85/85a075fa`; new VR redo policy supersedes only VR chrome/capture, not webcam.
- Cursor `4c4266fd/6be01076`; current-theme dual colors remain a separate UI92 follow-up.
- Audio07/Root6ae4562b preserve truthful native-startup waiting, clock shape and genuine stall/pause/cancel safety.
- Legacy Between HUD `96a66c07`: 48 source cases; actual display check remains.
- Webcam HUD `0fe5bb2e/287f4a66` preserves live public bases and offsets only rendered roots, retaining deliberate world-feedback exclusion. Test-only `11c2af5f` corrects the fake XYZ setter; 136 affected source cases pass. Actual nose-follow/wrist mapping is not proved. Collect same-frame real camera/root/part projections; do not invent poses or a mirror fix.
- Renderer41bd J1/J2 source corrects mode-sign placement and feedback clearance. J3 `0855216`, tree `cd0240c02a4b904f11d0cd6f8e18ebb51f1eca0a`, moves the native catcher top just below visible glass instead of under the opaque ocean. Source regression/full suite pass, but repaired pixels and all three webcam/VR video checks remain. Compatible af66 is now selected; its exact full source suite passes. Two standalone browser shadow checks failed only on favicon404; positive framebuffer metrics are not whole-check acceptance. No AR intake.

## Rejected artifacts and standing contract

RC2 remains rejected and frozen: Root `eecf622c2469563f930752e62c367517c3e0fb01`, directory `dist-dec11-native-original-rc2`; HTML SHA `a24602da341327aa45472da2c2c62baed35c271c2028f969416fdb38569d794b`; entry `integration-AApyXIQr.js` SHA `7dba9cf62fb5139fceb86ca423fdc0a9e060846ba6982a55ae8947a9e9c36c17`. Publisher6364 staged 97 files/69007574 B unchanged; Parent does not authorize promotion. Its actual first-song original4518495 B/SHA `6022feb135f421a93e160b384671d0ac13db4bd594b14b4c24f5be894b1ffceb` decoded, then false native-startup clock caused a safety pause at1.3 s. `.tmp/daily-dec11-2802-rc2-debug.md` retains that evidence. RC3 at `dist-dec11-single-press-rc3` is also superseded before the human window;287f restored an unintended world-feedback policy change. Do not overwrite these artifacts.

Guest preshell is calibration→Home, account null; no forced signup or birthday-as-signup. Manual Difficulty is free, other paid gates genuine. Preserve verified original BeatSaver ZIP/Info-declared Ogg, live source-bound lead/gain, independent Music mix and official all-five source associations through normal/prepared/cache. No PCM baking/padding/edit/reencode, including Create/uploads. Song preview uses published map-version previewURL without BeatSaver storage, or a short existing hosted package section; no Workout fallback.

Use normal `vite.integration.config.js` archived approved suppliers. Plain friend-game build provenance is a different guard, not permission to bypass or repin unrelated sources. Serialize config loads because staging removes/re-extracts shared snapshots. AR and optional isolated New Years work remain separate; do not adopt them live.

Preserve P0B2 already in Gameplay44bc via746ecb26, B1/B3/B6/B10, original knee rejection, declared fidelity/EXACT references and artifacts, natural FAILED, physical/performance/memory and all150 required rows. Source/compiler/IWER/physical/audible results remain distinct. Design changes need current references and their required fidelity artifacts.

QA uses assigned Spark-A claim `9d6d3c884b794213b7f2ac4db4d375f2`, CPU8–15/16 GiB/one browser, no shared-master or foreign-process kill. Use allowed localhost5173 or HTTPSwww, no CORS bypass. Cold93 is consumed; no additional cold/model/resource authority beyond C4's explicit backend2048 MiB decision. Only after genuine original5E Quest proof remove parked codecs/dependencies/LGPL notices, rebuild and validate final playback. Fresh actual-artifact reviewers and all standing gates must pass before C4 alone may authorize6364 publication.

## Exact resume point

Finish f324's final actual-both span correction and hand index.js to9f. Finish the three app calibration bindings/owner cleanup, then minimally port/wire approved Ghost Notes. Intake C19's combined renderer pin and completed public UI fixes into one normal immutable build; selected UI504 and compatible rendereraf66 are not yet a frozen new candidate. Run the smallest actual preview/calibration checks, then natural Daily4+cached5E with Backend2's stable installed tuple and corrected byte observer. Continue fresh webcam, shadows, fidelity/performance and final reviewers. All unproved gates stay open; no source-only or historical result becomes final installed acceptance.
