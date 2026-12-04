# Next-release menu design candidates

Status: approved design-only execution, December 3, 2026,19:50 ET. Owner: Layouts Task Lead session-81394790-6fbe-47f5-96ee-ccb07274e792. Coordinator: session-43415b9f-d800-4133-977e-393b093a76a8. Bead: aerobeat-web-assembly-gzqd.1 (layouts slice only). Goal: goal-0c1b62e3-9d63-4b32-a726-d3b66b570219.

## Current decision and next check
Implement interactive review candidates in the existing round-5 Aqua mockup and theme system, not production. The native assigned goal and Coordinator19:49 message authorize the design scope; canonical Safe Harbor plan's older pending wording is stale. Fetch origin/main ced28ea8 decisions without merging unrelated production changes. Exact feature contracts requested from accessibility06f3d9d1, achievements53427342, ghostsac7c7ec8, formaea0dbac and API/publisher6364dc40. Next executable check: build the camera and new Home slices, exercise their actual native controls, inspect actual flat/IWER captures. Preserve unrelated :memory:.ses.

## Approved outcome
1. Home: four automatic rows Popular / For You / Newest / Top Rated, plus Library. Use actual /v1/workouts/for-you response contract. Show empty/error/cold-start and rating-source unavailability honestly; no fabricated live scores or private-as-public content.
2. Free/Pro: Boxing and fixed difficulty Pro; history/graphs Pro with seven-day stamps free; five saved playlists free. Public catalog access not subscription-locked. No new storage or service implementation.
3. Options: Seated, One-handed, No Obstacles and No Bombs free. No Obstacles applies Flow/Boxing; No Bombs Flow. Speed0.75/1/1.25 with preserved pitch and Mirror Pro. Mirror and One-handed exclude each other. Include disabled reasons, safe downgrades and applicable state explanations. Seated has no knee strikes.
4. Achievements/themes: Aqua default; Aero earned at5workouts, Pro to equip. Holiday themes earned by any completed workout during UTC windows; Annual Return. Exact Lead contract controls eligibility and copy.
5. Ghosts: personal best free; friend ghosts Pro; lookA; per-run sharing opt-in and withdrawal. Preserve privacy restrictions.
6. Form+Record: Pro;1–2cameras,3slots,consent and optional same-camera-setup comparison. Exact Lead contract controls feedback/retention/error states.
7. First-run and Settings camera instructions: UPPER BODY ONLY. Knees not tracked; knee strikes become an overhead two-hand grab. Do not imply full-body framing/detection. Reuse existing drawing/controls; no new camera service.

## Tasks and ownership
1. COMPLETED: current feature contracts collected directly from all five domain Leads; native acceptance nine required rows, owner this session, keys next-home/next-free-pro/next-options/next-theme-rewards/next-ghosts/next-form-record/next-upper-body-camera/next-shared-regression/next-public-review.
2. COMPLETED SOURCE/BUILD: Home/library/preview, upper-body first-run and Settings, Options, Settings reward picker/ghosts and Form+Record modules integrated. Actual complete Vite build20:49 exit0; no browser acceptance yet. New Home default only under sibling home-round5 or review=next; old candidate preserved.
3. IN PROGRESS: exercise actual native controls and inspect real renderings. Source-only callback checks from four workers are not browser evidence.
4. IN PROGRESS: fifth bounded worker extends existing E2E/screenshots (same runners, sequential flat/IWER contexts). Parent starts actual built smoke immediately.
5. PENDING: publish sibling review through6364dc40, verify actual public build, update README/results, commit/push and report to Coordinator.

## Design and verification contract
Unchanged kit uses approved Round5 source810b438 structural design. This is new design work: new states are candidates awaiting Derrick approval, not production replicas or accepted goldens. No production pin or prior review folder is repinned. Text always has contrast backing; every screen declares Back; one theme world, no scene changes, no humans/animals in theme content. Existing avatar or camera schematic is UI, not theme content.

Use existing tools/e2e.mjs and tools/shots.mjs, real mouse/touch targets, actual built/public page,1600×1000 flat and1280×800 IWER Quest mirror. Fixtures are explicitly setup, not input proof. Existing required rules persist unless directly superseded by these feature decisions (new Home supersedes Daily hero; upper-body instructions supersede knees-visible framing). Register new semantic acceptance rows in native tracker with current candidate build; preserve previous task results as historical. New design has no approved image references, so no pixel-golden PASS. Compare unchanged structural anchors where applicable; record changed design and first-reference gaps. No physical headset, real entitlement/authentication, stored footage or service-delivery claim.

## Current recovery and QA allocation
All four implementation workers complete, source syntax/whitespace/callback tests only. Provider interruption20:02–20:39 delayed work; no remote workload during that interval. The claim operation returned interrupted/unknown; native list20:39 and20:50 confirmed actual successful claim86e0888d528a44c4b342d5fac321dd85, spark-d/aerobeat/8GiB/gpu=false, own exact session. Center chip0c20067c grants20:20–21:40 ET,cores0–7,one software Chromium context; automatic browser close21:35 leaves cleanup margin. Use own remote root aerobeat-layouts-next-20261203; shared retained Node22.23.5/Playwright1.62.1/Chromium1234 read-only. Local server42386, owned remote browser14903/reverse14904/localforward24903. Current jobs recorded in native job list; cleanup independently verifies exact owned processes/listeners before claim release and addressed Center completion.

For You is one ready workout, not a feed. Actual public guest snapshot19:55 has basis popular-fallback,workout title/songs(provider,mapId,title,artist,seconds,nps,npsDifficulty),totalSeconds900,algorithmVersionfor-you-v1. Authenticated taste uses same shape; empty HTTP200 insufficient_catalog/workoutnull; non2xx code/message/retryable,terminated bearer403forbidden_tier. No ratings/artwork/savedflag/playlistID. Other three category endpoints do not exist in this feature: Popular/Newest are clearly illustrative layout rows, TopRated honestly unavailable rather than fabricated. No private recommendation response is published. Library saves are explicitly local simulations of signed-in private snapshots,5Free/unlimitedPro.

## Bounded camera integration diagnosis (21:06)
### Exact observed failure
Source observation, not yet a captured runtime failure: camera instructions at screens.js96 select “Two-handed: keep both elbows and both wrists in view” from `st.prefs.options.oneHanded`. New Options writes `nextOptionsState.oneHanded`; these are different stores. The current native run exercises the original pin; do not relabel it as a pass on the forthcoming fix.
### Expected behavior
A Left/Right selection in new Options must make Settings camera say the selected playing arm is required and the inactive arm optional. Head/nose and both shoulders remain required.
### Execution path
Native Left/Right → Options callback changes nextOptionsState → Back/More/Settings → camera with from=next-settings → webcamSetup reads unrelated legacy Boolean → two-handed copy despite the selected-arm preference.
### Most likely root cause
The four independently bounded modules were integrated without connecting the new Options preference to the existing camera instruction reader. Source contains both values and the camera predicate explicitly reads only the old one.
### Alternatives
Wrong route params is less likely: new Settings explicitly sends from=next-settings. A stale build can hide a change, but cannot explain the contradictory source predicates. Input failure is another possibility; the added native regression will assert the selected value before entering camera.
### Previous fixes
None for this mismatch. Earlier Form Back geometry corrections and the E2E Welcome-start fixture correction solve different observed issues and do not connect these stores.
### Unknowns
The exact live text after a native Left selection has not yet been captured. Run the existing E2E with its new assertion on the old pin to reproduce, then rebuild the fix and rerun the affected journey/public suite.
### Minimal reproduction
Open new Options while unlocked and Mirror Off; choose Left wrist, return Home, open More→Settings→Camera. Legacy Options/first-run defaults are controls: they must retain their existing two-arm instruction.
### Proposed verification
Assert the actual native Left selection, then read rendered camera panel text and require optional inactive-arm copy plus both shoulders. Keep actual guide/drawing bounds and Back/calibration checks. This distinguishes stale legacy state from a failed click or wrong route.
### Recommended fix
Camera reads nextOptionsState only for from=next-settings; the existing legacy/default reader remains for the separately retained old candidate. No copied preference store or new global adapter. One source worker owns that predicate/import; the existing test worker adds the native regression. Parent alone rebuilds/runs.
### Debugging record
Problem: next-release camera ignores selected playing arm. Observed symptom: different source stores; runtime reproduction pending. Root cause: new Options writes a string state while camera reads the old Boolean. Evidence: screens-next-options.js12–16 and screens.js96, actual next-settings route params. Failed approaches: none. Corrective action: choose the owning source for the explicit new Settings entry. Verification: real native Left→Settings camera, optional inactive arm, both shoulders, bounds/Back retained. Components: screens.js, screens-next-options.js, existing e2e.mjs. Uncertainty: actual old-pin runtime assertion and fixed-build rerun outstanding.

## Actual first-pass findings and bounded corrections
- Seven actual built flat smoke captures on first CvTPmAcA build completed exit0, no page errors/overflow; Home, Options, Themes, Ghosts, Form setup/Feedback and camera images inspected. These are early candidate renders, not final pinned acceptance. Actual Theme capture shows New Year’s panel frame crossing Annual Return’s first line: row ends643, following panel starts630. Move only rule panel center680→700. Ghost preview ends775 against Back starting770; move it705/h140→695/h120. No content or feature changes. Final actual captures still required.
- Actual next-only r2 on committed9e3ea3b9/index-Bs-fJS4d reaches all families; at line657 the issued-link/download caveat assertion fails even though the inspected actual Ghost image clearly shows “1 hour” and “cannot be” / “recalled” on successive rows. Cause: newly added next-only textHas checks each canvas draw call separately. Expectation remains full wording in the same backed panel. Minimal fix joins that single panel’s actual drawn rows before substring matching; does not join different parts, inject state, alter UI, or weaken wording. No previous fix attempted. Next actual public run must pass this assertion and keep native owner withdrawal checks. Remaining uncertainty is actual fixed-run result, not privacy policy.
- First attempted current-run E2E started on new default Home while its first-run test expected Welcome; it failed with missing setup-webcam targets and timed out. Existing next-only runner now requests explicit screen=setup. Actual r2 confirms Welcome/blocked/retry/framing/Back/calibration→Home succeed, with actual guide margins45.7px minimum. This changes setup of the test, not default product navigation.
- Source9e3ea3b9 pushed21:04. Source whitespace checks pass; raw cached generated bundle check flags one inherited third-party shader literal at generated line11909. Preserve the exact Vite bytes; check authored files explicitly rather than rewrite the shader literal. No runtime gate removed.

## Publication and documentation
Publish separate next-release review folder through existing bsgen owner6364dc40. Include interactive candidate and actual screenshot gallery, list mocked vs real boundaries, new terminology, explicit decisions and open review choices. Update design/menu-layouts/README.md and this plan. Commit/push only explicit owned paths on menu-layouts. Archive completed plan only when actual product checks and published review outcome support completion.
