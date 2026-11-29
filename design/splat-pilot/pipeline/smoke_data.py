import sys,os,json,math,numpy as np,torch
sys.path.insert(0,os.path.dirname(__file__)); from orbit import orbit
from gsplat import rasterization
from PIL import Image
out=sys.argv[1]; os.makedirs(out,exist_ok=True); dev="cuda"; torch.manual_seed(1)
n=20000; m=torch.randn(n,3,device=dev)*0.15; m[:,1]=m[:,1].abs()*1.5
cols=torch.stack([0.2+m[:,1],0.8-m[:,0].abs()*2,0.3+m[:,2]],1).clamp(0,1)
W=H=256; f=W/(2*math.tan(math.radians(20))); frames=[]
for i in range(24):
  c2w=orbit(i*15, 20 if i%2 else 5, 2.0).astype(np.float32); cv=c2w.copy(); cv[:3,1:3]*=-1
  vm=torch.linalg.inv(torch.tensor(cv,device=dev))[None]
  K=torch.tensor([[f,0,W/2],[0,f,H/2],[0,0,1]],device=dev)[None]
  rgb,a,_=rasterization(m,torch.tensor([[1.,0,0,0]],device=dev).repeat(n,1),torch.full((n,3),0.01,device=dev),torch.full((n,),0.9,device=dev),cols,vm,K,W,H)
  im=torch.cat([rgb[0],a[0]],-1).clamp(0,1).cpu().numpy()
  Image.fromarray((im*255).astype(np.uint8)).save(f"{out}/{i:03d}.png")
  frames.append({"file_path":f"{i:03d}.png","transform_matrix":c2w.tolist()})
json.dump({"fl_x":f,"fl_y":f,"cx":W/2,"cy":H/2,"frames":frames},open(f"{out}/transforms.json","w"))
print("ok")
