# Transition cue v5: separate animated, labelled signs

Status: approved scope received from C4 at10:13 ET Dec4; implementation next. Owner Lead71; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Bead aerobeat-web-assembly-vzbl.8. Existing v4 stays immutable; v5 becomes the same review URL only after affected QA.

## Decision and scope

Derrick explicitly replaces the earlier morph and no-text requirements. There is NO Flow-to-Boxing morph in v5. Five separate signs use his supplied artwork:
- FLOW: two solid sabers swing inward and cross, keeping the handles separate.
- BOXING: left glove jabs forward and returns, then right glove does the same. Forward motion must read as depth, not merely lateral motion.
- TURN LEFT and TURN RIGHT: supplied horizontal arrow swings toward the matching lane and back.
- SWITCH STANCE: supplied footprints swap stance; front foot remains up and only the rear foot turns outward.

C4 relayed Derrick's FINAL exact label set10:17: FLOW, BOXING, TURN LEFT, TURN RIGHT, SWITCH STANCE. This supersedes his10:15 shorter labels. The two-word labels must fit their contrast backing and read in VR. No substitute wording. Labels sit under the icon on a high-contrast backing, within the same world-space sign behind the farthest spawn point. No countdown or development labels. The no-text rule is intentionally superseded, not accidentally weakened.

Retain the original SVG geometry and clean filled saber, theme proposals, one reused texture, world-space placement, pause/manual frame and live exact positive-integer-ms controls. Give Flow and Boxing independent animation durations; retain independent arrow and stance durations. State clearly which duration covers a full sequence versus a one-way stance swap. No persistence, game-runtime change, physical/installed claim, new server or new proof framework.

## Execution and next passing check

1. Lead claims .8, commits/pushes this plan before consequential code. Reuse original artwork coder60fb0ada for one focused pass, owning ONLY new mockups/transition-cue-v5.html copied from v4. Do not edit v4, original assets, other owners' files or publication state.
2. Coder builds the five signs, exact labels, separate motion/clocks and updates the existing enlarged sheet. Preserve source shape/cut-outs/heel gap and corrected intermediate stance behavior. Existing tests may be adapted; avoid a generic animation framework or contour machinery no longer used by v5.
3. Lead independently runs the actual HTML in Chromium: sampled Flow swing/cross and ordered left/right depth jabs, arrows, intermediate stance, label/backing containment and contrast across all themes, projected label readability at review/Quest-sized view, four independent live-ms clocks, pause/manual and390px layout; capture actual world signs and enlarged sheet. Review candidate/controlled viewport proof is not physical headset readability acceptance.
4. Update mockups README and umbrella plan; commit/push intentional source, captures and docs. Hand exact v5 source to existing publisher6364 for SAME https://www.aerobeat-workouts.com/review/transition-cue/. Derrick explicitly authorised QA then this publication. No unrelated prefix/assets/release changes.
5. Independently verify the actual public bytes and rendered labelled signs; close .8, push Beads/docs, report C4 once complete. Stop green checks.

## Reference and acceptance boundaries

This is an authorised revision of a review mockup, not production recreation against an approved full-page golden. V4 is a historical source reference; its morph/no-text states are stale by explicit instruction. The supplied SVG artwork remains geometry truth; rigid pose/scale and the already-authorised clean saber are intentional. No new pixel matcher or custody layer.

Original product matrix stays in Lead71, six required rows, currently0/6. It is not expanded or passed by this review slice. If the coder records scoped acceptance, use its native tracker for separate-sign motion, world labels and retained controls; link its session/keys here rather than duplicating a live matrix. Lead owns actual QA/public verification, coder owns source; publisher6364 owns existing publication operation. Documentation is part of this slice. Existing production0.1.3/cost/runtime-design boundaries remain.
