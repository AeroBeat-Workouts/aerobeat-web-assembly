# Remove Seated play selection

Status: in progress
Owner: pico/session-06f3d9d1-7928-4bf7-9598-040351850733
Coordinator: pico/session-bb753827-0df8-4e8c-ab91-f9a08e21b1d1
Bead: aerobeat-web-assembly-x9vy5
Branch: fix/06f3-remove-seated
Goal round cap: Maximum safe integer

## Current decision and next check
Remove Seated from the shared menu and client chart requests. Saved Seated choices become standard. Keep other modifiers and desktop/VR layouts unchanged. Capture the real before state before changing product source. Latest publisher 81cf supplies the integration base; origin/main ecf784e23 does not contain the modern integration route.

Derrick approved this slice December 27 through bb75. Single-hand grid behavior and one-arm webcam calibration are discussion only. Existing server charts must not be deleted. Backend3 owns stopping future Seated generation.

## Tasks
1. In progress: establish current integration source and capture before desktop/VR. Claim x9vy5 and checkpoint this plan before consequential edits.
2. In progress: diagnose single-hand column collapse and propose full-grid active-hand play plus 2–3 one-arm calibration choices. Research child 4e037b95-daeb-4208-ae9a-227ea1369c13 verified running; read-only, no product edits.
3. Pending: remove Seated menu/request paths and normalize old persisted selections to standard. Add focused regressions for saved settings, playlists and chart selectors as applicable.
4. Pending: test actual built desktop and stereo IWER states, compare before/after with diff artifacts, and obtain fresh independent artifact review.
5. Pending: hand off owned commits to publisher, verify affected Latest surfaces, update documentation and close/push records.

## Validation and gates
Use existing project tests and real integration build. Default visual tolerance is 5%; intended removal is the approved delta. Captures remain candidates, not approved goldens. Preserve native controls, scoring and clocks. No new proof framework or feature flags. Source checks are not installed acceptance. Physical Quest and live webcam body feel are not claimed by IWER checks.

Chip slot 1 is assigned by bb75 for builds/browser, one browser at a time and load below 5. Do not use Spark B. Slot 1 is reserved tomorrow 5:00–10:30 AM ET for 4a82.

Acceptance rows will be maintained by this session in acceptance_tracker: seated-client-local, seated-layout-local, seated-installed. Historical completed rows remain unchanged.

## References
- README.md
- .plans/2026-11-30-aerobeat-verification-standard.md
- aerobeat-docs/docs/architecture/generated-chart-service-api.md, December 12 decisions: server-owned chart processing and cached variants.
- Derrick December 27 decision: remove Seated because crowding blocks the view; seated athletes use standard charts and other modifiers with calibrated grid size.

## Documentation
Correct any affected user-facing Seated instructions. Record the behavior change and proposals in this plan. Backend service docs stay with Backend3; unrelated historical release records are not rewritten.

## Results
- Claimed x9vy5 with exact Lead session.
- Canonical assembly main has extensive foreign edits; isolated worktree protects them.
- Requested exact current base from publisher; Backend3 coordination and GitHub mirror requested.
