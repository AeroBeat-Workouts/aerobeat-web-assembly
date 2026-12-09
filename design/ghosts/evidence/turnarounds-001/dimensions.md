# Equipment dimensions — measured December 9, 2026

## Use these numbers first

**The standard Saber GLB is exactly 0.750000 units long, but the current non-XR game configuration scales it ×2: total 1.500000 world units (WU).** The ghost equipment stage also uses that ×2 configuration. Thus **0.75 WU is confirmed only at pose scale 1, not the current configured total**. Do not silently label a 0.75-WU sheet as current configured gameplay. No geometry or evidence was rescaled to meet a target.

| Saber part | GLB axial length | Configured non-XR length (×2) | Configured diameter |
|---|---:|---:|---:|
| Total, hilt butt to blade tip | 0.750000 | **1.500000 WU** | maximum 0.120000 WU |
| Hilt | 0.180000007 | 0.360000014 WU | 0.119999997 WU |
| Straight blade | 0.546000004 | 1.092000008 WU | 0.096000001 WU |
| Rounded tip | 0.023999989 | 0.047999978 WU | 0.096000001 WU |
| Blade including rounded tip | 0.569999993 | 1.139999986 WU | 0.096000001 WU |

There is **no strap mesh** in this canonical GLB. Strap dimensions below are a new reference proposal, not a recovered game dimension. The rejected trial's authored 0.254401086 ×2 = 0.508802171 WU is not canonical.

**Frozen hand sizing:** all four bind + corrected posed cases together require a hand-only box **0.219337252 × 0.233544154 × 0.143040799 WU**, expressed in the common glove/socket axes **X width, Y proximal–distal, Z palm–back thickness**. This includes wrist-weighted boundary vertices, not just fingers. It is not a world-axis bounding box of the rotated actor.

**Proposed reference Glove outer box:** **0.28 width × 0.32 proximal–distal length × 0.19 thickness WU** including cuff. One possible common design-space box is X [-0.19, 0.183333333], Y [-0.25, 0.176666667], Z [-0.13, 0.123333333] at factory ×0.75. This provides room around the measured hand and asymmetric own-cuff union; it is an illustration envelope, not a designed internal cavity or accepted fit. Mouth stays proximal, not facing the head. Do not recenter the actual hand to this box.

**Proposed hand-wrapping Saber strap:** clear inner transverse opening **0.24 × 0.16 WU**, band width **0.03 WU**, nominal band thickness **0.008 WU**; an elliptical loop with that opening has approximately **0.635 WU inner circumference**. This is a hand-scale loop, not a tiny hilt ornament. Based on the measured fist/bind hand envelope, not a verified Flow/grip contact path; final routing around hand and hilt still needs human-approved design and actual posed fit. Attachment slack/closure length is additional and unspecified.

WU here means the game's coordinate unit, **not automatically metres**. XR calibrates WU from the athlete's wrist span.

## Actual hand cases

All following sizes are measured from the frozen points, not fixture summary labels. Common glove design frame: +Y distal, +X thumb, +Z dorsal; multiply distances by 0.75 for WU. Right-hand child mirror is applied once. Bind and posed points are separate measurements; neither replaces the other.

| Case | Selected vertices per state | Bind size X/Y/Z (WU) | Actual Boxing/fist posed size X/Y/Z (WU) |
|---|---:|---|---|
| HIGH left | 413 | 0.208526923 / 0.233543912 / 0.138713360 | 0.208526932 / 0.226156579 / 0.138713386 |
| HIGH right | 415 | 0.208526953 / 0.230543961 / 0.141082287 | 0.208526971 / 0.225441033 / 0.142650648 |
| LOW left | 244 | 0.208526919 / 0.219299240 / 0.136208057 | 0.208526928 / 0.218356143 / 0.136208084 |
| LOW right | 243 | 0.208526956 / 0.225588191 / 0.132769346 | 0.208526975 / 0.222822109 / 0.132769336 |

The 2,630 common-hand points have design-space bounds [-0.130955125, -0.160182813, -0.089163244] to [0.161494544, 0.151209392, 0.101557822]. These correspond to WU bounds [-0.098216344, -0.120137110, -0.066872433] to [0.121120908, 0.113407044, 0.076168366] in the common socket-aligned frame.

Own cuff sections remain separate. Each case uses only its own cuff, never another hand/LOD's cuff. The sampled cuff band is design Y -0.23 through -0.17 (0.045 WU axial depth); the existing mouth is Y -0.230182812, not a new hand minimum.

| Case | Own cuff points | Own cuff band size X/Z (WU) | Mouth section at design Y=-0.23, X/Z (WU) |
|---|---:|---|---|
| HIGH left | 387 | 0.158387977 / 0.134680291 | 0.142869923 / 0.131381413 |
| HIGH right | 372 | 0.160649480 / 0.135759482 | 0.145146206 / 0.131153474 |
| LOW left | 100 | 0.180603807 / 0.138582651 | 0.171487628 / 0.137081043 |
| LOW right | 88 | 0.174755606 / 0.132736913 | 0.159238678 / 0.130468052 |

These section sizes describe body cross-sections, not cuff clearance. Sections are not concentric: for example LOW-left mouth design X is [-0.174314835, 0.054335336]. A centered circular opening inferred only from width would discard the offset. The proposed outer glove box does not establish clearance, contact, insertion, continuous collision safety, product acceptance, or final art approval.

## Canonical Saber source and transform chain

Repository root: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`.
Read-only renderer SDK root: `/home/derrick/.dsh/projects/aerobeat/.ghosts-renderer`.

- Actual standard asset: `assets/gameplay/0.0.13/flow-saber/flow-saber-v1.glb`, 6,492 bytes, SHA-256 **ed4fce456f4b665f5d3589861a2233b6c67becd86a0fcf5765bb5f48289f40d3**. The SDK catalog `src/gameplay-assets.js:18` independently pins that hash.
- GLB scene 0 → three scene-root mesh nodes: node0 `flow-saber-v2/hilt`, node1 `flow-saber-v2/blade`, node2 `flow-saber-v2/tip`. All have identity local transforms: no matrix, translation, rotation, scale, parent, skin, or morph. Names say v2 although the shipped filename says v1.
- Decoded actual float32 POSITION arrays (50/50/41 vertices) give hilt bounds [-0.0299999993,-0.0299999993,-0.1800000072] to [0.0299999993,0.0299999993,0]; blade [-0.0240000002,-0.0240000002,-0.7260000110] to [0.0240000002,0.0240000002,-0.1800000072]; tip [-0.0240000002,-0.0240000002,-0.75] to [0.0240000002,0.0240000002,-0.7260000110]. These were read from BIN, not merely accessor min/max metadata.
- Runtime chain: renderer `worldRoot` → wrist equipment pose root → instantiated GLB wrapper → the three identity mesh nodes. SDK `src/renderer-facade.js:378–394` routes Flow to `stageSaber`; `:482–490` instantiates/parents the GLB; `:560–562` positions the root, sets uniform **pose.scale**, and applies the resolved quaternion. `:430–441` keeps GLB translation zero and applies child Ry(-90°), mapping GLB **-Z to pose-local +X**. Root rotation then directs the whole object. Rigid socket/root translations change seating, not total axial length.
- Assembly `src/equipment-config-defaults.js:9–25`: both Flow hands **scale 2**, base Ry(+90°). `src/gameplay-equipment-records.js:49–64` passes `base.scale` unchanged. Ghost stage `src/review/ghosts-r5.js:104–145` also takes `base.scale`, combines Hand/socket rotation and compensates the hilt midpoint; it does not cancel the ×2 axial scale. SDK's comment at `renderer-facade.js:409–411` describes canonical 0.75 at scale1; it does not override executable root scaling.
- Non-XR GLB child scale is (1,1,1). XR uses (0.5,0.5,1), halving radial dimensions but **not GLB longitudinal -Z**. XR additionally chooses its own root scale: `src/xr-equipment-source.js:49–60,157` computes total **1/0.88 = 1.136363636 metres**, then `pose.scale = totalMetres / cellMetres / 0.75`; tip is 1m ahead of grip, hilt midpoint seated at grip. Default cellMetres=1.6/4=0.4 gives axial total **2.840909091 WU**, pose.scale **3.787878788**, before hosted presentation placement. SDK `renderer-facade.js:723` may transform the whole hosted world by inverse rig scale; that presentation mapping is not a different canonical prop length. There is consequently no universal rendered-WU total independent of input path/calibration/config.

Runtime source SHA-256:

| Source | SHA-256 |
|---|---|
| `src/equipment-config-defaults.js` | `045caa362d5640097e6c098d0c3d7952654894d1bbc66f945a91cfd01361f137` |
| `src/gameplay-equipment-records.js` | `38b6c86a92efdcf8c586ed0b1f58cecbdd0910ec960e0d7a4112f109d599c3b7` |
| `src/xr-equipment-source.js` | `4b7d530fa3bb0033cb9f4c7963a2288d54300982e497e1ff6237836e3a315ade` |
| `src/review/ghosts-r5.js` | `a34bbf4850a46bf02fe64b1e66125525794d2ae0ad905e7c13a39019ae07ed6e` |
| SDK `src/renderer-facade.js` | `322a10e657b005b448fe81658540305b3846dac1f562a46be251212006bf677e` |

## Frozen body, fixture and independent measurement method

- HIGH: `dist-ghosts-r7-reference-equipment-004/assets/high.glb`, 5,876,688 bytes; SHA-256 **fa604086bb794e1710b9266350d3239fb7320ebe55c451c7e9a36c682b44fbe3**.
- LOW: `dist-ghosts-r7-reference-equipment-004/assets/low.glb`, 334,516 bytes; SHA-256 **7a7e7935f281c7c039e2c3064836a735ccc15b43f874e07129c93cab3d5b65b8**.
- These match the frozen C6 source hashes in the fixture; no sibling/new body was substituted.
- Fixture: `design/ghosts/evidence/round7-reference-equipment-001/boxing/fist-posed-hand-design-envelope.json`, SHA-256 **dabe2a86b9f1ab452359b0d467225adc0dbc82cf45b96291decbdd96822f2e5d**. Exact path is defined by `scripts/meshy-trial-fit.py:19`; common/own-cuff selection is `:479–482`. Witness organization is 1,315 bind +1,315 actual posed =2,630 commonHand, followed by 947 separate own-cuff points =3,577 total.
- Independently decoded body GLB POSITION, fist morph POSITION, JOINTS_0, WEIGHTS_0, inverse-bind matrices and Boxing animation rotations with Python stdlib, CPUs0–7 only. Recursively composed actual node hierarchy, summed **all four** weighted joint transforms of POSITION+fist delta, then inverted actual posed Hand transform. Selected Hand+Wrist influence >0.5: 413/415/244/243 vertices, matching fixture indices exactly. Rig chain is R6Rig → Root → Hips → Spine → Spine1 → Spine2 → side Shoulder → Arm → ArmTwist → ForeArm → ForeArmTwist → Wrist → Hand. Skin uses 31 joints; unrelated joints/foreign cuff witnesses were excluded.
- Converted hand-local positions through the corrected reference socket, factory ×0.75 and one right-child X mirror. Left design XYZ = (-HandZ, HandY, HandX)/0.75; right = (-HandZ, HandY, -HandX)/0.75. Existing +Z0.05 child translation is canceled by the socket anchor as in `src/review/ghosts-r5.js:125–145`; legacy base Z45 is not reintroduced. Compared every independently reconstructed posed point against the frozen fixture: maximum design-coordinate Euclidean discrepancies HIGH-left **3.52447e-7**, HIGH-right **1.77187e-7**, LOW-left **3.52614e-7**, LOW-right **1.76604e-7** (double-precision versus original float32 engine math). An initial right-hand comparison failed until the required right reflection was included; the corrected four-case check passed below2e-6.
- Bounds were independently reduced from each fixture point slice, including original bind prefix and separate cuff-section slices. Cuff planes/selection are documented in the existing generator `design/ghosts/evidence/round7-reference-equipment-001/boxing/fist-posed-hand-design-envelope.mjs:75–98`; these are actual same-side posed triangle sections, not additional fingers or a reason to lower the hand minimum.

Read-only CPU/source measurements only. No Blender, browser, GPU, API, hardware claim, Meshy spend, model edits, SDK edits, or fit acceptance occurred. Only this document was created; raw trial and fit files remain immutable.
