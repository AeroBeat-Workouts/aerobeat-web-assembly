# Playing HUD: preserve world feedback; actual movement remains unresolved

## Current scope and correction

Parent confirmed12:43 that intentional world-anchored `hud-feedback` MUST remain excluded. C19 owns its policy/J2. My0fe5bb2e expansion was wrong; pushed `287f4a66` restores the original exclusion. The current active plan line34 is correct; my previous request to alter it is withdrawn. Native calibration, app/index, renderer, hands and Audio are unchanged. Corrected source passes128/128 with zero skips, three validators and the correct integration compile1565modules/2.42s (`.tmp/dist-playing-hud-world-preserved`, entry `integration-CyPkk6hV.js`). Fresh read-only reviewer `616ca790-0b90-4594-81dc-1081b8487814`, verified running then completed, found no actionable product/test defect or avoidable complexity. Actual movement/runtime/video remains unverified.

The missing-`hudPlate` hypothesis is withdrawn. The actual Root adapter already selected every left Playing part regardless of that flag. A green Node fixture does not disprove C4's real RC2 movement finding.

## Exact observed failures and expected behavior

C4 reports left HUD follows real webcam nose movement; I have not personally reproduced that movie/current build. Expected: left public Playing screen coordinates stay stable while native world feedback and gameplay retain their world placement.

A separate directly demonstrated source behavior in the old helper was unwanted layout-base mutation: camera compensation wrote captured initial base plus camera offset into public `part.base`, losing subsequent layout/scroll changes.0fe5bb2e changes that helper to read live bases and compensate rendered roots only. The focused test supplies an explicitly synthetic next layout base and observes whether it survives; actual public supplier scroll.js:109 also writes the base, independently inspected by reviewer acc19c65. This is a source layout defect, NOT proof that it caused or resolved the human movie.

## Exact execution boundary

`app.js:showFlatGameplay` -> `renderPlayingV2` -> `gameplay-v2.js:present/syncHudLock` -> `webcam-hud.js:lockWebcamHud` on `postupdate`. App has no extra nose transform or hudPlate selection gate. Existing adapter refreshes live part identities/count and XR view after public update; it must continue to exclude only intentional `hud-feedback`.

Native renderer `startHostedFlat` registers its frame driver on app `update`; `renderGameplayScene` applies production camera pose. `applyProductionCameraPose` at renderer-facade.js:1065 adds only x/y nose offset to the authored position; authored rotation is unchanged by that function. Hosted `applyHostedFlatPose`:901 sets camera local position, fixed authored local Euler rotation and responsive FOV. FOV recomputes from viewport dimensions, not nose values. The helper observes world camera position and uses root `setPosition` (world space). No native prerender/postupdate pose write was found in that renderer module. These source facts reduce but do not eliminate projection/order/parent-space hypotheses; actual runtime values are required.

## Unknowns and distinguishing next observation

Need the exact current actual build, active route and input mode during movement. On its EXISTING read-only `window.__integration.round5.kit` / `__integration.menu` boundary, sample at both `postupdate` and `prerender`:

- camera identity equality (`kit.ctx.camera` versus `menu.context.camera`), world/local position, world/local rotation, parent world transform;
- actual FOV/aspect/projection matrix and viewport/render-target dimensions;
- design eye (`kit.ctx.cameraPosition`);
- active live left parts' identities, alive/hidden, base, root world/local position and parent transform;
- `camera.camera.worldToScreen(part.root.getPosition())` and the projected design anchor, alongside actual camera pose in that SAME callback;
- native pose source/timestamp from the existing read-only `round5.webcamMenu`, not copied/injected tracking.

Compare quiet frames against genuine x/y nose movement without scrolling, then actual scroll/body replacement. If root-camera relative position is constant but projected pixels move, examine rotation/projection. If correction exists at postupdate but differs before render, find the later write. If root world delta differs from camera world delta with unchanged base, inspect camera identity/parent space. Record actual video with these values. Do not simulate freshness, inject transforms, introduce a new renderer or infer acceptance from Node.

## Checks and previous approaches

Historical source product0fe5bb2e passed128/128 checks, three validators and correct `vite.integration.config.js` compile1565modules/2.09s. Fresh acc19c65 found no code defect against the then-misread whole-set requirement, but that review did NOT approve changing world-feedback policy or establish actual pixels. Corrected feedback exclusion was revalidated128/128 and compile2.42s, with fresh source review616ca790 as recorded above. These results do not establish real movement acceptance.

The earlier plain build used wrong friend-release `vite.config.js`; its BeatSaver provenance error was not an integration staging blocker. Parent's normal eec3d50b integration build already included85a075fa/Audio07/A3 and passed. No unrelated pins or bypass.

## Recommended correction and status

World-feedback exclusion is restored and asserted untouched under translation and actual public body replacement. The separately demonstrated live-layout-base preservation remains. Make NO projection/rotation/order fix without a concrete counterexample from the current actual code/runtime. Root0ruxr.11 stays open for the real unresolved webcam movement finding; Parent coordinates real candidate/video capture.

Problem: Real left HUD moves with nose.
Observed symptom: C4 actual RC2 report; not disproved or reproduced by local source checks.
Root cause: Unknown for real movement. Separate old helper's layout-base corruption is demonstrated at source level.
Evidence: Actual Root/public/native source path, source fixtures and compile; no current movement video.
Failed approach: Missing hudPlate explanation was unsupported; including world-feedback was an incorrect scope expansion.
Corrective action: Restore world-feedback exclusion; preserve live layout bases; request exact existing-boundary read-only runtime values before further change.
Verification: Relevant public source tests plus correct normal compile; real movement/video required separately.
Related components: gameplay-v2.js/webcam-hud.js; renderer camera/public-kit scroll read-only.
Remaining uncertainty: Native current-build camera/projection/order/parent-space behavior and human acceptance.

## Focused stale pause/HUD fixture (13:00,0ruxr.11.1)

Reproduced `webcam-pause-hold.test.js:219`: expected2, actual2.25; seven other original cases pass. This is NOT a feedback-exclusion failure: the direct helper fixture supplies just one UI part. Its assertion expects camera offsets inside `part.base`; the corrected helper intentionally leaves that public layout coordinate untouched. Its fake root also accepts only an object argument, while the real PlayCanvas setter and helper support three coordinates. No product change is needed for this failure.

Small test-only correction: make the fixture root setter match real argument forms; assert the supplied base is unchanged, exact rendered-root minus camera position is preserved, live synthetic layout-base changes are respected, and repeated ticks do not accumulate offsets. Preserve the original real native T-pose pause/admission cases, world-vector isolation and XR/removal guards. Native renderer feedback and intentional public world-feedback exclusion remain unchanged. This source fixture repair cannot establish real movement/video acceptance.
