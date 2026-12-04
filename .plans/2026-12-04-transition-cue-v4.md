# Transition cue v4: live timing review

Status: implementing Derrick's supplied SVG artwork, received08:34 ET Dec4. All seven originals copied successfully from cookie Downloads without modification. Controls remain complete; v4 is still unpublished.

## Current approved artwork slice

C4 relayed Derrick's exact instructions08:34. Parent.6 remains claimed by Lead71; focused coder.6.2 owns v4 HTML and the derived clean saber only. Lead owns original intake, docs, rendered QA and publication handoff. Plan and untouched originals checkpoint ee08d051 pushed before code. Coder60fb0ada-10c6-4e64-a23e-6bf5cac5344e launched standalone and verified running08:41; scope is exactly the two implementation files, no publishing or runtime edits. Next passing check: actual Chromium displays the supplied glove/foot/arrow and clean filled saber, including the enlarged sheet, correct morph/stance/arrow motion and unchanged controls; then bsgen6364 publishes the same review URL and Lead verifies it.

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

## Decision and scope

C4 relayed Derrick's05:37 ET decision: v3 is much closer to final. Prepare live speed controls now. When Derrick supplies SVG paths, use his shapes for the morphs, then have bsgen6364 publish v4 at the SAME existing review URL. Do not publish placeholders as v4. This is a review page, not approved runtime UI or production release work.

Start from immutable v3 at c0ec575. Create transition-cue-v4.html; preserve v3 and its shapes for now. Add three labelled, independently live timing controls with current values in milliseconds: mode morph, lane-arrow motion and stance swap. Use native number steppers and/or sliders, not a settings framework. Defaults preserve existing motion: mode and stance2400ms per one-way swap, arrow950ms per outward-and-back cycle. Labels define these units. Exact integer-millisecond entry must work. Controls stay outside the world cue, which remains icon-only.

## Tasks

1. Complete: checkpoint dd859531 pushed before code. Parent .6 claimed by Lead71; coder fdb35afc-fabc-4966-b7ad-654319c34ed2 owns .6.1 and only the v4 HTML. Direct-child launch verified running05:41. Lead owns documentation and QA. Existing canonical Playwright/Chromium resolves locally; no fleet or server dependency.
2. Complete: HTML-only88f78945dba5295e2c0ccb7298de31430e0abb0d pushed/remote verified. Three native integer-ms steppers use simple independent phase-preserving cycle numbers. Existing WebGL/contour paths/themes/4MiB texture are unchanged. No product renderer/SDK/assembly files, dependencies, persistence or server added.
3. Complete: parent bash273 PASS on actual Chromium.400ms one-way mode measured799.13ms roundtrip;300ms arrow measured294.26left/298.86right;500ms one-way stance measured999.55. Arrow-only edit preserves mode797.59ms period. Exact1333/911/1877ms entry, pause/manual frame, all3themes/7iconcards and390px no-overflow layout PASS. Zero warning/error/pageerror/WebGLerror. Actual desktop1440x1250 and mobile390x950 captures are in mockups/captures/transition-cue-v4-controls-{desktop,mobile}.png and were visually inspected. Their numbers are test values, not Derrick's final choices. This candidate has no approved golden; not fidelity or installed acceptance. Coder scoped matrix fdb35afc-fabc-4966-b7ad-654319c34ed2 keys morph-speed/lane-speed/stance-speed3/3local-built PASS; .6.1 closed by its actual actor after parent QA, Dolt pushed. Parent .6 staysopen for SVG integration/publication. Stop controls verification here.
4. Integrate supplied SVG source shapes when received; retain actual morphing rather than a crossfade. Recheck affected states and update mockups/README.
5. Commit/push intentional files and hand exact v4 pin to publisher6364. Publish only after SVG integration, then independently verify the same actual public URL and report to C4.

Original feature tracker remains Lead71's six rows,0/6. The coder may track the three review controls in its own scoped functional matrix with a real screenshot; this does not change product acceptance. No extra proof framework or audit. Source/storage and GP pins remain unchanged; C19 separately fixes its camera-coordinate test fixture before final actual scoring.
