# SDXL-360-Diffusion equirectangular generator with horizontal circular padding (seamless wrap).
# Usage: gen360.py jobs.json outdir
import torch, time, json, os, sys, torch.nn.functional as F
from diffusers import StableDiffusionXLPipeline, StableDiffusionXLImg2ImgPipeline, UNet2DConditionModel, AutoencoderKL
from PIL import Image
R=os.path.expanduser("~/aerobeat-splat-pilot/hf/models"); P=os.path.expanduser("~/aerobeat-pano")
jobs=json.load(open(sys.argv[1])); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
t0=time.time()
UP=os.environ.get("UNET",P+"/models/sdxl360-unet")
unet=UNet2DConditionModel.from_pretrained(UP, torch_dtype=torch.float16, **({"variant":"fp16"} if "sdxl/unet" in UP else {}))
vae=AutoencoderKL.from_pretrained(R+"/vaefix", torch_dtype=torch.float16)
pipe=StableDiffusionXLPipeline.from_pretrained(R+"/sdxl", unet=unet, vae=vae, torch_dtype=torch.float16, variant="fp16").to("cuda")
def wrap(mod):
  n=0
  for m in mod.modules():
    if isinstance(m, torch.nn.Conv2d) and m.padding!=(0,0) and m.padding!="valid":
      ph,pw=m.padding; m.padding=(0,0); orig=m._conv_forward
      def fwd(x,w,b,orig=orig,ph=ph,pw=pw):
        x=F.pad(x,(pw,pw,0,0),mode="circular"); x=F.pad(x,(0,0,ph,ph)); return orig(x,w,b)
      m._conv_forward=fwd; n+=1
  return n
print("STAGE wrapped convs", wrap(pipe.unet), wrap(pipe.vae), flush=True)
i2i=StableDiffusionXLImg2ImgPipeline(**pipe.components)
print("STAGE loaded", round(time.time()-t0,1), flush=True)
neg=jobs.get("negative","")
for j in jobs["images"]:
  t=time.time(); g=torch.Generator("cuda").manual_seed(j["seed"])
  prompt=j["prompt"]; w,h=j.get("w",2048),j.get("h",1024)
  if j.get("init"):
    init=Image.open(j["init"]).convert("RGB").resize((w,h),Image.LANCZOS)
    img=i2i(prompt=prompt, prompt_2=j.get("prompt_2"), negative_prompt=neg, image=init, strength=j["strength"], num_inference_steps=j.get("steps",40), guidance_scale=j.get("cfg",6.0), generator=g).images[0]
  else:
    img=pipe(prompt=prompt, prompt_2=j.get("prompt_2"), negative_prompt=neg, width=w, height=h, num_inference_steps=j.get("steps",35), guidance_scale=j.get("cfg",6.0), generator=g).images[0]
  img.save(f"{out}/{j['id']}.png")
  print("STAGE gen", j["id"], j["seed"], round(time.time()-t,1), flush=True)
print("STAGE done total", round(time.time()-t0,1), flush=True)
