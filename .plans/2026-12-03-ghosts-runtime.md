# Approved A ghost runtime

Status: implementation approved through Coordinator 2026-12-03 16:32 ET. Design A is approved: cyan rim + sparse bands, featureless mannequin holding equipment. Design record: 2026-12-03-ghosts-design.md. Owner session-ac7c7ec8-461f-4036-a216-16f142311665; Coordinator43415. Assembly Bead aerobeat-web-assembly-7s3p.

## Next executable slice
Deliver one local personal-best ghost for matched song/chart/mode, Free. Pro is required for friend/leaderboard sources; do not invent a new sharing service or leaderboard. Reuse recorded numeric movement, source calibration and song time. The ghost is render-only, lateral to the lane, never a scoring actor or theme asset. Both webcam and VR must work. No scene swap.

## Milestones
1. Implement pooled mannequin renderer with restrained single-material rim/bands, equipment and explicit clearing (worker lane).
2. Implement bounded local best-run persistence/selection using existing capture data (worker lane).
3. Integrate existing source readers, song-clock playback and renderer pose adaptation in assembly (Lead). Pause/restart/seek, stale/missing pose and source/mode identity checked. UI addition limited to Ghost Off/Personal best and clear unavailable state in existing controls; no new dashboard.
4. Run focused source tests, genuine built webcam and IWER flows, compare candidate captures with approved A intent, and measure Quest2-emulated budget. Document current APIs/storage and hand off integration-ready commits.

## UI Fidelity
ui_fidelity:
  design_truth:
    repo: aerobeat-web-assembly
    files: [design/ghosts/index.html, design/ghosts/ghost-board.svg]
    approved: 2026-12-03
    revision: 2
    commit: a0994ad9
  viewports:
    desktop: { width: 1440, height: 1200 }
  states:
    - state: ghost-playing-flow
      tier: freeform
      mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }
      drive: matched local recording in real Play
    - state: ghost-playing-boxing
      tier: freeform
      mockup: { file: design/ghosts/ghost-board.svg, anchor: '#mannequin' }
      drive: matched local recording in real Play
  real_app:
    build: isolated assembly production build with owning renderer source
  human_gate: before release promotion

The approved artifact is concept art, not an exact camera/projection/UI layout. Freeform fidelity preserves the required full-body neutral silhouette, rim/bands, mode equipment and lateral placement; source/browser captures and explicit residual deltas are still required. No graphic design option B/C is approved for implementation.

## Dependencies and scope
Backend friend/leaderboard record retrieval belongs to its current account/API owners. Enforce Pro before accepting those source kinds; first runtime can prove local PB end-to-end while documenting remote-source availability gaps, not fake backend support. Preserve existing capture consent; do not publish anyone's diagnostic motion. Best-run storage must not rely on temporary recorder files, which are deleted on replacement. Keep the retained best set bounded and handle storage failures without blocking Play. No video or audio storage.

## Proof
Use existing movement/XR reader tests plus focused new tests for best selection, identity, pause/seek and no judgement participation. Actual browser Play and IWER are required. No source test substitutes for genuine built evidence. Quest2 cost must be measured, not inferred from polygon counts. Local builds may be exercised under the project browser lock; public publication remains Coordinator/release-owned.

## Documentation
Update assembly/renderer API and retention notes; record source-only, local-built and public evidence separately. Explicit owned staging only. Current isolated source checkpoint is pushed778e1109; canonical dirty main remains untouched.
