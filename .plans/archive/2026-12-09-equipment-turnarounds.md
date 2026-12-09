# Consistent equipment concept sheets

Status: reference-art assignment complete; ready for Derrick's review, not approved for modeling.
Approved: Derrick via C4, December9 at14:32ET.
Owner: Task Lead session-ac7c7ec8-461f-4036-a216-16f142311665.
Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8 only.
Repository: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`, detachedHEAD; push `HEAD:ghosts-xke31-ingame-review`.
Bead: `aerobeat-web-assembly-yddvd.13.31.10`.
Goal round cap: Maximum safe integer.

## Outcome and next decision

**Two coherent, dimensioned concept PNGs and the approval board are complete. C4 should show them to Derrick. No new modeling, model export or paid generation is authorized until he approves the references.**

Outputs: `design/ghosts/evidence/turnarounds-001/{saber-turnaround.png,glove-turnaround.png,index.html}`. Each sheet has front, side, back, genuine end-on TOP and a distinct three-quarter, with one object and one scale across its five views. Existing source assets supply proportions and camera projections. Original renders supply simplified Frutiger Aero style, not shape truth.

The final method is simple deterministic2D painting over read-only existingGLB projections. The Saber strap is an explicitly disclosed2D design proposal. No mesh, source asset, rig, SDK or default changed. Inherited faceting and simpler details remain visible; the README and independent reviews explain them plainly.

## Completed slices

1. **Measurements:** child749a7df6, Bead.10.1 closed. Actual Saber0.750asset units × configured2 =1.500world units(WU):0.360hilt/1.140blade. Frozen hand0.219337×0.233544×0.143041WU. Proposed Glove0.280W×0.320H×0.190D and strap opening0.24alonghilt×0.16outwardWU. WU is not automatically metres; sizing is not accepted posed fit. Sources: `dimensions.md`.
2. **Actual camera guides:** Bead.10.4 closed. Parent took over only after worker0b7b95ce unclaimed. Corrected temporary Glove orientation/world-axis scaling and TOP up, not mesh geometry. Actual guide003 succeeded and fully returned before inspection. Saber400pixels/WU; Glove1500pixels/WU. Scale differs between sheets and is explicitly disclosed.
3. **Final concept art:** parent owns Saber; child0ff135c8 owns completed Glove, Bead.10.5 closed. Scripts `scripts/draw-{saber,glove}-turnaround-005.py` read existing assets and draw PNGs locally with Pillow/standard library. No GPU, download or remote work for this finish.
4. **Fresh literal review and correction:** Saber critic9023edc9/.10.6 initially found dark blade fill and dull tip seam. Both paint defects were corrected; focused followup.10.8 is READY FOR HUMAN CONCEPT REVIEW. Original005 image/review remain preserved. Glove critic5a580a4e/.10.7 inspected all views and nine literal zoom crops; READY FOR HUMAN CONCEPT REVIEW. No required turnaround defect remains demonstrated. Neither verdict is human approval or fit/game acceptance.
5. **Documentation and delivery:** final board/README link the real PNGs, measurements, reviewers, method, residuals and failed attempts. Explicit owned files are committed/pushed; final Git identity is in the completion handoff. Completed plan archives under `.plans/archive/`.

## Checks and evidence contract

This is reference art, not production UI; `ui_fidelity` is not applicable. Parent opened both actual1536-square sheets. Fresh critics compared original style crops, all five views and close-up joins/attachments/tips or cuff/thumb/lens/palm boundaries. Local artifact checks passed: two script syntaxes, two PNG sizes, six scale bounds, two ruler endpoints, unchanged originalGLB hashes and local board targets. No browser/installed/Quest evidence is claimed or required for this artifact-only assignment.

Live acceptance belongs to this owning session's `turnarounds.saber` and `turnarounds.glove` rows, reference `C4-equipment-turnarounds-2026-12-09-1432`, build `equipment-turnarounds-005`. Do not duplicate their live matrix here. All original38 body rows remain required and untouched, with old evidence honestly non-current for this new art build. Body art remains unaccepted; rig31joints/32matrices/512floats, SDK/defaults and helmet hold are unchanged.

## Preserved failures and resource return

FLUX001/002/004 completed but changed views/details; all raw outputs, settings and physical-return records remain. Actual004's false Saber TOP and duplicated/missing Glove badge prompted the deterministic2D finish, not another blind diffusion loop. Rejected Meshy trial remains closed NOTYET; no additional paid call.

Guide003: actual4PIDs/44TIDs, container and both cgroups absent; GPU empty, native unit inactive/MainPID0 and local driver collected before images. FLUX004: actual1PID/33TIDs and scope absent, GPU empty, MainPID0/unit not found and local driver collected before images. All parent jobs and worker jobs are collected. No heavy workload remains.

Historical B authority was C4 claim14933e47ae114fcb9a5479bca18a7c0a, named `dgx-spark-b.tail613fcb.ts.net`, CPU8–15/<64GiB/noSwap/native300s/local330s, Opus0–7 untouched. This completed art assignment grants no new compute. No foreign-process/claim control, installs/downloads/pulls or new geometry.

Checkpoints: pre004 inputs `0e5fc1e`; preserved actual004 failure/pivot `522cd82e`; deterministic candidates and first Saber findings `e9f7dd6e`. Final pushed commit is reported to C4.

## Remaining decision and followup

- Derrick decides whether the intentionally simpler style is suitable. Saber omits ornate emitter/control/pommel details; Glove has a faceted outline, planar cuff and stepped painted recesses. These are disclosed art choices, not hidden accepted fit. A request for style revision remains art work, not permission to model.
- P3 `aerobeat-web-assembly-s2lmb` is open/unassigned for C4's reported BeatSaver/Vite dependency-provenance drift. It was not reproduced in this art lane. If repeated, it can block a later web build, not these static references. Recommendation: leave separate for normal engineering triage; no build guard was bypassed or changed.
