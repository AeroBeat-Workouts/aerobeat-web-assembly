# Webcam menu comfort reach and merge confirmation

Status: APPROVED FOR NEXT RELEASE, NOT IMPLEMENTED. One-hand Option A and its ring/latch visual are now approved. NOT 0.1.3.
Beads: aerobeat-web-assembly-zffk.9 and .10 (completed proposal deliveries); .11 (approved implementation/comparison, blocked on0.1.3 umbrella.3). Owner: Lead4672642e; worker84f6bff9; Coordinator43415.
Authority: C4 relayed Derrick's Dec4 07:11 ET decision: approve one-hand Option A—hover, ring fills during a brief hold, button locks, then a small downward wrist flick confirms—with the mocked ring/latch visual. If reliable, this may REPLACE the previously approved two-hand merge as the default. Dwell remains the Settings fallback.
Decision now: preserve the 0.1.3 cutline. Build and measure the one-hand gesture against the two-hand merge in the NEXT release, using real recordings. The Dec3 two-hand approval remains the comparison baseline, not an unchangeable default.
Next check after 0.1.3: confirm the producer's per-hand calibrated-span handoff, implement the approved one-hand gesture/visual, and measure reliability and tuning on real recordings before selecting the default.
Mock: `.plans/mockups/webcam-menu-reach-merge.svg` (diagram, NOT a runtime capture or approved golden).
Keep this proposal separate from the active 0.1.3 startup replay; no runtime or release work in this proposal.

## Goal and scope
- Make all menu corners comfortable with EITHER hand; avoid overlap-induced identity glitches.
- Webcam menus ONLY. Do not change gameplay/body-grid judgement, XR, mouse, touch or scene/theme.
- Retain target availability, movement/resting-wrist guards, action destinations and one-fire/rearm rules.
- No pickup449, calibration rewrite, CV threshold relaxation, new tracker or parallel input pipeline.

## Proposed mapping (review, not final tuning)
- Work in aspect-correct, player-facing video pixels; honor the producer's mirrored flag/current mapping and mirror ONCE, never flip already-mirrored coordinates again.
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

## Approved two-hand Option A (first four panels; still NOT IMPLEMENTED)
1. Separate: either wrist hovers any eligible target; two distinct cursor elements.
2. Hover: establish one unambiguous eligible target; no action from hover alone in merge mode.
3. Merge entry: physical wrist distance/S <=0.25; two valid wrists become ONE midpoint cursor.
   Confirm the already-hovered target once on entry, only if original guards still permit it.
   No target/ambiguous different targets/already-merged arrival: no selection; separate and hover first.
   Freeze the initiating hand's box transform for the merged midpoint; ignore individual wrist IDs while merged.
   This avoids averaging two differently mapped cursors or jumping when anatomical IDs swap.
4. Stay merged through 0.25<distance/S<0.35; exit only at >=0.35, then reacquire separate hand identities.
   Keep selection consumed until separation and the existing leave/rehover rule; never repeat while merged.
- APPROVED: Merge default; Settings offers520ms Dwell fallback, never simultaneous confirmation modes.
- Dwell: one reliable wrist holds an eligible target using existing520ms hold duration; preserve leave-to-rearm.
- Loss of the required wrist(s), stale input, disabled target or moving menu cancels the relevant confirmation path.

## One-hand Option A — APPROVED Dec4 07:11 for the next release
- ONE available wrist owns each gesture until completion/cancel. No second-hand gate, ghost wrist or two-wrist merge detector.
- Retain that hand's own-shoulder FULL-grid box and per-hand R/fallback above. Dwell remains available without a second hand.
- Public signal check: sibling `aerobeat-web-contracts/src/pose-shapes.js:4–17` exposes x/y/confidence and frame timestamp, NOT size/depth/openness.
- Actual worker `aerobeat-web-vendor-mediapipe/src/mediapipe-worker.js:371–405` publishes13 body landmarks including wrists/elbows/shoulders; no fingers, z or wrist box.
- Menu currently consumes wrists only (`src/menu/webcam.js:30–41`); planar motion is derivable from existing measured poses, not a shipped gesture detector.
- A RECOMMEND: brief hover-hold, then a small downward2D wrist flick to confirm the latched target. Distance/hold/flick timing need recorded tuning.
- A tradeoff: no new producer; short travel but extra movement versus Dwell. Jitter/drift may mimic flick; deliberate pre-hold and directional motion must be tested.
- B: quick forward push/jab. Wrist growth/depth are UNKNOWN; 2D elbow extension is only a proxy, not proof of a forward push.
- B tradeoff: potentially intuitive but more shoulder effort, foreshortening/occlusion and false extension triggers; producer signal work needed before feasibility claim.
- C: closed→open hand. Openness/finger data are UNKNOWN/producer dependency; current pose landmarks cannot establish this gesture.
- C tradeoff: little arm travel but finger dexterity demand, self-occlusion and accidental opening; requires a separately approved producer capability, not this work.
- A state sketch: hover → brief hold fills ONE pointer ring → latch target/ring → downward flick gives ONE confirmation pulse → consumed.
- Measure flick before menu edge-clamping; freeze the displayed ring/target during the short gesture so corner targets cannot jump to neighbours.
- Abort on expired gesture window, wrist loss/active-hand reassignment, target invalidation or menu movement; keep existing safety guards.
- Anatomical names are NOT persistent hand-track IDs; silent mislabelling after occlusion remains a recorded-test risk.
- Rearm only after that ONE wrist settles and leaves/re-enters; held/repeated motion must not repeat selection. No other wrist needed to release.
- One-hand gesture mode must not also auto-fire Dwell at520ms; Dwell is an explicit alternative for athletes who cannot flick.
- Review decision: approve A/downward direction and ring/latch transition, prefer Dwell, or fund producer exploration for B/C; no new calibration.

## Correct source owners and existing seams (original dac2f22e; signal check at2fd3d7a3)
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
- One-hand recorded tests: absent opposite wrist, left/right active wrist separately, all corners, hold→flick once, repeated flick/no repeat, settle/leave/rehover rearm.
- Negative cases: ordinary reach, tremor/drift, held hover, neighbouring targets, ID change/occlusion/loss; verify Dwell-only520ms and no parallel gesture activation.
- Include bottom-edge flick visibility and limited range/fatigue review; B needs measured forward evidence, C needs real hand-state evidence if ever approved.
- GAPS: no verified recordings for those one-hand gestures/negatives, unilateral corners, threshold sweeps, overlap/ID swaps or dwell selection; no B/C signal proof.
- Reuse existing recordings where they actually contain those gestures; acquire missing owner-approved recordings before claiming coverage.
- Synthetic pose unit fixtures can check formulas/state edges, NOT actual video/CV or installed menu acceptance.
- Future real checks must run recorded pixels through production CV and native targets, retaining console, action-count and screenshot evidence.

## Review, implementation and documentation order
1. Option A/two-hand Merge default and520ms Settings Dwell are approved; tomorrow Derrick reviews ONLY the new one-hand candidate and pointer transition.
2. Register the approved mock revision and affected states/tiers before implementation; keep existing0.1.3 design truth unchanged. Assign producer/host/selection owners and confirm the span handoff.
3. Extend existing focused source tests, then run the affected real recorded-fixture journey; preserve unaffected input tests.
4. Capture proposed visuals on actual build for approved-mock comparison; this SVG is not an approved golden or a PASS.
5. Update owning README/webcam instructions and applicable producer docs with the eventual approved behavior; not in 0.1.3.

## Proposal checks / handoff
- Only this same plan and static SVG were modified for .10. No product/SDK/driver/current-main-plan edit, runtime action or HEAD change.
- XML/labels/owned whitespace checks only; SVG remains UNRENDERED here (prior renderer unavailable; no install/browser); no functional/fidelity acceptance.
- Simplest one-hand option is520ms Dwell alone; A adds an intentional motion but more fatigue/tuning. B/C add unproven producer needs, so defer them.
- Prefer one menu-local mapper/gesture state over a second pose producer; per-hand calibrated-span handoff remains unconfirmed. Parent owns QA/commit/forward.
