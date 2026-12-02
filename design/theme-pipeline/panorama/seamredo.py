# Wrap-joint re-outpaint (pipeline step 4). The rule: a seam is fixed only by re-outpainting with the
# wrap-aware 360 LoRA, never by clone or patch (checklist row 18). Canonical copy of the Winter Holidays script.
# The gen step loads the whole model onto the GPU by default (~24 GB, or a unified-memory GPU such as the GB10).
#   MODELS    folder holding klein-base-4b/ and klein-360-lora/ (see README.md, "Models"). Required for gen.
#   OFFLOAD=1 gen streams the transformer and text encoder from CPU memory, for a GPU with about 10 GB
#             (an RTX 3080), exactly as klein360.py does. The VAE and the latents stay on the GPU.
# jobs.json fields: README.md, "Seam jobs".
#
#   prep   raw.png canvas.png half_width        roll raw by W/2 (joint -> mid-image), paint a FULL-HEIGHT
#                                               vertical band of 2*half_width px green over the joint
#   gen    jobs.json                            FLUX.2 klein base 4B + 360 ERP outpaint LoRA, one model load,
#                                               every job = {canvas, out, seed, steps, cfg, lora, prompt}
#   merge  raw.png generated.png out.png half_width
#          Take the LoRA's own pixels inside the band (plus a 24 px feather each side) and put them back into the
#          rolled raw image, then unroll. Before that, the whole generated frame gets one per-row Lab offset
#          measured on the untouched columns next to the band (the LoRA re-renders the frame with a slight
#          colour drift); no pixels are copied from anywhere else in the image.
import sys, json, os, time
import numpy as np, cv2

step = sys.argv[1]
if step == "prep":
    raw = cv2.imread(sys.argv[2]); H, W = raw.shape[:2]; hw = int(sys.argv[4]); c = W // 2
    a = np.roll(raw, c, 1); a[:, c - hw:c + hw] = (0, 255, 0)
    cv2.imwrite(sys.argv[3], a); print("canvas", sys.argv[3], "band", 2 * hw, "px")

elif step == "merge":
    raw = cv2.imread(sys.argv[2]); H, W = raw.shape[:2]; hw = int(sys.argv[5]); c = W // 2; F = 24
    base = np.roll(raw, c, 1)
    gen = cv2.resize(cv2.imread(sys.argv[3]), (W, H), interpolation=cv2.INTER_AREA)
    bl = cv2.cvtColor(base, cv2.COLOR_BGR2LAB).astype(np.float32); gl = cv2.cvtColor(gen, cv2.COLOR_BGR2LAB).astype(np.float32)
    ref = np.r_[c - hw - F - 160:c - hw - F, c + hw + F:c + hw + F + 160]          # untouched columns beside the band
    d = (bl[:, ref] - gl[:, ref]).mean(1)                                            # per-row Lab offset
    d = cv2.GaussianBlur(d[:, None, :], (0, 0), sigmaX=0.1, sigmaY=8)[:, 0, :]
    gl += d[:, None, :]
    g2 = cv2.cvtColor(np.clip(gl, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    x = np.arange(W) + 0.5; m = np.clip((hw + F - np.abs(x - c)) / (2.0 * F), 0, 1)[None, :, None]
    out = base.astype(np.float32) * (1 - m) + g2 * m
    out = np.roll(np.clip(out + 0.5, 0, 255).astype(np.uint8), -c, 1)
    cv2.imwrite(sys.argv[4], out)
    print("merged", sys.argv[4], "row offset |dL| max %.1f mean %.1f, |da| mean %.1f, |db| mean %.1f" % (
        np.abs(d[:, 0]).max(), np.abs(d[:, 0]).mean(), np.abs(d[:, 1]).mean(), np.abs(d[:, 2]).mean()))

elif step == "gen":
    # Plain LoRA pass (attempts A-C). Note: diffusers shrinks the reference image to 1024x512 (max 1024^2 px)
    # before VAE encoding, so the whole 2048 frame is re-rendered from a half-resolution reference: soft and
    # blue-shifted. Kept for the log.
    #
    # Job keys: canvas, out, seed, steps, cfg, lora, prompt; optional "blend": {"raw": raw.png, "hw": half_width,
    # "pad": extra latent tokens each side (16 px each), "free_last": final steps without blending}.
    # Blend mode (attempt D on) = latent-space inpainting with the same LoRA: the reference image is still the
    # green-band canvas, but after every denoising step the latents OUTSIDE the band are reset to the full-
    # resolution original (rolled raw), noised to the current sigma with the run's own initial noise. The LoRA
    # paints only the band, in context, against the real sharp neighbours; nothing is copied into the band.
    import torch
    from PIL import Image
    from diffusers import Flux2KleinPipeline
    from diffusers.utils.torch_utils import randn_tensor
    if not os.environ.get("MODELS"): sys.exit("set MODELS to the folder holding klein-base-4b/ and klein-360-lora/")
    K = os.path.expanduser(os.environ["MODELS"])
    TRIG = ("Fill the green spaces according to the image. Outpaint as a seamless 360 equirectangular panorama (2:1). "
            "Keep the horizon level. Match left and right edges.")
    jobs = json.load(open(sys.argv[2])); t0 = time.time()
    pipe = Flux2KleinPipeline.from_pretrained(os.path.join(K, "klein-base-4b"), torch_dtype=torch.bfloat16)
    if os.environ.get("OFFLOAD") == "1":
        # ~10 GB GPU: the same group offload as klein360.py (transformer by block, text encoder by leaf; VAE on the GPU)
        pipe.transformer.enable_group_offload(onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=1, use_stream=True)
        pipe.text_encoder.to(torch.bfloat16)
        from diffusers.hooks import apply_group_offloading
        apply_group_offloading(pipe.text_encoder, onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="leaf_level", use_stream=True)
        pipe.vae.to("cuda")
    else:
        pipe.to("cuda")
    pipe.load_lora_weights(os.path.join(K, "klein-360-lora"), weight_name="flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors", adapter_name="pano")
    lw = None
    print("STAGE loaded", round(time.time() - t0), flush=True)
    for j in jobs:
        if os.path.exists(j["out"]): continue
        if j.get("lora", 0.9) != lw:
            lw = j.get("lora", 0.9); pipe.set_adapters(["pano"], adapter_weights=[lw])
        cimg = Image.open(j["canvas"]).convert("RGB").resize((2048, 1024))
        gen = torch.Generator("cpu").manual_seed(j["seed"])
        kw = {}
        b = j.get("blend")
        if b:
            # the same initial noise the pipeline would draw for this seed (B, 128, 64, 128)
            noise = randn_tensor((1, 128, 64, 128), generator=gen, device=torch.device("cuda"), dtype=torch.bfloat16)
            raw = np.roll(np.array(Image.open(b["raw"]).convert("RGB")), 1024, 1)
            with torch.no_grad():
                x = pipe.image_processor.preprocess(Image.fromarray(raw), height=1024, width=2048).to("cuda", pipe.vae.dtype)
                x0 = pipe._encode_vae_image(x, generator=None).to(torch.bfloat16)          # (1, 128, 64, 128)
            x0p, npk = pipe._pack_latents(x0), pipe._pack_latents(noise)                       # (1, 8192, 128)
            gm = torch.zeros(64, 128, device="cuda")                                           # 1 = generate
            t0c, t1c = (1024 - b["hw"]) // 16 - b.get("pad", 0), (1024 + b["hw"]) // 16 + b.get("pad", 0)
            gm[:, t0c:t1c] = 1
            gm = gm.reshape(1, -1, 1).to(torch.bfloat16)
            n = j.get("steps", 24); free = b.get("free_last", 0)
            def cb(p, i, t, d, x0p=x0p, npk=npk, gm=gm, n=n, free=free):
                if i < n - 1 - free:
                    s = p.scheduler.sigmas[i + 1].to(torch.bfloat16)
                    d["latents"] = gm * d["latents"] + (1 - gm) * ((1 - s) * x0p + s * npk)
                return {"latents": d["latents"]}
            kw = dict(latents=noise, callback_on_step_end=cb, callback_on_step_end_tensor_inputs=["latents"])
        t = time.time()
        img = pipe(image=[cimg], prompt=TRIG + " " + j["prompt"], width=2048, height=1024,
                   num_inference_steps=j.get("steps", 24), guidance_scale=j.get("cfg", 5.0),
                   generator=gen if not b else torch.Generator("cpu").manual_seed(j["seed"]), **kw).images[0]
        img.save(j["out"])                        # raw LoRA output, no edge blend (the joint is mid-image here)
        print("STAGE gen", os.path.basename(j["out"]), round(time.time() - t), flush=True)
    print("STAGE done", round(time.time() - t0), flush=True)
