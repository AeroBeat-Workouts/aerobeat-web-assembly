# Panorama round (pipeline steps 2 and 3): FLUX.2 klein base 4B + the nomadoor 360 ERP outpaint LoRA (both Apache-2.0).
# Canonical copy of the Winter Holidays / New Year's scripts (klein360w.py, klein360ny.py); the generation is unchanged.
#   1) step 2: paint one perspective reference view per compass heading (klein text-to-image, no LoRA),
#   2) project the views onto a 2048x1024 equirect canvas filled with pure green (#00ff00),
#   3) step 3: outpaint the whole sphere in one pass with the 360 LoRA (the canvas is the reference image), one panorama per seed.
#
# Usage:   MODELS=~/theme-kit-pano PANO_OUT=~/pano-<id> python klein360.py <round>.json
#   MODELS    folder holding klein-base-4b/ and klein-360-lora/ (see README.md, "Models"). Required.
#   PANO_OUT  output folder (default: ./pano-out). Views: $PANO_OUT/out/views/, panoramas: $PANO_OUT/out/<name>/pano_s<seed>.png
#   OFFLOAD=1 stream the transformer from CPU memory, for a GPU with about 10 GB (an RTX 3080 took ~150 s a panorama).
#             Default: the whole model on the GPU (needs ~24 GB, or a unified-memory GPU such as the GB10).
# The round config fields are documented in README.md ("Round config").
import json, os, sys, time, math
import numpy as np, cv2, torch
from PIL import Image
from diffusers import Flux2KleinPipeline

if not os.environ.get("MODELS"): sys.exit("set MODELS to the folder holding klein-base-4b/ and klein-360-lora/")
K = os.path.expanduser(os.environ["MODELS"])
O = os.path.expanduser(os.environ.get("PANO_OUT", "pano-out"))
cfg = json.load(open(sys.argv[1]))
out = os.path.join(O, "out", cfg["name"]); os.makedirs(out, exist_ok=True)
TRIG = ("Fill the green spaces according to the image. Outpaint as a seamless 360 equirectangular panorama (2:1). "
        "Keep the horizon level. Match left and right edges.")
STYLE = cfg.get("style", "")
t0 = time.time()
pipe = Flux2KleinPipeline.from_pretrained(os.path.join(K, "klein-base-4b"), torch_dtype=torch.bfloat16)
if os.environ.get("OFFLOAD") == "1":
    # ~10 GB GPU: the transformer streams its layers from CPU (group offload); the text encoder too; the VAE stays on the GPU
    pipe.transformer.enable_group_offload(onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=1, use_stream=True)
    pipe.text_encoder.to(torch.bfloat16)
    from diffusers.hooks import apply_group_offloading
    apply_group_offloading(pipe.text_encoder, onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="leaf_level", use_stream=True)
    pipe.vae.to("cuda")
else:
    pipe.to("cuda")
print("STAGE loaded", round(time.time() - t0), flush=True)

def views():
    """Reference views: klein text-to-image (no LoRA), cached by heading, tag and seed."""
    res = {}
    for k, v in cfg["views"].items():
        fn = v.get("file") or os.path.join(O, "out", "views", f"{k}_{v.get('tag','v')}_s{v['seed']}.png")
        if not os.path.exists(fn):
            os.makedirs(os.path.dirname(fn), exist_ok=True)
            t = time.time()
            img = pipe(prompt=v["prompt"] + " " + STYLE, width=v.get("w", 1024), height=v.get("h", 768),
                       num_inference_steps=cfg.get("view_steps", 28), guidance_scale=cfg.get("view_cfg", 4.0),
                       generator=torch.Generator("cpu").manual_seed(v["seed"])).images[0]
            img.save(fn); print("STAGE view", k, round(time.time() - t), flush=True)
        res[k] = (fn, v)
    return res

def project(ref, W=2048, H=1024):
    """Pinhole views -> equirect canvas on green; returns canvas (RGB uint8)."""
    canvas = np.zeros((H, W, 3), np.uint8); canvas[:] = (0, 255, 0)
    lon = ((np.arange(W) + 0.5) / W) * 2 * np.pi - np.pi       # x=0 south(-180), W/2 north
    lat = np.pi / 2 - ((np.arange(H) + 0.5) / H) * np.pi
    LON, LAT = np.meshgrid(lon, lat)
    D = np.stack([np.cos(LAT) * np.sin(LON), np.sin(LAT), np.cos(LAT) * np.cos(LON)], -1)  # x east, y up, z north
    for k, (fn, v) in ref.items():
        img = np.array(Image.open(fn).convert("RGB")); h, w = img.shape[:2]
        f = 0.5 * w / math.tan(math.radians(v.get("hfov", 80)) / 2)
        y, p = math.radians(v["yaw"]), math.radians(v.get("pitch", 0))
        Ry = np.array([[math.cos(y), 0, -math.sin(y)], [0, 1, 0], [math.sin(y), 0, math.cos(y)]])
        Rx = np.array([[1, 0, 0], [0, math.cos(p), -math.sin(p)], [0, math.sin(p), math.cos(p)]])
        d = D @ Ry.T @ Rx.T; z = d[..., 2]; ok = z > 0.05
        u = np.where(ok, f * d[..., 0] / np.maximum(z, 1e-6) + w / 2, -10).astype(np.float32)
        vv = np.where(ok, -f * d[..., 1] / np.maximum(z, 1e-6) + h / 2, -10).astype(np.float32)
        inside = ok & (u >= 0) & (u < w - 1) & (vv >= 0) & (vv < h - 1)
        # keep only the view's horizon band (fractions of its height), so the LoRA owns the sky and the ground
        if v.get("keep_rows"):
            a, b = v["keep_rows"]; inside &= (vv >= a * h) & (vv <= b * h)
        s = cv2.remap(img, u, vv, cv2.INTER_CUBIC)
        canvas[inside] = s[inside]
    return canvas

if cfg.get("canvas_file"):   # inpaint pass: an existing panorama with only the bad regions painted green
    canvas = np.array(Image.open(cfg["canvas_file"]).convert("RGB").resize((2048, 1024)))
    for x0, y0, x1, y1 in cfg.get("green_boxes", []):
        canvas[y0:y1, x0:x1] = (0, 255, 0)
else:
    canvas = project(views())
Image.fromarray(canvas).save(os.path.join(out, "canvas.png"))
pipe.load_lora_weights(os.path.join(K, "klein-360-lora"), weight_name="flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors", adapter_name="pano")
pipe.set_adapters(["pano"], adapter_weights=[cfg.get("lora", 0.9)])
cimg = Image.fromarray(canvas)
for s in cfg["seeds"]:
    fn = os.path.join(out, f"pano_s{s}.png")
    if os.path.exists(fn): continue
    t = time.time()
    img = pipe(image=[cimg], prompt=TRIG + " " + cfg["pano_prompt"] + " " + STYLE, width=2048, height=1024,
               num_inference_steps=cfg.get("steps", 20), guidance_scale=cfg.get("cfg", 5.0),
               generator=torch.Generator("cpu").manual_seed(s)).images[0]
    a = np.array(img).astype(np.float32)
    # The 360 LoRA output is wrap-aware, so the raw output is saved unchanged. The old frutiger "edge_blend"
    # (spread each row's left/right mismatch over 32 px) drags trees into streaks beside the joint: leave it off.
    if cfg.get("edge_blend", False):
        bw = 32; d = (a[:, :1] - a[:, -1:]) / 2; ramp = np.linspace(1, 0, bw)[None, :, None]
        a[:, :bw] -= d * ramp; a[:, -bw:] += d * ramp[:, ::-1]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(fn)
    print("STAGE pano", s, round(time.time() - t), flush=True)
print("STAGE done", round(time.time() - t0), flush=True)
