# Actual remodeled-pair equipment capture — fit NOT YET

December 8, 2026. The candidate built and all 160 actual production canvases completed, with 80 exact before/after camera matches. The new sockets do **not** meet the requested inside-grip / fully worn fit. No further socket change or runtime was attempted after that visible failure was reported to the assigned Coordinator.

## What changed

Only `src/review/ghosts-r5.js` equipment attachments changed after the approved TOP/helper checkpoint `63225997f9f361be2b491ad8a827012f54eebbf9`. BEFORE remains exact actual002 old attachments. AFTER Flow moves the local hilt midpoint from `(±.045,-.025,0)` to `(±.045,+.075,0)`, retaining production scale, factory orientation and `.09*scale` midpoint compensation. AFTER Boxing maps the actual GLB cuff +Z to proximal hand-local -Y, preserves the factory right-child mirror, maps both mirrored thumb directions toward local -Z, and includes the actual cuff Z=.26 plus factory offset=.05 in the anchor. Cuff endpoint is placed at hand-local Y=-.03. These are candidate placements, NOT a demonstrated contact solution.

No model, equipment GLB, material, default scale, controller default or read-only renderer SDK was changed. All posed-joint palette math and production staging remain in use. Frozen after HIGH `fa604086bb794e1710b9266350d3239fb7320ebe55c451c7e9a36c682b44fbe3`, LOW `7a7e7935f281c7c039e2c3064836a735ccc15b43f874e07129c93cab3d5b65b8`. Actual002 before HIGH `937428a055cbd3d6749db473d118daeb32c9a0007bdee85cae4b6d20ee9f1757`, LOW `0ce0769c859bd76b885aa46c42c9ce64d784dfe9aacc1d8cdb982768200b6047`.

## Genuine build and capture result

Fresh isolated build `dist-ghosts-r7-remodel-fit-001` succeeded. Served main bundle `ghosts-r5-Bs9ceGNa.js` SHA256 `90de01b1257fa0f5a6f2efddc73d4726d01fb0b25436ff45eefb96366820726d`. `build-byte-match.json` verifies all 20 local and C-served build files byte-identical, including both actual pairs and pinned production gear.

`../production-equipment/result.json` retains captureComplete=true, matchedCameraPairs=80, restorationComplete=true, equipmentDisabled=true, contextsClosed=true and browserClosed=true. All per-capture SDK/rig/upload/equipment contract assertions completed. **captureChecksPassed=false remains FALSE.** Original console error is the sole HTTP404; retained HTTP log identifies `/favicon.ico`. No required asset failed to load. The original raw error gate was not changed or bypassed, and the actual driver exited1. Source syntax and `socket-source-test.mjs` pass eight cases, including exact baseline records, computed hilt/cuff endpoint math, scales, on/off and palette preservation; those tests do not certify actual contact.

Existing authorized offline panel and curation helpers were applied only after the complete raw/matched set existed. Original raw result remains unchanged. All error text and the original FALSE are retained in offline metadata and both HTML review indexes. The curated PNG header says B FRONT ONLY / no hidden-contact certification; the original failure disclosure is in its adjacent index and boards.json, not embedded into the captured image pixels. Sixteen human boards contain 64 verified literal pasted source panels, front / side / TOP / three-quarter. No mirroring, resizing, pixel normalization, retouching or amplified diff was applied to evidence. Viewer display downscaling does not modify the saved native originals.

## Personally inspected visible result

Opened **all32 AFTER hand originals**: Flow/Boxing × HIGH/LOW × left/right × front/side/TOP/three-quarter. Also opened Flow HIGH+LOW front contexts, Boxing LOW front and HIGH three-quarter contexts, plus example native literal Flow-HIGH-left remodel and Boxing-LOW-right equipment boards.

- **Flow NOT YET, both hands and both LODs.** Moving distally removes the old proximal seating, but front/three-quarter show fingers partly disappearing behind the black handle. Those pixels alone cannot distinguish correct opaque occlusion from penetration. TOP's large blue foreground face is blade geometry, not an independent hilt-radius measurement; its opaque occlusion must not be used to infer hilt size or intersection. Side alone looks more plausible. The hilt-only actual-geometry follow-up below, not those occlusion impressions or midpoint correctness, establishes the current shaft/hand intersection. No further placement change was made.
- **Boxing cuff direction improved, fit NOT YET, both hands and both LODs.** The cuff end now faces the forearm and joins the wrist rather than pointing toward the head. However side and three-quarter show an isolated cyan hand patch poking through the glove near the thumb-side body. Front and TOP mostly hide the hand and cannot certify enclosure. The glove still reads as a flat, dark production silhouette. No material/lighting fix was made.
- The remodeled forearm reads slimmer/smoother distally in the paired board. Inherited HIGH surface grooves/noise remain on proximal arms and the wider body in BOTH actual002 BEFORE and remodeled AFTER. This is not a clean anatomical/C1/art acceptance claim. The modeler owns detailed section/tangent limitations in `../validation.md`.
- B is only a front reference. Side/TOP/three-quarter establish the visible 3D defects/plausibility, never missing side-view reference truth or hidden contact through opaque meshes.

## Bounded actual geometry follow-up — no socket or runtime change

On the Coordinator's follow-up, read the current observer's complete33lines: C effective kernel cpuset0–7 is mandatory at lines12–13; both hosts actual memory.max=8589934592 / memory.swap.max=0 at line10 and every observed TID0–7 at lines21–26 remain mandatory. Pico's absent delegated cpuset is only null disclosure, not a waiver. Initial no-page setup failures and first idle return remain separate from the actual002 capture/physical return; the raw FALSE is not relabeled.

A short CPU-only read of the frozen GLBs applied the actual `grip` morph, Flow standard skin palette, each vertex's four skin weights and inverse actual posed-hand transform. This is the same mathematical stream used by the captured renderer, not a new posed proxy or centroid approximation. Each hand has208 hand-majority vertices /398 complete hand triangles, including16 mixed-weight seam vertices. HIGH/LOW differences in the numbers below are retained, not normalized away.

The hilt-only measurement reads mesh0 `flow-saber-v2/hilt`, POSITION accessor0, from the pinned `flow-saber/flow-saber-v1.glb` (the internal mesh name is retained verbatim). Both actual end rings at asset Z=0 and Z=-.18000001 have radius.03000000 before scale. The separate blade is mesh1/accessor3 with radius.024 and asset Z[-.726,-.18]; tip is mesh2/accessor5. Blade/tip vertices are excluded from every hilt-radius and hilt-intersection calculation. The large blue TOP face is therefore not the basis of any dimension below.

The actual pinned hilt is an octagonal prism. At the unchanged config scale2 and factory child scale1, it has corner diameter0.1200000 world units (WU), minimum opposite-face width0.1108655WU, inscribed-disk radius0.0554328WU, and length0.36WU. Factory -90°Y followed by the current socket +90°Y makes the hilt's axis hand-local -Z. Its midpoint is `(±.045,.075,0)`, so its shaft covers hand-local Z[-.18,+.18]. All208 actual hand vertices lie within that axial interval: LOW-left[-.11545,+.08741], LOW-right[-.10464,+.09822], HIGH-left/right approximately[-.11086,+.09200].

| Actual hand | Current axis clearance to projected hand triangle edge | Largest measured disk diameter in bounded through-grip free projection |
|---|---:|---:|
| LOW left | .0137815WU | .0341978WU |
| LOW right | .0109388WU | .0337543WU |
| HIGH left | .0134871WU | .0338141WU |
| HIGH right | .0134872WU | .0338144WU |

The current axis itself is in free space; **centering the axis is not enough**. Actual hand triangle-edge points only.0109–.0138WU away lie inside the hilt's guaranteed .05543WU inscribed disk, at Z values inside the shaft. Thus the current candidate has actual geometric hand/hilt intersection, not merely front-view occlusion. The pixels alone were initially recorded as apparent occlusion/cutting; this follow-up is what establishes intersection.

The final column is a bounded measurement: project actual hand triangles along current local-Z, raster free/occupied centre points at.001WU spacing, flood exterior free points, and measure edge clearance of the enclosed free region. It measures the unobstructed **through-grip** cross-section over the whole shaft-covered hand depth, not just one arbitrary slice. Best mirrored XY centres are approximately(.042,.073) except LOW-right(.038,.074). The required hilt minimum width is about3.2–3.3 times the measured.034WU opening. This coarse, explicit axial measurement is not an exhaustive all-orientation optimizer or an impossibility proof for every imaginable socket.

**Disposition:** no evidence supports a small current-axis XY/depth seat correction achieving the required closed-grip wrap at fixed scale. A small axial depth change that still leaves the shaft spanning the grip does not change this cross-section conflict. Fixed-scale roll cannot shrink an octagon below its.11087WU minimum face width. A substantial tilt or shifting the handle end out of the grip would need separate geometry evaluation and must not be called success from this measurement. It may also cease to satisfy the requested inside-closed-grip contact. Do not infer a viable small socket fix, or universal impossibility over all orientations, from these data. Old assets remain the criterion; future meshes are not used here.

Named native originals for the parent's inspection: `../production-equipment/after-flow-low-left-front-hand.png`, `after-flow-low-left-side-hand.png`, `after-flow-low-left-top-hand.png`, `after-flow-low-right-threeQuarter-hand.png`, and `after-flow-high-right-threeQuarter-hand.png`. All other actual hand originals remain present. No further browser/build/socket edit, new framework or heavy job was started. Final score and ART remain held.

## Resource return

Standing C claim `f54952b6c61c43f79c91ed2b1958f83a` retained. Fresh registry15:12:24ET and actual named C SSH/headroom check15:12:18ET: 121,827,966,976 available memory bytes; 2,936,890,986,496 free disk bytes; both assigned ports unused; GPU process query empty. Setup-only failures before any capture are fully disclosed in `setup-failures.txt`; no page was opened in that earlier idle browser.

Actual C `aerobeat-r7-remodel-fit-002.service` runtime129.512s, success shutdown, peak611.2MiB/noSwap, software SwiftShader. Local `aerobeat-r7-remodel-fit-driver-002.service` runtime97.806s, peak209MiB/noSwap, exit1 from unchanged raw404 gate. Caps stayed C180s/local150s, CPU0–7,8GiB/noSwap. Observer runs INSIDE the local unit. C kernel cpuset and every actual observed thread mask0–7 passed; local kernel cpuset is unavailable (null), every actual local TID mask0–7 still passed. All captured memory/swap bounds match exactly.

At15:15:21ET `physical-return.json` reports TRUE. All129 observed C TIDs and58 local TIDs are absent. All recorded PIDs, both exact cgroups and any remaining scope processes are absent. C/local MainPID0, inactive/dead; both37631/37632 refuse connections on both hosts. C GPU process query empty. Owned forwarding job killed and collected. Browser, capture, build and offline jobs collected; no owned workload remains. Claims retained; foreign CPU8–15/processes/ports were not touched.

## Handoff

Review `../human-review/index.html` and `../production-equipment/index.html` with the original FALSE disclosure. Fit remains NOT YET and ART pending. No new workers, critic, score, Git commit/push, publication/default/installed/Quest claim. Execution Bead remains open for the Coordinator's fit disposition; no automatic second socket/runtime iteration.
