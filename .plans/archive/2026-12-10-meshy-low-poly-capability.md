# Meshy can supply the low-poly geometry — reuse the existing results

Status: COMPLETE — read-only investigation validated; archive, commit/push and Coordinator handoff form the closing checkpoint. Bead `aerobeat-web-assembly-wcxdo`, public-doc worker `.1`. Owner pico/session-ac7c7ec8-461f-4036-a216-16f142311665; Coordinator pico/session-43415b9f-d800-4133-977e-393b093a76a8. Findings retrieved December10,2026, approximately21:00–21:09 Eastern (December11 UTC).

## Decision

**Prefer (a), existing-model API remesh, followed by targeted Blender finishing—not regeneration or manual retopology of everything.** The account already has twelve successful remesh results, made earlier today, and two auto-rigs. Do not pay to repeat them. This investigation used GETs only and spent **zero new credits**.

The verified example is Derrick's exact Flow Sword: **166,464 →2,000 triangles**, for an existing recorded5-credit remesh. Its original input SHA matches the supplied GLB exactly. This establishes geometry reduction on the actual source, not just a promised target. It does **not** establish game-ready deformation, exact logos, correct grips or Quest performance. Preserve the separate already-cleaned1,500-triangle saber; the raw-source remesh is a capability example, not its replacement.

Meshy does not replace approved SVG/font branding, body/outfit fitting, shared skeleton/weights, coverage masks or demonstrated shape/deformation corrections. Reuse any of that finishing already done by the asset owner too; this investigation does not assert that all those tasks are still unfinished. The December9 cleanup proposal at16f54616 remains the baseline. No existing model files were edited here.

## Account findings — actual authenticated GETs

The key was absent from the default tool process. Loading the established canonical environment into the shell exposed `MESHY_API_KEY`; Python read it from the environment. The secret was never printed, passed as a command-line literal, saved or committed. No new key, purchase, upload or POST was made.

- `GET https://api.meshy.ai/openapi/v2/balance`: HTTP200, **7,695 credits** =7,585 monthly +110 permanent, observed around21:00 Eastern. This is an observation, not a reservation or a dollar quote.
- `GET /openapi/v2/tasks?type=text-to-3d&page_size=100&page_num=1`:0 tasks, `has_more:false`.
- Same for `image-to-3d`:0 tasks, `has_more:false`.
- Same for `multi-image-to-3d`:2 successful tasks, `has_more:false`, created December9 at18:25:15/21 UTC. Their downloaded GLBs have1,500 and2,078 mesh triangles; neither SHA nor count matches any of the twelve supplied high-resolution files.
- Unfiltered `GET /openapi/v2/tasks?page_size=100`: **19 tasks**, `has_more:false`:2 Multi-image,12 Remesh,2 Rig,3 Image-to-image. The twelve remeshes were created December10 at13:51–14:07 UTC; both rigs at14:22 UTC. Every remesh and rig is `SUCCEEDED`, with `consumed_credits:5` each. These tasks predate this investigation; their creation/approval is not attributed to this Lead.

**Original generation IDs for all twelve high-resolution files were not found in the generation lists.** This does not mean the website assets are absent. The current Remesh contract requires an API-created successful task for `input_task_id`; do not assume a website model ID is interchangeable. Existing remesh requests instead used `model_url`. One names `AeroBeat-Headgear.glb`; most use a generic `model.uploaded.glb`, which alone cannot identify a garment. The exact source-saber match below proves that its existing model URL can be reused/read without another upload. Other twelve-source-to-task mappings are not certified here.

Modern v2 has one task-list endpoint with type filters. `text-to-3d` includes its preview/refine types; v1 tasks remain readable by the same IDs. Page numbering starts at1 and `has_more` drives pagination. All observed lists ended on their first page. No signed model URLs, raw account responses or input image links were retained in Git.

Sources: [Tasks](https://docs.meshy.ai/api/v2/tasks.md), [Balance](https://docs.meshy.ai/api/v2/balance.md), [v2 index](https://docs.meshy.ai/llms.txt).

## Operations, costs and limitations

| Option | Existing input / result | Documented API charge |
|---|---|---:|
| Remesh | `POST /openapi/v2/remesh`; exactly one of `input_task_id` or `model_url`. Existing successful API task ID avoids re-upload; existing accessible model URL also avoids re-upload. |5 credits/request; independently confirmed by the existing account tasks.|
| Retexture | `POST /openapi/v2/retexture`; existing task or model URL. This generates textures, not an exact typography/SVG repair. |10 credits at2K/4K,15 at8K with the default texture model; other texture-model prices vary.|
| Auto-rig | `POST /openapi/v2/rigging`; existing supported task or GLB URL, with rigged GLB/FBX and walking/running outputs. |5 credits/request, confirmed by the existing account rigs. Rigging Check1; extra animation3/action.|
| Regenerate | Text/Image or Multi-image inputs create a new model rather than preserving the supplied mesh. |Default7.5/7.1:20 mesh-only or30 with2K/4K textures. Latest7.5 `add_low_poly:true` adds10; therefore30 mesh-only or40 textured, before other options. Smart Topology single-image T2.5 is5 mesh-only/15 textured, but is not the same twelve original models and does not support Multi-image.|
| Blender retopology/finishing | Local editing, no Meshy request. |0 Meshy credits; artist time remains.|

API credits come from the plan's monthly allowance according to current pricing; buying credits is neither necessary for this observation nor authorized here. Twelve new remesh requests would be60 credits, but **the existing twelve already consumed those credits**. Do not blanket auto-rig every prop or garment; only two body rigs might be relevant, and neither is the requested exact31 skeleton.

Remesh accepts GLB/glTF/OBJ/FBX/STL through a URL up to400MB, or GLB/glTF data URI up to100MB. For files over100MB, the face cap is10million triangles and Draco is unsupported. The112.9MB source headgear therefore exceeds the data-URI limit, but fits the documented URL limits. No upload was attempted here.

`target_polycount` is an **aim**,100–300,000 faces, default30,000. Set `topology:"triangle"` for a triangle budget. Quad output requires OBJ/FBX to preserve quads; GLB splits each quad into two triangles. `decimation_mode` overrides/ignores the explicit count, so omit it when targeting a known budget. Existing outputs actually measured **384,492,497,600,600,800,835,1,200,2,000,2,000,4,000,4,000** mesh triangles. The800 request returning835 demonstrates why final counts must be measured. These counts do not certify entire dressed-scene budgets.

Remesh returns a centered mesh without rigs, animations or morphs. It keeps model size, not original placement. Run it **before** final rig/garment registration, not on a finished weighted character expecting to retain weights.

Sources: [Remesh](https://docs.meshy.ai/api/v2/remesh.md), [Retexture](https://docs.meshy.ai/api/v2/retexture.md), [Pricing](https://docs.meshy.ai/api/pricing.md), [Models](https://docs.meshy.ai/api/v2/models.md).

## Web route: useful fallback, but get the actual quote

Current [web pricing](https://docs.meshy.ai/en/webapp/pricing) and [web Remesh guide](https://docs.meshy.ai/en/webapp/guides/3d-model/remesh) say remesh costs0 credits. The guide offers3K/10K/30K/100K presets and Custom100–300,000; Free is limited to10K, and other targets need a paid plan. It keeps the original separately.

However, the official [Help Center credit table](https://help.meshy.ai/en/articles/10000507-how-many-credits-does-each-generation-task-cost) lists Remesh/Unwrap UV5 and tells users to trust the amount shown before running. **Official sources conflict on web price.** Do not promise it is free. If an asset lacks a reusable API ID/URL, route(b) is sensible: Derrick opens the existing website model, checks the displayed charge and custom target, remeshes, then downloads the result. This avoids a fresh generation and may avoid re-upload. No web operation was performed here.

## Auto-rig is not our custom31 contract

Current v2 docs support bipeds/quadrupeds; humanoid input must face **+Z**, versus AeroBeat's final−Z front. The API triangle cap is380,000, so both raw bases exceed it and need reduction first. The current documented default is Mixamo; nine named skeleton templates are supported, but not an arbitrary custom AeroBeat hierarchy. Documented v2 defaults have28 bones without fingers, while the older version has24. There are no full per-template bind matrices/order in the pages checked.

Importantly, **both existing account rig GLBs actually have24 joints**, not the current documented28. They have an `Armature` root scaled0.01 and skin order:

```text
Hips Spine02 Spine01 Spine neck Head head_end headfront
LeftShoulder LeftArm LeftForeArm LeftHand
RightShoulder RightArm RightForeArm RightHand
LeftUpLeg LeftLeg LeftFoot LeftToeBase
RightUpLeg RightLeg RightFoot RightToeBase
```

Those older results remain readable through v2; reading a task through v2 does not upgrade its rig. Their base GLBs contain an animation named `Armature|clip0|baselayer`; output also supplies separate walking/running GLB/FBX links. Skeleton names, root scale, missing Root/twist/wrist/elbow helpers and binds do not satisfy AeroBeat's required31-joint contract. Renaming or claiming “Unity/Blender compatible” is not enough. Reuse/adapt weights only after fitting the actual requested rig; no automatic drop-in rig or recorded-motion compatibility is certified.

Existing rig IDs: `01a26054-ff7d-745f-8b8a-8f114107b673` and `01a26055-1dc6-7637-b7b8-b3fbd72fa0f0`. Read-only GLB parsing confirmed one24-joint skin each; files5,209,412/5,873,136 bytes. No rigs were created by this inspection.

Sources: [Rigging API](https://docs.meshy.ai/api/v2/rigging.md), [migration](https://docs.meshy.ai/en/api/migrate-to-v2), [web rigging](https://docs.meshy.ai/en/webapp/guides/3d-model/rigging), local `design/ghosts/evidence/round6-standard-001/contract-005/rig-contract.json`.

## Existing trial: real count and actual look, zero new spend

Task `01a26038-d809-75a7-9441-9525fc2e4e32`, created December10 at13:51:11.992 UTC, is already `SUCCEEDED`. Its stored request uses a model URL, `topology:"triangle"`, `target_polycount:2000`; recorded charge5 credits.

- Downloaded original:15,222,040 bytes,166,464 active-scene triangles, SHA `f19077eb4c92c03d65d8b6de87a2d43f5e088332527ac68eb0d3bfbdfdf94916`—**exactly** the supplied `AeroBeat-Flow-Sword.glb` inventory hash.
- Existing output:7,537,720 bytes,**2,000 active-scene triangles**, SHA `220d65ef13fed9564abf06c2e073a00f8c337a28089ca01c69823979bcaaac60`, no skin. Parent parsed real GLB2 headers/accessors and traversed the default scene; this is not merely Meshy's requested count.
- Actual Meshy task thumbnail, opened by parent: `design/ghosts/evidence/meshy-capability-001/01a26038-d809-75a7-9441-9525fc2e4e32-thumbnail.png`,512², SHA `b0a24b9cf343de09a3f49bf3bb5bfdb3f00c50d0b150f9d57ab278dd887819c8`. The cyan blade and looped dark hilt remain recognizable at thumbnail scale. This is a service thumbnail, not an independent turntable, close-up logo judgment, deformation test or game render.

No new trial is justified: an exact-source trial and the subsequent completed batch already exist. Inspecting them satisfies the capability question without duplicate spend. Keep the production saber owner's already-done fixes; do not overwrite them with this raw-source experiment.

## Recommendation by route

1. **(a) API remesh — preferred and already demonstrated.** Reuse the existing outputs/URLs; do not redo the batch. Count actual triangles and inspect deformation where relevant. Retain manual finishing where the result demonstrates a defect.
2. **(b) Derrick's web Remesh — fallback for website-only assets or inaccessible API inputs.** Check the real charge first because official pricing conflicts.
3. **(c) Regenerate as low-poly — not first choice.** Higher default cost and risk of losing the supplied identity/shape. Consider only if a remesh demonstrably fails and C4 authorizes the cost. New low-poly generation also does not guarantee our31 rig, lettering or outfit fit.
4. **(d) Blender — targeted work remains, wholesale hand retopology need not be the starting point.** Finish the custom rig/weights, fit the clothes/props, correct branding and any demonstrated topology/shape problems. No new asset edits are authorized by this findings document.

## Acceptance, checkpoint and next owner

`ui_fidelity`: N/A. Native tracker owner is this session; new source-only functional keys: `meshy-capability.account`, `meshy-capability.operations`, `meshy-capability.existing-sample`. Retain earlier requirements; no visual/game/installed/Quest pass is inferred.

Actual checks: authenticated balance and four complete task lists HTTP200; GLB SHA/count inspection of all14 available static model outputs; exact-input/source match plus active-scene count on the2K saber; both rig GLBs parsed; official documentation independently checked by worker and parent. Two old Multi-image results and unmatched batch labels remain explicitly qualified. Only the requested example thumbnail is retained;13 temporary thumbnails created during inspection were removed. No raw559MB sources or downloaded model binaries were copied into Git.

Closing checkpoint: archive and commit/push this document plus the sample; close investigation Beads, disarm the hourly timer and deliver the verified Git revision to C4. C4 explicitly confirmed reuse of the twelve already-paid remeshes and two rigs during this investigation. Resume only with a new bounded assignment from C4; do not restart this completed API/docs check or repeat paid jobs. C4 reconciles the existing batch/rigs with its current asset work; no extra remesh authorization is needed for this finished read-only investigation. Existing cleanup follow-up4s8b4 and integration77urm remain the relevant previously filed lanes rather than duplicate new implementation tickets.
