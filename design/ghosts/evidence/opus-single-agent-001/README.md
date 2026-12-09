# Ghost male base — single-agent experiment 001 (Opus, live Blender)

**Question:** can one agent with live visual feedback build the neutral male ghost base body, after earlier
multi-agent rounds stalled at "NOT YET"? No subagents or delegation were used. Derrick approved the experiment
on Dec 9 at 12:21.

**Result:** a clean, connected, stylized male base mesh that matches the approved concept-B T-pose front
silhouette at **0.871 IoU** (intersection over union). Height is 1.80 m. The game GLB has **6,608 triangles**
(budget 10k); it is watertight with zero non-manifold edges after re-import. Proportions and silhouette are right.
Muscle definition is softer than the reference, and the hands are mitts with a thumb. No rig, as agreed.

- Editable: `final/ghost-male-base.blend`. It holds a 431-vertex half cage with live Mirror and Subdivision
  modifiers (level 2 for viewing). The game mesh is subdivision level 1.
- Game: `final/ghost-male-base.glb` (Y-up, metres, one material, no rig).
- Board: `comparison-board.png` and `index.html`. The board shows the reference, front overlay,
  front/side/3/4/back views, the game mesh and the cage wireframe.
- Progress strip: `progress-strip.png`. Per-iteration boards are in `iter/vNN/board.jpg`.
- Proportions written down before modelling: `ref/proportions.md`.

## Time and iterations

- 12:22 assignment received → 12:31 proportions written → 12:40 first render → 13:46 final export. About
  **1 h 25 min** of wall time, of which about 70 min was modelling.
- **37 model iterations** (v01–v37). Each one was a parameter edit, a cage rebuild and renders of 4 views plus
  a mask, in about 3 s of Blender time. Each iteration also got an overlay and a measured per-row width table
  against the reference. I added close-ups of the hands, feet, chest and limbs whenever they were the largest error.
- Front IoU: 0.61 → 0.84 (v02, measured re-fit) → 0.87 (v04) → 0.871 final. After v10 almost all work was
  side and 3/4 volume, which IoU does not measure.

## Method

- Reference: the trial-012 concept-B T-pose front. It is the only consistent full-body male T-pose sheet. It is
  front-only, so all depth (side view) is inferred from concept B Flow/Boxing and from anatomy.
- A persistent Blender 4.0.2 session ran on spark-b inside the existing `aerobeat-pilot-blender` image, under a
  user systemd unit (CPUs 0–7, 32 GiB, no swap). Commands went through a file queue (`scripts/run.sh`).
  That is equivalent to Blender MCP without installing anything.
- Box modelling from parametric rings (`scripts/cage2.py`, `params_final.py`). Each ring is a deliberate edge
  loop. There are joint loops at the neck, shoulder socket, deltoid, elbow, wrist, palm, knuckles, hip, knee,
  ankle and foot. The thumb is an extruded face. Mirror plus Subdivision modifiers; no voxel remesh, no
  image-to-3D.
- Loop: render front/side/3/4/back plus a front mask → compose a board with the overlay → read the board
  myself → fix the largest visible error.

## What worked

- **Persistent live session plus a 3-second loop.** Nothing reloaded between iterations, so I could take
  37 small steps instead of a few large ones.
- **Measured fitting before eyeballing.** Per-row reference-versus-model widths in pixels (`rows.txt`) fixed
  leg splay, deltoid span and hand height within a few iterations.
- **Parametric rings = topology for free.** Every edit keeps clean quads and joint loops. Non-manifold
  checks stayed at 0 after one thumb fix.
- **Looking at the right view.** Several "defects" were lighting, not geometry: the chest band was a cast
  shadow, which I confirmed with a no-shadow render before changing the mesh.

## What didn't / remaining gaps

- First hour losses: the spark-b user manager stopped when SSH disconnected (no linger). Workbench needs EGL,
  which the image lacks, so I switched to CPU Cycles. `/tmp` is not persistent between tool calls here.
  Together these cost about 12 min.
- Muscle read is softer than concept B: pecs, deltoid separation, abs and knees are gentle volumes rather than
  sculpted forms. In the game, the cyan contour texture or a normal map would carry most of this.
- Hands are mitts with a thumb, not fingers. Feet are simple wedges without toes. The reference's
  front-rotated forearms and splayed fingers were not copied.
- The side, back and depth are inferred; there is no measured side reference. The front overlay residuals are
  mostly the reference's own lighting and the inward-turned feet.
- Not done (out of scope): rig, weights, in-engine check, Quest frame-rate check.
