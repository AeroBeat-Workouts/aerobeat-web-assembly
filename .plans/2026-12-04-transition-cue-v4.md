# Transition cue v4: live timing review

Status: approved controls in progress; Derrick's SVGs pending.
Beads: aerobeat-web-assembly-vzbl.6 owned by Lead71; .6.1 is the focused controls-coder lane.
Owner: Task Lead session-71ffe928-8498-46be-9215-f39fd4eb9f07. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8.

## Decision and scope

C4 relayed Derrick's05:37 ET decision: v3 is much closer to final. Prepare live speed controls now. When Derrick supplies SVG paths, use his shapes for the morphs, then have bsgen6364 publish v4 at the SAME existing review URL. Do not publish placeholders as v4. This is a review page, not approved runtime UI or production release work.

Start from immutable v3 at c0ec575. Create transition-cue-v4.html; preserve v3 and its shapes for now. Add three labelled, independently live timing controls with current values in milliseconds: mode morph, lane-arrow motion and stance swap. Use native number steppers and/or sliders, not a settings framework. Defaults preserve existing motion: mode and stance2400ms per one-way swap, arrow950ms per outward-and-back cycle. Labels define these units. Exact integer-millisecond entry must work. Controls stay outside the world cue, which remains icon-only.

## Tasks

1. Checkpoint this plan and claim a new child Bead under vzbl. One focused coder owns only the v4 HTML; Lead owns documentation and QA.
2. Prepare independent live controls. Preserve the real WebGL scene, themes, contour interpolation, manual frame/pause controls and memory budget. No product renderer/SDK/assembly changes, no dependencies or new server.
3. Parent uses existing local Chromium/Playwright setup to exercise all three real controls, values and measured animation periods, pause/frame/theme controls, and capture the page. Require no page/console/WebGL errors. This candidate has no approved golden; captures are review evidence, not fidelity or installed acceptance.
4. Integrate supplied SVG source shapes when received; retain actual morphing rather than a crossfade. Recheck affected states and update mockups/README.
5. Commit/push intentional files and hand exact v4 pin to publisher6364. Publish only after SVG integration, then independently verify the same actual public URL and report to C4.

Original feature tracker remains Lead71's six rows,0/6. The coder may track the three review controls in its own scoped functional matrix with a real screenshot; this does not change product acceptance. No extra proof framework or audit. Source/storage and GP pins remain unchanged; C19 separately fixes its camera-coordinate test fixture before final actual scoring.
