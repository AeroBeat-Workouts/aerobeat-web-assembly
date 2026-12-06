# Corrected B-proportion guides

C4's12:46 correction: remove the deliberate chest/arm exaggeration in003. These four NEW2D guides target the observed B width ratios. They preserve every old guide/default/image. They are conditioning inputs for parent inspection, not human-approved references or a measured3D turnaround. No inference/model/publication occurs here.

## Source observations → targets → actual guide

Author personally reopened actual original B Flow and Boxing beside the corrected front. Measurements remain the original manual contour endpoints in `../round7-guide-001/measured-proportions.json` / annotated source image. Original sources: `design/ghosts/concepts/round3/b-contour-flow.png` SHA671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00; `b-contour-boxing.png` SHAf0433c441e1a949532ee5b02e2f1be70ed57f78566a3a4ef2ec3c5970dcf9c51. Glow, interior anatomy lines and equipment are not outer-body measurements. Manual endpoints are approximately±4px each; width uncertainty can reach±8px.

Each normalized ratio divides by that image's own head width: Flow104, Boxing115, old unisex128, oversized003126, corrected004126. Guide headheight184 matches the original Flow head aspect152/104 when normalized to126width (184.15px). Actual004 widths include raster endpoints; fractional design widths become up to1px wider.

| Section | B Flow observed / head | B Boxing observed / head | Old unisex actual / head | Oversized003 actual / head | Corrected004 target px / actual px / head |
|---|---|---|---|---|---|
| Shoulder span / cap transition | 293 /2.817 | 314 /2.730 | ~364 /~2.844 | ~392 /~3.111 | 355 /355 authored cap anchors /2.817 |
| Sampled lower torso | 189 /1.817 | 188 /1.635 | 288 /2.250 | 304 /2.413 | 229 /230 /1.825 |
| Waist | 143 /1.375 | 147 /1.278 | 194 /1.516 | 174 /1.381 | 173 /174 /1.381 |
| Hip transition | 197 /1.894 | 195 /1.696 | 248 /1.938 | 223 /1.770 | 239 /240 /1.905 |
| Upper arm oblique source / vertical guide | 60.54–61.10 /.582–.587 | Occluded | 83 /.648 | 100 /.794 | 74 /74 /.587 |
| Forearm oblique source / vertical guide | 53.49–59.48 /.514–.572 | Cuffs/gloves occlude | 76 /.594 | 96 /.762 | 68 /68 /.540 |
| Thigh oblique source / horizontal guide | 102.88–110.68 /.989–1.064 | 111.51 /.970 left | 137 /1.070 | 146 /1.159 | 129 /130 /1.032 |
| Calf | 77–82 /.740–.788 | 80 /.696 | 100 /.781 | 112 /.889 | 97 /98 /.778 |

004 is NOT “more masculine means increase every width.” Its upper arm now matches the high observed Flow ratio; forearm, thigh and calf fall within the observed Flow ranges. The lower-torso and waist widths differ from scaled Flow by about1 raster pixel after normalization. The hip target uses Flow, rather than keeping003's deliberately narrowed pelvis. The shoulder target is the original Flow ratio scaled to126, not a new mass guess. These are explicit observed-width targets, not a claim that posed observations reveal a unique neutral body.

### Where measurements are taken

Actual guide sections (grey<230): head y250; torso y548; waist y700; hips y784; upper arm x1030 vertical; forearm x1175 vertical; thighs y902; calves y1124. Front and back are checked within2px of target; actual recorded differences are0–1px. `guide-sections.json` records the final output hashes, exact rows/columns and results. Shoulder355 is the distance between authored cap-to-arm anchors x590.5/945.5, not a uniquely measurable outer shoulder silhouette in a T-pose with continuous arms.

**No same-y equivalence:** source arms/legs are bent, raised and foreshortened. Source torso sample and neutral torso sample do not occupy corresponding screen rows. The observed source widths are transferred to explicitly chosen neutral sections; section positions, contour interpolation and lengths are inferred. The old unisex design-note ratios (2.19 chest/1.50waist/.688upperarm) were approximate authored notes; this table consistently uses its actual raster sections, not those notes.

## Actual image judgment and inferred views

The author opened BOTH B originals plus all FOUR actual final004 PNGs. Compared with003,004 visibly removes the oversized chest and swollen arm shafts. It retains smooth deltoid caps and the observed shoulder-to-waist relationship without surface muscles. Its upper torso is narrower and more upright below the armpits. That change follows the requested sampled B ratios; it is not a pixel1:1 match to a bent pose. The standing hip/leg distribution and overall neutral silhouette remain human-review decisions.

- **Front:** new cubic contour, not a scaled003 bulk outline. Plain grey, blank head, horizontal T arms centered y458 and straight neutral legs. Head126×184, crown168, sole1368. No pec/nipple/ab/seam/face lines.
- **True LEFT profile:** one overlapped leg/foot, toeLEFT, no lateral arm spread. Neutral chest depth178, waist≈130, thigh≈142 and calf104 are authored depths, not measured from B. Blank148×184 head. Small darkergrey150 hand-shaped end-on proxy against body193 at shoulderheight: shallow four-knuckle edge plus thumb lobe, roughly68×66px, x738–807/y425–491. No circle/ring, no blur-only cue, no internal finger lines, no forearm hanging below the shape. This is a stylized hand occluder indicating an arm directly toward the viewer; far arm/hand is fully hidden. Parent must inspect it before the ONE authorized profile test; the proxy does not guarantee inference success.
- **Back-intended:** same corrected front outline and widths; only soft dorsal-hand/heel-pad cues. Blank head, no chest/back-muscle details. Featureless front/back remains intrinsically ambiguous without prompt/context.
- **FRONT-left three-quarter:** direct2D shortening of the corrected004 contour, asymmetrically reduced far-arm span, front-left light plane and diagonal left toes with partial overlap. Smaller screen widths here are authored foreshortening, not a different body build. There is no camera/3D projection or known angle; exact direction/volume still needs parent judgment.

Neutral limb lengths, joint positions, standingheight, rear contour, depth, hands/feet and three-quarter shortening are INFERRED. No mesh, world coordinates or measured3D volume is produced. No anatomy scoring, reference approval or permission to model is claimed.

## Reproduce / checks

```sh
python3 -c "import ast,pathlib; ast.parse(pathlib.Path('scripts/ghosts-r7-b-proportion-guides.py').read_text())"
python3 scripts/ghosts-r7-b-proportion-guides.py all
# Or front / side / back / three-quarter individually.
python3 scripts/ghosts-r7-tpose-guide.py
```

Only standard library + existing Pillow. The helper reuses old basic2D curve/fill/shading operations read-only, not old contours/main. Writes only this new004directory. Syntax and all-view generation pass. Checks assert actual front/back section targets, horizontal hands, collapsed profile arms, contrasting hand at y458 with no dark hanging segment at y520, RGB1536square, white background, crown/sole range and full-frame margins. These are coordinate checks, not automatic visual acceptance.

Original default front regenerates exact SHA `3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298`. All003 PNG hashes remain unchanged. `git diff --check` passes. No old generator/default/asset edits. New helper, these four PNGs, section JSON and this README stay UNSTAGED for parent integration. Parent owns the new preparation Bead and any inference decisions; this worker does not reuse closed yddvd.4. No GPU, SSH, inference, installs, staging, commits or publication.
