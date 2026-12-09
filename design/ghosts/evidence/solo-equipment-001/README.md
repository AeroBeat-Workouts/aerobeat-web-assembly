# Solo equipment 001: Flow saber and Boxing glove

**What this is:** a single-agent experiment that Derrick approved through C4 on December 9, 2026. One agent (Pico, session `586efecf`) modelled both props by hand in a live Blender session. It used no subagents, TRELLIS, voxel remesh or Boolean/Decimate operations. Open the board at `index.html`. Derrick judges the art; nothing here claims art acceptance, in-app fit or Quest proof.

**Time:** 12:46–13:40 ET, about 55 minutes, including tool setup. That is roughly 18 minutes for the saber, 25 for the glove and 10 for the board.
**Iterations:** saber 10 visible render/compare loops; glove 14 loops. Each loop was: change one thing, render the views, compare against the reference crops, then fix the largest visible error.

## Outputs

| Asset | GLB | Triangles | Materials | Draws | Texture maps | Editable source |
|---|---|---|---|---|---|---|
| Flow saber | `saber/flow-saber-solo-001.glb` (57 KB) | 1,500 / 1,500 budget | 4 (white, dark, glow, glass) | 4 | 0 | `saber/flow-saber-solo-001.blend`, `tools/saber.py` |
| Boxing glove | `glove/boxing-glove-solo-001.glb` (64 KB) | 2,332 / 2,500 budget | 4 (white, dark, glow, glass) | 4 | 0 | `glove/boxing-glove-solo-001.blend`, `tools/glove.py` |

Counts were read back from the exported GLB JSON. Every board image is a render of the **reopened exported GLB**, not of the authoring mesh.

**Frames.** Both props keep the existing factory contracts. The saber's long axis is GLB −Z, the grip origin is unchanged and factory scale is 2. The glove's origin is the Hand: +Y distal, +X thumb, +Z dorsal. It uses the LEFT convention, and the factory mirrors it once for the right hand.

## Method

- **Live Blender.** A persistent `bpy` job server (`tools/bpyserver.py`) ran in one Blender 4.0.2 process on spark-c, under the C4 claim f54952b6. It ran as a user unit limited to CPUs 0–7, 8 GiB and no swap. The pinned Blender build was copied from spark-b. Small Python snippets were sent to it with `tools/bx`, so scene state persisted between edits and each render/compare loop took about 2–5 seconds. Blender MCP was not used; the persistent server was the documented fallback.
- **Saber grip sized to the real closed hand.** `tools/dump-flow-hands.mjs` exports the actual posed Flow grip hands to OBJ in the saber's asset frame: both body detail levels (HIGH/LOW), both hands, grip morph 1, Flow palette, and the existing per-hand seats. It uses the same method as `round7.../runtime-fit-001/control/flow-opening.mjs`. Blender then casts rays from the shaft axis in 16 directions at 30 stations along the shaft, against all four hands at once, to get the free radius in each direction. Each grip ring vertex is set to that radius minus 0.6–0.8 mm, then smoothed and capped by a rounded oval. The grip therefore follows the actual finger cage instead of an ellipse. Measured result for all four hands: **0 grip vertices inside the hand**. Minimum clearance is 0.45–0.86 mm; median gap to the hand surface is 4.0–4.8 mm. Head, collar, blade, core, buttons and strap are lathed or extruded profiles.
- **Glove.** One lofted 12-sided superellipse ring cage with one subdivision level, plus a separate rounded thumb cage and a separate solidified cuff band. Two checks run on every iteration. Of the 2,630 bind and posed fist points, 2 are outside the shell and lie within about 1 mm of the dorsal wall. Of the 947 forearm points, 19 fall outside the cuff opening; they are lowest-ring points under 0.5 mm from the inner wall.

## What worked

- The live loop beat batch scripts: every change came back as a render within seconds, and I could look at it before the next edit.
- **Ray-measured, per-direction grip sections fixed the air gap.** Seen down the shaft, the grip now fills the cage of all four hands, and no grip vertex is inside the hand. The earlier failures came from oval sections plus a single coarse "opening" number.
- The glove's subdivision cage gives smooth, continuous surfaces without effort. There is no stepped palm, no pointed thumb shelf and no hard cuff ledge.
- Merging each prop into one mesh with four material slots cut the saber from 11 draws to 4.

## What didn't / known gaps (candid)

- **Saber head:** the reference has a wider, swept, layered "crown" with a glowing ring and a front control disc. Mine is a simpler white bulb, dark collar and cyan ring. The silhouette is close; the detail is simplified on purpose.
- **Saber blade:** a solid translucent blue sheath with a brighter core. The reference's electric internal arcs are left out; at this budget that is a shader or texture job, not geometry.
- **Saber strap:** a flat ribbon loop on one side. It reads thin in the front view.
- **Glove panels:** the reference's cyan glass is shaped organic panels with hex detail around the dorsal disc. I used simple cyan stripes on the cage faces and a glowing ring with a glass disc. It is Frutiger-Aero-simple, not a literal match.
- **Glove side curl:** the reference fist curls forward more strongly; the curl here is moderate, to keep every fist point enclosed. The thumb is a separate rounded lobe on the palm side, not fused with a crease.
- **Not tested in the app:** no PlayCanvas, real-renderer or Quest capture, and no check of these GLBs in the private renderer. The glove has not been checked against the four matched-cuff variants (HIGH/LOW × left/right); it is a single shared cuff.
- **Hand-fit board views** use the exported hand OBJs inside Blender, not the game renderer.

## Reproduce

Run `tools/start.sh` on spark-c, then `tools/bx <snippet.py>` from Pico. `tools/lib.py` holds the render and import helpers; `tools/saber.py` and `tools/glove.py` build the models; `tools/joinexp.py` exports them; `tools/fin.py` renders the board from the exported GLBs. Hand data comes from `tools/dump-flow-hands.mjs` (run it from the repo root) and from `round7.../boxing/fist-posed-hand-design-envelope.json`.
