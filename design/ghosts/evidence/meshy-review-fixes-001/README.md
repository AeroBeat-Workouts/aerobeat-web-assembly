# Equipment review corrections — early body integration candidate

**Not art acceptance. Not an installed-game or Quest pass.** Saber/glove/gear fitting and the full critic loop remain in progress under Bead v46kl.

## Working body slice

`fitted/ghost-{male,female}-meshy-001.glb` keeps the original nude base,4000 triangles and31-joint rig. It adds two initially-zero shape keys, `grip` and `fist`, with dense POSITION and NORMAL targets. Existing rest binds and separate garments are preserved. Do not add clothes to the base texture.

`fitted/source/ghost-{male,female}-grip-fist.blend` is the editable source for each body. These small libraries contain a scene with that body, its armature and morphs, not the large untouched glove reference.

A first female thumb transform visibly sheared the index/web. The controlled diagnosis and before/after renders are in `hand-morph-debug.md`. Removing that extra transform removed the large flap. The remaining angular finger shapes still need fitted-prop inspection and fresh art review; they are not a final visual pass.

## Checks actually run

- Export contracts: PASS both bodies,4000triangles,31joints, exactly grip/fist, zero weights, dense POSITION/NORMAL accessors, regenerated clothing-coverage groups and standard-v1 marker.
- Renderer owner ox93x independently checked both actual GLBs: import/rest binds/morphs PASS; old garments' bind matrices still match within1e-4.
- Its recorded-retarget component review ran in real Brave with IWER, flat and XR, Flow and Boxing, with no runtime errors. Evidence is in the sibling renderer repo, `docs/evidence/ghost-equip-ox93x-fix001-{male,female}/`, renderer ccbf518.
- **That is component review using IWER-scripted recordings, not genuine human motions or the real installed game.** The stills show crossed legs and misaligned legacy proxy gear. No natural-pose, hand/prop-contact or physical-device pass is claimed.

## Authoring

One persistent Blender4.0.2 session runs on assigned Spark-B, CPUs8–11, four CPU threads, max24GB, no GPU. Workdir `/home/derrick/aerobeat-solo-equipment-001`; managed unit `aerobeat-v46kl-bpy`. `tools/start-v46kl.sh` manages the server. Source helpers and inputs come from the unchanged `../meshy-remesh-001/` snapshot9eb6650b.

Run queue jobs sequentially in the persistent session: `probe_rest.py`, `shape_hands.py`, `export_bodies.py`, then `source_snapshot.py`. The probe initializes BODIES/BASE_WORLD; shape work uses immutable rest positions and does not modify the base. `debug_hand_curl.py` is diagnostic only and removes its temporary target. `inspect_hands.py` does not modify the model.

The approved plan and C6/C7 installed acceptance rows remain owned by the menu-integration plan and audit Lead839aed8b. This folder does not create a second acceptance tracker.
