# AeroBeat release checklist

The Release Lead follows this at every freeze. Process and decisions: `.plans/2026-12-01-release-process.md`.

## Freeze times

Freezes happen at fixed times: **06:00, 14:00 and 22:00 America/New_York** (proposed; Derrick to confirm). Release candidates are built ahead of each freeze. A candidate holds only work whose own E2E tests and the regression E2E pass; anything unproven moves to the next patch window. Anything not ready waits for the next freeze. If a candidate fails a gate, the release slips to the next freeze; it is not patched in place.

## Versions

- Product version is semantic: `MAJOR.MINOR.PATCH`. Patch for each scheduled release of fixes; minor bumps are decided by the Coordinator; major (1.0) is Derrick's call.
- Bump with `node scripts/release/version.js bump minor|patch` on the candidate branch.
- Each sibling package keeps its own version; its owning Lead bumps it when its bytes change. The tuple records them all.
- Before building, bump the assembly's `package.json` to the product release version. The integrated Settings footer compiles that existing version and the actual short assembly commit, so rebuild after the bump. Changing only the staged `version.json` would leave the in-game label stale.
- The release artifact still writes `version.json` at its root. Integrated flat and VR Settings show the same read-only `Version <version> (build <short hash>)` line. Raw integration builds use the compiled identity directly; they do not request an optional manifest or invent missing metadata.

## Steps

1. **Cut the candidate.** `node scripts/release/tuple.js candidate --version=<v> --from=<ref> --apply` creates `release/<v>`. Proven topic branches fast-forward into it (no merge commits).
2. **Pin the tuple.** `node scripts/release/tuple.js write --repo=<candidate checkout> --out=releases/<v>/tuple.json`, then `tuple.js pin --tuple=releases/<v>/tuple.json --apply` (re-pins `scripts/release-fingerprint.js` so the provenance checks match the tuple), commit both, then `tuple.js verify`. Every sibling repo must be clean and at its pinned commit.
3. **Write the notes.** `releases/<v>/notes.md`: short bullets a player understands under "What's new" and "Known issues" (no developer detail). Component versions are added from the tuple in a collapsed block.
4. **Local gates.** `node scripts/release/gates.mjs --version=<v> --repo=<candidate checkout>`: repo checks, build, E2E suites on the regression fixtures (`releases/fixtures.json`), golden diffs (5%), performance. The report lands in `.tmp/release-gates/<v>/`. Every required gate must pass.
5. **Stage.** `scripts/release/publish.sh stage <v> --apply` publishes to `https://www.aerobeat-workouts.com/review/release/<v>/`. Then run the public gates against that URL.
6. **Release (on schedule).** `publish.sh release <v> --apply`: `/review/latest/`, the immutable copy at `/releases/<v>/` (never overwritten) and a GitHub Release `v<v>` on aerobeat-web-assembly with the static build zip, tuple and notes. Then `publish.sh verify <v> --apply` (version and public E2E on `/review/latest/`).
7. **Freeze mains.** `tuple.js freeze --tuple=releases/<v>/tuple.json --apply` fast-forwards each repo's `main` to its pinned commit and tags the assembly. Close the release Beads and move their ids from `candidates` to `released` in `scripts/ticket-board/releases.json` (the ticket board's Done column). At the candidate cut (step 1), list them under `candidates`. Bugs labelled `known-issue` go in the notes' Known issues.

## Stable (separate, never automatic)

Released is not stable. The site root of aerobeat-workouts.com changes only when Derrick and the Coordinator decide to promote a release:

1. Derrick plays the release on Quest and desktop and approves.
2. `publish.sh promote-stable <v> --apply --stable-approved` (standing approval from Derrick 2026-12-02 for every release that passes all gates; see release-process.md) puts `/releases/<v>/` at the root through the site owner's `aerobeat-website/ops/deploy.sh`.
3. `publish.sh verify-stable <v> --apply`: the root `version.json` says `<v>` and the public E2E passes there.

Rollback is `promote-stable` of an older kept release (minutes), then `verify-stable`. The fix ships as the next patch.

## Ownership

- Release Lead: candidate, tuple, gates, publishing.
- Feature Leads: their source tests, E2E for their change, and their packages' versions.
- Coordinator: freeze schedule and Derrick's human gate.
- bsgen Lead: the site's S3/CloudFront, headers and `ops/deploy.sh`.

## Kept releases

- `/releases/0.0.158/`: a copy of the live root as of 2026-12-01 17:07 ET (friend game `FRIEND-GAME-CPU-0.0.158-11cd43dc`, 60 files, index.html SHA-256 `133a7a3b…`). It uses absolute `/assets/` paths, so it only works once promoted to the root; it is the rollback target for the first stable promotion. Releases from 0.1.0 on use relative paths and also play in place under `/releases/<v>/`.
