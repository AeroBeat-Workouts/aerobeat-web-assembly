# Derrick's Meshy knee-pad benchmark: binary inspection

Inspection completed December 9, 2026 (America/New_York). Row `turntables003.knee-benchmark`; Bead `aerobeat-web-assembly-q1hna.1`. This is research evidence, **not model, human, game-ready or runtime approval**. C4's report that Derrick's own UI result was spot-on is supplied context, not a visual verdict made here.

## Result

The supplied file is a stable, self-contained GLB with **12,600 triangles, 10,544 exported vertices, one mesh/primitive/material, and three 2048×2048 JPEG PBR maps**. It is a materially richer comparison benchmark than the earlier 1,500/2,000-target trial. Its measured topology is not completely closed: exact-position welding leaves 24 boundary edges, 19 connected components and one inconsistent-winding edge. Do not equate appearance or these counts with game readiness.

Source (read only): `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-meshy-20261209/AeroBeat-Kneepad.glb`.
Original conditioning poster: `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/aerobeat-render-knee-pad.png` (Pillow header: 1448×1086 RGB PNG; artwork was not visually judged in this inspection).
Machine-readable facts: `inspection.json` beside this report. Parent owns unchanged-model integration and rendered comparison.

## File and scene

- Actual and header-declared length: **9,615,724 bytes**. Magic `glTF`, version 2.
- SHA-256: `398e14d3bc555a6b43e147e59143990de3df4f934fa74f16d57dd61b61de20fd`.
- Three independent reads returned that SHA. Size and nanosecond mtime were unchanged across the measured reads. This supports a completed stable copy at inspection time, not a perpetual lock.
- JSON chunk: 2,300 bytes. BIN chunk: 9,613,396 bytes. Chunk boundaries consume the file exactly; the buffer length matches BIN length.
- Explicit asset metadata: glTF `2.0`, generator `pygltflib@v1.16.5`. That identifies an exporter library, **not a Meshy model version**.
- One scene, one node, one mesh, one triangle primitive (`mode:4`), one material; no skins or animations. Node matrix is explicitly identity. No declared extensions, external buffer or image dependencies.
- Geometry attributes: float32 POSITION VEC3, NORMAL VEC3 and TEXCOORD_0 VEC2, each 10,544 entries. No tangent attribute. Indices are 37,800 uint32 values, range 0–10,543; all vertices are used.

## Dimensions and axes

Actual vertex bounds equal the POSITION accessor metadata. With identity node transform, mesh and scene bounds coincide:

| Axis | Minimum | Maximum | Extent |
| --- | ---: | ---: | ---: |
| X | -0.3054200113 | 0.3054200113 | 0.6108400226 |
| Y | -0.4748539925 | 0.4748539925 | 0.9497079849 |
| Z | -0.3859860003 | 0.3850100040 | 0.7709960043 |

Y is the longest exported dimension. glTF convention is right-handed, +Y up, linear units metres. The file has no additional physical-size calibration or anatomical-front label: **do not assume this approximately unit-sized export is a real 95cm knee pad or infer its wearing direction from the bounding box**. No axis rotation is encoded in its node.

## Topology: exported indices versus coincident-position weld

A render vertex bundles position, normal and UV. UV seams or normal splits can duplicate the same position under different indices. Therefore an index-space boundary is not automatically a physical hole.

The second measurement merges only bit-identical finite float32 XYZ positions (no tolerance, no mesh changes), then recounts undirected triangle edges. Connected means triangles joined through at least a vertex; this is not a semantic part count.

| Metric | Original indices | Exact-position welded |
| --- | ---: | ---: |
| Used vertices | 10,544 | 6,324 |
| Unique undirected edges | 22,525 | 18,912 |
| Boundary edges (one incident face) | 7,250 | **24** |
| Nonmanifold edges (>2 incident faces) | 0 | 0 |
| Two-face edges | 15,275 | 18,888 |
| Two-face edges with same-direction traversal | 0 | **1** |
| Vertex-connected components | 619 | **19** |
| Repeated-index triangles | 0 | 0 |
| Duplicate unordered triangles (excess copies) | 0 | 0 |

The huge drop in boundary/component counts is consistent with exported attribute seams, not hundreds of separate physical pieces. It does not establish that every split is a UV seam. Conversely, exact welding can join coincident but intentionally separate surfaces, and cannot merge nearly coincident points. This is a diagnostic comparison, not retopology or an instruction to weld the runtime asset.

Welded component triangle counts, descending: **8982, 465, 462, 328, 312, 214, 212, 180, 178, 142, 137, 134, 134, 132, 128, 118, 116, 114, 112**. These sum to 12,600. Remaining boundaries form four connected boundary subgraphs: simple cycles of 6, 5 and 4 edges, plus a branched 8-vertex/9-edge subgraph. Thus the remaining 24 edges cannot all be described as four clean hole loops.

No nonfinite positions or exactly zero-area triangles. Minimum triangle area is 5.3139854e-7 squared exported units; maximum 0.0037891813. Normal lengths range 0.999999926–1.000000115. No epsilon-based sliver cutoff was applied. Nonmanifold **vertices**, self-intersections, UV overlap, interior faces, geometric contact between separate components and collision suitability were not tested. Zero >2-face edges alone is not a manifoldness certificate.

## Textures and actual material

All images are embedded buffer views and fully decode with Pillow:

| Texture / material role | Stored format | Dimensions | Compressed bytes |
| --- | --- | ---: | ---: |
| 0 / base color | RGB JPEG | 2048×2048 | 3,964,768 |
| 1 / metallic-roughness | RGB JPEG | 2048×2048 | 2,157,179 |
| 2 / normal | RGB JPEG | 2048×2048 | 3,002,838 |

Images total **9,124,785 bytes**, about 94.9% of the GLB. Geometry buffer views total 488,608 bytes. Three decoded RGB images occupy 36 MiB before mipmaps; an engine choosing RGBA8 would use 48 MiB base level, approximately 64 MiB with a full mip chain. These are arithmetic estimates, not measured GPU allocation. JPEG storage does not mean GPU block compression.

**Explicit material values:** baseColorFactor `[1,1,1,1]`, metallicFactor `1`, roughnessFactor `1`, baseColorTexture index 0/UV0, metallicRoughnessTexture index 1/UV0, normalTexture index 2/UV0, alphaMode `OPAQUE`, doubleSided `true`. All three samplers explicitly use LINEAR magnification (9729), LINEAR_MIPMAP_LINEAR minification (9987), and REPEAT in S/T (10497).

**glTF defaults, not explicit export settings:** normal scale 1; emissive factor black because omitted. There is no occlusion texture, emissive texture, material extension, transmission or unlit declaration. The metallic-roughness texture's red channel is not wired as ambient occlusion; do not call this an AO map merely because red is almost white. No tangent stream is supplied; tangent-space normal handling must be confirmed in the consuming renderer.

Under glTF channel semantics, roughness is **green × roughnessFactor**, metallic is **blue × metallicFactor**. Therefore factors of 1 do **not** mean an everywhere fully metallic, fully rough surface. JPEG-decoded green ranges 15–163/255 (mean 84.3164/255 ≈0.331), blue 0–81/255 (mean 0.5900/255 ≈0.00231). These are whole-image statistics, including atlas padding, not area-weighted visible-surface values. The material is predominantly nonmetallic in texture space. Base color is interpreted as sRGB; metallic/roughness and normals are data maps. The stored JPEGs have no alpha channel.

## What cannot be recovered

No Meshy task metadata or request settings are present. The binary does **not** reveal:

- Meshy geometry model/version or texture model/version;
- original requested target count, remesh switch, quad-versus-triangle request, quality preset, seed or prompt;
- single-image versus multiview input, uploaded source set, UI route versus API endpoint;
- whether PBR was requested during initial generation or added later, or export/postprocessing history;
- exact physical size, hidden-surface design fidelity, runtime performance, Quest suitability or final game budget.

The **observed result** has PBR maps, 2k textures and triangle geometry; those facts do not reconstruct the originating switches. A triangulated export does not prove its request asked for triangles. No approval is inferred from C4's relayed quality assessment.

## Comparable API experiment: choices, NOT observed settings

Use approved original-render inputs, not our earlier models. After the required image approval, the parent can consider this **proposed** starting configuration, using option names already present in `scripts/meshy-trial-001.py` lines 19–22 and 82–89:

```json
{
  "ai_model": "meshy-7.5",
  "geometry_resolution": "standard",
  "topology": "triangle",
  "should_remesh": true,
  "target_polycount": 15000,
  "should_texture": true,
  "texture_model": "meshy-7",
  "texture_resolution": "2k",
  "enable_pbr": true,
  "target_formats": ["glb"]
}
```

The 15,000 target is a modest exploratory comparison budget near the **actual 12,600 output triangles**, not a recovered target or an asserted exact face-to-triangle conversion. It avoids blindly carrying forward the old 1,500/2,000 limits. Model versions and remesh choices are local-client-compatible proposals only. No current API documentation/support, cost or credit entitlement was checked here. Parent must validate supported parameters and included credits before an authorized request. Multi-image input is a reasonable **experimental choice** once approved distinct views exist, not evidence of Derrick's UI route. A game-budget low mesh and texture optimization would be a separate later task, not this quality benchmark.

## Checks, scope and next step

Executed local `python3` heredocs using only stdlib (`pathlib`, `struct`, `json`, `hashlib`, `collections`, `math`, `io`) and existing Pillow. Parsing read the little-endian GLB header/chunks and accessor buffer offsets directly; no glTF loader, Blender, install, heavy compute, API or credentials were used.

Passed: header magic/version/length and chunk extent checks; index range/triangle divisibility and matching attribute counts; stable file stat and repeated SHA; full decode of all three embedded JPEGs. Topology calculations counted undirected edge incidence, directed two-face winding, vertex-union components, duplicate sorted triples and cross-product triangle area. Detailed values are in the adjacent JSON. These are asset-file checks only, with screenshot N/A; no renderer/game boundary was exercised.

Only the two inspection reports were written. The GLB, original poster, parent plan and all foreign files remain untouched. No commits or peer messages. Parent closes the Bead after integration.

**Next:** integrate the unchanged benchmark into the parent's review packet, render its actual material in that viewer, and compare against the original poster. Keep the reported topology/texture cost limits visible. Use its observed quality and moderate detail as the comparison target without claiming any missing Meshy request settings or human/model approval.
