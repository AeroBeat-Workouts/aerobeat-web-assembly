# Restore free comfort modifiers

Status: approved implementation in progress; publication needs Coordinator GO.
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733.
Bead: aerobeat-web-assembly-x6rzs.
Branch: fix/06f3-free-comfort. Base: c480f087b.

## Current decision
Derrick confirmed Early Spawn, No obstacles and No bombs must be free. Change the Preview premium flags and actual selection handler exemptions only. Preserve run locks, score factors and every other paid gate. Next check is a real built Guest Preview toggle in desktop and IWER.

## Tasks
1. Restore all three free flags and handler access; add focused model/handler regressions.
2. Run relevant source tests and real built Guest Preview on Spark B slot 2, claim c25c719e. Capture native toggles with no Pro prompt and unchanged unrelated locks.
3. Fresh independent review of actual build/evidence. Correct any concrete in-scope issue.
4. Document free availability in README, commit/push and hand off for Coordinator GO. No self-publication.

## Acceptance
Tracker owner is the session above; new semantic row keys comfort.free.source, comfort.free.desktop, comfort.free.xr. Historical rows are unchanged. No design mockup or layout change. Physical Quest is not inferred from IWER.

## Dependencies and execution
Use isolated Spark scratch, unique ports, serial desktop/IWER browser, 8G scope with D-Bus unset, load below 14, no protected media fetched or played. Initial Bead creation timed out; successful retry created x6rzs and assigned it to owner. Hazard page is independently delegated to child 8ee94cda-3af7-4a52-a664-d84e754a3a0e, verified running, on its own branch and Bead 8t3we.
