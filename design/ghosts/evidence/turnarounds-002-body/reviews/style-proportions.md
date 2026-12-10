# Literal style / proportion review — render-002

**NOT YET.** The largest correctable failure is the broken front contour map, not a need for a new model. Restore connected, smoothly curved drawing paths before human concept review. This completes critique child `aerobeat-web-assembly-t225u.2`; it does not accept the asset. Parent owns corrections/integration. No art, code, source model, camera, or rig was changed by this critic.

## Actual evidence

Personally opened with `read_image`: original approved 012 front, ORIGINAL Flow and Boxing, current 2048² sheet, all four 1024×880 unlabelled views, and all eight literal boards in `style-crops/`. Read `reference-spec.md` and the original `trial-013-hands-only/README.md`. Failed 013 is not the target; b72 is only the immutable guide, never style truth.

SHA256 (the supplied 64-digit pins are SHA256, not SHA1):

| Image | Actual SHA256 |
|---|---|
| Current body-turnaround.png | `1ff275a9d140f6baae8a60328563c19aad8a30084b09c6dbfe44e6e6ac0dcb69` |
| Approved 012 front | `ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228` |
| ORIGINAL Flow | `671fb46914c25c3509be07f0470d74e6f6a4b8d001897ac971507551b3ca7d00` |
| ORIGINAL Boxing | `f0433c441e1a949532ee5b02e2f1be70ed57f78566a3a4ef2ec3c5970dcf9c51` |
| front-unlabelled.png | `53324cbec89001452f47824cd240e1b26ad0cfe9db126f1acd343f62f953a1ea` |
| side-unlabelled.png | `d357bf500c63578917b7407e822c2b143ee21da532258dd59add07bf83cdaa88` |
| back-unlabelled.png | `123a9f16dc8c828b788b425fee5ed161c2f2a47f2d578952ddf0aaf2d502bd45` |
| three-quarter-unlabelled.png | `cf5638683757ec9f747d1180b93d63e3695b01640305c245c0f38c74c356de57` |

## Largest visible differences, ranked

1. **P1 / in-scope drawing defect — connected anatomy becomes floating strokes.** Boards 03/04/07/08: 012's collar sweeps curve into the outer pec/shoulder boundary; its abdominal rails meet the under-chest branches and continue into the hip/thigh paths. Candidate collar lines instead end in short horizontal ticks above the pecs. Both abdominal rails start below, visibly detached from the chest curve, then stop above the hips; thigh diagonals stop freely on the quads. Side/3q show conspicuously thick, blunt under-pec ends. **Fix:** redraw the front map's shoulder-to-pec joins, chest-to-abdominal junctions and abdomen-to-hip/thigh continuation on the shared paint surface; remove stub ticks and accidental gaps. Retain deliberate free ends only where actually intended, with a consistent taper, not square cutoffs. Do not add a denser circuit network.
2. **P1 / in-scope contour defect — rounded bands become angular chevrons.** Board 06: 012 has flowing rounded below-knee and ankle arcs; candidate front/back has sharp central V corners at both stations. Board 03 adds abrupt collar elbows. **Fix:** round those drawing routes and their joins while keeping their common surface stations across views. Side already looks more curved; front should not read as an angular shin plate. This is line art, not a knee geometry request.
3. **P2 / visible guide residual — chest and shoulder forms differ.** Boards 01/03/07: originals have clearly separated rounded pec lobes, broad smooth deltoid caps and softer transitions. Candidate has a comparatively merged chest shelf, small highlight spots and a notched double-bump shoulder profile. It still reads masculine, with a strong waist taper and substantial quads/calves; it is not an exact silhouette match. **Art correction:** use broad, restrained pec/shoulder shading to clarify the original masses, without nipples, extra abs or new seams. Disclose any remaining guide silhouette difference; do not request remodeling.
4. **P2 / disclosed lighting simplification — graphite survives, aqua volume is reduced.** Boards 01/02/07: originals have blue-teal gradients and aqua edge light describing the torso and limbs. Candidate is much more uniform charcoal, with comparatively isolated pale-cyan strokes. The light background is not itself a defect. **Recommendation:** add restrained aqua/teal edge/value variation in the deterministic finish, or explicitly disclose the flatter neutral-light treatment. No bloom, glass, or dense extra lines needed. This alone does not block concept review.
5. **P2 / disclosed proportion residual — feet and ankles read more wedge-like.** Board 06: approved front shows fuller toe groups and rounded insteps; candidate front has thin toe tips spread into a flatter outward wedge and more upright ankle columns. Side shows a long low foot wedge, but original side depth is unknown. **Recommendation:** soften the toe/instep drawing and disclose retained guide shape. Do not call inferred foot length a proven original-reference violation.
6. **Accepted required change, not a blocker — hand gesture differs deliberately.** Board 05 at 3×: 012 points with curled remaining digits; candidate has a grouped extended finger slab, subtle four-tip separations in 3q/end-on side, and a separate relaxed thumb. That is the requested direction: straight adjacent fingers, palms down, no fist or pointing-hand restoration. Detail is simplified and the thumb is chunky, but the visible evidence does not justify calling these hands closed. Wrist continuity is intact.

## Checks and inspection coverage

- **Scale/pose:** sheet says 1.80 m and 440 px/m; crown-to-floor span is approximately 792 px, consistent with 1.80×440. Its 0.50 m bar is about 220 px. Front/back/3q align in stature. Arms are held horizontally; side is end-on, not a hanging-arm pose. These are drawing checks, not measured model scale.
- **Head/body:** smooth faceless head and ears, no face grid; athletic male taper, substantial hip/quads and calf-to-ankle narrowing. Front waist-to-chest balance is broadly similar to 012; the chest/shoulder shading residual above is more obvious than a global height-ratio failure.
- **Continuity:** full views and close-ups show no visible detached limb, floating hand, wrist hole, groin hole, knee cut or ankle gap. Do not mistake cyan bands for physical cuts. Line free ends/joins are the demonstrated failure, not surface connectivity.
- **Back/depth:** sparse back shoulder chevron and flank connectors, rear limb-band returns, glute projection and side depths are **proposed concepts**, not recovered original back truth. Their sparseness is acceptable; they must remain labelled proposed. No requirement to fill the back with invented anatomy.
- **Concrete simplicity issue:** collar end ticks and abrupt line fragments add visual noise without anatomical meaning. Connecting the original front anchors and omitting those ticks is simpler than adding more stripes. No separate audit or new gate is needed.

### Opened crop record

Coordinates are source-image `(left, top, right, bottom)`. Boards use literal crops, no overlays, segmentation, synthetic silhouettes, IoU or matching metrics. Enlargements are nearest-neighbour, preserving visible source pixels; they invent no detail.

| Board | Actual regions and zoom opened |
|---|---|
| 01-front-literal | Original full front 0.58× beside candidate full front 1×; similar displayed stature, not a fitting operation |
| 02-original-style-literal | Original full Flow/Boxing 0.72×; full candidate 3q 0.84× (viewer reduced wide board) |
| 03-neck-shoulder-2x | Original (510,270,990,530), front (365,145,660,320), 3q (370,145,650,320), all 2× files; viewer delivered ~1.87× after downscale |
| 04-torso-hip-2x | Original (590,490,925,1010), front (410,260,615,620), side (425,265,595,620), all 2× |
| 05-hands-3x | Original (110,395,270,500), front (140,205,230,265), 3q (735,210,825,265), side (470,190,550,270), all 3× |
| 06-knee-ankle-foot-2x | Original (550,1020,980,1470), front (370,605,655,835), side (420,605,565,835), all 2× |
| 07-original-torso-2x | Flow (360,215,650,610), Boxing (410,300,650,590), 3q (415,255,615,550), all 2× |
| 08-back-joins-2x | Back (365,145,665,470), 3q (410,145,635,475), side (425,145,590,475), all 2× |

**Next:** parent repairs items 1–2 in the existing drawing finish and handles/discloses items 3–5. No new model request. Validation here is literal reference-packet inspection and image fingerprinting only: no game/build/fit/rig/installed check, no functional test, no human approval. No commits or peer/user contact.
