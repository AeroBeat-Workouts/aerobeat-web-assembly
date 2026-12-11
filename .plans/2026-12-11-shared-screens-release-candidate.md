# Latest shared-screen release candidate

Status: in progress. Owner: Lead467, `session-4672642e-3b18-4eaa-b364-1df9269fb221`. Coordinator: `pico/session-43415b9f-d800-4133-977e-393b093a76a8`.

Repository: this integration worktree, branch `menu-integration`. Umbrella Bead: `aerobeat-web-assembly-0ruxr`. Goal: `goal-868445a7-8a2c-4e56-881c-98c6516909c7`.

## Current decision

**RC2 is rejected. Do not promote or overwrite it.** Its first native-audio run stops at the lead boundary. Derrick also found calibration skipping, tiny setup text, duplicate/double VR entry and cursors behind panels.

The definitive12:06 controller finding refines the earlier “nothing works” report: real UI works with trigger CLICK-AND-HOLD. The required behavior is **one brief trigger press selects immediately, like a mouse click**. Controllers must not dwell or arm. Webcam wrist hold/dwell remains unchanged. Genuine one-second T-pose calibration is a pose measurement, not a trigger-button hold, and remains required.

Repair the owning sources, build a new candidate, and prove real controllers and natural Daily all-four plus5E with actual video and fresh review. Do not substitute source tests, IWER, requested recording duration or historical builds for physical acceptance. Home Slice B and held AR work are not dependencies.

## Built corrective diagnostic — not final release acceptance

The normal integration build succeeded from clean `src` at Root `eec3d50b93477625ee7436405422184ba0ee7c41`. Source corrections included:

- Single native VR entry and removal of integration-only duplicate VR controls: `f03d9b85`.
- Explicit saved-calibration confirmation and a genuine Recalibrate action in existing host chrome: `85a075fa`. No automatic restored-and-framed advance. Saved geometry remains until a real new measurement.
- Native hover-off lifecycle: `4c4266fd`. Dynamic native-panel cursor layer/order: `6be01076`. The latter corrects the initial mistaken assumption that standard UI4 was last; actual panels used a later custom layer. No hit-point offset or extra renderer.
- Truthful native startup metadata and existing Root waiting barrier: Audio `07a8773`, Root `6ae4562b`. Clock keys/playing semantics remain unchanged. Real stalls still reach the existing safety pause.
- Actual public A3 screens `b47a5ab6`, including approved Mix presentation and VR calibration subtitle floor. No supplier input-guard patch was justified.

Artifact: `dist-dec11-corrective-p0-diagnostic`. HTML2197B SHA256 `1273da4702c5543202d693eff235ced90adb9c1ad0cc5d5571d0d802d968d846`. Entry `assets/integration-DiKJT3U1.js`,4605927B, SHA256 `77798bb04af7e3c9e93b34c42ddec262c007f4470a9ff615627f2265a67d55fd`. Parent's normal server is127.0.0.1:5197, job519; actual served HTML hash matches. Build job511 exited0 and was collected. No public URL was changed.

**This diagnostic still has controller hold behavior.** It is for audio/next-song diagnosis, not acceptance of the new single-press requirement. It also lacks the later HUD/renderer fixes. QA2802 is cleared to adapt the existing runner's genuine native Mix picker and run an owned server-authenticated admin identity, not inject private callbacks or fake entitlements. Capture the existing sanitized preparation error and actual incoming recipe/map ID; do not infer a83b from an earlier Flow prefetch.

## Active repair owners and next checks

- **f324 — controller input:** canonical `hands.js`/runtime pressed-edge dispatch. Brief press selects once immediately; a held press cannot repeat or select another target after moving. Release/repress works. Keep disabled, modal, lifetime, movement and webcam guards. Root Bead0ruxr.4. Real brief-press Quest video remains required.
- **a6 — next-song P0:** Root/native preparation and source activation. Derrick's admin webcam Daily Mix played song1, then song2 showed “Couldn't load the next song.” Exact incoming ID and cause remain unknown. Existing native prepared/fresh source regression passes against public Audio07; no speculative binding fix. Root0ruxr.8 and supplier h17qu. Pair `aerobeat-integration-song-end` detail with `aerobeat workout preparation failed:` console details on the actual diagnostic.
- **a6 — legacy Between HUD:** f324 traced old Combo/Score/Multiplier to Root's shadow DOM `aero-flow-hud`, not C19's scene renderer. Native host release clears the hide flag while shared Between survives. Preserve shared-presentation suppression across host park/release; standalone defaults remain unchanged. Read-only diagnosis `.tmp/hosted-between-legacy-hud-debug.md`; Root0ruxr.9.
- **9f — webcam HUD lock:** the missing-`hudPlate` hypothesis is withdrawn: the actual adapter already includes all left Playing parts and deliberately excludes world feedback. Exercise its existing webcam compensation and camera/projection/update order before changing code. Preserve world feedback policy; no new body/renderer. Calibration source is complete; Root0ruxr.6 remains open for real fresh-camera acceptance and wrist quality.
- **C19 — renderer J1–J3:** C4 resumed this bounded lane. Mode-switch sign is high/clipped rather than centered at lane back; Great feedback clips through the field; shadows under notes/bombs/obstacles are missing. Publish minimal owning renderer pin, no Root edits and no AR intake. First boundary ETA12:05, supplier target12:25 conditional on reproduction.
- **UI92:** public A3 is published. Current-theme dual left/right cursor colors remain queued after P0. Do not add a second Recalibrate action: Root's existing chrome already owns the single explicit action.

Source-only results: native input/layer149; entry230; confirmed calibration231; Audio73; Root audio barrier/pause17; independent source reviews reported clean. These are prerequisites, not actual playback/controller/camera acceptance. Adjacent stale navigation fixtures are separately tracked, not counted green.

## Physical Quest diagnosis and recording gap

C4 assigned quest3-cookie claim `0fc7c01ea9e34777a77c8d00f8fb86c9` to ec4's sole device lane. No synthetic physical poses, input, calibration or readiness. No awake/Guardian/proximity overrides were enabled in this diagnostic lane.

The authoritative saved passive trace contains7995 real XR updates,695 hands samples and9 trusted right-controller selectstart events. It shows setup/Home/Preview transitions and zero sampled physical/logical hover mismatches. This does **not** prove the prescribed stationary/off/reenter test or a permanent all-target softlock. Ec4 withdrew its earlier inference that a document-rAF timeout meant no XR activity: immersive XR uses native session callbacks.

Actual retained page123 was oldlocalhost5287, eecf/AApyXIQr, profileVR, immersive-vr/opaque/two views. Page117 was an actual chrome error page despite its advertised old5173 URL. No www page was returned by the read-only enumeration. These facts do not imply AR or a new public-page pass.

Recording failed: the normal tool returned exit0 but produced a zero-byte MP4, failing ffprobe. Requested180 seconds is not actual video. An earlier asleep attempt also failed INVALID_LAYER_STACK. Keep raw files and disclose the gap; use a usable recorder or normal Quest built-in recording for the next matched brief-press video.

At12:07 C4 said Derrick had finished. Cleanup settled12:25: hooks restored,9227 removed, device forward/reverse lists empty, no owned observer/recorder/tunnel processes. Readback Asleep, stay_on0, Guardian pause0, timeout86400000ms; tabs and C4 claim preserved. Later recording attempts retained only32frames/4samples/0events and0frames respectively, no matched human protocol/video. Parent interrupted an obsolete rearm because queued cleanup messages did not reach the running worker; no further old-window work. At12:08 C4 approved loading the corrective build through an owned localhost5173 bridge with normal settings and no publishing, preferably after the single-press fix within~20min. Wait for the new frozen build and an explicitly timed human window. Send C4 the exact one-minute script only when a usable recorder is armed. Preserve human tabs and saved geometry. Do not release C4's claim without direction.

## Real human partial results and remaining failures

Derrick observed webcam cursors above menus and interacting: B1 depth/interactability only. The first webcam Daily song audibly played after a server delay, and Mix Flow/Boxing transitions worked. Neither result proves natural completion, all B1 behaviors, original5E or physical performance.

Fresh webcam calibration/video is mandatory. Automatic saved-profile skipping is rejected. Opposite-side/downward wrist mapping and jumpiness need real fresh data. Current menu mapping uses live shoulder span and no temporal smoothing; it does not read saved body metrics. Do not change mirror/shoulder mapping from stale-profile speculation. Capture raw wrist/shoulder/confidence/timestamp and resulting coordinates with real movement. The held T-pose still is not fresh movement proof.

The missing Preview editor Preview button remains open (`vlkwt`); do not quietly waive it or add unrelated features.

## Frozen RC2 and actual audio failure

Root `eecf622c2469563f930752e62c367517c3e0fb01`, build `native-original-rc2@eecf622c`, artifact `dist-dec11-native-original-rc2`. HTML SHA `a24602da341327aa45472da2c2c62baed35c271c2028f969416fdb38569d794b`; entry `integration-AApyXIQr.js` SHA `7dba9cf62fb5139fceb86ca423fdc0a9e060846ba6982a55ae8947a9e9c36c17`. Publisher6364 separately staged97files/69007574B unchanged; existing0.1.4/hub/stable untouched. Old ParentHTTP409 is stopped/collected; frozen files remain.

Actual synchronous IWER run `public-20261211-155914` verifies63ea original4518495 bytes and SHA `6022feb135f421a93e160b384671d0ac13db4bd594b14b4c24f5be894b1ffceb`, transform lead1.3/gain0, native48000Hz/stereo12051504frames. At exactly1.3s the truthful clock is false while Audio state remains playing during native startup. Gameplay pauses; Root then cancels Audio/suspends context. Context suspension is a consequence, not the initiating cause. The pause preceded the first completion poll by2.32s. No Pause/Exit, visibility or cleanup initiated it.

Evidence: `.tmp/daily-dec11-2802-rc2-debug.md`, `.tmp/daily-dec11-2802-rc2-handoff.md`, actual15.426s video/JSON under `.tmp/integration-e2e/public-20261211-155914/`. Other3+5E never activated; a83b prefetched only. Zero picks/model jobs. Earlier CORS/stale tile/async-predicate attempts are not acceptance. Runner9fa53bd5 keeps facts/hash outside synchronous polling. The old published rc1 PCM-validation failure is historical, not this native-clock failure.

## Current published tuple and intake rules

Current diagnostic uses UI `b47a5ab6127b9f2ca0369015f0560d960b4e42c8`, tree `13b13cacb7029f8fa87b386877d78ca519182364`; Audio `07a877355d25263ac011aed47b959b0b30c454b8`, tree `0e1b83191d544b6ce78e132a361af8594e7b3264`; Authoring `54e0e1776fccf980cc1bd6f8076d4d66f7b036f9`; Gameplay `44bcfcd7ae7acc78c916820ac1e8498d2a8777e0`; renderer `f6fddfcab31d0ca25fd17be4c5b9de5ecee56a9d`. Old frozen RC2 instead used UIA2a740 and Audio042. Never relabel it.

Use normal `vite.integration.config.js` and archived approved suppliers.9f's plain `npm run build` used the friend-game `vite.config.js`, causing canonical BeatSaver HEAD drift before transforms; that is not an integration staging failure and justifies no bypass or unrelated repin. Public source commits/trees must be adopted normally; never compile another owner's working tree or silently take held AR bindings.

## Binding acceptance and authority

Use actual public shared screen bodies with truthful thin adapters. Guest preshell is calibration only, `account:null`, then Home. No forced signup. Birthday editing is not signup. Manual Difficulty remains free; all other paid gates remain genuine.

Preserve verified original ZIP/Info-declared Ogg bytes and source-bound live lead/gain through normal/prepared/cache and official all-five manifest assetRefs. No preview fallback, fabricated bindings, PCM baking/padding/edit/re-encode, including Create/uploads. Native105 and public storage reload2/2 are source proof only. Lead is the actual manifest value, not a fixed0.5 preset.

P0B2 is already included through Gameplay44bc ancestry746ecb26. Do not regress it or claim source equals actual obstacle avoidance. Keep source-in B1/B3/B6/B10 behavior obligations. Shared scenes remain one world. Preserve all150 standing required acceptance rows, original knee rejection, fidelity/EXACT tiers, natural FAILED, physical/performance/memory obligations. Lead467's native tracker is the only live matrix; no duplicate percentage ledger. Approved design changes require current references, real images and applicable token/diff/metric/residual artifacts.

QA2802 owns one Spark-A browser, claim `9d6d3c884b794213b7f2ac4db4d375f2`, CPU8–15/16GiB; no other browser or shared-master kill. API permits real localhost5173 and HTTPSwww origins, not127.0.0.1/5287; no CORS bypass. Normal ready Daily/5E picks and incidental backend-one-GPU enqueue remain approved; cold93 is consumed, no new cold/model/resource authority. Protect other dirty plans and held AR files.

Final gate: actual corrected candidate naturally plays Daily63ea/a83b/b7aa/18cc and exact cached5E Expert back-to-back, real IWER videos/facts, genuine Quest human/controller clip and fresh-camera evidence, then a new independent reviewer without actionable in-scope feedback. Silent video is not listening proof. Only after genuine original5E Quest proof remove obsolete parked codecs/dependencies/LGPL notices, rebuild and validate the affected final playback. Parent never publishes; give6364 exact passing bytes only for separately C4-authorized publication.
