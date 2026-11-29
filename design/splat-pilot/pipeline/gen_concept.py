import torch, time, json, os, sys
from diffusers import FluxPipeline, FluxTransformer2DModel, GGUFQuantizationConfig
R=os.path.expanduser("~/aerobeat-splat-pilot")
t0=time.time()
base=R+"/hf/models/flux-base"; gguf=R+"/hf/models/flux-gguf/flux1-schnell-Q5_K_S.gguf"
tr=FluxTransformer2DModel.from_single_file(gguf, quantization_config=GGUFQuantizationConfig(compute_dtype=torch.bfloat16), config=base, subfolder="transformer", torch_dtype=torch.bfloat16)
pipe=FluxPipeline.from_pretrained(base, transformer=tr, torch_dtype=torch.bfloat16).to("cuda")
print("STAGE flux loaded", round(time.time()-t0,1), flush=True)
P=("A mound of lush green moss with small ferns and little leafy plants growing on it, the mound sits in a white glossy ceramic ring "
   "which rests on a thick round cushion of moss, terrarium contents only, no glass, no jar, no container, "
   "single isolated object centered on a plain pure white seamless background, product photography, front three-quarter view, "
   "slightly above eye level, the whole object fully visible, soft even studio lighting, sharp focus, high detail, photorealistic, fresh bright clean")
prompts={"D":P,
 "E":P.replace("small ferns and little leafy plants","a few delicate fern fronds, a small round-leaved plant and tiny sprigs"),
 "F":("Photorealistic product photo of a miniature moss garden: a dome of vivid green cushion moss with three small ferns and a few leafy seedlings, "
      "set into a white ceramic ring on a round moss cushion base, no glass, isolated on plain white background, centered, three-quarter view from slightly above, "
      "soft diffuse studio light, crisp detail, 8k")}
meta=[]; n=int(sys.argv[1]) if len(sys.argv)>1 else 3
for key,p in prompts.items():
  for seed in range(n):
    t=time.time()
    img=pipe(p, guidance_scale=0.0, num_inference_steps=4, max_sequence_length=256, height=1024, width=1024, generator=torch.Generator("cuda").manual_seed(seed)).images[0]
    fn=f"{R}/out/concept/concept_{key}_s{seed}.png"; img.save(fn)
    meta.append({"file":os.path.basename(fn),"prompt_key":key,"seed":seed,"secs":round(time.time()-t,1)})
    print("STAGE gen", fn, round(time.time()-t,1), flush=True)
json.dump({"model":"FLUX.1-schnell (Apache-2.0); transformer city96/FLUX.1-schnell-gguf Q5_K_S, unsloth diffusers mirror for T5/CLIP/VAE","steps":4,"guidance":0.0,"size":"1024x1024","prompts":prompts,"images":meta},open(f"{R}/out/concept/prompts.json","w"),indent=1)
print("STAGE flux done total", round(time.time()-t0,1))
