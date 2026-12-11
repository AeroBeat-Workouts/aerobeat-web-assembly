# Playing HUD follow: isolate camera compensation from public layout

Current source result: product commit `0fe5bb2e` is pushed. The complete public Playing set retains its live design bases; only rendered roots compensate the camera. Focused128/128 and three source validators pass. The correct integration build passes1565 modules/2.09s. Fresh read-only reviewer `acc19c65-1dcb-4e38-bb79-23a92a58382a` found no actionable source defect or avoidable complexity after inspecting actual public scroll/base updates, body replacement and compile logs. No native world feedback or index/Audio/f324 source changed. Actual final-build movement/video acceptance remains open.

Parent-owned plan line34 still describes the old shared feedback exclusion; align it with the later whole-presenter approval while preserving separate genuine renderer world feedback. This is a nonblocking record correction, not another product gate. The initial investigation below is retained as history; the approved correction section records the demonstrated layout-base defect and final scope.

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

## Approved whole-presenter boundary and concrete host correction (12:32)

Parent repeated the approved WHOLE public Playing set requirement: include the shared presenter's feedback part as well. This is shared UI placement, not C19's separate native renderer world feedback or the old legacy DOM overlay. No new supplier flag is needed.

Further direct inspection found a concrete host design-coordinate violation: `lockWebcamHud` clones the initial base, then overwrites `part.base` with nose-camera-derived translation every postupdate. That corrupts the public presenter's current layout base and discards later scroll/layout movement by always restoring the original clone. It is unnecessary to mutate public layout coordinates to counter camera translation. The smallest correction is to leave every active public part's current base intact and compensate only its rendered root from that live base. Existing replacement/XR/lifetime ownership stays in the adapter.

Focused regression: under camera displacement, assert every actual public Playing part's design base stays unchanged while its rendered root is offset equally (including unflagged left parts, scroll controls and shared UI feedback). Exercise layout/body replacement and subsequent camera motion, and preserve cleanup. This fails the existing mutating helper and its feedback exclusion. Real movement video on Parent's next build remains required; this source failure does not by itself prove the cause of the earlier observed movie.

Build-command correction: the earlier plain `npm run build` used friend-release `vite.config.js`; its BeatSaver HEAD provenance drift was not an integration staging failure. Parent's normal `vite.integration.config.js` build succeeded with Audio07/A3 and calibration85a075fa. Use the correct integration config for this bounded source build; no bypass or unrelated repins.
