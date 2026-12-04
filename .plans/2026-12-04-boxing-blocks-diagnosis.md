# Diagnose missing Boxing blocks

Status: queued diagnosis only; no fix authorized before the cause report. Owner: C19, reporting to C4. Bead: `aerobeat-web-assembly-atw4a`, blocked by the Flow knee fix `aerobeat-web-assembly-cj4yw.8`.

## Observed problem

Derrick saw no blocks in any of the three Infinite comparison variants. C4 relayed the request on Dec4 at11:17 ET. Preserve his decision to keep the current row-based punch families. Treat block/guard targets separately from walls; do not assume walls-off is intended to remove guards.

## Bounded diagnostic plan

1. Recover the exact three published variant/source tuples and the played chart interval. Reuse the retained comparison input and existing tools; do not regenerate a different map as a substitute.
2. Follow block/guard counts through the real chain: producer output, conversion/mapping, persisted package, selected runtime events and visible renderer targets. Inspect the existing walls-off filter and actual guard schedule.
3. Distinguish the demonstrated cause: no guards emitted for Infinite; guards lost during mapping; walls-off incorrectly suppresses guards; renderer hides existing guards; or guards exist outside the interval played. Preserve uncertainty if actual data does not distinguish them.
4. Send C4 the cause, supporting source/event counts and the smallest proposed correction **before any fix**. Record the diagnosis in this plan and the Bead, then commit/push it. If a correction is approved, use the owning source, one focused regression and one genuine affected-build check.

No speculative generator, collision, wall-filter or rendering change is part of this diagnostic slice. Do not weaken safety, invent a new block mechanic or modify the frozen knee review candidate. Shared hardware requires a new current assignment.
