# Neutral male body turnaround — visible reference specification

Parent Bead: `aerobeat-web-assembly-t225u`; reference-analysis child: `aerobeat-web-assembly-t225u.1`.
Scope: deterministic 2D finish over the parent's read-only Opus b72 projection guides. Not a model, art verdict, reconstruction of hidden anatomy, or silhouette-score target. Target stature is **1.80 m**. Front, side, back and three-quarter must depict one object in one neutral T-pose at a common scale.

## Authority, in order

Paths below are relative to `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate/`.

1. **Approved masculine front:** `design/ghosts/evidence/round7-reference-001/trial-012-concept-b-pose-reference/front/front.png` (1536×1536; SHA256 `ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228`). Personally opened with `read_image`. Governs the neutral build, front silhouette and front line layout, except its pointing/curled fingers are not the requested hand design.
2. **ORIGINAL concept-B Flow:** `design/ghosts/concepts/round3/b-contour-flow.png` (1024×1024; SHA256 `671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00`). Personally opened with `read_image`. Governs graphite/cyan style, muscular but smooth mass, and visible limb/torso contour language. The bent pose is not a neutral-length measurement.
3. **ORIGINAL concept-B Boxing:** `design/ghosts/concepts/round3/b-contour-boxing.png` (1024×1024; SHA256 `f0433c441e1a949532ee5b02e2f1be70ed57f78566a3a4ef2ec3c5970dcf9c51`). Personally opened with `read_image`. Supports style and visible three-quarter volume only; gloves obscure hands and much of the shoulders/chest.
4. **Existing measurement notes:** `design/ghosts/evidence/opus-single-agent-002/ref/proportions.md`. Read before analysis. Useful approximate front measurements, NOT depth authority; it explicitly identifies side depths as inferred. Its 1.805 m scale is superseded here by the assignment's 1.80 m.
5. **Recorded hand correction:** `design/ghosts/evidence/round7-reference-001/trial-013-hands-only/README.md`, especially lines 5, 11 and 28: preserve approved 012 body; open flat hands, four fingers straight and together, relaxed thumbs, palms down. Failed 013 is not a replacement reference. This confirms the supplied memory against repo records.

`design/ghosts/evidence/opus-single-agent-002/ref/concept-b-pair-small.png` was also opened, but is only a reduced convenience composite, not original authority. The requested Opus b72 guide is a read-only projection/placement aid, not the style reference. No b72 file was modified or used to infer original hidden anatomy here. Parent owns exact cameras and guide acquisition. The parent plan `.plans/2026-12-09-body-turnarounds.md` was read after it appeared; it records missing local b72/front.png and pending immutable guide/camera handoff. No substitute guide was selected in this analysis.

## Proportions: image observations, not anatomical guesses

Approximate manual landmarks on the actual 1536-square approved front, supported by local Pillow RGB-row samples. Coordinates use image origin top-left. Allow roughly ±5–10 px at shaded edges, more at joint centers. **No segmentation, mask matching or overlap score was performed.** Cyan edge/rim samples locate visible sections, not bones.

For this reading, crown ≈y101, lowest sole ≈y1467, so image height **H≈1366 px**; 1 px ≈1.318 mm only after assigning 1.80 m to H. The older notes use y108→1465 and a 197 px head; that is a slightly different landmark convention, not an exact metric. Do not mix their head unit with the measurements below.

| Visible quantity | Approximate image measurement | Ratio to H / other feature | Interpretation |
|---|---:|---:|---|
| Crown→chin | y101→307 ≈206 px | 0.151 H; ≈6.6 heads tall | Faceless rounded head; old notes say ≈6.9 heads using their landmarks |
| Head width excluding ears | x690→819 ≈129 px near y180 | 0.094 H | Ears widen the silhouette near y200; do not count them as skull width |
| Shoulder-level outer section | x531→978 ≈447 px at y380 | 0.327 H; ≈2.1× waist | A reproducible front section through rounded deltoids, NOT shoulder-joint spacing |
| Chest section below arm axis | x603→903 ≈300 px at y480 | 0.220 H | Includes outer chest; do not equate it with a ribcage bone width |
| Narrow waist section | x650→858 ≈208 px at y640 | 0.152 H | Broad upper body with a strong, smooth V taper |
| Upper hip section | x632→878 ≈246 px at y760 | 0.180 H; ≈1.18× waist | Lower hip/thigh envelope broadens farther down; this is a fixed row, not maximum pelvis width |
| Crotch clearance above sole | y≈861→1467 ≈606 px | 0.444 H | Visible gap start, not hip joint or inseam bone length |
| Knee center height above sole | y≈1090→1467 ≈377 px | 0.276 H | Approximate center of shaded knee mass, not the cyan band below it |
| Left calf / ankle sections | ≈108 px at y1170 / ≈60 px at y1360 | ≈1.8:1 width ratio | Strong calf taper into a narrow ankle; right side and lighting are asymmetric |
| Existing fingertip span | x≈122→1414 ≈1292 px | 0.946 H | Describes defective pointing hands only; open-hand finish must follow the common projection guide, not preserve this endpoint at all costs |

Do not derive forearm length, torso depth, foot length, scapular structure, pelvis depth or hidden hand geometry from these ratios. The front is not a calibrated orthographic scan. The old notes' short apparent forearm length is explicitly flagged as foreshortened; do not build it into a neutral proportion rule. Keep both sides structurally symmetric in the turnaround rather than copying the generated front's small height/pose differences.

## Visible style and silhouette

- **Body tone:** dark graphite/slate, with a muted blue-teal cast in lit regions; opaque and softly satin, not black chrome, clear glass, white clay or a uniformly luminous cyan body. Large smooth gradients describe mass. Original Boxing is darker than Flow, so its shadow value must not become a different material.
- **Palette observations, not recovered material constants:** approved-front sampled RGB values include dark calf `(45,51,58)`, head midtone `(108,118,126)`, and bright contour `(152,231,241)`. Background sample `(32,33,36)`. Lighting is baked into these values. Use them as a visual range, not exact flat fills. Cyan lines sit clearly above the body value without large neon bloom.
- **Contour weight:** bright aqua/cyan, thin relative to limbs (roughly 4–6 px in major front strokes on the 1536 image, about 0.3–0.4% H), smoothly curved, consistent on one surface. Rim lighting is separate from authored internal lines. Do not convert every shaded muscle boundary into a stripe.
- **Torso:** athletic masculine mass: broad rounded deltoids and pectoral lobes, narrow waist, substantial hips/quads/calves. Not a thin stick mannequin or armored segmented robot. The references visibly contain chest/abdominal shading; preserve the broad mass without adding sharper abs, nipples, genital detail or new anatomical seams. No clothing, gear or saber/glove shapes in this body sheet.
- **Face/head:** bald smooth elongated oval, rounded crown, gently narrowing lower face/chin; small simple ears. No eyes, visor, nose ridge, mouth, eyebrows or face grid. Side facial projection and rear skull shape must remain conservative guide-based design, not alleged unseen original features.
- **Arms/joints:** continuous shoulder cap→upper arm→soft elbow→tapered forearm→narrow wrist. No detached balls, cuffs, hard plates, elbow spikes, wrist steps or rings that change the silhouette. Knees remain rounded continuous volumes; cyan knee boundaries are drawn surface lines, not cuts or mechanical hinges.
- **Hands:** neutral open/flat, four straight adjacent fingers with subtle separation and a relaxed thumb; palms down in T-pose. Do not copy 012's pointing index, folded digits, dangling thumb/claw or a boxing fist. Side view shows the arm/hand end-on where projection demands it, never a newly hanging arm. A thin hand edge need not show a full spread of fingers.
- **Feet/legs:** full thighs and calves, narrowing knees/ankles, compact barefoot outline with rounded toe group and a grounded heel. Front has modest turnout and distinguishable toes; preserve the chosen common guide's stance in every view. No shoe soles, boot cuffs, needle toes or carved toe trenches. Side foot length and rear heel contours are guide-based proposals, not front-derived measurements.

## Front line routing and coherent continuation

Original Flow and approved 012 are similar, not pixel-identical. Boxing has different/occluded crossings, so do not merge every stripe from both into a denser invented net. Use **012 as the front map**, with Flow supporting its visual language. The following hidden continuations are **proposed design**, not original truth:

| Visible front anchor | Coherent side/back continuation proposal | What not to infer |
|---|---|---|
| Neck-side strokes join collar/upper chest Y; central stroke descends sternum | Neck-side strokes can pass around the neck base into a restrained rear collar arc. Preserve the front Y only on the front | No rear sternum Y, spine circuit, neck vertebrae or face stripes supplied by the references |
| Collar lines sweep toward deltoids; shoulder boundary meets diagonal upper-arm band | Carry shoulder boundary over the cap into a simple rear shoulder/upper-back sweep; complete upper-arm band around the limb at the same longitudinal station | Do not mirror pectoral lobes onto the back or put a hard seam through the armpit |
| Under-chest arch joins two long abdominal side rails | Let rails remain front/anterolateral; short rib/flank branches may travel to the side surface and terminate or join the rear scheme there | Front sternum/under-pec lines do not naturally become a horizontal belt or repeated back abs |
| Diagonal waist/hip branches cross the side rails | Carry these around the flank as sparse slanted connectors at matching heights; choose one clean rear connection per branch | Do not independently draw conflicting endpoints in each view or add a full pelvic harness |
| Outer upper-thigh diagonals curve toward inner knee-side region | Keep a continuous thigh-surface path; any rear thigh return is a newly chosen, minimal wrap | No evidence for glute creases, hamstring panels or crotch/genital linework |
| Curved band passes below the knee; calf rail narrows toward ankle | Complete a smooth below-knee wrap and let the calf rail turn onto the side/rear calf consistently | Band is below the knee center, not a joint gap; no need for an elaborate rear-knee pattern |
| Ankle arc / short side foot stroke | Complete a restrained ankle wrap at the same height; avoid adding a sole outline just because Boxing has a bright foot rim | No original underside, Achilles stripe or full foot circuit is visible |
| Elbow/forearm band and wrist branches | Complete bands around the arm; continue wrist branches minimally onto the hand edge only where visible | Do not add fingernail, knuckle grid or palm circuitry |

**Back policy:** neither original posed image supplies a full back. A sparse rear collar/shoulder sweep plus consistent limb-band returns and restrained flank connectors is the proposed completion. Leave broad rear body regions graphite rather than filling them with guessed musculature or a mirrored front pattern. Label unseen back/depth treatment as proposed in the final sheet's accompanying notes.

## Application to the parent's projection guides

Use the same named surface anchors in all four views. Trace line paths as routes on that one object, not independently attractive 2D decorations. Side/front/back/three-quarter share crown and sole elevations, arm pose, hand orientation, joint stations, line endpoint identity and 1.80 m scale bar. Keep the parent's actual common projection and scale; do not resize individual views to equal bounding boxes or tune cameras to these approximate image ratios. Three-quarter is the same design rotated, not a new pose.

If a guide disagrees with a visible reference, report the specific silhouette/style discrepancy to the parent; this spec does not authorize mesh/camera edits. No art, source body, Opus file, export, remote/GPU job, diffusion run, Blender operation or final critic verdict was produced in this analysis.
