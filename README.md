# AeroBeat Web Assembly

Deployable composition shell for the full-parent, reconnectable `<aero-game>` Web Component.

## Menu integration build (branch `menu-integration`)

This branch puts the shared menu (`src/menu`) in front of the real game. main keeps the current UI until Derrick approves the switch. Plan: `.plans/2026-12-01-menu-integration.md`.

- Entry: `integration.html` + `src/integration/app.js`. The menu is drawn over `<aero-game>` and built with the game's PlayCanvas, so VR is one app and one XR session.
- Content: `src/integration/catalog.js` loads a curated playlist list live from BeatSaver. Play and Test import the song through the game. Results come back as a menu place. Library lists the game's downloaded songs. Generated API songs verify/render their audio as before, then export, integrity-check and store their packages in a disposable module Worker so that work does not block XR rendering. All validation remains enabled; the host refreshes the library only after the collection commits. Games with a native `importAuthoredPackages` method still use it. See `.plans/2026-12-03-runtime-bugfix-pickups.md` for the measured improvement and remaining adaptive stall.
- My Music: Library → My Music opens the glass kit on the shared Friends host, created lazily after menu startup. Paid athletes get Songs, Add song, My playlists and Shared with me. Free athletes open Shared with me; the other tabs carry Premium crowns. Add, New playlist and Share use the existing browser forms, while Play closes the kit and uses the normal game session. Removed songs show “Removed after a copyright notice.” with Learn more, never Play. `scripts/e2e-my-music.mjs` drives real kit mouse targets through upload → maps → gameplay → share → free gameplay; `AEROBEAT_BROWSER_WS` connects the assigned remote Chromium. Renderer fixtures are source checks, not installed acceptance.
- Themes: `@aerobeat/theme-frutiger-aqua` and `@aerobeat/theme-frutiger-aero` are `file:` dependencies, pinned in `scripts/release-fingerprint.js`. The build uses each pinned commit (`git archive` into `.tmp/theme-snapshots/`). The game builds still link exactly their fourteen `web-*` packages (`scripts/game-linked-dependencies.js`).
- Build: `npx vite build --config vite.integration.config.js` (output `dist-integration/`, relative base). For the review copy, run `scripts/build-integration-review.sh` (writes `design/integration/`). Publish with `design/publish-integration.sh`, which touches only https://www.aerobeat-workouts.com/review/integration/.
- Theme picker (`src/integration/theme-picker.js`, theme kit contract "Playlist themes and the paid-athlete picker", `@aerobeat/web-contracts/theme-kit-contracts`, pinned at `c0c5d75`). More → Settings lists the bundled catalog `src/integration/theme-catalog.json` (`aerobeat/theme_catalog` v1: frutiger-aqua, frutiger-aero). Paid and admin athletes (tier from `GET /v1/me` once a token is set) pick their own theme; it is saved in `aerobeat.athleteThemeId` and kept if they downgrade. Guests and free athletes see the themes locked ("Premium"); a pick shows a note. Themes resolve with the contract's `resolveTheme`. Home and menus show a paid athlete's personal theme; everyone else sees frutiger-aqua. Playing a playlist uses the playlist's `themeId`. If the playlist has none, a paid athlete gets their personal theme and everyone else gets the default. The result is in `__integration.state.theme`. Paid athletes see a "Play in this playlist's theme" pill on a playlist preview. It is a host target (`menu.addTarget`), on by default, and remembered per playlist under `aerobeat.playInPlaylistTheme`. Turning it off plays that playlist in their personal theme. Home is resolved with context "home" at load, after sign-in, and when returning home after a run. Catalog `previewUrl` points to `theme-previews/<id>.jpg`: 640x360 home shots committed in `src/integration/theme-previews/` and shipped with the build. The pinned themes have no manifest `preview` yet. Before a song starts, the flat menu switches to the resolved theme; in VR the theme stays as it is until the fade-to-black swap exists.
- Sign-in (`src/integration/auth.js`): `@aerobeat/web-api` with `@aerobeat/web-vendor-cognito` (hosted sign-in page, PKCE). Both are `file:` dependencies, pinned, and left out of the game builds (`scripts/game-linked-dependencies.js`).
  - The hosted page sends the athlete back to the page itself when it is a registered URL: https://www.aerobeat-workouts.com/review/integration/ or http://localhost:5173/review/integration/.
  - Any other page uses https://www.aerobeat-workouts.com/auth/callback, and the page path has to travel in the OAuth `state`. The Cognito provider cannot carry that path yet, so sign-in completes only on the registered pages.
  - More → Settings shows "Sign in" for a guest, or "Account" (Edit birthday / Sign out) for a signed-in athlete. The `/v1/me` tier gates the theme picker and the paid playlists. Paid athletes see Archive (`GET /v1/playlists`) and For You (`GET /v1/playlists/mine`) as Library items; guests and free athletes see them locked ("Premium").
  - A signed-in athlete posts `POST /v1/picks` (`via: daily` or `playlist`) before downloading a playlist song's package.
  - First account setup is age → handle → music rights. The final step has an initially unchecked required checkbox, “I have the rights to upload the music I add”. Continue stays disabled until checked and saves `PUT /v1/me/rights {accepted:true}`. `GET /v1/music` supplies `rightsAcceptedAt`, so later sign-ins skip accepted rights. Signed-in accounts missing a handle resume there first; under-13 users return to guest instead. This account attestation is separate from the per-upload checkbox. `--journey=friends-setup` checks the unchecked/checked screens, explicit save, persisted timestamp and later sign-in.
  - **Isolated0.1.3 source, not published:** Settings → Account → Edit birthday adds an optional day row beside the existing month/year steps (year −10 / −1 / +1 / +10). Unknown legacy day stays unknown. Only own `GET /v1/me` supplies known month/day; birth year must be entered again and is never saved. Continue opens a separate exact-date confirmation with Change / Confirm; only Confirm submits `PUT /v1/me/age`. Invalid Gregorian dates stay visible and cannot confirm until corrected. Cancel exits initial setup to guest, or returns editing to Account without saving. The existing signed-in Home Friends card says Happy Birthday only on an exact own local month/day match, including when Friends is off; no friend/feed exposure or send. Teen locks and under-13 removal remain server-enforced. Plan: `.plans/2026-12-03-birthday-day-client.md`; source tests: `node --test test/integration-birthday-date.test.js test/integration-birthday-screen.test.js test/integration-friends.test.js test/integration-auth.test.js`. Actual local UI/API driver: `scripts/e2e-birthday-day-local.mjs` (assigned remote browser required; reviewed isolated real API with synthetic identity, never installed acceptance). Main/live stay unchanged. The published0.1.2 `friends-setup` journey below still covers the earlier month/year-only birthday and rights flow, not this new day/greeting behavior.
  - Local birthday validation on December3: **38/38 source checks, build pass, 32/32 actual built UI/HTTP checks**, no page errors, against isolated server a997b81. Ten captures and result JSON: `.tmp/birthday-day-local-20261203-0727/`; run log: `.tmp/birthday-day-local-20261203-0727.log`. Actual local synthetic identities, not installed/public or mockup-matching acceptance. Owned browser/server/fixtures/tunnels cleaned and Spark CPU slot returned early. Public proof remains pending Coordinator-authorized integration/publication.
  - Adult accounts have Account → SMS text alerts, after Edit birthday. The in-game glass-kit form shows the current consent text from `GET /v1/notify/me`, starts unchecked, and requires a US number, explicit consent and the browser's time zone. A numeric keypad supports flat/hand/VR input; physical digits, Backspace/Delete, Enter and Escape also work while open. Start and the separate six-digit confirmation use the real notification API, with Change phone / Back and Cancel. Existing subscribers can turn texts off. Sending remains globally OFF: `sent:false` explicitly says no text was sent, and no product fixture or code bypass exists. Production delivery awaits registration.
  - Terms and Privacy Policy below SMS consent open the live legal pages in separate tabs, without consenting or submitting. `--journey=sms-consent` requires an adult token (`AEROBEAT_API_TOKEN_SMS`, or `_A`) and explicit `AEROBEAT_SMS_TEST_PHONE`; it checks legal popups and captures unchecked/checked consent and the real pending-code screen without confirming or sending SMS.
  - Published review3f2cd84 (test79a3d48, December2) passed SMS30/30, birthday/rights27/27 and core Friends18/18 with no page errors. SMS candidates compared0.00%; birthday/rights below1.7%. Core uses a real API request, UI accept/reaction and real API synthetic activity/feed, not gameplay; privacy coverage is navigation only. Logs: `.tmp/sms-legal-public-check.log`, `.tmp/birthday-legal-public-check.log`, `.tmp/friends-social-public-check.log`. The wrapper's owned cleanup omission was repaired and absence verified in `.tmp/friends-cleanup-recovery.log`.
  - **0.1.3 Friends privacy source pickup; public proof pending.** The earlier published3f2cd84 lacks these controls. The integrated client now renders Settings → Privacy → Friends: on/off, Workouts, Streak, Weekly minutes, Playlist bests, Athlete score and handle searchable. Existing profile updates save immediately, without Save. Adult defaults stay on/all shared; teen score/search are locked off. Pending writes disable choices; failed saves retain the saved state. Home opens ordinary Friends when on and privacy when off. Focused tests37/37, the actual integration build and local browser journey34/34 pass. All four strict, unmasked1280×720 candidate comparisons are0.00%; these are regression references, not approved mockups. Public proof is still pending (da54-e3y); the published QA artifact is unchanged. `--journey=friends-privacy` uses two disposable owned actors and captures adult/default, custom, off and teen states. Controls must ship before public Friends/email; both delivery flags remain OFF.
  - Integration pickup on December3 preserves the stable kit host's rebinding/disposal and stale-preview cancellation alongside birthday-aware overlay keys. Combined Friends/birthday/auth/device-sign-in/My Music/DMCA/package-worker Node checks pass94/94, with JSDoc/import/component and script syntax checks passing. The actual integration build passes; no browser, real-account or public check was run for this combined pickup. Existing default-release dependency-provenance drift is not repaired or waived. Friends retains public privacy and birthday proof after publication.
  - Remote rendering: `AEROBEAT_E2E_BROWSER_WS` connects the browser runner to an assigned Playwright server (not CDP), with a fresh context per journey. Local builds need the registered localhost:5173 origin and a coordinated reverse forward for live API CORS; published review needs no reverse forward. Keep AWS credentials on the controlling host. Closing the connected Browser disposes its connection, not the shared BrowserServer.
  - `__integration.setApiToken` is now an E2E-only override for the sign-in token.
  - Capture Data. After sign-in, the page calls `game.setCaptureAccount({apiBase, getAccessToken})`; after sign-out it calls `game.setCaptureAccount(null)`.
  - Signed-in athletes get Settings → Privacy, with two toggles:
    - "Share my play data": reads `!game.captureSettings.optedOut` and writes through `captureSettings.setOptedOut`.
    - "Show my country in community totals": writes `PUT /v1/me/prefs {regionOptOut}`.
  - A failed change shows as a note. Both toggles work against the real API: on 2026-12-01 the API's CORS gained PUT, and the review CSP (policy aerobeat-site-review-v5) allows Cognito and the charts bucket for capture uploads.
  - VR sign-in uses a device code (`src/integration/device-sign-in.js`). In VR, Settings → Sign in calls `POST /v1/auth/device`. It shows the user code and a QR code of `verificationUriComplete` on a "sign-in" place. The QR is drawn locally with the vendored MIT `qrcode-generator` 1.4.4 (`src/integration/vendor/`), not a remote service. The page polls `POST /v1/auth/device/token` every `interval` seconds, adding 5 s after a `slow_down`. On approval it stores the AeroBeat session in localStorage `aerobeat.auth.device`; `POST /v1/auth/refresh` renews it near expiry. "Open in browser" ends XR and opens the page in a new tab, which goes straight to the hosted sign-in.
  - `aerobeat-web-api` takes one sign-in provider and has no device flow, so `auth.js` uses its own token order: E2E override, then device session, then Cognito. To drop this adapter, web-api needs (1) a provider that accepts a custom session token with its own refresh call, or a token-source chain; (2) the device flow itself (`startDeviceSignIn` and polling, `/v1/auth/refresh`); (3) a sign-out that skips the hosted logout for device sessions.
- API playlists (`src/integration/api-content.js`): the playlist of the day is the AeroBeat API daily (`GET /v1/playlists/daily`) when there is one, else the BeatSaver catalog (`__integration.content.sources` says which). The three recommendations stay the BeatSaver catalog. Reviewers open a playlist by id with `?playlist=<id>&review=1` and hand the page a token with `__integration.setApiToken(token)` (memory only). A song from an API playlist downloads its charts (`GET /v1/maps/:provider/:mapId/package`) and its audio (the BeatSaver archive, or `GET …/audio`), becomes AEROPKG1 (`renderGeneratedSong`, `exportConvertedPackages`, ffmpeg.wasm loaded only when the audio needs edits) and goes into the game's library. `<aero-game>` has no import method for that yet, so `src/integration/library-import.js` writes the collection through the authoring persistence until the game offers `importAuthoredPackages`. A package the athlete may not download (403/404/410/422) falls back to the BeatSaver import with a note. Signed in, the page posts `playlist_play` and `song_play` activity; guests send nothing.
- E2E: `npm run test:e2e-integration` runs the local build with the public CSP, served on `http://localhost:5173` (the API's CORS allows only that origin and the public site). `npm run test:e2e-integration-api` checks the API paths on the built page against the real API (no daily → fallback, review by id, an API song into the library and Play, a guest 403 → BeatSaver import); the API-song step needs `AEROBEAT_API_TOKEN` for an athlete entitled to the song. Pass the URL to test the published copy: `node scripts/e2e-integration.mjs https://www.aerobeat-workouts.com/review/integration/`. Journeys: home, flat-play, flat-test, touch, settings-theme, library, vr (IWER), webcam (fake camera), advance, controls, auth. The auth journey checks what a guest, a free athlete and a paid athlete each see. The tokens come from `AEROBEAT_API_TOKEN_FREE` (free1) and `AEROBEAT_API_TOKEN` (dev3). It also checks that "Sign in" opens the Cognito hosted page, but does not complete the sign-in. The vr-signin journey (emulated Quest 3) starts device sign-in and checks that the live code and QR show and that the poll stays `authorization_pending`. It then cancels. Approving in a browser is covered by `aerobeat-web-api` `scripts/validate-device-link.mjs`. Candidate goldens are in `design/integration-goldens/`.

## In development: approved A Ghosts

Plan `.plans/2026-12-03-ghosts-runtime.md`, Bead `aerobeat-web-assembly-7s3p`.
The existing drawer offers Off (default), Personal best (Free) and Friend (Pro).
Personal best opts into retaining completed numeric movement locally. Captures
must match song, chart, mode, modifiers, input kind and run settings. Only a higher
score replaces the best; seeked or adaptively spliced runs do not replace it.

Local retention uses origin-local IndexedDB: at most 8 bests and 32 MiB compressed,
oldest saved evicted first. Browser eviction/quota can make a best unavailable
without preventing Play. Clear saved personal bests affects only this device,
not shared runs. Existing webcam readers stay bounded; XR decoding has a64 MiB
expanded-file limit. The featureless mannequin follows song time, never scores
or owns a scene/camera/audio/input lease. Webcam head depth is unknown; VR uses
recorded calibration/headset data. Torso and legs are cosmetic inference.

Sharing stays off unless the signed-in owner clicks Share this completed run with
friends. This exports that run, even when an older local best scored higher.
Only existing numeric webcam-v2/XR-v1 recordings (at most10 MiB compressed) are
uploaded, never video/audio. Diagnostic upload consent is unrelated. Current
Friends with an actual paid/admin account can select a compatible Camera or VR
ghost; an unavailable source never blocks Play. Manage my shared runs and Withdraw
remain available to signed-in Free owners after downgrade. Withdrawal stops new
access; issued links can remain usable for one hour and downloaded recordings
cannot be recalled. Leaderboards are deferred, not implemented.

`setGhostAccount(api)` reuses the host's actual account API. `ghost-sharing.js`
provides explicit share/find/download/listOwned/withdraw calls over the six ghost
routes; it does not create another auth system or a local cloud-receipt ledger.
Actual production IWER capture/retention/restart/pause/resume/Off now passes with
a complete visible companion. Final webcam Boxing/fidelity and real backend
integration remain in progress. Measured throttled emulator cost is not a
physical Quest2 GPU or72Hz guarantee; see the plan for exact evidence and limits.

### R5 generated-model evaluation (not adopted)

`ghosts-r5.html` is an isolated, real-engine model comparison—not the playable game or a recording. It uses the production skin renderer, with Mesh/Particles/Shader, High/Low, camera rotation and a separate original-concept panel. It contains no songs, charts, recordings or personal bests. Missing model inputs produce an explicit error, never a substitute body.

[Open the R5 evaluation](https://www.aerobeat-workouts.com/review/ghosts-r5/). The current low-detail body scores about 0.776 in Flow and 0.769 in Boxing: both **fail the unchanged 0.90 target**. Actual installed index, desktop and mobile checks pass 3/3 with no browser errors. A later physical cleanup (010) did not improve both poses, so it remains an internal trial; the public model is still009. Further R5 tuning is stopped. Derrick approved a clean standard-rig R6 rebuild instead; see below.

Build a supplied pair with `node scripts/build-ghosts-r5-review.mjs --high <high.glb> --low <low.glb> --out <output-directory>`. For R5 inputs, the build checks the exact16-joint bind contract; every supplied Low must stay below6,000 triangles. The current corrected pair is in `design/ghosts/evidence/round5-rig-001/rig-build-009/`; the active plan is `.plans/2026-12-05-ghosts-round5-image-to-3d.md`. Plain TRELLIS shape extraction never calls nvdiffrast; this is not a blanket model-license ruling.

The original 0.90 silhouette targets still apply. Anatomy is **not accepted**, and no shared default or protected playable is replaced. Actual browser checks use software WebGL; they are not physical Quest performance proof. The separate private recording studio can accept a supplied skin through `__ghostModel.setBodyGlb(bytes)` when built with `AEROBEAT_MODEL_RENDERER_ROOT`; its downloaded source skin follows the supplied bytes. **Never publish that recording bundle.**

### R6 standard-rig evaluation (not adopted)

[Open the R6 evaluation](https://www.aerobeat-workouts.com/review/ghosts-r6/). Candidate006 uses a connected watertight neutral body and a real31-joint hierarchy, including working forearm twists, wrists and hands. Flow and Boxing use authored bone rotations only. The body, weights, rest rig and grounding are unchanged from005;006 refines only the rotations. Lead and QA each inspected all24 actual high/low neutral and posed front, side, back and three-quarter views before scoring. Production engine checks passed with no browser errors. Knee shading, inner-elbow folds, low-detail faceting and simple mannequin/mittens remain visible; this is not final anatomy or grip approval.

**All original0.90 silhouette targets still fail.** Low scores0.722 Flow/0.645 Boxing; high0.725/0.646. This improves005 but still fits worse than009. Original masks and camera are unchanged. The exact seven-file006 bundle passed actual installed index, desktop and mobile checks with no browser errors. The real desktop/mobile screenshots and physical cleanup were also reviewed. The exact005 bundle and its successful installed QA are archived, not relabelled as006 proof. C4 approved no further art loop or007. Active plan: `.plans/2026-12-05-ghosts-round6-standard-character.md`.

The same isolated build script accepts the explicit `standard-v1` GLB contract. Supplied static `Flow` and `Boxing` clips are not recordings or live motion retargeting. The R6 view leaves hands unobscured by the old fixture's gloves; its inspection API supports neutral/rest and four exact camera views. High has105,216 triangles; low has5,800, zero maps and one body draw. Shipping does not call nvdiffrast. Public009, the protected playable/default, native recording driver and all R4/R5 evidence remain unchanged. Software WebGL is not hardware GPU or Quest proof.

### R7 reference-first correction (in progress)

**Current direction, December8 at14:30:** Derrick reopened work from equipment/taper002. First properly remodel the forearms into a smooth elbow-to-wrist taper in front and side, without the distal bulge; another strength-constant tweak is not enough. Then fix the actual equipment sockets: saber handles inside the closed grips from front/side/TOP/three-quarter, and gloves turned so their openings/cuffs face the forearms, not the head. Preserve existing hands,31 joints/32-matrix palette, weights/rest/poses and other body regions. At most TWO NEW critic passes, then send boards through C4 for Derrick. **Final score stays unused until Derrick accepts the look.** No default/publication/installed/Quest acceptance follows. Prior003 scores and controls remain unchanged. Art/production Bead `aerobeat-web-assembly-yddvd.13` stays open. Active plan: `.plans/2026-12-08-ghost-forearm-remodel-equipment-fit.md`; new review entry: `design/ghosts/evidence/round7-remodel-fit-001/README.md`. Earlier002 and both old critics remain preserved as unaccepted history.

**December8 execution checkpoint:** the reconstructed forearm pair is frozen with its preservation checks and disclosed surface limits. The real equipment attempt produced160 originals,80 matched views and16 literal boards, but **fit is NOT YET**: the fixed hilt is wider than the measured closed-grip opening, and hand patches still protrude through the gloves. The first current pass is complete: two new critics each inspected86 images and independently marked the forearm tapers MATCH, equipment fit NOT YET. The bounded old-asset attempt stops here; no second speculative socket loop. C/local resources returned; the raw capture gate remains FALSE from the sole favicon404, not a successful global test. Current review: `design/ghosts/evidence/round7-remodel-fit-001/pass-001/human-review/index.html`. These current results were sent to C4 on December8 at16:13. The approved new saber/glove phase is active under `.plans/2026-12-08-ghost-reference-equipment-assets.md`. Both new props export within budget, but art and final fit remain NOT YET. C4 permits a procedural-first Saber and an organic mitten with thumb and cuff. The real both-prop app check captured80 current views: private fixes remove pink glass and oversized legacy glow. The original capture still fails its actual favicon404. Its glove breakthrough and loose cuff led to a reference-only rotation repair and wrist-shaped cavity work, without changing hands or SDK defaults. Saber005 fixes intersecting panels and adds an authored glow core within1,500 game triangles; both fresh product critics still reject all eight views for major silhouette/control/strap differences. Corrected Saber006 (1,472 game triangles) and Glove003 (2,448) have now exported and all eight views each were inspected; art remains NOT YET. C003 proves the glove rotation repair removes the old skin breakthrough, but the Saber core stays faint and grip has visible clearance. Glove003 fixes the local wrist cavity; its pointed thumb/stepped palm/cuff ledge still differ from the reference. Saber006 improves controls/strap but retains a bulb-like head/long neck. Actual binary glass is closed; a Blender roundtrip closure discrepancy is not an exported hole. The real paired004 check completed80 images/81 restores with body/morph preservation passing. Its original overall gate remains FALSE from its own favicon404. Visible wrist gaps, angular thumb/palm, loose grip and dim blade remain NOT YET. All browser/model/panel work returned by22:52:21, before23:00; no more native attempt is authorized. Final closed-grip/fist/cuff acceptance remains pending. No final score, default/public rollout or Quest acceptance; helmet waits.

**Previous bounded comparison stopped, December7:** The approved LOW elbow correction and ONE rotation-only pose-alignment pass completed on the shared31-joint rig. The body and camera were not remodelled or refitted. The updated production build passed functional checks; the Lead inspected all24 body views and all four final fronts/overlays. Final silhouette overlaps are Flow LOW/HIGH **0.77519/0.77594** and Boxing **0.76996/0.77176**: all fail the unchanged **0.90** targets. Elbow wedges, knee crease/slits, surface ripples and hand/foot/head mismatches remain. Work has stopped for C4 to raise the target question with Derrick; no further art or score loop is authorized. The final run also missed active-capture resource samples; that gap is disclosed, not repaired by a retry. No clean-art, installed-model, recorded-motion or Quest approval follows. See `design/ghosts/evidence/round7-trellis-score-002/README.md`.

**December7 finite pass complete; art not approved.** The existing31-joint rig now has separate static grip/fist hand shapes, selected by Flow/Boxing, plus one bone-rotation alignment pass. The real production build passed functional checks. All24 body views, desktop/mobile controls, and the four original front/overlay pairs were inspected.

The one unchanged comparison still fails every0.90 target: Flow LOW/HIGH0.745170/0.745976; Boxing LOW/HIGH0.803295/0.805478. Boxing improved, but Flow regressed. Hooked/boxy hands, foot/sole alignment, elbow/knee folds and surface roughness remain. Static hand shapes also do not satisfy the original whole-model bone-only criterion. No model/default/publication approval is implied. Execution is stopped; C4 retains the art follow-up `aerobeat-web-assembly-yddvd.10` and observer disposition `.11`. Actual results and all four original overlays: `design/ghosts/evidence/round7-trellis-score-003/README.md`. Source SDK1a45a042/app ee812510; native/QA checkpoint66ced7b2.

**Historical direction, December6 at21:00:** C4 selected the continuous TRELLIS body after reviewing four actual mesh views. Retopologize it into clean watertight high/low meshes, replace its curled hands with proper modelled open flat T-pose hands, then rig on the proper R6 31-joint skeleton. Park the procedural Boolean body fix unless TRELLIS fails. Send four actual views after retopology and hands, then inspect bone-rotation-only Flow/Boxing and score against unchanged original concept B. Final low stays below6,000 triangles with zero maps.012 remains the approved starting reference, not final-model approval; no further2D retry, failed013/014 publication or new starting-point gate.

The first procedural Blender turnaround was rejected for seams, nonmanifold geometry and spiked over-budget low body/hands. The first TRELLIS decimation also stopped correctly: it reached119,978 triangles but did not repair the raw mesh's holes/nonmanifold edges. No valid body handoff, poses, scores or publication resulted. C4 approved surface reconstruction before decimation at21:26. That reconstruction closed all boundaries but left181nonmanifold edges, so it also stopped before any body handoff. The cached-tool CPU volume reconstruction and direct Blender derivation now succeeded: high119,998 triangles and low5,000, each one closed oriented component with zero measured topology defects. All eight real body views were inspected; broad muscle mass remains, while low detail is softer and high retains scan roughness. The revised modelled open-hand replacement is closed and within budget (high112,084/final low5,508 triangles), and four updated actual views were sent to C4. Narrower palms, blunter fingers and clearer clay shading improve the first attempt. High wrist ridges, angular palm panels and thin thumbs remain visible; low wrist joins are cleaner. This is ready for proper-rig integration, not final art approval. The proper31-joint rig is now fitted to the actual hand roots. One real rig-only call passed shared-skeleton, unchanged-geometry and normalized max4-weight checks; heat weighting succeeded for both detail levels. Rotation-only Flow/Boxing and new high/low GLBs now pass native export checks, and all24 actual diagnostic views were inspected. LOW Boxing has clear elbow folds/pinching and knee creases remain; high retains surface ripples. This is not clean deformation or final art acceptance. The actual pinned production renderer now passes the unchanged functional checks: all24 Mesh views, styles/controls, shared31 rig, uploaded streams, budgets, separate references and mobile layout. The parent inspected all24 real production views; canonical QA003 has byte-identical images. LOW elbow notches/knee creases persist and are tracked in yddvd.10. The unchanged original-B comparison now fails all four0.90 targets: Flow low/high0.735316/0.732814; Boxing low/high0.656628/0.656952. The torso is relatively close, but hands, lower legs, feet and Boxing pose alignment still miss. This is a measured failure, not final visual acceptance; masks, camera and targets remain unchanged. No dependencies or model weights were downloaded; all earlier final/default/playable/private data and required scoring targets remain unchanged.

**Earlier reference history (superseded by the current direction above):**

The provisional unisex [four-view preview](https://www.aerobeat-workouts.com/review/ghosts-r7-reference/) is live; installed desktop/mobile/index functional checks passed3/3. Derrick reviewed it at12:11: more humanoid, but not a1:1 match for concept B's silhouette. He requested a separate **masculine concept-B comparison**, retaining the original build, muscle mass and proportions without explicit surface anatomy. Both sets will appear together on the same page so he can choose. Neither set is approved for modelling.

Four new pure2D masculine guides are inspected. They strengthen the upper-body taper and limb mass; neutral lengths, depth and hidden contours remain inferred, and the guide's chest/arm widths exceed sampled posed-B sections. This is disclosed, not claimed as measured1:1 reconstruction. Trial007 added unwanted pectoral/chin/shoulder lines and stopped after one front. C4 approved a single test with the same masculine outline and the existing neutral surface wording. That trial008 front is clean and personally inspected, but its profile invented a hanging arm instead of an end-on T-arm. The batch stopped before back/three-quarter. C4 then approved corrected guides with chest/arm widths matching measured B rather than exaggerated mass, one consistent front and one profile with a clearer end-on hand cue. The corrected009 front is clean, but the profile again generated a hanging arm. That batch stopped too. C4 approved publishing the corrected009 front beside unisex with all other masculine views clearly marked pending; the comparison is being published, not a completed four-view reference set. No retouch or uncontrolled retry loop. The old unisex assets remain unchanged, including their mostly-flat shading, unresolved end-on hand and ambiguous back/three-quarter directions. No Blender or TRELLIS modelling has begun.

Derrick's December6 review found the R6 base too thin: it had not been modelled against the reference proportions. The old R5 generated reference also used an A-pose and retained male muscle detail. R7 starts with new, consistent athletic **unisex T-pose front, side, back and three-quarter references** matching concept B's build, shoulder width, limb thickness and head size. They must have a smooth neutral surface without anatomy lines.

The references will be published for **Derrick's explicit approval before any modelling**. Only after approval will Blender modelling against those image backdrops and a separate TRELLIS shape-only reconstruction be compared on the same standard rig. R6/006 and all previous evidence remain unchanged. Plan: `.plans/2026-12-06-ghosts-round7-reference-first.md`.

### Import-only Ghost surface review (round 4)

Build with `npx vite build --config vite.ghosts-private.config.js`. This uses the normal shared Aqua menu/game world, but bundles no song, chart, recording or personal best. The normal research chart and remote playlist feeds are excluded. Import a local Beat Saber ZIP and finish the normal input setup. As a guest, open Settings → More → Library (Home Library requires sign-in), select the imported map, finish Play, then replay the same chart, mode, input and setup to see the real saved personal best. Existing records are not cleared or rewritten.

The page button switches the same body between particles and shader. In VR, move the left stick left for particles or right for shader, including while paused. Stick press and A/B retain their normal actions. Actual local-built software-XR import → completed Play → matching PB replay and these controls pass30checks each in Flow and Boxing. One earlier Boxing replay briefly hid under software load; the unchanged retry passed, but that live hiding branch remains undiagnosed. Physical Quest and installed-route acceptance remain pending; software results are not headset proof.

The renderer pin corrects anatomical weights, separated bind geometry, profile index upload and upright neck binding, and adds song-clock secondary body motion. Actual normal Play with the unchanged original XR recordings passes20checks each mode, including measured body lag, exact raw head/tool poses, fixed arm lengths, decoded moving canvas video and exact body/song/audio freeze on manual pause. That seeded regression build is local-only and must never be published; the private product above remains import-only. Head/controllers remain authoritative. This is **not approved anatomy yet**: actual production-GPU silhouette fitting is still below the required 0.90 in both modes. The fit entry is `vite.ghosts-fit.config.js`; the approved execution record and retained iteration paths are in `.plans/2026-12-04-ghosts-round4.md`. Do not publish over the protected playable before final human approval.

## BeatSaver import compatibility

Beat Saber V4 is supported, but V4.1 maps carrying relative note-jump-speed
(NJS) events are not yet supported. Map `4687d` (Gawr Gura — Ash Again) uses
that feature in every Standard difficulty. Its download succeeds; source
inspection rejects it before conversion in both Flow and Boxing. Do not remove
the vendor check or ignore those events to make the song appear playable.
Acquisition errors now use the existing import-status panel rather than leaving
it at the converter's initial Queued 0% state. This source change still needs
release integration and a public rerun before it is considered shipped.

Focused real-network check (run under the project browser lock):
`node scripts/e2e-beatsaver-acquisition-failure.mjs --url=<game-entry-url>`.
For a local production build, use `--build=<Vite-output-directory>` instead.
Use `--baseline` only to verify the old misleading state on an unchanged public
build. The existing V4 assembly regression also checks failed acquisition,
cancellation and a subsequent supported V4 import.

## In development: complete inbox notices (0.1.3)

Long inbox messages use Previous / Next on the existing flat and VR card, with a
page count beside the date. Text keeps its existing size; long notice IDs and URLs
wrap without losing characters. Short messages keep the same card and controls.
Page turns do not make inbox/read requests. Opening a message starts at page one.
Focused source check: `node --test test/dmca-ui-pagination.test.js` (also included
by the existing integration DMCA unit suite). Built fixture check:
`node scripts/e2e-integration-dmca.mjs --notice-reader --no-play` (add `--vr` for
IWER Quest 3). On Pico, use an allocated remote browser through
`AEROBEAT_E2E_BROWSER_WS`. Both actual four-page journeys passed; screenshots,
page text and results are in `evidence/dmca-notice-reader/`. Existing candidate
images were compared without repinning. This branch is not deployed; publication
and installed acceptance remain separate. Existing saved message bodies are not rewritten.

## In development: the game picks the difficulty (athlete score, slice 3a)

Plan `.plans/2026-12-01-athlete-score.md`, Bead `aerobeat-web-assembly-3r8t.4`. Not yet on a review page.

- **No Difficulty select anywhere.** A downloaded song is one library entry; its difficulty packages (Easy..ExpertPlus) are siblings. BeatSaver detail and the library show no difficulty names (web-ui `efa45a6`).
- **Start of a Play song** (webcam or VR; Visual Test and recorded Test never adapt): `src/athlete-adaptive.js` plans the song with the difficulty controller from `@aerobeat/web-gameplay` and the athlete's rating for this mode and input (`flow-webcam`, `flow-vr`, `boxing-webcam`, `boxing-vr`). The game loads the chart it starts on and holds all siblings (`content.loadSiblingPackages`). A new athlete's first song of a session starts on Easy.
- **During play**: every judgement (and bomb or wall contact) feeds the controller; at each 4-bar boundary it decides. On a level change the game finds a seam (`findChartSeam`, at least the visible note lead plus 250 ms ahead), then `content.swapSiblingChart` and `gameplay.applyLiveChartSwap` with the same switch time. Score, combo and past judgements carry over; spawn distance stays the starting chart's. Songs with tempo changes or only one chart play without switching.
- **End of song** (completed, or stopped after the first minute): the rating is updated and stored. `element.athleteResult` and the `athlete_score_changed` game event carry `{accuracy, avgStars, rating: {before, after}, athleteScore: {before, after}}` (0–100); `aerobeat-hosted-play-end` adds it as `summary.athlete`.
- **Guests** keep their four ratings in `sessionStorage` (`aerobeat.athleteScore.guest.v1`). Signed-in ratings (slice 4) plug in with `element.setAthleteRatingStore({load, save})`.
- **Activity (community totals)**: a signed-in host calls `element.setAthleteApi(api, { region: browserRegion })` with its `@aerobeat/web-api` client (null on sign-out). Each counted Play song is then posted with `api.postPlay` as `song_play`: `accuracy` as a percent (0–100), sections with `s` 0–1, `rating {before, after}`, `punches` (Boxing only: hit straights, hooks and uppercuts) and `region` (ISO country from the browser locale; no geolocation prompt). The game does not import web-api itself; the menu integration owns sign-in.
- **Dev view**: `element.athleteScoreDebug` returns the stored ratings, the blended score, the level playing, the controller's decisions and each live switch (for the slice 4b dev overlay).
- **Dev mode (slice 4b, Bead 3r8t.6), admin and dev accounts only.** The signed-in host calls `element.setDevMode(me.devMode)` with `/v1/me`'s `devMode` on sign-in, and `element.setDevMode(false)` on sign-out (the menu integration owns sign-in; the game does not call the API). `element.devMode` reads it back. Off by default; `?dev=1` turns it on only on a Vite dev build or a localhost page. While it is on, Play (calibrating through paused) shows a read-only overlay: the four internal ratings as `R × 100` and `σ` (the song's own rating live, marked `*`), the blended R and the 0–100 score, the level being served now, the next planned switch point (or the next 4-bar check), and the last 8 controller decisions and switches with their reasons. In 2D it is a small monospace, semi-transparent panel in the top-right corner that never takes input; in VR it is a world-space text panel to the right of the athlete's view (renderer `setXrDevPanel`). It only reads `athleteScoreDebug`; it never changes the rating or the level. Text: `src/athlete-dev-overlay.js`.

Checks: `node --test test/athlete-adaptive.test.js` (in `npm test`), and the E2E journeys `node scripts/e2e-vr-visual-test.mjs --dev --journey=adaptive` (new guest hits every note in VR Play: Easy → Normal mid-song, nothing lost, score keeps rising, rating rises and is stored) `--journey=struggle` (a 5.4-star guest misses most notes: Expert → Hard → Normal → Easy, rating drops) and `--journey=adaptive-webcam` (the same step-up in flat webcam Play: Chromium's fake camera and the real CV service run; the body is fed at the CV service's landmark output; rating stored under `flow-webcam`). All three are release gates (`athlete-*`). `--journey=dev-overlay` plays with dev mode off (no overlay element, no VR panel) and on (the VR panel and, after Exit VR, the 2D panel show the four keys, the level and a logged decision; the rating is unchanged; goldens `vr-dev-overlay`, `flat-dev-overlay`).

### Premium fixed difficulty (0.1.3 source; not released)

The signed-in host supplies the effective playlist option before each Play:

```js
const effective = game.setAthleteDifficulty(4, { paid: state.athleteTier === 'paid' });
// Returns 4 for a paid athlete, otherwise 'auto'.
// Automatic, guest, sign-out or downgrade:
game.setAthleteDifficulty('auto', { paid: false });
```

The synchronous hook accepts `'auto'` or integer `1`–`5` and returns the effective
value. Only `paid === true` enables Fixed. The host derives this flag from the
signed-in `/me` account's `tier === 'paid'` (integration state `athleteTier`).
Values `1`–`5` map to `Easy`, `Normal`, `Hard`, `Expert` and `ExpertPlus`.
Missing or invalid values and non-paid entitlements resolve to `'auto'`. The host refreshes this call when the playlist
option/account tier changes; `setAthleteApi(null)` also clears it on sign-out.
The game adds no selector and does not fetch account entitlements itself.

Fixed selects that exact existing library chart at the next Play and never
switches during the song. A missing requested chart fails start with
`fixed_difficulty_unavailable:<level>` rather than silently playing another chart.
The host must offer only available charts and handle that start failure if a
stored choice is no longer available. An already-started song keeps its setting
until it ends, even if the next-play
option changes. Visual Test and recorded Test are unaffected. The separate
`forcedDifficultyPackageId` developer test hook is unchanged and is not a paid
feature.

Fixed runs keep ordinary score, accuracy, duration, completion and Boxing punch
activity. Results and the one ordinary `song_play` event include the effective
`difficulty` object. No adaptive controller is created, and no rating-store save
occurs at preparation, play or finish: rating, sigma, rated sections and blended
playtime weights stay unchanged. Fixed events have no rated sections. The server
must independently enforce the paid tier and the same rating-neutral rule.

Focused checks: `node --test test/athlete-adaptive.test.js`. Remote real-build
journeys and server/integration acceptance remain required before release.

## Public 0.0.158 — circular bomb-core collision

Bomb contact now targets the circular0.22WU central body of the canonical bomb,
not its spikes or the old1x1grid-cell box. Only the independent measured wrist
bomb sphere can trigger it; saber/glove geometry does not extend bomb reach.
The bomb core follows Bomb Scale, while the wrist sphere retains its separate
Wrist Bomb Collider Scale. Flow binds bomb mesh size and collision size together
for each run; size changes apply on the next Play/Restart. Other live visual
scales are unchanged. Recorded Test retains that actual bound bomb size.

Native Boxing currently excludes bomb events. This repair preserves that rule
rather than adding new hazards or penalties to Boxing (separate proposal tw8d).

Verified signed source `4ac9ba3`, frozen at `.tmp/cpu-r158-verified-4ac9ba3`,
stamp `FRIEND-GAME-CPU-0.0.158-11cd43dc63635640d7453ea4`. The actual signed
Play check (`npm run test:bomb-core`) passes core contacts, spike/corner negatives,
independent wrist sizing, rendered small/default/large asset sizes, disabled
wrist collisions, unchanged ordinary notes and paused size binding. Full normal
checks,41focused recording/replay tests and actual signed Download-to-Test
reversal/negative/late replay pass. Public HTTPS HTML and entry-script bytes
match the frozen build; authentic149 remains unchanged. This is deterministic
browser-fixture evidence, not a new human full-song playtest.

## Previous public 0.0.157 — compact disk-backed recordings

Derrick approved temporary browser-local storage for numeric movement recordings.
New captures use bounded compressed disk chunks instead of retaining the whole
song in RAM. Download Data exports a portable `.jsonl.gz` file; Test loads it
incrementally and uses bounded row caches. Complete older JSON files remain
readable. No video, images or audio are recorded or uploaded.

Temporary run/import data is removed on replacement, Clear or disconnect. Orphan
cleanup on the next load preserves other active tabs. Browser quota, unavailable
storage or write-backpressure failures are explicit; the judgement report remains
available. There is no total song-byte/tick cutoff on the new path, but storage
is not infinite. Existing ready-countdown capture and scoring are unchanged.
Verified source1b3596c, frozen at `.tmp/cpu-r157-verified-1b3596c`, stamp
`FRIEND-GAME-CPU-0.0.157-7d6449b9c054e651f99a5dd0`.40focused tests,
normal full suite, browser79,869,563-byte logical storage/120002ticks and genuine
signed Download -> native Test controls/markers/scoring all pass. Actual public
HTTPS matches the frozen HTML/entry script; authentic149 remains unchanged.
Large capacity evidence is synthetic, not a new human full-song recording.
Use `npm run test:movement-storage` for browser capacity/failure/cleanup checks,
or `npm run test:disk-recording` for storage plus signed native replay checks.

## Previous public 0.0.156 — recording starts at ready countdown

Initial calibration waiting no longer allocates or consumes the movement
recording budget. Capture starts at the first ready countdown with the current
calibration model/input/settings, then retains every observation and actual
advance—including later pauses and recalibration. The48MiB budget and exact
samples are unchanged. A previously truncated file cannot regain missing data.
The measured-rate270s capacity fixture completes at46005984 estimated bytes
and passes the production reader. It is a synthetic continuation, not recovered
human movement. The41,902-wait-advance source regression,29 focused tests,
full normal suite and signed native Download Data -> Test replay all pass.
Live HTTPS is verified0.0.156, sourcea16c43b, stamp
`FRIEND-GAME-CPU-0.0.156-94c6de652202d7d1f748745d`,59 signed files frozen at
`.tmp/cpu-r156-verified-a16c43b`. Authentic149 is unchanged. Extremely long or
high-rate runs can still reach the unchanged explicit limit; recording is not
unlimited. A new human full-song capture is not yet supplied.
That historical memory-only capacity harness is superseded by
`npm run test:disk-recording`, which exercises actual browser disk storage beyond
the old limits and the signed native download/replay workflow.

## Previous public 0.0.155 — reported playtest fixes

This batch fixes Sonic Heroes import with automatic (missing/zero) note jump
speed, makes 100% repeated-punch switching alternate actual emitted hands without
changing punch family, and reports wrong_direction only after an observed
rejected contact. Saved Boxing charts need selected-song **Reimport** to apply
new conversion rules; changing a setting does not silently rewrite saved songs.
Owner normal tests, complete assembly suite and signed direct/iframe import,
Reimport, diagnostic and recorded-input checks pass. Current live is **0.0.155**,
source `d30c9c8`, stamp `FRIEND-GAME-CPU-0.0.155-5517f32d47835b236e10dddf`
(59 files), frozen at `.tmp/cpu-r155-verified-d30c9c8`. The existing main service
still uses loopback4216. Public HTTPS bytes/version/controls match the frozen
release; authentic .149 remains unchanged. Physical-only open reports are not
claimed solved by host checks. After a clean signed build, rerun
`npm run test:playtest-bug-batch`.

## Real-play acceptance on 0.0.155

Derrick confirmed the performance/tracking regression is fixed. His completed
Undefeatable Expert capture records **825 hits / 5 misses (99.40%)**. Authentic
.149 had828/2 (99.76%); regressed .153 had573/257 (69.04%). All830 event IDs and
the source map match;253 former misses are hits now. Closed nrrv and2bsk based
on that human acceptance plus the actual data, not an inferred phone FPS.

Recording issue cqg1, repaired in0.0.156: this old full-song file hit the48MiB
movement budget at178.28s after nearly five minutes of initial calibration wait.
All830 judgements remain present, but its missing movement cannot be recovered.
The production Test reader correctly rejects that old incomplete file. Personal raw
trajectories remain only in the local download, not committed to the repository.

## Previous public 0.0.154 — contact fix and local movement replay

Derrick approved publication on 2026-11-04. The current public playtest serves
signed **0.0.154**, assembly `c0fbed7`, gameplay `a4ba863`, input `374de74`.
Stamp: `FRIEND-GAME-CPU-0.0.154-3d9b4e4f05d55d78c460c430` (59 files).
Frozen artifact: `.tmp/cpu-r154-verified-c0fbed7`. Existing user service
`aerobeat-r153-abprobe` now serves it on loopback4216; the public route is unchanged.
The authentic .149 comparison on4212/private8449 is untouched. Public HTTPS HTML
and entry-JS bytes match both frozen snapshots; Chromium reports .154/.149 and
correct controls without page errors. Release native replay checks pass again.
Physical phone accuracy/playability is still Derrick's acceptance.

## Playtest data export and retained A/B evidence — 2026-11-03

The menu's **Download Data** button exports a finished run as JSON. The corrected
probe records source difficulty/map ID, all run-locked Game Setup options, and
per-note judgements. Changing settings after completion does not rewrite the run.
Derrick approved calibrated movement recording and Test replay first (feature
`1fnl`), before publishing the gameplay fix. Capture source now records numeric
input/calibration/equipment snapshots and compact advance references, bounded to
48 MiB with explicit truncation/error status. Export schema 2 includes movement;
old judgement-only files cannot recover missing positions. The actual signed
Play export passes: all available markers and calibration map to real accepted
input, and each actual advance is recorded once. The reader also parses that file
without rewriting its numbers. Test Load/Clear Recording and existing playback
controls are implemented, with recorded settings isolated from Play preferences.
The signed native flow now passes for tracked markers/equipment, pause, restart,
seek, legacy-file errors, exact reversal/late-hit and miss controls, and unchanged
Play preferences. QA found that recorded live visual/Boxing-height changes were
being dropped; the local binding is repaired and its signed check passes. The
full normal `npm test` also passes. This behavior is now public in 0.0.154;
physical recovery is not yet claimed.

After a completed Play run, choose **Download Data**. In Test, select the matching
song and difficulty, then **Load Recording**. Playback is local and unranked;
**Clear Recording** returns to ordinary Test. Old judgement-only files cannot
recreate movement. No camera or audio recording is stored or uploaded.

Regression checks: `npm test` runs source/controller coverage. After a clean
`npm run build:friend-game`, `npm run test:movement-replay` runs genuine signed
Play downloads through the native file chooser and existing Test controls. It
asserts markers/equipment, live versus locked settings, non-ranked/audio lease
scope, layout, outcomes and qualifying contact times. No pixel-golden/mockup
fidelity is claimed. Phone throughput and human-play acceptance remain separate.
The earlier .149 probe was invalid and must not guide a rollback decision.

Fresh authentic .149/.153 Expert runs now share all 830 event IDs and timestamps,
with matching recorded Flow scale/depth/timing/direction settings: 828 hits versus
573. A real-coordinator synthetic reversal fixture also exposes an independent
logic defect: an early wrong-way contact can mask a later valid directional hit.
Gameplay fix `nrrv` passes local signed Play reversal/negative controls, the full
assembly suite and sparse Flow/Boxing OFF/ON parity. The final local candidate uses
gameplay `669259a`, assembly `d432abd`, stamp
`FRIEND-GAME-CPU-0.0.153-bacd82f632d36f6e18adf25c`. It is not publicly deployed.
Its contribution to all physical misses remains unquantified because the exports
lack raw movement/calibration histories. A dense wrong-way-contact cost regression
in the first fix was reduced from mean/max 46.07/102.50 ms to 2.73/6.30 ms in the
same host fixture; this is not a phone-FPS claim.
See `.plans/2026-11-03-real-play-analysis.md` for evidence and limitations.

- Pre-spline on existing tailnet port 8449: `aerobeat-r149-abprobe`, loopback 4212,
  candidate `.tmp/boxing-r149-verified-probe-6628d21`. Its fourteen dependencies
  match the original `boxing-r149-ae07836` commit/tree/source digests exactly.
  Gameplay remains `6f5d6a6`; assembly is old source plus the export probe.
  Stamp: `FRIEND-GAME-CPU-0.0.149-bb26fd6c889f95b0c482ebaf`.
- Retained original .153 comparison (no longer on the public link):
  candidate `.tmp/boxing-r153-verified-probe-33d565d`. Its fourteen dependencies
  match original `boxing-r153-6aa7422` exactly, including gameplay `20a1697`.
  Stamp: `FRIEND-GAME-CPU-0.0.153-f2d26b97608cf1dcbee4e712`.

Both candidates reside under the sibling private-heights-candidate repository.
The signed browser download check passed on each: actual input/coordinator,
fixture camera/audio/content, real committed judgement and completion, native
button click, parsed download matching the judgement and completed-run settings.
Before the approved .154 publication, both comparison pages' HTML and entry JavaScript hashes matched these exact snapshots; .149 still does.
This proves deployment/export, not physical-phone playability.

Current `npm test` and eight focused capture tests passed. Historical checks have
three environment/history-specific failures: the clone test restores today's main
renderer, the Vite allowlist test sees shared tooling outside its expected roots,
and hash provenance requires today's public main rather than the original pins.
Remaining historical unit checks passed; no gate was weakened to manufacture a
full green result. The historical signed build's original dependency comparison
and actual download test passed independently.

Original uninstrumented `aerobeat-r149` and `aerobeat-r153` units remain stopped.
To restore either, stop its `-abprobe` unit before starting the original unit.
Plan: `.plans/2026-11-01-ab-judgement-download-button.md`; rebuild Bead `3g45`.
Boxing switch-hand report `5fgy` and Sonic Heroes import report `gili` remain deferred.

## Local performance candidate — not deployed

Commit `309b5a6` adds reuse of identical Flow blade orientations within one scoring
update. The projector is discarded after that update; every returned pose still
uses the original validation and normalization order. Collider size, timing,
authored-direction rules, sample locations and endpoint behavior are unchanged.
The public comparison snapshots above still contain their original gameplay.

Current `npm test` passed. The signed Flow/Boxing 1/2 FPS OFF/ON matrix preserves
all scoring/timing/diagnostic fields (independent device wall-clock evidence time
excluded), exactly-once hits and independent rendering. Focused helper tests
compare exact full poses and verify fresh config/pivots and cached-return validation.

Balanced same-candidate OFF/ON/ON/OFF measurement reduced mean gameplay-update
elapsed time from 45.63 ms to 21.68 ms in a controlled repeated-miss workload.
These are host-browser fixture timings, not phone FPS or proof of physical miss
causality. The candidate remains slower than the pre-spline baseline in that
workload; this is a partial performance improvement, not the completed diagnosis.

Retained local snapshot: `.tmp/flow-orientation-cache-309b5a6`, stamp
`FRIEND-GAME-CPU-0.0.153-62bb382731f93dbb2dfa3934`. Measurement command:
`AEROBEAT_SPLINE_SIGNED_DIR=<snapshot> node scripts/measure-spline-projection-frame-cost.js`.
No public deployment is implied by a green local check. Physical replay and the
rollback-versus-new-release decision remain open. Bead: `2bsk`.

## Retained public release: 0.0.153 athlete-facing depth− option

The Flow saber and Boxing glove collider sections add **Keep depth− aimed toward athlete**.
It defaults OFF for Flow and ON for Boxing. ON fixes the rear extension along world +Z toward the
athlete; OFF lets that extension follow the equipment. Forward reach and wearable art do not change.
Show volume and scoring use the same shared parts, including spline reconstruction.

The existing Depth − amount still controls reach; at zero there is no extra rear extension to see.
Like the other collider settings, changing this in the pause menu takes effect on the next Play/Test
run. Each mode remembers its own value, independently of Show volume. No knee-pad option is added.
Existing saved depth/scale values remain intact, with the new mode-specific boolean filled in.

The [public playtest](https://pico.tail613fcb.ts.net/) serves `.tmp/boxing-r153-6aa7422` from enabled
unit `aerobeat-r153` on loopback 4216. Assembly source `6aa7422` pins contracts `a1c1fbc`,
gameplay `20a1697` and renderer `b5a1e77`. Build stamp
`FRIEND-GAME-CPU-0.0.153-e4fb0750c7f2a4802ddeda7e` contains 59 signed files.

Normal source suites pass, including assembly `npm test`. `npm run test:rear-depth` is in the normal
browser command; its signed-bundle run passes Flow/Boxing × Play/Test × OFF/ON, with native checkbox
changes, saved mode independence, next-run binding, rotated shared Show geometry, unchanged art/front
reach, correct scored identity and exactly-once hits. Renderer native fill/wire tests cover both
bent unions. Signed slow-calibration and 1/2 FPS spline matrices remain green. Public direct and
cross-origin iframe checks confirm 0.0.153, the checkbox/defaults, ready worker/assets/environment,
`cpu-wasm` and nonzero canvases. Physical comfort and preference remain Derrick's phone playtest.

Rollback: `tailscale funnel --bg --https=443 --yes http://127.0.0.1:4215`, then
`systemctl --user stop aerobeat-r153`. The previous 0.0.152 service remains active.

## Retained: 0.0.152 calibration idle-gap correction (unit `aerobeat-r152`, loopback 4215)

Calibration no longer treats waiting for the next pose result as a new missing-landmark result.
The last measured checklist and hold survive ordinary inference gaps below the existing 750 ms
measurement timeout. New missing/low-confidence measurements still update immediately; a genuine
timeout still expires the checklist and clears the hold. Idle ticks do not invent measurements or
add calibration averaging samples.

MediaPipe, its confidence thresholds, the two-second measured hold, tracking-loss behavior and
frozen gameplay publication remain unchanged. This also retains the spline and 8 MiB cache fixes.
The camera preview may still run faster than pose inference; physical phone behavior needs testing.

This version served the public link before 0.0.153 and remains as a rollback snapshot:
`.tmp/boxing-r152-655586a` from enabled unit `aerobeat-r152` on loopback 4215. Sources: assembly `655586a`, input `18b5e24`;
build stamp `FRIEND-GAME-CPU-0.0.152-64ba3233174bff1b03995036`, 59 signed files.

Input checks/unit/browser validation and assembly `npm test` pass. `npm run test:slow-calibration`
is included in `test:browser`: stable 4 FPS pose updates through the actual display loop keep rows
Seen and commit calibration for knee-enabled Boxing, knee-disabled Boxing and Flow. It also checks
fresh missing/low-confidence measurements, real timeout, unchanged measurement timestamps and
countdown hiding the checklist. All three cases pass from source and the actual signed bundle;
the signed 1/2 FPS Flow/Boxing spline matrix remains green.

Public HTTPS direct and cross-origin iframe checks confirm 0.0.152, stable idle-gap calibration in
the shipped input service, ready worker/render assets/environment, `cpu-wasm` and nonzero canvases.
These are controlled input tests, not raw phone-camera acceptance. Results older than the existing
750 ms measurement timeout still expire, and raw per-joint confidence may still vary on a device.

Rollback: `tailscale funnel --bg --https=443 --yes http://127.0.0.1:4214`, then
`systemctl --user stop aerobeat-r152`. The previous 0.0.151 service remains active.

## Retained: 0.0.151 cache-entry limit correction (unit `aerobeat-r151`, loopback 4214)

The per-entry source-cache limit rises from 2 MiB to 8 MiB, allowing large valid difficulty files to
be kept for reimport. The reported GAS GAS GAS Expert file is 3,874,764 bytes. Separate difficulty,
audio, selected-source and archive bounds remain unchanged.

This does **not** add Noodle Extensions/custom-wall compatibility. That specific wall-show map
still fails later on unsupported v2 obstacle types. Derrick approved shipping the cache fix
separately; the custom-wall support discussion is tracked as `aerobeat-web-assembly-igiw`.

This version served the public link before 0.0.152 and remains as a rollback snapshot:
`.tmp/boxing-r151-79b7b8b` from enabled unit `aerobeat-r151` on loopback 4214. Sources: assembly `79b7b8b`, content-authoring `505faf0`;
build stamp `FRIEND-GAME-CPU-0.0.151-c421069ba8ab8d7ba5922440`, 59 signed files.

Authoring checks, unit/security suites and assembly `npm test` pass. Against both the actual signed
bundle and public HTTPS, a valid archive with its Expert JSON whitespace-padded to 3,874,764 bytes
imports all three difficulties and reimports from stored source with the same collection, byte count
and zero file choosers. The exact GAS GAS GAS archive passes the cache boundary and then reports
`obstacle_type_unsupported`, with no partial collection. Public direct/cross-origin iframe checks
report 0.0.151, ready worker/render assets/environment, `cpu-wasm` and nonzero framebuffers.

Rollback: `tailscale funnel --bg --https=443 --yes http://127.0.0.1:4213`, then
`systemctl --user stop aerobeat-r151`. The previous 0.0.150 service remains active.

## Retained: 0.0.150 spline collider reprojection (unit `aerobeat-r150`, loopback 4213)

Flow and Boxing reconstruct a bounded, timestamped wrist spline between webcam updates and judge
projected equipment along that path through the existing collision, grading and already-hit logic.
Flow rotation is recalculated at intermediate grid positions using the same live equipment settings.
Boxing's scored cylinder follows the reconstructed wrist path. No new movement requirement or
approximation penalty applies. A visible cosmetic trail is not required.

In Test, turn off **Automatic GREAT/MISS feedback**, select a mouse/touch hand and set **Simulated
webcam FPS** (0 = native, 1–60 = sampled input). Equipment measurements are held between updates;
rendering and audio continue normally. This setting affects Test only. Automated simulation supports
development; Derrick's phone Play test remains the human usability acceptance.

This version served the public playtest before 0.0.151 and remains as a rollback snapshot:
`.tmp/boxing-r150-724ee30` from `aerobeat-r150` on loopback 4213. Build source is assembly `724ee30`
and gameplay `4a89afd`; stamp `FRIEND-GAME-CPU-0.0.150-c942956c9e3a0505c8e8acbe` has 59 signed files.

Verification: final assembly `npm test` passes. The connected Flow-arrow/Boxing-hook matrix passes at
1 and 2 FPS under default direction enforcement, both from source and the actual signed bundle.
It checks default automatic-feedback sampling, input hold through 750 ms, independent render ticks,
real reconstructed hits and exactly-once outcomes. Existing signed calibrated Boxing knee Play also
passes direct and cross-origin iframe checks. The public URL reports 0.0.150 in both host types with
ready conversion/render assets, ready environment, `cpu-wasm` and nonzero framebuffers.

The existing admission bounds, hit tiers, timing windows and Miss finalization remain in force; a
beat already finalized as Miss is not rewritten by a later endpoint. Real measurement history is
preserved through idle and frozen display ticks, but cleared at normal run/source/calibration resets.
An unrelated older equipment-panel browser camera-control expectation remains tracked in
`aerobeat-web-assembly-nnm6`; the full legacy panel script is not claimed green.

Rollback: `tailscale funnel --bg --https=443 --yes http://127.0.0.1:4212`, then
`systemctl --user stop aerobeat-r150`. The previous 0.0.149 service remains active.

## Retained: 0.0.149 local ZIP reimport and clearer import failures (unit `aerobeat-r149`, loopback 4212)

0.0.149 makes Reimport work for songs imported from a ZIP file, and replaces the unexplained
`Worker conversion failed` text with the real reason a conversion stopped.

Two reports drove this. First, after importing a song from a local ZIP and then downloading a
BeatSaver map with the same song name, the download failed with `Worker conversion failed`;
clearing all songs and retrying worked. A crashed conversion worker used to collapse to that
constant string, a browser `DOMException` lost its own message, and a crash was never retried.
Now the message names the failure, a crashed worker is retried once with a fresh worker, and a
second crash fails with the real reason.

Second, local ZIP songs could not be reimported at all: they recorded BeatSaver provider metadata
with a `local` source id, so Reimport had nothing to download. Local imports now record `local`
provenance, and Reimport rebuilds the song from the `Info.dat`, difficulty bytes and audio stored at
import time. No file prompt, no archive kept twice, and the rebuilt source must reproduce the
recorded provider version hash before it replaces anything. A song whose cache is incomplete says so
and asks for its ZIP file again. Reimport All covers local songs too.

Source: assembly `ae07836`, contracts `43ec0a4`, content `4721207`, content-authoring `9edce4c`,
vendor-beatsaver `13ffc00`, gameplay `6f5d6a6`. The frozen signed snapshot is `.tmp/boxing-r149-ae07836`
in the private candidate checkout (59 signed assets, build stamp `FRIEND-GAME-CPU-0.0.149-b189e6a0c020661c084e4a40`).
It passes the full assembly `npm test`. In the shipped bundle, importing a local ZIP produced one
"Numb" collection recording `local` provenance with source id `local:9c1dd6c…`; pressing the shipped
Reimport button rebuilt it from the cached source (no file chooser, no BeatSaver request), kept the
same collection, id and difficulty, and re-published the same converted package. A BeatSaver "Numb"
(`78e`) then imported alongside it, leaving both songs side by side, which is the pair that failed
in 0.0.148. The same script passes against the local snapshot and the public URL.

This version served the public link before the 0.0.150 cutover and remains available from
`aerobeat-r149` on loopback 4212. Its public acceptance reported release proof `0.0.149` directly and
in a cross-origin iframe with ready conversion/render assets, environment, `cpu-wasm` and nonzero
framebuffers; local ZIP reimport acceptance passed over HTTPS too.

Rollback to 0.0.148: `systemctl --user stop aerobeat-r149`, then
`tailscale funnel --bg --https=443 --yes http://127.0.0.1:4211`.

## Retained: 0.0.148 wall-heavy map imports (unit `aerobeat-r148`, loopback 4211)

0.0.148 raised the per-chart obstacle bound from 512 to 4,096 so ordinary wall-heavy human-made
maps import. "On My Knees" (BeatSaver `54441`) holds 3,619 raw v3 obstacle entries on ExpertPlus,
2,528 of them zero-width art placeholders the parser drops, leaving 1,091 real walls; the old bound
failed the whole song with `flow_obstacle_limit_exceeded` because all Standard difficulties import
into one collection. Nothing else changed: converted geometry, judging, rendering, rulesets and every
Game Setup control are untouched, and songs already imported stay valid. Its frozen snapshot is
`.tmp/boxing-r148-d46c5ce` (build stamp `FRIEND-GAME-CPU-0.0.148-af1ed6e62bf54e636428ed73`).

## Retained: 0.0.147 measurement-time collider scoring (unit `aerobeat-r147`, loopback 4210)

0.0.147 scores collider judgement at the song position a tracking frame was measured at instead
of discarding any frame older than 150 ms of wall clock. On a CPU-saturated host or a low-end
phone the pipeline runs behind the audio clock; the old gate rejected that evidence, threw
`equipment_poses_invalid` on every display frame, and scored nothing while the renderer still
held its frame rate. Judgement now accepts a measured frame up to 750 ms old and grades it where
it happened, so a slow pipeline delays the verdict instead of voiding it. Collider geometry,
substeps, tiers, grading bands, hit/miss semantics and every Game Setup control are unchanged;
no re-import is needed.

Source: assembly `0321e1d`, gameplay `ec30921` (tree `baf71de3`), input `31c96a3`, UI `7385163`.
The frozen signed snapshot is `.tmp/boxing-r147-0321e1d` in the private candidate checkout
(59 signed assets, manifest SHA-256 `901f2fd89814ee862abbfca9db4766621f77a85f6c6610a0f0aaa9715274089d`,
HTML `8d6f210e0074c3ec36298c9d8a9039f8ecd295a41e328684feaaa6c82f3d4932`, entry
`assets/index-DG7k5hs4.js` `5deeb1e26010ea97919ba333b60618e9a52ab0533e78d2b1c50b07177c89f68d`).
It passes the full assembly `npm test` and real signed Play in Chromium, direct and true
cross-origin iframe: correct Boxing knee hits score, wrong side, missing leg and frozen frames
stay pending, and Test remains visual-only. The latency behaviour itself is proven in the owning
repo by `aerobeat-web-gameplay` `scripts/validate-latency-tolerant-scoring.js`, which scores both
modes at 0-700 ms latency across 60/15/5 poses per second.

This version served the public link from 2026-10-26 until the 0.0.148 cutover, from systemd user unit
`aerobeat-r147` on loopback 4210. Public HTTPS HTML and entry JS are byte-identical to the frozen snapshot
(same SHA-256 values above) and report release proof `0.0.147`. Public Chromium loaded it directly
and in a true cross-origin iframe with a ready renderer, ready environment, `cpu-wasm` provider and
nonzero framebuffers, with no unexpected page errors.

Rollback is one unit-level operation: `systemctl --user stop aerobeat-r147` then
`tailscale funnel --bg --https=443 --yes http://127.0.0.1:4209`, which still serves signed 0.0.146.
Signed 0.0.145 stays on 4208 and 0.0.144 on 4207.

Known QA-script drift (not in `npm test`): `scripts/validate-friend-game-browser.js` still asserts
gameplay asset paths under `assets/gameplay/0.0.12/` while the build ships `0.0.13`, so that
manual script cannot pass. Signed Play acceptance uses `validate-knee-scored-play-browser.js`.

## Embed

```html
<div style="width: 100%; height: 720px">
  <aero-game></aero-game>
</div>
<script type="module" src="/src/index.js"></script>
```

The component fills exactly its parent (`100%` inline/block size). It does not mutate `body`, history, location, or the URL and does not use `100vh`. Construction creates stable renderer/media/UI surfaces only; each `connectedCallback()` creates a fresh service graph and each disconnect synchronously invalidates its generation and begins complete teardown.

There is no `aerobeat-app` alias.

## In-development source (not public)

The current source adds five persisted, independent Game Setup offsets for Straight Punch, Hook, Uppercut, Guard and Knee Strike, each relative to the captured average T-pose shoulder height. Changes reproject already-visible and upcoming Boxer targets, scoring and hit aftermath without changing song imports or authored chart identity. Glove and knee scoring cylinders keep their front toward incoming beats even when the artwork rotates. Knee-enabled Boxing now requires **both measured knees during the same two-second T-pose hold**, including when knee-strike chance is 0%; Flow and knee-disabled Boxing retain their prior hold. These changes were published as signed public **0.0.146** and are superseded by live 0.0.147. Derrick approved Play checklist revision 3 after removing “Visible” and the redundant knee instruction. He subsequently chose to preserve immediate calibration-to-countdown timing, so design revision 4 (`4a3dad7`) replaced its unpaintable Release/Complete sample with the real `3` countdown and hidden checklist. The checklist ships in the signed public 0.0.146 Play shell. Design revision 5 (`7385163`) then recorded his decision that the countdown keeps the existing digit-only cue instead of gaining a `PLAY CALIBRATION` label, and the landscape calibration cue now centres on the approved 25% axis instead of pinning its left edge. The whole slice passed clean private signed direct and cross-origin iframe Play before the public cutover.

## Previous public playtest (0.0.146 Boxing heights, fixed colliders, knee-aware checklist; retained on 4209 for rollback)

Derrick's same [public playtest link](https://pico.tail613fcb.ts.net/) now serves immutable signed **0.0.146** from assembly source commit `6426481`, UI owner `7385163` (design revision 5) and input owner `31c96a3`. It adds five independent, persisted Game Setup Boxing heights (Straight Punch, Hook, Uppercut, Guard, Knee Strike) resolved from the same captured average T-pose shoulder height and applied live to already-visible and future targets as well as scoring; glove scoring/Show cylinders now hold the world-Z axis while the art rotates, with knee cylinders already fixed; knee-enabled Boxing requires **both measured knees during the same two-second T-pose**, including at 0% knee chance; and Play calibration shows the approved **read-only checklist** (nine measured rows for knee-enabled Boxing, seven for Flow or knee strikes off) that hides the moment the native `3` countdown owns the frame.

The frozen signed snapshot is `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-private-heights-candidate/.tmp/boxing-r146-6426481` (59 assets, manifest SHA-256 `9922b0646804f632c1f2c2d31a9697bf6f92a032e259759a10bca5e02a1fd93e`, HTML `cd3cffed31970adf2de0ba6be2eb20ff0d22915e178d697b9b5cb52593b04e01`, entry `assets/index-94Hn_xn0.js` `4afc17d42105b3a611fc462e4b7fec58769d6e8c76db814f0e10813695503697`). Live public HTTPS HTML and entry JS were byte-identical to those files and reported release proof `0.0.146`. It remains served by `aerobeat-r146` on loopback 4209 as the rollback target.

Acceptance for this cutover, in order: the ten-state UI fidelity run passes against approved design revision 5 at 390x844, 844x390 and 1440x900; the full assembly `npm test` is green; the signed snapshot passes direct and true cross-origin iframe knee-scored Play, including that the shipped bundle paints the nine-row checklist during calibration and hides it once the hold commits; and public HTTPS Chromium loads 0.0.146 connected in both direct and true cross-origin iframe with ready renderer/environment, the checklist present and hidden, and no page errors. Derrick's own Glitch camera framing and physical fit were **not** replayed.

The public Funnel targeted loopback 4209 until the 0.0.147 cutover moved it to 4210. Signed **0.0.145** remains on4208 and signed **0.0.144** on4207 for immediate rollback. On 2026-10-26 those listeners were found stopped (the public link returned HTTP 502 during fleet convergence), so serving was rebuilt on a durable footing: user lingering is enabled and three systemd user units (`aerobeat-r146`, `aerobeat-r145`, `aerobeat-r144`) now own the three loopback listeners with `Restart=always`, replacing ad-hoc processes that died with their launching session. Each unit serves one frozen snapshot through `scripts/serve-friend-game.js`; stopping a release or reverting the Funnel is a unit-level operation, and the snapshots themselves are still immutable. The retained 0.0.145 HTML carries a stale `0.0.143` release-proof meta from its own build; 0.0.146 reports `0.0.146`.

## Previous public playtest (0.0.145 knee alignment, retained on loopback4208 for rollback)

Derrick's same [public playtest link](https://pico.tail613fcb.ts.net/) now serves immutable signed **0.0.145** from assembly source commit `77a3dd5` and renderer owner `3ae0c5f`. This fixes the 1.5-world-unit rightward shift Derrick observed in the 0.0.144 Boxing knee pads and yellow markers, using the same calibrated presentation-space conversion as the wrists. Knee placement remains visual-only when the ankle is missing; confident hip+knee+ankle remain required for scoring, and the 150-ms measured-frame limit is unchanged. Signed direct and true cross-origin iframe CPU-Worker Boxing Play verified pad/marker alignment and controlled native pixels; direct and iframe **public HTTPS** Chromium both loaded 0.0.145 with a ready renderer and no page errors. Public HTML and entry JS match the frozen 59-file signed snapshot `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-playtest145-candidate/.tmp/boxing-r145-77a3dd5` (manifest SHA-256 `e3a9f0e55e2ceec365793119953059070d5cf3cf0bf16ebe16c670f16163c7ee`; HTML `572162a80a32413bc7532b7d974199d960908b6b40d1ac553c749b77acfeea16`; entry `cb8e307afe55470b64d6cfda228ef9bf3682b95b3250f2814164c0f5a083a03b`). The public Funnel targets signed4208; the untouched signed 0.0.144 service remains on4207 for immediate rollback, and 0.0.143 remains on4206. Derrick's own Glitch camera and physical fit were not independently replayed; the unrelated intermittent stale-wrist exception is not claimed fixed.

## Previous public playtest (0.0.144 knee visibility and long-song mode switching, preserved on loopback4207)

Derrick's same [public playtest link](https://pico.tail613fcb.ts.net/) previously served signed **0.0.144** from pushed assembly commit `1c1d562` and immutable 59-file snapshot `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-playtest144-candidate/.tmp/boxing-r144-1c1d562` (manifest SHA-256 `7097e94b4bf22c208e3bc8727d58f62737f1ec6fb8369ba1e6dea383300e6ccb`). It incorporates owner input `69a6e87` and renderer `884c720`. **Knees need not be in view during T-pose.** Once a measured hip and knee enter view during Boxing Play, the knee pad and yellow marker can track them even if the ankle remains outside the frame. An incomplete leg does **not** gain a knee hit or scored collider; existing tracking-loss and 150-ms measured-frame limits remain. After more than 100 real judged beats, a genuine paused Boxer→Flow switch no longer throws `Invalid public array`: the event contains at most 96 preview IDs plus exact counts while the full public snapshot retains all 101 tested IDs. No new visible explanatory text was added.

Installed signed tests passed direct and cross-origin iframe first-song Boxing/Flow, 101-ID event projection, selected-song Reimport, Visual Test camera and pose controls, and silent completed-song Reimport followed by explicit Test. A genuine nonpersonal CPU-Worker signed Play with upper-body-only T-pose calibration displayed knee pad **and yellow marker pixels** in direct and iframe when the measured ankle was missing; complete-leg scoring remained separate. The signed 101-judgement Play→pause→Flow route passed with no public-array exception. Public HTTPS HTML/entry JS match the signed SHA-256 values `d8726076e9250e8f9e25297cd1db2f6d5f4960a7d8a51c9bf50bccd8f7306b78` / `e30fe64aef42f4ce81dd2df55e0107c8551477bc9e0869039af0d4d71f82549e`; direct and cross-origin iframe connected as 0.0.144. At that release, the public Funnel targeted signed loopback4207. The untouched signed 0.0.143 listener remains on4206; 0.0.142 remains on4205. No personal downloaded song or Derrick's Glitch camera was inspected, and no new physical test was requested. A separately observed intermittent stale-wrist exception was **not** addressed by relaxing freshness; physical parity remains unverified.

## 0.0.145 diagnosis and signed knee-alignment checks

Derrick's follow-up Glitch Boxing Play showed the knee pads tracking but sitting far right of his actual knees compared with the wrist equipment. The renderer owner identified a 1.5-world-unit shift: knee visuals used judge-space horizontal positions directly while wrist visuals were converted to presentation space. Its narrow knee-only correction and a same-coordinate wrist-parity regression are in pushed renderer commit `3ae0c5f`; owner unit and native renderer browser tests passed. The assembly's 0.0.145 source pins that owner commit for a **private, separately signed** 59-asset candidate at `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-playtest145-candidate/.tmp/boxing-r145-77a3dd5` (manifest SHA-256 `e3a9f0e55e2ceec365793119953059070d5cf3cf0bf16ebe16c670f16163c7ee`; clean assembly source commit `77a3dd5`). Loopback4208 serves those frozen bytes behind the authorized public Funnel. Connected real nonpersonal CPU-Worker→Boxing Play verified pad and yellow marker X match wrist-equivalent presentation X in 24 direct and 30 true cross-origin iframe ankle-missing rendered frames, with 2,144/2,084 controlled pad pixels and 198/242 marker pixels respectively; neither view produced scored incomplete-leg evidence, page errors or unrelated framebuffer drift. These checks do **not** prove Derrick's exact physical Glitch framing. Derrick authorized public cutover **after** private QA: the public Funnel now serves signed 0.0.145 on4208, retaining signed 0.0.144 on4207 and 0.0.143 on4206 for rollback. The 150-ms visual/scoring freshness boundary and full hip+knee+ankle scoring requirement are unchanged.

## Previous public playtest (0.0.143 corrective fixes, preserved on loopback4206)

Derrick's same [public playtest link](https://pico.tail613fcb.ts.net/) served the 59-file signed 0.0.143 snapshot at `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-playtest143-candidate/.tmp/boxing-r143-fcb8407` (source commit `fcb8407`; manifest SHA-256 `57335f6eaa7714abffc7ee4c9d53531d5e7206c8c2dddf38de6803fb65c6eca5`). Empty-library Boxing remains selected through a new song, and a valid new chart no longer shows a false “predates Boxing” warning. The unapproved scored-glove text chip is gone. Default Right simulated hand permits actual Visual Test camera movement and pose Export/Load without taking canvas input from the glove. The full-length signed Linkin Park Play now completes at natural audio EOF: after actual menu and selected Reimport clicks the song stayed stopped for at least seven seconds, and only an explicit Test restarted it. Installed signed direct and cross-origin iframe checks passed the first-song and camera flows, completed Play/Test and paused Play selected Reimport; actual public HTTPS HTML and entry JavaScript match the signed bytes, and the game loads in direct and cross-origin iframe Chromium. The earlier 0.0.142 immutable server remains on loopback4205; older signed listeners on 4204–4200 remain. **At that release:** the knee visibility and `Invalid public array` reports were still open; their separately diagnosed fixes shipped in 0.0.144 above, without claiming exact physical Glitch parity. No personal downloaded song was reprocessed, and no new Glitch physical test was requested.

## Previous public playtest (0.0.142 optional knee strikes, preserved on loopback4205)

Boxing now offers the approved **Knee strikes** switch (on by default) and **Knee strike chance (%)** (default `0`). On the next import or selected-song `Reimport`, a positive chance can replace remaining eligible guards with alternating left/right knee targets in the lowest row. Every new difficulty stores both a knee and no-knee Boxing chart; the switch selects between them for a new Play or Test without reconverting. Older saved songs remain usable on their no-knee chart until reimported. At the default `0%`, no knee targets appear even when the switch is on. Matching visible leg evidence can score a knee in Play; wrong-side, missing, or stale leg evidence does not. Flow and hand scoring remain separate. Native pads, markers and collider-volume controls are Boxing-only; Test shows knee targets without making its automatic feedback a scored hit.

Signed 0.0.142 comes from pushed commit `639b7c3` and immutable 59-file snapshot `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-knee-candidate/.tmp/boxing-k142-639b7c3` (manifest SHA-256 `b56b576fcaaaa806c21080d5efc71bba2a74fe19050f6c5ed0774c76ed619b10`). Installed direct and cross-origin iframe checks passed real-song knee/no-knee selected Reimport, signed measured left/right knee hits and native art, no-hit tracking cases, signed CPU model/Worker load, and the actual public HTTPS menu with the approved labels and defaults. The public HTML and JavaScript match the signed bytes. Prior 0.0.141 and 0.0.140–0.0.137 signed snapshots remain preserved; their historic 4204–4200 loopback listeners require a live check. Tests used isolated browser storage and synthetic measured poses, **not Derrick's physical CV/ergonomics**; his Glitch playtest remains closed for now, and no personal song was reprocessed. The earlier intermittent physical music/camera and switched-hand reports are not claimed resolved by this knee release.

## Previous public playtest (0.0.141 Boxing corrections, signed snapshot retained; loopback service requires recheck)

The same public HTTPS link served this signed fixes-only update until the separately verified 0.0.142 knee release. Game Setup calls the control **Minimum gap between same-hand beats (ms)** (default `0`): on the next import or selected-song `Reimport`, a positive gap keeps earlier beats when deciding which notes to retain; guards reserve both hands. Zero leaves existing charts unchanged. Boxing glove **Depth +** extends toward incoming beats and **Depth −** toward spent beats; the default `+1/−0` is unchanged. Long Flow and Boxing walls stay visible until their trailing edge clears the camera without extending their scoring interval. A successful selected-song Reimport after completed Play or Test now retires stale Start/Test intent and leaves audio stopped. Controlled signed browser tests found no unsolicited playback through two seconds after Reimport; the cause of Derrick's reported intermittent physical music/camera incident remains unproven, not claimed fixed.

This 59-file signed release is pinned to pushed commit `4756c8c` and immutable snapshot `/home/derrick/.dsh/projects/aerobeat/aerobeat-web-assembly-correction-candidate/.tmp/boxing-c141-4756c8c` (manifest SHA-256 `ed171ce0032781c7d698836be3c9326b98144271e95c841e071bf4619e4ba30c`). Installed direct and cross-origin iframe checks passed real-song selected Reimport with spacing and repetition, measured scored glove contact and native Show, completed Play/Test Reimport, CPU model/Worker loading, and the visible version/label with knee controls absent. The required renderer art set includes dormant knee models, but **knee strikes are not available in this release**. The public HTTPS response matched the signed HTML and JavaScript bytes during this release; 0.0.141 remains on loopback 4204, and the older signed services and snapshots remain untouched on 4203 (0.0.140), 4202 (0.0.139), 4201 (0.0.138), and 4200 (0.0.137). No personal saved song was reprocessed; the remaining physical playtest is Derrick's choice.

## Previous public playtest (0.0.140 Boxing Section B, preserved on loopback 4203)

Game Setup adds exactly `Repeated punch: switch hand (%)` and `Repeated guards: replace with punch (%)`, each an independent integer 0–100% with default 0. On the next song import or selected-song Reimport, the first probability switches eligible later repeated punches to the opposite hand with a new valid target, and the second converts qualifying later repeated guards to one seeded straight, hook or uppercut punch. Changes to those settings alone do not reprocess a stored song; selecting a B-authored song preserves its recorded choices. Zero retains prior chart identity, Flow is unchanged, and global/per-hand punch spacing still applies. Real hash-pinned BeatSaver `54510` selected Reimport passed direct and cross-origin iframe Chromium at both chances 100% with a 2000 ms per-hand gap; connected Boxer events, native scored Play and Test checks passed. A fresh 55-file signed snapshot `.tmp/boxing-b140-2f2ca37` (source commit `2f2ca37`, sidecar SHA-256 `d6f730949328f09cfbdd4fbeeb7eb5aaf15c84221309bc36d61bb26fd7d676a2`) passed private **signed** B100 and zero direct/iframe selected Reimport, signed scored Boxer Play HIT, signed direct/iframe Boxer Test pixels and signed model/Worker checks. Derrick's same public HTTPS link served 0.0.140 until the later verified 0.0.141 cutover; both external relays returned exact signed HTML/entry JavaScript bytes and direct/iframe public Chromium loaded the actual 0.0.140 game with the two exact labels and 0% defaults. This signed 0.0.140 service remains running on loopback 4203; older 0.0.139, 0.0.138 and 0.0.137 remain on 4202, 4201 and 4200 for reversible rollback. These isolated fixtures never reprocessed Derrick's personal saved song library, and real physical strain/feel remains Derrick's playtest. No provisional knee assets are included.

## Previous public playtest (0.0.139 Boxing Section A, preserved on loopback 4202)

Downloaded songs now offers selected-song `Reimport` beside `Reimport All`. It safely replaces only the chosen BeatSaver song after the exact source version and all Standard charts are ready; a failed acquisition/conversion retains the old song and unrelated songs. Game Setup has `Minimum gap between same-hand punches (ms)` beside Guard spacing, accepting integers 0–2000 and defaulting to 0. It changes the next import or selected-song Reimport across all Standard difficulties, not stored charts immediately. Zero preserves existing Boxing chart identity; positive values constrain only same-hand emitted punches while Flow and the existing global punch interval remain unchanged. Direct and cross-origin iframe Chromium tests using hash-pinned BeatSaver `54510` passed on both the source graph and the actual signed build. The public HTTPS link served signed 0.0.139 until the later verified Section B cutover; this former public version remains untouched on loopback 4202. Its 55-file immutable private snapshot is `.tmp/boxing-a139-7c97c5e` (sidecar SHA-256 `afb4204c5bc286965227ed4d328beb536f7c90e74df182ebd6adc2caede722ee`); the signed private direct/iframe model-progress/browser checks and public direct/iframe connected game passed. Both external HTTPS relays returned the exact signed HTML and entry JavaScript bytes. The former signed 0.0.138 service remains running separately on loopback 4201 and old 0.0.137 on loopback 4200, with original snapshots unchanged for reversible rollback. No personal saved song was reprocessed by these isolated browser fixtures; real phone feel remains Derrick's decision.

## Previous public playtest (0.0.138, preserved on loopback 4201)

Flow and Boxing now use a fixed hit-time corpse fade: hold the struck note opaque for `150 ms`, fade it for `500 ms`, then remove it. The six old fade controls are hidden. Older saved values are normalized to the same fixed behavior; collider settings and note appearance distance are unchanged.

The playfield uses a new canonical single-piece glass track with four beat columns (boundaries `−2, −1, 0, 1, 2`), replacing the old three-column/three-segment geometry and its translucent joins. Transverse lines now follow the song's tempo-mapped quarter notes, including tempo changes and the portion of the track just past a beat's hit point. When a paused Test switches Flow ↔ Boxing and starts again, the entire selected chart is reloaded from song zero; the old paused run still keeps its future-only switch behavior. These changes passed direct/iframe connected Test restarts, scored Play/Test fades, native track pixels, and private signed CPU-game checks. This was the previous public HTTPS release and is preserved as signed `0.0.138` on localhost `4201`; earlier signed `0.0.137` remains running on localhost `4200`. Both original snapshots are untouched for reversible proxy rollback. Physical athlete timing, comfort, and appearance still need Derrick's playtest. The broad product-shell debug-camera export and intermittent mobile countdown screenshot remain separate follow-up Beads (`aerobeat-web-assembly-e797`, `aerobeat-web-assembly-hbkn`), not claimed green.

## Historical public corpse fade controls (0.0.137)

Game Setup now has independent **Flow corpse fade** and **Boxing corpse fade** controls. Each has **Use hit-time fade instead of original fade**, **Wait before fade (ms)**, and **Fade duration (ms)**. Both toggles default off, leaving the original offscreen/eviction fade unchanged; initial editable values are `150` ms wait and `500` ms fade. Enabling a timer holds hit corpses opaque for its wait, fades them linearly over its duration, then removes them. Zero duration removes them at the wait boundary. Finite nonnegative decimal values are accepted without an arbitrary maximum. Settings save independently and update the live renderer for scored Play and unranked Test when a genuine hit produces a corpse; Test's automatic feedback alone does not produce scored aftermath, so turn it off and use Test's hand input to try the fade. These settings do not change hit judgement or the existing author-default/athlete-override beat appearance distance. Derrick approved publication of signed 0.0.137 at the time; its original localhost service and exact snapshot remain preserved alongside 0.0.138 as earlier rollback points for the current public successor, and the separate signed 0.0.136 snapshot is also retained.

The 0.0.137 release was verified with connected and native GLB checks for optional ON/OFF timers. The current regression scripts now test the locked 0.0.138 settings instead: saved old values normalize on reload; no fade control remains in Game Setup; actual Flow and Boxing Play/Test hits still fade in native GLBs. The fixture substitutes content/input/audio devices but does not replace Derrick's physical timing and comfort playtest.

## Existing playtest controls (introduced in 0.0.136)

The signed public 0.0.136 Flow **Collider scale** resizes the actual scored saber and its **Show collider volume** outline, **not the note targets**. Scale `1` matches the solid blade's width (`0.024` world units times equipment pose scale), not the wider hilt (`0.03`) or fading visual glow (`0.045`). Its capsule centerline runs from the hilt at **Depth − (backward)** `0` to the visible tip at **Depth + (forward)** `1`; rounded caps extend a little beyond those endpoints. The outline follows the equipment's orientation and held pose and disappears on lost tracking. The four diagonal wrist corners point fully outward; straight edges and center keep their authored orientations.

Flow Scale, Depth + and Depth − now accept **any finite nonnegative value**, including `0`, `0.00001` and `9999999`, without arbitrary numeric bounds. Scale `0` disables scored saber contact. Both depths may be `0`, producing a radius-sized sphere when Scale is positive. The new Flow Scale default is `1`; previously saved custom values such as `0.5` remain unchanged, so set Scale to `1` if you want the solid-blade width. Note timing remains separate. Boxing Scale and depths are independent of Flow; other non-collider setup controls retain their existing limits. Release 0.0.130, which used a wider forgiving `.18` radius and scaled note targets instead, remains preserved as an immutable rollback.

**Test visibility corrected:** 0.0.132 draws a thin, contrasting edge on the actual Flow capsule, above the solid saber, at the **unchanged scored radius and endpoints**; Show off, Scale `0` and lost tracking still hide it. The previous public 0.0.131 scored collider had the right size but its Show overlay was almost imperceptible in Test. Signed Test direct and real cross-origin iframe runs at normal and phone-density resolutions showed the new edge with real saber assets; independently reviewed screenshots found it distinguishable against the normal environment. Signed scored Play hilt/tip checks and unchanged Boxer pixel behavior passed. Versions 0.0.134, 0.0.133, 0.0.132, 0.0.131 and 0.0.130 remain immutable rollback snapshots. Browser tests simulate measured poses, **not a physical-phone Play or Test verdict**. The broader DPR3 browser cadence gate is marginally red on this loaded host (Bead `aerobeat-web-assembly-18m5`); the full browser suite is not claimed green. The old signed-browser fixture that incorrectly expected loading prose instead of the visible model-progress bar was corrected for 0.0.138; the owning UI intentionally shows a compact, accessible native bar. Derrick still needs to judge live phone rotation and hit feel.

**Boxing depth corrected in public 0.0.133:** Both Boxer Depth + and Depth − accept finite nonnegative values without a preset maximum; `0` is allowed, defaults stay `1`/`3`, previously saved values remain, and Boxer Scale still used `.25..4` in that prior release. Signed scored Play confirmed native front `0.5` / rear `5` persisted, rendered a real glove volume and scored a hit in direct and embedded views; the same test failed on 0.0.132 because the edited value reverted. Derrick still needs to judge real Boxing collision feel. Very large rear depth can exceed the audio clock's real 24-hour duration capacity for scored Play; accepting a saved number does not make an impossible Play timeline representable.

**Boxing Scale and Show corrected in public 0.0.134:** Boxing Scale joins its depths in accepting finite nonnegative values without an arbitrary field cap. `0` disables scored glove contact and Show; positive Scale retains the existing Boxer target-footprint behavior and does **not** resize the glove GLB or change Flow. Boxer Show keeps its translucent scored cuboid and adds a thin charcoal 12-edge wire in the same overlaid visual style as the Flow saber outline, hidden when Show is off or tracking is lost. Independent signed Boxer Play checks found native Scale `5` saved and scored in direct and embedded views, with Scale `0` producing no Show pixels or hit. The same Scale `5` test failed on signed 0.0.133 because the edited value reverted. Derrick approved the public switch after independent QA; physical-phone Boxing feel remains his playtest verdict.

**Boxing Test beat visibility corrected in public 0.0.135:** Derrick found that in public 0.0.134 Boxing **Test**, the new charcoal Show wire can draw across and darken a passing beat when it overlaps a glove. Signed 0.0.134 reproduced the beat's blue center fading from `[33,129,239]` with the wire off to `[23,82,150]` with it on at the crossing; signed 0.0.133 did not. The public successor puts only the Boxer wire behind World beat models, retaining its 12-edge cuboid, Show fill, scored bounds, Scale settings and Flow behavior. A dedicated actual Test beat-through-glove browser check now catches the old bug: signed 0.0.135 kept the beat's blue center `[33,129,239]` with Show wire on or off in direct and real cross-origin iframe Test. Independent signed QA passed, Derrick approved the public switch, and both HTTPS relays served exact signed bytes. The wire may be masked by a beat in front so the beat remains readable; it stays outlined elsewhere. Real phone visual feel still needs Derrick's judgment.

**Public 0.0.136 after Derrick's direct release approval:** Derrick observed Boxing Test marking a still-visible note as MISS. On the frozen signed 0.0.135 build, a blue beat at canvas `(290,338)` turned gray with red MISS at `(289,339)` exactly 541 ms after center; the Boxing camera pose remained its established height 2, depth 5, pitch −5. Both automatic preview and genuine right-hand Test judgement used the short song-time rear-depth deadline. Source 0.0.136 gives unhit Flow and Boxing Test notes the existing offscreen-safe 1000 ms minimum used for Play, while retaining independent hit contact and preserving Play, guards and bombs. New native Test equipment defaults are Show hand equipment ON and mouse/touch Right; automatic feedback still starts ON and may be turned off for real Test scoring. The 0.0.136 source replaces Boxer scored/Show's axis-aligned target-scaled cuboid with a glove-oriented flat-ended cylinder: Scale 1 matches the real fist, Depth +1 covers its back-to-front length, Depth −0 begins at its back face. Flow's requested defaults are Scale 1, Depth +1 and Depth −0 (forward was 1.5 in the previous public setup); exact previous default-looking saved configurations migrate once, while later explicit values persist. All collider Scale and depth values remain finite nonnegative without arbitrary numeric caps; Scale 0 disables contact. Owner unit/browser and assembly source browser checks pass: direct/cross-origin Test note clearance in synthetic and genuine judgement, Flow and Boxing controls, real scored glove/guard pixels across phone and desktop sizes, Show-on/off and beat contrast. A clean, privately signed 0.0.136 snapshot is `.tmp/friend-game-boxer-cylinder-136-cbd5c21` (55 assets; sidecar SHA-256 `891869976aa41bb35b81838fc6d621045f4afc9bf4032d82f56382edda7f1520`). Its 55 served bytes/CSP, native direct/cross-origin Test timing and defaults, scored Boxer cylinder on desktop/phone, Flow Play/Test and Boxing note-over-outline pass; independent QA verified Test/defaults and the signed-byte boundary. Derrick explicitly approved publication in a direct message. The existing managed public game service and HTTPS route serve the signed 0.0.136 bytes; frozen signed 0.0.135 remains an immediate rollback. The deterministic browser checks do not establish physical-phone feel or tracking.

## Public API

Assembly keeps provider obstacle geometry, normalized gameplay geometry, intervals, masks, and calibrated checkpoint evidence inside the private content→gameplay→renderer service graph. The obstacles in the DDR song map appear in the top row, and extend down to the bottom row. Boxing projections render the canonical continuous wall without exporting obstacle/body evidence through snapshots, events, iframe messages, telemetry, or persistence; Semantic Track remains action-only, Spatial Grid remains action-plus-instantaneous nose-safe checkpoint, and Test remains unranked.

Each connected game exposes serializable `getSnapshot()` state and these direct commands:

- `configure(options)`
- `start()`, `pause(reason?)`, `resume()`, `stop()`, `reset()`
- `selectContent(source)`, `selectVariant(variantId, modifierIds?)`
- `browseBeatSaver(query)`, `importBeatSaver(map, version, options)`
- `importLocalZip(blobOrBytes, options)`, `cancelImport()`, `deletePackage(handle)`

Whole-version imports author every exact `Standard` difficulty sequentially into unchanged one-difficulty v1 packages, then commit one atomic downloaded-song collection with content-addressed shared audio. Compact remote rows own Preview/Stop, Version, and Download only. A downloaded collection owns one song radio plus singleton/static or multi/native Difficulty, selected-difficulty Preview/Stop and Export, and whole-collection Delete. Selected-song `Reimport` beside `Reimport All` uses private persisted BeatSaver map/version identity and atomically replaces only that collection after complete conversion; unsupported sources leave the button visible and disabled. Difficulty changes use a serial generation-bound latest-wins drain; presenter truth follows the desired collection/package, preview waits for that exact package generation, and equivalent Flow and experimental Boxing presentation plus requested runtime modifiers are retained only for an explicit reload of the same package; cross-package selection, first load, import, and reimport always default to exact Flow (the `flow_colliders_v1` ruleset) with no prior-package modifiers. Assembly serializes every content, downloaded-library, variant, Gameplay, import, delete, Start, and Test intent through one connection-owned lifecycle drain. A Start/Test action therefore runs only after every earlier selection has fully loaded and configured its exact content, and every continuation after an async boundary verifies both its active lifecycle owner and action generation before touching configuration, session, media, or UI state. A later Gameplay selection remains a legitimate ordered mid-run selection; cancellation, disconnect, destroy, and reconnect invalidate old owners rather than suppressing cues or relying on `futureOnly` as a race workaround.

Game Setup is mutable local runtime state, not song-package identity. Its strict v3 record defaults the 4 × 3 grid hidden and owns one exclusive guidance mode (`off`, bounded whole-song beat-grid bands, or bounded target-arrival bands), measured Nose camera parallax, an opt-in spawn override, camera ranges, and bounded Flow Collider timing/radius/direction tuning. Exact v2 migration is atomic, forces the grid hidden once, discards the deleted arrival-number and halo fields, and maps only the prior ribbon preference to target-arrival guidance. Same-origin cross-tab setup synchronization accepts genuine branded `StorageEvent` values or exact own-enumerable data-descriptor envelopes only; custom prototypes and accessors are ignored without getter invocation. Every accepted setup change and Start/Test action is ordered by the lifecycle FIFO; each fresh run locks its setup and scoring identity. Beat Saber reaction time remains the direct private default at `.006` world units per millisecond unless spawn override is enabled. Target-arrival grouping uses opaque private same-timestamp identities without ordinals; hazards never receive guidance identity. Eligible camera-backed Play uses always-on Nose parallax with fixed X/Y travel of `1.1` world units and `3` world units/second speed caps. Neither the former enable checkbox nor the vertical numeric control appears in Game Setup; the nose marker remains independently configurable. Newly converted Boxing guards always keep left/right roles on their matching player sides. Signed older packages with opposite-hand guard evidence remain listable/exportable/deletable but require verified-source reimport to play; their hash-bound bytes are never silently rewritten. Strict legacy v2/v3 setup reads, direct updates, and cross-tab synchronization normalize old off/custom camera settings to enabled and `1.1` on both axes while preserving unrelated settings. The normal `npm run test:browser` gate checks fixed X/Y and stale recentering in real scored Boxing Play: `scripts/validate-scored-play-parallax-pixels.js` asserts pinned guard/glove framebuffer pixels, native saved/run-locked setup, and measured nose input in direct and genuine cross-origin phone-sized frames. This browser proof does not replace a physical camera/phone retest. It accepts only current measured samples younger than 150 ms and sends the renderer only normalized deflection plus bounded camera configuration. Raw pose, coordinates, segments, vectors, contact/calibration evidence, guidance timestamps, and target-group identities never enter public snapshots, events, telemetry, iframe messages, diagnostics, or score persistence.

Boxing **Show Collider Volume** draws the wrist-following, fixed world-Z flat-ended cylinder used by scored glove contact, independently of the rotating glove artwork; the authored note keeps its fixed target footprint. Scored Play shows a readable run-locked `Scored glove cylinder` label with scale, front depth, and rear depth while the volume is on. The normal browser gate checks all three values, real GLB pixels, and scale/front score-boundary contrasts across landscape and phone-sized direct/iframe views in `scripts/validate-scored-boxing-collider-volume-pixels.js`; `scripts/validate-scored-guard-glove-contact-pixels.js` checks same-side front/back/side paired-guard GLB contact, swapped-wrist misses, and real shield/glove pixels against actual Play judgements and score. Allowed rear depths do not change punch timing because the existing one-second punch grace dominates; changing this needs a separate scoring-design decision. Neither browser check proves physical-device or exact-song acceptance.

The drawer exposes separate `Start` and unranked `Test` actions only for the exact selected downloaded package. `Start` acquires camera/audio and enters the existing calibration/countdown path. `Test` starts that package at song time zero with audio only—no camera, CV, production calibration, countdown, persistence, ranking, or history. Automatic feedback defaults on and remains a deterministic renderer-only GREAT/MISS projection with zero gameplay truth. With automatic feedback off, equipment visible, and one mouse hand active, strict synthetic measured evidence enters the unchanged production Flow/Boxing collider path; real unranked/local-only judgements, score, combo, and aftermath become truthful public session output without persisting. Visual Test alone enables the PlayCanvas free-fly camera for fine and coarse pointers: desktop right-click toggles captured mouse look with Escape/second-right-click exit and held `WASD`/`Q`/`E` movement; touch uses a bounded two-finger capture toggle and captured one-finger look. A compact accessible DOM panel provides held Forward/Back/Left/Right/Up/Down controls, Normal/Boost, bounded capture/speed state, Reset, and Test-only `Load camera pose` / `Export camera pose` actions. Load is available only from a trusted child-local activation: a hidden `.json,application/json` picker reads at most 16 KiB with fatal UTF-8 decoding, passes unknown JSON through strict renderer authority, releases capture/movement before apply, and discards stale picker/read/apply results after session or connection changes. Export captures the exact active renderer pose and downloads deterministic `aerobeat-gameplay-camera-pose.v1.json` (`application/json`) through a revoked object URL. Neither path uses storage, snapshots, events, telemetry, bridge payloads, upload, or persistence; a loaded pose changes only the live Visual Test camera and can be fine-tuned and re-exported. Scored Play remains fixed-camera, while menu-open, pause, hidden, detach, and destroy release every camera intent and capture. A bottom safe-area-aware Test-only transport consumes only `{active,playing,currentMs,durationMs,musicVolume,soundVolume}` scalars and provides Play/Pause, live forward/backward scrubbing, and an accessible two-slider Music/Sound popover. One strict origin-local `aerobeat.audio-mix.v1` pair synchronizes connected same-document and same-origin instances, applies Music through the audio gain bus in both Test and scored Play, reserves Sound for the SFX bus, and never enters public game snapshots or iframe events. Its generation-bound queue awaits audio Play, serializes Pause before coalesced Seek, synchronizes the paused gameplay clock, renders immediately, and remains paused after scrubbing; scored Play never accepts its rewind intents. Opening the menu pauses either mode; closing it resumes Test directly, while Play requires fresh calibration/countdown. A new explicit Start or Test invalidates the prior session generation and restarts the current song/difficulty/mode at zero. The downloaded-selection gate is UI-only. Legacy host `start` with `payload:null` remains Play-compatible, and exact host starts use `aerobeat/gameplay_session_start` v1 with `purpose:"play"` or `purpose:"visual_test"` while preserving the externally configured direct-host path.
- `setTheme(theme)`, `setThemeKit(kit)` (gameplay colours and VR floor, below)
- `selectPrototypeProfile(profileId)`, `importPrototypeProfiles(bundle)`, `exportPrototypeProfiles()`, `resetPrototypeProfiles()`
- `enterFullscreen()`, `exitFullscreen()`
- `injectCameraStream(stream, options)` for direct embeds only
- `executeCommand(command)` for the versioned host contract
- `destroy()`

**Theme colours (`setThemeKit(kit)`).** Notes, arrows and equipment always keep AeroBeat's shapes; their left/right colours and the playfield (track) colour come from the active theme, never from the song, in webcam and VR play alike. `game.setThemeKit(kit)` takes a theme kit (an `aerobeat/theme_kit` v1 manifest, such as a theme's `theme.json`) or `null`. It reads only the kit's `gameplay` block (note and playfield colours, sent to `renderer.setGameplayTheme`) and its `floor` block (radius, top height and the north track join, sent to `renderer.setXrFloor` so the VR track runs onto the theme floor). Only those two blocks are checked, with the contract's `#RRGGBB` rule and floor limits; a kit that fails them throws `TypeError` and changes nothing, and art or budget problems elsewhere in the manifest never block the colours. With no kit, or after `setThemeKit(null)`, the game uses frutiger-aero (left `#1C9BE8`, right `#7CD43A`, playfield `#E8F6FF`, floor radius 1 m at height 0, track join 1.2 m wide). The kit may be set before the element connects and is reapplied whenever the game builds a new renderer; `configure({ themeKit })` does the same, and `game.themeKitId` names the active kit. The mapping lives in `src/theme-kit-gameplay.js` (tests: `test/theme-kit-gameplay.test.js`).

Events use the composed `aero-game-event` event and the finalized `aerobeat/game_event` v1 record. Public snapshots contain bounded plain telemetry only—never ZIP/audio bytes, `Blob`, `File`, `MediaStream`, tracks, `VideoFrame`, pixels, frames, or screenshots.

## Per-instance graph

Every connection creates isolated BeatSaver vendor, browser authoring Worker/IndexedDB, content runtime, video, CV, calibrated input, Web Audio clock, gameplay coordinator, PlayCanvas renderer, and UI presenter instances. Normal rendering uses the renderer package's pinned local GLBs; assembly has no production gameplay-icon atlas import, rasterization, fetch/upload, restart, or atlas lifecycle and no `@aerobeat/branding` dependency. Renderer-owned explicit fallback APIs remain available for loader/context failures. Assembly consumes the content runtime's private render-event projection: dynamic Flow notes and Boxing punches use the same effective song left/right colors, while paired guards use fixed left/right hand-role fills without accepting private note appearance overrides, and bombs and obstacle/wall/body cues retain fixed renderer roles; no palette value enters public snapshots, events, telemetry or scoring. Canonical directional/directionless and punch models retain their authored white structural outlines around the dynamic fill. Their exact row-major top-left 4×3 semantics use one equal world unit per X/Y cell, with square inset cell faces and calibrated markers sharing the same 4×3 outer bounds, while world Z derives directly from the external song timeline; authoritative before/after timing bounds remain available, but current Flow/Boxing runs supply collider settings and use spatial visible=hittable colliders instead of the old red/yellow/green bad-timing area. Only settings-absent legacy compatibility renders variable-count timing tiles clipped directly onto each canonical presentation lane; no legacy timing slab or ring is used. Flow v2 obstacles route exact source lane/layer geometry plus derived mask and authoritative resolved interval truth. One continuous wall preserves above-grid height, applies one outer inset without internal seams, and scales in Z across exact endpoints with no minimum-depth distortion. Contact joins separate obstacle outcomes for a bounded red/white pulse; it never emits synthetic or real GREAT/Miss. Public snapshots and iframe messages expose only aggregate obstacle result counts and the current obstacle accessibility mode, never pose coordinates, frame/calibration IDs, trajectories, contact episodes, or outcome arrays. Flow bombs project truthfully as neutral, non-scoring bomb visuals only for authored placements `0..11` in the same bounded approach/visibility window as unresolved visuals; they never receive judgement or feedback. Invalid bomb placements, arcs, and bursts are explicitly omitted—not misprojected as Boxing punches. Real hit/miss feedback joins only non-shadow gameplay judgements by event ID and begins at each judgement's committed timeline position; GREAT adds the renderer-owned `100 ms` white pulse and `1.0→1.25` scale while both outcomes share the `350 ms` fade. Stable canvas/video/presenter nodes survive ordinary state updates. A `ResizeObserver` measures the actual component content box and passes CSS width, CSS height, and current DPR to the renderer. During countdown and active play, the canvas redraws exactly three current calibrated athlete-space cursors—nose, left wrist, and right wrist—after every gameplay frame. They map through assembly’s canonical normalized 4×3 projection without a second mirror, and disappear on the next clear for invalid confidence, tracking loss, menu pause, source invalidation, or lifecycle teardown; raw camera landmarks and skeleton connections are never used for this overlay.

Assembly passes the calibrated marker request as `sizeCssPx: 32` in both direct and iframe-hosted graphs. A raw-framebuffer/live-video comparative oracle over `18/24/28/32/36` CSS px selected the smallest objective automated PASS at `32`; the renderer converts that request at the active camera/DPR and applies marker-only lighting-independent charcoal/white/tint contrast while tinting only `mat/tint_base`. Derrick's physical retest remains the final visibility authority. Hits retain the exact `80 ms` removal and white right-timing flash. Unresolved beats continue canonical timestamp-derived travel through and beyond the crossing for the bounded late window; committed same-ID misses atomically turn gray without restarting that travel and retain their real GLB plus `Miss` feedback for the full `[commit, commit + 350 ms)` interval, then expire once at the exact boundary. A late gray model may leave the default camera's frame while its feedback remains visible; an in-game camera adjustment restores its projection without changing scoring. World feedback uses deterministic `42 px` / nine-cycle shake for Miss and `48 px` / `0.20` bounce for Great. Real note, wall, and equipment GLBs cast native directional soft shadows onto one floor receiver; there are no synthetic beat, wall, or equipment shadow meshes and no extra collision, scoring, event, privacy, or persistence identity. Render ordering preserves the photosphere, native shadow receiver, opaque world and targets, then translucent tracks/walls/feedback; configured Flow/Boxing runs have no legacy timing tiles.

### Owned photosphere runtime catalog

The versioned `assets/environments/` payload contains an ordered catalog of eight AeroBeat-controlled RGB `4096 × 2048` equirectangular JPEGs, each with one exact JSON default config and one rights/source manifest (24 files total) from clean environment commit `c8fedde5a940c93b6e4d9fa35d5eba43ca3e6e23`. Assembly is pinned to renderer commit/tree `c30845fa6bdb1826ab0b972e09aaa1660ddc9918` / `4829cd9a439d6e9efa983c120e00ab27edad5298`, gameplay package commit/tree `7fc290fd66fc2deb1aca62c5f2448d316e30a9e7` / `b3e2a3875fcb2fa6302a73f27a47dcde1ceb2282`, gameplay asset release commit/tree `a157d930a07e971ae905a51fdf613b6e7af9e7d2` / `d027617131fe2e291e451c5414169c52a6a5b867`, final asset audit commit/tree `a157d930a07e971ae905a51fdf613b6e7af9e7d2` / `d027617131fe2e291e451c5414169c52a6a5b867`, exact immutable gameplay `0.0.11` raw tree `af911e693622e5f21aa1f2c6f3321fb6541ed312`, inventory `e65571211e7a5a44224c378dbb654afd56263dc37f427a9b3f0af6453a6f1d23`, and proof `0c194b1a8f290cfe387ee34154199cc0758ace8baf9b60fa4a3beb5bdddf4227`. `npm run sync:environment-assets` copies only that catalog-derived inventory, and `npm run verify:environment-assets` fails closed on source commit, catalog identity/order, file membership, bytes, or hashes. Alpine River Valley is the default. Snow Mountain with Lake and Igloo Toon are labeled as comparisons with source artifacts rather than represented as artifact-free conversions.

Visual Test exposes one private per-instance **Test presentation** fieldset. Its single strict v1 JSON owns bounce lead/height/apex/easings, bounded normal far-spawn distance, optional elevated sky-prelude height/duration/easing, and Boxing Lanes center separation. Exact Flow notes, all six Boxing punches, and both shields use canonical authored timing to derive private absolute timestamps: sky prelude joins the canonical lane exactly at the normal far-spawn boundary, the visible-boundary-clamped bounce remains additive, and every target lands at base Y/world Z zero on authoritative hit. Boxing separation is applied consistently to targets, full-height walls, and shadows, plus timing tiles only in settings-absent legacy compatibility, without changing lane width or timing/scoring truth. Bombs, walls, squat/weave checkpoints, shadows, static surfaces, feedback, environment, and cursors never bounce. Strict Reset/Load/Save remains trusted-child-local, fatal-UTF-8, 16-KiB bounded, deterministic, atomic, generation/session/graph/purpose/lifecycle owned, memory-only, and absent from snapshots, events, messages, storage, packages, hashes, telemetry, and network. UI fields enter only through the renderer's primitive constructor; file text enters only through its strict parser; arbitrary objects, Proxies, accessors, clones, forged brands, and cross-realm lookalikes reject without property inspection.

Visual Test exposes the private per-instance environment authoring controls. The eight-entry selector retains one live config per environment with bounded position X/Y/Z, pitch/yaw/roll, and uniform **Sphere radius scale** controls. Config load/save uses strict schema `aerobeat/environment_asset_config` version 1 JSON, a 16 KiB local limit, deterministic `<id>.environment-config.v1.json` bytes, trusted local activation, and no storage, public snapshot/event/message, upload, or telemetry surface. Every switch applies its remembered transform before selecting the asset. Computed Camera composition hides the current environment behind retained mirrored video; Aero restores that same selection/config without mutating the stored background preference or retaining an eight-texture cache. Disconnect/reconnect and separate elements receive fresh independent defaults, pickers, collapse state, and renderer ownership.

Visual Test also exposes private grouped equipment controls for Flow hand transforms and four saber edges plus Boxing hand transforms and glove states. Canonical `aerobeat/equipment_config` version 4 gives each hand an independent XYZ `rotationEulerDeg`, each Flow edge a gameplay `headingDeg` plus XYZ `localRotationEulerDeg`, and each Boxing state an XYZ `rotationEulerDeg`; the obsolete authored center is absent. Both Flow hands default to scale `2`; both Boxing hands default to `0.75`; scale is bounded to `[0.1,4]`, and angles canonicalize to `[-180,180)`. Accepted number/easing changes validate atomically, compute a strict SHA-256 identity from the contracts-owned canonical v4 envelope at one async boundary, reset pose/evidence trackers, and reseed active Visual Test scoring without changing transport state; there is no Apply step or editable YAML surface. Reset and deterministic Export YAML always emit one complete v4 record. The parser/bake boundary alone may migrate a complete strict v2 or v3 record or wholly legacy unversioned `rotationZDeg`/`rotationDeg` document; runtime validation accepts canonical v4 only. Flow uses a square-radial four-edge field that blends complete heading-plus-local-XYZ perimeter quaternions, then shortest-path slerps from identity by `smoothstep(0,1,r)` where `r` is normalized square radius. Exact center is the neutral per-hand base with no retained history or role bootstrap; orientation saturates at the square while finite positions remain truthful and unbounded. Flow orientation is the stateless position-defined field on every frame, so continuously moving paths are cadence-independent; Boxing state transitions retain fixed-endpoint shortest-path quaternion slerp and reset behavior. A Test equipment preview toggle defaults off and, when enabled, feeds two deterministic wrists through one frozen canonical resolved-pose frame shared by gameplay and renderer. While automatic feedback remains on or mouse control is off, those wrists stay presentation-only. Under explicit production-judgement authority, strict epoch/source/frame/calibration evidence for both wrists drives the production collider; off-grid evidence preserves exact `x`/`y`/`rawX`/`rawY` with `cell:null` and `subcell:null`, while pointer coordinates, evidence, config, Euler values, poses, and camera state remain absent from snapshots, events, telemetry, storage, input/CV services, and iframe messages.

`AeroGameMediaLeaseCoordinator` is the sole process-wide policy object. Exactly one game owns the requested resource subset: audio-only for Test or camera+audio for Play. Transfer or same-owner resource changes pause the previous ownership before activating the next; callback context and public lease snapshots preserve the exact canonical subset. Resources remain in their domain services and host-owned streams are never stopped by transfer or teardown.

Hidden documents pause gameplay, audio and CV inference while retaining the camera. A visible active lease owner restarts inference through a frozen countdown/calibration gate. Initial and recovery countdowns use exactly one high-contrast DOM cue in ordered full-dwell `3`, `2`, `1`; the cue takes precedence over calibration-release copy once countdown begins. Recovery cannot enter or advance countdown until asynchronous audio pause and seek have truthfully frozen the audio clock at the coordinator timeline, and audio starts only after gameplay enters `playing`. Camera source/mirror/aspect generation changes explicitly invalidate session calibration.

## Locked production CV

Production startup has one route:

- MediaPipe Pose Landmarker Lite float16 `/1/`
- `@mediapipe/tasks-vision` `1.0.1`
- CPU-WASM in the dedicated MediaPipe Worker
- detection/presence/tracking thresholds `0.4 / 0.5 / 0.3` (tm4m threshold split)
- Fast tracking
- Direct full input, no resize
- measured/current gameplay input
- 15fps inference submission ceiling

Assembly has no backend/provider selector, no replay/provider fallback, and does not route prediction into production gameplay. Camera-permission, model-load, runtime/execution-identity, and tracking-freshness failures fail closed rather than changing provider or fabricating pose input. Release proof rejects MoveNet, TensorFlow pose, ONNX Runtime, and ONNX model assets. CV uses the pinned CPU-WASM MediaPipe worker with one transferable `VideoFrame` in flight, exact capture timestamps, admission-before-transfer latest-wins behavior, and vendor-guaranteed accepted/rejected frame closure; inference remains independently capped at 15fps while gameplay clocks, target projection, and caller-owned PlayCanvas rendering advance on the browser display cadence. Resolved events are pre-sorted once per exact content-array identity and projected from byte/order-parity-proven timeline and interval windows. Each production display opportunity stages gameplay plus current or empty cursors before one manual PlayCanvas tick, so stale pooled markers clear without a second scene render. Bounded cadence telemetry reports aggregate display/input/presenter counts and rates without exposing pose frames or media. A separate local profile-only rolling recorder retains at most 512 scalar samples for display interval p50/p95/max and missed-vsync count, MediaPipe runtime/end-to-end and pose-age aggregates, renderer CPU, and sanitized camera width/height/FPS; it is never included in public snapshots, events, persistence, or iframe messages.

### Private physical-phone Play tracking diagnostic

`phone-play-cv-test.html` is a separately built private test page around the **real** `<aero-game>` camera-backed Play session, not the CV-idle Test or isolated four-mode phone benchmark. With a selected imported chart and successful calibration, its user-triggered recorder warms for 3 seconds, then measures Play for 60 seconds. The local JSON download contains bounded scalar rates for actual scene draws, video frames with distinct presentation media times observed at the HTML video element (not verified distinct sensor acquisitions), CV submissions/outputs/busy drops, consumed fresh poses, processed/valid/held equipment pairs, inference and adapter estimate durations, and pose age. Camera width/height/configured FPS are included without device identity. Pose age is sampled per displayed scene frame, including held poses, from when CV admits that pose; it is not sensor-capture-to-screen latency or a per-unique-pose distribution. A CV submission may reuse an unchanged camera image, so submissions are not synonymous with distinct captured frames. `?preview=1` runs only 0.5-second warmup and 4-second QA measurement; its report is always marked **invalid as sustained phone evidence**. Development pages without a verified bundle sidecar are likewise marked invalid.

`npm run build:phone-play-cv` requires a clean committed assembly plus its exact 14 linked source repos, builds to `dist-phone-play-cv`, and writes a SHA-256 sidecar covering all output files. `npm run test:phone-play-cv-browser` is the separate already-served browser gate; it requires `AEROBEAT_PLAY_CV_QA_URL` pointing to that exact preview. This diagnostic never alters the existing camera provider, 15 FPS CV ceiling, scoring, release build, old previews, public snapshots/events, iframe messages, or storage. A browser fake-camera pass is fixture evidence; only a report from a physical phone on the intended chart can diagnose the observed Play tracking lag. The plan is `.plans/2026-10-14-phone-play-cv-throughput-diagnostic.md`. Derrick's valid 60-second Play JSON measured 6.883 Worker poses/s versus 43.933 scene draws/s; the physical diagnosis Bead `aerobeat-web-assembly-uexs` remains open for a controlled camera+CV-only phone comparison before choosing a correction.

### Separate camera + CV marker baseline (private phone comparison)

`phone-cv-marker-baseline.html` is Derrick's requested **camera and native CV markers only** comparison to the valid 60-second physical Play report: 27.283 distinct video-element media times/s, 6.883 real Worker poses/s, 107.1ms median MediaPipe inference, and 43.933 full-Play scene draws/s. It uses the same camera constraints, pinned CPU-WASM Pose Landmarker Lite Worker, production 15/s ceiling and native input calibration, but deliberately does not instantiate `<aero-game>`, PlayCanvas, chart, audio, environment, effects or scorer. Small local wrist/nose marker dots over the mirrored camera are not scored game equipment meshes. Its JSON has a distinct `camera_cv_marker_baseline` purpose; camera frame counts refer to distinct video-element presentation media times, not proven distinct sensor images. Marker presentation rAF is **not Play scene FPS**. Valid marker counts require native calibration, visible genuine Worker-measured wrist/nose landmarks and actual on-screen dots; a 60-second window with none is invalid. Pose age starts at CV admission and is sampled on visible-valid or held marker presentation opportunities, not end-to-end sensor latency.

The signed **CPU control** was originally served within Derrick's Tailnet at `https://derrick-legion-go-8apu1.tail613fcb.ts.net:8455/phone-cv-marker-baseline.html`; its source c67b1e5, full asset sidecar SHA `27aa5512dad3ac7df33a7ef704653a04b18a99f2f0deeb6c5e83aa584fa821aa` and Derrick's physical JSON remain frozen for comparison. The signed fixed-tick GPU experiment first replaced **only this private 8455 route** after independent QA; the new signed after-result GPU scheduling comparison now serves there after its own audit. Both old CPU and fixed-tick GPU bundles/servers remain frozen on loopback for controlled rollback. Check the page's visible label and downloaded report purpose/build stamp rather than assuming the URL implies a delegate or scheduler. The old private Play test remains at port `8454`. On the **physical phone**, open the camera-only URL without `?preview=1`, allow the camera, face the lens, hold a T-pose until the page says **Ready**, then lower your arms but keep nose and both wrists visible. Tap **Measure (60 seconds)**, keep the phone orientation and page in the foreground for the 3-second warmup and complete 60-second capture, and tap **Download private JSON**. Send that one JSON file; if the page says invalid, download it anyway and say what was visible. Do not substitute a browser checkerboard or QA preview for a physical run, and preferably use comparable phone temperature/lighting to the previous Play run.

`npm run build:phone-cv-marker` requires a clean committed assembly plus the exact 14 linked source repos and emits a separate bundle with a complete SHA-256 sidecar. `AEROBEAT_CV_MARKER_QA_URL=<already-served exact URL ending ?preview=1> npm run test:phone-cv-marker-browser` checks full served-byte parity and direct/genuine cross-origin real Worker journeys. QA-only synthetic native calibration and a separately labeled test-only CSS overlay stimulus prove wiring/geometry on a checkerboard with **zero real wrist/nose detections**; the short outer report is always invalid as phone evidence. This page has no uploads, gameplay changes, release/Funnel route or public state. The physical root-cause Bead `aerobeat-web-assembly-uexs` remains open until Derrick's real baseline report permits a cause-specific comparison. Plan: `.plans/2026-10-14-camera-cv-marker-baseline.md`.

### Public friends' CPU-only camera/CV baseline (separate signed build)

Derrick consented to an indefinitely available no-login [friend camera/CV test page](https://derrick-legion-go-8apu1.tail613fcb.ts.net:10000/phone-cv-marker-baseline.html) on dedicated public HTTPS port `10000`. Friends **do not need Tailnet**, but anyone with the link can open this isolated static test while this host, Tailscale and managed preview are online. It is the frozen **CPU-WASM** camera/marker baseline (`c67b1e5`, 12 assets, sidecar SHA-256 `27aa5512dad3ac7df33a7ef704653a04b18a99f2f0deeb6c5e83aa584fa821aa`), **not** the GPU game or the paced GPU marker. Exact signed HTML/model/Worker/WASM assets, strict same-origin CSP and direct/iframe Worker QA passed on HTTPS10000; public DNS and verified-TLS transfers through both public relay IPs passed, though an independent off-Tailnet friend phone has not yet been tested. The runtime is ~40 MB and Tailscale Funnel can be slow: one 11.7 MB WASM took 41 seconds via relay, so allow several minutes on first load.

On a friend's phone: open the link in a modern browser, permit the camera, stand back for T-pose calibration, then start the ordinary **3-second warmup + 60-second** measurement. Download and send Derrick the bounded aggregate JSON **even if invalid**, and optionally tell him phone model/OS/browser separately; the page makes no upload. Do **not** use `?preview=1` for physical evidence. A missing DNS/link, blocked nonstandard port or permission error should be reported rather than silently substituted with a private game URL. There is **no automatic expiry**; Derrick can ask us to turn off *only* this Funnel port when finished. Plan: `.plans/2026-10-14-friend-phone-cv-baseline.md`.

### Public friends' normal CPU game (separate signed build)

[Play the full AeroBeat game](https://derrick-legion-go-8apu1.tail613fcb.ts.net/) on HTTPS443. This is the current normal `<aero-game>` with the CPU-WASM pose Worker, gameplay, music library, scored Play and BeatSaver; it is **not** the camera-only tester on HTTPS10000, the private GPU experiment, or the JSON diagnostic/downloader. Anyone with the link can open it without Tailnet or a login while this host and its Tailscale Funnel are online. Search and download a BeatSaver map or choose a local chart ZIP, tap **Start**, allow camera access, stand back so your nose and wrists are visible, and hold a T-pose until calibration completes. Camera/pose data stays in the browser; BeatSaver browsing and chart/audio requests contact its approved external API/CDN hosts. Friends can send feedback or a screenshot, but no JSON is required or uploaded by this build.

The current public **0.0.130 Flow playtest** is the immutable signed 55-file snapshot `.tmp/friend-game-flow-capsule-130-0c8dfe3` (manifest SHA-256 `7b546b5e127d61b903ab9a07cd06a2187919a7cd0bb4398419858b2ed323917f`), built from clean assembly source `0c8dfe3` with renderer `58e36e0`. It corrects the long stretched ends of the visible Flow hit area while keeping its wider, forgiving scoring and keeping Collider Scale separate. The unchanged HTTPS443 Funnel points to `aerobeat-public-game.service` on localhost4200; both public relays returned the exact signed HTML and JavaScript bytes. Signed direct/cross-origin iframe scored Play checked the **rendered mesh's size**, orientation and radius against scoring, Great/Almost/Miss and lost wrists; independently reviewed before/after browser images and the actual signed frames show the corrected rounded hit area around the bright blade. A live public mobile-sized browser loaded the real GLBs and imported/played a chart in Test. Physical-phone appearance and scored body feel still require Derrick's retest. Previous signed 0.0.129 `.tmp/friend-game-flow-129-e6c5008` and 0.0.128 `.tmp/friend-game-model-only-1ac241b` remain for rollback. Separately, the unrelated HTTPS10000 camera tester was already returning 502 before this release because its existing backend at localhost4195 was unavailable; its Funnel route was not changed. Follow-up Bead `aerobeat-web-assembly-pt0j` tracks that outage.

The earlier signed CPU build pinned clean assembly source `fcb5ab0` and fourteen linked repositories (foreground Start/Test UI `9468907`); its **55 assets / 61,070,176 original bytes** have SHA-256/size records in an unpublished sidecar (SHA-256 `cf7f94d503887ab63d0655dce15e734ab9d2c90eafbeb448a31b797d5988af8a`). Only exact signed game assets are served; source, private sidecar and diagnostics return 404. Signed static/byte/CSP tests and direct/cross-origin fake-camera browser QA of all 55 served assets, BeatSaver/local ZIP and the real CPU Worker passed. The project browser gate specifically delayed the local pose WASM **6 seconds and 35 seconds**: Play showed preparation next to Start/Test, a Test tap truthfully showed **queued** until the Worker's assets finished, and Test then began in order with audio. Compressible files are sent as Brotli only when the browser accepts it; otherwise original signed bytes are returned. Verified-TLS public transfers through both Funnel relays decoded to the same signed hashes: the 11.8 MB CPU WASM took **16–20 seconds** over 3.12 MB of wire bytes, and the 5.8 MB Lite model took **20–24 seconds** over 4.97 MB, in separate measurements. Times vary by connection; first Play may still spend tens of seconds loading the tracker, then requires T-pose calibration before song playback. The signed fake-camera game QA does **not** prove physical Android phone performance or scored body contact. Derrick's **Moto G Power 2024** and a friend's **Pixel 7a** (both Chrome) now load the game; the Pixel 7a has a higher frame rate but tracking still feels delayed, and the phone display is too small to read easily from full-body camera distance (portrait helps only somewhat). Derrick confirms songs played as expected after the initial load, which took less than a minute; he did not give per-phone stage times or evidence of accurate body scoring. The foreground loading copy helped, but the wait is still too long for quick pick-up-and-play. Proposed follow-up `aerobeat-web-assembly-c2qo` would assess a truthful loading bar with a percentage only for phases whose progress can actually be measured; camera/pose initialization must remain visibly indeterminate when it cannot. It is not yet approved or published. Separate follow-ups `aerobeat-web-assembly-lojm` and `aerobeat-web-assembly-win4` track measured responsiveness and larger-screen playability; `aerobeat-web-assembly-7h42` separately tracks signed scoring/full-suite evidence. A friend's iPhone test may follow; no result exists yet.

At that earlier release, managed `bash-250` served its then-current frozen signed snapshot on `127.0.0.1:4200`; the existing dedicated public HTTPS443 mapping was **not changed** during replacement. The complete original `bash-244` 55-asset signed rollback is preserved separately at `.tmp/friend-game-rollback-88707c2-31271f0a/` (sidecar SHA-256 `31271f0aaf413e461a38ade8f4aa465ec52544291094ae747c6c1ebee734ee1a`). HTTPS10000's tester HTML and all preexisting Serve/Funnel routes were checked byte-for-byte against their pre-fix state. This link has **no automatic expiry**; only when Derrick asks to stop the game, disable *only* this route with `tailscale funnel --https=443 off`. Do not reset Serve/Funnel or turn off the independent public camera tester HTTPS10000 or any private Tailnet preview. A future release requires another clean-source signed build and independent browser audit; rerunning the build does not update the existing server's in-memory frozen bytes. Publication plan: `.plans/2026-10-15-public-friend-full-game.md`; Pixel-stall repair/physical retest: `.plans/2026-10-15-public-friend-game-pixel-start-stall.md`.

### Private GPU-first camera marker experiment (separate build)

Derrick asked to try GPU first and CPU second after finding the official Google Pose demo smoother. That demo defaults to GPU (with CPU fallback) but has different runtime/settings; it does **not** establish that the phone's CPU chip is inherently inadequate. The opt-in test is separately built from the same pinned Lite model, Tasks Vision 1.0.1 Worker, front-camera constraints, one in-flight `VideoFrame`, 15/s ceiling, native calibration and 3-second warmup plus 60-second scalar recording. It attempts GPU/WebGL in the Worker; **only startup initialization failure** permits a fresh CPU/WASM Worker. A later GPU failure invalidates the window rather than mixing CPU and GPU samples. The report has distinct `camera_cv_gpu_first_experiment` purpose and delegate fields. A `delegate.selected` value of `cpu-wasm` means the GPU failed to start and the outer report is **invalid as GPU evidence** even if it contains useful CPU-only rates. The Worker acknowledgment establishes requested task initialization, not independently measured physical GPU chip use.

The signed **fixed-tick** GPU build was served on the **private** marker URL on Tailnet port `8455` after independent real-Worker/served-byte/Worker-network QA and audit; the new after-result comparison now occupies that same private route, while the original signed CPU and fixed-tick GPU baselines remain accessible on loopback for rollback. The original private Play route remains port `8454`. Derrick separately approved a dedicated no-login public Funnel on HTTPS `10000` for the signed friends' **CPU-only camera/CV control**, with no automatic expiry; public DNS now resolves and exact signed bytes loaded through both public relay IPs over verified TLS, while a separate off-Tailnet handset test remains for friends to confirm. The private GPU game and its diagnostic have not been published. On a physical phone, confirm the page visibly says GPU-first before calibrating, keep wrists and nose in view, run the ordinary **60-second** button without `?preview=1`, download its JSON locally and share it voluntarily with phone model/OS/browser separately. A short `?preview=1` checkerboard/calibration stimulus is always invalid as physical evidence. No game, scoring or production CV route changes. Plan: `.plans/2026-10-14-private-gpu-first-marker-experiment.md`.

### Private GPU after-result scheduling comparison (opt-in)

A valid physical 60-second run of the signed GPU-first fixed-tick test produced 7.867 fresh Worker poses/s and 425/896 in-flight busy drops, versus 8.333 poses/s in the frozen CPU baseline. Derrick approved a **separate** experiment to test whether offering the next camera frame after each resolved pose (rather than at a fixed ~67ms timer tick) improves sustained tracking. It must retain one Worker inference in flight, at most 15 accepted submissions/s, Lite float16 / Tasks Vision 1.0.1, same camera and confidence settings, native marker calibration and full 3s+60s scalar report. Its after-result source admits a new transfer only after a real video-element `requestVideoFrameCallback` presentation ID advances; this does **not** prove distinct sensor exposures. It retains startup-only fresh CPU fallback, explicit actual Worker delegate/scheduler labels, and the same HTML-and-Worker same-origin connection CSP. A checkerboard QA run cannot prove physical throughput.

Clean source `c8359be30f5a0718f66b81d5b8e369b51d20f15f` produced its own 12-asset signed bundle (sidecar SHA-256 `cab2d724587ac72c1962b0d0424eed1fa089b91ce420bf409795ca2e7abc2dfd`). Its scheduler unit and old private parity unit, full `npm test`, independent real-GPU/fresh-CPU Worker browser gate, frozen-frame counterfactual, exact served-byte checks and 67-second GPU Worker/network privacy audit passed. That same browser gate passed again after **only the private** marker HTTPS8455 was switched to signed paced loopback4197. The old signed fixed-tick GPU4196 bundle remains intact, though its un-routed preview was stopped to free a managed slot for the separately approved public friend CPU tester; CPU4194 and private Play8454 remain running. The private paced marker8455 remains unchanged. Compare the new physical report's **fresh poses/s**, inference duration, busy drops, valid markers and pose age against the two frozen reports; Google's rolling inference-ms screenshot is not a sustained FPS baseline. Plan: `.plans/2026-10-14-gpu-result-scheduled-phone-test.md`.

### Private full-game GPU after-result phone candidate (opt-in)

Derrick reported that the signed camera-only after-result marker felt more responsive and stopped dropping input. Its measured segment produced 14.551 Worker poses/s with no busy drops, but calibration changed at 50.787 seconds, so **that report is invalid as a completed 60-second comparison**. Faster inference also contributes; it does not prove the scheduling change alone caused the gain. The signed private builds below test the actual `<aero-game>` and real Play workload instead of extrapolating marker throughput.

The original, network-isolated build is `npm run build:phone-play-cv-gpu-result` in `dist-phone-play-cv-gpu-result`: signed source `bc23ff96f2fdd809c53bdc5e23f5923e53389d92`, 57 assets and sidecar SHA-256 `68bdc2bf2170c34700818f471fe60c482d0a57aa19d62a0a2aee697e8d19c198`. It remains intact on loopback `4198` for rollback, **not** the current private `8456` route. Its same-origin-only HTML and Worker CSP prevented visible BeatSaver search from fetching songs. The original served-build GPU/CPU and 66-second no-egress checks passed before the later song-search issue was found.

The current **private Tailnet-only** `8456` route serves a new, separately signed BeatSaver-enabled build from clean source `974972b04edf06502fb3ea9bf6d412a4ebd0e075` in `dist-phone-play-cv-gpu-beatsaver` (57 assets, sidecar SHA-256 `34be25b4514c70dbd6a64dbe5b4186f0062f286a4c87aac2d4632cbaf6a91a2e`). Open the [normal game](https://derrick-legion-go-8apu1.tail613fcb.ts.net:8456/) or [Play diagnostic](https://derrick-legion-go-8apu1.tail613fcb.ts.net:8456/phone-play-cv-test.html). Both use the actual `<aero-game>` with GPU/WebGL-first after-result CV: genuine video-presentation IDs, one transfer in flight, at most 15 admissions/s and a **fresh** CPU-WASM Worker only if GPU initialization fails. Actual selected provider (not merely requested provider) appears in the snapshot/report. Default/public game remains CPU-WASM fixed-tick; existing private game `8451`, Play `8454` and marker `8455` remain unchanged. These private GPU routes are **not** Funnel-exposed; only the separately signed CPU game HTTPS443 and CPU camera tester HTTPS10000 are public.

Only the new build's **HTML documents** permit credential-free BeatSaver search at `api.beatsaver.com` and exact-hash map ZIP downloads at `r2cdn.beatsaver.com`; media preview is scoped to `cfcdn.beatsaver.com`. Its dedicated MediaPipe Worker and other assets retain `connect-src 'self'`, and off-host ZIPs/redirects fail closed. The project-owned `npm run test:phone-play-cv-gpu-beatsaver-browser` is a separate mandatory served-build gate, not part of `npm test`: all 57 signed bytes, direct/cross-origin iframe GPU/fresh-CPU real-Worker Play, live `Linkin Park` search/selected preview/ZIP and exact headers passed **after** the private HTTPS route switched. Independent 67.9-second active-Worker privacy testing found no unexpected egress. Synthetic-browser calibration and four-second QA reports are **not** evidence of phone tracking speed or a valid 60-second Play result.

On your phone, refresh the private normal game after the route change, search for and import a chart (or use **Choose local ZIP**), grant camera access if prompted, then calibrate naturally. Open the Play diagnostic on that same origin **without** `?preview=1`, choose the chart and start actively scored Play. Complete its 3-second warmup plus full 60-second measurement and download the local JSON; send the JSON even if marked invalid. A calibration change or fresh CPU fallback prevents a valid GPU comparison. Keep orientation, chart, lighting and phone temperature as comparable as practical. Plan: `.plans/2026-10-14-apply-paced-gpu-cv-to-full-game-phone-build.md`.

Derrick's first **valid 60-second full-game** GPU Play report matched the new signed bundle and selected a real WebGL Worker with no fallback: **5.700 fresh poses/s**, **165ms median inference**, **260ms median displayed pose age** and **zero busy drops**. The earlier valid CPU full-game Play report recorded **6.883 poses/s**, **107.1ms median inference** and **176.2ms median displayed pose age**. Only **30/342** consumed fresh GPU poses were counted as equipment-processing opportunities, versus **390/413** for CPU; that does *not* prove the others were invalid, because consumption is counted before the menu/audio/Play checks that gate equipment processing. A 38.817 scene-FPS figure is not pose or equipment FPS. These runs were not controlled for chart/temperature, but **do not show a full-game tracking improvement**. The camera-only GPU marker comparison is a different workload, and the after-result marker report ended invalid at 50.8 seconds. Keep default/public CPU and current private signed/rollback builds unchanged; investigate equipment gating (`mtht`) and WebGL full-game inference (`xc0l`) under root diagnosis `uexs` before any promotion.

## Experimental prototype profiles

Each connection owns an isolated public `AeroPrototypeProfileRegistry` with exact `live_visual`, `between_run_ruleset`, and `converter_regeneration` identities. Visual profiles apply live through the renderer. Scoring profiles are locked while playing/counting down and bind only newly configured/future content between runs. Converter selection remains regeneration-required until a newly authored package carries the selected hash in source provenance, the top conversion trace, all four Boxing traces, and all four Boxing chart prototype records.

Profile bundles remain direct-host data. UI controls emit scalar identity intents which the game resolves against its local registry; snapshots and iframe events expose bounded identity/hash telemetry only, never profile bundles, ZIP/audio/media, settings objects, or generated package records. Gameplay independently resolves Flow, Boxing Lanes, or Boxing Grid plus the retained Boxing Conversion to one exact existing variant. Flow never changes the retained conversion; Balanced Height is only the first-use experimental default. Both Boxing conversions use scrolling lanes for the semantic ruleset and the 4×3 grid for the spatial ruleset. All profiles are experimental and no winner is selected.

Prior-contract downloaded packages (including package v1/v2 obstacle layouts) remain listed, exportable, and deletable, but cannot be selected for Preview, Test, or Play. Selection clears once with the exact `flow_orientation_reimport_required` or `flow_obstacle_reimport_required` reason and does not auto-select the stale package again; reimporting corrected content restores normal exact selection.

## Iframe protocol

Cross-origin embedding uses the immediate parent only. The iframe permission policy should use `allow="camera; fullscreen; autoplay; xr-spatial-tracking"`; the XR token only permits PlayCanvas feature detection and AeroBeat never starts an XR session. The child derives the exact parent origin from `document.referrer` or accepts an explicit `parent-origin` attribute. It requires an exact `aerobeat/iframe_message` v1 `handshake_request` before commands and validates `event.source`, `event.origin`, `instanceId`, protocol version, exact command/message shape, and a 64 KiB message bound.

```js
iframe.contentWindow.postMessage({
  schema: "aerobeat/iframe_message",
  version: 1,
  kind: "handshake_request",
  messageId: "host-1",
  instanceId: "aero-game-1",
  payload: { protocolVersion: 1 }
}, childOrigin);
```

The child owns fullscreen and requests it only from a child UI gesture. Parent policy must delegate `camera; fullscreen; autoplay`. Local ZIP/audio data never crosses the bridge; local imports and raw source bundles remain child-side. Browse/import progress, package handles, normalized gameplay/CV telemetry, and events cross only as bounded plain data.

## Lifecycle

Disconnect/destroy aborts current work, unregisters listeners/observers/bridge, releases the media lease, cancels Worker/fetch/CV generations, destroys input/gameplay/content/renderer services, and tears down audio/video ownership. Late completions cannot publish through the invalidated connection generation. Reconnecting the same element creates a new graph.

Completion is a between-run state, never an ordinary resumable menu pause. Menu state records an explicit `active-paused` or `terminal` disposition; `menuPauseArmed` becomes true only after the active pause has settled and is consumed on close. Terminal close never starts audio, gameplay, CV, video, or a media lease. A completed Visual Test may seek backward into an exact `paused_manual` timeline. Pressing Play at exact duration intentionally performs a fresh zero-time Visual Test generation, while explicit Start/Test first await stale transport and terminal reconciliation, quiesce old media, seek zero, configure selected content, clear run truth through a fresh gameplay generation, and reacquire only camera+audio for Play or audio-only for Test.

## Portable integrity and exact source pins

Assembly directly owns the committed `"@aerobeat/web-hash": "file:../aerobeat-web-hash"` link so Vite resolves one audited implementation into both the main Window bundle and the real module Worker bundle. The shared implementation retains native WebCrypto only as an exact fast path and bundles deterministic incremental SHA-1/SHA-256 fallback code; production has no external hash URL, dynamic network acquisition, WASM hashing path, or integrity skip. Current **next-source candidate** reimports Flow charts with simultaneous crossed center notes left-at-2/10 and right-at-1/9 swapped to same-side hands while preserving note cells/directions, in addition to exterior-corner swaps. In scored Flow Play, a swept hilt-to-tip blade contact within the existing window is Great (100 base points), an unsliced narrow close contact is deferred until the Miss boundary and becomes Almost (yellow, 50 points, combo alive) unless a later genuine slice scores Great, and everything else is Miss (0, combo broken). Existing hash-bound imported charts require source reimport for new hand mapping; existing private previews remain unchanged; the new source is served only at the separate private 8453 candidate described below. Exact release fingerprinting binds both recursive source bytes and the following Git commit/tree provenance, rather than trusting lockfile text alone:

| Package | Commit | Tree |
|---|---|---|
| `@aerobeat/web-hash` | `be7249b0bdfffcab568b760c1b582bfe2a0c1e92` | `b423c6742c07f56dde196d9f60f2e23c51ad913c` |
| `@aerobeat/web-vendor-beatsaver` | `5866f8e418e4a0ef11362f9e6c80ebc5a2ad3c3a` | `997e8a476ab9ff04f0197cfa203091c58c865772` |
| `@aerobeat/web-content-authoring` | `54db1a1fb4c3dc95d75d69194d8e25a121b729e4` | `3daec05624de32b1dd3cbef545935f112759481d` |
| `@aerobeat/web-content` | `4963c8609094c7e10dffe65983f69c1c6645e4d3` | `d53b8e592d6c6d8060d59bfd4587f8819a9c24ce` |
| `@aerobeat/web-audio` | `464fdeff45fc109876a1600f22d3007708d1b07d` | `475fb4134a2d550e62807c93e249bb015d5034be` |
| `@aerobeat/web-contracts` | `5be07a4663eadca836a4278c9e8c1113b2c3b9cb` | `22fc1c772e0639ad2a713d56971281add1bfe2db` |
| `@aerobeat/web-renderer` | `783931fc0864ba61e2283fe7b0e7f21bb4ea2d60` | `3825415d2eb2e3363d99d3506b414ba4b52264da` |
| `@aerobeat/web-gameplay` | `bd46ab7e9830afe4ffce4c6bf2fba4dfdf091859` | `771972c0fbe784291dfcb5cd8f3a339142afe58c` |
| `@aerobeat/web-input` | `b7b6bb901ed58abf0cd9855cb286b02ecc996d18` | `94869a0ace3d483a254ff3b6802c110238ff027c` |
| `@aerobeat/web-ui` | `dd780cd357670452eca2b719881d93f908d45ee8` | `49f008dcf72ba4cda70bb1e41dd2bcb404ee187c` |

The historical pins recorded in the raw proof (renderer `5277efae42518f7e81dfed049a8fb58649c7a5b3`, before the separately pinned current source above) and the audited source snapshot at commit `4f2b7a5965715f266875015c6f6580c221c8ae5e` produced the append-only **local** raw `release/raw/0.0.128`: build-time fingerprint `6688c4bba0a58ad9f76cf0b710d50cf09ce32a81367aef3581c0588f41dc1a8e` over 243 inputs, a nonminified MediaPipe-only proof, and 42 fully SHA-256-verified files (`raw-0.0.128-sha256.tsv`). Normal 44-command browser, unit, release-pack policy and Vite build gates passed for that snapshot; its compiled raw loads in isolated direct and cross-origin Chromium with nine GLBs and the photosphere ready. Pico's later phone-hit diagnostic work was merged into main **after** this one-shot build, adding two source inputs and package test scripts. The combined main has a different current source fingerprint; it did not produce, rebuild, or replace raw 0.0.128. The sealed raw `0.0.127` remains unchanged (42 files; 30,160,619 bytes). No existing public/private served route or GitHub Release was changed. Physical-phone camera calibration and scored-play acceptance remain unverified.

### Private latest-source full-game playtest preview (development only)

The separate [full-game Tailnet preview](https://derrick-legion-go-8apu1.tail613fcb.ts.net:8451/) serves the real `index.html`/`<aero-game>` built from clean assembly commit `e37b23986c4e05776ed3b7daaae6a2ffadbbe79e` with renderer `2d987f5d4c00d11f7eac92dfa0437c4aaa3fe28c`; source fingerprint `2bfee429d03a9927e98c6a182bbe1e1502e338296cfb350d687cf1832e467028`. This is **not** sealed raw 0.0.128, a public release or the Flow phone diagnostic on 8449. The isolated backend is managed at loopback 4189, private HTTPS 8451 proxies to it, and the earlier 8446/8448/8449 routes were not repointed. Direct/HTTPS browser acceptance imports a real Flow chart with a Worker, enables Start, enters Test through the UI and inspects rendered notes; physical Play camera/CV, scored hit accuracy and phone performance still need Derrick's playtest. Reproducible browser smoke: `AEROBEAT_FULL_GAME_PREVIEW_URL=<exact URL> node scripts/validate-full-game-playtest-preview-browser.js`. See `.plans/2026-10-12-latest-full-game-playtest-preview.md` for source hashes, route audit and limitations.

### Private Flow center-swap and three-tier playtest (source candidate)

The separate [Flow playtest](https://derrick-legion-go-8apu1.tail613fcb.ts.net:8453/) serves a build from clean pushed assembly `0a20a82ba3e1b0228b9b5e502b2fdbfeffa6b7cf` at loopback 4192/private HTTPS 8453; it does not replace 8451, 8452, 8449 or rollback 4186 and is **not** a public or numbered release. Exact pinned source fingerprint: `785965802c5122a41187bd07fdb0d56e46f41a608f9fa1ddc356b77800ad8af9`; served index JS SHA-256: `2f6dbfd35c76734aad23f190695ffb6cabd6847a62d0261076f4196102624630`. Independent QA confirmed the real Worker imports a representative Flow chart, Start enables, and Test displays genuine GLBs over HTTPS; parent and auditor checked served HTML/JS/Worker/GLB bytes against the isolated build. Source scored Play direct/iframe proves early and late hilt/tip Great, bounded near noncontact blue Good and distant red Miss, but the preview smoke is **not** physical scored Play or exact-song proof. The full normal browser suite remains non-green at the separately tracked DPR3 headless cadence `uyf6`; no phone-FPS or camera authorization claim follows. This is a new browser origin: reimport your desired chart and reauthorize the camera to use Play. See `.plans/archive/2026-10-13-flow-center-swaps-three-tier-feedback.md` for scope, evidence and limits.

### Private fixed-centerline phone diagnostic (source candidate)

The experimental Flow tester is separate from production `index.html`, the historical `faint-hit-*` test, and sealed raw builds. From a **clean committed** assembly and all fourteen exact linked source repos, `npm run build:flow-centerline-phone` builds `dist-flow-centerline-phone/flow-centerline-test.html` and a sidecar listing SHA-256 and byte counts for the built HTML and every built JS asset. `npm run test:flow-centerline-phone-browser` requires an **already running isolated loopback preview** (default `http://127.0.0.1:4182/flow-centerline-test.html`; override with `AEROBEAT_FLOW_QA_URL`). It hashes actual served HTML/JS, drives imported scored Flow Test in direct and genuine cross-origin iframe, checks native → corpse-off → restored pixels and score, and validates v3 downloaded JSON. Only after an authorized private cutover, set `AEROBEAT_FLOW_QA_REMOTE=1 AEROBEAT_FLOW_QA_URL=https://derrick-legion-go-8apu1.tail613fcb.ts.net:8449/flow-centerline-test.html` to run this **same** exact-asset/visual/touch-download gate on the private HTTPS response; remote mode rejects every other URL. It records actual-canvas screenshots under `.tmp/flow-centerline-phone-visual/`. This preview-dependent diagnostic oracle is a separate explicit command, **not** a claim that it runs in the normal `npm run test:browser` product gate; normal product visual tests cover the scored centerline GLBs and preserved game feedback. In this source campaign the complete browser chain is **not GREEN**: its independent headless high-DPI Play cadence/time freshness assertion remains under investigation as `uyf6`, while the scored/visual browser suffix passes. Both candidate-only source and output are excluded from the production npm pack.

The v3 report compares pooled **material clone insertions** against aftermath frames with no new variant. With the source-matched renderer warmup, the arrow/Any halves and their bounded variants should already exist before a scored Test hit: the browser tester requires a populated pre-hit pool, zero first-hit clone insertions, and visible scored corpse pixels. The v3 JSON schema remains unchanged. It reports bounded main-thread frame intervals and timing; it does **not** measure GPU shader compilation or prewarming, and browser fixture cadence is **not** phone FPS. `off` suppresses only corpse draw input during eligible scored Test display frames, leaving scorer, audio, feedback, live notes, sky, track and equipment running; out-of-band/noneligible renders remain native. For a physical comparison, use Test with Automatic Feedback OFF, the visible saber and a selected left/right touch hand, with CV idle, then repeat the same chart section and comparable hit count in native and corpse-off. A physical native/off JSON retake is needed before attributing a phone speed change. Do not infer current deployment from this source description; the private served route is cut over only after matching its actual response bytes to the new sidecar.

Ordinary non-loopback HTTP is supported for non-camera workflows even when `isSecureContext` is false and `crypto.subtle` is unavailable: Latest/search/download, local ZIP import, provider/raw hashing, real Worker authoring, IndexedDB persistence/reload, package/chart/asset/audio verification and playback, nine gameplay GLBs, eight owned environments, Flow/Boxing, export, deletion, and cleanup all remain fail-closed. Camera Play is not polyfilled or claimed on insecure HTTP; camera acquisition/calibration still requires localhost or HTTPS. Direct and genuine cross-origin iframe production-bundle controls assert the exact child Window/Worker trust state before conversion and reject network escape or unexpected browser noise.

### Historical release notes (not current source or deployment claims)

Raw `0.0.36` remains immutable failed physical evidence, and raw `0.0.37` through `0.0.41` remain immutable rejected physical evidence. Raw `0.0.41` passed its independent release audit and remains available only as comparison evidence; it is not physically approved. The prior source-only `0.0.49` authority pinned the combined Flow Grid/Flow Colliders successor plus the complete private collider/guidance/timing stack above and derived fingerprint `510faed6a6a1c221c7c53d49191a94e082ebc2722ca07d4bd3e54ecb5d8d3a65` across 214 inputs; it remains immutable historical evidence. The round-4 flow successor source stage (`aerobeat-web-assembly-fhl0`) implements the complete round-4 physical feedback set: Flow Grid ruleset deletion with the visible label exactly `Flow` (sole ruleset `flow_colliders_v1`, single-variant v6 packages, `flow_grid_reimport_required` playback boundary), the tint-dominant marker asset `0.0.11` pin with the 18px center-pixel role-color oracle, wall/bomb visible-spawn-row travel on the song-derived lead, the in-session Test↔Play atomic controlled restart, obstacle `Enabled`/`Disabled` options with conservative retired-id migration, four per-class visual scale controls (`noteScalePercent`/`obstacleScalePercent`/`bombScalePercent`/`markerScalePercent`, integer 10–200, default 100, Game Setup v3), and full-extent, exactly-aligned, live-switching guidance bands (halved-alpha continuation in both modes). The source version was staged to `0.0.50` with the provenance version oracle advanced (post-bump fingerprint `38e9c96e535340ac96955b3411f2a5fb9f447f021f147519f8020ed72c987837` across 214 inputs) and built as immutable raw `0.0.50`. The round-5 flow successor source stage implements the complete round-5 physical feedback set: the photosphere overpaint repair (dedicated opaque `Aero Environment Photosphere` layer before World + both-environment marker pixel oracle), walls/bombs appearing from the sky as a common feature of all beats (shared sky-prelude entry, exact lane join, rigid column travel + full oracle suite), live application of the scale controls and grid toggle (run-gated negative control), the AeroBeat-logo favicon with three-layer byte-anchored provenance + the pinned MediaPipe console-grammar documentation, and the derived affine webcam video fit with live toggle + relative tuning knobs (`videoFit` Game Setup v3, cover fallback pre-calibration). The source version is staged to `0.0.51` with the provenance version oracle advanced; its post-bump source fingerprint is `aefdaf44b19af4651f6661eda1b862eaf19cebc32e1b2303859f197f792ea6c3` across 216 inputs. Raw releases remain untouched until a new immutable build is explicitly cut.

## Validation

### Reproducible npm pack modes

Release QA must pack only from an explicitly supplied clean detached worktree. Before packing, normalize tracked files from the Git index (`100644→0644`, `100755→0755`) and assert the result; never run the normalizer against the canonical checkout:

```bash
node scripts/release-pack-policy.js normalize --target /absolute/detached/worktree --commit <exact-commit>
npm pack --dry-run --json --ignore-scripts --pack-destination /absolute/output # run inside that detached worktree
npm pack --json --ignore-scripts --pack-destination /absolute/output > /absolute/output/package.pack.json # run inside that detached worktree
node /path/to/main/scripts/release-pack-policy.js verify \
  --target /absolute/detached/worktree --commit <exact-commit> \
  --archive /absolute/output/package.tgz \
  --manifest /absolute/output/package.manifest.tsv
npm run test:release-pack-policy
```

The verifier accepts no caller-supplied metadata authority. It requires exact Node `22.22.3`, invokes npm `10.9.8` directly through its pinned CLI with lifecycle scripts disabled, and derives the sole package inventory/hash record from the already-normalized clean detached target inside fresh isolated cache/temp/home/output directories outside both checkouts under a sanitized locale/environment. Both npm subprocesses run under validated absolute GNU coreutils `timeout`: the version check has a `15 s` deadline, dry-pack derivation has a `120 s` deadline, and either receives process-group `TERM` followed by `KILL` after a `2 s` grace period. Timeout failures are operation-specific, use GNU `--preserve-status` plus monotonic deadline consumption rather than child-controlled stderr text, return control to guarded owned-root cleanup, and expose no environment override for these source-policy limits. It then binds the caller archive to that independent package identity, exact metadata schema/inventory, byte length, SHA-1, and SHA-512 integrity; requires one canonical gzip member with its fixed header, complete deflate boundary, CRC32/ISIZE trailer, and exact EOF; and byte-compares every complete npm USTAR regular-file header against the detached target, Git/bin-derived mode, canonical ASCII path split, size, portable zero ownership/name/link fields, pinned mtime, checksum, and reserved bytes. Content and padding must match exactly; self-authored empty/partial/reordered/extended packages reject under the internally derived authority; PAX/directories/links/base-256/noncanonical fields reject; and the tar ends with exactly two zero blocks. All archive/manifest/temp/cache locations are constrained outside protected checkouts, and the CLI accepts only each documented command's exact option schema. This release tooling does not rebuild or version raw output.

The historical deterministic raw `0.0.69` proof contains exactly 42 files / `29,677,851` bytes (`29,674,517` bytes before the proof manifest), 9 gameplay GLBs, zero runtime WASM, canonical tree `59367ea923b7a6773f624e7e2f0673dcce3ddb5e`, proof SHA-256 `3cd9208f487b9858a93034b3c396b48815dd2973815ead04505cc3b445630d6a`, complete-manifest aggregate `ac8d1be4d1a2b77e6e7831df0a0e53a0c434d589d1d74e65ea110503b001c5a0`, and source fingerprint `5bc4d861aa18d3088794c61513a83abadd6e83da86106d2fd7851c6726d5b433` across 235 inputs. Raw `0.0.68` remains exact at tracked tree `e5b93744ec11531321c10fcced9839920d396d02`, 42 files / `29,682,025` bytes (`29,678,691` bytes before the proof manifest), 9 gameplay GLBs, zero runtime WASM, proof SHA-256 `8f02681dd0cd68e07f6608637ef5439004d679497ff91124c98781f15f0050a1`, complete-manifest aggregate `55490fb24eca9386e624ab2aa66150590dc6b69593faacc8ecab80a67a5258b8`, and source fingerprint `628e8fb5b26f93f5ad71e1daab15752d0cece5602113670e8fcdbf3d22b6870c` across 235 inputs. Raw `0.0.67` remains exact at tracked tree `fe01c8d6382cd2a921854c7be3806e9db7ed0425`, 42 files / `29,698,095` bytes (`29,694,761` bytes before the proof manifest), 9 gameplay GLBs, zero runtime WASM, proof SHA-256 `2a2425bed1b3fd30adb6a98aa37443a3dcd638766b4177eb6bc7ceed53181310`, complete-manifest aggregate `4da14f31d7dfb15f20c12526e6f66e8cfd2a4aa67c5157bd70dbca10728eef86`, and source fingerprint `6ce3a8365dc3288eae72047850338d1d66eabbc41ccc00df41989a617e998fb3` across 235 inputs. Raw `0.0.66` remains exact at tracked tree `72438478e3e23d0cf9f9c9cbc986a7f4fb374b86`, 42 files / `29,610,741` bytes (`29,607,407` bytes before the proof manifest), 9 gameplay GLBs, zero runtime WASM, proof SHA-256 `5e844c3d1323db44ace37bb5d7013f70f59302848a37658e5e93bd5c95c86381`, complete-manifest aggregate `220ad6b5a0d688227e38ce88cb821440667d4e7ba00a6dc2d17a178a860f9c78`, and source fingerprint `d969babe62d42e0d25aba991afc051e76abf9295534c619405ee7c46f0bf485a` across 233 inputs. Raw `0.0.65` remains exact at tracked tree `8536b9565b7f66247429c1c7da91adda54277439`, 42 files / `29,576,990` bytes (`29,573,656` bytes before the proof manifest), 9 gameplay GLBs, zero runtime WASM, proof SHA-256 `6ea90536dc45803d281afefa5608c9fa955aad99be7298cf430d4183e6ca49f0`, complete-manifest aggregate `54c7ec9285e7d8f4c09b92fb601d4464ce5c0ce6afed70b288cc762d4a4dbf4b`, and source fingerprint `57ea12cee7eb869099541c189a601b9086d41dc78f7c146cae6842d3502b0481` across 232 inputs. Raw `0.0.64` remains immutable rejected evidence, excluded from accepted baselines and serving: canonical untracked tree `6a99ec725d23ceb72cd4abea0dfbb039578e373c`, 42 files / `29,576,990` bytes, proof SHA-256 `38b3e0800e49f9a52ac6c0606d4eb90c69c1e150586a1ee470f338b703458d02`, and complete-manifest aggregate `c4bb35fb46327f90a9d9729d9390706efbf7191749db2abd79a812ec21f7543b`. Raw `0.0.63` remains exact at tracked tree `26453286c86b80c321425bf723171618762359ef`, 42 files / `29,574,589` bytes, proof SHA-256 `89f9c45792e7f121caa1b2cc7c49d6bb6051cd96b1ea6c3b4df3c44fec67b0dd`, complete-manifest aggregate `2f3c048f77d22f747961098da497ca8e5b3f918beab315000982406a0911f3ca`, and source fingerprint `3d19356e282f2f79b94ab9deb780e75dd76e36c552b1bfce03173c43730d4ccc` across 231 inputs. Raw `0.0.40` remains exactly 39 files / `27,494,704` bytes with tracked tree `7e73b56e512ff877f17dc44a0bc8a19fd2104987`, proof SHA-256 `cce82e47d1c00f7f2ef49e095c414c2079cf564254f3d7e1d34267d024e73af3`, complete-manifest aggregate `16084c9fa23645b6fff7392b35198602b093790de46b1967f2f9cb50860a5db3`, and source fingerprint `8c54e22f7371f4708f53903ec31aaf65deda2211c7388bef149d11054b356da0` across 202 inputs. Raw `0.0.39` remains exactly 41 files / `27,979,912` bytes with tracked tree `799c9b346f1e1bffc96bf8e0cd01d8edd5e33928`, proof SHA-256 `a7687d39d0447b65f786c4de947d2c645a010e078cd976690cc2f8998415417d`, complete-manifest aggregate `d700c4d055c2a5d11e52c6fb59e1cb7b270bec8cb4b1f4a949821ea912dab59d`, and source fingerprint `84cbbaa7445a24095dccc21af2c5f504840d136891798577739696101e1a879a` across 201 inputs. Raw `0.0.38` remains exactly 41 files / `27,834,715` bytes with tracked tree `9c4225c83b8697a6404190bddcbfcbee0a5d60f3`, proof SHA-256 `86f08597e4c17d0191d1ba7fb70225c8188c21c0cbc7ffa21b32cb2cef2b6041`, complete-manifest aggregate `87698cb3fee11308b45904fde4726c04ebed06863296c64151d03d89fc7e75aa`, and source fingerprint `03288323640ec1c52105dd26f9c20dd51c723c454a9ef5481603dc93d53893c3` across 199 inputs. Raw `0.0.37` remains exactly 41 files / `27,820,403` bytes with tracked tree `6d2b8c4e39d3677f28e48ad076bc6259abcd47b9`, proof SHA-256 `9415f1ee7f9ddc687b4756be84e5a2bec9dfa9521eb5ec8f6c6ddc5b9ee286f9`, complete-manifest aggregate `5994c06810b832fb8987e66269cb199a434a8bd5a4f575212ee6d33d4ff7bd50`, and source fingerprint `c09983b7420cae205eb72c61af2eeba005b1a51b5a9492e5a9e08e7cf4bb5698` across 199 inputs. Raw `0.0.35` remains exactly 20 files with tracked tree `bd69d3bd309660125d1a5ac3da6d07896c49bb96`, `13,878,153` bytes, `aerobeat-release-proof.json` SHA-256 `22c41e8bf0630bb6b50523a96ab0e886b399a93c74a7d1e97bb2afe47a43c4ea`, and reviewed complete-manifest aggregate `a111efba87a4b46502b04a34c3ff0ca102815f090a20fba7cf4ccf29d2d21951`. Raw `0.0.36` contains exactly 41 files / `27,760,611` bytes with tracked tree `ce125ba4a596f7d6cad84c9e3bf983c5ccf0ed77`, proof SHA-256 `3d18dd99afe99fcac389bccee760073baf83cc44c66cdec6d0ac5d933d142daf`, complete-manifest aggregate `575fb3515aeca10f5a88ea06db4b2c2003b4506d2c70e520e6f8533a9ea97595`, and source fingerprint `34e0e2b1365d8a37303df622250dd005f3a149b1a78b35ce13a42974f58ca261` across 196 inputs. It adds the exact owned 24-file/eight-photosphere runtime catalog and the renderer's canonical seven gameplay GLBs—directional arrow, directionless circle, bomb, shield, marker sphere, track, and wall—while rejecting the superseded third-party environment, PLY/cubemap/source `.blend` material, gameplay atlas, and external runtime asset paths. Its older immutable predecessor `0.0.34` remains exactly 13 files with tracked tree `1c8db5dff7c0136a6e5a22c6622f4a5409511f70`, `aerobeat-release-proof.json` SHA-256 `46ca87869bae0016639277832520eec48031532c5ab509a2cfca36f8fc3d12a2`, and complete manifest aggregate `680e70a717ffba1636aead431c0ff5edcfe3c7214506188f8794042fdc916c2e`; every `0.0.35` and older release byte is immutable. Raw `0.0.34` adds the strict private Visual Test camera-pose loader to the audited `0.0.33` post-session menu stability repair, conventional camera-on-`+Z`/future-`-Z` world basis, and private deterministic Visual Test camera-pose export; that historical `0.0.33` retained-default artifact is exactly 488 bytes with SHA-256 `55ea553d68c40fc56e448a9ae21f741bfebbe4f04de48861ac32a5a09238c01a`. The tracked raw `0.0.31` still physically reproduces its defect with `hidden=true`, computed `display:grid`, and nonzero popover geometry, while linked audited UI source corrects closed rendering to computed `display:none` and zero geometry. This cursor/volume iteration preserves PlayCanvas plus DOM as the sole gameplay presentation path for Flow, Boxing Lanes, and Boxing Grid, retains both Balanced Height and Source Height conversions, and keeps the corrected scene-facing perspective camera. Desktop Visual Test restores the authored cursor only after confirmed pointer-lock release while preserving right-click/Escape exit, re-entry, smooth captured mouse look, and gradual held camera-relative `WASD`/`Q`/`E` movement; touch Visual Test retains its bounded capture/look and accessible movement panel. A private origin-local `0.5/0.5` Music/Sound mix now synchronizes connected same-document and same-origin instances, persists only two bounded scalars, drives actual Music gain in Test and scored Play, and reserves Sound for the future SFX bus without extending public snapshots, iframe events, or capability schemas. Strict direct/iframe portrait/landscape DPR1/3 evidence proves that the popover is physically absent by default and after button, outside-pointer, outside-click, Escape, inactive, detach, and reconnect closure paths; every open state is a nonzero grid, and the complete GUI/capture/movement/volume lifecycle and privacy boundaries remain exact. The timestamp-driven 3D timing floor, duration-aware Flow obstacle volumes, Play/Pause/live scrubbing, exact 4×3 scoring/input, lifecycle, and scoring truth remain unchanged. Owner release gates and repeated raw/pack construction establish semantic byte-for-byte determinism; exact final npm-pack metadata is kept only in the external release Bead because this README is itself packed. Hardware cursor visibility, corrected physical volume appearance/interaction, and audible Music/SFX behavior remain explicitly Physical Pending, and no gameplay, conversion, or Theme winner is selected.

```bash
npm run verify:environment-assets
npm run test:hash-provenance
npm run test:insecure-hash-integration
npm run check
npm test
npm run test:browser
npm run test:v4-integration
npm run test:live-flow-obstacles
npm run build
npm run build-release
# Optional, network-dependent current-map proof:
npm run test:live-v4-import
# Optional exact multi-difficulty download/preview proof:
npm run test:live-catalyst
```

Chromium validation covers direct embedding, exact parent sizing, stable surfaces, child fullscreen, all six gameplay identities, resource-aware lease transfer, hidden policy, reconnect/teardown, canonical atlas pixels and stale-upload suppression, exact real-judgement feedback boundaries, immediate audio-only unscored Test with alternating synthetic outcomes, Test menu resume, generation-safe cross-song Test→Play restart, legacy/exact host start routing, strict cross-origin handshake/origin/source validation, unsafe payload rejection, and zero unexpected console warnings/errors. Completed Visual Test and completed Play additionally drive held physical pointerdown/dwell/pointerup/change timing while playback truth continues publishing: song, downloaded Difficulty, Gameplay, and Conversion intents must reach the same connected native control, retain drawer scroll through the hold, and commit the exact selected package/ruleset/recipe without playback-only full-menu reconstruction. The normal network-independent gate also drives an independently hard-coded v4 provider-hash golden through the actual vendor, authoring, persistence, library, and selection path; rejects tampered v4 bytes; and preserves v2/v3 local ZIP imports. The optional live gate fetches exact current map/version `53F26` / `addd9d6f8e7340ad6f5633947136d8475a7a99b5`, persists and selects all five authored variants without requesting camera, verifies bounded public data, then deletes its ephemeral package. A final physical Chromium/Android secure-context camera/calibration/playability handoff remains part of the cross-repo QA task.

## License

The code is [MIT](LICENSE), Copyright (c) 2026 Gambit Games LLC.

Art made for AeroBeat in this repo is [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), Copyright (c) 2026 Gambit Games LLC: the gameplay models in `assets/gameplay/`, the favicon in `assets/favicon/`, and the AeroBeat-made mockups, renders and screenshots in `design/`. The photospheres in `assets/environments/` were bought by AeroBeat; this license does not pass them on to anyone else.

Third-party files keep their own licenses:

- PlayCanvas (MIT).
- the MediaPipe runtime and Pose Landmarker model (Apache 2.0, Google).
- fonts under `design/` (SIL OFL 1.1 or GUST Font License, text beside each font).
- the Poly Haven sky in `design/style-comps/helvetica-aqua/` (CC0).
- BeatSaver song covers and playlist data (their community authors).
- the `frontend-design` skill in `design/style-comps/_shared/` (Apache 2.0).

AeroBeat, the AeroBeat logo and AeroBeat art are trademarks of Gambit Games LLC. The open-source license covers the code only and grants no right to use the AeroBeat name or branding; forks must use a different name.
