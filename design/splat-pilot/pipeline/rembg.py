# BiRefNet (MIT) background removal -> RGBA; usage: rembg.py in.png out_rgba.png [out_white.png pad]
import sys, torch, numpy as np
from PIL import Image
from torchvision import transforms
from transformers import AutoModelForImageSegmentation
import os
R=os.path.expanduser("~/aerobeat-splat-pilot")
_net=None
def net():
  global _net
  if _net is None:
    _net=AutoModelForImageSegmentation.from_pretrained(R+"/hf/models/birefnet",trust_remote_code=True).float().cuda().eval()
  return _net
tf=transforms.Compose([transforms.Resize((1024,1024)),transforms.ToTensor(),transforms.Normalize([0.485,0.456,0.406],[0.229,0.224,0.225])])
def mask(img):
  with torch.no_grad(): p=net()(tf(img.convert("RGB"))[None].cuda())[-1].sigmoid()[0,0].cpu()
  return transforms.ToPILImage()(p).resize(img.size)
if __name__=="__main__":
  im=Image.open(sys.argv[1]).convert("RGB"); m=mask(im); rgba=im.copy(); rgba.putalpha(m); rgba.save(sys.argv[2])
  if len(sys.argv)>3:
    pad=float(sys.argv[4]) if len(sys.argv)>4 else 0.12
    a=np.asarray(m)>127; ys,xs=np.where(a); bb=rgba.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    S=int(max(bb.size)/(1-2*pad)); canvas=Image.new("RGBA",(S,S),(255,255,255,255)); canvas.alpha_composite(bb,((S-bb.size[0])//2,(S-bb.size[1])//2))
    canvas.convert("RGB").resize((1024,1024),Image.LANCZOS).save(sys.argv[3])
  print("ok", im.size)
