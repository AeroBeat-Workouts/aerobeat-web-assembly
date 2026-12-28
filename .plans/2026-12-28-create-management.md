# Game host for Create · UI 9n43

Decision: integrate UI bda8570 on Game 2858555d2, preserving ownership and existing song references. c5fe handles Game and UI; a1c9 supplies the song editing contract. Only 81cf installs after bb75 gives GO.

12:49 PM ET: Game 9a580983c built CKGCvchC. Music tests passed 37/37. Visibility and deletes work on the existing API. Song editing requires canEditSongDetails from server change 4f216dd. Without it the panel says saving is coming soon. Initial desktop and phone local checks passed on the previous build with synthetic data. XR stopped at calibration. Next: rerun XR with the integration test’s settling delay, then desktop, phone and missing-flag checks. Get fresh review before installation. No real upload yet. See the matching UI plan for installed checks and account limits.

## Build diagnosis
Problem: local Game preparation and music kit test.
Observed symptom: npm ci reports Missing: esbuild@0.27.0; integration-my-music-kit.test.js reports “does not provide an export named 'FONT'”; Vite reports ENOENT scanning tasks-vision/wasm.
Root cause: lock is incomplete; test resolver redirects my-music-kit.js to an outdated fake adapter; Vite loads WASM from the sibling vendor, not the Game install.
Evidence: test lines 10–14 redirect, production adapter exports FONT but fake exports only colors and drawing helpers. vite.integration.config.js:41–45 reads sibling node_modules, absent despite Game’s installed WASM. Missing model or actual adapter regression contradicted by local checks.
Failed approaches: npm ci stops before tests. Project npm install resolves npm setup only. Isolated node --test test/integration-my-music-kit.test.js reproduces before assertions.
Corrective action: install pinned sibling dependency; match the test adapter’s missing font export without modifying production.
Verification test: rerun both music suites and build with vite.integration.config.js separately to distinguish failures.
Related files/components: test/fixtures/kit-adapter-fake.js and MediaPipe vendor install.
Result: 35/35 music tests passed after correcting the fake adapter. Integration bundle DFccZCvW built after installing the vendor package. This checks playlist update wiring only; delete and song mutation contracts still pending from ddfe. No signed-in browser or installed credit.

12:04 PM ET: proposed PUT /v1/music/:sha and DELETE there or /v1/music/playlists/:id to Backend3. Client expects 200 with matching song fields and 204 deletes. A thrown 409 asks the player to remove the song from playlists. Both music suites passed 37/37; Game BLc0I68V built. Next: align to Backend3’s response and run the signed-in local walkthrough. Not ready for Latest.

12:11 PM ET correction: bsgen-service origin/main src/api/handler.js:1254,1263 and src/domain/music.js:425–431,463 already return 200 {deleted: id} or 200 {removed: sha}. Song deletion drops matching playlist entries. Superseded the proposed 204/409 behavior, matched the returned identities and added the playlist warning in UI 5e40123. Only song metadata editing still needs Backend3 confirmation. UI tests 8/8 plus menu validation passed.
