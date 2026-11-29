# Minimal gsplat (Apache-2.0) trainer for object-centric synthetic views.
# Input dir: transforms.json (nerfstudio style; c2w OpenGL, fl_x/fl_y/cx/cy/w/h, optional per-frame), images (RGBA png: alpha = object mask).
import json, math, os, sys, time, argparse
import numpy as np, torch, torch.nn.functional as F
from PIL import Image
from gsplat import rasterization, MCMCStrategy
ap=argparse.ArgumentParser()
ap.add_argument("data"); ap.add_argument("out")
ap.add_argument("--iters", type=int, default=15000); ap.add_argument("--cap", type=int, default=250000)
ap.add_argument("--sh", type=int, default=3); ap.add_argument("--init", type=int, default=50000)
ap.add_argument("--radius", type=float, default=0.6, help="init sphere radius (scene units)")
ap.add_argument("--alpha_w", type=float, default=0.5); ap.add_argument("--pose_opt", action="store_true")
ap.add_argument("--holdout", type=int, default=0, help="every Nth frame held out for eval")
ap.add_argument("--bg", default="1,1,1")
a=ap.parse_args()
dev="cuda"; torch.manual_seed(0); np.random.seed(0)
os.makedirs(a.out, exist_ok=True)
T=json.load(open(os.path.join(a.data,"transforms.json")))
frames=T["frames"]
imgs=[];alphas=[];c2ws=[];Ks=[]
for f in frames:
  im=Image.open(os.path.join(a.data,f["file_path"])).convert("RGBA"); arr=np.asarray(im).astype(np.float32)/255
  imgs.append(arr[...,:3]); alphas.append(arr[...,3])
  W,H=im.size
  fx=f.get("fl_x",T.get("fl_x")); fy=f.get("fl_y",T.get("fl_y",fx)); cx=f.get("cx",T.get("cx",W/2)); cy=f.get("cy",T.get("cy",H/2))
  Ks.append([[fx,0,cx],[0,fy,cy],[0,0,1]])
  m=np.array(f["transform_matrix"],dtype=np.float32); m[:3,1:3]*=-1  # OpenGL -> OpenCV
  c2ws.append(m)
imgs=torch.tensor(np.stack(imgs),device=dev); alphas=torch.tensor(np.stack(alphas),device=dev)
c2ws=torch.tensor(np.stack(c2ws),device=dev); Ks=torch.tensor(Ks,device=dev,dtype=torch.float32)
N=len(frames); H,W=imgs.shape[1:3]
idx_all=list(range(N)); test=[i for i in idx_all if a.holdout and i%a.holdout==0]; train=[i for i in idx_all if i not in test]
print(f"STAGE data {N} frames {W}x{H} train={len(train)} test={len(test)}",flush=True)
bg=torch.tensor([float(x) for x in a.bg.split(",")],device=dev)
# composite targets over bg
tgt=imgs*alphas[...,None]+bg*(1-alphas[...,None])
# init: random points in sphere
n=a.init; p=torch.randn(n,3,device=dev); p=p/p.norm(dim=1,keepdim=True)*torch.rand(n,1,device=dev)**(1/3)*a.radius
from gsplat.utils import normalized_quat_to_rotmat
dist=torch.cdist(p[:2000],p).topk(4,largest=False).values[:,1:].mean().item()
K_sh=(a.sh+1)**2
params=torch.nn.ParameterDict({
 "means":torch.nn.Parameter(p),
 "scales":torch.nn.Parameter(torch.full((n,3),math.log(dist),device=dev)),
 "quats":torch.nn.Parameter(torch.rand(n,4,device=dev)),
 "opacities":torch.nn.Parameter(torch.logit(torch.full((n,),0.5,device=dev))),
 "sh0":torch.nn.Parameter(torch.zeros(n,1,3,device=dev)),
 "shN":torch.nn.Parameter(torch.zeros(n,K_sh-1,3,device=dev)),
})
scene_scale=a.radius
lrs={"means":1.6e-4*scene_scale,"scales":5e-3,"quats":1e-3,"opacities":5e-2,"sh0":2.5e-3,"shN":2.5e-3/20}
opts={k:torch.optim.Adam([{"params":params[k],"lr":lrs[k],"name":k}],eps=1e-15) for k in params}
sched=torch.optim.lr_scheduler.ExponentialLR(opts["means"],gamma=0.01**(1.0/a.iters))
strategy=MCMCStrategy(cap_max=a.cap, refine_start_iter=500, refine_stop_iter=int(a.iters*0.8), refine_every=100)
strategy.check_sanity(params,opts); st=strategy.initialize_state()
if a.pose_opt:
  pose_delta=torch.nn.Parameter(torch.zeros(N,6,device=dev)); popt=torch.optim.Adam([pose_delta],lr=1e-4)
def se3(d):
  w=d[:,3:]; th=w.norm(dim=1,keepdim=True).clamp_min(1e-8); k=w/th
  Kx=torch.zeros(len(d),3,3,device=dev); Kx[:,0,1]=-k[:,2];Kx[:,0,2]=k[:,1];Kx[:,1,0]=k[:,2];Kx[:,1,2]=-k[:,0];Kx[:,2,0]=-k[:,1];Kx[:,2,1]=k[:,0]
  s=torch.sin(th)[...,None]; c=torch.cos(th)[...,None]
  R=torch.eye(3,device=dev)+s*Kx+(1-c)*Kx@Kx
  M=torch.eye(4,device=dev).repeat(len(d),1,1); M[:,:3,:3]=R; M[:,:3,3]=d[:,:3]; return M
def ssim(x,y):
  C1,C2=0.01**2,0.03**2; g=torch.exp(-((torch.arange(11,device=dev)-5)**2)/(2*1.5**2)); g=(g/g.sum()); w=(g[:,None]*g[None,:])[None,None].repeat(3,1,1,1)
  f=lambda z:F.conv2d(z,w,padding=5,groups=3)
  mx,my=f(x),f(y); sx=f(x*x)-mx**2; sy=f(y*y)-my**2; sxy=f(x*y)-mx*my
  return (((2*mx*my+C1)*(2*sxy+C2))/((mx**2+my**2+C1)*(sx+sy+C2))).mean()
def render(ids,sh_deg):
  c2w=c2ws[ids]
  if a.pose_opt: c2w=c2w@se3(pose_delta[ids])
  vm=torch.linalg.inv(c2w)
  colors=torch.cat([params["sh0"],params["shN"]],1)
  return rasterization(params["means"],F.normalize(params["quats"],dim=-1),torch.exp(params["scales"]),torch.sigmoid(params["opacities"]),colors,vm,Ks[ids],W,H,sh_degree=sh_deg,backgrounds=bg[None].repeat(len(ids),1),packed=False,rasterize_mode="antialiased")
t0=time.time()
for step in range(a.iters):
  i=train[np.random.randint(len(train))]; ids=[i]
  sh_deg=min(a.sh,step//1000)
  rgb,alpha,info=render(ids,sh_deg)
  gt=tgt[ids]; l1=(rgb-gt).abs().mean(); ss=1-ssim(rgb.permute(0,3,1,2),gt.permute(0,3,1,2))
  la=(alpha[...,0]-alphas[ids]).abs().mean()
  loss=0.8*l1+0.2*ss+a.alpha_w*la+0.01*torch.sigmoid(params["opacities"]).mean()+0.01*torch.exp(params["scales"]).mean()
  strategy.step_pre_backward(params,opts,st,step,info)
  loss.backward()
  for o in opts.values(): o.step(); o.zero_grad(set_to_none=True)
  if a.pose_opt and step>1000: popt.step()
  if a.pose_opt: popt.zero_grad(set_to_none=True)
  sched.step()
  strategy.step_post_backward(params,opts,st,step,info,lr=sched.get_last_lr()[0])
  if step%1000==0 or step==a.iters-1:
    print(f"STAGE train step {step} loss {loss.item():.4f} l1 {l1.item():.4f} alpha {la.item():.4f} n {len(params['means'])} t {time.time()-t0:.0f}s",flush=True)
print(f"STAGE train done {time.time()-t0:.0f}s n={len(params['means'])}",flush=True)
# eval + renders
def psnr(x,y): return (-10*torch.log10(((x-y)**2).mean())).item()
with torch.no_grad():
  os.makedirs(a.out+"/renders",exist_ok=True); res={}
  for i in idx_all:
    rgb,alpha,_=render([i],a.sh); r=rgb[0].clamp(0,1)
    res[i]=psnr(r,tgt[i])
    if i%max(1,N//12)==0 or i in test:
      Image.fromarray((torch.cat([tgt[i],r],1).cpu().numpy()*255).astype(np.uint8)).save(f"{a.out}/renders/cmp_{i:03d}{'_test' if i in test else ''}.png")
  tr=np.mean([res[i] for i in train]); te=np.mean([res[i] for i in test]) if test else float("nan")
  print(f"STAGE eval psnr train {tr:.2f} test {te:.2f}",flush=True)
  json.dump({"psnr_train":tr,"psnr_test":te,"per_frame":res,"n":len(params["means"]),"args":vars(a)},open(a.out+"/eval.json","w"),indent=1)
  if a.pose_opt: torch.save(pose_delta.detach().cpu(),a.out+"/pose_delta.pt")
# export INRIA ply
from plyfile import PlyData, PlyElement
with torch.no_grad():
  m=params["means"].cpu().numpy(); sc=params["scales"].cpu().numpy(); q=F.normalize(params["quats"],dim=-1).cpu().numpy(); op=params["opacities"].cpu().numpy()
  dc=params["sh0"].cpu().numpy().reshape(-1,3); rest=params["shN"].transpose(1,2).reshape(len(m),-1).cpu().numpy()
names=["x","y","z","nx","ny","nz"]+[f"f_dc_{j}" for j in range(3)]+[f"f_rest_{j}" for j in range(rest.shape[1])]+["opacity"]+[f"scale_{j}" for j in range(3)]+[f"rot_{j}" for j in range(4)]
data=np.concatenate([m,np.zeros_like(m),dc,rest,op[:,None],sc,q],1).astype(np.float32)
el=np.empty(len(m),dtype=[(nm,"f4") for nm in names]); el[:]=list(map(tuple,data))
PlyData([PlyElement.describe(el,"vertex")]).write(a.out+"/splat.ply")
print("STAGE export",a.out+"/splat.ply",os.path.getsize(a.out+"/splat.ply"),flush=True)
