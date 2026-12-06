# View-specific 2D conditioning guides

These are direct Pillow illustrations, not 3D models, renderings, measured depth, approved references or final art. C4 approved this bounded preparation at09:51 December6. Bead: aerobeat-web-assembly-yddvd.3. Parent must inspect each actual PNG before any conditioned image call. No inference or modelling is performed by this generator.

## Inputs and preserved build

The original B measurements and front silhouette remain in `../round7-guide-001/`. The original front PNG stays SHA256 `3b36dce5c361a623742d8982be44a7671b8ea5a68d7adf9a832dce99ac0c2298`. Its generator is unchanged. Back reuses its actual 2D contour; other views are drawn as separate cubic 2D paths, not projected from a mesh/blockout. All three use a1536-square pure-white background, opaque grey surfaces, crown y168, soles y1368 and184-pixel head height. There are no faces, ears, muscle/chest lines, clothing, joints, seams or equipment. Small tonal differences indicate occlusion/direction only.

Original front widths remain head128, shoulder envelope~364, chest~280, waist192, hip~244, upper arm88, forearm74, thigh~136 and calf100. These are the build reference, **not widths expected to remain identical in a turned image**. Illustrating a turned body necessarily changes its projected envelope. No new source measurements are claimed.

## Authored assumptions — not measured source truth

| View | Explicit 2D choices |
|---|---|
| LEFT profile | Blank148×184 head ellipse. Smooth single convex torso depth about182px at chest and142px at waist; hip/thigh envelope about177px, knee98, calf132, ankle74. One superimposed leg/foot: left-pointing toe, approximately216px heel-to-toe. Both world-T arms point toward/away the viewer, so their entire lateral reach collapses behind a74×72 near-hand footprint centered(768,458). Far hand/arm fully hidden. No side-facing lateral arms. |
| BACK | Exact original front contour, same horizontal arm centers and full limb thickness. No chest patches. Soft dorsal-hand and rounded heel-pad shading plus a blank lit backhead are the only rear-view cues. The rear outline and hidden surfaces are inferred, not observed in original B. |
| FRONT three-quarter, toward image-left | Head140×184. Arm tips x231/1250, near/far wrists328/1150, elbows498/1046, all center y458. Reduced illustrated span~1019px (about81% of frontal1264px), suggesting a moderate roughly35–40° turn, **not an exact calibrated camera angle**. Torso envelope about265 chest/174 waist/234 hip. Near/far thigh envelopes about140/137, calves104/114. Near arm/root and near thigh overlap far ones. Far arm slightly darker; one broad front-left light plane across the convex front torso/head. Toes point diagonally left, with partial foot overlap. The light plane is not chest anatomy. |

Front limb lengths, pivot centers and standing height were already inferred from posed B. Every side/depth, hidden contour, occlusion ordering, neutral hand/foot shape and three-quarter shortening here is likewise an author choice. Do not use these images to claim measured volume, consistent3D reconstruction or human acceptance.

### Visual caveats

The strict profile near-hand patch can look like a shoulder disk without the accompanying end-on-arm prompt. This is a minimal end-on occlusion cue, not an exposed joint or a bent elbow. The featureless back silhouette remains intrinsically front/back ambiguous: blank rear-head/dorsal-hand/heel shading cues help conditioning but cannot prove orientation alone. Three-quarter direction is suggested by front lighting, root occlusion and left-turned toes, not facial features. Simple mittens and rounded feet are not finger/toe anatomy. Parent must judge whether these cues are sufficient; the raster tests cannot accept direction or proportions.

## Reproduction and checks

From repository root, using existing Pillow and Python standard library only:

```sh
python3 -c "import ast,pathlib; ast.parse(pathlib.Path('scripts/ghosts-r7-view-guides.py').read_text())"
python3 scripts/ghosts-r7-view-guides.py side
python3 scripts/ghosts-r7-view-guides.py back
python3 scripts/ghosts-r7-view-guides.py three-quarter
# Or all three:
python3 scripts/ghosts-r7-view-guides.py all
# Original default regression:
python3 scripts/ghosts-r7-tpose-guide.py
sha256sum design/ghosts/evidence/round7-guide-001/front-guide.png
```

Generator checks the original front hash, full-frame margins≥120px, matching crown/sole range, opaque RGB and pure-white background. Profile checks no lateral arm span and a left toe. Back checks full T-span and leg gap. Three-quarter checks a reduced but noncollapsed arm span, hands at shoulder y458 and a leg gap. These are illustrative coordinate/pixel checks, **not automatic visual acceptance**. Author personally opened every actual final output. Syntax, generation and original exact-hash regression pass. No 3D/heavy imports, dependency install, GPU, SSH, inference, scoring or publication.

Actual nonwhite bounds (exclusive right/bottom): side[622,166,868,1371]; back[134,166,1403,1371]; front3Q[229,166,1253,1371]. Every view has at least133px white margin. No guide is an approved reference or permission to model.

This worker owns only the new2D helper, these three PNGs and this README. The sibling image worker owns `inference-plan.md`; it is deliberately untouched. Parent owns integration, commit/push, image-call decisions and C4 reporting. The worker left files unstaged for parent integration. Parent opened all three actual guides and accepted them only as conditioning inputs; the preparatory Bead is closed, not the reference or human-approval gates.
