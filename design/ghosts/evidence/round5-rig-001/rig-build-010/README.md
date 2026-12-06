#010 anatomy candidate — ready for unchanged GPU measurement

This is one physical sculpt pass from009, not an adopted model or a silhouette pass. Use `high.glb` and `low.glb` together for the parent's next private review. All earlier trials remain unchanged. The actual production WebGL scores are still pending.

## What changed

- Existing fingers curl toward their actual inward-facing palms; thumbs fold across the fingers. The distal palm geometry turns90 degrees to align the finger row with the unchanged native hilt axis. This is a rest-mesh change, not a bone/tool quaternion change. Pronation is spread through the distal forearm to avoid a sharp wrist twist. Actual hand side closeups show the curled grip opening; low-resolution finger spacing remains visibly separated from the front.
- Distal forefeet shorten20% from the ball at rest Z=-.10. Heels and floor Y are not translated. No ankle yaw or foot-root adjustment is applied.
- Rounded posterior-medial calf bellies gain up to.040WU, with smooth falloff between Y=.18 and.69. Posterior-medial adductor bellies gain up to.035WU between Y=.78 and1.20. These are directed muscle-volume sculpts, not global limb-radius scales.
- Two bounded local smoothing passes relax the observed shoulder/elbow surface and skin-weight ridges. Other skin weights are unchanged. This does not eliminate the existing bent-arm folds.

The same operation is applied to high and low. No remesh, new topology, image warp, pose/profile search or generation is used. The accepted pelvis core and all head/neck vertices remain exactly009; no explicit genital feature is introduced.

## Delivered and verified

| Asset | Vertices | Triangles | Bytes |
|---|---:|---:|---:|
| high.glb |75,466|150,178|5,128,272|
| low.glb |2,982|5,990|172,760|

Both pass the existing actual renderer importer/full-rig validator. Each has one body primitive and zero maps. Canonical16 sibling binds/IBMs and all indices are exactly009. High retains Uint32 indices. Changed vertices:30,061 high /1,200 low. Skin changes are limited to6,609 high /315 low arm-join vertices; no non-arm skin changes. All neutral pelvis-core vertices and head/neck vertices are unchanged.

Actual fixed-native-palette lowest foot Y is between-.000813 and+.003672WU across both assets and Flow/Boxing. No floor adjustment was made. Low ankle-section axis proxies remain within.00530/.00405WU of the canonical axes; sole PCA yaw is+.444/-.411 degrees after forefoot shortening. These are surface proxies, not certified internal joint landmarks. Native palette still equals the retained actual uploaded palette exactly.

See `rig-validation.json`, `preservation-anatomy.json`, `foot-axis.json` and `build.json`. Compile and whitespace checks pass.

## Actual images and known limits

Inspected high/low rest front04 and side02, all high/low Flow/Boxing front and side clays, and four low grip closeups. All eight rest azimuths per asset are retained. The posed camera and palettes are unchanged from009. Grip closeups are geometry inspection only, not acceptance cameras.

Shorter feet and fuller calf/adductor volumes are visible. The wrist repair removes the new stretched sheet seen in the first implementation. Source finger separation still gives a blocky, separated-knuckle outline from some views; tool-contact/readability needs the parent's actual GPU review. Existing groin/glute joins and shoulder/elbow/back folds remain, particularly in Boxing. The high mesh retains raw holes/pits and seams. This pass does not claim final anatomy, motion or.90 silhouette acceptance.

The initial implementation is retained separately as `rig-build-010-initial-wrist`; it is not the review pair. It exposed a measured3.35x wrist-edge stretch, repaired by spreading the same pronation along the distal forearm. No foot, muscle, curl or pose parameter search followed.

## Reproduction and scope

Run `scripts/ghosts-r5-anatomy-blender.py` with the existing rig helper,009/rig.blend, canonical template.json, retained after009.json palettes and a NEW output directory. `run-script.py` here is the executed copy. Blender4.0.2 ran CPU-only in the pinned image with the existing watchdog,110GiB cap, zero container swap,102GiB-used/8GiB-available stops and900s timeout. Logs and the editable `rig.blend` are retained here. Spark-B lane is now free.

Bead: aerobeat-web-assembly-xhm7d, under6xko0. Checkpoint before edits: a71958a0. No native SDK/runtime/fixture/camera/mask/target/default/public-UI/capture/contact/motion source edits, browser/GPU/model/install, staging, commit or publish.
