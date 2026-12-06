# Standing theme geometry and asset review rules

Status: documentation/audit delivered in `cc68932d`; projected-text addendum delivered in `7cc2b275`. Chip reports shared skill-source publication `f21fe56c`; live convergence remains unverified.
Owner: Lead92, reporting to Coordinator434. Original Bead: `aerobeat-web-assembly-6f7lq` (initial tracker `8bfly`, redirected). Addendum Bead: `aerobeat-web-assembly-ppyv8`.

## Current decision and next check

C4's approved projected-text addition is published as `7cc2b2752253f80188c368dd1f78f69f3da778eb`, clean against upstream at01:16. The canonical rule and author/reviewer notes require theme/world text to meet TEXT_MIN25 design px, equivalent to1.0° apparent height, alongside contrast. Await changed consumer evidence; do not repeat passed docs checks. At01:22 chip session-e49afda9-57c8-4756-8a8e-61130c29c3e1 reported guidance pushed to shared main `f21fe56c9fe6e999da07a923e93501c536c91380`, referencing canonical `7cc2b275`. It reports content/diff checks,26 source tests, four guidance checks and remote SHA verification. This resolves the earlier uncertain source handoff without a retry. These are the owner's reported results, not independent Lead92 verification or live skill convergence. C4 was informed. The dirty canonical assembly checkout remains untouched.

## Goal and scope

Make the standing rules and their review checklist authoritative in `design/theme-pipeline/THEME-RULES.md`. Link the pipeline README, authoring guide and independent reviewer instructions to that document. Audit current Aqua, Aero, Winter and New Year source and file demonstrated violations for menu-themes owner session-f68f86c2-3be7-4e7a-af0b-65670940c67e, for 0.1.4 or later.

This slice changes no theme runtime, manifest, asset, release pin, frozen candidate, renderer, dependency or deployment. No new validation runner. A source inspection is not a visual or VR verdict. Existing source tests and the 25-line checklist do not automatically satisfy the new geometry/multiview/coverage/VR checks.

## Tasks

1. Complete — Published the seven standing rules plus an evidence-oriented human checklist and README/guide/reviewer links in `cc68932d`; projected-text rule added in `7cc2b275`. Parent owns all edits.
2. Complete — Two bounded read-only QA children inspected two themes each. Aqua/Aero child `28feaa58-168b-4ee7-9497-58addd7c0504`; seasonal child `22058f7f-8aed-4688-9699-01ae57858c9c`. Both IDs verified running after launch. File findings only where source demonstrates a requirement mismatch; distinguish missing reviews from actual defects. Check upstream/source changes before retaining a finding.
3. Complete producer delivery — Documentation validated and pushed, implementation Beads closed, C4 notified and repair IDs sent to menu-themes. Chip received the earlier rule text; the latest exact-pin request has uncertain delivery. No remote skill publication is claimed.
4. Pending outside this slice — Menu-themes fixes source and performs the required iterative angle/VR and static coverage checks. Existing Lead92 actual-menu/manual acceptance remains pending; its native tracker is not a theme-source compliance tracker and gains no passes from this work.

## References and authority

- Derrick via C4, December 5 23:25: all floor real geometry; sky high-resolution panorama; near/animated geometry or particles; distinct materials/meshes; solid platform hiding track join; iterative asset views plus VR before Derrick.
- Derrick via C4, 23:29: static geometry keeps only faces visible from the athlete standing circle, including turning/head height/lean plus margin; sampled no-hole coverage; moving/rotating assets exempt.
- Assembly plan `.plans/2026-12-01-theme-kit.md`, older placement language superseded where inconsistent. C4 owns its pointer update.
- Pipeline `README.md`, `GUIDE.md`, `reviewer-prompt.md`, existing `checklist.mjs` and its historical 25 rows.
- Chip skill draft `/tmp/dsh-theme-a76s6-draft1.md`, read locally; review is wording-only, not authority to publish the shared skill.

## Validation and delivery record

December 5, 23:40: seven-rule coverage, all three new reference links and `git diff --check` PASS. README, guide and reviewer instructions point to one canonical rules/checklist document. No executable code changed, so no runtime build or browser was started. Screenshots/build/VR are not applicable to this documentation change; they remain owner checks before theme review, not fabricated here. Publication/handoff exact commit is recorded in Bead `6f7lq` after the normal five-path push.

Both read-only QA children settled; their bounded upstream rechecks succeeded without working-tree writes. Parent also read the concrete Winter ornament and Aero grass constructors. Findings were rechecked against fetched main: Aqua `79e7ef623683e8d1a79159bf2028444112df3c2b`, Aero `6d13c3a1d87b648521c07c0035187b30b2211d91`, Winter `38ea10631a933ad74cfdc9d3ccc0ef348b4f2e22`, New Year `faa643b33fb39c7ddefa965867cdb20cbdbf4a8c`. These are source revisions, not deployed bytes.

Filed owner-assigned repairs, all linked as discovered from `6f7lq`:
- `ovrd1`: Aqua far sea remains sky-shader water outside the actual near mesh. Likely recurring floor-rule mismatch; repair on a real water surface. The concurrent opaque-marble and bottom-cap-removal work supersedes earlier platform findings, so those were NOT filed as current defects.
- `w7kbq`: Aero animated train and balloons are picture placards. Likely recurring near/animated rule mismatch; use real low-poly props. Existing `qa6qe` already owns Aero grass/shoreline/cliff corrections; appended source findings there rather than duplicating that work. Existing cliff is already nonplanar/open-backed, not a missing closed mountain shell. Flat animated waterfall was flagged for that owner, with actual stereo profile unverified.
- `9002d`: Winter projects near scenery onto the ground, uses quad ornament props, and inherits non-depth-writing floor material. Likely geometry/platform requirement mismatches; use actual surfaces/props and an occluding platform top with only needed visible edges. No observed track leak claimed; do not add an unseen underside.
- `5vtu2`: New Year projects terrace/harbour onto one plane instead of separate surfaces; retains a never-visible static platform underside. Ground/material mismatch is high impact; underside cost is low. Fix geometry and prune only after checking the allowed view envelope.

Recommendation: owner repairs the likely rule mismatches before presenting affected themes to Derrick, in 0.1.4 or later as coordinated. No current sky-sharpness, stereo defect or whole-theme visual verdict was inferred from absent evidence. Particle effects were not blanket-banned. Required iterative views, static no-hole coverage and actual integrated VR checks remain open with the theme owner. Initial duplicate `8bfly` closed as redirected; canonical dirty assembly untouched.

Chip's 106-line skill draft was read locally; wording GO with explicit Aero mountain example and the canonical branch-aware source pointer. Chip reported applying both additions. Shared skill publication remains its owning Coordinator's action. No other jobs or workers remain.

## December 6 projected-text addendum

Bead `ppyv8` is linked as discovered from `6f7lq`. Canonical rules, authoring guide and reviewer note now require theme/world text at least1.0° apparent height at intended reading viewpoints. This is the shared menu-kit TEXT_MIN25 design px on the1600×1000 / approximately40° vertical frame. Source font pixels or mesh-local size alone do not establish apparent size. Keep the existing contrast backing and4.5:1 normal /3:1 qualifying-large contrast. No new checker, runtime source, theme repair or acceptance pass is added.

The four-path documentation diff, canonical references, unchanged upstream base and `git diff --check` passed at01:15. Only the approved rule and its existing author/reviewer instructions changed; geometry, contrast thresholds and all other QA requirements remain. Publish this documentation commit, then close `ppyv8` implementation-only and record its exact pin in that Bead. Send C4 and chip DSH Coordinator the same pin. The previous chip skill Lead is archived; current discovery returned chip session-fcb19f60-c8c6-4dde-800d-95b1276e6fbf as the DSH Coordinator contact. No remote skill file has been edited or claimed published here.

Delivery: `7cc2b2752253f80188c368dd1f78f69f3da778eb`, clean upstream01:16. `ppyv8` closed implementation-only and Dolt-pushed01:17. C4's completion message was accepted. The chip fleet call timed out after15s in destination-work: destination accepted the request, so delivery may have occurred, but there is no confirmed delivery response. No blind retry was made. C4 received that correction. No jobs or live workers remain. Same active goal/session continues for original actual/manual gates.

Screenshots and executable build checks are not applicable to this documentation-only addition. Actual projected size and contrast remain theme-owner visual checks. Native acceptance remains in Lead92 session92; no passing rows are gained by documentation changes.
