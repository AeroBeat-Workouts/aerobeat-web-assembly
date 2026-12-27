# Restore free comfort modifiers

Status: combined local-built review GO and pushed stage4cd036451. Coordinator bb75 authorized release owner81cf to publish. Parent will check the served stage once81cf provides its exact URL/build. Product source remains a7602bf3c plus UI f77 supplier pin.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733.
Bead: aerobeat-web-assembly-x6rzs.
Branch: fix/06f3-free-comfort. Base: c480f087b.

## Current decision
Derrick confirmed Early Spawn, No obstacles and No bombs must be free. Change the Preview premium flags and actual selection handler exemptions. The same three modifiers also appear in downgrade sanitization, Workout admission and background preparation admission; remove their paid checks there so the visible choices actually work. Preserve run locks, score factors and every other paid gate. Next check is a real built Guest Preview toggle in desktop and IWER.

## Tasks
1. Done: all three free flags, handler/admission/persistence and focused regressions; source pushed a7602bf3c.
2. Done: normal pinned build9, Guest desktop and genuine stereo IWER on/off/on for all three. Existing four Pro flags remain locked. Desktop page reload restores all three. No browser errors. Native source/function/model/Beat Effects tests32/32 and persistence1/1 pass after final supplier staging.
3. Done: fresh reviewer684799a0 gives GO for corrected local-built run9, no actionable findings. Both actual hover screenshots paint exactly “Show videos during your workout”. Previous reviewers found no comfort defect and caught the old Video artifact before publication.
4. Done: README availability. Checkpoint supplier pin, runner and this result note, then request Coordinator publication GO. Remain in progress until approved delivery. No self-publication.

Final evidence: /media/derrick/gambit-sdxc/aerobeat-06f3/comfort-proof9 contains desktop/IWER results and native screenshots; /tmp/06f3-browser9.log has both PASS results. Source logs /tmp/06f3-final-focused.log32/32 and final-persistence.log1/1. This proves real built Guest Preview selection/storage/reload and painted hover, not actual completed Workout, paid-account journeys, physical Quest or installed/Latest behavior. Workout admission across tiers is actual-function source evidence. All owned browser scopes are inactive.

## Acceptance
Tracker owner is the session above; new semantic row keys comfort.free.source, comfort.free.desktop, comfort.free.xr. Historical rows are unchanged. No design mockup or layout change. Physical Quest is not inferred from IWER.

## Diagnosis and checks
Observed regression: all three Preview model rows have premium=true. The selection handler also calls requirePaidWorkout for them. Even changing those alone leaves previewModifiers withdrawing their values and admitWorkout/syncPreviewPreparation treating them as paid. Expected behavior is free selection through actual Workout admission, without changing score or live-run locks. The causal path is native Preview intent → selectPreviewModifier → previewModifiers → admitWorkout/preparation → captured run settings. Removing only the three paid classifications is the smallest repair; every other paid check stays. No earlier product fix was attempted for this slice. Focused actual-function tests distinguish selectable rows from retained/admitted choices. Unknown until built flow: actual native toggle interaction and persistence. Initial local tests could not resolve absent supplier packages; isolated Spark supplier environment resolves them. Focused Spark suite passes 32/32. Broad existing host/acquisition suite has many failures; unchanged-baseline comparison is in progress before attributing them to this patch.

Browser first attempt stopped at the runner's unguarded global lookup (`ReferenceError: __integration is not defined`) before app initialization; screenshot shows only the loading world. This is not a product failure. Replaced only that initial wait with window.__integration optional access; current retry is running.

### Persistence diagnosis (next repair)
- Exact observed failure: acquisition regression at line684 says `free comfort choice restores`, `false !== true`; desktop native runner line85 also fails a stored on/off choice (`true !== false`).
- Expected behavior: free comfort flags restore on reload and update existing saved records in both directions.
- Execution path: selectPreviewModifier → savePreviewChoices → readPreviewChoices; a later restorePreviewChoices re-applies only oneHanded/seated for Free.
- Root cause: both save and restore explicitly classify every other modifier as paid. Initial patch missed these two persistence classifications.
- Alternatives: stale build could explain native lock behavior, but cannot explain the source acquisition failure. Supplier fixture drift explains the other 47 failures: baseline247 tests/47 failures and patch248 tests/48 failures have the same failing names plus this new assertion.
- Previous fix gap: changing selection, sanitizer and admission did not change persistence. The first runner guard fixed an independent early lookup error, not this product bug.
- Unknowns: XR enter button timing/keys; inspect native items at the timeout before editing the runner.
- Minimal reproduction: paid saves No obstacles=true; new Free context restores record; observed false. Guest saves comfort true then false to an existing record; persisted true remains.
- Proposed verification: regression exercises existing-record on/off saves and fresh Free reload; same real native controls afterward.
- Recommended fix: move just the three comfort flags into the existing free save/restore set. Paid selections remain retained but unapplied.
- Record: Problem free comforts lose persistence; symptom false restore/stale saved true; evidence source assertion and actual desktop toggle; corrective action expand existing free fields only; remaining uncertainty XR navigation and built retest.

## Combined Video stage
Derrick approved the generic Video hover through Coordinator bb75. Supplier commit f77acfd41cf1ff2c0779cb157e948c4c3daa211e (based on approved4234198) changes only the hover and exact regression expectation; source check and fresh source review pass. Run6 native desktop and genuine stereo IWER comfort controls pass, including stored on/off/on and desktop reload. The actual screenshots still show the old lyric wording: a demonstrated yuhzf blocker caught by fresh reviewer5f3a558e. Root cause is the existing Vite prepareIntegrationSuppliers rearchiving the release pin UI47ea04dc and discarding manual sibling/snapshot edits. The selected path was not enough to determine selected commit. Corrective action is the existing releaseDependencyPins entry, with f77 commit/tree; no new stage mechanism. Rebuild through the normal supplier preparation and inspect actual painted desktop/IWER hover before GO. Other four key supplier pins were already correct in release-fingerprint.js. Earlier manual snapshot staging is superseded, not evidence of approved supplier use.

## Dependencies and execution
Use isolated Spark scratch, unique ports, serial desktop/IWER browser, 8G scope with D-Bus unset, load below 14, no protected media fetched or played. Initial Bead creation timed out; successful retry created x6rzs and assigned it to owner. Hazard page is independently delegated to child 8ee94cda-3af7-4a52-a664-d84e754a3a0e, verified running, on its own branch and Bead 8t3we.
