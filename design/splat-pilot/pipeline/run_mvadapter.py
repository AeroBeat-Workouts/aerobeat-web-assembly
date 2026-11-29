# MV-Adapter (Apache-2.0) I2MV-SDXL: concept -> N views at known orthographic cameras.
import sys, os, json, time, torch, numpy as np
R=os.path.expanduser("~/aerobeat-splat-pilot"); sys.path.insert(0,R+"/src/MV-Adapter"); sys.path.insert(0,R+"/scripts")
from PIL import Image
from diffusers import AutoencoderKL
from mvadapter.pipelines.pipeline_mvadapter_i2mv_sdxl import MVAdapterI2MVSDXLPipeline
from mvadapter.schedulers.scheduling_shift_snr import ShiftSNRScheduler
from mvadapter.utils import get_orthogonal_camera
from mvadapter.utils.geometry import get_plucker_embeds_from_cameras_ortho
import rembg
out=sys.argv[2]; os.makedirs(out,exist_ok=True); src=sys.argv[1]
sets=[[0,45,90,180,270,315]]
t0=time.time()
pipe=MVAdapterI2MVSDXLPipeline.from_pretrained(R+"/hf/models/sdxl", vae=AutoencoderKL.from_pretrained(R+"/hf/models/vaefix"), variant="fp16")
pipe.scheduler=ShiftSNRScheduler.from_scheduler(pipe.scheduler, shift_mode="interpolated", shift_scale=8.0)
pipe.init_custom_adapter(num_views=6); pipe.load_custom_adapter(R+"/hf/models/mvadapter", weight_name="mvadapter_i2mv_sdxl.safetensors")
pipe.to(device="cuda",dtype=torch.float16); pipe.cond_encoder.to(device="cuda",dtype=torch.float16); pipe.vae.enable_slicing()
print("STAGE mvadapter loaded",round(time.time()-t0,1),flush=True)
# reference: RGBA crop -> 768, 0.9 fill, grey bg (as upstream preprocess_image)
im=Image.open(src).convert("RGB"); m=rembg.mask(im); im.putalpha(m)
a=np.array(im); al=a[...,3]>0; ys,xs=np.where(al); c=a[ys.min():ys.max()+1, xs.min():xs.max()+1]
H,W=c.shape[:2]; s=768*0.9/max(H,W); c=np.array(Image.fromarray(c).resize((int(W*s),int(H*s))))
ref=np.zeros((768,768,4),np.uint8); y0=(768-c.shape[0])//2; x0=(768-c.shape[1])//2; ref[y0:y0+c.shape[0],x0:x0+c.shape[1]]=c
rf=ref.astype(np.float32)/255; ref=Image.fromarray(((rf[...,:3]*rf[...,3:]+(1-rf[...,3:])*0.5)*255).astype(np.uint8)); ref.save(out+"/reference.png")
meta=[]
seed=int(sys.argv[3]) if len(sys.argv)>3 else 0
for k,az in enumerate(sets):
  t=time.time()
  cams=get_orthogonal_camera(elevation_deg=[0]*6,distance=[1.8]*6,left=-0.55,right=0.55,bottom=-0.55,top=0.55,azimuth_deg=[x-90 for x in az],device="cuda")
  pl=get_plucker_embeds_from_cameras_ortho(cams.c2w,[1.1]*6,768); ctrl=((pl+1)/2).clamp(0,1)
  ims=pipe("high quality, a miniature moss garden with green ferns in a white ceramic ring on a moss cushion",height=768,width=768,num_inference_steps=50,guidance_scale=3.0,num_images_per_prompt=6,
    control_image=ctrl,control_conditioning_scale=1.0,reference_image=ref,reference_conditioning_scale=1.0,
    negative_prompt="watermark, ugly, deformed, noisy, blurry, low contrast",generator=torch.Generator("cuda").manual_seed(seed)).images
  for j,(img,a_) in enumerate(zip(ims,az)):
    fn=f"view_az{a_:03d}.png"; img.save(f"{out}/{fn}"); meta.append({"file":fn,"azimuth_deg":a_,"elevation_deg":0,"ortho_half_extent":0.55,"distance":1.8})
  print("STAGE mvadapter set",k,az,round(time.time()-t,1),flush=True)
json.dump({"model":"MV-Adapter i2mv SDXL (Apache-2.0) on SDXL base 1.0 (CreativeML Open RAIL++-M) + sdxl-vae-fp16-fix (MIT)","camera":"orthographic, upstream convention: azimuth passed to get_orthogonal_camera is az-90, z-up","views":meta},open(out+"/views.json","w"),indent=1)
print("STAGE mvadapter done",round(time.time()-t0,1))
