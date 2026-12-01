# Winter copy of the frutiger-aero klein360.py: identical generation, but outputs go to $PANO_OUT (default ~/.dsh/tmp/pano-winter)
# so they are not mixed with (or cleaned up with) the shared pano-v2 run folder.
# Pilot 2: FLUX.2 klein base 4B + nomadoor 360 ERP outpaint LoRA (both Apache-2.0).
# 1) generate perspective reference views per compass heading (klein text-to-image),
# 2) project them onto a 2048x1024 equirect canvas filled with pure green (#00ff00),
# 3) outpaint the whole sphere in one pass with the 360 LoRA (canvas given as reference image).
# Usage: python klein360.py round.json
# round.json: {"name":..., "seeds":[..], "views":{"N":{"prompt":..,"yaw":0,"hfov":80,"seed":1,"pitch":0,"file":optional}}, "pano_prompt":..., "steps":..., "cfg":..., "lora":0.9}
import json, os, sys, time, math
import numpy as np, cv2, torch
from PIL import Image
from diffusers import Flux2KleinPipeline

R = os.path.expanduser("~/.dsh/tmp/pano-v2")          # models (shared, read-only)
O = os.path.expanduser(os.environ.get("PANO_OUT", "~/.dsh/tmp/pano-winter"))  # our outputs
cfg = json.load(open(sys.argv[1]))
out = os.path.join(O, "out", cfg["name"]); os.makedirs(out, exist_ok=True)
TRIG = ("Fill the green spaces according to the image. Outpaint as a seamless 360 equirectangular panorama (2:1). "
        "Keep the horizon level. Match left and right edges.")
STYLE = cfg.get("style", "")
t0 = time.time()
pipe = Flux2KleinPipeline.from_pretrained(R + "/hf/klein-base-4b", torch_dtype=torch.bfloat16)
# 10 GB GPU: the transformer streams its layers from CPU (group offload); text encoder and VAE stay on CPU until needed
pipe.transformer.enable_group_offload(onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=1, use_stream=True)
pipe.text_encoder.to(torch.bfloat16)
from diffusers.hooks import apply_group_offloading
apply_group_offloading(pipe.text_encoder, onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="leaf_level", use_stream=True)
pipe.vae.to("cuda")
print("STAGE loaded", round(time.time() - t0), flush=True)

def views():
    """Reference views: klein text-to-image (no LoRA), cached by name+seed."""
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
        # crop the view's own top/bottom (sky/ground) if requested so the LoRA owns the caps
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
pipe.load_lora_weights(R + "/hf/klein-360-lora", weight_name="flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors", adapter_name="pano")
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
    # Winter change: the frutiger "seam fix" (spread each row's left/right mismatch over 32 px) shifts every
    # row by its own offset, which drags trees and treetops into horizontal streaks beside the joint.
    # The 360 LoRA output is wrap-aware already, so by default the raw output is saved unchanged.
    if cfg.get("edge_blend", False):
        bw = 32; d = (a[:, :1] - a[:, -1:]) / 2; ramp = np.linspace(1, 0, bw)[None, :, None]
        a[:, :bw] -= d * ramp; a[:, -bw:] += d * ramp[:, ::-1]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(fn)
    print("STAGE pano", s, round(time.time() - t), flush=True)
print("STAGE done", round(time.time() - t0), flush=True)
