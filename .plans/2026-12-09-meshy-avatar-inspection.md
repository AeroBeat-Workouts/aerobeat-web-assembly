# Meshy inventory — cleanup and shared-rig proposal

Status: read-only inspection complete; proposal awaiting Derrick/C4 review. **No asset edits authorized by this plan yet.** Owner: pico/session-ac7c7ec8-461f-4036-a216-16f142311665. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8. Inspection Bead: `aerobeat-web-assembly-2qc9i`; worker `.1`.

## Recommendation and next decision

Use Derrick's supplied models as the high-detail sources. Build light, deformation-friendly male/female bodies first, fit their separate clothing to the same skeleton, then finish equipment and branding. Reuse the saber cleanup already done. Do not generate replacement turntables or models.

The12 raw GLBs total **15,460,654 triangles /559,254,908 bytes**. All are static: **none has bones or weights**. All have three2048² maps. They are useful source art, not drop-in game ghosts. The proposed low-detail dressed body is **5,900 triangles**; equipped with two weapons/gloves, headgear and two knee pads, about**11,900**. These are proposed budgets, not measured Quest performance or new approved gates.

**Next:** C4 sends this proposal to Derrick, then assigns one solo live-Blender owner per asset. Geometry/rig work may proceed only after that approval. Final branding separately waits for Derrick's selected mountain-pulse SVG from92's board and the approved font. Do not invent either choice. There is no new asset or runtime implementation in this inspection assignment.

## Inputs and measured inventory

GLBs: `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/`. Turntables: sibling `derrick-renders-20261209/`. The supplied base-body sheets define body proportions; clothed sheets define assembly; each garment/prop sheet defines that part. Preserve the new male/female identities, hair, head/neck and silhouette—not the superseded b72/body models. When a source view is inconsistent, identify the affected region rather than silently redesigning it.

Evidence: `design/ghosts/evidence/meshy-avatar-inspection-001/inventory.md` and `inventory.json`; detailed male/shirt/shorts facts in `inspection.md`, `inspection.json` and diagnostic `pose-projections.png`. All12 full hashes, sizes and mtimes repeated after the batch and stayed unchanged. Every source has one identity node, one active mesh/primitive/material, indexed triangles, UV0/normals, no tangents, no skin/animation/morphs. All36 images fully decoded. Bounds are metadata except the three detailed scans; physical size and shared registration are not calibrated.

All rows below include optimization, rebaking and the common branding audit. Low means the proposed game tier; high is a lighter review/desktop tier, not the raw bake master. Shoe limits are **per worn pair**, glove/knee limits **per unit**. Raw counts are per supplied file; source shoe handedness/pair construction must be checked during fitting, not inferred from a filename.

| Work order / asset and exact source | Current raw triangles | Current maps | Proposed low / high triangles | Required part-specific work |
|---|---:|---|---:|---|
|1 Male base — `Avatar-Male-Avatar.glb`|439,202|3×2048²|4,000 /20,000|Retopologize shoulders, elbows, wrists, hips, knees and hands; preserve face/hair/build; neutral rest,31-joint rig and weights.|
|2 Female base — `AeroBeat-Female-Avatar.glb`|460,274|3×2048²|4,000 /20,000|Same contract, fitted to her own proportions; preserve ponytail/head/body identity. Hair follows Head; no new hair physics/bones.|
|3 Male shirt — `AeroBeat-Male-Avatar-Shirt.glb`|1,666,082|3×2048²|800 /2,500|Manual retopology; register neck/shoulders/waist, fit sleeves to base T-rest; preserve crew collar, panels and openings.|
|4 Male shorts — `AeroBeat-Male-Avatar-Shorts.glb`|2,209,358|3×2048²|600 /1,500|Retopologize waist/crotch/leg rings; fit actual hips and thigh motion, not independent export scale.|
|5 Male shoes — `AeroBeat-Male-Avatar-Shoes.glb`|1,194,186|3×2048²|500 pair /2,000 pair|Fit left/right feet and soles; Foot/ToeBase weights; bake laces/tread rather than retain tiny geometry.|
|6 Female shirt — `AeroBeat-Female-Avatar-Shirt.glb`|1,259,308|3×2048²|800 /2,500|Fit her body separately; preserve V-neck, shaped side panels and sleeves, not a scaled male shirt.|
|7 Female shorts — `AeroBeat-Female-Avatar-Shorts.glb`|1,921,800|3×2048²|600 /1,500|Preserve shorter cut/high waist; fit hips/crotch and leg openings, with its own coverage mask.|
|8 Female shoes — `AeroBeat-Female-Avatar-Shoes.glb`|1,212,908|3×2048²|500 pair /2,000 pair|Her foot fit/sole alignment; correct paired handedness and readable, non-mirrored branding.|
|0 Reuse saber — `AeroBeat-Flow-Sword.glb`|166,464|3×2048²|≤2,000 /≤8,000|Specific shape/socket fixes already done in `meshy-cleanup-001`; do not redo them. Reuse current1,500-triangle candidate; finish approved branding and validate new hands against its accepted grip.|
|9 Boxing glove — `AeroBeat-Boxing-Glove.glb`|1,506,386|3×2048²|2,000 each /8,000 each|Keep rounded fist/thumb silhouette; inspect cuff opening/interior, fit actual closed hand; mirror geometry/UVs correctly for the other hand.|
|10 Headgear — `AeroBeat-Headgear.glb`|3,412,086|3×2048²|1,200 /4,000|Reduce shell/padding; bake perforations/mesh detail; retain face/ear apertures and straps. Fit Head and both hair shapes, no guessed helmet size.|
|11 Knee pad — `AeroBeat-Kneepad.glb`|12,600|3×2048²|400 each /1,500 each|Preserve cap/strap silhouette; fit each real knee through squat. Rigid cap follows knee/shin; straps blend only where they span a bend.|

Base4,000 +shirt800 +shorts600 +shoe pair500 =5,900 before hiding covered skin. The fully equipped low estimate adds two2,000-triangle hand props,1,200 headgear and two400 pads =11,900. Do not sum all12 inventory sources as a runtime scene. The existing evaluator only enforces **body low strictly below6,000**, not this new aggregate; the new targets need review. Preserve silhouette/joint flow before chasing a number; report a concrete necessary exception rather than quietly raising the budget.

### Existing saber checkpoint

Read-only snapshot: `design/ghosts/evidence/meshy-cleanup-001/flow-saber-meshy-clean-001.glb`, SHA `62be9667614e294b0b05038982dc5f5947be3a732a4ab87a115c4764fceec202`,261,192 bytes,1,500 triangles, four primitives/materials and one1024² JPEG. Stable during inspection; it is another owner's working candidate, not a frozen approval. Its existing optimization is already within the proposed low target. Consolidate materials only where a distinct blade/effect role does not require separation. Keep its verified functional dimensions and socket transform; fit the new avatar's grip to it rather than changing game reach or tool anchors. Foreign cleanup scripts/assets remain untouched.

## Common cleanup and branding

1. Keep the raw GLBs unchanged as bake/reference sources. Use targeted decimation only where shape and surface flow survive; the million-triangle clothing and deforming bodies need deliberate retopology, not a blind99.9% reduction. Put loops at joints and garment openings. Bake fine seams, perforations, tread and cloth texture instead of modelling every mark.
2. Inspect normals, self-intersections, hidden fragments and UVs while retopologizing. Do not call exported UV/normal seams holes. The detailed male exact-position edge check is closed/consistent, but does not prove vertex manifoldness or freedom from self-intersections. Shirt/shorts preserve real through-openings: **do not cap their neck/sleeve/hem/waist/leg apertures to chase watertightness**.
3. Apply registered transforms, unwrap the low meshes and rebake normals/material detail from the high sources. Check texture seams and tangent basis on export/reimport. Keep normal and metallic/roughness maps linear; base color sRGB. Metallic factor1 is multiplied by its map and does not mean a fully metallic athlete.
4. Replace every generated logo on branded surfaces with the **exact selected mountain-pulse SVG**, once Derrick chooses it on92's board. Repaint garbled `AEROBEAT` in the approved font, with exact spelling, placement and orientation. Clear old marks from normal/roughness as well as color so they do not remain embossed. Do not trace AI lettering or add tattoos/logos to unbranded nude bodies.
5. Propose1024² base-body maps and a shared1024² outfit atlas per body family for the low tier;512–1024² for equipment according to readable detail. Keep separate meshes even when they share an atlas. Two full three-map1024 RGBA8+mip sets are about32MiB by arithmetic, not measured allocation; equipment is additional. Keep2k sources/high-tier maps where needed. Do not load the entire inventory. Use existing compression tooling if available; do not add a new texture pipeline as a prerequisite.

## 31-joint rig and separate outfit layers

The actual numeric/name contract is `design/ghosts/evidence/round6-standard-001/contract-005/rig-contract.json`: +Y up, front−Z, floorY0, column-major matrices,31 joints. The schema's old “full29” name does not change the actual count. Preserve **jointOrder**, not Blender traversal order:

```text
Root Hips Spine Spine1 Spine2 Neck Head
LeftShoulder LeftArm LeftArmTwist LeftForeArm LeftForeArmTwist LeftWrist LeftHand
RightShoulder RightArm RightArmTwist RightForeArm RightForeArmTwist RightWrist RightHand
LeftUpLeg LeftLeg LeftFoot LeftToeBase RightUpLeg RightLeg RightFoot RightToeBase
LeftElbow RightElbow
```

Preserve parents, including Elbow helpers branching from the corresponding ArmTwist. Place pivots and rest lengths to fit the **new** body; do not force the old body's inverse binds onto it. Male/female share this naming/ordering contract, not necessarily identical rest dimensions. Each family's clothing must use that family's identical rest transforms, inverse binds and joint order.

- The male is **T-like**, with near-horizontal arms—not a lowered-arm A-pose—but is a static shape, not a skeletal bind certification. Actual extent is1.642219×1.902229×0.323020 units, centre-origin; +Y upright, likely+Z facing from nose/toes. Confirm facing before a180° Y correction into−Z, then floor/root placement. Nominal1.80-WU authoring height is proposed, not a measured athlete height. Uniformly size the bodies; preserve proportions and let later calibrated playback handle athlete dimensions.
- Registration comes **before** weight transfer. The male shirt's height1.902099 nearly equals the whole body's height; shorts width1.903341 exceeds the body's1.642219 T-span. All raw outfits are independently normalized, not fitted layers. Align neck/shoulders/waist/hip/feet landmarks, fit their actual rest layouts, apply transforms, then bind. Shirt sleeves currently slope downward versus the base arms. Do not reuse one global scale for every source.
- Rig the base first. Use at most four normalized nonnegative influences per vertex; weight real shaft twists, wrist and elbow helpers rather than merely naming them. Match high/low skeleton/rest matrices. Test shoulder raise/cross-body, elbow flex/twist, wrist, squat, knee and ankle motion in several views before exporting.
- Transfer garment weights from the finished base, then correct them: shirt→Spine/Spine1/Spine2 plus shoulder/arm influences; shorts→Hips/UpLeg with a smooth crotch transition; shoes→Foot/ToeBase, with ankle transitions only where needed. Fit a small measured clearance and test punches, overhead reach and deep squat. Nearest-surface transfer alone is not a no-clipping proof.
- Keep shirt, shorts and shoe pair as **separate swappable meshes** on one shared skeleton/palette per avatar, not independent animated rigs. Separate GLBs have file-local node indices; export the canonical joint order and remap/bind to the existing base joints on load. Do not concatenate node indices or duplicate a live skeleton per garment.
- Preserve the complete nude master. Use stable coverage groups/index subsets to hide only skin actually covered by the selected outfit. Shirt hides covered torso/upper arms, shorts covered hips/upper thighs, shoes covered feet; respect actual neck/cuff/hem openings, especially different male/female cuts. Keep overlap at openings so motion does not expose cracks. Do not permanently delete body geometry, and do not draw invisible skin beneath translucent ghost clothing. No cloth simulation is required.
- Keep Headgear rigid on Head and hand props on their accepted hand/tool attachment. Knee cap/strap weights differ as above. No31-bone rigs are needed for rigid props. For hands, the31-joint contract has no finger chains: reuse the existing `grip`/`fist` morph mechanism if needed, authored on the new retopology and fitted to the actual saber/glove, rather than adding incompatible finger bones.

## Runtime work that asset cleanup alone cannot solve

Inspected renderer: `.ghosts-renderer` commit `1a45a04246db69e57af34d0e3fe9082f29d8eb17`.

- `src/ghost-body-import.js:41–51` accepts one skinned primitive, ≤32 standard joints, exact position/normal/joint/weight streams, identity mesh world transform—and **rejects maps, UV attributes and multiple meshes**. A real read-only test of the supplied male returned the expected `ghost_body_glb_invalid`. That is an application-format mismatch, not proof the original GLB is corrupt.
- `src/ghost-body-render.js:15–22,153–164` uses a32-matrix/four-weight palette. Standard rigs currently use rest/authored Flow/Boxing clips via `standardSkinPalette`; they are **not live31-joint recorded-motion retargeting**. The existing mesh material is procedural cyan, not source PBR/jersey branding.
- `vite.ghosts-r5.config.mjs:28–38` requires a matching high/low rig pair and low body<6,000. Existing static `grip`/`fist` morph support is at renderer lines127–151.

After approved asset production, C4 must assign a separate bounded integration slice: bind the new skeleton to recorded head/hand/body motion, support selected clothing layers sharing the computed palette, coverage masks, and the requested UV/material appearance. Reuse the current frame clock, graphics context and teardown. Expect up to four body/clothing draws per view rather than the old one; equipment and stereo are additional. Do not silently waive old zero-map/one-draw or motion checks, claim a rigged export is playable, or change defaults/publication. Wardrobe UI, DLC sales/entitlements, body customization and cloth physics are **not this cleanup task**.

## Execution order after approval

0. Reuse the completed saber-specific work; retain its latest owner's checkpoint. No repeated reconstruction.
1. Solo live-Blender owner writes the concise PARTS manifest required for each complex assembled asset, using the original supplied references. Retopologize/rig male, then female; keep editable `.blend` masters and export/reimport each high/low pair.
2. Fit/weight each body's shirt, shorts and shoes in the order above. Keep the fit and coverage data with that body family. Do not start from the old agent-generated bodies.
3. Optimize/fit glove, headgear and pads to the actual new posed rig. Do not alter authoritative gameplay tool roots, reach or scoring colliders to conceal a bad fit. Finish exact logos/text when92's approved sources arrive; pending branding need not idle approved geometry work.
4. Run the existing original-reference multiview/close-up review with a fresh adversarial critic; correct demonstrated geometry, gaps, panel/branding or clipping errors. No modelling swarm on the same asset or endless critique loop. Hand the asset set to C4 for review, then the separately assigned renderer integration and actual game/Quest performance checks. Triangle arithmetic is not a performance pass.

## Inspection validation and stop checkpoint

`ui_fidelity`: N/A, read-only asset planning. Native acceptance owner is this session; required new source-only rows are `meshy-inventory.inspection` and `meshy-inventory.cleanup-plan`. Five cancelled turntable rows become optional history with Derrick's explicit scope-change reason;44 older required rows remain unchanged. No duplicate live matrix here. No art, game, rig, branding, installed or Quest acceptance is claimed.

Worker scripts exited0 under100CPU-second/1–1.5GiB ceilings. All36 maps decoded; mode-aware indexed/instance counts, GLB headers and stable full source fingerprints passed. Full topology was only run for male/shirt/shorts, not all assets. Parent reviewed the source reports, actual diagnostic image and original base/clothing/headgear references; confirmed the real importer mismatch and existing saber candidate without edits. Parent validation PASSED:12/12 proposal rows match actual source SHA/bytes/index counts; all source hashes unchanged;5,900/11,900 budget arithmetic and script/report syntax checked. Source-only native rows pass; no new local-built or installed product evidence. Commit/push is recorded in the inspection Bead closure and Coordinator handoff.

Ghost turntable STOP remains binding: jobbash-268 intentionally killed; Spark-B PID1372476/all30 observed threads gone, cgroup absent, remote/local units inactive/MainPID0, GPU empty. No Qwen inference/API/spend. Partial public cache is inert (retained byte count not measured), claim remains C4's; old timer is disarmed. Prior checkpoint22fe7ffd was pushed, Beadq1hna closed as stopped/superseded, not completed art. Historical attempted outputs/README stay under `turntables-003/`; do not resume them.

Owning detached worktree remains `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`. Stage only the inspection/proposal and stopped-lane records; preserve live foreign `meshy-cleanup-001` changes. Push `HEAD:ghosts-xke31-ingame-review`. After commit/push, close inspection Beads and send this decision-ready plan only to the assigned Coordinator. Future execution is separately filed, unassigned and approval-bound: `aerobeat-web-assembly-4s8b4` for asset cleanup/shared-rig outfits, and `aerobeat-web-assembly-77urm` for the observed renderer/material/live-motion integration gap. Both are discovered from2qc9i; neither is authorization to begin edits. Resume with C4's review decision and assigned owner, not generation or an unapproved implementation.
