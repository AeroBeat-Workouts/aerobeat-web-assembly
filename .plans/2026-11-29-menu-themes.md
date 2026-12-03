# Menu themes: shared contract, theme repos, asset pipeline

Status: APPROVED by Derrick 2026-11-29. Owner Pico (session 43415b9f). Builds on the design exploration in `.plans/2026-11-08-playlists-and-hands-mode.md` and `design/style-comps/`.

Rename (2026-12-01): the helvetica-aqua theme is now **frutiger-aqua** (repo `aerobeat-theme-frutiger-aqua`, id `frutiger-aqua`, review copy `design/theme-demo/frutiger-aqua`, font files `aqua-sans-*.otf`), because Helvetica is a paid font name. Older lines below keep the old name as history.

## RESUME — updated 2026-12-02 19:12 ET

**New approved slice:** Derrick approved menu-layouts round5 via Coordinator at19:04. Extraction starts only once Layouts supplies its final green commit; that QA is still active, so no production extraction has begun. Execution is tracked in `.plans/2026-12-02-menu-kit-extraction.md`, Bead `aerobeat-web-assembly-j1w4`: `src/menu/kit/`, optional `theme.parts` with neutral defaults, Aqua then Aero, actual boundary/fidelity checks. Integration owns screen swaps after0.1.2 shipment. Earlier absolute design-approval HOLD wording below is superseded by this conditional final-green requirement.

**Shared preview look delivered (qemk):** Parent read all 46 lines of the actual public picker `39aca96` result: PASSED, exit0. The exact 14-name roster, inactive Exit VR, real ray query/controller, switching, rest/hold gate, persistence/reload/fallback, listener stability and single canvas all pass. All eight viewport/DPR cases finish with 0.00 px worst wrist alignment. Parent opened the nonblank actual Aqua screenshot. Aqua's separate right/touch look suite passes 15/15 on unchanged AA `41ad204`; Aero's 17 compatibility checks and the four pilot look/XR passes are recorded below. Shared runtime/controller files are unchanged from tested `194dd1d` through newer pilot `14e6f78`; later affected pilot effect checks belong to Theme-kit. Do not infer whole-theme visual approval from these input checks.

**ROOT gestures assessed from real observations:** Parent read the original complete native mouse/touch sequence and source getter: each gesture yields yaw6.4°, pitch0.48°, unchanged home/theme, each reset yields0/0 and there are no errors. `looking` means an offset view, not a held pointer; its correct value after rotation is true. The old diagnostic's contradictory `!looking` failures remain intact. A corrected fresh mouse run passes, but its touch continuation hits the cleanup guard: NOT a complete corrected machine pass. The completed original real observations support the functional assessment without another browser slot. Full picker evidence is `window1755-picker/run.log`; ROOT observations and disposition are `window1755-root-look/run.log` and `assessment.md` under the existing results root. Earlier failure/cap artifacts remain unchanged.

**Gallery dependency answered, not new scope:** Integration `495522f` already includes the four kit components from `97f61be`; their effect/common source is unchanged. Current registry imports/spreads all four, handles world placement/disposal and extends aurora/fireworks far clip to900m. At18:48 the existing public component index, registry, gallery and kit entry files returned HTTP200 and matched current committed bytes. This clears stale 'registry pending' wording, not whole-gallery/human/headset approval. No new publication or browser run was made. Human glass, HUD, performance and layout approval dependencies remain open.

**Current slice: shared preview look (qemk).** Derrick's 15:03 request, recorded in `.plans/2026-12-02-theme-kit-review.md`, adds right-button and touch drag to every theme demo. Menu themes owns the shared controller and four source demo callers. Source controller reviewed; 64 Node tests pass (24 focused, 40 existing). It preserves target, pop, spin and snow-draw priority, keeps sky clicks distinct from drags, and never writes XR head rotation. Aero's left scenery drag, double-click reset and existing reset button remain. Source checks are NOT browser/public acceptance.

**Actual QA failure and repair (16:09):** both public pilots `9183b694` failed native right-button drag: `menu.verbs.nearestOnRay is not a function`, yaw stays zero. The internal verb query existed, but `createMenu`'s public getter did not forward it; unit fixtures bypassed that wrapper. Fixed only the getter in source `c4d8cb5`, reran 64 source tests and JSDoc (pass). Four current Aero/Aqua copies rebuilt as `41ad204` and republished 16:09; Theme-kit rebuilt its pilots as `194dd1d`; all four actual look/XR probes now pass, detailed below. Old public failure remains recorded, not waived. Native failure screenshots/JSON are reported under `.review/spark-b-2026-12-02/newbatch-5779bb1/results/native-rmb9183/`; diagnosis is in project `.qa-qemk/DIAGNOSIS.md`.

**Source checkpoint:** shared helper/export/docs/default test entry on assembly `f60130b`; demo callers on Aero `c8cd105`, Aqua `196a4d4`, Winter `5779bb1` (includes art/padding/snow `f98b633`) and New Year `6a64df8`. All pushed to main with isolated indexes and explicit owned paths; shared HEAD and foreign staged work untouched. Package test inclusion preserved the newer upstream gameplay/adaptive/overlay tests rather than staging the stale local package wholesale.

**Published 15:35:** bsgen published exactly assembly `208575b` for the four current Aero/Aqua folders and picker script after Theme-kit released the freeze at 15:34. Parent independently fetched all four helper modules and the picker script: HTTP 200, exact byte match. Existing webcam controls remain unchanged. The historical cards/recommended pages were explicitly excluded by Coordinator and restored unchanged; never publish those paths.

**Actual public checks (16:38):** Parent read all four passing pilot probes at `194dd1d` with corrected runtime `c4d8cb5`: Winter look and XR, New Year look and XR. They cover full right-button rotation, real touch look/reset, normal target clicks/taps, no target arming during scenery drag, real snow mouse/touch drawing and fade, real sky-click launch versus drag, and XR head tracking isolated from flat gestures. No page/console errors. Parent also read all 17 passing Aero compatibility assertions on public `41ad204`, including the existing pop/spin fixture segment. The native missing-method defect is fixed, not waived.

**Evidence and next check:** Actual logs/screenshots are in project `.review/spark-b-2026-12-02/newbatch-5779bb1/results/`: Winter look in `postfix194-winter-draw`; New Year look/XR in `postfix194-canvas`; Winter XR in `postfix194`; Aero compatibility in `optional41-aero`. Parent inspected actual Winter touch and New Year XR-after-gesture captures. The runner only corrected its scenery selector to hit the actual canvas rather than an HTML notice, and projected cyclic surface diagnostics to enabled/drawing flags; behavioral assertions remain intact. The later Aqua15 and full picker39 checks now complete that compatibility gap, detailed above. Exact public pilot folders remain `winter-holidays/` and `new-years/`. Native tracker current build is `qemk-c4d8cb5-AA41ad204-WH09c2fd1-NY14e6f78-picker39aca96`; the shared input row is PASS. Older desktop/visual evidence is not silently restamped for the new composite build.

**QA boundaries:** No active allocation. Theme-kit completed its17:55–18:30 software-only three-core window, collected all jobs, verified no owned processes at18:24:30 and returned the window18:26. No second SSH/browser lane or pico browser was used. Own QA child `cd16c2ac` remains preparation-only and settled. Live acceptance belongs to this session's native tracker (`shared-preview-look` PASS, installed functional evidence). Do not rerun completed qemk checks merely to change a diagnostic exit label. Human glass approval, HUD visuals and real performance remain separate open dependencies. Layout extraction remains held.

**Extraction ON HOLD (Coordinator 14:30):** Layouts candidate `61d6e88` (source `46a8358`, `design/menu-layouts/src/kit.js`) delivered with234mouse checks/54flat+IWER captures. Parent inspected the design-only module but did not extract it. Coordinator explicitly says wait until Derrick approves a layouts round; round3 remains iterative. No production extraction, `/parts` API, broad `theme.parts` contract or fallback work is authorized now. Layouts Lead informed. Await Derrick's Aero glass verdict; keep3uqv ready for real Quest2/RTX3080 measurement, not another shared-GB10 proxy run.

**RESUME 14:00 ET — public QA PASS, human decisions remain:** Public suite rerun **65/65 PASS**, public mouse/touch look **17/17 PASS**, all8goldens within5% (worst3.55% AeroVR; new2Aero flat refs0.15/0.28%). Parent refreshed only `aero-flat-home` and `picker-frutiger-aero` after inspecting actuals; these remain CANDIDATES, not human-approved. Other6PNG refs AND manifest entries unchanged. Final evidence in `docs/desktop-public-qa-20261202/`; complete scratch evidence retained `.qa-hdov-20261202/`. Spark software-only run (--disable-gpu+SwiftShader), NOT performance acceptance. QA worker settled; all jobs collected; owned temp deleted/absence checked13:56:17; Spark Center notified release, deadline reminder canceled. NO parent browser jobs.

**NEXT HUMAN/DEPENDENCY:** Derrick judges published no-shadow glass at `review/theme-demo/aero-360/` and honest low contrast/screenshots at `review/theme-demo/aero-desktop-review/`; hdov remains in_progress pending judgment. HUD Lead owns actual glyph/HUD capture from Aero805f54e; mx0n remains in_progress until that visual proof. Performance3uqv stays OPEN for real Quest2/RTX3080 measurement; inferred~11ms is not measured evidence. Existing gallery imports regenerated theme source, but platform placeholder/new icon gallery entry remains an explicitly deferred follow-up. Technical desktop source/publication/functional QA slice is complete; do not keep rerunning checks while waiting for visual decisions.

**RESUME 13:54 ET — desktop integrated/published:** Aero main `805f54e` is a normal forward merge over retired main `c9dc57d`, with exactly recovery tree `d899532` / tested source `40d2079`. Canonical Aero checkout clean. All text shadows AND per-line dark frost washes removed; lighter smooth shadow, glass unchanged, no Keep holding, mouse/touch look17checks and eight HUD glyphs. Source28/28 and Spark full npm test pass with Coordinator-approved narrow GB10-only skip (24.38 proxy retained, no measured Quest claim). Contrast honestly fails: worst text1.130:1 (2172/2244 rows fail4.5), edge1.011:1 (852/852 fail3); no compensating backing/stroke. Requested appearance is published for Derrick's judgment.

Assembly `d408499` contains both regenerated review copies and `design/theme-demo/aero-desktop-review/` screenshots/contrast page, published13:48 using ONLY those three owned paths (no foreign proposal/component publish). Public E2E first run63OK/2FAIL: every functional journey passes, camera works,5Aqua refs unchanged/pass; two stale Aero flat goldens22.81/22.88% differ. Parent inspected actuals and authorized those2refs as candidates ONLY, not human-approved. Public look probe17/17passes. QA child `cd16c2ac-550c-444b-a277-a7847437a66b` running candidate rerun on Spark-c CPU SwiftShader (--disable-gpu), temp `/tmp/aerobeat-hdov-qa-20261202`, window until14:30ET; must clean and notify Spark Center. Local evidence `.qa-hdov-20261202/`. Retired `daa551bd` has settled and confirmed STOP/no further actions; discard its queued old reports. Recovery child99ede480 settled with temp cleaned13:41:53.

**NEXT:** collect QA candidate PNGs/manifest+rerun results+cleanup, commit explicit2goldens+manifest via temporary index based origin/main; update Beads hdov/mx0n and this plan with final result. Main live acceptance tracker owner is Task Lead `session-f68f86c2-3be7-4e7a-af0b-65670940c67e`: `aero-desktop-glass` pending human visual, `aero-hold-cue`/`aero-drag-look` pass local-built, `aero-hud-glyphs` pending actual HUD/contact-sheet capture. HUD Lead informed of805f54e; owns HUD visual recapture. Do not copy child tracker percentages. 3uqv remains open for actual Quest2/3080 measurement. Gallery currently imports regenerated review source, but platform placeholder/new icon registry entry still follow-up, not falsely claimed complete.

**13:25 ET follow-up:** Recovery branch `2b744aa` pushed and reviewed. Browser drag-look17checks pass; glyph17Node checks pass;22candidate repeats pass(max0.14%). However parent screenshot review found per-line dark frost washes still looked like rejected text shadows. Coordinator explicitly confirmed REMOVE those too, keep glass tint/transparency, publish honest contrast regardless of failures. Coder99ede480 resumed for this narrow follow-up. Coordinator also authorized GB10 frame gate as **skip-with-reason/inferred**, not npm failure until actual Quest2/3080 measurement; preserve measured proxy24.38 and3uqv open, skip only that identified uncalibrated-GPU check, not other manifest rules. Spark first session cleaned13:13:49; parent requested re-entry until14:00, await go. Previous contrast numbers(3.98text,1.01edge) precede removal of dark washes and will be stale. Parent native acceptance rows: aero-desktop-glass, aero-hold-cue, aero-drag-look, aero-hud-glyphs; all pending final current-build evidence/public delivery. Child's separate80% tracker is not parent acceptance.

**LATEST RECOVERY (supersedes worker statements below):** Coordinator declared child `daa551bd-4c8e-4645-9cec-ef502c983ed3` lost; discard any later output. Do not trust its running flag or queued messages. Snapshot of every known on-disk desktop edit pushed as Aero `desktop-review-recovery` commit `8409a7c`, without changing its canonical dirty checkout. Fresh coder `99ede480-0ba5-4ee7-973b-ba4b601b24d5` launch verified running; owns ONLY worktree `aerobeat-theme-frutiger-aero-desktop-recovery`, branch `desktop-review-recovery`. It must reconcile glyph patch `8a31225` and finish desktop fixes; return tested pushed branch, NOT main. Parent integrates afterward. Glyph child `6f486722` finished (16/16 Node tests, source-only); mx0n reopened pending actual integration/visual checks. Spark-c window ends13:20; no pico browser runs. Parent reminder schedule-9 due13:13 checks cleanup. Old contrast PID48995 requires host-side termination via Coordinator/chip; parent could not see it in sandbox. Do not duplicate the old editor or reuse canonical dirty files for new delivery.

- **Scope:** menu themes Task Lead; continue this approved plan, not Coordinator work. Workspace `/home/derrick/.dsh/projects/aerobeat`. Release 0.1.0 is published; old freeze/worktree/stash instructions are obsolete. Theme mains may advance.
- **Current delivery:** frutiger-aero main `81c840a` (light glass, icon button, white radius-1m platform, manifest/preview, candidate goldens); frutiger-aqua main `7ba3d1a` (budget cut: 72,152 triangles / 47 draws). Public review copies `f539920`; candidate review goldens `77605fd`. Last public E2E passed, worst difference 4.66%. These results PRECEDE the desktop fixes below.
- **Active worker:** ordinary child `daa551bd-4c8e-4645-9cec-ef502c983ed3`, currently running. Owns Aero edits. Reboot checkpoint was pushed as `wip-desktop-review` (`ded0b51`, `1cb4974`, plus tools/look checkpoint). Current canonical checkout is main with the worker's dirty edits; do NOT reset, stash, switch branches, or overwrite it while it works. Several obsolete queued messages generated stale reports; only the latest desktop-review assignment applies.
- **Open desktop fixes (Derrick approved):** remove text shadows entirely; remove “Keep holding”; reduce panel shadow intensity and make it fade smoothly to zero without a clipped boundary; add mouse/touch drag-to-look on empty scenery, preserving target/bubble/spin gestures and correct picking, with reset. Keep the glass colour/transparency. Visual feedback outranks contrast targets: do not strengthen the halo just to pass 3:1. Worker must report worst text/edge ratios honestly and capture failing/worst-case crops plus home/hold/shadow before-after shots. Previous 3.35:1 edge and 5.24:1 text results include rejected strong shadows and are NOT current acceptance.
- **Worker finish contract:** run contrast, npm test, drag-look regression, capture candidate goldens; update README/manifest; commit/push coherent theme changes, reconcile WIP branch without rewriting shared history; regenerate both `design/theme-demo/frutiger-aero` and `aero-360` and push explicit paths via a temporary Git index based on origin/main. Parent publishes, inspects actual screenshots, runs public review E2E, and reports results to Coordinator. Do not automatically bless visual goldens as human-approved.
- **Performance:** Bead `aerobeat-web-assembly-3uqv` stays OPEN. Aero `81c840a` measured 24.31/24.38 ms on Spark-c GB10; Aqua on same GPU 24.49 ms versus 10.9 ms on RTX3080. Coordinator accepts **inferred-pass only** (~11 ms comparison), pending real Quest2 or 3080 measurement. Preserve measured vs inferred distinction in README/manifest; do not fabricate a measured 11 ms. Gate needs per-GPU calibration (theme kit Lead notified). Cookie is unavailable (failed drive / Derrick using it). Spark window ended early; own files removed, GPU GRD-only, completion sent. Evidence local `.pano/gate/aero-{1,2}.json`. No hardware claim held.
- **Next actions:** collect active worker's actual desktop-fix result (not stale queued reports); inspect diff/screenshots and test results; publish using `design/publish-review.sh`; run public `design/theme-demo/review-e2e.mjs` under `flock ../.browser.lock`. Shared assembly checkout has extensive foreign dirty work and diverged local main: never blanket-stage/reset/pull it. Use explicit owned paths and temporary index/commit-tree based on fetched origin/main. Existing foreign reflog lock can cause gc warnings; do not delete it.
- **HUD glyph lane (12:40 ET):** Bead `aerobeat-web-assembly-mx0n`, coder child `6f486722-948d-4d63-bf95-48c43b579887` launch verified running. Add pause, calibrate, volume, fullscreen, recenter, exitVr, next, replay to `src/parts.js` in isolated worktree/branch `hud-icon-glyphs` from committed main. Do NOT touch desktop worker's dirty canonical files. Return pushed branch and source tests; parent integrates after desktop pass and coordinates real HUD recapture with athlete-score Lead. No pico browser validation permitted.
- **Resource update (12:16 ET):** Heavy contrast/capture work must run off pico. Spark Center granted spark-c until 13:20 ET, shared with bsgen (no timing verdicts). Reuse Node/Playwright read-only, own temp site, remove own files/processes and send completion. Worker was interrupted and instructed to kill pico contrast job (host PID48995); by 12:33 it had NOT confirmed release. Coordinator notified to have chip terminate exact host process because parent sandbox cannot see host PIDs. Do not claim lock released until verified. Prioritize bsgen release sign-in browser slot.
- **Further pending:** refresh component gallery with new Aero parts/floor and new screenshots; shared menu parts proposal awaits layouts Lead's diff (menu fallbacks allowed; HUD styling remains theme-required). Kit checklist owns text-backed/overflow checks. No new broad runtime contract implementation approved here yet.
- **Contacts (exact peer addresses):** Coordinator pico `session-43415b9f-d800-4133-977e-393b093a76a8`; theme kit `session-92c70166-d9d1-4bfd-bc39-71e66ccde096`; layouts `session-81394790-6fbe-47f5-96ee-ccb07274e792`; athlete HUD `session-dda2cd23-21bd-417f-9011-c0a31f515d82`; release `session-4c3a4f76-3b21-4ed8-8d63-f2aa8b810958`; Spark Center **chip** `session-0c20067c-e726-47ae-b07c-ffe81bedf425`. Only milestone/blocker/completion reports to Coordinator, not acknowledgements or per-step status.
- **Live continuation:** hourly timer `schedule-3` armed (last delivered revision 16). No pending Spark reminder (schedule-8 deleted). No parent background jobs outstanding. Other ordinary children are ready/idle historical lanes. Keep existing task ownership; do not spawn replacement Leads.

## Outcome

AeroBeat menus support swappable themes. Every theme shares the same screens, targets, interaction rules and flow; a theme only changes how things look and move. Themes are easy to add, create and choose. Frutiger-aero is rebuilt with realistic assets from the agent asset pipeline.

## Decisions

1. **One shared theme contract** lives in `aerobeat-web-contracts`, next to the existing `aerobeat/theme_descriptor`. Menu code calls the theme only through it.
2. **One repo per theme** (for example `aerobeat-theme-helvetica-aqua`, `aerobeat-theme-frutiger-aero`), holding the theme's code and assets. Large binaries use the existing S3 mirror pattern.
3. **Shared, not themed:** hit planes, the two-wrist overlap-and-hold rule, the resting-wrist safety gate, screen flow, wrist-to-screen alignment, resize/rotation fitting.
4. **Themed slots:** backdrop; one visual per target role (hero, recommendation, secondary, primary action, song item); hover, arming progress and selected states; the one show/hide motion; wrist marker; type and palette; UI audio (later).
5. **Older Godot-era repos** (`aerobeat-environment-*`, `aerobeat-template-environment`, `aerobeat-asset-core`) are reference only. Expect a rewrite for the web era rather than reuse.
6. **Order:** extract the contract and port helvetica-aqua first (few assets, cheap proof); then rebuild frutiger-aero through the asset pipeline.
7. **Asset pipeline routing:** glass, water, sky = shaders; hard surfaces = simple meshes; distant organic and architectural scenery = splat-baked impostors; live Gaussian splat only for at most one hero object per screen, with an impostor fallback. Spark time is requested from the Spark Center Coordinator (chip session 0c20067c).
8. **Asset approval:** concept renders go to Derrick in batches (contact sheets of 6–10) for approve/reject before 3D work.

## Slices

1. **Contract + helvetica-aqua port.** Define the theme contract and the shared menu runtime; move helvetica-aqua onto it in its own repo; prove behaviour is unchanged (wrist alignment 0 px, flow script, capture).
   - **Status: DONE 2026-11-29** (Bead `aerobeat-web-assembly-nn0f`).
   - Contract: `aerobeat-web-contracts/src/menu-theme-contracts.js` (`aerobeat/menu_theme` v1), commit c46f3e5. Rationale: `docs/decisions/menu-theme-contract.md` there.
   - Shared runtime: `src/menu/` in this repo (`createMenu`, exported as `@aerobeat/web-assembly/menu`). Not wired into the live game.
   - Theme: repo `aerobeat-theme-helvetica-aqua` (README explains what a theme is and how to make one).
   - Proof: wrist alignment 0.00 px at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2. Flow script passes: hero hold with keep-holding cue and reward lap, previews, back, library, more, play (fires once), resting-wrist gate. Its screenshots match the comp's `nav-final-*.png` by eye; the only differences are the animation phase in mid-motion shots and random ripples and droplets.
   - Review copy: `design/theme-demo/helvetica-aqua/index.html`, generated by the theme repo's `tools/review-copy.mjs`.
   - Known gap: `npm run check` stops at `check:console` because the release-dependency pin for `aerobeat-web-vendor-beatsaver` (ea715b2) is behind that repo's HEAD (ed30853, 2026-11-28). This predates the slice and does not touch it.
2. **Frutiger-aero on the contract**, with its current procedural assets, proving a second theme plugs in unchanged.
   - **Status: DONE 2026-11-29** (Bead `aerobeat-web-assembly-pv8w`).
   - Theme: repo `aerobeat-theme-frutiger-aero`, same structure as helvetica-aqua. The comp's GLSL, canvas painters and content art are copied unchanged; the scenery is built in `backdrop()`, sparkles and ambient life in `update()`.
   - No contract or runtime change was needed. Everything the comp did per frame maps onto `MenuTargetState` (show, hover, progress, head, band, flash, dipT, swap, beat). Shaders that bake camera constants are built in `load()` from `ctx.cameraRotation` and `ctx.rayAt`.
   - One porting detail: the comp labels its horizon row 520, but its pitch formula has the opposite sign to the runtime's, so its camera actually puts the horizon at row 480. The theme sets `view.horizonY: 480`, which reproduces the comp's camera exactly.
   - Proof: contract check passes. Wrist alignment 0.00 px at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2. Flow script passes: keep-holding cue and reward lap, previews, back, recommendation preview (hold and click), library, more, play fires once, resting-wrist gate. Target sizes and gaps equal the comp's (hero 494×492, bubbles 201–203, Library/Back 402×200, More/Play 362×184; smallest gap 63 px). Screenshots match the comp's `nav-final-*.png` by eye; differences are the bubble bob phase, the train's position, random sparkles, and the moment mid-motion shots land.
   - Review copy: `design/theme-demo/frutiger-aero/index.html`, generated by the theme repo's `tools/review-copy.mjs`.
   - Repo checks: `npm run check` passes. `npm pack` used to include all of `design/`; it is now in `.npmignore` (Bead `aerobeat-web-assembly-vlz9`, closed). `npm run test:unit` now stops at `scripts/validate-shared-hash-provenance.js`, which flags a comment ("ffmpeg.wasm's") in the newly pinned `web-content-authoring` e4da0ac as a WASM hashing path. That is unrelated to themes and filed as Bead `aerobeat-web-assembly-z2hg`; every later `test:unit` step passes when run on its own.
3. **Frutiger-aero asset inventory and concept batches** for approval.
4. **Asset production** of approved concepts through the pipeline; swap in and screenshot-check.
   - **Status: READY TO PROMOTE 2026-11-30, waiting for Derrick to approve the recommended set** (Bead `aerobeat-web-assembly-f1y2`, in progress). Pipeline, card path and a recommended set are built and tested; only the approval and the one-command promotion remain.
   - Swap command (in `aerobeat-theme-frutiger-aero`): `npm run cards -- <one label per approved item, e.g. 3b 4a 6a>`, then `npm test` and `node tools/review-copy.mjs --cards approved`. Items left out stay procedural. Full steps: theme README, "How to swap in approved concepts".
   - Cards: `tools/make-cards.mjs` + `tools/cutout.py` cut each concept out with BiRefNet (MIT; general-purpose weights, small Swin-T backbone; ONNX on the CPU, one image per process, about 15 s and a 6 GB peak each; it waits for free memory first and resumes from a cutout cache) and write trimmed alpha WebP cards plus `assets/cards/manifest.json` (item, source variant, size, anchor). Item 6 adds a white key, because BiRefNet drops a white deck on a white background. Items 3 and 4 keep their full width as horizon strips.
   - Scenery: `src/scenery.js` `CARD_PLACE` puts each card where its procedural item was (far plates inside the panorama, monorail and cliff as camera-facing plates, leaves in the corners, balloons, grass in the meadow atlas, terrarium inside the orb, fish on the under-water quads). With no card, the procedural painting is used. Shaders for sky, lagoon and glass are unchanged.
   - Provisional placeholders: variant `a` of every item, marked `"provisional": true` in the manifest. The theme ignores a provisional set unless the page asks for it (`?cards=provisional`), so the default demo stays procedural until real picks land.
   - Review: `design/theme-demo/frutiger-aero-cards/index.html` (provisional cards; add `?cards=off` for procedural). Side by side with the procedural copy: `design/theme-demo/shot-cards-compare.png`. Both load with no page errors over the review server.
   - Proof: theme `npm test` (contract check, wrist alignment 0.00 px at 1600×1000, 1715×1032, 844×390, 390×844, DPR 1 and 2, flow script) passes procedurally and with the provisional cards (`npm run test:cards`). This repo's `npm run check` and `npm run test:unit` (51/51) pass.
   - Cutout quality with variant `a`: clean on 3 (sky cut along the ridgeline), 5 (glass panes keep the interior), 7, 9, 10, 11, 12, 18. Item 4 loses the thin background towers between the tall ones. Item 6 needs the white key and keeps a faint grey edge on the far-left deck.
   - Pipeline steps past the cards, DONE 2026-11-30 (theme commits `5072edb`, `eb6dd4d`, `3e5e9f3`, `98f87d4`):
     - Terrarium: a live Gaussian splat inside the hero orb (theme README, "Terrarium splat"). The card or painting is the fallback.
     - Waterfall: an animated shader strip down the cliff's falls (streaming streaks, foam at the foot) and a drifting mist billow. It runs on the procedural cliff and over the cliff card's painted falls (`CARD_PLACE[7].fall`).
     - Monorail: a low-poly mesh built in code (`src/monorail.js`): a white deck with a cobalt line on forked pylons, following the painted deck's curve across the lagoon, and a glossy white/aqua three-car train gliding along it, with reflections in the water. `?mesh=off` (or `<meta name="aerobeat-mesh">`) keeps the monorail card or the painting.
     - Proof: theme `npm test` and `npm run test:cards` pass (contract, wrist alignment 0.00 px, flow). Real-GPU screenshots (ANGLE/Vulkan) are in the theme's `shots/` (git-ignored): `mesh-1-home-procedural.png`, `mesh-2-home-cards.png`, `mesh-4-train-zoom.png`, `mesh-5-meshoff-card-fallback.png`, `fall-1-procedural.png`, `fall-2-card.png`, `served-*.png`. Both review copies were regenerated. The served cards copy loads with no page errors (default, `?mesh=off`, `?cards=off`), and this repo's `npm run check` passes.
   - Recommended set, built 2026-11-30 (theme `b2fd36e`, `711590d`, `f6a2f87`; review copy `6191232`): Pico's picks 3b 4b 5b 6a 7a 9b 10a 11a 12a 18b, cut with BiRefNet on cookie (pico lacks free RAM alongside Apex work) and built on pico with `make-cards --cache-only`. Per-variant placement lives in `VARIANT_PLACE`. Tests pass (`npm run test:cards:recommended`: 0.00 px alignment, flow). Review: `design/theme-demo/frutiger-aero-recommended/index.html`. Pending Derrick's approval; not yet the approved set.
   - Next, after Derrick approves or swaps picks: `node tools/make-cards.mjs --cache-only <picks>` (a new pick is cut on cookie first, per the theme README), `npm test`, `node tools/review-copy.mjs --cards approved`, commit both repos, close Beads `f1y2` and `fk4r`.
   - Open design call for Derrick: the hero's white content disc covers most of the terrarium splat (shrink the disc, enlarge the splat, or leave it).
5. **Theme selection** in the game (choose a theme), plus documentation of how to create a theme.
   - **Status: DONE 2026-11-30** (Bead `aerobeat-web-assembly-vvh2`). Scope as delivered: selection API and a review page; the live game's UI does not use the menu runtime yet, so wiring a picker into `aero-game` remains a separate decision.
   - API: `src/menu/themes.js`. `createThemeRegistry({ defaultId })` registers themes (rejecting any that fail `menuThemeProblems`), lists them, chooses one and remembers it in `localStorage` (`aerobeat.menuTheme`); a stored id that is unknown or no longer passes the contract falls back to the default. `createThemeSwitcher` switches the running menu: it destroys the old menu and its canvas, then starts the new theme on a fresh canvas, one switch at a time.
   - Runtime: `menu.destroy()` removes every window, viewport and canvas listener, destroys the PlayCanvas app and releases the WebGL context. `menu.addTarget(name, entity, { onSelect })` registers a host-owned hand target under the same rules as menu targets (two-wrist hold or click, input lockout, resting-wrist gate). Both themes' `load()` now resets module state and loads fonts once per page, so a theme can run again in the same page.
   - Docs: the one guide, "How to create an AeroBeat menu theme", is in `src/menu/README.md`; both theme READMEs link to it (helvetica-aqua's old step list was folded into it).
   - Review page: `design/theme-demo/index.html` runs both themes on the shared runtime with a theme picker drawn in the scene (top centre) and registered as a hand target.
   - Proof: unit tests `test/menu-themes.test.js` (7 tests, in `test:unit`). `npm run check` and `npm run test:unit` pass. `node design/theme-demo/probe.mjs` against the served page passes: click, touch tap and two-wrist hold each switch theme; the picker that appears under resting wrists does not fire until left; 13 targets (12 + picker) register for each theme; one canvas and unchanged window/viewport listener counts after 5 switches; choice survives reload; unknown stored id falls back; no page errors; wrist alignment 0.00 px after switching at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2. Both theme repos' `test:align` (0.00 px) and `test:flow` still pass.

Each slice ends with docs updated, work committed and pushed, and a link for Derrick.

## Slice 6: 360° environments and real input (approved by Derrick 2026-11-30)

Why: flat "wallpaper" themes cut off outside 16:10 and make no sense in VR. Every theme becomes a 360° place around a fixed athlete facing north.

Decisions:
- Layers by distance: sky and far world as a 360° skybox (panorama or cubemap); back and mid scenery as cards on rings at compass bearings, or baked into the skybox; near scenery (ground, water edge, grass, hero) as real geometry and shaders; motion (water, fish, balloons, bubbles) animated on top.
- Any aspect ratio shows more or less of the same world; nothing is cropped. The menu stays in a band in front of the athlete.
- The athlete stays fixed for now. Later polish: visiting parts of a theme per menu or during gameplay, with a smooth slide on flat screens and a fade in VR.
- Menu logic and input (mouse, touch, webcam wrists, VR controllers/hands) live in real AeroBeat repos, never in theme code or one-off copies. Themes only supply visuals.
- Reviews are served over HTTPS at a tailnet address Derrick can open on his Quest browser and enter VR.

Order:
1. Contract v2 "environment" slot + runtime support for any aspect ratio and WebXR (enter VR, head tracking, controller/hand ray pointers as a fourth input on the same target rules). Port helvetica-aqua as the first 360° theme. Serve for Quest review.
   - **Status: DONE 2026-11-30, ready for Derrick's Quest review** (Bead `aerobeat-web-assembly-nuz6`). Quest URL: https://pico.tail613fcb.ts.net:8460/theme-demo/aqua-360/index.html
   - Contract v2 (`aerobeat-web-contracts` `f23dd29`): `environment` replaces `backdrop`: `sky` (equirect, cubemap or shader) in every direction, optional `build` (near geometry), optional `update` (motion). The athlete faces north (-Z, `menuWorldAxes`). The context adds `headPosition` and `xr`. Version 1 themes fail with a message naming the removed `backdrop`. The validator and its tests are updated.
   - Runtime (`src/menu`): the camera sits on an "athlete" rig at the design eye. The sky is drawn first on its own layer, around the viewer. Any window shape keeps the design frame fully visible, and the extra width or height shows more of the same world (no camera-pinned quad, no edge). WebXR lives in `xr.js`: `mountVrButton` (DOM Enter/Exit VR), a local reference space, and head tracking. The viewer is scaled so the hero stands 1.75 m away (`xrMenuDistance`), with every target at its screen angle, so sizes and gaps keep the screen rules. Controller and hand rays come from WebXR target-ray poses. The active ray maps onto the design frame and drives `hands.setRay`: it hovers like a wrist, holding the trigger or pinch arms the target, and it selects after 520 ms, once per press. The theme's wrist marker becomes the ray cursor. Touch taps select and never hover.
   - Helvetica-aqua (`3083bc5`, `7e608c8`) is 360°. The sky photo is mapped once around the circle, with one sun behind-left. The sea is ray-cast in every direction, an 80 m near-water disc adds depth, and every shader uses the per-eye `view_position`. Frutiger-aero (`6125db0`) runs on a documented compatibility shim: its flat comp shader fills the sky sphere, and its plates are built as near geometry. It looks unchanged at 16:10, but the plate edges show beyond 16:10 and the view behind is a mirrored copy. Slice 6.3 rebuilds it.
   - Proof: contract tests pass. Both themes pass `npm test`: alignment 0.00 px at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2, plus the flow script. Helvetica-aqua's new `test:xr` emulates a Quest 3 with IWER and passes against the served HTTPS page: Enter VR, look behind, up and down, controller hover then hold opens rec-1, a 1.6 s trigger on Play fires once, a hand pinch on Back, exit VR. `design/theme-demo/aqua-360-probe.mjs` on the HTTPS URL passes for 32:9, 16:10, 16:9, 844×390 and 390×844: secure context, `navigator.xr` present, every target inside the window at the scaled size and gap rules, and no errors. Screenshots are in `design/theme-demo/aqua-360-shots/`. The picker-page probe passes. This repo's `npm run check` passes after updating only the `web-contracts` pin in `scripts/release-fingerprint.js` to `f23dd29`.
   - Known gaps: not yet tried on a real Quest. In VR, Library and More (low domes) sit about 0.6 m away, at hand height. VR hit areas are measured from the design eye, so a big head move sideways shifts the aim slightly. No VR audio or haptics. Real webcam wrists are slice 6.2.
2. Real webcam wrists in the review page through the existing AeroBeat CV service (not synthetic wrists).
   - **Status: DONE 2026-11-30, ready for Derrick's review** (Bead `aerobeat-web-assembly-l17o`). URL: https://pico.tail613fcb.ts.net:8460/theme-demo/aqua-360/index.html, then "Use camera".
   - `src/menu/webcam.js` (export `./menu/webcam`) wires the game's camera constraints, `createLockedVideoFrameSource` and `createLockedProductionCvService` with the MediaPipe worker adapter and locked thresholds. It maps each pose's wrists (confidence ≥ 0.5) onto the canvas, mirrored and cover-fitted, with `markerCoverPosition`, and feeds `hands.setWrists`. `hands.js` gained `setWrists([left, right])`: two independent 56 px discs on the same hover, two-wrist hold and release rules. Wrists vanish after 500 ms without a pose. `mountCameraButton` adds the "Use camera" button and a mirrored corner preview.
   - Review copy: `aerobeat-theme-helvetica-aqua` `tools/review-copy.mjs --camera` copies the CV sources (`production-cv-*.js`, `phone-cv-marker-window.js`, `web-vendor-mediapipe/src`, `web-video/src`) under the copy. `design/theme-demo/mediapipe-assets.mjs` places Tasks Vision 1.0.1 and the Pose Landmarker Lite model (SHA-256 checked) in `lib/mediapipe/`, git-ignored.
   - Licences: `@mediapipe/tasks-vision` 1.0.1 is Apache-2.0 (npm). The Pose Landmarker Lite model card (BlazePose GHUM 3D) says Apache-2.0, and Google confirmed it for the `.task` bundles (google-ai-edge/mediapipe issue 6306). The copy carries the Apache LICENSE and a NOTICE. The model card rules out surveillance and identity recognition.
   - Proof: `design/theme-demo/aqua-360-camera-probe.mjs` on the HTTPS URL with a Chromium fake camera (a recorded athlete from `aerobeat-input-camera-tracking` fixtures, shifted down-left so his raised hands meet on a bubble). Results: CV running 4 s after the click (cpu-wasm worker, mirrored), 65 poses in 30 s, both wrists in 155/175 samples, 608 px of wrist travel, markers 0.00 px from the hands.js discs, and a two-wrist hold opened the Linkin Park preview at 2.6 s. Screenshots: `design/theme-demo/aqua-360-shots/camera-*.png`. `npm run check`, `npm run test:unit` (51 pass), helvetica-aqua `npm test` incl. `test:xr`, and the aspect-ratio probe all pass.
   - Gaps: not tried with a real webcam yet. Wrists map the whole camera picture, not a calibrated T-pose reach box, so far targets need big reaches. Pose rate is about 2 per second in headless SwiftShader; a real browser should be near the 15 fps cap. No camera picker or permission-error screens (attract-flow has those).
3. Frutiger-aero 360° pilot: a generated 360° panorama (on a Spark) plus near geometry; Derrick's concept picks become art direction rather than flat strips.
   - **Status: DONE 2026-11-30, ready for Derrick's review** (Bead `aerobeat-web-assembly-iyzb`). Quest URL: https://pico.tail613fcb.ts.net:8460/theme-demo/aero-360/index.html
   - Panorama: six candidates in `design/theme-concepts/frutiger-aero-360/` (`b8c209c`). Candidate A is wired in as the sky, **recommended, pending Derrick's pick among A–F**. It is one path (`PANORAMA` in the theme's `src/index.js`, file `assets/sky/frutiger-aero-360-A.jpg`).
   - Frutiger-aero (`51a1a46`, `9937cfb`, `f0f6db3`, `dd9c579`) is now a real 360° place, and the compatibility shim is gone. The panorama is the sky and the far world: clouds, sun, tower, domes, mountains, the cliff to the west and the monorail bridge to the east. The meadow and lagoon are ray-cast on the sky sphere below the horizon and on a real 80 m ground disc. Each ground point takes its colour from the panorama texel the design eye sees, so the near ground meets the horizon without a seam and stays put in VR. The animated lagoon (ripples, panorama reflections, caustics, glints, a foam edge) appears only where the panorama shows water. A water mask is made from the panorama's colours when the theme loads, and reflections, fish, shadows and wrist ripples use it too. Real 3D: daisy, buttercup and grass-tuft billboards all round, plus bigger grass clumps near the athlete, kept off the water and clear of the targets. Also fish in the near lagoon, the existing waterfall shader lined up over the panorama's falls (west, bearing about -110°), three drifting balloons and rising soap bubbles. Shaders use the per-eye `view_position`. Deleted: the flat far-shore painting, the monorail mesh, the cliff, cloud, leaf and blade plates, and the mist plate. The hero terrarium splat and all target visuals are unchanged; the splat was checked on the real GPU against the pre-change build.
   - Proof: theme `npm test` passes: contract check; alignment 0.00 px at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2; flow script; and the new `test:xr`. `test:xr` covers IWER Quest 3, Enter VR, looks N/E/S/W/up/down, controller hover, arm and select, Play firing once on a 1.6 s hold, hand pinch on Back, and exit. It also passes against the HTTPS URL. `design/theme-demo/aero-360-probe.mjs` on the HTTPS URL passes at 32:9, 16:10, 16:9, 844×390 and 390×844. Real-GPU screenshots (ANGLE/Vulkan, Radeon 780M) were looked at: the five window shapes and VR N/E/S/W/up/down, in `design/theme-demo/aero-360-shots/aero-360-gpu-*.jpg` (theme tool `tools/env-shots.mjs`). The theme picker probe passes, and this repo's `npm run check` passes. Review copies were regenerated: frutiger-aero, -cards, -recommended and aero-360 (`--camera`, the Use camera button as in aqua-360).
   - Gaps: not yet tried on a real Quest. The panorama's ground is soft close up; the grass detail and clumps hide most of it, but straight down is a plain green blur. The near-north water edge comes from the generated image, so it is a little irregular. The far tower has a faint haze at the FLUX view joins (see the candidates README). Scenery cards 3, 4, 5, 6, 7 and 10 are no longer used; the panorama replaces them, and their files stay in the card sets. Balloon and sun positions were measured on A, so a different pick needs `SUN` and the waterfall bearing re-measured.
4. Docs: update the create-a-theme guide for environments.
5. Quest 3 findings (Derrick, 2026-11-30): true scale and standing height.
   - **Status: DONE 2026-11-30, published, ready for Derrick's Quest re-test**: https://www.aerobeat-workouts.com/review/ (the picker page https://www.aerobeat-workouts.com/review/theme-demo/index.html now has Enter VR and Use camera).
   - Findings: (a) he felt like a giant over a diorama: the runtime scaled the viewer about 8× so the hero (a 5 m ring 15 m away) felt 1.75 m away, which also scaled his eye spacing; (b) his head started just above the water: the scaled rig left about 0.19 m of real height above it; (c) the sea/ground followed his head below y = 0: the ray-cast surface misbehaves when the eye is under the plane; (d) the theme picker page had no Enter VR or Use camera.
   - Model: 1 world unit = 1 m everywhere and the viewer is never scaled. Ground/water is the plane y = 0. The design eye is a standing athlete at 1.6 m (both themes). VR uses the `local-floor` reference space (real head height above y = 0), falling back to `local` with the head placed at the design eye. Menu targets are real-size objects 1.5–1.75 m away (hero 1.75 m, about 0.64 m across): each keeps its design-frame pixels but is scaled toward the eye to a comfortable depth (`ctx.menuPlace`), and its own water/ground contact (sink line, reflection, splash, shadow) moves with it as its local floor height, so the flat view projects as before. Sea and ground are ray-cast from the actual per-eye camera to the fixed plane y = 0, with an underwater tint when the eye is below it.
   - Built: runtime `497bd66` (no viewer scaling; `xrMenuDistance` and `xrScale` removed; `local-floor`, falling back to `local`, reported as `menu.xr.space`; `ctx.menuPlace`; README "True scale"), contracts `6c97bf5` (`menuPlace` and `eyeHeight` documented; the `release-fingerprint.js` pin was updated only because check needs it). Helvetica-aqua `6c0ba09` and `f8f253d`: eye 1.6 m (it was 1.5). Each target has its own waterline (`uFloor`), and splash gravity is scaled with the target. Reflections and own-water ripples are hidden in VR. The sea gets an underwater view when the eye is below y = 0, and `?xrscale` is gone. Frutiger-aero `fbe81c5` and `1cfaf92` are small, on top of the other worker's floor/cliff commits: `menuPlace`, the reflection and shadow at the target's own height (hidden in VR, `wetSeen` for the mask), and an underwater tint in the floor shader. Picker page and review copies: `5e59039`. The theme repos' `review-copy.mjs` now accepts the renamed vendor-mediapipe `LICENSE` (`3e4a9f0`, `e07c6c2`).
   - Placement numbers (16:10 design frame): helvetica-aqua's hero ring is 1.80 m from the eye and 0.64 m across. Its bubbles are 1.76–1.94 m away and 0.25 m across, and its domes 1.65–1.69 m away and 0.40–0.44 m across. Frutiger-aero's orb is 1.78 m away and 0.62 m across. Its bubbles are 1.82–2.01 m away, and its pods 1.63–1.67 m away. Every target keeps its design pixels, so angular sizes and gaps are unchanged (test:flow min gap 69 px). The flat view is unchanged except helvetica-aqua's horizon, which now comes from a 1.6 m eye instead of 1.5 m (horizonY is the same, so it is the same picture).
   - Proof: both themes pass `npm test`: check; alignment 0.00 px at 1600×1000, 1715×1032, 844×390 and 390×844, DPR 1 and 2; flow; and `test:xr`. `test:xr` now asserts no viewer scale, `local-floor`, the eye at 1.600 m, the hero 1.5–2 m away and 0.55–0.85 m across, and every target 1.4–2.1 m away. It also checks the plane looking down: it stays at y = 0 with the head at 1.6 m and at 0.2 m, and with the head at -0.3 m the view is an underwater tint. The aqua `test:xr` also passes on the picker page over HTTPS. `node design/theme-demo/probe.mjs` passes on the HTTPS picker page: 35 checks, wrist alignment 0.00 px. `npm run check` and `npm run test:unit` (51 pass) pass. Real-GPU screenshots (ANGLE/Vulkan, Radeon 780M) of 16:10, 32:9, portrait phone and VR N/W/down for both themes, plus the picker page with its buttons, were looked at: `design/theme-demo/truescale-shots/`.
   - Gaps: not yet re-tried on a real Quest. In VR, a target's own reflection and splash ripples are hidden: at true scale its waterline floats in front of the real sea, so they would look wrong (helvetica-aqua droplets still fall to that line). A theme switch on the picker page ends a running VR session or camera, so enter again. IWER always grants `local-floor`, so the `local` fallback is untested.

6. Quest findings, round 2 (Derrick, 2026-11-30): aqua targets float above the water in VR.
   - **Status: DONE 2026-11-30, published** (Bead `aerobeat-web-assembly-1tjn`). https://www.aerobeat-workouts.com/review/theme-demo/aqua-360/index.html
   - Fix (helvetica-aqua `85a5e30`): in VR each target is scaled about the design eye by `1 / scale` (`applyMode` in `src/index.js`). Its water line lands on the real sea (y = 0) and it keeps its flat-view angular size and hit area. The hero ring is now 15.6 m away and 5.6 m across; bubbles 14.8–16.3 m, domes 5.3–5.4 m. Reflections, ripples and splashes are back on the real sea in VR. Flat views do not change (alignment 0.00 px; flow passes). The runtime is unchanged; `src/menu/README.md` documents the option.
   - Proof: theme `npm test` passes (check, alignment 0.00 px at 4 sizes x DPR 1/2, flow, `test:xr`, which now asserts every water line at y = 0 and angular size within 1%). Real-GPU screenshots (Radeon 780M, RADV) looked at: `design/theme-demo/aqua-vr-water-shots/`. End-to-end test of the real journeys on the public site: `node design/theme-demo/review-e2e.mjs` (index links, aqua flat hold/preview/back, aqua VR placement + controller select + Play once + exit, aero VR look N/E/S/W + select, picker theme switch both ways, Use camera with a fake webcam). It passes, with golden diffs 0.9–4.6% against candidate goldens in `design/theme-demo/goldens/` (manifest; software renders; awaiting Derrick's acceptance).
   - Repo checks: `npm run test:unit` passes its tests (63) but its last script, `validate-environment-assembly.js`, fails "npm package escaped exact runtime/tooling roots" because of the VR gameplay Lead's uncommitted `scripts/` and `src/index.js` edits in this shared tree; on its own the script passes. `npm run check` stops at "Release dependency provenance drifted for @aerobeat/web-renderer" (the gameplay Lead's renderer moved past the pin). Neither involves theme files.

7. Derrick's picks (2026-11-30 17:03): aqua surroundings B (Trapper Keeper), frutiger-aero frosted panels (all six defaults, contrast fix, Enter VR on the concept), bubble pop in both themes, in-VR Exit VR.
   - Beads `j8ug`, `hdov`, `a2xc` closed. Panorama A–F still open.
   - Shared runtime (done, pushed): in-VR "Exit VR" pill under the menu, shown only in VR, hold to leave (`c2e9610`); `ctx.addPoppable(entity, { radius, onPop })`, popped by click/tap, webcam wrist or VR trigger/pinch, never through a menu target (`c2e9610`, `aa63205`, `00c0137`); `art.info` gets optional owner/songCount/songs and `art.recommendation` songCount (contracts `8afe79b`); `ctx.headPosition` now follows the head (`92d55c8`, it was stuck at the design eye). `onPlay` + `xr.end({ restoreFlat: false })` for the VR gameplay handoff (`15aa712`). Tests: `test/menu-xr.test.js`; aqua `test:xr` covers Exit VR and onPlay; `review-e2e.mjs` leaves VR through the pill on aero.
   - **DONE 2026-11-30, published** https://www.aerobeat-workouts.com/review/ (aqua-360, aero-360, picker).
   - Helvetica-aqua (`9753cd2`, `6a9b4dd`, `3698a53`): 28 Trapper Keeper glass shapes 8–28 m out (none in the menu band), 12 poppable bubbles rising from the sea. Real GPU in emulated VR: 1.6 ms update+render, 60 fps held. Shots: `design/theme-demo/aqua-surroundings-shots/`.
   - Frutiger-aero 0.2.0 (`b5d8e75`, `4a6a4dc`, `4347691`, `1c7a972`): every target is a frosted-glass panel (hero with owner and Up next, rec and song cards, bars, cobalt gel Play); the orb and splat are retired; the 3D cliff/waterfall/meadow stay. Text contrast (`tools/contrast.mjs`, 10 states, glyph vs real background, p10): 37/37 lines pass WCAG AA on the real GPU, worst Play 3.58:1 (large text, needs 3:1). 34 poppable bubbles. Concept page has Enter VR. Shots: `design/theme-demo/aero-panels-shots/`.
   - Runtime: VR presses pop the nearest bubble unless a hovered target is nearer (`fe4d294`); Exit VR pill text upright; stray select after a handoff fixed at PlayCanvas's lookup (`856dc52`).
   - Proof: both themes' `npm test` pass (align 0.00 px; flow incl. real click pop and panel-over-bubble; xr incl. Exit VR, VR trigger pop, onPlay/handoff, stray select). Public E2E `node design/theme-demo/review-e2e.mjs`: 65 OK, PASSED; goldens (reduced motion, candidates) 0.00–0.25%. `npm run check` passes; `test:unit` 71/71, then env-assembly fails only on the shared tree's dirty package-lock.json (passes alone).

## Frutiger-aero element review (Derrick approves one by one)

Derrick approves every visible element of the frutiger-aero menu theme, one at a time, in the order below (Bead `aerobeat-web-assembly-ot2b`). The list follows what the code in `aerobeat-theme-frutiger-aero` actually draws today. Every element starts **pending**; it becomes **approved**, **tweak** (with a note) or **replace** (with the chosen option) as Derrick answers.

How to look: the live 360° copy is https://www.aerobeat-workouts.com/review/theme-demo/aero-360/index.html (works on the Quest). Each element below names one existing screenshot. Screenshots from the theme repo's git-ignored `shots/` folder are copied as JPEGs into `design/theme-review/frutiger-aero/`. The default page uses no scenery cards, so balloons, grass and fish are the procedural paintings; cards 9, 11 and 18 are options, not the current look.

Menu targets (elements 10–14) may move to a frosted-glass panel system instead of bubbles and pods. That concept is pending (Bead `aerobeat-web-assembly-hdov`, reference study in `design/theme-concepts/frutiger-aero-panels/`), so "switch to frosted panels" is a standing option for each of them.

| # | Element | Status |
|---|---|---|
| 1 | Background panorama (sky and far world) | pending (A recommended) |
| 2 | Cliff and waterfall (west) | pending |
| 3 | Near meadow (ground) | pending |
| 4 | Lagoon water | pending |
| 5 | Near decor: daisies, buttercups, grass tufts and clumps | pending |
| 6 | Fish | pending |
| 7 | Hot-air balloons | pending |
| 8 | Ambient soap bubbles | pending |
| 9 | Target reflections, contact shadows and wrist ripples | pending |
| 10 | Hero terrarium orb and its splat | pending |
| 11 | Recommendation and song bubbles | pending |
| 12 | Glass pods (Library, More, Back) | pending |
| 13 | Play gel pod | pending |
| 14 | Content art and typography | pending |
| 15 | Wrist marker (mouse, touch, webcam) | pending |
| 16 | VR ray cursor | pending |
| 17 | Show/hide motion (lift-off and landing) | pending |
| 18 | Hold-progress band and "Keep holding" cue | pending |
| 19 | Sparkles | pending |

### 1. Background panorama

- **Now:** one generated 360° photo (candidate A) is the sky and everything far away: sun, clouds, glass tower, ribbed domes, mountains, the monorail bridge to the east. It is one path, `PANORAMA` in the theme's `src/index.js`.
- **Options** (full verdicts in `design/theme-concepts/frutiger-aero-360/README.md`; drag-to-look viewer at https://pico.tail613fcb.ts.net:8460/theme-concepts/frutiger-aero-360/index.html):
  - **A (recommended, wired in):** best overall; bright sun, big clouds, clean zenith. Weak: one tower rather than a skyline, faint haze at the north-east and north-west joins, soft near ground.
  - **B:** strongest clouds and cliff; adds a Ferris wheel (not in the brief) and a pale grass patch.
  - **C:** A's horizon with a calmer sky and the cleanest seam; invented ponds with grey rims, lumpy meadow.
  - **D:** pleasant sky and city; a beige footpath and dark cliff shadow make it read as a park.
  - **E:** cleanest ground; city and monorail are small and far, so north looks empty.
  - **F:** weakest; blue streaks and yellow patches in the grass. Comparison only.
  - **Regenerate** with a new brief (for example a fuller skyline); about 15 GPU minutes on a Spark.
  - Note: any pick other than A needs the sun, cliff and pool positions (`SUN`, `CLIFF`, `POOL`) re-measured, because the 3D cliff is cut from A's pixels.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-concepts/frutiger-aero-360/contact-sheet.jpg`

### 2. Cliff and waterfall (west)

- **Now:** the panorama's painted cliff is cut out and stands as real 3D rock about 40 m away at bearing −110°, textured with the panorama's own cliff. An animated waterfall shader runs down its face, with mist puffs and a pool at the foot.
- **Options:** keep; tweak (waterfall width or brightness, more or less mist); replace the rock texture with concept card 7a/7b/7c; or drop the 3D rock and leave the cliff flat in the panorama (simpler, but no depth in VR).
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/truescale-shots/aero-gpu-xr-W.jpg`

### 3. Near meadow (ground)

- **Now:** the grass out to about 45 m is drawn by a shader on the ground plane (patches, blade streaks, sun glints) and fades into the panorama's own ground by 110 m. Straight down it is an even green with a soft streak texture.
- **Options:** keep; tweak (more contrast, colour variation or mowing stripes); add a ground texture from a photo or a generated tile; or add a small platform or path under the athlete.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-demo/truescale-shots/aero-gpu-xr-down.jpg`

### 4. Lagoon water

- **Now:** wherever the panorama shows water, a shader draws an animated turquoise lagoon (ripples, reflections of the panorama, caustics, glints, a foam line). Which ground is water comes from a colour mask of the panorama, so the shoreline follows the picture and is a little irregular.
- **Options:** keep; tweak (calmer or livelier ripples, colour, foam line); smooth or hand-draw the shoreline mask; or straighten the near shore into a clean curve.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/env-xr-E.jpg`

### 5. Near decor: daisies, buttercups, grass tufts and clumps

- **Now:** about 360 small flat pictures (daisy, buttercup, grass tuft) stand on the meadow all round, facing the athlete, with bigger grass clumps close by. They are canvas paintings in `src/scenery.js` and read as clip-art next to the photo panorama.
- **Options:** keep; use concept card 11a, 11b or 11c for the tufts (contact sheet `design/theme-concepts/frutiger-aero/contact-sheet-batch2.png`); real 3D grass (many thin blades that sway); fewer, larger clumps; or remove them.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/env-xr-S.jpg`

### 6. Fish

- **Now:** five small procedural fish swim slow loops in the near lagoon, north-west and north-east, just under the surface.
- **Options:** keep; use concept card 18a, 18b or 18c (batch 2 contact sheet); make them larger or more visible; or remove them.
- **Screenshot:** TODO (needs capture: real-GPU close view of the north-west lagoon with the fish visible, about 7 m from the athlete)

### 7. Hot-air balloons

- **Now:** three procedural striped balloons (blue, white, green, yellow) drift slowly in the north-east, east and west-north-west sky. The panorama also has its own painted red-and-yellow balloon in the south-west.
- **Options:** keep; use concept card 9a, 9b or 9c (batch 2 contact sheet); fewer or more; or remove (the painted panorama balloon stays).
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/env-xr-E.jpg`

### 8. Ambient soap bubbles

- **Now:** 14 small iridescent bubbles rise and fade all round the athlete, 3–15 m away. They are thin rainbow rings with a highlight.
- **Options:** keep; tweak (more, bigger, fuller film colour); remove; or later make them poppable (see the polish line below).
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/env-xr-E.jpg`

### 9. Target reflections, contact shadows and wrist ripples

- **Now:** on flat screens each bubble and the orb mirror into the water, and the pods and orb cast a soft shadow on the grass. A wrist over the lagoon leaves small rings. In VR the reflections and shadows are hidden, because at true scale they would float in front of the real water.
- **Options:** keep; tweak strength; or remove them everywhere for one consistent look on screens and in VR.
- **Screenshot:** TODO (needs capture: flat 16:10 real-GPU view with a target over the lagoon showing its reflection, and a wrist over water showing ripples)

### 10. Hero terrarium orb and its splat

- **Now:** the hero is a large glass sphere with a live 3D moss-and-fern terrarium inside (a Gaussian splat), and a white content disc in front. The disc covers most of the splat (open call from slice 4). Without a GPU, a painted interior shows instead.
- **Options:** keep; shrink the disc; enlarge or lower the splat so more shows; use the painted interior or concept card 12a/12b/12c instead of the splat; or switch to a frosted panel.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/splat-1-home.jpg`

### 11. Recommendation and song bubbles

- **Now:** recommendations (three across the top on Home) and songs (four round the hero on a preview) are iridescent soap bubbles, each with a white disc holding the cover and title. They bob gently.
- **Options:** keep; tweak (thinner rainbow rim, clearer glass, smaller disc); or switch to frosted panels.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/splat-3-preview.jpg`

### 12. Glass pods (Library, More, Back)

- **Now:** wide, low, clear green-tinted glass ovals resting on the grass, with a white pill label inside.
- **Options:** keep; tweak (tint, thickness, label size); a different shape (flatter dome, rounded slab); or switch to frosted panels.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/nav-final-9-library.jpg`

### 13. Play gel pod

- **Now:** the one cobalt-blue glossy gel pod, with white "▶ Play" type and the playlist name. It is the only solid-coloured target.
- **Options:** keep; tweak (colour, gloss, size); make it match the other pods with only a coloured label; or switch to a frosted panel with a coloured accent.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/nav-final-11-play.jpg`

### 14. Content art and typography

- **Now:** every cover and title sits on a white mat in deep navy ink, set in Selawik (an open Segoe UI look-alike). Covers are round on the orb and bubbles; cues such as "Keep holding" sit on a sun-gold pill.
- **Options:** keep; another typeface (for example Segoe-like Open Sans or Frutiger-like Hind); lighter or bolder weights; square covers; or no white mat (type straight on the glass).
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/nav-final-4-hero-preview.jpg`

### 15. Wrist marker (mouse, touch, webcam)

- **Now:** each wrist is a round dew drop with a navy rim and a centre dot; the rim is the real hit area. The rim turns sun gold while a hold runs.
- **Options:** keep; tweak (smaller, softer rim, no dot); a different symbol (glowing orb, small hand icon); or a ring only.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/shot-selected.jpg`

### 16. VR ray cursor

- **Now:** in VR the controller or hand draws a thin white ray, and the same dew drop marks where it meets the menu.
- **Options:** keep; tweak (ray colour or fade, larger cursor); show the ray only while it points at a target; or a glowing tip instead of the drop.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/xr-6-hand-hover-back.jpg`

### 17. Show/hide motion (lift-off and landing)

- **Now:** the one motion: leaving targets float up into the sky, shrinking and fading; arriving targets drift down, land with a small bounce and a burst of sparkles. The selected bubble glides to the centre.
- **Options:** keep; tweak (faster, slower, less bounce); or a different motion (a bubble pop and re-form, a fade).
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/splat-2-liftoff.jpg` (one frame; the live page shows the motion better)

### 18. Hold-progress band and "Keep holding" cue

- **Now:** while both wrists hold a target, a band of sunlight travels round the glass as progress, and the target rises slightly. On the hero a gold "Keep holding" pill appears on the disc.
- **Options:** keep; tweak (thinner band, softer gold); a filling ring instead of a moving band; or no text cue.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/nav-final-2-hero-arming.jpg`

### 19. Sparkles

- **Now:** small four-point stars rise off a target's rim on hover and while arming (gold while arming), and burst out when a target lands or is selected.
- **Options:** keep; fewer or smaller; white only; or remove.
- **Screenshot:** `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly/design/theme-review/frutiger-aero/shot-selected.jpg`

### Later polish (not part of this review)

- Pop the ambient bubbles: let a wrist, cursor or VR ray pop the small background bubbles (with a tiny pop and sparkles), in both frutiger-aero and helvetica-aqua.
