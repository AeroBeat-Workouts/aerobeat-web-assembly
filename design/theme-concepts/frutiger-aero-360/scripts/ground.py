# Low-strength SDXL-360 inpaint of only the near ground (below lat_lo) to add meadow/daisy texture.
# Usage: ground.py jobs.json  ; jobs: {"prompt","prompt_2","negative","lat_lo","strength","items":[{"src","out","seed"}]}
import torch, time, json, os, sys, numpy as np, cv2, torch.nn.functional as F
from diffusers import StableDiffusionXLInpaintPipeline, UNet2DConditionModel, AutoencoderKL
from PIL import Image
import spandrel
R=os.path.expanduser("~/aerobeat-splat-pilot/hf/models"); P=os.path.expanduser("~/aerobeat-pano")
J=json.load(open(sys.argv[1])); t0=time.time()
unet=UNet2DConditionModel.from_pretrained(P+"/models/sdxl360-unet", torch_dtype=torch.float16)
vae=AutoencoderKL.from_pretrained(R+"/vaefix", torch_dtype=torch.float16)
pipe=StableDiffusionXLInpaintPipeline.from_pretrained(R+"/sdxl", unet=unet, vae=vae, torch_dtype=torch.float16, variant="fp16").to("cuda")
for mod in (pipe.unet,pipe.vae):
  for m in mod.modules():
    if isinstance(m, torch.nn.Conv2d) and m.padding not in ((0,0),"valid"):
      ph,pw=m.padding; m.padding=(0,0); orig=m._conv_forward
      def fwd(x,w,b,orig=orig,ph=ph,pw=pw):
        x=F.pad(x,(pw,pw,0,0),mode="circular"); x=F.pad(x,(0,0,ph,ph)); return orig(x,w,b)
      m._conv_forward=fwd
up=spandrel.ModelLoader().load_from_file(P+"/models/RealESRGAN_x2plus.pth").cuda().eval().half()
def upscale(a):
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
print("STAGE loaded", round(time.time()-t0,1), flush=True)
for it in J["items"]:
  t=time.time(); big=cv2.cvtColor(cv2.imread(it["src"]),cv2.COLOR_BGR2RGB); H,W=big.shape[:2]
  small=cv2.resize(big,(2048,1024),interpolation=cv2.INTER_AREA)
  lat=90-(np.arange(1024)+0.5)/1024*180
  col=np.clip((J["lat_lo"]-lat)/4,0,1); ms=(np.repeat(col[:,None],2048,1)*255).astype(np.uint8)
  if it.get("boxes"):
    ms=np.zeros((1024,2048),np.uint8)
    for b0,b1,l0,l1 in it["boxes"]:
      x0,x1=int((b0+180)/360*2048),int((b1+180)/360*2048); y0,y1=int((90-l0)/180*1024),int((90-l1)/180*1024); ms[y0:y1,x0:x1]=255
    hard=ms.copy(); ms=cv2.GaussianBlur(ms,(0,0),it.get("feather",6))
    # erase the old content first so the inpaint cannot reproduce its shape: fill from surrounding pixels
    sm=cv2.resize(small,(512,256)); hm=cv2.resize(hard,(512,256))
    fill=cv2.resize(cv2.inpaint(sm,hm,9,cv2.INPAINT_TELEA),(2048,1024),interpolation=cv2.INTER_CUBIC)
    small=np.where(hard[...,None]>0,fill,small)
  res=pipe(prompt=J["prompt"], prompt_2=J["prompt_2"], negative_prompt=J["negative"], image=Image.fromarray(small), mask_image=Image.fromarray(ms),
           width=2048, height=1024, strength=J["strength"], num_inference_steps=40, guidance_scale=6.0, generator=torch.Generator("cuda").manual_seed(it["seed"])).images[0]
  b2=upscale(np.asarray(res)).astype(np.float32)
  latb=90-(np.arange(H)+0.5)/H*180; a=np.clip((J["lat_lo"]-2-latb)/6,0,1)[:,None,None]
  if it.get("boxes"): a=(cv2.resize(ms,(W,H)).astype(np.float32)/255)[...,None]
  fin=big.astype(np.float32)*(1-a)+b2*a
  cv2.imwrite(it["out"], cv2.cvtColor(np.clip(fin,0,255).astype(np.uint8),cv2.COLOR_RGB2BGR))
  print("STAGE ground", it["out"], round(time.time()-t,1), flush=True)
print("STAGE done", round(time.time()-t0,1), flush=True)
