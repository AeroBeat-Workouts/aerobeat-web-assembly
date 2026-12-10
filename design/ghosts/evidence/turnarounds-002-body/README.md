# Neutral male body — concept turnaround

**Candidate under fresh literal review.** Open [the board](index.html) or [the full sheet](body-turnaround.png). This is reference art, not a new or approved model.

## What the sheet shows

One neutral male in a T-pose: front, true side, back and a distinct35° three-quarter, all orthographic at **440 pixels/metre**. The target height is **1.80 m**; the0.50m ruler is220pixels. Hands are open/flat, fingers together, relaxed thumbs and palms down; the approved front's old pointing gesture is not the target.

[The approved concept-B front](../round7-reference-001/trial-012-concept-b-pose-reference/front/front.png) governs build and front style. Original [Flow](../../concepts/round3/b-contour-flow.png) and [Boxing](../../concepts/round3/b-contour-boxing.png) renders supply the graphite/teal surface and aqua contour language, not neutral camera measurements. [Reference specification](reference-spec.md) records the visible proportions and hand correction.

Neither original defines the rear. Back/depth and unseen line returns are **proposed design**, not recovered original anatomy. Opus's b72 surface supplies read-only projection/placement guides; it does not replace the approved reference as design authority.

## Method, not modeling

The local script `scripts/draw-body-turnaround-002.py` reads the existing b72 high-detailGLB triangles and normals, projects them through four explicit orthographic camera bases and paints the image. One world-space surface rule defines the contour lines in every view; shared fixed lighting makes the body readable. No mesh, rig, source file or export is written. No diffusion, paid generation or model API was used.

Frozen source: `design/ghosts/evidence/opus-single-agent-002/frozen-b72/b72-high.glb`, supplied read-only by its owner. SHA256 `e45151b6e0865a5eac8326e89056fd2e916f30a3c5558066892d62f77cc56f9a`,142,208 triangles. Its actual sole-to-crown extent is1.808915m; a uniform **display-only** scale makes1.80m. Source GLTFY-up is mapped back to BlenderZ-up/-Yfront. The existing perspective tq PNG was not reused because it cannot share an orthographic scale.

[Camera/display facts](render-002/guide.json) include the actual body bounds. Four native1584-pixel heights downsample2× to792pixels, exactly1.80×440. Front/back width730pixels, side161 and35°three-quarter615.5: different projected widths are expected, not separately resized objects.

## Actual checks and reviews

Parent opened the actual2048-square sheet. Local artifact checks passed: all four panel sizes/heights/cameras, common world scale, ruler endpoints, original source hash and native physical return. Fresh independent [style/proportion](reviews/style-proportions.md) and [cross-view](reviews/cross-view.md) critics inspect actual views and literal joint/hand/foot/line-boundary zooms against original crops. Their verdicts, not this draft heading, determine readiness.

Current candidate SHA256: `1ff275a9d140f6baae8a60328563c19aad8a30084b09c6dbfe44e6e6ac0dcb69`.

## Preserved first pass and resources

[Actual001](render-001/body-turnaround.png) had broken curved paint strokes because paint was sampled only at vertices; its rear was also poorly lit. It is preserved, not relabeled as final. Actual002 evaluates paint at visible surface samples and adds one shared rear fill. These are2D finish corrections, not geometry changes.

Both Spark-B drawing jobs ran only in the assigned CPU8–15 lane, native8GiB/no-swap/300s limits; Opus CPU0–7 was untouched. Actual001 took6.836s and002 took9.198s. Each returned its1PID/2TIDs and cgroup, native unit inactive/MainPID0, GPU empty and local driver collected **before image inspection**. See [002 physical return](render-002/physical-return.json); no drawing workload remains. Small owned temporary source/image folders remain on B, without live services.

This packet proves only generated reference-art results. It does not approve a model, hand articulation, rig, fit, installed build, performance, game or final design. C4 and the Opus Lead receive the packet; Derrick's decision remains separate. No modeling is authorized by this sheet.
