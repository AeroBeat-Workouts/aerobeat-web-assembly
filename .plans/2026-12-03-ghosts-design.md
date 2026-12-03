# Ghosts: recording reuse and mannequin proposal

Status: design-only assignment in progress; no runtime implementation authorized.
Owner: Ghosts Task Lead, session-63da31255251, reporting to Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Bead: aerobeat-web-assembly-i8bl.

## Current decision
Recommend one featureless humanoid with a soft luminous rim and sparse horizontal light bands. Hands hold the actual mode equipment. Personal-best ghost is Free; friend/leaderboard ghosts are Pro. These are gameplay actors, never theme scenery.

Next check: inspect candidate mockups and inventory both existing capture formats before proposing implementation. No approved golden exists. ui_fidelity: not yet registered; all artwork is candidate design, not product proof.

## Goal and scope
Find recording code first, propose the simplest reusable playback body, and deliver mockups for design approval. Do not implement ghost playback, entitlements, sharing, a leaderboard or another recording system. Existing no-humans/no-animals THEMES rule remains intact.

## Tasks
1. Inventory webcam and XR capture and replay contracts (complete). XR already exposes xrCaptureFramePoses for ghosts; webcam has numeric landmarks and exact equipment poses, not an XR-quality head quaternion.
2. Produce an original offline design board showing Flow, Boxing and unobstructed play placement (in progress). Ordinary design worker e1583a2a-d7de-47db-a08f-22c303f4ee31 verified running via list_agents; owns only index.html and ghost-board.svg.
3. Document constraints, validate candidate files, commit/push the additive design, and send a short Coordinator summary (pending).

## References
- README.md and .plans/2026-11-30-aerobeat-verification-standard.md.
- src/play-movement-recording.js; src/play-movement-replay.js; src/recorded-test-source.js.
- src/xr-capture.js; src/xr-capture-replay.js; scripts/replay-vr-capture-render.mjs.
- Coordinator assignment: design + mockups first, head/hands already recorded, equipment held by featureless mannequin.

## Isolation
The canonical checkout has extensive unrelated dirty work and divergent local main. This additive slice uses a sparse detached worktree from origin/main ced28ea8; the canonical branch is unchanged. A full checkout timed out and Git removed its incomplete worktree. No foreign edits were staged or restored.

## Results
Pending.
