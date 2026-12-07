# Actual body003 wrist measurement — local CPU, read-only

Use **Left cutX=+1.300137**, **Right cutX=−1.290137** for the later hands-only call. These were measured from the actual qualified high/low PLYs, not frozen rig1.42, raw-review pixels or an overlay. Native hands/rig/pose/export remain NOT RUN; parent checkpoint and separate hands GO are still required.

Input: `design/ghosts/evidence/round7-trellis-prep-001/trellis-body-003/{high-body.ply,low-body.ply,geometry.json}`. The actual59993v/119998tri high and2494v/5000tri low counts and all six bounds match the manifest exactly. Coordinates were neither rotated nor rescaled/renormalized. All8 actual high/low front/side/back/threequarter PNGs were inspected; source curled hands are still present in those inputs.

## Planes and measured intersection loops

Left plane origin(1.300137,0,0), normal(+1,0,0): retain x<=1.300137, remove distal x>cut. Right origin(−1.290137,0,0), normal(−1,0,0): retain x>=−1.290137, remove distal x<cut. The retained body is the interval between these planes.

Centers below are the mean of actual intersected edge vertices, matching the hand helper's wrist-center definition—not inferred internal anatomical joints. Every intersection is ONE connected simple degree2 cycle.

| LOD/side | Loop edges | Center XYZ | Y range | Z range |
|---|---:|---|---|---|
| high Left |78|(+1.300137,2.585543,0.112950)|2.516500..2.642500|0.054363..0.178500|
| high Right |74|(−1.290137,2.584196,0.107861)|2.530500..2.649500|0.045500..0.171500|
| low Left |17|(+1.300137,2.585153,0.108356)|2.516513..2.637496|0.052775..0.181297|
| low Right |16|(−1.290137,2.587573,0.114077)|2.529754..2.643854|0.042033..0.171581|

## Why these cuts remove the source hands

A read-only 0.01-unit plane profile through the actual wrist/hand region finds narrow necks around Left+1.30/Right−1.29 before the palm widens. High Left cross-sectional area is0.013304 at the selected cut, increasing to0.019448 at+1.350137. High Right is0.012907 at the cut, increasing to0.020048 at−1.350137. Low has the same narrow-neck/palm-flare pattern (selected0.013044/0.011822). Distal curled-digit branches already give multiple cycles around|X|1.44–1.45; cuts are proximal to that mass, not through a curled-digit branch.

Analytical half-space clipping of the ORIGINAL actual triangle topology at these planes leaves one retained body component, exactly two wrist boundaries, no overfull edges, Euler0 and genus0 for BOTH LODs. High boundary edges152=78+74; low33=17+16. Thus the source genus4 hand handles are fully removed rather than retained or covered by new hands. This calculation is only geometry MEASUREMENT, not a Blender cut/bridge or final-hand acceptance substitute. No clipped mesh is saved. Actual native geometry and art must still be inspected after GO.

Nearest original-vertex distance to each plane exceeds the native bisect tolerance1e-6: highLeft0.001863046/highRight0.002136893, lowLeft0.000029965/lowRight0.002912707. This avoids a vertex-on-plane ambiguity in the measured cycles.

## Reproduce / actual input check

`measure.py` reads the exact existing float32/int32 triangle PLY format with standard-library Python. It does not import Blender, change any input or produce a body/hand mesh. `measurement.json` is the actual selected-plane output, including full-precision centers, bounds and retained topology counts.

```sh
python3 -B design/ghosts/evidence/round7-blender-001/wrist-body003/measure.py \
 design/ghosts/evidence/round7-trellis-prep-001/trellis-body-003 \
 --left 1.300137 --right -1.290137
python3 -B scripts/ghosts-r7-trellis-hands-rig.py --check-inputs \
 --body-dir design/ghosts/evidence/round7-trellis-prep-001/trellis-body-003 \
 --left-cut-x 1.300137 --right-cut-x -1.290137 \
 --out design/ghosts/evidence/round7-blender-001/trellis-hands-neutral-001
```

Actual second command exit0: `sourceOnly=true,canonicalCoordinatesRequired=true,bpyLoaded=false`. This is a file/metadata input check; actual PLY intersections are the separate measurements above. No remote staging/native/Docker/GPU load, pose/rig/export or hand-art pass. Hands helper code was not edited by this measurement slice; parent's64-sample review change is retained. The complete pose adapter is parked until AFTER hands inspection and rig validation.
