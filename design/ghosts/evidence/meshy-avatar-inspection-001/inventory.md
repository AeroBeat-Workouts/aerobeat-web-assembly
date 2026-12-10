# Complete incoming GLB inventory — planning facts only

**12 files, 12 unique SHA-256 hashes; no duplicate aliases.** All are static, unrigged triangle meshes. Inventory totals are **15,460,654 triangles**, **8,276,101 exported POSITION entries**, and **559,254,908 file bytes**. These are sums across separate source assets, not a composed scene or measured per-frame workload.

Source directory: `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209`.

The recursive `*.glb` file list was unchanged at completion. Every file's full SHA-256, size and nanosecond mtime was reread after all inspection reads and matched. All source GLBs remain unchanged. Full hashes, exact min/max bounds, map bytes and shared structural facts are in `inventory.json`; shared facts there apply explicitly to every asset rather than being repeated twelve times.

## Actual counts and bounds

Bounds below are **POSITION accessor metadata**, transformed through active-scene nodes (all identity). Inventory did not rescan every vertex. Extents are XYZ in exported units, not calibrated dimensions.

| Exact file basename | Triangles | Exported vertices | File bytes | XYZ extent (rounded) |
| --- | ---: | ---: | ---: | --- |
| AeroBeat-Boxing-Glove.glb | 1,506,386 | 823,632 | 56,243,512 | 1.057713 / 1.902409 / 1.048179 |
| AeroBeat-Female-Avatar-Shirt.glb | 1,259,308 | 661,804 | 45,434,808 | 1.404047 / 1.903269 / 0.786079 |
| AeroBeat-Female-Avatar-Shoes.glb | 1,212,908 | 657,845 | 44,921,300 | 1.902142 / 0.948714 / 0.720470 |
| AeroBeat-Female-Avatar-Shorts.glb | 1,921,800 | 1,015,807 | 64,230,136 | 1.902500 / 1.245530 / 1.013314 |
| AeroBeat-Female-Avatar.glb | 460,274 | 253,614 | 19,689,452 | 1.727055 / 1.902235 / 0.391575 |
| AeroBeat-Flow-Sword.glb | 166,464 | 94,315 | 15,222,040 | 0.197474 / 1.903273 / 0.133012 |
| AeroBeat-Headgear.glb | 3,412,086 | 1,837,069 | 112,936,072 | 1.460644 / 1.902903 / 1.586930 |
| AeroBeat-Kneepad.glb | 12,600 | 10,544 | 9,615,724 | 0.610840 / 0.949708 / 0.770996 |
| AeroBeat-Male-Avatar-Shirt.glb | 1,666,082 | 878,759 | 56,128,928 | 1.794969 / 1.902099 / 0.828881 |
| AeroBeat-Male-Avatar-Shoes.glb | 1,194,186 | 650,302 | 44,177,244 | 1.902887 / 0.921899 / 0.755863 |
| AeroBeat-Male-Avatar-Shorts.glb | 2,209,358 | 1,155,256 | 72,668,176 | 1.903341 / 1.398310 / 1.066464 |
| Avatar-Male-Avatar.glb | 439,202 | 237,154 | 17,987,516 | 1.642219 / 1.902229 / 0.323020 |

Every file has **one scene, one identity-transform node, one mesh, one primitive and one material**, with one active mesh-node instance. Thus per-mesh triangle sum equals active-scene instanced triangle count for every current file. No hidden extra node instances inflate these counts.

Counting is mode-aware: TRIANGLES (mode4) count/3; TRIANGLE_STRIP/FAN (5/6) max(count−2,0); point/line modes0–3 contribute zero triangles. All actual files are indexed **mode4**, with uint32 index streams. The inventory count does not silently substitute vertex count for triangle count. A strip/fan count would retain degenerate draw triangles; none occurs here. Index values and geometric degeneracy were not rescanned for this broad inventory.

## Rig, axes and maps

- **Every file has zero skins, joint nodes, JOINTS/WEIGHTS attributes, animations and morph targets.** All primitives have POSITION, NORMAL and UV0 only. No supplied tangent attributes. No source is already a runtime31-joint character or a shared weighted outfit layer.
- glTF convention is right-handed, +Y up, linear units metres; this does not supply physical calibration or anatomical-facing labels. A longest-X shoe/shorts box is not evidence of a rotated skeleton. Detailed male/garment pose readings remain in `inspection.md` and the diagnostic PNG; this inventory makes no new pose/render judgment.
- Eleven assets have a largest dimension near1.9; the knee-pad's largest dimension is near0.95. This is compatible with export normalization at differing scales, **not proof of a generation setting or shared registration**. Do not fit by file names or unit assumptions.
- All **36 embedded images fully decoded** with Pillow. Every image is **2048×2048 RGB**, with no alpha channel. Per file: image0/base color is JPEG, image1/metallic-roughness PNG, image2/normal PNG; **the knee-pad alone uses JPEG for all three**. Each material's actual texture bindings were checked against this order.
- Encoded images total **108,863,649 bytes**. The whole inventory's36 RGB base-level maps would be432MiB decoded; if all became RGBA8 with full mip chains, arithmetic is about768MiB. These are aggregate planning estimates, **not measured GPU allocation or an assertion all assets load together**. Compression/streaming/atlas and per-layer budgets are the parent's decision.

## Validation, limits and next step

Executed successfully, exit0:

```sh
python3 design/ghosts/evidence/meshy-avatar-inspection-001/inventory_readonly.py
```

The small companion script emits detailed JSON to stdout, without writing anything. It uses only stdlib/Pillow,100-second CPU and1GiB address-space ceilings. It checks GLB2 header lengths/chunk extents, mode-aware sums, active node instancing, metadata bounds and every embedded image's full decode. It groups equal SHA hashes, then repeats all12 full source fingerprints and size/mtime measurements after the batch. No aliases were present. A final independent check validated the compact saved JSON against all12 source hashes, bytes, counts, metadata bounds, node/material structure and map bindings/lengths. Companion syntax passed.

**No whole-inventory topology pass** was run. Existing detailed male/shirt/shorts topology remains in `inspection.json`/`inspection.md`, and the earlier knee-pad benchmark remains intact. No live foreign scripts or saber cleanup work were inspected or duplicated. No alignment, cleanup, asset export, rig/weights, API, generation, Blender, install, Spark or commits occurred. No visual/model/game/physical-calibration approval follows.

**Parent next:** use these measured source costs to set target budgets, required cleanup, order, shared31-joint base/outfit registration and weights-transfer/hide-mask plan. The headgear is the largest raw source at3.41million triangles; that is an inventory fact, not an assigned cleanup priority. Actual modifications wait for approval and the designated asset owner. Existing Bead `aerobeat-web-assembly-2qc9i.1` remains open for parent acceptance; no extra ledger was created.
