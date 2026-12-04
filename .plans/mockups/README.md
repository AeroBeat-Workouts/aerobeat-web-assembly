# Transition cue proposal 2 — awaiting Derrick's approval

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
