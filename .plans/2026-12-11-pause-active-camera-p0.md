# Pause follows the active gameplay camera

Bead: aerobeat-web-assembly-0ruxr.34 (claimed by Parent9f). Scope: source-only fix and focused Node checks; Parent owns build, videos and fresh real-artifact review. Leave uncommitted. Do not edit app.js or index.js.

## Diagnosis before implementation

### Exact observed failure
Derrick reports that Boxing raises the webcam gameplay camera and cuts off Pause. This session has not run a browser or inspected current gameplay pixels. Expected: the shared Pause remains centered and contained in webcam Flow and Boxing, without moving the native gameplay camera or changing VR.

### Execution path
`app.js:bindRound5` attaches `attachSharedMenuFraming` once. `showFlatGameplay` mounts the public `createPauseScreen` through `renderPausedV2` on that same host. The public kit places roots using `context.worldAt`, `pxAt`, `cameraRotation` (`kit.js:504-510`) and resets root positions from public bases during update (`kit.js:841-844`).

`runtime.js:127-195` retains the design eye, pitch, FOV and inverse rotation for those helpers. Native `playInHosted` passes the SAME menu camera to `renderer.attachHosted` and `startHostedFlat` (`index.js:3915-3924`). Renderer `applyHostedFlatPose` changes that camera's local position, Euler rotation and FOV; `applyProductionCameraPose` selects Flow/Boxing and responsive FOV. It restores the menu pose only when hosted play stops, not when paused. Existing shared menu framing explicitly excludes gameplay, so it cannot correct this mismatch.

### Most likely root cause
Pause roots retain the menu design-camera world transform while the actual shared camera has a gameplay pose/projection. A raised or rotated Boxing view therefore projects the menu panel away from its intended safe frame. FOV/aspect changes also change apparent panel size. This is a concrete source mismatch, not proof of the exact human screenshot's clipping extent.

### Alternatives and prior fixes
Translation-only nose-parallax compensation exists for Playing HUD, not Pause, and cannot correct rotation or FOV. Public Pause geometry already clamps to its live layout safe band; changing that geometry would not repair the mismatched camera basis. Native calibration/tracking and camera motion are not implicated by this path and must remain unchanged. No previous Pause fix was attempted in this session.

### Unknowns and reproduction
Smallest real check: start calibrated webcam Flow, pause, inspect full panel and controls; repeat Boxing with raised camera, then resume/re-pause and resize. Repeat VR Pause to confirm the unchanged native panel placement. Current pixels, actual human camera values and gesture alignment remain Parent's build/video checks.

### Verification and recommended fix
Use the existing Root `home-kit.js` framing attachment to reproject ONLY the active shared Pause roots after public layout and native camera updates. Derive placement from each public part's current base, original design camera basis and ACTUAL camera pose/FOV, fitting the existing public layout to the active viewport. Do not modify public layout/base or the gameplay camera. Gate out XR and all other routes; restore roots when relinquishing ownership. No app callback or new debug API is needed.

Focused tests must execute this production attachment and actual public Pause presenter with real PlayCanvas vectors/quaternions/projection math, including Flow, raised/rotated Boxing, portrait/landscape, repeated ticks, public geometry updates, lifecycle cleanup and unchanged XR. Source-only checks cannot close product acceptance. Documentation is this diagnosis; broader release docs remain Parent-owned.

## Debugging record
Problem: webcam Pause camera mismatch.
Observed symptom: user reports Boxing Pause cut off after camera rises.
Root cause: public Pause uses menu-design world placement while native hosted camera changes pose/projection.
Evidence: runtime.js design helpers; public kit placement/update; index.js hosted attach; renderer applyHostedFlatPose.
Failed approaches: none in this pass; translation-only HUD correction is insufficient for rotation/FOV.
Corrective action: scoped active-camera Pause framing in existing home-kit attachment.
Verification test: actual source attachment/public presenter plus real PlayCanvas projection; real build/video remains Parent-owned.
Related components: home-kit.js, runtime context, public Pause/kit, native hosted renderer.
Remaining uncertainty: actual rendered clipping/gesture behavior and VR video acceptance.

## Results
Source ready for Parent integration, not product acceptance. Only `src/integration/home-kit.js`, `test/pause-active-camera-projection.test.js` and this diagnosis changed. No app patch is required: the existing `bindRound5` attachment already supplies the live host, screen, kit and camera. Runtime, app, index, supplier source/pins/config and all foreign changes are untouched.

The existing framing attachment now reprojects active flat Pause roots after update using the live camera position, full rotation and FOV. It fits the existing public layout to the viewport without changing the native camera, public bases, callbacks, target ownership, calibration/tracking or Playing HUD. Native target planes remain children of the moved roots. XR bypasses the projection and keeps the public kit's actual XR transforms, including the first transition frame. Existing cleanup/tick/reset behavior is retained.

Final check: `node --test test/pause-active-camera-projection.test.js test/integration-home-v2.test.js test/integration-gameplay-v2.test.js` passes **47/47**, zero skips. New focused projection checks pass **6/6**. JSDoc/no-any, public-import, component and production-CV-doc validators plus `git diff --check` pass. No broad npm/unit/supplier staging, build, browser, actors, model work or deployment ran. Initial test harness failures were a real PlayCanvas camera missing manual aspect mode and cleanup restoring window before public cleanup; both harness defects were corrected, not product assertions weakened.

Tests use the actual prepared public kit and Pause presenter (not copied layout), exact production runtime ray/world/pixel helpers, actual native default Boxing declaration, and actual public renderer `startHostedFlat` / `applyHostedFlatPose` methods. PlayCanvas Entity/Quat/Mat4/Camera project the resulting roots and visible panel/control corners including frame outsets. GPU allocation and canvas painting are stubbed; no screenshot/pixel claim. Cases cover 1600x1000, 1920x1080, 648x1000, 390x844; native default Flow/Boxing hosted poses; additional raised/translating/pitch/yaw/roll/FOV cases; a deliberately clipped old-menu basis; repeated ticks without drift; complete public update; live desktop-to-phone resize; public XR transforms unchanged; other routes and cleanup. Framing does not mutate the native camera pose or FOV.

Remaining gap: Parent must build the coherent candidate, capture actual webcam Flow/Boxing Pause and resume/re-pause/resize/native selection, capture VR Pause unchanged, then obtain the required fresh real-artifact review and latest-game E2E. Source-only results do not close .34. Child left these three files uncommitted for9f's coherent owned commit; foreign dirty work is excluded.

9f independently reviewed the exact implementation and production projection tests. The final combined owned .33/.34 source run passes134/134, zero skips,2756.14604ms (`.tmp/p0-33-34-owned-final.tap`). Syntax/JSDoc/public-import checks pass. The separate wider host suite has one current song-center Preview gain failure (expected0.9976311574844398, actual1) handed to Parent/a841; this fix does not change preview/audio or that test. No new app import, supplier export or app patch is needed. Actual tracking/measurement flags and native camera position/rotation/FOV are unchanged; only flat shared Pause root transforms are owned here.
