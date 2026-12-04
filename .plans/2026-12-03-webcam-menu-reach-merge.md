# Webcam menu comfort reach and merge confirmation

Status: PROPOSAL / NOT IMPLEMENTED. Next release only; NOT a 0.1.3 pickup.
Bead: aerobeat-web-assembly-zffk.9. Owner: menu integration Lead4672642e; proposal worker84f6bff9; Coordinator43415.
Authority: Coordinator relayed Derrick's Dec3 22:25 ET webcam feedback; design approval pending.
Decision now: review the static mock before any production behavior or visuals change.
Next check: Derrick reviews the merged-cursor transition and Merge/Dwell default; input owner confirms the calibrated-span handoff.
Mock: `.plans/mockups/webcam-menu-reach-merge.svg` (diagram, NOT a runtime capture or approved golden).
Keep this proposal separate from the active 0.1.3 startup replay; no runtime or release work in this proposal.

## Goal and scope
- Make all menu corners comfortable with EITHER hand; avoid overlap-induced identity glitches.
- Webcam menus ONLY. Do not change gameplay/body-grid judgement, XR, mouse, touch or scene/theme.
- Retain target availability, movement/resting-wrist guards, action destinations and one-fire/rearm rules.
- No pickup449, calibration rewrite, CV threshold relaxation, new tracker or parallel input pipeline.

## Proposed mapping (review, not final tuning)
- Work in mirrored native-video pixel coordinates: X=(1-x)*videoWidth, Y=y*videoHeight; mirror ONCE.
- Anatomical left/right remain names, not sorted X positions. Output uses menu canvas CSS pixels, not DPR pixels.
- Let S be reliable shoulder-to-shoulder distance in that same aspect-correct pixel space.
- For EACH hand, R is that hand's own current-camera calibrated shoulder→wrist span, as Derrick requested.
- Do not infer per-hand lengths from a shared wrist-to-wrist span or recover them from padded bounds.
- Current SDK exposes no established per-hand span handoff here. Confirm the producer's read-only seam first; until available/valid use R=1.6*S.
- Before explicit Play-time calibration, use that fallback; add NO menu/Setup calibration or invented metric/metre conversion.
- Anchor EACH box at that hand's own shoulder. Left: X=[shoulderX-0.85R, shoulderX+0.15R].
- Right: X=[shoulderX-0.15R, shoulderX+0.85R]. Both: Y=[shoulderY-0.6R, shoulderY+0.7R].
- Map each entire box independently to the FULL menu grid, never half the grid; clamp output to its edges.
- Apply light One-Euro smoothing to valid menu points using pose timestamps; tune lag with recorded motion.
- Keep confidence/staleness rules; missing shoulders/wrists cancel confirmation, not a frozen active cursor.
- Reset smoothing/gesture on camera, calibration, mode or menu lifetime change; do not smooth across a lost track.

## Proposed interaction (four mock panels)
1. Separate: either wrist hovers any eligible target; two distinct cursor elements.
2. Hover: establish one unambiguous eligible target; no action from hover alone in merge mode.
3. Merge entry: physical wrist distance/S <=0.25; two valid wrists become ONE midpoint cursor.
   Confirm the already-hovered target once on entry, only if original guards still permit it.
   No target/ambiguous different targets/already-merged arrival: no selection; separate and hover first.
   Freeze the initiating hand's box transform for the merged midpoint; ignore individual wrist IDs while merged.
   This avoids averaging two differently mapped cursors or jumping when anatomical IDs swap.
4. Stay merged through 0.25<distance/S<0.35; exit only at >=0.35, then reacquire separate hand identities.
   Keep selection consumed until separation and the existing leave/rehover rule; never repeat while merged.
- Proposed webcam-menu setting: “Selection: Merge / Dwell”; dwell is the alternative, never simultaneous.
- Dwell: one reliable wrist holds an eligible target using existing520ms hold duration; preserve leave-to-rearm.
- Missing both wrists, stale input, disabled target or moving menu cancels either confirmation path.

## Correct source owners and existing seams (read at dac2f22e)
- THIS repo owns menu mapping/selection: `src/menu/webcam.js:34–41,95–107`, `src/menu/hands.js:135–187`.
- Current mapping is mirrored cover-fit, NOT a comfort box: `src/phone-cv-marker-window.js:16–19`.
- `src/menu/runtime.js:745–768` draws the current wrist elements; future merged visuals require mock approval first.
- Camera/CV stays through existing `production-cv-service.js` and `@aerobeat/web-vendor-mediapipe` imports in webcam.js16–20.
- Calibration producer is sibling `aerobeat-web-input/src/body-grid-service.js:1228–1251,1555–1583`.
- Assembly `src/service-graph.js:7,94` creates that producer; package.json118 pins the file dependency.
- No SDK edit is proposed now. Future owner must confirm a read-only current-camera model handoff; no public menu handoff was established here.
- Existing safety/source checks: `test/menu-hands.test.js`, `test/menu-kit-core.test.js`; retain mouse/XR branches.

## Recorded-fixture E2E plan after approval
- Reuse the existing recorded-video seam with explicit AEROBEAT_E2E_CAMERA_Y4M; remote runs ALSO need AEROBEAT_E2E_BROWSER_CAMERA_Y4M matching the real browser argument.
- Existing original clip: sibling `aerobeat-input-camera-tracking/.testbed/assets/fixtures/flow/swings/left-and-right-hands/same-direction/lr6->lr12/flow_swing_lr6->lr12_repeat_04_take_01.mp4`.
- That clip exists; derived `.tmp/integration-e2e/cache/person-shifted.y4m` and `.tmp/013-held-tpose.y4m` are NOT new menu-gesture coverage.
- Plan recorded runs with left-only and right-only reaches to all FOUR grid corners, in wide and portrait menus.
- Plan separate→hover→merge→hold→exit→rehover: exactly one real selection, no duplicate or unrelated target.
- Plan overlap with real detector identity swaps; midpoint must stay one element without rearming/jumping.
- Plan distance sweeps around0.25/0.35, missing/stale wrists and reacquisition; preserve hysteresis and cancellation.
- Plan absent calibration/valid shoulders fallback, unavailable shoulders safe cancellation, and explicit dwell mode.
- GAPS: no clip has been verified here for unilateral four-corner reach, threshold sweeps, overlap/ID swaps or dwell selection.
- Reuse existing recordings where they actually contain those gestures; acquire missing owner-approved recordings before claiming coverage.
- Synthetic pose unit fixtures can check formulas/state edges, NOT actual video/CV or installed menu acceptance.
- Future real checks must run recorded pixels through production CV and native targets, retaining console, action-count and screenshot evidence.

## Review, implementation and documentation order
1. Derrick reviews the static diagram's merged-cursor appearance/transition, target latch and Merge/Dwell default. Per-hand shoulder→wrist reach is already the requirement.
2. Register the approved mock revision and affected states/tiers before implementation; keep existing0.1.3 design truth unchanged. Assign producer/host/selection owners and confirm the span handoff.
3. Extend existing focused source tests, then run the affected real recorded-fixture journey; preserve unaffected input tests.
4. Capture proposed visuals on actual build for approved-mock comparison; this SVG is not an approved golden or a PASS.
5. Update owning README/webcam instructions and applicable producer docs with the eventual approved behavior; not in 0.1.3.

## Proposal checks / handoff
- Only this plan and the labelled static SVG were created. No product/SDK/driver/current-plan edit or runtime action.
- XML syntax, four-panel labels, source references and scoped whitespace checked; proposal-only, no functional/fidelity acceptance.
- Simpler option: retain the current cover-fit and two-wrist hold, but that leaves the reported corner/overlap problem.
- Prefer one menu-local mapper/gesture state over a second pose producer; tradeoff is a small read-only calibration handoff still to confirm.
