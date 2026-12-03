# AeroBeat accessibility and modifiers

**Date:** 2026-12-03
**Status:** In progress — planning and source ownership
**Owner:** accessibility Lead session-06f3d9d1-7928-4bf7-9598-040351850733
**Coordinator:** session-43415b9f-d800-4133-977e-393b093a76a8 (pico)
**Current decision:** Deliver real Seated and One-handed for Free, plus speed, no-fail and mirror for Pro. Preserve existing authorization, calibration and score boundaries.
**Next acceptance check:** Focused runtime/content tests on an isolated stack, then real built webcam and IWER journeys in Flow and Boxing.
**Dependencies:** VR Lead confirms current runtime baseline; integration Lead owns Options and tier wiring; Spark Center assigns CPU browser window.

## Goal
Make the advertised accessibility choices change actual gameplay on webcam and VR, rather than enabling decorative toggles.

## Approach
Apply accessibility to a derived runtime chart, not saved source packages. Seated removes knee and squat demands and constrains targets to seated reach. One-handed selects left or right, remaps targets, resolves simultaneous demands deterministically and thins over-dense sequences. Both compose and work in Flow and Boxing. Do not manufacture tracking/calibration evidence for missing limbs. Check that existing both-wrist requirements do not prevent genuine chosen-hand play.

Mirror reflects chart positions, hand assignment and directions consistently. Speed changes authoritative audio playback and song-clock progression together, not only falling-note motion. No-fail must preserve safety pauses and honest hit/miss reporting; inspect existing failure semantics before deciding whether it already holds. Modified sessions retain distinct identities and existing unranked/local-only behavior. Pro controls use existing tier authority, never a new entitlement store.

Keep the existing world, input and renderer. No new developer UI, proof framework or speculative gates. UI changes remain with integration. Exact speed choices and existing menu design are reconciled with that owner before wiring.

## References
- REF-01: `.plans/2026-11-30-aerobeat-verification-standard.md`: real deployed journeys, screenshots and candidate golden comparisons (5%).
- REF-02: `.plans/2026-12-01-release-process.md`: isolated source delivery; Release Lead owns publishing and frozen release QA.
- REF-03: Coordinator birth assignment and native goal: both input paths, both modes, Free accessibility and Pro modifiers.
- REF-04: Existing source owner READMEs in web-content, web-gameplay and web-audio.

## Acceptance tracking
Live tracker owner: session-06f3d9d1-7928-4bf7-9598-040351850733.
Scope snapshot: eight required functional rows: seated-webcam, seated-vr, one-hand-webcam, one-hand-vr, speed, no-fail, mirror, tier-integration. Each accessibility row covers Flow and Boxing; one-hand rows cover both selectable hands and combination with Seated. Initial build `planning`; required level installed for public review journeys. Local-built results are reported separately, never counted as deployed acceptance. Real screenshots anchor affected visible states; compare candidate/accepted references at 5% and retain status honestly. Options fidelity remains governed by integration's existing declaration, not a new design.

## Tasks
1. **Plan and checkpoint** — Beads `aerobeat-web-assembly-2i8p`, `aerobeat-web-assembly-4go3`. Read source contracts and source ownership, claim work, checkpoint this plan before consequential edits. In progress.
2. **Accessibility chart and input rules** — 2i8p. Use isolated content/gameplay/assembly worktrees based on agreed source. Parent owns composition and one-hand input admission; delegate bounded pure chart transforms once baseline is confirmed. Add focused regressions for target reach, hand mapping, simultaneous/dense sequences, identity and unchanged default behavior. Pending.
3. **Pro modifiers** — 4go3. Delegate independent authoritative audio speed slice after source inspection; parent integrates mirror/no-fail and existing tier contract. Validate clock/pause/resume/seek and unchanged safety behavior. Pending.
4. **Real-build QA** — existing project runner, fake webcam/recorded input and IWER on an assigned Spark CPU window; execute actual Options-to-start-to-hit/score journeys and restart/run locking. Repeat published review journeys after integration/deployment. Screenshots and golden candidate diffs; do not substitute synthetic module tests for browser acceptance. Pending.
5. **Documentation and handoff** — document actual user semantics/limitations and consumer contract; hand off source commits and test invocation to menu integration, update plan and Beads, commit/push intentional files and verify upstream. Close delivery Beads only under release tracking policy when live. Physical comfort/human Quest acceptance remains explicitly separate. Pending.

## Goal and visibility
Native goal: goal-1ce95ceb-86a6-4e5a-9775-d99e21f37210, active. Maximum rounds: maximum safe integer. Milestones mirror tasks above. Completion requires source and real-build checks, public review proof, documentation, integration handoff and committed/pushed changes. Dependency waiting is not terminal blocking.

## Notes
- 2026-12-03: canonical assembly main is dirty and diverged (ahead 11, behind 260). Preserve it. Plan uses isolated sparse worktree `.accessibility-delivery` at origin/main ced28ea8. Initial full checkout timed out and rolled itself back; lightweight checkout succeeded. No foreign files changed.
- Relevant memory search healthy local-vector; no current accessibility decision found. Existing 2i8p reassigned from VR Lead under Coordinator assignment; source ownership confirmation requested before edits.

## Results
No product implementation or acceptance claim yet.
