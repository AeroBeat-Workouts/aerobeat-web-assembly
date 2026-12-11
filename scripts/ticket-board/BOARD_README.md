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

Known bugs: filter `"Ticket type":bug`. Release Lead lists candidate and released Beads in `aerobeat-web-assembly/scripts/ticket-board/releases.json` on main. Closed Beads alone are never release evidence. Add the confirmed Bead IDs when freezing a candidate; move them to `released` only after publication and required E2E acceptance. Keep explicit human gate exceptions in the release record. The hourly reconciliation applies both columns and the Release field.

## Hourly operation

The Task Lead timer runs `/home/derrick/.dsh/projects/aerobeat/.ticket-board/source/scripts/ticket-board/run-hourly.sh`. This is an independent dedicated clone, not an active Lead checkout or its linked worktree. Each run fetches main and checks out that exact remote commit before reading the sync script and release ledger. A fetch, checkout, dirty-source, or repository-sync error returns nonzero and remains visible in `.ticket-board/logs/sync-*.log` (48 retained runs); no stale-source fallback runs. Beads still come from the configured local databases or read-only fallback clones. Only missing database backlinks are written to local Beads; source working-tree files are untouched.

To provision: clone `git@github.com:AeroBeat-Workouts/aerobeat-web-assembly.git` at `.ticket-board/source`, then invoke its runner. The runner also provisions a missing clone. Do not edit this runtime clone during a scheduled run; commit/push maintenance changes before running it. `TICKET_BOARD_STATE` selects a separate state directory for tests.

Tests: `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s scripts/ticket-board -p 'test_*.py' -v`. Runner tests use disposable local Git remotes and never GitHub.
