# AeroBeat release checklist

The Release Lead follows this at every freeze. Process and decisions: `.plans/2026-12-01-release-process.md`.

## Freeze times

Freezes happen at fixed times: **06:00, 14:00 and 22:00 America/New_York** (proposed; Derrick to confirm). Release candidates are built ahead of each freeze. A candidate holds only work whose own E2E tests and the regression E2E pass; anything unproven moves to the next patch window. Anything not ready waits for the next freeze. If a candidate fails a gate, the release slips to the next freeze; it is not patched in place.

## Versions

- Product version is semantic: `MAJOR.MINOR.PATCH`. Patch for each scheduled release of fixes; minor bumps are decided by the Coordinator; major (1.0) is Derrick's call.
- Bump with `node scripts/release/version.js bump minor|patch` on the candidate branch.
- Each sibling package keeps its own version; its owning Lead bumps it when its bytes change. The tuple records them all.
- The build writes `version.json` at its root. The game shows the version in its drawer.

## Steps

1. **Cut the candidate.** `node scripts/release/tuple.js candidate --version=<v> --from=<ref> --apply` creates `release/<v>`. Proven topic branches fast-forward into it (no merge commits).
2. **Pin the tuple.** `node scripts/release/tuple.js write --repo=<candidate checkout> --out=releases/<v>/tuple.json`, then `tuple.js pin --tuple=releases/<v>/tuple.json --apply` (re-pins `scripts/release-fingerprint.js` so the provenance checks match the tuple), commit both, then `tuple.js verify`. Every sibling repo must be clean and at its pinned commit.
3. **Write the notes.** `releases/<v>/notes.md`: short bullets a player understands under "What's new" and "Known issues" (no developer detail). Component versions are added from the tuple in a collapsed block.
4. **Local gates.** `node scripts/release/gates.mjs --version=<v> --repo=<candidate checkout>`: repo checks, build, E2E suites on the regression fixtures (`releases/fixtures.json`), golden diffs (5%), performance. The report lands in `.tmp/release-gates/<v>/`. Every required gate must pass.
5. **Stage.** `scripts/release/publish.sh stage <v> --apply` publishes to `https://www.aerobeat-workouts.com/review/release/<v>/`. Then run the public gates against that URL.
6. **Release (on schedule).** `publish.sh release <v> --apply`: `/review/latest/`, the immutable copy at `/releases/<v>/` (never overwritten) and a GitHub Release `v<v>` on aerobeat-web-assembly with the static build zip, tuple and notes. Then `publish.sh verify <v> --apply` (version and public E2E on `/review/latest/`).
7. **Freeze mains.** `tuple.js freeze --tuple=releases/<v>/tuple.json --apply` fast-forwards each repo's `main` to its pinned commit and tags the assembly. Close the release Beads and move their ids from `candidates` to `released` in `scripts/ticket-board/releases.json` (the ticket board's Done column). At the candidate cut (step 1), list them under `candidates`. Bugs labelled `known-issue` go in the notes' Known issues.

## Frozen tuple verification

Derrick approved this mode on December 2, 2026, at17:54 ET. For a frozen tuple, prefix the local gate command with `AEROBEAT_FROZEN_RELEASE=1`. The pinned commit must remain an ancestor of live public `main`; exact checkout/tree/cached freeze reference/clean status/canonical origin checks remain mandatory. Divergent, unrelated or rewound history fails. Without this explicit mode, public-tip equality remains required. Never repin a frozen release merely because later work advanced `main`; rerun the affected unit gate and record its result.

## Proposed candidate-history amendment — awaiting Derrick

The Coordinator approved merge-commit exceptions for 0.1.0 and 0.1.2 to preserve their exact tested trees. The current no-merge rule remains in force except for those explicit exceptions.

Proposed change to step 1: allow normal merge commits on release candidates when incorporating approved, pinned integration updates. Record the exact candidate commit and rerun checks affected by its changed product bytes. Do not rewrite a tested tree solely to make history linear. All required test, public validation, release and promotion approvals remain unchanged.

Reason: a normal merge preserves both the release version change and a last-minute approved integration update without artificial history rewriting. Tradeoff: candidate history is not strictly linear. The Coordinator will take this proposal to Derrick; it is not yet a standing policy.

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
