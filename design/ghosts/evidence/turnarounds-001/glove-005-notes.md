# Glove reference finish 005

Owner: bounded child Bead `aerobeat-web-assembly-yddvd.13.31.10.5` of the approved equipment-turnaround plan. Reference art only; approval pending.

## Method and result

Run from the repository root: `python3 scripts/draw-glove-turnaround-005.py`.
Output: `glove-turnaround.png`, 1536 × 1536, FRONT / SIDE / BACK above TOP / three-quarter / notes.

The script reads the immutable standard glove GLB and the actual `layout-003/attempt-003/out/cameras.json`. It projects its existing triangles into 2D pixel buffers, with the recorded whole-object transform and camera bases. It never creates, edits or exports mesh geometry. The native PNG exterior masks preserve the silhouette; all five 512 × 704 panels are placed 1:1, without rescaling, at 1500 pixels/world unit (WU). No diffusion, remote compute, downloads, GPU or Blender execution.

One shared world-position paint rule assigns the pearl shell, aqua cuff stripe, single dorsal medallion, and charcoal palm/thumb recess. Occlusion comes from the existing source surface, not per-view guessing. BACK has zero medallion pixels; FRONT and three-quarter show the same lens. TOP is the actual closed-knuckle end-on projection, not a palm opening. The single lens can appear as a narrow edge sliver in SIDE/TOP.

The sheet states 0.280 width × 0.320 height × 0.190 depth WU, the frozen hand envelope 0.219337 × 0.233544 × 0.143041 WU, and a 150-pixel ruler for 0.1 WU. WU are not metres. This is an envelope proposal, not a posed-fit proof.

## Checks and limits

Actual native return records were read before painting: exit 0, physicalReturn true, no remaining PIDs/TIDs/cgroups/container or GPU work; local driver collected.

Ran the script successfully and inspected the actual sheet. Corrected the first paint's native-noise mask holes and oversized rectangular thumb mark. Final pass uses an exterior flood-fill mask and narrow curved thumb recess. The original GLB SHA-256 is asserted before and after painting: `1012d4677617ec41180e22771b3f8427e995e16d7a6f80b9e52b30cd0b8bcd20`.

Residuals: the existing low-poly outline, planar cuff, faceted thumb and stepped thumb/palm paint boundaries remain visible; improving geometry is explicitly outside this assignment. The finish is a deliberately simple 2D concept illustration, not a new photoreal material or a modeled/installed/fit acceptance result. Fine silhouette antialias is inherited from the native guide; interiors are deterministically repainted. No source asset or other owner's file was changed. No commit/branch switch was performed.

Next: parent runs fresh literal critics on the two final sheets, then routes the reference packet through C4 for Derrick's approval. Modeling remains held.
