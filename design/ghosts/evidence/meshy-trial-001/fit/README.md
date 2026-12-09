# One fitted Meshy candidate — native inspection pending

Owner: worker session-d7439918-2114-41ee-8169-07c8c60212a9, child of Task Lead ac7c7ec8. Bead aerobeat-web-assembly-yddvd.13.31.9.2 remains in progress. This is a bounded fit candidate, **not a contact or art pass**. No native Blender or private app run has happened in this worker.

## Outputs and actual checks

| File | Triangles | Bytes | SHA256 |
|---|---:|---:|---|
| low.glb (Saber) | 1500 | 6159892 | bedff376dd1ef2cff3a163deabc993e08fd2c23078686e574ed9ded5664bef20 |
| game-body-high-left.glb | 2023 | 11217296 | 7345fbd123794a1b124e3566131d052a63a4caeed3f69681314654dc4901e25e |
| game-body-high-right.glb | 2023 | 11217296 | f762d3960ed810bcae61655d5612bd09cb4470e86990c4b4e0b2e31c9844b4df |
| game-body-low-left.glb | 2023 | 11217296 | ee009cb44a5f0ec659865987da7f6f61ab1422ee3b09f6e68f9726bf5577bc78 |
| game-body-low-right.glb | 2023 | 11217296 | 8ff1c166e99000338c535c1d02529cecd02616b08cf709d949d23fa54571fe76 |

The four body-detail/side Glove files use the existing game-body-LOD-side interface. They are all canonical LEFT meshes, not premirrored right meshes. They do not represent four independent art designs or a new high-resolution glove LOD.

The stdlib helper writes real GLBs and reopens their on-disk float32 attributes and indices. These checks pass: actual counts/budgets, valid index ranges, finite position/normal/UV arrays, normalized transformed normals, exact float32 UV roundtrip, unchanged source materials/textures/image records, and byte-identical original BIN prefix. Each original prop has one PBR material with normal, base-color and metallic-roughness textures and three embedded images. Both material families remain physical PBR; neither is flattened or replaced by the previous procedural materials. The five files use two unique source material definitions across the set, below the four-family ceiling. The original embedded image bytes remain identical. Detailed hashes and affines: fit.json.

Raw service GLBs remain unchanged. Saber SHA256: 9feaa85ebe06f1df1689810394d95906787883d9f79360213472565ab2bb35fb. Glove: dc41b16e331392b0c0a8dfe46559036e3ecc55dd199f5889bbf97041203d349b. Frozen 3577-witness fixture: dabe2a86b9f1ab452359b0d467225adc0dbc82cf45b96291decbdd96822f2e5d. No API call, paid generation, Meshy remesh, body, SDK, pose, rig, skin or socket change was made here. The completed cloud generation/cost belongs to the parent service receipts, not to this fit run.

## Registration

Saber raw Y-long maps to author Blender +Y and exported glTF -Z. Raw Z maps to exported +Y. Shared scale is X .075, raw-Y .13381339326503766, raw-Z .12; raw grip center is (.070273,-.5371921597042104,-.002413). Its exported grip is exactly (0,0,-g), g=.055404309430586905. Total authored length remains .2544010857213576. The existing scale2, childY-90/socketY+90 cancellation and L(.042,.073)/R(-.040,.0735) seats are not baked into separate hand variants. HandZ remains 2*(g-BlenderY). This narrows the actual Meshy handle with a shared affine, not a procedural replacement. Contact has not been certified.

Glove base raw-to-glTF affine is X=.40*rawX+.015, Y=.29210233380637246*rawY+.003499055045097982, Z=.32*rawZ-.01. A common smooth palmar clearance warp multiplies negative Z by 1+.85*smoothstep(clamp((.16-Y)/.16)). This warp is disclosed: the candidate is not merely a rigid copy of the raw model. All original upper/thumb surface indices and UVs above Y=-.15 have identical fitted position hashes in every case. Raw thumb/palm/panel architecture and textures remain Meshy geometry, not the procedural upper mesh.

Below Y=-.15, the existing matched-cuff support math supplies only section targets; the helper radially deforms the Meshy lower cuff, not a substituted procedural cuff mesh. Case differences are confined to this lower region. The raw end below rawY=-.8 is clipped to open the mouth at Y=-.230182812. Cut intersections interpolate existing UVs and normals. There are no invented UV islands, generated maps, extra model calls or new padding meshes. The final count is 2023, below the original2078 because the cut removes end-cap triangles. The cuff is a single textured double-sided surface; it does not claim a newly modelled thick internal padding cavity.

The serialized runtime frame is canonical LEFT glTF +Y distal/+X thumb/+Z dorsal, as used by the existing frozen fixture and game exports. Ordinary glTF import gives Blender +Z distal/+X thumb/-Y dorsal. No Blender authoring stage was run, so this must not be labelled a verified Blender +Y-distal author frame; the axes cannot have the same labels in both formats without an explicit conversion. Runtime remains .75 scale, compensated child+Z.05, Ry+90/Ry-90 only and ONE right-child X mirror. No legacy Rz45 or body/camera fix is added.

## Residuals: do not call this fitted contact

All eight actual service front/right/back/left previews were personally opened before fitting. The Saber retains a slightly crooked blade, sculpted dark grip, strap and texture lettering. The Glove retains its defined thumb, recessed palm, dorsal lens and white/cyan panels. These service previews are not fitted multiview renders and do not verify orientation or art after deformation. No literal TOP input exists.

Finite nonaxial ray-parity checks on the actual exported float32 Glove geometry report:

| Case | Common Hand witnesses | Own cuff witnesses | Foreign cuff excluded | Outside Hand | Outside own cuff |
|---|---:|---:|---:|---:|---:|
| HIGH-L | 2630 | 387 | 560 | 69 | 0 |
| HIGH-R | 2630 | 372 | 575 | 73 | 0 |
| LOW-L | 2630 | 100 | 847 | 69 | 5 |
| LOW-R | 2630 | 88 | 859 | 74 | 0 |

The immutable input retains all3577 witnesses. None was shrunk, removed or reclassified. Most residual Hand points lie around the dorsal/wrist bridge; there is also a thumb-region residual. Ray parity through the open cuff and raw topology is a finite diagnostic, not continuous collision/contact. Raw seam-weld diagnostics already found six boundary and four >2-use edges on the Glove, so a perfect closed-solid assumption is not warranted. Native inspection is needed before deciding whether each residual is actual breakthrough or affected by imported topology. Do not hide these failures, certify geometry from witness bounds, or promote this candidate based on the budget checks.

## Source handoff HOLD — genuine SDK assessment next

Parent chose the sole frozen candidate for genuine SDK/private-build import and all80 actual views through capture worker d374. Parent byte-verifies the five files first. **No further geometry pass, D/native-check launch, Blender installation, GPU load, cloud generation or critic is authorized.** Parent reports no native Blender on PATH and Docker image inspection DENIED/unavailable/UNKNOWN; no sudo workaround is permitted. No D contact or native workload was started by this worker.

fit.json now records each exact absolute candidate path, every tested global fixture ID, retained own-cuff IDs and excluded foreign-cuff IDs. Each failing witness has its case-local index, original global fixture ID, source group/case when available, actual point, nearest exported triangle/point and unsigned nearest-surface distance. These distances use actual exported float32 geometry, are uncalibrated asset units and are NOT signed penetration depth or contact clearance. Failed-point distance ranges are HIGH-L .000075664–.014483565; HIGH-R .000075664–.016373295; LOW-L .000025251–.015029615; LOW-R .000075664–.017488286. All69/73/74/74 failures remain negative findings.

Actual on-disk upper-region position, normal and UV hashes match across all four fitted variants. This means the common fitted upper is unchanged between cuffs, not that raw positions were unmodified by the disclosed common affine/palmar fit. Original maps/material bindings remain preserved. The metadata-only helper flag --annotate-hold recalculates these diagnostics without changing any GLB, raw asset or fixture.

The helper's optional --native-check entry remains **UNEXECUTED and NOT AUTHORIZED**. Its prepared Blender export/reimport/render logic is retained, not claimed as performed. The binary-reader roundtrip is only a source/binary check; actual SDK import is the next stronger product boundary. Private-app geometry/contact assessment, art, installed acceptance and Quest performance remain unproven. Bead9.2 stays open pending actual assessment. No further worker action remains authorized while on HOLD.
