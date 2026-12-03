# Ghosts: recording reuse and mannequin proposal

Status: design-only delivery complete. Derrick approved A (cyan rim/bands and held equipment) through Coordinator on 2026-12-03 at16:32 ET. Runtime continues in `.plans/2026-12-03-ghosts-runtime.md` (Bead7s3p); static QA is not runtime acceptance.
Owner: Ghosts Task Lead, session-ac7c7ec8-461f-4036-a216-16f142311665, reporting to Coordinator session-43415b9f-d800-4133-977e-393b093a76a8.
Bead: aerobeat-web-assembly-i8bl.

## Current decision
Recommend one featureless humanoid with a soft luminous rim and sparse horizontal light bands. Hands hold the actual mode equipment. Personal-best ghost is Free; friend/leaderboard ghosts are Pro. These are gameplay actors, never theme scenery.

Decision: A approved; B and C are not implementation directions. Next product check is real webcam/IWER Play with a render-only ghost and unchanged scoring. Freeform concept fidelity is registered in the runtime plan; screenshots of the static board do not prove runtime behavior.

Acceptance tracker owner: session-ac7c7ec8-461f-4036-a216-16f142311665; source-only deliverable rows recording-inventory and candidate-artifact. No screenshot-backed product acceptance is claimed.

## Goal and scope
Find recording code first, propose the simplest reusable playback body, and deliver mockups for design approval. Do not implement ghost playback, entitlements, sharing, a leaderboard or another recording system. Existing no-humans/no-animals THEMES rule remains intact.

## Tasks
1. Inventory webcam and XR capture and replay contracts (complete). XR already exposes xrCaptureFramePoses for ghosts; webcam has numeric landmarks and exact equipment poses, not an XR-quality head quaternion.
2. Produce an original offline design board showing Flow, Boxing and unobstructed play placement (complete). Ordinary design worker e1583a2a-d7de-47db-a08f-22c303f4ee31 launch verified via list_agents; delivered only index.html and ghost-board.svg. Final report collected; worker idle. Includes recommended A and B/C swatches, plus truthful webcam versus XR head captions.
3. Document constraints, validate candidate files, commit/push the additive design, and send a short Coordinator summary (complete for static design handoff; runtime approval remains pending).

## References
- README.md and .plans/2026-11-30-aerobeat-verification-standard.md.
- src/play-movement-recording.js; src/play-movement-replay.js; src/recorded-test-source.js.
- src/xr-capture.js; src/xr-capture-replay.js; scripts/replay-vr-capture-render.mjs.
- Coordinator assignment: design + mockups first, head/hands already recorded, equipment held by featureless mannequin.

## Isolation
The canonical checkout has extensive unrelated dirty work and divergent local main. This additive slice uses a sparse detached worktree from origin/main ced28ea8; the canonical branch is unchanged. A full checkout timed out and Git removed its incomplete worktree. No foreign edits were staged or restored.

## Results
- Recording inventory: 7/7 Python source assertions pass. No new recorder or decoder proposed; existing XR ghost accessor found.
- Candidate artifact validation: parent and worker Python stdlib XML/HTML checks pass (dimensions, references, unique IDs, offline assets, option labels, accessible captions, no scripts). git diff --check passes.
- Initial source-only acceptance rows pass. Publisher independently published 9d88dc6f at the public review/ghosts location. Parent verified all three exact public file bytes and exercised actual desktop/mobile page → full-size SVG → back journey under the shared .browser.lock: PASS with no resource/page errors. Candidate screenshots captured.
- Real screenshot review found missing horizontal bands: group-reference clipping did not render them in Chromium. Isolated direct-path clipping restored all five expected rows; corrected local SVG matched the experiment exactly (zero differing pixels). SVG correction and regression assertion pushed a0994ad9. Corrected public SVG matches source bytes; public rerun PASS all four actual browser checks, including direct-path clip assertion, desktop/mobile and link/back. Parent inspected actual screenshot: horizontal bands visible. Candidate evidence in evidence/public-r2. Static design-delivery acceptance rows 3/3 pass (two source-only, one served-public journey); no approval inferred. Details in design/ghosts/evidence/README.md; runner scripts/e2e-ghost-design.mjs.
- No approved golden, real shader performance or gameplay acceptance claimed. All captures remain design candidates.
- Three original shader illustrations: A rim/bands recommended; B frosted fill; C dotted outline. Same featureless equipment-holding mannequin, no purchased/generated external assets or Spark work.
- Documentation checkpoint pushed as 5b21ceea. Final board/caption handoff is the subsequent commit with this plan update. Canonical dirty checkout remains untouched.
- No new defect found and no unrelated follow-up Bead required. Existing capture consent and temporary storage are not ghost-sharing consent or durable personal-best retention.

## Resume
Await design decision through Coordinator session-43415b9f-d800-4133-977e-393b093a76a8. Then register the approved candidate as design truth and plan the smallest local personal-best render-only slice with existing readers. Runtime work must not start from this static candidate alone. Hourly timer stays armed; no active jobs or workers remain.
