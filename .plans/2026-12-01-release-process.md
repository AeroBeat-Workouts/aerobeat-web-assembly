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

## Load regression from0.1.3 (Derrick approved,2026-12-03 07:58 ET)

Use a paired, same-window previous-stable control for the load metric only. Run stable and candidate three times each, fresh and sequential, interleaved under the same existing emulated Quest/CPU4x protocol. Preserve every individual result. Candidate load median must be at most120% of stable median. Keep the existing60000ms hard ceiling on each observation; no best-run selection, incomplete measurement, page error or unrelated metric failure becomes aPASS. All other performance baselines/ceilings and functional/visual gates remain unchanged.

Release checklist:

- Record the actual previous stable target before promotion. During staged verification, the current stable root can be the control. After promotion, root is the candidate: use the kept previous release as control, never root against itself.
- Pass that stable target explicitly to the existing runner/gates; do not guess it from whichever version happens to be at root. Keep the same map, phase duration, baseline file and browser environment for both targets.
- Retain all six native outputs and the median comparison. A historical single-run load-baseline miss is superseded ONLY by this approved paired load comparison. Missing/failed measurements or non-load failures invalidate the batch.
- Still run full live-root functional/performance checks after promotion and genuine sign-in checks. A failing new paired load comparison is a failure, not an automatic human waiver.

This starts with0.1.3. Frozen0.1.2 keeps its original oracle: Derrick's separate07:58 human acceptance of its morning load evidence is recorded only in that release record. See `.plans/2026-12-03-paired-load-check.md`, Beadi4g3, for implementation and actual validation status.

## Frozen dependency verification (Derrick approved, 2026-12-02 17:54 ET)

For an already-frozen release tuple, run the existing gates with `AEROBEAT_FROZEN_RELEASE=1`. Public `main` may advance after the freeze only if the pinned commit remains its ancestor. The exact checked-out commit and tree, cached freeze reference, clean status and canonical public origin checks remain mandatory. Divergent, unrelated or rewound public history fails. The default mode still requires the pinned commit to equal current public `main`. This changes no pins, visual tolerance or other gate; it is not a waiver of a failed check. The Release Lead records the tuple and actual rerun result.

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

## Decisions (Derrick, 2026-12-01)

1. The first version under this process is `0.1.0`.
2. Staging lives under `/review/` on the same site. The in-progress latest build may be playable there at any time, not only finished releases. AeroBeat is open source, so public access to it is fine.
3. Freezes happen at fixed times. Proposed: 06:00, 14:00 and 22:00 ET, as in Apex.
4. Each release is also published as a GitHub Release on aerobeat-web-assembly. The release artifact is the game assembly (the static build), so a future installer can consume it the way Apex's installer consumes its artifacts. aerobeat-workouts.com keeps opening straight into the game, and website pages such as the policies sit alongside it.
5. Every feature or bug fix comes with one or more E2E tests on real AeroBeat, both before it reaches main and again in the release checks.
6. Regression fixtures: a common set of songs, maps, difficulties and modes used in every release check, as in Apex.
7. Performance E2E checks are part of the release gates: frame time on emulated Quest 2, load time and memory.
8. **Release candidates are built ahead of each freeze.** A candidate contains only what is proven: its regression E2E passes, and every feature or bug fix in it passes its own E2E. Anything unfinished, unproven or untested moves to the next patch window. A release may be delayed, or two combined, when a prioritised fix needs it.
9. The Coordinator decides when to bump the minor version.
10. **GitHub Release notes** are brief, non-developer bullets: what changed and known issues.
11. **Ticket tracking.** A dedicated ticket Lead runs a kanban board over the Beads, as GitHub Projects on the AeroBeat-Workouts org since there is no Jira. It shows work in progress and known bugs, and gives Leads context when they pick up a ticket. A ticket is **done only when it is in a live release**, which means it passed the release E2E.
12. **Two separate decisions.** Releases (minor and patch) ship at regular intervals to `/review/latest/` and `/releases/<version>/`. Which version is the **stable game on the aerobeat-workouts.com home page** is decided by Derrick and the Coordinator together. Releasing a version does not change the stable home-page version.

## Standing approval for stable (Derrick, 2026-12-02 10:50 ET)

Until Derrick revokes it: during rapid iteration, every release that passes all gates, including the public E2E on its staging URL, is promoted to stable at the site root (`publish.sh promote-stable <v> --apply --stable-approved`, recorded as "Derrick standing approval 2026-12-02"). Every `/releases/<v>/` copy is kept for rollback. The Release Lead reports each promotion to the Coordinator.
