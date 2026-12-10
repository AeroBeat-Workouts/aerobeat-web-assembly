# Keep an empty Play session empty when backgrounded

Approved bounded P0 source fix. Owner: worker2e under Lead467/C4. Bead: aerobeat-web-assembly-fz8cg.17, child of fz8cg. Branch: menu-integration. Parent plan: .plans/2026-12-08-daily-quest-p0.md. Parent owns real Quest/manual-r2 session, review-input helper, runner and shared docs. This lane owns Root index, the existing workout-modifiers regression and this small plan only. No builds, SDK/pin/App edits, browser, device or frozen-build changes.

## Diagnostic report, before product edits

### Exact observed failure

Actual `.tmp/quest3-native-preview-admission-r2.json` records menu/Preview, note “Finish or exit the current workout before starting another”, modifiers.locked=true, SDK Play paused_manual/document_hidden with null package/chart/ruleset/recipe and content idle/null package. Parent's three-minute trace has no content requests or audio decodes. The native Workout hold is consumed but admission refuses it.

### Expected behavior

An empty, idle Play session with no requested/pending start is not a workout to pause. Backgrounding must still quiesce resources. Configured/calibrating, pending, countdown, running and paused real workouts must retain normal pause, calibration, safety, cancellation and modifier locks. No automatic resume or readiness reset.

### Execution path and root cause

Root applyVisibility -> video/audio document-hidden handling -> stopPreview/frame/CV -> unconditional gameplay.pause(document_hidden). Public SDK session-coordinator.pause accepts idle/unconfigured Play and sets paused_manual. Unchanged getWorkoutModifiersSnapshot correctly locks paused_manual; integration admission then refuses Workout. Root also unconditionally pauses through its media-lease transfer callback. The SDK is behaving according to its public pause contract; these automatic Root callers own the empty-session decision.

### Alternative hypotheses

1. Root background caller: directly supported by matching pause reason and source call chain.
2. Native SDK ownership: not the needed fix; public pause intentionally accepts idle, while Root knows whether Play was requested and content/preparation exists.
3. Modifier policy or audio/content stall: contradicted by correct paused-state lock and zero requests/decodes. Do not change admission or fake unlocked state.

### Previous approaches

No attempted fix for this observed bug. Earlier memory activation and the correctly stopped single-decode investigation do not touch this cause. Root public stop is an available live recovery, not the product fix: it ends SDK state, stops Root media and releases media lease without ending the menu's XRSession. Parent received the exact call chain before implementation.

### Unknowns and minimal reproduction

Physical repeat and timing remain Parent-owned. Source reproduction uses the actual public gameplay coordinator in its initial idle/empty Play state, then actual Root applyVisibility with hidden=true. Before the fix it becomes paused_manual/locked. Repeat after real configuration or pending native preparation must still pause/lock normally.

### Verification and recommended fix

First run the existing focused regression with actual Root methods/public SDK. Add a narrow shared predicate for the two automatic visibility/lease pause callers: skip only exact idle Play with no package/chart/ruleset/recipe, no content/package, and no requested/pending start or library selection. Keep all resource handling and all other branches unchanged. Test hidden/return without auto-resume; active/configured/paused/Test/pending cases; actual public stop recovery and no native XR end. Do not alter public manual pause, menu policy, SDK pause or modifier lock.

### Debugging record

Problem: backgrounding invents an active workout before Play.
Observed symptom: empty document_hidden paused_manual locks Workout admission.
Root cause: unconditional Root lifecycle pause of the native initial idle state.
Evidence: actual Quest JSON and Root applyVisibility/public coordinator pause source.
Failed approaches: none for this bug.
Corrective action: guard only automatic lifecycle pause of genuinely empty unstarted Play.
Verification test: existing workout-modifiers test, actual public SDK and extracted Root callers.
Related components: Root index, gameplay session coordinator, media lease, modifier snapshot.
Remaining uncertainty: Parent must repeat the real native flow; source evidence is not a physical pass.

## Execution

1. Diagnose actual caller and report live public-stop recovery — done.
2. Implement one narrow Root caller fix and focused existing regression — done.
3. Run affected source checks; commit/push explicit files and hand off for Parent native check — source checks complete; Git and Bead record delivery.

## Source result — December 9, 20:13 ET

Root adds one predicate and uses it only at automatic visibility and lease-transfer pause calls. Only an exact native idle Play with all four IDs null, idle/null content, and no requested/pending Start or library selection skips gameplay.pause. Resource quiescence remains unconditional. Unknown, configured, calibrating, countdown, playing, paused, Test, loading and pending cases preserve pause behavior. Modifier-lock code, public manual pause, menus, readiness/calibration and timers are unchanged.

The existing workout-modifiers regression passes86/86:50 existing cases and36 focused parameterized cases. Real public gameplay and media-lease coordinators reproduce the original empty lock when the old unconditional decision is supplied, then verify both actual guarded Root callers. Main empty/stop cases use genuine SDK snapshots and pause/stop. Active-state input matrix entries are explicitly synthetic snapshot boundaries; they call real native pause. Hidden/return preserves initial safety/calibration/countdown and never resumes or ends XR. Public Root stop produces actual SDK completed, unlocks the reproduced empty pause and never calls an XR-end method.

Independent final coupled source command passes175/175 in0.81seconds: `node --test test/workout-modifiers.test.js test/body-calibration-facade.test.js test/knee-scoring-clock-lifecycle.test.js test/native-cv-preparation.test.js`. TAP: `.tmp/empty-session-final-source.tap`. Syntax/diff plus four source checks (JSDoc, public imports, components, CV docs) pass.

A wider neighboring run passes105/106. Its unrelated authored-xr-transport fixture expects Flow/Boxing knee coordinates to differ, despite the approved canonical geometry now being identical. The exact failing test also fails against HEAD Root source; `.tmp/empty-session-neighbor-baseline.tap` records that countercheck. No geometry, supplier, App, helper, runner or foreign test fix was made.

No build, browser/device operation, preparation or frozen-r2/r4 artifact changed. Parent owns the live public-stop recovery and actual native repeat. This is source readiness, not physical admission, calibration, performance or overall P0 acceptance.
