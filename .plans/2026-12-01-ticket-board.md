# AeroBeat ticket board (GitHub Projects over Beads)

Bead: `aerobeat-web-assembly-iyy8`. Owner: AeroBeat ticket board Task Lead (session-1514811d), reporting to the AeroBeat Coordinator (session-43415b9f). Release process context: `.plans/2026-12-01-release-process.md` items 8–12.

## Goal

A kanban board on the AeroBeat-Workouts org that shows work in progress and known bugs, so Leads can pick up a ticket with context. Beads stay the source of truth. A ticket is **Done only when it ships in a live release that passed its E2E**.

## Design

- **Board:** org GitHub Project "AeroBeat" (private to org members). Status columns: Backlog, Ready, In progress, In review/QA, Release candidate, Done. Fields: Release, Area, Ticket type (feature/bug; "Type" is reserved by GitHub), Owner Lead, plus Bead for lookup (GitHub's built-in Repository field shows the repo).
- **Cards are GitHub issues in the owning repo.** The issue title ends with `[<bead-id>]`, the body carries a hidden `<!-- bead:<id> -->` marker, and the Bead's `external_ref` is set to `gh-<repo>#<n>` (two-way link). Issue edits are overwritten; change the Bead.
- **What is mirrored:** every non-closed Bead, plus Beads closed since 2026-11-17 (they sit in In review/QA until a release lists them), plus anything listed in `releases.json`. Archived repos and repos with issues disabled are skipped.
- **Column rules:** in a released version → Done (issue closed); in a candidate → Release candidate; closed or labelled review/qa → In review/QA; in_progress → In progress; open and `bd ready` → Ready; otherwise Backlog. A closed Bead whose close reason says duplicate/superseded/won't fix closes its issue as not planned.
- **Releases:** the Release Lead edits `scripts/ticket-board/releases.json` (`candidates` and `released`, version → Bead ids). The next sync moves cards and sets Release.
- **Reading Beads:** the local checkout under `~/.dsh/projects/aerobeat/<repo>` when `bd` can read it (also the only place `external_ref` is written). Otherwise a read-only mirror clone in `~/.dsh/projects/aerobeat/.ticket-board/clones/<repo>` refreshed with `bd dolt pull` and never pushed. Many local checkouts are on an old Beads schema that `bd` refuses to read, or have no local DB; the clones avoid migrating them.
- **Secrets:** titles and descriptions pass through a scrubber (tokens, keys, `password=`-style values, emails, tailnet hosts/IPs, home paths). Private repos keep issues private to the repo.
- **Schedule:** `scripts/ticket-board/run-hourly.sh` runs `sync.py` from a private worktree at origin/main (`.ticket-board/runner`), under flock, logging to `.ticket-board/logs` (keeps 48). pico has no cron daemon or systemd user bus, so the Task Lead session hourly timer runs it.

## Tasks

| # | Task | State |
|---|------|-------|
| 1 | Sync script, config, releases ledger, board readme | done |
| 2 | Mirror clones for remote-only Beads (`.ticket-board/bootstrap-clones.sh`) | done (91 repos) |
| 3 | First issue mirror across repos | done: 249 issues in 6 repos |
| 4 | Create project, columns, fields (`sync.py setup`) | done: https://github.com/orgs/AeroBeat-Workouts/projects/1 |
| 5 | First board sync with fields | done; rerun made 0 changes (idempotent) |
| 6 | Known bugs flagged (`known-issue` label) and verified on board | done |
| 7 | Release Lead handshake on `releases.json` | done: Release Lead fills candidates/released/stable; versions 0.1.x |
| 8 | Hourly schedule | timer in Task Lead session |
| 9 | Docs: this plan + board readme | done |

## Known bugs to track

- `aerobeat-web-assembly-m5ix.21` — import hang on "cache entry exceeds the byte limit" (large map). Bead is closed (fix merged) but not yet released → In review/QA until a release lists it.
- frutiger-aero misses the emulated Quest 2 frame-time gate (15.1–15.5 ms vs 13.9 ms budget; theme-kit plan). No Bead existed; filed as a bug.
- `aerobeat-web-assembly-y53q` — panel edge contrast fails in VR (both panel themes).
- `aerobeat-web-assembly-tstv` — product-shell photosphere timing buffer overflow.
- `aerobeat-web-assembly-jysz` — menu runtime: frutiger-aero home targets visible after reload.
- `aerobeat-web-renderer-2gn` — package-lock out of sync blocks `npm ci`.

## Results

- Renderer pilot: `aerobeat-web-renderer-2gn` → issue #1, Bead external_ref set, second run made no changes (idempotent).
- First board sync 2026-12-01: 249 cards (Ready 102, In progress 83, In review/QA 44, Backlog 20; 63 bugs). Repos with cards: web-assembly, web-renderer, web-cv, docs, plus Godot-era repos whose Beads are open but which are archived are skipped (read-only). Theme, vendor-aws, web-api and bsgen-service repos have no Beads yet.
- Known bugs on board: 3uqv (frutiger-aero Quest 2 frame time, new), jysz, tstv, y53q, m5ix.21 (In review/QA until released), renderer-2gn.
- 2026-12-02 11:10 sync: Release Lead listed 41 Beads as released 0.1.0 (GitHub Release v0.1.0, 15:22Z). All 41 cards moved to Done with Release=0.1.0, issues closed as completed (includes m5ix.21). Board ~260 cards.
- 2026-12-01 overnight: the session hourly timer stuck at a stale due time (last run 21:44); re-armed 07:09 as a new timer. Each sync is a full reconcile, so the gap lost nothing.
