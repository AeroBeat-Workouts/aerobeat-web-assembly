# Transition cue v4: live timing review

Status: complete for this review slice. V4 sourcea10e9e94 is published at the same review URL and independently public-verified09:18 ET Dec4. All seven original assets remain unchanged. This is not production UI approval or installed feature acceptance.

## Current approved artwork slice

C4 relayed Derrick's exact instructions08:34. Parent.6 remains claimed by Lead71; focused coder.6.2 owns v4 HTML and the derived clean saber only. Lead owns original intake, docs, rendered QA and publication handoff. Plan and untouched originals checkpoint ee08d051 pushed before code. Coder60fb0ada-10c6-4e64-a23e-6bf5cac5344e launched standalone and verified running08:41; scope is exactly the two implementation files, no publishing or runtime edits. Artwork5ba32c96 plus the focused front-foot correctiona10e9e94 are pushed. Parent383 independently passed the actual affected Chromium page and existing timing controls. Publisher6364 has replaced the same review page; Lead392 verified its exact bytes and actual public rendering. Review scope is complete. No more verification is needed.

- Originals are in mockups/assets/derrick-v4/: boxing-glove.svg, flow-sword{,-2,-3}.svg, flow-sword-in-progress.png, footprint.svg and arrow.svg. Remote originals stay untouched.
- Boxing: one supplied left palm-up glove with knuckles up, plus its horizontally mirrored right copy. Preserve the supplied silhouette and cut-outs, not provisional v3 details.
- Flow: use filled flow-sword-3 as the reference, not the hollow earlier files. Parent inspected its rendered SVG and the progress PNG. Redraw one clean, minimal-point upright filled beam, rounded tip, compact collar and handle/pommel matching that reference. Cross two rotated copies; handles do not touch and the icon stays inside the circle. No invented large crossguard or hollow beam.
- Footprint: use the supplied print plus a mirror, preserving separate forefoot/heel. Rear-moving foot rotates outward away from the front foot; front foot remains pointing up.
- Arrow: supplied up arrow rotated horizontal, points and swings toward the next lane and back.
- Keep true contour interpolation from crossed sabers to gloves, not a crossfade. Preserve all three independent exact-ms controls and pause/manual behavior. No lettering/dev labels in the world cue. Update the existing large icon sheet from the same artwork.
- This is an authorised revision of a review mockup, not production UI recreation or an approved full-page golden. Supplied art is the source geometry truth; rigid transforms, theme tint and the explicitly requested clean saber redraw are intentional. Functional geometry checks and real rendered captures protect this slice; no new matcher, parser framework or product acceptance gate.
- Publish only this review candidate through existing publisher6364 after affected QA. No game runtime, production release, SDK or generator changes.
Beads: aerobeat-web-assembly-vzbl.6 owned by Lead71; .6.1 is the focused controls-coder lane.
Owner: Task Lead session-71ffe928-8498-46be-9215-f39fd4eb9f07. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8.

## Parent QA finding — front foot during the swap

- Observed: actual Chromium parent378 at5ba32c96 fails `front foot stays up at 0.25/-1`. Captured quarter-stance shows the forward left print tilted; footPose reports y=+0.36 and angle=+0.08rad. Endpoints pass.
- Expected: Derrick08:34 says the front foot keeps pointing up while the back foot turns outward, including intermediate positions.
- Path: query frame=.25 → renderer/large-sheet footPoint → footPose → interpolated rear factor. The current factor uses the whole swap fraction even while that foot is ahead of centre.
- Root cause: angle is keyed to swap progress, not actual rear position. A front foot therefore acquires outward rotation prematurely. Direct formula and actual screenshot agree.
- Alternatives: source SVG orientation or winding would tilt the endpoints too; they do not. Clock jitter is excluded by fixed frame=.25. This is not the earlier signed-zero test issue.
- Previous fixes: none for intermediate front-foot orientation; coder checked endpoints only. Unknown: corrected rendered intermediate result until rerun.
- Minimal reproduction: open stance at frame=.25 and .75; inspect the forward print and footPose. Verification: same parent runner requires every sampled forward foot angle numerically zero, rear angles outward, with opposite travel and preserved endpoint poses/bounds.
- Smallest fix: derive rear rotation amount from negative y, clamped at zero: only the foot behind centre turns. Leave timing, source paths and travel unchanged. Then rerun affected artwork/geometry checks and parent actual-page controls.

```text
Problem: front footprint rotates while still forward.
Observed symptom: parent378 fixed quarter-stance angle+0.08 at y+0.36.
Root cause: footPose rotation follows entire swap fraction instead of rear depth.
Evidence: actual screenshot and numeric renderer function; endpoints are correct.
Failed approaches: none; endpoint-only checks missed the intermediate state.
Corrective action: clamp rear-depth rotation to zero while forward.
Verification test: existing parent supplied-art runner, quarter/three-quarter poses and bounds.
Related files/components: transition-cue-v4.html footPose/footPoint.
Remaining uncertainty: actual corrected render pending.
```

## Decision and scope

C4 relayed Derrick's05:37 ET decision: v3 is much closer to final. Prepare live speed controls now. When Derrick supplies SVG paths, use his shapes for the morphs, then have bsgen6364 publish v4 at the SAME existing review URL. Do not publish placeholders as v4. This is a review page, not approved runtime UI or production release work.

Start from immutable v3 at c0ec575. Create transition-cue-v4.html; preserve v3 and its shapes for now. Add three labelled, independently live timing controls with current values in milliseconds: mode morph, lane-arrow motion and stance swap. Use native number steppers and/or sliders, not a settings framework. Defaults preserve existing motion: mode and stance2400ms per one-way swap, arrow950ms per outward-and-back cycle. Labels define these units. Exact integer-millisecond entry must work. Controls stay outside the world cue, which remains icon-only.

## Tasks

1. Complete: checkpoint dd859531 pushed before code. Parent .6 claimed by Lead71; coder fdb35afc-fabc-4966-b7ad-654319c34ed2 owns .6.1 and only the v4 HTML. Direct-child launch verified running05:41. Lead owns documentation and QA. Existing canonical Playwright/Chromium resolves locally; no fleet or server dependency.
2. Complete: HTML-only88f78945dba5295e2c0ccb7298de31430e0abb0d pushed/remote verified. Three native integer-ms steppers use simple independent phase-preserving cycle numbers. Existing WebGL/contour paths/themes/4MiB texture are unchanged. No product renderer/SDK/assembly files, dependencies, persistence or server added.
3. Complete: parent bash273 PASS on actual Chromium.400ms one-way mode measured799.13ms roundtrip;300ms arrow measured294.26left/298.86right;500ms one-way stance measured999.55. Arrow-only edit preserves mode797.59ms period. Exact1333/911/1877ms entry, pause/manual frame, all3themes/7iconcards and390px no-overflow layout PASS. Zero warning/error/pageerror/WebGLerror. Actual desktop1440x1250 and mobile390x950 captures are in mockups/captures/transition-cue-v4-controls-{desktop,mobile}.png and were visually inspected. Their numbers are test values, not Derrick's final choices. This candidate has no approved golden; not fidelity or installed acceptance. Coder scoped matrix fdb35afc-fabc-4966-b7ad-654319c34ed2 keys morph-speed/lane-speed/stance-speed3/3local-built PASS; .6.1 closed by its actual actor after parent QA, Dolt pushed. Parent .6 staysopen for SVG integration/publication. Stop controls verification here.
4. Complete: supplied artwork5ba32c96 and focused correctiona10e9e94. Source transforms and compound subpaths preserve glove holes and separate heel; actual contour interpolation is shared by the world cue and seven large cards. Clean rounded solid saber matches the two viewed references. Geometry:1001mode phases, maximum radius2.7099 against3.64inner circle; stance2.2461/arrow2.3070; themed scales fit their backing. Handles are separate. Parent383 passed all13actual rendered states, including quarter/three-quarter stance with front angle0/rear outward. Zero console/page/WebGL errors. Parent visually inspected corrected stance, actual supplied shapes, diamond, left arrow and enlarged sheet/mobile. Captures: mockups/captures/transition-cue-v4-art-*.png.
5. Complete: parent383 existing timing check with four-second software-GPU warmup (child observed a cold-start1216ms missing-frame gap; no assertion or timing code weakened).400ms mode one-way measured800.126ms roundtrip;300ms arrows299.967left/300.347right;500ms stance one-way1000.016roundtrip. Independent mode800.017. Exact1333/911/1877, pause/manual frame, all themes and390px layout passed, zero errors. Refreshed controls desktop/mobile captures. These remain test timings, not Derrick's choices.
6. Complete: docs/captures6546459b pushed, then publisher6364 updated only the existing index+17tracked captures at https://www.aerobeat-workouts.com/review/transition-cue/. Narrow cue-prefix invalidation I411HXG4AQRGVLOSYB6CVOYTDR completed; publisher proof97d621107f0cf7beeb5f0b5d7d8362b634ac9734. Parent392 independently verified actual200/28,092bytes/exact source SHA2560e57436f2ef2257589a191ebed40cdc780fd744fe5544c6fc4b11b1f6ca2ece8, then actual PUBLIC Chromium13states/five stance poses/three themes/containment/seven cards/mobile/errorsnone. Public gloves, corrected quarter-stance and enlarged sheet were visually inspected; primary public captures use the art-public prefix. Parent.6 is complete. Stop verification; report the published review to C4. No production/runtime assets or original SVGs were uploaded or changed.

Resolution of the finding above: a10e9e94 clamps rear rotation by rear depth; parent383 confirms front angles0 at both intermediate samples and unchanged outward endpoints±.32. Corrected render is no longer unknown.

Original feature tracker remains Lead71's six rows,0/6. Artwork coder60fb0ada-10c6-4e64-a23e-6bf5cac5344e owns scoped rows supplied-mode-art/supplied-stance-arrow/preserved-live-controls; evidence is local-built review work, not installed product acceptance. Controls-coder matrix is historical and separate. No extra framework or auditor. This review does not change source/store/SDK pins. C19 subsequently delivered positive controlled camera and IWER knee scoring on actual compiled GP18ebb builds; Lead71 consumed its import/guarded Start boundary under real-store.5. This still does not pass the original Mixed/directional/physical acceptance rows.
