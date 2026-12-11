# Equipment review corrections — integration candidates

**Not final art acceptance. Not an installed-game or physical Quest pass.** Bead v46kl owns the remaining hand repair, gear fits and fresh critic loop. Original Meshy inputs remain untouched in `../meshy-remesh-001/`.

## Bodies

`fitted/ghost-{male,female}-meshy-001.glb` currently keeps the nude base,4000triangles and31-joint rig. Two initially-zero shape keys, `grip` and `fist`, contain dense POSITION/NORMAL targets. Existing rest binds and separate garments remain compatible. `fitted/source/ghost-{male,female}-grip-fist.blend` retains small editable body/rig scenes, not the huge raw glove reference.

The early thumb/index flap was removed (`hand-morph-debug.md`). A fresh40-image critique still rejects flattened/pinched curls and unopposed thumbs. These bodies are NOT approved. The next hand-only repair may use≤5000triangles, approved by C4 December11 at10:42ET and conditional on the existing real Quest performance check. Rest shape,31joints and all other budgets stay unchanged.

## Real props, first fits

`fitted/saber/ghost-{male,female}-{right,left}-saber.glb` and `fitted/gloves/ghost-{male,female}-{right,left}-glove.glb` are actual textured meshes, not proxies. Each has an adjacent small editable `.blend` scene. Their first fits are retained for integration; thumb poke-through is visible and must be fixed in the hand, not hidden with gloves.

- Saber:1755triangles, one mesh/primitive/material,1024RGBA base atlas, emission atlas with strength5 and metallic/roughness atlas. Its1601 opaque hilt/core triangles precede154 translucent outer-blade triangles. The jagged hilt top is cut/capped. Gray text background remains seamless; the canonical wrist-trace01 logo is painted directly into the texture. Source image geometry is in `references/`.
- Gloves:2000triangles each. Original Meshy geometry/UV/PBR are retained; the opposite hand is mirrored with corrected winding/normals. Disc/underside and branding review remain open.
- All eight exports: UV0/NORMAL, no skin/morph, identity object transform, exact rig joint/body tags. Gloves use body scale; sabers equipment scale. Names follow the actual rigs: Right+X, Left−X.
- Saber geometry retains its0.75-unit length. Authoring accounts for the measured equipment/body ratio2.784; previews enlarge about the actual Hand joint. Do not assume equal equipment/body scales or thin the grip to compensate.

## Checks actually run

- Both body export contracts PASS:4000triangles,31joints, exact grip/fist, zero weights, dense POSITION/NORMAL and regenerated coverage groups. Renderer owner independently passes import/rest binds/morphs and old garment binds within1e-4.
- All eight real props independently pass structural checks, including atlas alpha/emission/MR and opaque-first index order. Renderer ox93x imports/composes them, flat and IWER Flow/Boxing, both sexes,0errors and2 equipment draws per mode. See sibling `docs/evidence/ghost-equip-ox93x-props001-{male,female}/`. A renderer morph-update bug exposed by these props was fixed separately in2746a27.
- Renderer13ab599 fixes the old crossed-leg side mapping and continuity regression. The fresh critic withdrew the old stance finding after inspecting newer fix001b images. It did NOT withdraw the hand findings.
- **IWER-scripted component review is not genuine human motion or installed/physical-device acceptance.** Actual game movies, final fitted contact, fresh clean critics and Quest remain pending.

## December11 focused trials — not accepted art

- The actual raw/FIN/API/current comparison is in `inspection/glove-stage-comparison/`. The historical FIN introduced the projecting disc treatment and dirty palm/underside. Current API geometry has seated disc/clean underside; keep its2000triangles. Comparison checkpoint b0e55a1d.
- Canonical glove texture3 removes the clipped old cuff tail and reflects only right-word ink, not leather/trim. See `inspection/glove-branding-pass3/`. Focused static QA inspected all6 views and is clean; refreshed fitted exports remain pending.
- Gear fit3 aligns female crown/chin together and gives rear pad faces clearance around the actual legs. Front caps/rest bodies stay unchanged. See `inspection/gear-fit-pass3-{male,female}/`; static QA inspected all32 views. Pads are clean; both helmets retain a tiny rear crown-flap/hair overlap needing a local correction. This is not motion/game acceptance.
- Hand pivot5 improved stretch but not the pointed web. Y-gate ablation6 failed. Local fairing7 also failed and introduced a new edge-stretch regression. `inspection/hand-pass7-report.json` and palm/three-quarter views record the rejection. `tools/inspect_web_peak.py` localizes actual posed vertices without modifying the scene. Do not export these5K trials or substitute them for the checked4K files.

## Authoring

One persistent Blender4.0.2 session runs on assigned Spark-B, CPUs8–11, four CPU threads, max24GB, no GPU. Workdir `/home/derrick/aerobeat-solo-equipment-001`; managed unit `aerobeat-v46kl-bpy`. Source helpers/inputs come from snapshot9eb6650b.

Body sequence: `probe_rest.py`, `shape_hands.py`, `export_bodies.py`, `source_snapshot.py`. Prop sequence after probe: `inspect_props.py`, `paint_saber_logo.py`, `atlas_saber.py`, `fit_hand_props.py`. Jobs run sequentially in the same session. Atlas UV0 reserves88% for hilt detail; uniform core/blade need only narrow strips. The earlier generic unwrap visibly blurred lettering and was rejected.

The menu-integration plan and audit Lead839aed8b own C6/C7 installed acceptance. This folder does not duplicate their tracker.
