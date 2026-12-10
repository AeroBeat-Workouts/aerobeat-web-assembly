# Supplied male avatar: read-only binary inspection

Detailed subreport supporting native row `meshy-inventory.inspection`; Bead `aerobeat-web-assembly-2qc9i.1`, claimed as `avatar-male-inspector`. Inspection only. No model generation, asset conversion, rigging or runtime approval. Derrick's stop on ghost turntable generation remains respected.

## Source and scope

Source: `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/Avatar-Male-Avatar.glb` (original supplied name AeroBeat-Male-Avatar.glb).

Actual length and header-declared length: **17,987,516 bytes**. Magic `glTF`, version 2. Full SHA-256: **f89f667afc5d58f2a7cf44e6208809b4421f4cddb0b461c216e8dc8e2c18d53a**, matching C4's supplied prefix. Initial stat stayed stable while reading. Final validation and geometry measurements are recorded below and in `inspection.json`.

Only this report, its JSON facts, `inspect_readonly.py` and `pose-projections.png` are owned outputs. The current script reads a supplied source and emits facts to stdout without writing files. A separate bounded Pillow projection command created the diagnostic PNG. It uses stdlib/Pillow, a 100-second CPU ceiling and a 1.5GiB address-space ceiling. No Blender, installation, APIs, credentials, Spark, mesh exports, model changes, commits or peer messages.

## Geometry, axes and transform

The file contains one scene, one node, one mesh, one triangle primitive and one material. The node has an explicit identity matrix: no encoded rotation, scale or translation. POSITION, NORMAL and TEXCOORD_0 have **237,154 exported entries** each. Indices are **1,317,606 uint32 values**, representing **439,202 triangles**. Triangle export alone does not establish the generator's requested topology or polygon target.

| Axis | Actual minimum | Actual maximum | Extent |
| --- | ---: | ---: | ---: |
| X | -0.8215569854 | 0.8206620216 | 1.6422190070 |
| Y | -0.9517059922 | 0.9505230188 | 1.9022290111 |
| Z | -0.1610769928 | 0.1619430035 | 0.3230199963 |

Y is the longest dimension and Z the shallowest. The origin is approximately at the bounds' centre, not at the feet. glTF convention is right-handed with +Y up and linear units metres. **The near-1.9-unit height is not independently calibrated human stature**. Anatomical orientation must be qualified from the diagnostic geometry, not inferred from the file name or convention alone.

## Skeleton, attributes and animation

**No skin, skeleton hierarchy, joint nodes, JOINTS_n, WEIGHTS_n, animation clips or morph targets are present.** There is no inverse-bind matrix accessor and no skin on the mesh node. This is a static rest-shape mesh, not a ready-to-retarget character. Calling its geometry a T-pose does not supply a skeletal rest/bind pose.

Attributes are float32 POSITION VEC3, NORMAL VEC3 and TEXCOORD_0 VEC2. No TANGENT stream, vertex colors or second UV set. The single primitive does not provide independent clothing/material subsets or outfit swapping metadata; whether an outfit is visually represented is a separate reference/render question for the parent.

## Actual material and textures

Explicit material: baseColorFactor `[1,1,1,1]`; metallicFactor `1`; roughnessFactor `1`; baseColorTexture index0/UV0; metallicRoughnessTexture index1/UV0; normalTexture index2/UV0; alphaMode `OPAQUE`; doubleSided `true`. All three samplers explicitly use LINEAR magnification, LINEAR_MIPMAP_LINEAR minification, and REPEAT in both UV directions.

Normal scale is omitted (glTF default 1), as are emissiveFactor (default black), emissiveTexture and occlusionTexture. No material extensions are declared. A texture's red channel is not ambient occlusion unless wired as occlusionTexture. Metallic uses the blue channel multiplied by its factor, roughness the green channel: **factors of 1 do not imply every surface is fully metallic or fully rough**. Base color is sRGB; normal and metallic/roughness maps are data. No supplied tangents means the consuming renderer's normal-map tangent handling needs separate confirmation.

## Known versus unknown generation settings

The only exporter identification is `pygltflib@v1.16.5`, with glTF asset version `2.0`. This is not a Meshy model version. No task ID, Meshy model version, requested target count, UI route, prompt, seed, input count, generation quality preset or postprocessing history is recoverable from the file. PBR presence and output texture dimensions are observed results, not proof of the request switches that produced them. No API experiment is proposed or authorized by this report.

## Diagnostic results and limits

### Pose/orientation reading from the actual mesh

The supplied `pose-projections.png` was opened and inspected. Its three flat silhouettes project the actual unchanged triangles onto XY, ZY and XZ. They are not generated reference art, a turntable, a textured render or an approval board. Each panel is fitted independently; compare axes and shape, not cross-panel pixel size. There is no depth shading or visibility ordering.

The XY silhouette has a head above the torso, separated downward legs and near-horizontal lateral arms: **a T-like static pose, not the lowered-arm A-pose**. Hands sit slightly lower than the shoulder line; no exact joint-angle or perfectly straight skeletal T-pose is certified. The ZY profile shows nose/chest and toe tips toward positive Z (right in that panel), supporting **likely anatomical forward +Z**, with +Y up and lateral extent along X. The XZ projection supports outstretched hands and forward feet. These are qualified anatomical readings from silhouettes, not encoded orientation labels. Palm/finger local axes, left/right skeletal naming, deformation suitability and precise joint centres are not established.

### Topology and degeneracy

| Metric | Exported indices | Exact-position welded |
| --- | ---: | ---: |
| Used vertices | 237,154 | 219,603 |
| Unused vertices | 0 | 0 |
| Unique undirected edges | 676,138 | 658,803 |
| Boundary edges (one incident triangle) | 34,670 | **0** |
| Nonmanifold edges (>2 incident triangles) | 0 | **0** |
| Inconsistent winding at two-face edges | 0 | **0** |
| Vertex-connected components | 220 | **1** |
| Repeated-index triangles | 0 | 0 |
| Duplicate unordered triangles (excess copies) | 0 | 0 |

The indexed largest component has 15,771 triangles and the smallest 31. Its boundaries comprise 222 simple cycles. Exact welding merges bit-identical XYZ positions only, without changing any source bytes or using a tolerance. All **439,202 triangles** then belong to one component; Euler V−E+F = **2**. In this limited exact-position edge test, the surface is closed with consistent adjacent winding. This is **not** a broad watertightness/manifoldness, self-intersection or game-readiness certificate.

A render vertex also carries UV and normal data. Coincident positions with differing UVs/normals often require separate export vertices. The collapse of index boundaries/components under position welding is consistent with attribute seams, not 220 physical objects or holes. The test does not establish the cause of every split. Exact welding can join intentionally separate coincident surfaces and misses nearly coincident points. Vertex manifoldness, self-intersections, interior surfaces, coincident overlapping sheets and collision quality were not tested.

No nonfinite POSITION, NORMAL or UV values. No exactly zero-area triangles. Triangle areas range **6.4848277e−8 to 3.6134617e−5** squared exported units; no arbitrary epsilon sliver threshold was used. Normal lengths range **0.999999914–1.000000123**. UV bounds are U **0.000243999995–0.998291015625**, V **0.005127012730–0.999755978584**. UV coverage, overlap, distortion and seam quality were not evaluated.

### Fully decoded embedded maps

| Role | Stored image | Mode | Dimensions | Bytes |
| --- | --- | --- | ---: | ---: |
| Base color | JPEG | RGB | 2048×2048 | 1,951,204 |
| Metallic-roughness | PNG | RGB | 2048×2048 | 813,340 |
| Normal | PNG | RGB | 2048×2048 | 2,361,265 |

All images are embedded, have no alpha channel and were fully decoded with Pillow. Encoded images total **5,125,809 bytes**; geometry views total **12,859,352 bytes**. There are no external image/buffer references. The BIN chunk includes padding.

Metallic-roughness red is constant 255 but **not wired as AO**. Green ranges 32–124/255, mean **86.66465/255 ≈0.33986 roughness**. Blue ranges 0–98/255, mean **0.0036466/255 ≈0.00001430 metallic**. Thus texture-space coverage is overwhelmingly nonmetallic despite metallicFactor 1. These are whole-atlas statistics including padding, not visible-area-weighted measurements. Normal RGB ranges are R106–145, G107–146, B253–255, consistent with comparatively subtle tangent-space perturbations, not proof of correct rendering.

Three RGB base-level decoded maps are 36MiB; an engine selecting RGBA8 would use 48MiB before mipmaps, approximately 64MiB with a full mip chain. This is arithmetic, not measured GPU memory; PNG/JPEG encoding is not GPU block compression. Runtime map/LOD budgets and the compatible31-joint contract belong to the parent's proposal.

## Validation and handoff

Executed successfully (exit 0):

```sh
python3 design/ghosts/evidence/meshy-avatar-inspection-001/inspect_readonly.py
```

The repeatable script asserts GLB magic/version/declared length, aligned complete chunks, buffer/view/accessor extents, matching attribute counts, in-range indices, triangle divisibility, and actual POSITION bounds equal metadata. It fully decodes all embedded maps and computes undirected edge incidence, directed winding, vertex-union components, duplicate sorted triples and cross-product triangle areas. Source SHA is recomputed at the end and size/mtime rechecked: **unchanged**. Complete script output includes component histograms; the compact JSON retains the decision-relevant facts. The actual diagnostic PNG was inspected after creation.

No game or PBR renderer, skeletal/deformation test, performance check, reference-art fidelity judgment or installed check was performed. Screenshot acceptance is N/A for binary facts; the PNG is diagnostic geometry evidence only. No settings, rig compatibility or human/model approval are inferred.

**Next:** parent combines these static high-detail, unrigged-source facts with its actual runtime31-joint/outfit constraints and original references. Any cleanup, deformation-friendly retopology, weights, outfit separation and export must wait for Derrick's approval and the assigned solo live-Blender owner. The Bead stays open for parent acceptance.

## Added read-only outfit comparison

Both new garments were inspected with the same parser method, adapted to packed edge sorting and on-demand accessor reads to avoid large Python object graphs. **The inputs were larger, not smaller than the body**: shirt1.67million triangles and shorts2.21million. Both completed within the existing100-second CPU/1.5GiB address-space ceilings, with no added tools or heavy service. Exact source paths:

- `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/AeroBeat-Male-Avatar-Shirt.glb`
- `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/AeroBeat-Male-Avatar-Shorts.glb`

| Fact | Shirt | Shorts |
| --- | ---: | ---: |
| File bytes | 56,128,928 | 72,668,176 |
| Triangles | **1,666,082** | **2,209,358** |
| uint32 indices | 4,998,246 | 6,628,074 |
| Exported vertices | 878,759 | 1,155,256 |
| Exact unique XYZ positions | 833,037 | 1,104,677 |
| Scenes/nodes/meshes/primitives/materials | 1 each | 1 each |
| Embedded maps | 3 | 3 |
| Skins/joints/weights/animations/morphs | **none** | **none** |

Full SHA-256:

- Shirt: `c0469d23cd89e422d626c9e949adbf8f30baaf8de6e473a27033ed449a4a7bab`
- Shorts: `76b9eeb5733a6cff2efa166fe4ac1653178c01d1f3be19145bec074ac0205061`

Both are glTF2 with header-declared length equal to actual length; shirt JSON/BIN chunks2300/56,126,600bytes, shorts2304/72,665,844bytes. Both sources have repeated matching SHA and stable size/mtime. All views/accessors and indices pass range checks. One identity node matrix each, POSITION/NORMAL/UV0 only, no tangents or extensions. Same explicit exporter, PBR factors/map bindings/opaque/double-sided/samplers as the body, with no external dependencies or AO map binding.

### Relative size and layout: not already registered

| Bounds / extents XYZ | Shirt | Shorts |
| --- | --- | --- |
| Minimum | (-0.899089,-0.950946,-0.419257) | (-0.951910,-0.705238,-0.534327) |
| Maximum | (0.895880,0.951153,0.409624) | (0.951431,0.693072,0.532137) |
| Extents | **(1.794969,1.902099,0.828881)** | **(1.903341,1.398310,1.066464)** |

The shirt's height **1.902099** nearly equals the entire male body's height **1.902229**. The shorts' width **1.903341** exceeds the male's full T-pose hand-to-hand span **1.642219**. Both garments are centred near their own origin rather than at the body's torso/hip location. Largest dimensions near1.9 for all three are **consistent with independent per-export normalization**, but no normalization request/setting is encoded. These are not drop-in shared-scale, shared-origin layers. A simple direct load at identity will not fit. This inspection does not estimate or apply a registration scale, offset, pose correction or nonuniform warp.

The same diagnostic PNG now has **three rows, 1530×2220**: male, shirt, shorts; each row contains XY/ZY/XZ projected actual triangles. It was opened and inspected. **Every panel is self-fitted, not a registered overlay**; the apparent pixel size is not a relative-size measurement.

The shirt is an upright short-sleeve garment silhouette (+Y up, width along X), with sleeves angled down rather than following the body's near-horizontal T-arms. Its top projection shows a neck/torso aperture. Shorts are upright with waist above two leg tubes; their top projection visibly preserves two through-apertures. Precise front/back sign is not reliably established for the garments from flat silhouettes alone. There are no visible head, hands, full legs or other obvious body fragments in either garment silhouette, and each has only one exact-weld component. **This does not exclude attached/hidden interior body fragments**; no interior visibility or self-intersection analysis was performed. They are not full-body exports in the measured outer silhouettes.

### Garment topology: openings are not automatically defects

| Metric | Shirt indexed / exact weld | Shorts indexed / exact weld |
| --- | ---: | ---: |
| Edges | 2,544,588 / 2,499,123 | 3,364,385 / 3,314,037 |
| Boundary edges | 90,930 / **0** | 100,696 / **0** |
| >2-face edges | 0 / 0 | 0 / 0 |
| Two-face winding inconsistencies | 0 / 0 | 0 / 0 |
| Vertex-connected components | 253 / **1** | 230 / **1** |
| Euler V−E+F, exact weld | **−4** | **−2** |

No unused vertices, repeated-index triangles, indexed duplicate unordered triangles or exactly zero-area triangles. Exact-weld duplicate unordered triangles were not separately checked in the garment parser. Finite positions; near-unit normals (shirt0.999999909–1.000000122, shorts0.999999911–1.000000121). Area ranges: shirt1.7141903e−8–8.7232620e−5; shorts2.9295810e−8–9.2015999e−5. UV bounds are in JSON; no overlap/stretch assessment.

A garment can have intentional neck, sleeve, waist or leg apertures **without boundary edges** when inner and outer surfaces meet around a thickness rim. Shirt Euler−4 is consistent with genus3 if the surface is a connected closed orientable manifold; shorts Euler−2 is consistent with genus2. Those conditional values fit the topology expected of thick shells with four shirt apertures or three shorts apertures, rather than proving those openings need capping. **Do not fill garment openings or UV seams merely to make them solid.** The observed zero exact-weld edge defects does not prove correct lining, thickness, vertex manifoldness or lack of internal intersections. It also does not establish that every intended opening is correctly modelled.

### Garment map decoding

All maps fully decoded, all2048×2048 RGB, no alpha:

| Role | Shirt format / bytes | Shorts format / bytes |
| --- | ---: | ---: |
| Base color | JPEG / 3,039,942 | JPEG / 3,428,243 |
| Metallic-roughness | PNG / 1,244,451 | PNG / 1,422,540 |
| Normal | PNG / 3,728,917 | PNG / 4,334,558 |

Whole-atlas roughness-green means normalized to0–1: shirt≈**0.43734**, shorts≈**0.57276**. Metallic-blue means: shirt≈**0.000001394**, shorts≈**0.00033171**. Red is constant255 but not bound as AO. These are texture-space means, not visible-area-weighted surface properties or a material-fidelity verdict. Each garment carries its own three2k maps, with the same per-layer decoded-memory arithmetic as the body; actual GPU format/allocation and final per-layer budgets belong to the parent.

### Added validation / next step

Both commands completed exit0, using the owned read-only parser:

```sh
python3 design/ghosts/evidence/meshy-avatar-inspection-001/inspect_readonly.py /home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/AeroBeat-Male-Avatar-Shirt.glb
python3 design/ghosts/evidence/meshy-avatar-inspection-001/inspect_readonly.py /home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/AeroBeat-Male-Avatar-Shorts.glb
```

The script now only emits binary facts, including component-size histograms; a separate80-second CPU/700MiB-limited Pillow command appended actual garment projections to the existing PNG. No new output paths or model files were created. All three source GLBs stay unchanged. No alignment, fitting, retopology, weights transfer, hide masks, skeleton changes, asset export, API or generation took place.

**Parent proposal input:** plan explicit garment registration/rest-layout matching before any shared-base-skeleton weights transfer. Keep the intentional apertures. Inspect hidden geometry before claiming no body fragments. Shared skeleton, weight transfer, body-under-clothing hide masks and per-layer budgets remain the parent's proposal, not implemented or approved by this inspection.
