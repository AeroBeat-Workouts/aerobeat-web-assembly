# Consistent equipment turnaround sheets

Status: approved assignment from Derrick via C4, December9 14:32ET; active.
Owner: Task Lead ac7c7ec8, reports only to pico/session-43415b9f-d800-4133-977e-393b093a76a8.
Repo: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`, detached HEAD; push `HEAD:ghosts-xke31-ingame-review`.
Parent Bead: `aerobeat-web-assembly-yddvd.13.31.10`.

## Current decision and next check

**Create concept references only. No new modeling or Meshy spend until Derrick approves the sheets.** Two actual FLUX passes completed and fully returned. Neither is usable yet. The second fixed view count and blade proportions, but some labeled views still change the object. The next executable check is to render existing prop blockouts with real fixed orthographic cameras, then use those as image-edit guides. This is permitted proportion guidance, not new geometry or model export.

Worker0b7b95ce handed back the existing-prop guide task, Bead.10.4, after two actual attempts. Native Blender was absent, so **C4 approved the cached `aerobeat-pilot-blender:local` container at15:56** under CPUs8–15/64GiB/no swap/300s/full return. The first render failed for unavailable optional denoising; disabling it produced ten views in2.701s with genuine full return (4PIDs/46TIDs, both cgroups/container gone, local driver collected). Parent inspected both sheets after reading return records. Saber cameras/scale are valid. Glove's native distal axis was assumed incorrectly: its front is the wrist mouth and TOP is not knuckles. Parent takes the small remaining orientation fix directly: whole-root Rx90, then world-axis envelope scaling, plus explicit TOP camera up. No geometry change. Preserve both attempts. Next bounded check16:26–16:32ET; no FLUX or image review overlaps it. Opus on CPUs0–7 remains untouched.

Read-only measurements are complete. Canonical Saber length is **0.750 asset units**; current Flow/ghost scale×2 gives **1.500 world units (WU)**, comprising0.360 hilt and1.140 blade/tip. Label both, not0.75 as configured WU. WU is not automatically metres. The measured frozen hand envelope is0.219337×0.233544×0.143041WU. Proposed Glove outer dimensions0.28×0.32×0.19WU and strap clear opening0.24×0.16WU are design targets, not accepted fit. Sources and transforms are in `dimensions.md`.

## Deliverable

- Two PNG sheets and `index.html` under `design/ghosts/evidence/turnarounds-001/`.
- Each: front, side, back and genuine end-on TOP orthographic views of the **same object at the same scale**, neutral background, distinct three-quarter, scale bar and true game dimensions.
- Original Saber/Glove renders in the incoming December8 folder provide **simplified Frutiger Aero style**, not orthographic geometry truth.
- Saber length matches the actual asset/configuration; a substantial strap wraps the frozen hand. Glove dimensions accommodate that hand. Existing blockouts may guide proportions; no new model is authorized.
- Fresh literal critics inspect view consistency, scale and style. Correct demonstrated defects, not labels. Final handoff is C4→Derrick approval, not game-ready acceptance.

## Execution and resume point

1. **Complete:** measurements and parent GLB/SDK checks. Child749a7df6/.10.1 closed. Failed Meshy trial remains closed NOT YET at exact-remote118717c1c74b78e40fa1b691e97312cc262c7356; archived trial failures unchanged.
2. **In progress:** generate coherent references. Pass001 from0194864 produced two1536×1024PNGs, missing required views/proportions. Fresh critics58ea2f3e/.10.2 and0347d97e/.10.3 closed NOT YET. Pass002 fromef04b2ee produced two1536-square PNGs: five slots, but false TOP/profile/three-quarter and changing Glove detail. Parent rejected it without another review loop. Both passes' raw files/logs/return records are retained. `generation-diagnosis.md` records observed failure versus hypotheses. Parent finishes the handed-back Glove whole-object orientation correction; then use actual camera guides and a simpler same-object front rather than copying an ornate style image into a different view.
3. **Pending:** inspect new actual outputs after return, correct specific defects, add labels/rulers and obtain fresh literal final critics. No new scoring system or inferred 3D-proof claim.
4. **In progress, not delivered:** README and index honestly show failed drafts. Finish the two dimensioned sheets, settings/limitations/review outcome, commit/push exact remote and Dolt, then send C4 the approval packet. Stop before modeling.

## Resource and approval boundaries

C4 owns B claim `14933e47ae114fcb9a5479bca18a7c0a`, GPU true/whole machine/no Spark Center recipe. This lane uses **CPUs8–15, below64GiB**, no swap. Opus uses0–7. Worker rechecked the assigned claim, named host, GPU-empty state,114GiB available memory and2.5TiB disk at15:42–44; refresh admission before load. Host's pre-existing1.9GiB swap use is not ours and must not be changed.

Use one heavy model/render at a time. Native user-unit limits remain required for the controller. The C4-approved cached container additionally needs actual runtime kernel cpuset8–15, memory64GiB and swap max0, an independent≤300s deadline, all-observed-process/thread monitoring and exact owned-container cleanup. A Docker client confined in a user unit does not by itself confine the actual renderer. Full return must include actual container/cgroup/process/thread absence, inactive unit/MainPID0, empty GPU list and collected local driver before image review or another heavy job. Local driver remains0–7/8GiB/no swap/330s. No foreign-process control, claim mutation, A/C/D, installs, downloads, pulls, speculative containers, TRELLIS or nvdiffrast. Reuse only the explicitly approved cached image.

## Validation and documentation

This is reference art, not a product UI change; `ui_fidelity` is not applicable. Original body38rows/266definitions, rig31/32 matrices and512 palette floats, SDK/defaults and helmet hold remain unchanged. Live artifact checks are acceptance-tracker rows `turnarounds.saber` and `turnarounds.glove`, owned by sessionac7c7ec8-461f-4036-a216-16f142311665. The original38 body rows remain untouched; adding these two reference-art rows is not new body acceptance. Do not reinterpret old body approvals as equipment approval. Validate actual view content, common scale and labels, with honest residuals. Generation completion and artifact hashes are not geometry, posed-fit, installed or Quest proof. Beads and this plan are durable truth; the DSH goal/task list mirrors their milestones.
