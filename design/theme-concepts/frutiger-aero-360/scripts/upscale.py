# Real-ESRGAN x2 upscale (spandrel), horizontally wrap-padded so the 360 seam stays seamless. Usage: upscale.py model.pth in1.png [in2.png ...] -> *_up.png
import torch, sys, numpy as np, time
from PIL import Image
import spandrel
m=spandrel.ModelLoader().load_from_file(sys.argv[1]).cuda().eval().half()
s=m.scale; PAD=64
for fn in sys.argv[2:]:
  t=time.time(); a=np.asarray(Image.open(fn).convert("RGB")).astype(np.float32)/255
  a=np.concatenate([a[:,-PAD:],a,a[:,:PAD]],1)
  x=torch.from_numpy(a).permute(2,0,1)[None].cuda().half()
  H,W=x.shape[2:]; out=torch.zeros(1,3,H*s,W*s,device="cuda",dtype=torch.half)
  T=512; O=32
  with torch.no_grad():
    for y0 in range(0,H,T):
      for x0 in range(0,W,T):
        ya,yb=max(0,y0-O),min(H,y0+T+O); xa,xb=max(0,x0-O),min(W,x0+T+O)
        r=m(x[:,:,ya:yb,xa:xb])
        oy,ox=(y0-ya)*s,(x0-xa)*s; h,w=(min(H,y0+T)-y0)*s,(min(W,x0+T)-x0)*s
        out[:,:,y0*s:y0*s+h,x0*s:x0*s+w]=r[:,:,oy:oy+h,ox:ox+w]
  o=out[0,:,:,PAD*s:-PAD*s].clamp(0,1).permute(1,2,0).float().cpu().numpy()
  Image.fromarray((o*255+0.5).astype(np.uint8)).save(fn.replace(".png","_up.png"))
  print("STAGE up",fn,o.shape,round(time.time()-t,1),flush=True)
