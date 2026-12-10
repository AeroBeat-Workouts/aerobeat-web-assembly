# Meshy boxing glove cleanup 002 (work in progress)
Source: Derrick's Meshy `AeroBeat-Boxing-Glove.glb` (1.5M tris as unwelded triangle soup, 3×2048 maps). Reference: `AeroBeat-Boxing-Glove.png`.
Outputs: `boxing-glove-meshy-clean-{high,low}-{left,right}.glb`. Each is 2,490 tris with one baked 2048 colour atlas. Blender-only; not yet tested in PlayCanvas or on Quest.
Pipeline:
- Weld the vertices (Meshy ships the mesh unwelded; without this, decimation shatters it).
- Scale to 0.31 with a 20° twist so it encloses the ghost fist.
- Push the surface outward locally where fist or cuff points escape.
- Add clean decals: the cuff AEROBEAT label and the emblem.
- Decimate a watertight proxy to 2,490 tris, push it again, and bake colour from the high mesh.
Fit: every variant has 0/2,630 fist points and 0 cuff points outside the low mesh.
Open items: the cuff label is clipped and placed slightly too low; adversarial critics are still to run.
