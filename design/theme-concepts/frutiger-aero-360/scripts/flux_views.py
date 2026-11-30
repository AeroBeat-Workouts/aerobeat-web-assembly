# FLUX.1-schnell perspective views per compass bearing. Usage: flux_views.py views.json outdir
import torch, time, json, os, sys
from diffusers import FluxPipeline, FluxTransformer2DModel, GGUFQuantizationConfig
R=os.path.expanduser("~/aerobeat-splat-pilot/hf/models")
jobs=json.load(open(sys.argv[1])); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
t0=time.time()
tr=FluxTransformer2DModel.from_single_file(R+"/flux-gguf/flux1-schnell-Q5_K_S.gguf", quantization_config=GGUFQuantizationConfig(compute_dtype=torch.bfloat16), config=R+"/flux-base", subfolder="transformer", torch_dtype=torch.bfloat16)
pipe=FluxPipeline.from_pretrained(R+"/flux-base", transformer=tr, torch_dtype=torch.bfloat16).to("cuda")
print("STAGE flux loaded", round(time.time()-t0,1), flush=True)
for j in jobs["views"]:
  for s in j["seeds"]:
    t=time.time(); fn=f"{out}/{j['dir']}_s{s}.png"
    if os.path.exists(fn): continue
    img=pipe(j["prompt"]+" "+jobs["style"], guidance_scale=0.0, num_inference_steps=4, max_sequence_length=256, width=jobs["w"], height=jobs["h"], generator=torch.Generator("cuda").manual_seed(s)).images[0]
    img.save(fn); print("STAGE view", j["dir"], s, round(time.time()-t,1), flush=True)
print("STAGE done", round(time.time()-t0,1), flush=True)
