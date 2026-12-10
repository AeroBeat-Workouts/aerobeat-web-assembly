# Ghost male base — single-agent experiment 002 (critic loop)

**Status (Dec 9, 21:30): PAUSED for the night, IN PROGRESS. Not yet a concept-B match.** 32 fresh adversarial critics have reviewed it, and every one returned SIGNIFICANT ISSUES REMAIN. The stop rule is two consecutive critics rating every item MINOR, and it has not been met. Work resumes tomorrow (C4).

**Current best (b110):**
- `final/ghost-male-base.glb`: game mesh, 9,140 triangles, a 31-joint skin with the same names, order and hierarchy as the R6 `rigged-005` contract, and a baked normal map. 0 non-manifold edges after the glTF UV-seam vertex split is welded. Max 4 influences per vertex.
- `final/ghost-male-base.blend`: editable cage with live Mirror/Subdivision, the HIGH mesh (~142k triangles), the game mesh, the rig and the normal map.
- `final/ghost-male-base_normal.png`: the 1024² tangent-space normal map baked from the HIGH mesh.
- `comparison-board.png`: reference against model, front/side/3/4/back, the game mesh, and a 31-joint bend test.
- `closeup-board.png`: reference render crops beside the model at identical framing with matched dark-satin lighting.
- `parts.json`: parts manifest of target proportions in heads, measured actuals, joint loops, method and reference view.
- `critics/critic-NN-bXX.md`: all 32 critic reports. `iter/bXX/critic/` holds the exact panels each critic saw.

## Method

All modelling was done by one agent in a live Blender 4.0.2 session on spark-b (CPUs 0–7, 32 GiB). Critics were review-only subagents, each fresh and independent.

The model has three layers:
- **Cage:** parametric quad rings with joint loops, plus extruded fingers, thumb, ears and five toe pads. Mirror and Subdivision modifiers; no remesh and no image-to-3D.
- **Muscle forms:** an analytic displacement field of ellipsoid bumps and grooves, applied to the HIGH mesh (subdivision 3) and the game mesh (subdivision 1).
- **Bake:** HIGH to game normal map.

Rig: 31 joints matching the R6 contract names and parents, automatic weights, limited to 4 influences and normalised.

From critic 17 on, the primary evidence was the original concept-B render, cropped beside the model at matched framing and lighting.

## Trajectory

- Critics 1–10: the major issues went from about 6 to 1. The model gained fingers, thumb, toes, ears, V-taper and muscle forms, and the head and neck were reworked.
- Critics 11–16: the critics oscillated on the neck (too thick, then too thin) and the shoulders (too low, then shrugged).
- Critics 17–24: under render-primary review, 3–5 MAJOR issues remain in every round: pec plate shape, the deltoid cap against the shoulder width, thigh mass placement, and the head/chin/neck junction.

- Critics 25–32 used the scripted sculpt layer (`scripts/sculpt.py`: inflate, flatten, crease and shelf brushes on the HIGH mesh), turnaround-derived depth and a pole-free crown. All still returned 3–5 MAJOR issues: pec plate shape, head/chin/neck, deltoid and trap, thigh/knee forms.
- Fixed bugs: `iter4.sh` uploaded `lods.py` after running instead of before, so smoothing never applied; a crease along the crown pole; and a misleading `deltoid_span` slice. The shoulder silhouette now measures 0.601 m against the reference's 0.601 m.

## Resume tomorrow
See `RESUME.md`. Latest parameters: `scripts/params_b110.py`. The pipeline is `iter4.sh` → `refm.sh`/`pack.sh` → critic → `final.sh`. The spark-b Blender session is stopped. Restart it with `scripts/start-blender.sh`, then run `setup.py` and `cam_tq.py`.

## What worked / what didn't

**Worked:**
- The persistent live session gave a build-and-render loop of about 3 s.
- Measured silhouette rows against the reference: front widths now match within about 1 cm almost everywhere.
- The render-matched crop panels made the critics consistent.
- The normal-map bake keeps the game mesh under 10k triangles.
- The rig reuses the existing contract.

**Didn't:**
- Ellipsoid displacement sums give soft, blurry muscle forms. Crisp plate-like pecs, a deltoid cap and a defined knee need sculpt-level control. Each fix tends to move a defect elsewhere: a pec "trench" becomes a "breast", then a "flat plate".
- A front-only reference leaves depth and the back to taste, which drives critic disagreement.
- Honest assessment: this parametric approach is near its ceiling. A real sculpt pass on the HIGH mesh, or an authored side/back turnaround (the Ghosts Lead is producing one), is likely needed to reach "no MAJORs".
