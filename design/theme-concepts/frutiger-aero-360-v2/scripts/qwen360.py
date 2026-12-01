# Pilot 1: Qwen-Image-2512 (Apache-2.0) + Qwen 360 Diffusion LoRA (MIT), text-to-panorama, 2048x1024.
# Usage: python qwen360.py round.json  (round: {"name","prompt","seeds":[..],"steps","cfg","lora","offload":bool})
import json, os, sys, time
import numpy as np, torch
from PIL import Image
from diffusers import QwenImagePipeline

R = os.path.expanduser(os.environ.get("PANO_ROOT", "~/.dsh/tmp/pano-v2"))
cfg = json.load(open(sys.argv[1]))
out = os.path.join(R, "out", cfg["name"]); os.makedirs(out, exist_ok=True)
t0 = time.time()
pipe = QwenImagePipeline.from_pretrained(R + "/hf/qwen-image-2512", torch_dtype=torch.bfloat16)
pipe.load_lora_weights(R + "/hf/qwen-360", weight_name=cfg.get("lora_file", "qwen-360-diffusion-2512-int8-bf16-v2.safetensors"), adapter_name="pano")
pipe.set_adapters(["pano"], adapter_weights=[cfg.get("lora", 1.0)])
if cfg.get("offload"):
    from diffusers.hooks import apply_group_offloading
    pipe.transformer.enable_group_offload(onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=1, use_stream=True)
    apply_group_offloading(pipe.text_encoder, onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=1, use_stream=True)
    pipe.vae.to("cuda")
else:
    pipe.to("cuda")
print("STAGE loaded", round(time.time() - t0), flush=True)
neg = cfg.get("negative", "blurry, low quality, distorted, seam, text, watermark")
for s in cfg["seeds"]:
    fn = os.path.join(out, f"pano_s{s}.png")
    if os.path.exists(fn): continue
    t = time.time()
    img = pipe(prompt=cfg["prompt"], negative_prompt=neg, width=2048, height=1024, num_inference_steps=cfg.get("steps", 40),
               true_cfg_scale=cfg.get("cfg", 4.0), generator=torch.Generator("cpu").manual_seed(s)).images[0]
    a = np.array(img).astype(np.float32); bw = 32; d = (a[:, :1] - a[:, -1:]) / 2; r = np.linspace(1, 0, bw)[None, :, None]
    a[:, :bw] -= d * r; a[:, -bw:] += d * r[:, ::-1]
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(fn)
    print("STAGE pano", s, round(time.time() - t), flush=True)
print("STAGE done", round(time.time() - t0), flush=True)
