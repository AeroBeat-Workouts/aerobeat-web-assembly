# Menu-kit boundary QA: Aqua passes; neutral controls are missing

**Disposition:** Do not accept neutral rendering from this run. Aqua's separate structural and native evidence passes. There is no whole-library, installed-screen or performance approval. Finding: `aerobeat-web-assembly-q0uc`; QA loan: `odi6`; source/acceptance owner: menu Lead `f68f86c2`, `j1w4`.

## Exact observed failure
The actual `neutral.png` shows the ocean, sky and existing Use camera button, but none of the eight neutral kit parts or their Select/Aqua/Play/Back labels. Both the Lead and QA worker opened it and confirmed this. This is not a missing image or a blank whole page. The captured neutral state does not demonstrate visible controls.

The unmodified runner returned **37/37 checks, exit0**. Preserve `report.json`, its embedded neutral PASS and the logs as raw output; do not rewrite them. That neutral visual PASS is a false positive. The worker has explicitly retracted it.

## Expected behavior
The optional neutral supplier must paint readable controls for all five kit kinds when the theme provides no parts factory. Native hit targets alone do not fulfill rendering or legibility. This is an observed in-scope acceptance gap, not a hypothetical hardening request.

## Execution path and confirmed guard defect
The unchanged326-line runner routes50 candidate source modules before the existing Aqua review page creates the real menu. It creates eight descriptors, waits for shown/enabled state, captures facts and the real canvas, then runs native callbacks and lifecycle checks. Reference, Aqua and neutral use three sequential contexts in one browser at1600×1000/DPR1.

The capture guard at runner169–177 samples whole-image colors/lit pixels and counts instantiated parts. The existing world supplies183colors and40,000lit samples even with no visible neutral controls. Neutral verdict311 again uses whole-image color diversity. Neither check binds visible pixels to a kit component. This explains the false PASS, not the underlying rendering failure.

## Rendering cause and alternatives
The exact rendering cause is **not established**. Neutral facts show eight instantiated/enabled/shown/alive parts, finite positions/sizes, white content samples and kit-neutral-content geometry. Core builds roots/supplier views and binds the content texture; the neutral supplier creates a plate/material and binds uTex/uAlpha. The rendering/material/visibility path is the leading area to inspect. A fixture state or timing interaction remains possible. Missing descriptors or a wholly failed page are contradicted by the recorded facts and actual background. No speculative shader fix is proposed.

## Valid evidence kept separate
- All37 runner predicates pass, including current callback replacement, native mouse-wrist hold, disabled/hidden blocking, real Premium-tip creation, target removal, unique IDs, repeated mounting and destruction cleanup, for Aqua and neutral. These are functional observations, not proof of neutral visibility.
- Aqua actual/reference/composite visibly contain the eight parts. All83 token rows pass:27 exact and56 declared length±1px checks. The Lead additionally compared all24 root-coordinate values across eight parts; they match exactly. Two Aqua Sans font faces report loaded and fontCheck is true.
- Aqua full-frame max-channel>40 metric:0differing pixels,0%, regions[]. This is advisory and does not claim literal pixel identity below40. Recorded Aqua residuals are empty. Neutral's missing controls are an additional structural residual omitted by the raw runner.
- Seven actual PNGs, complete facts/tokens/routes, exact command and raw exit are retained. Report artifact paths name the remote scratch; matching basenames are copied beside this assessment.

## Minimal reproduction and proposed verification
Use owner bundle inputs-55eaaf5.tgz, SHA256ca28751983d4a4d1bb0e73befedcd1839ccb7ab1ed67c26c1e408c37db48b385. Pins: assembly55eaaf50a2b802f5b67f7188606f1cf09cb1f1f6, contracts5b6e536, Aquaad53b0e. Reference810b438/blobfa016e5964c3b2751db6d864144b80d37be7b0ae is included. Run the owner's menu-kit-e2e.mjs from the extracted sibling root with AEROBEAT_ROOT set; existing software Playwright adapter only.

Before changing source, inspect actual neutral draw visibility/material/texture state and distinguish a rendering defect from a fixture interaction. The corrected focused check must demonstrate the controls themselves, not pass solely on ocean/sky pixels. Preserve the existing native/target/lifecycle checks and same reference. No previous fix or retry was attempted.

## Scope and cleanup
This is LOCAL-BUILT source-module library-boundary evidence on the real renderer, not newly installed Integration. Aero, IWER, XR/controllers, physical touch/webcam, full screen journeys and performance are unrun. Actual run20:18:19–20:19:13ET, December2,2026, softwareCPU5–7/one browser/no GPU/server/dependency changes. Job384 collected exit0; actual owned-process inspection20:19:13 found no live Node/browser. Center return accepted by20:22:15; reminder50 removed. No current allocation and no further remote work. A corrected candidate needs a new authorized software slot.

## Debugging record
Problem: neutral default controls are not visible in the actual boundary capture.
Observed symptom: neutral.png contains the world only, while native targets still operate.
Root cause: rendering cause unknown; whole-background nonblank guard is a confirmed false-positive mechanism.
Evidence: actual neutral.png, report.json/facts, unchanged runner169–177/311, corrected worker inspection.
Failed approaches: none; one unchanged run, no patch or retry.
Corrective action: source owner diagnoses; preserve raw results and add a component-visible check.
Verification test: corrected same-boundary capture visibly paints neutral controls and retains native/lifecycle checks.
Related files/components: kit/index.js, kit/neutral.js, menu-kit-e2e.mjs.
Remaining uncertainty: rendering/material path versus fixture state/timing; no product defect cause claimed yet.
