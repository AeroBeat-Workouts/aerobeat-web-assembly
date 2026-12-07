# Registered front overlay — actual hands002 versus approved012

Local image diagnostic only. Parent's disposition that002 game hands are adequate to proceed to proper rigging is unchanged; this overlay is not another acceptance gate.

Run from repository root:

```sh
python3 design/ghosts/evidence/round7-blender-001/front-overlay-002/register.py
```

The35-line001 helper is copied unchanged except its actual native input is now trellis-hands-neutral-002/neutral-002/high-front.png. Outputs here: registered-reference.png and overlay-50.png, both768². The original002 image remains separate and unchanged, as do001's images/helper/overlay and sole approved012.

**Exact same registration:** uniform s=0.46345029239766083; tx=28.070175438596493; ty=18.191520467836256. Reference→native: x'=s*x+tx, y'=s*y+ty. Manual reference head/footY101/1469 map to native65/699; declared principal image centerX768 maps to384. No width fit or new fitting. Head anchors remain approximate±2 pixels; reference foot±3/native foot±2 because toe/contact-shadow edges are ambiguous. Actual002 was opened: head transition atY64–65 and foot/contact transition aroundY697–699 remain within those disclosed estimates. Explicit RGB samples confirmed these transitions without segmentation or masks.

Sampling remains inverse affine/bicubic with RGB(32,32,32) outside the reference rectangle. Overlay is50% unchanged native002 +50% registered reference, backgrounds included. No independent axis scales, warp, photometric normalization, geometry/camera/scorer changes or morphology.

**Actual checks:** the command succeeded; both outputs are768²; new registered-reference.png is BYTE-IDENTICAL to001's registered-reference.png. Input012 SHA256 remains ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228. Both native originals, approved012 and all001 overlay files were verified unchanged before/after generation.

**Visual observation:** personally opened the actual002 original and new overlay. Broad chest/torso/thigh/calf mass remains aligned at the registered height and center. Forearm/wrist outlines and some waist/knee/calf/foot contours still differ from the reference; abdominal/surface roughness remains visible. Native hands extend nearly edge-on, whereas reference hands curl/point, so this front overlay alone cannot establish finger detail.002 clay reveals more form than washed-out001, but blending is not lighting correction. These are descriptive image residuals, not measured skeletal landmarks, a new anatomy audit or bone/proportion instructions.

No rig-alignment, IoU,0.90, score, art/body qualification or installed-product claim. No native/remote/Blender/model/GPU call, new dependency, staging or commit. Approved012 and its existing limitations remain unchanged.
