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

## Publication and documentation
Publish separate next-release review folder through existing bsgen owner6364dc40. Include interactive candidate and actual screenshot gallery, list mocked vs real boundaries, new terminology, explicit decisions and open review choices. Update design/menu-layouts/README.md and this plan. Commit/push only explicit owned paths on menu-layouts. Archive completed plan only when actual product checks and published review outcome support completion.
