# Fill masked regions (sky, ground, seams) of composed panoramas with SDXL-360-Diffusion inpainting,
# wrap-padded convs for a seamless 360 edge; then Real-ESRGAN x2 and paste the sharp FLUX band back.
# Usage: inpaint360.py jobs.json
import torch, time, json, os, sys, numpy as np, cv2, torch.nn.functional as F
from diffusers import StableDiffusionXLInpaintPipeline, UNet2DConditionModel, AutoencoderKL
from PIL import Image
import spandrel
R=os.path.expanduser("~/aerobeat-splat-pilot/hf/models"); P=os.path.expanduser("~/aerobeat-pano")
jobs=json.load(open(sys.argv[1])); t0=time.time()
unet=UNet2DConditionModel.from_pretrained(P+"/models/sdxl360-unet", torch_dtype=torch.float16)
vae=AutoencoderKL.from_pretrained(R+"/vaefix", torch_dtype=torch.float16)
pipe=StableDiffusionXLInpaintPipeline.from_pretrained(R+"/sdxl", unet=unet, vae=vae, torch_dtype=torch.float16, variant="fp16").to("cuda")
def wrap(mod):
  n=0
  for m in mod.modules():
    if isinstance(m, torch.nn.Conv2d) and m.padding not in ((0,0),"valid"):
      ph,pw=m.padding; m.padding=(0,0); orig=m._conv_forward
      def fwd(x,w,b,orig=orig,ph=ph,pw=pw):
        x=F.pad(x,(pw,pw,0,0),mode="circular"); x=F.pad(x,(0,0,ph,ph)); return orig(x,w,b)
      m._conv_forward=fwd; n+=1
  return n
print("STAGE wrapped", wrap(pipe.unet), wrap(pipe.vae), round(time.time()-t0,1), flush=True)
up=spandrel.ModelLoader().load_from_file(P+"/models/RealESRGAN_x2plus.pth").cuda().eval().half()
def upscale(a):  # a: HxWx3 uint8 RGB -> 2x, wrap padded horizontally
  PAD=64; x=np.concatenate([a[:,-PAD:],a,a[:,:PAD]],1).astype(np.float32)/255
  x=torch.from_numpy(x).permute(2,0,1)[None].cuda().half(); H,W=x.shape[2:]; s=2
  out=torch.zeros(1,3,H*s,W*s,device="cuda",dtype=torch.half); T=512; O=32
  with torch.no_grad():
    for y0 in range(0,H,T):
      for x0 in range(0,W,T):
        ya,yb=max(0,y0-O),min(H,y0+T+O); xa,xb=max(0,x0-O),min(W,x0+T+O); r=up(x[:,:,ya:yb,xa:xb])
        oy,ox=(y0-ya)*s,(x0-xa)*s; h,w=(min(H,y0+T)-y0)*s,(min(W,x0+T)-x0)*s
        out[:,:,y0*s:y0*s+h,x0*s:x0*s+w]=r[:,:,oy:oy+h,ox:ox+w]
  return (out[0,:,:,PAD*s:-PAD*s].clamp(0,1).permute(1,2,0).float().cpu().numpy()*255+.5).astype(np.uint8)
neg=jobs["negative"]
for j in jobs["jobs"]:
  t=time.time(); comp=cv2.cvtColor(cv2.imread(j["base"]+"_comp.png"),cv2.COLOR_BGR2RGB); m=cv2.imread(j["base"]+"_mask.png",0)
  small=cv2.resize(comp,(2048,1024),interpolation=cv2.INTER_AREA); ms=cv2.resize(m,(2048,1024),interpolation=cv2.INTER_AREA)
  ms=cv2.dilate(ms,np.ones((9,9),np.uint8))
  g=torch.Generator("cuda").manual_seed(j["seed"])
  res=pipe(prompt=j["prompt"], prompt_2=jobs["prompt_2"], negative_prompt=neg, image=Image.fromarray(small), mask_image=Image.fromarray(ms),
           width=2048, height=1024, strength=j.get("strength",0.99), num_inference_steps=j.get("steps",40), guidance_scale=j.get("cfg",6.0), generator=g).images[0]
  res=np.asarray(res)
  # harmonize: gentle whole-frame img2img so the kept band and the regenerated areas share one lighting/grain
  hm=pipe(prompt=j["prompt"], prompt_2=jobs["prompt_2"], negative_prompt=neg, image=Image.fromarray(res), mask_image=Image.fromarray(np.full((1024,2048),255,np.uint8)),
          width=2048, height=1024, strength=j.get("harm",0.3), num_inference_steps=40, guidance_scale=j.get("cfg",6.0), generator=torch.Generator("cuda").manual_seed(j["seed"]+1)).images[0]
  res=np.asarray(hm)
  big=upscale(res)
  keep=1-cv2.GaussianBlur(cv2.dilate(m,np.ones((41,41),np.uint8)),(0,0),20).astype(np.float32)/255
  # match the band's colour to the generated surroundings slightly to hide the border
  fin=comp.astype(np.float32)*keep[...,None]+big.astype(np.float32)*(1-keep[...,None])
  out=j["out"]; cv2.imwrite(out+".png", cv2.cvtColor(np.clip(fin,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR))
  cv2.imwrite(out+"_raw2k.png", cv2.cvtColor(res,cv2.COLOR_RGB2BGR))
  print("STAGE inpaint", out, j["seed"], round(time.time()-t,1), flush=True)
print("STAGE done", round(time.time()-t0,1), flush=True)
