# Corrected-neutral QA: visible controls, vertically flipped text

**Decision: neutral visual acceptance FAIL.** The previous invisibility is absent, but the five labels and Premium-tip text are vertically flipped. Both QA worker and Lead opened the actual images and confirmed this. Raw14/14/exit0 remains unchanged; its embedded visual PASS does not establish correct reading orientation. New P1 finding: `8s7h`, discovered from QA task `q0j3`. Menu Lead `f68f86c2` retains `q0uc`/`j1w4` source and acceptance. Aero is not cleared by this run.

## Exact failure and expected behavior
`neutral.png` visibly contains seven content-bearing parts, including Select, Aqua, Play, Back and the icon/Play control. Each label is vertically flipped, not rotated180degrees. The world and existing Use camera button remain upright. `neutral-premium.png` also shows flipped Current, Upgrade and tip text. Standard upright, readable text is required; this is a legibility defect, not a styling preference. `neutral-without-parts.png` correctly contains only the world.

## Execution path and likely area
The unchanged444-line owner runner routes the candidate modules before the genuine review createMenu boot, removes the optional theme parts supplier and uses the real production kit's neutral supplier. Canvas content is bound as a texture to that supplier's render plate. Projected regions come from actual texture-bearing entities. The runner captures the real state, then a same-load frame with kit roots disabled, restores them, and exercises genuine native targets and lifecycle.

The texture/UV orientation boundary is the leading area to inspect because the world is upright while all kit text is flipped. Exact cause is **not established** by this capture. Canvas draw transforms or supplier UV/upload conventions remain alternatives. No product or runner edit was made by this QA lane. The precision-only candidate restores visible content in this run, but current successful shader logs alone do not independently prove the historical link failure.

## Raw observations, independently checked by the Lead
- One neutral context/run398,20:52:13–20:52:35ET, December2,2026. Preflight0,50routes and exact reference blob. Raw14/14 checks/exit0, with no console or route errors.
- All seven projected content regions pass the new presence check. Mat/changed fractions: panel1/1; pill0.9128/0.9886; bubble0.9239/0.9963; ring0.9354/0.9985; plate1/1; back0.9142/0.9989; play0.9011/0.9994. The five labeled regions have ink fractions0.0312–0.0572, above0.002. These metrics prove presence, not glyph orientation.
- Current callback once, mouse-wrist hold once, disabled/hidden blocking, real four-part Premium/no callback, removeTarget/no accidental selection, unique IDs, repeat mount and menu.destroy all pass. Disposal restores13targets/4updates/0listeners/0timers.
- Eight recorded shader variants are ready:true/failed:false/programLog:"". Four renderer warnings are ReadPixels stalls, with no recorded compile/link warning. These are not performance acceptance measurements.
- Lead opened all three actual PNGs and independently asserted the raw14checks/sevenregions/eightshaderrecords. Whole-library visual acceptance does not follow from their green predicates.

## Fidelity and residuals
Neutral's declared tier is freeform; there is no prescribed neutral mockup or exact token-parity claim. Token/mockup parity is N/A for this slice. The parts-hidden image is a visibility baseline, **not a golden**. No Aqua/reference comparison was rerun. Required residual: all five control labels and Premium content are vertically flipped, making the neutral UI fail readability. Presence/ink metrics do not detect this; no residual-free verdict is valid.

## Reproduction and next verification
Use immutable inputs-995dcba.tgz, SHA256a42189d80874564c09a81e8a3aa47d9c606679ee91d3780aa78bb858cdb21fa7. Assembly995dcbafbed5d81a0a95f84ff1ae2d0b2e20f508; contracts5b6e536/Aquaad53b0e; reference810b438/blobfa016e5964c3b2751db6d864144b80d37be7b0ae. Exact command/start/exit are in command.log; existing software/PW adapter only. This one run demonstrates the defect; no repeatability claim or second run is made.

Before patching, the source owner should compare canvas orientation with its texture/UV mapping and correct that boundary once, rather than changing individual labels. Verify actual upright labels and Premium content, retaining seven-region/native/disposal checks and adding a focused orientation regression for this observed failure. Do not infer correctness solely from source tests or more ink pixels. No previous orientation fix was attempted.

## Scope, cleanup and handoff
LOCAL-BUILT source-module library boundary only. Aqua/reference, Aero, IWER/XR, installed Integration, physical touch/webcam and performance were not run. One browser/softwareCPU5–7/no GPU, server, dependency changes or retry. Job398 collected exit0; actual owned Node/browser inspection20:52:35 found NONE LIVE and finally closed the browser. All artifacts are copied locally. Center return accepted by20:54:41, message0d48c866-bd01-4d1f-a237-d6456b472dae; reminder54 removed. The20:50–21:00slot is CLOSED and cannot be reused. Owner and assigned Coordinator received the qualified failure. Any next candidate requires a fresh authorized slot.

## Debugging record
Problem: neutral labels are vertically flipped after rendering becomes visible.
Observed symptom: five labels and Premium text flipped; world and Use camera upright.
Root cause: unproven; texture/UV orientation is the leading diagnostic area.
Evidence: actual neutral.png/neutral-premium.png, paired neutral-without-parts.png, rawreport and GL records.
Failed approaches: no orientation fix or retry; presence/ink check cannot measure orientation.
Corrective action: source owner diagnoses and fixes the orientation boundary; QA files8s7h and preserves raw output.
Verification test: same affected flow visibly readable/upright plus retained presence/native/lifecycle checks.
Related components: neutral supplier, content texture/drawing, menu-kit-e2e.mjs.
Remaining uncertainty: exact UV/upload/drawing cause; original precision failure lacks historical GL diagnosis.
