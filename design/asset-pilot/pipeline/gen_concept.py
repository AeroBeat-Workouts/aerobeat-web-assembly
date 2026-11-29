import torch, time, json, os, sys, glob
from diffusers import FluxPipeline, FluxTransformer2DModel, GGUFQuantizationConfig
t0=time.time()
base=glob.glob("/w/hf/hub/models--unsloth--FLUX.1-schnell/snapshots/*")[0]
gguf=glob.glob("/w/hf/hub/models--city96--FLUX.1-schnell-gguf/snapshots/*/flux1-schnell-Q5_K_S.gguf")[0]
tr=FluxTransformer2DModel.from_single_file(gguf, quantization_config=GGUFQuantizationConfig(compute_dtype=torch.bfloat16), config=base, subfolder="transformer", torch_dtype=torch.bfloat16)
pipe=FluxPipeline.from_pretrained(base, transformer=tr, torch_dtype=torch.bfloat16).to("cuda")
print("STAGE flux loaded", time.time()-t0, flush=True)
P=("A single realistic glass terrarium sphere resting on a round mossy base, clear thin glass globe with soft reflections "
   "and specular highlights, filled with lush green moss, tiny ferns and small leafy plants, product photography, "
   "front three-quarter view, slightly above eye level, the whole object fully visible and centered, plain pure white seamless studio background, "
   "soft even studio lighting, subtle soft shadow, sharp focus, high detail, photorealistic, Frutiger Aero aesthetic, fresh bright clean")
prompts={"A":P,
 "B":P.replace("resting on a round mossy base","sitting on a thick round cushion of moss with a white ceramic ring"),
 "C":("Photorealistic studio photo of one spherical glass terrarium, crystal clear glass ball with a circular opening on top, "
      "inside a miniature landscape of vivid green moss, small ferns and a pebble, the sphere sits on a low round base covered in moss, "
      "isolated object, centered, three-quarter front view, plain light grey background, softbox lighting, glossy reflections, 8k product shot")}
meta=[]
for key,p in prompts.items():
  for seed in range(int(sys.argv[1]) if len(sys.argv)>1 else 3):
    t=time.time()
    img=pipe(p, guidance_scale=0.0, num_inference_steps=4, max_sequence_length=256, height=1024, width=1024, generator=torch.Generator("cuda").manual_seed(seed)).images[0]
    fn=f"/w/out/concept/concept_{key}_s{seed}.png"; img.save(fn)
    meta.append({"file":os.path.basename(fn),"prompt_key":key,"seed":seed,"secs":round(time.time()-t,1)})
    print("STAGE gen", fn, round(time.time()-t,1), flush=True)
json.dump({"model":"FLUX.1-schnell (Apache-2.0) transformer city96/FLUX.1-schnell-gguf Q5_K_S, unsloth diffusers mirror for T5/CLIP/VAE","steps":4,"guidance":0.0,"size":"1024x1024","prompts":prompts,"images":meta},open("/w/out/concept/prompts.json","w"),indent=1)
print("STAGE flux done total", time.time()-t0)
