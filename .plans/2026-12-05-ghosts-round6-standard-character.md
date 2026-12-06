# Ghost R6 — clean standard character, then pose

Status: approved for immediate execution by Derrick at23:00 Dec5, relayed by C4. Bead **aerobeat-web-assembly-yddvd**. Owner Task Lead pico/session-ac7c7ec8-461f-4036-a216-16f142311665; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Same active goal, maximum safe-integer rounds. Owning worktree `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`; renderer `/home/derrick/.dsh/projects/aerobeat/.ghosts-renderer`. Stay on current branches. Checkpoint38cdcc72 preserves R4/R5 before changes.

## Decision and next product check

R5 is visibly broken: right rear thigh hole, claw hands and candy-wrapper wrists. Numeric silhouette success cannot approve a broken body. Build a clean neutral character, give it a real hierarchical skeleton and weights, then pose it through bone rotations. Do not retrofit another shape correction onto the old16 independent affine boxes. Inspect every iteration in front/side/back/three-quarter views BEFORE scoring. Repair visible defects first. Original0.90 targets remain, but visual soundness comes first.

Use existing FLUX/TRELLIS reference views and cleaned geometry where useful; hand-model simple clean hands/body regions instead of preserving broken reconstruction. No new generation is required. Shipping path NEVER calls nvdiffrast. Keep all prior artifacts immutable.

## Executable slices

1. **IN PROGRESS — clean neutral body and standard rig.** Ordinary artist worker owns a NEW `design/ghosts/evidence/round6-standard-001/` and new R6 Blender helper. Clean watertight unisex T-pose (A-pose acceptable if needed), proper mitten/simple hands and smooth joint flow. Mesh must be connected, consistently oriented and manifold without open boundary edges or degenerate faces. High retains useful detail; low strictly<6000 triangles/one primitive/zero maps. Use a true hierarchy with spine, shoulders, arm/forearm twist bones, wrists/hands, legs/feet. Skin in the neutral pose. No old16 affine scale deformation. Render and inspect all four views of neutral and posed high/low before handoff. Retain editable Blender source.
2. **IN PROGRESS — real engine standard-skin support.** Independent renderer worker owns only renderer importer/skin/actor support and focused tests. Support hierarchical glTF skin up to32 joints, real inverse binds, correct normals and supplied rotation-only poses, preserving the existing16-bone path and default. No new general live-recording retargeter is required for this isolated concept evaluation. It must honestly describe an authored bone pose, not claim native recorded-motion acceptance.
3. **PENDING — rotation-only Flow/Boxing integration.** Author two static glTF rotation-only clips named `Flow` and `Boxing`; all bone local translations remain rest translations, all scales remain1. No pose mesh edits, per-part scaling or camera/mask changes. An explicit review pose selector drives these clips in the actual production skin renderer. Original tracker/recording bytes and existing runtime driver remain untouched. Body root may use the fixed scene placement, never pose-dependent scaling. Standard rig support is opt-in; protected playable/default untouched.
4. **PENDING — actual multiview inspection and then scoring.** Parent/QA capture neutral, Flow and Boxing in front/side/back/three-quarter, high and low, using actual engine Mesh first. Inspect backs of thighs, both wrists/hands, shoulders/elbows/knees/groin. No hole, tearing, claw shape or collapsed/twisted joint may be waved through by silhouette score. Then reuse original concept masks and fixed camera30deg/[0,1.65,-7] for actual rendered body masks, reporting both poses/LODs honestly. Also exercise Particles/Shader, orbit, pause, mobile and comparison on the real build. Software WebGL is not Quest performance proof.
5. **PENDING — publish and document.** Bsgen remains owner of qualified review/ghosts-r5 update (or R6 page), index preservation and actual installed QA. No private recordings/audio/charts/PBs in bundle. Update README/build instructions/plan/Beads/native rows, commit/push explicit coherent files and verify exact remote heads. Report milestones with actual screenshots to C4. No final/default adoption is implied.

## Shared minimal rig contract

Use Mixamo-style names: `Root,Hips,Spine,Spine1,Spine2,Neck,Head`; each side `Left/RightShoulder,Arm,ArmTwist,ForeArm,ForeArmTwist,Wrist,Hand`; each leg `Left/RightUpLeg,Leg,Foot,ToeBase` (29 joints total). Artist may use helper siblings or serial twist segments as anatomically appropriate, but must publish actual parent/rest matrices early. No finger rig is necessary for a sound mitten. Export one identity mesh, JOINTS_0/WEIGHTS_0 and inverse binds. No texture or compression dependency. Each named static clip contains ONLY quaternion rotation channels; exported glTF node local rotations are authoritative, avoiding a parallel pose convention. Both meshes share exact hierarchy, rest binds and poses. Agree any necessary contract correction between workers before output, without inventing a custom animation framework.

## Owners, lanes and boundaries

- Artist worker: neutral mesh, standard rig, weights, authored poses, CPU topology and Blender multiview inspection; Spark-B only one CPU Blender workload after current claim/lane/memory verification. C4 claim14933e47ae114fcb9a5479bca18a7c0a, cap110GiB/no swap; stop hostused>=102GiB or available<8GiB. No model run/install.
- Renderer worker: `.ghosts-renderer` source and focused importer/palette tests; no artist assets, assembly UI or publication.
- Lead: common contract, assembly integration, real-engine screenshots/scoring, resource coordination and C4 reporting. C4 standing Spark-C claimf54952b6c61c43f79c91ed2b1958f83a, CPU0–7/8GiB/no swap/one browser, coordinate with bsgen; stop/independently check own processes/profiles/ports each run. Claims remain C4's.
- Bsgen: existing website ownership only. No independent-role transfer.

## Acceptance and design truth

Native acceptance owner remains this Lead session. Retain historical R4/R5 rows/results and0.90 concept rows. Add R6 rows for neutral topology, standard hierarchy/rotation-only clips, multiview visual soundness, actual engine/styles and installed review; do not relabel R5 evidence as R6. R6 explicitly supersedes the old16-affine-body constraint. This is a character-art/rig correction, not a new UI design: preserve existing review controls/layout and concept references; no unsolicited UI additions. Screenshot-backed visual inspection is required, but no invented pixel golden for an unprovided T-pose. Original concept masks remain design truth for later silhouette scoring. A functional UI pass is not body acceptance.

## Current result / exact continuation

Plan created; new R6 work starts from clean pushed38cdcc72. R5 remains preserved and public until an actually sound replacement passes its relevant checks. Next: launch the clean-body/rig artist and independent standard-skin renderer worker, integrate their first real outputs, inspect the actual affected build early. Do not repeat the abandoned R5 axis tuning.
