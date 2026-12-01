# AeroBeat release process (mirrors Apex)

Status: DRAFT for Derrick's approval (2026-12-01). Owner: Pico (Coordinator, session-43415b9f). Source: the Apex Coordinator's release flow (session-cc627436), adapted for a web game.

## Versions

- **Product version** is semantic, `MAJOR.MINOR.PATCH`, usually written `#.##.##`. The first release under this process is `0.1.0`. The current `0.0.158` counter is retired.
  - **Minor bumps** (frequent for now) are for new features and visible changes, for example the new menu and themes, VR play, tiers, or athlete score.
  - **Patch bumps** are for fixes only.
  - **Major** is 1.0, the public launch, which is Derrick's call.
- **Each sibling package** (web-renderer, web-gameplay, web-contracts, the theme repos and the rest) keeps its own semver. Its owning Lead bumps it when its bytes change.
- **The release record** (`scripts/release-fingerprint.js` plus a tuple file) pins every package's exact commit and version. The release notes list them.

## Branches

- There are no long-lived release branches. Work lands on topic branches.
- One **Release Lead** owns a candidate branch, `release/<version>`. Topic branches fast-forward into it, with no merge commits.
- At freeze, `main` of each repo fast-forwards to the frozen tuple.
- `menu-integration` becomes main through a candidate like this, but only once Derrick approves the switch.

## Freezes

- Freeze when a meaningful set of features is proven. There's no fixed daily schedule yet, though we could add Apex-style latest-by times later.
- Ship early when everything is proven; otherwise slip to the next freeze.

## Gates, in order

1. **Source tests:** each Lead's focused tests and repo checks (`npm run check`, `test:unit`).
2. **Candidate build:** the Release Lead builds the candidate and runs every repo gate plus the release-fingerprint check.
3. **Local E2E and goldens:** the full journeys (menu, flat Play/Test, VR emulated, webcam with a fake camera, playlists from the API) against the candidate build. Screenshots are diffed against accepted goldens, 5% by default.
4. **Staging publish and public E2E:** publish the candidate to a staging path (for example `/staging/<version>/`), then run the same E2E against the public URL with the real API.
5. **Human gate:** Derrick plays the staging build on Quest and desktop and approves settled screenshots of key states.
6. **Publish:** promote staging to the live site at the root path through the publish script, never by manual upload. Invalidate the CDN.
7. **Post-publish check:** a public E2E against the live URL, and a check that the version shown in the game matches the release.

## Release notes and tracking

- Each release gets release notes: version, a plain "What's new", component versions and known issues.
- The tag `v<version>` goes on each repo's commit. Beads are closed.

## Rollback

- A published release is never overwritten. Each release's build is kept as an immutable copy (for example `/releases/<version>/`).
- Fixes ship as the next patch.
- Rollback means re-promoting the previous kept release to the root path, which takes minutes.

## Roles

- A new **Release Lead** (Task Lead) owns the candidate, the gates and publishing.
- Feature Leads own their source tests and their packages' versions.
- The Coordinator schedules freezes and owns the human gate with Derrick.

## Open questions for Derrick

1. Is `0.1.0` right as the first version under this process?
2. Is a staging path on the same site fine, or do you want a separate staging subdomain?
3. Fixed freeze times, or freeze when ready?
