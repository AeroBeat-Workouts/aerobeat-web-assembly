# My Music glass-kit controller hookup

Status: ready for parent QA; not published or accepted in-game.
Owner: bounded implementation worker for My Music Lead session-71d8bc10.
Bead: aerobeat-web-assembly-g23q (leave in progress for real-game QA).
Owning plan: ../.wt-my-music/.plans/2026-12-02-my-music.md.
Branch/worktree: my-music-kit-hook / .wt-music-kit-hook.

## Decision and next check

Replace the interim My Music places with the existing renderer. Preserve Friends signup rights and normal game playback. Parent runs the genuine paid-upload → owner game → playlist share → free-friend game journey using its allocated Spark-a Chromium, then rebases onto consolidated menu-integration after the scheduled merges. No publishing by this worker. Acceptance remains owned by the parent session's existing rows; source tests and the fixture capture script do not satisfy installed acceptance.

## Delivery

1. Complete: start from origin/friends-ui 9026e63; merge origin/my-music e870d99. Git merged app.js cleanly, so no manual conflict resolution was required. Both the Friends rights flow and My Music hook remain. Cherry-pick renderer 72ad91f as 199e0bd (four new files only).
2. Complete: controller lazily requests a renderer from app.js. The app reuses kitHost, never touches the late declaration at controller creation, and never creates a competing host. Controller callbacks own add/new/share forms, individual-song and playlist conversion, retry and copyright navigation. Play closes kit/forms before the existing startRun callback. Refresh/poll redraws the current kit tab instead of installing or navigating to old places. Removed metadata survives normalization and cannot become playable.
3. Complete: genuine E2E uses kit hit rectangles and mouse clicks, including the account-rights checkbox. Library remains the existing menu bubble. Ordinary coder dc6aedae-992a-4737-b3a9-ab686ae39bf5 owned only scripts/e2e-my-music.mjs; launch verified running and final report collected. No browser was launched here.
4. Complete: renderer test is in package.json test:unit; focused controller tests cover lazy startup, redraw, close-before-play, removed-song exclusion, shared identity and retry. README documents the new entry and evidence limits.

## Validation

- `node --test test/integration-my-music.test.js test/integration-my-music-kit.test.js test/integration-api-content.test.js test/integration-auth.test.js`: 39/39 source tests pass. Includes the preserved authenticated audio URL lookup followed by direct no-bearer S3 fetch.
- `npm run check:jsdoc`, `npm run check:imports`, `npm run check:components`, `npm run check:docs`: pass (final rerun after cleanup).
- `node --check scripts/e2e-my-music.mjs` and `git diff --check`: pass.
- `npx vite build --config vite.integration.config.js`: pass (1419 modules); existing worker_threads externalization/large-chunk warnings only. Build output is dist-integration, not deployed.
- Broader `npm run check` stops in check:console because the existing release provenance pin for @aerobeat/web-content-authoring differs from the current sibling checkout. No pin was changed or gate bypassed. It never reached browser execution. The docs subcheck passed separately in the final validation run.
- Initial test setup lacked Node links for web-vendor-cognito/web-api. An attempted npm install was denied writing the external home npm cache. It was not retried. Existing project dependencies were reused through worktree-local untracked links; the final focused suite passed. No shared node_modules was modified.

## Remaining QA, not implementation acceptance

The combined kit has not run the genuine browser journey or visual captures in this worker. Parent owns remote Chromium and must run the adapted script against the rebuilt combined product. Existing game screenshots and the renderer's fake-fixture captures are not evidence for this new combined UI. Retest Friends overlays/signup, Add/New/Share return paths, paid/free gameplay and removed-row copyright navigation after consolidation. No new design, security layer or API authorization behavior was introduced. The imported dmca-ui.js is unchanged source from origin/dmca-ui so the renderer and app share its exact text/path constants.
