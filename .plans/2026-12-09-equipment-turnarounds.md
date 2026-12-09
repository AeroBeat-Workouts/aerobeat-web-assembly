# Consistent equipment turnaround sheets

Status: approved assignment from Derrick via C4, December9 14:32ET; active.
Owner: Task Lead ac7c7ec8, reports only to pico/session-43415b9f-d800-4133-977e-393b093a76a8.
Repo: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`, detached HEAD; push `HEAD:ghosts-xke31-ingame-review`.
Bead: `aerobeat-web-assembly-yddvd.13.31.10`.

## Current decision and next check

Create design references only. **No modeling and no Meshy spend until Derrick approves these sheets.** First confirm real game dimensions, then generate mutually consistent views with the existing open-source FLUX tools. The failed Meshy trial is closed NOT YET at exact-remote checkpoint118717c1c74b78e40fa1b691e97312cc262c7356; its archived plan and failures are unchanged.

Read-only measurement is complete (`dimensions.md`, child749a7df6/.10.1 closed), and parent independently confirmed canonical GLB bounds and SDK transforms. The asset is0.750units; current Flow/ghost configuration is×2, so1.500WU total (.360hilt/1.140blade+tip). Sheets preserve that canonical shape and explicitly label both asset and configured dimensions, not.75asconfiguredWU. Frozen hand envelope is.219337×.233544×.143041WU; proposed Glove outer.28×.32×.19WU and strap clear opening.24×.16WU are reference proposals, not accepted fit.

The first actual contained FLUX pass completed, returned all observed compute, and failed fresh literal review for missing views and wrong proportions. The next check is pass002 with explicit flat2D five-slot layout guides, planned15:27–15:35ET with unchanged remote300s/local330s watchdogs. Original front crops supply style, not purported orthographic geometry. This is reference drawing, not new3Dmodeling. Checkpoint corrected scripts/prompts before load; open actual results only after full return.

## Deliverable and references

- Two PNG turnaround sheets, plus `index.html`, under `design/ghosts/evidence/turnarounds-001/`.
- Each: front, side, back and TOP orthographic views of the SAME object at the SAME scale, neutral background; also a three-quarter view, scale bar and true in-game dimensions.
- Style: simplified Frutiger Aero from Derrick's original Saber and Glove sheets in `/home/derrick/.dsh/projects/aerobeat/.incoming/derrick-renders-20261208/`. Those are style references, not mutually consistent orthographic geometry truth.
- Saber total length matches the canonical game asset/config; strap wraps the ghost hand rather than a tiny decorative loop. Glove is sized to that hand. Existing solo blockouts may guide proportions, but no new model is authorized.
- Generated references need fresh literal critics for view consistency, scale and style. Iterate specific defects rather than invent hidden details or call perspective images orthographic. Final decision is C4 → Derrick's approval, not product acceptance.

## Execution

1. **Complete:** Bead claimed; independent dimensions and parent GLB/SDK checks recorded. Existing image-conditioning API inspected in a returned CPU-only unit. No new geometry framework.
2. **In progress:** pass001 actually generated two1536×1024PNGs from checkpoint0194864af350582c1539d71f89fd8290834e00df. Parent inspected after verified full return; fresh critics58ea2f3e/.10.2 and0347d97e/.10.3 both NOTYET/closed. Saber has four objects/noTOP and wrong blade ratio; Glove three/no side orTOP, wrong width and matte finish. Raw images/logs preserved. The next bounded pass002 (planned15:27–15:35ET, same300s/330s caps) uses five-slot flat2D layout sketches and original style images, not new3Dgeometry. This directly addresses observed missing views/proportions; no score/mask framework or new product gate. Three-quarter sketch slots locate the view and must not be mistaken for actual rendered3q cameras. Checkpoint corrected source/prompts before load; inspect actual results only after full return. Driver is consolidated as `run-flux.sh <attempt>`; original001 version remains in0194864 history. Prefer one shared sheet generation or existing proportion guidance over unrelated per-view inventions. Labels/rulers may be laid out deterministically after art generation; preserve original generated images separately.
3. **Pending:** inspect actual PNGs, use fresh literal critics, correct inconsistent silhouettes/views/scale. No modeling, paid services, body/rig/SDK/default changes or new scoring system.
4. **Pending:** concise README with dimensions, tool/settings, limitations and review outcome; PNGs/index, commit/push exact remote and Dolt. Send only the approval packet to C4 and stop before modeling.

## Hardware and boundaries

C4 confirmed exact B claim `14933e47ae114fcb9a5479bca18a7c0a`, Coordinator-owned/GPU true/whole machine, and no Spark Center recipe. His14:55 answer changes this lane to **CPUs8–15, below64GiB** because Opus humanoid uses0–7 for Blender. Do not touch that CPU lane or its processes. Named host `dgx-spark-b.tail613fcb.ts.net`, existing FLUX tool paths, empty GPU-process list and123GB available memory were independently checked at14:47. A contained CPU-only API signature probe completed before the CPU reassignment; no model/GPU load has started. Do not claim/release or touch A/C/D, other workers or foreign processes. Recheck current owner, named host, GPU work, memory/swap and disk at load; use one heavy model/render at a time in a bounded user unit with kernel cpuset/all threads8–15,64GiB/noSwap and control-group stop. Verify full return before image review or another heavy run. Use existing tools; no speculative installs, containers or downloads. No TRELLIS/nvdiffrast path. No public/default/installed/Quest or accepted-model claim.

## Validation and documentation

This is reference-art production, not a product UI change; `ui_fidelity` is not applicable. The supplied perspective renders are style truth, not pixel-exact orthographic goldens. Existing body38rows/266definitions and helmet hold remain unchanged. Validate actual output views and dimension labels, and record genuine residual inconsistencies without scores or claims that generation proves 3D consistency. DSH goal/task list mirrors these milestones; maximum safe integer goal-round cap. Beads and this plan remain the durable work record.
