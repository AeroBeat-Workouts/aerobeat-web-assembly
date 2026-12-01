# AeroBeat board

Work and known bugs for AeroBeat, mirrored hourly from **Beads** (the source of truth). Each card is a GitHub issue in the owning repo; its title ends with the Bead id. Change the Bead, not the issue — the sync overwrites issue edits.

**Columns**
- **Backlog** — open, waiting on other work.
- **Ready** — open, nothing blocking it; a Lead can pick it up.
- **In progress** — a Lead is working on it.
- **In review/QA** — finished in code, waiting for review, QA or a release.
- **Release candidate** — included in a release candidate being tested.
- **Done** — shipped in a live release that passed its E2E. Merged or "complete" is not Done.

**Fields:** Release (version), Area, Ticket type (feature/bug; GitHub reserves "Type"), Owner Lead, Bead (plus the built-in Repository).

Known bugs: filter `"Ticket type":bug`. Release Lead lists candidate and released Beads in `aerobeat-web-assembly/scripts/ticket-board/releases.json`.
