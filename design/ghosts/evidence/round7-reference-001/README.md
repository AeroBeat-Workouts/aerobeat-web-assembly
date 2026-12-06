# R7 FLUX reference generation — approval candidates only

Owner: image worker for parent `session-ac7c7ec8-461f-4036-a216-16f142311665`.
Bead: `aerobeat-web-assembly-kgjil`, child of `aerobeat-web-assembly-yddvd`.
No modelling or approval is implied by generation.

## Current result at10:29 ET — provisional set handed for approval preview

The Lead opened all four actual images: trial005 front plus trial006 profile/back/front-three-quarter. Separate view-specific2D guides fix the spread-arm profile error and preserve broad neutral T silhouettes. They remain mostly flat: the side end-on hand proxy is unresolved, back direction and the exact three-quarter angle are ambiguous, and all depth/hidden shapes are inferred. No qualified-reference or human approval is claimed. See `trial-006-view-guides/README.md` for the current result and exact cleanup.

Bsgen has the complete exact set with those disclosures and original B separate. The exact set is live at https://www.aerobeat-workouts.com/review/ghosts-r7-reference/. Installed desktop/mobile/index functional checks passed3/3 and the Lead opened the actual screenshots; only Derrick's explicit reference decision is pending. All006 jobs were collected and owned processes/units/cgroups/GPU compute were absent at10:16:21; standing claims retained. No further inference, modelling or scoring. The sections below are dated historical results, not current commands.

## Prior batch status at09:51 ET

Trial005 used the measured2D T guide after C4's verified early Form clearance09:32. Its front preserves the required outline/pose/smoothness, but its one strict-profile transfer turns head/torso left while leaving both arms spread across the image plane. Parent opened both originals; this is a real projection failure, not a flat-front style gate. Batch STOPPED after2/4 calls; no back/3Q/repair loop/publication/models. Full raw evidence is in `trial-005-guide-front/`; physical cleanup09:45:41 and all jobs collected/claim retained. No complete usable four-view set or human approval exists.

C4 approved09:51 separate2D profile/back/FRONT3Q guides and one conditioned call per view after parent inspection, with depth explicitly inferred. New support guides are under round7-guides-002, not replacements for historical outputs. The older sections below preserve their actual decisions/results; old noon estimates and stopped-batch instructions are not current execution commands.

## Batch status at08:42 ET — all four attempts rejected

Lead personally opened both raw sheets, the single-front image edit and the different text-only front. ZERO usable approval references were produced. Trial003 retained male anatomy/low arms; trial004 used `image=None` but added sculpted pectorals/abs/navel and a briefs seam. See `trial-003-single-views/README.md` and `trial-004-text-front/README.md` for actual inputs/results and final cleanup. All eight generation/watchdog PIDs, native units/cgroups and GPU compute were physically absent by08:31–08:36; claim retained before Form09:00. Every job is collected. No publication, angle inference after failed fronts, modelling or scoring.

The detailed001/002 sections below are historical results, NOT instructions to repeat those attempts. Read-only checks confirmed the installed distilled-Klein pipeline and non-truncated exact prompts. C4 approved a measured2D T-pose silhouette guide as the next input strategy, then explicitly selected B only AFTER Form clears at12:00 or later. C remains gpu:false for browsers. Guide preparation is CPU-only; next inference is one bounded batch, not a fifth free-prompt/body-edit retry. Derrick must still approve usable generated four-view references before any body modelling.

## Recipe

Adapted only the new `scripts/ghosts-r7-flux-reference.py` from the existing R5 FLUX script. Existing offline `/home/derrick/aerobeat-remix/venv` and `klein-4b` model cache on confirmed `dgx-spark-b`; no package installation. FLUX.2-klein-4B, bfloat16, CUDA, 4 inference steps, guidance 1.0, seed 7120601, 1536×1536 sheet. Each fixed quadrant produces a 768×768 crop without rescaling or retouching.

Only the ORIGINAL concept B Flow and Boxing PNGs condition the first run. Their SHA256 values are recorded in `generation.json`; no R5 turnaround or R6 body is an input. Prompt asks for proportions only, smooth unisex surface, exact T-pose and front/profile/back/three-quarter in a 2×2 sheet. Actual complete prompt is in the generation metadata and run log.

## Resource controls

C4 standing claim `14933e47ae114fcb9a5479bca18a7c0a`, retained by C4. Exactly one workload. Existing `ghosts-r5-run-stage.py` watchdog samples physical host memory every 2 seconds and stops at used ≥102 GiB or available <8 GiB; timeout 1150 seconds. Native user unit `aerobeat-r7-flux001` has MemoryMax=110G, MemorySwapMax=0, AllowedCPUs=0-7, CPUAffinity=0-7, KillMode=control-group, RuntimeMaxSec=1200. Torch intra-op4/inter-op1 and BLAS/OMP4. Actual process/thread constraints are recorded, not inferred from environment alone.

Initial host memory: 6.5 GiB used, 115 GiB available; existing host swap use about2 GiB is pre-existing, not this no-swap unit. GPU compute list empty before launch. Display Xorg/GNOME processes are foreign and must remain untouched.

## Current result

Trial001 launched08:07 ET Dec6 and completed exit0 at08:09. The actual raw sheet and all four crops were opened. It FAILS: bodybuilder/male pectoral shapes and muscle bulges; faint inherited decorative lines/navel/ears; top-right is three-quarter rather than profile; bottom-right is rear rather than front three-quarter; bent/spread knees; descending back arms rather than exact T. Top and bottom bodies have different image-space heights. All hands/feet fit in the RAW sheet, but naive quadrant crops clip the bottom-row heads because the model did not respect the exact row boundary. Preserve these original crops as failed outputs, not final references.

Trial001 postrun check08:09:45: unit inactive, MainPID0, Result=success, both owned PIDs724832/724833 absent, no GPU compute processes,115GiB available. The combined collection command exited1 only because the final `ps -p` correctly found neither PID; transfer and cleanup checks succeeded.

ONE bounded correction trial002 launched08:10. It conditions ONLY on trial001 sheet (which was conditioned on originals), not the original marked/muscled concept art again. Prompt explicitly targets the observed surface, pose and camera defects; seed7120602, other settings unchanged. There will be no third generation run under this assignment. Actual trial002 inspection and final cleanup follow below.

## Final disposition — FAIL, not approval-ready

Trial002 completed exit0 at08:13:10,136.17 seconds; trial001 took140.41 seconds. Opened both actual raw sheets, all four original trial001 crops and all four complete trial002 review crops. No accepted/final reference set was produced. Trial002 removes the inherited painted lines, but still has clearly separated male pectorals, visible nipples/navel and sculpted muscles. Front arms are below the shoulder joint line. Back arms slope downward. Legs remain spread and somewhat bent. The requested side remains a three-quarter view with arms falsely spread in screen space. The requested front three-quarter is still a REAR three-quarter. Bottom-row figures remain taller than top-row figures. The four views therefore do not meet the requested neutral surface, exact pose, camera or common-scale criteria. No anatomy/fidelity success is claimed.

The best available output is ONLY a failed review candidate: `trial-002/sheet-raw.png`. Complete review crops are `trial-002-review-crops/front.png`, `side-requested.png`, `back.png`, `three-quarter-requested.png`. The names containing “requested” explicitly do not assert the actual camera angle. The original naive crops and both failed raw sheets remain untouched.

Review crop recipe for BOTH trials: source rectangles `[0,0,768,744]`, `[768,0,1536,744]`, `[0,744,768,1536]`, `[768,744,1536,1536]`, then centered on800×800 pure-white canvases. This moves the row boundary to the actual white gap so bottom-row heads remain whole. No resizing, anatomy editing, pose editing or retouching. Crop padding does NOT fix the different body scales in the generated sheet.

## Cleanup and checks

Final physical cleanup08:14:57, exact PID recheck08:15:44 ET, well before09:00. Units inactive/MainPID0/Result success; both native cgroups absent. Watchdog/model PIDs724832,724833,726019,726020 all absent; no escaped R7 command and no GPU compute applications. Only pre-existing Xorg18MiB and GNOME6MiB remain, GPU0%/P8. Host115GiB available. The attempted explicit `systemctl stop` reported units already unloaded, not a live stop failure. Both managed jobs (`bash-1784`, `bash-1786`) collected exit0; none left running. Claim was NOT released. No packages/controllers changed, and no Blender/TRELLIS work began.

Host sampled maximum used/minimum available: trial00134.213/87.477GiB; trial00234.053/87.637GiB. Host swap delta0 and−131072 bytes respectively, with unit swap forbidden. Maximum torch CUDA allocation about20.33GiB. Actual unit and kernel-thread affinity0-7 plus torch4/inter-op1 recorded in run metadata/live snapshots. Source syntax (`python3 -m py_compile`) and `git diff --check` pass. No image acceptance test passed.

Remote intentional leftovers:4.2MiB owned script, raw images/crops/metadata/memory logs in `/home/derrick/aerobeat-asset-pilot/ghosts-r7-reference-001`; all useful outputs copied here. These are inert files, not a workload. Parent owns source integration/commit/push; worker stages/commits nothing and leaves unrelated dirty files unchanged.

## Next executable step

Parent should open both failed raw sheets and the four complete trial002 crops, record that reference approval is not ready, then choose whether to authorize a NEW bounded strategy. Suggested alternative: a single-view smooth neutral front T-pose edit first, inspected before deriving individual side/back/three-quarter edits; do not keep iterating this failed multi-view-sheet composition. This is a proposed next assignment, not an automatic third run. Do not publish these as approval-ready, and do not begin modelling.

Parent owns integration, commit/push and publication for Derrick's approval. No model work is authorized before explicit approval.
