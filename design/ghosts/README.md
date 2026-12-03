# Ghost candidate: luminous mannequin

Design proposal only. The static board is not a running ghost or a production shader.

## Recommendation
Use one featureless full-body mannequin with a soft cyan rim and a few broad horizontal light bands. No face, hair, clothing, gender markers or likeness. The hands hold ghost-styled copies of the current Flow sabers or Boxing gloves. Keep equipment readable but less prominent than live equipment and targets. No particles, duplicate motion echoes or screen-space glow pass in the first version.

Start with one personal-best ghost, available Free. Pro adds friend and leaderboard ghost sources, not a different body or visual advantage. Recommend one displayed ghost for the first implementation; the inherited assignment also places future multi-ghost playback in Pro, but its count must follow measured Quest 2 cost and design approval. A leaderboard ghost is a playback source; this proposal does not approve or build a new leaderboard.

Place the ghost beside the playfield, facing incoming notes in the same direction as the athlete. Apply one rigid presentation offset to its entire recorded movement, including equipment, so a friend never stands in the athlete's lane. Do not mirror left and right. Keep it in the existing world and XR session. Offer an off choice in the future approved selection flow. The board's placement is schematic, not a measured VR clearance claim.

## Existing recording code found first
Inventory checked against assembly origin/main `ced28ea8` on 2026-12-03. No personal recordings were opened.

| Existing owner file | What is already available | Reuse / limitation |
|---|---|---|
| `src/play-movement-recording.js:48-90` | Webcam numeric inputs, raw named landmarks and confidence, calibration models/configurations, both wrist equipment anchors, scale and quaternion. Ticks carry audio position and session state. Format `aerobeat/play_movement_recording`, version 2. | Use existing disk-backed rows/readers. Webcam face/nose landmarks are not a measured six-degree-of-freedom headset pose. Derive a neutral head anchor; do not claim authentic head rotation or depth. |
| `src/play-movement-replay.js`, `src/recorded-test-source.js:125-152` | Existing local file readers and bounded row caches; observations and equipment frames reconstructed for Test, with selected chart identity checks. | Reuse decoding and recorded calibration binding; a ghost is a render-only consumer, NOT a second scored Test run. |
| `src/xr-capture.js:32-40,245-255` | Head, left/right controller grips, left/right tracked hand position and quaternion; actual controller/hand source per side; song clock and calibration/body references. Missing pose values are NaN. Format `aerobeat-xr-capture`, version 1 (`.abxc.gz`). | Direct tracked anchors exist. Body references are calibration, not a recorded full skeleton. |
| `src/xr-capture-replay.js:26-65` | `parseXrCapture` and **`xrCaptureFramePoses`**, explicitly documented for rendering/ghosts. | Reuse this accessor instead of adding an XR decoder. Current parser loads tables into memory: shared ghost download/memory budgeting still needs actual measurement. |
| `scripts/replay-vr-capture-render.mjs:17-23,53-75` | Existing viewer drives IWER head/controllers/hands from captured poses, then follows song time. | Useful future diagnostic reference. It re-judges live and is not a product ghost renderer or exact visual-time proof. |
| `src/index.js` | Webcam capture starts at ready countdown; XR capture and webcam export enqueue to existing account capture sink. | Existing capture uploads are not permission to share motion with friends or publish it on leaderboards. |

Both sources already contain what is needed for hands and a head anchor. No new recording format is recommended. Preserve each source's coordinate conversion/calibration before applying the ghost's presentation offset; webcam judge-world positions and XR local-floor metres are not interchangeable.

## Body and shader proposal
Candidate A (recommended): cyan luminous rim + broad bands. Gives the mannequin a clear identity with one simple material and no post-processing.

Candidate B: frosted-glass fill. Softer and more solid, but transparency may hide targets or add sorting/overdraw cost; less suitable as the default.

Candidate C: sparse dotted/dithered outline. Clears more background, but can shimmer in a headset and lose body readability at distance. Keep as a comparison, not extra customization scope.

All three use the same neutral mannequin. Static drawings cannot establish real shader cost or comfort.

Head and hands follow recorded anchors. Fit a neutral torso below the head; estimate shoulders and elbows using recorded calibration/arm proportions. Legs are a restrained cosmetic stance, not a reconstructed gait. Do not invent footsteps or knee technique from three tracked points. Available webcam body landmarks could improve a later body pass but are not required for the first head-and-hands design.

Use a single simple low-poly body and one material. A view-angle rim plus low-opacity fill and static broad bands should establish identity without external textures or post-processing. A subtle slow band drift is optional, never a flashing effect. Prefer opaque/dithered treatment if transparent sorting/overdraw compromises Quest 2; exact material values await actual renderer tests. The SVG only illustrates the intended appearance.

Use the recorded song clock, not display-frame count. Pause the ghost with the current song and reset on restart/seek. Interpolate only between nearby valid samples; missing/stale tracking should fade the affected pose instead of extrapolating a confident invented performance. Ghosts never submit collision evidence, claim audio/camera resources, score notes or change the athlete's result. Only matched song/chart/mode/modifier recordings should be selectable in the first implementation.

## Theme rule
No conflict with the stated THEMES rule: this neutral mannequin is an explicit gameplay actor. It must live in gameplay/avatar rendering, not panorama art, theme packages or ambient crowds. Themes remain free of humans and animals. The board is gameplay concept art, not theme content.

## Approval and next implementation slice
Approve the body, restrained rim/bands treatment and side placement before runtime changes. Then implement **one local personal-best ghost** using an existing reader and a render-only actor. Persistence of the best run, ghost selection, cross-input normalization and suitable whole-playlist/run identity still require integration decisions; current temporary capture storage is not durable personal-best storage. Friend/leaderboard retrieval, sharing consent and Pro gating belong to their existing backend/account owners in a later approved slice. Do not repurpose diagnostic upload consent as public-motion sharing consent.

Future product acceptance: real built webcam and IWER Play, matching recording selected, correct left/right equipment and clock through pause/restart/seek, missing-pose fade, no scoring divergence, unobstructed targets, real Quest 2-emulated performance and candidate-vs-approved golden diffs. None is claimed by this static proposal.

## Candidate artifacts
- `index.html`: responsive offline presentation, no runtime dependencies.
- `ghost-board.svg`: original Flow, Boxing and placement board.

Art/docs: repository CC BY-NC 4.0 policy. Candidate artwork is unapproved. No Spark GPU or generation service was needed.
