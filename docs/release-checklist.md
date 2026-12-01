# AeroBeat release checklist

The Release Lead follows this at every freeze. Process and decisions: `.plans/2026-12-01-release-process.md`.

## Freeze times

Freezes happen at fixed times: **06:00, 14:00 and 22:00 America/New_York** (proposed; Derrick to confirm). A feature makes a freeze only if its topic branch is proven (its own E2E tests pass on the real build) before the freeze time. Anything not ready waits for the next freeze. If a candidate fails a gate, the release slips to the next freeze; it is not patched in place.

## Versions

- Product version is semantic: `MAJOR.MINOR.PATCH`. Minor for new features or visible changes, patch for fixes only, major (1.0) is Derrick's call.
- Bump with `node scripts/release/version.js bump minor|patch` on the candidate branch.
- Each sibling package keeps its own version; its owning Lead bumps it when its bytes change. The tuple records them all.
- The build writes `version.json` at its root. The game shows the version in its drawer.

## Steps

1. **Cut the candidate.** `node scripts/release/tuple.js candidate --version=<v> --from=<ref> --apply` creates `release/<v>`. Proven topic branches fast-forward into it (no merge commits).
2. **Pin the tuple.** `node scripts/release/tuple.js write --repo=<candidate checkout> --out=releases/<v>/tuple.json`, then `tuple.js pin --tuple=releases/<v>/tuple.json --apply` (re-pins `scripts/release-fingerprint.js` so the provenance checks match the tuple), commit both, then `tuple.js verify`. Every sibling repo must be clean and at its pinned commit.
3. **Write the notes.** `releases/<v>/notes.md`: a plain "What's new" and "Known issues". Component versions are filled in from the tuple.
4. **Local gates.** `node scripts/release/gates.mjs --version=<v> --repo=<candidate checkout>`: repo checks, build, E2E suites on the regression fixtures (`releases/fixtures.json`), golden diffs (5%), performance. The report lands in `.tmp/release-gates/<v>/`. Every required gate must pass.
5. **Stage.** `scripts/release/publish.sh stage <v> --apply` publishes to `https://www.aerobeat-workouts.com/review/release/<v>/` and `/review/latest/`. Then run the public gates against the staging URL.
6. **Human gate.** Derrick plays staging on Quest and desktop and approves the settled screenshots of key states. The Coordinator owns this step.
7. **Release.** `publish.sh release <v> --apply`: immutable copy at `/releases/<v>/` (never overwritten) and a GitHub Release `v<v>` on aerobeat-web-assembly with the static build zip, tuple and notes.
8. **Promote.** `publish.sh promote <v> --apply` puts `/releases/<v>/` at the site root through the site owner's `aerobeat-website/ops/deploy.sh`.
9. **Verify live.** `publish.sh verify <v>`: the live `version.json` says `<v>`, and the public E2E passes on the live site.
10. **Freeze mains.** `tuple.js freeze --tuple=releases/<v>/tuple.json --apply` fast-forwards each repo's `main` to its pinned commit and tags the assembly. Close the release Beads.

## Rollback

`publish.sh rollback <older-version> --apply` re-promotes a kept release to the root. It takes minutes. Then run `publish.sh verify <older-version>`. The fix ships as the next patch.

## Ownership

- Release Lead: candidate, tuple, gates, publishing.
- Feature Leads: their source tests, E2E for their change, and their packages' versions.
- Coordinator: freeze schedule and Derrick's human gate.
- bsgen Lead: the site's S3/CloudFront, headers and `ops/deploy.sh`.
