# Transition cue v5: separate animated, labelled signs

Status: source d4917a25 complete; parent474 actual local browser QA PASS10:48 ET Dec4. Same-URL publication by6364 and independent actual public QA complete; parent487 saved passing results, eight0%-difference images and zero errors. Parent.8 closes after docs/push. Original product acceptance remains0/6. Owner Lead71; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Bead aerobeat-web-assembly-vzbl.8. Existing v4 stays immutable; v5 becomes the same review URL only after affected QA.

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

This is an authorised revision of a review mockup, not production recreation against an approved full-page golden. V4 is a historical source reference; its morph/no-text states are stale by explicit instruction. The supplied SVG artwork remains geometry truth; rigid pose/scale and the already-authorised clean saber are intentional. No image-comparison dependency, reusable matcher framework or custody layer. The focused adapted browser runner uses native canvas readback only to supply the verification standard's required local-candidate/public pixel diff; this is not a separate proof framework.

Original product matrix stays in Lead71, six required rows, currently0/6. It is not expanded or passed by this review slice. If the coder records scoped acceptance, use its native tracker for separate-sign motion, world labels and retained controls; link its session/keys here rather than duplicating a live matrix. Lead owns actual QA/public verification, coder owns source; publisher6364 owns existing publication operation. Documentation is part of this slice. Existing production0.1.3/cost/runtime-design boundaries remain.

## Actual QA finding10:42: newly selected Boxing starts mid-sequence

**Exact failure:** Parent469 actual Chromium: `new Boxing sign starts at beginning, got 0.7221666666666675/right`. That run's temporary `.tmp/v5-boxing-entry.json` recorded playing:true, phase/currentCycle0.72217, activeHand:right; the observed failure is preserved here because later passing runs overwrite that temporary snapshot. Source baseline b1521f45 is committed/pushed. Parent467 previously passed the fixed frames and four clocks, but did not test a fresh sign's activation.

**Expected:** Each newly appearing sign plays its own animation; Boxing starts with LEFT then RIGHT, not a hidden clock's current right jab. Paused manual inspection and live speed edits should still preserve their positions.

**Execution path:** UI button → setState('boxing') → state assignment only → render uses cyclePose(clockKey(state)). advanceClocks has continued the hidden Boxing cycle while Flow was shown, so the first displayed Boxing phase is already0.72.

**Root cause:** setState changes the displayed sign without restarting the newly activated animation. The saved actual phase equals the existing hidden clock; the handler has no reset.

**Alternatives:** Mirrored handedness is contradicted by the pure-pose and actual fixed left/right frames. A delayed click cannot explain a0.72 phase after a reset; two rendered frames would only advance a small fraction. No evidence of a duration-control defect.

**Previous fixes:** None for activation. Fixed-frame-only checks missed this real interaction. The earlier Flow screenshot at0.5 was an intermediate swing, not a final-cross defect; final0.8 screenshot is visibly crossed.

**Unknown:** Only the post-fix actual activation result. No need for new source or safety gates.

**Minimal reproduction:** On default playing Flow, wait until hidden Boxing cycle0.60–0.72, then click Boxing. The first displayed hand is right. An initially loaded Boxing page or paused manual frame does not reproduce the activation error.

**Verification before change:** Existing actual runner now performs precisely that click and saves the actual frame before asserting phase<0.12. It fails on b1521f45 as above, distinguishing the missing reset from mirroring.

**Smallest fix:** When a DIFFERENT sign is selected while playing, advance clocks to the click time and reset only the selected sign's cycle to0. Preserve other clocks, all durations and paused/manual state. Then rerun actual affected review checks, including speed independence and pause.

```text
Problem: new sign does not begin its own sequence
Observed symptom: Boxing activation starts at0.72217/right
Root cause: hidden clocks advance; setState never resets activated clock
Evidence: parent469 and .tmp/v5-boxing-entry.json; setState source
Failed approaches: none; initial fixed-frame QA omitted activation
Corrective action: restart only newly selected playing sign
Verification test: existing actual browser runner's activation plus four-clock/pause checks
Related files/components: transition-cue-v5.html setState/advanceClocks/render; validate-transition-cue-v5.mjs
Remaining uncertainty at diagnosis: actual post-fix result (resolved below)
```

## Completion and exact resume point

Source d4917a25e265c6712140196c7e1798cdb2b09886 fixes activation without changing other clocks or paused/manual poses. Parent474 actual local Chromium passed after the fix. Child.8.1 is closed by actor60fb0ada and Dolt-pushed. Exact original SVG data, v4 and original artwork are unchanged.

Publisher6364 uploaded ONLY the self-contained index to the SAME review URL. Two-index-alias invalidation I2WAM3JNGH1GA1PGCO8VZHGAQD completed. Parent independently read HTTP200, text/html, no-cache,29,292bytes and exactly matched source SHA256832c9f528017d8bd514d5d00f93a8c08a67305cc7f70f1b5c7a7470f2f1f5044. No captures, original assets or other prefix/runtime were published.

Actual test: `node scripts/validate-transition-cue-v5.mjs`; public test: `REVIEW_URL=https://www.aerobeat-workouts.com/review/transition-cue/ node scripts/validate-transition-cue-v5.mjs`. Local474 passed; public487 completed all assertions and saved `.tmp/v5-public-qa.json`. Public periods measured600/800/400/1000ms across113sampled frames; activation, exact independent inputs, pause/manual,15theme/sign combinations, containment, contrast,10cards and390px layout passed with errors[]. Eight public world images each differ from local candidates by0of1,041,760pixels (0%, threshold5%); individual diff PNGs and candidate manifest are tracked. The result was recovered after an automatic continuation; old487/488 job handles were no longer retained, while the complete result, captures/readback remained and no QA/browser process remained. No terminal exit code is inferred for those lost handles.

Supplementary actual public New Year SWITCH STANCE at1832x1920 viewport also passed font/backing fit and zero errors (job6 exit0). Nominal font em spans1.15091degrees at this mockup's world placement. Actual screenshot is `captures/transition-cue-v5-public-quest-size-label.png` and was inspected. This is a Quest-sized browser review, NOT an XR/physical-headset acceptance claim.

Residual boundary: this is a revised review candidate, not runtime design approval, an accepted production golden or original installed acceptance. Native tracker owner remains Lead71, revision224300, six original rows0/6. No new original row was added, removed, downgraded or passed. Parent.8 closes after this source/docs/capture push. Then report C4; STOP further green cue tests or publication. Same goal remains active for fresh musical generation and actual composed Mixed/directional/modifier/frame/equipment handbacks; those are the next dependency boundary, not more cue work.
