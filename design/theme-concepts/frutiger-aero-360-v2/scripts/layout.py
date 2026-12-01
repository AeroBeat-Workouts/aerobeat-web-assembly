# Pilot 3 (layout-first): block the scene as simple 3D shapes at the right headings, ray-cast a 360
# depth + flat-colour layout equirect, then generate the full panorama from it in one pass with
# FLUX.2 klein 4B + the 360 ERP LoRA (the layout is the reference image; Apache-2.0 throughout).
# Usage: python layout.py round.json   -> out/<name>/layout.png, depth.png, pano_s*.png
import json, os, sys, time, math
import numpy as np
from PIL import Image

W, H = 2048, 1024
lon = ((np.arange(W) + 0.5) / W) * 2 * np.pi - np.pi          # x=0 south, W/2 north, 3W/4 east
lat = np.pi / 2 - ((np.arange(H) + 0.5) / H) * np.pi
LON, LAT = np.meshgrid(lon, lat)
D = np.stack([np.cos(LAT) * np.sin(LON), np.sin(LAT), np.cos(LAT) * np.cos(LON)], -1)   # x east, y up, z north
EYE = np.array([0, 1.6, 0])

def render():
    depth = np.full((H, W), 1e9); col = np.zeros((H, W, 3))
    def hit(t, c):
        m = (t > 0) & (t < depth); depth[m] = t[m]; col[m] = c
    # sky gradient (only where nothing else hits)
    sky = np.clip(D[..., 1], 0, 1)[..., None]; col[:] = (1 - sky) * np.array([190, 220, 245]) + sky * np.array([40, 110, 220])
    # ground plane y=0: meadow; water where (lagoon) north/west/east inside a big ellipse ahead
    dy = D[..., 1]; t = np.where(dy < -1e-4, -EYE[1] / np.minimum(dy, -1e-4), -1)
    px = EYE[0] + D[..., 0] * t; pz = EYE[2] + D[..., 2] * t
    lagoon = (((px / 230) ** 2 + ((pz - 120) / 125) ** 2 < 1) & (pz > 6)) | ((px < -8) & (pz > -30) & (np.abs(px) < 200))
    ground = np.where(lagoon[..., None], np.array([40, 200, 200]), np.array([90, 190, 70]))
    m = t > 0; depth[m] = t[m]; col[m] = ground[m]
    # boxes / cylinders as vertical extrusions: (bearing deg, dist m, half-width m, height m, colour)
    for b, dist, hw, ht, c in [(-12, 300, 18, 140, (150, 200, 235)), (6, 330, 14, 110, (160, 205, 235)), (20, 300, 16, 90, (170, 210, 235)),   # glass towers N
                               (-30, 280, 45, 45, (225, 235, 240)), (32, 290, 40, 40, (225, 235, 240)),                                         # domes N
                               (-95, 140, 45, 55, (70, 110, 60)),                                                                              # cliff W
                               (-70, 900, 600, 120, (150, 175, 205)), (60, 900, 600, 90, (150, 175, 205))]:                                     # far mountains
        br = math.radians(b); cx, cz = math.sin(br) * dist, math.cos(br) * dist
        # intersect ray with a vertical disc-ish column: approximate as cylinder radius hw
        ox, oz = EYE[0] - cx, EYE[2] - cz; dx, dz = D[..., 0], D[..., 2]
        A = dx * dx + dz * dz; B = 2 * (ox * dx + oz * dz); C = ox * ox + oz * oz - hw * hw
        disc = B * B - 4 * A * C; tt = np.where(disc > 0, (-B - np.sqrt(np.maximum(disc, 0))) / (2 * np.maximum(A, 1e-9)), -1)
        yy = EYE[1] + D[..., 1] * tt
        hit(np.where((yy >= 0) & (yy <= ht), tt, -1), c)
    # waterfall strip on the cliff face
    br = math.radians(-90); fall = (np.abs(np.degrees(LON) - (-95)) < 1.5) & (depth < 150) & (depth > 30) & (np.degrees(LAT) > -4)
    col[fall] = (245, 250, 255)
    # monorail bridge E: a thin horizontal band at bearing 50..130, 6 m high, 200 m away
    bd = np.degrees(LON); bridge = (bd > 45) & (bd < 135)
    d_br = 200 / np.maximum(np.abs(np.cos(np.radians(bd - 90))), 0.3)
    yb = EYE[1] + np.tan(LAT) * d_br
    deck = bridge & (yb > 6) & (yb < 9) & (d_br < depth); col[deck] = (250, 250, 250); depth[deck] = d_br[deck]
    for p in range(50, 135, 9):   # pillars
        pil = (np.abs(bd - p) < 0.5) & (yb > 0) & (yb < 6) & (d_br < depth); col[pil] = (240, 240, 240); depth[pil] = d_br[pil]
    return col.astype(np.uint8), depth

if __name__ == "__main__":
    cfg = json.load(open(sys.argv[1]))
    R = os.path.expanduser("~/.dsh/tmp/pano-v2"); out = os.path.join(R, "out", cfg["name"]); os.makedirs(out, exist_ok=True)
    col, depth = render()
    Image.fromarray(col).save(os.path.join(out, "layout.png"))
    dv = 1 - np.clip(np.log(np.minimum(depth, 2000)) / math.log(2000), 0, 1)
    Image.fromarray((dv * 255).astype(np.uint8)).save(os.path.join(out, "depth.png"))
    if cfg.get("render_only"): sys.exit(0)
    import torch
    from diffusers import Flux2KleinPipeline
    from diffusers.hooks import apply_group_offloading
    pipe = Flux2KleinPipeline.from_pretrained(R + "/hf/klein-base-4b", torch_dtype=torch.bfloat16)
    pipe.transformer.enable_group_offload(onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=1, use_stream=True)
    apply_group_offloading(pipe.text_encoder, onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="leaf_level", use_stream=True)
    pipe.vae.to("cuda")
    pipe.load_lora_weights(R + "/hf/klein-360-lora", weight_name="flux-2-klein-4B-360-erp-outpaint-lora_V1.safetensors", adapter_name="pano")
    pipe.set_adapters(["pano"], adapter_weights=[cfg.get("lora", 0.8)])
    ref = Image.open(os.path.join(out, "layout.png"))
    for s in cfg["seeds"]:
        fn = os.path.join(out, f"pano_s{s}.png")
        if os.path.exists(fn): continue
        t = time.time()
        img = pipe(image=[ref], prompt=cfg["prompt"] + " " + cfg.get("style", ""), width=W, height=H,
                   num_inference_steps=cfg.get("steps", 24), guidance_scale=cfg.get("cfg", 5.0),
                   generator=torch.Generator("cpu").manual_seed(s)).images[0]
        a = np.array(img).astype(np.float32); bw = 32; d = (a[:, :1] - a[:, -1:]) / 2; r = np.linspace(1, 0, bw)[None, :, None]
        a[:, :bw] -= d * r; a[:, -bw:] += d * r[:, ::-1]
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(fn); print("STAGE pano", s, round(time.time() - t), flush=True)
