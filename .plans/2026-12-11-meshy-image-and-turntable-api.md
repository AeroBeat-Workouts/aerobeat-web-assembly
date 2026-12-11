# Meshy can generate reference images, but Blender still renders the exact model

Status: COMPLETE read-only research. Parent Bead `aerobeat-web-assembly-5lls0`, worker `.1`. C4 requested this small check alongside v46kl. No credentials, account calls, uploads, generation or spending. Worker ef2c8583 researched official docs; Lead ac7c7ec8 independently fetched the current OpenAPI on December11 at09:06 Eastern and verified the relevant operations across all27 documented paths.

## Decision

**Yes:** Meshy has public text-to-image and image-to-image APIs, including AI-generated front/side/back reference views. It can cover concept/reference image generation before image-to-3D. Actual quality and view consistency still need an approved trial; documentation does not prove it beats the Spark tools.

**Partial:** new single-/multi-image-to-3D jobs can return actual front/right/back/left model thumbnails. Do not start a paid 3D job merely to get previews of an existing model.

**No documented public v2 endpoint:** arbitrary-GLB camera rendering or a deterministic model turntable/movie. Keep Blender for exact mesh inspection, multiview renders, cleanup, final binding and game exports. Meshy's website Scene/AI-video workflow does not establish geometry-faithful rendering or an equivalent public API.

## Image APIs and prices

Base `https://api.meshy.ai`; POST `/openapi/v2/text-to-image` and `/openapi/v2/image-to-image`.

Both need an explicit model and nonblank prompt. Image-to-image accepts1–5 reference images, or the successful API task ID of a prior Text/Image-to-Image job; task ID wins if both are supplied. References are JPEG/PNG/WebP, at most20,000,000bytes each, at least32pixels per side, via accessible URL or data URI. No GLB, camera matrix, seed or output-resolution field is documented for these image requests.

`generate_multi_view:true` requests separated transparent front/side/back PNGs. It cannot combine with an explicit aspect ratio or opaque background. A task can succeed with fewer than3 views, so inspect results before feeding them to 3D. These are generated new views, not camera renders of a supplied model. Text-to-image also has A-/T-pose options; posed Nano-banana requests route to Pro, so do not assume the cheapest price.

Published credits per request:

| Model | Text-to-image | Image-to-image |
|---|---:|---:|
| nano-banana | 3 | 3 |
| nano-banana-2 | 6 | 6 |
| nano-banana-2-lite | 3 | 3 |
| nano-banana-2-1 | 4 | 4 |
| nano-banana-pro | 9 | 9 |
| GPT image models | 9 | 12 |

No separate multiview surcharge is listed. API pricing requires Pro or above. Do not spend without Derrick/C4 authorization and the applicable quote.

## How it fits

Approve reference images → single-image-to-3D for exactly one output, or multi-image-to-3D for a multiview task (1–4 references, front first) → optional remesh/retexture → rig if needed → Blender cleanup, exact AeroBeat31 binding and final validation. Remesh/retexture precede rigging because remesh strips the rig/animations. Use PBR-capable textures for realistic theme assets; base-colour-only output is not equivalent.

Existing costs from the official pricing: standard3D20 mesh-only/30 textured2K–4K, lower-cost6-lite or single-image Smart Topology5 mesh-only/15 textured where supported; remesh5, retexture10 at2K–4K/15 at8K, rig5. Model/quality options can add cost. Reuse existing paid results first.

Single-/multi-image-to-3D accept `multi_view_thumbnails:true`, with512(default) or1024 square thumbnails and about5seconds extra processing. This is a generation result option, not a reusable model-render endpoint. Video-to-motion takes video IN and exports skeletal motion; it does not render video OUT. Website AI Image Render requires a prompt, and Send to Video animates that image generatively. Its guide recommends Blender/Arnold for complex rendering. Website scene/video model choices, exact costs and limits need the actual pre-run panel.

## Official sources (checked December11,2026)

- [Current OpenAPI](https://docs.meshy.ai/api/v2/openapi.json)
- [Text-to-image](https://docs.meshy.ai/api/v2/text-to-image.md)
- [Image-to-image](https://docs.meshy.ai/api/v2/image-to-image.md)
- [API pricing](https://docs.meshy.ai/api/pricing.md)
- [Single-image3D](https://docs.meshy.ai/api/v2/image-to-3d.md) and [multi-image3D](https://docs.meshy.ai/api/v2/multi-image-to-3d.md)
- [Scene composition/Image Render](https://docs.meshy.ai/en/webapp/guides/scene-video/scene-compose) and [AI video](https://docs.meshy.ai/en/webapp/guides/scene-video/video-generation)

No image quality, identity consistency, geometry fidelity, account-specific access or game/Quest performance pass is claimed. Next: C4 may choose an explicitly priced image trial for a future new asset; current v46kl corrections reuse existing geometry and do not wait on that decision.
