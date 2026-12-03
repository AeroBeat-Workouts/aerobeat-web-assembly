# Pinned Boxing height review

This review-only page binds BeatSaver map `304ea`, version `cdc4954fd328c760e246da7d43e26a6a22157978`, Standard Expert, to the existing camera-free VR Play path. It disables adaptive difficulty through the existing fixed-chart review hook. The production menu gains no difficulty selector.

The Coordinator approved the most-upvoted Infinite map with an Expert chart. This is a chosen reproducible fixture, not a reconstruction of Derrick's earlier unknown difficulty. ShadowBoxr absolute-height parity is not established.

## Verified local build and publication handoff

The existing runner's `--local --journey=pinned-boxing` passed **6/6** on this frozen production build. It performed real BeatSaver acquisition, selected `ab-songpkg-infinite-cdc4954fd328-expert`, entered `boxing_collider_vr_v1` through the visible Play button with no adaptive run or webcam, calibrated and reached Play. At eye height1.60m it measured shoulders1.398291m and judged/rendered target contact heights both1.314530m (previous anchor1.398291m). Parent independently reran the source geometry tests24/24. The coder's existing Boxing journey passed30/30 with30 aimed punches hitting; no golden tolerance or mask changed.

The actual first-punch-phase screenshot and run log remain with the owning Lead under `.tmp/vr-e2e/local-fixed/pinned-boxing-playing.png` and `.tmp-pinned-corrected.log`. Browser emulation is not a physical Quest comfort verdict.

The frozen game in `game/` is a successful clean friend-game build of height source `2b489c3` (all fourteen sibling dependencies at their pinned commits). Its entry is `game/assets/index-DSHMmGq2.js`. Build command: `npx vite build --config vite.friend-game.config.js --base=./ --outDir .tmp/height-review-built`. Source was clean before and throughout the build; no provenance guard was bypassed. The game runs directly in this document, not an iframe; public CSP forbids embedding the game.

VR Boxing targets are lowered about 8–9 cm by moving the common judged/rendered anchor from the shoulder joint to the upper chest. Per-family offsets remain live. The pre-beat visual approach bounce is unchanged (6–15 cm above the judged contact height before the beat, zero at the beat). This is an initial comfort correction, not a claim of ShadowBoxr parity. Ordinary flat webcam and Flow paths are unchanged.

For this review only, all five Boxing family height offsets are pinned to zero through the element's shared height-tuning method. The visible page states this. The wrapper never writes localStorage or changes the production control. The regression test saves straight offset+1 through the real production control handler, reloads, and verifies the saved setting remains+1 while the reviewed judge/render offsets are0.

Run the existing runner against the served destination: `node scripts/e2e-vr-visual-test.mjs <served-boxing-height-test-URL> --journey=pinned-boxing`. This explicit journey is excluded from the generic page's `all` run because it requires this different destination. It exercises Prepare through real BeatSaver acquisition, verifies the exact source hash and Expert package, clicks the visible Play button with an emulated Quest, completes calibration, and asserts the active `boxing_collider_vr_v1` chart and no adaptive run. Capture the actual view for the height correction. Run the existing native Boxing journey for hit/scoring coverage. Final comfort still needs Derrick's Quest playtest.

Publish only this folder and the Integration Lead's index card through the designated publisher. Do not run the broad review sync. Bead: `aerobeat-web-assembly-biqx`; card: `aerobeat-web-assembly-9be4`.
