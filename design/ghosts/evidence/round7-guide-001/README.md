# Measured concept-B front guide — not approved art

One CPU-drawn, opaque light-grey silhouette for later FLUX conditioning. This is **2D reference preparation**, not a body model or an approved reference. Parent must open it beside the original B images and judge the proportions. Nothing here waives the original acceptance targets or authorizes modelling.

## Source measurements

Both actual original 1024×1024 images were opened. Only their outer contours inform this guide. No R5 turnaround, failed R7 generated anatomy or R6 mesh was used. Exact original paths, verified SHA256 values, endpoint coordinates and per-head-width ratios are in `measured-proportions.json`.

Manual readings are approximate: allow about ±4 pixels per endpoint, or up to about ±8 pixels per section width. Exclude cyan bloom, equipment and interior muscle/contour lines. `measured-source-sections.png` places numbered sections on the actual sources (Flow left, Boxing right); numbers follow each source's JSON measurement order. It is measurement explanation, not another guide.

| Outer section | Flow pixels / head-width ratio | Boxing pixels / head-width ratio |
|---|---:|---:|
| Head width | 104 / 1.000 | 115 / 1.000, visible ear excluded |
| Head height | 152 | 166 |
| Rounded shoulder span | 293 / 2.817 | 314 / 2.730 |
| Lower chest/torso | 189 / 1.817 | 188 / 1.635 |
| Waist | 143 / 1.375 | 147 / 1.278 |
| Hip transition | 197 / 1.894 | 195 / 1.696 |
| Upper arm, left/right oblique | 60.54, 61.10 / .582, .587 | Occluded, not claimed |
| Forearm, left/right oblique | 59.48, 53.49 / .572, .514 | Glove/cuff occlusion, not claimed |
| Thigh, left/right oblique | 110.68, 102.88 / 1.064, .989 | Left 111.51 / .970 |
| Calf, left/right horizontal | 77, 82 / .740, .788 | 80, 80 / .696, .696 |

Shoulder span means outer deltoid envelope, **not joint spacing**. Hip sections cross the posed torso/thigh transition, not a neutral anatomical pelvis. Oblique arm/thigh sections approximate local cross-thickness; horizontal calf readings are projected widths, not true diameters. Boxing's rotation and folded arms make it secondary to the near-front Flow torso. These are sampled sections, not assertions of each region's maximum width.

## Authored interpretation

The 1536-square guide has a 128×184 oval head and 1200-pixel crown-to-sole height (about 6.52 head heights). The shoulder envelope is about364 pixels, lower chest about280, waist192 and hip transition about244. These correspond to head-width ratios about2.84, 2.19, 1.50 and1.91. Upper-arm/forearm sections are88/74 pixels (.688/.578 head widths), thigh about136 (1.063), calf100 (.781). Chest, waist and upper arms deliberately lean fuller than the measured projections; this is an explicit reconstruction choice, **not measured neutral-body truth**.

Both shoulders, elbows and wrists have center y458; right-side x values are904/1100/1280, mirrored on the left. Arms are fully straight and horizontal, not low or bent. Leg centerlines are parallel at x688/848. Feet face forward, with a modest gap. Smooth closed cubic contours form one connected fill, including featureless hands with small external thumb lobes, oval head, torso and feet. There are no internal lines, equipment, surface anatomy, shading or transparency.

Neutral limb lengths, shoulder-joint placement, standing height, hands, forward feet, hidden contours and bilateral symmetry are **inferred**. Neither posed source establishes true side/depth, an exact unforeshortened limb length or a neutral T-pose. No side view is fabricated here. Generic smooth mittens/rounded feet are an intentional limitation, not finger/toe anatomy acceptance. Exact pixel symmetry is a raster property, not proof of proportion fidelity.

## Reproduce and validate

From the owning repository:

```sh
python3 -c "import ast,pathlib; ast.parse(pathlib.Path('scripts/ghosts-r7-tpose-guide.py').read_text())"
python3 scripts/ghosts-r7-tpose-guide.py
```

Uses existing Pillow and the Python standard library only. No install, GPU, model inference, browser, SSH, Blender or publication. Renders at4× then downsamples; output background is pure white, fill RGB193/193/193, PNG is opaque RGB. Generator asserts original source hashes/dimensions, horizontal symmetric joint centers, exact raster symmetry, full-frame margins, solid torso and white leg gap. Actual image boundary and margin results are recorded in the JSON. Generator/syntax exit0; author personally opened the actual generated PNG and the annotated source sections. Parent personally opened the actual1536PNG and both-source annotation at08:46 and accepts it ONLY as input for the next bounded conditioning test, not as approved art or proof of exact anatomy. Shoulder/head ratio2.84 closely tracks Flow2.817, and thigh/calf ratios track the measured outer sections; torso/upper arms are deliberately fuller than the projections. Generic hands/feet, neutral lengths and all depth remain inferred. Actual T-pose/no internal anatomy/no clipping are visually present. The generator now uses the identical hash-verified COMMITTED originals under design/ghosts/concepts/round3/, not an untracked dist dependency. Derrick must still approve the later generated four-view reference set before any modelling.

Files are left unstaged for parent integration. Bead: aerobeat-web-assembly-yddvd.2. Earlier assets, parent documentation and original acceptance rows were not edited.
