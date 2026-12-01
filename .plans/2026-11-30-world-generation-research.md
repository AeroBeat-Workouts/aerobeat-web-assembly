# World generation for the frutiger-aero 360° place: research

Status: RESEARCH ONLY, 2026-11-30. Asked by Derrick after rejecting panoramas A–F. Task Lead for menu themes. Nothing was installed or run. Every licence and price below was read from the primary source linked next to it.

## Verdict

**Pilot two commercially safe tools on the DGX Spark that generate the whole 360° view in one pass:**

1. **Qwen 360 Diffusion.** This is a 360° LoRA (a small add-on model) for Qwen-Image. It makes a whole panorama from text in one go, and is the most likely to give a coherent, "natural logic" world. Licence: the LoRA is MIT and Qwen-Image is Apache-2.0.
2. **FLUX.2 [klein] 4B base with the nomadoor "360 ERP outpaint" LoRA.** Licence: Apache-2.0. This is the one that gives **compass control**: you paste reference views onto a blank 2:1 canvas at chosen directions (city north, cliff west, bridge east, meadow south), and it fills in everything else as one seamless 360°.

The two can be chained:
- Qwen-360 for a coherent first pass from a detailed prompt.
- Or klein-outpaint from our own placed views, so layout is guaranteed.

Then upscale (equirect-aware) to 4K–8K for the sky.

**Why A–F failed:** each was four separate photos with the gaps inpainted afterwards, so the joins have no shared logic. Both picks generate the full sphere jointly: one diffusion pass over the whole 2:1 canvas, trained on real 360° images.

**Not recommended, and why:**
- **HunyuanWorld 1.0, LayerPano3D, Matrix-3D (panorama step), DiT360:** built on FLUX.1-dev or FLUX.1-Fill-dev, which are non-commercial. HunyuanWorld 1.0 would otherwise be the strongest open text-to-panorama-plus-layered-mesh model.
- **World Labs Marble:** the best layout control (per-azimuth image input, depth-to-panorama) and commercially licensed on paid plans. But it is shutting down: credit sales end 8 Dec 2026 and the service ends 8 Jan 2027. Panoramas are only 2560×1280.
- **HY-World 2.0 / HY-Pano 2.0 (Tencent):** a newer, coherent, full 3D world (panorama, then Gaussian splat and mesh). The Tencent licence excludes the EU, UK and South Korea and needs a separate licence above 1M monthly users. The full pipeline wants several big GPUs. Keep it as a fallback only, via its Qwen-Image-Edit backend or the ~¥5 per panorama API.
- **Google Genie 3/4, Skywork Matrix-Game, HY-World 1.5:** interactive video streams only. There is no panorama or 3D file to keep.
- **Meta WorldGen:** a paper only; no code or weights.
- **Blockade Labs Skybox AI:** a hosted service with 4K–16K output and sketch "remix". It is commercially usable only on the **Business plan, $140/month**, and the API needs at least Standard. A reasonable paid fallback if the local pilots disappoint.

## Comparison

| Model | Output | Licence (commercial?) | Runs on Spark? | Layout by compass | Notes |
|---|---|---|---|---|---|
| **Qwen 360 Diffusion** ([HF](https://huggingface.co/ProGamerGov/qwen-360-diffusion)) on [Qwen-Image-2512](https://huggingface.co/Qwen/Qwen-Image-2512) | equirect 2048×1024 (trained size; other sizes give unstable horizons) | **Yes**: LoRA MIT ([LICENSE](https://huggingface.co/ProGamerGov/qwen-360-diffusion/blob/main/LICENSE)), base Apache-2.0 | Yes, probably. 20B base, bf16 about 40 GB, plain diffusers/ComfyUI; aarch64 untested | Text only, plus img2img from a painted layout (untested) | Dec 2025, same author as the SDXL-360 we used. Seam: needs edge blend or circular padding ([ComfyUI-DiT360Plus](https://github.com/thomashollier/ComfyUI-DiT360Plus) workflow). Poles: unknown |
| **FLUX.2 klein base 4B + nomadoor 360 ERP outpaint LoRA** ([4B LoRA](https://huggingface.co/nomadoor/flux-2-klein-4B-360-erp-outpaint-lora)) | equirect 2048×1024 | **Yes**: base 4B is Apache-2.0 ([HF](https://huggingface.co/black-forest-labs/FLUX.2-klein-base-4B)); the LoRA follows the base licence. (The 9B variant is non-commercial: do not use) | Yes. About 13 GB VRAM, diffusers `Flux2KleinPipeline` or ComfyUI | **Yes**: reference images projected onto a 2:1 canvas at the chosen directions ([Panorama Stickers nodes](https://github.com/nomadoor/ComfyUI-Panorama-Stickers)); the LoRA fills the rest | Works with the base (undistilled) model only. Trained mostly on realistic scenery, so a stylised look is less stable. Left/right seam "still difficult", so a seam-inpaint pass may be needed |
| HunyuanWorld 1.0 ([repo](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0)) | equirect 1920×960 plus a layered mesh (sky, background, objects) | **No**: open weights are a FLUX.1-dev LoRA; the Tencent licence also excludes the EU/UK/KR | Memory fits; x86-pinned dependencies | Text or one image; no compass control | Best open benchmark scores in 2025; would be the pick if commercially licensed |
| HY-World 2.0 / HY-Pano 2.0 ([repo](https://github.com/Tencent-Hunyuan/HY-World-2.0)) | panorama (960×1952 default) then 3DGS plus mesh | Tencent community licence: commercial **outside the EU/UK/KR**, separate licence above 1M MAU, no training other models on outputs. The Qwen backend's base is Apache-2.0 | The panorama step's Qwen backend probably runs; the full world wants ≥4 GPUs plus a vLLM server. Hosted: about ¥5/panorama, ¥80/scene | Needs an input image; placement is learned and cannot be pinned to a heading | Apr–May 2026. The territory exclusion is a real issue for a worldwide game |
| World Labs Marble ([API](https://docs.worldlabs.ai/api/reference/worlds/generate), [pricing](https://docs.worldlabs.ai/api/pricing), [shutdown](https://docs.worldlabs.ai/discontinuation)) | equirect 2560×1280, Gaussian splat (SPZ/PLY), meshes | Yes on paid plans ([ToS §3.3](https://docs.worldlabs.ai/terms-of-service)) | Hosted only; about $1.20–2.48 per world | **Best**: up to 4–8 images with an `azimuth` each; depth panorama to RGB | **Closing**: no new accounts; ends 8 Jan 2027 |
| Skywork Matrix-3D ([repo](https://github.com/SkyworkAI/Matrix-3D)) | 1024×512 panorama, panoramic video, 3DGS | MIT code, but its panorama step loads FLUX.1-dev (no); the video step (Wan) is OK | Fits; heavy CUDA source builds | Our own panorama in, plus a camera path | Usable only to lift *our* panorama into 3D; splat code partly non-commercial |
| LayerPano3D ([repo](https://github.com/3DTopia/LayerPano3D)) | layered 3DGS panorama | Repo Apache-2.0, but its panorama LoRA needs FLUX.1-dev (no) | — | Text | SIGGRAPH 2025 |
| DreamScene360 ([repo](https://github.com/ShijieZhou-UCLA/DreamScene360)) | panorama to 3DGS | "Other"/research licence (unclear, treat as no) | — | Text | ECCV 2024; older |
| Meta WorldGen ([paper](https://arxiv.org/abs/2511.16825)) | traversable 3D world | Not released | — | — | Research only |
| Google Genie 3/4 ([Genie 4 API](https://ai.google.dev/gemini-api/docs/models/genie-4)) | 720p interactive video | API terms allow use, but there is no reusable asset | Hosted, about $6/minute | Text or one image | Not an asset generator |
| Blockade Labs Skybox AI ([plans](https://skybox.blockadelabs.com/plans)) | equirect 4K (Model 4) to 8K–16K | Commercial licence on the **Business plan only ($140/mo)** | Hosted | Sketch "remix", styles, prompts | Proven skybox product; the per-asset cost is fine, the plan cost is not trivial |

## Recommended pilot (one Spark window)

1. **Layout canvas.** Make a 2048×1024 control image. Paste reference views at their headings: north = the glass tower and domes across the lagoon, west = the cliff and falls, east = the monorail bridge, south = the meadow. Use the Panorama Stickers projection so they sit correctly on the sphere. Our existing concept cards and panorama crops can supply the references; FLUX.2 klein 4B itself can make fresh ones.
2. **Fill (pilot 2).** Run FLUX.2 klein base 4B with the outpaint LoRA, 4–8 seeds. Check that the joins between areas now make sense (water edges continue, the horizon is level, the light comes from one sun).
3. **Coherent alternative (pilot 1).** Run Qwen-Image-2512 with Qwen 360 Diffusion from a single detailed compass prompt, 8 seeds. Optionally use img2img from step 2's best result at strength 0.3–0.5 to unify style and light.
4. **Seam and upscale.** Apply the 360 edge blend, then an equirect-aware ×2–×4 upscale with circular padding, as in the A–F pipeline: to 4096×2048, or 8192×4096 for VR.
5. **Review.** Use the existing viewer page (`design/theme-concepts/frutiger-aero-360/`) for Derrick's pick. Same contact sheet: N/E/S/W/up crops.

Success means Derrick sees one continuous place: no zone edges, consistent light and horizon, and the compass layout as asked.

## How it fits our layers

- **Sky and far world (panorama):** the output of the pilot replaces `assets/sky/frutiger-aero-360-*.jpg`. Nothing else changes. The theme already ray-casts the near meadow and lagoon from the panorama's own colours, so the horizon meets the ground without a seam.
- **Mid scenery (cards):** where the panorama is too soft up close (the tower, domes, cliff), cut cards from the same generated image or from klein reference views. Using the same source keeps the style matched.
- **Near (real 3D):** unchanged: ground disc, grass, daisies, water, fish, balloons, bubbles.
- **Later, depth or 3D:** if we want parallax in VR, lift the chosen panorama with a commercially safe depth or splat step. Options:
  - Depth-Anything-V2-Small (Apache-2.0; the larger sizes are non-commercial, so check before use);
  - Tencent WorldMirror (territory-limited);
  - Matrix-3D's Wan video stage with our own splat trainer.

  That is a separate decision; the panorama alone fixes the "no natural logic" problem.

## Open points

- None of the pilots has run on the Spark yet. aarch64 builds of diffusers and ComfyUI are routine, but untested here. We need a Spark window from the Spark Center Coordinator.
- The FLUX.2 klein LoRA was trained mostly on photoreal scenery. The frutiger-aero look is stylised, so it may drift. The fallback is a Qwen-360 img2img pass.
- Both open models top out at about 2K native, so the VR sky depends on a good equirect upscale.
- If the local pilots fail: Blockade Labs Business ($140 for one month, 16K, sketch remix, commercial licence) is the paid fallback. That is a purchase decision for Derrick.
