# Pinned Boxing height review

This review-only page binds BeatSaver map `304ea`, version `cdc4954fd328c760e246da7d43e26a6a22157978`, Standard Expert, to the existing camera-free VR Play path. It disables adaptive difficulty through the existing fixed-chart review hook. The production menu gains no difficulty selector.

The Coordinator approved the most-upvoted Infinite map with an Expert chart. This is a chosen reproducible fixture, not a reconstruction of Derrick's earlier unknown difficulty. ShadowBoxr absolute-height parity is not established.

## Before publication

The source shell is not yet a working deployment. Copy a clean, verified, height-corrected friend-game build into `game/`. Replace the `GAME_ASSETS` comment in `index.html` with that build's module script and stylesheet, using relative `./game/assets/…` paths. Replace the pending-build text with the exact source commit. Do not copy output from a failed build. The game runs directly in this document, not an iframe; public CSP forbids embedding the game.

Run the existing runner against the served destination: `node scripts/e2e-vr-visual-test.mjs <served-boxing-height-test-URL> --journey=pinned-boxing`. This explicit journey is excluded from the generic page's `all` run because it requires this different destination. It exercises Prepare through real BeatSaver acquisition, verifies the exact source hash and Expert package, clicks the visible Play button with an emulated Quest, completes calibration, and asserts the active `boxing_collider_vr_v1` chart and no adaptive run. Capture the actual view for the height correction. Run the existing native Boxing journey for hit/scoring coverage. Final comfort still needs Derrick's Quest playtest.

Publish only this folder and the Integration Lead's index card through the designated publisher. Do not run the broad review sync. Bead: `aerobeat-web-assembly-biqx`; card: `aerobeat-web-assembly-9be4`.
