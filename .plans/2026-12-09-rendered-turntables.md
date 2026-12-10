# Turntables from Derrick's original renders

Status: active. C4 relays Derrick's December9,22:03 direction and22:10 successful Meshy knee-pad example. Parent Bead `aerobeat-web-assembly-q1hna`; native goal belongs to session-ac7c7ec8-461f-4036-a216-16f142311665. Coordinator: pico/session-43415b9f-d800-4133-977e-393b093a76a8.

## Decision and next check

Use Derrick's renders as the only design/conditioning source. The earlier sheets inherited our models' mistakes and are superseded, not approved. First inspect his supplied knee-pad GLB and prepare clean glove views. Then run the smallest source-conditioned image-edit/multiview attempt for the saber and ghost on the assigned Spark-B window. Judge actual images, not our meshes or numeric silhouette scores.

Repo: `/home/derrick/.dsh/projects/aerobeat/.ghosts-runtime-candidate`, preserve detached HEAD and foreign work; explicit owned commits, push `HEAD:ghosts-xke31-ingame-review`. Outputs: `design/ghosts/evidence/turntables-003/`, PNGs and index.html. No game/model/rig changes in this reference stage. `ui_fidelity`: N/A, reference art; no approved UI mockup.

## Approved product slices

1. Inspect `.incoming/derrick-meshy-20261209/AeroBeat-Kneepad.glb` under the AeroBeat root. Count triangles, inspect topology/textures/PBR. Add the unchanged model and source turntable as the quality benchmark. Separate observed settings from unknowable model-version/request settings.
2. Crop Derrick's existing glove render into clean separate single-view images. Preserve artwork; no reconstruction from our glove. Centre/pad consistently, remove labels/context panels, retain the original for direct comparison.
3. Render-conditioned saber views: front/side/back/top/3q. Keep the original curved hand grip, not a cup/loop. Only extend the blade to the current1.5-unit game's hilt0.36/blade+tip1.14 ratio. Do not repeat the earlier sizing error.
4. Render-conditioned ghost T-pose views: front/front3q/side/back3q/back. Preserve the original chest/glute size and head/neck alignment. No b72/b110 or any own mesh as input, silhouette guide or tracing surface.
5. Fresh critics compare actual images/crops against ORIGINAL renders and across views. Correct demonstrated in-scope mismatches. Packet README/board disclose proposed unseen details and readiness, not human approval. Commit/push and hand off to C4.
6. After required human view approval, Meshy calls use included Pro credits only, balance checked first, private, environment key only, no paid POST retries/top-ups. Match actual knee-pad benchmark quality/settings when observable; do not infer an exact requested polycount/model version from appearance alone. Render/compare and fit only under that approved next stage.

## Resources and boundaries

C4 native goal203 assigns whole Spark-B under claim14933e47ae114fcb9a5479bca18a7c0a and states Opus is paused. Verify live claim/headroom before heavy work; use native CPU/memory/runtime caps and collect PID/TID/cgroup/unit/GPU/driver return before opening images. Reuse cached commercial-safe image tools first; no heavy Pico fallback. No new paid/public work, credentials in files/logs, overwrite of other owners, or authority transfer to siblings.

Current observations: both original knee-pad and glove posters contain four full-object views plus detail/context panels. API docs prefer separate single-angle inputs; no documented dedicated video turntable mode. Existing trial client used Meshy7.5/PBR2k but only1500/2000 target faces; do not blindly reuse its bad inputs/low budgets. The current process lacks MESHY_API_KEY; no API call made.

Native acceptance remains owned here; new row keys planned `turntables003.knee-benchmark`, `.glove`, `.saber`, `.ghost`. Historical rows remain; earlier body readiness must be marked superseded by Derrick's rejection, not counted as current approval. No duplicate live matrix.

## Execution record

Parent owns image generation, benchmark integration, board and final handoff. Bounded child tasks: knee-pad binary/material/topology inspection, and literal glove crop preparation. Neither child models, submits Meshy jobs or uses heavy compute. Record actual launch IDs and verified states here after birth. Next executable check: inspect the supplied GLB and generate/open the actual glove crops while parent checks the cached image-edit pipeline.
