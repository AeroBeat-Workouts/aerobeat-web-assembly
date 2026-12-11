# P0-6: Restore native off-menu sparkler presses

Owner: menu-themes Task Lead f68, Bead `aerobeat-web-assembly-i176z`.
Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8.
Integrator: pico/session-4672642e-3b18-4eaa-b364-1df9269fb221.
Approved scope: isolated Root190ff7b682d8cf9152c870b4128275592a7b67cc;
`src/menu/runtime.js`, existing `test/menu-xr-trigger-edge.test.js`, this diagnosis.

## Failure and diagnosis

Derrick's December11 17:17 Quest3 report says the NewYear sparkler did not
activate, while fireworks did. Automatic versus user-triggered fireworks is
unknown. The report is not proof that native launch input worked.

Expected: a fresh trigger aimed at the registered drawing area, outside the
menu, starts a stroke. Holding moves it; releasing ends it. Actual menu targets
still select on the genuine trigger edge, without dwell or held rearm.

The current NY supplier is faa643b33fb39c7ddefa965867cdb20cbdbf4a8c. Its draw area
is an invisible bounded plane4m north. `rayToDesign` returns a nearer fallback
menu-plane projection even when no menu rectangle is hit. The native `onPress`
callback treats that projection as UI and returns before `verbs.press` whenever
it is nearer than the finite drawing intersection. It also swallows open-sky
launches atInfinity. A second check uses stale target hover with the same
fallback plane. Independent read-only source review confirmed both paths.

This establishes a source defect, not which condition happened on the headset.
Other possibilities include a missed bounded plane, grip instead of trigger,
a disabled registration, or a hold that began in the sky. A sky-started hold
intentionally does not rearm into drawing; a fresh press is required.

## Smallest repair

Use the current ray's existing geometric menu-band test before consuming a
menu-plane projection. Reuse that pointer for the verb and remove the redundant
stale-hover interception. No new state, geometry, API, abstraction or input route.
Actual menu rectangles are contained by the band, so immediate UI selection
still takes priority at the existing distance comparison.

Do not port optional SDK8 or the private NY draw-v2 opt-in here. That cohesive
feature permits off-plane endpoint drawing; its Infinity-only bypass does not
repair this finite planar route by itself. This patch restores activation only:
current drawing remains plane-limited and does not yet follow the displayed tip.
Root190's `stockUi` ExitVR mask and all lifecycle/native-edge guards are unchanged.
Root index.js and integration/app.js belong to other P0 owners and are untouched.

## Verification and next check

The existing native-trigger fixture now uses production verbs, menu-band/pointer
helpers and held-stroke code. It retains its five immediate-selection, missing
pose/source, disabled/hidden and no-held-rearm tests. Three cases cover:

1. A finite4m draw area behind an empty menu projection: fresh trigger starts,
   even with previous-frame hover; held translation moves; release ends.
2. Entering the real menu band ends the stroke without selecting or rearming.
3. A genuine open-sky press reaches launch; holding does not relaunch.

Source check passed December11 18:06ET on guarded Spark-C with real Node22.23.5
and PlayCanvas2.21.4. Command each phase:
`node --test --test-reporter=tap test/menu-xr-trigger-edge.test.js`.
Fixed:8/8 PASS. Same tests with ONLY runtime.js restored to parent190:5/8 PASS,
exactly the three new activation cases FAIL. Fixed restoration:8/8 PASS.
All five original native-edge cases passed throughout. Local and tested fixed
runtime SHA256:9038af53e32e8d841a9d65821bab90d0dadfeb458a4a978c0a72173f90b7b474.

Full log stays on Spark-D:
`/tmp/i176z-native-rc4-d-20261211/reports/p0-activation-source-r2.log`.
Unit `i176z-p0-activation-c-source-r2.service`; invocation details are in the log.
Runtime1.116s, reported peak89.0M, swap0.
All seven actual Node PIDs passed their operational8GiB/CPUs8–11/400% guards
and were independently absent afterward; unit collected/inactive, lock released.
No browser, GPU, cloud, auth actor, Pico Node, build or other suite was run.

The earlier r1 batch failed before loading any case because the source fixture
omitted xr.js's existing integration/xr-startup-guard.js helper. That87-line,
import-free current190 helper was then staged without modifying product files.
R1 is a0-case setup-invalid result, not a product failure. No blind retries.

After source results, Root467 intakes the bounded patch and allocates an actual
current-game IWER/fauxVR movie. Fresh artifact review and latest-game E2E green
are required. Physical Quest performance remains separate. No source pass,
simulated fixture, raw image or build result is installed acceptance.
