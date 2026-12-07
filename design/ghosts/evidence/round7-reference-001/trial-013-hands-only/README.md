# Trial 013: single hand attempt failed; do not retry or publish on the review page

The Lead inspected the actual whole image and raw hand pair at19:32. Fingers still splay or curl downward and show mask-edge cutoffs. Actual RGB equality outside the two hand masks passes; approved012 itself is unchanged. Full result, prompt and cleanup are in `run/README.md` and `run-final-cleanup.txt`.

C4's19:34–35 disposition: this was a 'see if' attempt. Keep012 as the approved body reference, do not publish failed013, and continue the approved views/Blender/posing path. Model proper open flat T-pose hands directly on the R6 skeleton. No further2D hand retries. This completed attempt is not successful hand-art acceptance.

## Earlier CPU preparation — mask and source reviewed19:24

The Lead personally opened original012 and the actual red-mask/yellow-context overlay. Both editable regions cover the hands and a short wrist blend, not the forearms/body. The native inpaint method and all108 helper lines were reviewed. Independent parent tests passed: three conspicuous substitute patches each leave every pixel outside the fixed binary mask identical; alpha stays inside the mask; paired atlas dimensions and source compilation pass. This is preparation only, not evidence of corrected generated hands. Checkpoint this source/preparation before the single separately authorized run.

Derrick approved exact 012 (SHA256 ab550a19a6a902665b812bbf68aae5a8aed2a1c892bf4acc75240b61b4a4a228) as the starting point. This slice changes only both hands to open/flat, fingers straight and together, relaxed thumbs, palms down. No body, pose, feet, style or background changes outside the fixed hand masks. No model call has run.

## Supported method

The actual installed `Flux2KleinInpaintPipeline` imports successfully on CPU. Its constructor uses the same cached scheduler/VAE/text encoder/tokenizer/transformer and `is_distilled` setting. Its call accepts `image`, `mask_image`, `image_reference`, `padding_mask_crop` and `strength`. Inspected installed source: white mask pixels repaint; denoising blends original latents outside the mask (line 1224). Decoding can still change pixels, so native inpainting alone is NOT an exact outside-mask guarantee.

Use one native inpaint call on a paired close-up of both hands, then place only the fixed masked patches back into the original 1536² image. This is explicitly a crop-and-masked-composite result, not an untouched full-frame decode. No new weights or dependencies. Native automatic mask cropping is not used because two distant hands would select nearly the whole body.

## Exact proposal for parent inspection

Open `prep/mask-crop-overlay.png`: red is editable support; yellow is context crop, not permission to alter the whole crop. Mask rectangles use exclusive right/bottom coordinates:

- Left hand: (104,394)–(259,503); context crop (64,352)–(320,544).
- Right hand: (1260,394)–(1432,503); context crop (1216,352)–(1472,544).

These cover fingers/palm and a short wrist join, plus nearby background needed to remove old curled fingers. They do not reach the forearms/body. Parent must approve these exact bounds before load. A 2-pixel inner erosion/blur softens the blend entirely inside the binary mask; every other pixel is copied from 012 exactly. Input context panels are 256×192 each, joined left/right and enlarged 2× to 1024×384 for the single call. No mirroring or body regeneration. Raw paired output is retained before resizing/compositing.

Prompt: “Edit only the two masked hands in this paired hand close-up. Both hands open and flat, all four fingers fully straight and together, thumbs relaxed, palms facing down. The left panel hand extends to the left, the right panel hand extends to the right. Preserve the exact existing wrist position, hand size, dark material, cyan contour style, lighting and background. Natural hands with five digits each. No pointing fingers or curled fists.”

Settings: seed 7120620; four distilled steps; guidance 1; strength 1 so all four steps run; bfloat16 CUDA; existing local Klein-4B cache. One invocation handles BOTH hands, no retries. Hand anatomy/blend quality remains unproven until the actual result is inspected.

## Files and checks

`scripts/ghosts-r7-hands-only.py` is a separate small helper; historical full-body helper and 012 remain unchanged. CPU preparation emitted source copy, binary mask, blend alpha, paired input/mask, overlay and proposed manifest under `prep/`. The helper tests exact outside-support pixel preservation with conspicuous synthetic patches before any model import; this is a compositing test, NOT evidence of successful generated hands. py_compile and diff check pass. Native class/signatures were checked with CUDA disabled and no weights loaded.

Next runnable ONE-call command, only AFTER parent mask/source review, checkpoint and explicit GO, on dgx-spark-b under the existing guarded unit:

```sh
/home/derrick/aerobeat-remix/venv/bin/python ghosts-r7-hands-only.py source-012.png trial-013-hands-only/run --run --seed 7120620
```

The real run must use exact-hash source 012 and a new output directory; it refuses existing output. The helper retains source, masks, input atlas, raw generated atlas, final front and manifest; verifies exact unchanged pixels outside the allowed support; records actual thread affinities, timing and CUDA allocation. Parent receives actual final and raw hands promptly for inspection.

Before load: fresh B14933e47 registry/C GPU false; actual hostname, helpers, GPU and memory headroom. Same 110 GiB/no-swap/CPU 0–7/native 900 s/watchdog 850 s and 102 GiB used-or-available<8 GiB guard; Torch 4/inter-op 1 and ALL actual live threads verified. Collect job and exact physical cleanup afterward. Claim retained; unrelated processes untouched. No angles/models/publication/other edits in this worker slice. No commit or staging by worker. Waiting for parent review/GO.
