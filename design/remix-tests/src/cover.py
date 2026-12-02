# FLUX.2 [klein] 4B (Apache-2.0) album-cover candidates. Usage: python cover.py jobs.json out_dir
# jobs.json: {"style": "...", "images": [{"id":..., "prompt":..., "seed":1, "w":1024, "h":1024}]}
import json, os, sys, time, torch
from diffusers import Flux2KleinPipeline
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
t0 = time.time()
pipe = Flux2KleinPipeline.from_pretrained(os.path.expanduser("~/aerobeat-remix/klein-4b"), torch_dtype=torch.bfloat16).to("cuda")
print("STAGE loaded", round(time.time() - t0), flush=True)
for j in cfg["images"]:
    t = time.time()
    img = pipe(prompt=j["prompt"] + " " + cfg.get("style", ""), width=j.get("w", 1024), height=j.get("h", 1024),
               num_inference_steps=j.get("steps", 4), guidance_scale=j.get("cfg", 1.0),
               generator=torch.Generator("cuda").manual_seed(j["seed"])).images[0]
    img.save(os.path.join(out, f"{j['id']}.png"))
    print("STAGE gen", j["id"], round(time.time() - t), flush=True)
print("STAGE done", round(time.time() - t0), flush=True)
