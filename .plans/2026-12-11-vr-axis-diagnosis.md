# RGB axis-helper diagnosis — resolved emulator controls

Owner: axis-only worker session40f298dd. Parent: session81394790.
Bead: `aerobeat-web-assembly-k8i27.4`, child of `aerobeat-web-assembly-k8i27`.
Plan: `2026-12-11-home-preview-revision.md`.
Status: resolved; no scene bug, product-source change or headset blocker.

## Confirmed cause and resolution

C4/Derrick confirmed at17:41 that the screenshot was simulated desktop IWER, not a real headset. The red/green/blue arrows are IWER DevUI translate/rotate handles. Publisher872 confirmed the creator at17:49: the `scripts/latest/xr-emulator` pipeline injection, not this host or its scene.

Publisher872 owns the resolution. Handles have been hidden by default since16:05. As of17:47 they require explicit `?devui=1` at load or the user's Emulator Controls toggle. There is no device or XR-session change. Close this child as expected emulator controls with872's opt-in resolution, not an unidentified headset artifact.

The statically fetched public `loader.js` independently shows emulator injection only for `?vr=emulate` or `?view=vr-desktop`. The bare default URL does not inject it. This loader condition selects emulation; the separate DevUI opt-in controls the handles. No further investigation is requested.

## Source evidence and limits

- Host build aliases map the menu runtime/theme/PlayCanvas to the Frutiger Aqua review copy. Its actual XR renderer emits white/gray single controller rays, not an RGB triad.
- The inspected bundled XR input-source bodies directly create no gizmo/render geometry. Independent reviewer906f correctly limited that exclusion: listeners, hand delegates and other paths cannot be excluded solely by those bodies.
- The initial frozen a868 inspection was not treated as evidence of later SDK equivalence. Actual producer source was subsequently read read-only, including committed `bc862337c4be2f381dc2541e2a697ce58781766e` and `8b874eded45fb1620ef3938fa7410a46b63cfa0e`. No scene-helper creator was identified there.
- Static current public metadata: source `737f90dac088988ef9064d52a19bbaf02344c33a`, UI `8b874eded45fb1620ef3938fa7410a46b63cfa0e`, built `2026-12-11T22:47:26Z`. Entry loaded `assets/index-DDom7S6X.js`, SHA256 `413374ce0d2751e1a8b5ac1f0df16eb3e2131ad0ba2a6ac9ac91bab8f225d579`. That actual client retains the white/gray XR ray caller. These static facts do not pin the historical screenshot's exact bytes.
- Research child6a8 and fresh diagnostic reviewer906f finished and were collected. Neither claimed actual headset/product acceptance. Document whitespace check passed before this conclusion update. No browser, hardware, new server, build, commit or push was performed. Temporary delimiter-wrapped copies were inspection-only; original generated artifacts were untouched.

## Final debugging record

Problem: reported RGB arrows after calibration.
Observed symptom: simulated desktop IWER DevUI handles, confirmed by C4/Derrick; initial real-headset description was incorrect.
Root cause: expected emulator translate/rotate controls injected by publisher872's latest emulator pipeline.
Evidence: C4/Derrick17:41 clarification;87217:49 creator confirmation; conditional public loader inspected statically.
Failed approaches: no speculative product fix attempted; earlier source-only unknown is superseded.
Corrective action:872 hides handles by default and makes them explicit opt-in via devui query or Emulator Controls toggle.
Verification: publisher-confirmed resolution; worker static loader/source inspection only, no new runtime acceptance claim.
Related component: publisher872's `scripts/latest/xr-emulator` pipeline.
Remaining work: none in the axis lane. Parent's default-source/legacy-routing P0 and actual-flow review remain separate ongoing work.
