# Modeled-pair handoff: actual002 forearm reconstruction

Execution Bead: `aerobeat-web-assembly-yddvd.13.27`.
Native actor/assignee: `7cec1a6d-9ee3-4468-a9ff-6668df8509fe`.
Parent checkpoint CODE GO: `bc7ac432564bc73ff50e06ed049f98bfa7cf9681`.
December 8, 2026. One actual B candidate only. ART remains pending.

## What actually changed

The forearm is now a new neutral oval-envelope surface rather than the previous bell-shaped contraction. The previous waist is filled into a continuous narrowing profile. Both vertical thickness (Y) and depth (Z) are reconstructed. The center trajectory uses a constrained cubic curve so a scan-derived endpoint slope cannot bow the shaft.

The editable input was equipment/taper002 `character.blend`, not011 or a posed mesh. X coordinates, topology, vertex order, weights and hand geometry stay unchanged. Position edits begin beyond the existing proximal forearm crest at absolute X0.94 and continue to the actual unchanged hand seams, without the former20mm collar exclusion. HIGH removes interior scan radial noise; LOW retains its sparse angular sampling while replacing the longitudinal envelope and center. No rig/pose/weight changes were made.

Changed vertices: HIGH2774 (left1409/right1365), LOW118 (59/59). Largest offsets: HIGH left0.0300817292/right0.0425055589; LOW left0.0278226138/right0.0382416116, in existing model units. These are not world-meter claims.

Source: `scripts/ghosts-r7-forearm-remodel.py`, SHA256 `070272fda5441b762d2e6c8669c5dc38283eb4b3e5b6fa9282974b55357cf099`.
The executed-source copy is byte-identical. `source.diff` records the new producer against an empty file. Existing taper source and all earlier artifacts were read-only. The producer reuses the existing surface-section helper, exporter, complete raw preservation checker and four-view renderer. No new general framework or scorer was added.

## Exact delivered identities

All files below are in `actual/`.

| File | Bytes | SHA256 |
| --- | ---: | --- |
| character.blend |11799900|774d4160275920e5e9b4335ce00647907d34035b5be42143f34cac7a4bdf4e1c|
| high.glb |5876688|fa604086bb794e1710b9266350d3239fb7320ebe55c451c7e9a36c682b44fbe3|
| low.glb |334516|7a7e7935f281c7c039e2c3064836a735ccc15b43f874e07129c93cab3d5b65b8|
| rig-contract.json |50159|378dde142a64bc2a7970c2e31855ea27f82354a8ab373fd3606213795798f195|

002 inputs: blend `bbd84c9d20c3673847d79e07d059058446ab14fe9fcd7353f931453f1e46d16d`; HIGH `937428a055cbd3d6749db473d118daeb32c9a0007bdee85cae4b6d20ee9f1757`; LOW `0ce0769c859bd76b885aa46c42c9ce64d784dfe9aacc1d8cdb982768200b6047`.

## Actual preservation checks

Native export returned0, and the existing pair validator passed. HIGH56044 vertices/112084 triangles; LOW2756 vertices/5508 triangles. Both retain31 named joints and the existing32-matrix renderer contract. Maximum4 influences, weight-sum error HIGH1.42027e-7/LOW1.26660e-7. No zero-area triangles were found in the actual neutral exports at squared-cross-product threshold1e-20.

The native checker verified:

- Actual exported positions equal the producer's Float32 reconstruction exactly.
- Every base position outside the named forearm mask equals002 exactly.
- Indices, JOINTS_0, WEIGHTS_0 and inverse-bind accessor payloads equal002 byte for byte.
- Nodes, skins and rest structure equal002 JSON exactly.
- Entire dense grip and fist POSITION morph payloads equal002 byte for byte.
- Entire Flow and Boxing animation JSON equals002, including calibrated root placement/extras. All31 channels per clip and every input/output sampler payload equal002 byte for byte.
- Actual loaded Blender mesh topology, weights, groups and materials stayed unchanged. Equal neutral offsets were applied to Basis/grip/fist only where the original morph delta was zero.

A separate local read of the actual exports reconfirmed full animation JSON equality and all actual hand-side base positions unchanged. There are364/356 HIGH and242/240 LOW rows at or beyond the left/right seam inside the hand region; all are exact002.

Root placements are unchanged: Neutral `[0,0,0]`, Flow `[0,-0.1454388052225113,0]`, Boxing `[0,-0.08767342567443848,0]`.

### Fresh normals: explicitly not byte-preserved

| LOD / stream | Changed rows | Outside position mask | Largest vector delta |
| --- | ---: | ---: | ---: |
| HIGH base NORMAL |3085|311|1.31740749|
| HIGH grip NORMAL |1022|105|0.0000957353|
| HIGH fist NORMAL |1024|107|0.0001633751|
| LOW base NORMAL |184|66|0.26532996|
| LOW grip NORMAL |67|23|0.0000001999|
| LOW fist NORMAL |67|23|0.0000001999|

Fresh base normals include the unchanged hand seam rows: HIGH78 left/74 right and LOW17 left/16 right. Positions, fingers/thumb, morph POSITION deltas and weights on those rows did not change. Neighboring normals change when their adjacent forearm faces change. This is not a claim that every non-forearm NORMAL is frozen.

## Actual contour, hand boundary and tangent checks

The exact seam planes remain left X+1.300137 and right X-1.290137. All seam vertices are fixed. No seam moved and no topology was replaced. Hand triangles at/beyond the cut retain their exact002 positions and topology.

Affected triangles cross the position mask's proximal edge. Their actual absolute-X ranges are HIGH left0.888999999–1.300137043/right0.867999971–1.290137053, LOW left0.828362048–1.300137043/right0.802594900–1.290137053. Thus the continuous surface in the elbow neighborhood can change proximal to0.94 even though all vertices at/below0.94 are exact. This is the necessary boundary disclosure for retained coarse topology, not a claim of a continuously frozen proximal collar.

The original HIGH left Y diameter narrows to0.123795 near1.180091 then widens to0.132981 near1.280129. The delivered actual HIGH left narrows instead through0.153993,0.146296,0.138517,0.132853,0.129517,0.126912,0.126063 to0.126000 at its unchanged seam. Corresponding Z diameters are0.154188,0.146047,0.139198,0.133236,0.128679,0.125923,0.124911,0.124137. These are actual triangle/plane intersections, not intended radius constants.

Other actual distal sections (Y/Z diameter):

| LOD/side | First distal station | Intermediate |10mm before seam | Seam |
| --- | --- | --- | --- | --- |
| HIGH right |absX1.173425:0.152718/0.156485|1.231781:0.127741/0.134809|1.280137:0.119221/0.126326|1.290137:0.119000/0.126000|
| LOW left |1.180091:0.153554/0.155746|1.240114:0.136305/0.141252|1.290137:0.123327/0.128348|1.300137:0.120984/0.128522|
| LOW right |1.173425:0.147254/0.156943|1.231781:0.126265/0.139108|1.280137:0.115454/0.130340|1.290137:0.114100/0.129548|

LOW left retains a small0.000174 depth re-expansion in the last10mm because of its coarse triangulation and immutable seam. It is much smaller than the rejected002 waist, but it means strict mathematical monotonicity of every final surface section is NOT claimed.

The seam is position-continuous, not certified C1/tangent-perfect. Finite-difference tangent changes across10mm each side, in degrees (Ymin/Ymax/Zmin/Zmax):

- HIGH left:1.0469/1.0717/1.9029/2.2607.
- HIGH right:9.5575/8.7805/0.3842/2.0879.
- LOW left:2.3816/11.1407/2.5167/7.3631.
- LOW right:8.3601/5.0982/14.2618/7.2713.

These are coarse silhouette-bound slopes, not per-edge differential curvature. They disclose remaining seam asymmetry rather than asserting perfect tangency. Actual dense before/after sections and center trajectories are in `actual/build.json` under reconstruction and preservation.exportedMask. The neutral side camera is end-on to the arm and was NOT used alone to certify longitudinal depth; actual Z sections and the posed/three-quarter views provide that evidence.

##24 native images personally opened

Every original below was opened directly with read_image, not only a contact sheet:

- high-neutral-front.png, high-neutral-side.png, high-neutral-back.png, high-neutral-threequarter.png.
- low-neutral-front.png, low-neutral-side.png, low-neutral-back.png, low-neutral-threequarter.png.
- high-flow-front.png, high-flow-side.png, high-flow-back.png, high-flow-threequarter.png.
- low-flow-front.png, low-flow-side.png, low-flow-back.png, low-flow-threequarter.png.
- high-boxing-front.png, high-boxing-side.png, high-boxing-back.png, high-boxing-threequarter.png.
- low-boxing-front.png, low-boxing-side.png, low-boxing-back.png, low-boxing-threequarter.png.

Neutral and Flow show a smoother narrowing forearm without the previous prominent distal waist. Hands remain the same authored open/grip/fist shapes. No new visible hand hole or detached seam was observed.

**Visible residual reported to parent before any additional run:** Boxing retains longitudinal proximal/elbow creasing in HIGH and angular elbow faceting in LOW. Directly opened002 high-boxing-threequarter.png and low-boxing-threequarter.png also show these defects; this is not evidence of a newly repaired bend. Weights/poses were deliberately preserved. LOW also retains existing unrelated knee shading/crease artifacts. No second native candidate or unauthorized rig/weight/body repair was attempted.

These are plain native model views, not actual game-equipment fitting, production-renderer acceptance, hidden-contact verification, critic agreement or Derrick's art acceptance. Parent decides whether residuals permit the gear lane to proceed.

## Actual B controls and physical return

Fresh registry reads occurred at14:44 and14:48ET, using the retained standing B claim14933e47ae114fcb9a5479bca18a7c0a. No claim/release was performed. SSH to the unqualified short hostname timed out before any workload; registry-qualified dgx-spark-b.tail613fcb.ts.net succeeded and verified actual hostname, clock, input hashes, free disk/memory, empty containers/GPU and listening ports. Precall available disk2715551535104 bytes, available memory123532148736 bytes. No local or C fallback.

The new launcher admitted one native call only after14:45ET. Start14:49:03ET; completed/physically returned14:50:08ET. Native exit0; systemd service64.038s. CPU0–7 on all sampled TIDs,32GiB hard limits/no swap at native and Docker cgroups, GPU hidden,270s watchdog/300s service. ForeignCPU8–15 and existing ports were not altered.

`physical-return.json`:56 observedTIDs,431 active native/Docker samples; all contained; no live observed TIDs, remaining cgroups, container, GPU PIDs; MainPID0. Peak observed Docker memory387211264 bytes; native wrapper17788928 bytes. Host minimum available123046490112 bytes; maximum used7616675840 bytes.

A live process-group snapshot identified3574665 and3574680. At14:51:01ET, `physical-return-groups.json` confirmed both groups empty, no owned command remains, and listening ports exactly match the precall snapshot. Claims stay retained. Remote inputs/results intentionally retained for the parent.

## Handoff boundary

Modeled pair and editable source are ready for parent's inspection with the residuals above. No gear sockets, production UI, SDK, scores, scoring camera, defaults, publication, parent docs, commits or pushes were changed by this worker. This execution handoff does not release the equipment lane by itself and does not close ART acceptance.
