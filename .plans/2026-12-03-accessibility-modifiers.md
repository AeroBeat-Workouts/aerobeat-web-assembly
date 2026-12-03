# AeroBeat accessibility and modifiers

**Date:**2026-12-03. **Status:** final source built; actual final-build QA in progress.
**Lead:** session-06f3d9d1-7928-4bf7-9598-040351850733. **Coordinator:** pico/session-43415b9f-d800-4133-977e-393b093a76a8.
**Beads:** aerobeat-web-assembly-2i8p and4go3, in progress. **Reference:** REF-04, human updates16:32/16:42; Coordinator hazard-tier answer17:21.

## Approved behavior
Free Seated/chosen physical hand must work in webcam/VR, Flow/Boxing. Preserve genuine calibration/tracking safety, immutable authored packages and local score boundaries. Do not invent missing evidence.
- **Seated (Free):** remove knees/avoidance, constrain reach, turn knees off and disable existing knee control with an explanation. Do not automatically restore knees afterward.
- **One-handed (Free):** selected actual left/right wrist/controller only. Remove two-hand demands, merge simultaneous targets and leave400 song-ms after retained demand ends (320 wall-ms at1.25×).
- **Speed (Pro):**0.75×/1×/1.25× song and targets together with original pitch, including BeatSaver. Client-only original audio; no upload/server storage. Actual music position remains authoritative through stalls/pause/seek.
- **Mirror (Pro):** reflect authored geometry/directions/swap hands, not camera/controller identity. Mirror/One-handed mutually exclusive: current chosen-lane/direction mapping makes combination a playable no-op. Reject conflicting full record atomically and explain in controls.
- **No Obstacles (Free):** upgrade existing Free Obstacles-off control, not a paid duplicate. Remove Flow walls and Boxing squat/weave avoidance only.
- **No Bombs (Free):** comfort/accessibility toggle, Flow-only. Remove bombs only; desired choice survives Boxing, applicable ID omitted there. Direct Boxing composition rejects.
- **No-fail removed15:50:** runs already continue after misses. Preserve misses/safety, no fail-out.

Choices lock during calibration/play/pause/pending Start. Modified identities unranked/local-only. Existing menu authority owns tiers/downgrade reset. No new store, developer UI or framework.

## Ownership and acceptance
Integration Lead session-4672642e-3b18-4eaa-b364-1df9269fb221 owns menu/round5 files and Options fidelity; never edit its foreign dirty tree. VR Lead owns renderer/height and overhead two-hand knee redesign. Preserve gameplay base49c1c24 and accepted height/no-hop behavior. Release Lead owns publication; this Lead has not approved public enable.

Live acceptance_tracker belongs to this Lead, nine required keys: seated-webcam, seated-vr, one-hand-webcam, one-hand-vr, speed, mirror, tier-integration, no-obstacles, no-bombs. Installed/public0/9. Each accessibility row needs both modes; one-hand rows both hands plus Seated. Partial local proof is not a whole required-row pass. Software Quest2/IWER is not physical comfort/performance. Approved Options fidelity remains binding; default5% comparison. Owning verification/release standards remain canonical November30/December1 plans.

## Milestones
1. **Complete:** ownership/plan/Beads/source foundation, isolated worktrees, relevant local-vector memory.
2. **Complete source/partial actual:** original accessibility; actual one-controller assembly forwarding failure fixed.
3. **Complete source/build:** final hazards, knee interlock, Mirror exclusion and native pitch backend; affected tests and signed build pass.
4. **In progress:** final actual browser QA, webcam motion/loss, hazards; public/tier/goldens still pending.
5. **In progress:** docs/exact consumer handoff/commits. Close Beads and land only when actually complete; continue same goal meanwhile.

## Exact final tuple
- Input396fccd4f69a7caff252b80ff34367c6bbe65a31, pushed accessibility-one-arm-input. Real selected elbow/wrist plus nose/both shoulders,2s hold/freshness/loss. Full source tests passed.
- Gameplay5bfbaf5053ac0ce287f3141703e59d81bdd0228a, pushed accessibility-one-hand-gameplay. Exact chosen wrist, default two-role safety. Flow-only no_bombs unranked/local-only admission; invalid configurations reject atomically. Full npm test bash-325 passed, including public integration.
- Content59ca7d495672087ffdca8755b2a4d52d29fff301, pushed accessibility-runtime-charts. Both-mode No Obstacles, Flow-only runtime No Bombs, immutable roots/timing/identity/reset. Foundation/runtime/sibling suites pass; authored no_bombs stays invalid.
- Assembly42aeb3b45540cc15a48ffb61cb35fb49a753811b, pushed accessibility-runtime-assembly. All target-mode composition sites, Seated auto-off/disabled knee, strict Mirror/One-handed rejection. Native rate refusal occurs before chart/choice commit.34 Node tests/three source checks pass bash-328. Full-record choices seated/oneHanded/speed/mirror/noObstacles/noBombs; getter additionally has read-only locked, remove before setter.
- Audioe4bae8537bee85d85c212e0c881171aea3e067a3, pushed accessibility-audio-speed. Native preservesPitch over original verified client Blob through Music gain. Actual media position owns music time; readiness/stalls do not fabricate advancement. Unsupported non1× refuses.50/50 tests/five checks passed, source only. No new package/upload/storage; Signalsmith considered, not used. Quest2 CPU/latency/quality unmeasured. Estimate: native codec/stretch plus transient validation decode (~110MiB for5min stereo48k Float32), encoded Blob/native buffers; PCM not retained.
- Renderer445e1d18801c522f1ce1a6e6ffc12d54ec23d0ba reused exact/clean/read-only from .vr-height-fix; no foreign edits or weakened guards.

Frozen .accessibility-stack/aerobeat-web-assembly is42aeb3b4. Own content-qa/audio-qa snapshots intentionally updated to59ca7d4/e4bae853, clean. bash-333 build passed1372modules/59 signed files: **FRIEND-GAME-CPU-0.1.3-858708d2ac5366a3b8e45b83**. Server CSP permits blob: media. Runner d17464641c440d622fef788cbc1c91cd51a17528 adds observational native element/music clock and real440Hz analyser checks; current uncommitted extension adds knee check/camera raw-hit capture and one second public Stop before isolated probe. No product changes after frozen42.

## Prior real proof and observed fixes
Old build e6b6346167b834af44618ff9 (assemblyc02e9a6/contentcaa47a2/audioec0940d/gameplayc38c1aa/input396/renderer445) passed genuine seated Flow-left and Boxing-right hit/XRscore/locks/pause/selected-controller loss/reset, zero browser errors. Evidence .accessibility-evidence/vr-flow-left-1648 and vr-boxing-right-1650. Old audio shifts pitch and case combined Mirror/One-handed; NOT final REF-04 acceptance.

Camera-measured-left-1653: untouched MediaPipe calibrated/played only left_wrist, pause/locks/reset/no errors. Real left confidence.940; masked right inferred.879. NOT absent-landmark/amputee/motion/hit/selected-loss proof. Static fixture limits explicit.

Companion debug plan records: obsolete renderer missing setGameplayTheme corrected to accepted445; actual assembly dropped one pose via length2 gate, corrected c02e9a6 exact active-role forwarding; runner-only nonexistent version.json404 removed without suppressing errors. Old C claim d32953c28bd64171a9369680c2187d42 cleaned/released16:57; exact PIDs/profile/listeners absent and Center notified. Own27MB C scratch intentionally retained, no services.

## Current D slot and precise continuation
Center chip/session-0c20067c-e726-47ae-b07c-ffe81bedf425 granted **spark-d17:30–18:00 ET**, cores4–7,8GiB, one software browser, gpu=false. Native claim **8efecbb7c04e496087ed0950490501ca**. Stop17:55; independently verify owned PIDs/profile/listeners, release and report Center before18. No workload before17:30 or foreign runtime/GPU changes.

Verified dgx-spark-d/aarch64. Retained read-only runtime /home/derrick/aerobeat-menu-layouts-round4: node/bin/node22.23.5, release-candidate/node_modules/playwright1.62.1, .cache/ms-playwright/chromium-1234/chrome-linux/chrome. Own remote root /home/derrick/aerobeat-accessibility-06f3. Local server4294; reverse remote14294; browser local/remote14394. Launcher guard17:30/auto-stop17:55. Masked static camera raw SHA25678d448a5d206b46cff4e70ddc2e928247244c213c3ffa5f90b31e583a2f087f0.

Host job registry vanished during interrupted tool read~17:32–17:37. Inspected actual processes; closed exact orphaned own launcher1859972/browser1860046. Restored jobs: bash-1 server, bash-2 tunnel, bash-3 launcher1863706/browser1863736/profile-p9zWIK. Endpoint retained in own local spark-d-launch.log, not Git. Never recreate a workload without checking external state after job loss.

Final Flow-right-1738 actually passed genuine hit/XRscore/native1.25 clock/flag/locks/pause/loss/reset with zero errors, then isolated WAV probe refused because default content reset leaves session calibrating. Debug diagnosis persisted; added second public g.stop to establish strict stopped-session precondition, not weaken it. Current **bash-10 final-vr-all-1741** runs all4 real VR mode/hand pairs sequentially plus WAV probes. Collect before next browser work.

Motion fixture ready: held5-then-real-opposite-swings6.y4m,11s/640×360/15fps, SHA256b8c743bcfb77f26ecff4c01d4be15d733460ff26d62d53d8b37adb661009c307. First5s repeated real Tpose is calibration only; next6s90 distinct genuine frames from existing project blue-shirt opposite-swings recording. Explicit recording cut; other arm visible. No fabricated pose or warped body. Fixture README contains source/hash/commands. Remote transfer may have been interrupted: verify own motion file/hash before use. Stop/relaunch own browser after deliberate camera-file swap. Opt-in runner records raw new real hits, but MediaStream.currentTime is not verified file-loop phase; cannot certify cut-excluded continuous hit without real phase evidence. Do not mislabel that gap.

## Updated results and next booking,18:11 ET
The first D booking is complete and released. Stopped the owned browser at17:54. Independent SSH at17:55 found all six recorded launcher/browser PIDs, all three unique profiles, remote14294/14394 and local4294/14394 listeners absent. Native claim8efecbb7c04e496087ed0950490501ca released17:55:57; Center notified before18. Shared runtime unchanged. Own roughly117MiB camera/launcher scratch intentionally retained, no services.

Final-vr-all-1741 ran all four mode/hand pairs. All gameplay, knee control, actual native song rate, hit/XRscore, locks, pause, selected-controller loss and reset subchecks passed with zero errors. Each overall case failed only the isolated audio probe's incorrect literal stopped-state assumption. Public Stop sets gameplay state completed, as the existing gameplay source explicitly specifies. Corrected the probe to require a real terminal state and preserve it exactly; no product state was injected.

**final-vr-pitch-1747/results.json is overall PASS.** Actual graph440Hz WAV measured439.453Hz at both0.75×/1.25×. Actual media/public clock ratios were0.7350/1.2451, within0.03 of requested rates. The genuine imported BeatSaver source measured0.750777 at0.75× with preservesPitch enabled. Original verified audio/source/lease/default state restored. Genuine VR hit/safety checks and zero browser errors also passed. This is software-browser local-built evidence, not physical Quest performance/audible-quality or public acceptance.

Final-camera-motion-1752 used the verified genuine moving Y4M, SHA256b8c743bcfb77f26ecff4c01d4be15d733460ff26d62d53d8b37adb661009c307. Untouched MediaPipe calibrated/played and committed a great selected-left event6 hit, score0→100. The remote observer first saw it after a2.2s polling gap; evidence age1.64s failed the500ms freshness assertion. Clip-cut phase also remained unknown. Overall FAIL, no full webcam-hit claim. Worker f7a80486 is replacing slow remote polling with read-only synchronous gameplay subscription and actual video-pixel stable-to-motion anchoring. No production source changes; retain uncertainty if real callbacks cannot establish the interval.

Runner **56e4de2c1a0af55121fb0404133b615d88692851** is pushed and contains the successful terminal-state correction, prior camera observer and knee checks. Current worker edits only its motion observer. Parent README edit clarifies both hazard controls are Free. Plan checkpoint ea32ff0d was pushed; these new result paragraphs need the next owned plan commit. Beads2i8p/4go3 updated18:10, still in progress. Live acceptance build is858708d2; installed0/9. Actual VR/mirror partial evidence updated without promoting required installed rows.

Center explicitly granted **new spark-d18:15–18:45 ET**, cores4–7/up8GiB/one software browser/no physical GPU. New native claim **1f3b656d43b648f58d995eacaab09494** acquired18:08 and sent to Center. No workload before18:15 AND corrected observer readiness. Own launcher was staged with start18:15/auto-stop18:40; same retained runtime/fixture/ports. Do not use a fallback under this grant. Stop18:40; independently verify exact owned processes/profiles/listeners, release this exact claim and report Center by18:45.

**Exact next step:** collect worker's syntax-checked observer, run one actual Flow-left camera case on the unchanged signed858708d2 build after18:15. Persist endpoint/PIDs in own log; start only one browser. If that passes, run remaining mode/hand pairs and actual hazard checks. Preserve true gaps; do not accept cut-induced contact or stale observations. Keep real menu/tier/public/goldens and webcam loss safety outstanding until proven. Continue the same active goal; no terminal blocker.
