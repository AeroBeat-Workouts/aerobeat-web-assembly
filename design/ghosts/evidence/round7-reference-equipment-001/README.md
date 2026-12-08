# Reference-matched saber and glove — work in progress

These are new equipment assets, not acceptance of the previous failed fit. The current forearm/old-gear boards and two independent reviews were sent to C4 on December8 at16:13. Both critics matched the forearm taper but rejected equipment fit. That history is preserved under `../round7-remodel-fit-001/`.

Derrick approved this new phase through C4. Match the supplied product silhouettes, white shell, cyan glass and glow. Simplify the older electrical surface detail for Frutiger Aero and Quest2. Helmet and other depicted equipment remain held.

## Current result — December8 18:15ET

**Both first corrected prototypes now exist; neither is accepted.**

- `flow/cleanup-003/`: actual game Saber1132triangles/four physical materials/zero maps; high3084triangles and compressed editable blend. Lead and author opened all eight corrected views. Closed geometry is much better, but the bulbous housing, stepped grip boundary, weak rings and strap still need reference correction. The exact grip point is `[0,0,-0.055404309430586905]` in GLB coordinates.
- The actual new Saber builds with the preserved remodeled body in `dist-ghosts-r7-reference-saber-001/`. The contained real-app run captured all40 current-state images and restored/shut down correctly. Its original check remains FALSE for a resource404 console error; material/grip image review continues. All129 C/33 local observed threads and their processes physically returned18:23:58.446. This is a genuine prototype engineering check, not art acceptance.
- C4's18:19 direction makes the next rigid Saber procedural-first from written literal-panel dimensions. TRELLIS is now a proportion reference only. The Glove remains organic; cleanup or an organic mitten with thumb and cuff is permitted. Microdetail can be omitted under the retained four-material/zero-map budget.
- `boxing/cleanup-001/`: game2448/high18944triangles, four physical materials, zero maps and all eight reopened-export views. Native result is **NOT YET**: negative radial wall clearance,23 game fist points outside its cavity, and failed axial cuff ray. A closed manifold surface alone does not prove a sound hollow glove. Detailed visual diagnosis and correction remain next.
- Both native jobs physically returned. Only the first contained C Saber check is now released; no overlapping Blender job or automatic retry. Final independent product critiques and complete new-prop hand-fit acceptance remain pending.

## Raw generation and inspection history

- **Saber:** `flow/PREP.md` records the product crops and supported pipeline. One real512 shape-only GPU run succeeded in84.95seconds, producing317000vertices and693270triangles. The raw source is `flow/shape-001/master.ply`. It is not a finished game mesh or an art pass. Parent read the actual resource result:43 observed threads stayed on CPUs0–7, owned swap stayed zero, maximum whole-host available-memory drop was17.57GiB, and all owned processes, cgroups, container and GPU work returned.
- **Glove:** `boxing/README.md` records seven literal product/detail crops and the actual fist input bounds. Its first512 shape-only attempt succeeded in101.35seconds after the saber's physical return, producing1764250vertices and3726838raw faces. The actual job returned at16:43:03;36 observed threads stayed on CPUs0–7, owned swap stayed zero, and maximum host memory drop was18.692GiB. Raw source: `boxing/shape-001/master.ply`. Parent parsed all342 raw live samples across both jobs and checked the executed shape runner bytes. Neither raw model is accepted. All four glove raw views now exist and were opened by Lead and author: recognizable glove form, but a notched wrist, closed cuff and no fist cavity. View registration is still provisional. Blender exited0 and physically returned; the outer observer exited1 with FileNotFoundError near termination, so monitoring is not a clean pass. The oversized347.8MB raw blend is retained locally pending a native compressed save, not staged in Git. No simultaneous heavy workload is permitted.
- **Private app integration:** Bead31.3 adds explicit prototype inputs and preserves their authored physical materials in the existing production equipment factory. The unchanged factory otherwise forces unlit/opaque appearance and whole-glove colour tint. The SDK and normal controller/default paths remain unchanged.

**The raw saber is NOT YET:** Lead and author opened all four real Blender views. Its blade is an incorrect flat paddle, with a split tip, rough seams and torn strap loops. The hilt is a useful starting form. Cleanup will reconstruct the blade volume and repair the hilt/strap against the literal references. Raw source and inspection remain unchanged under `flow/raw-inspect-001/` and `flow/native-inspect-001/`.

## Private review source

The existing review builder accepts `--reference-saber PATH`, `--reference-glove PATH`, and optional `--reference-saber-grip-distance G` (asset units along GLB−Z). These require `--equipment`; supply the unchanged, pin-checked original inventory with `--equipment-assets`. For a real new Saber, take `G` from the negative Z component of its author's `asset.json` gripPointGLB. The test value.123 is not an author measurement. The private adapter preserves physical materials, supplies neutral lighting, and cancels the retained glove child offset for the new Hand-origin frame. Original builds, default scales and the single right-child mirror remain unchanged.

Parent source tests11/11 passed at pushed checkpointda1e85e4b27a910d5e734b495f09ad8781ea07fb. The real Saber003 game GLB now builds with the actual measured grip distance; the browser/PBR/hand-fit result remains pending. This is not rendered product-match, installed-build or Quest-performance acceptance.

For the new contained capture, set `AEROBEAT_R7_REFERENCE_PROTOTYPES_ONLY=1` and `AEROBEAT_R7_EQUIPMENT_MODES=flow` (or boxing/both) with the existing endpoint/URL/fresh output/reference-directory variables. It captures40 native raws per mode, labels the single current body truthfully and requires actual selected new props. Concept B is BODY FRONT context only; only its full per-mode PNG is needed in this mode. Original before/after captures keep their original inputs and checks. HTTP/console/favicon failures remain failures.

## References and source

Original sheets are retained unchanged outside this worktree in `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/`:

- `aerobeat-render-flow-sword.png`
- `aerobeat-render-boxing-glove.png`

Only product views and details are used. Layout text panels and people/lifestyle panels are excluded. Printed markings on the actual products remain literal in reference crops; they need not become game geometry. The saber uses the blue product as its canonical shape. Its separated generation input is labelled separately from literal crops. The glove sheet's FRONT is the dorsal ring, while BACK is the palm. The supplied glove three-quarter view approaches the original right edge; no missing pixels are invented.

Use the existing guarded `scripts/ghosts-r5-trellis-geometry.py`, which writes raw shape PLY and excludes the restricted textured path. Never use the pilot's textured `run_trellis.py`, full pipeline texture/export calls or nvdiffrast. The installed API has no supported multiview entry point; use one complete product view for inference and all literal views for Blender correction, not a new sampler or a misleading montage.

**Built with DINOv3.** Materials are authored separately in Blender. Generated shape is a starting point, not proof of unseen geometry or fit.

## Remaining delivery

1. Inspect the raw meshes from front, side, back and three-quarter in Blender. Correct observed shape errors and retain the raw and cleaned high-detail source.
2. Make editable Blender files and game meshes. Working limits are1500triangles for the saber,2500 for the glove, four physical material families and zero image maps each. Report actual counts and draws; these targets are not measured Quest performance.
3. Obtain new independent literal-view critiques and correct observed mismatches.
4. Check the new props in the actual production factory: saber within the closed grip; glove cuff towards the forearm with the whole fist/thumb inside. Preserve body/hands/rig/poses and existing default scales.
5. Update documentation and Beads, commit/push owned results, and send the actual boards and remaining gaps through C4. No final body scoring until Derrick accepts the look.

## Ownership and execution limits

Owning plan: `.plans/2026-12-08-ghost-reference-equipment-assets.md`. Umbrella `aerobeat-web-assembly-yddvd.13.31`; authors31.1/31.2 and private integration31.3 report to the existing ghost Task Lead. The Lead reports only to its assigned C4.

C4 explicitly admitted up to64GiB unified memory per job on the retained spark-b claim at16:28. Stop if host MemAvailable drops more than64GiB from its fresh pre-job baseline. Use CPUs0–7 for every thread, no owned swap, GPU visible,270second watchdog and300second service. One heavy job at a time, full physical return before the next, and return before23:00ET on December8. This supersedes the earlier CPU-only32GiB profile; it does not authorize another host or a paid service.

Original score controls and acceptance rows are unchanged. This private work does not authorize publication, default adoption, recorded-motion approval or installed/Quest acceptance.
