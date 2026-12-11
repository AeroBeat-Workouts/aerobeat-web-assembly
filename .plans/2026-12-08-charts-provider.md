# Charts / provider package (Derrick-approved Dec 8 11:40, via C4)

Mock-up batch for home-v2, to start AFTER the current republish (critic round 1 fixes + 08:17/09:11/10:53 items).
Owner: Task Lead session-81394790-6fbe-47f5-96ee-ccb07274e792. Kit items go to Lead 92 (session-92c70166).
Execution Bead: `aerobeat-web-assembly-wl0bg`, claimed by this session Dec 10 16:22, linked from the completed R3 task `f3fm2`. Live acceptance rows remain in this session's tracker, not duplicated here.

## Next approved UI round — Dec 10 14:19 via C4
- Lead 92 owns the shared Preview header/song-center redesign, Home scroll-mask correction and AeroBeat provider branding. This host supplies props/actions and adopts the shared pin; game adoption remains with Lead 467.
- Playlist header: larger thumbnail/completion ring, saved/share/report buttons, creator/length/description with Read More, separate Workout row, row Shuffle/fixed fade and song thumbnails.
- Song editor stays in the center panel without rebuilding Modifiers; Close returns to Settings. Supply song/artist/mapper/length/artwork, descriptions, share/report/audio-preview callbacks; Play/Skip, latest Difficulty/Charts and Reset to playlist settings.
- Add an obvious Demo Workout history group to review played/unplayed states. Current adapter already maps daily.last/best to scores; main.js now adds both entries using existing playlist fixtures. Native Demo regression is prepared in existing e2e. Actual161 native Demo selection/scores/return checks pass. The next affected run also captures both visible progress states.
- New required acceptance keys in the same owning session: `dec10-preview-header`, `dec10-song-center`, `dec10-audio-preview`, `dec10-home-mask`, `dec10-provider-branding`, `dec10-played-demo`. Current evidence and status belong only in the live tracker.

### Current35.5 candidate — frozen, intake not complete
- **Build:** supplier `26b166c23d3e54df72c226917cf1dc8c11b4716d`; tracked producer `src` clean before/after normal build at16:45. Artifact `index-DSM6ruac.js`, SHA256 `49eff79714b4966587f59fd7a897103005b0e09426c758331f9e5998e96226b7`. The separate34 text-audit correction is excluded. Do not rebuild this frozen candidate from a changed supplier tree.
- **Product changes:** wrap artist/duration and provider/mapper without smaller fonts; preserve Settings when metadata changes height; provide the Search first-song description fixture.
- **Captures160:**14 states/21images pass, including the three previously clipped VR states. No text overflow or page errors. Parent inspected the VR editor and narrow Settings images. Search Read More/Close fixture callbacks pass; captures do not prove physical pointer projection.
- **Actual native161:**3445 passed/34 failed, exit1. The selected scope reached native IWER and completed. It is not accepted as a whole.
- **161 diagnosis:** first failures were reset1121, wideSong0 at1517 and three narrow song-row clicks, followed by downstream assertions. Clip-state sample750 and Skip-readiness frame1259 were independent. The reveal loop could return while a native arrow was busy-disabled; the repair waits at each actual stop for full x+y containment and native target readiness. Subsequent171 cleared these chains; the historical failures were not waived.
- **Isolated readiness169:** existing `--preview35-readiness-only` completed189PASS/1FAIL. Raw `.review/controls35-wrap-host-20261210/readiness/cmd.log:132` observes CTA fully visible/target disabled, both native playlist chevrons disabled, host-scroll-busy false, model busy false and Start enabled. The producer deliberately disables inputs during native arrow motion; host scroll-busy does not observe that motion. No producer readiness defect is yet established.
- **Readiness170:** PASS190/0 in `readiness2/cmd.log`. C4 approved observing the actual Skip/Close mutation between settled native paging actions. The every-frame failure predicate and final CTA interactivity check remain unchanged. No force-activation, busy API, one-frame exemption or producer readiness patch.
- **Native171:** completed3459PASS/2FAIL, exit1 (`e2e2/cmd.log`, final3468; durable `e2e2/exit`). Native IWER ran. All earlier click/reset/clip/readiness failure chains cleared. Two remaining failures were SVG image delivery and a stale positive BeatSaver fixture; see diagnosis below. These raw failures remain immutable.
- **Focused content14:** `--preview35-content-only` PASS369/0, exit0 in `content/cmd.log`. Native Bookmark on/off changes actual membership/current strokes without replacing Settings or roots. Authored played/unplayed completion circles paint on current visible cover canvases. Actual AeroBeat and supported BeatSaver logos reach drawImage; the real mapper is kitebeat. Metadata, descriptions, Share/Report boundaries and narrow Close pass. New header screenshots are in `content/shots/`; actual171 also captured both History score states in `e2e2/shots/`.
- **Logo captures19:** existing editor state, flat+VR, PASS2images with no page/text errors. Parent inspected the new actual AeroBeat slot in `logo-shots/shots/272-home-v2-preview-song-editor-flat.jpg`. This capture uses fixture callbacks; content14 supplies the physical-input proof.
- **Final affected check41:** `content-search/cmd.log` PASS396/0, exit0. Both real visible native Search provider rows paint the same decoded supplied images in their existing22px slots (lines382–383). Preview AeroBeat and supported BeatSaver render assertions, native Bookmark/completion, metadata, overlays and phone/root retention pass again. Real Search screenshot: `content-search/shots/preview35-search-provider-logos.png`, inspected by parent. No healthy IWER/profile repeat or frozen-bundle rebuild.
- **Disposition/next:** observed35 native failures are cleared and local functional intake is ready for C4. Commit the coherent intended consumer candidate and return exact results. The required audio row is still pending approved content; older installed evidence is stale on this local candidate. This is not full-scope/public/headset acceptance. C4 decides the separate34 hold and subsequent integration; no game/public adoption is authorized here.

#### Diagnosis of171's last two failures
- **Observed:**1528 reported artwork/cover true but AeroBeat logo/decoded false. Actual SVG fetch returned200 with `application/octet-stream`; browser `Image.decode()` threw `EncodingError` and dimensions stayed0×0 (`logo-diagnosis3/cmd.log`). Expected: the supplied SVG decodes and reaches the existing provider image slot.
- **Execution/root cause:** provider-logos.js loads the exported SVG through the existing static review server. Its MIME map omitted `.svg`; the Spark adapter copied the same omission. The failure was transport, not a shared-presenter defect.
- **Alternatives:** invalid artwork, missing file, zero intrinsic dimensions and an asynchronous loading race were contradicted by the same immutable asset decoding150×150 once served as `image/svg+xml` (`logo-fixed2/cmd.log`).
- **Failed approaches:** inline probe quoting and the wrong browser protocol failed before observation. Updating only the canonical helper left the Spark copy unchanged, so its probe still saw the old MIME type. The wrapper itself and its resource limits were not changed.
- **Minimal repair/verification:** add `.svg: image/svg+xml` to canonical `design/components/serve.mjs`, then refresh that one map entry in the retained Spark dependency adapter. Canonical HTTP delivery passes; actual browser decode passes150×150; content14's original native decoded/drawImage assertion now passes. Temporary probe source was removed, logs retained. No client bundle or artwork change.
- **Second failure:**1639 incorrectly required BeatSaver for daily song Sunrise Run. Its native provider-chart rule returns no chart at any difficulty (title hash2508885081, modulo3=0). Waiting or forcing a mapper would violate approved fallback behavior. Keep the native difficulty/Charts actions, select a real model-resolved provider song, and require nonempty mapper plus decoded/drawn BeatSaver art. Content14 passes with Blue Horizon/kitebeat; missing provider fixtures still fail.
- **Remaining uncertainty:** Search's direct current-canvas assertions now pass in41. Physical Quest, public installation and approved audio playback are not proven by these checks. No kit repair is requested.
- **Other actual checks:** current input166 has0 failures/1 explicit missing nested-scroll fixture gap, not physical Quest proof. Home167flat+VR captures pass; parent inspected natural partial-card clipping. The live tracker owns all per-feature acceptance. Search logo coverage, approved audio and the separate34 intake remain explicitly distinct.
- **Historical140 disposition:** Raw140 was4393 ok/70FAIL plus1 uncaught fatal:23 old34 text-family warnings,1 confirmed stale scroll-membership test (source corrected),46 unresolved35/cascade failures. Do not relabel those46 as independent product defects or resolved checks; History did execute, but Home partial and IWER were not reached in140.
- **Prior corrective35 build (immutable):** supplier/main `eba9f8a39388ba441916829e5d548e35d1658baf`; tracked producer `src` clean before/after build. Artifact `index-BhcVjsNj.js`, SHA256 `1b5817f7287f849e372d1fb32e6a6943a1ecbe4799672295805045d1e8bc8830`. Includes the restored native `preview-unavailable-count` above songs, host native-select share/report deferral and route-correct share URL. C4 ordered switching QA to this graph; no separate34 audit change included. Actual Preview capture run bash-139 finished: 15 images, exit 1 for three real VR artist/duration truncations (`The Glass Kites · 3:44`, 236px versus 232px available). Lead 92 owns a separate35 row-wrap fix; no waiver. Two fresh bounded image reviewers found no additional demonstrated defects; they issued no formal fidelity/functional acceptance. Full native e2e bash-140 settled exit 1 at16:32: aborted in the existing Free journey because offscreen `preview-mod-mirror` was not projected for tooltip hover. Raw4479-line log retained; no final pass/fail summary exists. Multiple bar-identity failures and old34 text warnings remain raw. Worker is diagnosing exact phases/counts and native-chevron reveal; later explicit-resize rebasing must still be tested, not assumed to fix the identity failures. C4 orders only affected35 checks on the follow-up pin, using the source-ready existing `--preview35-only` selector. Later worker XR regressions, Search description fixture repair and latest selector were not in140's immutable snapshot.
- Earlier Producer35 adopted: supplier `4805a57909d85de4ac30bc446f0e1bfd051fc311`, checkout/main `8565747c7e6acaea58801a5d4aa73a750dcfbfa6` differs only by plan and tracked tree is clean. Normal host build passes, `index-w3rHhWrP.js` SHA256 `adb365566ecea06bcdc7d895d23784c28682187a482b00f4a874395c7ad0a18c`; 53 focused native source regressions pass. Actual native input smoke bash-131 finished **0 failures / 1 explicit nested-fixture gap** (exit 2), preserving this graph. Later host source corrections defer XR share/report to native select and encode shared playlist links using main's JSON `params` route contract; these await the corrective35 rebuild and actual checks. Existing e2e/capture migration runs in worker 6689ff86.
- Additive props/callbacks wired: metadata, decoded logos, native share/clipboard fallback, existing same-origin issue forms. Long synthetic daily/first-song descriptions and explicit completion fixture facts make Read More and completion inspectable; no completion inferred from scores. Report options open locally in the center panel; selection forwards to the existing form, never invents submission success.
- Producer35 regression confirmed by Lead 92: supplied unavailable/skipped count is no longer visibly rendered. Removal was not approved. C4 approved the minimal corrective35 commit, now built as above; do not substitute a model assertion for the required visible count or silently mix graphs. Separate measured text-audit correction is not in frozen35.
- Controls33 actual-built QA finished Dec10 15:09: full suite **9420 passed / 33 failed** (24 Create/Recordings text-fit, 6 diagnosed stale assertions, 3 old Preview VR header/bookmark overlaps); captures **8 states / 15 images / no page errors**; native input probe **2 boundary failures / 1 explicit nested-region fixture gap**, other wheel/drag/stick/trigger/lifecycle cases passed. Evidence `.review/controls33-host-20261210/{e2e,shots2,input}`. No failure is waived. Corrected input rerun `input2` finished **0 failures / 1 explicit gap** (exit 2): both boundary checks pass with exact logical/root equality after six stable delivered frames. The remaining gap is browser bubbling without an existing overlapping same-axis fixture; source tests cover that path. This is native IWER evidence, not physical Quest proof. Actual-ink measurement is next. New round is not in this immutable bundle.
- Completed native input slice committed/pushed as `45251b35` on existing `menu-layouts`: router, exact face mapping, native XR selection lifecycle, three byte-identical mirrors, unit tests and library README. 53 focused source tests pass; controls33 and first35 real native-IWER input checks passed with only the declared no-nested-fixture gap. This is not public publication or physical Quest acceptance. Other adoption/Preview working changes remain deliberately unstaged.
- Text diagnosis: existing Create/Recordings probe **124 passed / 0 failed**; all 315 visible observed glyph envelopes fit canvas and native clip, including 167 matching warning records. Real ascent-aligned top is 0; fixed `size*.8` can report -2.6. Sent Lead 92 a measured-ascent/descent audit correction retaining thresholds, fallback and cut/horizontal checks. Nine matching raster captures exist in `ink-shots/shots/`; capture command exits 1 with old flags retained. Parent reviewed representative flat/phone/VR pixels without visible top clipping. The 24 old suite checkpoints remain raw failures until repin/rerun. Separate phone Upload status truncation flags were not measured and are not waived.
- Audio Preview remains disabled, playing=false. C4 confirmed no approved bundled audio fixtures in game/integration; Derrick's content decision is pending. Do not bundle copyrighted BeatSaver audio, invent a tone, or claim playback from icon changes.
- Keep the controls33 actual-built run/captures/input probe as immutable evidence for their source build; new round needs a fresh affected build and checks. Document changed behavior and report C4 only at the ready-for-review milestone.

## Current priority — Dec 10, Derrick 11:55 via C4
- Center Pro crowns vertically throughout the shared UI; remove One-Handed detail.
- Replace separate lane toggles with one Off / 90° / 360° selector. Default Off; 90°/360° remain VR + Pro only. Use Derrick's exact option hover strings from C4's assignment.
- No Bombs hover: “No bombs to avoid in your workout”.
- Center Difficulty and Charts label/value pairs; remove Charts subtext. HOLD lifted by Derrick via C4 at 12:51: remove Charts Auto; Difficulty Auto forces/disables AeroBeat. Explicit provider selections fall back per-song to AeroBeat for missing difficulty or unsupported mode, without making those songs unavailable.
- Derrick confirmed single cycling pills for both One-Handed and Lane Changes (not separate option buttons).
- Ghost Notes is Pro in Flow/Boxing/Mixed; bounded isolated real-wrapper patch handed to owning Lead as a0e4f567 (source-only tests, no browser/live edits).
- Add one shared smooth scroll trait: hovered wheel, either Quest thumbstick, and click-drag, for both axes and current/future scroll areas.
- Shared visuals and trait coordinated with Lead 92; this host owns state/input adapters and actual-build validation. Keep existing adoption edits and collect surviving Spark tests before a new run. Documentation and focused flat/phone/VR checks are required; screenshots remain candidates.

## Shared host scroll input — Dec 10 bounded implementation
- Input router: `src/menu/scroll-input.js`, mounted once in the mock host against the kit's live `getScrollRegions(menu)` ABI. Kit retains all scrolling motion, clamp and lifecycle ownership; no screen layouts copied.
- Native runtime exposes canvas/ray-to-design mapping at a region's declared depth. Runtime review mirror must remain byte-identical.
- Source QA worker e0ef0c00-de8c-4a7d-8313-195d5f8db77a (verified launch, complete) supplied 16 router and 6 native interception regressions. The coder added 3 producer-inverse contract cases. `test/menu-scroll-input.test.js` now has 19 focused checks; existing `test:unit` includes it. No assigned Bead supplied for this bounded slice.
- Quest trigger drag added after parent caught the initial pointer-only gap: native `xr.interceptSelect` reserves only in-region presses before hands/verbs activate. Held rays from either controller scroll after six design pixels. A no-drag gesture selects the initial native target once on native select release; recognized drag or cancellation never selects. Outside-region presses, webcam hold selection and grip/scenery verbs retain existing behavior. Native hands/XR review mirrors remain byte-identical to owning source.
- Producer inverse contract adopted in the isolated host mapping seam: XR hits and captured drags prefer live `region.rayToDesign({origin,direction})`; null never falls back. Initial hit passes `contains`, while captured movement may leave bounds. Host reconstructs/caches no owner transform. Native depth-plane fallback remains only for earlier ABI regions lacking the method and is not exact for yawed VR faces. Final producer pin and actual-built validation are still pending; source contract tests do not prove installed exactness.
- Verified source-only: `node --test test/menu-scroll-input.test.js test/menu-xr.test.js test/menu-verbs.test.js` passes 53/53 (19 router + 9 native XR + 25 verb); syntax checks, byte-identical runtime/hands/XR mirror comparison and `git diff --check` pass. Browser/build/full-suite validation is explicitly deferred until the parent collects pending adoption runs; no commit or publication authorized. The router is ready for parent integration/QA, not a claim of complete real-build acceptance.

## Live acceptance and resume — Dec 10 13:33
- Live matrix: owner session-81394790-6fbe-47f5-96ee-ccb07274e792, keys `dec10-preview-controls`, `dec10-charts-policy`, `dec10-scroll-input`, `dec10-shared-adoption`, `dec10-brand-fonts`. All pending actual-built proof; historical R3 rows retained but stale for the working tree.
- Recovered interrupted browser results at `.review/adoption-recovery-20261210/`: U13 full run 9352 passed / 29 failed; Create/Recordings captures exit 0. Raw failures retained: text-fit heuristic records, one stale playback part assertion, and three known Preview VR adjacency checks. Actual ink bounds missing from those old captures, so no layout or audit waiver inferred.
- Host lane/Charts model, brand loader and input router built against final kit `5f595debb7d2faeb60eb6e8ccc999b9f7ee0319d`. Candidate `index-BC6zqNVb.js`, SHA256 `56830b01c777613d479382803ff1d5552a0bd0e5245617d0ff1b9efed84b4f81`; no browser acceptance or publication yet.
- Worker af9aaf1a: shared wheel/drag/either-stick/Quest-trigger router integrated; 53 source tests independently pass. Actual producer `region.rayToDesign` used without null fallback. New bounded actual-input browser probe in preparation.
- Worker 6689ff86: Preview regression migration and playback identity/content assertions complete. Fixing precise phone capture end-of-scroll assumption after merged rows; no overflow waiver.
- Spark D jobs: bash-89 full Home-v2 suite running; bash-88 capture failed after five flat anchors because phone Modifiers down arrow is absent but old fixture demanded a disabled end arrow. Logs/candidates `.review/controls33-host-20261210/`; earlier invalid label attempt preserved in captures/. No VR captures from the failed pass.
- Next: collect capture-helper fix and input probe, rerun affected captures/input checks, inspect ink/scroll behavior and full-suite results, critics, then commit and report C4. AR toggle remains queued.

## Scope
1. Difficulty selection is FREE (remove the Pro lock).
2. Preview: remove the Auto subtext "Automatic - follows your score"; centre the difficulty circles in their row, clear of long names.
3. Playlist Preview "Charts" row: AeroBeat (default) / BeatSaver only (Dec 10 supersedes original Auto choice).
   - Difficulty Auto forces effective AeroBeat and disables Charts.
   - Otherwise use the selected provider per song only if it supports the exact difficulty and effective mode/modifiers; AeroBeat fills unsupported gaps without marking songs unavailable.
   - Boxing and Mixed do not lock the Charts choice; unsupported provider maps resolve per song to AeroBeat.
4. Each song row shows a source badge: provider logo + mapper credit, or AeroBeat.
5. Every song row is clickable (hover "Click to change") and opens a per-song editor:
   - Play song / Skip song (Play default; Skip default when unavailable, with the reason shown).
   - The shared difficulty selector for this song.
   - Charts for this song.
   - "Use playlist settings".
   - Per-song changes persist per athlete per playlist; FREE.
   - List: skipped songs greyed, overridden songs get a small marker, "N songs unavailable / skipped" count at the top.
6. Home playlists from any provider; the same ranking heuristics, provider-agnostic.
7. Create (revised by Derrick 11:50): song selection ONLY, no difficulty or charts editing (the athlete chooses difficulty in Preview).
   - Song search covers AeroBeat uploads + the BeatSaver catalog, with the same Provider filter as Search, and a source badge on every result.
   - A playlist can freely mix songs from any provider.
   - Song rows in Create can be reordered and removed; they do NOT use the Play/Skip/difficulty editor (that editor is Preview-only).

## Validation
- e2e checks for each rule; the check-backed critic loop (2–3 fresh critics on flat 1280/390 + VR screenshots until no significant defects) before republish.
- Browser runs only on Spark D via `.review/home-v2-round3-20261204/spark-run.sh`; never on pico.

## Status
- [ ] Waiting for the current batch republish.

## Also queued (C4 15:36): "Show Surroundings" AR toggle
- Top-nav utility using Lead 92's new kit glyph (Derrick's icon); Pro-locked; visible only when `immersive-ar` is supported.
- Mock: toggles an AR state — menus hide the theme and show a passthrough placeholder; gameplay shows a faded circular theme island.
- The real renderer API is C19's; Integration wires it in-game later. Mock only.
- Also in the in-game Pause menu when in VR (Derrick 15:36): same rules (Pro-locked, only when `immersive-ar` is supported).

## Also queued (Lead 92, 19:33): adopt the shared Home screen
- After the current batch republishes: adopt `@aerobeat/web-ui/screens` `createHomeScreen({kit,menu},{model,actions})` (kit aa471a37+; contract `aerobeat-web-ui/src/screens/menu/contracts.js`).
- Add the public screens import to the normal build; translate fixtures/state into the model and named callbacks; keep or remove the handle on route changes; delete the migrated local Home drawing. Bars stay host-owned.
- Report to Lead 92 any Home-body change landed after its working-tree extraction (Settings-list bottom chevrons). Parity is checked against the post-critic-round-2 gallery.
- Also adopt `createLibraryScreen` (kit 443888b1, Lead 92 22:26) the same way as Home, in the same shared-screen intake.

## Ownership change (C4 22:30 via Lead 92)
- Lead 92's kit builds the Search and Preview screens, including the Charts row, source badges and per-song editor (items 2–5).
- This mockup supplies only the adapter and fixtures: resolved source, availability, overrides and persistence callbacks.
- No second local Preview layout. Search moves to the shared screen once it is published.
- Shared Search + Preview screens published (kit cd7ba3c6, 22:52): adopt all four shared screens (Home, Library, Search, Preview) in one intake after the current republish; delete migrated local drawing; report producer gaps to Lead 92.
- Shared Settings list published (kit 6d2f7f8a, 23:01; includes cd7ba3c6, bottom chevrons): adopt in the same intake. The local Settings-list chevron change becomes moot once it is adopted.
- Shared Account + Account Privacy published (kit dcd97e0a, 23:15; includes 6d2f7f8a): adopt in the same intake. Friends is in progress at Lead 92.
- Shared Friends published (kit fcc45298, 23:34; includes all prior screens): adopt in the same intake. Audio/Achievements next at Lead 92.
- Shared Audio + Achievements published (kit 0ae8bb75, 23:44; includes fcc45298): adopt in the same intake. Theme grid/swap note next at Lead 92.
- Shared Theme + Swap note published (kit bace9969, 00:11; includes 0ae8bb75): adopt in the same intake.
- Shared Weekly Goal published (kit 0a0d6ae4, 00:30): adopt in the same intake. Country is next at Lead 92.
- Shared Country published (kit 3ae58c23, 00:51; includes all prior screens): adopt in the same intake. This is the latest kit pin for the intake.
- Shared Birthday picker + Birthday hello published (kit 0da03b4d, 01:31; includes all prior screens): adopt in the same intake. This is now the latest intake pin.
- Shared Pause + Results published (kit 6316be64, 05:40): adopt in src/gameplay.js (pause/results routes) after the current adoption batch lands. Host keeps audio units, run phase, recalibration, exit confirmation and navigation.

## Resume point (checkpoint 06:45 Dec 9, before the 07:00 DSH restart)
- Live: interim build 46b1c976 (runtime 72dd82e2, Spark e2e 7600/0), published 02:31.
- Uncommitted in the working tree: shared-screen adoption by three workers.
  - cade9560: Home/Library/Search/Preview on kit 4868d916 (Spark C until 08:00).
  - 8ae9600f: Settings/Account/Privacy/Friends/Audio/Achievements/Theme/Weekly/Country/Birthday/Handle/Avatar/Safety/Data (Spark D).
  - 94bafef1: Pause/Results, then Playing/Between (kit d0ba518b).
  - Also uncommitted: the HUD note-fade, Multiplayer width and Create Rename fixes, the shots renumbering (Charts 271–272, Home 273–277) and the gallery (129/230).
- Next: when the workers report, build, run the full e2e on Spark, commit, run critic round 3 (2–3 fresh critics on flat/phone/VR), then the clean republish via bsgen and reports to C4 and Lead 92.
- If the workers are lost in the restart, re-dispatch from their briefs. The source edits survive in the working tree.
- Shared Calibration + Workout confirmation published (kit de2e5f7d, 06:58; includes Playing/Between): adopt after Pause/Results/Playing/Between. Host keeps tracking, grips, timers, routes, chrome, services and the "Calibrated!" status line.
- Shared Device Privacy (capture/region; not Account Privacy) + Age Notice published (kit 3cd860f7, 08:41): adopt in a later intake. Lead 92 is still remediating the Home/Search/Preview findings (h1k/9xo/2m3/079/rus/72h/imk).
- Reactive theme (C4 11:10): a Settings toggle row "Reactive theme", default ON (themes move and glow with the music; C19 builds the signal). Settings is the shared createSettingsScreen: add it as an entry or toggle there, or ask Lead 92 if the Settings model lacks toggles.
- Preshell webcam tracking-loading flow (Derrick 11:13): start MediaPipe on choosing Camera; after permission show the live feed with "Step back so your whole body is in frame"; a progress ring with "Getting body tracking ready…"; then straight into calibration; on failure an error + Retry. Flat, webcam and mobile. Asked Lead 92 whether it is a shared Calibration "tracking loading" state.
- Shared Parent Approved, Child Options and Parent Dashboard published (kit 879aa885, 13:38): adopt the under-13 screens in screens-under13.js after this republish.
- Camera Menu Controls (Derrick 14:21): a Settings entry with Two-Hand Hold (default) / Point & Swipe / One-Hand Hold, each with a description. Integration defines the contract and Lead 92 builds the shared screen; the mock adds the entry and adapter after the pin.
- Shared Family, Setup (input/camera permission/framing/VR) and Music Rights published (kit 0fd4a9f5, 15:11): adopt in the next intake. Camera Menu Controls is in the next Lead 92 pin.

## Resume point (checkpoint 16:35 Dec 9, before the 16:45 DSH restart)
- Committed 61b9ee08: shared screens + Shuffle, Mirror/Speed/Knee, the 13:34 locks, One-handed L/R, Reactive theme, the camera tracking step, the WebGL fallback.
- Running remotely on Spark D: the full e2e (unit r3e2e-…, out → .review/home-v2-round3-20261204/e2e-61b9), then gallery shots (r3shots → critic-r2 style, out → .review/home-v2-round3-20261204/critic-r3). If the local wrapper died in the restart, rsync dgx-spark-d:~/aerobeat-layouts-sparkrun-r3*/out/ back and clean up.
- Worker 9911c883: Camera Menu Controls adoption on kit bee50533 (uncommitted).
- Latest kit is bee50533 (tracking flat arcs, One-handed detail wrap). The next consumer build uses it.
- Next: critic round 3 on the critic-r3 shots, fixes, the clean republish via bsgen, and reports to C4, Lead 92 (VR header/bookmark per-text records) and Integration (Camera Menu Controls + tracking references).
- Derrick 18:49 Preview UI (via Lead 92 pin): modifier subtext removed except One-handed; One-handed 3-state Off/Left/Right with per-state hovers; new hover copy for lanes/Obstacles/Knee; Speed cycles 1x→1.25x→0.75x; Workout panel retitled "Settings" with no "Sweep through the notes…" line. Adopt it and include it in the clean republish; the host adapter may need the hover copy and the per-state data.
- Shared Create (new/current builder) and Recordings (saved slots, playback, delete) published (kit f2e26b1b, 19:19): adopt in the next intake; Upload/DMCA/picker stay host-owned.
- Lead 92 Preview 18:49 design (pin pending): the adapter binds kind, hand + setOneHanded and rate + setPlaybackRate (worker db4f560f). After adoption, the Preview gallery anchors (153/154/175–178/215/216/258/261/265/271/272/278–281) are stale and need re-capturing for the reference refresh.

## Accepted design choices (C4, Dec 9)
- Home hover card may cover neighbouring row headings while it stays inside its panel and never covers the hovered tile (21:33; C4 raises it with Derrick at the next review).
- Tablet Search shows 2 result rows; Lead 92 found the panel is at full whole-row capacity (21:56; C4 flags it to Derrick).

## Clean republish LIVE (Dec 10, 02:26)
- Commit f129bf4d, kit 19da28f1, served JS index-BFzAiBXB.js (SHA 47315fc4…), gallery 144/251. Full e2e 9296/3 on kit 566acc18 (same tree); Between VR fit verified in captures.
- Open: VR Preview header/bookmark 3.6 px ink adjacency (Lead 92); accepted for now: hover overlay, tablet Search 2 rows; unproven: no flash on inert webcam lane rows.
- Next queued: adopt shared Create/Recordings (f2e26b1b+), Device Privacy/Age Notice, U13 parent/child screens, Family/Setup/Music Rights; Show Surroundings AR toggle.
- Next QA batch (C4 02:31): (1) a VR Between READY-state capture on kit 19da28f1 through the normal fixture → send to Lead 92; (2) a frame-by-frame no-flash sample on a greyed webcam lane press → send the result to Lead 92.

## Lane-fix republish LIVE (Dec 10, 05:10)
- Commit 6c02f521, kit d06489f4, served JS index-C4bEzVYX.js (SHA 123616c2…), gallery 145/253 (adds 291 Between READY). Spark e2e r10 9296/3 (VR header/bookmark ink adjacency only); focused lane probe 13/13 for Pro/guest/free.
- Open with Lead 92: VR header/bookmark adjacency (9xo); READY hint/stats VR readability (25.6).
- Next intake unchanged (see above).
- Brand fonts (kit 60c75fb4, 09:15): import loadBrandFonts from @aerobeat/web-ui/brand and AWAIT it once at startup in main.js, before the first screen or text measurement. Mode labels become Exo2 italic 600 and named subtitles Barlow 300. Then check load, font roles, body retention and fit; the old font goldens are stale. Do it after the current intake workers.

## Resume point (09:23 Dec 10, before the 09:35 DSH restart)
- Live: 6c02f521 (kit d06489f4). HEAD 51cfb8a0 + uncommitted intake work in the tree (keep it).
- Workers running (resume with send_message if interrupted): c3a49a3b (shared Create/Recordings/DevicePrivacy/AgeNotice), c9f4a897 (shared U13 parent/child, Family, Setup; Music rights N/A in the mock). Kit 2dac0fb+.
- Then: brand fonts (60c75fb4), full e2e on Spark D, commit, critic pass, kit gaps → Lead 92, report to C4. AR "Show Surroundings" toggle after.
