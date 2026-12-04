# Transition cue review

## V6 quick up-and-away jabs — published, verified and approved as design truth

Derrick's11:24 feedback is implemented in `transition-cue-v6.html` at8a155b34. Flow is larger and lower. Each Boxing glove quickly travels up and away, then returns, left before right; it is no longer a fixed-centre size pulse. Labels have a dark outline, with no backing rectangle. The final names remain FLOW, BOXING, TURN LEFT, TURN RIGHT and SWITCH STANCE. Defaults are arrow600ms per out/back cycle and stance1000ms per one-way swap; Flow and Boxing remain2400ms per full sequence.

Actual local Chromium job51 exited0: eight world frames,15theme/sign combinations, artwork/label containment, visibly changing playing glove centres and depth, ordered96ms attacks, four independent clocks, sign activation, pause/manual, ten-card sheet and390px controls, with no console/page/WebGL errors. Measured test periods were600/800/400/1000ms across124frames. Parent inspected the crossed Flow, both jab peaks, Winter/New Year long labels and enlarged sheet. The white text/dark outline stays legible without boxes. Original paths and corrected stance are retained. Source child vzbl.9.1 and parent.9 are complete after independent public QA.

The page is30,764bytes, SHA2560f0033ba863c6a5f4ec19998f16fcf04fc1094b8d0abb3d8ef1397ec7bb703c0. Run `node scripts/validate-transition-cue-v6.mjs`; add the existing `REVIEW_URL` environment variable for the published page. Candidate captures use `captures/transition-cue-v6-`; plan `.plans/2026-12-04-transition-cue-v6.md`. Publisher6364 replaced only the existing index; proof875c0df5 and invalidation IAN9Q4YQ34L98SKCS3ELUKDUV2 are complete. Parent61 exited0 after independently fetching exact public bytes and exercising the actual page: all checks passed, four periods600/800/400/1000ms across120frames, and all eight world comparisons had0 changed pixels out of1,041,760 each (0%; allowed5%). Public captures and eight diff images are retained:34PNGs total with local evidence. Derrick approved v6 as design truth through C4 at11:51. Next is the real-engine private review in `.plans/2026-12-04-engine-transition-signs.md`, not another mockup redesign. This source still uses the existing world-space texture with projected glove depth; installed game/physical acceptance is not implied. Original feature acceptance remains0/6.

## V5 separate labelled signs — prior published candidate, preserved history

Derrick's10:13 feedback replaces the Flow/Boxing morph with separate animations: two sabers swing in and CROSS; left glove jabs forward, then right. His final10:17 labels are FLOW, BOXING, TURN LEFT, TURN RIGHT and SWITCH STANCE, beneath the icons on opaque contrast backing in the same world-space sign. Supplied SVG geometry, glove cut-outs, heel gap and corrected stance remain. The obsolete contour-matching/morph machinery is gone from v5; v4 and original artwork are unchanged.

Source `transition-cue-v5.html` at d4917a25 is29,292bytes; SHA256832c9f528017d8bd514d5d00f93a8c08a67305cc7f70f1b5c7a7470f2f1f5044. Four independent controls default to Flow2400ms full swing/cross sequence, Boxing2400ms full left/right sequence, arrow950ms out/back cycle and stance2400ms one-way swap. New sign selection begins its own animation; live speed edits and paused/manual inspection preserve their positions.

Parent474 actual Chromium passed: eight fixed world frames, all15theme/sign combinations, actual curve/label containment, long-label fit and white-on-opaque-backing contrast, ordered depth/scale jabs, crossed saber hold, intermediate stance, independent exact-input clocks, pause/manual,10-card sheet and390px layout, with zero console/page/WebGL errors. Test periods600/800/400/1000ms measured600/800/400/1000ms. These are QA values, not timing choices for Derrick. Parent inspected actual cross, jab, two-word arrow/stance, New Year and enlarged-sheet images. Captures use `captures/transition-cue-v5-`; their manifest marks them candidates, not approved production goldens or physical headset proof.

Actual user-flow regression is `scripts/validate-transition-cue-v5.mjs`, run with `node scripts/validate-transition-cue-v5.mjs`. The first activation check exposed Boxing entering a hidden right-jab phase; d4917a25 restarts only a newly selected playing sign, and the unchanged actual check now passes. Coder Bead vzbl.8.1 is closed. Publisher6364 replaced ONLY the existing review index; invalidation I2WAM3JNGH1GA1PGCO8VZHGAQD completed for the two exact index aliases. Lead71 independently fetched HTTP200/text-html/no-cache and29,292bytes exactly matching the source SHA above. `REVIEW_URL=https://www.aerobeat-workouts.com/review/transition-cue/ node scripts/validate-transition-cue-v5.mjs` completed all actual public checks: the same four measured periods, activation, controls, pause/manual, mobile and zero errors. Eight public world states each match their local candidate with0changed pixels out of1,041,760 (0%; allowed5%), with individual `-diff.png` images and manifest. Coder.8.1 is closed; parent.8 is complete after public verification. Plan `.plans/2026-12-04-transition-cue-v5.md`. Original product acceptance remains0/6.

## V4 supplied artwork — prior published candidate, preserved history

Derrick's05:37 ET request is implemented in `transition-cue-v4.html` at88f78945. Three independent native number steppers show exact integer milliseconds. Mode morph and stance swap use one-way durations(default2400ms each); lane arrows use a complete outward-and-back cycle(default950ms). Changes are live and preserve cycle position. Pause and manual frame remain available. No timing persistence or product renderer change was added.

Parent Chromium check273 passed on the actual page:400ms one-way mode measured799.13ms roundtrip;300ms arrow cycle measured294.26ms left/298.86ms right;500ms one-way stance measured999.55ms roundtrip. Changing only arrow speed left the mode period797.59ms. Exact1333/911/1877ms entry, pause/manual frame, all three themes, seven icon cards and390px layout passed, with no warning, error, pageerror or WebGL error. Desktop/mobile captures are `captures/transition-cue-v4-controls-desktop.png` and `captures/transition-cue-v4-controls-mobile.png`; their entered values are test values, not Derrick's final timing choices.

Derrick's seven original assets are retained unchanged in `assets/derrick-v4/`. Artwork5ba32c96/finala10e9e94 embeds the supplied left glove plus mirror, footprint plus mirror and rotated arrow. The minimal-point filled saber is redrawn from the viewed flow-sword-3 and progress PNG; the clean source is `assets/derrick-v4/flow-sword-clean.svg`. Glove cut-outs and the separate heel are preserved. The front foot stays up throughout the swap; only the rear foot turns outward. Crossed saber handles stay separate, with true shape interpolation into the gloves and the same enlarged icon sheet.

Parent383 independently passed the actual final Chromium page:13world states, five stance poses, three themes, containment, seven cards,390px layout and zero console/page/WebGL errors. Corrected quarter/three-quarter stances were visually inspected. Refreshed world/sheet/mobile captures use the `captures/transition-cue-v4-art-` prefix. The once-only warmed timing check also passed unchanged assertions:400ms mode one-way measured800.126ms roundtrip,300ms arrows299.967left/300.347right,500ms stance one-way1000.016roundtrip; mode independence800.017ms. Exact entry, pause/manual and responsive controls passed. The four-second warmup addresses an observed software-GPU cold-start frame gap; timing source and tolerances were not changed.

Published at the SAME existing review URL: https://www.aerobeat-workouts.com/review/transition-cue/. Publisher6364 recorded index+17trackedcaptures/onlycue-prefix invalidation complete in97d621107f0cf7beeb5f0b5d7d8362b634ac9734. Parent392 independently fetched actual200/28,092bytes, exactly matching source SHA2560e57436f2ef2257589a191ebed40cdc780fd744fe5544c6fc4b11b1f6ca2ece8. Actual public Chromium passed13states/five stance poses/three themes/seven cards/mobile and zero console/page/WebGL errors. Public glove, corrected quarter-stance and enlarged-sheet captures are `captures/transition-cue-v4-art-public-{gloves,stance-quarter,icon-sheet}.png`; all three were visually inspected.

This is a published review candidate, not runtime design approval, a full-page golden match or installed acceptance. Plan: `.plans/2026-12-04-transition-cue-v4.md`; Beads vzbl.6/.6.1/.6.2 complete. Artwork's scoped native acceptance belongs to session60fb0ada-10c6-4e64-a23e-6bf5cac5344e,3/3local-built. The original feature matrix remains separate at0/6.

## Proposal 3 — prior published candidate

`transition-cue-v3.html` addresses Derrick's19:39/19:42 feedback: actual SVG contour interpolation, crossed blades with separated guarded handles, recognizable gloves, contained icons and a single world-space textured plane without inter-saber z-fighting. Original MIT paths are resampled to384points per hand. One reused1024² RGBA texture consumes4MiB of the96MiB GPU texture budget; no mipmaps or external dependencies. This is still a design mockup, not runtime UI.

Footprint SVGs illustrate orthodox↔southpaw: opposite forward/back travel, straight front foot and slightly outward rear foot. The large static icon sheet reuses the same path data for sabers, gloves, footprints, lane arrow and morph0/.5/1. Labels appear outside the world canvas only. Stance remains manual; no runtime trigger is invented. Thirteen candidate captures include the dedicated1360×741icon-sheet capture and orthodox/mid/southpaw states.

## Public verification — 2026-12-04 00:01 ET

Publisher6364 reports the same review prefix now serves v3:14objects updated, all13PNG assets exact/200, cue-prefix CloudFront invalidation completed. Parent independently fetched the actual public page:200,20,674bytes, exact source SHA25615233a7131b2d91c884378158f58f5ba1da44ec3a6806ea5e17bc54db6e9a743. Actual public Chromium rendered southpaw footprints and all7icon-sheet cards with no lettering on the cue and zero page/console/WebGL errors.

Parent screenshots: `captures/transition-cue-v3-public-stance.png` and `captures/transition-cue-v3-public-icon-sheet.png`. This confirms publication only. Derrick's design decision, runtime UI and assembled/physical acceptance remain pending. No broader deployment release is inferred.

## Signed-zero test diagnosis (23:23 checkpoint)

Observed failure: the child validation stopped on Node strict equality for `-0` versus `0`, after captures and bounds checks. Expected: a front-foot angle numerically equal to zero. Path: `footPose(1,1)` multiplies a negative sign by a zero rear-foot factor, producing JavaScript negative zero. Strict Node equality distinguishes signed zero; sine/cosine render the same straight orientation. Alternative visual-angle failure is contradicted by the formula and inspected endpoint captures. There were no previous attempted fixes. Remaining unknown: final revised-source live-motion and browser-error checks. Minimal reproduction: compare that returned angle with strict zero. Verify with numeric absolute-angle tolerance and rerun actual stance/arrow/control/error checks; do not change the renderer.

```text
Problem: Revised mockup validation, not rendered stance.
Observed symptom: assert.strictEqual(-0,0) stopped remaining checks.
Root cause: Object.is signed-zero distinction in a geometric-zero assertion.
Evidence: footPose sign multiplication at the straight-front endpoint.
Failed approaches: None.
Corrective action: Test numeric angle tolerance; no product-source edit.
Verification test: Actual revised HTML endpoints, live swaps/arrows and no browser errors.
Related files/components: transition-cue-v3.html, ephemeral browser check.
Remaining uncertainty: Parent verification pending below; human approval and real runtime acceptance pending.
```

## Parent verification — 2026-12-03 23:26 ET

PASS on the final revised HTML in actual Chromium/SwiftShader:12world states,7large SVG sheet cards,1001morph phases×384points per hand, all theme containment bounds, opposite foot travel and straight-front/outward-rear endpoint angles. Max mode radius2.7772 and footprint radius2.2999 are inside the Aqua radius3.64, with conservative scaled checks for the other shapes. The planeZ−20.2 is behind illustrative notesZ−16. The one texture allocation is4,194,304bytes.

Live left/right arrows each exercised85frames across the home/out/back cycle; live stance exercised298frames across both swaps. All reached below0.05 and above0.95 and moved in both directions. Native mode button, slider and theme selector passed. Zero page/console errors and zero WebGL error in all12states. Parent inspected the large icon sheet and saber/glove captures. Design and installed-product acceptance are still pending.

The parent run first reached the control check and Playwright rejected range-fill string `.5` as malformed. A range input's canonical value is `0.5`; rerunning with that value passed every check. This and signed zero were test-value issues: no renderer/source change was needed. The earlier unrun checks are now covered by this final pass.

## Superseded proposal 2

Derrick19:05 replaced v1 with a real 3D element: Aqua uses a large circle behind the farthest note-spawn distance, with NO TEXT on the cue. Two crossed sabers animate into paired gloves and back. Lane and stance cues use the same icon-only language. His19:10 refinement requires lane arrows to point toward the new lane and move toward it and back repeatedly.

`transition-cue-v2.html` implements that proposal as a self-contained procedural WebGL scene. The cue sits atZ−21, behind the farthest illustrative note atZ−16; those are mockup dimensions, not production spawn defaults. It allocates no image textures. Aqua uses a circular rim, Winter Holidays an ice hexagon and New Year's a faceted diamond. All are proposed styling, not claims to reproduce accepted theme assets. Example noteColors/playfieldColor inputs supply every scene colour. No humans/animals or forced camera/world rotation.

The interactive morph slider and query `frame=0|.5|1` expose saber, intermediate and glove frames. Left/right arrows move toward the actual indicated destination and back on a repeating time curve. Query `motion=0|1` freezes home/out positions for screenshots. Stance proposes paired equipment icons exchanging the lead position; it is explicitly a manual illustration, with no existing runtime stance state, timing or trigger.

Ten actual1440×1180/DPR1 WebGL captures are named `captures/transition-cue-v2-*.png`: three morph frames, both positions of each arrow, stance, Winter and New Year's. The live arrow animation was also exercised in the browser. Zero page/console errors. These are design candidates, NOT product/VR or fidelity acceptance. Runtime UI remains held for Derrick's review.

At19:26 the parent independently fetched the published review page and confirmed exact v2 HTML, then opened that actual public URL in Chromium. The WebGL Aqua/glove state rendered without page/console errors. Public capture: `captures/transition-cue-v2-public-aqua-gloves.png`. This verifies the published mockup only, not AeroBeat gameplay. Publisher6364 replaces the old page at the same review prefix, not a new server.

## Superseded v1 and historical capture diagnosis

Derrick's18:40 decision supersedes the small-HUD proposal. Use one large themed background element centred on the lane, readable in flat and VR views. Animate mode and Boxing stance changes on it; show an advance left/right arrow for VR lane changes. No new screen/scene, theme noteColors/playfieldColor only, contrast backing, existing96MiB texture budget.

`transition-cue-v1.html` is a self-contained illustrative first-person mockup, not the real renderer. It has five selectable states: Flow→Boxing, Boxing→Flow, stance, next lane left/right. Colours are example theme inputs; a demo palette button proves the same element reuses them. No image textures are added. The countdown and stance labels are illustrative, not new production timing/stance rules. VR owner is asked for the actual stance trigger before runtime wiring.

Actual browser captures at1440×1100/DPR1 are under `captures/transition-cue-v1-{mode,flow,stance,left,right}.png`. They are design candidates only. No fidelity or installed pass is claimed. Runtime implementation stays held until Derrick reviews this proposal; after approval register the revision/states/viewports in the parent ui_fidelity declaration before implementation.

## Mockup capture diagnosis

Exact failure: browser `querySelectorAll` rejected `[data-state]button,button[data-state]` as an invalid selector in all five renders.
Expected: active demo button reflects the selected mockup state with no browser errors.
Execution: page load→show(state)→button aria-pressed update→invalid CSS selector.
Root cause: the first comma branch puts a type selector after an attribute selector without a combinator. The valid second branch already selects every intended button.
Alternatives: missing DOM/content is contradicted by all five cue texts rendering; Playwright launch/navigation succeeded.
Previous fixes: none.
Unknowns: none for this selector failure; aesthetic acceptance still belongs to Derrick.
Minimal reproduction: open any state URL in a browser and call show.
Verification: rerender all five states, require zero page errors and correct selected-button state.
Recommended fix: use only `button[data-state]`, then rerun the capture.

```text
Problem: Mockup demo state selector.
Observed symptom: querySelectorAll invalid selector in five captures.
Root cause: Invalid first comma branch.
Evidence: Actual browser pageerror and show function.
Failed approaches: None.
Corrective action: Keep only valid button[data-state] selector.
Verification test: Five renders without page errors; selected-button assertion.
Related files/components: transition-cue-v1.html.
Remaining uncertainty: Human design approval and real runtime integration pending.
```
