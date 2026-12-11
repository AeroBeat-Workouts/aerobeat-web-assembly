# AeroBeat ticket board (GitHub Projects over Beads)

Bead: `aerobeat-web-assembly-iyy8`. Owner: AeroBeat ticket board Task Lead (session-1514811d), reporting to the AeroBeat Coordinator (session-43415b9f). Release process context: `.plans/2026-12-01-release-process.md` items 8–12.

## Runner repair complete — 2026-12-10

Approved by Derrick via Coordinator session-43415b9f. Owner remains session-1514811d, Bead iyy8 (ongoing upkeep). Code/backfill pushed as a95dc24fac9f830dbb4678c7520d0258928b503e. Resume routine hourly maintenance from `.ticket-board/source/scripts/ticket-board/run-hourly.sh`; never use an active Lead checkout as the runner source. Do not change source files in active Lead checkouts.

- Inspection: hourly execution already used detached `.ticket-board/runner`, with 0.1.2 correctly recorded. Remaining defect: fetch used shared Git metadata and failure did not stop execution.
- Delivered: independent `.ticket-board/source` clone; update failures logged before sync and return nonzero; missing/failed sync summaries return nonzero. Dedicated clone refuses tracked dirt. Documentation and regression checks included.
- Release audit: read-only research child af168b7d-a413-48c5-8da6-b608601b5fb6 verified running, completed. GitHub has only v0.1.0–v0.1.2. No shipped or authoritative candidate 0.1.3 manifest found; do not invent one. Existing ledger: 41/2/3 IDs. Possible 0.1.1 m5ix.23 omission needs Release Lead confirmation.
- Release Lead confirmed m5ix.23 shipped in 0.1.1 (content-authoring b5da70a/gameplay dc7fe4d are ancestors of pinned producers d5007521baed/10b294c1784e). Backfilled this missing ID. Coordinator confirmed 0.1.3 never published; do not fabricate a released entry.
- Runner checks: 10/10 passed (six canonical-issue tests plus four actual-shell tests: fresh remote updates, fetch failure/no stale sync, dirty-source preservation, nonzero repository errors). Shell syntax passed.
- Coordinator retained existing DB-only external_ref writes; source files in active checkouts stay untouched.
- Live run `sync-20261210T190919.log`: source a95dc24f, 1548 Beads across 10 repositories, exit0/no errors. #222 moved In review/QA -> Done, Release empty ->0.1.1; issue closed/completed. Newly moved cards by release: 0.1.0=0, 0.1.1=1, 0.1.2=0.
- Direct canonical issue reads plus live Project GraphQL fields verified 47/47: 0.1.0=41/41, 0.1.1=3/3, 0.1.2=3/3, all Done, correct version, closed/completed. Evidence `.ticket-board/logs/released-after-20261210.json`; readback helper `.ticket-board/verify-released.py`. Issue-list-only discovery had omitted historical issues; it was inconclusive, not board-failure evidence.
- Existing schedule-3 revision168 is ARMED/enrolled, hourly3600s, pointing at independent source runner. Goal-deferred during repair; completing repair releases that scheduling deferral. No host-daemon guarantee across session unload.
- Acceptance tracker owner session-1514811d-dea0-480c-9b41-ab08c0018a96: independent-runner, shipped-ledger-live, hourly-timer (3/3 passing). Local shell/source checks and live remote API evidence remain distinct. No golden/screenshots required for this nonvisual runner/ledger change.

## Current release update — 2026-12-03

Coordinator requested the missing 0.1.2 entry for frozen full78466004896aa5b2e85f691d6e5749bd26d7a7a6, stable December 3. Only confirmed IDs are listed: m5ix.22 (theme colours, explicitly included in release plan), rsqu (Release Lead directly confirmed shared-hash fix 6a9e007 integrated into 784 with rebuilt 52/52 proof), and sndk (completed release-owner task). This is deliberately not an exhaustive feature manifest: published notes name features, not Bead IDs. Do not infer shipment from closed status or the mixed SNDK dependency list.

Authority: Release Lead's `.plans/2026-12-02-release-0.1.2.md` and December 3 addressed confirmation. Root E2E passed 163 functional checks and 8 goldens; genuine sign-in passed 8/8. Native load 11954ms FAILED its original oracle and was explicitly human-accepted at 07:58; do not relabel that native result as PASS. Published developer VR remains unverified (ywh6), not shipped acceptance. i4g3/rclb/j7ex/u62c are not bundled feature proof and remain excluded.

## Historical checkpoint — 2026-12-02 11:59 ET (superseded by Dec 10 above)

- **State:** board setup goal complete; ongoing hourly maintenance remains. Board: https://github.com/orgs/AeroBeat-Workouts/projects/1 (org-private). Last sync 11:10 processed 260 Beads; API count was still indexing (258 at 11:18). All 41 released 0.1.0 Beads verified Done with Release=0.1.0. Release tag is `v0.1.0`. Coordinator has the milestone report. Bead `aerobeat-web-assembly-iyy8` remains in_progress for upkeep.
- **Owner/contacts:** ticket Lead `session-1514811d-dea0-480c-9b41-ab08c0018a96`; Coordinator `session-43415b9f-d800-4133-977e-393b093a76a8`; Release Lead `session-4c3a4f76-3b21-4ed8-8d63-f2aa8b810958`. Send only material milestones/questions to the Coordinator. Release Lead owns candidates/released/stable entries in `scripts/ticket-board/releases.json` on main; stable promotion is separate from Done.
- **Run next:** execute `/home/derrick/.dsh/projects/aerobeat/.ticket-board/runner/scripts/ticket-board/run-hourly.sh`; inspect newest `.ticket-board/logs/sync-*.log` for errors. It fetches origin/main into the private runner worktree, uses flock and keeps 48 logs. Timer `schedule-3` is armed hourly, next due 12:09 ET (revision 4 at this checkpoint). Inspect timer status after restoration; do not create a duplicate. Timer once lapsed overnight; full reconciliation caught up. No cron/user-systemd exists here. Cancelled wait `schedule-4` needs no restoration.
- **Source:** owning repo `aerobeat-web-assembly`; tooling `scripts/ticket-board/{sync.py,config.json,releases.json,run-hourly.sh,BOARD_README.md}`. Setup commits: `a162bc7`, `333909e`, `32ecd72`, `8bf6a84`, `c01e9a4`, `6d7a4c3`; release milestone `48c68f7`. GitHub reserves Type and Repo: use Ticket type and built-in Repository.
- **Open work/limits:** continue hourly sync and verify each new released version's IDs against Done+Release. No pending implementation blocker. Archived repos are skipped; several theme/API/AWS repos have no local Beads data. Backlinks (`external_ref`) are written only to readable local databases; fallback mirror clones are never pushed, so those lack Bead-side backlinks. Missing repos are reported, never treated as proof of no future work. Do not claim every polyrepo ticket is covered beyond these limits.
- **Known bugs:** 3uqv (aero Quest 2 frame-time miss), y53q (contrast), tstv, jysz, renderer-2gn carry known-issue. m5ix.21 shipped in 0.1.0. Keep release notes/bug status driven by Beads rather than memory.
- **Git safety:** shared checkout is heavily dirty and diverged; never stash, rebase, reset or pull it. Read canonical local Beads there, but make code/docs commits in a fresh detached worktree at origin/main; stage explicit owned paths, push HEAD:main, retry after fetch/rebase if another Lead wins the push. Always use absolute worktree paths (git -C resolves relative targets against the repo). Disable auto-gc for fetch (`-c gc.auto=0`); a shared stale HEAD.lock previously broke gc. State/cache/helpers under `.ticket-board/` are local, not committed; `/tmp` does not persist across tool calls.

## Active repair — 2026-12-02 13:17 ET

- **Observed:** the 13:11 sync created duplicate issues for 0jml, 41ii, bwwm and htep (#236, #237, #239, #241). Prior issues #232–235 exist and carry correct markers and labels. Expected: one canonical issue per Bead.
- **Execution/root cause:** existing_issues reads `gh issue list`; its result omits #232 onward. Both filtered and unfiltered REST list reads also end at #231, whereas direct GET returns #232 and #236. List freshness cannot establish absence. The sync treats absence as permission to create. Why GitHub list reads lag remains unknown; API-side caching/indexing/replication is inferred.
- **Alternatives:** wrong labels or markers are disproved by direct reads; failed list commands could independently cause duplicates because errors previously became an empty map. No previous fix attempted. Reproduction: run sync twice while newly created issues are omitted from lists.
- **Fix/verification:** prefer each Bead's external_ref via direct GET before creation, validate its marker, and fail closed on discovery errors. Test stale-list fallback, canonical selection and marker mismatch; then exercise the actual repository with a no-write run. Clone-only sources lack backlinks and remain a limitation for newly created issues missing from lists; do not claim universal idempotency.
- **Verified repair:** six regression tests passed; actual repository no-write run (240 Beads) produced zero creates despite stale GitHub lists. Actual reconciliation then updated original #232/#233 to In review/QA with zero issue creates. Duplicates #236/#237/#239/#241 closed as not planned and their project cards archived; originals #232–235 and all Beads retained. Runner uses this fix from the next hourly run after push.
- **Remaining uncertainty:** why list endpoints lag is unknown. Newly created clone-only issues lack Bead backlinks, so stale-list protection for those is not established; avoid claiming all-source idempotency. No active background jobs remain after verification.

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
