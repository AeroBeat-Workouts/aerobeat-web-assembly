# Keep VR panel frames attached and restore theme interactions

Current decision: use UI 960089a directly over publisher 5735712, preserving both sparse geometry and seasonal frame depth. Winter c0a7839 expands drawing to a centered clearing. Both sent for intake. Fresh QA acdbf0f0 inspected 48 oblique eye views and six snow captures. No gaps or connected strokes. Slightly darker rim after returning to Aqua, no visible opening; compare at Latest. Five local rows passed; Latest pending.

Resumed after bb75 clearance at 12:44 PM ET. Latest Game 2a6c603b+ with UI 4fca350 and Winter c0a7839: Guest Aqua reached Home in the same XR session for all five angles, no errors. QA 60f65c4b-de64-4de9-ba09-7b1119a0e814 verified running, then passed all ten eye images in .themes6d/served-guest-2a6c. No visible gaps or stereo mismatch. Guest does not test seasonal themes.

5wfcs.1: Aero bb1f84f restored nearby grass. Clearance passed on Spark C but the yellow field was barely visible in .themes6d/land-first. 8143202 enlarged the yellow blooms and increased their share without adding plants. Source clearance and meadow checks passed. In .themes6d/land-second the field still looks dark and narrow. 095e7ba captured the blue dome and towers from the running scene without menus. 790dc3b rounded the heads. QA 8c040992-9957-41a4-916d-8114ad716dc1 verified running and reviewed ten land-third images. Picker, nearby grass and flower location passed, but the east field still looked thin and dark. The east bank exposes the shaded petal sides at 44+ m. 7262945 brightened the yellow petals and staggered their depth. Spark clearance and meadow tests passed. Fresh QA d219cc04-8d89-46f9-9366-e36d4ac4c098 verified running then passed ten stereo images in land-fourth: bright field below-left of blue balloon, scatter elsewhere, close grass and distinct city picker. Sent to 81cf; Latest pending.

rj9ne.1: Assembly 2a6c603b supplied the mapped beat but no preference; Aqua only used it at positive Fever intensity. bb75 confirmed the existing Reactive control, on by default, saved on device. Coder 0886f985-f156-4427-99de-a3f09870a3b7 verified running, delivered Assembly 319b783e. Aqua 9f7a1ef separates vertical bounce from rainbow tint, preserving peak Fever lift. Spark C beat-game combined build succeeded; focused integration-theme-picker Reactive test passed. Next: exercise the actual control and compare ordinary beats on/off with side cues, both eyes. Copy 7941.

Local Assembly 87f88797 over be2d3ae9: checked generated sources against UI, Winter and Aqua 447eb387. Guest Aqua and mocked Pro through all four themes and back to Aqua reached Home at all 30 stereo viewpoints. Mocked sessions block song archives. See .themes6d/sparse-guest, sparse-pro and sparse-snow. Platform drag left ink at zero. East stroke grew 0 → 1121 → 22372 → 43625 and faded on release. A second stroke was separate. QA acdbf0f0-e6f4-48bd-b1aa-a859044a1942 verified running: inspect both eyes for gaps and ink. Earlier Winter QA e0db9175-4e6a-47c5-a486-2433c2c5a810 passed front, side, release and UI priority. No physical device or performance claim.

Source check: validate-menu-kit-api.js passed depth and restoration assertions, then failed “Default hover uses the exact approved name” at 1127. Unmodified publisher UI fails identically at 1122 with renderer dependencies resolved. Synthetic utility hover → tick → textDraws lacks the exact Show Surroundings string. Not introduced by panel changes. No tooltip fix attempted. Confirm name versus draw timing with the utility owner; retain assertion.

 Publisher is now pico/session-81cfd4e4-cb92-4d8b-81e1-1457b99971a5, replacing 467 below. Hand off each verified slice there and report to bb75. Coordinate shared art with 7941. Prior theme-clearance scope delivered 6/6; new scope has 14 required rows in the owner session, no new goldens.

- thujg: first candidate used a regenerated stale dependency. QA 130dc5b5-9899-4c95-a2f9-b1038a39bff9 stopped without verdict. Rebuilt with exact pin. Recovered all 40 images in .themes6d/pinned after interruption. Fresh QA 4d35dfc3-ae8d-4740-a274-85d3ff50882e verified running: inspect joins in both eyes against baseline.
- gwxta (snow): test trigger down, drag, release on clear snow and compare visible marks with draw state. Fix the failing layer and check UI priority.
- Approved via bb75, including runtime: 5wfcs.1 (land) city/dome preview, closer grass and field of flowers below and left of the right blue balloon. Keep flowers away from the player. Then rj9ne.1 (beats) Aqua shapes move outside Fever.
- 5wfcs.2 (balloons) touch pattern colors and rainbow Fever, no puff replacement. rj9ne.2 (wind) click turbine, beat air, athlete-driven gusts. rj9ne.3 (lights) Winter strings and aurora. rj9ne.4 (finale) quay lights and finale. gcy1p.1 (fireworks) note, pulse and workout bursts in four approved colors. Exact decisions on parents; xkchc skies accepted unchanged.
- For each: check real interactions, normal/Reactive/Fever as affected, preserve readability, review current renders independently, update READMEs, push topic commits and verify Latest before closing.

Active · aerobeat-web-assembly-thujg · pico/session-6d349cb9-597f-4f0c-8c7e-162b14e1dbec · Maximum safe integer

Derrick saw a gap in Winter from the side on Quest 3. Preserve Aqua's appearance and each theme's design. The Coordinator assigned the fix under the approved theme kit. Coordinate shared edits with 7941; 467 integrates. No sky changes, publishing or golden updates.

1. Compare Latest Game c3c18990 Home panels from a translated stereo viewpoint 30–45° left, right, above and below, with Aqua as reference. Use assigned Spark C CPU and normal VR controls. Label any browser-only mock account separately from Guest.
2. Trace the join, fix the owning source and add these views to the theme check. Run affected tests and repeat on the real local game.
3. Hand off to 467, inspect Latest and collect independent review. Record results and push. Tracker keys aqua, winter, aero, ny, latest-game, latest-ui in the owner session. These check the actual join, not a new mockup.

References: verification standard (Nov 30), theme kit and release process (Dec 1). Research child e7645659-3e8b-45dd-8ca3-f4d8bbd0c128 verified running: locate shared render path read-only. Returned: source confirms 12 px depth mismatch. 7941 cleared shared UI. Coordinate sparse geometry with 0b3d.

## Winter diagnosis before edits (gwxta)

Problem: “In the winter theme in VR, drawing on the snow using your pointer + trigger is not functioning.” Expect a visible line on nearby unobstructed snow.
Observed symptom: on served Winter Home, point 2.2 m east and sweep the trigger across 1.7 m. No mark, zero stroke texture throughout. Repeat north: visible line and texture sum 0 → 2498 → 50729 → 98572, decreasing on release. Farther north the navigation controls intercept the beam.
Root cause: runtime.xr.onPress → verbs.nearestOnRay → surfaceHit rejects anything outside buildDraw's 4 m wide north-only rectangle. The working strip is largely behind Home. Not a general trigger or shader failure: both work north. No hovered control on the side. Exact physical Quest aim unknown.
Evidence: .themes6d/snow-before and side-before, served interactions mocked auth, IWER. Failed approaches: none; used clean route and read texture rather than a probe-only URL.
Corrective action: center the same world-space mapping on the clearing. Exclude the opaque platform and break interpolation across it. Preserve UI priority, edge fade and desktop reach.
Verification test: repeat side and front sweeps, release, platform exclusion and navigation. Check edge regression and both eyes. Related files: Winter src/index.js, shaders.js and tools/draw-edge.mjs. Remaining uncertainty: visible density and costs at expanded coverage.

## Diagnosis (before edits)
Problem: Winter and New Year's Home frames should touch the backing at every angle.
Observed symptom: c3c18990+ served UI e3f410e (not the checkout pin 7420297) shows snow between lights and Home, reversing sides as the viewer moves. The New Year gold strip also separates. Guest Aqua is continuous.
Root cause: Home uses web-ui kit.js panel -> reskinPart -> FACE and FRAME in theme-materials.js. The seasonal cap is 12 design pixels ahead of the face; both shaders cut at the same 10 px line. There is no inner wall. The gap changes sides, unlike a wrong texture size. Aero already paints directly on the face. No previous fix attempted here.
Evidence: .themes6d/baseline and baseline-guest. All four active themes, five stereo pairs each, mocked auth plus separate Guest Aqua.
Corrective action: shift only the seasonal slab back by its half-depth. Keep native glass centered, dimensions, paint and animation intact.
Verification test: check cap and face depth when changing skins and restoring Aqua; repeat Setup VR → Home → Settings → Themes → Switch → Home. Move 38° around the hero panel in four directions, not gaze only, checking both eyes.
Result: QA 4d35dfc3 inspected 32 oblique local images on d7f02a4. No gaps, bulbs, gold, glass and lacquer preserved. No additional geometry needed. Motion and served parity not proved by stills. No physical headset claim. Asked 81cf to cherry-pick the fix onto the current UI, not downgrade to the local test pin. 7941 cleared shared edits. Keep compressed sky and strips, fallback, Aero 10 MiB core, rock cleanup, white bevel and readable cues. Compare the same passage with Reactive off/on outside Fever.
