# Restore Winter Home covers

**Current decision, Dec 20, 1:21 PM ET:** No further client change indicated by the authorized scroll check. Coordinator bb75 owns Quest 3 disposition. Do not edit loader or shader. Production conversion remains held separately.

Derrick authorized full roulette scrolling through bb75. Latest Game had advanced to Dy59two0 (743bd8ed+, UI 194abaa). Spark-C CPU IWER completed ten Next inputs with pauses and ten consecutive inputs in Guest Aqua and browser-only simulated Pro Winter. Both returned to Hero Showdown. Writes and ZIPs were blocked. Every sampled cover matched a successful response and a drawn texture: 939/939 Aqua, 887/887 Winter. All ten settled selections shared 512 with the hero. Neighbors used 256. The selected pair retained 256 in 67/145 rapid Aqua and 59/137 rapid Winter frames before upgrading. Measured waits of 392–635 ms include instrumented software rendering, not headset timings.

Fresh QA be8561e4-ce5c-496f-a345-d9f9b89e47ed (verified running, completed) reviewed both settled sheets, all rapid strips, representative original frames and logs for gaps, blur and wrong textures. No blank or persistent blur. Silver Screen lettering softened briefly at 256 and sharpened at 512 (Aqua frames 88→89; Winter 81→82). Desert Planet Epic has faint text on black. Evidence under /media/derrick/gambit-sdxc/aerobeat-s4p8b/latest-scroll/{aqua,winter}/: covers.csv per surface with draw counts by shared handle, hero.csv per rapid frame, settled.png, strip sheets, original stereo stills, rapid left-eye crops and aero.json. Not physical Quest 3 evidence.

Demo B2Pk0PZR (b1d29f94) Guest initial desktop Home visible, no interaction. Hero and focused artwork plus four illustrated Demo neighbors. Four daily 256 PNG responses succeeded; no KTX2 binding observed. Display only. See latest-scroll/demo.png and demo.json. Both remote scratch directories removed. Results sent to bb75 and Demo result to 81cf.

Dec 20, 11:26 AM ET · aerobeat-web-assembly-s4p8b.1 · extension of 2026-12-18-ktx2-covers (9c93t) · Goal cap: Maximum safe integer

Derrick reports blank roulette cards and blurry focus on Quest 3. bb75 assigned client investigation and repair to pico/session-992441ca-a9bb-4f92-a9b7-2649d179e59b. e5a4 owns server s4p8b; 467 owns Latest publication. Production #1923 remains held.

11:34 AM ET checkpoint: served Latest BDIvg9HV reports c3c18990+ and UI e3f410e, not the reported UI 74202977. Guest Aqua and mocked Pro Winter each completed ten positions. 20/20 and 31/31 cover responses were 200. Each of 120 visible item samples had a GL handle sampled by uCover in two draw calls. Heroes were 512; focused thumbnails and neighbors were 256. Winter scroll1 shows actual dark text art on Desert Planet Epic. No settled missing binding reproduced. Not physical Quest proof. Evidence in /media/derrick/gambit-sdxc/aerobeat-s4p8b/{guest,pro}/aero.json and stereo PNGs; trace.mjs adapts 6d’s panel.mjs. Scratch removed. Next: inspect focus update and fast-scroll behavior, test 512 reuse. Publisher changed to pico/session-81cfd4e4-cb92-4d8b-81e1-1457b99971a5.

1. In progress: reproduce on Game c3c18990 UI 74202977. Both clean worktrees recovered after restart; no earlier remote test running. On Spark-C CPU under browser lock, scroll in Winter IWER as Guest and browser-only simulated Pro. Block writes and strip credentials. Trace names, requested URLs, dimensions, load, binding and actual draws including v2-hero. Tracker keys winter-guest and winter-pro in owner session. Server success alone does not establish a draw.
### Diagnosis and debugging record

Problem: focused thumbnail sharpness versus missing textures.
Observed symptom: pressing Next after Home setup, including Winter via Settings, reproduces a 256 focused card in 20/20 selections; expected 512 where available. No settled blank draw observed.
Root cause: Home promote changes selected and redraws both cards. drawPlaylistTile and cardValues select heroArtwork only for the large tile. A later 512 refresh therefore never upgrades the thumbnail.
Evidence: the served per-frame trace shows separate 256 and 512 URLs and handles for the same selected playlist.
Failed approaches: prior hero-only sizing applied the old small-tile rule correctly; server checks alone cannot identify client draw failures.
Corrective action: use the same artwork choice for draw and refresh of both focused surfaces. Keep small fallback and all neighbors unchanged.
Verification test: prove one shared 512 handle drawn across both selected surfaces, 256 neighbors including previous focus, before and after fast movement. Check failed load fallback. QA script coder a605a331-62c9-4bc6-9606-e9504c1ed96b verified running, scoped to carousel assertions.
Related files/components: UI src/screens/menu/home.js; Assembly scripts/qa-menu-covers.mjs.
Remaining uncertainty: dark source art explains one dark sample. Rapid transitions or physical device behavior could still cause blanks. No evidence yet for a general loader or shader fix.

2. In progress: fix the demonstrated client cause. Check settled 512 focus, 256 neighbors, rapid selection, crop, checks and unchanged layout. Run affected tests and repeat scroll on built Game. Independent reviewer checks captures and logs.
Local result at 11:45 AM ET: UI de97757 on 74202977, built with Game c3c18990 (temporary UI pin restored), bundle D124QjLI. Guest Aqua and simulated Pro Winter each passed 60/60 settled card samples. Both selected surfaces used one 512 handle with four stereo draws in total. Each neighbor used a 256 handle with two draws. All URLs matched HTTP 200. Four consecutive Next triggers produced 482 visible samples across 81 frames, none without a drawn handle. Blocking 512 on Guest retained shared 256 after the same input. ZIP downloads and writes blocked by design. Build warned about the older UI lacking the newer classic avatar export: integrate the UI delta onto current UI, not a rollback. Evidence: /media/derrick/gambit-sdxc/aerobeat-s4p8b/candidate-results/{guest,pro,rapid,fault}/. QA script syntax and diff passed; these runs used the adapted IWER harness, not the changed QA script. Independent QA 17bf1730-33a0-42f5-9df5-e7753fc36b43 verified running to inspect stereo captures and trace.

3. Handed UI de97757 and Assembly c312d5a9 to 81cfd4e4. Independent QA 17bf1730 found no actionable regression. Focus shared 256 while waiting in 32 rapid frames, 512 in 49. No interior gap, unchanged ring, crop and edge fade. Dark artwork looks nearly empty at the faded edge in both builds. Spark scratch removed. Await publisher confirmation, then verify installed Latest. bb75 informed of the remaining physical Quest 3 gap. No release or device authority here.

### Menu validator diagnosis, 1:00 PM ET
Problem: publisher source gate fails after the focus change.
Observed symptom: `AssertionError [ERR_ASSERTION]: Values have same structure but are not reference-equal` in scripts/validate-menu-kit-api.js:2863 on 05451e0 and :2843 on de977579.
Root cause: replace(large) updates gpu-0 heroArtwork. Home refreshes both focused surfaces, but the validator still requires the initial small reference on the focused thumbnail. Expected: large for both, small for neighbors.
Evidence: run `node scripts/validate-menu-kit-api.js` with Assembly node_modules on NODE_PATH. Hero identity passes before the old tile assertion. Prior IWER draws support shared identity; another texture or accidental upgrade of neighbors is less likely but needs explicit identity checks.
Failed approaches: the runtime fix did not update this source test. Missing PlayCanvas without NODE_PATH was a separate setup issue.
Corrective action: test only. Check initial small fallback and exact focused and neighbor references with large artwork available on both cards.
Verification test: rerun the complete validator on both revisions. A cloned or unrelated texture must still fail strict identity.
Related files/components: UI menu validator and Home redraw.
Result, 1:01 PM ET: UI test-only 8b0ced5 pushed and sent to 81cf. The full validator exited 0 on de977579 plus the patch and an isolated export of 05451e0 plus the identical patch. No runtime or interaction change.
### Installed Guest check, 1:08 PM ET
Latest Game ctHec5EB reported 2a6c603b+ and UI 194abaa. The one authorized Guest Aqua initial Home capture on Spark-C CPU IWER Quest 2 showed six surfaces with matching HTTP 200, texture handles and draws. Hero Showdown shared texture 241 (512) across hero and focus with four stereo draws total. Four neighbors each drew twice at 256. Desert Planet Epic shows faint lettering on nearly black art in both eyes. No Home interactions. Scratch removed. Evidence: /media/derrick/gambit-sdxc/aerobeat-s4p8b/latest-initial/ (aero.json, 0-initial-left.png and 0-initial-right.png). Reported to publisher and bb75. No installed scrolling, fallback, Winter, Demo or physical headset claim. Next: bb75 routes the physical Quest 3 check to Derrick.
