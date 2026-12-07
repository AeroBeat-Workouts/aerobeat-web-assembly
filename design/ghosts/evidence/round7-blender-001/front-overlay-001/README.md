# Registered front diagnostic — hands-neutral001 versus approved012

This corrects the earlier resize-only, UNREGISTERED comparison. It is a LOCAL IMAGE diagnostic, not installed-product, anatomy, rig or art acceptance. Native hands001 remains washed out and **ART FAIL / unqualified**. Blending it over a dark reference does not fix its exposure or geometry.

## Inputs and command

From repository root:

```sh
python3 design/ghosts/evidence/round7-blender-001/front-overlay-001/register.py
```

The script reads only the approved0121536² front and actual hands-neutral001768² high-front named in its constants. It writes registered-reference.png and overlay-50.png here. The native original remains separate in ../trellis-hands-neutral-001/neutral-001/high-front.png; approved012 remains in round7-reference-001/trial-012-concept-b-pose-reference/front/front.png. Both originals' bytes were checked unchanged before/after the command.

## Disclosed manual registration

Zero-based image coordinates. Fit body VERTICAL extent and declared principal image center, never width. These are approximate visible-image anchors, not exact anatomical measurements:

| Anchor | Approved012 | Native001 | Confidence |
|---|---:|---:|---|
| Head topY | 101 | 65 | approximately±2 source/native pixels; edge antialiasing |
| Lowest visible foot/toe bottomY | 1469 | 699 | reference approximately±3px, native±2px; toe/contact-shadow separation is ambiguous |
| Principal image centerX | 768 | 384 | exact declared image centers; NOT fitted anatomical centers or bounding-box widths |

Both full images were opened. Explicit pixel samples confirm the reference's top rim nearY101 (X752) and native top transition aroundY64–65 (X380). Reference lower-right-toe samples aroundY1468–1470 are shadow/edge ambiguous; native lower-toe samples aroundY697–699 likewise include antialiasing. Thus the selected foot anchors remain disclosed estimates, not falsely exact segmentation. Native768/ortho4.15/targetY1.7 provide framing context; no camera, geometry or bone parameter is changed.

One transform, reference→native:

```text
s = (699−65)/(1469−101) = 0.46345029239766083
x_native = s*x_reference + 28.070175438596493
y_native = s*y_reference + 18.191520467836256
```

The same s applies to BOTH axes. Only uniform scale and XY translation; no rotation, local/nonlinear warp, width-fit, independent axis scales, subject edits or masks. Pillow uses its inverse affine sampler with bicubic interpolation onto768². Outside the transformed reference rectangle is neutralRGB(32,32,32). No background removal, recoloring, exposure adjustment or contrast normalization. Overlay is50% unchanged native +50% registered reference, including backgrounds.

## Actual diagnostic observations and limits

- After height/center registration, broad torso/leg silhouette is much closer than a simple whole-canvas resize implied. This removes a framing error; it does NOT establish matching proportions or justify a bone change.
- Forearm/wrist contours remain bulky/uneven relative to the reference. Native replacement hands read as extended, nearly edge-on forms, whereas approved012 has curled/pointing hands. Their pose/design mismatch prevents finger-quality acceptance from this overlay.
- Native abdominal surface detail is rough and its head, waist, knee/calf and foot contours do not coincide everywhere with the reference. Local asymmetry, pose, stylized reference lines and lighting differ. The cyan lines are NOT measured skeletal joint anchors.
- Native001 is severely washed out; a darker50% blend can hide that defect. Always inspect the separate unchanged original. Current native ART FAIL remains unchanged. No claim that the body, hands or material is qualified from this overlay.

No IoU, segmentation mask, score, residual threshold, morphology operation or speculative proportion/bone gate. No R6, mesh, scorer, scoring camera/mask or012 approval/known-width limitation changed; the19:14 starting-point approval remains as given. No posing, hardware/remote/Blender/model/GPU call, dependency installation, stage or commit. This minimal fixed-input script is not a generic alignment framework; a later native002 needs its own disclosed anchor check before reuse.
