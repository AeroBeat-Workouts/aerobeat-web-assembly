# Playing HUD follow: current Root boundary contradicts the proposed flag cause

## Exact observed failure

Parent relayed a moving left Playing HUD and UI92's source finding: public `hud-panel`, `hud-song`, `hud-pause` and scroll controls do not carry `hudPlate`, while score/feedback do. I did not personally observe current-build movement. The missing flags are not by themselves a Root failure.

## Expected behavior

The active webcam Playing UI should retain its design/screen placement during nose-camera parallax. Gameplay, equipment and genuine world anchors must retain native geometry. No new SDK flag, presenter body or renderer is authorized. Calibration85a075fa is already pushed and must not wait on this diagnosis.

## Execution path

`app.js:showFlatGameplay` mounts `renderPlayingV2`. `flatGameView` supplies explicit `xr:Boolean(run.xr)`. `gameplay-v2.js:present/syncHudLock` takes every public Playing part except `hud-feedback`; it never reads `hudPlate`. It reattaches on part count/identity or XR-view change after `shared.update`. `webcam-hud.js:lockWebcamHud` applies camera-position-minus-design-eye translation to the captured anchors on `postupdate`, after renderer/kit updates. That compensation offsets camera movement; it is not additional nose-follow logic. Listener removal is tied to screen/kit lifetime.

The hosted native renderer changes the shared camera through `applyHostedFlatPose` and production parallax. It does not inspect shared Playing part flags. The public kit uses the existing design-camera projection and positions; its update also does not inspect `hudPlate`.

## Root cause and alternatives

The proposed missing-flag-to-Root-follow path is not present in current source. The initial understanding was therefore incomplete: all named left-side parts already belong to the existing compensation set. The only excluded part is `hud-feedback`, explicitly documented as world-anchored by the existing adapter.

Actual movement's root cause is UNKNOWN. Plausible alternatives needing actual evidence are a stale artifact, a camera projection/pose mismatch, a replacement/reflow timing issue, or a different legacy overlay. Legacy Combo/Score/Multiplier belongs to f324/a6's separate lane. Nothing here establishes any of those alternatives as the cause.

## Previous fixes and unknowns

No HUD product change was attempted in this lane. Existing compensation predates calibration changes. Unknowns: exact current build/run showing movement, projected coordinates of actual left parts against the actual camera, and whether Parent's request intentionally changes the existing world-feedback policy. A question was sent rather than silently changing feedback anchoring or adding a duplicate compensation path.

## Minimal reproduction and verification

The reported physical failure is not reproduced here. Existing source reproduction moves the actual adapter fixture's camera and asserts compensation of public score/panel/song/pause, unchanged feedback and listener cleanup. `node --test test/integration-gameplay-v2.test.js` passes30/30 with zero skips. Log `.tmp/webcam-playing-hud-current-boundary.tap`. This is synthetic source evidence, not actual pixels or installed acceptance.

Next genuine check: on Parent's current actual candidate, record left-part identities, projected bounds, camera position/rotation/FOV and listener lifecycle across real nose movement and screen replacement. Keep actual screen data and native tracking; do not inject freshness or a new renderer. Capture actual video and before/after projections. Confirm feedback policy before changing it.

## Recommended action

Do not patch a nonexistent `hudPlate` gate. Keep the coherent calibration boundary freeze-ready. Await the current-build failure evidence or a deliberate whole-set feedback-policy decision, then make the smallest demonstrated Root correction. Bead `aerobeat-web-assembly-0ruxr.11` remains open for this bounded follow-up.

## Debugging record

Problem: Reported webcam Playing HUD movement.
Observed symptom: Parent's report; proposed source flag explanation does not match current Root.
Root cause: Unknown; missing hudPlate flags cannot explain a selection loop that never reads them.
Evidence: Actual app/adapter/helper/public-kit/native-camera path; existing30/30 source suite.
Failed approaches: None; no speculative patch attempted.
Corrective action: Preserve current source; obtain actual projected-boundary evidence and settle feedback policy.
Verification test: Current-source camera compensation passes; real candidate/video remains required.
Related files/components: app.js, gameplay-v2.js, webcam-hud.js read-only; public Playing and native hosted camera read-only.
Remaining uncertainty: Current-build cause, visual acceptance and intentional feedback anchoring.
